/**
 * Quest content: the main quest "The Stolen Wind" (mq01–mq10), side quests,
 * the bounty pool and happenings.
 *
 * Objectives inside a step progress in parallel; steps run in order.
 */
import type { EnemyKind } from '../contracts';
import type { ToastKind } from '../rpg/events';
import { STARTER_RAM_FLAG, WINDGLASS_NEED } from './journey';

// ───────────────────────── types ─────────────────────────

interface ObjBase {
  /** Player-facing text, e.g. "Drive off the spooked Cragrams". */
  text: string;
  /** Optional objectives show in the tracker but never block the step. */
  optional?: boolean;
}

export type Objective =
  | (ObjBase & { type: 'talk'; npc: string; lines?: string[]; orFlag?: string })
  | (ObjBase & {
      type: 'kill';
      /** Matches enemy.defId; a base id also matches its `<id>_rare` variant. */
      defIds?: string[];
      kinds?: EnemyKind[];
      count: number;
      /** Counts only when enemy.spawnId starts with it, or the last locationReached was it. */
      area?: string;
    })
  | (ObjBase & { type: 'collect'; item: string; count: number })
  | (ObjBase & { type: 'reach'; location: string })
  | (ObjBase & { type: 'interact'; ids: string[]; count?: number })
  | (ObjBase & { type: 'flag'; flag: string; count?: number; remember?: boolean })
  /**
   * Done on encounterCleared(id), or once `kills` player kills of enemies whose
   * spawnId starts with `id` land while the step is active.
   */
  | (ObjBase & { type: 'encounter'; id: string; kills?: number });

export type QuestAction =
  | { do: 'giveItem'; item: string; count?: number; equip?: boolean | 'upgrade' }
  | { do: 'takeItem'; item: string; count?: number }
  | { do: 'giveMarks'; amount: number }
  | { do: 'giveXp'; amount: number }
  | { do: 'unlock'; id: string }
  | { do: 'setFlag'; flag: string; value?: number }
  | { do: 'startEncounter'; id: string }
  | { do: 'toast'; text: string; kind?: ToastKind };

export interface QuestStep {
  id: string;
  title: string;
  objectives: Objective[];
  onStart?: QuestAction[];
  onComplete?: QuestAction[];
  /** Seconds. When it runs out the quest is dropped (it can be accepted again). */
  timeLimit?: number;
  /** Milliseconds spent on a successful timed leg, available at its turn-in. */
  elapsedFlag?: string;
  onFail?: QuestAction[];
  /** Location id the map should pin for this step. */
  hint?: string;
}

export interface QuestDef {
  id: string;
  title: string;
  kind: 'main' | 'side';
  /** Suggested level. */
  level: number;
  giver?: string;
  /** Location id of the quest's home. */
  zone: string;
  summary: string;
  /** Giver's offer lines. */
  offer?: string[];
  /** Giver's lines while the quest runs (and no talk objective is open). */
  progress?: string[];
  requires?: { quests?: string[]; level?: number; flags?: string[] };
  /** Starts by itself once its requirements are met (main quest). */
  autoStart?: boolean;
  steps: QuestStep[];
  rewards: { xp: number; marks: number; items?: { item: string; count?: number }[] };
  /**
   * Main-quest pacing (used by balance tests): kills a player makes "on the
   * way" while doing this quest, in normal enemies at `level` (default the
   * quest's level), plus elites and bosses.
   */
  pacing?: {
    kills: number;
    level?: number;
    elites?: { defId: string; level: number }[];
    bosses?: { defId: string; level: number; knockedOff?: boolean }[];
  };
}

// ───────────────────────── main quest ─────────────────────────

