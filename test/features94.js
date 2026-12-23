// v3.3.0 — Coliseo en vivo, fase 4: arenas con trampas y eventos especiales
require('./seed.js');
const fs = require('fs'), C = require('../public/coliseo.js'), R = require('../coliseo-rooms.js'), SH = require('../shared.js');
let bad = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) bad++; };
const bot = (s, f) => { const T = s.F.filter(x => !x.dead && x.team !== f.team).sort((a, b) => Math.hypot(a.x - f.x, a.y - f.y) - Math.hypot(b.x - f.x, b.y - f.y))[0]; if (!T) return {}; const dx = T.x - f.x, dy = T.y - f.y, d = Math.hypot(dx, dy), w = f.ranged ? 90 : 16; return { aim: Math.atan2(dy, dx), mx: d > w ? dx / d : 0, my: d > w ? dy / d : 0, atk: d < (f.ranged ? 200 : 35), summon: true }; };
const run = (s, secs, hook) => { for (let i = 0; i < secs * 30 && !s.over; i++) { const inp = []; for (const f of C.players(s)) inp[f.pid] = f.dead ? {} : bot(s, f); if (hook) hook(s); C.step(s, inp, 1 / 30); } };
ok(C.ARENAS.pinchos.trap && C.ARENAS.volcan.trap && !C.ARENAS.clasica.trap && Object.keys(C.EVENTS).length === 4, 'hay 3 arenas (2 con trampas) y 4 eventos');
const mkS = (arena, seed, cls, extra) => C.create(seed, Object.assign({ mode: 'coop', arena, players: [{ name: 'A', cls: cls || 'guardian', weapon: 'espada' }] }, extra || {}));
// trampas: marcan, avisan y hieren a todos
{ const s = mkS('pinchos', 4); let traps = 0, hurt = false, maxWarn = 0; s.phase = 'fight'; s.queue = { E: 3, list: [] }; s.pend = []; const e = C.mkEnemy(s, 'goblin', 3, 160, 100, false); s.F.push(e); const f = C.players(s)[0]; f.x = 150; f.y = 100; const h0 = f.hp, e0 = e.hp;
  for (let i = 0; i < 900; i++) { C.step(s, [{}], 1 / 30); f.dead = false; for (const h of s.hz) { if (h.k === 'trap') { traps = Math.max(traps, 1); maxWarn = Math.max(maxWarn, h.warn); } } if (f.hp < h0 || e.hp < e0) hurt = true; if (s.phase === 'rest') break; }
  ok(traps === 1 && maxWarn >= 1, 'la fosa de pinchos pone trampas con aviso de ~1 s'); ok(hurt, 'las trampas hieren a quien esté dentro'); }
{ const s = mkS('clasica', 4); s.phase = 'fight'; s.queue = { E: 3, list: [] }; s.pend = []; s.F.push(C.mkEnemy(s, 'goblin', 3, 160, 100, false)); for (let i = 0; i < 600; i++) C.step(s, [{}], 1 / 30); ok(!s.hz.some(h => h.k === 'trap'), 'la arena clásica no tiene trampas'); }
{ const s = mkS('volcan', 4); s.phase = 'fight'; s.queue = { E: 3, list: [] }; s.pend = []; s.F.push(C.mkEnemy(s, 'goblin', 3, 160, 100, false)); let n = 0; for (let i = 0; i < 900; i++) { C.step(s, [{}], 1 / 30); const k = s.hz.filter(h => h.k === 'trap').length; if (k) n++; } ok(n > 50, 'el volcán lanza trampas seguido'); }
ok(C.create(1, { mode: 'coop', arena: 'x', players: [{ name: 'A', cls: 'guardian', weapon: 'espada' }] }).arena === 'clasica', 'una arena desconocida es la clásica');
// una arena con trampas no rompe torneo ni ffa
for (const mode of ['ffa', 'torneo']) { const s = C.create(8, { mode, arena: 'volcan', players: [{ name: 'A', cls: 'guardian', weapon: 'espada' }, { name: 'B', cls: 'duelista', weapon: 'espada' }] }); run(s, 200); ok(s.t > 1 && isFinite(C.players(s)[0].hp), mode + ' con trampas corre sin errores'); }
// eventos
const evSeen = {}; let elite = 0, horda = 0, base = 0;
for (let sd = 1; sd <= 80; sd++) { const s = mkS('clasica', sd); s.wave = 3; C.step(s, [{}], 3.5); /* intro → oleada 4 */ s.phase = 'rest'; s.pt = 0; for (let w = 4; w < 12 && !s.evt; w++) { s.phase = 'rest'; s.pt = 0; C.step(s, [{}], 1 / 30); if (s.wave % 5 === 0) continue; }
  if (s.evt) { evSeen[s.evt] = (evSeen[s.evt] || 0) + 1; const L = s.queue.list; if (s.evt === 'elite') elite = Math.max(elite, L.filter(u => u.elite).length); if (s.evt === 'horda') horda = Math.max(horda, L.length); } }
