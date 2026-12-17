/**
 * Adaptive score: one Track per active mood, each with its own clock.
 * Bars are scheduled just ahead of the audio clock (lookahead); mood changes
 * start the new track on the outgoing track's next bar (or beat, for combat)
 * and crossfade, so nothing ever hard-cuts.
 */
import type { Engine, Lib } from '../engine';
import type { LanternTideArrangement, MusicMood, StingKind } from '../types';
import { chimeAnswer } from './chimes';
import { type MusicOut, playBass, playDrum, playLead, playPad, playPluck, playStacc } from './instruments';
import { lanternArrangement, playLanternPhrase } from './lantern';
import { type ChordEv, type DrumKind, drumVel, getSong, type NoteEv, type Song } from './score';
import { STINGS } from './stings';

/** schedule a bar once its start is this close (s) */
const LOOKAHEAD = 0.5;
const FADE = 2.5;
const DRUM_KINDS: readonly DrumKind[] = ['taiko', 'tom', 'frame', 'snare', 'shaker', 'click', 'swell', 'crash'];

type LeadMode = 'm' | 'c' | 'r' | 'u';

class Track implements MusicOut {
  readonly ctx: BaseAudioContext;
  readonly lib: Lib;
  readonly out: GainNode;
  readonly wet: GainNode;
  private readonly rev: GainNode;
  private readonly dly: GainNode;
  private readonly faders: readonly { param: AudioParam; level: number }[];
  nextBar: number;
  bar = 0;
  cycle = 0;
  lead: LeadMode = 'm';
  /** time after which no new bars are scheduled */
  stopAt = Infinity;
  fading = false;
  dead = false;
  private lastLeadMidi = -1;
  private lastLeadEnd = -1;
  private lastScheduledEnd = 0;
  private tideOut: (MusicOut & { out: GainNode }) | null = null;
  private tideAudible = false;

  constructor(private eng: Engine, readonly mood: MusicMood, readonly song: Song, start: number, fadeIn: number) {
    const ctx = (this.ctx = eng.ctx);
    this.lib = eng.lib;
    this.out = ctx.createGain();
    this.out.connect(eng.scoreBus);
    this.rev = ctx.createGain();
    this.rev.gain.value = song.def.reverb;
    this.out.connect(this.rev).connect(eng.scoreRev);
    this.wet = ctx.createGain();
    this.wet.connect(this.out);
    this.dly = ctx.createGain();
    this.faders = [{ param: this.out.gain, level: 1 }, { param: this.dly.gain, level: Math.min(1, song.def.delay * 2) }];
    for (const { param, level } of this.faders) {
      param.setValueAtTime(0, ctx.currentTime);
      param.setValueAtTime(0, start);
      param.linearRampToValueAtTime(level, start + fadeIn);
    }
    this.wet.connect(this.dly).connect(eng.scoreDly);
    this.nextBar = start;
    this.pickLead();
  }

  get barDur(): number {
    return this.song.spb * this.song.def.beats;
  }

  fadeOut(from: number, dur: number): void {
    if (this.fading) return;
    this.fading = true;
    const now = this.ctx.currentTime;
    for (const { param: p } of this.faders) {
      const fromLevel = p.value;
      p.cancelScheduledValues(now);
      p.setValueAtTime(fromLevel, now);
      if (from > now) p.setValueAtTime(fromLevel, from);
      p.linearRampToValueAtTime(0, Math.max(from, now) + dur);
    }
    this.stopAt = Math.max(from, now) + dur;
  }

  revive(): void {
    if (!this.fading) return;
    this.fading = false;
    this.stopAt = Infinity;
    const now = this.ctx.currentTime;
    for (const { param: p, level } of this.faders) {
      const fromLevel = p.value;
      p.cancelScheduledValues(now);
      p.setValueAtTime(fromLevel, now);
      p.linearRampToValueAtTime(level, now + 1);
    }
  }

