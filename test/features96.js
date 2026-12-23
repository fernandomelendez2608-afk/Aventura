// v3.5.0 — Coliseo en vivo, fase 5: más contratos, mapa de campaña, compañeros mercenarios y encuentros en el descanso
require('./seed.js');
const fs = require('fs'), C = require('../public/coliseo.js'), R = require('../coliseo-rooms.js'), SH = require('../shared.js');
let bad = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) bad++; };
const bot = (s, f) => { const T = s.F.filter(x => !x.dead && x.team !== f.team).sort((a, b) => Math.hypot(a.x - f.x, a.y - f.y) - Math.hypot(b.x - f.x, b.y - f.y))[0]; if (!T) return {}; const dx = T.x - f.x, dy = T.y - f.y, d = Math.hypot(dx, dy), w = f.ranged ? 90 : 16; return { aim: Math.atan2(dy, dx), mx: d > w ? dx / d : 0, my: d > w ? dy / d : 0, atk: d < (f.ranged ? 200 : 35), summon: true }; };
const run = (s, secs, hook) => { for (let i = 0; i < secs * 30 && !s.over; i++) { const inp = []; for (const f of C.players(s)) inp[f.pid] = f.dead ? {} : bot(s, f); if (hook) hook(s); C.step(s, inp, 1 / 30); } };
ok(['bestias', 'duelo', 'asedio'].every(id => C.CONTRACTS[id] && C.CT_ORDER.includes(id)) && C.CT_ORDER.length === 13, 'hay 13 contratos (3 nuevos)');
ok(Object.values(C.CONTRACTS).every(ct => ct.theme.every(k => C.FOES[k]) && Object.values(ct.bosses).every(k => C.BOSS[k] || C.FOES[k])), 'todos los contratos usan enemigos que existen');
// rangos con los contratos nuevos
{ const b = C.newBuild('duelista', 'espada'); b.camp.rk = 2; ok(C.ctOk(b, 'bestias') === null && C.ctOk(b, 'duelo') && C.ctOk(b, 'asedio'), 'bestias pide mercenario; duelo y asedio, capitán');
  C.ctWin(b, 'bestias', 10); ok(b.camp.rk === 2, 'las bestias no suben de rango'); b.camp.rk = 3; ok(C.ctOk(b, 'duelo') === null && C.ctOk(b, 'asedio') === null, 'capitán abre duelo y asedio'); C.ctWin(b, 'duelo', 10); C.ctWin(b, 'asedio', 10); ok(b.camp.rk === 3, 'duelo y asedio no suben de rango'); }
// compañeros
{ const b = C.newBuild('guardian', 'espada'); b.gold = 5000; ok(C.hireComp(b, 'lancero') && C.campSummary(b).hire.length === 0, 'un esclavo no puede contratar');
  b.camp.rk = 2; ok(C.maxComps(b) === 1 && C.hireComp(b, 'lancero') === null && b.camp.cmp.length === 1 && b.gold < 5000, 'mercenario: 1 compañero, cobra oro'); ok(C.hireComp(b, 'bruto') && b.camp.cmp.length === 1, 'sin sitio para un segundo');
  b.camp.rk = 3; ok(C.hireComp(b, 'bruto') === null && b.camp.cmp.length === 2 && C.maxComps(b) === 2, 'capitán: 2 compañeros'); ok(C.hireComp(b, 'nada') === 'No existe', 'compañero inexistente'); const g0 = b.gold; b.camp.rk = 4; ok(C.hireComp(b, 'campeon') === null && b.gold < g0, 'señor de la guerra: 3');
  const b2 = C.newBuild('guardian', 'espada'); b2.camp.rk = 2; b2.gold = 10; ok(C.hireComp(b2, 'lancero') === 'No te alcanza el oro' && !b2.camp.cmp.length, 'sin oro no se contrata');
  ok(C.fireComp(b, 0) === null && b.camp.cmp.length === 2 && C.fireComp(b, 9), 'despedir a un compañero');
  const l = C.loadBuild(JSON.parse(JSON.stringify(C.saveBuild(b)))); ok(l.camp.cmp.length === 2, 'los compañeros se guardan y cargan');
  const e = C.loadBuild({ cls: 'guardian', camp: { rk: 2, cmp: ['lancero', 'x', 'bruto', 'bruja'] } }); ok(e.camp.cmp.length === 1 && e.camp.cmp[0] === 'lancero', 'se sanean: ids falsos y exceso de plazas'); }
