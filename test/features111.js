// v3.20.0 — Top 100 de jugadores
require('./seed.js');
const { spawn } = require('child_process'), fs = require('fs');
const PG = require('../progress.js'), S = require('../shared.js');
let bad = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) bad++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const store = new Map(), io = { get: async k => store.get(k) || null, set: async (k, v) => { store.set(k, v); } };
  const T = new PG.Top(io, S); await T.load();
  const acc = (i, lvl, xp, w, g, name) => ({ key: 'k' + i, name: name || 'J' + i, email: 'sec' + i + '@x.com', pw: { s: 'x', h: 'y' }, pg: { lvl, xp, w, g, rk: 0, ani: 5, eq: {}, own: [] } });
  for (let i = 0; i < 150; i++) T.update(acc(i, 1 + (i % 60), i, i % 7, 5 + i));
  T.update(acc(900, 1, 0, 0, 0)); // sin partidas: no entra
  let r = T.list(''); ok(r.top.length === 100 && r.total === 150, 'la lista muestra 100 de 150 jugadores');
  ok(r.top.every((e, i) => e.r === i + 1 && (i === 0 || e.lvl < r.top[i - 1].lvl || (e.lvl === r.top[i - 1].lvl))), 'está ordenada por nivel');
  T.update(acc(1000, 60, 99999, 0, 1, 'Reina')); r = T.list(''); ok(r.top[0].n === 'Reina', 'con el mismo nivel gana quien tiene más experiencia');
  T.update(acc(1001, 99, 0, 3, 40, 'Maxima')); ok(T.list('').top[0].n === 'Maxima', 'un nivel mayor va primero');
  const mine = PG.tid('k5'); r = T.list(mine); ok(r.me && r.me.r > 0 && r.top.filter(e => e.me).length <= 1, 'cada jugador ve su puesto aunque esté fuera del top');
  const js = JSON.stringify(r); ok(!/sec\d+@x\.com|"key"|k5"|pw/.test(js), 'el ranking no revela correos, claves ni cuentas');
  ok(!r.top.some(e => e.n === 'J900') && !T.m.has(PG.tid('k900')), 'quien no ha jugado no aparece');
  for (let i = 2000; i < 2500; i++) T.update(acc(i, 50, i, 1, 1)); ok(T.m.size <= 400, 'la memoria del ranking está acotada (' + T.m.size + ')');
  T.update(Object.assign(acc(1000, 70, 0, 9, 9, 'Reina'), { pg: { lvl: 70, xp: 0, w: 9, g: 9, rk: 0, ani: 0, eq: { title: 'ti_leyenda', frame: 'fr_oro' }, own: [] } }));
  const q = T.list('').top.find(e => e.n === 'Reina'); ok(q && q.lvl === 70 && q.ti === 'ti_leyenda' && q.fr === 'fr_oro', 'actualizar una cuenta cambia su fila (y trae título y marco)');
  await T.flush(); ok(store.has('top') && JSON.parse(store.get('top')).length <= 300, 'se guarda para sobrevivir a reinicios');
  const T2 = new PG.Top(io, S); await T2.load(); ok(T2.list('').top[0].n === T.list('').top[0].n, 'se recupera tras reiniciar');
  // servidor
  fs.rmSync('/tmp/ada-top', { recursive: true, force: true });
  const srv = spawn('node', ['server.js'], { cwd: __dirname + '/..', env: { ...process.env, DATA_DIR: '/tmp/ada-top', PORT: '3996' }, stdio: 'ignore' }); await sleep(2500);
  const j = await (await fetch('http://localhost:3996/api/top?me=zzz')).json(); ok(Array.isArray(j.top) && j.top.length === 0 && j.me === null, '/api/top responde (vacío al principio)');
  srv.kill();
  const h = fs.readFileSync(__dirname + '/../public/index.html', 'utf8');
  ok(/id="tpM"/.test(h) && /topOpen/.test(h) && /data-acc="top"/.test(h) && /\/api\/top/.test(h), 'el menú tiene el botón y la ventana del Top 100');
  console.log(bad ? 'FALLÓ ' + bad : 'Todo bien'); process.exit(bad ? 1 : 0);
})();