const MAIN: QuestDef[] = [
  {
    id: 'mq01', title: 'A Step Into Sky', kind: 'main', level: 1, zone: 'westgate', autoStart: true,
    summary: 'Steady Oda’s kite, take Brisa’s spare board and cross to Kitewick by air or over the rope bridges.',
    steps: [
      {
        id: 'oda', title: 'Oda’s kite', hint: 'westgate',
        objectives: [{
          type: 'talk', npc: 'oda', orFlag: 'westgate_departed', text: 'Help Oda with her kite or set out for the Orchard',
          lines: [
            'Hold this. Lean into it. You’re the new Reachwarden, are you? Good. Keep your feet under you, Warden.',
            'That’s Brisa under the bridge. She’ll come up here and tell you she meant to fly that low.',
            'Take the reed fan and her spare plank. Use the fan if a ram charges. Then follow her or take the bridges to Maren.',
          ],
        }],
      },
      {
        id: 'goats', title: 'A ram on the shoulder', hint: 'westgate_duel',
        objectives: [{ type: 'flag', flag: STARTER_RAM_FLAG, remember: true, text: 'Turn a road ram with your fan or defeat it' }],
      },
      {
        id: 'bridges', title: 'Cross to Kitewick', hint: 'kitewick',
        objectives: [{ type: 'flag', flag: 'opening_kitewick', remember: true, text: 'Fly to Kitewick or take the rope bridges' }],
      },
      {
        id: 'maren', title: 'Meet the Reeve', hint: 'kitewick_square',
        objectives: [{
          type: 'talk', npc: 'maren', text: 'Speak with Reeve Maren in Kitewick',
          lines: [
            'Welcome to Kitewick. I’d shake your hand, but I’m holding down this roof. The children use those brass rings for hopscotch.',
            'Hear the plane? That’s Tam. He’ll want to know how his missing plank got here.',
          ],
        }],
        onComplete: [{ do: 'setFlag', flag: 'opening_maren_met' }],
      },
    ],
    rewards: { xp: 100, marks: 20, items: [{ item: 'tonic_minor', count: 3 }] },
    pacing: { kills: 1 },
  },
  {
    id: 'mq02', title: 'A Board of Your Own', kind: 'main', level: 2, zone: 'kitewick_boardwright', autoStart: true,
    requires: { quests: ['mq01'] },
    summary: 'Choose a patch and fit your plank with a windglass heart. Then draw a road another rider can follow.',
    steps: [
      {
        id: 'tam', title: 'Visit the board-wright', hint: 'kitewick_boardwright',
        objectives: [{
          type: 'talk', npc: 'tam', text: 'Show Tam the spare board',
          lines: ['Brisa gave it away again? Keep it. Pick any patch. If you’ve road pay to spend, I can fit the plank for tighter turns or a longer glide.'],
        }],
      },
      {
        id: 'patch', title: 'Pick a patch', hint: 'kitewick_boardwright',
        objectives: [{ type: 'flag', flag: 'board_patch', remember: true, text: 'Talk to Tam to choose a patch' }],
      },
      {
        id: 'glass', title: 'Gather windglass', hint: 'goatfell',
        objectives: [{ type: 'collect', item: 'windglass', count: WINDGLASS_NEED, text: 'Find slivers on broken lines or hunt Zephyrlings' }],
      },
      {
        id: 'return', title: 'Fit the heart', hint: 'kitewick_boardwright',
        objectives: [
          { type: 'collect', item: 'windglass', count: WINDGLASS_NEED, text: 'Bring five windglass to Tam' },
          { type: 'flag', flag: 'board_patch', remember: true, text: 'Choose your patch' },
          {
            type: 'talk', npc: 'tam', text: 'Ask Tam to seat the heart',
            lines: [
              'Five. Hold your ears. See the light run right through the grain?',
              'Choose Take the line at the Kite Run pennant. Let the wind steer, and pull back to slow down.',
              'Step off over the lake. If you come off early, use Board again right away to catch the wind. There’s a rider waiting to try your line.',
            ],
          },
        ],
        onComplete: [
          { do: 'takeItem', item: 'windglass', count: WINDGLASS_NEED },
          { do: 'unlock', id: 'threaded_line' },
          { do: 'toast', text: 'Windglass heart fitted. Catch a pennant to fly a road.', kind: 'reward' },
        ],
      },
      {
        id: 'mount', title: 'Leave a road behind', hint: 'kite_run_pennant',
        objectives: [
          { type: 'flag', flag: 'first_road_drawn', remember: true, text: 'Draw a road at the Kite Run pennant' },
          { type: 'flag', flag: 'first_road_passenger', remember: true, text: 'Watch the rider reach the far end of your road' },
        ],
      },
    ],
    rewards: { xp: 120, marks: 30 },
    pacing: { kills: 3 },
  },
  {
    id: 'mq03', title: 'The Wind Is a Road', kind: 'main', level: 3, zone: 'kitewick', autoStart: true,
    requires: { quests: ['mq02'] },
    summary: 'Follow the rider’s climb to the Windfall lookout and see what casts that moving shadow.',
    steps: [
      {
        id: 'roads', title: 'Follow the rider', hint: 'windfall_lookout',
        objectives: [
          { type: 'flag', flag: 'glowbridge_ridden', remember: true, optional: true, text: 'Ride a glow bridge' },
          { type: 'flag', flag: 'windriver_ridden', remember: true, optional: true, text: 'Ride a wind river' },
          { type: 'flag', flag: 'updraft_ridden', remember: true, optional: true, text: 'Catch an updraft' },
          { type: 'reach', location: 'windfall_lookout', text: 'Follow Brisa up to Pim’s lookout' },
        ],
      },
      {
        id: 'pim', title: 'Ask the lookout', hint: 'windfall_lookout',
        objectives: [{
          type: 'talk', npc: 'pim', text: 'Talk to Pim',
          lines: [
            'See the red sail? The Cinder Gull’s chasing Old Mossback. Wait. Watch the flags.',
            'Gone quiet all the way to the Orchard. There’s a trick to sailing in air that still. She’s kept it all for herself.',
            'Kites coming down off her bow. You can hear their lines now.',
          ],
        }],
      },
    ],
    rewards: { xp: 150, marks: 30 },
    pacing: { kills: 6 },
  },
  {
    id: 'mq04', title: 'Teeth of the Gale-Thief', kind: 'main', level: 4, zone: 'windfall', autoStart: true,
    requires: { quests: ['mq03'] },
    summary: 'Defend the Windfall landing or turn the raiders’ sail. The orders they leave behind send you back to Kitewick.',
    steps: [
      {
        id: 'raid', title: 'Raid on the Windfall', hint: 'windfall',
        objectives: [{ type: 'encounter', id: 'windfall_raid', kills: 6, text: 'Defeat the kite raiders or turn their sail' }],
        onStart: [{ do: 'startEncounter', id: 'windfall_raid' }],
        onComplete: [
          { do: 'giveItem', item: 'pirate_orders' },
          { do: 'toast', text: 'A raider dropped sealed orders.', kind: 'quest' },
        ],
      },
      {
        id: 'ilse', title: 'A proper fan', hint: 'kitewick_fanmaker',
        objectives: [{
          type: 'talk', npc: 'ilse', text: 'Have Ilse the fan-maker look at your fan',
          lines: [
            'Put it on the bench. Gently. Oh. Oh, no. Who taught you to hold a fan? A goat?',
            'Reed ribs. Reed! Against pirate cutlasses. Give me a moment and some dignity.',
            'Gull-bone ribs, galecloth, and a fold my grandmother taught me. Snap a fan open hard and it will Gust. Try it on the red ribbon outside my workshop.',
          ],
        }],
        onComplete: [
          { do: 'giveItem', item: 'fan_gale', equip: 'upgrade' },
          { do: 'unlock', id: 'gust' },
          { do: 'toast', text: 'Gust unlocked! Shove foes off edges, or soften your own fall.', kind: 'reward' },
        ],
      },
      {
        id: 'corwin', title: 'The dockmaster\'s gift', hint: 'kitewick_dock',
        objectives: [{ type: 'flag', flag: 'ilse_gust_practiced', optional: true, remember: true, text: 'Send a Gust through Ilse’s red ribbon' }, {
          type: 'talk', npc: 'corwin', text: 'See Dockmaster Corwin at the sky dock',
          lines: [
            'HO, warden! Heard you sent a raider swimming in cloud. Fine work. Fine work!',
            'Here: Bellows Crossbow. Pump her once, twice, thrice, and let fly. A full pump knocks a man clean off his boots and into next week.',
            'Aim at the brass fasteners on the kites. They drift and turn, so draw from steady ground. Pop three and I’ll call you a dockhand.',
          ],
        }],
        onComplete: [{ do: 'giveItem', item: 'xbow_bellows', equip: 'upgrade' }],
      },
      {
        id: 'kites', title: 'Target practice', hint: 'kitewick_dock',
        objectives: [{ type: 'flag', flag: 'kite_target_shot', count: 3, text: 'Shoot three moving dock targets' }],
      },
      {
        id: 'orders', title: 'Read the orders', hint: 'kitewick_dock',
        objectives: [{
          type: 'talk', npc: 'corwin', text: 'Show Corwin the pirate orders',
          lines: [
            'Three for three. Now, what’s that you’re clutching? Gull wax. Let’s crack it.',
            '"Harrow to all crews: the Chime of Depths sleeps in Anchorhold\'s keel. Dig it out. The Keelwarden will object. Do it anyway." Charming.',
            'Chimes. The Windheart\'s chimes. Warden, if she gets all three, she gets the wind. Anchorhold hangs south and low. Go.',
          ],
        }],
        onComplete: [{ do: 'takeItem', item: 'pirate_orders' }],
      },
    ],
    rewards: { xp: 300, marks: 60, items: [{ item: 'tonic_minor', count: 2 }] },
    pacing: { kills: 16 },
  },
  {
    id: 'mq05', title: 'The Keel Chime', kind: 'main', level: 5, zone: 'anchorhold', autoStart: true,
    requires: { quests: ['mq04'] },
    summary: 'Beat Harrow\'s crews to the Chime of Depths, deep in the Rootvault under Anchorhold.',
    steps: [
      {
        id: 'anchorhold', title: 'To Anchorhold', hint: 'anchorhold',
        objectives: [{ type: 'reach', location: 'anchorhold', text: 'Fly to Anchorhold' }],
      },
      {
        id: 'entrance', title: 'Find the Rootvault', hint: 'rootvault_entrance',
        objectives: [{ type: 'reach', location: 'rootvault_entrance', text: 'Find the signed arch on the Rootvault’s south rim' }],
      },
      {
        id: 'galleries', title: 'The three galleries', hint: 'rootvault_g1',
        objectives: [
          { type: 'flag', flag: 'rootvault_g1', remember: true, text: 'Open the vane and clear the Root Gallery' },
          { type: 'flag', flag: 'rootvault_g2', remember: true, text: 'Redirect the shutter and guide the worker to shelter' },
          { type: 'flag', flag: 'rootvault_g3', remember: true, text: 'Open the intake, lock the lift and clear the Keel Gallery' },
        ],
      },
      {
        id: 'keelwarden', title: 'The Keelwarden', hint: 'rootvault_heart',
        objectives: [{ type: 'kill', defIds: ['boss_keelwarden'], count: 1, text: 'Defeat the Keelwarden. Turn the vane to expose its side.' }],
        onStart: [{ do: 'toast', text: 'Something old is waking in the island\'s heart.', kind: 'quest' }],
      },
      {
        id: 'chime', title: 'The Chime of Depths', hint: 'rootvault_heart',
        objectives: [{ type: 'interact', ids: ['chime_depths'], text: 'Take the Chime of Depths' }],
        onComplete: [
          { do: 'giveItem', item: 'chime_depths' },
          { do: 'setFlag', flag: 'rootvault_lift_open' },
          { do: 'toast', text: 'The keel yawns open beneath you. Dive!', kind: 'quest' },
        ],
      },
    ],
    rewards: { xp: 400, marks: 100, items: [{ item: 'tonic', count: 2 }] },
    pacing: { kills: 24, level: 5, bosses: [{ defId: 'boss_keelwarden', level: 6 }] },
  },
  {
    id: 'mq06', title: 'Under the Islands', kind: 'main', level: 6, zone: 'fisher_cove', autoStart: true,
    requires: { quests: ['mq05'] },
    summary: 'The Underglow. A cloud-fisher knows how to call Old Mossback home, if the Belfry can be won back.',
    steps: [
      {
        id: 'nan', title: 'The cloud-fisher', hint: 'fisher_cove',
        objectives: [{
          type: 'talk', npc: 'nan', text: 'Find Nan Brindle at Fisher Cove',
          lines: [
            'Well, well. Something fell out of Anchorhold\'s bottom, and it wasn\'t a rock. Hello, minnow.',
            'Nan Brindle. I fish the cloud. Forty years. You learn things down here the topsiders never bother to.',
            'That chime you\'re carrying is singing. Hear it? It wants its brothers. And Mossback, poor lump, he\'s drifting deaf without the wind to steer by.',
            'The old belfry hangs under the cove. Ring it and the Great Updraft wakes, and Mossback always comes to the bell. But the Gloomwings have nested in it. Nasty. Bitey.',
          ],
        }],
      },
      {
        id: 'gloomwings', title: 'Clear the Belfry', hint: 'sunken_belfry',
        objectives: [{ type: 'kill', defIds: ['gloomwing'], count: 8, area: 'sunken_belfry', text: 'Clear the Gloomwings from the Sunken Belfry' }],
      },
      {
        id: 'bell', title: 'Ring the bell', hint: 'sunken_belfry',
        objectives: [{ type: 'interact', ids: ['belfry_bell'], text: 'Ring the belfry bell' }],
        onComplete: [
          { do: 'unlock', id: 'great_updraft' },
          { do: 'setFlag', flag: 'mossback_called' },
          { do: 'toast', text: 'The bell rolls through the Underglow. Far off, something enormous answers.', kind: 'quest' },
        ],
      },
    ],
    rewards: { xp: 450, marks: 120 },
    pacing: { kills: 14, level: 7 },
  },
  {
    id: 'mq07', title: 'Riding Old Mossback', kind: 'main', level: 7, zone: 'mossback', autoStart: true,
    requires: { quests: ['mq06'] },
    summary: 'Catch the leviathan on the Great Updraft, land on his back, and help the Kite-mother hold her shrine.',
    steps: [
      {
        id: 'land', title: 'Catch the leviathan', hint: 'mossback',
        objectives: [{ type: 'flag', flag: 'mossback_landed', remember: true, text: 'Board-catch Old Mossback and land on his back' }],
        onStart: [{ do: 'toast', text: 'Old Mossback rises on the Great Updraft. Catch him!', kind: 'quest' }],
      },
      {
        id: 'suli', title: 'The Kite-mother', hint: 'mossback_shrine',
        objectives: [{
          type: 'talk', npc: 'suli', text: 'Speak with Kite-mother Suli',
          lines: [
            'The bell rang and the old one came, and with him, you. The wind does not waste its gifts.',
            'I am Suli. I fold kites, and the kites tell me things. Today they say red sails are coming.',
            'They want the chime that sleeps in my shrine. Hold them here, warden, or cut the red line when their hook lands.',
          ],
        }],
      },
      {
        id: 'boarding', title: 'Hold the back-shrine', hint: 'mossback_shrine',
        objectives: [{ type: 'encounter', id: 'mossback_boarding', kills: 10, text: 'Repel the boarders or cut their approach line' }],
        onStart: [{ do: 'startEncounter', id: 'mossback_boarding' }],
      },
      {
        id: 'gifts', title: 'Gifts of the Kite-mother', hint: 'mossback_shrine',
        objectives: [{
          type: 'talk', npc: 'suli', text: 'Return to Suli',
          lines: [
            'The wind remembers who stood for it. Take the Chime of Tides.',
            'And these are my hawks. Loose one and it’ll ride the wind until it finds a foe.',
            'Kitewick used to sail in Mossback’s wake. We tied the village down when the roads were safe.',
            'Step off at Heights Dock and ride the wake to the old wharf. Maren knows where the Chime goes.',
          ],
        }],
        onComplete: [
          { do: 'giveItem', item: 'chime_tides' },
          { do: 'giveItem', item: 'hawk_paper' },
        ],
      },
    ],
    rewards: { xp: 500, marks: 140 },
    pacing: { kills: 16, level: 8 },
  },
  {
    id: 'mq08', title: 'The Gale Heights', kind: 'main', level: 8, zone: 'heights_dock', autoStart: true,
    requires: { quests: ['mq07'] },
    summary: 'Bring the Chime of Tides to Kitewick, lift the town and light the Heights shrines in any order.',
    steps: [
      {
        id: 'dock', title: 'Up with the leviathan', hint: 'heights_dock',
        objectives: [{ type: 'reach', location: 'heights_dock', text: 'Ride Mossback up and step off at Heights Dock' }],
      },
      {
        id: 'tides', title: 'Bring the Tides home', hint: 'kitewick_square',
        objectives: [{
          type: 'talk', npc: 'maren', orFlag: 'kitewick_launched', text: 'Bring the Chime of Tides to Maren',
          lines: [
            'Put it by the fountain. Take the bridle beside Tam’s bench. Listen for his three blows.',
            'It’s the same knot Oda tied. Jump into Mossback’s wake to take our weight. Fly low over the Belfry or high toward the Heights.',
            'You can stay aboard and watch the first turn. The crew will finish the climb.',
          ],
        }],
        onComplete: [{ do: 'setFlag', flag: 'kitewick_launch_ready' }],
      },
      {
        id: 'launch', title: 'Cast off', hint: 'kitewick_helm',
        objectives: [{ type: 'flag', flag: 'kitewick_launched', remember: true, text: 'Lead Kitewick from its cradle to the Heights berth' }],
      },
      {
        id: 'hesk', title: 'The shrine-keeper', hint: 'heights_dock',
        objectives: [{
          type: 'talk', npc: 'hesk', text: 'Speak with Brother Hesk',
          lines: [
            'Breathe. Slowly. The air is thin up here, and so is patience.',
            'Secure the tow at Ember. At Echo, answer the pipe you can hear downwind.',
            'At Gale, turn the vane on the west rim. It’ll sweep the gunners off their feet. Lead our kites around the crosswind and they’ll bring the bird down.',
            'Go in any order. Save Gale for last to cross from our west rail. Leave Ember or Echo last to cross from the east.',
          ],
        }],
      },
      {
        id: 'shrines', title: 'Light the wind shrines', hint: 'shrine_ember',
        objectives: [
          { type: 'interact', ids: ['shrine_ember'], text: 'Light the Ember Shrine' },
          { type: 'interact', ids: ['shrine_gale'], text: 'Light the Gale Shrine' },
          { type: 'interact', ids: ['shrine_echo'], text: 'Light the Echo Shrine' },
        ],
        onComplete: [
          { do: 'setFlag', flag: 'stormwall_thinned' },
          { do: 'setFlag', flag: 'heights_shrines_lit' },
          { do: 'unlock', id: 'cinder_gull' },
          { do: 'toast', text: 'The Stormwall thins. Through the gap: a black hull, sails like embers. The Cinder Gull.', kind: 'quest' },
        ],
      },
      {
        id: 'report', title: 'Bring Kitewick alongside', hint: 'kitewick_helm',
        objectives: [{ type: 'flag', flag: 'kitewick_broadside', remember: true, text: 'Return to the bridle and lead Kitewick alongside the Gull' }],
      },
    ],
    rewards: { xp: 700, marks: 180, items: [{ item: 'tonic', count: 3 }] },
    pacing: { kills: 24, level: 9, elites: [{ defId: 'elite_ember', level: 9 }, { defId: 'elite_gale', level: 10 }, { defId: 'elite_echo', level: 10 }] },
  },
  {
    id: 'mq09', title: 'The Cinder Gull', kind: 'main', level: 10, zone: 'cinder_gull', autoStart: true,
    requires: { quests: ['mq08'] },
    summary: 'Board the Gale-Thief\'s flagship from the rigging and fight down, deck by deck, to the hold.',
    steps: [
      {
        id: 'rigging', title: 'Into the rigging', hint: 'gull_rigging',
        objectives: [{ type: 'flag', flag: 'gull_rigging', remember: true, text: 'Board the Gull’s rigging, swing the yard and clear the deck' }],
      },
      {
        id: 'deck', title: 'The main deck', hint: 'gull_deck',
        objectives: [{ type: 'flag', flag: 'gull_deck', remember: true, text: 'Fight across the main deck' }],
      },
      {
        id: 'gundeck', title: 'The gun deck', hint: 'gull_gundeck',
        objectives: [{ type: 'flag', flag: 'gull_gundeck', remember: true, text: 'Silence the gun deck' }],
      },
      {
        id: 'grask', title: 'The bosun', hint: 'gull_hold',
        objectives: [{ type: 'kill', defIds: ['boss_grask'], count: 1, text: 'Defeat Bosun Grask Ironlung' }],
        onStart: [{ do: 'toast', text: 'Below, something breathes like a forge bellows.', kind: 'quest' }],
      },
      {
        id: 'chime', title: 'The Chime of Gales', hint: 'gull_hold',
        objectives: [{ type: 'interact', ids: ['chime_gale'], text: 'Open the louvers and take the Chime of Gales' }],
        onComplete: [
          { do: 'giveItem', item: 'chime_gale' },
          { do: 'toast', text: 'Three chimes. The Storm Crown is calling.', kind: 'quest' },
        ],
      },
    ],
    // enough that a hero who fought only what the story asked, and met no rare foes, still faces Vane at 11
    rewards: { xp: 750, marks: 220, items: [{ item: 'tonic_major', count: 2 }] },
    pacing: { kills: 20, level: 10, bosses: [{ defId: 'boss_grask', level: 10 }] },
  },
  {
    id: 'mq10', title: 'The Storm Crown', kind: 'main', level: 11, zone: 'storm_crown', autoStart: true,
    requires: { quests: ['mq09'] },
    summary: 'Carry the three Chimes through the Stormwall to the Windheart, and face Captain Vane Harrow.',
    steps: [
      {
        id: 'crown', title: 'The Gale Road', hint: 'stormwall',
        objectives: [{ type: 'reach', location: 'storm_crown', text: 'Ride the Gale Road through the Stormwall to the Storm Crown' }],
      },
      {
        id: 'windheart', title: 'Tune the Windheart', hint: 'storm_crown',
        objectives: [{ type: 'interact', ids: ['windheart'], text: 'Set the three Chimes in the Windheart' }],
        onComplete: [
          { do: 'setFlag', flag: 'chimes_set' },
          { do: 'toast', text: 'The Chimes ring as one. Somewhere on the Crown, someone is laughing.', kind: 'quest' },
        ],
      },
      {
        id: 'vane', title: 'The Gale-Thief', hint: 'storm_crown',
        objectives: [
          { type: 'kill', defIds: ['boss_vane'], count: 1, text: 'Defeat Captain Vane Harrow' },
          { type: 'flag', flag: 'zephra_lock', count: 3, remember: true, text: 'Free Zephra by shooting the exposed collars' },
        ],
        onComplete: [
          { do: 'toast', text: 'Harrow falls into the clouds. The wind comes home.', kind: 'quest' },
        ],
      },
      {
        id: 'homeward', title: 'Bring the wind home', hint: 'kitewick_helm',
        objectives: [{ type: 'flag', flag: 'kitewick_home', remember: true, text: 'Lead Kitewick back to its cradle or ask Maren to take the bridle' }],
      },
      {
        id: 'epilogue', title: 'Home on the wind', hint: 'westgate',
        objectives: [{
          type: 'talk', npc: 'oda', text: 'Follow Brisa back to Marshal Oda at Westgate',
          lines: [
            'Hold this. Oh. You’ve brought the patch home.',
            'Brisa left me a plank. I’ve watched you make that turn all the way from here. Show me where to put my feet.',
          ],
        }],
        onComplete: [{ do: 'setFlag', flag: 'oda_ride_ready' }],
      },
      {
        id: 'last_ride', title: 'Fly Oda’s kite', hint: 'oda_ride_start',
        objectives: [{ type: 'flag', flag: 'oda_last_ride', remember: true, text: 'Take Oda flying past the Orchard bridges' }],
        onComplete: [{ do: 'toast', text: 'Oda: I said it was good advice. Never said it was easy.', kind: 'quest' }],
      },
    ],
    rewards: { xp: 1000, marks: 500, items: [{ item: 'hawk_gilded' }, { item: 'charm_zephra' }] },
    pacing: { kills: 10, level: 11, bosses: [{ defId: 'boss_vane', level: 12, knockedOff: true }] },
  },
];

