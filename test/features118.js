// v3.25.0: Tierras Rotas ↔ cuenta (auras, capas, experiencia, ánimas y misiones diarias)
'use strict';
const assert = require('assert'), TR = require('../tierras-rooms.js'), PG = require('../progress.js');
(async () => {
  await TR.init(null);
  const out = []; const mk = () => ({ send: s => out.push(JSON.parse(s)) });
  const d = { key: 'u1', name: 'Ana', pg: { lvl: 3, xp: 0, ani: 10, own: ['au_azul', 'cp_rojo'], eq: {}, pend: [], g: {}, w: {} } };
  let saved = 0; const ctx = { d: () => d, save: () => { saved++; return Promise.resolve(); } };
  const c = mk(); TR.handle(c, { t: 'tr', a: 'enter', name: 'Hero', cls: 'guardian', weapon: 'espada' }, ctx);
  const err = out.find(m => m.a === 'err'); assert(!err, err && err.m);
  const p = [...TR._pls.values()][0]; assert(p && p.f, 'entró');
  assert.strictEqual(p.f.al, 3, 'nivel de cuenta en el héroe');
  // aura y capa: solo las que tienes
  TR.handle(c, { t: 'tr', a: 'op', o: 'cos', k: 'a', id: 'au_azul' }, ctx); assert.strictEqual(p.f.cos.a, 'au_azul');
  TR.handle(c, { t: 'tr', a: 'op', o: 'cos', k: 'c', id: 'cp_rojo' }, ctx); assert.strictEqual(p.f.cos.c, 'cp_rojo');
  TR.handle(c, { t: 'tr', a: 'op', o: 'cos', k: 'a', id: 'au_oro' }, ctx); assert.strictEqual(p.f.cos.a, 'au_azul', 'no se pone un aura que no tienes');
  assert(out.some(m => m.a === 'msg' && /No tienes/.test(m.m)), 'avisa');
  TR.handle(c, { t: 'tr', a: 'op', o: 'cos', k: 'c', id: 'au_azul' }, ctx); assert.strictEqual(p.f.cos.c, 'cp_rojo', 'un aura no va en la capa');
  TR.handle(c, { t: 'tr', a: 'op', o: 'cos', k: 'a', id: '' }, ctx); assert.strictEqual(p.f.cos.a, '', 'quitar el aura');
  TR.handle(c, { t: 'tr', a: 'op', o: 'cos', k: 'a', id: 'au_azul' }, ctx);
  assert(d.tier && d.tier.cos && d.tier.cos.a === 'au_azul' && d.tier.cos.c === 'cp_rojo', 'se guarda en la ficha');
  // la descripción trae colores y nivel de cuenta
  p.sent = new Set(); out.length = 0; TR._w().s.ev.length = 0;
  p.dirty = true; TR.handle(c, { t: 'tr', a: 'hello' }, ctx);
  // recompensas de cuenta
  p.f.ap = { k: 20, b: 1, l: 1, q: 1 }; out.length = 0; TR.handle(c, { t: 'tr', a: 'op', o: 'cos', k: 'a', id: 'au_azul' }, ctx);
  assert(!p.f.ap, 'lo hecho se anotó en la cuenta'); assert(d.pg.ani > 10, 'ánimas');
  assert(out.some(m => m.a === 'msg' && /Tu cuenta/.test(m.m)), 'avisa de lo ganado');
  const a = d.pg; assert(a.dq && a.dq.m.trkills === 20 && a.dq.m.trquest === 1 && a.dq.m.trboss === 1 && a.dq.m.kills === 20 && a.dq.m.boss === 1, JSON.stringify(a.dq && a.dq.m));
  // tope diario de ánimas
  const d2 = { key: 'u2', pg: { lvl: 1, xp: 0, ani: 0, own: [], eq: {}, pend: [], g: {}, w: {} } };
  let tot = 0; for (let i = 0; i < 30; i++) { const r = PG.tierrasReward(d2, { k: 5, b: 1, l: 1, q: 1 }); tot += r.ani; }
  assert(d2.pg.trd.a <= 60, 'tope diario ' + d2.pg.trd.a); assert.strictEqual(PG.tierrasReward(d2, { k: 0, b: 0, l: 0, q: 0 }), null);
  // las misiones nuevas existen
  const mm = PG.missions(d); assert(mm, 'misiones');
  console.log('Todo bien');
  TR.stop(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
