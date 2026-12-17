// v2.6.0 — Provincias, gobernadores, imperios y fronteras
require('./seed.js');
const fs = require('fs'), E = require('../engine.js'), S = require('../shared.js');
let bad = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) bad++; };
const turn = g => { for (const p of g.players) if (!p.bot) p.ready = true; E.advanceTurn(g); };
const g = E.createGame('PV1', 'Ana', 'tok'); g.cfg.mode = 'mundo'; E.startGame(g);
const j = E.joinWorld(g, 'Beto', 'tok2', { start: 'grupo' }); const bid = j.pid !== undefined ? j.pid : g.players.find(p => p.name === 'Beto').id;
ok(g.provs && g.provs.length > 250 && g.provs.every(P => g.cities.some(c => c.id === P.seat && c.pv === P.i)), 'el mundo tiene ' + (g.provs || []).length + ' provincias, cada una con su capital');
ok(typeof g.map.pv === 'string' && S.rleDec(g.map.pv).length === g.map.w * 366, 'la capa de provincias cubre el mapa');
ok(g.provs.every(P => P.gv === null), 'al empezar las gobiernan los reinos (bots)');
// Ana conquista 3 capitales de provincia
const P3 = g.provs.slice(0, 3);
for (const P of P3) { const c = g.cities.find(x => x.id === P.seat); c.owner = 0; }
const st0 = P3.map(P => Object.assign({}, g.cities.find(x => x.id === P.seat).st.m));
g.turn = 8; turn(g);
ok(P3.every(P => P.gv === 0), 'quien posee la capital gobierna la provincia');
g.turn = 8; turn(g); // g.turn%3 === 0 al evaluar
const gained = P3.some((P, i) => { const m = g.cities.find(x => x.id === P.seat).st.m; return Object.keys(m).some(k => m[k] > (st0[i][k] || 0)); });
ok(gained, 'el gobernador cobra tributo en el almacén de la capital');
const snap = E.snapshot(g, 0, undefined, true); ok(snap.prov && snap.prov.filter(q => q.gv === 0).length === 3, 'el snapshot lista provincias y gobernadores');
// imperio
ok(E.cmd(g, 0, { a: 'guild', d: 'empire', n: 'Imperio X' }).err, 'sin gremio no se proclama imperio');
E.cmd(g, 0, { a: 'guild', d: 'create', n: 'Albas', t: 'ALB' });
g.provs[3].gv = null; const c4 = g.cities.find(x => x.id === g.provs[3].seat); c4.owner = bid;
E.cmd(g, 0, { a: 'guild', d: 'invite', to: bid }); E.cmd(g, bid, { a: 'guild', d: 'accept', id: g.players[0].gd });
g.turn = 10; turn(g); ok(E.cmd(g, 0, { a: 'guild', d: 'empire', n: 'Los Albos' }).msg !== undefined, 'con 3+ provincias del gremio se proclama el imperio');
ok(E.snapshot(g, bid, undefined, true).gd.emp === 'Los Albos', 'los miembros ven el imperio');
ok(E.cmd(g, bid, { a: 'guild', d: 'empire', n: 'Otro' }).err, 'solo el líder lo proclama');
// caída
for (const P of P3) g.cities.find(x => x.id === P.seat).owner = g.players.find(p => p.ruler).id;
g.turn = 12; turn(g); ok(!g.guilds[0].emp, 'si pierde provincias el imperio se desmorona');
// guardado y partidas antiguas
{ const g2 = E.deserialize(E.serialize(g)); ok(g2.provs.length === g.provs.length, 'se guardan y recargan');
  const raw = E.serialize(g), o = JSON.parse(typeof raw === 'string' ? raw : JSON.stringify(raw)); delete o.provs; const g4 = E.deserialize(typeof raw === 'string' ? JSON.stringify(o) : o); ok(g4.provs && g4.provs.length === g.provs.length, 'una partida guardada sin provincias las recupera'); }
const h = fs.readFileSync(__dirname + '/../public/index.html', 'utf8'), sv = fs.readFileSync(__dirname + '/../server.js', 'utf8');
ok(/🗺️ Provincias/.test(h) && /drawBorders/.test(h) && /Proclamar un imperio/.test(h) && /'layers'/.test(sv), 'cliente y servidor tienen provincias, fronteras e imperio');
if (bad) { console.log(bad + ' pruebas fallaron'); process.exit(1); } console.log('\nTodo bien');