// ───────────────────────── side quests ─────────────────────────

const SIDE: QuestDef[] = [
  {
    id: 'sq_chimes', title: 'The Chime-Collector', kind: 'side', level: 2, giver: 'ora', zone: 'kitewick_square',
    requires: { quests: ['mq01'] },
    summary: 'Find five hidden wind chimes and tell Ora where they hang. She has a pocket bell ready for your next ride.',
    offer: [
      'Oh, a new face! I buy Cragram horns, love. Fourteen marks buys a Lucky Acorn for the next scrap.',
      'Did you know the Reach is full of wind chimes? Hidden ones. Kite-folk hung them a hundred years back, so the wind would always have something to say.',
      'Look for the blue tubes on crooked posts, out on the little islands. Tell me where you hear five, and you can have the bell I wear on the road.',
    ],
    progress: ['Any chimes? Listen for them when the wind picks up. They sound like someone laughing in another room.'],
    steps: [
      { id: 'find', title: 'Listen for chimes', objectives: [{ type: 'flag', flag: 'chime_found', count: 5, remember: true, text: 'Find hidden wind chimes' }] },
      {
        id: 'tell', title: 'Tell Ora', hint: 'kitewick_square',
        objectives: [{
          type: 'talk', npc: 'ora', text: 'Tell Ora about the chimes',
          lines: [
            'Five! Tell me, was the one by the orchard still blue? It was blue when I was a girl.',
            'Here’s my pocket bell. Put it on before you ride out. That clear note gives you a little more breath when the wind works you hard.',
          ],
        }],
      },
    ],
    rewards: { xp: 220, marks: 40, items: [{ item: 'charm_pocket_bell' }] },
  },
  {
    id: 'sq_goats', title: 'Bells of Goatfell', kind: 'side', level: 2, giver: 'dell', zone: 'millstone',
    requires: { quests: ['mq01'] },
    summary: 'Farmer Dell\'s goats ran off with the wild Cragrams. He would settle for their bells.',
    offer: [
      'Ah. You\'ve the look of someone who can catch a goat. Can you catch a goat?',
      'Biscuit, Turnip and Her Ladyship ran off to Goatfell when the wind went funny. Ran off with the wild Cragrams, bold as brass.',
      'I\'ll not get them back. Goats don\'t come back. But the Cragrams snag their bells, see. Bring me the bells and I\'ll know they\'re well.',
    ],
    progress: ['Any bells? Biscuit\'s has a dent in it. She chews.'],
    steps: [
      {
        id: 'bells', title: 'Bells on the fell', hint: 'goatfell',
        objectives: [{ type: 'collect', item: 'goat_bell', count: 3, text: 'Recover goat bells from Goatfell\'s Cragrams' }],
      },
      {
        id: 'return', title: 'Back to the farm', hint: 'millstone',
        objectives: [{
          type: 'talk', npc: 'dell', text: 'Bring the bells to Dell',
          lines: [
            'Biscuit\'s. Turnip\'s. And... yes. Her Ladyship\'s. Polished, even. The Cragrams kept them nice.',
            'They\'re happy, then. Wild and happy. Well. Better than me, some days.',
            'Take the mallet. Grandda\'s. It\'s for fence posts, mostly. And pirates, if you\'re asking.',
          ],
        }],
        onComplete: [{ do: 'takeItem', item: 'goat_bell', count: 3 }],
      },
    ],
    rewards: { xp: 140, marks: 25, items: [{ item: 'maul_mallet' }] },
  },
  {
    id: 'sq_vistas', title: 'Eyes on the Horizon', kind: 'side', level: 3, giver: 'pim', zone: 'windfall_lookout',
    requires: { quests: ['mq03'] },
    summary: 'Pim can\'t leave the lookout. Climb to three vistas and tell Pim what you saw.',
    offer: [
      'Lookouts need eyes everywhere and I\'ve only got two. Three, if you count the spyglass.',
      'There are places in the Reach where you can see EVERYTHING. Vistas! Climb to three of them and tell me what you saw. Please. I\'m not allowed off the lookout.',
    ],
    progress: ['Did you find one yet? Look for the highest, windiest, scariest places. Those are the good ones.'],
    steps: [
      { id: 'climb', title: 'Climb high', objectives: [{ type: 'flag', flag: 'vista_found', count: 3, remember: true, text: 'Reach three vistas' }] },
      {
        id: 'tell', title: 'Tell Pim everything', hint: 'windfall_lookout',
        objectives: [{
          type: 'talk', npc: 'pim', text: 'Tell Pim what you saw',
          lines: [
            'Did you see the sun? Of course you did, it\'s always there. But from up HIGH?',
            'Here. My spare lens. It\'s cracked, but things look sharper through it. Weak spots. Soft bits. You\'ll see!',
          ],
        }],
      },
    ],
    rewards: { xp: 200, marks: 30, items: [{ item: 'charm_spyglass' }] },
  },
  {
    id: 'sq_lanterns', title: 'Lamps for Lanternwood', kind: 'side', level: 4, giver: 'fenn', zone: 'lanternwood',
    requires: { quests: ['mq02'] },
    summary: 'The Zephyrlings blew out Old Fenn\'s lamps. Take back their oil and relight five lanterns.',
    offer: [
      'Hm? Oh! A visitor. Mind the dark. It\'s... well, it\'s darker than it ought to be.',
      'The Zephyrlings blew my lamps out. Every one. They think it\'s a game. Little rascals.',
      'I\'d relight them myself, but my knees are older than these trees. The wisps drink lamp oil, you know. Squeeze some back out of them and light five lamps for me?',
    ],
    progress: ['Marigold is the lamp by the stump. She goes out first, always. Dramatic.'],
    steps: [
      {
        id: 'oil', title: 'Lamp oil', hint: 'lanternwood',
        objectives: [{ type: 'collect', item: 'lamp_oil', count: 5, text: 'Take lamp oil from Lanternwood\'s Zephyrlings' }],
      },
      {
        id: 'light', title: 'Light the lamps', hint: 'lanternwood',
        objectives: [{ type: 'interact', ids: ['lantern_1', 'lantern_2', 'lantern_3', 'lantern_4', 'lantern_5'], count: 5, text: 'Relight Lanternwood\'s lamps' }],
        onComplete: [{ do: 'takeItem', item: 'lamp_oil', count: 5 }],
      },
      {
        id: 'fenn', title: 'Glow again', hint: 'lanternwood',
        objectives: [{
          type: 'talk', npc: 'fenn', text: 'Return to Old Fenn',
          lines: [
            'Oh, look at that. Look at that! Lanternwood, glowing like it remembers itself.',
            'Hello, Marigold. Hello, Pip. That one\'s Pip. Don\'t tell the others he\'s my favourite.',
            'The lamps on the west edge will show you a low run under the trees to Sunnock. Let the board find the turn.',
            'This is for you. A coal from my oldest lamp. It hasn\'t gone out in sixty years, and it won\'t start now.',
          ],
        }],
      },
    ],
    rewards: { xp: 280, marks: 40, items: [{ item: 'charm_lantern' }] },
  },
  {
    id: 'sq_courier', title: 'Brisa\'s Fast Post', kind: 'side', level: 5, giver: 'brisa', zone: 'eastgate',
    requires: { quests: ['mq02'] },
    summary: 'Run Brisa\'s satchel from Eastgate to the Kitewick dock on your board, against the clock.',
    offer: [
      'You. Board. Fast? Don\'t answer. Show me.',
      'Satchel goes to Corwin at the Kitewick dock. Ninety seconds. My record is sixty-one. Nobody beats sixty-one.',
      'Catch the westbound ferry. When it drops toward Anchorhold, jump for the old Kitewick wharf and open your board. Stay aboard if you want the safe run.',
      'Late means you bring it back and we start over. I don\'t do late.',
    ],
    progress: ['Why are you still here? The clock does not care about your feelings.'],
    steps: [
      {
        id: 'run', title: 'Run the post', hint: 'kitewick_dock', timeLimit: 90, elapsedFlag: 'courier_latest_ms',
        objectives: [{ type: 'reach', location: 'kitewick_dock', text: 'Reach the Kitewick dock before time runs out' }],
        onStart: [
          { do: 'giveItem', item: 'courier_satchel' },
          { do: 'toast', text: 'Go! Ninety seconds to the Kitewick dock.', kind: 'quest' },
        ],
        onFail: [
          { do: 'takeItem', item: 'courier_satchel' },
          { do: 'toast', text: 'Too slow! The satchel goes back to Brisa. Ask her for another run.', kind: 'warn' },
        ],
      },
      {
        id: 'corwin', title: 'Sign for it', hint: 'kitewick_dock',
        objectives: [{
          type: 'talk', npc: 'corwin', text: 'Hand the satchel to Corwin',
          lines: [
            'From Brisa? Already? Ha! Tell her the ferry\'s still faster. No, don\'t tell her. She\'ll hit me.',
          ],
        }],
        onComplete: [{ do: 'takeItem', item: 'courier_satchel' }],
      },
      {
        id: 'brisa', title: 'Report back', hint: 'eastgate',
        objectives: [{
          type: 'talk', npc: 'brisa', text: 'Report back to Brisa',
          lines: [
            'Corwin signed for it? Here. A fistful of gustberries for the ride back.',
            'Bring a stock plank if you want a timed rematch. Or let’s see what your favourite board can do.',
          ],
        }],
      },
    ],
    rewards: { xp: 300, marks: 80, items: [{ item: 'gustberry', count: 5 }] },
  },
  {
    id: 'sq_ferry', title: 'The Anchorhold Ferry', kind: 'side', level: 5, giver: 'corwin', zone: 'kitewick_dock',
    requires: { quests: ['mq04'] },
    summary: 'Raiders have taken to harrying the Anchorhold ferry. Ride along and keep them off her deck.',
    offer: [
      'Ferry\'s due to Anchorhold and the raiders have taken to harrying her. Pirates and passengers don\'t mix, warden.',
      'Ride along and keep the kites off her deck. Old Bessa\'s tough as a boot. Her pilot is not.',
    ],
    progress: ['Bessa stops at the old wharf and Anchorhold landing. Mind the rail; it’s more of a suggestion.'],
    steps: [
      {
        id: 'escort', title: 'Ferry escort', hint: 'kitewick_dock',
        objectives: [{ type: 'encounter', id: 'ferry_escort', kills: 8, text: 'Defend the ferry from kite raiders' }],
        onStart: [{ do: 'startEncounter', id: 'ferry_escort' }],
      },
      {
        id: 'report', title: 'Safe harbour', hint: 'kitewick_dock',
        objectives: [{
          type: 'talk', npc: 'corwin', text: 'Report to Corwin',
          lines: [
            'Bessa came in with every passenger and only a few new holes. HA!',
            'Here, a Dockhand\'s Crossbow. Shoots a line across a gap, shoots a raider off a deck. Versatile, like me.',
          ],
        }],
      },
    ],
    rewards: { xp: 360, marks: 70, items: [{ item: 'xbow_dock' }] },
  },
  {
    id: 'sq_fence', title: 'A Quiet Word in the Hollow', kind: 'side', level: 6, giver: 'jory', zone: 'smugglers_hollow',
    requires: { quests: ['mq05'] },
    summary: 'Smuggler Quill lost a crate at the Windfall. Fetch it back, and don\'t mention it to Wick.',
    offer: [
      'Well now. A warden, in my little hollow. Shall I hide the silver or put the kettle on?',
      'Kettle, I think. You\'ve an honest face, and I\'ve a dishonest problem.',
      'A crate of mine went astray at the Windfall. Unmarked. Do bring it back. And if Wick asks, and Wick always asks, you were sightseeing.',
    ],
    progress: ['Still crateless, I see. The Windfall, dear. Behind the raiders. It\'s always behind the raiders.'],
    steps: [
      {
        id: 'crate', title: 'The unmarked crate', hint: 'windfall',
        objectives: [{ type: 'interact', ids: ['quill_crate'], text: 'Recover Quill\'s crate at the Windfall' }],
        onComplete: [
          { do: 'giveItem', item: 'quill_crate' },
          { do: 'toast', text: 'Kite raiders spotted you. They want that crate back.', kind: 'quest' },
        ],
      },
      {
        id: 'shake', title: 'Shake them off',
        objectives: [{ type: 'kill', kinds: ['kiteRaider'], count: 5, text: 'Shake off the kite raiders' }],
      },
      {
        id: 'deliver', title: 'Special delivery', hint: 'smugglers_hollow',
        objectives: [{
          type: 'talk', npc: 'jory', text: 'Deliver the crate to Quill',
          lines: [
            'Not a scratch on it. You\'ve done this before. Don\'t tell me; I\'d have to charge you.',
            'What\'s inside? Oh, nothing. Lamp oil. Wind maps. A very small, very angry cat. You didn\'t hear that last one.',
            'Take this pepperbox. It fell off a sky ship. Several sky ships, in fact. And remember: my shop is always open to friends.',
            'See the lower unloading post? Take that passage back to the Belfry. You may find a use for a quiet road.',
          ],
        }],
        onComplete: [
          { do: 'takeItem', item: 'quill_crate' },
          { do: 'setFlag', flag: 'quill_friend' },
        ],
      },
    ],
    rewards: { xp: 420, marks: 90, items: [{ item: 'pistol_pepperbox' }] },
  },
  {
    id: 'sq_nets', title: 'Nan\'s Nets', kind: 'side', level: 6, giver: 'nan', zone: 'fisher_cove',
    requires: { quests: ['mq06'] },
    summary: 'Driftrays have swum off wearing Nan\'s cloud-nets. Get them back.',
    offer: [
      'Driftrays. Pretty things, all fins and sunlight, and the manners of a gull at a picnic.',
      'They\'ve chewed through four of my best nets and swum off wearing them like scarves. Fetch them back, minnow. Nets don\'t grow on clouds.',
    ],
    progress: ['Rays swim in circles. Wait for the swoop, then hit them where the net is.'],
    steps: [
      {
        id: 'nets', title: 'Net retrieval', hint: 'fisher_cove',
        objectives: [{ type: 'collect', item: 'torn_net', count: 4, text: 'Take back Nan\'s nets from the Driftrays' }],
      },
      {
        id: 'return', title: 'Back to the cove', hint: 'fisher_cove',
        objectives: [{
          type: 'talk', npc: 'nan', text: 'Bring the nets to Nan',
          lines: [
            'Four nets, four holes, one very grateful old woman. Don\'t tell anyone I said grateful.',
            'I’ll hang a landing net below the north cliff. It catches anyone dropping in from Kitewick. The hoist brings you up.',
            'Here. A cloudshell. Fishers wear them so the long fall forgets about us. Mostly works.',
          ],
        }],
        onComplete: [{ do: 'takeItem', item: 'torn_net', count: 4 }],
      },
    ],
    rewards: { xp: 420, marks: 70, items: [{ item: 'charm_cloudshell' }] },
  },
  {
    id: 'sq_suli', title: 'Silk for the Kite-mother', kind: 'side', level: 8, giver: 'suli', zone: 'mossback_shrine',
    requires: { quests: ['mq07'] },
    summary: 'Suli\'s paper hawks are wearing thin. Take back stolen silk from the raiders\' Kite Camp.',
    offer: [
      'My hawks are tired. Paper wears thin on the wind, as people do.',
      'The raiders at their Kite Camp fly the finest red silk in the sky. Stolen, every thread. Steal it back for me.',
    ],
    progress: ['Silk remembers the hand that wove it. Bring it home.'],
    steps: [
      {
        id: 'silk', title: 'Red silk', hint: 'kite_camp',
        objectives: [{ type: 'collect', item: 'suli_silk', count: 6, text: 'Take bundled silk from Kite Camp raiders' }],
      },
      {
        id: 'return', title: 'Back to the shrine', hint: 'mossback_shrine',
        objectives: [{
          type: 'talk', npc: 'suli', text: 'Bring the silk to Suli',
          lines: [
            'Red as a heart. They will fly well, and they will remember whose they were.',
            'Take this launcher. Silk hawks are quicker than paper. Treat them kindly; they will return the favour, on your enemies.',
          ],
        }],
        onComplete: [{ do: 'takeItem', item: 'suli_silk', count: 6 }],
      },
    ],
    rewards: { xp: 650, marks: 110, items: [{ item: 'hawk_silkwing' }] },
  },
  {
    id: 'sq_crows', title: 'Thunder on the Perch', kind: 'side', level: 10, giver: 'hesk', zone: 'crows_perch',
    requires: { quests: ['mq08'] },
    summary: 'Harrow\'s crews keep the Crow\'s Perch stormcrows mad. Thin them and light the old brazier.',
    offer: [
      'Stormcrows roost at the Crow\'s Perch. They were always loud. Now they are loud and angry.',
      'Harrow\'s crews feed them powder and lightning-salt to keep them mad. Thin their numbers, and light the old brazier. The smoke calms what is left.',
    ],
    progress: ['Patience, and then a very hard swing. That is most of wisdom.'],
    steps: [
      {
        id: 'perch', title: 'Quiet the Perch', hint: 'crows_perch',
        objectives: [
          { type: 'kill', defIds: ['stormcrow'], count: 10, area: 'crows_perch', text: 'Thin the stormcrows at Crow\'s Perch' },
          { type: 'interact', ids: ['crows_brazier'], text: 'Light the Perch brazier' },
        ],
      },
      {
        id: 'return', title: 'The quiet after', hint: 'heights_dock',
        objectives: [{
          type: 'talk', npc: 'hesk', text: 'Return to Brother Hesk',
          lines: [
            'Listen. ... Quieter. Not silent; the sky is never silent. But quieter.',
            'When the Stormwall opens, the brazier will show the low hills where the high road turns for Kitewick.',
            'This feather fell from the oldest of them, long before the theft. It remembers the wind as it was. Carry it.',
          ],
        }],
      },
    ],
    rewards: { xp: 900, marks: 160, items: [{ item: 'charm_feather' }] },
  },
];

