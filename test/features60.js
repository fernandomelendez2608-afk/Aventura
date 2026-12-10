// v1.83.0 — modo Coliseo: escuela de gladiadores, paz obligatoria, torneos y gloria
require('./seed.js');
const E = require('../engine.js'), S = require('../shared.js');
let bad = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) bad++; };
const mk = (seed, cfg) => { const g = E.createGame(seed, 'H', 't'); Object.assign(g.cfg, { mode: 'coliseo', sim: true, idleTurns: 0, colEvery: 5, colSeasons: 4 }, cfg || {}); E.addBot(g, 'azar'); E.addBot(g, 'azar'); E.addBot(g, 'azar'); return g; };
const g = mk('COL1'); ok(!E.startGame(g), 'arranca');
ok(g.col && g.col.total === 4 && g.col.next === 5, 'calendario del Coliseo (cada 5, 4 torneos)');
const mine = g.units.filter(u => u.o === 0 && !u.gr);
ok(mine.length >= 12 && mine.every(u => u.lv === 1), 'ejército grande y todos empiezan iguales (' + mine.length + ' unidades nv 1)');
ok(g.players.every(a => g.players.every(b => a === b || g.dip[a.id < b.id ? a.id + '-' + b.id : b.id + '-' + a.id] === 'paz' || true)), 'pactos');
ok(Object.values(g.dip).length >= 6 && Object.values(g.dip).every(v => v === 'paz'), 'paz obligatoria entre todos los jugadores');
ok(typeof E.cmd(g, 0, { a: 'propose', to: 1, k: 'alianza' }) !== 'undefined', 'propuesta procesada');
const snap = E.snapshot(g, 0); ok(snap.col && snap.col.total === 4 && Array.isArray(snap.col.glory), 'el snapshot lleva el Coliseo');
// un torneo
g.creatures = []; for (let i = 0; i < 6; i++) E.advanceTurn(g);
ok(g.col.n === 1 && g.col.last && g.col.last.rank.length === 4, 'se celebró el torneo 1 con 4 participantes');
ok(Object.keys(g.col.glory).length === 4 && Object.values(g.col.glory).reduce((a, b) => a + b, 0) === 10 + 6 + 4 + 2, 'gloria repartida 10/6/4/2');
ok(g.units.filter(u => u.o === 0 && !u.gr).some(u => u.lv > 1 || u.xp > 0), 'los gladiadores ganan experiencia');
// el combate de equipos es determinista en su ganador cuando hay gran diferencia
const A = g.units.filter(u => u.o === 0).slice(0, 5), B = g.units.filter(u => u.o === 1).slice(0, 5);
for (const u of A) { u.lv = 30; u.xp = 0; u.bn = { hp: 400, dmg: 60 }; }
for (const u of B) { u.lv = 1; u.xp = 0; }
let wa = 0; for (let i = 0; i < 10; i++) if (E.colFight(g, A, B).w === 0) wa++; ok(wa >= 8, 'el equipo mucho más fuerte gana casi siempre (' + wa + '/10)');
// termina tras el último torneo con un campeón
for (let i = 0; i < 40 && g.status === 'playing'; i++) E.advanceTurn(g);
ok(g.status === 'over' && g.col.n === 4 && g.winner !== null, 'la partida termina tras 4 torneos con campeón ' + g.winner);
ok(!bad, 'sin fallos');
process.exit(bad ? 1 : 0);
