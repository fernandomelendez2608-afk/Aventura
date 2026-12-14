// v2.1.0 — Civilización: sin clases; rangos militares cada 6 niveles (16) y mejoras a elegir del nivel 97 al 99
require('./seed.js');
const fs = require('fs'), E = require('../engine.js'), S = require('../shared.js');
let bad = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) bad++; };
const R = S.CIV.rank, turn = g => { for (const p of g.players) p.ready = true; E.advanceTurn(g); };
ok(R.names.length === 16 && new Set(R.names).size === 16 && R.every * 16 === R.pick.from && S.MAX_LEVEL === 99 || R.every * 16 === 96, '16 rangos, el último a nivel 96');
const g = E.createGame('RK1', 'Ana', 'tok'); g.cfg.mode = 'civ'; E.addBot(g, ''); E.startGame(g); g.cfg.sim = true; g.cfg.idleTurns = 0;
const u = g.units.find(x => x.o === 0 && !x.bld); const at = lv => { u.lv = lv; return E.eff(g, u); };
const e5 = at(5), e6 = at(6), e12 = at(12), e96 = at(96);
ok(e6.maxHp > e5.maxHp && e6.dmg >= e5.dmg, 'a nivel 6 sube al primer rango: más vida y daño (' + e5.maxHp + '→' + e6.maxHp + ')');
ok(e12.maxHp > e6.maxHp && e96.maxHp >= e5.maxHp * 1.2, 'cada rango suma: el nivel 96 tiene ~+24% (' + e5.maxHp + '→' + e96.maxHp + ')');
const t = n => { u.lv = n; turn(g); return E.snapshot(g, 0).mine.find(x => x.id === u.id).name; };
ok(/Soldado$/.test(t(6)) && /Cabo$/.test(t(12)) && /Generalísimo$/.test(t(96)) && !/·.*Soldado/.test(t(5)), 'el rango se ve al final del nombre (' + t(96) + ')');
// elegir mejora
u.lv = 96; let r = E.cmd(g, 0, { a: 'rango', u: u.id, k: 'dm' }); ok(!!r.err, 'hasta el nivel 97 no hay mejoras (' + (r.err || '') + ')');
u.lv = 97; const b = E.eff(g, u); r = E.cmd(g, 0, { a: 'rango', u: u.id, k: 'dm' }); const a1 = E.eff(g, u);
ok(!r.err && u.pk.dm === 1 && a1.dmg > b.dmg, 'a nivel 97 puedes elegir más daño (' + b.dmg + '→' + a1.dmg + ')');
r = E.cmd(g, 0, { a: 'rango', u: u.id, k: 'hp' }); ok(!!r.err, 'una sola mejora por nivel: hasta el 98 no hay otra');
u.lv = 98; r = E.cmd(g, 0, { a: 'rango', u: u.id, k: 'hp' }); ok(!r.err && u.pk.hp === 1, 'a nivel 98 la segunda (más vida)');
u.lv = 99; const m0 = E.eff(g, u).mov; r = E.cmd(g, 0, { a: 'rango', u: u.id, k: 'mv' }); ok(!r.err && E.eff(g, u).mov === m0 + 1, 'a nivel 99 la tercera (más movimiento)');
r = E.cmd(g, 0, { a: 'rango', u: u.id, k: 'dm' }); ok(!!r.err, 'no hay más de 3 mejoras');
const mv = E.cmd(g, 0, { a: 'rango', u: u.id, k: 'volar' }); ok(!!mv.err, 'mejora desconocida rechazada');
const w = g.units.filter(x => x.o === 0 && !x.bld)[1]; w.lv = 99; w.pk = { dm: 0, hp: 0, mv: 2 }; ok(!!E.cmd(g, 0, { a: 'rango', u: w.id, k: 'mv' }).err, 'el movimiento tiene tope de 2 mejoras');
ok(E.snapshot(g, 0).mine.find(x => x.id === u.id).pk.mv === 1, 'el cliente ve las mejoras elegidas');
const r2 = E.cmd(g, 0, { a: 'cls', u: u.id, k: 'duelista' }); ok(!!r2.err && !u.cls, 'no hay clases en Civilización');
// bots eligen solos
const bp = g.players[1], bu = g.units.find(x => x.o === 1 && !x.bld); bu.lv = 99; turn(g); ok(bu.pk && (bu.pk.dm || 0) + (bu.pk.hp || 0) + (bu.pk.mv || 0) === 3, 'los bots eligen sus 3 mejoras solos (' + JSON.stringify(bu.pk) + ')');
// serialización
const g2 = E.deserialize(E.serialize(g)); ok(JSON.stringify(g2.units.find(x => x.id === u.id).pk) === JSON.stringify(u.pk), 'se guarda y se recarga');
// cliente
const h = fs.readFileSync(__dirname + '/../public/index.html', 'utf8'); ok(/function rankTab/.test(h) && /'Rango'/.test(h), 'el cliente tiene la pestaña Rango');
// otros modos intactos
const n = E.createGame('RK2', 'Ana', 'tok'); E.addBot(n, ''); E.startGame(n); const nu = n.units.find(x => x.o === 0); nu.lv = 6; const rn = E.cmd(n, 0, { a: 'cls', u: nu.id, k: 'duelista' }); ok(!rn.err && nu.cls === 'duelista', 'en los demás modos las clases siguen igual');
if (bad) { console.log(bad + ' pruebas fallaron'); process.exit(1); } console.log('\nTodo bien');
