/** Ora's leads point to the optional glass chimes, which keep their original save IDs. */
export const CHIME_REGIONS = [
  { id: 'village', label: 'Around the village roads' },
  { id: 'gates', label: 'Out toward the gates' },
  { id: 'low', label: 'Down in the Underglow' },
  { id: 'heights', label: 'Up in the Gale Heights' },
  { id: 'rim', label: 'Above the Heights' },
] as const;

export type ChimeRegion = typeof CHIME_REGIONS[number]['id'];

interface ChimeRumour {
  /** Suffix of the baked collectible's save ID. */
  chime: number;
  host: string;
  region: ChimeRegion;
  line: string;
  board?: true;
}

/** The easiest leads in each region come first. */
export const CHIME_RUMOURS: readonly ChimeRumour[] = [
  { chime: 23, host: 'goatfell', region: 'village',
    line: 'At Goatfell, leave the Kitewick landing behind you. Listen along the northwest edge of the upper meadow, well out from the stone circle.' },
  { chime: 24, host: 'millstone', region: 'village',
    line: 'Walk up from the Goatfell bridge until you see the mill sails. Look beyond the fields on the northwest side of Millstone, at field height.' },
  { chime: 25, host: 'lanternwood', region: 'village',
    line: 'Take the glow bridge from Kitewick to Lanternwood. Stay up with the trees and bend left along the bank that faces the village.' },
  { chime: 26, host: 'windfall', region: 'village', board: true,
    line: 'At the Windfall, keep the lake on your left as you round its south bank. There is a post below the lookout, out on the dry east shoulder.' },
  { chime: 27, host: 'anchorhold', region: 'village', board: true,
    line: 'Take the ferry or glow bridge to Anchorhold and stay on top. Skirt the open shaft along the rim and listen where the ground faces south.' },
  { chime: 20, host: 'road_11', region: 'village', board: true,
    line: 'From Sunnock, look northwest for a broad grassy islet slightly above the orchard. Come in with height to spare and listen in the open grass.' },
  { chime: 30, host: 'eastgate', region: 'gates',
    line: 'Step off the ferry at Eastgate and keep to the northwest shoulder, on the pier side of the barred gate. The tubes catch the light above the old stone.' },
  { chime: 29, host: 'southgate', region: 'gates',
    line: 'Follow Thornlea’s rope to Southgate. Leave the barred road for the western edge of the orchard and listen among the trees.' },
  { chime: 28, host: 'northgate', region: 'gates',
    line: 'Follow the green waymarks through Brackenfold to the Northgate arch. The field west of the arch still has an old glass post.' },
  { chime: 22, host: 'road_20', region: 'gates', board: true,
    line: 'Look between Eastmarch and Eastgate for a little wooded rock at road height. It sits east of the fields, a touch higher than the crops.' },
  { chime: 21, host: 'road_16', region: 'gates', board: true,
    line: 'From Thornlea look west, just above the tree line. The little bare ruin short of Southgate sits a little higher than either bank.' },
  { chime: 15, host: 'low_30', region: 'low',
    line: 'Look over Driftwood Shoal from above. There is a ledge to the southeast, well above the rock pools and below the Orchard Steps.' },
  { chime: 14, host: 'low_26', region: 'low',
    line: 'Look down past Hollin’s trees on the southwest side. The small ledge hangs roughly at the height of the upper Mushroom Terraces.' },
  { chime: 11, host: 'low_12', region: 'low',
    line: 'Look southeast from Gull’s Rest. A shelf of mushrooms hangs a short drop below the ruin, still far above the Belfry basin.' },
  { chime: 12, host: 'low_17', region: 'low',
    line: 'Between Fisher’s Cove and Rootfall, listen for a post on a low bare chip. It lies due north of Rootfall and slightly below its trail.' },
  { chime: 13, host: 'low_21', region: 'low',
    line: 'Look southwest from Rootfall toward the outer wall. A small mushroom shelf sits in that gap, a little below the roots and deep under Sunnock.' },
  { chime: 17, host: 'low_4', region: 'low',
    line: 'From above the Mushroom Terraces, look northwest and well below their feet. The broad shelf short of the far wall carries the post.' },
  { chime: 18, host: 'low_44', region: 'low',
    line: 'From Hollin Rise look farther northwest toward the outer wall. A small shelf hangs partway down, nearly under the far western Heights.' },
  { chime: 19, host: 'low_8', region: 'low',
    line: 'Follow the western cliff line north from Driftwood Shoal with height in hand. The broad mushroom shelf at the far bend sits above the shoal.' },
  { chime: 16, host: 'low_35', region: 'low',
    line: 'Look well down past Brackenfold toward the northeast wall. There’s a little ledge just above the height of Smugglers’ Hollow, far north of it.' },
  { chime: 8, host: 'high_40', region: 'heights',
    line: 'From Echoes, look southwest between the shrine and Crow’s Perch. A low shelf above Sunnock catches the light on the way down.' },
  { chime: 7, host: 'high_36', region: 'heights',
    line: 'From Crow’s Perch, look southeast beyond the nesting crag. The nearer little shelf sits just below the nests, toward the south wall.' },
  { chime: 6, host: 'high_31', region: 'heights',
    line: 'Look west from the Aerie’s nests, a good drop below their ledge. Of the little shelves beyond the dock, this one is farther south and a little higher.' },
  { chime: 4, host: 'high_22', region: 'heights',
    line: 'Look southwest from Heights Dock for a little shelf near pier height. It is north of the other small shelf on the way toward the Aerie’s western side.' },
  { chime: 2, host: 'high_13', region: 'heights',
    line: 'Look south from Skyfold over Goatfell. A shelf hangs below the fold, out toward the western wall, above the goats’ meadow.' },
  { chime: 1, host: 'high_0', region: 'heights',
    line: 'Look east from Skyfold and a long way down from its ridge. The broad shelf is high above the north edge of Hollin’s woods.' },
  { chime: 10, host: 'high_9', region: 'rim',
    line: 'Look east of the Crown and high above Kite Camp. The broad crag sits well below the Crown’s rim, on the camp side rather than out by Galespine.' },
  { chime: 3, host: 'high_18', region: 'rim',
    line: 'Keep nearly as high as the Crown and look east, over the country south of the Ember shrine. The small dark rock rises above its red beacon.' },
  { chime: 5, host: 'high_27', region: 'rim',
    line: 'Look south of Echoes, overhead toward the south wall. The little dark shelf hangs about as high as the Crown, above the shrine and east of the Perch.' },
  { chime: 9, host: 'high_45', region: 'rim',
    line: 'Look south from the Galespine needles and high above them. The bare chip near the eastern wall is even with the very top of the Reach.' },
];
