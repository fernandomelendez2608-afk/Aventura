// v3.19.0 — tienda de ánimas, marcos/títulos y aspecto de unidades
require('./seed.js');
const { spawn } = require('child_process'), fs = require('fs'), path = require('path');
const S = require('../shared.js'), PG = require('../progress.js');
let bad = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) bad++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  // catálogo
  const all = Object.values(S.SHOP).flat();
  ok(all.length >= 25 && new Set(all.map(i => i.id)).size === all.length, 'el catálogo tiene ' + all.length + ' objetos con ids únicos');
  ok(all.every(i => i.p > 0 && i.n) && Object.keys(S.SHOP).join() === 'aura,cape,frame,title', 'cada objeto tiene nombre y precio; 4 categorías');
  ok(S.SHOP.aura.concat(S.SHOP.cape, S.SHOP.frame).every(i => /^#[0-9a-f]{6}$/i.test(i.c)), 'auras, capas y marcos tienen color');
  // compra y equipo (lógica)
  const d = {}; PG.pg(d).ani = 100;
  ok(PG.buy(d, S, 'ti_aprendiz').n === 'Aprendiz' && d.pg.ani === 70 && d.pg.own.includes('ti_aprendiz'), 'comprar descuenta ánimas');
  ok(d.pg.eq.title === 'ti_aprendiz', 'el primer título se equipa solo');
  let e = ''; try { PG.buy(d, S, 'ti_aprendiz'); } catch (x) { e = x.message; } ok(/Ya lo tienes/.test(e), 'no se compra dos veces');
  e = ''; try { PG.buy(d, S, 'au_oro'); } catch (x) { e = x.message; } ok(/Te faltan 80/.test(e) && d.pg.ani === 70, 'sin ánimas suficientes no compra');
  d.pg.ani = 999; e = ''; try { PG.buy(d, S, 'fr_oro'); } catch (x) { e = x.message; } ok(/nivel 10/.test(e) && d.pg.ani === 999, 'objetos de nivel alto piden nivel');
  e = ''; try { PG.buy(d, S, 'no_existe'); } catch (x) { e = x.message; } ok(/no existe/.test(e), 'un objeto inventado se rechaza');
  PG.buy(d, S, 'au_azul'); e = ''; try { PG.equip(d, S, 'title', 'ti_cazador'); } catch (x) { e = x.message; } ok(/no lo tienes/.test(e), 'no puedes equipar lo que no compraste');
  e = ''; try { PG.equip(d, S, 'frame', 'au_azul'); } catch (x) { e = x.message; } ok(/no va ahí/.test(e), 'cada objeto solo va en su espacio');
  PG.equip(d, S, 'title', null); ok(!d.pg.eq.title, 'se puede quitar el título');
  // servidor de verdad
  const dir = '/tmp/ada-shop'; fs.rmSync(dir, { recursive: true, force: true });
  const start = () => spawn('node', ['server.js'], { cwd: __dirname + '/..', env: { ...process.env, DATA_DIR: dir, PORT: '3995' }, stdio: 'ignore' });
  let srv = start(); await sleep(2500);
  const conn = () => new Promise(res => { const ws = new WebSocket('ws://localhost:3995'), q = []; ws.onmessage = m => q.push(JSON.parse(m.data)); ws.onopen = () => res({ ws, q, send: o => ws.send(JSON.stringify(o)), wait: async (f, ms = 4000) => { const t = Date.now(); for (;;) { const i = q.findIndex(f); if (i >= 0) return q.splice(i, 1)[0]; if (Date.now() - t > ms) return null; await sleep(40); } } }); });
  let c = await conn(); c.send({ t: 'acc', a: 'reg', email: 'ana@x.com', name: 'Ana', pw: 'clave12345', games: [] });
  let r = await c.wait(m => m.t === 'acc' && m.ok); ok(r && r.user.lvl === 1 && r.user.ani === 0, 'la cuenta nueva entra con nivel 1 y 0 ánimas');
  c.ws.close(); srv.kill(); await sleep(1500);
  const af = fs.readdirSync(dir).find(f => /^meta-acc-/.test(f)); const ap = path.join(dir, af); const j = JSON.parse(fs.readFileSync(ap, 'utf8'));
  const acc = typeof j === 'string' ? JSON.parse(j) : (j.v ? JSON.parse(j.v) : j); acc.pg = acc.pg || {}; Object.assign(acc.pg, { lvl: 12, xp: 0, ani: 1000, own: [], eq: {}, pend: [], day: { k: 0, xp: 0 } });
  fs.writeFileSync(ap, typeof j === 'string' ? JSON.stringify(JSON.stringify(acc)) : j.v ? JSON.stringify(Object.assign(j, { v: JSON.stringify(acc) })) : JSON.stringify(acc));
  srv = start(); await sleep(2500);
  c = await conn(); c.send({ t: 'acc', a: 'login', email: 'ana@x.com', pw: 'clave12345', games: [] });
  r = await c.wait(m => m.t === 'acc' && m.ok); ok(r && r.user.ani === 1000 && r.user.lvl === 12, 'la cuenta conserva nivel y ánimas');
  c.send({ t: 'acc', a: 'buy', id: 'au_oro' }); r = await c.wait(m => m.t === 'acc' && m.shop); ok(r && r.user.ani === 850 && r.user.own.includes('au_oro'), 'comprar por la red descuenta y guarda');
  { const tp = await (await fetch('http://localhost:3995/api/top?me=' + r.user.tid)).json(); ok(tp.top.length === 1 && tp.top[0].n === 'Ana' && tp.top[0].lvl === 12 && tp.top[0].me === 1, 'tras guardar la cuenta, aparece en el Top 100 con su nivel'); }
  c.send({ t: 'acc', a: 'buy', id: 'fr_oro' }); await c.wait(m => m.shop); c.send({ t: 'acc', a: 'buy', id: 'ti_cazador' }); r = await c.wait(m => m.shop);
  ok(r.user.eq.title === 'ti_cazador' && r.user.eq.frame === 'fr_oro', 'marco y título comprados quedan puestos');
  c.send({ t: 'acc', a: 'buy', id: 'ti_leyenda' }); r = await c.wait(m => m.a === 'buy' && m.err); ok(r && /nivel 30/.test(r.err), 'el servidor rechaza objetos de nivel que no tienes');
  // partida: el título sale en la sala y el aspecto se guarda en la unidad
  c.send({ t: 'create', name: 'Ana' }); await c.wait(m => m.t === 'joined');
  let st = await c.wait(m => m.t === 's'); ok(st && st.s.players[0].ti === 'ti_cazador' && st.s.players[0].fr === 'fr_oro', 'el título y el marco viajan a la sala');
  c.send({ t: 'lobby', a: 'addbot' }); await sleep(300); c.send({ t: 'lobby', a: 'start' });
  const sp = await c.wait(m => m.t === 's' && m.s.status === 'playing' && m.s.mine && m.s.mine.length, 6000); const me = sp.s.mine.find(u => !u.sm && !u.bs) || sp.s.mine[0];
  c.send({ t: 'skin', id: me.id, au: 'au_oro' }); st = await c.wait(m => m.t === 's' && m.s.mine && m.s.mine.find(u => u.id === me.id && u.cs));
  ok(st && st.s.mine.find(u => u.id === me.id).cs.a === 'au_oro', 'el aura se guarda en la unidad y vuelve en el estado');
  c.send({ t: 'skin', id: me.id, cp: 'cp_rojo' }); const e2 = await c.wait(m => m.t === 'err'); ok(e2 && /no tienes/.test(e2.m), 'una capa que no compraste se rechaza');
  c.send({ t: 'skin', id: me.id, au: 'ti_cazador' }); const e3 = await c.wait(m => m.t === 'err'); ok(!!e3, 'un título no se puede poner de aura');
  c.send({ t: 'skin', id: me.id, au: null }); st = await c.wait(m => m.t === 's' && m.s.mine && m.s.mine.find(u => u.id === me.id && !u.cs)); ok(!!st, 'se puede quitar el aura');
  c.ws.close();
  // un jugador sin cuenta no puede usar aspectos
  let c2 = await conn(); c2.send({ t: 'create', name: 'Beto' }); await c2.wait(m => m.t === 'joined'); c2.send({ t: 'lobby', a: 'addbot' }); await sleep(300); c2.send({ t: 'lobby', a: 'start' });
  const s3 = await c2.wait(m => m.t === 's' && m.s.status === 'playing' && m.s.mine && m.s.mine.length, 5000);
  c2.send({ t: 'skin', id: s3.s.mine[0].id, au: 'au_oro' }); const e4 = await c2.wait(m => m.t === 'err'); ok(e4 && /Inicia sesión/.test(e4.m), 'sin cuenta no se pueden usar aspectos');
  c2.ws.close(); srv.kill();
  const h = fs.readFileSync(__dirname + '/../public/index.html', 'utf8');
  ok(/id="shM"/.test(h) && /data-shbuy/.test(h) && /skinSheet/.test(h) && /cosTag/.test(h) && /SHOP_ALL\[o\.au\]/.test(h), 'el menú tiene la tienda, el aspecto de unidad y los títulos');
  console.log(bad ? 'FALLÓ ' + bad : 'Todo bien'); process.exit(bad ? 1 : 0);
})();
