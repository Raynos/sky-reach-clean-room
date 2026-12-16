import { describe, expect, it } from 'vitest';
import { CREW_JOBS, CREW_VOYAGES } from '../../src/game/data/crew';
import { MAIN_QUEST_IDS } from '../../src/game/data/quests';
import { bindStandIn, buildRealWorld } from '../world/harness';

describe('Kitewick’s working voyages', () => {
  it('rings the departure bell, sails each route, works on shore, and returns to the real wharf', async () => {
    const world = await buildRealWorld();
    const { director, player, rpg, run } = bindStandIn(world);
    const town = world.zone.kitewick!;
    const use = (id: string) => {
      const prompt = world.sites.interactable(id)!;
      expect(prompt, id).toBeDefined();
      player.teleport(prompt.pos);
      player.platform = world.sites.get(id)?.platform ?? null;
      director!.use(prompt);
    };

    use('departure_bell');
    expect(rpg.dialog.current).toBeNull();
    for (const id of MAIN_QUEST_IDS) rpg.dev.completeQuest(id);
    expect(rpg.quests.isComplete('mq10')).toBe(true);

    for (const voyage of CREW_VOYAGES) {
      const job = CREW_JOBS[voyage];
      use('departure_bell');
      expect(rpg.dialog.current?.choices.map(({ id }) => id)).toContain(`voyage:${voyage}`);
      rpg.dialog.choose(`voyage:${voyage}`);
      expect(rpg.crewVoyage).toBe(voyage);
      expect(rpg.crewVoyageReady).toBe(false);
      use(job.sites[0].id);
      expect(rpg.flag(job.sites[0].id)).toBe(0);
      use('kitewick_helm');
      expect(town.state).toMatchObject({ phase: 'unfurling', voyage });
      run(40);
      expect(town.state).toMatchObject({ phase: 'berth', voyage });
      expect(rpg.crew.ashore).toBe(true);
      expect(rpg.crew.nextTask?.id).toBe(job.sites[0].id);
      expect(world.sites.interactable('kitewick_helm')?.canUse?.()).toBe(false);
      for (const { id } of job.sites) {
        expect(world.physics.isOpenGround(world.sites.pos(id)!), id).toBe(true);
        player.teleport(world.sites.pos(id)!);
        run(0.25);
        if (voyage === 'salvage') expect(rpg.happenings.isActive('starfall')).toBe(true);
        if (voyage === 'song') expect(rpg.happenings.isActive('mossback_song')).toBe(true);
        use(id);
        if (id === 'crew_song_pipe') {
          expect(rpg.crewVoyageReady).toBe(false);
          run(1);
          player.pos.x += 7;
          run(1.25);
          expect(rpg.crewVoyageReady).toBe(false);
          use(id);
          run(2.2);
          expect(rpg.flag('mossback_song_heard')).toBe(1);
        }
        expect(rpg.flag(id)).toBe(1);
      }
      expect(rpg.crewVoyageReady).toBe(true);
      use('kitewick_helm');
      expect(town.state.phase).toBe('returning');
      run(40);
      expect(town.state.phase).toBe('moored');
      expect(rpg.crewVoyage).toBeNull();
      expect(rpg.flag(`crew_home:${voyage}`)).toBe(1);
    }
    director!.dispose();
    rpg.dispose();
  }, 40_000);
});