  private pickLead(): void {
    const d = this.song.def;
    const plan = d.lead?.plan ?? 'r';
    let ch = plan[this.cycle % plan.length] as LeadMode | '?';
    if (ch === '?') ch = (['m', 'c', 'r', 'u'] as const)[Math.floor(Math.random() * 4)];
    if (ch === 'c' && !this.song.counter) ch = 'm';
    if (ch === 'u' && this.song.melodyMax + 12 > 93) ch = 'c';
    if (ch === 'c' && !this.song.counter) ch = 'm';
    this.lead = ch;
  }

  /** Returns false once the track is finished and disposed. */
  update(now: number, chimes: number, mode: LanternTideArrangement): boolean {
    if (this.dead) return false;
    if (this.tideOut && this.tideAudible !== (mode !== 'off')) {
      this.tideAudible = mode !== 'off';
      this.tideOut.out.gain.setTargetAtTime(this.tideAudible ? 1 : 0, now, 0.07);
    }
    if (this.nextBar < now - 0.05 && !this.fading) {
      // we stalled (tab throttled); resync to the clock rather than cramming
      this.nextBar = now + 0.05;
    }
    while (this.nextBar < now + LOOKAHEAD && this.nextBar < this.stopAt) {
      this.scheduleBar(this.nextBar, chimes, mode);
      this.nextBar += this.barDur;
      this.bar++;
      if (this.bar >= this.song.bars) {
        this.bar = this.song.def.loopFrom ?? 0;
        this.cycle++;
        this.pickLead();
      }
    }
    if (this.fading && now > this.stopAt + 0.2 && now > this.lastScheduledEnd) {
      this.dispose();
      return false;
    }
    return true;
  }

  dispose(): void {
    if (this.dead) return;
    this.dead = true;
    try {
      this.out.disconnect();
      this.wet.disconnect();
      this.rev.disconnect();
      this.dly.disconnect();
      this.tideOut?.out.disconnect();
    } catch {
      /* ignore */
    }
  }

  private chordAt(chords: ChordEv[], beat: number): ChordEv {
    let c = chords[0];
    for (let i = 1; i < chords.length; i++) if (chords[i].t <= beat + 1e-6) c = chords[i];
    return c;
  }

