// v2.4.0 — Misiones de los reinos y reputación
require('./seed.js');
const fs = require('fs'), E = require('../engine.js'), S = require('../shared.js');
let bad = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) bad++; };
const turn = g => { for (const p of g.players) if (!p.bot) p.ready = true; E.advanceTurn(g); };
const cheb = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
const g = E.createGame('MS1', 'Ana', 'tok'); g.cfg.mode = 'mundo'; g.cfg.hostStart = 'solo'; E.startGame(g);
ok(g.players[0].merc && g.units.filter(u => u.o === 0).length === 1 && !g.cities.some(c => c.owner === 0), 'el anfitrión puede empezar como mercenario (ajuste de sala)');
ok(g.mis.offers.length > 150 && ['caza', 'bandidos', 'entrega', 'explorar'].every(t => g.mis.offers.some(o => o.t === t)), 'los tablones empiezan con ' + g.mis.offers.length + ' encargos de los 4 tipos');
const me = g.players[0], u = () => g.units.find(x => x.o === 0);
const board = () => E.snapshot(g, 0).mis.board;
turn(g);
const home = g.cities.find(c => cheb(c, u()) <= 2);
let b = board(); ok(b.length >= 1 && b.every(m => m.rw && m.txt && m.cn), 'junto a una ciudad ves su tablón (' + b.length + ' encargos)');
ok(!!E.cmd(g, 0, { a: 'mis', op: 'acc', id: g.mis.offers.find(o => !b.some(x => x.id === o.id)).id }).err, 'no puedes aceptar un encargo de una ciudad lejana');
// aceptar y completar cada tipo
const take = t => { const m = board().find(x => x.t === t); if (!m) return null; const r = E.cmd(g, 0, { a: 'mis', op: 'acc', id: m.id }); return r.err ? null : g.mis.act.find(x => x.id === m.id); };
// entrega
{
  const city = home;
  g.mis.offers.push({ id: g.nid++, city: city.id, st: city.ws, t: 'entrega', tier: 1, exp: g.turn + 40, to: g.cities.find(c => c.owner === city.owner && c.id !== city.id).id, dist: 20, rw: { xp: 30, mats: { hierro: 3 }, rep: 2 } });
  const id = g.mis.offers[g.mis.offers.length - 1].id; const r = E.cmd(g, 0, { a: 'mis', op: 'acc', id }); ok(!r.err, 'aceptar una entrega: ' + (r.msg || r.err).slice(0, 50));
  const a = g.mis.act.find(x => x.id === id), d = g.cities.find(c => c.id === a.to), lv0 = u().lv, xp0 = u().xp, rep0 = (me.rep || {})[city.ws] || 0;
  u().x = d.x + 1; u().y = d.y; turn(g);
  ok(!g.mis.act.some(x => x.id === id) && (me.rep || {})[city.ws] === rep0 + 2 && (u().lv > lv0 || u().xp > xp0), 'llegar al destino cumple la misión: experiencia, botín y +2 de reputación'); }
// bandidos
{ const city = home; u().x = city.x + 1; u().y = city.y;
  g.mis.offers.push({ id: g.nid++, city: city.id, st: city.ws, t: 'bandidos', tier: 1, exp: g.turn + 40, rw: { xp: 30, mats: { hierro: 3 }, rep: 2 } });
  const id = g.mis.offers[g.mis.offers.length - 1].id; const r = E.cmd(g, 0, { a: 'mis', op: 'acc', id }); const a = g.mis.act.find(x => x.id === id);
  ok(!r.err && a && a.ids.length >= 3 && a.ids.every(i => g.creatures.some(c => c.id === i && c.t === 'bandido')), 'una misión de bandidos hace aparecer su campamento (' + (a && a.ids.length) + ' bandidos hacia ' + (a && a.tx + ',' + a.ty) + ')');
  for (const i of a.ids) { const c = g.creatures.find(x => x.id === i); if (c) E.killCreature(g, c, u()); }
  turn(g); ok(!g.mis.act.some(x => x.id === id), 'al eliminarlos se cumple la misión'); }
