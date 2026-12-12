/* Aventura de almas — Duelo cooperativo (v1.87).
   Salas con código de 1 a 4 jugadores. El servidor corre la simulación de public/duelo.js a 30 Hz y manda a cada
   celular una foto del estado ~15 veces por segundo; los celulares solo mandan lo que tocan (joystick y botones).
   Mensajes (t:'dl'): create, join, rejoin, cfg, start, in, pick, again, leave. Sin dependencias. */
'use strict';
const crypto = require('crypto');
const D = require('./public/duelo.js');

const MAX_PLAYERS = 4, MAX_ROOMS = 40, TICK_MS = 33, SEND_EVERY = 2, EMPTY_MS = 120000, OVER_MS = 600000;
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const rooms = new Map();    // código -> sala
const byConn = new Map();   // conexión -> { code, pid }

const send = (c, o) => { try { c.send(JSON.stringify(o)); } catch (e) { /* conexión cerrada */ } };
const num = (v, lo, hi) => { v = +v; return Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : 0; };
const r2 = v => Math.round(v * 100) / 100;
const clean = (t, n) => String(t === undefined || t === null ? '' : t).replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, n);
const okImg = i => typeof i === 'string' && /^data:image\/png;base64,[A-Za-z0-9+/=]{20,7000}$/.test(i) ? i : null;
function newCode() { for (;;) { let c = ''; for (let i = 0; i < 4; i++) c += CODE_CHARS[crypto.randomInt(CODE_CHARS.length)]; if (!rooms.has(c)) return c; } }
const newTok = () => crypto.randomBytes(12).toString('hex');

