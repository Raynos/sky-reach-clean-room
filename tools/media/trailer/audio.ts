/**
 * The trailer soundtrack, rendered offline from the game's own audio code: its
 * mix (Engine: buses, reverb, delays, compressor, limiter), its adaptive score
 * (Sequencer, with the song data and stingers), and its effect recipes (SFX,
 * played through Voice) on an OfflineAudioContext. Nothing recorded, nothing
 * from outside the game.
 *
 * Served by a Vite dev server as /tools/media/trailer/audio.html;
 * trailer/render.mjs calls `renderEdit('trailer-30', postUrl)` and the page posts a
 * 48 kHz 16-bit stereo WAV to serve.mjs. The edit (tempo, score states and
 * effect cues by beat) is trailer/cuts.json.
 *
 * Wall-clock code in the game's audio (setTimeout, performance.now) does not
 * run offline: schedule everything on the context's clock.
 */
import { Engine } from '../../../src/core/audio/engine';
import { Sequencer } from '../../../src/core/audio/music/sequencer';
import { SFX } from '../../../src/core/audio/sfx';
import type { MusicMood, SfxName, StingKind } from '../../../src/core/audio/types';
import { Voice, type VoiceHost } from '../../../src/core/audio/voice';

const SR = 48000;
/** a score state takes this long to start after it is set: switch this much early */
const LEAD = 0.06;

interface Cue { at: number; sfx: string; gain?: number; pm?: number }
interface Edit { beats: number; music: { at: number; state: string }[]; cues: Cue[] }

/** what the game's audio code must offer the renderer */
interface Sound {
  /** play effect `name` at `when` seconds on the context clock; false when it does not exist */
  cue(name: string, when: number, opts: { gain: number; pm: number }): boolean;
  /** switch the score to `state` now, and render it ahead until `until` seconds */
  music(state: string, until: number): void;
}

/**
 * The game's own mix on `ctx`, at trailer levels: the score is lifted over its in-game trim
 * (it plays under ambience there), the effects sit a little under it.
 */
function buildSound(ctx: OfflineAudioContext): Sound {
  // the engine and the sequencer read currentTime when they schedule: a clock wound by hand
  let t = 0;
  const clock = new Proxy(ctx, {
    get(target, k) {
      if (k === 'currentTime') return t;
      const v = Reflect.get(target, k, target);
      return typeof v === 'function' ? v.bind(target) : v;
    },
  }) as BaseAudioContext;
  const eng = new Engine(clock);
  eng.setVolumes(0.9, 2.6, 0.7);
  const seq = new Sequencer(eng);
  const host: VoiceHost = { ctx, lib: eng.lib, revIn: eng.sfxRevIn, dlyIn: eng.sfxDlyIn, duck: () => {} };
  return {
    cue(name, when, o) {
      if (name.startsWith('sting:')) {
        t = when;
        seq.sting(name.slice(6) as StingKind);
        return true;
      }
      const r = SFX[name as SfxName];
      if (!r) return false;
      const v = new Voice(host, ctx, when + 0.005);
      v.rate = o.pm;
      v.power = 0.6;
      v.out.gain.value = r.vol * o.gain;
      v.out.connect(eng.sfxBus);
      r.fn(v, v.power);
      v.rev(r.rev ?? 0.08);
      if (r.dly) v.dly(r.dly);
      return true;
    },
    music(state, until) {
      t = ctx.currentTime;
      seq.setMood(state as MusicMood);
      for (; t < until; t += 0.05) seq.update(t);
    },
  };
}

async function renderEdit(id: string, post: string): Promise<string> {
  const cuts = await (await fetch('./cuts.json')).json();
  const e: Edit = cuts.edits[id], beat = 60 / cuts.bpm, len = e.beats * beat;
  const ctx = new OfflineAudioContext(2, Math.ceil(SR * len), SR);
  const snd = buildSound(ctx);
  const missing: string[] = [];
  for (const c of e.cues) if (!snd.cue(c.sfx, Math.max(0, c.at * beat), { gain: c.gain ?? 1, pm: c.pm ?? 1 })) missing.push(c.sfx);
  // the score: each state from its beat to the next, switched on the audio clock
  const music = [...e.music].sort((a, b) => a.at - b.at);
  for (let i = 0; i < music.length; i++) {
    const m = music[i], at = Math.max(0, m.at * beat - LEAD), until = i + 1 < music.length ? music[i + 1].at * beat - LEAD : len;
    const go = (): void => snd.music(m.state, Math.max(until, at + 0.01));
    if (at <= 0) go();
    else void ctx.suspend((Math.round((at * SR) / 128) * 128) / SR).then(() => { go(); void ctx.resume(); });
  }
  const buf = await ctx.startRendering();
  // 16-bit PCM WAV
  const n = buf.length, L = buf.getChannelData(0), R = buf.getChannelData(1);
  const out = new DataView(new ArrayBuffer(44 + n * 4));
  const str = (o: number, s: string): void => { for (let i = 0; i < s.length; i++) out.setUint8(o + i, s.charCodeAt(i)); };
  str(0, 'RIFF'); out.setUint32(4, 36 + n * 4, true); str(8, 'WAVE'); str(12, 'fmt ');
  out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, 2, true); out.setUint32(24, SR, true);
  out.setUint32(28, SR * 4, true); out.setUint16(32, 4, true); out.setUint16(34, 16, true); str(36, 'data'); out.setUint32(40, n * 4, true);
  let peak = 0;
  for (let i = 0; i < n; i++) {
    const l = Math.max(-1, Math.min(1, L[i])), r = Math.max(-1, Math.min(1, R[i]));
    peak = Math.max(peak, Math.abs(l), Math.abs(r));
    out.setInt16(44 + i * 4, l * 32767, true); out.setInt16(46 + i * 4, r * 32767, true);
  }
  await fetch(post, { method: 'POST', body: new Blob([out.buffer]) });
  return JSON.stringify({ seconds: len, peakDb: Math.round(200 * Math.log10(peak + 1e-9)) / 10, missing });
}

(window as unknown as { renderEdit: typeof renderEdit }).renderEdit = renderEdit;