export const QUESTS: Readonly<Record<string, QuestDef>> = Object.fromEntries(
  [...MAIN, ...SIDE].map((q) => [q.id, q]),
);
export const MAIN_QUEST_IDS: readonly string[] = MAIN.map((q) => q.id);
export const SIDE_QUEST_IDS: readonly string[] = SIDE.map((q) => q.id);
export const QUEST_LIST: readonly QuestDef[] = [...MAIN, ...SIDE];

// ───────────────────────── bounties ─────────────────────────

export interface BountyDef {
  id: string;
  title: string;
  desc: string;
  defIds?: string[];
  kinds?: EnemyKind[];
  count: number;
  minLevel: number;
  maxLevel: number;
  elite?: boolean;
  /** Reward xp, expressed as same-level normal kills at the player's level on turn-in. */
  xpKills: number;
  marks: number;
  location?: string;
}

export const BOUNTIES: readonly BountyDef[] = [
  // named elites
  { id: 'b_butterhorn', title: 'Old Butterhorn', desc: 'A Cragram the size of a hay-cart, terrorising Goatfell. Dell says he\'s "just big-boned".', defIds: ['elite_butterhorn'], count: 1, minLevel: 3, maxLevel: 7, elite: true, xpKills: 8, marks: 45, location: 'goatfell' },
  { id: 'b_meg', title: 'Whistling Meg', desc: 'A wisp that whistles before she blows your lantern out. Fenn has stopped sleeping.', defIds: ['elite_meg'], count: 1, minLevel: 4, maxLevel: 8, elite: true, xpKills: 8, marks: 55, location: 'lanternwood' },
  { id: 'b_jory', title: 'Red Jory', desc: 'Kite raider. Laughs while he cuts lines. Wanted for forty-one counts of rudeness and two of piracy.', defIds: ['elite_jory'], count: 1, minLevel: 5, maxLevel: 9, elite: true, xpKills: 8, marks: 65, location: 'windfall' },
  { id: 'b_tollkeeper', title: 'The Tollkeeper', desc: 'A stone sentinel blocking the old Underglow road. It wants a toll. Nobody knows in what.', defIds: ['elite_tollkeeper'], count: 1, minLevel: 7, maxLevel: 11, elite: true, xpKills: 8, marks: 85, location: 'lowmere' },
  { id: 'b_mothergloom', title: 'Mother Gloom', desc: 'Queen of the Belfry swarm. Every Gloomwing in the Underglow is one of her children, and she wants more.', defIds: ['elite_mothergloom'], count: 1, minLevel: 7, maxLevel: 11, elite: true, xpKills: 8, marks: 85, location: 'sunken_belfry' },
  { id: 'b_sunscale', title: 'Sunscale', desc: 'A Driftray so old its fins have gone gold. It swoops off the Highmeadow rim for sport.', defIds: ['elite_sunscale'], count: 1, minLevel: 8, maxLevel: 12, elite: true, xpKills: 8, marks: 95, location: 'highmeadow' },
  { id: 'b_pell', title: 'Gunnery Sergeant Pell', desc: 'Harrow\'s best shot. No relation to Ora, and Ora would like that written down.', defIds: ['elite_pell'], count: 1, minLevel: 9, maxLevel: 12, elite: true, xpKills: 8, marks: 110, location: 'kite_camp' },
  { id: 'b_skyrender', title: 'Skyrender', desc: 'The great stormcrow of the Perch. Its shadow has lightning in it.', defIds: ['elite_skyrender'], count: 1, minLevel: 10, maxLevel: 12, elite: true, xpKills: 8, marks: 125, location: 'crows_perch' },
  { id: 'b_ember', title: 'Warden of Ember', desc: 'An iron brute squatting on the Ember Shrine. Once the brazier is lit, it patrols the northwest slope.', defIds: ['elite_ember'], count: 1, minLevel: 8, maxLevel: 12, elite: true, xpKills: 8, marks: 100, location: 'shrine_ember' },
  { id: 'b_gale', title: 'Warden of Gale', desc: 'A stormcrow nesting in the Gale Shrine\'s bell. Once the beacon is lit, look northwest below the terrace.', defIds: ['elite_gale'], count: 1, minLevel: 8, maxLevel: 12, elite: true, xpKills: 8, marks: 100, location: 'shrine_gale' },
  { id: 'b_echo', title: 'Warden of Echo', desc: 'A runed sentinel, older than the shrine it guards. Once the pipes are lit, it walks the north slope.', defIds: ['elite_echo'], count: 1, minLevel: 8, maxLevel: 12, elite: true, xpKills: 8, marks: 100, location: 'shrine_echo' },
  // rare-variant hunts
  { id: 'r_goldhorn', title: 'Hunt: Goldhorn Cragram', desc: 'A Cragram with horns like polished brass. Dell wants a look; Wick wants it on the ledger.', defIds: ['goat_rare'], count: 1, minLevel: 1, maxLevel: 5, xpKills: 5, marks: 25, location: 'goatfell' },
  { id: 'r_gleamling', title: 'Hunt: Gleamling', desc: 'A Zephyrling that glitters like spilled sugar. Fenn saw it beyond the lanterns in Lanternwood.', defIds: ['wisp_rare'], count: 1, minLevel: 1, maxLevel: 6, xpKills: 5, marks: 28, location: 'lanternwood' },
  { id: 'r_crimson', title: 'Hunt: Crimson Kite', desc: 'A raider on a blood-red kite, faster than the rest and twice as smug.', defIds: ['kite_raider_rare'], count: 1, minLevel: 3, maxLevel: 9, xpKills: 5, marks: 40, location: 'windfall' },
  { id: 'r_thunderhead', title: 'Hunt: Thunderhead', desc: 'A stormcrow wrapped in its own little storm. Bring a strong stomach and a stronger crossbow.', defIds: ['stormcrow_rare'], count: 1, minLevel: 8, maxLevel: 12, xpKills: 5, marks: 90, location: 'crows_perch' },
  // culls, by level band
  { id: 'c_goats', title: 'Cull: Cragrams', desc: 'Too many goats on the bridge road. Wick would like fewer goats.', defIds: ['goat'], count: 8, minLevel: 1, maxLevel: 4, xpKills: 4, marks: 18 },
  { id: 'c_wisps', title: 'Cull: Zephyrlings', desc: 'The orchards are getting blown about. Puff the puffers.', defIds: ['wisp'], count: 8, minLevel: 1, maxLevel: 5, xpKills: 4, marks: 22 },
  { id: 'c_raiders', title: 'Cull: Kite Raiders', desc: 'Red kites over the Windfall. Cut their lines.', defIds: ['kite_raider'], count: 8, minLevel: 3, maxLevel: 7, xpKills: 4, marks: 30 },
  { id: 'c_rootlings', title: 'Cull: Rootlings', desc: 'Rootlings are popping up in the terraces like angry turnips.', defIds: ['rootling'], count: 10, minLevel: 4, maxLevel: 7, xpKills: 4, marks: 34 },
  { id: 'c_skyrays', title: 'Cull: Driftrays', desc: 'Driftrays are swooping the ferry lanes. Thin them out.', defIds: ['skyray'], count: 8, minLevel: 4, maxLevel: 8, xpKills: 4, marks: 36 },
  { id: 'c_deckhands', title: 'Cull: Gull Deckhands', desc: 'Harrow\'s crews are getting comfortable. Make them uncomfortable.', defIds: ['deckhand'], count: 10, minLevel: 5, maxLevel: 9, xpKills: 4, marks: 42 },
  { id: 'c_gloomwings', title: 'Cull: Gloomwings', desc: 'The Underglow swarms are spilling into the fishing lanes.', defIds: ['gloomwing'], count: 12, minLevel: 5, maxLevel: 8, xpKills: 4, marks: 44 },
  { id: 'c_sentinels', title: 'Cull: Keel Sentinels', desc: 'Old stone, woken wrong. Put them back to sleep, firmly.', defIds: ['sentinel'], count: 5, minLevel: 6, maxLevel: 9, xpKills: 4, marks: 50 },
  { id: 'c_gunners', title: 'Cull: Gull Gunners', desc: 'Anyone who shoots at the post-kites answers to Wick.', defIds: ['gunner'], count: 8, minLevel: 6, maxLevel: 11, xpKills: 4, marks: 56 },
  { id: 'c_bombardiers', title: 'Cull: Powder Monkeys', desc: 'They\'ve singed the shrine steps. Wick\'s eyebrows have not recovered.', defIds: ['bombardier'], count: 6, minLevel: 7, maxLevel: 11, xpKills: 4, marks: 60 },
  { id: 'c_brutes', title: 'Cull: Gull Brutes', desc: 'Big, slow, and in the way. Gusts won\'t budge them. Bolts might.', defIds: ['brute'], count: 6, minLevel: 8, maxLevel: 12, xpKills: 4, marks: 72 },
  { id: 'c_stormcrows', title: 'Cull: Stormcrows', desc: 'They spit lightning at the Heights Dock. Hesk calls it "rude weather".', defIds: ['stormcrow'], count: 10, minLevel: 9, maxLevel: 12, xpKills: 4, marks: 80 },
  { id: 'c_raiders_hi', title: 'Cull: Kite Camp Raiders', desc: 'The Kite Camp is restocking. Make it an expensive restock.', defIds: ['kite_raider'], count: 10, minLevel: 8, maxLevel: 12, xpKills: 4, marks: 76 },
];

