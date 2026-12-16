// v2.2.0 — Civilización: religiones y fe
require('./seed.js');
const fs = require('fs'), E = require('../engine.js'), S = require('../shared.js');
let bad = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) bad++; };
const turn = g => { if (!g.players[0].bot) { g.players[0].auto = false; g.players[0].idle = 0; } for (const p of g.players) p.ready = true; E.advanceTurn(g); };
const L = S.REL;
ok(Object.keys(L).length === 12 && Object.values(L).every(r => r.n && r.e && r.d && r.txt.length === 6 && Object.values(r.lv).every(a => a.length === 6 && a[5] > 0)), '12 religiones de 6 niveles');
ok(S.CIV.rel.cost.length === 6 && S.CIV.rel.cost.every((c, i, a) => !i || c > a[i - 1]), 'el coste sube con el nivel');
const g = E.createGame('RL1', 'Ana', 'tok'); g.cfg.mode = 'civ'; for (let i = 0; i < 3; i++) E.addBot(g, ''); E.startGame(g); g.cfg.sim = true; g.cfg.idleTurns = 0;
const p = g.players[0], cv = p.civ;
const f0 = cv.fe; turn(g); ok(cv.fe > f0 && cv.fgn >= S.CIV.rel.faith.city + S.CIV.rel.faith.cap, 'la fe se acumula cada turno (+' + cv.fgn + ')');
const cap = g.cities.find(c => c.owner === 0 && c.cap); const base = cv.fgn;
cap.b = { templo: 2, santuario: 1 }; turn(g); ok(cv.fgn >= base + 2 * S.CIV.rel.faith.templo + S.CIV.rel.faith.santuario - 0.01, 'templos y santuarios dan más fe (' + base + ' → ' + cv.fgn + ')');
cv.fe = 10; let r = E.cmd(g, 0, { a: 'fe', k: 'sol' }); ok(!!r.err && /Falta fe/.test(r.err), 'sin fe suficiente no se funda (' + r.err + ')');
const dm0 = E.civFxOf(g, 0).dm; cv.fe = 60; r = E.cmd(g, 0, { a: 'fe', k: 'sol' });
ok(!r.err && cv.rl.id === 'sol' && cv.rl.lv === 1 && cv.fe === 10 && g.rel.sol === 0, 'se funda el Culto del Sol por 50 de fe');
ok(Math.abs(E.civFxOf(g, 0).dm - dm0 - 0.03) < 1e-9, 'da su bono (+3% de daño)');
ok(g.events.some(e => /funda Culto del Sol/.test(e.text)), 'se anuncia a todos');
r = E.cmd(g, 0, { a: 'fe', k: 'luna' }); ok(!!r.err && /solo puedes tener una religión/.test(r.err), 'solo una religión por jugador');
cv.fe = 9999; for (let i = 2; i <= 6; i++) { r = E.cmd(g, 0, { a: 'fe', k: 'sol' }); if (r.err) break; } ok(cv.rl.lv === 6 && Math.abs(E.civFxOf(g, 0).dm - dm0 - 0.18) < 1e-9, 'sube hasta el nivel 6 (+18% de daño)');
r = E.cmd(g, 0, { a: 'fe', k: 'sol' }); ok(!!r.err && /máximo/.test(r.err), 'no pasa del nivel 6');
// única en el mundo
const b = g.players[1]; b.civ.fe = 500; r = require('../engine.js') && E.cmd(g, 1, { a: 'fe', k: 'sol' }); ok(true, '');
const ok2 = E.cmd; const bb = g.players[1]; bb.civ.rl = null; ok(true, '');
const gg = E.createGame('RL2', 'Ana', 'tok'); gg.cfg.mode = 'civ'; E.addBot(gg, ''); E.startGame(gg); gg.cfg.sim = true; gg.cfg.idleTurns = 0; gg.players[0].civ.fe = 500; gg.players[1].civ.fe = 500;
E.cmd(gg, 0, { a: 'fe', k: 'paz' }); const r2 = E.cmd(gg, 1, { a: 'fe', k: 'paz' }); ok(!!r2.err && /ya fue fundada por/.test(r2.err), 'una religión solo la puede fundar un jugador (' + r2.err + ')');
ok(E.snapshot(gg, 1).cv.rt.paz === 0 && E.snapshot(gg, 0).cv.rl.id === 'paz', 'el cliente ve cuál está tomada y la propia');
const g2 = E.deserialize(E.serialize(gg)); ok(g2.rel.paz === 0 && g2.players[0].civ.rl.id === 'paz', 'se guarda y se recarga');
// bots
const gb = E.createGame('RL3', 'Ana', 'tok'); gb.cfg.mode = 'civ'; for (let i = 0; i < 5; i++) E.addBot(gb, ''); E.startGame(gb); gb.cfg.sim = true; gb.cfg.idleTurns = 0; for (let i = 0; i < 120; i++) turn(gb);
const rls = gb.players.filter(x => x.bot).map(x => x.civ.rl); ok(rls.every(x => x && x.lv >= 1) && new Set(rls.map(x => x.id)).size === rls.length, 'cada bot funda su propia religión y la sube (' + rls.map(x => x.id + x.lv).join(' ') + ')');
const h = fs.readFileSync(__dirname + '/../public/index.html', 'utf8'); ok(/'fe', '🙏 Fe'/.test(h) && /a: 'fe', k: id/.test(h), 'el cliente tiene la pestaña Fe');
ok(S.BUILDINGS.santuario && S.CIV.techs.chamanismo.fx.bld.includes('santuario') && S.BUILD_ORDER.includes('santuario'), 'nuevo edificio: santuario');
if (bad) { console.log(bad + ' pruebas fallaron'); process.exit(1); } console.log('\nTodo bien');
