import { describe, expect, it, vi } from 'vitest';
import { GameAudio } from '../../src/core/audio';
import { makeRng, renderCrackle, renderImpulse, renderNoise, renderPluck, renderTine } from '../../src/core/audio/dsp';
import { DuckEnvelope } from '../../src/core/audio/engine';
import { chimeAnswer, chimeMask } from '../../src/core/audio/music/chimes';
import { drumVel, getSong, parseChords, parseLine, SONGS } from '../../src/core/audio/music/score';
import { SFX } from '../../src/core/audio/sfx';
import { SFX_NAMES } from '../../src/core/audio/types';
import { midiToFreq, noteToMidi, sanitizeSettings, spatialize, type Spatial } from '../../src/core/audio/util';

describe('util', () => {
  it('converts notes', () => {
    expect(noteToMidi('A4')).toBe(69);
    expect(noteToMidi('C4')).toBe(60);
    expect(noteToMidi('F#5')).toBe(78);
    expect(noteToMidi('Bb3')).toBe(58);
    expect(Number.isNaN(noteToMidi('H2'))).toBe(true);
    expect(midiToFreq(69)).toBeCloseTo(440);
  });

  it('pans right of the listener to the right and attenuates with distance', () => {
    const o: Spatial = { gain: 0, pan: 0, dist: 0, behind: 0 };
    // facing north (-z): east (+x) is to the right
    spatialize(0, 0, 0, 0, -1, 10, 0, 0, o);
    expect(o.pan).toBeGreaterThan(0.5);
    spatialize(0, 0, 0, 0, -1, -10, 0, 0, o);
    expect(o.pan).toBeLessThan(-0.5);
    // facing east: north is to the left
    spatialize(0, 0, 0, 1, 0, 0, 0, -10, o);
    expect(o.pan).toBeLessThan(-0.5);
    spatialize(0, 0, 0, 0, -1, 0, 0, -3, o);
    const near = o.gain;
    spatialize(0, 0, 0, 0, -1, 0, 0, -40, o);
    const far = o.gain;
    spatialize(0, 0, 0, 0, -1, 0, 0, -200, o);
    expect(near).toBe(1);
    expect(far).toBeLessThan(near);
    expect(far).toBeGreaterThan(0);
    expect(o.gain).toBe(0);
    spatialize(0, 0, 0, 0, -1, 0, 0, 10, o);
    expect(o.behind).toBeGreaterThan(0.5);
  });

  it('sanitizes settings', () => {
    expect(sanitizeSettings(null)).toEqual({ master: 0.9, music: 0.7, sfx: 0.9, muted: false });
    expect(sanitizeSettings({ master: 3, music: -1, sfx: 'x', muted: true })).toEqual({ master: 1, music: 0, sfx: 0.9, muted: true });
  });
});

describe('dsp', () => {
  const sr = 22050;
  it('renders bounded, finite noise', () => {
    for (const k of ['white', 'pink', 'brown'] as const) {
      const b = renderNoise(k, 8000, makeRng(1));
      let peak = 0;
      for (const v of b) {
        expect(Number.isFinite(v)).toBe(true);
        peak = Math.max(peak, Math.abs(v));
      }
      expect(peak).toBeCloseTo(0.95, 2);
    }
    expect(renderCrackle(sr, 0.5, makeRng(2)).length).toBe(Math.floor(sr * 0.5));
  });

  it('renders a stereo impulse that decays', () => {
    const [l, r] = renderImpulse(sr, 1, makeRng(3));
    expect(l.length).toBe(sr);
    const rms = (a: Float32Array, s: number, e: number): number => {
      let x = 0;
      for (let i = s; i < e; i++) x += a[i] * a[i];
      return Math.sqrt(x / (e - s));
    };
    expect(rms(l, 1000, 3000)).toBeGreaterThan(rms(l, sr - 3000, sr - 1000) * 5);
    expect(rms(r, 1000, 3000)).toBeGreaterThan(0);
  });

  it('tunes the plucked string accurately', () => {
    for (const midi of [57, 69, 81, 93]) {
      const f = midiToFreq(midi);
      const b = renderPluck(f, 44100, 0.6, 0.5, 2, makeRng(midi));
      // pitch by autocorrelation around the expected period
      const p = 44100 / f;
      let best = -Infinity;
      let bestLag = 0;
      for (let lag = Math.floor(p * 0.9); lag <= Math.ceil(p * 1.1); lag++) {
        let s = 0;
        for (let i = 4000; i < 12000; i++) s += b[i] * b[i + lag];
        if (s > best) {
          best = s;
          bestLag = lag;
        }
      }
      expect(Math.abs(bestLag - p)).toBeLessThan(1.01);
    }
    const t = renderTine(880, sr, 0.5);
    expect(t.every(Number.isFinite)).toBe(true);
  });

  it('preserves the sampled tone and attack of the cached instruments', () => {
    const tine = renderTine(880, 48000, 1.2);
    const pluck = renderPluck(329.63, 48000, 3.03, 0.55, 2.73, makeRng(33));
    expect(tine[77]).toBeCloseTo(0.26103, 5);
    expect(tine[2959]).toBeCloseTo(0.548704, 5);
    expect(tine[37860]).toBeCloseTo(0.098975, 5);
    expect(pluck[77]).toBeCloseTo(0.453434, 5);
    expect(pluck[2959]).toBeCloseTo(0.169133, 5);
    expect(pluck[37860]).toBeCloseTo(-0.015305, 5);
  });
});

