// Assisted route diagnostics. Reads the live marker and injects game controls.
window.BOT = function (opts) {
  opts = opts || {};
  if (window.__bot) clearInterval(window.__bot);
  var tick = 0, stuckT = 0, lastP = null, V = null, crossing = null;
  window.BLOG = window.BLOG || [];
  var say = function (m) { var s = __dbg.stats(); window.BLOG.push([Math.round(performance.now() / 1000), m, s.pos.map(Math.round).join(','), 'L' + s.level, s.hp]); };
  var lastLevel = 0, lastMode = '', lastStep = '', lastMode2 = 'foot';
  window.__bot = setInterval(function () {
    tick++;
    var t = document.querySelector('.tt .tt-btn.gold');
    if (t && t.offsetParent && !window.__began) { window.__began = 1; t.click(); return; }
    if (!window.__dbg || !__dbg.game) return;
    var g = __dbg.game, p = g.player, d = g.director, pos = p.pos;
    var canBoard = window.BOARD ?? g.rpg.unlocked('board');
    V = V || pos.constructor;
    if (p.grounded && p.mode === 'foot') { window.__lg = [pos.x, pos.y, pos.z, tick]; window.__fellLogged = 0; }
    else if (window.__lg && !p.launched && !p.inFlow && pos.y < window.__lg[1] - 6 && !window.__fellLogged) { window.__fellLogged = 1; say('DROPPED from ' + window.__lg.slice(0, 3).map(Math.round).join(',') + ' hurt ' + (tick - (window.__hurtT || -999)) + ' ticks before; doing ' + (window.__doing || '?')); }
    if (window.__hp !== undefined && g.rpg.hp < window.__hp - 0.5) window.__hurtT = tick;
    window.__hp = g.rpg.hp;
    if (g.rpg.level !== lastLevel) { if (lastLevel) say('level ' + g.rpg.level); lastLevel = g.rpg.level; }
    if (p.mode !== lastMode) { if (p.mode === 'dead') say('DIED'); lastMode = p.mode; }
    var tr = document.querySelector('.tracker'); var st = tr ? tr.textContent.slice(0, 60) : '';
    if (st !== lastStep) { say('step: ' + st); lastStep = st; }
    // conversation
    var dlg = document.querySelector('#hud .dialog');
    if (dlg && !dlg.classList.contains('hidden')) {
      __dbg.move(0, 0);
      if (tick % 3 === 0) {
        var cs = dlg.querySelectorAll('.choice');
        var patch = g.rpg.dialog.current?.choices.findIndex(function (c) { return c.id.startsWith('patch:'); }) ?? -1;
        if (cs.length) (cs[patch] ?? cs[cs.length - 1]).click();
        else dlg.click();
      }
      return;
    }
    if (p.mode === 'dead' || p.frozen) { __dbg.move(0, 0); return; }
    if (g.rpg.hp < g.rpg.maxHp * 0.4 && tick % 30 === 0) __dbg.press('use');
    // fight what is close
    var best = null, bd = opts.fight === undefined ? 16 : opts.fight;
    g.combat.enemies.forEach(function (e) { if (e.dead || e.hp <= 0 || !e.alive) return; var dd = Math.hypot(e.pos.x - pos.x, e.pos.z - pos.z); if ((e.flying || (e.def && e.def.flying)) && dd > 3.5) return; if (dd < bd && Math.abs(e.pos.y - pos.y) < (p.platform ? 3 : 6)) { bd = dd; best = e; } });
    var zeph = null; g.combat.enemies.forEach(function (e) { if (e.alive && e.boss && e.boss.locks && !e.boss.freed && (e.boss.locks[0] + e.boss.locks[1] + e.boss.locks[2]) > 0 && Math.hypot(e.pos.x - pos.x, e.pos.z - pos.z) < 30) zeph = e; }); if (zeph) best = null;
    var SAFE = function (yy) { var ph0 = g.zone.h.physics, D = new V(0, -1, 0);
      var a1 = new V(pos.x + Math.sin(yy) * 1.2, pos.y + 2.2, pos.z + Math.cos(yy) * 1.2), a2 = new V(pos.x + Math.sin(yy) * 2.4, pos.y + 2.6, pos.z + Math.cos(yy) * 2.4);
      return ph0.cast(a1, D, 3.8, 1 | 2) >= 0 && ph0.cast(a2, D, 5.8, 1 | 2) >= 0; };
    var w = d.waypoint;
    if (p.launched) { if (window.VIA && window.VIA.length) { window.VIA = []; say('gust ride'); } __dbg.move(0, 0); return; }
    if (p.inFlow && window.VIA && window.VIA.length) { window.VIA = []; say('in the wind'); }
    var via = window.VIA && window.VIA.length ? window.VIA[0] : null;
    if (via) { if (Math.hypot(via[0] - pos.x, via[1] - pos.z) < 1.3) { window.VIA.shift(); say('via reached, ' + window.VIA.length + ' left'); return; } w = { pos: { x: via[0], z: via[1] }, label: 'via' }; }
    var wd = w ? Math.hypot(w.pos.x - pos.x, w.pos.z - pos.z) : 1e9;
    var wl = w ? (w.kind ? w.kind + ': ' : '') + w.label + (w.onWay ? ' (on it)' : '') : 'none'; if (wl !== window.__wl) { window.__wl = wl; say('marker: ' + wl + ' ' + Math.round(wd) + 'm'); }
    if (best && w && w.onWay && bd > 3) best = null;
    if (best && w && /^Return to/.test(w.label) && !best.engaged) best = null;
    if (best && bd > 9 && !(w && !w.kind && wd < 25)) best = null;
    if (best && p.mode === 'foot' && !via) {
      // a careful player does not chase a goat over the edge
      var fy = Math.atan2(best.pos.x - pos.x, best.pos.z - pos.z);
      var fa = new V(pos.x + Math.sin(fy) * 1.6, pos.y + 1.2, pos.z + Math.cos(fy) * 1.6);
      var safe = SAFE(fy);
      if (!safe) { __dbg.cam(fy * 180 / Math.PI, -10); __dbg.move(0, 0); if (bd < 3.2 && tick % 4 === 0) __dbg.press('attack', 60); return; }
      window.__doing = 'fight ' + best.name;
      __dbg.cam(Math.atan2(best.pos.x - pos.x, best.pos.z - pos.z) * 180 / Math.PI, -10);
      __dbg.move(0, bd > 2.2 ? 1 : 0);
      if (bd < 3.2 && tick % 4 === 0) __dbg.press('attack', 60);
      if (bd < 5 && tick % 41 === 0) __dbg.press('skill', 60);
      if (bd < 4 && tick % 53 === 0) __dbg.press('dodge', 60);
      return;
    }
    // what flies out of reach is shot: ranged weapon, first person, thumb on the target
    var hasR = (function () { try { var st = g.rpg.state || g.rpg; return !!(st.equipped && st.equipped.ranged); } catch (e) { return true; } })(); window.__hasR = hasR;
    var fl = null, fd = 30; if (!best && hasR && p.mode === 'foot') g.combat.enemies.forEach(function (e) { if (!e.alive || e.hp <= 0) return; var dy = e.pos.y - pos.y; if (dy < 4 && !(e.flying || (e.def && e.def.flying))) return; if (!(e.engaged || (w && w.hold && wd < 30))) return; var dd = Math.hypot(e.pos.x - pos.x, dy, e.pos.z - pos.z); if (dd < fd) { fd = dd; fl = e; } });
    if (zeph && hasR && p.mode === 'foot') fl = zeph;
    window.__fl = fl;
    if (fl) {
      window.__doing = 'shoot ' + fl.name;
      if (!p.firstPerson) { __dbg.move(0, 0); if (tick % 15 === 0) { __dbg.press('swap'); say('swap to ranged for ' + fl.name); } return; }
      var ey = g.rig.position, ap = g.combat.aimPoint ? g.combat.aimPoint(fl, ey, new V()) : new V(fl.pos.x, fl.pos.y + 0.4, fl.pos.z);
      __dbg.cam(Math.atan2(ap.x - ey.x, ap.z - ey.z) * 180 / Math.PI, (window.PSIGN || 1) * Math.atan2(ap.y - ey.y, Math.hypot(ap.x - ey.x, ap.z - ey.z)) * 180 / Math.PI);
      __dbg.move((Math.floor(tick / 14) % 2 ? 1 : -1) * (wd < 7 ? 1 : 0), 0);
      if (tick % 5 === 0) __dbg.press('attack', 60);
      if (tick % 47 === 0) __dbg.press('skill', 60);
      return;
    }
    if (w && w.kind === 'glide' && !w.onWay && p.platform && p.mode === 'foot' && !best && g.sites.get('gull_off_port') && wd < 30 && Math.abs(w.pos.y - pos.y) < 2.2) {
      // the jump stage: up its gangway from the deck, then out along it (what a player sees and does)
      var gd = g.sites.get('gull_deck').pos, gr = g.sites.get('gull_rigging').pos, gl = Math.hypot(gr.x - gd.x, gr.z - gd.z), gfx = (gr.x - gd.x) / gl, gfz = (gr.z - gd.z) / gl;
      var lx = gfz * (pos.x - gd.x) - gfx * (pos.z - gd.z), lz = 8 + gfx * (pos.x - gd.x) + gfz * (pos.z - gd.z), wx = gfz * (w.pos.x - gd.x) - gfx * (w.pos.z - gd.z), sd = wx < 0 ? -1 : 1;
      var tl = null; if (pos.y < w.pos.y - 0.25 && lz < 9.6) tl = (Math.abs(lx - sd * 8.1) > 0.7 || lz > 8.3) && lz > 6.9 && Math.abs(lx - sd * 8.1) > 0.7 ? [sd * 5.6, 5.4] : (Math.abs(lx - sd * 8.1) > 0.7 ? [sd * 8.1, 6.2] : [sd * 8.1, 11.1]); else if (Math.abs(lx) < 9.3) tl = [sd * 10.5, 11.17];
      if (tl) { var tx = gd.x + gfz * tl[0] + gfx * (tl[1] - 8), tz = gd.z - gfx * tl[0] + gfz * (tl[1] - 8); __dbg.cam(Math.atan2(tx - pos.x, tz - pos.z) * 180 / Math.PI, -8); __dbg.move(0, 1); window.__doing = 'to the jump stage'; return; }
    }
    if (w && w.kind === 'glide' && !w.onWay && p.platform && p.mode === 'foot' && wd < 3.5 && !best) {
      var oa = g.sites.get('gull_off_port'), ob = g.sites.get('gull_off_starboard');
      if (oa && ob) { var mx = (oa.pos.x + ob.pos.x) / 2, mz = (oa.pos.z + ob.pos.z) / 2; __dbg.cam(Math.atan2(w.pos.x - mx, w.pos.z - mz) * 180 / Math.PI, -8); __dbg.move(0, 1);
        if (tick % 14 === 0) { __dbg.press('jump', 220); say('over the rail'); } window.__doing = 'leave the ship'; return; }
    }
    if (w && p.mode === 'dive' && canBoard && tick - (window.__lastBoard || -99) > 30 && Math.hypot(w.target.x - pos.x, w.target.z - pos.z) > 25) { window.__lastBoard = tick; __dbg.press('board'); say('board in the air'); }
    if (d.prompt && tick % 8 === 0 && tick - (window.__lastUse || -99) > 40 && (wd < 5 || d.prompt.kind === 'shrine')) { window.__lastUse = tick; __dbg.move(0, 0); __dbg.press('interact'); return; }
    if (p.mode === 'foot' && tick - (window.__lastBoard || -99) > 40 && (st.indexOf('Mount your board') >= 0 || (canBoard && !best && !zeph && !g.rpg.inCombat && !p.platform && w && ((w.kind === 'glow' || w.kind === 'river' || w.kind === 'updraft') && wd < 12 || /^(Ride|Catch|Fly)/.test(w.label))))) { window.__lastBoard = tick; __dbg.press('board'); say('mount'); }
    if (p.mode !== lastMode2) { say('mode ' + p.mode); lastMode2 = p.mode; }
    if (p.mode === 'board' && !via && w && tick - (window.__lastBoard || -99) > 40 && (wd < 6 && Math.abs((w.pos.y || pos.y) - pos.y) < 4 && !w.kind && !/^(Ride|Catch|Fly)/.test(w.label))) { window.__lastBoard = tick; __dbg.press('board'); say('dismount'); }
    if (p.mode === 'board' && !via && w && (!w.kind || /^Land on/.test(w.label)) && wd < 5 && pos.y > w.pos.y + 4 && tick - (window.__lastBoard || -99) > 40) { window.__lastBoard = tick; __dbg.press('board'); say('drop onto the marker'); }
    if (p.mode === 'board' && p.platform && !p.inFlow && !(w && w.onWay) && tick - (window.__lastBoard || -99) > 40) { window.__lastBoard = tick; __dbg.press('board'); say('step off the board on a deck'); }
    if (!w) { __dbg.move(0, 0); return; }
    if (w && /^Shoot practice kites/.test(w.label) && wd < 12 && !best) {
      __dbg.move(0, 0);
      if (!p.firstPerson) { if (tick % 15 === 0) { __dbg.press('swap'); say('swap to ranged'); } return; }
      var tg = null, td = 1e9, eye = g.rig.position; (g.zone.targets || []).forEach(function (t) { if (!t.alive) return; var q = t.pos || t.node.position; var dd = Math.hypot(q.x - eye.x, q.y - eye.y, q.z - eye.z); if (dd < td) { td = dd; tg = q; } });
      if (!tg) return;
      var hy = Math.atan2(tg.x - eye.x, tg.z - eye.z), hp = Math.atan2(tg.y - eye.y, Math.hypot(tg.x - eye.x, tg.z - eye.z));
      __dbg.cam(hy * 180 / Math.PI, (window.PSIGN || 1) * hp * 180 / Math.PI);
      if (tick % 6 === 0) __dbg.press('attack', 60);
      window.__doing = 'shoot kites'; return;
    }
    if (p.firstPerson && !best && tick % 15 === 0 && !(w && /^Shoot/.test(w.label))) { __dbg.press('swap'); }
    var tw = w.target || w.pos, twd = Math.hypot(tw.x - pos.x, tw.z - pos.z);
    if (p.inFlow && p.mode === 'board' && w.kind && w.onWay && twd < 14 && pos.y > tw.y + 6 && tick - (window.__lastBoard || -99) > 40) { window.__lastBoard = tick; __dbg.press('board'); say('drop from the wind onto the marker ' + Math.round(pos.y - tw.y) + 'm below'); return; }
    if (p.mode === 'dive' && w) { __dbg.cam(Math.atan2(tw.x - pos.x, tw.z - pos.z) * 180 / Math.PI, -30); __dbg.move(0, twd > 1.5 ? 1 : 0); window.__doing = 'dive at the marker'; return; }
    if (p.mode === 'board' && w.kind === 'river' && p.inFlow && p.inFlow === w.wayId) {
      __dbg.move(0, 0); window.__doing = 'coast in ' + p.inFlow; return;
    }
    if (p.inFlow && p.mode === 'board' && Math.hypot(p.vel.x, p.vel.z) > 6) { __dbg.cam(Math.atan2(p.vel.x, p.vel.z) * 180 / Math.PI, -8); __dbg.move(0, 1); window.__doing = 'ride the wind'; return; }
    // walk at the marker, but never off an edge
    var atWayEntry = !!w.kind && !w.onWay && wd < 3;
    var tgt = w.pos; if ((w.kind === 'rope' || w.kind === 'glow' || w.kind === 'glide') && atWayEntry && w.exit) { tgt = w.exit; wd = 99; }
    if (crossing !== w.wayId) crossing = null;
    if (w.kind === 'rope' && (atWayEntry || w.onWay)) crossing = w.wayId;
    if (crossing) {
      var bridge = g.zone.ways.ways.find(function (way) { return way.id === w.wayId; });
      if (bridge && w.exit) {
        var exit = w.exit, a = bridge.from.pos, b = bridge.to.pos;
        var entry = a.distanceToSquared(exit) < b.distanceToSquared(exit) ? b : a;
        var bx = exit.x - entry.x, bz = exit.z - entry.z, span = Math.hypot(bx, bz);
        if (span > 0.1) {
          var along = ((pos.x - entry.x) * bx + (pos.z - entry.z) * bz) / span;
          var ahead = Math.min(span + 2.5, Math.max(0, along) + 2.5) / span;
          tgt = { x: entry.x + bx * ahead, y: exit.y, z: entry.z + bz * ahead };
          wd = 99;
        }
      }
    }
    var yaw = Math.atan2(tgt.x - pos.x, tgt.z - pos.z);
    var ph = g.zone.h.physics, ok = true;
    if (p.mode === 'foot' && p.grounded && !via && !atWayEntry && !crossing) {
      var a = new V(pos.x + Math.sin(yaw) * 1.6, pos.y + 1.2, pos.z + Math.cos(yaw) * 1.6);
      ok = SAFE(yaw);
      // the marker is on a deck below: a ledge with something to land on under it is a way down, not a brink
      if (!ok && w.pos.y < pos.y - 2) { var dn = new V(pos.x + Math.sin(yaw) * 2.6, pos.y + 1.2, pos.z + Math.cos(yaw) * 2.6), dn2 = new V(pos.x + Math.sin(yaw) * 4.5, pos.y + 1.2, pos.z + Math.cos(yaw) * 4.5); if (ph.cast(dn, new V(0, -1, 0), 24, 1 | 2) >= 0 && ph.cast(dn2, new V(0, -1, 0), 24, 1 | 2) >= 0) { ok = true; if (!window.__hop || tick - window.__hop > 60) { window.__hop = tick; say('hop down toward the marker ' + Math.round(pos.y - w.pos.y) + 'm below'); } } }
    }
    if (wd < (w.kind || /^(Ride|Catch|Fly)/.test(w.label) ? 0.3 : 1.6)) { __dbg.move(0, 0); return; }
    __dbg.cam(yaw * 180 / Math.PI, -8);
    if (!ok) { window.__edgeN = (window.__edgeN || 0) + 1; if (!window.__edge && window.__edgeN % 120 === 1) { window.__edge = 1; say('EDGE toward ' + w.label + ' ' + Math.round(wd) + 'm'); }
      var sgn = (Math.floor(window.__edgeN / 60) % 2) ? -1 : 1, yy2 = yaw + sgn * 1.2;
      if (SAFE(yy2)) { __dbg.cam(yy2 * 180 / Math.PI, -8); __dbg.move(0, 1); } else __dbg.move(0, 0);
      return; }
    window.__edge = 0;
    if (window.__away > 0) { window.__away--; __dbg.cam(yaw * 180 / Math.PI + 150, -8); __dbg.move(0, 1); if (window.__away === 12) __dbg.press('jump', 200); return; }
    window.__doing = 'walk ' + w.label;
    if (window.__hopT > 0) { window.__hopT--; __dbg.move(0, 1); if (window.__hopT === 10) { __dbg.press('jump', 120); say('jump the rail'); } return; }
    if (window.__sideT > 0) { window.__sideT--; __dbg.move(window.__sideD, 0.15); return; }
    __dbg.move(0, 1);
    // stuck?
    if (tick % 25 === 0) {
      if (lastP && (p.platform ? Math.abs(wd - lastP[2]) < 0.4 : Math.hypot(pos.x - lastP[0], pos.z - lastP[1]) < 0.4)) { stuckT++; if (stuckT === 4) say('STUCK toward ' + w.label); if (stuckT >= 5 && p.mode === 'board' && stuckT % 5 === 0) { say('stuck on the board: turning away'); window.__away = 30; } window.__sideD = (window.__sideD || 1) * (stuckT % 3 === 0 ? -1 : 1); window.__sideT = 10 + stuckT * 6; if (stuckT % 2 === 0) __dbg.press('jump', 80); if (p.platform && stuckT % 3 === 1) window.__hopT = 14; } else stuckT = 0;
      lastP = [pos.x, pos.z, wd];
    }
  }, 80);
  return 1;
};
window.BSTOP = function () { clearInterval(window.__bot); window.__bot = 0; if (window.__dbg) __dbg.move(0, 0); return 1; };
window.BL = function () { var l = window.BLOG || []; window.BLOG = []; return JSON.stringify(l); };
1
