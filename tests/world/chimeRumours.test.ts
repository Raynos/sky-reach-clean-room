import { expect, it } from 'vitest';
import { CHIME_RUMOURS } from '../../src/game/data/chimeRumours';
import { COLLECTIBLES } from '../../src/game/data/quests';
import { buildRealWorld } from './harness';

it('keeps every authored rumour on its original Wind Chime island in the built world', async () => {
  const { world, sites } = await buildRealWorld();
  const chimes = sites.collectibles.filter(c => c.kind === 'chime');
  expect(CHIME_RUMOURS).toHaveLength(COLLECTIBLES.chime.total);
  expect(chimes.map(c => c.id).sort()).toEqual(CHIME_RUMOURS.map(r => `chime_${r.chime}`).sort());
  for (const { chime, host } of CHIME_RUMOURS) {
    const post = chimes.find(c => c.id === `chime_${chime}`)!.pos;
    const island = world.byId.get(host);
    expect(island, host).toBeDefined();
    expect(island?.topY(post.x, post.z), `chime_${chime} on ${host}`).toBeCloseTo(post.y - 1.2, 4);
  }
});
