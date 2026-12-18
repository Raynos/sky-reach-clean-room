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

// ============================================================ the 30 s trailer (t30-*)
// The polished 30 s landscape cut (edit "trailer-30" in cuts.json). The
// storyboard is docs/media/trailer/TRAILER-30.md. Rules for every shot here:
// the hero faces the lens (front or three-quarter) when she is the subject;
// when she moves the lens leads or flanks her, never chases; every lens move
// is eased and runs longer than the cut takes, so each cut enters and leaves
// mid-motion (the edit takes `in` frames in).
(() => {
  const T = window.TRAILER;
  const lerp = (a, b, k) => a + (b - a) * k;
  const ease = (k) => k * k * (3 - 2 * k);
  const ang = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const pair = (v) => (Array.isArray(v) ? v : [v, v]);
  /** eased [from, to] for k in 0..1 */
  const at = (v, k) => { const [a, b] = pair(v); return lerp(a, b, k); };

  /** a lens from p0 to p1 looking from a0 to a1 (each [x, y, z]) over secs, eased */
  const dolly = (M, p0, p1, a0, a1, secs, fov) => {
    const n = Math.max(1, Math.round(secs * 60));
    let f = 0, k = 0;
    M.cam({
      pos: () => { k = ease(Math.min(1, f++ / n)); return [0, 1, 2].map((i) => lerp(p0[i], p1[i], k)); },
      at: () => [0, 1, 2].map((i) => lerp(a0[i], a1[i], k)),
      fov,
    });
  };
  /**
   * A lens that rides with a moving subject (`get()` -> {x, y, z}, default the
   * hero): in the subject's heading frame, bearing b (0 straight ahead of it,
   * looking back at it; +PI/2 its left; PI behind), distance r and height h,
   * each a number or an eased [from, to] over secs. The aim is `look` metres
   * above it and `ahead` metres along its heading. The heading follows its
   * velocity, smoothed, unless o.yaw fixes it.
   */
  const ride = (M, A, o) => {
    const P = A.g.player, get = o.get || (() => P.pos), vel = o.vel || (() => P.vel);
    const n = Math.max(1, Math.round((o.secs ?? 3) * 60));
    let f = 0, hd = o.yaw ?? P.yaw, c = null, aim = [0, 0, 0];
    M.cam({
      pos: () => {
        const k = ease(Math.min(1, f++ / n)), p = get(), v = vel();
        if (o.yaw === undefined && v && Math.hypot(v.x, v.z) > 1.5) hd += wrap(Math.atan2(v.x, v.z) - hd) * (o.turn ?? 0.05);
        const s = o.smooth ?? 1;
        if (!c) c = [p.x, p.y, p.z]; else { c[0] += (p.x - c[0]) * s; c[1] += (p.y - c[1]) * (o.smoothY ?? s); c[2] += (p.z - c[2]) * s; }
        const b = hd + at(o.b ?? 0, k), r = at(o.r ?? 6, k), h = at(o.h ?? 1.5, k), la = at(o.ahead ?? 0, k);
        aim = [c[0] + Math.sin(hd) * la, c[1] + at(o.look ?? 1, k), c[2] + Math.cos(hd) * la];
        return [c[0] + Math.sin(b) * r, c[1] + h, c[2] + Math.cos(b) * r];
      },
      at: () => aim,
      fov: o.fov ?? 50,
    });
  };
  /** turn the hero toward a lens at [x, y, z], `off` radians off its axis (three-quarter at about 0.6) */
  const face = (A, cam, off = 0.55) => {
    const P = A.g.player, y = Math.atan2(cam[0] - P.pos.x, cam[2] - P.pos.z) + off;
    P.yaw = y;
    return y;
  };
  /** keep the stick's forward pointing along yaw (the stick is camera-relative, and the lens is ours) */
  const steer = (T, A, yaw) => { T.pre = () => { A.g.rig.yaw = typeof yaw === 'function' ? yaw() : yaw; }; };
  /** the last ground point from (x, z) outward along bearing b (radians), and the distance to it */
  const edge = (A, x, z, b, from, max = 80) => {
    let last = null;
    for (let d = 0; d < max; d += 0.5) {
      const gx = x + Math.sin(b) * d, gz = z + Math.cos(b) * d, y = A.ground(gx, gz, from, 60);
      if (y === null) break;
      last = { x: gx, y, z: gz, d };
    }
    return last;
  };
  const way = (A, id) => { const w = A.g.zone.ways.ways.find((x) => x.id === id); if (!w) throw new Error('no way ' + id); return w; };
  /** the hero on the board in river `id`, a fraction t along its path */
  const river = (A, id, t, speed = 16) => {
    const P = way(A, id).path, nn = P.length - 1, fi = Math.min(nn - 1e-3, t * nn), i = Math.floor(fi), u = fi - i, a = P[i], b = P[i + 1];
    const yaw = Math.atan2(b.x - a.x, b.z - a.z);
    A.board(a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u, a.z + (b.z - a.z) * u, yaw, speed);
    return yaw;
  };
  /** the story at quest `id` step `step`, without the level-up's pillar and ring going off in the shot */
  const quest = (A, id, step = 0) => { A.progress(id, step); if (A.g.fx) A.g.fx.levelPhrase = undefined; };
  const strike = async (M, A, n, gap = 12) => { for (let i = 0; i < n; i++) { await A.tap('attack', M, 3); await M.frames(gap); } };
  T.t30 = { dolly, ride, face, steer, edge, way, river };

  T.shots.push(
    // ---------------------------------------------------------------- act 1, the world
    { name: 't30-reach', trailer: true, dur: 3.6, async setup(M, A) {
      quest(A, 'mq05'); A.clear();
      A.place(-110, 20, 0);
      dolly(M, [-372, 440, 318], [-286, 372, 268], [0, 262, 0], [-14, 246, 8], 3.8, 55);
      await M.secs(0.1);
    } },
    { name: 't30-kitewick', trailer: true, dur: 3.2, async setup(M, A) {
      quest(A, 'mq08', 3); A.clear();
      const k = A.town('berth');
      await M.frames(2);
      const s = A.site('kitewick_square');
      A.place(s.x, s.z, 0, s.y + 0.3);
      const c = () => k.node.position, n = 3.4 * 60;
      let f = 0, kk = 0;
      M.cam({
        pos: () => { kk = ease(Math.min(1, f++ / n)); const b = lerp(0.3, 1.0, kk), r = lerp(112, 84, kk); return [c().x + Math.sin(b) * r, c().y + lerp(30, 16, kk), c().z + Math.cos(b) * r]; },
        at: () => [c().x, c().y + 6, c().z], fov: 50,
      });
      await M.secs(0.1);
    } },
    { name: 't30-mossback', trailer: true, dur: 3.2, async setup(M, A) {
      quest(A, 'mq07'); A.clear();
      const q = A.site('mossback');
      A.place(q.x, q.z, 0, null, q.y + 40);
      const n = 3.4 * 60;
      let f = 0, kk = 0;
      M.cam({
        pos: () => { kk = ease(Math.min(1, f++ / n)); const s = A.site('mossback'); return [s.x + lerp(84, 64, kk), s.y + lerp(12, 6, kk), s.z + lerp(70, 80, kk)]; },
        at: () => { const s = A.site('mossback'); return [s.x - lerp(6, 0, kk), s.y - 6, s.z]; }, fov: 50,
      });
      await M.secs(0.1);
    } },
    { name: 't30-underglow', trailer: true, dur: 3.0, async setup(M, A) {
      quest(A, 'mq07'); A.clear();
      A.place(-122, 64, 0, null, 150);
      dolly(M, [-214, 24, -28], [-196, 44, -6], [-110, 140, 70], [-104, 160, 76], 3.2, 62);
      await M.secs(0.1);
    } },
    // ---------------------------------------------------------------- act 2, the play
    { name: 't30-kite-run', trailer: true, dur: 3.0, async setup(M, A) {
      quest(A, 'mq05'); A.clear();
      river(A, 'kite_run', 0.32, 16);
      ride(M, A, { b: [0.3, 0.75], r: [6.2, 5.2], h: [1.7, 2.1], look: 1.0, secs: 3.4, fov: 55, turn: 0.04 });
      await M.secs(0.2);
    } },
    { name: 't30-glow-bridge', trailer: true, dur: 2.8, async setup(M, A, T) {
      quest(A, 'mq05'); A.clear();
      const yaw = ang(-93, 60, -91, 90);
      A.board(-93, 252.5, 56, yaw, 12);
      A.stick({ x: 0, y: 1 });
      steer(T, A, yaw);
      await M.secs(0.3);
      ride(M, A, { yaw, b: [1.75, 1.35], r: [11, 9], h: [-2.6, -1.4], look: 0.6, ahead: 2, secs: 3.2, fov: 50, smoothY: 0.2 });
      await M.secs(0.1);
    }, async after(M, A) { A.stick(null); } },
    { name: 't30-vent', trailer: true, dur: 2.6, async setup(M, A, T) {
      quest(A, 'mq05'); A.clear();
      const w = way(A, 'vent:kitewick-goatfell').from.pos, to = way(A, 'vent:kitewick-goatfell').to.pos;
      const yaw = ang(w.x, w.z, to.x, to.z);
      A.place(w.x - Math.sin(yaw) * 3, w.z - Math.cos(yaw) * 3, yaw, null, w.y + 6);
      steer(T, A, yaw);
      // the lens on the far side of the vent, low, looking back at her as she is thrown up past it
      const P = A.g.player, cx = w.x + Math.sin(yaw) * 9 + Math.cos(yaw) * 3, cz = w.z + Math.cos(yaw) * 9 - Math.sin(yaw) * 3;
      M.cam({ pos: () => [cx, w.y + 1.2 + Math.max(0, P.pos.y - w.y) * 0.35, cz], at: () => [P.pos.x, P.pos.y + 1, P.pos.z], fov: 55 });
      A.stick({ x: 0, y: 1 });
      await M.secs(0.35);
    }, async action(M, A) { await M.secs(0.5); A.stick(null); } },
    { name: 't30-dive', trailer: true, dur: 3.2, async setup(M, A, T) {
      quest(A, 'mq05'); A.clear();
      const yaw = 0.3, P = A.g.player;
      A.place(-40, -175, yaw, 345);
      // the stick forward stoops her into a steep dive along yaw; the dive's own lens widening
      // (rig.fovKick) is held off, so the held lens keeps her size
      T.pre = () => { A.g.rig.yaw = yaw; A.g.rig.fovKick = 0; };
      A.stick({ x: 0, y: 1 });
      await M.secs(1.3);
      ride(M, A, { yaw, b: [1.6, 1.15], r: [4.2, 3.6], h: [0.5, 0.8], look: 0.3, secs: 3.4, fov: 50 });
    }, async action(M, A) { await M.secs(1.2); await A.tap('board', M, 3); }, async after(M, A) { A.stick(null); } },
    { name: 't30-crown-gull', trailer: true, dur: 3.2, async setup(M, A) {
      quest(A, 'mq09'); A.clear();
      const I = A.isle('storm_crown');
      A.place(I.x + 10, I.z + 20, 0, null, I.y + 30);
      await M.until(() => A.site('gull_deck').y > 300, 900);
      await M.secs(1);
      // beside the Gull on her circle, outboard of her, the Crown behind her
      const n = 3.4 * 60;
      let f = 0, kk = 0;
      const u = () => { const q = A.site('gull_deck'), dx = q.x, dz = q.z + 10, l = Math.hypot(dx, dz) || 1; return [q, dx / l, dz / l]; };
      M.cam({
        pos: () => { kk = ease(Math.min(1, f++ / n)); const [q, ux, uz] = u(), out = lerp(78, 58, kk), side = lerp(46, 22, kk); return [q.x + ux * out - uz * side, q.y + lerp(16, 6, kk), q.z + uz * out + ux * side]; },
        at: () => { const [q] = u(); return [q.x, q.y + 8, q.z]; }, fov: 50,
      });
      await M.secs(0.1);
    } },
    { name: 't30-updraft', trailer: true, dur: 3.0, async setup(M, A) {
      quest(A, 'mq07'); A.clear();
      A.board(104, 150, 108, 0.8, 4);
      await M.secs(0.6);
      ride(M, A, { yaw: 0.8, b: [0.5, 1.2], r: [5.5, 4.5], h: [-2.4, -1.2], look: 1.6, secs: 3.4, fov: 58 });
      await M.secs(0.1);
    } },
    { name: 't30-gust', trailer: true, dur: 2.6, async setup(M, A, T, c) {
      quest(A, 'mq05'); A.god(true); A.clear();
      const I = A.isle('goatfell'), b = 0.42, e = edge(A, I.x, I.z, b, 300);
      const hx = e.x - Math.sin(b) * 5.5, hz = e.z - Math.cos(b) * 5.5;
      A.place(hx, hz, b, null, 300);
      await M.frames(4);
      // high enough that the gust throws them rather than kills them
      c.foes = [-0.6, 0, 0.6].map((o, i) => A.spawn(i === 1 ? 'goat_rare' : 'goat', hx + Math.sin(b + o) * 2.8, hz + Math.cos(b + o) * 2.8, { from: 300, level: 11 }));
      for (const m of c.foes) if (m) m.yaw = b + Math.PI;
      // out over the drop beside the goats, looking back at her face: they are blown out past the lens
      const P = A.g.player.pos, side = b + Math.PI / 2;
      const ex = hx + Math.sin(b) * 7.5, ez = hz + Math.cos(b) * 7.5;
      dolly(M, [ex + Math.sin(side) * 3.6, P.y + 1.0, ez + Math.cos(side) * 3.6], [ex + Math.sin(side) * 2.4, P.y + 1.5, ez + Math.cos(side) * 2.4], [hx, P.y + 1.2, hz], [hx + Math.sin(b), P.y + 1.0, hz + Math.cos(b)], 3, 46);
      await A.tap('attack', M, 3);
      await M.frames(6);
      // after the gust she would turn inland, her back to the lens: hold her facing out over the drop
      let n = 0;
      T.pre = () => { if (++n > 12) A.g.player.yaw = b; };
    }, async action(M, A) { await M.frames(3); await A.tap('skill', M, 3); } },
    { name: 't30-xbow', trailer: true, dur: 2.4, async setup(M, A, T, c) {
      quest(A, 'mq05'); A.god(true); A.clear();
      const I = A.isle('goatfell'), b = -2.2, e = edge(A, I.x, I.z, b, 300);
      const hx = e.x - Math.sin(b) * 14, hz = e.z - Math.cos(b) * 14;
      A.place(hx, hz, b, null, 300);
      await M.frames(4);
      const m = A.spawn('goat', e.x - Math.sin(b) * 2, e.z - Math.cos(b) * 2, { from: 300, engaged: false });
      if (m) m.yaw = b + Math.PI;
      c.m = m;
      M.cam({ yaw: b, pitch: -0.04, dist: 0 });
      await A.tap('swap', M);
      await M.secs(0.5);
      A.hold('aim', true);
      await M.secs(0.3);
      A.hold('attack', true);
      await M.secs(1.2);
    }, async action(M, A) { await M.secs(0.3); A.hold('attack', false); await M.secs(1.5); A.hold('aim', false); } },
    { name: 't30-skiff', trailer: true, dur: 2.6, async setup(M, A, T) {
      quest(A, 'mq05'); A.clear();
      const it = A.g.sites.interactable('skiff_0');
      const q = it.anchor ? it.anchor.position : it.pos;
      A.place(q.x + 2, q.z + 2, 0, null, q.y + 6);
      await M.frames(4);
      A.g.director.use(it);
      await M.frames(4);
      const P = A.g.player, v = P.vehicle, yaw = ang(q.x, q.z, 30, 46);
      if (v) { v.yaw = yaw; v.speed = v.cruise * 1.3; }
      P.pos.y += 14;
      steer(T, A, yaw);
      A.stick({ x: 0, y: 1 });
      A.hold('sprint', true);
      await M.secs(1.2);
      ride(M, A, { yaw, b: [1.35, 0.8], r: [9, 7.5], h: [0.5, 1.6], look: 0.8, ahead: 1, secs: 3, fov: 52 });
      await M.secs(0.1);
    }, async after(M, A) { A.stick(null); A.hold('sprint', false); } },
    { name: 't30-ride-mossback', trailer: true, dur: 2.6, async setup(M, A) {
      quest(A, 'mq07', 1); A.clear();
      const q = A.site('mossback');
      A.place(q.x, q.z, 0, null, q.y + 40);
      await M.secs(1);
      const P = A.g.player.pos, o = [P.x - q.x, P.y - q.y, P.z - q.z];
      const hp = () => { const s = A.site('mossback'); return [s.x + o[0], s.y + o[1], s.z + o[2]]; };
      // his heading, from his own motion
      let last = { ...A.site('mossback') };
      await M.frames(6);
      const s1 = A.site('mossback'), hd = Math.atan2(s1.x - last.x, s1.z - last.z);
      const n = 3 * 60;
      let f = 0, kk = 0;
      // off his flank and a little ahead, low, looking up at her on his back
      M.cam({
        pos: () => { kk = ease(Math.min(1, f++ / n)); const h = hp(), b = hd + lerp(1.0, 0.7, kk), r = lerp(15, 11, kk); return [h[0] + Math.sin(b) * r, h[1] + lerp(-1.5, 0, kk), h[2] + Math.cos(b) * r]; },
        at: () => { const h = hp(); return [h[0], h[1] + 0.8, h[2]]; }, fov: 50,
      });
      face(A, (() => { const h = hp(); return [h[0] + Math.sin(hd + 0.85) * 13, h[1], h[2] + Math.cos(hd + 0.85) * 13]; })(), 0.4);
      await M.secs(0.1);
    } },
    { name: 't30-raid', trailer: true, dur: 2.6, async setup(M, A) {
      quest(A, 'mq05'); A.god(true); A.clear();
      await M.until(() => A.site('ferry_deck').y > 0, 900);
      const q = A.site('ferry_deck');
      A.place(q.x, q.z, 0, q.y + 0.3);
      A.hideClutter();
      A._allowAdd = true;
      A.g.director.startHappening('kite_raid');
      const near = () => A.g.combat.enemies.filter((m) => m.alive && /raider/.test(m.defId) && m.pos.distanceTo(A.g.player.pos) < 30);
      await M.until(() => near().length >= 2, 1800);
      A._allowAdd = false;
      const p = A.g.player.pos, c = near();
      const cx = c.reduce((s, m) => s + m.pos.x, 0) / Math.max(1, c.length), cz = c.reduce((s, m) => s + m.pos.z, 0) / Math.max(1, c.length);
      const b = Math.atan2(cx - p.x, cz - p.z);
      face(A, [cx, p.y, cz], 0);
      dolly(M, [p.x - Math.sin(b + 0.5) * 9, p.y + 2, p.z - Math.cos(b + 0.5) * 9], [p.x - Math.sin(b + 0.2) * 7, p.y + 1.4, p.z - Math.cos(b + 0.2) * 7], [cx, p.y + 5, cz], [cx, p.y + 4, cz], 3, 58);
      await M.secs(0.1);
    } },
    { name: 't30-keelwarden', trailer: true, dur: 2.6, async setup(M, A, T, c) {
      quest(A, 'mq05'); A.god(true); A.clear();
      const hx = 26, hz = 40, b = Math.PI / 4;
      A.place(hx, hz, b, null, 150);
      await M.frames(4);
      const bx = hx + Math.sin(b) * 7.5, bz = hz + Math.cos(b) * 7.5;
      const m = A.spawn('boss_keelwarden', bx, bz, { from: 150, level: 6 });
      c.m = m;
      if (m && !A.g.director.boss) A.g.director.boss = m;
      // low off her side, a little to her front: her face left, the Keelwarden towering right
      const P = A.g.player.pos, ax = hx + Math.sin(b) * 3.2, az = hz + Math.cos(b) * 3.2;
      dolly(M, [hx + Math.sin(b + 1.45) * 8.5, P.y + 0.8, hz + Math.cos(b + 1.45) * 8.5], [hx + Math.sin(b + 1.25) * 7.5, P.y + 1.3, hz + Math.cos(b + 1.25) * 7.5], [ax, P.y + 3.4, az], [ax, P.y + 3.6, az], 3, 62);
      await M.secs(0.3);
    }, async action(M, A) { await strike(M, A, 3); await A.tap('skill', M, 3); } },
    { name: 't30-castoff', trailer: true, dur: 9.0, async setup(M, A) {
      quest(A, 'mq08', 2); A.clear();
      const k = A.g.zone.kitewick;
      // the hero off the town (on the Orchard isle), so the crew takes it up without a hand-off pause
      A.place(-188, 3, 0, null, 270);
      k.launch('handoff', 'high');
      k.takeLine();
      await M.until(() => k.state.phase === 'sailing', 1200);
      const n = () => k.node.position;
      const n0 = { ...n() };
      let f = 0, kk = 0;
      M.cam({
        pos: () => { kk = ease(Math.min(1, f++ / (4.4 * 60))); return [n0.x + 74 - kk * 10, n0.y + 4 + kk * 8, n0.z + 82 - kk * 8]; },
        at: () => [n().x, n().y + 8, n().z], fov: 55,
      });
      await M.secs(0.1);
    } },
    { name: 't30-broadside', trailer: true, dur: 3.0, async setup(M, A) {
      quest(A, 'mq09'); A.clear();
      const k = A.town('broadside', 'starboard');
      await M.frames(2);
      const s = A.site('kitewick_square');
      A.place(s.x, s.z, 0, s.y + 0.3);
      const t = k.node.position, g = A.site('gull_deck');
      const mx = (t.x + g.x) / 2, my = (t.y + g.y) / 2, mz = (t.z + g.z) / 2, dx = g.x - t.x, dz = g.z - t.z, l = Math.hypot(dx, dz) || 1;
      const nx = -dz / l, nz = dx / l;
      dolly(M, [mx + nx * 70 - dx / l * 50, my + 4, mz + nz * 70 - dz / l * 50], [mx + nx * 95 - dx / l * 10, my + 22, mz + nz * 95 - dz / l * 10], [mx - dx / l * 10, my, mz - dz / l * 10], [mx, my + 2, mz], 3.4, 55);
      await M.secs(0.1);
    } },
    { name: 't30-vane', trailer: true, dur: 2.6, async setup(M, A, T, c) {
      quest(A, 'mq10'); A.god(true); A.clear();
      const hx = -8, hz = -22, b = 0.6;
      A.place(hx, hz, b, null, 490);
      await M.frames(4);
      const bx = hx + Math.sin(b) * 4.5, bz = hz + Math.cos(b) * 4.5;
      const m = A.spawn('boss_vane', bx, bz, { from: 490, level: 12 });
      c.m = m;
      if (m && !A.g.director.boss) A.g.director.boss = m;
      const P = A.g.player.pos, mx = hx + Math.sin(b) * 2.2, mz = hz + Math.cos(b) * 2.2;
      // off her front quarter, Harrow across from her, the chained pylons behind
      dolly(M, [mx + Math.sin(b - 1.3) * 5.4, P.y + 1.2, mz + Math.cos(b - 1.3) * 5.4], [mx + Math.sin(b - 1.5) * 4.6, P.y + 1.4, mz + Math.cos(b - 1.5) * 4.6], [mx, P.y + 1.5, mz], [mx, P.y + 1.6, mz], 3, 48);
      await M.secs(0.3);
    }, async action(M, A) { await strike(M, A, 2); await A.tap('skill', M, 3); await strike(M, A, 1); } },
    { name: 't30-zephra', trailer: true, dur: 2.8, async setup(M, A, T, c) {
      quest(A, 'mq10'); A.god(true); A.clear();
      const hx = -8, hz = -22, b = 0.6;
      A.place(hx, hz, b, null, 490);
      await M.frames(4);
      c.m = A.spawn('boss_zephra', hx + Math.sin(b) * 18, hz + Math.cos(b) * 18, { from: 490, level: 12 });
      await M.secs(0.6);
      // low beside her, looking up past her to the chained gale
      const P = A.g.player.pos, cb = b + 1.0;
      const cam0 = [hx + Math.sin(cb) * 5.4, P.y + 0.6, hz + Math.cos(cb) * 5.4];
      face(A, cam0, -0.75);
      const z = c.m ? c.m.pos : { x: hx + Math.sin(b) * 18, y: P.y + 10, z: hz + Math.cos(b) * 18 };
      T.note('zephra at ' + [z.x - hx, z.y - P.y, z.z - hz].map((v) => v.toFixed(1)).join(','));
      const lx = hx + Math.sin(b) * 2.2, lz = hz + Math.cos(b) * 2.2;
      dolly(M, cam0, [hx + Math.sin(cb + 0.12) * 4.9, P.y + 0.5, hz + Math.cos(cb + 0.12) * 4.9], [lx, P.y + 3.6, lz], [lx, P.y + 3.9, lz], 3.2, 74);
      await M.secs(0.1);
    } },
    { name: 't30-gale-road', trailer: true, dur: 3.0, async setup(M, A, T) {
      quest(A, 'mq10'); A.clear();
      river(A, 'gale_road', 0.45, 16);
      const P = A.g.player;
      steer(T, A, () => Math.atan2(P.vel.x, P.vel.z));
      A.stick({ x: 0, y: 1 });
      await M.secs(0.5);
      ride(M, A, { b: [-0.9, -0.3], r: [6, 4.5], h: [0.2, 0.9], look: 1.1, secs: 3.4, fov: 55, turn: 0.04 });
      await M.secs(0.1);
    }, async after(M, A) { A.stick(null); } },
  );
})();
