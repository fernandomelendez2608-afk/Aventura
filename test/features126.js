// v3.34.0: construcción por área, cama, forja propia y huerto
'use strict';
const assert = require('assert'), T = require('../public/tierras.js'), C = require('../public/coliseo.js');
const w = T.create(4, null), f = T.join(w, 1, 'Ana', C.newBuild('guardian', 'espada'), null, { key: 'k', mats: { madera: 400, piedra: 200, hierro: 60, bayas: 20 } });
const fill = () => { f.mats = { madera: 900, piedra: 400, hierro: 100, bayas: 20 }; }, bad = r => /^!/.test(r), TS = 16, tile = (tx, ty) => w.blocks.get(ty * T.BK + tx);
const SP = require('./_spot.js')(1700, { rad: 300 }), bx = Math.floor(SP.x / TS), by = Math.floor(SP.y / TS); f.x = bx * TS + 8 + 2 * TS; f.y = by * TS + 8 + 2 * TS; f.hp = f.maxHp;
// ---- áreas
assert.strictEqual(T.areaTiles('suelo', 0, 0, 3, 2).length, 12, 'relleno'); assert.strictEqual(T.areaTiles('pared', 0, 0, 3, 3).length, 12, 'borde de 4×4'); assert.strictEqual(T.areaTiles('puerta', 0, 0, 3, 3).length, 0);
assert.strictEqual(T.areaTiles('suelo', 0, 0, 20, 2), null, 'demasiado grande'); assert.strictEqual(T.areaTiles('suelo', 3, 3, 0, 0).length, 16, 'esquinas en cualquier orden');
fill(); let r = T.buildArea(w, f, 'suelo', bx, by, bx + 5, by + 5); assert(!bad(r), r); assert(/36/.test(r)); assert.strictEqual(f.mats.madera, 900 - 36);
fill(); r = T.buildArea(w, f, 'pared', bx, by, bx + 5, by + 5); assert(!bad(r), r); assert(/20/.test(r), r); assert(tile(bx, by).w === 1 && tile(bx + 5, by + 5).w === 1 && !tile(bx + 2, by + 2).w, 'solo el perímetro');
fill(); r = T.buildArea(w, f, 'techo', bx, by, bx + 5, by + 5); assert(!bad(r), r); assert(tile(bx + 2, by + 2).r === 1);
assert(bad(T.buildArea(w, f, 'puerta', bx, by, bx, by))); assert(bad(T.buildArea(w, f, 'suelo', bx, by, bx + 30, by)));
f.x = 100; f.y = 100; assert(bad(T.buildArea(w, f, 'suelo', bx + 8, by, bx + 9, by + 1)), 'lejos'); f.x = bx * TS + 88; f.y = by * TS + 88;
fill(); f.mats.madera = 3; r = T.buildArea(w, f, 'suelo', bx + 7, by, bx + 12, by + 3); assert(!bad(r) && /de suelo/.test(r) && f.mats.madera === 0, 'se detiene al faltar materiales: ' + r); fill();
// recoger por área
const n1 = [...w.blocks.values()].filter(b => b.r).length; r = T.buildArea(w, f, 'recoger', bx, by, bx + 5, by + 5); assert(!bad(r), r); assert(![...w.blocks.values()].some(b => b.r && b.own === 'k'), 'quita el techo de todo ' + n1);
// ---- cama, forja, huerto
const put = (k, tx, ty) => T.build(w, f, 'place', k, tx, ty); const bt = bx + 2, bty = by + 2; assert(bad(T.build(w, f, 'place', 'cama', bx + 8, by + 8)), 'la cama pide suelo'); assert(!bad(put('cama', bt, bty)));
assert(tile(bt, bty).o === 3 && !T.blockSolid(tile(bt, bty), 'k'), 'la cama no bloquea'); assert(!bad(put('forja', bx + 3, by + 3))); assert(T.blockSolid(tile(bx + 3, by + 3), 'k'), 'la forja sí');
assert(!bad(put('huerto', bx + 7, by + 6)));
// dormir
w.s.F = w.s.F.filter(x => x.kind === 'p');
f.x = bt * TS + 8; f.y = bty * TS + 8; f.hp = 1; f.sv.h = 50; r = T.sleepBed(w, f); assert(!bad(r), r); assert.strictEqual(f.hp, f.maxHp); assert.deepStrictEqual(f.trp.bed, { tx: bt, ty: bty });
assert(/Aún no/.test(T.sleepBed(w, f)), 'enfriamiento'); f.slpT -= 100; const e = C._i.mkEnemy(w.s, 'lobo', 3, f.x + 20, f.y, false, false); w.s.F.push(e); assert(/criaturas cerca/.test(T.sleepBed(w, f))); w.s.F = w.s.F.filter(x => x !== e);
f.x = 100; f.y = 100; assert(/Acércate/.test(T.sleepBed(w, f)));
// aparecer en la cama
const f2 = T.join(w, 2, 'Ana2', C.newBuild('guardian', 'espada'), null, { key: 'k', trp: { bed: { tx: bt, ty: bty } } }); T.spawnAtBed(w, f2); assert.strictEqual(f2.x, bt * TS + 8);
const f3 = T.join(w, 3, 'Otro', C.newBuild('guardian', 'espada'), null, { key: 'otro', trp: { bed: { tx: bt, ty: bty } } }); const x3 = f3.x; T.spawnAtBed(w, f3); assert.strictEqual(f3.x, x3, 'la cama de otro no sirve');
assert.deepStrictEqual(T.cleanTrp({ bed: { tx: 'x', ty: 5 } }).bed, null);
// huerto
const hx = bx + 7, hy = by + 6; f.x = hx * TS + 8; f.y = hy * TS + 8; assert(/Aún crecen/.test(T.farmHarvest(w, f)));
const hb = tile(hx, hy); hb.g = Date.now() - T.FARM_MS * 2.5; assert.strictEqual(T.farmReady(hb), 2); const b0 = f.mats.bayas; r = T.farmHarvest(w, f); assert(!bad(r), r); assert.strictEqual(f.mats.bayas, b0 + 2); assert.strictEqual(T.farmReady(hb), 0, 'quedó vacío');
hb.g = Date.now() - T.FARM_MS * 10; assert.strictEqual(T.farmReady(hb), T.FARM_CAP, 'tope de 3'); T.farmHarvest(w, f); assert.strictEqual(T.farmReady(hb), 0);
// forja propia
f.x = (bx + 3) * TS + 8; f.y = (by + 3) * TS + 8 + 10; assert(T.nearBlk(w, f, 4, 46), 'junto a la forja');
// recoger devuelve materiales y guarda
r = T.build(w, f, 'remove', '', bx + 3, by + 3); assert(!bad(r) && /forja/.test(r), r);
// se guarda y se recarga (incluida la hora del huerto)
const sv = JSON.parse(JSON.stringify(T.serialize(w))); const w2 = T.create(4, sv); const t2 = w2.blocks.get(hy * T.BK + hx); assert(t2 && t2.o === 5 && t2.g > 0, 'huerto guardado'); assert.strictEqual(w2.blocks.get(bty * T.BK + bt).o, 3);
console.log('Todo bien');
