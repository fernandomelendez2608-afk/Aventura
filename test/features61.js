// v1.84.0 — Duelo en tiempo real (prototipo): lógica pura del héroe y las oleadas
const D = require('../public/duelo.js');
let bad = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) bad++; };
ok(D.plan(1).length >= 4 && D.plan(5).includes('jefe') && !D.plan(4).includes('jefe'), 'las oleadas crecen y cada 5 hay jefe');
// un jugador automático (se acerca, golpea, esquiva, usa el torbellino) debe poder jugar sin errores y progresar
function bot(s, seed) {
  const p = s.pl; let t = null, td = 1e9; for (const f of s.foes) { const d = D.dist(p, f); if (d < td) { td = d; t = f; } }
  const inp = { atk: true };
  if (t) { const dx = t.x - p.x, dy = t.y - p.y, d = Math.hypot(dx, dy) || 1; if (td > 1.2) { inp.mx = dx / d; inp.my = dy / d; } else if (td < 0.6) { inp.mx = -dx / d; inp.my = -dy / d; } }
  if (s.foes.filter(f => D.dist(p, f) < 2).length >= 3) inp.spin = true;
  if (td < 0.8 && p.hp < p.mhp * 0.5) inp.dash = true;
  return inp;
}
const s = D.create(7); let steps = 0, err = null, ups = 0;
try {
  while (!s.over && steps < 60 * 400) {
    if (s.phase === 'upgrade') { ok(s.opts && s.opts.length === 3, 'la mejora ofrece 3 opciones'); if (!D.pick(s, 0)) ok(false, 'pick falló'); ups++; if (ups > 1) { /* sin más comprobaciones */ } }
    D.step(s, bot(s), 1 / 60); steps++;
  }
} catch (e) { err = e; }
ok(!err, 'simulación sin errores' + (err ? ': ' + err.message : ''));
ok(s.wave >= 3 && s.kills >= 10, 'el jugador automático avanza (oleada ' + s.wave + ', ' + s.kills + ' bajas, ' + (s.over ? 'cae' : 'sigue') + ' a los ' + (steps / 60).toFixed(0) + ' s)');
ok(ups >= 2, 'se ofrecieron mejoras entre oleadas (' + ups + ')');
// quedarse quieto: los enemigos te matan y la partida termina
const q = D.create(3); for (let i = 0; i < 60 * 120 && !q.over; i++) D.step(q, {}, 1 / 60);
ok(q.over && q.phase === 'over', 'sin jugar, el héroe cae y termina la partida');
// esquiva da invulnerabilidad y se recarga; torbellino y ataque tienen enfriamiento
const r = D.create(1); D.step(r, { dash: true, mx: 1 }, 1 / 60); ok(r.pl.inv > 0 && r.pl.dashCd > 1, 'la esquiva da invulnerabilidad y se recarga');
D.step(r, { spin: true }, 1 / 60); ok(r.pl.spinCd > 5, 'el torbellino tiene enfriamiento');
// los límites de la arena se respetan
const w = D.create(2); for (let i = 0; i < 300; i++) D.step(w, { mx: 1, my: 1 }, 1 / 60); ok(w.pl.x <= D.W && w.pl.y <= D.H, 'el héroe no sale de la arena');
const v = D.create(5, true); for (let i = 0; i < 600; i++) D.step(v, { mx: -1, my: -1 }, 1 / 60); ok(v.W === 12 && v.H === 18 && v.pl.x >= 0 && v.pl.y >= 0, 'arena vertical para el móvil (12×18)');
process.exit(bad ? 1 : 0);
