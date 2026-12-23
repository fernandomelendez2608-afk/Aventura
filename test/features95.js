// v3.4.0 — Reputación con los reinos: romper la paz y tomar ciudades la bajan; odiado, el reino rechaza la paz
require('./seed.js');
const E = require('../engine.js');
let bad = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) bad++; };
const turn = g => { for (const p of g.players) if (!p.bot) p.ready = true; E.advanceTurn(g); };
const g = E.createGame('RP1', 'Ana', 'tok'); g.cfg.mode = 'mundo'; g.cfg.hostStart = 'solo'; E.startGame(g);
const me = g.players[0], king = g.players.find(p => p.ruler !== undefined && p.ruler !== null);
ok(!!king && E.pactOf(g, 0, king.id) === 'paz', 'empiezas en paz con los reinos');
const k = king.ruler, rep = () => (me.rep || {})[k] || 0;
let r = E.cmd(g, 0, { a: 'dip', to: king.id, d: 'break' });
ok(!r.err && rep() === -8, 'romper la paz con un reino baja la reputación en 8 (' + rep() + ')');
ok(E.snapshot(g, 0).mis.rep.some(x => x.st === k && x.v === -8), 'el valor negativo se ve en la lista de reputación');
turn(g); turn(g); turn(g); ok(!E.pactOf(g, 0, king.id), 'tras dos turnos hay guerra');
// con -8 aún te aceptan la paz; con -12 no
me.rep[k] = -8; r = E.cmd(g, 0, { a: 'dip', to: king.id, d: 'offer', k: 'paz' }); for (let i = 0; i < 3 && !E.pactOf(g, 0, king.id); i++) turn(g);
ok(E.pactOf(g, 0, king.id) === 'paz', 'con -8 el reino acepta la paz');
E.cmd(g, 0, { a: 'dip', to: king.id, d: 'break' }); for (let i = 0; i < 4; i++) turn(g); me.rep[k] = -12;
E.cmd(g, 0, { a: 'dip', to: king.id, d: 'offer', k: 'paz' }); for (let i = 0; i < 3; i++) turn(g);
ok(!E.pactOf(g, 0, king.id), 'con -12 el reino rechaza la paz');
me.rep[k] = 3; E.cmd(g, 0, { a: 'dip', to: king.id, d: 'offer', k: 'paz' }); for (let i = 0; i < 3 && !E.pactOf(g, 0, king.id); i++) turn(g);
ok(E.pactOf(g, 0, king.id) === 'paz', 'con buena reputación la paz vuelve');
// el suelo de la reputación
me.rep[k] = -19; E.cmd(g, 0, { a: 'dip', to: king.id, d: 'break' }); ok(me.rep[k] === -20, 'la reputación no baja de -20');
// tomar una ciudad de un reino
{ const kc = g.cities.find(c => c.owner !== null && c.owner !== 0 && g.players[c.owner].ruler !== undefined && g.players[c.owner].ruler !== null), u = g.units.find(x => x.o === 0), k = g.players[kc.owner].ruler; me.rep[k] = 0; E.capture(g, u, kc); ok(kc.owner === 0 && me.rep[k] === -5, 'tomar una ciudad de un reino baja la reputación en 5 (' + me.rep[k] + ')');
  const free = g.cities.find(c => c.owner === null) || { id: -1, x: 0, y: 0, owner: null, lt: 1, st: { m: {}, it: [] } }, r0 = me.rep[k]; try { E.capture(g, u, free); } catch (e) { } ok(me.rep[k] === r0, 'tomar una ciudad neutral no cambia la reputación'); }
console.log(bad ? '\nFALLOS: ' + bad : '\nTodo bien'); process.exit(bad ? 1 : 0);
