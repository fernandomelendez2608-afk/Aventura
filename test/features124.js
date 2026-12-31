// v3.32.0: accesorios (anillos y amuletos) y clases nuevas
'use strict';
const assert = require('assert'), C = require('../public/coliseo.js'), T = require('../public/tierras.js'), SH = require('../shared.js');
const b = C.newBuild('guardian', 'espada'); assert.deepStrictEqual(b.ac, { anillo: null, amuleto: null, talisman: null });
const d0 = C.summary(b, 1).st;
// equipar un anillo de vigor sube la salud; uno mejor, más
b.inv.push({ t: 'a', k: 'vigor', q: 0 }); assert.strictEqual(C.equipItem(b, b.inv.length - 1), null); assert.deepStrictEqual(b.ac.anillo, { k: 'vigor', q: 0 });
const d1 = C.summary(b, 1).st; assert(d1.hp > d0.hp, 'más salud ' + d0.hp + '→' + d1.hp);
b.inv.push({ t: 'a', k: 'vigor', q: 5 }); const n = b.inv.length; C.equipItem(b, n - 1); assert.strictEqual(b.ac.anillo.q, 5); assert(b.inv.some(x => x.t === 'a' && x.q === 0), 'el anterior vuelve a la mochila');
assert(C.summary(b, 1).st.hp > d1.hp, 'mejor material, más efecto');
// el amuleto va en su ranura y el anillo no lo reemplaza
b.inv.push({ t: 'a', k: 'guardia', q: 2 }); C.equipItem(b, b.inv.length - 1); assert(b.ac.amuleto && b.ac.amuleto.k === 'guardia' && b.ac.anillo.k === 'vigor'); assert(C.summary(b, 1).st.prot > d0.prot);
// efectos especiales
b.ac.anillo = { k: 'fortuna', q: 3 }; b.ac.amuleto = { k: 'sabio', q: 3 }; assert(Math.abs(C.accVal(b, 'oro') - .12 * 1.9) < 1e-9); assert(C.accVal(b, 'xp') > .1 && C.accVal(b, 'sup') === 0);
// botín: se equipa solo si la ranura está vacía; si no, queda en la mochila
const e = C.newBuild('guardian', 'espada'); C.giveLoot(e, { t: 'a', k: 'filo', q: 1 }); assert.strictEqual(e.ac.anillo.k, 'filo'); C.giveLoot(e, { t: 'a', k: 'celeridad', q: 9 }); assert.strictEqual(e.ac.anillo.k, 'filo'); assert(e.inv.some(x => x.k === 'celeridad'));
// se vende y se etiqueta
assert(/Anillo de filo de Hierro/.test(C.label({ t: 'a', k: 'filo', q: 1 }))); const g0 = e.gold; C.sellItem(e, e.inv.length - 1); assert(e.gold > g0);
// guardado: se conserva y lo inválido se descarta
const sv = C.saveBuild(b), lb = C.loadBuild(JSON.parse(JSON.stringify(sv))); assert.deepStrictEqual(lb.ac, b.ac);
const bad = JSON.parse(JSON.stringify(sv)); bad.ac = { anillo: { k: 'guardia', q: 2 }, amuleto: { k: 'inventado', q: 1 } }; bad.inv = [{ t: 'a', k: 'zzz', q: 1 }, { t: 'a', k: 'vigor', q: 99 }]; const lb2 = C.loadBuild(bad);
assert.deepStrictEqual(lb2.ac, { anillo: null, amuleto: null, talisman: null }); assert.strictEqual(lb2.inv.length, 1); assert.strictEqual(lb2.inv[0].q, 9);
assert(C.loadBuild({ cls: 'guardian' }).ac.anillo === null, 'fichas viejas sin accesorios');
// Tierras Rotas: el botín incluye accesorios y las tumbas los guardan
const w = T.create(2, null), f = T.join(w, 1, 'A', b, null, { key: 'k' }); const gear = T.gearOf(b); assert(gear.filter(x => x.t === 'a').length >= 2, 'la tumba lleva los accesorios equipados');
let acc = 0; for (let i = 0; i < 400; i++) { w.s.F.length = 0; const dead = C._i.mkEnemy(w.s, 'lobo', 5, 100, 100, true, false); dead.dead = true; w.s.F.push(dead); w.s.F.push(f); w.s.onKill(w.s, dead, f); } acc = w.tombs.reduce((a, t) => a + t.items.filter(x => x.t === 'a').length, 0); assert(acc > 5, 'caen accesorios (' + acc + ')');
// sabio da más experiencia, fortuna más oro
const f2 = T.join(w, 2, 'B', C.newBuild('guardian', 'espada'), null, { key: 'k2' }); const run = bb => { f2.b = bb; f2.b.gold = 0; f2.b.xp = 0; f2.b.lvl = 1; const e2 = C._i.mkEnemy(w.s, 'lobo', 3, f2.x + 3, f2.y, false, false); e2.xpv = 100; w.s.F.push(e2); e2.dead = true; w.s.onKill(w.s, e2, f2); return f2.b.gold; };
const base = run(C.newBuild('guardian', 'espada')); const rich = C.newBuild('guardian', 'espada'); rich.ac.anillo = { k: 'fortuna', q: 9 }; assert(run(rich) > base, 'fortuna da más oro');
// clases nuevas con subclases válidas y jugables
for (const k of ['explorador', 'cazarrecompensas']) { assert(C.CLS.includes(k)); const c = SH.CLASSES[k]; assert(c.n && c.e && c.d && Object.keys(c.sub).length === 2); const nb = C.newBuild(k, 'arco'); assert(C.summary(nb, 1).st.hp > 0); nb.lvl = 10; assert(C.chooseSub(nb, Object.keys(c.sub)[0]) === null); }
console.log('Todo bien');
