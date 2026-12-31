// v3.33.0: mascotas y monturas de Tierras Rotas
'use strict';
const assert = require('assert'), T = require('../public/tierras.js'), C = require('../public/coliseo.js'), TR = require('../tierras-rooms.js');
(async () => {
  const w = T.create(9, null), f = T.join(w, 1, 'Ana', C.newBuild('guardian', 'espada'), null, { key: 'k' }); f.x = T.CX; f.y = T.CY; const none = {}; const run = s => { for (let i = 0; i < s * 30; i++) T.step(w, none, 1 / 30); };
  assert.deepStrictEqual(T.cleanTrp({ pet: { k: 'zzz', r: 1 }, mount: 5 }), { pet: null, mount: 1, bed: null }); assert.strictEqual(T.cleanTrp({ pet: { k: 'lobo', r: 9 } }).pet.r, 2);
  assert(/^!Un huevo/.test(T.petEgg(w, f)), 'sin oro'); f.b.gold = 1000; f.x = 50; f.y = 50; assert(/^!Los huevos/.test(T.petEgg(w, f))); f.x = T.CX; f.y = T.CY;
  let r = T.petEgg(w, f); assert(!/^!/.test(r), r); assert.strictEqual(f.b.gold, 600); assert(f.trp.pet && T.PETS.includes(f.trp.pet.k));
  run(1); const pet = T.petMinion(w, f); assert(pet && pet.comp && pet.pet && pet.team === f.team, 'la mascota aparece y es aliada'); assert.strictEqual(pet.name, T.petName(f.trp.pet));
  assert(w.s.nohit(f, pet) && w.s.nohit(pet, f), 'no se golpean');
  // cae y vuelve a los 45 s
  pet.dead = true; run(1); w.s.F = w.s.F.filter(e => !e.dead || e.kind === 'p'); run(40); assert(!T.petMinion(w, f), 'aún no'); run(8); assert(T.petMinion(w, f), 'vuelve');
  // descansar / llamar
  assert(!/^!/.test(T.petToggle(w, f))); assert(!T.petMinion(w, f), 'descansa'); run(1); assert(!T.petMinion(w, f)); T.petToggle(w, f); run(1); assert(T.petMinion(w, f), 'llamada');
  // montura
  assert(/^!No tienes montura/.test(T.mountToggle(w, f))); f.b.gold = 100; assert(/^!Una montura/.test(T.mountBuy(w, f))); f.b.gold = 2000; assert(!/^!/.test(T.mountBuy(w, f))); assert(/^!Ya tienes/.test(T.mountBuy(w, f)));
  const base = f.d.spd; T.mountToggle(w, f); run(1); assert(Math.abs(f.spd - base * 1.3) < 1e-6, 'más rápido ' + f.spd); T.mountToggle(w, f); f.spd = base; run(1); assert(Math.abs(f.spd - base) < 1e-6, 'a pie');
  T.mountToggle(w, f); run(1); f.hp -= 5; run(1); assert(!f.mnt && w.mnt && w.mnt.length, 'un golpe te derriba');
  // muerte: la mascota desaparece y la cuenta la conserva
  T.mountToggle(w, f); const keep = JSON.parse(JSON.stringify(f.trp)); f.hp = 0; f.dead = true; w.s.F = w.s.F.filter(e => !(e.kind === 'm' && e.own === f.pid)); assert.deepStrictEqual(T.cleanTrp(keep), keep);
  // en el servidor: se guarda en la cuenta (d.trp) y sobrevive a la muerte del héroe
  await TR.init(null); const out = []; const c = { send: s => out.push(JSON.parse(s)) };
  const d = { key: 'u9', name: 'Ana', pg: { lvl: 1, xp: 0, ani: 0, own: [], eq: {}, pend: [], g: {}, w: {} } }; const ctx = { d: () => d, save: () => Promise.resolve() };
  TR.handle(c, { t: 'tr', a: 'enter', name: 'Hero', cls: 'guardian', weapon: 'espada' }, ctx); const p = [...TR._pls.values()][0]; p.f.b.gold = 2000;
  TR.handle(c, { t: 'tr', a: 'pet', o: 'egg' }, ctx); TR.handle(c, { t: 'tr', a: 'pet', o: 'mbuy' }, ctx);
  assert(d.trp && d.trp.pet && d.trp.mount === 1, JSON.stringify(d.trp)); assert(out.some(m => m.a === 'msg' && /nace/.test(m.m)));
  TR.handle(c, { t: 'tr', a: 'pet', o: 'zzz' }, ctx); assert(out.some(m => m.a === 'msg' && /No válido/.test(m.m)));
  console.log('Todo bien'); TR.stop(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
