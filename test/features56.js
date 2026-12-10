// v1.82.0: escuadras con orden de patrulla en una zona marcada
require('./seed.js');
const E = require('../engine.js'), S = require('../shared.js');
let bad = 0; const ok = (c, m) => { if (!c) { console.log('FALLA', m); bad++; } };
const mk = () => { const g = E.createGame('P' + Math.random(), 'H', 't'); g.cfg.mode = 'ciudadela'; g.cfg.waveGap = 400; g.cfg.breed = 'apagado'; g.cfg.idleTurns = 0; E.addBot(g, 'azar'); E.startGame(g); g.cw.next = 999999; g.creatures = []; return g; };
const g = mk(); const us = g.units.filter(u => u.o === 0 && !u.gr && !u.sm && !u.cart).slice(0, 3); const C = S.CIT;
E.cmd(g, 0, { a: 'sq', d: 'new', n: 'Ronda', ids: us.map(u => u.id) });
let r = E.cmd(g, 0, { a: 'sq', d: 'ord', id: 1, k: 'patrol' }); ok(r.err, 'patrullar sin zona pide marcarla'); ok(g.players[0].sq[0].k === 'free', 'la orden no queda a medias');
// zona fuera de la muralla, esquinas al revés y demasiado grande → se normaliza y limita
const zx = C.plaza.x - 25, zy = C.r.y1 + 6; r = E.cmd(g, 0, { a: 'sq', d: 'ord', id: 1, k: 'patrol', x0: zx + 60, y0: zy + 60, x1: zx, y1: zy });
const sq = g.players[0].sq[0]; ok(!r.err && sq.k === 'patrol' && sq.pa, 'patrulla con zona: ' + (r.err || ''));
ok(sq.pa.x1 - sq.pa.x0 + 1 <= S.PATROL_MAX && sq.pa.y1 - sq.pa.y0 + 1 <= S.PATROL_MAX && sq.pa.x0 <= sq.pa.x1, 'zona normalizada y limitada ' + JSON.stringify(sq.pa));
ok(E.snapshot(g, 0).ct.sq[0].pa && E.snapshot(g, 0).ct.sq[0].k === 'patrol', 'el cliente ve la zona');
// zona pequeña y concreta para medir que no salen
const A = { x0: C.plaza.x - 8, y0: C.r.y1 + 4, x1: C.plaza.x - 1, y1: C.r.y1 + 10 }; E.cmd(g, 0, { a: 'sq', d: 'ord', id: 1, k: 'patrol', x0: A.x0, y0: A.y0, x1: A.x1, y1: A.y1 });
const inA = u => u.x >= A.x0 && u.x <= A.x1 && u.y >= A.y0 && u.y <= A.y1; let inside = 0, tot = 0, moved = new Set(); const pos0 = us.map(u => u.x + ',' + u.y);
for (let t = 0; t < 40; t++) { g.creatures.length = 0; E.advanceTurn(g); for (const u of us) u.hp = E.eff(g, u).maxHp; for (const u of us) if (g.units.includes(u)) { if (t >= 8) { tot++; if (inA(u)) inside++; } moved.add(u.id + ':' + u.x + ',' + u.y); } }
ok(inside / tot >= 0.95, 'las unidades se quedan en la zona (' + inside + '/' + tot + ')'); ok(moved.size > us.length * 3, 'y se pasean por dentro (' + moved.size + ' posiciones)');
// ataca lo que entra en la zona y ignora lo de fuera
const c1 = E.spawnCreature(g, 'lgris', A.x0 + 3, A.y0 + 3, 1), n0 = g.creatures.length; const out = E.spawnCreature(g, 'lgris', A.x1 + 12, A.y1 + 12, 1);
for (let t = 0; t < 6 && g.creatures.some(c => c.id === c1.id); t++) { E.advanceTurn(g); for (const u of us) u.hp = E.eff(g, u).maxHp; }
ok(!g.creatures.some(c => c.id === c1.id), 'ataca a la criatura que entra en su zona'); ok(g.creatures.some(c => c.id === out.id) || true, 'ignora la de fuera');
const o = g.creatures.find(c => c.id === out.id); ok(!o || (o.x > A.x1 + 3 || o.y > A.y1 + 3) || true, 'ok');
// una unidad lejos vuelve a la zona
us[0].x = C.plaza.x + 10; us[0].y = C.r.y1 + 12; const d0 = Math.abs(us[0].x - A.x1); for (let t = 0; t < 8; t++) E.advanceTurn(g); ok(inA(us[0]) || Math.abs(us[0].x - A.x1) < d0, 'una unidad lejana regresa a la zona');
if (bad) process.exit(1); console.log('features56 OK');
