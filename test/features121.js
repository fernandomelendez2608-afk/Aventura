// v3.29.0: mercado entre jugadores de Tierras Rotas
'use strict';
const assert = require('assert'), T = require('../public/tierras.js'), C = require('../public/coliseo.js');
const w = T.create(3, null), mkp = (pid, name, key) => { const f = T.join(w, pid, name, C.newBuild('guardian', 'espada'), null, { key }); f.x = T.CX; f.y = T.CY; return f; };
const a = mkp(1, 'Ana', 'ka'), b = mkp(2, 'Beto', 'kb');
const it = { t: 'g', k: C.GEAR_SLOTS[0], q: 2 }; a.b.inv.push(it); const n0 = a.b.inv.length;
assert(/^!/.test(T.mkList(w, a, 0, 0)), 'precio inválido'); assert(/^!/.test(T.mkList(w, a, 99, 10)), 'objeto inexistente');
let r = T.mkList(w, a, n0 - 1, 100); assert(!/^!/.test(r), r); assert.strictEqual(a.b.inv.length, n0 - 1, 'sale de la mochila');
let v = T.mkView(w, b); assert.strictEqual(v.list.length, 1); assert.strictEqual(v.list[0].mine, 0); assert.strictEqual(T.mkView(w, a).list[0].mine, 1);
// comprar
b.b.gold = 50; assert(/^!Te faltan/.test(T.mkBuy(w, b, v.list[0].id)), 'sin oro'); assert(/^!Es tuyo/.test(T.mkBuy(w, a, v.list[0].id)));
b.b.gold = 150; const a0 = a.b.gold; r = T.mkBuy(w, b, v.list[0].id); assert(!/^!/.test(r), r); assert.strictEqual(b.b.gold, 50); assert(b.b.inv.some(x => x.t === 'g' && x.q === 2) || b.b.g[C.GEAR_SLOTS[0]] === 2, 'recibe el objeto');
assert.strictEqual(a.b.gold, a0 + 95, 'el vendedor conectado cobra con comisión'); assert.strictEqual(T.mkView(w, b).list.length, 0);
assert(/^!Ya no/.test(T.mkBuy(w, b, v.list[0].id)), 'no se compra dos veces');
// vendedor desconectado cobra al volver
const it2 = { t: 'w', k: 'espada', q: 1 }; a.b.inv.push(it2); T.mkList(w, a, a.b.inv.length - 1, 200); T.removeP(w, 1); a.dead = false;
const id2 = T.mkView(w, b).list[0].id; b.b.gold = 500; T.mkBuy(w, b, id2); assert.strictEqual(w.mk.pay.ka, 190);
const a2 = mkp(3, 'Ana', 'ka'); const g0 = a2.b.gold; assert(/190/.test(T.mkCollect(w, a2))); assert.strictEqual(a2.b.gold, g0 + 190); assert.strictEqual(T.mkCollect(w, a2), '');
// cancelar, límites y fuera del pueblo
a2.b.inv.push({ t: 'g', k: C.GEAR_SLOTS[1], q: 1 }); T.mkList(w, a2, a2.b.inv.length - 1, 30); const mine = T.mkView(w, a2).list[0]; const inv0 = a2.b.inv.length;
a2.x = 50; a2.y = 50; assert(/^!El mercado/.test(T.mkCancel(w, a2, mine.id))); a2.x = T.CX; a2.y = T.CY; assert(!/^!/.test(T.mkCancel(w, a2, mine.id))); assert.strictEqual(T.mkView(w, a2).list.length, 0, 'ya no está a la venta');
for (let i = 0; i < 5; i++) { a2.b.inv.push({ t: 'g', k: C.GEAR_SLOTS[0], q: 0 }); assert(!/^!/.test(T.mkList(w, a2, a2.b.inv.length - 1, 10))); }
a2.b.inv.push({ t: 'g', k: C.GEAR_SLOTS[0], q: 0 }); assert(/^!Solo puedes/.test(T.mkList(w, a2, a2.b.inv.length - 1, 10)));
// se guarda y se recarga
const w2 = T.create(3, JSON.parse(JSON.stringify(T.serialize(w)))); assert.strictEqual(w2.mk.list.length, 5); assert.strictEqual(w2.mk.list[0].key, 'ka');
// vencen a los 3 días
w2.mk.list[0].at = Date.now() - 4 * 86400000; assert.strictEqual(T.mkView(w2, a2).list.length, 4);
console.log('Todo bien');
