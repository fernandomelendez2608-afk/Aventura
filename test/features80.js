// v1.99.0 — Civilización: maravillas del mundo
require('./seed.js');
const E = require('../engine.js'), S = require('../shared.js');
let bad = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) bad++; };
const turn = g => { if (g.players[0] && !g.players[0].bot) { g.players[0].auto = false; g.players[0].idle = 0; } for (const p of g.players) p.ready = true; E.advanceTurn(g); };
const W = S.WONDERS;
ok(Object.keys(W).length === 12 && Object.values(W).every(w => w.n && w.e && Object.keys(w.fx).length >= 1 && w.txt) && new Set(Object.values(W).map(w => w.n)).size === 12, '12 maravillas con nombre y bonos');
ok(Object.keys(W).every(id => S.CIV.res['w_' + id] && S.CIV.res['w_' + id].wd === id && S.CIV.res['w_' + id].w === 0), 'cada una es un punto de interés especial (no sale al azar)');
const g = E.createGame('WN1', 'Ana', 'tok'); g.cfg.mode = 'civ'; for (let i = 0; i < 8; i++) E.addBot(g, ''); E.startGame(g); g.cfg.sim = true; g.cfg.idleTurns = 0;
const ws = g.pois.filter(q => S.CIV.res[q.r].wd);
ok(ws.length === 3 && new Set(ws.map(q => q.r)).size === ws.length, 'con 9 jugadores hay 3 maravillas, todas distintas (' + ws.map(q => q.r).join(',') + ')');
ok(ws.every((q, i) => ws.every((r, j) => i === j || S.cheb(q, r) >= 8)), 'están separadas por el mapa');
ok(ws.every(q => 'gfh'.includes(g.map.t.charAt(q.y * g.map.w + q.x)) && !g.cities.some(c => S.cheb(c, q) < 3)), 'en terreno válido y lejos de las ciudades');
{ const big = E.createGame('WN2', 'Ana', 'tok'); big.cfg.mode = 'civ'; for (let i = 0; i < 40; i++) E.addBot(big, ''); E.startGame(big); ok(big.pois.filter(q => S.CIV.res[q.r].wd).length === 12, 'con 41 jugadores aparecen las 12'); }
// conquistar una maravilla
const me = g.cities.find(c => c.owner === 0), p = g.players[0], cv = p.civ, q = ws[0], id = S.CIV.res[q.r].wd;
q.x = me.x; q.y = me.y + 3; g.map.t = g.map.t.substring(0, q.y * g.map.w + q.x) + 'g' + g.map.t.substring(q.y * g.map.w + q.x + 1); q.o = null; q.imp = 0; g._trk = null; me.cul = 80; for (const c of g.cities) c.pop = 8;
turn(g); ok(q.o === 0 && !(cv.wn || []).length, 'tu territorio la alcanza pero sin levantarla no da nada');
const base = Object.assign({}, E.civFxOf(g, 0));
// el constructor la levanta
const b = g.units.find(u => u.o === 0 && u.bld); b.x = q.x; b.y = q.y; b.mp = 3; b.bt = -1; me.st.m = { cuero: 2, hueso: 2, hierro: 0 };
let r = E.cmd(g, 0, { a: 'cbuild', u: b.id }); ok(!!r.err && /Faltan materiales/.test(r.err), 'la maravilla cuesta mucho más que una mejora normal (' + (r.err || '') + ')');
me.st.m = { cuero: 99, hueso: 99, hierro: 99 }; r = E.cmd(g, 0, { a: 'cbuild', u: b.id }); ok(!r.err && q.imp === 1 && me.st.m.cuero <= 99 - 14 + 2, 'con materiales se levanta (cuesta 14🟫 12🦴 8⛓️)');
turn(g); const fx = E.civFxOf(g, 0), Wd = W[id];
ok((cv.wn || []).includes(id) && Object.keys(Wd.fx).every(k => Math.abs(fx[k] - base[k] - Wd.fx[k]) < 1e-9), 'ya tienes la maravilla y sus bonos (' + Wd.n + ': ' + Wd.txt + ')');
ok(E.snapshot(g, 0).cv.wn.includes(id), 'el cliente la ve');
ok(g.events.some(e => /tiene la maravilla/.test(e.text) && e.text.includes(Wd.n)), 'se anuncia a todos');
// perderla: otro jugador con más cultura en la ciudad más cercana
const rival = g.cities.find(c => c.owner === 1); rival.x = q.x + 1; rival.y = q.y; rival.cul = 9999; for (const c of g.cities) if (c.id !== rival.id && c.owner !== 1 && S.cheb(c, q) === S.cheb(rival, q)) c.cul = 0; g._trk = null; turn(g);
ok(q.o === 1 && !(cv.wn || []).includes(id) && Math.abs(E.civFxOf(g, 0)[Object.keys(Wd.fx)[0]] - base[Object.keys(Wd.fx)[0]]) < 1e-9, 'si el territorio pasa a otro, pierdes los bonos y él los gana');
ok(g.events.some(e => /pierde la maravilla/.test(e.text)), 'se anuncia que la pierdes');
const g2 = E.deserialize(E.serialize(g)); ok(JSON.stringify(g2.players[1].civ.wn) === JSON.stringify(g.players[1].civ.wn), 'se guarda y se recarga');
// los bots las levantan
const gb = E.createGame('WN3', 'Ana', 'tok'); gb.cfg.mode = 'civ'; for (let i = 0; i < 5; i++) E.addBot(gb, ''); E.startGame(gb); gb.cfg.sim = true; gb.cfg.idleTurns = 0;
for (let i = 0; i < 120; i++) turn(gb);
ok(gb.pois.some(q => S.CIV.res[q.r].wd && q.o !== null), 'en una partida larga alguien se hace con una maravilla (' + gb.pois.filter(q => S.CIV.res[q.r].wd).map(q => q.r.slice(2) + ':' + q.o + (q.imp ? '✓' : '')).join(' ') + ')');
if (bad) { console.log(bad + ' pruebas fallaron'); process.exit(1); } console.log('\nTodo bien');