  private scheduleBar(t0: number, chimes: number, mode: LanternTideArrangement): void {
    const s = this.song;
    const d = s.def;
    const spb = s.spb;
    const chords = s.chords[this.bar];
    const rnd = Math.random;
    this.lastScheduledEnd = t0 + this.barDur + 3;

    // pad + bass, per chord
    for (const ev of chords) {
      const t = t0 + ev.t * spb;
      if (d.pad && !ev.tie) playPad(this, t, ev.run * spb, ev.notes, d.pad.inst, d.pad.gain, d.pad.cutoff, d.pad.attack);
      const b = d.bass;
      if (!b) continue;
      switch (b.style) {
        case 'hold':
          if (!ev.tie) playBass(this, t, ev.run * spb, ev.bass, b.gain, !!b.pluck);
          break;
        case 'drone':
          if (!ev.tie) playBass(this, t, ev.run * spb, ev.bass, b.gain, false, true);
          break;
        case 'root':
          playBass(this, t, Math.min(ev.d, 2) * spb, ev.bass, b.gain, !!b.pluck);
          break;
        case 'waltz':
          playBass(this, t, spb * 0.9, ev.bass, b.gain, !!b.pluck);
          break;
        case 'pulse':
          for (let k = 0; k < ev.d * 2; k++) {
            const acc = k % 2 === 0 ? 1 : 0.6;
            const m = k === 3 || k === 7 ? ev.bass + 12 : ev.bass;
            playBass(this, t + k * spb * 0.5, spb * 0.4, m, b.gain * acc, !!b.pluck);
          }
          break;
      }
    }

    // arpeggios / ostinati
    if (d.arps && mode === 'off') {
      for (const a of d.arps) {
        const stepBeats = d.beats / a.per;
        const dest = a.wet ? this.wet : this.out;
        let i = 0;
        let pos = 0;
        const src = a.steps;
        // walk the space-separated tokens without allocating
        while (pos < src.length && i < a.per) {
          while (src[pos] === ' ') pos++;
          if (pos >= src.length) {
            pos = 0;
            continue;
          }
          let end = pos;
          while (end < src.length && src[end] !== ' ') end++;
          if (src[pos] !== '-') {
            const beat = i * stepBeats;
            const ev = this.chordAt(chords, beat);
            const ladder = a.all ? ev.all : ev.upper;
            const t = t0 + beat * spb + (rnd() - 0.5) * 0.012;
            let num = 0;
            for (let k = pos; k <= end; k++) {
              const ch = k < end ? src.charCodeAt(k) : 43; // '+'
              if (ch === 43) {
                const m = ladder[num % ladder.length] + 12 * (a.oct ?? 0);
                const g = a.gain * (0.85 + rnd() * 0.3);
                if (a.inst === 'stacc') playStacc(this, t, m, g, stepBeats * spb * 0.7);
                else playPluck(this, t, m, a.inst, g, dest);
                num = 0;
              } else num = num * 10 + (ch - 48);
            }
          }
          pos = end;
          i++;
          if (pos >= src.length && i < a.per) pos = 0; // pattern shorter than the bar: repeat
        }
      }
    }

    // lead
    const lead = d.lead;
    const tideAnswer = mode !== 'off' && d.chimeAnswers ? chimeAnswer(this.bar, chimes) : undefined;
    if (mode !== 'off' && !tideAnswer) {
      if (!this.tideOut) {
        const gain = this.ctx.createGain();
        gain.connect(this.wet);
        this.tideOut = { ctx: this.ctx, lib: this.lib, out: gain, wet: gain };
        this.tideAudible = true;
      }
      playLanternPhrase(this.tideOut, mode, t0, this.bar, d.beats, spb, chords);
    } else if (lead && (this.lead !== 'r' || tideAnswer)) {
      const line: NoteEv[][] | null = this.lead === 'c' ? s.counter : s.melody;
      const answer = tideAnswer ?? (d.chimeAnswers && this.lead !== 'c' ? chimeAnswer(this.bar, chimes) : undefined);
      const notes = answer ?? line?.[this.bar];
      if (notes) {
        const shift = 12 * (lead.oct ?? 0) + (!tideAnswer && this.lead === 'u' ? 12 : 0);
        for (const n of notes) {
          const t = t0 + n.t * spb + (rnd() - 0.5) * 0.01;
          const dur = n.d * spb * 0.94;
          const m = n.midi + shift;
          const legato = Math.abs(t - this.lastLeadEnd) < spb * 0.12 ? this.lastLeadMidi : -1;
          playLead(this, t, dur, m, lead.inst, lead.gain, legato);
          this.lastLeadMidi = m;
          this.lastLeadEnd = t + n.d * spb;
        }
      }
    }

    // drums
    if (d.drums && (d.drumsUntil === undefined || this.bar < d.drumsUntil)) {
      const pat = d.fill && this.bar % 4 === 3 ? d.fill : d.drums;
      const dg = (d.drumGain ?? 0.6) * (mode === 'eclipse' ? 0.38 : mode === 'voyage' ? 0.75 : 1);
      for (const kind of DRUM_KINDS) {
        const str = pat[kind];
        if (!str) continue;
        const step = (d.beats / str.length) * spb;
        for (let i = 0; i < str.length; i++) {
          const v = drumVel(str[i]);
          if (v <= 0) continue;
          const jitter = kind === 'swell' ? 0 : (rnd() - 0.5) * 0.008;
          const len = kind === 'swell' ? this.barDur - i * step : 1;
          playDrum(this, t0 + i * step + jitter, kind, v * dg * (0.92 + rnd() * 0.16), len);
        }
      }
    }

    // sparkles: soft high kalimba notes drifting into the echo
    if (d.sparkle && mode === 'off') {
      for (let b = 0; b < d.beats; b++) {
        if (rnd() >= d.sparkle) continue;
        const ev = this.chordAt(chords, b);
        const m = ev.upper[Math.floor(rnd() * ev.upper.length)] + 24;
        if (m > 98) continue;
        playPluck(this, t0 + (b + 0.5) * spb, m, 'tine', 0.06 + rnd() * 0.04, this.wet);
      }
    }
  }
}

