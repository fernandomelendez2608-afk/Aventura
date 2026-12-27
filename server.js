'use strict';
/* Aventura de almas — servidor (HTTP + WebSocket, sin dependencias) */
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const E = require('./engine.js');
const WS = require('./ws-lite.js');
const S = require('./shared.js');
const Push = require('./push.js');
const { makeStores } = require('./store.js');
const { Accounts, Mailer } = require('./accounts.js');
const PG = require('./progress.js');

const PORT = process.env.PORT || 3000;
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const ADMIN_KEY = process.env.ADMIN_KEY || '';
const PUB = path.join(__dirname, 'public');
const SAVE_EVERY = +process.env.SAVE_EVERY_MS || 30000; // como mucho un guardado por partida cada 30 s (los cambios de turno se guardan enseguida)
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json' };
// archivos de la web que también se aceptan en la raíz (por si se subió el proyecto sin carpetas)
const ROOT_FILES = new Set(['index.html', 'vigia.html', 'duelo.html', 'duelo.js', 'coliseo.html', 'coliseo.js', 'tierras.html', 'tierras.js', 'sprites.js', 'shared.js', 'engine.js', 'botchat.js', 'sw.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png']);
const RETRY_MS = +process.env.RETRY_MS || 60000;
const SUBJECT = process.env.VAPID_SUBJECT || (/^https:\/\//.test(process.env.RENDER_EXTERNAL_URL || '') ? process.env.RENDER_EXTERNAL_URL : 'mailto:admin@example.com');

const { local, remote } = makeStores(process.env, DATA_DIR);
const games = new Map();   // código -> partida
const DL = require('./duelo-rooms.js');
const CO = require('./coliseo-rooms.js');
const TR = require('./tierras-rooms.js');
const GC = require('./globalchat.js');
const conns = new Map();   // conexión -> { code, pid, tok }
let remoteLoaded = !remote;
let vapid = null;
const accStore = remote || local;
const accounts = new Accounts({ get: k => accStore.getMeta(k), set: (k, v) => accStore.setMeta(k, v) }, new Mailer(process.env), console);
const TOP = new PG.Top({ get: k => accStore.getMeta(k), set: (k, val) => accStore.setMeta(k, val) }, S, console);
TOP.load().catch(() => {}); accounts.onSave = d => TOP.update(d); setInterval(() => TOP.flush(), 20000).unref(); setInterval(() => PG.flush(accounts), 30000).unref();
const accOf = new Map(); // conexión -> { d, sess }
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* ---------- guardado ---------- */
function touchGame(g, now) { g._d = true; g._dv = (g._dv || 0) + 1; g.rev = (g.rev || 0) + 1; if (now) g._now = true; }
let lastErrLog = 0;
function logSaveErr(e) { if (Date.now() - lastErrLog > 60000) { lastErrLog = Date.now(); console.error('No se pudo guardar en la nube (se reintentará):', e.message); } }
async function doSave(force) {
  const now = Date.now();
  for (const g of [...games.values()]) {
    if (!g._d) continue;
    if (!force && !g._now && now - (g._ls || 0) < SAVE_EVERY) continue;
    const ver = g._dv; let str;
    try { str = E.serialize(g); } catch (e) { console.error('Error serializando', g.code, e); continue; }
    g._ls = Date.now(); g._now = false;
    try { await local.save(g.code, str); } catch (e) { /* disco no disponible: no es grave si hay nube */ }
    if (remote) { try { await remote.save(g.code, str); } catch (e) { logSaveErr(e); continue; } }
    if (g._dv === ver) g._d = false;
  }
}
let savePromise = null;
function saveDirtyGames(force) {
  if (savePromise) return force ? savePromise.then(() => doSave(true)) : savePromise;
  savePromise = doSave(force).finally(() => { savePromise = null; });
  return savePromise;
}
function dropGame(code) {
  games.delete(code);
  local.remove(code).catch(() => {});
  if (remote) remote.remove(code).catch(e => logSaveErr(e));
}
function adopt(list, source) {
  let n = 0;
  for (const it of list) {
    let g; try { g = E.deserialize(it.data); } catch (e) { console.error('Partida ilegible:', it.code); continue; }
    if (!g || !g.code || !g.players) continue;
    const cur = games.get(g.code);
    if (cur && (cur.rev || 0) >= (g.rev || 0)) continue;
    if (g.status === 'playing' && g.endsAt < Date.now()) g.endsAt = Date.now() + Math.max(g.cfg.turnHours * 3600000, 600000); // sin turnos "de golpe" tras un reinicio
    if (g.status === 'over' && g.settled === undefined) g.settled = true; // partidas ya terminadas antes de las recompensas
    if (g.cfg.idleTurns === undefined) g.cfg.idleTurns = 2;
    for (const p of g.players) { if (!p.push) p.push = []; if (p.act === undefined) { p.act = true; p.idle = 0; p.auto = false; } }
    if (source === 'local' && remote) g._d = true; // subir a la nube lo que solo existía en disco
    games.set(g.code, g); n++;
  }
  return n;
}
async function loadRemote() {
  adopt(await remote.loadAll(), 'remote');
  remoteLoaded = true;
}
async function ensureVapid() {
  if (vapid) return;
  if (process.env.VAPID_PRIVATE_JSON) vapid = Push.vapidFromJSON(process.env.VAPID_PRIVATE_JSON);
  if (vapid) return;
  for (const st of [remote, local]) {
    if (!st || vapid) continue;
    try { vapid = Push.vapidFromJSON(await st.getMeta('vapid')); } catch (e) { /* se intenta con la siguiente */ }
  }
  if (vapid) return;
  if (remote && !remoteLoaded) return; // no inventar claves nuevas si la nube no responde: romperían las suscripciones existentes
  const v = Push.generateVapid(), s = JSON.stringify(v);
  try { if (remote) await remote.setMeta('vapid', s); } catch (e) { console.error('No se pudo guardar la clave de avisos en la nube:', e.message); if (remote) return; }
  try { await local.setMeta('vapid', s); } catch (e) { /* nada */ }
  vapid = v;
}

/* ---------- utilidades ---------- */
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
function newCode() {
  for (;;) {
    let c = ''; for (let i = 0; i < 5; i++) c += CODE_CHARS[crypto.randomInt(CODE_CHARS.length)];
    if (!games.has(c)) return c;
  }
}
const newToken = () => crypto.randomBytes(18).toString('hex');
const send = (c, o) => { try { c.send(JSON.stringify(o)); } catch (e) { /* conexión cerrada */ } };
function playerOf(g, token) { return token ? g.players.find(p => p.token === token) : null; }
/* ---------- enlace Coliseo ↔ mundo vivo (v3.7.0): ver worldlink.js ---------- */
const { worldsOf, worldRep, worldFame } = require('./worldlink.js').make({ games, playerOf, E, broadcast: g => broadcast(g) });
function bind(c, g, p) { conns.set(c, { code: g.code, pid: p.id, tok: p.token }); }
function dailyHook(c, d, g) { // premio por conectarte hoy a una partida + conteo de la clasificatoria para las misiones
  try {
    const rw = PG.login(d, Date.now()); if (g && g.ranked) PG.rankedJoin(d, g.code);
    if (rw) send(c, { t: 'reward', r: rw });
  } catch (e) { console.error('Premio diario', e.message); }
}
function joined(c, g, p, token) {
  const a = accOf.get(c); if (a && !p.acc) { p.acc = a.d.key; touchGame(g); }
  if (a) dailyHook(c, a.d, g);
  if (a) { const eq = PG.pg(a.d).eq || {}; p.cos = { ti: eq.title || null, fr: eq.frame || null }; }
  if (a) accounts.link(a.d, g.code, token, p.name).then(() => worldFame(a.d)).catch(() => {});
  send(c, { t: 'joined', code: g.code, token, pid: p.id, name: p.name, vapid: vapid ? vapid.pub : null });
}
function pushState(c) {
  const ci = conns.get(c); if (!ci) return;
  const g = games.get(ci.code); if (!g) return;
  send(c, { t: 's', s: E.snapshot(g, ci.pid, undefined, true) });
}
function broadcast(g) {
  for (const [c, ci] of conns) if (ci.code === g.code && c.open) pushState(c);
}
function fmtDur(ms) {
  const m = Math.max(1, Math.round(ms / 60000));
  if (m < 60) return m + ' min';
  const h = Math.floor(m / 60), r = m % 60;
  if (h >= 48) return Math.round(h / 24) + ' días';
  return h + ' h' + (r ? ' ' + r + ' min' : '');
}
const cap1 = s => s.charAt(0).toUpperCase() + s.slice(1);

/* ---------- avisos al celular ---------- */
function notify(g, p, payload, opts) {
  if (!vapid || !p || !p.push || !p.push.length) return;
  for (const sub of p.push.slice()) {
    Push.sendPush(sub, payload, vapid, SUBJECT, opts).then(st => {
      if (st === 404 || st === 410) { p.push = p.push.filter(x => x.endpoint !== sub.endpoint); touchGame(g); }
      else if (st >= 400) console.error('Aviso rechazado (' + st + ') por', new URL(sub.endpoint).hostname);
    }).catch(e => console.error('Aviso fallido:', e.message));
  }
}
const wants = (p, k) => !(p.pn && p.pn[k] === false); // preferencias de avisos del jugador (por defecto, todo activado)
function notifyTurn(g, before) {
  if (!vapid) return;
  const evs = g.events.filter(e => e.id >= before);
  for (const p of g.players) {
    if (p.bot || !p.push || !p.push.length || !wants(p, 'turn')) continue;
    if (!p.alive && g.status !== 'over') continue;
    const mine = evs.filter(e => e.to && e.to.includes(p.id));
    const dead = mine.filter(e => e.k === 'dead').length;
    const hits = mine.filter(e => e.k === 'hit' || e.k === 'phit').length;
    let title, body;
    if (g.status === 'over') {
      title = '🏁 Fin de la partida · ' + g.code;
      body = 'Gana ' + g.players[g.winner].name + (g.winner === p.id ? ' — ¡eres tú!' : '') + '.';
    } else if (p.auto) {
      if (p.autoNote) continue;
      p.autoNote = true;
      title = '🤖 Tu ejército está en piloto automático';
      body = 'Un bot lo dirige porque llevas varios turnos sin entrar. Abre el juego para retomar el mando.';
    } else {
      const pts = g.units.filter(u => u.o === p.id && u.pts > 0).length;
      const parts = [];
      if (dead) parts.push('perdiste ' + dead + (dead === 1 ? ' unidad' : ' unidades'));
      if (hits) parts.push('te atacaron ' + hits + (hits === 1 ? ' vez' : ' veces'));
      if (pts) parts.push(pts + (pts === 1 ? ' unidad tiene' : ' unidades tienen') + ' puntos por gastar');
      title = '⏰ Turno ' + g.turn + ' · ' + g.code;
      body = (parts.length ? cap1(parts.join(', ')) + '. ' : 'Empezó un nuevo turno. ') + 'Termina en ' + fmtDur(g.endsAt - Date.now()) + '.';
    }
    notify(g, p, { title, body, tag: 'turn-' + g.code, url: '/' }, { ttl: 6 * 3600, topic: 'turn' + g.code });
  }
}
function notifyAttacks(g, before) { // ataques de otros jugadores en tiempo real (máx. un aviso cada 5 min por jugador)
  if (!vapid) return;
  const now = Date.now();
  for (let i = g.events.length - 1; i >= 0; i--) {
    const e = g.events[i];
    if (e.id < before) break;
    if (e.k !== 'phit' || !e.to) continue;
    for (const pid of e.to) {
      const p = g.players[pid];
      if (!p || p.bot || !p.push || !p.push.length || !wants(p, 'attack')) continue;
      if (p._lp && now - p._lp < 5 * 60000) continue;
      p._lp = now;
      notify(g, p, { title: '⚔️ ¡Te están atacando! · ' + g.code, body: e.text, tag: 'atk-' + g.code, url: '/' }, { ttl: 3600, urgency: 'high', topic: 'atk' + g.code });
    }
  }
}
function notifyChat(g, msg) {
  if (!msg) return; // aviso al celular de quien no está mirando la partida (máx. uno cada 3 min por jugador)
  if (!vapid) return;
  const now = Date.now(), from = g.players[msg.p]; if (!from) return;
  for (const p of g.players) {
    if (p.bot || p.id === msg.p || !p.push || !p.push.length || !wants(p, 'chat')) continue;
    if (msg.al && E.pactOf(g, msg.p, p.id) !== 'alianza') continue;
    if ([...conns].some(([c, ci]) => c.open && ci.code === g.code && ci.pid === p.id)) continue; // ya la está viendo
    if (p._lc && now - p._lc < 3 * 60000) continue;
    p._lc = now;
    notify(g, p, { title: '💬 ' + from.name + (msg.al ? ' (aliados)' : '') + ' · ' + g.code, body: msg.x.slice(0, 120), tag: 'chat-' + g.code, url: '/' }, { ttl: 3600, urgency: 'normal', topic: 'chat' + g.code });
  }
}
const NT_TITLE = { prop: '📨 Propuesta de pacto', pact: '🤝 Diplomacia', horde: '🐺 ¡Horda en camino!' };
function notifyEvents(g, before) { // propuestas, pactos y hordas: aviso inmediato a los humanos implicados
  if (!vapid) return;
  const now = Date.now();
  for (const e of g.events) {
    if (e.id < before || !e.nt || !NT_TITLE[e.nt] || !e.to) continue;
    for (const pid of e.to) {
      const p = g.players[pid];
      if (!p || p.bot || p.auto || !p.push || !p.push.length || !wants(p, 'events')) continue;
      p._ln = p._ln || {};
      if (p._ln[e.nt] && now - p._ln[e.nt] < 60000) continue;
      p._ln[e.nt] = now;
      notify(g, p, { title: NT_TITLE[e.nt] + ' · ' + g.code, body: e.text, tag: e.nt + '-' + g.code, url: '/' }, { ttl: 3600, urgency: 'high', topic: e.nt + g.code });
    }
  }
}
function remindAll() { // aviso cuando queda poco para que acabe el turno y aún no pulsaste «Fin de turno»
  if (!vapid) return;
  const now = Date.now();
  for (const g of games.values()) {
    if (g.status !== 'playing' || g.cfg.turnHours < 2) continue;
    const total = g.cfg.turnHours * 3600000, left = g.endsAt - now;
    if (left <= 0 || left > Math.max(20 * 60000, total * 0.2)) continue;
    for (const p of g.players) {
      if (p.bot || p.auto || !p.alive || p.ready || !p.push || !p.push.length || !wants(p, 'remind') || p.remT === g.turn) continue;
      p.remT = g.turn; touchGame(g);
      notify(g, p, { title: '⏳ Se acaba el turno · ' + g.code, body: 'Quedan ' + fmtDur(left) + ' y aún no pulsas «Fin de turno».', tag: 'rem-' + g.code, url: '/' }, { ttl: 1800, topic: 'rem' + g.code });
    }
  }
}

/* ---------- turnos ---------- */
function advance(g) {
  const before = g.eid;
  E.advanceTurn(g);
  for (const p of g.players) if (!p.auto) p.autoNote = false;
  touchGame(g, true);
  notifyTurn(g, before);
  notifyEvents(g, before);
  broadcast(g);
}
function maybeAdvance(g) {
  if (g.status !== 'playing' || g.cfg.mode === 'mundo') return; // el mundo abierto solo avanza con el reloj
  const humans = g.players.filter(p => p.alive && !p.bot && !p.auto);
  if (humans.length && humans.every(p => p.ready)) advance(g);
}

/* ---------- WebSocket ---------- */
/* ---------- cuentas ---------- */
const gameCheck = (code, tok) => { const g = games.get(code), p = g && playerOf(g, tok); return p ? p.name : null; };
async function accGames(d, extra) {
  if (remote && !remoteLoaded) return (d.games || []).map(g => ({ code: g.c, token: g.k, name: g.n })); // la nube aún no responde: no se descarta nada
  return accounts.syncGames(d, extra, gameCheck);
}
async function onAccount(c, m, ip) {
  const a = String(m.a || ''), reply = o => send(c, Object.assign({ t: 'acc', a }, o));
  try {
    let r = null;
    if (a === 'reg') r = await accounts.register(ip, m.email, m.name, m.pw);
    else if (a === 'verify') r = await accounts.verify(ip, m.email, m.code);
    else if (a === 'login') r = await accounts.login(ip, m.email, m.pw);
    else if (a === 'reset') r = await accounts.reset(ip, m.email, m.code, m.pw);
    else if (a === 'resume') { const d = await accounts.resume(m.sess); if (!d) return reply({ fail: true }); r = { d, user: accounts.view(d), sess: m.sess }; }
    else if (a === 'resend') { await accounts.resend(ip, m.email, m.kind === 'reset' ? 'reset' : 'verify'); return reply({ ok: true }); }
    else if (a === 'forgot') { await accounts.forgot(ip, m.email); return reply({ ok: true }); }
    else if (a === 'logout') { const x = accOf.get(c); if (x) await accounts.logout(x.d, m.sess); accOf.delete(c); return reply({ ok: true }); }
    else if (a === 'del') { const x = accOf.get(c); if (!x) return reply({ err: 'Inicia sesión primero' }); await accounts.remove(x.d, m.pw); accOf.delete(c); return reply({ ok: true }); }
    else if (a === 'buy' || a === 'equip') {
      const x = accOf.get(c); if (!x) return reply({ err: 'Inicia sesión primero' });
      if (a === 'buy') PG.buy(x.d, S, String(m.id || '')); else PG.equip(x.d, S, String(m.slot || ''), m.id === null ? null : String(m.id || ''));
      await accounts.save(x.d);
      const ci2 = conns.get(c), g2 = ci2 && games.get(ci2.code), pl = g2 && g2.players[ci2.pid]; // mostrar el cambio de título/marco en la partida actual
      if (pl && pl.acc === x.d.key) { const eq = PG.pg(x.d).eq || {}; pl.cos = { ti: eq.title || null, fr: eq.frame || null }; touchGame(g2); broadcast(g2); }
      return reply({ ok: true, quiet: true, shop: true, user: accounts.view(x.d) });
    }
    else if (a === 'swap') {
      const x = accOf.get(c); if (!x) return reply({ err: 'Inicia sesión primero' });
      PG.swapMission(x.d, String(m.id || '')); await accounts.save(x.d);
      return reply({ ok: true, quiet: true, ms: PG.missions(x.d), user: accounts.view(x.d) });
    }
    else if (a === 'ms' || a === 'claim') {
      const x = accOf.get(c); if (!x) return reply({ err: 'Inicia sesión primero' });
      let got = null; if (a === 'claim') { got = PG.claim(x.d, String(m.id || '')); await accounts.save(x.d); }
      return reply({ ok: true, quiet: true, ms: PG.missions(x.d), got, user: accounts.view(x.d) });
    }
    else if (a === 'ack') { const x = accOf.get(c); if (x) { PG.pg(x.d).pend = []; await accounts.save(x.d); } return reply({ ok: true, quiet: true }); }
    else if (a === 'unlink') { const x = accOf.get(c); if (x) await accounts.unlink(x.d, m.code); return reply({ ok: true, quiet: true }); }
    else if (a === 'sync') { const x = accOf.get(c); if (!x) return reply({ fail: true }); return reply({ ok: true, games: await accGames(x.d, m.games) }); }
    else return;
    if (r.need) return reply({ need: r.need, email: r.email });
    accOf.set(c, { d: r.d });
    const ci = conns.get(c), g = ci && games.get(ci.code); // si ya está en una partida, se liga a la cuenta
    if (g && g.players[ci.pid] && g.players[ci.pid].token === ci.tok) { if (!g.players[ci.pid].acc) { g.players[ci.pid].acc = r.d.key; touchGame(g); } dailyHook(c, r.d, g); accounts.link(r.d, g.code, ci.tok, g.players[ci.pid].name).catch(() => {}); }
    reply({ ok: true, user: r.user, sess: r.sess, mail: accounts.mail.enabled, games: await accGames(r.d, m.games) });
  } catch (e) { reply({ err: e.message || 'Error' }); }
}
function onMessage(c, text, ip) {
  let m; try { m = JSON.parse(text); } catch (e) { return; }
  if (!m || typeof m.t !== 'string') return;
  if (m.t === 'acc') { onAccount(c, m, ip || '?'); return; }
  if (m.t === 'dl') { DL.handle(c, m); return; } // Duelo cooperativo (v1.87)
  if (m.t === 'tr') { const dOf = () => (accOf.get(c) || {}).d || null; TR.handle(c, m, { d: dOf, save: d => accounts.save(d) }); return; } // Tierras Rotas (v3.8.0)
  if (m.t === 'co') { const dOf = () => (accOf.get(c) || {}).d || null; CO.handle(c, m, { d: dOf, save: d => accounts.save(d), worlds: () => worldsOf(dOf()), rep: (code, kid, n) => worldRep(dOf(), code, kid, n), fame: () => worldFame(dOf()) }); return; } // Coliseo en vivo (v3.0.0)
  if (m.t === 'gc') { // chat global (v1.88)
    GC.handle(c, m, { ip, game: (code, tok) => { const g = games.get(code), p = g && playerOf(g, tok); return g && p && g.status === 'lobby' ? { n: g.players.length, max: E.maxPlayers(g) } : null; } }); return;
  }
  const ci = conns.get(c);
  try {
    if (m.t === 'create') {
      const name = String(m.name || '').trim().slice(0, 14);
      if (!name) return send(c, { t: 'err', m: 'Escribe tu nombre' });
      if (games.size >= 60) return send(c, { t: 'err', m: 'Servidor lleno de partidas' });
      const code = newCode(), token = newToken();
      const g = E.createGame(code, name, token);
      games.set(code, g);
      bind(c, g, g.players[0]);
      touchGame(g, true);
      joined(c, g, g.players[0], token);
      return pushState(c);
    }
    if (m.t === 'join') {
      const g = games.get(String(m.code || '').toUpperCase().trim());
      if (!g) return send(c, { t: 'err', m: 'No existe esa partida' });
      const name = String(m.name || '').trim().slice(0, 14);
      if (!name) return send(c, { t: 'err', m: 'Escribe tu nombre' });
      if (g.status === 'over') return send(c, { t: 'err', m: 'Esa partida ya terminó' });
      if (g.ranked && !accOf.get(c)) return send(c, { t: 'err', m: 'Para jugar la clasificatoria inicia sesión con tu cuenta (menú → Perfil)' });
      const token = newToken();
      if (g.status === 'lobby') {
        const p = E.addPlayer(g, name, false, token);
        if (!p) return send(c, { t: 'err', m: 'La partida está llena' });
        bind(c, g, p); touchGame(g, true);
        joined(c, g, p, token);
        return broadcast(g);
      }
      if (g.cfg.mode === 'mundo') { // mundo abierto: se entra cuando se quiera, con un lugar nuevo para nacer
        if (g.map && g.map.dz && m.start !== 'solo' && m.start !== 'grupo') return send(c, { t: 'startpick', code: g.code, world: g.worldName || null }); // mundo vivo: elige grupo o mercenario
        const p = E.joinWorld(g, name, token, { start: m.start === 'solo' ? 'solo' : 'grupo' });
        if (!p) return send(c, { t: 'err', m: 'El mundo está lleno o no hay un lugar libre para nacer' });
        bind(c, g, p); touchGame(g, true);
        joined(c, g, p, token);
        return broadcast(g);
      }
      // partida en curso: se ocupa el lugar de un bot
      const slots = E.replaceableSlots(g);
      if (!slots.length) return send(c, { t: 'err', m: 'La partida ya empezó y no hay ningún bot cuyo lugar ocupar' });
      if (m.slot === undefined || m.slot === null) return send(c, { t: 'slots', code: g.code, slots });
      const r = E.replaceBot(g, m.slot | 0, name, token);
      if (typeof r === 'string') { send(c, { t: 'err', m: r }); return send(c, { t: 'slots', code: g.code, slots: E.replaceableSlots(g) }); }
      bind(c, g, r); touchGame(g, true);
      joined(c, g, r, token);
      return broadcast(g);
    }
    if (m.t === 'auth') {
      const g = games.get(String(m.code || '').toUpperCase().trim());
      const p = g && playerOf(g, m.token);
      if (!p) return send(c, { t: 'authfail' });
      bind(c, g, p);
      joined(c, g, p, m.token);
      return pushState(c);
    }
    if (m.t === 'leave') { conns.delete(c); return send(c, { t: 'left' }); } // salió al menú: ya no recibe esa partida
    if (m.t === 'mygames') { // estado de las partidas guardadas en el celular
      const out = [];
      for (const q of (Array.isArray(m.games) ? m.games : []).slice(0, 30)) {
        const code = String((q && q.code) || '').toUpperCase().trim();
        const g = games.get(code), p = g && playerOf(g, q.token);
        if (!p) { out.push({ code, ok: false }); continue; }
        out.push({ code, ok: true, status: g.status, turn: g.turn, n: g.players.length, name: p.name, host: g.players[0] === p,
          ready: !!p.ready, auto: !!p.auto, alive: p.alive !== false, endsAt: g.endsAt || 0, winner: g.winner === undefined ? null : g.winner, you: p.id });
      }
      return send(c, { t: 'mygames', now: Date.now(), games: out });
    }
    if (!ci) return;
    const g = games.get(ci.code); if (!g) return;
    const pid = ci.pid;
    const me = g.players[pid];
    if (m.t === 'ping') return send(c, { t: 'pong' });
    if (m.t === 'layers') { if (g.map && g.map.pv) send(c, { t: 'layers', code: g.code, st: g.map.st, pv: g.map.pv }); return; } // fronteras: capas estáticas, una sola vez
    if (!me || me.bot) { conns.delete(c); return send(c, { t: 'kicked' }); } // su lugar ya no es suyo

    if (m.t === 'seen') { // la persona tiene la app abierta y a la vista
      if (g.status !== 'playing') return;
      const wasAuto = me.auto, changed = !me.act || me.idle > 0 || me.auto;
      E.markSeen(g, pid);
      if (changed) touchGame(g, wasAuto);
      if (wasAuto) broadcast(g);
      return;
    }
    if (m.t === 'push') {
      if (m.a === 'sub') {
        if (!Push.validSubscription(m.sub)) return send(c, { t: 'err', m: 'Tu navegador envió una suscripción de avisos no válida' });
        const sub = { endpoint: m.sub.endpoint, keys: { p256dh: m.sub.keys.p256dh, auth: m.sub.keys.auth } };
        const had = me.push.some(x => x.endpoint === sub.endpoint);
        me.push = me.push.filter(x => x.endpoint !== sub.endpoint); me.push.push(sub);
        if (me.push.length > 3) me.push.shift();
        touchGame(g);
        send(c, { t: 'push', ok: true, subs: me.push.length });
        if (!had) notify(g, me, { title: '🔔 Avisos activados', body: 'Te avisaré cuando empiece tu turno, te ataquen o se acabe el tiempo.', tag: 'welcome', url: '/' }, { ttl: 600 });
      } else if (m.a === 'prefs') {
        const pn = {}; for (const k of ['turn', 'attack', 'chat', 'events', 'remind']) if (m.pn && m.pn[k] === false) pn[k] = false;
        me.pn = pn; touchGame(g); send(c, { t: 'push', ok: true, subs: me.push.length });
      } else if (m.a === 'unsub') {
        me.push = me.push.filter(x => x.endpoint !== m.endpoint);
        touchGame(g);
        send(c, { t: 'push', ok: false, subs: me.push.length });
      }
      return;
    }
    if (m.t === 'lobby') {
      if (g.status !== 'lobby') return;
      if (m.a === 'nat') { const er = E.civSetNation(g, pid, String(m.id || '')); if (er) send(c, { t: 'err', m: er }); else { touchGame(g, true); broadcast(g); } return; }
      if (pid !== g.hostId) return send(c, { t: 'err', m: 'Solo el anfitrión puede hacer eso' });
      if (m.a === 'addbot') { if (!E.addBot(g, String(m.pers || ''))) return send(c, { t: 'err', m: 'No caben más jugadores' }); }
      else if (m.a === 'fillbots') { let n = Math.max(1, Math.min(40, m.n | 0 || 40)), added = 0; while (n-- > 0 && E.addBot(g, '')) added++; if (!added) return send(c, { t: 'err', m: 'No caben más jugadores' }); }
      else if (m.a === 'clearbots') { for (let i = g.players.length - 1; i > 0; i--) if (g.players[i].bot) g.players.splice(i, 1); g.players.forEach((p, k) => { p.id = k; p.color = E.COLORS ? E.COLORS[k] : p.color; }); }
      else if (m.a === 'remove') {
        const target = g.players.find(p => p.id === (m.id | 0));
        if (!target || target.id === g.hostId) return;
        E.removePlayer(g, target.id);
        for (const [cc, info] of [...conns]) { // reasignar números de jugador y expulsar al quitado
          if (info.code !== g.code) continue;
          const np = info.tok ? g.players.find(pp => pp.token === info.tok) : null;
          if (!np) { send(cc, { t: 'kicked' }); conns.delete(cc); } else info.pid = np.id;
        }
      }
      else if (m.a === 'cfg') {
        const h = Number(m.turnHours);
        if (h >= 0.01 && h <= 168) g.cfg.turnHours = h;
        const mt = m.maxTurns | 0;
        if (mt >= 0 && mt <= 1000) g.cfg.maxTurns = mt;
        if (['facil', 'normal', 'dificil'].includes(m.botLevel)) g.cfg.botLevel = m.botLevel;
        if (m.idleTurns !== undefined) { const it = m.idleTurns | 0; if (it >= 0 && it <= 10) g.cfg.idleTurns = it; }
        for (const k of Object.keys(S.WORLD_OPTS)) { // ajustes del mundo: solo valores permitidos
          const o = S.WORLD_OPTS[k];
          if (m[k] !== undefined && Object.prototype.hasOwnProperty.call(o.o, String(m[k]))) g.cfg[k] = typeof o.def === 'number' ? Number(m[k]) : String(m[k]);
        }
        E.trimPlayers(g); // si baja el máximo de jugadores del modo, sobran bots
      }
      else if (m.a === 'start') {
        const err = E.startGame(g);
        if (err) return send(c, { t: 'err', m: err });
      }
      touchGame(g, true);
      return broadcast(g);
    }
    if (m.t === 'skin') { // aspecto (aura y capa) de una unidad: solo con cosméticos que tu cuenta tiene
      const x = accOf.get(c), u = g.units.find(q => q.id === (m.id | 0));
      if (!x || !me || me.acc !== x.d.key) return send(c, { t: 'err', m: 'Inicia sesión con tu cuenta para usar tus aspectos' });
      if (!u || u.o !== pid) return send(c, { t: 'err', m: 'Esa unidad no es tuya' });
      const own = PG.pg(x.d).own || [], ok = (id, k) => id === null || id === '' || id === undefined || (S.SHOP_ALL[id] && S.SHOP_ALL[id].k === k && own.includes(id));
      const au = m.au === undefined ? (u.cs && u.cs.a) || null : m.au, cp = m.cp === undefined ? (u.cs && u.cs.c) || null : m.cp;
      if (!ok(au, 'aura') || !ok(cp, 'cape')) return send(c, { t: 'err', m: 'Todavía no tienes ese aspecto' });
      if (au || cp) u.cs = { a: au || undefined, c: cp || undefined }; else delete u.cs;
      touchGame(g); return pushState(c);
    }
    if (m.t === 'perk') { // beneficio con ánimas (v3.22.0): se paga al usarlo
      const x = accOf.get(c);
      if (!x || !me || me.acc !== x.d.key) return send(c, { t: 'err', m: 'Inicia sesión con tu cuenta para usar beneficios' });
      const k = String(m.k || ''), pr = E.PERK[k] && k !== 'max' ? E.perkPrice(me, k) : 0, a = PG.pg(x.d);
      if (pr && a.ani < pr) return send(c, { t: 'err', m: 'Te faltan ' + (pr - a.ani) + ' ánimas' });
      const r = E.perkDo(g, me, k, m);
      if (r.err) return send(c, { t: 'err', m: r.err });
      a.ani -= r.price; accounts.save(x.d).catch(() => {});
      touchGame(g); send(c, { t: 'msg', m: '✨ ' + r.msg + ` (−${r.price} ánimas)` }); send(c, { t: 'acc', a: 'buy', ok: true, quiet: true, shop: true, user: accounts.view(x.d) });
      return pushState(c);
    }
    if (m.t === 'chat') { // mensajes entre jugadores
      const err = E.chat(g, pid, m.text, !!m.al);
      if (err) return send(c, { t: 'err', m: err });
      try { notifyChat(g, [...g.chat].reverse().find(x => x.p === pid && !x.bot)); } catch (e) { console.error('chat push', e.message); }
      touchGame(g);
      return broadcast(g);
    }
    if (m.t === 'cmd') {
      if (m.a === 'force') {
        if (pid !== g.hostId || g.status !== 'playing') return;
        return advance(g);
      }
      if (m.a === 'release') { // el anfitrión libera el lugar de un jugador ausente
        if (pid !== g.hostId) return send(c, { t: 'err', m: 'Solo el anfitrión puede hacer eso' });
        const target = g.players[m.id | 0];
        const oldTok = target && target.token;
        const err = E.releasePlayer(g, m.id | 0);
        if (err) return send(c, { t: 'err', m: err });
        for (const [cc, info] of [...conns]) if (info.code === g.code && oldTok && info.tok === oldTok) { send(cc, { t: 'kicked' }); conns.delete(cc); }
        touchGame(g, true);
        return broadcast(g);
      }
      const wasAuto = me.auto, before = g.eid;
      const r = E.cmd(g, pid, m);
      if (r.err) return send(c, { t: 'err', m: r.err });
      touchGame(g);
      notifyAttacks(g, before);
      notifyEvents(g, before);
      if (r.msg) send(c, { t: 'msg', m: r.msg });
      const pvp = g.events.some(e => e.id >= before && (e.k === 'phit' || e.k === 'dip'));
      if (wasAuto || pvp) broadcast(g); else pushState(c);
      if (m.a === 'ready') maybeAdvance(g);
      return;
    }
  } catch (e) {
    console.error('Error en mensaje', m && m.t, e);
    send(c, { t: 'err', m: 'Error interno del servidor' });
  }
}

/* ---------- HTTP ---------- */
function gamesInfo() {
  return [...games.values()].map(g => ({ code: g.code, status: g.status, turn: g.turn, endsAt: g.endsAt, players: g.players.length }));
}
function storeInfo() {
  const st = remote || local;
  return { type: remote ? 'nube' : 'disco', ok: st.status.ok, lastOk: st.status.lastOk, error: st.status.lastError, pending: [...games.values()].filter(g => g._d).length };
}
function readBody(req, limit) {
  return new Promise((res, rej) => {
    let n = 0; const chunks = [];
    req.on('data', d => { n += d.length; if (n > limit) { rej(new Error('too big')); req.destroy(); } else chunks.push(d); });
    req.on('end', () => res(Buffer.concat(chunks).toString('utf8')));
    req.on('error', rej);
  });
}
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const p = url.pathname;
  if (p === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    return res.end(JSON.stringify({ ok: true, now: Date.now(), conns: [...conns.keys()].filter(c => c.open).length, games: gamesInfo(), store: storeInfo(), push: !!vapid }));
  }
  if (p === '/api/version') { // además de la versión, dice de qué versión es cada archivo de public/ que se está sirviendo (para detectar subidas incompletas)
    const files = {}; for (const f of ['index.html', 'duelo.html', 'duelo.js', 'coliseo.html', 'coliseo.js', 'tierras.html', 'tierras.js']) { try { const m = /ADA_BUILD:(\d+\.\d+\.\d+)/.exec(fs.readFileSync(path.join(PUB, f), 'utf8')); files[f] = m ? m[1] : null; } catch (e) { files[f] = null; } }
    res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' }); return res.end(JSON.stringify({ version: require('./package.json').version, files }));
  }
  if (p === '/api/top') {
    const me = (new URL(req.url, 'http://x').searchParams.get('me') || '').slice(0, 20);
    res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' });
    return res.end(JSON.stringify(TOP.list(me)));
  }
  if (p === '/api/ranked') {
    res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' });
    return res.end(JSON.stringify(PG.info({ games, E, S })));
  }
  if (p === '/api/backup' || p === '/api/restore') {
    if (!ADMIN_KEY || url.searchParams.get('key') !== ADMIN_KEY) { res.writeHead(403); return res.end('Clave de administrador inválida o no configurada (variable ADMIN_KEY)'); }
    if (p === '/api/backup') {
      res.writeHead(200, { 'Content-Type': 'application/json', 'Content-Disposition': 'attachment; filename="aventura-de-almas-backup.json"' });
      return res.end(JSON.stringify([...games.values()].map(g => E.serialize(g))));
    }
    if (req.method !== 'POST') { res.writeHead(405); return res.end('Usa POST con el JSON del respaldo'); }
    try {
      const arr = JSON.parse(await readBody(req, 30 * 1024 * 1024));
      let n = 0;
      for (const s of arr) { const g = E.deserialize(s); if (g && g.code) { g.endsAt = Math.max(g.endsAt, Date.now() + 600000); g.rev = (g.rev || 0) + 1000; games.set(g.code, g); touchGame(g, true); n++; } }
      res.writeHead(200, { 'Content-Type': 'text/plain' }); return res.end('Restauradas ' + n + ' partidas');
    } catch (e) { res.writeHead(400); return res.end('JSON inválido'); }
  }
  let f = p === '/' ? '/index.html' : p === '/vigia' ? '/vigia.html' : p === '/duelo' ? '/duelo.html' : p === '/coliseo' ? '/coliseo.html' : p === '/tierras' ? '/tierras.html' : p;
  f = path.normalize(f).replace(/^(\.\.[/\\])+/, '').replace(/\\/g, '/');
  const base = f.replace(/^\//, '');
  const candidates = ROOT_FILES.has(base) ? [path.join(__dirname, base), path.join(PUB, base)] : [path.join(PUB, f)];
  const tryNext = i => {
    if (i >= candidates.length) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('No encontrado'); }
    const full = candidates[i];
    fs.readFile(full, (err, data) => {
      if (err) return tryNext(i + 1);
      res.writeHead(200, { 'Content-Type': MIME[path.extname(full)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
      res.end(data);
    });
  };
  tryNext(0);
});

WS.attach(server, (c, req) => {
  const ip = String((req && req.headers && req.headers['x-forwarded-for']) || (req && req.socket && req.socket.remoteAddress) || '?').split(',')[0].trim();
  c.on('message', t => onMessage(c, t, ip));
  c.on('close', () => { conns.delete(c); accOf.delete(c); DL.close(c); CO.close(c); TR.close(c); GC.close(c); });
});

/* ---------- clasificatoria diaria y recompensas de cuenta (v3.18.0) ---------- */
const RK_CTX = {
  games, E, S, accounts, log: console, newCode, touchGame, dropGame,
  notify(g, p, rw) { for (const [c, ci] of conns) if (ci.code === g.code && ci.tok === p.token && c.open) send(c, { t: 'reward', r: rw }); },
};
/* ---------- avisos a Discord (v3.23.0): webhooks, sin bot ---------- */
const { Discord, changelog } = require('./discord.js');
const DC = new Discord(process.env, { get: k => accStore.getMeta(k), set: (k, v) => accStore.setMeta(k, v) });
const rkInfo = g => { const pre = S.PRESETS.find(x => x.id === g.ranked.mode) || {}; return { e: pre.e, n: pre.n || g.ranked.mode, d: pre.d || '', score: PG.SCORE_MODES.includes(g.ranked.mode), startAt: g.ranked.startAt }; };
const dcSafe = f => (...a) => { try { const r = f(...a); if (r && r.catch) r.catch(e => console.error('Discord:', e && e.message)); } catch (e) { console.error('Discord:', e && e.message); } };
if (DC.enabled) {
  RK_CTX.onOpen = dcSafe(async g => { const i = rkInfo(g), r = await DC.once('openday:' + g.ranked.day, 'clasificatoria', DC.rankedOpen(i, true)); if (r === 'dup') await DC.once('open:' + g.code, 'clasificatoria', DC.rankedOpen(i, false)); });
  RK_CTX.onStart = dcSafe(g => DC.once('start:' + g.code, 'clasificatoria', DC.rankedStart(rkInfo(g), { humans: g.players.filter(p => !p.bot).length, bots: g.players.filter(p => p.bot).length })));
  RK_CTX.onResult = dcSafe((g, res) => DC.once('res:' + g.code, 'clasificatoria', DC.rankedResult(rkInfo(g), res)));
}
async function discordBoot() {
  if (!DC.enabled) return;
  console.log('Discord: avisos activados →', DC.describe());
  if (process.env.DISCORD_TEST === '1') for (const k of ['anuncios', 'clasificatoria']) DC.post(k, DC.testMsg(k));
  if (!DC.announceVersion || !DC.hooks.anuncios) return;
  if (!remote) { console.log('Discord: sin guardado en la nube no se anuncian versiones (se repetiría en cada reinicio).'); return; }
  const v = require('./package.json').version; let ch = null; try { ch = changelog(fs.readFileSync(path.join(__dirname, 'README.md'), 'utf8'), v); } catch (e) { /* sin README */ }
  DC.once('ver:' + v, 'anuncios', DC.version(v, ch && ch.title, ch && ch.bullets));
}

/* ---------- reloj de turnos, guardado y "mantener despierto" ---------- */
let lastRetry = 0;
setInterval(() => {
  const now = Date.now();
  for (const g of [...games.values()]) {
    if (g.status === 'playing' && now >= g.endsAt) { try { advance(g); } catch (e) { console.error('Error avanzando turno', g.code, e); g.endsAt = now + 60000; } }
  }
  try { remindAll(); } catch (e) { console.error('Error en recordatorios', e); }
  if (remoteLoaded) {
    try { for (const g of games.values()) if (g.status === 'playing') PG.sample(g, E, k => accounts.cache.get(k), k => { accounts.load(k).catch(() => {}); }); } catch (e) { console.error('Misiones', e.message); }
    try { PG.ensureRanked(RK_CTX); } catch (e) { console.error('Clasificatoria', e.message); }
    for (const g of games.values()) if (g.status === 'over' && !g.settled) { touchGame(g); PG.settle(g, RK_CTX).catch(e => console.error('Recompensas', e.message)); }
  }
  saveDirtyGames().catch(() => {});
  for (const [code, g] of [...games]) { // limpiar partidas terminadas o abandonadas hace mucho
    const idle = now - (g.status === 'lobby' ? g.created : g.endsAt);
    if ((g.status === 'over' && idle > 7 * 86400000) || (g.status === 'lobby' && idle > 2 * 86400000)) dropGame(code);
  }
  if (remote && !remoteLoaded && now - lastRetry > RETRY_MS) { lastRetry = now; loadRemote().then(() => { console.log('Nube restablecida: partidas cargadas'); return ensureVapid(); }).catch(() => {}); }
  if (!vapid && (remoteLoaded || !remote) && now - lastRetry > RETRY_MS) { lastRetry = now; ensureVapid().catch(() => {}); }
}, 2000);
setInterval(() => { for (const c of conns.keys()) { if (c.open) c.ping(); } }, 25000);
const SELF = process.env.RENDER_EXTERNAL_URL;
if (SELF) setInterval(() => { fetch(SELF + '/health', { signal: AbortSignal.timeout(10000) }).catch(() => {}); }, 9 * 60 * 1000);

/* ---------- arranque y cierre ---------- */
let closing = false;
async function shutdown() {
  if (closing) return; closing = true;
  console.log('Cerrando: guardando partidas…');
  try { await Promise.race([saveDirtyGames(true), sleep(8000)]); } catch (e) { /* nada */ }
  process.exit(0);
}
for (const sig of ['SIGTERM', 'SIGINT']) process.on(sig, shutdown);
process.on('unhandledRejection', e => console.error('Promesa sin manejar:', e && e.message || e));

const bootP = (async function boot() {
  adopt(await local.loadAll(), 'local');
  if (remote) {
    for (let i = 1; i <= 3 && !remoteLoaded; i++) {
      try { await loadRemote(); } catch (e) { console.error('No se pudo leer la nube (intento ' + i + '/3):', e.message); if (i < 3) await sleep(2000); }
    }
    if (!remoteLoaded) console.error('Se arranca con lo que hay en disco; se reintentará cada minuto.');
  }
  await ensureVapid().catch(e => console.error('Avisos no disponibles:', e.message));
  await TR.init({ get: k => accStore.getMeta(k), set: (k, v) => accStore.setMeta(k, v) }).catch(e => console.error('Tierras Rotas no pudo arrancar:', e && e.message));
  console.log('Partidas cargadas:', games.size, '· guardado en', remote ? 'la nube (Upstash)' : 'disco local (se pierde si Render reinicia)', '· avisos', vapid ? 'listos' : 'no disponibles');
  server.listen(PORT, () => console.log('Aventura de almas escuchando en el puerto', PORT));
  discordBoot().catch(e => console.error('Discord:', e && e.message));
})();
if (process.env.ADA_TEST) module.exports = { ready: bootP, games, conns, advance, remindAll, notifyAttacks, notifyEvents, touchGame };