describe('score', () => {
  it('parses melodies and chords', () => {
    const { bars, sums } = parseLine('A4:1 r:1 D5:2 | E5:4');
    expect(bars.length).toBe(2);
    expect(bars[0].map((n) => n.midi)).toEqual([69, 74]);
    expect(bars[0][1].t).toBe(2);
    expect(sums).toEqual([4, 4]);
    const ch = parseChords('D3 A3 F#4 | D3 A3 F#4 | G2 D3 B3 / A2 E3 C#4', 4);
    expect(ch[1][0].tie).toBe(true);
    expect(ch[0][0].run).toBe(8);
    expect(ch[2].length).toBe(2);
    expect(ch[2][1].t).toBe(2);
    expect(ch[2][1].bass).toBe(45);
  });

  it('fills just the corresponding answers in the opening tune for the chimes actually owned', () => {
    const bars = [1, 3, 7];
    for (const name of ['title', 'explore', 'flight'] as const) {
      const song = getSong(name);
      expect(song.def.chimeAnswers).toBe(true);
      for (const bar of bars) expect(song.melody?.[bar]).toEqual([]);
    }
    expect(bars.map(bar => chimeAnswer(bar, 0))).toEqual([undefined, undefined, undefined]);
    const tides = chimeMask(['chime_tides']);
    expect(bars.map(bar => chimeAnswer(bar, tides)?.map(n => n.midi))).toEqual([undefined, [69, 66, 71, 69], undefined]);
    expect(bars.map(bar => chimeAnswer(bar, 7)?.map(n => n.midi))).toEqual([[62, 69, 74], [69, 66, 71, 69], [74, 76, 81, 86]]);
    for (const bar of bars) expect(chimeAnswer(bar, 7)?.reduce((sum, note) => sum + note.d, 0)).toBe(4);
    expect(getSong('crown').chords).not.toEqual(getSong('heights').chords);
  });

  for (const [mood, def] of Object.entries(SONGS)) {
    it(`"${mood}" is well-formed`, () => {
      const song = getSong(mood as keyof typeof SONGS);
      expect(song.bars).toBeGreaterThan(0);
      for (const src of [def.melody, def.counter]) {
        if (!src) continue;
        const { bars, sums } = parseLine(src);
        expect(bars.length).toBe(song.bars);
        for (const s of sums) expect(s).toBeCloseTo(def.beats, 6);
      }
      for (const bar of song.chords) {
        let total = 0;
        for (const c of bar) total += c.d;
        expect(total).toBeCloseTo(def.beats, 6);
        for (const c of bar) expect(c.upper.length).toBeGreaterThan(0);
      }
      for (const a of def.arps ?? []) expect(a.steps.trim().length).toBeGreaterThan(0);
      for (const pat of [def.drums, def.fill]) {
        for (const str of Object.values(pat ?? {})) {
          expect(str.length % def.beats).toBe(0);
          for (const c of str) expect(c === '.' || drumVel(c) > 0).toBe(true);
        }
      }
      expect(def.loopFrom ?? 0).toBeLessThan(song.bars);
      // the lead stays in a singable range
      if (song.melody) for (const b of song.melody) for (const n of b) expect(n.midi).toBeGreaterThanOrEqual(60);
    });
  }
});

