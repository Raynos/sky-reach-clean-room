import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Engine } from '../../src/core/audio/engine';
import * as instruments from '../../src/core/audio/music/instruments';
import { lanternArrangement } from '../../src/core/audio/music/lantern';
import { getSong } from '../../src/core/audio/music/score';
import { Sequencer } from '../../src/core/audio/music/sequencer';

vi.mock('../../src/core/audio/music/instruments', () => ({
  playBass: vi.fn(), playDrum: vi.fn(), playLead: vi.fn(), playPad: vi.fn(),
  playPluck: vi.fn(), playStacc: vi.fn(),
}));

function sequence() {
  const gain = () => ({
    connect(node: unknown) { return node; },
    disconnect() {},
    gain: {
      value: 1, setValueAtTime() {}, linearRampToValueAtTime() {},
      setTargetAtTime: vi.fn(), cancelScheduledValues() {},
    },
  });
  const clock = { currentTime: 0, createGain: gain };
  const engine = {
    ctx: clock, lib: {}, scoreBus: gain(), scoreDly: gain(), scoreRev: gain(),
    stingBus: gain(), musicDlyIn: gain(), musicRevIn: gain(), setMusicDelay: vi.fn(),
  };
  const seq = new Sequencer(engine as unknown as Engine);
  const tick = (t: number) => { clock.currentTime = t; seq.update(t); };
  return { seq, tick, engine };
}

describe('Lantern Tide score', () => {
  beforeEach(() => vi.clearAllMocks());

  it('keeps the flight bar grid and earned Chime answer while the arrangement changes', () => {
    const { seq, tick, engine } = sequence();
    const { spb, def } = getSong('flight');
    const first = 0.06, bar = spb * def.beats;
    seq.chimes = 1;
    seq.setMood('flight', true);
    tick(0);
    expect(instruments.playPluck).toHaveBeenCalled();
    vi.clearAllMocks();
    seq.lanternTide = 'eclipse';
    tick(first + bar - 0.49);
    expect(vi.mocked(instruments.playLead).mock.calls.map(call => call[3])).toEqual([62, 69, 74]);
    expect(instruments.playPluck).not.toHaveBeenCalled();

    seq.lanternTide = 'voyage';
    tick(first + bar * 2 - 0.49);
    const plucks = vi.mocked(instruments.playPluck).mock.calls;
    expect(plucks[0][1]).toBeCloseTo(first + bar * 2, 8);
    expect(plucks.map(call => call[3])).toEqual(['tine','zither','zither','zither','zither','zither']);
    expect(engine.setMusicDelay).not.toHaveBeenCalled();
  });

  it('yields to boss combat even while the voyager score is active', () => {
    const { seq, tick } = sequence();
    seq.lanternTide = 'voyage';
    seq.setMood('flight', true);
    tick(0);
    const zither = vi.mocked(instruments.playPluck).mock.calls.find(call => call[3] === 'zither');
    expect(zither).toBeDefined();
    vi.clearAllMocks();

    seq.setMood('boss');
    tick(0.6);
    expect(zither![0].out).toHaveProperty('gain.setTargetAtTime');
    expect((zither![0].out as GainNode).gain.setTargetAtTime).toHaveBeenCalledWith(0, 0.6, 0.07);
    expect(vi.mocked(instruments.playPluck).mock.calls.some(call => call[3] === 'zither')).toBe(false);
    for (const mood of ['title', 'combat', 'dungeon', 'boss', 'victory', 'none'] as const) {
      expect(lanternArrangement(mood, 'voyage')).toBe('off');
    }
  });
});
