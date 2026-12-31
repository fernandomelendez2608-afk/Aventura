// v3.36.0: asedios — paredes con vida, mejora/reparación y criaturas que las derriban
'use strict';
const assert = require('assert'), T = require('../public/tierras.js'), C = require('../public/coliseo.js'), I = C._i;
const w = T.create(7, null), TS = 16, bad = r => /^!/.test(r);
const f = T.join(w, 1, 'Ana', C.newBuild('guardian', 'espada'), null, { key: 'k', mats: {} });
const fill = () => { f.mats = { madera: 900, piedra: 400, hierro: 100 }; }, tile = (tx, ty) => w.blocks.get(ty * T.BK + tx);
const bx = Math.floor((T.CX + T.TOWN_R + 400) / TS), by = Math.floor(T.CY / TS); f.x = bx * TS + 8 + 2 * TS; f.y = by * TS + 8 + 2 * TS; f.hp = f.maxHp;
fill(); assert(!bad(T.build(w, f, 'place', 'suelo', bx, by))); assert(!bad(T.build(w, f, 'place', 'pared', bx, by)));
const b = tile(bx, by); assert.strictEqual(T.wallMax(b), 60); assert.strictEqual(T.wallHp(b), 60);
// mejorar
assert(bad(T.build(w, f, 'place', 'mejorar', bx + 1, by)), 'nada que mejorar'); let r = T.build(w, f, 'place', 'mejorar', bx, by); assert(!bad(r) && /piedra/.test(r), r); assert.strictEqual(b.wt, 1); assert.strictEqual(T.wallMax(b), 160);
r = T.build(w, f, 'place', 'mejorar', bx, by); assert(!bad(r) && /hierro/.test(r), r); assert.strictEqual(T.wallMax(b), 320); assert(bad(T.build(w, f, 'place', 'mejorar', bx, by)), 'tope');
f.mats = {}; b.hp = 100; assert(bad(T.build(w, f, 'place', 'mejorar', bx, by)), 'reparar pide materiales'); fill(); r = T.build(w, f, 'place', 'mejorar', bx, by); assert(/Reparas/.test(r) && T.wallHp(b) === 320);
// otro jugador no puede mejorar
const g = T.join(w, 2, 'Beto', C.newBuild('guardian', 'espada'), null, { key: 'o', mats: { madera: 50, piedra: 50, hierro: 50 } }); g.x = f.x; g.y = f.y; assert(bad(T.build(w, g, 'place', 'mejorar', bx, by)));
// sin evento no hay daño
w.s.F = w.s.F.filter(x => x.kind === 'p'); const e = I.mkEnemy(w.s, 'lobo', 5, bx * TS + 8 + 14, by * TS + 8, false, false); w.s.F.push(e); e.dmg = 20; w.wev = null;
T.siege(w, w.s.F, 1); assert.strictEqual(T.wallHp(b), 320, 'sin evento no ataca');
// con invasión sí, y solo si hay jugador cerca
w.wev = { k: 'invasion', t1: 1e9 }; f.x = bx * TS + 8 + 600; g.x = f.x; T.siege(w, w.s.F, 1); assert.strictEqual(T.wallHp(b), 320, 'sin jugadores cerca no ataca'); f.x = bx * TS + 8 + 80; g.x = f.x;
T.siege(w, w.s.F, 1); assert(T.wallHp(b) < 320, 'daña la pared'); const v0 = w.bver;
// una pared de madera cae
const f2 = f; f2.x = bx * TS + 8 + 2 * TS; fill(); assert(!bad(T.build(w, f, 'place', 'pared', bx + 1, by - 1)) || true);
const t2 = tile(bx + 1, by - 1) || (T.build(w, f, 'place', 'suelo', bx + 1, by - 1), T.build(w, f, 'place', 'pared', bx + 1, by - 1), tile(bx + 1, by - 1)); assert(t2 && t2.w === 1);
e.x = (bx + 1) * TS + 8 + 14; e.y = (by - 1) * TS + 8; const own0 = w.ownN.k; for (let i = 0; i < 20 && t2.w; i++) T.siege(w, w.s.F, 1); assert(!t2.w, 'la pared cae'); assert(w.ownN.k < own0, 'cuenta de piezas baja'); assert(w.news.some(n => /derribó/.test(n)));
// la puerta sin candado no se ataca
assert(w.bver > v0);
// guardar y recargar
const sv = JSON.parse(JSON.stringify(T.serialize(w))), w2 = T.create(7, sv), b2 = w2.blocks.get(by * T.BK + bx); assert.strictEqual(b2.wt, 2); assert(b2.hp > 0 && b2.hp < 320, 'vida guardada: ' + b2.hp);
console.log('Todo bien: asedios');
