// v1.98.0 — Civilización: comida, edificios nuevos y unidades únicas por civilización
require('./seed.js');
const E = require('../engine.js'), S = require('../shared.js');
let bad = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) bad++; };
const turn = g => { for (const p of g.players) p.ready = true; E.advanceTurn(g); };
const mk = (nat) => { const g = E.createGame('FD1', 'Ana', 'tok'); g.cfg.mode = 'civ'; E.addBot(g, 'sabio'); E.addBot(g, 'granjero'); if (nat) E.civSetNation(g, 0, nat); E.startGame(g); g.cfg.sim = true; return g; };
const g = mk('romanos'), p = g.players[0], cv = p.civ, F = S.CIV.food;
ok(cv.food === F.start, 'empiezas con ' + F.start + ' de comida');
// producción de casillas
const f0 = cv.food; turn(g); const sn = E.snapshot(g, 0).cv;
ok(sn.fg !== 0 && sn.fu > 0 && cv.fg > -5, 'cada turno suma la comida del territorio y resta lo que comen tus unidades (neto ' + sn.fg + ', comen ' + sn.fu + ')');
const cap = g.cities.find(c => c.owner === 0 && c.cap); ok(cap.fy > 2, 'la capital produce comida por sus casillas (' + cap.fy + ')');
ok(Object.values(F.tile).every(t => t.comida || t.hueso) && ['g', 'f', 'h', 'm', 'd', 'w'].every(t => F.tile[t]), 'todas las casillas habituales dan comida o huesos');
// huesos de las casillas
cap.pa = {}; cap.st.m.hueso = 0; const before = cap.st.m.hueso; for (let i = 0; i < 6; i++) turn(g); ok((cap.st.m.hueso || 0) > before, 'las casillas de monte y bosque dan huesos a la ciudad');
// puntos de interés
ok(S.CIV.res.fertil.m === 'comida' && S.CIV.res.manada.m === 'comida' && S.CIV.res.fertil.y > 3 * F.tile.g.comida * 3, 'valles y manadas dan mucha más comida que una casilla');
ok(g.pois.some(q => q.r === 'fertil' || q.r === 'manada'), 'hay valles o manadas repartidos por el mapa');
// reclutar cuesta comida
const c0 = g.cities.find(c => c.owner === 0), R = a => E.cmd(g, 0, a);
c0.st.m = { cuero: 99, hueso: 99, hierro: 99 }; c0.built = 0; cv.food = 0; let r = R({ a: 'recruit', c: c0.id, k: 'garrote' });
ok(!!r.err && /comida/i.test(r.err), 'sin comida no se recluta (' + (r.err || '') + ')');
cv.food = 50; const n0 = g.units.filter(u => u.o === 0).length; r = R({ a: 'recruit', c: c0.id, k: 'garrote' });
ok(!r.err && cv.food < 50 && g.units.filter(u => u.o === 0).length === n0 + 1, 'con comida se recluta y se gasta (' + cv.food.toFixed(1) + ')');
ok(E.snapshot(g, 0).cities.find(c => c.id === c0.id).rfd.garrote >= 1, 'el cliente ve el coste en comida');
// hambre
cv.food = 0; for (const c of g.cities.filter(c => c.owner === 0)) c.fy = 0;
for (const c of g.cities) if (c.owner === 0) c.pop = 1; const hp0 = g.units.filter(u => u.o === 0 && !u.bld).map(u => u.hp);
cv.food = -1; // fuerza déficit en el siguiente turno quitando la producción
const T = S.CIV.food; const saveTile = T.tile; S.CIV.food.tile = {}; S.CIV.food.city = 0; S.CIV.food.cap = 0; turn(g); S.CIV.food.tile = saveTile; S.CIV.food.city = 1; S.CIV.food.cap = 1;
ok(E.snapshot(g, 0).cv.hun === 1, 'sin comida hay hambre');
ok(g.events.some(e => /Hambre/.test(e.text) && e.to && e.to.includes(0)), 'se avisa del hambre (las unidades pierden vida)');
// crecimiento
const g2 = mk(); const p2 = g2.players[0], city = g2.cities.find(c => c.owner === 0 && c.cap); p2.civ.food = 200; turn(g2);
ok(city.pop === 2, 'con comida de sobra la ciudad crece (' + city.pop + ')');
const cu0 = 0; city.pop = 1; const cul = city.cul = 0; turn(g2); const gain1 = city.cul; city.pop = 5; city.cul = 0; p2.civ.food = 0; turn(g2); ok(city.cul > gain1, 'más población → más cultura por turno');
const sci1 = E.civSci(g2, p2); city.pop = 8; ok(E.civSci(g2, p2) > sci1, 'más población → más ciencia');
// edificios nuevos
const nb = ['granero', 'biblioteca', 'templo', 'acueducto', 'mina', 'cazadero'];
ok(nb.every(k => S.BUILDINGS[k] && S.BUILDINGS[k].civ && S.BUILD_ORDER.includes(k) && S.BUILDINGS[k].cost.length === S.bMax(k)), 'seis edificios nuevos solo de Civilización');
ok(nb.every(k => Object.values(S.CIV.techs).some(t => (t.fx.bld || []).includes(k))), 'cada uno se desbloquea con una tecnología');
{ const gg = mk(); const q = gg.players[0]; q.civ.t = { cuchillos: 1 }; q.civ.fx = E.civCalc({ lanza: 1, pastoreo: 1, escritura: 1, chamanismo: 1, comercio: 1, hierro: 1 }, {}, q.nat); const ci = gg.cities.find(c => c.owner === 0);
  ci.st.m = { cuero: 999, hueso: 999, hierro: 999 }; for (const k of nb) { ci.built = 0; const rr = E.cmd(gg, 0, { a: 'build', c: ci.id, k }); ok(!rr.err && ci.b[k] === 1, 'se construye ' + S.BUILDINGS[k].n + (rr.err ? ' (' + rr.err + ')' : '')); }
  ci.b = { biblioteca: 3 }; ci.pop = 1; const s0 = E.civSci(gg, q); ci.b = {}; ok(s0 - E.civSci(gg, q) === 4.5 * (1 + E.civFxOf(gg, 0).scp), 'la biblioteca da +1,5 de ciencia por nivel');
  ci.b = { templo: 2 }; ci.cul = 0; const cc = ci.cul; E.advanceTurn; ci.b = { granero: 2 }; gg.g = 1; // granero: +50% comida
  ci.b = {}; turn(gg); const y0 = ci.fy; ci.b = { granero: 2 }; turn(gg); ok(ci.fy > y0 * 1.3, 'el granero aumenta la comida de la ciudad (' + y0.toFixed(1) + ' → ' + ci.fy.toFixed(1) + ')');
  ci.b = { mina: 2, cazadero: 1 }; const inc = E.snapshot(gg, 0).cities.find(c => c.id === ci.id).inc; ok(inc.hierro > 0.7 && inc.cuero > 0.3, 'la mina y la cabaña de caza producen materiales'); }