// caza
{ const city = home; u().x = city.x + 1; u().y = city.y;
  g.mis.offers.push({ id: g.nid++, city: city.id, st: city.ws, t: 'caza', tier: 1, n: 2, r: 14, exp: g.turn + 40, rw: { xp: 30, mats: { hierro: 3 }, rep: 2 } });
  const id = g.mis.offers[g.mis.offers.length - 1].id; E.cmd(g, 0, { a: 'mis', op: 'acc', id }); const a = g.mis.act.find(x => x.id === id);
  const mkc = () => { const c = { id: g.nid++, t: 'lobo', x: city.x + 5, y: city.y, lv: 1, hp: 1, hit: false, hx: city.x + 5, hy: city.y }; g.creatures.push(c); return c; };
  E.killCreature(g, mkc(), u()); ok(a.prog === 1, 'cada criatura agresiva abatida cerca cuenta (1/2)');
  const cz = { id: g.nid++, t: 'ciervo', x: city.x + 5, y: city.y, lv: 1, hp: 1, hit: false, hx: 0, hy: 0 }; g.creatures.push(cz); E.killCreature(g, cz, u()); ok(a.prog === 1, 'los animales pacíficos no cuentan');
  E.killCreature(g, mkc(), u()); turn(g); ok(!g.mis.act.some(x => x.id === id), 'al llegar a 2/2 se cumple'); }
// explorar
{ const city = home; u().x = city.x + 1; u().y = city.y;
  g.mis.offers.push({ id: g.nid++, city: city.id, st: city.ws, t: 'explorar', tier: 1, exp: g.turn + 40, mx: city.x + 30, my: city.y, mn: 'Ruinas', dist: 30, rw: { xp: 30, mats: { hierro: 3 }, rep: 1 } });
  const id = g.mis.offers[g.mis.offers.length - 1].id; E.cmd(g, 0, { a: 'mis', op: 'acc', id }); u().x = city.x + 29; turn(g); ok(!g.mis.act.some(x => x.id === id), 'llegar al lugar cumple la exploración'); }
// límites
{ const city = home; u().x = city.x + 1; u().y = city.y; for (const a of g.mis.act.filter(x => x.o === 0).slice()) E.cmd(g, 0, { a: 'mis', op: 'drop', id: a.id });
  const ids = []; for (let i = 0; i < 4; i++) { g.mis.offers.push({ id: g.nid++, city: city.id, st: city.ws, t: 'caza', tier: 1, n: 5, r: 14, exp: g.turn + 40, rw: { xp: 1, mats: {}, rep: 1 } }); ids.push(g.mis.offers[g.mis.offers.length - 1].id); }
  const rs = ids.map(id => E.cmd(g, 0, { a: 'mis', op: 'acc', id })); ok(rs.filter(r => !r.err).length === 3 && /3 misiones/.test(rs[3].err), 'máximo 3 misiones activas');
  const a0 = g.mis.act.find(x => x.o === 0); a0.dl = g.turn - 1; turn(g); ok(!g.mis.act.some(x => x.id === a0.id), 'una misión caduca si pasa el plazo'); }
// reputación y alianzas con reyes
{ const r = g.players.find(p => p.ruler), no = E.cmd(g, 0, { a: 'dip', d: 'offer', to: r.id, k: 'alianza' }); me.rep = {}; 
  g.dip[[Math.min(0, r.id), Math.max(0, r.id)].join('-')] = 'paz'; delete me.rep[r.ruler];
  E.cmd(g, 0, { a: 'dip', d: 'offer', to: r.id, k: 'alianza' }); for (let i = 0; i < 2; i++) turn(g);
  ok(E.pactOf(g, 0, r.id) !== 'alianza', 'sin reputación el rey rechaza la alianza');
  me.rep[r.ruler] = 7; E.cmd(g, 0, { a: 'dip', d: 'offer', to: r.id, k: 'alianza' }); for (let i = 0; i < 2; i++) turn(g);
  ok(E.pactOf(g, 0, r.id) === 'alianza', 'con reputación 7 el rey acepta la alianza'); }
{ const g2 = E.deserialize(E.serialize(g)); ok(g2.mis.offers.length === g.mis.offers.length && g2.mis.act.length === g.mis.act.length, 'las misiones se guardan y se recargan'); }
{ const a = E.createGame('MS2', 'Ana', 'tok'); a.cfg.mode = 'mundo'; a.cfg.worldMap = 'azar'; a.cfg.worldSize = 'grande'; E.startGame(a); ok(!a.mis && E.snapshot(a, 0).mis === null || E.snapshot(a, 0).mis === undefined, 'el mundo al azar no tiene misiones'); }
const h = fs.readFileSync(__dirname + '/../public/index.html', 'utf8'); ok(/📜 Misiones/.test(h) && /op: 'acc'/.test(h) && /hostStart: \['mundo'\]/.test(h), 'el cliente tiene la pestaña 📜 Misiones y el ajuste de inicio');
if (bad) { console.log(bad + ' pruebas fallaron'); process.exit(1); } console.log('\nTodo bien');