export class Sequencer {
  private tracks: Track[] = [];
  mood: MusicMood = 'none';
  chimes = 0;
  lanternTide: LanternTideArrangement = 'off';
  private stingOut: MusicOut;

  constructor(private eng: Engine) {
    const ctx = eng.ctx;
    const wet = ctx.createGain();
    wet.connect(eng.stingBus);
    const dl = ctx.createGain();
    dl.gain.value = 0.5;
    wet.connect(dl).connect(eng.musicDlyIn);
    const rv = ctx.createGain();
    rv.gain.value = 0.5;
    eng.stingBus.connect(rv).connect(eng.musicRevIn);
    this.stingOut = { ctx, lib: eng.lib, out: eng.stingBus, wet };
  }

  private current(): Track | null {
    for (let i = this.tracks.length - 1; i >= 0; i--) if (!this.tracks[i].fading && !this.tracks[i].dead) return this.tracks[i];
    return null;
  }

  setMood(mood: MusicMood, immediate = false): void {
    if (mood === this.mood) return;
    this.mood = mood;
    const now = this.eng.ctx.currentTime;
    const cur = this.current();
    const urgent = mood === 'combat' || mood === 'boss';
    const opening = cur?.mood === 'title';

    if (mood === 'none') {
      cur?.fadeOut(now, immediate ? 0.3 : FADE);
      return;
    }

    // flicker back to a mood that is still fading out: just bring it back
    for (const tr of this.tracks) {
      if (tr.mood === mood && tr.fading && !tr.dead && tr.nextBar < tr.stopAt) {
        tr.revive();
        cur?.fadeOut(now, immediate ? 0.3 : FADE);
        this.tracks.splice(this.tracks.indexOf(tr), 1);
        this.tracks.push(tr);
        return;
      }
    }

    let start = now + 0.06;
    if (cur && !immediate) {
      // align to the outgoing track's grid: next bar, or next beat when urgent / far away
      const target = now + 0.06;
      const bar = cur.barDur;
      const beat = cur.song.spb;
      const anchor = cur.nextBar;
      const nextBar = anchor + Math.ceil((target - anchor) / bar) * bar;
      const nextBeat = anchor + Math.ceil((target - anchor) / beat) * beat;
      start = urgent || opening || nextBar - now > 2.2 ? nextBeat : nextBar;
    }
    const song = getSong(mood);
    const fadeIn = immediate ? 0.25 : urgent ? 0.6 : opening ? 1.15 : FADE;
    cur?.fadeOut(start, immediate ? 0.3 : opening ? 0.95 : FADE);
    const tr = new Track(this.eng, mood, song, start, fadeIn);
    this.tracks.push(tr);
    this.eng.setMusicDelay(song.def.delayBeats * song.spb);
    // keep it cheap: never more than three tracks alive
    while (this.tracks.length > 3) this.tracks.shift()!.dispose();
  }

  sting(kind: StingKind): void {
    const s = STINGS[kind];
    this.eng.duck(s.duck, s.hold, 1.2);
    s.play(this.stingOut, this.eng.ctx.currentTime + 0.04);
  }

  update(now: number): void {
    const mode = lanternArrangement(this.mood, this.lanternTide);
    for (let i = this.tracks.length - 1; i >= 0; i--) {
      const track = this.tracks[i];
      const trackMode = lanternArrangement(track.mood, mode);
      if (!track.update(now, this.chimes, trackMode)) this.tracks.splice(i, 1);
    }
  }

  stopAll(): void {
    for (const t of this.tracks) t.dispose();
    this.tracks.length = 0;
  }
}
