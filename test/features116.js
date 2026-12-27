// v3.23.0 — avisos a Discord por webhook
require('./seed.js');
const http = require('http');
const E = require('../engine.js'), S = require('../shared.js'), PG = require('../progress.js');
const { Discord, changelog, clean } = require('../discord.js');
let bad = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) bad++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const got = []; let mode = 'ok', n429 = 0;
  const srv = http.createServer((q, r) => { let b = ''; q.on('data', c => b += c); q.on('end', () => {
    if (mode === '500') { r.statusCode = 500; return r.end('x'); }
    if (mode === '429' && n429++ < 1) { r.statusCode = 429; r.setHeader('content-type', 'application/json'); return r.end('{"retry_after":0.1}'); }
    got.push({ url: q.url, body: JSON.parse(b) }); r.statusCode = 204; r.end(); }); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const base = 'http://127.0.0.1:' + srv.address().port + '/api/webhooks/123456/abc-DEF_1';
  const meta = new Map(), store = { get: async k => meta.get(k) || null, set: async (k, v) => { meta.set(k, v); } };
  const mkD = env => new Discord(env, store, { insecureTest: true, gap: 5, publicUrl: 'https://juego.test/' });
  // validación de direcciones
  ok(!new Discord({ DISCORD_WEBHOOK_URL: 'https://evil.com/api/webhooks/1/a' }, null).enabled, 'una dirección que no es de Discord se ignora');
  ok(!new Discord({ DISCORD_WEBHOOK_URL: 'http://discord.com/api/webhooks/1/a' }, null).enabled, 'http sin cifrar se ignora');
  ok(new Discord({ DISCORD_WEBHOOK_URL: 'https://discord.com/api/webhooks/1234/abcDEF-_' }, null).enabled, 'una dirección de webhook de Discord es válida');
  ok(!new Discord({}, null).enabled, 'sin variables no hay avisos');
  let d = mkD({ DISCORD_WEBHOOK_URL: base }); ok(d.hooks.anuncios && d.hooks.clasificatoria, 'un solo webhook sirve para los dos canales');
  d = mkD({ DISCORD_WEBHOOK_ANUNCIOS: base, DISCORD_ROLE_CLASIF: '987654321' }); ok(d.hooks.anuncios && !d.hooks.clasificatoria, 'cada canal tiene su webhook');
  ok(await d.post('clasificatoria', {}) === false && got.length === 0, 'un canal sin webhook no envía nada ni falla');
  // envío y formato
  d = mkD({ DISCORD_WEBHOOK_URL: base, DISCORD_ROLE_CLASIF: '987654321' });
  const info = { e: '⚔️', n: 'Clásica', d: 'Partida clásica por turnos.', score: true, startAt: Date.UTC(2026, 0, 10, 21 + 5) };
  ok(await d.post('anuncios', d.rankedOpen(info, true)) === true && got.length === 1, 'se envía el aviso de sala abierta');
  let b = got[0].body; ok(/Clásica/.test(b.embeds[0].title) && /<t:\d+:t>/.test(b.embeds[0].fields[0].value) && /juego\.test/.test(b.embeds[0].fields[2].value), 'incluye el modo, la hora (que Discord traduce a cada zona) y el enlace');
  ok(b.content.includes('<@&987654321>') && b.allowed_mentions.roles[0] === '987654321' && !b.allowed_mentions.parse.length, 'avisa al rol y a nadie más');
  b = d.rankedOpen(info, false); ok(!b.content && !b.allowed_mentions.roles, 'las salas siguientes del día no vuelven a avisar al rol');
  // menciones de jugadores
  const rr = d.rankedResult(info, { rows: [{ name: '@everyone <@&1> `x`', bot: false, score: 321, win: true }, { name: 'Bot', bot: true, score: 100 }], lost: false, turn: 40 });
  ok(!/@everyone/.test(rr.embeds[0].description) && rr.allowed_mentions.parse.length === 0 && /\(bot\)/.test(rr.embeds[0].description) && /🥇/.test(rr.embeds[0].description), 'los nombres de jugadores no pueden mencionar a nadie y los bots se marcan');
  ok(/derrota/.test(d.rankedResult(info, { rows: [], lost: true, turn: 9 }).embeds[0].description), 'si pierden todos, lo dice');
  ok(clean('a\nb@c', 10) === 'a b＠c', 'se limpia el texto');
  // sin repeticiones
  got.length = 0; ok(await d.once('k1', 'anuncios', d.testMsg('x')) === true && await d.once('k1', 'anuncios', d.testMsg('x')) === 'dup' && got.length === 1, 'un mismo aviso no se repite');
  const d2 = mkD({ DISCORD_WEBHOOK_URL: base }); ok(await d2.once('k1', 'anuncios', d2.testMsg('x')) === 'dup', 'ni siquiera tras reiniciar el servidor (queda guardado)');
  // fallos
  mode = '500'; ok(await d.post('anuncios', d.testMsg('x')) === false, 'si Discord falla, no se rompe nada');
  mode = '429'; n429 = 0; got.length = 0; ok(await d.post('anuncios', d.testMsg('x')) === true && got.length === 1, 'ante «demasiadas peticiones» espera y reintenta');
  mode = 'ok'; const bad2 = new Discord({ DISCORD_WEBHOOK_URL: 'http://127.0.0.1:1/api/webhooks/1/a' }, null, { insecureTest: true, gap: 1 }); ok(await bad2.post('anuncios', {}) === false, 'si no hay conexión, tampoco rompe');
  got.length = 0; await Promise.all([1, 2, 3].map(i => d.post('anuncios', { content: 'm' + i }))); ok(got.map(x => x.body.content).join() === 'm1,m2,m3', 'los mensajes salen en orden');
  // changelog del README
  const rd = '## v9.9.9 — Prueba bonita\n\n- Nueva tienda de cosas.\n- Archivos que cambian: `engine.js`.\n- Arreglo del menú. Solo cambia `public/index.html`.\n\n## v9.9.8 — Vieja\n\n- Antiguo.\n';
  const ch = changelog(rd, '9.9.9'); ok(ch.title === 'Prueba bonita' && ch.bullets.length === 2 && ch.bullets[1] === 'Arreglo del menú.', 'del README sale el título y las viñetas sin detalles técnicos');
  ok(changelog(rd, '1.0.0') === null, 'si la versión no está en el README, no inventa nada');
  const vv = d.version('9.9.9', ch.title, ch.bullets); ok(/9\.9\.9/.test(vv.embeds[0].title) && /juego\.test/.test(vv.embeds[0].description), 'el aviso de versión lleva el enlace al juego');
  // ganchos de la clasificatoria
  const ev = [], games = new Map(); let nn = 0;
  const ctx = { games, E, S, newCode: () => 'D' + (++nn), touchGame() {}, dropGame: c => games.delete(c), log: { error() {} }, now: Date.UTC(2026, 0, 10, 17),
    onOpen: g => ev.push('open:' + g.ranked.mode), onStart: g => ev.push('start'), onResult: (g, r) => ev.push('res:' + r.rows.length + ':' + r.turn),
    accounts: { async load(k) { return { key: k }; }, async save() {} } };
  const g = PG.ensureRanked(ctx); ok(ev.join() === 'open:' + g.ranked.mode, 'al abrirse la sala del día se avisa una vez'); PG.ensureRanked(ctx); ok(ev.length === 1, 'y no se repite en cada vuelta del reloj');
  E.addPlayer(g, 'Ana', false, 't1').acc = 'A'; ctx.now = PG.dayStart(ctx.now) + 22 * 3600000; PG.ensureRanked(ctx); ok(ev[1] === 'start' && g.status === 'playing', 'al empezar se avisa');
  g.turn = 20; g.status = 'over'; g.winner = 0; await PG.settle(g, ctx); ok(ev[2] && /^res:3:20$/.test(ev[2]), 'al terminar se envía el top 3');
  const g2 = E.createGame('Z1', 'Ana', 't9'); E.addBot(g2, ''); g2.cfg.mode = 'normal'; E.startGame(g2); g2.turn = 20; g2.status = 'over'; g2.winner = 0; ev.length = 0; await PG.settle(g2, ctx); ok(!ev.length, 'las partidas normales no se anuncian');
  srv.close(); console.log(bad ? 'FALLÓ ' + bad : 'Todo bien'); process.exit(bad ? 1 : 0);
})();
