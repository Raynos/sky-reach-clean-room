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
  /** foes that take every blow and stay up, so no swing meets empty air */
  const tough = (list) => { for (const m of list) if (m) m.hp = m.maxHp = 1e7; return list; };
  /** attack taps at these simulated frames (60 a second) after the recording starts */
  const cadence = async (M, A, taps, what = 'attack') => { let f = 0; for (const t of taps) { if (t > f) { await M.frames(t - f); f = t; } await A.tap(what, M, 2); f += 3; } };
  /** a kite raider gliding in on his kite from `from` to land at `to` in secs */
  const glide = (A, from, to, secs) => {
    const m = A.g.combat.spawnOne('kite_raider', A.V(...to), 1, { engaged: true });
    m.home.set(...to); m.aux.set(...from);
    m.aux2.set((from[0] + to[0]) / 2, Math.max(from[1], to[1]) + 2, (from[2] + to[2]) / 2);
    m.pos.set(...from);
    m.kinematic = true; m.grounded = false; m.fx.kite = 1;
    m.state = 'spawn'; m.attackId = 'glide'; m.stateTime = 0; m.stateDur = secs;
    return m;
  };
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
        pos: () => { kk = ease(Math.min(1, f++ / n)); const b = lerp(0.3, 1.0, kk), r = lerp(88, 60, kk); return [c().x + Math.sin(b) * r, c().y + lerp(22, 11, kk), c().z + Math.cos(b) * r]; },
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
        at: () => { const s = A.site('mossback'); return [s.x - lerp(6, 0, kk), s.y - 12, s.z]; }, fov: 50,
      });
      await M.secs(0.1);
    } },
    // ---------------------------------------------------------------- act 2, the play
    { name: 't30-kite-run', trailer: true, dur: 3.0, async setup(M, A) {
      quest(A, 'mq05'); A.clear();
      river(A, 'spine_run', 0.35, 16);
      ride(M, A, { b: [0.35, 0.8], r: [5.4, 4.6], h: [0.9, 1.4], look: 1.0, secs: 3.4, fov: 55, turn: 0.04 });
      await M.secs(0.2);
    } },
    { name: 't30-glow-bridge', trailer: true, dur: 2.8, look: { glow: 1.7 }, async setup(M, A, T) {
      // the long bridge in the Heights, from the camp end: the lens leads from above, so the span reads as a road of light
      quest(A, 'mq05'); A.clear();
      const L = way(A, 'glow:heights_dock-kite_camp').path, n = L.length - 1, p = L[n - 5], q = L[n - 8], yaw = ang(p.x, p.z, q.x, q.z);
      A.board(p.x, p.y + 1, p.z, yaw, 14);
      A.stick({ x: 0, y: 1 });
      steer(T, A, yaw);
      await M.secs(0.3);
      ride(M, A, { yaw, b: [0.35, 0.75], r: [7, 6], h: [3.2, 2.4], look: 0.5, secs: 3.2, fov: 55, smoothY: 0.2 });
      await M.secs(0.1);
    }, async after(M, A) { A.stick(null); } },
    { name: 't30-rope', trailer: true, dur: 2.8, async setup(M, A, T) {
      // a sprint over a rope bridge, the lens backing away ahead of her
      quest(A, 'mq05'); A.clear();
      const w = way(A, 'rope:northgate-brackenfold'), a = w.from.pos, b = w.to.pos, yaw = ang(a.x, a.z, b.x, b.z), k = 0.3;
      const x = lerp(a.x, b.x, k), z = lerp(a.z, b.z, k);
      A.place(x, z, yaw, null, lerp(a.y, b.y, k) + 4);
      steer(T, A, yaw);
      A.stick({ x: 0, y: 1 }); A.hold('sprint', true);
      await M.secs(0.6);
      ride(M, A, { yaw, b: [0.08, 0.2], r: [4.6, 3.8], h: [1.3, 1.5], look: 1.0, secs: 3.2, fov: 52, smoothY: 0.3 });
      await M.secs(0.1);
    }, async after(M, A) { A.stick(null); A.hold('sprint', false); } },
    { name: 't30-dive', trailer: true, dur: 3.2, async setup(M, A, T) {
      quest(A, 'mq05'); A.clear();
      const yaw = 1.2;
      A.place(-60, -150, yaw, 345);
      // the stick forward stoops her into a steep dive along yaw; the dive's own lens widening
      // (rig.fovKick) is held off, so the held lens keeps her size
      T.pre = () => { A.g.rig.yaw = yaw; A.g.rig.fovKick = 0; };
      A.stick({ x: 0, y: 1 });
      await M.secs(1.0);
      // below and ahead of her, looking back up at her face as she comes down
      ride(M, A, { yaw, b: [0.7, 0.45], r: [3.6, 4.0], h: [-1.6, 0.6], look: 0.5, secs: 3.0, fov: 52 });
    }, async action(M, A) { await M.secs(1.1); await A.tap('board', M, 3); }, async after(M, A) { A.stick(null); } },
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
    { name: 't30-updraft', trailer: true, dur: 3.0, async setup(M, A, T) {
      // the great updraft throws her up past the isles: the lens leads, a little above, the Reach falling away below
      quest(A, 'mq07'); A.clear();
      const yaw = 1.2;
      A.board(106, 205, 106, yaw, 2);
      T.pre = () => { A.g.player.boardYaw = A.g.player.yaw = yaw; };
      await M.secs(0.6);
      ride(M, A, { yaw, b: [0.75, 0.35], r: [4.6, 3.8], h: [2.0, 0.9], look: 0.9, secs: 3.4, fov: 60 });
      await M.secs(0.1);
    } },
    { name: 't30-gust', trailer: true, dur: 2.8, async setup(M, A, T, c) {
      // Goatfell's rim from the side, the drop in frame: the gust throws three goats off it, tumbling
      quest(A, 'mq05'); A.god(true); A.clear();
      const I = A.isle('goatfell'), b = 1.5, e = edge(A, I.x, I.z, b, 300), f = [Math.sin(b), Math.cos(b)], s = [Math.sin(b + Math.PI / 2), Math.cos(b + Math.PI / 2)];
      const hx = e.x - f[0] * 5, hz = e.z - f[1] * 5;
      A.place(hx, hz, b, null, 300);
      await M.frames(4);
      c.b = b;
      c.foes = tough([-0.5, 0, 0.5].map((o, i) => A.spawn(i === 1 ? 'goat_rare' : 'goat', hx + Math.sin(b + o) * 2.9, hz + Math.cos(b + o) * 2.9, { from: 300, level: 5 })));
      for (const m of c.foes) if (m) m.yaw = b + Math.PI;
      const P = A.g.player, y = P.pos.y;
      const at2 = (d, w, h) => [hx + f[0] * d + s[0] * w, y + h, hz + f[1] * d + s[1] * w];
      dolly(M, at2(4.0, 6.2, 1.2), at2(5.8, 5.8, 1.5), at2(1.9, 0, 1.2), at2(4.4, 0, 1.9), 2.2, 54);
      // a longer hang once they are thrown, so the tumble reads
      T.pre = () => { P.yaw = b; if (c.thrown) for (const m of c.foes) if (m && m.state === 'airborne') m.vel.y += 0.2; };
      await M.secs(0.5);
    }, async action(M, A, T, c) {
      await M.frames(8);
      await A.tap('skill', M, 3);
      await M.frames(14);
      // the gust's own shove spreads them; give all three one clear arc out over the drop
      c.foes.forEach((m, i) => { if (!m) return; const a = c.b + (i - 1) * 0.28; m.grounded = false; m.state = 'airborne'; m.stateTime = 0; m.kv.set(0, 0, 0); m.vel.set(Math.sin(a) * (3.0 + i * 0.9), 7.0 + i * 0.8, Math.cos(a) * (3.0 + i * 0.9)); m.leftGroundY = m.airPeakY = m.pos.y; });
      c.thrown = true;
    } },
    { name: 't30-xbow', trailer: true, dur: 3.0, async setup(M, A, T, c) {
      // down the bellows crossbow's sights from Goatfell's rim: pirates glide in on red kites, and the bolts knock them out of the air
      quest(A, 'mq05'); A.god(true); A.clear();
      const I = A.isle('goatfell'), b = -2.2, e = edge(A, I.x, I.z, b, 300);
      const hx = e.x - Math.sin(b) * 6, hz = e.z - Math.cos(b) * 6;
      A.place(hx, hz, b, null, 300);
      await M.frames(4);
      const g = A.g, P = g.player, y = P.pos.y;
      const at2 = (d, w, h) => [hx + Math.sin(b) * d + Math.cos(b) * w, y + h, hz + Math.cos(b) * d - Math.sin(b) * w];
      await A.tap('swap', M);
      let i = 0, yaw = b, pitch = 0.12;
      const aim = () => {
        const m = (c.foes || [])[i];
        if (m) { const dx = m.pos.x - P.pos.x, dy = m.pos.y + 1.0 - (P.pos.y + 1.6), dz = m.pos.z - P.pos.z; const ty = Math.atan2(dx, dz), tp = Math.atan2(dy, Math.hypot(dx, dz)); yaw += wrap(ty - yaw) * 0.16; pitch += (tp - pitch) * 0.16; }
        g.rig.yaw = yaw; g.rig.pitch = pitch;
      };
      c.next = () => { i++; };
      T.pre = aim;
      await M.secs(0.4);
      c.foes = [glide(A, at2(17, -5, 4), at2(5, -1, 1.5), 4.6), glide(A, at2(18, 5, 4), at2(5, 2, 1.5), 5.4), glide(A, at2(19, -2, 5.5), at2(5, -1, 1.5), 6.2)];
      A.hold('attack', true);
      await M.secs(1.3);
    }, async action(M, A, T, c) {
      await M.frames(16); A.hold('attack', false);
      await M.frames(8); c.next(); A.hold('attack', true);
      await M.frames(26); A.hold('attack', false);
      await M.frames(8); c.next(); A.hold('attack', true);
      await M.frames(26); A.hold('attack', false);
    } },
    { name: 't30-skiff', trailer: true, look: { part: false }, dur: 2.6, async setup(M, A, T, c) {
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
      c.yaw = yaw;
      // a slow bank to starboard, so she is flying it, not sitting in it
      let f = 0;
      T.pre = () => { A.g.rig.yaw = yaw + Math.min(0.9, Math.max(0, f++ - 60) * 0.007); };
      A.stick({ x: 0, y: 1 });
      A.hold('sprint', true);
      await M.secs(1.2);
      ride(M, A, { yaw, b: [1.55, 2.15], r: [8.4, 6.4], h: [0.9, 1.9], look: 0.8, ahead: 1, secs: 3, fov: 52 });
      await M.secs(0.1);
    }, async after(M, A) { A.stick(null); A.hold('sprint', false); } },
    { name: 't30-raid', trailer: true, dur: 3.2, async setup(M, A, T, c) {
      // the kite raid on the ferry: pirates drop in under red kites; she cuts the first two down as
      // they land and the war fan's gust blows the rest off the deck
      quest(A, 'mq05'); A.god(true); A.clear();
      await M.until(() => A.site('ferry_deck').y > 0, 900);
      const q = A.site('ferry_deck'), yaw = -Math.PI / 2, P = A.g.player;
      A.place(q.x + 1, q.z, yaw, q.y + 0.3);
      await M.secs(0.3);
      A.hideClutter();
      const y = P.pos.y, hx = P.pos.x, hz = P.pos.z;
      const at2 = (d, w, h) => [hx + Math.sin(yaw) * d + Math.cos(yaw) * w, y + h, hz + Math.cos(yaw) * d - Math.sin(yaw) * w];
      c.foes = [glide(A, at2(11, -2, 8), at2(2.0, -0.2, 0.05), 1.55), glide(A, at2(14, 2.5, 9), at2(2.4, 0.6, 0.05), 2.1), glide(A, at2(17, -3, 10), at2(4.2, -0.6, 0.05), 2.5)];
      // the deck is a moving ferry: the glides land where it will be, and the lens rides with her
      const prev = { ...A.site('ferry_deck') };
      T.pre = () => {
        const s = A.site('ferry_deck'), dx = s.x - prev.x, dy = s.y - prev.y, dz = s.z - prev.z;
        prev.x = s.x; prev.y = s.y; prev.z = s.z;
        for (const m of c.foes) if (m.fx.kite) for (const v of [m.home, m.aux, m.aux2]) { v.x += dx; v.y += dy; v.z += dz; }
        P.yaw = yaw; P.guardT = 6;
      };
      ride(M, A, { yaw, b: [1.0, 1.15], r: [5.0, 4.5], h: [0.9, 1.1], look: [2.3, 1.5], ahead: 1.5, secs: 2.6, fov: 58 });
      await M.secs(0.75);
    }, async action(M, A) { await cadence(M, A, [38, 73]); await M.frames(28); await A.tap('skill', M, 3); } },
    { name: 't30-vane', trailer: true, dur: 3.0, async setup(M, A, T, c) {
      // the duel on the chained Crown: the lens on the sun's side, off her front, Harrow's shoulder toward us
      quest(A, 'mq10'); A.god(true); A.clear();
      const hx = -8, hz = -22, b = 0.6;
      A.place(hx, hz, b, null, 490);
      await M.frames(4);
      const bx = hx + Math.sin(b) * 2.15, bz = hz + Math.cos(b) * 2.15;
      const m = A.spawn('boss_vane', bx, bz, { from: 490, level: 12 });
      c.m = m; tough([m]);
      if (m && !A.g.director.boss) A.g.director.boss = m;
      const P = A.g.player, y = P.pos.y, mx = hx + Math.sin(b) * 1.1, mz = hz + Math.cos(b) * 1.1;
      dolly(M, [mx + Math.sin(b + 1.4) * 5.0, y + 1.0, mz + Math.cos(b + 1.4) * 5.0], [mx + Math.sin(b + 1.2) * 4.2, y + 1.2, mz + Math.cos(b + 1.2) * 4.2], [mx, y + 1.35, mz], [mx, y + 1.45, mz], 3.2, 48);
      const ox = P.pos.x, oz = P.pos.z;
      // she steps into each blow; he holds his ground, and rocks back on his heels when it lands
      let rock = 0;
      T.pre = () => {
        const sw = P.swing ? Math.sin(Math.min(1, P.swingT) * Math.PI) * 0.55 : 0;
        P.pos.x = ox + Math.sin(b) * sw; P.pos.z = oz + Math.cos(b) * sw; P.yaw = b; P.guardT = 6;
        if (!m) return;
        const hit = P.swing && P.swingHitDone;
        if (hit && !c.was) { rock = 1; m.state = 'stagger'; m.stateTime = 0; m.stateDur = 0.5; }
        c.was = hit;
        rock *= 0.93;
        if (m.state !== 'stagger' || m.stateTime > 0.45) { m.state = 'recover'; m.stateTime = 0; m.stateDur = 9; m.atk = null; }
        m.pos.x = bx + Math.sin(b) * 0.5 * rock; m.pos.z = bz + Math.cos(b) * 0.5 * rock; m.yaw = b + Math.PI; m.kv.set(0, 0, 0); m.vel.set(0, 0, 0);
      };
      await M.secs(0.6);
    }, async action(M, A) { await cadence(M, A, [24, 59, 94]); } },
    { name: 't30-ride-zephra', trailer: true, dur: 3.2, async setup(M, A, T, c) {
      // the heroic shot: her board carves round the Crown's sky with Zephra coiling alongside
      quest(A, 'mq10'); A.god(true); A.clear();
      const P = A.g.player, I = A.isle('storm_crown'), cx = 0, cz = -10, y = I.y + 38, R = 40;
      A.place(cx, cz, 0, null, I.y + 30);
      await M.frames(4);
      const z = c.m = A.spawn('boss_zephra', cx, cz, { from: I.y + 30, level: 12 });
      let a = 2.2;
      const at = () => [cx + Math.cos(a) * R, y, cz + Math.sin(a) * R];
      A.board(...at(), Math.atan2(-Math.sin(a), Math.cos(a)), 16);
      const step = () => {
        a += 18 / R / 60;
        const [x, , w] = at(), yaw = Math.atan2(-Math.sin(a), Math.cos(a));
        P.pos.set(x, y, w); P.vel.set(Math.sin(yaw) * 18, 0, Math.cos(yaw) * 18); P.yaw = P.boardYaw = yaw; P.boardLean = 0.35;
        if (z) { z.boss.c.set(cx, y - 9.2, cz); z.boss.r = R + 5 + 5; z.boss.angle = a - 0.13; z.state = 'idle'; z.stateTime = 0; z.stateDur = 99; }
      };
      T.pre = step;
      await M.secs(0.6);
      ride(M, A, { b: [0.15, -0.15], r: [5.0, 4.4], h: [0.3, 0.8], look: 1.5, secs: 3.4, fov: 58, turn: 1 });
      T.note('zephra at ' + [z.pos.x - P.pos.x, z.pos.y - P.pos.y, z.pos.z - P.pos.z].map((v) => v.toFixed(1)).join(','));
      await M.secs(0.1);
    } },
  );
  // every t30 shot starts from the trailer's look (adapter A._look): the speed blur at 30%, no
  // hurt tint, the wind ribbons thinned, the board's trail a ribbon, no storm wall, light shafts or loose loot; a shot's own `look` adds to it
  for (const s of T.shots) {
    if (!s.name.startsWith('t30-') || s.looked) continue;
    const setup = s.setup;
    s.setup = function (M, A, T, c) { A._look = { blur: 0.3, hurt: 0, wind: 0.55, trail: 'solid', near: false, storm: false, beams: false, loot: false, retag: true, ...(s.look || {}) }; return setup.call(this, M, A, T, c); };
    s.looked = true;
  }
})();
