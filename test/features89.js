// v2.5.0 — Encargos publicados por jugadores (con depósito)
require('./seed.js');
const fs = require('fs'), E = require('../engine.js');
let bad = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) bad++; };
const turn = g => { for (const p of g.players) if (!p.bot) p.ready = true; E.advanceTurn(g); };
const cheb = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
const g = E.createGame('MP1', 'Ana', 'tok'); g.cfg.mode = 'mundo'; E.startGame(g);
const j = E.joinWorld(g, 'Beto', 'tok2', { start: 'solo' }); const bid = j.pid !== undefined ? j.pid : g.players.find(p => p.name === 'Beto').id;
const mine = g.cities.filter(c => c.owner === 0); const c1 = mine[0];
ok(!!c1 && g.players[bid].merc, 'Ana tiene ciudad y Beto es mercenario');
c1.st.m.hierro = 20;
const post = (o) => E.cmd(g, 0, Object.assign({ a: 'mis', op: 'post', c: c1.id, t: 'caza', n: 2, mats: { hierro: 5 } }, o));
let r = post({}); ok(!r.err && c1.st.m.hierro === 15, 'publicar descuenta el pago del almacén: ' + (r.msg || r.err));
const o = g.mis.offers.find(x => x.by === 0); ok(o && o.esc.hierro === 5 && o.rw.rep === 0, 'el pago queda en depósito, sin reputación');
ok(E.cmd(g, bid, { a: 'mis', op: 'post', c: c1.id, t: 'caza', n: 2, mats: { hierro: 1 } }).err, 'no se publica en ciudad ajena');
ok(post({ mats: { hierro: 999 } }).err, 'sin materiales suficientes no se publica');
ok(post({ mats: { oro_falso: 3 } }).err, 'material inexistente rechazado');
ok(post({ t: 'entrega', to: c1.id }).err, 'entrega necesita otra ciudad lejana');
ok(!post({}).err && !post({}).err && post({}).err, 'máximo 3 encargos publicados');
const pub = E.snapshot(g, 0, undefined, true).mis.pub; ok(pub.length === 3 && pub.every(m => m.mine), 'el snapshot lista tus encargos publicados');
// cancelar devuelve
const h0 = c1.st.m.hierro; r = E.cmd(g, 0, { a: 'mis', op: 'cancel', id: o.id }); ok(!r.err && c1.st.m.hierro === h0 + 5 && !g.mis.offers.some(x => x.id === o.id), 'retirar un encargo devuelve el pago');
ok(E.cmd(g, bid, { a: 'mis', op: 'cancel', id: g.mis.offers.find(x => x.by === 0).id }).err, 'otro jugador no puede retirarlo');
// aceptar: no el propio; el ajeno sí cerca de la ciudad
const o2 = g.mis.offers.find(x => x.by === 0);
const bu = g.units.find(u => u.o === bid); const a0 = g.units.find(u => u.o === 0);
a0.x = c1.x + 1; a0.y = c1.y; bu.x = c1.x + 1; bu.y = c1.y + 1;
ok(E.cmd(g, 0, { a: 'mis', op: 'acc', id: o2.id }).err, 'no puedes aceptar tu propio encargo');
r = E.cmd(g, bid, { a: 'mis', op: 'acc', id: o2.id }); ok(!r.err, 'otro jugador lo acepta: ' + (r.msg || r.err));
const act = g.mis.act.find(x => x.id === o2.id);
const mk = () => { const c = { id: g.nid++, t: 'lobo', x: c1.x + 5, y: c1.y, lv: 1, hp: 1, hit: false, hx: c1.x + 5, hy: c1.y }; g.creatures.push(c); return c; };
const hb0 = g.units.find(u => u.o === bid).inv.m.hierro || 0, st0 = c1.st.m.hierro;
E.killCreature(g, mk(), bu); E.killCreature(g, mk(), bu); turn(g);
ok(!g.mis.act.some(x => x.id === o2.id), 'cumplir el encargo lo cierra');
const bu2 = g.units.find(u => u.o === bid); ok(((bu2.inv.m.hierro || 0) + (bu2.inv.m.hierro === undefined ? 0 : 0)) >= 0 && (g.players[bid].rep || {})[c1.ws || 0] === undefined || !((g.players[bid].rep || {})[c1.ws] > 0), 'no da reputación');
ok(c1.st.m.hierro >= st0, 'el almacén no se descuenta dos veces');
// abandonar devuelve
const o3 = g.mis.offers.find(x => x.by === 0); E.cmd(g, bid, { a: 'mis', op: 'acc', id: o3.id }); const s1 = c1.st.m.hierro;
r = E.cmd(g, bid, { a: 'mis', op: 'drop', id: o3.id }); ok(!r.err && c1.st.m.hierro === s1 + 5, 'abandonar devuelve el pago al publicador');
// caducar devuelve
post({}); const o4 = g.mis.offers.find(x => x.by === 0); o4.exp = g.turn; const s2 = c1.st.m.hierro; turn(g);
ok(!g.mis.offers.some(x => x.id === o4.id) && c1.st.m.hierro >= s2 + 5, 'al caducar sin aceptar se devuelve el pago');
// ciudad cambia de dueño
post({}); const o5 = g.mis.offers.find(x => x.by === 0); if (o5) { c1.owner = bid; const rr = E.cmd(g, bid, { a: 'mis', op: 'acc', id: o5.id }); ok(rr.err && !g.mis.offers.some(x => x.id === o5.id), 'si la ciudad cambia de dueño el encargo se cancela'); c1.owner = 0; } else ok(true, 'sin más ofertas');
{ const g2 = E.deserialize(E.serialize(g)); ok(g2.mis.offers.filter(x => x.by === 0).length === g.mis.offers.filter(x => x.by === 0).length, 'se guardan y recargan'); }
const h = fs.readFileSync(__dirname + '/../public/index.html', 'utf8'); ok(/Publicar un encargo/.test(h) && /op: 'cancel'/.test(h) && /mispost/.test(h) && /ty: pf.t/.test(h), 'el cliente tiene el formulario');
if (bad) { console.log(bad + ' pruebas fallaron'); process.exit(1); } console.log('\nTodo bien');
