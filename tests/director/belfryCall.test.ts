import { beforeAll, expect, it } from 'vitest';
import { MAIN_QUEST_IDS } from '../../src/game/data/quests';
import { bindStandIn, buildRealWorld, type Bound, type BuiltWorld } from '../world/harness';

let world: BuiltWorld;
let game: Bound;

beforeAll(async () => {
  world = await buildRealWorld();
  game = bindStandIn(world);
});

it.each(['the answer', 'Continue'])('rings the bell once and wakes the Great Updraft after %s', (finish) => {
  const { director, player, rpg, run } = game;
  director!.reset();
  for (const quest of MAIN_QUEST_IDS) {
    if (quest === 'mq06') break;
    rpg.dev.completeQuest(quest);
    expect(rpg.quests.isComplete(quest)).toBe(true);
  }
  rpg.dev.completeStep('mq06');
  rpg.dev.completeStep('mq06');
  const bell = world.sites.interactable('belfry_bell')!;
  player.teleport(bell.pos.clone().addScalar(.1));
  run(.2);
  const updraft = world.flows.updraft('great_updraft')!;
  expect(updraft.active).toBe(false);
  expect(director!.prompt).toBe(bell);
  const marks = rpg.marks;
  director!.use(bell);
  director!.use(bell);
  run(.7);
  expect(director!.prompt).not.toBe(bell);
  expect(updraft.active).toBe(false);
  expect(rpg.quests.isComplete('mq06')).toBe(false);
  expect(rpg.flag('belfry_bell_rung')).toBe(1);
  expect(rpg.marks).toBe(marks);
  if (finish === 'Continue') {
    expect(director!.save()).toBe(true);
    expect(director!.load()).toBe(true);
    run(.1);
  } else {
    run(.6);
  }
  expect(updraft.active).toBe(true);
  expect(rpg.quests.isComplete('mq06')).toBe(true);
  expect(rpg.flag('mossback_called')).toBe(1);
  expect(rpg.marks).toBe(marks + 120);
  director!.use(bell);
  run(1.5);
  expect(rpg.marks).toBe(marks + 120);
});