function roster(room) { return room.pls.map(p => ({ id: p.id, name: p.name, img: p.img, on: !!p.c, host: p.id === room.host })); }
function pushRoom(room) { // lista de jugadores y ajustes (sala de espera y final)
  for (const p of room.pls) if (p.c) send(p.c, { t: 'dl', a: 'room', code: room.code, pid: p.id, host: room.host, phase: room.phase, diff: room.diff, pls: roster(room), res: room.res || null });
}
function desc(f) { return { id: f.id, k: f.k, sp: f.sp, nm: f.nm, w: f.w, tun: f.tun, r: f.r, mhp: f.mhp, boss: f.boss ? 1 : 0 }; }
function initMsg(room, p) {
  const s = room.s; p.sent = new Set(s.foes.map(f => f.id)); // el mensaje de inicio lleva a todos los enemigos actuales
  return { t: 'dl', a: 'init', W: s.W, H: s.H, n: s.n, me: p.id, diff: s.diff, pls: roster(room), nf: s.foes.map(desc) };
}
function snapshot(room, p, full) {
  const s = room.s, nf = [], sent = p.sent || (p.sent = new Set()); // cada jugador lleva su propia cuenta de qué enemigos ya conoce
  for (const f of s.foes) if (full || !sent.has(f.id)) { nf.push(desc(f)); sent.add(f.id); }
  if (sent.size > 400) { const live = new Set(s.foes.map(f => f.id)); for (const id of [...sent]) if (!live.has(id)) sent.delete(id); }
  const me = s.pls[p.id];
  return {
    t: 'dl', a: 's', tm: r2(s.t), w: s.wave, ph: s.phase, k: s.kills, ut: Math.ceil(s.upT > 0 ? s.upT : 0),
    p: s.pls.map(q => [q.id, r2(q.x), r2(q.y), Math.round(q.hp), q.mhp, r2(q.fx), r2(q.fy), q.inv > 0 ? 1 : 0, q.down ? 1 : 0, r2(q.rev), r2(q.dashCd), r2(q.spinCd), q.hurt > 0 ? 1 : 0, r2(q.reach), r2(q.spd), q.kills]),
    f: s.foes.map(f => [f.id, r2(f.x), r2(f.y), Math.round(f.hp)]),
    nf, sh: s.shots.map(q => [r2(q.x), r2(q.y)]), te: s.tele.map(t => [r2(t.x), r2(t.y), t.r, r2(t.t)]),
    ev: room.ev, up: me && me.opts ? me.opts.map(o => o.id) : null,
  };
}
function broadcastSnap(room) {
  for (const p of room.pls) if (p.c) send(p.c, snapshot(room, p, false));
  room.ev.length = 0; room.s.ev = room.ev;
}
function startRoom(room, portrait) {
  const n = room.pls.length;
  room.s = D.create(undefined, !!portrait, room.diff, n); room.ev = []; room.s.ev = room.ev; room.phase = 'play'; room.res = null; room.acc = 0; room.last = Date.now(); room.tickN = 0;
  room.pls.forEach((p, i) => { p.id = i; p.inp = { mx: 0, my: 0, atk: false, dash: false, spin: false }; });
  for (const p of room.pls) if (p.c) send(p.c, initMsg(room, p));
  pushRoom(room);
}
function finish(room) {
  const s = room.s;
  room.phase = 'over'; room.overAt = Date.now();
  room.res = { wave: s.wave, kills: s.kills, diff: s.diff, pls: s.pls.map((q, i) => ({ id: i, name: room.pls[i].name, kills: q.kills, dealt: Math.round(q.dealt) })) };
  broadcastSnap(room); pushRoom(room);
}
function tickRoom(room, dt) {
  const s = room.s; if (!s || room.phase !== 'play') return;
  room.acc += dt;
  while (room.acc >= TICK_MS / 1000 - 1e-9) {
    room.acc -= TICK_MS / 1000;
    const inps = room.pls.map(p => { const i = { mx: p.inp.mx, my: p.inp.my, atk: p.inp.atk, dash: p.inp.dash, spin: p.inp.spin }; p.inp.dash = p.inp.spin = false; return i; });
    D.step(s, inps, TICK_MS / 1000);
    room.tickN++;
    if (s.over) { finish(room); return; }
    if (room.tickN % SEND_EVERY === 0) broadcastSnap(room);
  }
}
function tickAll() {
  const now = Date.now();
  for (const [code, room] of [...rooms]) {
    if (room.phase === 'play') { const dt = Math.min(0.25, (now - room.last) / 1000); room.last = now; try { tickRoom(room, dt); } catch (e) { console.error('Duelo: error en sala', code, e); room.phase = 'over'; } }
    const anyone = room.pls.some(p => p.c);
    if (!anyone) { room.empty = room.empty || now; if (now - room.empty > EMPTY_MS) rooms.delete(code); } else room.empty = 0;
    if (room.phase === 'over' && now - room.overAt > OVER_MS && !anyone) rooms.delete(code);
  }
}
let timer = null;
function start() { if (!timer) { timer = setInterval(tickAll, TICK_MS); if (timer.unref) timer.unref(); } }
function stop() { if (timer) { clearInterval(timer); timer = null; } }

