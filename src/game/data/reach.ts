export const REACH_CALLS = {
  first_road: {
    npc: 'brisa', name: 'Brisa', site: 'kite_run_pennant', expires: 95,
    goal: 'Ride the Kite Run with Brisa',
    text: 'Tam said the plank can carry a line now. I can meet you at the Kite Run pennant and try the road you leave.',
  },
  ferry_warning: {
    npc: 'corwin', name: 'Corwin', site: 'kitewick_ferry', expires: 75,
    goal: 'Help the Anchorhold ferry',
    text: 'Red kites off the Anchorhold ferry. We’re carrying Ilse’s sailcloth. Come to the old wharf or meet the ferry in the gap.',
  },
  ferry_lost: {
    npc: 'ilse', name: 'Ilse', site: 'kitewick_fanmaker', expires: 120,
    goal: 'Recover the missing sailcloth',
    text: 'The sailcloth washed up around the Orchard bridges. Bring back any parcels you see. I’ve left my shears out.',
  },
  ferry_saved: {
    npc: 'corwin', name: 'Corwin', site: 'kitewick_dock', expires: 100,
    goal: 'Ask Ilse about the rescued sailcloth',
    text: 'The sailcloth is home. Bartleby put a bolt of the good weave aside for Ilse.',
  },
  ferry_watch: {
    npc: 'corwin', name: 'Corwin', site: 'kitewick_ferry', expires: 75,
    goal: 'Board Bessa to stand watch',
    text: 'Bessa could use a watch. Meet the ferry at her next stop. Lash the cargo ties or drive the red kites off her deck.',
  },
  starfall: {
    npc: 'brisa', name: 'Brisa', site: 'kitewick_dock', expires: 90,
    goal: 'Catch the falling windglass',
    text: 'See the light falling above the meadows? Catch windglass before the shards melt. Tam will know what to do with it.',
  },
  mossback_song: {
    npc: 'suli', name: 'Suli', site: 'mossback_listen', expires: 75,
    goal: 'Listen by Mossback’s shrine',
    text: 'Old Mossback has found a low note. Land by the shrine and hear where he goes with it.',
  },
  merchant_balloon: {
    npc: 'bartleby', name: 'Bartleby', site: 'merchant_bartleby_post', expires: 180,
    goal: 'Meet the merchant balloon at its mooring',
    text: 'Look for my striped sail between Kitewick and the Windfall. I’ll trade while the mooring ropes hold.',
  },
} as const;

export type ReachCallId = keyof typeof REACH_CALLS;
