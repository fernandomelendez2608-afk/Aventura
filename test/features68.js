// v1.90.0 — modo Civilización: era de piedra, investigación por eras, colonos que fundan ciudades, sin inventario/monstruos/mazmorras/crías, 100 unidades, victoria por diplomacia o dominación
require('./seed.js');
const fs = require('fs'), E = require('../engine.js'), S = require('../shared.js');
let bad = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) bad++; };
const mk = (nBots, extra) => { const g = E.createGame('CV' + Math.random().toString(36).slice(2, 6), 'Ana', 'tok'); g.cfg.mode = 'civ'; for (let i = 0; i < nBots; i++) E.addBot(g, i % 2 ? 'guerrero' : 'granjero'); const e = E.startGame(g); if (e) throw new Error(e); return g; };
const turn = g => { for (const p of g.players) p.ready = true; E.advanceTurn(g); };
const me = g => g.players[0], city = g => g.cities.find(c => c.owner === 0);
{
  const g = mk(2);
  ok(g.cfg.events === 'calma' && g.cfg.hero === 'no' && g.cfg.breed === 'apagado' && g.cfg.siege === 'no' && g.cfg.dn === 'no', 'Civilización fija: sin eventos, protagonista, crías, asedios ni noche');
  ok(g.creatures.length === 0 && g.dungeons.length === 0 && g.sites.length === 0, 'no hay monstruos, mazmorras ni tesoros');
  const mine = g.units.filter(u => u.o === 0 && !u.bld);
  ok(g.units.filter(u => u.o === 0 && u.bld).length === 1, 'empiezas con un constructor');
  ok(mine.length === 4 && mine.every(u => u.ck === 'garrote') && !mine.some(u => u.hero), 'empiezas en la Edad de Piedra con 4 garroteros');
  const e = E.eff(g, mine[0]); ok(e.dmg === 9 && e.def === 0 && e.maxHp === 50 && e.range === 1, 'garrotero de piedra: 9 de daño, sin armadura');
  g.cfg.wild = 'no'; for (let i = 0; i < 12; i++) turn(g);
  ok(g.creatures.length === 0 && g.dungeons.length === 0, 'con el ajuste «ninguno» no aparece ningún monstruo');
  const R = a => E.cmd(g, 0, a);
  const c = city(g);
  ok(/Civilización/.test((R({ a: 'craft', c: c.id, k: 'espada', tr: 1 }) || {}).err || '') && /Civilización/.test((R({ a: 'equip', u: mine[0].id, it: 1 }) || {}).err || ''), 'forjar y equipar no existen en este modo');
  ok(!!(R({ a: 'cls', u: mine[0].id, k: 'mago' }) || {}).err && !!(R({ a: 'dismiss', u: mine[0].id }) || {}).err, 'tampoco clases ni dejar ir');
  // investigación
  ok(!!(R({ a: 'research', k: 'bronce' }) || {}).err, 'no se puede investigar bronce sin acabar la Edad de Piedra');
  ok(!(R({ a: 'research', k: 'lanza' }) || {}).err && me(g).civ.cur === 'lanza', 'elegir una investigación');
  ok(!!(R({ a: 'recruit', c: c.id, k: 'lancero' }) || {}).err, 'el lancero no se puede reclutar antes de investigar la lanza');
  const sci = E.civSci(g, me(g)); ok(sci >= 4, 'la ciencia por turno viene de las ciudades (' + sci + ')');
  me(g).civ.rp = 0; let t0 = 0; while (!me(g).civ.t.lanza && t0++ < 40) turn(g);
  ok(me(g).civ.t.lanza && E.civFxOf(g, 0).units.includes('lancero'), 'la lanza se investiga con los turnos (' + t0 + ' turnos)');
  c.st.m = { cuero: 50, hueso: 50, hierro: 50 };
  const n0 = g.units.filter(u => u.o === 0).length, r = R({ a: 'recruit', c: c.id, k: 'lancero' });
  const nu = g.units.filter(u => u.o === 0).slice(-1)[0];
  ok(!r.err && g.units.filter(u => u.o === 0).length === n0 + 1 && nu.ck === 'lancero' && E.eff(g, nu).range === 2, 'ya se pueden reclutar lanceros (alcance 2)');
  // mejoras de la civilización: el arma sube para todas las unidades
  const g0 = mine[0]; me(g).civ.fx = { wp: 1, ar: 0, hp: 0, inc: 0, sci: 0, units: ['garrote', 'lancero'], bld: [] }; const d0 = E.eff(g, g0).dmg, df0 = E.eff(g, g0).def; me(g).civ.t.bronce = 1; me(g).civ.t.pieles = 1; me(g).civ.fx = null; me(g).civ.fx = { wp: 2, ar: 1, hp: 0, inc: 0, sci: 0, units: ['garrote', 'lancero', 'espadachin'], bld: [] };
  const e2 = E.eff(g, g0); ok(e2.dmg > d0 && Math.abs(e2.def - df0 - S.CIV.armor[1]) < 0.2, 'el bronce y las pieles mejoran a todas las unidades (' + d0 + '→' + e2.dmg + ' de daño, ' + e2.def + ' de defensa)');
  // construcciones por era
  ok(!!(R({ a: 'build', c: c.id, k: 'muralla' }) || {}).err, 'la muralla exige investigar Murallas y torres');
  me(g).civ.fx.bld = ['muralla', 'atalaya']; c.built = 0; ok(!(R({ a: 'build', c: c.id, k: 'muralla' }) || {}).err, 'tras investigarlo se puede construir');
  // eras
  const p = me(g); p.civ.t = {}; ok(E.civEra(p) === 0, 'era 0 sin tecnologías'); for (const id of Object.keys(S.CIV.techs).filter(k => S.CIV.techs[k].era === 0).slice(0, 4)) p.civ.t[id] = 1;
  ok(E.civEra(p) === 1 && E.civAvail(p).includes('bronce'), 'con 4 tecnologías de piedra pasas a la Edad del Bronce');
  const snap = E.snapshot(g, 0); ok(snap.cv && snap.cv.era === 1 && Array.isArray(snap.cv.avail) && snap.cities.find(q => q.id === c.id).rck.garrote, 'el cliente recibe la investigación y los costes por unidad');
}
// colonos y ciudades nuevas
{
  const g = mk(1), c = city(g); c.st.m = { cuero: 80, hueso: 80 };
  const R = a => E.cmd(g, 0, a);
  const r = R({ a: 'recruit', c: c.id, k: 'colono' }); const cl = g.units.find(u => u.o === 0 && u.col);
  ok(!r.err && cl && E.eff(g, cl).dmg === 0, 'se recluta un colono (no ataca)');
  ok(!!(R({ a: 'found', u: cl.id }) || {}).err, 'no se puede fundar junto a otra ciudad (distancia mínima)');
  // busca un sitio válido lejos de todas las ciudades y lo coloca ahí
  let spot = null; for (let y = 2; y < g.map.h - 2 && !spot; y++) for (let x = 2; x < g.map.w - 2 && !spot; x++) if (E.civSiteOk(g, x, y) && !g.units.some(u => u.x === x && u.y === y)) spot = { x, y };
  cl.x = spot.x; cl.y = spot.y; E.touch(g); const nc = g.cities.filter(q => q.owner === 0).length;
  ok(!(R({ a: 'found', u: cl.id }) || {}).err && g.cities.filter(q => q.owner === 0).length === nc + 1 && !g.units.includes(cl), 'el colono funda una ciudad nueva y desaparece');
  const nueva = g.cities.find(q => q.x === spot.x && q.y === spot.y); ok(nueva && nueva.owner === 0 && E.civSci(g, me(g)) > 4, 'la ciudad nueva es tuya y suma ciencia');
  let n = 0; while (n < 6) { c.st.m = { cuero: 99, hueso: 99 }; me(g).civ.food = 9999; c.built = 0; const rr = R({ a: 'recruit', c: c.id, k: 'colono' }); if (rr.err) break; n++; }
  ok(n === 3, 'máximo 3 colonos a la vez (' + n + ')');
}
// límite de 100 unidades
{
  const g = mk(1), c = city(g); c.st.m = { cuero: 9999, hueso: 9999 }; let n = 0, last = null;
  for (let i = 0; i < 130; i++) { me(g).civ.food = 9999; const r = E.cmd(g, 0, { a: 'recruit', c: c.id, k: 'garrote' }); if (r.err) { last = r.err; break; } n++; if (i % 7 === 0) for (const u of g.units.filter(x => x.o === 0)) { u.x = 1 + (u.id % 50); u.y = 1 + ((u.id / 50) | 0) % 50; } }
  const tot = g.units.filter(u => u.o === 0 && !u.bld).length;
  ok(tot === 100 && /Máximo 100/.test(last || ''), 'tope de 100 unidades (' + tot + ')');
  ok(E.snapshot(g, 0).maxUnits === 100, 'el cliente conoce el tope');
}
// bots y partida larga
{
  const g = mk(3); g.cfg.sim = true; g.cfg.wild = 'no'; let maxU = 0, spawned = 0;
  for (let t = 0; t < 120 && g.status === 'playing'; t++) { turn(g); for (const p of g.players) maxU = Math.max(maxU, g.units.filter(u => u.o === p.id).length); spawned += g.creatures.length; }
  const bots = g.players.filter(p => p.bot);
  ok(bots.filter(p => g.units.some(u => u.o === p.id)).every(p => Object.keys(p.civ.t).length >= 5), 'los bots investigan solos (' + bots.map(p => Object.keys(p.civ.t).length).join('/') + ' tecnologías)');
  ok(g.cities.length > 5 && g.players.some(p => g.cities.filter(c => c.owner === p.id && !c.cap).length >= 2), 'se fundan ciudades nuevas durante la partida (' + g.cities.length + ' en total)');
  ok(maxU <= 100 && spawned === 0, 'nunca más de 100 unidades ni criaturas (máx ' + maxU + ')');
  ok(!g.units.some(u => u.hero || (u.cls && u.cls !== undefined)) && !(g.graves || []).length, 'sin protagonistas, clases ni lápidas');
  ok(!Object.keys(g.pairs || {}).length && !g.units.some(u => u.gen), 'sin crianza');
}
// victoria diplomática y dominación total
{
  const g = mk(2); g.players.forEach(p => { p.auto = false; });
  for (const a of g.players) for (const b of g.players) if (a.id < b.id) g.dip[a.id + '-' + b.id] = 'alianza';
  let t = 0; while (g.status === 'playing' && t++ < 12) turn(g);
  ok(g.status === 'over' && g.winners && g.winners.length === 3 && t === S.CIV.hold, 'victoria diplomática: todos aliados ' + S.CIV.hold + ' turnos (' + t + ')');
  const g2 = mk(2); for (const a of g2.players) for (const b of g2.players) if (a.id < b.id) g2.dip[a.id + '-' + b.id] = 'alianza';
  turn(g2); turn(g2); const k = Object.keys(g2.dip)[0]; delete g2.dip[k]; turn(g2);
  ok(g2.status === 'playing' && !g2.civAl, 'romper la alianza reinicia la cuenta');
  const g3 = mk(2); g3.units = g3.units.filter(u => u.o === 0); g3.cities.forEach(c => { if (c.owner > 0) c.owner = null; }); turn(g3);
  ok(g3.status === 'over' && g3.winner === 0 && /Dominación total/.test(g3.events.map(e => e.text).join('|')), 'dominación total: gana el último en pie');
}
// persistencia
{
  const g = mk(1); for (let i = 0; i < 5; i++) turn(g);
  const g2 = E.deserialize(E.serialize(g));
  ok(g2.players[0].civ && JSON.stringify(g2.players[0].civ.t) === JSON.stringify(g.players[0].civ.t) && E.eff(g2, g2.units.find(u => u.o === 0 && u.ck)).dmg === E.eff(g, g.units.find(u => u.o === 0 && u.ck)).dmg, 'la partida guardada conserva la investigación');
}
const lines = fs.readFileSync(__dirname + '/../shared.js', 'utf8');
ok(S.PRESETS.some(p => p.id === 'civ' && p.cfg.mode === 'civ') && S.WORLD_OPTS.mode.o.civ, 'hay modo rápido y opción de modo Civilización');
console.log(bad ? '\n' + bad + ' pruebas fallaron' : '\nTodo bien'); process.exit(bad ? 1 : 0);
