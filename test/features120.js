// v3.27.0: eventos del mundo de Tierras Rotas
'use strict';
const assert = require('assert'), T = require('../public/tierras.js');
const w = T.create(7, null), f = T.join(w, 1, 'Ana', require('../public/coliseo.js').newBuild('guardian', 'espada'), null, { key: 'k' });
const none = {}; const run = (sec) => { for (let i = 0; i < sec * 30; i++) T.step(w, none, 1 / 30); };
assert(!w.wev, 'sin evento al empezar');
// invasión: aparecen 10 criaturas marcadas cerca del pueblo
const before = w.s.F.length; assert(T.startEvent(w, 'invasion')); assert.strictEqual(w.s.F.filter(e => e.raid).length, 10); assert(w.news.some(n => /Invasión/.test(n)));
assert(T.wevOn(w, 'invasion') && !T.wevOn(w, 'luna'));
// lluvia: la sed no baja
w.wev = null; T.startEvent(w, 'lluvia'); f.sv.s = 80; f.x = T.CX; f.y = T.CY; run(20); assert.strictEqual(Math.round(f.sv.s), 80, 'con lluvia la sed no baja');
// sin lluvia sí baja
w.wev = null; w.wnext = 1e9; f.sv.s = 80; run(20); assert(f.sv.s < 80, 'sin lluvia baja');
// luna de sangre: más experiencia por la misma criatura
const mk = () => { const s = w.s; const e = require('../public/coliseo.js')._i.mkEnemy(s, 'lobo', 3, f.x + 5, f.y, false, false); e.xpv = 100; return e; };
f.b.xp = 0; f.b.gold = 0; w.wev = null; const e1 = mk(); w.s.F.push(e1); e1.dead = true; e1.dtime = w.s.t; w.s.onKill(w.s, e1, f); const g0 = f.b.gold;
f.b.gold = 0; T.startEvent(w, 'luna'); const e2 = mk(); w.s.F.push(e2); e2.dead = true; e2.dtime = w.s.t; w.s.onKill(w.s, e2, f); assert(f.b.gold > g0, 'luna: más oro ' + f.b.gold + ' vs ' + g0);
// el evento termina solo y se programa el siguiente
w.wev = { k: 'luna', t1: w.s.t + 2 }; w.news.length = 0; run(4); assert(!w.wev && w.news.some(n => /luna de sangre se apaga/.test(n)) && w.wnext > w.s.t, 'termina');
// con gente conectada acaba empezando uno solo
w.wnext = w.s.t + 1; run(3); assert(w.wev, 'empieza solo');
// Titán: jefe mundial con mucha vida, se anuncia, y el evento acaba al caer
w.wev = null; w.news.length = 0; T.startEvent(w, 'titan'); const ti = w.s.F.find(e => e.titan); assert(ti && ti.boss && /Titán/.test(ti.name) && w.wev.fid === ti.id, 'aparece');
assert(w.news.some(n => /Titán/.test(n)) && w.news.some(n => /hacia el/.test(n)), 'avisa dónde');
assert(T.dist(ti.x, ti.y) > T.R2, 'lejos del pueblo');
ti.dead = true; ti.dtime = w.s.t; w.s.onKill(w.s, ti, f); assert(w.tombs.some(b => b.kind === 'bag' && b.items.length >= 8), 'botín enorme'); assert(f.ap && f.ap.l >= 2);
w.news.length = 0; run(1); assert(!w.wev && w.news.some(n => /cayó/.test(n)), 'termina al caer');
// si nadie lo derrota, se retira
T.startEvent(w, 'titan'); const t2 = w.s.F.find(e => e.titan && !e.dead); w.wev.t1 = w.s.t + 1; run(3); assert(!w.wev && !w.s.F.some(e => e.id === t2.id), 'se retira');
console.log('Todo bien');
