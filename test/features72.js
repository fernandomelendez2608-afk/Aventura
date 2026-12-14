// v1.92.0 — Civilización: constructores (mejoran los recursos para poder extraerlos y trazan carreteras)
require('./seed.js');
const E = require('../engine.js'), S = require('../shared.js');
let bad = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) bad++; };
const turn = g => { if (g.players[0] && !g.players[0].bot) { g.players[0].auto = false; g.players[0].idle = 0; } for (const p of g.players) p.ready = true; E.advanceTurn(g); };
const setT = (g, x, y, ch) => { const i = y * g.map.w + x; g.map.t = g.map.t.substring(0, i) + ch + g.map.t.substring(i + 1); };
const g = E.createGame('CB1', 'Ana', 'tok'); g.cfg.mode = 'civ'; E.addBot(g, 'granjero'); E.startGame(g); g.cfg.sim = true;
const me = g.cities.find(c => c.owner === 0);
ok(g.players.every(p => g.units.filter(u => u.o === p.id && u.bld).length === 1) && g.units.find(u => u.o === 0 && u.bld).bld.c === me.id, 'cada civilización empieza con un constructor (ligado a su capital), sin investigar nada');
ok(!g.players[0].civ.t.herramientas, 'y sin tener la tecnología: esa solo sirve para reclutar más'); me.st.m = { cuero: 60, hueso: 60, hierro: 20 }; me.cul = 100;
let sn = E.snapshot(g, 0); ok(sn.cities.find(c => c.id === me.id).rck.constructor && S.CIV.builder.max === 4, 'el cliente conoce el coste del constructor');
let r = E.cmd(g, 0, { a: 'recruit', c: me.id, k: 'constructor' }); ok(r.err && /Herramientas de piedra/.test(r.err), 'sin la tecnología no se recluta: ' + (r.err || 'SIN ERROR'));
ok(S.CIV.techs.herramientas.era === 0 && S.CIV.techs.herramientas.cost <= 50, 'la tecnología «Herramientas de piedra» es de la primera era');
g.players[0].civ.t = { herramientas: 1 };
r = E.cmd(g, 0, { a: 'recruit', c: me.id, k: 'constructor' }); ok(!r.err, 'con la tecnología se recluta un constructor: ' + (r.err || 'ok'));
const b = g.units.find(u => u.o === 0 && u.bld); ok(b && b.bld.c === me.id, 'el constructor existe y pertenece a la ciudad');
ok(g.units.filter(u => u.o === 0 && !u.bld && !u.col).length === 4 && E.snapshot(g, 0).maxUnits === 100, 'no cuenta para el límite de unidades');
for (let i = 0; i < 3; i++) E.cmd(g, 0, { a: 'recruit', c: me.id, k: 'constructor' });
r = E.cmd(g, 0, { a: 'recruit', c: me.id, k: 'constructor' }); ok(r.err && /Máximo 4 constructores/.test(r.err), 'máximo 4 constructores: ' + (r.err || ''));
// mejorar un recurso
const q = g.pois[0]; q.r = 'cuero'; q.x = me.x + 3; q.y = me.y; q.o = null; q.imp = 0; setT(g, q.x, q.y, 'g');
b.x = q.x; b.y = q.y; b.mp = 4; g._trk = null; turn(g); b.x = q.x; b.y = q.y; b.bt = -1;
ok(q.o === 0 && !q.imp, 'el recurso está en tu territorio pero sin mejorar');
me.st.m.cuero = 60; const c0 = me.st.m.cuero; for (let i = 0; i < 3; i++) turn(g); const dNo = me.st.m.cuero - c0; g.__dNo = dNo;
b.x = q.x; b.y = q.y; b.mp = 4; const cu = me.st.m.cuero, hu = me.st.m.hueso;
r = E.cmd(g, 0, { a: 'cbuild', u: b.id }); ok(!r.err && q.imp === 1, 'el constructor mejora el recurso: ' + (r.err || 'ok'));
ok(me.st.m.cuero === cu - S.CIV.impCost.cuero && me.st.m.hueso === hu - S.CIV.impCost.hueso, 'cuesta ' + JSON.stringify(S.CIV.impCost) + ' del almacén de la ciudad');
r = E.cmd(g, 0, { a: 'cbuild', u: b.id }); ok(r.err, 'una obra por turno: ' + (r.err || ''));
const c1 = me.st.m.cuero; for (let i = 0; i < 3; i++) turn(g); const dYes = me.st.m.cuero - c1; ok(dYes - g.__dNo >= 5, 'ya mejorado, el recurso suma +2 por turno (+' + dYes + ' vs +' + g.__dNo + ' en 3 turnos)');
ok(E.snapshot(g, 0).pois.find(x => x.id === q.id).imp === 1 && E.snapshot(g, 0).pois.find(x => x.id === q.id).ok === 1, 'el cliente ve la mejora');
// fuera del territorio no se construye
b.x = me.x + 12; b.y = me.y; setT(g, b.x, b.y, 'g'); b.bt = -1; r = E.cmd(g, 0, { a: 'cbuild', u: b.id }); ok(r.err && /territorio/.test(r.err), 'fuera de tu territorio no se construye: ' + (r.err || ''));
// carretera
b.x = me.x + 2; b.y = me.y + 2; setT(g, b.x, b.y, 'g'); b.bt = -1; delete (g.rd || {})[b.y * g.map.w + b.x];
r = E.cmd(g, 0, { a: 'cbuild', u: b.id }); ok(!r.err && g.rd[b.y * g.map.w + b.x] === 1, 'traza una carretera: ' + (r.err || 'ok'));
b.bt = -1; r = E.cmd(g, 0, { a: 'cbuild', u: b.id }); ok(r.err && /ya hay una carretera/.test(r.err), 'no se repite la carretera');
ok(Object.keys(E.snapshot(g, 0).roads || {}).length > 0 || (E.snapshot(g, 0).roads || []).length > 0, 'las carreteras llegan al cliente');
// mina: mejorada pero sin tecnología no produce
const m = g.pois[1]; m.r = 'hierro'; m.x = me.x; m.y = me.y + 3; m.o = null; m.imp = 1; setT(g, m.x, m.y, 'g'); g.players[0].civ.t = {}; me.st.m.hierro = 0; g._trk = null; turn(g); turn(g);
ok(m.o === 0 && (me.st.m.hierro || 0) < 3, 'la mina mejorada no rinde sin Metalurgia del bronce');
// una unidad que no es constructor no puede construir
const sold = g.units.find(u => u.o === 0 && !u.bld && !u.col); r = E.cmd(g, 0, { a: 'cbuild', u: sold.id }); ok(r.err, 'solo los constructores construyen');
// los bots usan constructores
const h = E.createGame('CB2', 'Ana', 'tok'); h.cfg.mode = 'civ'; h.cfg.sim = true; for (let i = 0; i < 3; i++) E.addBot(h, ''); E.startGame(h); for (let t = 0; t < 90; t++) turn(h);
const impd = h.pois.filter(q => q.imp && q.o !== null && q.o !== 0).length, blds = h.units.filter(u => u.bld && u.o !== 0).length;
ok(impd > 0 && blds > 0, 'los bots reclutan constructores y mejoran recursos (' + impd + ' mejorados, ' + blds + ' constructores)');
const h2 = E.deserialize(E.serialize(h)); ok(h2.pois.filter(q => q.imp).length === h.pois.filter(q => q.imp).length, 'las mejoras se guardan y recuperan');
console.log(bad ? '\n' + bad + ' pruebas fallaron' : '\nTodo bien'); process.exit(bad ? 1 : 0);
