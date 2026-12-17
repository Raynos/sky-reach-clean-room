// The trailer's shots, as data, recorded in landscape and portrait. Runs in the
// page after runner.js, the adapter and trailer/capture.js. Each shot is staged
// in setup (not recorded), then action runs while dur seconds are recorded.
// Only the canvas is recorded, so the HUD is never in a frame. Staging is the
// same as the stills (tools/media/shots.js): spawned foes, the hero kept alive,
// held lenses; every shot renders at the game's high quality tier.
(() => {
  const T = window.TRAILER;
  const ang = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);
  const ease = (k) => k * k * (3 - 2 * k);
  /** a held lens moving from p0 to p1 over secs, looking at `at` (each [x, y, z], or functions) */
  const move = (M, p0, p1, at, secs, fov) => {
    const n = Math.max(1, Math.round(secs * 60));
    let f = 0;
    M.cam({ pos: () => { const e = ease(Math.min(1, f++ / n)); return [p0[0] + (p1[0] - p0[0]) * e, p0[1] + (p1[1] - p0[1]) * e, p0[2] + (p1[2] - p0[2]) * e]; }, at, fov });
  };
  /** a lens circling point c at radius r and height up, from bearing b0 to b1 (radians) over secs */
  const orbit = (M, c, r, up, b0, b1, secs, fov) => {
    const n = Math.max(1, Math.round(secs * 60));
    let f = 0;
    M.cam({ pos: () => { const b = b0 + (b1 - b0) * ease(Math.min(1, f++ / n)); return [c[0] + Math.sin(b) * r, c[1] + up, c[2] + Math.cos(b) * r]; }, at: c, fov });
  };
  const swing = async (M, A, n, gap = 12) => { for (let i = 0; i < n; i++) { await A.tap('attack', M, 3); await M.frames(gap); } };
  /** foes in a fan in front of the hero at (x, z) facing yaw */
  const foes = (A, kinds, x, z, yaw, r, o = {}) => kinds.map((k, i) => A.spawn(k, x + Math.sin(yaw + (i - (kinds.length - 1) / 2) * 0.6) * r, z + Math.cos(yaw + (i - (kinds.length - 1) / 2) * 0.6) * r, o));
  const fight = async (M, A, kinds, x, z, yaw, o = {}) => {
    A.progress(o.quest ?? 'mq05'); A.god(true); A.clear();
    if (o.gear) { A.gear(o.gear); A.g.player.refreshGear(); }
    A.place(x, z, yaw, null, o.from ?? 498);
    await M.frames(4);
    const list = foes(A, kinds, x, z, yaw, o.r ?? 5, { level: o.level, from: o.from ?? 498 });
    M.cam({ yaw: yaw + (o.turn ?? 0.35), pitch: o.pitch ?? -0.1, dist: T.pick(o.dist ?? 1.1, (o.dist ?? 1.1) * 1.25) });
    await M.secs(o.wait ?? 0.4);
    if (o.boss && list[0] && !A.g.director.boss) A.g.director.boss = list[0];
    return list;
  };
  const crown = async (M, A) => { const I = A.isle('storm_crown'); A.place(I.x + 10, I.z + 20, 0, null, I.y + 30); };

  T.shots.push(
    { name: 'reach', trailer: true, dur: 4.5, async setup(M, A) {
      A.progress('mq05'); A.clear();
      A.place(-110, 20, 0);
      move(M, [-340, 405, 340], [-300, 385, 300], [0, 240, 0], 4.8, T.pick(55, 70));
      await M.secs(0.2);
    } },
    { name: 'kitewick', trailer: true, dur: 4.5, async setup(M, A) {
      // V2: the town under its kite sail at the high berth (the game's own journey save)
      A.progress('mq08', 3); A.clear();
      const k = A.town('berth');
      await M.frames(2);
      const s = A.site('kitewick_square');
      A.place(s.x, s.z, 0, s.y + 0.3);
      const c = k.node.position;
      orbit(M, [c.x, c.y + 4, c.z], T.pick(85, 100), 22, 0.55, 1.05, 4.8, T.pick(50, 64));
      await M.secs(0.2);
    } },
    { name: 'kite-run', trailer: true, dur: 4.5, async setup(M, A) {
      A.progress('mq05'); A.clear();
      const w = A.g.zone.ways.ways.find((x) => x.id === 'kite_run').path, a = w[3], b = w[4];
      A.board(a.x, a.y, a.z, ang(a.x, a.z, b.x, b.z), 16);
      // no stick: in touch it steers by the camera, and on V2's river that runs the board into rock
      M.camFree();
      await M.secs(0.8);
    } },
    { name: 'vent', trailer: true, dur: 4, async setup(M, A) {
      A.progress('mq05'); A.clear();
      const w = A.g.zone.ways.ways.find((x) => x.id === 'vent:kitewick-goatfell').from.pos;
      A.place(w.x + 4, w.z + 3, ang(w.x + 4, w.z + 3, w.x, w.z), null, w.y + 6);
      M.camFree();
      await M.secs(0.2);
    }, async action(M, A) { A.stick({ x: 0, y: 1 }); await M.secs(0.7); A.stick(null); } },
    { name: 'dive', trailer: true, dur: 4.5, async setup(M, A) {
      A.progress('mq05'); A.clear();
      A.place(-40, -170, 0, 340);
      M.camFree();
      await M.secs(1.2);
    }, async action(M, A) { await M.secs(1.6); await A.tap('board', M, 3); A.stick({ x: 0, y: 1 }); }, async after(M, A) { A.stick(null); } },
    // one lens for both aspects: portrait's own, farther out, sat inside a meadow isle
    { name: 'mossback', trailer: true, dur: 4.5, async setup(M, A) {
      A.progress('mq07'); A.clear();
      const q = A.site('mossback');
      A.place(q.x, q.z, 0, null, q.y + 40);
      M.cam({ pos: () => { const s = A.site('mossback'); return [s.x + 80, s.y + T.pick(6, 12), s.z + 70]; }, at: () => { const s = A.site('mossback'); return [s.x, s.y - 8, s.z]; }, fov: T.pick(50, 66) });
      await M.secs(0.5);
    } },
    { name: 'fight', trailer: true, dur: 4, async setup(M, A) {
      await fight(M, A, ['goat', 'goat', 'goat_rare'], -166, -80, -1.3, { from: 290, r: 4 });
    }, async action(M, A) { await swing(M, A, 3); await A.tap('dodge', M); await M.secs(0.3); await A.tap('skill', M, 3); } },
    { name: 'keelwarden', trailer: true, dur: 4, async setup(M, A) {
      await fight(M, A, ['boss_keelwarden'], 21, 37, Math.PI / 4, { from: 150, r: 11, boss: true, level: 6, turn: 0, pitch: -0.08 });
    }, async action(M, A) { await swing(M, A, 3); await A.tap('skill', M, 3); } },
    { name: 'gull', trailer: true, dur: 4.5, async setup(M, A) {
      // V2's broadside: Kitewick under sail alongside the Cinder Gull, the lens drifting in from the side
      A.progress('mq09'); A.clear();
      const k = A.town('broadside', 'starboard');
      await M.frames(2);
      const s = A.site('kitewick_square');
      A.place(s.x, s.z, 0, s.y + 0.3);
      const t = k.node.position, g = A.site('gull_deck');
      const mx = (t.x + g.x) / 2, my = (t.y + g.y) / 2, mz = (t.z + g.z) / 2, dx = g.x - t.x, dz = g.z - t.z, l = Math.hypot(dx, dz) || 1;
      const out = T.pick(110, 130), nx = -dz / l, nz = dx / l;
      move(M, [mx + nx * (out + 25), my + 26, mz + nz * (out + 25)], [mx + nx * out, my + 18, mz + nz * out], [mx, my - 2, mz], 4.8, T.pick(55, 68));
      await M.secs(0.2);
    } },
    { name: 'grask', trailer: true, dur: 4, async setup(M, A) {
      A.progress('mq09', 3); A.god(true); A.clear();
      A._allowAdd = true;
      await M.until(() => A.site('gull_hold').y > 300, 900);
      await M.secs(2);
      const q = A.site('gull_hold');
      A.place(q.x, q.z, 0, q.y + 0.3);
      const grask = () => A.g.combat.enemies.find((m) => m.defId === 'boss_grask' && m.alive);
      await M.until(() => grask(), 600);
      A._allowAdd = false;
      for (const m of A.g.combat.enemies) if (m.defId !== 'boss_grask') { m.removed = true; m.alive = false; }
      const face = () => { const b = grask(), p = A.g.player.pos; return b ? Math.atan2(b.pos.x - p.x, b.pos.z - p.z) : 0; };
      await M.secs(0.8);
      M.cam({ yaw: face() + 0.5, pitch: -0.05, dist: T.pick(1.4, 1.7) });
      await M.secs(0.3);
    }, async action(M, A) { await swing(M, A, 3); await A.tap('dodge', M); await swing(M, A, 2); } },
    { name: 'gale-road', trailer: true, dur: 4.5, async setup(M, A) {
      A.progress('mq10'); A.clear();
      const w = A.g.zone.ways.ways.find((x) => x.id === 'gale_road').path, i = Math.floor(w.length * 0.35), a = w[i], b = w[i + 1];
      A.board(a.x, a.y, a.z, ang(a.x, a.z, b.x, b.z), 16);
      A.stick({ x: 0, y: 1 });
      M.camFree();
      await M.secs(0.8);
    }, async after(M, A) { A.stick(null); } },
    { name: 'vane', trailer: true, dur: 4, async setup(M, A) {
      await fight(M, A, ['boss_vane'], -8, -22, 0.6, { from: 490, r: 10, boss: true, level: 12, quest: 'mq10', turn: 0.45, dist: 1.6 });
    }, async action(M, A) { await swing(M, A, 3); await A.tap('dodge', M); await A.tap('skill', M, 3); } },
    { name: 'crown', trailer: true, dur: 4.5, async setup(M, A) {
      A.progress('mq10'); A.clear();
      const I = A.isle('storm_crown');
      A.place(I.x, I.z + 6, Math.PI, null, I.y + 30);
      orbit(M, [I.x, I.y + 2, I.z], T.pick(80, 95), 24, 3.3, 3.8, 4.8, T.pick(50, 64));
      await M.secs(0.2);
    } },
  );
})();