function handle(c, m) {
  if (!m || m.t !== 'dl') return false;
  start();
  const a = String(m.a || ''), ci = byConn.get(c), room = ci && rooms.get(ci.code), me = room && room.pls[ci.pidx];
  try {
    if (a === 'create' || a === 'join') {
      const name = clean(m.name, 14); if (!name) return send(c, { t: 'dl', a: 'err', m: 'Escribe tu nombre' }), true;
      if (ci) leave(c);
      let r;
      if (a === 'create') {
        if (rooms.size >= MAX_ROOMS) return send(c, { t: 'dl', a: 'err', m: 'Hay demasiadas salas abiertas ahora mismo' }), true;
        r = { code: newCode(), pls: [], host: 0, phase: 'lobby', diff: D.DIFFS[m.diff] ? m.diff : 'normal', s: null, ev: [], res: null, created: Date.now() };
        rooms.set(r.code, r);
      } else {
        r = rooms.get(clean(m.code, 8).toUpperCase());
        if (!r) return send(c, { t: 'dl', a: 'err', m: 'No existe esa sala' }), true;
        if (r.phase !== 'lobby') return send(c, { t: 'dl', a: 'err', m: 'Esa sala ya empezó; solo se puede volver a entrar con el mismo celular' }), true;
        if (r.pls.length >= MAX_PLAYERS) return send(c, { t: 'dl', a: 'err', m: 'La sala está llena (máx. ' + MAX_PLAYERS + ')' }), true;
      }
      const p = { id: r.pls.length, name, img: okImg(m.img), tok: newTok(), c, inp: { mx: 0, my: 0, atk: false, dash: false, spin: false } };
      r.pls.push(p); byConn.set(c, { code: r.code, pidx: r.pls.length - 1 });
      send(c, { t: 'dl', a: 'joined', code: r.code, tok: p.tok, pid: p.id });
      pushRoom(r); return true;
    }
    if (a === 'rejoin') {
      const r = rooms.get(clean(m.code, 8).toUpperCase()), idx = r ? r.pls.findIndex(p => p.tok && p.tok === String(m.tok || '')) : -1;
      if (idx < 0) return send(c, { t: 'dl', a: 'gone' }), true;
      if (ci) leave(c);
      const p = r.pls[idx]; if (p.c && p.c !== c) byConn.delete(p.c);
      p.c = c; byConn.set(c, { code: r.code, pidx: idx }); r.empty = 0;
      send(c, { t: 'dl', a: 'joined', code: r.code, tok: p.tok, pid: p.id });
      if (r.phase === 'play') send(c, initMsg(r, p));
      pushRoom(r); return true;
    }
    if (!room || !me) return true;
    if (a === 'leave') { leave(c); send(c, { t: 'dl', a: 'left' }); return true; }
    if (a === 'in') {
      me.inp.mx = num(m.mx, -1, 1); me.inp.my = num(m.my, -1, 1); me.inp.atk = !!m.atk;
      if (m.d) me.inp.dash = true; if (m.sp) me.inp.spin = true;
      return true;
    }
    if (a === 'pick') { if (room.phase === 'play' && room.s) D.pick(room.s, m.i | 0, me.id); return true; }
    if (a === 'cfg') { if (me.id === room.host && room.phase === 'lobby' && D.DIFFS[m.diff]) { room.diff = m.diff; pushRoom(room); } return true; }
    if (a === 'start') { if (me.id === room.host && room.phase === 'lobby') startRoom(room, !!m.portrait); return true; }
    if (a === 'again') { if (me.id === room.host && room.phase === 'over') { room.phase = 'lobby'; room.res = null; room.s = null; pushRoom(room); } return true; }
  } catch (e) { console.error('Duelo: error en mensaje', a, e); send(c, { t: 'dl', a: 'err', m: 'Error interno' }); }
  return true;
}
function leave(c) {
  const ci = byConn.get(c); byConn.delete(c); if (!ci) return;
  const room = rooms.get(ci.code); if (!room) return;
  const me = room.pls[ci.pidx];
  if (room.phase === 'lobby') { // en la sala de espera se quita al jugador y se renumera
    room.pls.splice(ci.pidx, 1); room.pls.forEach((p, i) => { p.id = i; const cc = p.c && byConn.get(p.c); if (cc) cc.pidx = i; });
    if (room.host >= room.pls.length || ci.pidx === room.host) room.host = 0;
    if (!room.pls.length) rooms.delete(room.code); else pushRoom(room);
  } else if (me) { me.c = null; me.inp.mx = me.inp.my = 0; me.inp.atk = false; if (room.host === me.id) { const nx = room.pls.find(p => p.c); if (nx) room.host = nx.id; } pushRoom(room); }
}
function close(c) {
  const ci = byConn.get(c); if (!ci) return;
  const room = rooms.get(ci.code), me = room && room.pls[ci.pidx];
  if (room && me && me.c === c && room.phase !== 'lobby') { byConn.delete(c); me.c = null; me.inp.mx = me.inp.my = 0; me.inp.atk = false; if (room.host === me.id) { const nx = room.pls.find(p => p.c); if (nx) room.host = nx.id; } pushRoom(room); }
  else leave(c);
}
module.exports = { handle, close, start, stop, rooms, byConn, tickRoom, tickAll, MAX_PLAYERS };
