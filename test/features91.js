// v3.0.0 — Coliseo en vivo (tiempo real, multijugador)
require('./seed.js');
const fs = require('fs'), C = require('../public/coliseo.js'), R = require('../coliseo-rooms.js'), SH = require('../shared.js');
let bad = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) bad++; };
const mk = (mode, n, seed) => C.create(seed || 7, { mode, players: Array.from({ length: n }, (_, i) => ({ name: 'P' + i, cls: C.CLS[i % C.CLS.length], weapon: C.WEAPON_KINDS[(i * 3) % C.WEAPON_KINDS.length] })) });
const bot = (s, f) => { const T = s.F.filter(x => !x.dead && x.team !== f.team).sort((a, b) => Math.hypot(a.x - f.x, a.y - f.y) - Math.hypot(b.x - f.x, b.y - f.y))[0]; if (!T) return {}; const dx = T.x - f.x, dy = T.y - f.y, d = Math.hypot(dx, dy), w = f.ranged ? 90 : 16; return { aim: Math.atan2(dy, dx), mx: d > w ? dx / d : 0, my: d > w ? dy / d : 0, atk: d < (f.ranged ? 200 : 35) }; };
const run = (s, secs, hook) => { for (let i = 0; i < secs * 30 && !s.over; i++) { const inp = []; for (const f of C.players(s)) inp[f.pid] = f.dead ? {} : bot(s, f); if (hook) hook(s); C.step(s, inp, 1 / 30); } };
ok(C.CLS.length >= 10 && C.WEAPON_KINDS.length >= 14, 'clases (' + C.CLS.length + ') y armas (' + C.WEAPON_KINDS.length + ') de Aventura de almas');
ok(C.WEAPON_KINDS.every(k => SH.KINDS[k] && SH.KINDS[k].w), 'todas las armas existen en el juego base');
// construcción de estadísticas
{ const b = C.newBuild('guardian', 'espada'), d = C.derive(b); b.sk.dano = 5; b.sk.salud = 5; const d2 = C.derive(b);
  ok(d.mhp > 0 && d2.dmg > d.dmg && d2.mhp > d.mhp, 'las habilidades suben daño y vida'); b.lvl = 20; ok(C.derive(b).mhp > d2.mhp * 3, 'el nivel escala el poder');
  const g = C.newBuild('guardian', 'arco'); ok(g.sh === null, 'un arma de dos manos no admite escudo'); }
// oleadas
{ const s = mk('coop', 2); ok(s.phase === 'intro', 'la partida empieza con cuenta atrás'); run(s, 4); ok(s.phase === 'fight' && s.wave === 1 && s.F.some(f => f.team === 1), 'llega la oleada 1 con enemigos de Aventura de almas');
  ok(s.F.filter(f => f.team === 1).every(f => SH.CREATURES[f.eid]), 'los enemigos son criaturas del juego base');
  let rested = false; run(s, 90, ss => { if (ss.phase === 'rest') rested = true; }); ok(rested || s.over, 'se supera una oleada y hay descanso'); }
// descanso: puntos, botín y revivir
{ const s = mk('coop', 3, 11); let seen = false;
  run(s, 200, ss => { if (ss.phase === 'rest' && !seen) { seen = true; ss._chk = 1; } if (ss.phase === 'rest') { for (const f of C.players(ss)) { while (f.b.pts > 0) C.spend(ss, f.pid, C.SKILL_ON.find(k => (f.b.sk[k] || 0) < C.capOf(k))); if (ss.offers[f.pid]) C.takeLoot(ss, f.pid, 0); } } });
  ok(seen, 'hay fase de descanso'); const p = C.players(s)[0]; ok(p.b.lvl > 1 && Object.keys(p.b.sk).length > 0, 'los jugadores suben de nivel y gastan puntos (nv ' + p.b.lvl + ')');
  ok(C.players(s).some(f => f.b.w.t > 0 || Object.values(f.b.g).some(v => v > 0)), 'el botín mejora el equipo'); }
{ const s = mk('coop', 1, 3); run(s, 4); const f = C.players(s)[0]; f.b.pts = 1; f.b.sk.dano = C.capOf('dano'); ok(C.spend(s, 0, 'dano') !== null, 'no se pasa del máximo de una habilidad'); ok(C.spend(s, 0, 'noexiste') !== null, 'habilidad inexistente rechazada'); }
// combate: espalda, parada, esquiva
{ const s = mk('coop', 1, 5); s.phase = 'fight'; s.pend = []; const p = C.players(s)[0]; const e = C.mkEnemy(s, 'bandido', 5, 100, 100); s.F.push(e); p.x = 90; p.y = 100;
  e.face = 0; const d1 = C.hit(s, p, e, 100, 'tajo', {}); e.hp = e.maxHp; e.face = Math.PI; e.exposed = 0; e.st = 'idle'; const d2 = C.hit(s, p, e, 100, 'tajo', {}); ok(d1 > d2 * 1.5, 'golpear por la espalda hace mucho más daño'); 
  p.inv = .2; const h0 = p.hp; C.hit(s, e, p, 50, 'tajo', {}); ok(p.hp === h0, 'la esquiva da invulnerabilidad'); p.inv = 0;
  const q = C.mkEnemy(s, 'esqueleto', 5, 130, 100); const c1 = C.hit(s, p, q, 100, 'cont', {}); q.hp = q.maxHp; const c2 = C.hit(s, p, q, 100, 'perf', {}); ok(c1 > c2 * 3, 'el esqueleto resiste lo perforante y sufre lo contundente');
  p.b.sh = 0; C.refresh(p); p.blocking = true; p.blockT = .5; p.face = 0; p.stam = 100; const h1 = p.hp; C.hit(s, { x: 130, y: 100, team: 1, hp: 1 }, p, 40, 'tajo', {}); ok(h1 - p.hp < 40 * .6, 'el escudo reduce el daño al cubrirte');
  p.blockT = .05; const a = { x: 130, y: 100, team: 1, hp: 50, maxHp: 50, exposed: 0, st: 'idle', t: 0 }; C.hit(s, a, p, 40, 'tajo', {}); ok(a.st === 'stg', 'la parada justa aturde al atacante'); }
