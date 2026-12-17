/**
 * Sky Reach audio: fully synthesised sfx, continuous beds and an adaptive
 * orchestral-folk score on WebAudio. Nothing is created until unlock() is
 * called from a user gesture; every public method is safe to call at any
 * time and never throws.
 *
 *   import { audio } from './core/audio';
 *   window.addEventListener('pointerup', () => audio.unlock(), { once: true });
 *   audio.setMood('explore');
 *   audio.play('fan_swing1', { pos: enemy.pos });
 *   // every frame:
 *   audio.setListener(cam.x, cam.y, cam.z, fwd.x, fwd.z);
 *   audio.setWind(speed01, altitude01); audio.setBoard(onBoard, speed01, boosting); audio.setDive(dive01);
 *   audio.update(dt);
 */
import { Beds } from './audio/beds';
import { Engine } from './audio/engine';
import { Sequencer } from './audio/music/sequencer';
import { SFX } from './audio/sfx';
import type { AudioSettings, LanternTideArrangement, MusicMood, PlayOpts, SfxName, StingKind } from './audio/types';
import { clamp01, sanitizeSettings, sliderGain, type Spatial, spatialize } from './audio/util';
import { Voice, type VoiceHost } from './audio/voice';

export type { AudioSettings, LanternTideArrangement, MusicMood, PlayOpts, SfxName, StingKind } from './audio/types';
export { SFX_NAMES } from './audio/types';

const STORAGE_KEY = 'skyreach.audio';
const MAX_VOICES = 24;
const REACH_WAIT = 14;
const VAULT_ROOMS = new Set(['rootvault_g1', 'rootvault_g2', 'rootvault_g3', 'rootvault_heart']);
/** Local guide sounds can come forward through the board and air rush. */
const GUIDES: Partial<Record<SfxName, readonly [level: number, hold: number]>> = {
  bell_toll: [0.46, 1.5], ferry_bell: [0.58, 1.05], ferry_horn: [0.55, 1.85], whale_answer: [0.48, 1.6],
  whale_song: [0.58, 1.8], mill_cradle: [0.78, 0.42],
  belfry_wake: [0.40, 1.35],
  captive_wind: [0.45, 0.8], bomb_fuse: [0.49, 0.68],
  chime_depths: [0.62, 1.2], chime_tides: [0.62, 1.2], chime_gale: [0.62, 1.2],
};

type CtxCtor = typeof AudioContext;
type AnyGlobal = { AudioContext?: CtxCtor; webkitAudioContext?: CtxCtor };

export class GameAudio {
  settings: AudioSettings;

  private ctx: AudioContext | null = null;
  private eng: Engine | null = null;
  private seq: Sequencer | null = null;
  private beds: Beds | null = null;
  private host: VoiceHost | null = null;
  private voices: Voice[] = [];
  private lastPlay: Partial<Record<SfxName, number>> = {};
  private lx = 0;
  private ly = 0;
  private lz = 0;
  private lfx = 0;
  private lfz = -1;
  private sp: Spatial = { gain: 1, pan: 0, dist: 0, behind: 0 };
  private mood: MusicMood = 'none';
  private lanternTide: LanternTideArrangement = 'off';
  private userPaused = false;
  private hidden = false;
  private dialogue = false;
  private windDriven = false;
  private stillness = 0;
  private unread = 0;
  private reachAt: number | null = null;
  private foregroundUntil = 0;
  private chimes = 0;
  private atCrown = false;
  private atWharf = false;
  private readonly vaultRooms = new Set<string>();
  /** how strongly the voice currently being built may duck the music */
  private duckScale = 1;

  /** Safe to construct before any user gesture; creates nothing audible. */
  constructor() {
    let raw: unknown = null;
    try {
      const s = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null;
      raw = s ? JSON.parse(s) : null;
    } catch {
      raw = null;
    }
    this.settings = sanitizeSettings(raw);
  }

  get ready(): boolean {
    return !!this.ctx && this.ctx.state === 'running';
  }