// ───────────────────────── happenings ─────────────────────────

export type HappeningObjective =
  | { type: 'kill'; defIds?: string[]; kinds?: EnemyKind[]; count: number; area?: string }
  | { type: 'flag'; flag: string; count: number }
  | { type: 'reach'; location: string }
  | { type: 'interact'; id: string };

export interface HappeningTier {
  /** Progress needed for this tier. */
  at: number;
  name: string;
  /** Xp as same-level normal kills at the player's level. */
  xpKills: number;
  marks: number;
  items?: { item: string; count?: number }[];
  /** Roll a random gear piece of at least this quality. */
  gear?: boolean;
}

export interface HappeningDef {
  id: string;
  title: string;
  description: string;
  /** Seconds. */
  duration: number;
  objective: HappeningObjective;
  objectiveText: string;
  tiers: HappeningTier[];
  /** Shop that is open while the happening runs. */
  shop?: string;
  /** Item granted per progress tick (e.g. starfall windglass). */
  perTick?: { item: string; count?: number };
  /** The first successful clear pays. Replays can still be cleared. */
  rewardOnce?: boolean;
}

export const HAPPENINGS: Readonly<Record<string, HappeningDef>> = {
  kite_raid: {
    id: 'kite_raid', title: 'Kite Raid!',
    description: 'Red kites are bearing down on the Anchorhold ferry. Guard the crew and keep the sailcloth aboard.',
    duration: 120,
    objective: { type: 'kill', kinds: ['kiteRaider'], count: 8, area: 'ferry_escort' },
    objectiveText: 'Drive off ferry raiders or secure the sailcloth',
    tiers: [
      { at: 3, name: 'Bronze', xpKills: 3, marks: 25 },
      { at: 5, name: 'Silver', xpKills: 6, marks: 45, items: [{ item: 'kite_silk', count: 2 }] },
      { at: 8, name: 'Gold', xpKills: 10, marks: 75, gear: true },
    ],
  },
  ferry_watch: {
    id: 'ferry_watch', title: 'Bessa’s Ferry Watch',
    description: 'Red kites are closing in on Bessa. Lash both cargo ties or drive off the raiders.',
    duration: 56,
    objective: { type: 'kill', kinds: ['kiteRaider'], count: 4, area: 'ferry_watch' },
    objectiveText: 'Lash both cargo ties or drive off four raiders',
    rewardOnce: true,
    tiers: [{ at: 4, name: 'Secured', xpKills: 4, marks: 28, items: [{ item: 'kite_silk', count: 1 }] }],
  },
  starfall: {
    id: 'starfall', title: 'Starfall',
    description: 'Windglass is falling like shooting stars. Catch the shards before they fade into the clouds.',
    duration: 90,
    objective: { type: 'flag', flag: 'starfall_glass', count: 8 },
    objectiveText: 'Catch fallen windglass',
    perTick: { item: 'windglass' },
    tiers: [
      { at: 3, name: 'Bronze', xpKills: 3, marks: 20 },
      { at: 6, name: 'Silver', xpKills: 6, marks: 40, items: [{ item: 'gustberry', count: 3 }] },
      { at: 8, name: 'Gold', xpKills: 10, marks: 70, gear: true },
    ],
  },
  mossback_song: {
    id: 'mossback_song', title: 'Mossback Sings',
    description: 'Old Mossback is singing. Land by his shrine and listen for the low note before he moves on.',
    duration: 75,
    objective: { type: 'flag', flag: 'mossback_song_heard', count: 1 },
    objectiveText: 'Listen quietly by Mossback’s shrine',
    tiers: [{ at: 1, name: 'Gold', xpKills: 8, marks: 60, items: [{ item: 'tonic', count: 2 }], gear: true }],
  },
  merchant_balloon: {
    id: 'merchant_balloon', title: 'The Merchant Balloon',
    description: 'A patched, striped balloon drifts in on the evening wind. Bartleby Gusset is open for business, briefly.',
    duration: 180,
    objective: { type: 'interact', id: 'merchant_balloon' },
    objectiveText: 'Visit the merchant balloon',
    shop: 'balloon',
    tiers: [{ at: 1, name: 'Visited', xpKills: 2, marks: 0, items: [{ item: 'gustberry', count: 2 }] }],
  },
};

