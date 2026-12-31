// v3.37.0: el mundo sale del mapa Dhroilith (mar, ciudades, biomas, migración)
'use strict';
const assert = require('assert'), T = require('../public/tierras.js'), C = require('../public/coliseo.js');
assert.strictEqual(T.WW, 8960); assert.strictEqual(T.MAP.n * T.MAP.cs, T.WW); assert(!T.isWater(T.CX, T.CY), 'el pueblo inicial está en tierra'); assert.strictEqual(T.CX % 16, 0); assert.strictEqual(T.CY % 16, 0);
for (let a = 0; a < 360; a += 10) assert(!T.isWater(T.CX + Math.cos(a * Math.PI / 180) * (T.TOWN_R + 40), T.CY + Math.sin(a * Math.PI / 180) * (T.TOWN_R + 40)), 'tierra firme alrededor del pueblo');
// ciudades del mapa: todas en tierra y con capitales
const cs = T.MAP.cities; assert(cs.length > 150 && cs.some(c => c[3]) && cs.every(c => !T.isWater(c[1], c[2])), 'ciudades en tierra');
// el mar bloquea: buscar una orilla y caminar contra ella
let sh = null; outer: for (let y = 2; y < T.MN_ - 2; y++) for (let x = 2; x < T.MN_ - 2; x++) if (T.terr(x * 32 + 16, y * 32 + 16) && !T.terr((x + 1) * 32 + 16, y * 32 + 16) && T.terr((x - 1) * 32 + 16, y * 32 + 16) && T.terr((x - 2) * 32 + 16, y * 32 + 16)) { sh = [x, y]; break outer; }
assert(sh, 'hay una orilla'); const w = T.create(3, null), f = T.join(w, 1, 'Ana', C.newBuild('guardian', 'espada'), null, { key: 'k' });
f.x = (sh[0] + 1) * 32 - 14; f.y = sh[1] * 32 + 16; f.hp = f.maxHp = 1e9; for (let i = 0; i < 60; i++) { f.x += 3; T.pushOut(f, { b: w.blocks, key: 'k' }); }
assert(!T.isWater(f.x, f.y), 'el mar no se puede cruzar: x=' + f.x);
// nada nace en el agua
assert(w.nodes.length > 3000 && w.nodes.every(n => !T.isWater(n.x, n.y)), 'nodos en tierra'); assert(w.lairs.every(l => !T.isWater(l.x, l.y)), 'guaridas en tierra'); assert(T.BOSS_SPOTS.every(b => !T.isWater(b.x, b.y)), 'jefes en tierra');
const n0 = w.s.F.length; for (let i = 0; i < 30 * 30; i++) T.step(w, {}, 1 / 30); assert(w.s.F.every(e => e.kind !== 'e' || !T.isWater(e.x, e.y) || e.dead || ['banshee', 'espectro'].includes(e.eid)), 'criaturas en tierra (los fantasmas flotan)');
// niveles por distancia al pueblo inicial
{ const sp = require('./_spot.js'), L = d => { const q = sp(d, { rad: 100 }); return T.lvlAt(q.x, q.y); }; assert(L(900) < L(T.R1 + 300) && L(T.R1 + 300) < L(T.R2 + 1500), 'el nivel sube con la distancia'); }
// guardado: lleva versión; un mundo viejo conserva cementerio y gremios pero no las piezas
const sv = JSON.parse(JSON.stringify(T.serialize(w))); assert.strictEqual(sv.ver, 2);
const old = { cem: [{ n: 'Viejo', cls: 'guardian', lvl: 5, by: 'lobo', at: 1, life: 9 }], blocks: [[5 * 150 + 5, 1, 0, 0, 0, 0, 'k', 'Ana', null]], owners: { k: Date.now() }, tombs: [{ x: 10, y: 10, items: [] }] };
const wo = T.create(3, old); assert.strictEqual(wo.cem.length, 1, 'cementerio conservado'); assert.strictEqual(wo.blocks.size, 0, 'sin piezas del mundo viejo'); assert.strictEqual(wo.tombs.filter(t => t.kind === 'tomb').length, 0);
const wn = T.create(3, Object.assign({}, sv, { blocks: [[200 * 560 + 200, 1, 0, 0, 0, 0, 'k', 'Ana', null]], owners: { k: Date.now() } })); assert.strictEqual(wn.blocks.size, 1, 'el mundo nuevo sí conserva piezas');
console.log('Todo bien: mapa Dhroilith');
