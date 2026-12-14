// v2.0.0 — Civilización: maravillas nacionales (edificios únicos por imperio)
require('./seed.js');
const E = require('../engine.js'), S = require('../shared.js');
let bad = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) bad++; };
const turn = g => { if (g.players[0] && !g.players[0].bot) { g.players[0].auto = false; g.players[0].idle = 0; } for (const p of g.players) p.ready = true; E.advanceTurn(g); };
const NW = S.NWONDERS, ids = Object.keys(NW);
ok(ids.length === 10 && ids.every(k => NW[k].n && NW[k].e && NW[k].txt && S.BUILDINGS[k] && S.BUILDINGS[k].nw && S.BUILDINGS[k].civ && S.bMax(k) === 1 && S.BUILD_ORDER.includes(k)), '10 maravillas nacionales, cada una un edificio de nivel único');
ok(ids.every(k => S.CIV.techs[NW[k].tech] && S.CIV.techs[NW[k].tech].fx.bld.includes(k)), 'cada una se desbloquea con una tecnología');
ok(ids.every(k => !S.WONDERS[k]) && new Set(ids.map(k => NW[k].n)).size === 10, 'no se confunden con las maravillas del mundo');
const g = E.createGame('NW1', 'Ana', 'tok'); g.cfg.mode = 'civ'; for (let i = 0; i < 3; i++) E.addBot(g, ''); E.startGame(g); g.cfg.sim = true; g.cfg.idleTurns = 0;
const p = g.players[0], cv = p.civ, c1 = g.cities.find(c => c.owner === 0 && c.cap); c1.st.m = { cuero: 999, hueso: 999, hierro: 999 };
let r = E.cmd(g, 0, { a: 'build', c: c1.id, k: 'academia' }); ok(!!r.err && /investigado/.test(r.err), 'sin la tecnología no se puede construir');
cv.t = Object.fromEntries(Object.keys(S.CIV.techs).map(k => [k, 1])); cv.fx = E.civCalc(cv.t, cv.cl, p.nat, cv.wn); for (const c of g.cities) c.pop = 8;
const base = Object.assign({}, E.civFxOf(g, 0)); const sci0 = E.civSci(g, p);
r = E.cmd(g, 0, { a: 'build', c: c1.id, k: 'academia' }); ok(!r.err && c1.b.academia === 1 && c1.st.m.cuero <= 999 - 30, 'se construye la Academia Nacional (cuesta 30🟫 25🦴 20⛓️)');
turn(g); const fx = E.civFxOf(g, 0);
ok((cv.wn || []).includes('academia') && Math.abs(fx.scp - base.scp - 0.20) < 1e-9, 'da +20% de investigación a todo el país (' + (fx.scp - base.scp).toFixed(2) + ')');
ok(E.snapshot(g, 0).cv.wn.includes('academia'), 'el cliente la ve');
ok(g.events.some(e => /maravilla nacional: Academia Nacional/.test(e.text)), 'se anuncia');
// bono local
c1.b = {}; c1.cul = 0; turn(g); const g0 = c1.cul; c1.b = { palacio: 1 }; c1.cul = 0; turn(g); ok(c1.cul > g0 + 3, 'la ciudad con maravilla gana +4 de cultura por turno (' + g0.toFixed(1) + ' → ' + c1.cul.toFixed(1) + ')');
c1.b = {}; const s1 = E.civSci(g, p); c1.b = { observatorio: 1 }; ok(Math.abs(E.civSci(g, p) - s1 - 2 * (1 + E.civFxOf(g, 0).scp)) < 1e-6, '+2 de ciencia en su ciudad');
c1.b = { academia: 1 };
// solo una por imperio
const c2 = { ...g.cities.find(c => c.owner === 0 && c !== c1) }; let second = g.cities.find(c => c.owner === 0 && c.id !== c1.id);
if (!second) { second = g.cities.find(c => c.owner === 0); }
const city2 = g.cities.find(c => c.owner === 0 && c.id !== c1.id) || (() => { const n = JSON.parse(JSON.stringify(c1)); n.id = 9001; n.cap = false; n.b = {}; n.x = c1.x + 6; n.y = c1.y; g.cities.push(n); return n; })();
city2.st.m = { cuero: 999, hueso: 999, hierro: 999 }; city2.built = 0; r = E.cmd(g, 0, { a: 'build', c: city2.id, k: 'academia' }); ok(!!r.err && /solo puede haber una/.test(r.err), 'no se puede repetir en otra ciudad del mismo imperio');
city2.built = 0; r = E.cmd(g, 0, { a: 'build', c: city2.id, k: 'palacio' }); ok(!r.err && city2.b.palacio === 1, 'pero sí una distinta');
// otro jugador puede tener la misma
const o = g.players[1], oc = g.cities.find(c => c.owner === 1); o.civ.t = Object.fromEntries(Object.keys(S.CIV.techs).map(k => [k, 1])); o.civ.fx = E.civCalc(o.civ.t, o.civ.cl, o.nat, o.civ.wn); oc.st.m = { cuero: 999, hueso: 999, hierro: 999 }; oc.built = 0;
r = E.cmd(g, 1, { a: 'build', c: oc.id, k: 'academia' }); ok(!r.err, 'cada imperio puede tener su propia copia');
// perderla al perder la ciudad
c1.owner = 1; turn(g); ok(!(cv.wn || []).includes('academia') && (o.civ.wn || []).includes('academia'), 'si te quitan la ciudad, pierdes el bono y lo gana el conquistador');
const g2 = E.deserialize(E.serialize(g)); ok(JSON.stringify(g2.players[0].civ.wn) === JSON.stringify(g.players[0].civ.wn), 'se guarda y se recarga');
const gb = E.createGame('NW2', 'Ana', 'tok'); gb.cfg.mode = 'civ'; for (let i = 0; i < 4; i++) E.addBot(gb, ''); E.startGame(gb); gb.cfg.sim = true; gb.cfg.idleTurns = 0; for (let i = 0; i < 200; i++) turn(gb);
const got = gb.players.filter(b => b.bot).map(b => (b.civ.wn || []).filter(id => S.NWONDERS[id]).length); ok(got.some(n => n > 0), 'los bots construyen maravillas nacionales en una partida larga (' + got.join(',') + ')');
if (bad) { console.log(bad + ' pruebas fallaron'); process.exit(1); } console.log('\nTodo bien');
