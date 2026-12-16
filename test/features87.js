// v2.3.0 — Mundo vivo: mapa Kersazamin (Azgaar), reinos con reyes bot, grupo o mercenario
require('./seed.js');
const fs = require('fs'), E = require('../engine.js'), S = require('../shared.js');
let bad = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) bad++; };
const turn = g => { for (const p of g.players) if (!p.bot) p.ready = true; E.advanceTurn(g); };
const wd = JSON.parse(fs.readFileSync(__dirname + '/../world/kersazamin.json', 'utf8'));
ok(wd.w === 800 && wd.h === 366 && wd.states.length === 16 && wd.burgs.length > 900 && wd.provinces.length > 300 && wd.routes.length > 500, 'archivo importado: 800×366, 16 reinos, ' + wd.burgs.length + ' ciudades, ' + wd.provinces.length + ' provincias');
ok(S.rleDec(wd.t).length === 800 * 366 && S.rleDec(wd.st).length === 800 * 366, 'terreno y reinos descomprimen al tamaño exacto');
ok(S.WORLD_OPTS.worldMap && S.WORLD_OPTS.worldMap.def === 'kersazamin' && S.WORLD_OPTS.worldMap.o.azar, 'ajuste de lobby «Mapa del mundo» con Kersazamin por defecto');
const g = E.createGame('KZ1', 'Ana', 'tok'); g.cfg.mode = 'mundo';
ok(E.startGame(g) === null && g.status === 'playing', 'el mundo vivo arranca');
ok(g.map.w === 800 && mapH(g) === 366 && g.map.dz && g.worldName === 'Kersazamin', 'mapa de 800×366 con capa de peligro');
function mapH(g) { return g.map.h0 || g.map.h; }
const rul = g.players.filter(p => p.ruler);
ok(rul.length === 16 && rul.every(p => p.bot && g.cities.some(c => c.owner === p.id && c.cap)), '16 reinos, cada uno con su capital y un rey bot');
ok(g.cities.length > 300 && g.cities.filter(c => c.owner !== null && g.players[c.owner].ruler).length === g.cities.length - g.cities.filter(c => !g.players[c.owner || 0].ruler).length, 'más de 300 ciudades con nombre propio (' + g.cities.length + ')');
ok(g.cities.every(c => /[A-Za-z]/.test(c.name)) && g.cities.some(c => c.name === 'Urbs Lucii'), 'las ciudades conservan los nombres de Azgaar');
ok(rul.every(p => g.units.filter(u => u.o === p.id).length >= 8), 'cada reino tiene soldados (' + g.units.filter(u => g.players[u.o].ruler).length + ' en total)');
{ const cap = g.cities.find(c => c.cap), small = g.cities.filter(c => !c.cap).sort((a, b) => a.bp - b.bp)[0]; ok(g.units.filter(u => u.gar === cap.id).length === 8 && g.units.filter(u => u.gar === small.id).length >= 1, 'capitales con 8 soldados y aldeas con al menos 1'); }
const h0 = g.players[0];
ok(g.cities.filter(c => c.owner === 0).length === 1 && g.units.filter(u => u.o === 0).length === 4, 'el anfitrión empieza con grupo: capital propia y 4 unidades');
ok(rul.every(r => E.pactOf && E.pactOf(g, 0, r.id) === 'paz'), 'empiezas en paz con todos los reinos');
{ const my = g.cities.find(c => c.owner === 0); ok(g.cities.filter(c => c.owner !== 0).every(c => Math.max(Math.abs(c.x - my.x), Math.abs(c.y - my.y)) >= 4), 'tu capital nace entre los reinos, no encima de una ciudad'); }
for (let i = 0; i < 4; i++) turn(g);
// mercenario
const m = E.joinWorld(g, 'Beto', 'tm', { start: 'solo' });
ok(m && g.units.filter(u => u.o === m.id).length === 1 && g.cities.filter(c => c.owner === m.id).length === 0 && m.merc, 'mercenario: una sola unidad y ninguna ciudad');
{ const u = g.units.find(x => x.o === m.id), near = g.cities.some(c => Math.max(Math.abs(c.x - u.x), Math.abs(c.y - u.y)) <= 3); ok(near, 'despierta junto a una ciudad de un reino'); }
ok(E.pactOf(g, m.id, rul[0].id) === 'paz', 'y en paz con los reinos');
const gr = E.joinWorld(g, 'Cami', 'tg', { start: 'grupo' });
ok(gr && g.units.filter(u => u.o === gr.id).length === 4 && g.cities.filter(c => c.owner === gr.id && c.cap).length === 1 && !gr.merc, 'grupo: capital propia y 4 unidades');
for (let i = 0; i < 3; i++) turn(g);
// el mercenario muerto renace
{ const u = g.units.find(x => x.o === m.id); E.killUnit(g, u, { creature: g.creatures[0] || { t: 'lobo', lv: 1 } }); const t0 = g.turn; for (let i = 0; i < 5; i++) turn(g);
  ok(g.units.filter(x => x.o === m.id).length === 1 && m.alive !== false, 'si el mercenario cae, vuelve a despertar en una posada'); }
// los reyes defienden sus ciudades cuando se rompe la paz
{ const town = g.cities.filter(c => c.owner !== null && g.players[c.owner].ruler && !c.cap).sort((a, b) => a.bp - b.bp)[0], r = g.players[town.owner];
  delete g.dip[[Math.min(0, r.id), Math.max(0, r.id)].join('-')];
  g.players[0].prot = 0; r.prot = 0;
  const u = g.units.find(x => x.o === 0 && !x.bld); u.x = town.x + 2; u.y = town.y; u.hp = 20; u.lv = 1;
  const guards = g.units.filter(x => x.gar === town.id).length;
  let hurt = false; for (let i = 0; i < 4 && !hurt; i++) { turn(g); const uu = g.units.find(x => x.id === u.id); if (!uu || uu.hp < 20) hurt = true; }
  ok(guards >= 1 && hurt, 'en guerra, los soldados de la ciudad atacan al intruso'); }
{ const s = E.snapshot(g, 0, undefined, true); ok(s.mine.length >= 1 && s.cities.length >= 1 && s.w === 800 && s.pk === 1, 'el cliente recibe el estado (' + Math.round(JSON.stringify(s).length / 1024) + ' KB)'); }
{ const g2 = E.deserialize(E.serialize(g)); ok(g2.cities.length === g.cities.length && g2.map.dz === g.map.dz && g2.players.filter(p => p.ruler).length === 16, 'se guarda y se recarga'); }
{ const a = E.createGame('KZ2', 'Ana', 'tok'); a.cfg.mode = 'mundo'; a.cfg.worldMap = 'azar'; a.cfg.worldSize = 'grande'; E.startGame(a); ok(a.map.w === 120 && !a.map.dz && !a.players.some(p => p.ruler), 'el mundo «al azar» sigue como antes'); }
const sv = fs.readFileSync(__dirname + '/../server.js', 'utf8'), h = fs.readFileSync(__dirname + '/../public/index.html', 'utf8');
ok(/startpick/.test(sv) && /startpick/.test(h) && /data-start="solo"/.test(h), 'el servidor pregunta y el cliente ofrece «grupo» o «una sola unidad»');
if (bad) { console.log(bad + ' pruebas fallaron'); process.exit(1); } console.log('\nTodo bien');
