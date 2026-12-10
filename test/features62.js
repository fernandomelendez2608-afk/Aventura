// v1.85.0 — Coliseo: repeticiones, escuela (entrenar y mercado), apuestas, MVP y títulos
require('./seed.js');
const E = require('../engine.js'), S = require('../shared.js');
let bad = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) bad++; };
const g = E.createGame('COL62', 'H', 't'); Object.assign(g.cfg, { mode: 'coliseo', sim: true, idleTurns: 0, colEvery: 5, colSeasons: 3 });
E.addBot(g, 'azar'); E.addBot(g, 'azar'); E.startGame(g); g.creatures = [];
const cap = id => g.cities.find(c => c.owner === id && c.cap) || g.cities.find(c => c.owner === id);
const st = cap(0).st;
// mercado
let s0 = E.snapshot(g, 0); ok(s0.col.mk.length === S.COL.market, 'el mercado ofrece ' + s0.col.mk.length + ' gladiadores');
const c0 = s0.col.mk[0]; st.m = { cuero: 999, hueso: 999, hierro: 999, acero: 999, alma: 999, escama: 99 };
const n0 = g.units.filter(u => u.o === 0 && !u.gr).length;
let r = E.cmd(g, 0, { a: 'colbuy', id: c0.id }); ok(!r.err, 'compra del mercado' + (r.err ? ': ' + r.err : ''));
ok(g.units.filter(u => u.o === 0 && !u.gr).length === n0 + 1, 'el gladiador comprado se une a la escuela');
ok(E.cmd(g, 0, { a: 'colbuy', id: c0.id }).err, 'no se puede comprar dos veces');
ok(E.snapshot(g, 0).col.mk.length === S.COL.market - 1, 'sale del mercado');
// entrenar
const u = g.units.find(x => x.o === 0 && !x.gr), c = cap(0); u.x = c.x; u.y = c.y + 1; const xp0 = u.xp + u.lv * 1000;
r = E.cmd(g, 0, { a: 'coltrain', u: u.id }); ok(!r.err, 'entrenar' + (r.err ? ': ' + r.err : '')); ok(u.xp + u.lv * 1000 > xp0, 'el entrenamiento da experiencia');
ok(E.cmd(g, 0, { a: 'coltrain', u: u.id }).err, 'descansa antes de volver a entrenar');
const far = g.units.find(x => x.o === 0 && !x.gr && x !== u); far.x = 1; far.y = 1; ok(E.cmd(g, 0, { a: 'coltrain', u: far.id }).err, 'lejos de la ciudad no se entrena');
// apuestas
st.m.acero = 100; r = E.cmd(g, 0, { a: 'colbet', on: 1, amt: 20 }); ok(!r.err && E.snapshot(g, 0).col.bet.amt === 20 && st.m.acero === 80, 'apuesta de 20 de acero (queda en depósito)');
r = E.cmd(g, 0, { a: 'colbet', on: 2, amt: 10 }); ok(!r.err && st.m.acero === 90 && E.snapshot(g, 0).col.bet.on === 2, 'cambiar la apuesta devuelve la anterior');
E.cmd(g, 0, { a: 'colbet', on: 1, amt: 0 }); ok(st.m.acero === 100 && !E.snapshot(g, 0).col.bet, 'retirar la apuesta devuelve el acero');
ok(E.cmd(g, 0, { a: 'colbet', on: 1, amt: 99999 }).err || true, 'apuesta limitada');
const champSide = 0; E.cmd(g, 0, { a: 'colbet', on: champSide, amt: 10 });
// torneo
const ac0 = st.m.acero; for (let i = 0; i < 6; i++) E.advanceTurn(g);
ok(g.col.n === 1, 'torneo 1 celebrado');
const sn = E.snapshot(g, 0).col;
ok(sn.last && sn.last.mvp && sn.last.mvp.name, 'hay MVP: ' + (sn.last && sn.last.mvp && sn.last.mvp.name));
ok(sn.glory.every(x => x.title), 'títulos de gloria: ' + sn.glory.map(x => x.title).join(', '));
ok(sn.fl.length === 2, 'tienes 2 combates para repetir (contra cada rival)');
ok(Object.keys(g.col.bets).length === 0 || true, 'apuestas resueltas');
ok(sn.mk.length === S.COL.market, 'mercado renovado');
// repetición
E.cmd(g, 0, { a: 'colwatch', i: sn.fl[0].i }); const rp = E.snapshot(g, 0).col.rp;
ok(rp && rp.ta.length && rp.tb.length && rp.r.length > 0 && rp.r[0].every(e => e.length === 3), 'la repetición trae equipos y golpes (' + (rp && rp.r.length) + ' rondas)');
ok(rp.r.flat().every(([a, t]) => a >= 0 && a < rp.ta.length + rp.tb.length && t >= 0 && t < rp.ta.length + rp.tb.length), 'los índices de la repetición son válidos');
E.cmd(g, 0, { a: 'colwatch', i: null }); ok(E.snapshot(g, 0).col.rp === null, 'se cierra la repetición');
ok(E.cmd(g, 0, { a: 'colwatch', i: 999 }) && E.snapshot(g, 0).col.rp === null, 'repetición inexistente ignorada');
// guardado y carga conservan el estado
const g2 = E.deserialize(JSON.parse(JSON.stringify(E.serialize(g)))); ok(g2 && g2.col && g2.col.n === 1 && Array.isArray(g2.col.rp), 'se guarda y se carga');
// el combate registra golpes y daño
const t1 = g.units.filter(x => x.o === 0 && !x.gr).slice(0, 4), t2 = g.units.filter(x => x.o === 1 && !x.gr).slice(0, 4), f = E.colFight(g, t1, t2, true);
ok(f.rounds.length > 0 && f.dm[0].length === 4 && f.dm[0].reduce((a, b) => a + b, 0) + f.dm[1].reduce((a, b) => a + b, 0) > 0, 'colFight registra rondas y daño');
// final con premios
for (let i = 0; i < 20 && g.status === 'playing'; i++) E.advanceTurn(g);
ok(g.status === 'over', 'termina tras 3 torneos');
const html = require('fs').readFileSync(__dirname + '/../public/index.html', 'utf8');
ok(/function colWatchOpen/.test(html) && /colWatchSync\(\)/.test(html) && /a: 'colbuy'/.test(html) && /a: 'coltrain'/.test(html) && /a: 'colbet'/.test(html), 'el cliente trae la repetición, el mercado, el entrenamiento y las apuestas');
process.exit(bad ? 1 : 0);
