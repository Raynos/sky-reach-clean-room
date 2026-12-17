# Suli keeps watch

[Watch Suli fold her scout, turn at the shot and signal the Warden](suli/scout.mp4). Original on the left, revised on the right. The film cuts between the spoken pages, the incoming hook, the player cutting the line and a separate run in which the boarders get through. The last two views of the encounter use a fixed camera on the deck. They show what happens behind the player when she runs to cut the line.

| From the ordinary camera | Before | After |
|---|---|---|
| “I fold kites” in portrait | [Suli’s explanation](suli/reference-fold.jpg) | [Her right palm opens the crease](suli/revised-fold.jpg) |
| Hold position after her warning | [Facing the Warden](suli/reference-defence.jpg) | [Duck, cast and cover](suli/revised-defence.jpg) |
| Get close to Maren | [Desktop pair](suli/bell.jpg), top row | Bottom row, same stops |
| Approach from the bell side | [Portrait pair](suli/bell-phone.jpg), top row | Bottom row, same stops |

## Following the boarding line

Suli’s warning on Mossback used to end with her standing in the Warden’s path while the hook landed and the raiders closed in. Now she puts a folded hawk in the Warden’s sight. Its gold keel rests in her left palm. She opens a pleated wing at the notch with her free hand. She can be interrupted at any word.

Closing the conversation releases the grapnel. Her eyes follow the moving end. Her boots turn in sequence and she takes a step clear of the approach. The shoulder comes up, the head ducks and the eyelids close on the strike at 421 ms. She lets the scout go with one hand and signals toward the cutting eye with the other. The bird is visual only. The reward hawks, repair rack and combat projectiles keep their original roles.

[Run to the line in landscape](suli/approach.jpg). The cut reaction waits for the Warden’s weapon stroke. Suli follows the loose end as it springs back. If you stay to fight, she turns to watch the boarders. A nearby windup or active attack takes priority over a raider in recovery. Defeating the wave and cutting the line both bring her back to her post. An opened gift page brings her back sooner. A restored cut starts with the original remnants and no launch.

The ordinary talk point stays put throughout. The step uses Mossback’s existing meadow height and the two rigid legs on her own skeleton. It adds no physics queries. During the phone runs, the hips shifted 56 cm across the deck and dipped to 85 cm above her post at impact, rising to 1 m for release. The bird’s keel stayed on the rendered palm through tick 72. It departed on tick 73. On the second page, ticks 45–66, the other palm stayed within 8 mm of the wing notch.

## A clear view of the speaker

The Warden could start a conversation close enough to push the camera into her own collar. At 6 cm from Maren the lens came within 2.2 cm of the speaker’s face. Further back, one approach put the bell across her eye.

The camera now keeps a full boom at all distances. At overlapping roots it uses the speaker’s facing. Maren holds her staff by the same grip and tips the bells away from her cheek. The camera comes around her free hand. Portrait leaves room for her bell and Suli’s wings. The Warden and her gear clear the lens during its passage, retaining the shadow. A shoulder can remain at the edge when there is room. A first-person weapon returns as the lens backs out.

I opened Maren’s prompt from 11 stops between 6 cm and 2.21 m on each of desktop and portrait. I sampled ticks 47–126 at each stop, 880 poses per format. The nearest face-to-lens distance after entry was 94.7 cm on desktop and 93.9 cm on portrait. The projected horizontal gap from the face centre to the nearer bell chain was at least 103 and 76 CSS pixels respectively. Separate equipment passes checked the Crownspire Glaive, Thunderhead Maul and first-person crossbow.

## Read receipt and reproduction

I used REMASTER, the ten laws, graphics bible §§7, 8 and 11 and the character notes in max-ladders §13 and procedural-authoring §7. The relevant techniques were a single skinned prop with two wing hinges, gaze before the turn, two-link reach in the chest frame and a paired motion strip. Holding a world-space target too close to the bent shoulder produced a visible elbow flip in the first pass. In the final portrait cut, the fastest recorded arm, forearm, thigh, shin, head or torso change was 18.6° in one 60 Hz tick.

* Compare production builds of `420b295c0f128f64a1251e53b50e69c31fcd55f6` with and without the acting and camera changes. Use the fixed media clock, a fresh start and no governor. Desktop is 1200×824 high. The phone layouts are 402×874 and 874×402 mid at 2×. These are desktop-hosted browser runs.
* Stage the boarding quest as in the Suli encounter tool, with the first six main quests complete and a level 8 rider at Mossback local (1.672, 0.12, −2.192). Use the actual prompt, read each page for 166 ticks and close it. The phone runs use touch for the prompt, pages, farewell, stick and cut. Hold forward from tick 92 to 171. The cut registers at tick 172 in both orientations. For the uncut run leave the stick still. The film runs at 30 fps with cuts at input and camera changes. I reset the desktop media seed to 355791 before farewell. Raider variants, positions and hit timing still vary between runs, so compare the responses at the same elapsed time. The fixed study lens is 34° with HUD hidden after dialogue.
* The Maren starts are staged along the direction of her post with the approaching camera on alternating shoulders. Open the actual Talk prompt. The paired rows use 31 cm and 1.45 m on desktop, 54 cm and 1.45 m in portrait.
* The scout adds one skinned mesh of 488 triangles plus its shadow while present. In a CPU timing of the production mid build I repeated Suli’s humanoid update and the boarding callback 96 times per batch, discarded eight warmups and took the median of 28 batches. While holding the paper, the median went from 2.1 to 4.2 μs per update. During the running rope animation it went from 27.1 to 30.2 μs. These measurements exclude rendering. Physical handset cost remains open.
* Regression coverage lives in `tests/render/kiteMother.test.ts` and `tests/render/shoulder.test.ts`. The cases include a turning deck, early page advances, the threat response, both exits, reopening conversation during recovery, staff grip and restoring the Warden’s equipment. The player, render and selected world suites passed all 284 checks across 46 files. Typecheck and the production build passed.
