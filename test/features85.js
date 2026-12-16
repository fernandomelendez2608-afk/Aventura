// v2.2.1 — Civilización: bandidos y criaturas salvajes que dan experiencia
require('./seed.js');
const fs = require('fs'), E = require('../engine.js'), S = require('../shared.js');
let bad = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) bad++; };
const turn = g => { g.players[0].auto = false; g.players[0].idle = 0; for (const p of g.players) p.ready = true; E.advanceTurn(g); };
const mk = (bots, wild) => { const g = E.createGame('WL' + Math.random(), 'Ana', 'tok'); g.cfg.mode = 'civ'; for (let i = 0; i < bots; i++) E.addBot(g, ''); if (wild) g.cfg.wild = wild; E.startGame(g); g.cfg.idleTurns = 0; return g; };
ok(S.WORLD_OPTS.wild && S.WORLD_OPTS.wild.def === 'normal' && Object.keys(S.WORLD_OPTS.wild.o).join() === 'no,poca,normal,mucha', 'ajuste de lobby: bandidos y criaturas');
{ const g = mk(1, 'no'); for (let i = 0; i < 10; i++) turn(g); ok(g.creatures.length === 0, 'con «Ninguno» no aparece nada'); }
{ const g = mk(3); const hum = g.players[0]; g.cfg.sim = false; for (const p of g.players.filter(x => x.bot)) p.bot = false; // sin bots que cacen
  let first = null; for (let i = 0; i < 6; i++) { turn(g); if (!first && g.creatures.length) first = g.creatures.map(c => ({ x: c.x, y: c.y })); }
  ok(g.creatures.length >= 2, 'desde el turno 3 aparecen criaturas (' + g.creatures.length + ')');
  const cap = Math.max(3, Math.round(g.players.length * 0.7)); ok(g.creatures.length <= cap + 3, 'respeta el tope (' + g.creatures.length + '/' + cap + ')');
  ok(first && first.every(c => !g.cities.some(ci => Math.max(Math.abs(ci.x - c.x), Math.abs(ci.y - c.y)) < 7)), 'nacen lejos de las ciudades'); }
// matar a una criatura: experiencia, comida y botín en la capital
{ const g = mk(1, 'no'); const u = g.units.find(x => x.o === 0 && !x.bld), cap = g.cities.find(c => c.owner === 0 && c.cap), cv = g.players[0].civ;
  const cr = E.spawnCreature ? E.spawnCreature(g, 'bandido', u.x + 1, u.y, 3) : null;
  if (!cr) ok(false, 'spawnCreature exportada');
  else { cv.food = 10; const xp0 = u.xp, lv0 = u.lv, h0 = Object.assign({}, cap.st.m), k0 = g.players[0].stats.kills; cr.hp = 1; g.creatures.includes(cr);
    E.killCreature(g, cr, u);
    ok(g.players[0].stats.kills === k0 + 1 && !g.creatures.includes(cr), 'cuenta como baja');
    ok(u.lv > lv0 || u.xp > xp0, 'la unidad gana experiencia (x2 en este modo)');
    ok(cv.food > 10, 'la carne suma comida (+' + (cv.food - 10) + ')');
    ok(Object.keys(cap.st.m).some(m => (cap.st.m[m] || 0) > (h0[m] || 0)) && !u.inv.m.hierro, 'el botín va al almacén de la capital, no a la mochila'); } }
// bandidos en campamento y más fuertes con el tiempo
{ const g = mk(1, 'mucha'); g.cfg.sim = true; g.turn = 50; let camps = 0; for (let i = 0; i < 40; i++) { g.creatures.length = 0; g.turn = 58; g.players.forEach(p => p.ready = true); E.advanceTurn(g); if (g.creatures.filter(c => c.t === 'bandido').length >= 3) camps++; }
  ok(camps >= 1, 'hay campamentos de 3 bandidos (' + camps + ' de 40 intentos)'); }
{ const a = mk(2), b = mk(2); a.turn = 3; b.turn = 100; a.creatures.length = 0; b.creatures.length = 0; for (let i = 0; i < 4; i++) { a.turn = 3 + i * 2; a.players.forEach(p => p.ready = true); E.advanceTurn(a); b.turn = 100 + i * 2; b.players.forEach(p => p.ready = true); E.advanceTurn(b); }
  const mx = g => Math.max(0, ...g.creatures.map(c => c.lv)); ok(mx(b) > mx(a), 'más tarde nacen más fuertes (' + mx(a) + ' → ' + mx(b) + ')'); }
// los bots cazan y suben de nivel
{ const g = mk(5); g.cfg.sim = true; for (let i = 0; i < 70; i++) turn(g); const k = g.players.filter(p => p.bot).reduce((a, p) => a + p.stats.kills, 0); ok(k >= 5, 'los bots cazan criaturas para subir de nivel (' + k + ' bajas)'); }
{ const g = mk(1); for (let i = 0; i < 6; i++) turn(g); const g2 = E.deserialize(E.serialize(g)); ok(g2.creatures.length === g.creatures.length && g2.cfg.wild === 'normal', 'se guarda y se recarga'); }
const h = fs.readFileSync(__dirname + '/../public/index.html', 'utf8'); ok(/wild: \['civ'\]/.test(h), 'el ajuste solo se muestra en Civilización');
if (bad) { console.log(bad + ' pruebas fallaron'); process.exit(1); } console.log('\nTodo bien');
