// v2.1.1 — Civilización: constructor automático (primero mejora, luego carreteras entre ciudades)
require('./seed.js');
const fs = require('fs'), E = require('../engine.js'), S = require('../shared.js');
let bad = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) bad++; };
const turn = g => { if (!g.players[0].bot) { g.players[0].auto = false; g.players[0].idle = 0; } for (const p of g.players) p.ready = true; E.advanceTurn(g); };
const g = E.createGame('AB1', 'Ana', 'tok'); g.cfg.mode = 'civ'; E.addBot(g, ''); E.startGame(g); g.cfg.sim = true; g.cfg.idleTurns = 0;
const p = g.players[0], cv = p.civ, c1 = g.cities.find(c => c.owner === 0), b = g.units.find(u => u.o === 0 && u.bld);
cv.t = { herramientas: 1 }; cv.fx = E.civCalc(cv.t, cv.cl, p.nat); for (const c of g.cities) c.pop = 8; cv.food = 9999;
let r = E.cmd(g, 0, { a: 'cauto', u: b.id, v: 1 }); ok(!r.err && b.auto === 1 && E.snapshot(g, 0).mine.find(u => u.id === b.id).bld.au === 1, 'el botón activa el modo automático');
r = E.cmd(g, 0, { a: 'cauto', u: g.units.find(u => u.o === 0 && !u.bld).id, v: 1 }); ok(!!r.err, 'solo los constructores se pueden automatizar');
// 1) puntos de interés primero
c1.st.m = { cuero: 999, hueso: 999, hierro: 999 }; c1.cul = 80; g._trk = null;
const q = g.pois.find(x => !S.CIV.res[x.r].wd && !S.CIV.res[x.r].m) || g.pois[0]; q.x = c1.x + 3; q.y = c1.y; g.map.t = g.map.t.substring(0, q.y * g.map.w + q.x) + 'g' + g.map.t.substring(q.y * g.map.w + q.x + 1); q.imp = 0; q.o = null;
for (const o of g.pois) if (o !== q) o.imp = 1;
for (let i = 0; i < 4 && !q.imp; i++) turn(g);
ok(q.imp === 1, 'primero va a mejorar el punto de interés de su territorio (' + q.r + ')');
// 2) carreteras entre ciudades
const c2 = JSON.parse(JSON.stringify(c1)); c2.id = 9101; c2.cap = false; c2.x = c1.x; c2.y = c1.y + 7; c2.b = {}; c2.name = 'Segunda'; c2.cul = 80; g.cities.push(c2);
g.map.t = g.map.t.split('').map((ch, i) => { const x = i % g.map.w, y = (i - x) / g.map.w; return (x >= c1.x - 3 && x <= c1.x + 3 && y >= c1.y && y <= c2.y) ? 'g' : ch; }).join(''); g._trk = null; g.rd = {};
for (const c of g.cities) if (c.owner === 0) c.st.m = { cuero: 999, hueso: 999, hierro: 999 };
const inBox = () => Object.keys(g.rd).filter(k => { const x = k % g.map.w, y = (k - x) / g.map.w; return Math.abs(x - c1.x) <= 4 && y >= c1.y - 1 && y <= c2.y + 1; }); const n0 = inBox().length; for (let i = 0; i < 14; i++) { for (const c of g.cities) if (c.owner === 0) c.st.m = { cuero: 999, hueso: 999, hierro: 999 }; turn(g); }
const n1 = inBox().length; ok(n1 >= 4, 'después traza carreteras (' + n0 + ' → ' + n1 + ' tramos)');
ok(inBox().every(k => { const x = k % g.map.w, y = (k - x) / g.map.w; return y > c1.y - 1 && y < c2.y + 1; }) && inBox().some(k => Math.floor(k / g.map.w) > c1.y + 2) && inBox().some(k => Math.floor(k / g.map.w) < c2.y - 2), 'las carreteras unen las dos ciudades de punta a punta');
// no gasta si no hay material
for (const c of g.cities) if (c.owner === 0) c.st.m = { cuero: 0, hueso: 0, hierro: 0 }; const n2 = inBox().length; turn(g); ok(inBox().length === n2, 'sin material espera en vez de fallar');
// manual: no actúa solo
b.auto = 0; for (const c of g.cities) if (c.owner === 0) c.st.m = { cuero: 999, hueso: 999, hierro: 999 }; const n3 = inBox().length; for (let i = 0; i < 3; i++) turn(g); ok(inBox().length === n3, 'en manual no construye por su cuenta');
const g2 = E.deserialize(E.serialize(g)); b.auto = 1; ok(E.deserialize(E.serialize(g)).units.find(u => u.id === b.id).auto === 1, 'se guarda y se recarga');
const h = fs.readFileSync(__dirname + '/../public/index.html', 'utf8'); ok(/Automatizar constructor/.test(h) && /a: 'cauto'/.test(h), 'el cliente tiene el botón');
if (bad) { console.log(bad + ' pruebas fallaron'); process.exit(1); } console.log('\nTodo bien');