/** The outing uses the same Starfall, with a small order instead of the public prize tiers. */
export const SALVAGE_STARFALL: HappeningDef = {
  ...HAPPENINGS.starfall,
  description: 'Corwin needs two pieces of windglass. Catch them in the return wind or gather them from Highmeadow.',
  objective: { type: 'flag', flag: 'starfall_glass', count: 2 },
  objectiveText: 'Catch windglass for Corwin',
  tiers: [{ at: 2, name: 'Salvaged', xpKills: 2, marks: 12 }],
  rewardOnce: true,
};

// ───────────────────────── collectibles ─────────────────────────

export interface CollectibleMilestone {
  at: number;
  marks: number;
  items?: { item: string; count?: number }[];
  text: string;
}

export interface CollectibleDef {
  kind: 'chime' | 'vista' | 'cache';
  name: string;
  total: number;
  /** Xp per find, as same-level normal kills. */
  xpKills: number;
  milestones: CollectibleMilestone[];
}

export const COLLECTIBLES: Readonly<Record<'chime' | 'vista' | 'cache', CollectibleDef>> = {
  chime: {
    kind: 'chime', name: 'Wind Chimes', total: 30, xpKills: 1,
    milestones: [
      { at: 5, marks: 50, text: 'Five chimes found. The wind sounds a little less lonely.' },
      { at: 10, marks: 100, items: [{ item: 'gustberry', count: 5 }], text: 'Ten chimes! Somewhere, Ora is smiling.' },
      { at: 20, marks: 200, items: [{ item: 'tonic_major', count: 2 }], text: 'Twenty chimes. The Reach is starting to sing.' },
      { at: 30, marks: 400, items: [{ item: 'charm_windsong' }], text: 'Every chime in the Reach! The wind has its voice back.' },
    ],
  },
  vista: {
    kind: 'vista', name: 'Vistas', total: 8, xpKills: 2,
    milestones: [
      { at: 4, marks: 80, text: 'Half the Reach\'s great views, seen.' },
      { at: 8, marks: 250, items: [{ item: 'charm_horizon' }], text: 'Every vista in the Reach. You have seen it all.' },
    ],
  },
  cache: {
    kind: 'cache', name: 'Treasure Caches', total: 25, xpKills: 1,
    milestones: [
      { at: 5, marks: 60, text: 'Five caches cracked.' },
      { at: 10, marks: 150, items: [{ item: 'tonic', count: 3 }], text: 'Ten caches. Quill would be proud.' },
      { at: 25, marks: 500, items: [{ item: 'charm_hoard' }], text: 'Every cache in the Reach. You hoarder.' },
    ],
  },
};