// los compañeros pelean en la partida y vuelven cada oleada
{ const b = C.newBuild('guardian', 'espada'); b.camp.rk = 3; b.camp.cmp = ['lancero', 'bruto']; b.lvl = 5; const s = C.create(40, { mode: 'coop', players: [{ name: 'A', build: b }] }); run(s, 40);
  const cm = () => s.F.filter(f => f.kind === 'm' && f.comp); ok(cm().length === 2 && cm().every(f => f.team === 0 && f.own === 0 && f.maxHp > 0 && isFinite(f.dmg)), 'aparecen 2 compañeros aliados');
  ok(cm().some(f => f.name === 'Lancero') && cm().some(f => f.name === 'Bruto'), 'con su nombre');
  const kills = C.players(s)[0].kills; run(s, 200); ok(C.players(s)[0].kills > kills || s.wave > 1, 'la partida avanza con ellos');
  const b3 = C.newBuild('guardian', 'espada'); b3.camp.rk = 3; b3.camp.cmp = ['lancero', 'bruto']; b3.lvl = 5; const s3 = C.create(40, { mode: 'coop', players: [{ name: 'A', build: b3 }] }); run(s3, 40); const m1 = s3.F.find(f => f.comp); s3.F = s3.F.filter(f => f !== m1); s3.phase = 'rest'; s3.pt = 0; C.step(s3, [{}], 1 / 30); ok(s3.F.filter(f => f.comp).length === 2 && s3.F.filter(f => f.comp).every(f => !f.dead), 'el compañero caído vuelve en la siguiente oleada');
  const sm = C.mkEnemy(s, 'goblin', 1, 1, 1, false); ok(sm.kind === 'e', 'los compañeros no cuentan como enemigos'); }
// invocadores: los compañeros no gastan su cupo
{ const b = C.newBuild('invocador', 'silbato'); b.camp.rk = 3; b.camp.cmp = ['lancero', 'bruto']; const s = C.create(41, { mode: 'coop', players: [{ name: 'A', build: b }] }); run(s, 5); const f = C.players(s)[0]; f.sumCd = 0; f.stam = 100; C.step(s, [{ sm: 1 }], 1 / 30); run(s, 1); ok(s.F.filter(x => x.kind === 'm' && x.own === 0 && !x.comp).length >= 1, 'el invocador invoca aunque tenga compañeros'); }
// encuentros en el descanso
{ const seen = new Set(); for (let sd = 1; sd <= 60; sd++) { const b = C.newBuild('guardian', 'espada'); b.gold = 0; const s = C.create(sd, { mode: 'coop', players: [{ name: 'A', build: b }] }); s.wave = 2; const f = C.players(s)[0]; f.hp = 1; const ev = []; s.ev = ev; s.phase = 'fight'; s.pend = []; s.F = s.F.filter(x => x.kind === 'p'); C.step(s, [{}], 1 / 30); C.step(s, [{}], 1 / 30);
    if (b.gold > 0) seen.add('oro'); if (f.hp > f.maxHp * .9) seen.add('cura'); if (f.b.xp > 0 || f.b.lvl > 1) seen.add('xp'); }
  ok(seen.size === 3, 'en los descansos salen botín, curandero y entrenamiento: ' + [...seen]); }
// salas: contratar por la red
{ const q = []; const c1 = { send: m => q.push(JSON.parse(m)) }; const acc = { gl: null }; R.handle(c1, { t: 'co', a: 'create', name: 'Ana' }, { d: () => acc, save: () => Promise.resolve() });
  R.handle(c1, { t: 'co', a: 'hire', id: 'lancero' }, { d: () => acc }); const r = q.filter(m => m.a === 'err').pop(); ok(r && /Mercenario/.test(r.m), 'por la red un esclavo recibe el error de contratar');
  const rm = [...R.rooms.values()][0]; rm.pls[0].build.camp.rk = 2; rm.pls[0].build.gold = 999; R.handle(c1, { t: 'co', a: 'hire', id: 'lancero' }, { d: () => acc }); const last = q.filter(m => m.a === 'room').pop(); ok(last.gl.camp.cmp.length === 1 && last.gl.camp.cmp[0].id === 'lancero', 'por la red se contrata y el resumen lo muestra');
  R.handle(c1, { t: 'co', a: 'fire', i: 0 }, { d: () => acc }); ok(q.filter(m => m.a === 'room').pop().gl.camp.cmp.length === 0, 'por la red se despide'); R.stop(); }
const html = fs.readFileSync(__dirname + '/../public/coliseo.html', 'utf8'); ok(/data-op="hire"/.test(html) && /Mapa|🗺️/.test(html), 'el cliente muestra compañeros y el mapa de campaña');
console.log(bad ? '\nFALLOS: ' + bad : '\nTodo bien'); process.exit(bad ? 1 : 0);
