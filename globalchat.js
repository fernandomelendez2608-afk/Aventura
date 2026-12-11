/* Aventura de almas — Chat global (v1.88).
   Una sola sala pública para todos los que la abran: historial corto en memoria (se pierde si el servidor reinicia),
   límites contra spam y mensajes de invitación a partidas que están en sala de espera.
   Mensajes (t:'gc'): join, say, leave. Sin dependencias. */
'use strict';
const HIST = 80, MAX_TEXT = 200, MIN_GAP = 1200, PER_MIN = 14, IP_PER_MIN = 40, INV_GAP = 20000, MUTE_MS = 60000;
const subs = new Map();   // conexión -> { name, last, hits: [], inv: 0, strikes: 0, mutedUntil: 0, ip }
const hist = [];
const ipHits = new Map(); // ip -> [marcas de tiempo]
let seq = 1, lastOn = 0, onTimer = null;
const send = (c, o) => { try { c.send(JSON.stringify(o)); } catch (e) { /* conexión cerrada */ } };
const clean = (t, n) => String(t === undefined || t === null ? '' : t).replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const noLinks = t => t.replace(/(https?:\/\/|www\.)\S+/gi, '[enlace]').replace(/\b[\w-]+\.(com|net|org|io|gg|ly|me|co|ec|es|xyz|ru|tk)\b\S*/gi, '[enlace]');
function broadcast(o, except) { for (const c of subs.keys()) if (c !== except) send(c, o); }
function announceOn() { // cuántos hay conectados (con un pequeño retraso para no repetirlo en cada entrada o salida)
  if (onTimer) return; onTimer = setTimeout(() => { onTimer = null; lastOn = subs.size; broadcast({ t: 'gc', a: 'on', n: subs.size }); }, 1500); if (onTimer.unref) onTimer.unref();
}
/* ctx.game(código, clave) debe devolver { n, max } si la partida está en sala de espera y esa clave es de uno de sus jugadores; si no, null */
function handle(c, m, ctx) {
  const a = String(m.a || ''), now = Date.now(); ctx = ctx || {};
  if (a === 'join') {
    if (!subs.has(c)) subs.set(c, { name: '', last: 0, hits: [], inv: 0, strikes: 0, mutedUntil: 0, ip: ctx.ip || '?' });
    send(c, { t: 'gc', a: 'hist', h: hist, n: subs.size }); announceOn(); return true;
  }
  if (a === 'leave') { close(c); return true; }
  if (a !== 'say') return false;
  const st = subs.get(c); if (!st) return send(c, { t: 'gc', a: 'err', m: 'Abre el chat primero' }), true;
  const name = clean(m.name, 14); if (!name) return send(c, { t: 'gc', a: 'err', m: 'Escribe tu nombre' }), true;
  if (now < st.mutedUntil) return send(c, { t: 'gc', a: 'err', m: 'Escribes demasiado rápido; espera un momento' }), true;
  st.hits = st.hits.filter(t => now - t < 60000); const ih = (ipHits.get(st.ip) || []).filter(t => now - t < 60000);
  if (now - st.last < MIN_GAP || st.hits.length >= PER_MIN || ih.length >= IP_PER_MIN) {
    if (++st.strikes >= 4) { st.mutedUntil = now + MUTE_MS; st.strikes = 0; }
    return send(c, { t: 'gc', a: 'err', m: 'Más despacio, por favor' }), true;
  }
  let text = noLinks(clean(m.text, MAX_TEXT)), inv = null;
  if (m.inv && typeof m.inv === 'object') { // invitación a una partida abierta
    const g = ctx.game ? ctx.game(String(m.inv.code || '').toUpperCase().trim(), String(m.inv.tok || '')) : null;
    if (!g) return send(c, { t: 'gc', a: 'err', m: 'Esa partida ya no está abierta (solo se invita desde la sala de espera)' }), true;
    if (now - st.inv < INV_GAP) return send(c, { t: 'gc', a: 'err', m: 'Espera unos segundos antes de invitar otra vez' }), true;
    st.inv = now; inv = { code: String(m.inv.code).toUpperCase().trim().slice(0, 8), n: g.n | 0, max: g.max | 0 };
    if (!text) text = '¡Únete a mi partida!';
  }
  if (!text) return true;
  st.last = now; st.hits.push(now); ih.push(now); ipHits.set(st.ip, ih); st.strikes = 0; st.name = name;
  if (ipHits.size > 500) for (const [k, v] of ipHits) if (!v.length || now - v[v.length - 1] > 60000) ipHits.delete(k);
  const msg = { id: seq++, ts: now, n: name, x: text }; if (inv) msg.inv = inv;
  hist.push(msg); while (hist.length > HIST) hist.shift();
  broadcast({ t: 'gc', a: 'msg', m: msg }); return true;
}
function close(c) { if (subs.delete(c)) announceOn(); }
module.exports = { handle, close, subs, hist, reset() { subs.clear(); hist.length = 0; ipHits.clear(); } };
