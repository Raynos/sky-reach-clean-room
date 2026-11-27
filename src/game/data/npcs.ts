/** NPC table. `location` is a world location id where the world layer places them. */

export type NpcRole =
  | 'reachwarden' | 'elder' | 'boardwright' | 'fanmaker' | 'dockmaster' | 'bounty' | 'merchant'
  | 'lookout' | 'farmer' | 'fisher' | 'hermit' | 'monk' | 'lamplighter' | 'courier' | 'fence';

export interface NpcDef {
  id: string;
  name: string;
  title: string;
  location: string;
  role: NpcRole;
  /** One line for the view layer's procedural model / portrait. */
  look: string;
  /** Floating speech shown as the player walks by. */
  barks: string[];
  /** Shop opened from this npc's dialog. */
  shop?: string;
  /** Only present while a happening runs (merchant balloon). */
  transient?: boolean;
}

const LIST: NpcDef[] = [
  {
    id: 'oda', name: 'Oda Kessrin', title: 'Marshal of Westgate', location: 'westgate', role: 'reachwarden',
    look: 'Broad, grey-cropped woman in a wind-scoured blue warden\'s coat, one sleeve pinned, a long glaive across her back.',
    barks: ['Road\'s open. Mind the edges.', 'Wind\'s sulking again.', 'Seen worse. Not much worse.', 'Keep your feet under you, Warden.'],
  },
  {
    id: 'maren', name: 'Maren Tole', title: 'Reeve of Kitewick', location: 'kitewick_square', role: 'elder',
    look: 'Small, silver-braided elder in a patchwork shawl of old kite-cloth, leaning on a staff hung with tiny bells.',
    barks: ['A kite is only a wish with string.', 'Mind the children, they fly lower than they should.', 'Good evening. It\'s always good evening.', 'The wind will come back. It always comes back.'],
  },
  {
    id: 'tam', name: 'Tam Barrow', title: 'Board-wright', location: 'kitewick_boardwright', role: 'boardwright',
    look: 'Lanky young man covered in sawdust, goggles pushed up into wild red hair, a pencil behind each ear.',
    barks: ['Sand, sand, sand, sand...', 'Who took my good plane? Who took it?', 'Boards! Get your boards! Well, ask nicely first.', 'Oh, that\'s going to wobble. That\'s fine. Wobble is character.'],
    shop: 'tam',
  },
  {
    id: 'ilse', name: 'Ilse Fennick', title: 'Fan-maker', location: 'kitewick_fanmaker', role: 'fanmaker',
    look: 'Precise, sharp-featured woman with ink-stained fingers, a dozen fans hung open behind her like a peacock\'s tail.',
    barks: ['A good fold is a good argument.', 'Do not touch the display fans.', 'Hm. Your grip is still wrong.', 'Silk, bone, patience. In that order.'],
    shop: 'ilse',
  },
  {
    id: 'corwin', name: 'Corwin Hale', title: 'Dockmaster', location: 'kitewick_dock', role: 'dockmaster',
    look: 'Barrel-chested old sky-sailor with a white beard braided with rope, a brass speaking-horn on his belt.',
    barks: ['FERRY\'S IN! Ferry\'s... no, that\'s a cloud.', 'Ho there! Mind the gangplank!', 'Skiffs for hire! Barely leak!', 'Wind\'s thin. Sails are sad. I\'m sad.'],
    shop: 'corwin',
  },
  {
    id: 'wick', name: 'Wick', title: 'Bounty-keeper', location: 'kitewick_bounty', role: 'bounty',
    look: 'Thin, owl-eyed man with spectacles on a chain, ledger under one arm, standing before a board pinned with wanted posters.',
    barks: ['Bounties posted. Bounties paid. Bounties counted twice.', 'Seven goats. No, eight. Write it down.', 'Fresh posters on the board.', 'I see you, warden. I see everyone.'],
  },
  {
    id: 'ora', name: 'Ora Pell', title: 'General goods', location: 'kitewick_square', role: 'merchant',
    look: 'Round, rosy shopkeeper in an apron covered in pockets, a basket of gustberries on her hip and wind chimes in her hair.',
    barks: ['Tonics! Fresh tonics! Mostly fresh!', 'You look peaky. Have a berry.', 'Did you hear that? Chimes. Somewhere.', 'No relation to that sergeant. None.'],
    shop: 'ora',
  },
  {
    id: 'pim', name: 'Pim', title: 'Young lookout', location: 'windfall_lookout', role: 'lookout',
    look: 'Small, freckled child in an oversized lookout\'s coat, clutching a brass spyglass taller than their forearm.',
    barks: ['I see a cloud! And another cloud!', 'Kites! No. Birds. No. Kites!', 'Warden! Hi! Hello! Hi!', 'Lookout Pim, on duty, sir! Ma\'am! Warden!'],
  },
  {
    id: 'dell', name: 'Dell Hobb', title: 'Farmer', location: 'millstone', role: 'farmer',
    look: 'Stout, sun-browned farmer in a straw hat and braces, chewing a grass stem beside a creaking windmill.',
    barks: ['Mill\'s turning slow.', 'Seen a goat? Three goats?', 'Fine evening for it. Whatever it is.', 'Turnip used to sleep right there.'],
  },
  {
    id: 'nan', name: 'Nan Brindle', title: 'Cloud-fisher', location: 'fisher_cove', role: 'fisher',
    look: 'Weathered old woman in an oilskin, pipe clenched in her teeth, a long cloud-net rod over her shoulder and lanterns hung from her hat.',
    barks: ['Fish are biting. Cloud-fish. Bite hard.', 'Mind the drop, minnow.', 'Forty years on this cove.', 'Smells like rain. It never rains.'],
  },
  {
    id: 'suli', name: 'Suli', title: 'Kite-mother', location: 'mossback_shrine', role: 'hermit',
    look: 'Tall, serene hermit wrapped in paper-white robes, dozens of folded paper hawks perched on her arms and shoulders.',
    barks: ['The wind is listening.', 'Fold, crease, breathe.', 'The old one dreams of the open sky.', 'Welcome back, little gust.'],
  },
  {
    id: 'hesk', name: 'Hesk', title: 'Shrine-keeper of the Heights', location: 'heights_dock', role: 'monk',
    look: 'Bald, calm monk in saffron and grey, prayer-streamers tied to his wrists that always stream sideways.',
    barks: ['Breathe in. Breathe out.', 'The shrines remember.', 'The air is thin. Speak less.', 'A clear sky is a kind of prayer.'],
  },
  {
    id: 'fenn', name: 'Fenn', title: 'Lamplighter of Lanternwood', location: 'lanternwood', role: 'lamplighter',
    look: 'Stooped, white-whiskered old man with a long brass lighting-pole and a lantern hung on his hip, humming to himself.',
    barks: ['Hello, Marigold. Hello, Pip.', 'Where did I leave the oil? Hm.', 'Dark tonight. Always dark tonight.', 'Every lamp has a name.'],
  },
  {
    id: 'brisa', name: 'Brisa', title: 'Courier of Eastgate', location: 'eastgate', role: 'courier',
    look: 'Wiry, sharp-eyed courier in a red scarf and flight goggles, a battered board strapped to her back and a stopwatch in hand.',
    barks: ['Sixty-one seconds. Remember it.', 'Move, move, move.', 'Post\'s late. Post is never late.', 'You call that fast?'],
  },
  {
    id: 'jory', name: 'Quill', title: 'Fence of Smugglers\' Hollow', location: 'smugglers_hollow', role: 'fence',
    look: 'Elegant, silver-tongued smuggler in a long plum coat with too many pockets, a quill pen tucked behind one ear and a lazy smile.',
    barks: ['Psst. Not you. Well... maybe you.', 'Everything has a price. Even me.', 'I\'ve never heard of Red Jory. Different Jory.', 'Lovely evening for business.'],
    shop: 'quill',
  },
  {
    id: 'bartleby', name: 'Bartleby Gusset', title: 'Travelling merchant', location: 'merchant_balloon', role: 'merchant', transient: true,
    look: 'Portly merchant in a striped waistcoat and an enormous goggled aviator hat, leaning out of a patched balloon basket.',
    barks: ['Rare goods! Strange goods! Slightly singed goods!', 'Only here till the wind turns!', 'Come up, come up! Mind the sandbags!'],
    shop: 'balloon',
  },
];

export const NPCS: Readonly<Record<string, NpcDef>> = Object.fromEntries(LIST.map((n) => [n.id, n]));
export const NPC_LIST: readonly NpcDef[] = LIST;