// unidades únicas
ok(S.NATIONS.every(n => n.uu && S.CIV.units[n.uu.base] && Object.keys(n.uu.m).length >= 1 && n.uu.n && n.uu.e), '41 unidades únicas, cada una sobre una unidad base');
ok(new Set(S.NATIONS.map(n => n.uu.n)).size === 41, 'todas con nombre propio');
const gr = mk('griegos'), pg = gr.players[0], cg = gr.cities.find(c => c.owner === 0); pg.civ.t = { lanza: 1 }; pg.civ.fx = E.civCalc(pg.civ.t, {}, 'griegos'); pg.civ.food = 99; cg.st.m = { cuero: 99, hueso: 99 }; cg.built = 0;
E.cmd(gr, 0, { a: 'recruit', c: cg.id, k: 'lancero' }); const hop = gr.units.filter(u => u.o === 0).slice(-1)[0];
ok(hop.ck === 'lancero' && hop.un === 'griegos' && /Hoplita/.test(hop.name), 'los griegos reclutan Hoplitas en lugar de Lanceros (' + hop.name + ')');
cg.st.m = { cuero: 99, hueso: 99 }; const gx = mk('mongoles'); const pm = gx.players[0], cm = gx.cities.find(c => c.owner === 0); pm.civ.t = { lanza: 1 }; pm.civ.fx = E.civCalc(pm.civ.t, {}, 'mongoles'); pm.civ.food = 99; cm.st.m = { cuero: 99, hueso: 99 };
E.cmd(gx, 0, { a: 'recruit', c: cm.id, k: 'lancero' }); const lan = gx.units.filter(u => u.o === 0).slice(-1)[0]; ok(!lan.un && /Lancero/.test(lan.name), 'otra civilización recluta el Lancero normal');
const base = E.eff(gr, Object.assign({}, hop, { un: null })), uq = E.eff(gr, hop);
ok(uq.def - base.def >= 2.5 && uq.maxHp > base.maxHp, 'el Hoplita tiene más defensa y vida que un Lancero normal (' + base.def + '→' + uq.def + ', ' + base.maxHp + '→' + uq.maxHp + ')');
ok(E.snapshot(gr, 0).mine.find(u => u.id === hop.id).un === 'griegos', 'el cliente sabe que es una unidad única');
const g3 = E.deserialize(E.serialize(gr)); ok(g3.units.find(u => u.id === hop.id).un === 'griegos' && g3.players[0].civ.food === gr.players[0].civ.food, 'se guarda y se recarga');
// bots: no se quedan sin comida para siempre ni revientan
const gb = mk(); for (let i = 0; i < 60; i++) turn(gb); const bots = gb.players.filter(b => b.bot);
ok(bots.every(b => b.civ.food >= 0) && bots.some(b => gb.units.filter(u => u.o === b.id).length > 4), 'los bots comen y reclutan en una partida larga');
ok(gb.cities.some(c => (c.pop || 1) > 1), 'las ciudades crecen en una partida larga (' + gb.cities.map(c => c.pop || 1).join(',') + ')');
if (bad) { console.log(bad + ' pruebas fallaron'); process.exit(1); } console.log('\nTodo bien');