// jefe cada 5 oleadas
{ const s = mk('coop', 1, 9); s.wave = 4; const w = (() => { s.phase = 'rest'; s.pt = 0; C.step(s, [], 1 / 30); return s; })(); ok(s.wave === 5 && s.pend.some(u => u.boss) && s.pend.length > 0, 'la oleada 5 trae jefe'); }
// todos contra todos
{ const s = mk('ffa', 3, 13); ok(new Set(C.players(s).map(f => f.team)).size === 3, 'cada jugador es su propio equipo'); run(s, 120); ok(s.round >= 2 || s.over, 'las rondas avanzan (ronda ' + s.round + ')'); }
// los muertos no se quedan para siempre
{ const s = mk('coop', 2, 4); run(s, 60); ok(s.F.length < 40, 'los enemigos muertos se retiran'); }
// rendimiento: 8 jugadores
{ const s = mk('coop', 8, 21); const t0 = Date.now(); run(s, 40); ok(Date.now() - t0 < 4000, '8 jugadores, 40 s simulados en ' + (Date.now() - t0) + ' ms'); }
// salas y protocolo
{ const msgs = [], mkc = () => { const o = { sent: [], send(x) { this.sent.push(JSON.parse(x)); } }; return o; }; const a = mkc(), b = mkc();
  R.handle(a, { t: 'co', a: 'create', name: 'Ana' }); const code = a.sent.find(x => x.a === 'joined').code; ok(/^[A-Z0-9]{4}$/.test(code), 'crear sala da un código');
  R.handle(b, { t: 'co', a: 'join', name: 'Beto', code }); ok(b.sent.some(x => x.a === 'joined'), 'otro jugador entra con el código');
  R.handle(b, { t: 'co', a: 'pick', cls: 'cazador', weapon: 'arco' }); const rm = R.rooms.get(code); ok(rm.pls[1].cls === 'cazador' && rm.pls[1].weapon === 'arco', 'elegir clase y arma');
  R.handle(b, { t: 'co', a: 'pick', cls: 'inventada', weapon: 'rayo' }); ok(rm.pls[1].cls === 'cazador', 'valores inválidos se ignoran');
  R.handle(b, { t: 'co', a: 'start' }); ok(rm.phase === 'lobby', 'solo el anfitrión empieza');
  R.handle(a, { t: 'co', a: 'start' }); ok(rm.phase === 'play' && a.sent.some(x => x.a === 'init'), 'el anfitrión empieza la partida');
  R.handle(a, { t: 'co', a: 'in', mx: 9, my: -9, aim: 99, atk: 1 }); ok(rm.pls[0].inp.mx === 1 && rm.pls[0].inp.my === -1 && rm.pls[0].inp.aim <= Math.PI, 'las entradas se limitan a rangos válidos');
  for (let i = 0; i < 40; i++) R.tickRoom(rm, 1 / 30); const sn = a.sent.filter(x => x.a === 's').pop(); ok(sn && sn.f.length >= 2 && sn.me && sn.me.lvl >= 1 && a.sent.filter(x => x.a === 's').reduce((n, x) => n + x.nf.length, 0) >= 2, 'el servidor manda estados con tus datos');
  ok(JSON.stringify(sn).length < 6000, 'el estado pesa poco (' + JSON.stringify(sn).length + ' bytes)');
  R.close(a); R.close(b); R.rooms.clear(); R.byConn.clear(); R.stop(); }
const h = fs.readFileSync(__dirname + '/../public/coliseo.html', 'utf8'), ix = fs.readFileSync(__dirname + '/../public/index.html', 'utf8'), sv = fs.readFileSync(__dirname + '/../server.js', 'utf8');
ok(/ADA_SPR/.test(h) && /data-wp/.test(h) && /\/coliseo/.test(ix) && /CO\.handle/.test(sv) && /'\/coliseo'/.test(sv), 'página, enlace en el menú y servidor conectados');
if (bad) { console.log(bad + ' pruebas fallaron'); process.exit(1); } console.log('\nTodo bien');
