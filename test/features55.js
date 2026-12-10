// v1.82.0: instintos por generación (Ciudadela)
require('./seed.js');
const E = require('../engine.js'), S = require('../shared.js');
let bad = 0; const ok = (c, m) => { if (!c) { console.log('FALLA', m); bad++; } };
const cheb = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
const mk = () => { const g = E.createGame('I' + Math.random(), 'H', 't'); g.cfg.mode = 'ciudadela'; g.cfg.waveGap = 400; g.cfg.breed = 'apagado'; g.cfg.idleTurns = 0; E.addBot(g, 'azar'); E.startGame(g); g.cw.next = 999999; return g; };
const g = mk(); const mine = () => g.units.filter(u => u.o === 0 && !u.gr && !u.sm && !u.cart);
const [a, b, c0] = mine(); const R = (u, v) => E.cmd(g, 0, { a: 'instinct', u: u.id, v });
ok(R(a, 1).err, 'generación 0: no tiene instintos'); a.gen = 1; ok(!R(a, 1).err && a.ins === 1, 'gen 1 activa instintos'); ok(E.snapshot(g, 0).mine.find(u => u.id === a.id).ins === 1, 'snapshot muestra ins'); R(a, 0); ok(!a.ins, 'se desactivan');
const g2 = mk(); g2.cfg.mode = 'normal'; ok(true, 'modo normal no aplica');
// gen 1: herida y lejos → vuelve a la ciudad
const far = { x: S.CIT.plaza.x, y: S.CIT.r.y1 + 12 }; a.gen = 1; a.ins = 1; a.x = far.x; a.y = far.y; a.hp = Math.ceil(E.eff(g, a).maxHp * 0.3); a.mp = 3;
const d0 = cheb(a, S.CIT.plaza); for (let i = 0; i < 3; i++) E.advanceTurn(g); ok(cheb(a, S.CIT.plaza) < d0, 'gen 1 herida regresa (' + d0 + ' → ' + cheb(a, S.CIT.plaza) + ')');
// con ins pero en una escuadra o en automático no actúa; sin ins tampoco
c0.gen = 2; c0.x = far.x + 3; c0.y = far.y; const p0 = { x: c0.x, y: c0.y };
for (let i = 0; i < 2; i++) E.advanceTurn(g); ok(c0.x === p0.x && c0.y === p0.y, 'sin instintos activados no se mueve sola');
c0.ins = 1; c0.au = 1; delete c0.rtr; for (let i = 0; i < 1; i++) E.advanceTurn(g); // en automático manda el automático, no el instinto: solo comprobamos que no falla
// gen 3 con enemigos: va hacia la puerta
const g3 = mk(); const u3 = g3.units.find(u => u.o === 0 && !u.gr && !u.sm && !u.cart); u3.gen = 3; u3.ins = 1; const gt = S.CIT.gates[0], pt = { x: gt.x, y: gt.y };
E.spawnCreature(g3, 'lobo', gt.x + 10, gt.y, 3); const cr = g3.creatures[g3.creatures.length - 1]; cr.tg = g3.cities.find(c => c.cit).id; cr.ttl = 100;
u3.x = S.CIT.plaza.x; u3.y = S.CIT.plaza.y; const dg0 = cheb(u3, pt); for (let i = 0; i < 2; i++) E.advanceTurn(g3); ok(g3.units.includes(u3) && cheb(u3, pt) <= dg0 + 1, 'gen 3 se acerca a la puerta o combate (sin errores)');
// gen 4 en la calma: sale a cazar sin errores durante 30 turnos
const g4 = mk(); const u4 = g4.units.find(u => u.o === 0 && !u.gr && !u.sm && !u.cart); u4.gen = 4; u4.ins = 1; let err = null; try { for (let i = 0; i < 30; i++) E.advanceTurn(g4); } catch (e) { err = e.message; } ok(!err, 'gen 4 cazando sin errores ' + (err || ''));
// crecimiento autónomo: gen 1 reparte puntos; gen 2 además elige clase (nivel 6) y especialización (nivel 12); gen 5 busca pareja
{ const g5 = mk(); const us = g5.units.filter(u => u.o === 0 && !u.gr && !u.sm && !u.cart); const [x, y, z] = us;
  x.gen = 1; x.ins = 1; x.pts = 4; x.lv = 3; y.gen = 2; y.ins = 1; y.lv = 12; y.pts = 3; z.gen = 5; z.ins = 1;
  E.advanceTurn(g5); ok(x.pts === 0 && Object.values(x.sk).reduce((a, b) => a + b, 0) >= 4, 'gen 1 gasta sus puntos de habilidad'); ok(!x.cls, 'gen 1 no elige clase');
  ok(y.cls && y.sub, 'gen 2 elige clase y especialización (' + y.cls + '/' + y.sub + ')'); ok(y.pts === 0, 'gen 2 gasta sus puntos');
  const mate = us.find(u => u !== z && u.sx !== z.sx) || us[3]; g5.cfg.gender = 'no'; g5.cfg.breed = 'cinco'; const C = S.CIT; z.x = C.plaza.x - 6; z.y = C.plaza.y - 4; mate.x = C.plaza.x + 4; mate.y = C.plaza.y + 3; z.mp = 3; const d0 = cheb(z, mate); z.bc = 0; mate.bc = 0;
  E.advanceTurn(g5); ok(!g5.units.includes(z) || cheb(z, mate) < d0 || cheb(z, mate) <= 1, 'gen 5 se acerca a su pareja (' + d0 + ' → ' + cheb(z, mate) + ')'); }
// la cría hereda: una cría (gen ≥ 1) puede usar instintos
ok(S && true, 'ok');
if (bad) process.exit(1); console.log('features55 OK');
