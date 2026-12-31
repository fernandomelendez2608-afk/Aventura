// v3.26.0: oficios de Tierras Rotas
'use strict';
const assert = require('assert'), T = require('../public/tierras.js'), TR = require('../tierras-rooms.js');
(async () => {
  assert.strictEqual(T.ofLvl(0), 1); assert.strictEqual(T.ofLvl(8), 2); assert.strictEqual(T.ofLvl(1e6), T.OF_MAX);
  assert.deepStrictEqual(T.forgeCost(2, 0), { madera: 2, piedra: 8, hierro: 6 }, 'sin oficio cuesta lo de siempre');
  const c10 = T.forgeCost(3, 8 * 81), c1 = T.forgeCost(3, 0); assert(c10.hierro < c1.hierro && c10.madera >= 1, 'el herrero paga menos');
  assert.deepStrictEqual(T.cleanOf({ r: -5, m: 'x', c: 12.7, h: 1e9, z: 4 }), { r: 0, m: 0, c: 12, h: 99999 });
  await TR.init(null); const out = []; const c = { send: s => out.push(JSON.parse(s)) };
  const d = { key: 'o1', pg: { lvl: 1, xp: 0, ani: 0, own: [], eq: {}, pend: [], g: {}, w: {} } }; const ctx = { d: () => d, save: () => Promise.resolve() };
  TR.handle(c, { t: 'tr', a: 'enter', name: 'Fer', cls: 'guardian', weapon: 'espada' }, ctx);
  const p = [...TR._pls.values()][0], w = TR._w(), f = p.f; assert(f.of && f.of.r === 0);
  // recolectar sube el oficio
  const n = w.nodes.find(x => x.k === 'arbol'); f.x = n.x; f.y = n.y; n.rt = 0; f.gcd = 0;
  const r = T.harvest(w, f, n.id); assert(/madera/.test(r), r); assert.strictEqual(f.of.r, 2);
  f.of.r = 8 * 9 * 9; n.rt = 0; f.gcd = 0; f.mats = {}; const r2 = T.harvest(w, f, n.id); assert(f.mats.madera >= 2 + 3 && /oficio \+3/.test(r2), r2 + JSON.stringify(f.mats));
  // se guarda en la cuenta y llega a la ficha
  f.of.h = 50; f.pdirty = true; TR.handle(c, { t: 'tr', a: 'op', o: 'cos', k: 'a', id: '' }, ctx);
  assert(d.tier.of && d.tier.of.h === 50 && d.tier.of.r === 8 * 81 + 2, JSON.stringify(d.tier.of));
  const i = T.ofInfo(f); assert(i.h.lv === 3 && i.r.lv === 10 && i.r.nx === 0);
  console.log('Todo bien'); TR.stop(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
