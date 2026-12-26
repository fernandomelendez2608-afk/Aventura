// v3.18.0 — nivel de cuenta, ánimas y clasificatoria diaria
require('./seed.js');
const { spawn } = require('child_process'), fs = require('fs');
const E = require('../engine.js'), S = require('../shared.js'), PG = require('../progress.js');
let bad = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) bad++; };
(async () => {
  // --- niveles
  const p = PG.pg({}); ok(p.lvl === 1 && p.xp === 0 && p.ani === 0, 'una cuenta nueva empieza en nivel 1 sin ánimas');
  let r = PG.addXp(p, PG.need(1) - 1); ok(p.lvl === 1 && r.bonus === 0, 'sin llegar a la meta no sube de nivel');
  r = PG.addXp(p, 1); ok(p.lvl === 2 && r.to === 2 && r.bonus === 22, 'al llegar a la meta sube al nivel 2 y da ánimas de regalo');
  PG.addXp(p, 10 ** 7); ok(p.lvl === 99 && p.xp === 0, 'el nivel máximo es 99');
  ok(PG.addXp(p, 500).to === 99, 'en nivel 99 no se sube más');
  let tot = 0; for (let L = 1; L < 99; L++) tot += PG.need(L); ok(tot > 30000 && tot < 60000, 'llegar al 99 pide ~' + tot + ' de experiencia');
  // --- rotación de modos
  const t0 = Date.UTC(2026, 0, 10, 17), seen = new Set(); for (let i = 0; i < 12; i++) seen.add(PG.modeOfDay(t0 + i * 86400000));
  ok(seen.size === 12 && !seen.has('mundo') && !seen.has('tierras'), 'en 12 días pasan los 12 modos por turnos (sin mundo abierto ni tiempo real)');
  for (const id of PG.ORDER) { const c = PG.rankedCfg(S, id); ok(c && c.turnHours === 6 && c.maxTurns === 0, id + ': turnos de 6 h sin límite de turnos'); }
  ok(PG.rankedCfg(S, 'clasica').victory === 'puntos' && PG.rankedCfg(S, 'reto').victory === 'puntos' && !PG.rankedCfg(S, 'civ').victory, 'carrera de puntos solo donde hay final por puntos');
  // --- salas diarias de los 12 modos arrancan
  const games = new Map(); let n = 0; const ctx = { games, E, S, newCode: () => 'R' + (++n), touchGame() {}, dropGame: c => games.delete(c), log: { error() {} }, now: 0 };
  for (let i = 0; i < 12; i++) {
    const now = t0 + i * 86400000; ctx.now = now; const g = PG.ensureRanked(ctx);
    const id = PG.modeOfDay(now); ok(g && g.ranked.mode === id && g.status === 'lobby', 'día ' + (i + 1) + ': se abre la sala de ' + id);
    E.addPlayer(g, 'Ana', false, 'tk' + i).acc = 'cuenta' + i;
    ctx.now = PG.dayStart(now) + 22 * 3600000; PG.ensureRanked(ctx);
    ok(g.status === 'playing' && g.players.length >= 5, '   …a las 21 h arranca con bots (' + g.players.length + ' jugadores)');
  }
  // --- si se llena, se abre otra del mismo modo; si no se llena, no
  games.clear(); ctx.now = t0; const a = PG.ensureRanked(ctx);
  while (a.players.length < E.maxPlayers(a) - 1) E.addPlayer(a, 'J' + a.players.length, false, 'x' + a.players.length);
  ok(PG.ensureRanked(ctx) === a && a.status === 'lobby', 'sala sin llenar y antes de la hora: sigue esperando');
  E.addPlayer(a, 'Último', false, 'xl'); const b = PG.ensureRanked(ctx);
  ok(a.status === 'playing' && b && b !== a && b.status === 'lobby' && b.ranked.mode === a.ranked.mode, 'al llenarse empieza y se abre otra sala del mismo modo');
  // sala sin nadie de un día anterior se descarta
  ctx.now = t0 + 86400000; PG.ensureRanked(ctx); ok(!games.has(b.code), 'la sala vacía de ayer se elimina');
  ok(E.snapshot(a, 0).rk && E.snapshot(a, 0).rk.mode === a.ranked.mode, 'el cliente recibe que la sala es clasificatoria');
  // --- recompensas
  const store = new Map(), accounts = { async load(k) { if (!store.has(k)) store.set(k, { key: k }); return store.get(k); }, async save() {} };
  const mk = (ranked) => { const g = E.createGame('T' + Math.random(), 'Ana', 't1'); const q = E.addPlayer(g, 'Beto', false, 't2'); E.addBot(g, ''); g.players[0].acc = 'A'; q.acc = 'B';
    g.cfg.mode = 'normal'; E.startGame(g); g.turn = 20; g.status = 'over'; g.winner = 0; if (ranked) g.ranked = { day: 1, mode: 'clasica' }; return g; };
  const got = []; const sctx = { E, accounts, log: { error: console.error }, notify: (g, p, rw) => got.push(rw) };
  const g1 = mk(false); await PG.settle(g1, sctx); const A = store.get('A').pg, B = store.get('B').pg;
  ok(A.g === 1 && A.w === 1 && B.g === 1 && B.w === 0 && A.xp + (A.lvl - 1) * 60 > 0, 'terminar una partida da experiencia y cuenta victorias');
  ok(A.ani > B.ani - 1 && A.pend.length === 1 && got.length === 2, 'el ganador cobra más y recibe el aviso (' + A.ani + ' vs ' + B.ani + ' ánimas)');
  const before = A.g; await PG.settle(g1, sctx); ok(A.g === before, 'una partida no se cobra dos veces');
  store.clear(); const g2 = mk(true), g3 = mk(false); await PG.settle(g2, sctx); const xr = store.get('A').pg; const rx = xr.xp, rl = xr.lvl; store.clear(); await PG.settle(g3, sctx);
  const xn = store.get('A').pg; ok((rl > xn.lvl) || (rl === xn.lvl && rx > xn.xp) , 'la clasificatoria da el doble de experiencia');
  store.clear(); const g4 = mk(false); g4.turn = 3; await PG.settle(g4, sctx); ok(!store.has('A'), 'partidas de menos de 10 turnos no dan experiencia');
  store.clear(); const g5 = mk(false); g5.players[0].bot = true; await PG.settle(g5, sctx); ok(!store.has('A') && store.has('B'), 'los bots no cobran');
  // --- servidor
  fs.rmSync('/tmp/ada-rk', { recursive: true, force: true });
  const srv = spawn('node', ['server.js'], { cwd: __dirname + '/..', env: { ...process.env, DATA_DIR: '/tmp/ada-rk', PORT: '3991' }, stdio: 'ignore' });
  await new Promise(r => setTimeout(r, 3500));
  const j = await (await fetch('http://localhost:3991/api/ranked')).json();
  ok(j.mode && PG.ORDER.includes(j.mode) && j.rooms.length === 1 && j.rooms[0].status === 'lobby' && j.turnHours === 6, '/api/ranked muestra el modo de hoy (' + j.mode + ') y una sala abierta');
  const j2 = await (await fetch('http://localhost:3991/api/ranked')).json(); ok(j2.rooms.length === 1 && j2.rooms[0].code === j.rooms[0].code, 'la sala del día es única');
  srv.kill();
  const h = fs.readFileSync(__dirname + '/../public/index.html', 'utf8');
  ok(/id="hRank"/.test(h) && /id="rwM"/.test(h) && /\/api\/ranked/.test(h) && /class="lvl"|lvlBox/.test(h), 'el menú tiene la tarjeta de clasificatoria, el nivel y el aviso de recompensas');
  console.log(bad ? 'FALLÓ ' + bad : 'Todo bien'); process.exit(bad ? 1 : 0);
})();
