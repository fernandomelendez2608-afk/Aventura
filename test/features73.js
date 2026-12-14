// v1.94.0 — Civilización: 8 tipos de unidad nuevos (18 en total) y sus 8 tecnologías
require('./seed.js');
const E = require('../engine.js'), S = require('../shared.js');
let bad = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) bad++; };
const C = S.CIV, turn = g => { for (const p of g.players) p.ready = true; E.advanceTurn(g); };
const NEW = ['asaltante', 'chaman', 'domador', 'samurai', 'hechicero', 'segador', 'archimago', 'sanador'];
ok(Object.keys(C.units).length === 18 && NEW.every(k => C.units[k] && S.KINDS[C.units[k].k]), '18 tipos de unidad, los 8 nuevos con un arma que existe');
const owner = {}; for (const t in C.techs) for (const u of C.techs[t].fx.units || []) owner[u] = t;
ok(Object.keys(C.units).filter(k => k !== 'garrote').every(k => owner[k]) && NEW.every(k => owner[k] && C.techs[owner[k]].era >= 0), 'cada unidad nueva se desbloquea con una tecnología');
ok([0, 1, 2, 3].every(e => Object.values(C.techs).filter(t => t.era === e).length >= 6) && Object.keys(C.techs).length === 29, '29 tecnologías, todas las eras con al menos 6');
ok(Object.values(C.units).every(u => Object.keys(u.cost).every(m => ['cuero', 'hueso', 'hierro'].includes(m))), 'solo cuestan cuero, hueso y hierro (lo que da el territorio)');
const g = E.createGame('UN1', 'Ana', 'tok'); g.cfg.mode = 'civ'; E.addBot(g, 'granjero'); E.startGame(g); g.cfg.sim = true;
const me = g.cities.find(c => c.owner === 0), p = g.players[0]; me.st.m = { cuero: 99, hueso: 99, hierro: 99 };
const stat = {}; let n = 0;
for (const k of NEW) {
  const r0 = E.cmd(g, 0, { a: 'recruit', c: me.id, k }); if (k === NEW[0]) ok(r0.err && /no has investigado/i.test(r0.err), 'sin la tecnología no se recluta: ' + (r0.err || 'SIN ERROR'));
  p.civ.t[owner[k]] = 1; p.civ.fx = E.civCalc ? E.civCalc(p.civ.t) : p.civ.fx;
}
p.civ.t = Object.fromEntries(Object.keys(C.techs).map(t => [t, 1])); p.civ.fx = E.civCalc(p.civ.t);
for (const k of NEW) { me.st.m = { cuero: 99, hueso: 99, hierro: 99 }; me.built = 0; p.civ.food = 999; const before = g.units.length; const r = E.cmd(g, 0, { a: 'recruit', c: me.id, k }); const u = g.units[g.units.length - 1];
  if (r.err || g.units.length !== before + 1 || u.ck !== k) { ok(false, 'reclutar ' + k + ': ' + (r.err || 'no apareció')); continue; } const e = E.eff(g, u); stat[k] = e; n++; }
