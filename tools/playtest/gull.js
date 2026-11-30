window.G = function (id, dy, yaw) { var s = __dbg.game.sites.get(id).pos; __dbg.tp(s.x, s.y + (dy || 1), s.z, yaw || 0); };
// ship-local point (x right, y up from main deck, z forward) -> world
window.SL = function (x, y, zz) {
  var d = __dbg.game.sites.get('gull_deck').pos, r = __dbg.game.sites.get('gull_rigging').pos;
  var fx = r.x - d.x, fz = r.z - d.z, l = Math.hypot(fx, fz); fx /= l; fz /= l;
  var rx = fz, rz = -fx; var lz = zz - 8;
  return [d.x + rx * x + fx * lz, d.y + y, d.z + rz * x + fz * lz];
};
window.SF = function (a, b) { var p = SL(a[0], a[1], a[2]), q = SL(b[0], b[1], b[2]); __dbg.fly(p[0], p[1], p[2], q[0], q[1], q[2]); };
