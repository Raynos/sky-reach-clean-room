// The media adapter for Sky Reach: the one file in tools/media that knows
// this game. shoot.mjs and trailer/shoot.mjs read its plain fields in node;
// the page gets it after runner.js.
//
// Conventions for shots.js and clips.js:
//   - Coordinates are game metres: the zone is the cube x, z in -250..250,
//     y 0..500, with the cloud sea at y 12 and the road level at y 250
//     (src/world/layout.ts). Kitewick is west of the middle, Anchorhold in the
//     middle, the Gale Heights above (y 320..430), the Storm Crown on top
//     (y 462), the Underglow below (y 60..165).
//   - Yaw: a body or a camera facing (dx, dz) has yaw atan2(dx, dz); the hero
//     and the camera use the same convention (src/player/camera.ts).
//   - M.cam(hold) takes one of two shapes:
//       { yaw, pitch, dist }            the game's own third-person rig, held
//                                       at that yaw and pitch (radians); dist
//                                       is extra boom length in metres
//       { pos: [x,y,z], at: [x,y,z], fov }  a fixed lens through the rig's
//                                       scripted view (the one the title and
//                                       conversations use); pos and at may be
//                                       functions of the frame for moves
//   - `media` keeps the take in memory. `fresh` is the game's own "new game, no
//     title card" switch (src/main.ts) and `nogov` turns off the adaptive
//     resolution governor (src/render/engine.ts), which would read stepped
//     frames as slow ones and drop the resolution. Neither changes play.
//   - Set the quality tier before the world is made. A change after boot
//     would leave the wrong amount of grass in the scene.
//   - Story state is reached through the game's own quest engine:
//     A.progress() finishes main-quest steps with rpg.dev.completeStep, so the
//     level, rewards, flags and unlocks are the ones a player would hold.
window.MEDIA_ADAPTER = {
  // ======================================================== node side (data)

  query(item, view) {
    const tier = item?.trailer || view === 'd' ? 'desktop' : 'phone';
    return 'media&nogov&tier=' + tier + (item?.titleCard ? '' : '&fresh');
  },

  views: { p: [402, 874, 2], l: [874, 402, 2], d: [1440, 900, 1] },

  // the game ticks on requestAnimationFrame's timestamp; the cooldowns and the
  // governor read performance.now(), so that follows the fixed clock too
  init: { touch: true, virtualNow: true },

  // staging frames pumped back to back (the kit README, "Faster takes"):
  // checked 2026-12-05 on 33 stills from every section, three views, against
  // two plain runs and the library; staging 6.4 s to 0.8 s a take. Against the
  // library, fast takes sit closest (p50 0.96, p90 2.82; plain 1.20, 4.57):
  // the happening cards and toasts in features/starfall and mossback-sings are
  // CSS fades, run on the wall clock without it, so a browser capped at 30 fps
  // loses them and fast takes keep them, as the captions say. combat/driftrays
  // (a flying foe framed a little further along in every fast take) sets
  // fastPump: false.
  fastPump: true,

  inject: [],

  // ====================================================== page side (verbs)

  get g() { return window.__dbg && window.__dbg.game; },

  defaults: {},

  ready(item) {
    const d = window.__dbg;
    if (!d || !d.game || !d.game.hud) return false;
    if (item && item.titleCard) return !!document.querySelector('.tt');
    return true;
  },

  _view: 'p',
  _god: false,
  _shake: false,
  _natural: false,
  _fov: null,

  QUALITY: {
    mid: { name: 'mid', maxDpr: 2, maxLong: 1800, msaa: 4, shadowSize: 2048, shadowRange: 75, rays: true, grassDensity: 0.8 },
    high: { name: 'high', maxDpr: 2, maxLong: 2600, msaa: 4, shadowSize: 2048, shadowRange: 85, rays: true, grassDensity: 1 },
  },

  async freshStart(item, view, M) {
    const g = this.g;
    this._shake = !!item.shake;
    this._natural = !!item.natural;
    this._god = false;
    this._fov = null;
    g.engine.governor.enabled = false;
    const tier = item.trailer || view === 'd' ? 'high' : 'mid';
    if (g.engine.quality.name !== tier) g.engine.setQuality(this.QUALITY[tier]);
    this.patch();
    if (!item.titleCard) {
      g.menus.close();
      this.quiet();
    }
    if (!this._natural) this.clear();
    await M.frames(10);
    this.hideClutter();
  },

  /** the game's own handles, patched from the page once per load */
  patch() {
    const g = this.g;
    if (g.__media) return;
    g.__media = true;
    const A = this;
    // god mode: the blow lands (numbers, flinch, red edge) but health never falls below 85%
    const take = g.rpg.takeDamage.bind(g.rpg);
    g.rpg.takeDamage = (raw, src) => {
      if (!A._god) return take(raw, src);
      const r = take(Math.min(raw, Math.max(0, g.rpg.hp - 1)), src);
      g.rpg.core.state.hp = Math.max(g.rpg.core.state.hp, g.rpg.maxHp * 0.85);
      return r;
    };
    // a cleared scene stays clear: no ambient group comes back unless an item asks
    const sp = g.director.spawner;
    const add = sp.add.bind(sp);
    sp.add = (rec) => (A._natural || A._allowAdd ? add(rec) : false);
    // the lens's field of view, after the rig has set its own each frame
    const upd = g.rig.update.bind(g.rig);
    g.rig.update = (...a) => {
      upd(...a);
      if (A._fov) { g.engine.baseFov = A._fov; g.engine.applyFov(); }
      if (!A._shake) g.rig.trauma = 0;
    };
    // foes' ground telegraphs (fx.telegraph) are warnings for a player, not
    // part of a picture: the trailer turns them off (trailer.reset), the
    // stills keep them
    const fx = g.fx && g.fx.fx;
    if (fx && fx.telegraph) {
      const tel = fx.telegraph.bind(fx);
      fx.telegraph = (...a) => (A._tells === false ? undefined : tel(...a));
    }
    // the trailer's look (A._look, set per shot; null leaves the game's own):
    //   blur   scales the speed blur and the dive tunnel (the dive's smear hides her)
    //   hurt   0 drops the red hurt edge and the low-health pulse
    //   wind   scales the wind ribbons (rivers and updrafts, renderOrder 1890)
    //   glow   scales the glow bridges (renderOrder 1900)
    //   beams  false hides the painted shafts of light (renderOrder 1870), hard
    //          white bars against an open sky
    //   loot   false leaves dropped marks undrawn (they float and glow like HUD)
    //   storm  false hides the Crown's storm wall (renderOrder 1700-1702), a flat
    //          grey slab from far off
    //   trail  'solid' draws the board's trail unbroken (a light every few
    //          centimetres, not one a frame, which at speed is a dotted line)
    //          and keeps a third of the falling-air streaks
    //   part   false keeps the scenery between the lens and the hero whole (the
    //          game thins it to a dither)
    //   near   false keeps props solid however close the lens is (the game
    //          dithers out what stands between its own camera and her)
    // Every value is put back after the frame is drawn, so the game's own
    // fades go on as they would.
    const gf = g.fx, trails = gf.playerTrails.bind(gf);
    let last = null;
    gf.playerTrails = (dt) => {
      const p = g.player.pos, was = last;
      last = { x: p.x, y: p.y, z: p.z };
      if (!A._look || A._look.trail !== 'solid') return trails(dt);
      const glow = gf.fx.parts.glow, emit = glow.emit;
      const d = was ? [was.x - p.x, was.y - p.y, was.z - p.z] : [0, 0, 0], len = Math.hypot(...d);
      const n = len > 3 ? 1 : Math.max(1, Math.ceil(len / 0.05));
      glow.emit = (o) => {
        if (o.stretch !== undefined) { if (Math.random() < 0.34) emit.call(glow, o); return; }
        for (let k = 0; k < n; k++) emit.call(glow, { ...o, x: o.x + d[0] * k / n, y: o.y + d[1] * k / n, z: o.z + d[2] * k / n, size: o.size * 0.6, a: o.a * 0.22 });
      };
      try { trails(dt); } finally { glow.emit = emit; }
    };
    const loot = g.orbView.update.bind(g.orbView);
    g.orbView.update = (dt) => { if (!A._look || A._look.loot !== false) loot(dt); };
    const eng = g.engine, draw = eng.render.bind(eng);
    let tagged = null;
    const tag = () => {
      tagged = { wind: [], glow: [], storm: [], beams: [], near: null, hero: null };
      eng.scene.traverse((o) => {
        if (!o.isMesh) return;
        const u = o.material && o.material.uniforms;
        if (u && u.uNearDist) { tagged.near = u.uNearDist; tagged.hero = u.uHero; }
        if (o.renderOrder === 1890 && u && u.uOn) tagged.wind.push(o);
        else if (o.renderOrder === 1900 && u && u.uOn) tagged.glow.push(o);
        else if (o.renderOrder === 1870) tagged.beams.push(o);
        else if (o.renderOrder >= 1700 && o.renderOrder <= 1702) tagged.storm.push(o);
      });
    };
    eng.render = (...a) => {
      const L = A._look;
      if (!L) return draw(...a);
      if (!tagged || L.retag) { tag(); L.retag = false; }
      const p = eng.post, keep = [p.radialBlur, p.dive, p.damage, p.lowHp];
      if (L.blur !== undefined) { p.radialBlur *= L.blur; p.dive *= L.blur; }
      if (L.hurt === 0) { p.damage = 0; p.lowHp = 0; }
      const on = [];
      const scale = (list, k) => { if (k === undefined) return; for (const o of list) { const u = o.material.uniforms.uOn; on.push([u, u.value]); u.value *= k; } };
      scale(tagged.wind, L.wind);
      scale(tagged.glow, L.glow);
      if (L.near === false && tagged.near) { on.push([tagged.near, tagged.near.value]); tagged.near.value = 0; }
      // with the hero at the lens there is no line of sight to clear
      const at = L.part === false && tagged.hero ? tagged.hero.value.clone() : null;
      if (at) tagged.hero.value.copy(eng.camera.position);
      const vis = [];
      if (L.storm === false) for (const o of tagged.storm) { vis.push([o, o.visible]); o.visible = false; }
      if (L.beams === false) for (const o of tagged.beams) { vis.push([o, o.visible]); o.visible = false; }
      try { return draw(...a); } finally {
        [p.radialBlur, p.dive, p.damage, p.lowHp] = keep;
        if (at) tagged.hero.value.copy(at);
        for (const [u, v] of on) u.value = v;
        for (const [o, v] of vis) o.visible = v;
      }
    };
    // Kitewick's overheard lines (src/world/kitewick/overheard.ts) float over
    // whoever speaks; in a still they read as a caption for the wrong thing
    const css = document.createElement('style');
    css.textContent = '#hud .neighbour-call{display:none!important}';
    document.head.appendChild(css);
  },

  /** p portrait touch, l landscape touch, d desktop mouse: the HUD reads input.scheme and the window */
  layout(view) {
    this._view = view;
    const g = this.g;
    if (!g) return;
    g.input.scheme = view === 'd' ? 'kbm' : 'touch';
    g.hud.relayout();
    g.engine.resize(true);
  },

  /** the sky: golden hour forever (src/render/sky.ts); there is no clock or weather to set */
  async settle() { await window.MEDIA.frames(4); },

  camera(hold, snap) {
    const rig = this.g.rig;
    if (hold.pos) {
      const f = window.__media.frame;
      const pos = typeof hold.pos === 'function' ? hold.pos(f) : hold.pos;
      const at = typeof hold.at === 'function' ? hold.at(f) : hold.at;
      rig.cinePos.set(pos[0], pos[1], pos[2]);
      rig.cineLook.set(at[0], at[1], at[2]);
      rig.cineTarget = 1;
      rig.cineRate = 1e3;
      if (snap) rig.cine = 1;
      this._fov = hold.fov ?? (this._view === 'p' ? 64 : 50);
    } else {
      rig.cineTarget = 0;
      if (snap) rig.cine = 0;
      this._fov = hold.fov ?? null;
      if (hold.yaw !== undefined) rig.yaw = hold.yaw;
      if (hold.pitch !== undefined) rig.pitch = hold.pitch;
      if (hold.dist !== undefined) rig.extraDist = hold.dist;
      rig.idleLook = 0;
      if (snap) rig.snapBehind(rig.yaw, rig.pitch);
    }
  },
  cameraFree() {
    const rig = this.g.rig;
    rig.cineTarget = 0;
    rig.extraDist = 0;
    this._fov = null;
  },

  pre(frame) {
    const g = this.g;
    if (!g) return;
    if (this._god && g.rpg.core.state.hp < g.rpg.maxHp * 0.85) g.rpg.core.state.hp = g.rpg.maxHp * 0.85;
    if (this._stick) {
      const s = this._stick;
      g.input.injectMove(s.x ?? 0, s.y ?? 0);
    }
  },

  god(on = true) { this._god = on; },

  // ----------------------------------------------------------- places

  V(x, y, z) { return new (this.g.player.pos.constructor)(x, y, z); },

  /** the ground under (x, z), searching down from y (default the cube's top); null over the void */
  ground(x, z, from = 498, depth = 490) {
    const ph = this.g.physics;
    const d = ph.cast(this.V(x, from, z), this.V(0, -1, 0), depth, 1 | 2);
    return d < 0 ? null : from - d;
  },

  /** an island by id: its centre x, z, radius and the height of its top at the centre */
  isle(id) {
    const i = this.g.world.byId.get(id);
    if (!i) throw new Error('no island ' + id);
    const d = i.def;
    return { x: d.x, z: d.z, r: d.r, y: i.topY(d.x, d.z) ?? d.y };
  },

  /** a named site's position ({x, y, z}), e.g. 'kitewick_square' */
  site(id) {
    const s = this.g.sites.get(id);
    if (!s) throw new Error('no site ' + id);
    return s.pos;
  },

  /**
   * Kitewick, the town that flies (src/world/kitewickJourney.ts), through
   * the game's own save path: 'berth' snaps it aloft at the Heights saddle,
   * 'broadside' alongside the Cinder Gull, 'moored' back on its stone bed.
   * The town's sites (kitewick_square, kitewick_helm ...) move with it.
   */
  town(phase = 'berth', side = 'starboard') {
    const k = this.g.zone.kitewick;
    k.restore(phase === 'moored' ? null : { phase, side });
    return k;
  },

  /** the hero at (x, z) facing yaw, on the ground (searching down from `from`) unless y is given */
  place(x, z, yaw = 0, y = null, from = 498) {
    const g = this.g, p = g.player;
    if (p.mode !== 'foot') p.setMode('foot');
    const gy = y ?? this.ground(x, z, from) ?? 250;
    p.teleport(this.V(x, gy + 0.05, z), yaw);
    p.vel.set(0, 0, 0);
    g.rig.snapBehind(yaw, g.rig.pitch);
    return gy;
  },

  /** the hero on the board at (x, y, z) heading yaw, moving at speed */
  board(x, y, z, yaw = 0, speed = 14) {
    const g = this.g, p = g.player;
    this.place(x, z, yaw, y);
    p.vel.set(Math.sin(yaw) * speed, 0, Math.cos(yaw) * speed);
    p.setMode('board');
    p.boardSpeed = speed;
    p.boardYaw = yaw;
    g.rig.snapBehind(yaw, -0.14);
  },

  spawn(kind, x, z, opts = {}) {
    const g = this.g;
    const y = opts.y ?? this.ground(x, z, (opts.from ?? g.player.pos.y + 12)) ?? g.player.pos.y;
    const m = g.combat.spawnOne(kind, this.V(x, y + 0.2, z), opts.level ?? Math.max(1, g.rpg.level), { engaged: opts.engaged ?? true, platform: opts.platform ?? null });
    if (m && opts.yaw !== undefined) m.yaw = opts.yaw;
    return m;
  },

  clear() {
    const g = this.g;
    const sp = g.director.spawner;
    for (const rec of sp.all) { try { sp.remove(rec); } catch (e) { /* not added */ } }
    for (const rec of sp.ambient) g.combat.removeSpawnGroup(rec.g.id);
    // despawn what is still standing (removed at the end of the next combat step)
    for (const m of g.combat.enemies) { m.removed = true; m.alive = false; m.state = 'dead'; }
  },

  openPanel(name, arg) { this.g.menus.open(name, arg); },
  closePanels() { this.g.menus.close(); },

  /** end any conversation */
  quiet() {
    const d = this.g.rpg.dialog;
    if (d.current) d.close();
  },

  hideClutter() {
    const h = this.g.hud;
    h.centre.length = 0;
    h.centreT = 0;
    h.banner.className = 'banner';
    h.note.className = 'note';
    h.feed.innerHTML = '';
    h.hint.classList.remove('show');
    h.hintT = 0;
    h.root.classList.remove('hapnote');
  },

  // ----------------------------------------------------------- the thumbs

  /** hold the stick every frame ({ x, y }: y 1 is forward); null lets go */
  stick(s) { this._stick = s; if (!s) this.g.input.injectMove(0, 0); },
  hold(a, down) { this.g.input.inject(a, down); },
  /** one press of a button, as a tap on the HUD does */
  async tap(a, M, frames = 3) {
    const inp = this.g.input;
    inp.inject(a, true);
    await M.frames(frames);
    inp.inject(a, false);
    await M.frames(1);
  },

  // ----------------------------------------------------------- story state

  /** the active main quest's progress entry, or null */
  mainQuest() {
    const r = this.g.rpg;
    return r.core.state.quests.active.find((q) => /^mq\d\d$/.test(q.id)) || null;
  },
  /**
   * Bring the main quest up to quest `id` at step `step`, finishing every
   * step before it through the game's own quest engine.
   */
  progress(id, step = 0) {
    const r = this.g.rpg;
    for (let i = 0; i < 300; i++) {
      const cur = this.mainQuest();
      if (cur && cur.id === id && cur.step >= step) break;
      if (!cur) break;
      r.dev.completeStep(cur.id);
    }
    const lv = { mq01: 1, mq02: 2, mq03: 3, mq04: 4, mq05: 5, mq06: 6, mq07: 7, mq08: 8, mq09: 10, mq10: 11 }[id] ?? 12;
    if (r.level < lv) r.dev.setLevel(lv);
    // the gear a player carries by then (the quest rewards hand it over in play)
    const kit = [[3, ['board_plank']], [5, ['fan_gale', 'xbow_bellows']], [7, ['fan_mossleaf', 'xbow_dock', 'board_swift']], [9, ['fan_storm', 'xbow_thunder', 'board_gale']]];
    for (const [l, ids] of kit) if (lv >= l) this.gear(ids);
    this.g.player.refreshGear();
    this.quiet();
    this.hideClutter();
  },
  /** level, gear and unlocks as a player holds them by `id` */
  gear(ids) { const r = this.g.rpg; for (const id of ids) { r.dev.give(id); r.equip(id); } },

  async afterSetup(item, view, M) {
    if (!item.keep) this.hideClutter();
    if (item.hud === false) this.trailer.hud(false);
  },

  // ============================================================== trailer
  trailer: {
    canvas() { return document.getElementById('gl'); },
    hud(on) {
      const h = document.getElementById('hud');
      if (h) h.style.visibility = on ? '' : 'hidden';
    },
    reset() {
      const A = window.MEDIA_ADAPTER, g = A.g;
      if (g) { g.rig.cineTarget = 0; A._fov = null; A.stick(null); }
      A._tells = false;
      A._look = null;
    },
    card: {
      title: 'SKY REACH', sub: 'Bring the wind home', end: 'The wind is a road', flash: false,
      // the game's own lettering (src/hud/windMark.ts, the title screen's and the splash's):
      // read from the built entry script, since the splash that showed it is gone by now
      async html() {
        try {
          const page = await (await fetch('/')).text();
          const src = (page.match(/<script[^>]+type="module"[^>]+src="([^"]+)"/) || [])[1];
          const js = src ? await (await fetch(src)).text() : '';
          const svg = (js.match(/<svg class="wind-name"[\s\S]*?<\/svg>/) || [])[0];
          if (svg) return `<h1 class="tc-mark" aria-label="Sky Reach">${svg}</h1>`;
        } catch (e) { /* fall back to type */ }
        return '<div class="tc-title">SKY REACH</div>';
      },
      css: ' .tcard .tc-mark{margin:0;width:min(52vw,1000px);animation:tc-in .6s cubic-bezier(.2,1.3,.4,1) both}'
        + ' .tcard .tc-mark svg{display:block;width:100%;height:auto;overflow:visible;filter:drop-shadow(0 4px 4px #311d2a88) drop-shadow(0 14px 22px #351828b0)}'
        + " .tcard .tc-sub{font:italic 500 clamp(18px,2.1vw,40px)/1.3 'Iowan Old Style','Palatino Linotype',Palatino,Georgia,serif;letter-spacing:.02em;text-transform:none;color:#fff6dd;text-shadow:0 1px 3px #261020,0 2px 14px #301429}"
        + ' .tcard .tc-end{font:600 clamp(11px,1vw,19px)/1.2 system-ui,sans-serif;letter-spacing:.5em;color:#ffe5b6;text-shadow:0 1px 3px #261020,0 0 14px #301429}'
        + ' .tcard{gap:1.6vh;background:radial-gradient(ellipse 46% 38% at 50% 50%,#2a142e66,#2a142e00 100%)}',
    },
    async cardScene(M, A) {
      A._look = { wind: 0.55, storm: false, beams: false };
      A.clear();
      A.place(-110, 20, Math.PI / 2);
      const t0 = window.__media.frame;
      M.cam({ pos: (f) => { const t = (f - t0) / 60; return [-160 + t * 1.6, 302 + t * 0.9, -40 + t * 1.4]; }, at: (f) => { const t = (f - t0) / 60; return [40, 296 - t * 0.6, 40]; }, fov: 50 });
      await M.secs(0.5);
    },
  },
};