ok(n === 8, 'las 8 unidades nuevas se reclutan con la tecnología (' + n + ')');
ok(stat.asaltante.dmg > 0 && stat.asaltante.mov > stat.segador.mov, 'el asaltante es rápido (mov ' + stat.asaltante.mov + ' vs ' + stat.segador.mov + ')');
ok(stat.chaman.range === 2 && stat.hechicero.range === 3 && stat.archimago.range === 3 && stat.domador.range === 2, 'alcances: chamán 2, hechicero 3, archimago 3, domador 2');
ok(stat.samurai.pierce > 0 && stat.hechicero.pierce > 0, 'samurái y hechicero ignoran parte de la defensa');
ok(stat.sanador.heal > 0 && stat.sanador.dmg < stat.samurai.dmg, 'el sanador cura (' + stat.sanador.heal + ') y hace poco daño');
ok(NEW.every(k => stat[k].maxHp > 0 && stat[k].dmg >= 0), 'todas tienen estadísticas válidas');
// los nombres: por arma y armadura, no nombres propios
{ const u0 = g.units.find(u => u.o === 0 && u.ck === 'garrote'), ar = g.units.find(u => u.o === 0 && u.ck === 'archimago');
  ok(/^Archimago · .* #\d+$/.test(ar.name), 'el nombre es el tipo, el arma y la armadura (' + ar.name + ')');
  p.civ.t = { }; p.civ.fx = E.civCalc({}); turn(g); ok(/^Garrotero · Piedra #\d+$/.test(g.units.find(u => u.id === u0.id).name), 'sin investigación: «Garrotero · Piedra #n»');
  p.civ.t = { bronce: 1, pieles: 1 }; p.civ.fx = E.civCalc(p.civ.t); turn(g); ok(/^Garrotero · Bronce · Pieles #\d+$/.test(g.units.find(u => u.id === u0.id).name), 'al investigar cambia sola: ' + g.units.find(u => u.id === u0.id).name);
  ok(g.units.filter(u => u.o === 0 && u.bld).every(u => /^Constructor #\d+$/.test(u.name)) && E.cmd(g, 0, { a: 'rename', u: u0.id, name: 'Pepe' }).err, 'no se pueden renombrar'); p.civ.t = Object.fromEntries(Object.keys(C.techs).map(t => [t, 1])); p.civ.fx = E.civCalc(p.civ.t); }
{ const gs = g.units.filter(u => u.o === 0 && u.ck === 'garrote'); ok(gs.length >= 4 && new Set(gs.map(u => u.name)).size === gs.length && new Set(gs.map(u => u.nm)).size === gs.length, 'cada unidad del mismo tipo lleva un número distinto (' + gs.map(u => u.name.split('#')[1]).join(', ') + ')');
  const before = gs.map(u => u.nm).join(); turn(g); ok(g.units.filter(u => u.o === 0 && u.ck === 'garrote').map(u => u.nm).join() === before, 'el número no cambia con los turnos'); }
// aura pasiva del sanador
{ const sn0 = g.units.find(u => u.o === 0 && u.ck === 'sanador'), amigo = g.units.find(u => u.o === 0 && u.ck === 'garrote'), lejos = g.units.find(u => u.o === 0 && u.ck === 'espadachin') || g.units.find(u => u.o === 0 && u.ck === 'lancero');
  g.units.filter(u => u.o === 1).forEach(u => { u.x = 0; u.y = 0; }); amigo.x = sn0.x + 1; amigo.y = sn0.y; amigo.hp = 5; const mh = E.eff(g, amigo).maxHp;
  if (lejos) { lejos.x = sn0.x + 5; lejos.y = sn0.y; lejos.hp = 5; }
  const k = sn0.hp; sn0.hp = 1; g.cfg.sim = true; E.civTick(g);
  ok(amigo.hp > 5 && amigo.hp <= mh, 'el sanador cura a los aliados que tiene al lado cada turno (+' + (amigo.hp - 5) + ')');
  ok(!lejos || lejos.hp === 5 || lejos.hp > 5 === false, 'no cura a quien está lejos');
  ok(sn0.hp === 1, 'ni se cura a sí mismo'); sn0.hp = k; }
// el bot nunca elige sanador por defecto
me.st.m = { cuero: 99, hueso: 99, hierro: 99 }; let healer = 0; for (let i = 0; i < 60; i++) if (E.civPick && E.civPick(g, p, me) === 'sanador') healer++;
ok(healer === 0, 'la elección automática no escoge sanadores');
// snapshot con costes para el cliente
const sn = E.snapshot(g, 0), cty = sn.cities.find(c => c.id === me.id); ok(NEW.every(k => cty.rck[k]), 'el cliente recibe el coste de cada unidad nueva');
// partida larga: los bots investigan y usan unidades variadas
const h = E.createGame('UN2', 'Ana', 'tok'); h.cfg.mode = 'civ'; h.cfg.sim = true; for (let i = 0; i < 6; i++) E.addBot(h, ''); E.startGame(h); for (let t = 0; t < 140; t++) turn(h);
const kinds = new Set(h.units.filter(u => u.o !== 0 && u.ck).map(u => u.ck)); ok(kinds.size >= 4, 'los bots reclutan variedad (' + [...kinds].join(', ') + ')');
{ const m = E.createGame('UN3', 'Ana', 'tok'); m.cfg.mode = 'civ'; m.cfg.sim = true; for (let i = 0; i < 2; i++) E.addBot(m, ''); E.startGame(m);
  for (const bp of m.players.filter(q => q.bot)) { bp.civ.t = Object.fromEntries(Object.keys(C.techs).map(t => [t, 1])); bp.civ.fx = E.civCalc(bp.civ.t); for (const c of m.cities.filter(c => c.owner === bp.id)) c.st.m = { cuero: 999, hueso: 999, hierro: 999 }; }
  for (let t = 0; t < 40; t++) { for (const c of m.cities.filter(c => c.owner > 0)) c.st.m = { cuero: 999, hueso: 999, hierro: 999 }; turn(m); }
  const cnt = id => m.units.filter(u => u.o === id && u.ck === 'sanador').length, n1 = cnt(1), n2 = cnt(2);
  ok(n1 + n2 >= 1 && n1 <= 3 && n2 <= 3, 'los bots con Medicina reclutan sanadores, máximo 3 (' + n1 + ' y ' + n2 + ')'); }
const h2 = E.deserialize(E.serialize(h)); ok(h2.units.length === h.units.length, 'se guarda y recupera');
console.log(bad ? '\n' + bad + ' pruebas fallaron' : '\nTodo bien'); process.exit(bad ? 1 : 0);
