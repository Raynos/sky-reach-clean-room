/**
 * Conversational text that is not tied to a quest step: greetings, idle
 * chatter (which changes as the story moves on), and shop / bounty openers.
 * Quest offer / progress / turn-in lines live with the quests in quests.ts.
 */

export interface ChatterCond {
  /** All of these quests completed. */
  done?: string[];
  /** None of these quests completed. */
  notDone?: string[];
  /** All of these flags set. */
  flags?: string[];
  /** None of these flags set. */
  notFlags?: string[];
}

export interface Chatter {
  when?: ChatterCond;
  lines: string[];
}

export interface NpcDialog {
  greeting: string[];
  /** Later entries win when several match; one chatter is shown per visit, rotating. */
  chatter: Chatter[];
  shopLabel?: string;
  shopLine?: string;
  bye?: string;
}

export const DIALOG: Readonly<Record<string, NpcDialog>> = {
  oda: {
    greeting: ['Warden.', 'Back on the west road, are we?', 'Still in one piece. Good.'],
    chatter: [
      { lines: ['Westgate Rest. Not much rest, not much gate. Still, it\'s the road in.'] },
      { lines: ['I\'ve held this gate twenty years. Never seen the wind this thin. Never.'] },
      { when: { done: ['mq04'] }, lines: ['Pirates on the Windfall. In my day they had the decency to stay at sea.'] },
      { when: { done: ['mq08'] }, lines: ['They say the Stormwall\'s thinning. Takes a lot to thin a wall made of weather.'] },
      { when: { done: ['mq10'] }, lines: ['Wind\'s back. My knees ache again. Best news I\'ve had in a month.'] },
    ],
    bye: 'Go on, then.',
  },
  maren: {
    greeting: ['Warden! Sit, sit. Well, stand, then.', 'There you are.', 'The bells told me you were coming.'],
    chatter: [
      { lines: ['Kitewick was built by people who fell. They caught themselves on a rock and decided to stay.'] },
      { lines: ['When the wind is good, the whole town flies kites at sunset. Since it is always sunset, that is a lot of kites.'] },
      { when: { done: ['mq05'] }, lines: ['One chime safe. I can feel the Windheart breathing a little easier.'] },
      { when: { done: ['mq07'] }, lines: ['You rode Mossback! My grandmother rode him once. She never stopped talking about it. Neither will you.'] },
      { when: { done: ['mq10'] }, lines: ['Listen to the kite-strings sing. That is the sound of a town breathing out.'] },
    ],
    bye: 'Fair winds, warden.',
  },
  tam: {
    greeting: ['Oh! Hi! Don\'t step on that.', 'Warden! How\'s the board? Don\'t tell me if it\'s bad.', 'Hello hello hello.'],
    chatter: [
      { lines: ['A good board wants to fly. A great board wants to fly and also not throw you off.'] },
      { when: { done: ['mq02'] }, lines: ['Glow-bridges carry boards because the glowglass likes the windglass. They\'re friends. I think. Science!'] },
      { when: { done: ['mq06'] }, lines: ['Ray fins! If you\'ve got Driftray fins I\'ll make something that\'ll make your teeth go numb.'] },
      { when: { done: ['mq10'] }, lines: ['The wind\'s back and my boards are SINGING. I\'m not crying. It\'s sawdust.'] },
    ],
    shopLabel: 'Browse boards & fittings',
    shopLine: 'Tighter turns or a longer glide. Try either on the plank. I can put it back to stock for free.',
    bye: 'Lean into the turns!',
  },
  ilse: {
    greeting: ['Ah. You again. Hold your fan properly.', 'Welcome to my workshop. Touch nothing.', 'Good evening, warden.'],
    chatter: [
      { lines: ['A fan is not a weapon. It is an argument with the air, and I always win.'] },
      { when: { done: ['mq04'] }, lines: ['How is the Galewing? Do not answer; I can see it in your wrist. Better. Still not good.'] },
      { when: { done: ['mq07'] }, lines: ['Stormcrow quills, if you find them. I have plans. Expensive plans.'] },
    ],
    shopLabel: 'Browse fans & glaives',
    shopLine: 'Every piece here is my work, except the ugly ones. Those are my apprentice\'s.',
    bye: 'Fold carefully.',
  },
  corwin: {
    greeting: ['HO, warden!', 'Ahoy! Mind the ropes.', 'Warden! Come to hire a skiff? They barely leak!'],
    chatter: [
      { lines: ['Forty years on this dock. Forty! And I\'ve only fallen off it nine times.'] },
      { lines: ['Ferries run to Anchorhold and back. When the raiders let them.'] },
      { when: { flags: ['brisa_corwin_recovered'] }, lines: ['Brisa says the ferry missed her. I say I had time to put a kettle on before she came round the bend.'] },
      { when: { flags: ['brisa_helped'] }, lines: ['That turn off the Orchard net? I’ve put it in the skiff log. Brisa wants her name first.'] },
      { when: { flags: ['corwin_gull_recovery'] }, lines: ['We came round wider for you under the Gull. The kettle stayed on this time.'] },
      { when: { done: ['mq09'] }, lines: ['You boarded the Cinder Gull? From the RIGGING? Warden, I want to shake your hand. Both hands.'] },
    ],
    shopLabel: 'Crossbows & skiffs',
    shopLine: 'Bolts, bows and boats. The three B\'s of a happy dock.',
    bye: 'Fair winds and following clouds!',
  },
  wick: {
    greeting: ['Warden. You\'re here. I\'ve noted it.', 'Ah. The bounty-hunter. Ledger\'s open.', 'Back again. Good. The board is full.'],
    chatter: [
      { lines: ['Every bounty is a story with a price on the end. I only care about the end.'] },
      { lines: ['Quill? Never heard of Quill. Who\'s Quill? Write that down. No, don\'t.'] },
    ],
    bye: 'Paid in full. Or not yet. We\'ll see.',
  },
  ora: {
    greeting: ['Hello, love! In you come.', 'There\'s my favourite warden. Have a berry.', 'Oh, good, a customer. Or a visitor. Both is best.'],
    chatter: [
      { lines: ['Gustberries grow on the Orchard Steps. They fizz because they\'re full of wind. Probably.'] },
      { lines: ['That sergeant on the wanted posters is NOT my relation. Pell is a very common name.'] },
      { when: { done: ['mq06'] }, lines: ['Nan Brindle! Is she still alive? Of course she is. Too stubborn to fall.'] },
    ],
    shopLabel: 'Trade for supplies & charms',
    shopLine: 'I buy Cragram horns. Fourteen marks gets you a Lucky Acorn, if you fancy a little luck in the next scrap.',
    bye: 'Eat something!',
  },
  pim: {
    greeting: ['Warden! Hi!', 'Lookout Pim reporting!', 'You came back! Nobody comes back up here.'],
    chatter: [
      { lines: ['From up here you can see EVERY island. Well. Most of them. Some of them are behind other ones.'] },
      { when: { done: ['mq07'] }, lines: ['I SAW YOU ON MOSSBACK. I saw you! Through the spyglass! You waved! Did you wave? I waved.'] },
      { when: { done: ['mq10'] }, lines: ['The kites are all up! All of them! Look! LOOK!'] },
    ],
    bye: 'Bye! Come back! Bye!',
  },
  dell: {
    greeting: ['Evenin\'.', 'Oh. It\'s you. Good.', 'Mill\'s turning. Slow, but turning.'],
    chatter: [
      { lines: ['Millstone grinds the flour for all of Kitewick. Needs wind, though. Everything needs wind.'] },
      { when: { done: ['sq_goats'] }, lines: ['Hung the bells over the door. When the wind blows, it\'s like they\'re home.'] },
      { when: { done: ['mq10'] }, lines: ['Mill\'s fair spinning now. Might even take a day off. Might not.'] },
    ],
    bye: 'Mind how you go.',
  },
  nan: {
    greeting: ['Minnow.', 'Ah. The topsider.', 'Sit. No. Don\'t sit there. That\'s bait.'],
    chatter: [
      { lines: ['Down here the light comes from the mushrooms. Up there it comes from the sun. Both of \'em lie.'] },
      { lines: ['Cloud-fish taste like nothing much. Like a cold breath. Good with butter.'] },
      { when: { done: ['mq07'] }, lines: ['Mossback came to the bell. Course he did. Told you he would.'] },
    ],
    bye: 'Off you swim.',
  },
  suli: {
    greeting: ['Little gust.', 'The kites said you would come.', 'Welcome to the back of the world.'],
    chatter: [
      { lines: ['Mossback is older than the Reach. The islands are only things that happened while he slept.'] },
      { lines: ['Each hawk carries a name. I will not tell you yours. It would make you shy.'] },
    ],
    bye: 'Fly well.',
  },
  hesk: {
    greeting: ['Peace, warden.', 'Breathe.', 'You climbed well.'],
    chatter: [
      { lines: ['The Heights are where the wind is born. It is noisy up here, as nurseries are.'] },
      { when: { done: ['mq08'] }, lines: ['The shrines burn steady. I sleep better. The crows do not.'] },
      { when: { done: ['mq10'] }, lines: ['Do you hear it? The Windheart, ringing true. Sit a while and listen.'] },
    ],
    bye: 'Go gently. Or go quickly. Either is a way.',
  },
  fenn: {
    greeting: ['Hm? Oh! Hello, hello.', 'Is it evening? It\'s always evening.', 'Mind Marigold, she\'s hot.'],
    chatter: [
      { lines: ['I\'ve lit these lamps for sixty years. Every one has a name. Most of them have opinions.'] },
      { when: { notFlags: ['lantern_tide_completed'] }, lines: ['Ring the lamp by Westgate Shrine and take a ride with the carp. I’ll have the kettle on.'] },
      { when: { done: ['sq_lanterns'] }, lines: ['Look at them glow. Pip is showing off again.'] },
    ],
    bye: 'Mind the dark.',
  },
  brisa: {
    greeting: ['What.', 'You again. Faster this time?', 'Talk fast.'],
    chatter: [
      { lines: ['Eastgate road runs off the edge of the map. I\'ve run it. Nothing out there but more post.'] },
      { when: { done: ['sq_courier'], notFlags: ['courier_medal:post', 'courier_medal:stock', 'courier_medal:exhibition'] }, lines: ['Still sixty-one. Still mine.'] },
      { when: { flags: ['courier_medal:post'] }, lines: ['It was sixty-one for three years. The bag gets lighter after the first turn. That’s where you got me.'] },
      { when: { flags: ['lantern_tide_completed'] }, lines: ['I saw that blue lamp on your board before I saw you. I’d give a month’s pay to get one on the mailbag.'] },
      { when: { flags: ['brisa_helped'] }, lines: ['You drew a good turn off the Orchard net. I kept it. For work.'] },
      { when: { flags: ['brisa_corwin_recovered'] }, lines: ['Corwin took the whole sky to turn. I had time to sort the mail while I waited.'] },
      { when: { flags: ['brisa_returned_favor'] }, lines: ['Under the Gull? Same turn you gave me. Closer to the rigging, that’s all.'] },
    ],
    bye: 'Go.',
  },
  jory: {
    greeting: ['Well, well.', 'Ah, my favourite warden. My only warden.', 'Do come in. Shut the door. There is no door. Shut it anyway.'],
    chatter: [
      { lines: ['Red Jory? Ugh. No relation. The name\'s been ruined by a man with a kite and no manners.'] },
      { lines: ['Everything in the Hollow is legal. Somewhere. In some sky.'] },
      { when: { flags: ['quill_friend'] }, lines: ['For a friend, I have... special stock. Don\'t tell Wick. Wick knows. Don\'t tell him anyway.'] },
    ],
    shopLabel: 'Do a little business',
    shopLine: 'I buy materials at a premium. I sell curiosities at a premium. Premium is my favourite word.',
    bye: 'We never met.',
  },
  bartleby: {
    greeting: ['Welcome aboard! Mind the sandbags!', 'A customer! On the wind! Marvellous!'],
    chatter: [{ lines: ['I go where the wind goes. Lately the wind has been going nowhere, so I\'ve been everywhere.'] }],
    shopLabel: 'Browse the basket',
    shopLine: 'Berries and tonics for the road. I’ve one spare brass clasp too. It’ll steady your swing when the deck won’t.',
    bye: 'Until the wind brings me back!',
  },
};

/** Generic fallback for npcs without dialog data. */
export const FALLBACK_DIALOG: NpcDialog = {
  greeting: ['Evening.'],
  chatter: [{ lines: ['Fine wind today. Or it would be, if there were any.'] }],
};
