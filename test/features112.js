// v3.21.0 — premio diario y misiones diarias/semanales
require('./seed.js');
const { spawn } = require('child_process'), fs = require('fs');
const E = require('../engine.js'), S = require('../shared.js'), PG = require('../progress.js');
let bad = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) bad++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const D = 86400000, t0 = Date.UTC(2026, 0, 12, 17); // lunes 12 de enero, mediodía en Ecuador
  const d = { key: 'u1' };
  let r = PG.login(d, t0); ok(r && r.ani === 10 && r.streak === 1, 'primer día: +10 ánimas, racha 1');
  ok(PG.login(d, t0 + 3600000) === null, 'el mismo día no se cobra dos veces');
  ok(PG.login(d, t0 + D).ani === 15 && PG.login(d, t0 + 2 * D).ani === 20, 'cada día seguido sube el premio (15, 20…)');
  for (let i = 3; i <= 6; i++) PG.login(d, t0 + i * D); r = PG.login(d, t0 + 7 * D); ok(r.streak === 8 && r.ani === 10, 'tras 7 días el ciclo vuelve a empezar');
  r = PG.login(d, t0 + 9 * D); ok(r.streak === 1 && r.ani === 10, 'si faltas un día la racha vuelve a 1');
  ok(d.pg.pend.length > 0 && d.pg.pend.every(x => x.type === 'login'), 'el premio queda como aviso pendiente');
  // misiones: iguales para todos, cambian cada día y cada semana
  const a = { key: 'a' }, b = { key: 'b' };
  const ids = m => m.daily.map(x => x.id).join();
  ok(ids(PG.missions(a, t0)) === ids(PG.missions(b, t0)) && PG.missions(a, t0).daily.length === 3 && PG.missions(a, t0).weekly.length === 3, '3 misiones diarias y 3 semanales, iguales para todos');
  const seen = new Set(); for (let i = 0; i < 20; i++) seen.add(ids(PG.missions(a, t0 + i * D))); ok(seen.size > 3, 'las misiones diarias van cambiando (' + seen.size + ' combinaciones en 20 días)');
  ok(PG.missions(a, t0).wEnd - PG.missions(a, t0).dEnd === 6 * D && new Date(PG.missions(a, t0).wEnd - 5 * 3600000).getUTCDay() === 1, 'la semana se renueva el lunes');
  // progreso y cobro
  const c = { key: 'c' }; let m = PG.missions(c, t0); const mid = m.daily[0];
  let e = ''; try { PG.claim(c, mid.id, t0); } catch (x) { e = x.message; } ok(/Aún no/.test(e), 'no se cobra una misión sin terminarla');
  for (const q of m.daily.concat(m.weekly)) { const key = [...[].concat(PG_MIS(q.id))][0]; }
  function PG_MIS(id) { return { d_k15: 'kills', d_k40: 'kills', d_boss: 'boss', d_s60: 'score', d_s150: 'score', d_fin: 'finish', d_rk: 'ranked', d_win: 'win', w_k150: 'kills', w_boss3: 'boss', w_s600: 'score', w_fin3: 'finish', w_win1: 'win', w_rk3: 'ranked' }[id]; }
  for (const k of ['kills', 'boss', 'score', 'finish', 'ranked', 'win']) PG.track(c, k, 1000, t0);
  m = PG.missions(c, t0); ok(m.daily.every(x => x.done && x.v === x.n), 'con progreso suficiente las misiones quedan completas');
  const before = c.pg.ani; const g1 = PG.claim(c, m.daily[0].id, t0); ok(g1.ani === m.daily[0].r && c.pg.ani === before + g1.ani, 'reclamar da las ánimas de la misión');
  e = ''; try { PG.claim(c, m.daily[0].id, t0); } catch (x) { e = x.message; } ok(/Ya la reclamaste/.test(e), 'una misión no se reclama dos veces');
  e = ''; try { PG.claim(c, 'bonus_d', t0); } catch (x) { e = x.message; } ok(/las 3 misiones/.test(e), 'el premio extra pide reclamar las 3');
  PG.claim(c, m.daily[1].id, t0); PG.claim(c, m.daily[2].id, t0); ok(PG.claim(c, 'bonus_d', t0).ani >= 30, 'completar las 3 de hoy da un premio extra');
  m = PG.missions(c, t0 + D); ok(m.daily.every(x => !x.claimed && x.v === 0) && m.weekly.some(x => x.v > 0), 'al día siguiente las diarias se reinician pero la semana conserva el avance');
  m = PG.missions(c, t0 + 8 * D); ok(m.weekly.every(x => x.v === 0 && !x.claimed), 'la semana siguiente se reinicia');
  // lectura automática del progreso de la partida
  const g = E.createGame('M1', 'Ana', 't1'); E.addBot(g, ''); g.players[0].acc = 'ana'; g.cfg.mode = 'normal'; E.startGame(g);
  const acc = { key: 'ana' }, store = { ana: acc }; let warmed = 0;
  PG.sample(g, E, k => store[k], () => warmed++, t0); ok(g.players[0].ms && !acc.pg, 'la primera lectura solo fija el punto de partida');
  g.players[0].stats.kills += 12; g.players[0].stats.boss += 1;
  PG.sample(g, E, k => store[k], () => warmed++, t0 + 10000); ok(!acc.pg || !acc.pg.dq || !(acc.pg.dq.m.kills > 0), 'no revisa de nuevo antes de 30 s');
  PG.sample(g, E, k => store[k], () => warmed++, t0 + 40000); ok(acc.pg.dq.m.kills === 12 && acc.pg.dq.m.boss === 1, 'acredita los enemigos y jefes nuevos a la cuenta');
  PG.sample(g, E, k => store[k], () => warmed++, t0 + 80000); ok(acc.pg.dq.m.kills === 12, 'lo ya acreditado no se cuenta otra vez');
  g.players[0].stats.kills += 3; delete store.ana; PG.sample(g, E, k => store[k], () => warmed++, t0 + 120000); ok(warmed === 1, 'si la cuenta no está a mano la carga y espera');
  store.ana = acc; PG.sample(g, E, k => store[k], () => warmed++, t0 + 160000); ok(acc.pg.dq.m.kills === 15, 'y la acredita en la siguiente revisión sin perder nada');
  // servidor de verdad
  const dir = '/tmp/ada-ms'; fs.rmSync(dir, { recursive: true, force: true });
  const srv = spawn('node', ['server.js'], { cwd: __dirname + '/..', env: { ...process.env, DATA_DIR: dir, PORT: '3998' }, stdio: 'ignore' }); await sleep(2500);
  const conn = () => new Promise(res => { const ws = new WebSocket('ws://localhost:3998'), q = []; ws.onmessage = x => q.push(JSON.parse(x.data)); ws.onopen = () => res({ ws, q, send: o => ws.send(JSON.stringify(o)), wait: async (f, ms = 4000) => { const t = Date.now(); for (;;) { const i = q.findIndex(f); if (i >= 0) return q.splice(i, 1)[0]; if (Date.now() - t > ms) return null; await sleep(40); } } }); });
  const cc = await conn(); cc.send({ t: 'acc', a: 'reg', email: 'ana@x.com', name: 'Ana', pw: 'clave12345', games: [] }); await cc.wait(x => x.t === 'acc' && x.ok);
  cc.send({ t: 'acc', a: 'ms' }); let q = await cc.wait(x => x.t === 'acc' && x.ms); ok(q && q.ms.daily.length === 3 && !q.ms.today, 'el servidor entrega las misiones y que hoy aún no cobraste');
  cc.send({ t: 'create', name: 'Ana' }); const rw = await cc.wait(x => x.t === 'reward'); ok(rw && rw.r.type === 'login' && rw.r.ani === 10, 'al entrar a una partida cobras el premio diario automáticamente');
  cc.send({ t: 'acc', a: 'ms' }); q = await cc.wait(x => x.t === 'acc' && x.ms); ok(q.ms.today && q.ms.streak === 1 && q.user.ani === 10, 'queda registrado y las ánimas se suman');
  cc.send({ t: 'acc', a: 'claim', id: q.ms.daily[0].id }); const er = await cc.wait(x => x.t === 'acc' && x.err); ok(er && /Aún no/.test(er.err), 'reclamar sin cumplir se rechaza');
  cc.ws.close(); srv.kill();
  const h = fs.readFileSync(__dirname + '/../public/index.html', 'utf8');
  ok(/id="msM"/.test(h) && /data-acc="ms"/.test(h) && /data-claim/.test(h) && /Premio diario/.test(h), 'el menú tiene Misiones y el aviso del premio diario');
  console.log(bad ? 'FALLÓ ' + bad : 'Todo bien'); process.exit(bad ? 1 : 0);
})();
