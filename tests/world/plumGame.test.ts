import { Group, Mesh, Vector3 } from 'three';
import { expect, it, vi } from 'vitest';
import { bus, type GameEvents } from '../../src/core/events';
import type { Game } from '../../src/game/game';
import type { Neighbour } from '../../src/world/kitewick/neighbour';
import type { Overheard } from '../../src/world/kitewick/overheard';
import { PlumGame } from '../../src/world/kitewick/plums';
import { makeRig } from '../director/helpers';

const DT = 1 / 60;
const PLUM_SEAL = 'kitewick_plum_rally';

function neighbours(): Neighbour[] {
  return Array.from({ length: 10 }, () => {
    const pos = new Vector3(), grip = new Vector3();
    return {
      pos, grip, show() {}, hold() {},
      palm(x: number, y: number, z: number) { return grip.set(x, y, z).add(pos); },
    } as unknown as Neighbour;
  });
}

it('starts at the live Kitewick prompt, drops a pending return on departure, and pays once on the third contact', () => {
  const r = makeRig();
  const deck = new Group();
  deck.position.set(84, 268, -17);
  deck.rotation.y = 1.2;
  const platform = {
    id: 'kitewick_deck',
    carry: () => 0,
    velocityAt: (_pos: Vector3, out: Vector3) => out.set(0, 0, 0),
  };
  const player = Object.assign(r.player, {
    grounded: true, firstPerson: false, launched: false, isSwinging: true, root: new Group(),
  });
  const celebrate = vi.fn();
  const flutter = vi.fn(), burst = vi.fn();
  const offs: (() => void)[] = [];
  const zone = {
    time: 0,
    kitewick: { node: deck, platform },
    npcs: { celebrate },
    listen<K extends keyof GameEvents>(event: K, fn: (payload: GameEvents[K]) => void) {
      offs.push(bus.on(event, fn));
    },
  };
  const goldenCue = new Set<string>();
  const game = {
    player, zone, sites: r.sites, rpg: r.rpg, director: r.director,
    fx: { fx: { burst, ring: vi.fn(), flutter } },
    hud: { root: { classList: {
      toggle(key: string, shown: boolean) {
        if (shown) goldenCue.add(key);
        else goldenCue.delete(key);
      },
    } } },
  } as unknown as Game;
  const plaza = new Group();
  deck.add(plaza);
  const play = new PlumGame(game, plaza, { item: () => new Mesh(), change() {} }, neighbours());
  const prompt = r.sites.interactable('plum_rally')!;
  const chat = { offer() {} } as unknown as Overheard;
  const rider = new Vector3();
  const eye = new Vector3(-13, 3, 3);
  const frame = () => {
    zone.time += DT;
    r.run(DT);
    deck.worldToLocal(rider.copy(player.pos));
    play.pose(DT, 0, eye, rider, chat);
  };
  const until = (condition: () => boolean) => {
    for (let i = 0; i < 240 && !condition(); i++) frame();
    expect(condition(), `prompt reads '${prompt.verb} ${prompt.name}'`).toBe(true);
  };
  const stand = (offset = 0) => {
    player.platform = platform;
    player.pos.copy(deck.localToWorld(prompt.local!.clone().add(new Vector3(offset, 0, 0))));
    player.root.position.copy(player.pos);
    frame();
  };
  const press = () => { r.press(); frame(); };
  const tapAndFan = () => {
    r.press();
    const hit = { tag: 'fan', hits: 0, origin: player.pos.clone(), dir: new Vector3(1, 0, 0), range: 3, arcDeg: 75, final: true };
    bus.emit('playerSwingHit', hit);
    bus.emit('playerSwingHit', hit);
    frame();
  };
  const returnThree = () => {
    press();
    for (let count = 1; count <= 3; count++) {
      until(() => prompt.verb === 'Return now');
      expect(goldenCue.has('plum-gold')).toBe(true);
      tapAndFan();
      expect(prompt.name).toBe(`${count - 1}/3`);
      until(() => prompt.name === `${count}/3`);
      expect(goldenCue.size).toBe(0);
    }
  };

  try {
    const marks = r.rpg.marks;
    stand(prompt.radius + 0.12);
    expect(r.director.prompt).toBeNull();
    press();
    expect(prompt.verb).toBe('Play');
    deck.position.add(new Vector3(-6, 21, 80));
    deck.rotation.y += 0.64;
    stand(prompt.radius - 0.12);
    expect(r.director.prompt?.id).toBe('plum_rally');
    press();
    expect(prompt.verb).toBe('Wait for gold');
    until(() => prompt.verb === 'Return now');
    tapAndFan();
    expect(prompt.name).toBe('0/3');
    stand(prompt.radius + 0.15);
    expect(prompt.verb).toBe('Play');
    expect(goldenCue.size).toBe(0);
    expect(burst).not.toHaveBeenCalled();
    expect(r.rpg.marks).toBe(marks);

    stand();
    returnThree();
    expect(burst).toHaveBeenCalledTimes(3);
    expect(flutter).toHaveBeenCalledTimes(1);
    expect(r.rpg.flag(PLUM_SEAL)).toBe(1);
    expect(r.rpg.marks).toBe(marks + 15);
    // Leaving at contact preserves the reward even before the cheer.
    player.platform = null;
    frame();
    expect(prompt.verb).toBe('Play');
    expect(r.director.prompt).toBeNull();

    stand();
    returnThree();
    until(() => prompt.verb === 'Three!');
    for (let i = 0; i < 4; i++) tapAndFan();
    expect(burst).toHaveBeenCalledTimes(6);
    expect(flutter).toHaveBeenCalledTimes(2);
    expect(celebrate.mock.calls.map(([id]) => id)).toEqual(['tam', 'ora', 'maren', 'tam', 'ora', 'maren']);
    expect(r.rpg.marks).toBe(marks + 15);
    until(() => prompt.verb === 'Play');
    expect(goldenCue.size).toBe(0);
  } finally {
    play.off();
    for (const off of offs) off();
    r.dispose();
  }
});