  /**
   * Call from the first user gesture (touchend/click/keydown). Creates and
   * resumes the AudioContext (iOS: resume + silent buffer inside the
   * gesture), re-resumes after interruptions / visibility changes. Idempotent.
   */
  unlock(): void {
    try {
      if (typeof window === 'undefined') return;
      const hadContext = !!this.ctx;
      if (!this.ctx) {
        const w = globalThis as unknown as AnyGlobal;
        const Ctor = w.AudioContext ?? w.webkitAudioContext;
        if (!Ctor) return;
        try {
          this.ctx = new Ctor({ latencyHint: 'interactive' });
        } catch {
          this.ctx = new Ctor();
        }
      }
      const ctx = this.ctx;
      const resuming = ctx.state !== 'running' && !this.userPaused && !this.hidden;
      if (resuming) void ctx.resume().catch(() => undefined);
      // iOS: playing a buffer inside the gesture is what really unlocks output
      if (!hadContext || resuming) {
        const s = ctx.createBufferSource();
        s.buffer = ctx.createBuffer(1, 1, 22050);
        s.connect(ctx.destination);
        s.start(0);
      }
      if (!this.eng) this.init(ctx);
    } catch {
      /* never throw */
    }
  }

  private init(ctx: AudioContext): void {
    const eng = (this.eng = new Engine(ctx));
    this.seq = new Sequencer(eng);
    this.seq.chimes = this.chimes;
    this.seq.lanternTide = this.lanternTide;
    this.beds = new Beds(eng);
    this.host = {
      ctx,
      lib: eng.lib,
      revIn: eng.sfxRevIn,
      dlyIn: eng.sfxDlyIn,
      duck: (level, hold, release) => {
        const depth = (1 - level) * this.duckScale;
        if (depth > 0.04) eng.duck(1 - depth, hold, release);
      },
    };
    this.applySettings(); // master ramps up from 0, so the first sound never pops
    if (this.mood !== 'none') this.seq.setMood(this.mood, true);

    const wantRunning = (): boolean => !this.userPaused && !this.hidden;
    const kick = (): void => {
      const c = this.ctx;
      if (c && c.state !== 'running' && c.state !== 'closed' && wantRunning()) void c.resume().catch(() => undefined);
    };
    ctx.onstatechange = () => {
      // 'interrupted' (iOS calls, Siri) and unexpected suspends: try again now and on the next gesture
      if (ctx.state !== 'running') kick();
    };
    const gesture = (): void => kick();
    for (const ev of ['pointerdown', 'touchend', 'keydown', 'mousedown']) {
      window.addEventListener(ev, gesture, { capture: true, passive: true });
    }
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        this.hidden = document.visibilityState === 'hidden';
        if (this.hidden) void ctx.suspend().catch(() => undefined);
        else kick();
      });
      this.hidden = document.visibilityState === 'hidden';
    }
    window.addEventListener('pageshow', () => {
      this.hidden = false;
      kick();
    });
    window.addEventListener('focus', kick);
  }

  /** Apply `settings` (master/music/sfx/muted) and persist them. */
  applySettings(): void {
    try {
      this.settings = sanitizeSettings(this.settings);
      const s = this.settings;
      this.eng?.setVolumes(s.muted ? 0 : sliderGain(s.master), sliderGain(s.music), sliderGain(s.sfx));
      if (typeof localStorage !== 'undefined') localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
    } catch {
      /* storage may be unavailable (private mode) */
    }
  }

  /** Play a one-shot effect. Never throws; no-op before unlock(). */
  play(name: SfxName, opts?: PlayOpts): void {
    try {
      const ctx = this.ctx, eng = this.eng, host = this.host;
      const { master, sfx, muted } = this.settings;
      if (!ctx || !eng || !host || ctx.state !== 'running' || muted || master === 0 || sfx === 0) return;
      const r = SFX[name];
      if (!r) return;
      const now = ctx.currentTime;
      const last = this.lastPlay[name] ?? -10;
      if (r.cool && now - last < r.cool) return;
      let vol = r.vol * (opts?.volume ?? 1);
      if (now - last < 0.03) vol *= 0.6; // the same sound stacked in one frame
      let pan = 0, lp = 0, extraRev = 0;
      const pos = opts?.pos;
      if (pos) {
        const sp = spatialize(this.lx, this.ly, this.lz, this.lfx, this.lfz, pos.x, pos.y, pos.z, this.sp);
        if (sp.gain < 0.01) return;
        vol *= sp.gain;
        pan = sp.pan;
        if (sp.dist > 16 || sp.behind > 0.2) lp = Math.max(1400, 16000 * Math.pow(16 / Math.max(16, sp.dist), 1.1) * (1 - 0.45 * sp.behind));
        extraRev = Math.min(0.35, sp.dist / 160);
      }
      if (vol < 0.003) return;
      this.lastPlay[name] = now;

      if (this.voices.length >= MAX_VOICES) this.stealOldest(now);

      const v = new Voice(host, ctx, now + 0.005);
      v.rate = Math.max(0.25, Math.min(4, (opts?.pitch ?? 1) * (1 + (Math.random() * 2 - 1) * (r.vary ?? 0.04))));
      v.power = clamp01(opts?.power ?? 0.5);
      v.out.gain.value = vol * (0.92 + Math.random() * 0.12);
      let tail: AudioNode = v.out;
      if (lp > 0) {
        const f = ctx.createBiquadFilter();
        f.type = 'lowpass';
        f.frequency.value = lp;
        f.Q.value = 0.5;
        tail.connect(f);
        tail = f;
        v.own(f);
      }
      if (pan !== 0 && typeof ctx.createStereoPanner === 'function') {
        const p = ctx.createStereoPanner();
        p.pan.value = pan;
        tail.connect(p);
        tail = p;
        v.own(p);
      }
      tail.connect(eng.sfxBus);
      this.duckScale = Math.min(1, vol / r.vol);
      const focus = opts?.focus === 'tell';
      const guide = GUIDES[name];
      const urgent = focus || name === 'bomb_fuse' || name === 'captive_wind' || name === 'belfry_wake';
      const weight = Math.min(1, this.duckScale * 1.2);
      if ((focus || guide) && weight >= 0.15 && (urgent || (this.mood !== 'boss' && this.mood !== 'combat'))) {
        const depth = 1 - (guide?.[0] ?? 0.49);
        const hold = guide?.[1] ?? 0.32;
        eng.duckBeds(1 - depth * weight, hold);
        if (urgent) eng.duck(1 - 0.18 * weight, hold, 0.45);
        if (weight > 0.22) this.foregroundUntil = Math.max(this.foregroundUntil, now + hold + 0.45);
      }
      r.fn(v, v.power);
      this.duckScale = 1;
      v.rev((r.rev ?? 0.08) + extraRev);
      if (r.dly) v.dly(r.dly);
      this.voices.push(v);
    } catch {
      this.duckScale = 1;
    }
  }

  private stealOldest(now: number): void {
    let oi = -1, ob = Infinity;
    for (let i = 0; i < this.voices.length; i++) {
      const v = this.voices[i];
      if (v.born < ob) {
        ob = v.born;
        oi = i;
      }
    }
    if (oi < 0) return;
    const v = this.voices[oi];
    v.steal(now);
    // keep it in the list until its fade has finished, but drop it from the count
    this.voices[oi] = this.voices[this.voices.length - 1];
    this.voices.pop();
    setTimeout(() => v.dispose(), 120);
  }

  /** Listener for positional sfx: camera position + forward on xz. */
  setListener(x: number, y: number, z: number, fx: number, fz: number): void {
    if (!Number.isFinite(x + y + z + fx + fz)) return;
    this.lx = x;
    this.ly = y;
    this.lz = z;
    this.lfx = fx;
    this.lfz = fz;
  }

  /** Air rush: grows with player speed, thins with altitude and gives way to authored calms. */
  setWind(speed01: number, altitude01: number, strength = 1): void {
    const b = this.beds;
    if (!b) return;
    this.windDriven = true;
    b.wind.speed = clamp01(speed01 || 0);
    b.wind.alt = clamp01(altitude01 || 0);
    b.wind.strength = clamp01(strength);
    this.stillness = 1 - b.wind.strength;
  }

  /** Leave space under a conversation and return smoothly when it closes. */
  setDialogue(active: boolean): void {
    this.dialogue = active;
  }

  /** Schedule restored phrases on the next corresponding bar. */
  setChimes(mask: number): void {
    this.chimes = mask;
    if (this.seq) this.seq.chimes = mask;
  }

  /** World-zone membership gives the field mix its settlement, summit and rooms. */
  setSoundPlace(id: string, arrived: boolean): void {
    if (id === 'storm_crown') this.atCrown = arrived;
    else if (id === 'kitewick') this.atWharf = arrived;
    else if (VAULT_ROOMS.has(id)) {
      if (arrived) this.vaultRooms.add(id);
      else this.vaultRooms.delete(id);
    }
  }

  /** Only new unread mail gets a sound. A restored inbox can still show its badge. */
  setReachUnread(unread: number, restored = false): void {
    if (restored || unread <= 0) this.reachAt = null;
    else if (unread > this.unread) this.reachAt = this.ctx?.currentTime ?? -1;
    this.unread = unread;
  }

  private updateReach(now: number): void {
    if (this.reachAt === null) return;
    if (this.reachAt < 0) this.reachAt = now;
    const age = now - this.reachAt;
    if (age > REACH_WAIT) {
      this.reachAt = null;
      return;
    }
    if (age < 0.28 || this.dialogue || this.stillness > 0.08 || now < this.foregroundUntil ||
      this.mood === 'title' || this.mood === 'none' || this.mood === 'combat' || this.mood === 'boss' || this.mood === 'flight') return;
    this.reachAt = null;
    this.play('reach_call');
  }

  /** Hoverboard hum. Speed, boost and descent shape its tone. */
  setBoard(active: boolean, speed01: number, boost: boolean, descent01 = 0): void {
    const b = this.beds;
    if (!b) return;
    b.board.active = !!active;
    b.board.speed = clamp01(speed01 || 0);
    b.board.boost = !!boost;
    b.board.descent = clamp01(descent01 || 0);
  }

  /** Free-fall roar. Call every frame. */
  setDive(amount01: number): void {
    const b = this.beds;
    if (!b) return;
    b.dive.amount = clamp01(amount01 || 0);
  }

  /** Crossfade the score to `mood` (~2.5 s, on the bar/beat grid). Repeated calls are free. */
  setMood(mood: MusicMood, opts?: { immediate?: boolean }): void {
    try {
      if (mood === 'crown' && !this.atCrown) mood = 'heights';
      else if (mood === 'explore' && this.atWharf) mood = 'village';
      this.mood = mood;
      this.seq?.setMood(mood, !!opts?.immediate);
    } catch {
      /* never throw */
    }
  }

  get currentMood(): MusicMood {
    return this.mood;
  }

  /** Trade the current song's ornaments on its next bar, without resetting the score. */
  setLanternTide(mode: LanternTideArrangement): void {
    if (mode === this.lanternTide) return;
    this.lanternTide = mode;
    if (this.seq) this.seq.lanternTide = mode;
  }

  /** One-shot musical stinger on top of the score (ducks the score while it plays). */
  sting(kind: StingKind): void {
    try {
      const { muted, master, music } = this.settings;
      if (!this.ready || muted || master === 0 || music === 0) return;
      this.seq?.sting(kind);
      this.foregroundUntil = Math.max(this.foregroundUntil, (this.ctx?.currentTime ?? 0) + 1.1);
    } catch {
      /* never throw */
    }
  }

  /** Drives the music sequencer, beds and voice cleanup. Call once per frame. */
  update(_dt: number): void {
    try {
      const ctx = this.ctx;
      if (!ctx || ctx.state !== 'running') return;
      const now = ctx.currentTime;
      this.eng?.updateMix(now, this.dialogue, this.stillness);
      this.seq?.update(now);
      if (this.beds) {
        this.beds.wind.engaged = this.windDriven && this.mood !== 'title';
        this.beds.wind.sheltered = this.vaultRooms.size > 0;
        this.beds.update(now);
      }
      this.updateReach(now);
      const vs = this.voices;
      for (let i = vs.length - 1; i >= 0; i--) {
        const v = vs[i];
        if (now > v.end + 0.05) {
          v.dispose();
          vs[i] = vs[vs.length - 1];
          vs.pop();
        }
      }
    } catch {
      /* never throw */
    }
  }

  /** Page hidden / game paused. */
  suspend(): void {
    try {
      this.userPaused = true;
      void this.ctx?.suspend().catch(() => undefined);
    } catch {
      /* never throw */
    }
  }

  /** Page shown / game resumed. */
  resume(): void {
    try {
      this.userPaused = false;
      if (this.ctx && !this.hidden) void this.ctx.resume().catch(() => undefined);
    } catch {
      /* never throw */
    }
  }

  /** Number of live sfx voices (debug overlay). */
  get voiceCount(): number {
    return this.voices.length;
  }
}

export const audio = new GameAudio();
