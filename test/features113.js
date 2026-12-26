// v3.22.0 — beneficios con ánimas y cambio de misión diaria
require('./seed.js');
const { spawn } = require('child_process'), fs = require('fs');
const E = require('../engine.js'), S = require('../shared.js'), PG = require('../progress.js');
let bad = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) bad++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const g = E.createGame('P1', 'Ana', 't1'); E.addBot(g, ''); g.players[0].acc = 'ana'; g.cfg.mode = 'normal';
  ok(E.perkInfo(g, g.players[0]).off, 'en la sala de espera no se pueden usar');
  E.startGame(g); const p = g.players[0];
  const inf = E.perkInfo(g, p); ok(!inf.off && inf.list.length === 4 && inf.max === 3, 'durante la partida hay 4 beneficios y un máximo de 3');
  ok(inf.list.map(x => x.p).join() === '60,120,50,80', 'precios base 60, 120, 50 y 80');
  const u = g.units.find(x => x.o === 0); let r = E.perkDo(g, p, 'xp', { u: u.id });
  ok(r.ok && r.price === 60 && u.lv === 2, 'la poción sube un nivel a la unidad');
  r = E.perkDo(g, p, 'xp', { u: u.id }); ok(r.err && /Ya usaste/.test(r.err), 'no se repite el mismo tipo en la partida');
  ok(E.perkPrice(p, 'mon') === 180, 'tras un uso el siguiente cuesta un 50 % más (120 → 180)');
  const city = g.cities.find(c => c.owner === 0), n0 = g.units.filter(x => x.o === 0).length;
  r = E.perkDo(g, p, 'mon', { c: city.id }); const nu = g.units.find(x => x.bs && x.o === 0);
  ok(r.ok && r.price === 180 && nu && nu.lv === 1 && g.units.filter(x => x.o === 0).length === n0 + 1, 'el monstruo llega como unidad de nivel 1 (' + (nu && nu.bs) + ')');
  r = E.perkDo(g, p, 'mon', { c: 9999 }); ok(r.err, 'un beneficio repetido o con ciudad inválida se rechaza');
  const cu0 = city.st.m.cuero || 0; r = E.perkDo(g, p, 'mat', { c: city.id });
  ok(r.ok && r.price === 100 && city.st.m.cuero === cu0 + 20 && city.st.m.hierro >= 10, 'el paquete de materiales llega al almacén de la ciudad');
  r = E.perkDo(g, p, 'rev', { c: city.id, g: 1 }); ok(r.err && /Máximo 3/.test(r.err), 'no pasa de 3 beneficios por partida');
  const g2 = E.createGame('P2', 'Ben', 't2'); E.addBot(g2, ''); g2.cfg.mode = 'normal'; E.startGame(g2);
  g2.ranked = { day: 1, mode: 'clasica' }; ok(E.perkDo(g2, g2.players[0], 'xp', { u: g2.units[0].id }).err, 'en la clasificatoria no se pueden usar');
  delete g2.ranked; g2.cfg.mode = 'civ'; ok(E.perkDo(g2, g2.players[0], 'xp', { u: g2.units[0].id }).err, 'ni en modos como Civilización');
  g2.cfg.mode = 'normal'; const u2 = g2.units.find(x => x.o === 0); u2.lv = 15; ok(/nivel 15/.test(E.perkDo(g2, g2.players[0], 'xp', { u: u2.id }).err || ''), 'la poción no pasa del nivel 15');
  const c2 = g2.cities.find(c => c.owner === 0); g2.graves = [{ id: 77, o: 0, name: 'Caído', lv: 5, pts: 0, sk: {}, cls: null, sub: null }];
  r = E.perkDo(g2, g2.players[0], 'rev', { c: c2.id, g: 77 }); ok(r.ok && !g2.graves.length && (g2.rv || []).some(x => x.name === 'Caído'), 'la resurrección gratis devuelve al caído sin gastar materiales');
  // cambio de misión diaria
  const D = 86400000, t0 = Date.UTC(2026, 0, 12, 17), d = { key: 'z' };
  PG.pg(d).ani = 100; let m = PG.missions(d, t0); ok(m.swap.cost === 15 && !m.swap.used, 'las misiones muestran el coste de cambiar');
  const old = m.daily[0], nu2 = PG.swapMission(d, old.id, t0); m = PG.missions(d, t0);
  ok(!m.daily.some(x => x.id === old.id) && m.daily.some(x => x.id === nu2.id) && m.daily.length === 3 && d.pg.ani === 85 && m.swap.used, 'se cambia por otra distinta y cuesta 15 ánimas');
  let e = ''; try { PG.swapMission(d, m.daily[1].id, t0); } catch (x) { e = x.message; } ok(/ya cambiaste/.test(e), 'solo una vez al día');
  m = PG.missions(d, t0 + D); ok(!m.swap.used, 'al día siguiente se puede de nuevo');
  const f = { key: 'f' }; PG.pg(f).ani = 100; PG.track(f, 'kills', 500, t0); PG.track(f, 'boss', 5, t0); PG.track(f, 'score', 900, t0); PG.track(f, 'finish', 1, t0); PG.track(f, 'win', 1, t0); PG.track(f, 'ranked', 1, t0);
  e = ''; try { PG.swapMission(f, PG.missions(f, t0).daily[0].id, t0); } catch (x) { e = x.message; } ok(/ya está completa/.test(e), 'no se puede cambiar una misión ya completa');
  const h2 = { key: 'h' }; PG.pg(h2).ani = 5; e = ''; try { PG.swapMission(h2, PG.missions(h2, t0).daily[0].id, t0); } catch (x) { e = x.message; } ok(/Te faltan 10/.test(e), 'sin ánimas suficientes se rechaza');
  const k2 = { key: 'k' }; PG.pg(k2).ani = 100; PG.track(k2, 'kills', 14, t0); const mk = PG.missions(k2, t0).daily.find(x => x.id === 'd_k15' || x.id === 'd_k40');
  // el progreso de la misión nueva empieza de cero aunque ya hubiera avance en esa métrica
  const first = PG.missions(k2, t0).daily[0], sw = PG.swapMission(k2, first.id, t0), after = PG.missions(k2, t0).daily.find(x => x.id === sw.id); ok(after.v === 0, 'la misión nueva empieza de cero');
  // servidor de verdad
  const dir = '/tmp/ada-perk'; fs.rmSync(dir, { recursive: true, force: true });
  const srv = spawn('node', ['server.js'], { cwd: __dirname + '/..', env: { ...process.env, DATA_DIR: dir, PORT: '3997' }, stdio: 'ignore' }); await sleep(2500);
  const conn = () => new Promise(res => { const ws = new WebSocket('ws://localhost:3997'), q = []; ws.onmessage = x => q.push(JSON.parse(x.data)); ws.onopen = () => res({ ws, q, send: o => ws.send(JSON.stringify(o)), wait: async (f, ms = 4000) => { const t = Date.now(); for (;;) { const i = q.findIndex(f); if (i >= 0) return q.splice(i, 1)[0]; if (Date.now() - t > ms) return null; await sleep(40); } } }); });
  const cc = await conn(); cc.send({ t: 'acc', a: 'reg', email: 'ben@x.com', name: 'Ben', pw: 'clave12345', games: [] }); await cc.wait(x => x.t === 'acc' && x.ok);
  cc.send({ t: 'acc', a: 'swap', id: 'd_k15' }); let q = await cc.wait(x => x.t === 'acc' && x.a === 'swap'); ok(q && q.err, 'el servidor responde al cambio de misión (con error si no corresponde)');
  cc.send({ t: 'create', name: 'Ben' }); await cc.wait(x => x.t === 'reward');
  cc.send({ t: 'perk', k: 'xp', u: 1 }); q = await cc.wait(x => x.t === 'err'); ok(q && /Te faltan 50/.test(q.m), 'sin ánimas suficientes el servidor rechaza el beneficio (tiene 10, cuesta 60)');
  cc.ws.close(); srv.kill();
  const h = fs.readFileSync(__dirname + '/../public/index.html', 'utf8');
  ok(/function perksSheet/.test(h) && /data-perk=/.test(h) && /data-swap/.test(h) && /openSheet\('perks'\)/.test(h), 'la pantalla tiene el panel de Beneficios y el botón de cambiar misión');
  console.log(bad ? 'FALLÓ ' + bad : 'Todo bien'); process.exit(bad ? 1 : 0);
})();
