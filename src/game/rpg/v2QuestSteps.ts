/** Quest order and objective identities shipped in save version 2. Keep this mapping immutable. */
export const V2_QUEST_STEPS: Readonly<Record<string, readonly (readonly [string, ...string[]])[]>> = {
  mq01: [
    ['oda', 'talk:oda'],
    ['goats', 'kill:goat::'],
    ['bridges', 'reach:kitewick'],
    ['maren', 'talk:maren'],
  ],
  mq02: [
    ['tam', 'talk:tam'],
    ['glass', 'collect:windglass'],
    ['return', 'talk:tam'],
    ['mount', 'flag:board_mounted'],
  ],
  mq03: [
    ['roads', 'flag:glowbridge_ridden', 'flag:windriver_ridden', 'flag:updraft_ridden'],
    ['lookout', 'reach:windfall_lookout'],
    ['pim', 'talk:pim'],
  ],
  mq04: [
    ['raid', 'encounter:windfall_raid'],
    ['ilse', 'talk:ilse'],
    ['corwin', 'talk:corwin'],
    ['kites', 'flag:kite_target_shot'],
    ['orders', 'talk:corwin'],
  ],
  mq05: [
    ['anchorhold', 'reach:anchorhold'],
    ['entrance', 'reach:rootvault_entrance'],
    ['galleries', 'flag:rootvault_g1', 'flag:rootvault_g2', 'flag:rootvault_g3'],
    ['keelwarden', 'kill:boss_keelwarden::'],
    ['chime', 'interact:chime_depths'],
  ],
  mq06: [
    ['nan', 'talk:nan'],
    ['gloomwings', 'kill:gloomwing::sunken_belfry'],
    ['bell', 'interact:belfry_bell'],
  ],
  mq07: [
    ['land', 'flag:mossback_landed'],
    ['suli', 'talk:suli'],
    ['boarding', 'encounter:mossback_boarding'],
    ['gifts', 'talk:suli'],
  ],
  mq08: [
    ['dock', 'reach:heights_dock'],
    ['hesk', 'talk:hesk'],
    ['shrines', 'interact:shrine_ember', 'interact:shrine_gale', 'interact:shrine_echo'],
    ['report', 'talk:hesk'],
  ],
  mq09: [
    ['rigging', 'flag:gull_rigging'],
    ['deck', 'flag:gull_deck'],
    ['gundeck', 'flag:gull_gundeck'],
    ['grask', 'kill:boss_grask::'],
    ['chime', 'interact:chime_gale'],
  ],
  mq10: [
    ['crown', 'reach:storm_crown'],
    ['windheart', 'interact:windheart'],
    ['vane', 'kill:boss_vane::', 'flag:zephra_lock'],
    ['epilogue', 'talk:oda'],
  ],
  sq_chimes: [
    ['find', 'flag:chime_found'],
    ['tell', 'talk:ora'],
  ],
  sq_goats: [
    ['bells', 'collect:goat_bell'],
    ['return', 'talk:dell'],
  ],
  sq_vistas: [
    ['climb', 'flag:vista_found'],
    ['tell', 'talk:pim'],
  ],
  sq_lanterns: [
    ['oil', 'collect:lamp_oil'],
    ['light', 'interact:lantern_1,lantern_2,lantern_3,lantern_4,lantern_5'],
    ['fenn', 'talk:fenn'],
  ],
  sq_courier: [
    ['run', 'reach:kitewick_dock'],
    ['corwin', 'talk:corwin'],
    ['brisa', 'talk:brisa'],
  ],
  sq_ferry: [
    ['escort', 'encounter:ferry_escort'],
    ['report', 'talk:corwin'],
  ],
  sq_fence: [
    ['crate', 'interact:quill_crate'],
    ['shake', 'kill::kiteRaider:'],
    ['deliver', 'talk:jory'],
  ],
  sq_nets: [
    ['nets', 'collect:torn_net'],
    ['return', 'talk:nan'],
  ],
  sq_suli: [
    ['silk', 'collect:suli_silk'],
    ['return', 'talk:suli'],
  ],
  sq_crows: [
    ['perch', 'kill:stormcrow::crows_perch', 'interact:crows_brazier'],
    ['return', 'talk:hesk'],
  ],
};