ok(Object.keys(evSeen).length === 4, 'salen los 4 eventos al azar: ' + JSON.stringify(evSeen)); ok(elite >= 2, 'el evento élite marca enemigos élite');
{ const s = mkS('clasica', 5); s.evt = null; const a = C.mkEnemy(s, 'orco', 8, 100, 100, false), el = C.mkEnemy(s, 'orco', 8, 100, 100, false, true); s.evt = 'luna'; const lu = C.mkEnemy(s, 'orco', 8, 100, 100, false); s.evt = 'horda'; const ho = C.mkEnemy(s, 'orco', 8, 100, 100, false);
  ok(el.maxHp > a.maxHp * 2 && el.xpv > a.xpv * 2 && el.elite && /★/.test(el.name), 'el élite tiene el doble de vida, más premio y una estrella'); ok(lu.dmg > a.dmg && lu.xpv > a.xpv && lu.spd > a.spd, 'luna roja: más rápidos y fuertes, más premio'); ok(ho.maxHp < a.maxHp, 'horda: enemigos más frágiles'); }
{ const s = mkS('clasica', 6); s.evt = 'lluvia'; s.phase = 'fight'; s.queue = { E: 2, list: [] }; s.pend = []; s.F.push(C.mkEnemy(s, 'goblin', 2, 160, 100, false)); let n = 0; for (let i = 0; i < 300; i++) { C.step(s, [{}], 1 / 30); if (s.hz.some(h => h.k === 'trap')) n++; } ok(n > 30, 'la lluvia de fuego marca llamas sobre la arena'); }
// una partida completa con trampas y eventos
{ const b = C.newBuild('guardian', 'espada'); b.lvl = 5; b.camp.rk = 1; const s = C.create(31, { mode: 'coop', arena: 'pinchos', contract: 'escolta', players: [{ name: 'A', build: b }] }); run(s, 1500); ok(s.over && s.over.wave >= 3, 'un contrato en la fosa llega a su fin sin errores (' + (s.over && s.over.win ? 'ganado' : 'perdido en la oleada ' + s.over.wave) + ')'); }
// salas y cliente
{ const mk = () => { const q = []; return { q, send: m => q.push(JSON.parse(m)) }; }; const c1 = mk(); R.handle(c1, { t: 'co', a: 'create', name: 'Ana' }, { d: () => null, save: () => {} });
  R.handle(c1, { t: 'co', a: 'cfg', mode: 'coop', arena: 'volcan' }, { d: () => null }); ok(c1.q.filter(m => m.a === 'room').pop().arena === 'volcan', 'la sala guarda la arena');
  R.handle(c1, { t: 'co', a: 'cfg', mode: 'coop', arena: 'nada' }, { d: () => null }); ok(c1.q.filter(m => m.a === 'room').pop().arena === 'clasica', 'una arena inválida vuelve a la clásica');
  R.handle(c1, { t: 'co', a: 'cfg', mode: 'coop', arena: 'pinchos' }, { d: () => null }); R.handle(c1, { t: 'co', a: 'start' }, { d: () => null }); ok(c1.q.find(m => m.a === 'init').arena === 'pinchos', 'el cliente recibe la arena al empezar'); R.stop(); }
const html = fs.readFileSync(__dirname + '/../public/coliseo.html', 'utf8'); ok(/data-ar/.test(html) && /id="lAr"/.test(html) && /C\.EVENTS/.test(html), 'el cliente elige arena y muestra el evento');
console.log(bad ? '\nFALLOS: ' + bad : '\nTodo bien'); process.exit(bad ? 1 : 0);