describe('mix focus', () => {
  it('keeps the settlement and Crown arrangements tied to their real locations', () => {
    const audio = new GameAudio();
    audio.setMood('crown');
    expect(audio.currentMood).toBe('heights');
    audio.setSoundPlace('storm_crown', true);
    audio.setMood('crown');
    expect(audio.currentMood).toBe('crown');
    audio.setSoundPlace('storm_crown', false);
    audio.setMood('crown');
    expect(audio.currentMood).toBe('heights');
    audio.setSoundPlace('kitewick', true);
    audio.setMood('explore');
    expect(audio.currentMood).toBe('village');
    audio.setMood('combat');
    expect(audio.currentMood).toBe('combat');
    audio.setSoundPlace('kitewick', false);
    audio.setMood('explore');
    expect(audio.currentMood).toBe('explore');
  });

  it('preserves shelter through overlapping vault rooms and lifts it on exit', () => {
    const audio = new GameAudio();
    const wind = { engaged: true, sheltered: false };
    Object.assign(audio, { ctx: { state: 'running', currentTime: 1 }, beds: { wind, update() {} } });
    audio.setSoundPlace('rootvault_g1', true);
    audio.setSoundPlace('rootvault_g2', true);
    audio.setSoundPlace('rootvault_g1', false);
    audio.setMood('boss');
    audio.update(1 / 30);
    expect(wind.sheltered).toBe(true);
    audio.setSoundPlace('rootvault_g2', false);
    audio.update(1 / 30);
    expect(wind.sheltered).toBe(false);
  });

  it('returns each cue on its own release when a short strong tell overlaps a longer, softer one', () => {
    const duck = new DuckEnvelope();
    expect(duck.gainAt(0)).toBe(1);
    duck.add(0, 0.3, 0.4, 0.4);
    duck.add(0.2, 0.7, 1, 0.4);
    expect(duck.gainAt(0.25)).toBeCloseTo(0.3);
    expect(duck.gainAt(0.6)).toBeCloseTo(0.7);
    expect(duck.gainAt(1.35)).toBeGreaterThan(0.85);
    expect(duck.gainAt(1.7)).toBe(1);
  });

  it('holds one Reach whisper through combat and a conversation and cancels read or old mail', () => {
    const audio = new GameAudio();
    const clock = { state: 'running', currentTime: 1 };
    Object.assign(audio, { ctx: clock });
    const play = vi.spyOn(audio, 'play').mockImplementation(() => undefined);
    const tick = (at: number) => { clock.currentTime = at; audio.update(1 / 30); };

    audio.setMood('combat');
    audio.setReachUnread(1);
    tick(3);
    audio.setMood('explore');
    audio.setDialogue(true);
    tick(5);
    expect(play).not.toHaveBeenCalled();
    audio.setDialogue(false);
    tick(6);
    audio.setReachUnread(1);
    tick(8);
    expect(play.mock.calls).toEqual([['reach_call']]);

    audio.setReachUnread(0);
    audio.setReachUnread(1, true);
    tick(9);
    audio.setReachUnread(0);
    audio.setReachUnread(1);
    audio.setReachUnread(0);
    tick(10);
    audio.setReachUnread(1);
    audio.setMood('flight');
    tick(26);
    audio.setMood('explore');
    tick(27);
    expect(play).toHaveBeenCalledTimes(1);
  });
});

describe('sfx table', () => {
  it('covers every SfxName with sane levels', () => {
    for (const n of SFX_NAMES) {
      const r = SFX[n];
      expect(r, n).toBeTruthy();
      expect(r.vol).toBeGreaterThan(0);
      expect(r.vol).toBeLessThanOrEqual(1);
    }
    expect(Object.keys(SFX).length).toBe(SFX_NAMES.length);
  });
});
