/* Aventura de almas — Coliseo en vivo (v3.2.0): salas de 1 a 8 jugadores.
   El servidor corre la simulación de public/coliseo.js a 30 Hz y manda a cada celular una foto del estado ~15 veces por segundo;
   los celulares solo mandan lo que tocan (joystick, ataque, guardia, esquiva). Mensajes (t:'co'):
   create, join, rejoin, cfg, pick, start, in, skill, loot, again, leave. Sin dependencias. */
'use strict';
const crypto = require('crypto');
const C = require('./public/coliseo.js');

const MAX_PLAYERS = 8, MAX_ROOMS = 30, TICK_MS = 33, SEND_EVERY = 2, EMPTY_MS = 120000, OVER_MS = 600000;
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const rooms = new Map(), byConn = new Map();
const MODES = ['coop', 'ffa', 'torneo'];
const ST = { idle: 0, wu: 1, act: 2, rec: 3, roll: 4, stg: 5, dead: 6 };

const send = (c, o) => { try { c.send(JSON.stringify(o)); } catch (e) { /* conexión cerrada */ } };
const num = (v, lo, hi) => { v = +v; return Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : 0; };
const r1 = v => Math.round(v * 10) / 10;
const clean = (t, n) => String(t === undefined || t === null ? '' : t).replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, n);
function newCode() { for (;;) { let c = ''; for (let i = 0; i < 4; i++) c += CODE_CHARS[crypto.randomInt(CODE_CHARS.length)]; if (!rooms.has(c)) return c; } }
const newTok = () => crypto.randomBytes(12).toString('hex');
const emptyInp = () => ({ mx: 0, my: 0, aim: null, atk: false, block: false, dodge: false, summon: false });
const dayN = () => Math.floor(Date.now() / 86400000);                       // la tienda cambia cada día
const shopSeed = p => (dayN() * 31 + p.sid) | 0;
function saveP(p) { // guarda la ficha en la cuenta (si ha iniciado sesión)
  const x = p.ctx; const d = x && x.d && x.d(); if (!d || !p.build) return;
  d.gl = C.saveBuild(p.build); p.saved = true; if (x.save) Promise.resolve(x.save(d)).catch(e => console.error('Coliseo: no se pudo guardar', e && e.message));
}
function loadP(p, x) { // al entrar: si la cuenta tiene gladiador, se usa; si no, ficha nueva
  p.ctx = x || null; const d = x && x.d && x.d(); const b = d && d.gl ? C.loadBuild(d.gl) : null;
  if (b) { p.build = b; p.saved = true; } else if (!p.build) { p.build = C.newBuild(p.cls, p.weapon); p.saved = false; }
  p.dirty = true;
}
const fresh = p => !p.saved && p.build.lvl === 1 && p.build.xp === 0 && !p.build.sub && !Object.keys(p.build.sk).length && !p.build.inv.length;

const roster = room => room.pls.map(p => ({ id: p.id, name: p.name, cls: p.build.cls, weapon: p.build.w.k, lvl: p.build.lvl, rk: C.campSummary(p.build).rk, on: !!p.c, host: p.id === room.host }));
function pushRoom(room) {
  for (const p of room.pls) if (p.c) send(p.c, { t: 'co', a: 'room', code: room.code, pid: p.id, host: room.host, phase: room.phase, mode: room.mode, ct: room.mode === 'coop' ? room.ct || null : null, arena: room.arena || 'clasica', pls: roster(room), res: room.res || null, gl: Object.assign(C.summary(p.build, shopSeed(p)), worldSummary(p), { saved: !!p.saved, fresh: fresh(p), acct: !!(p.ctx && p.ctx.d && p.ctx.d()) }) });
}
function desc(f) { return { id: f.id, kd: f.kind, pid: f.kind === 'm' ? f.own : f.pid, nm: f.name, sp: f.eid || 'unit', r: f.r, big: f.big || 0, boss: f.boss ? 1 : 0, el: f.elite ? 1 : 0, team: f.team, cls: f.b ? f.b.cls : undefined }; }
function snapshot(room, p) {
  const s = room.s, nf = [], sent = p.sent || (p.sent = new Set());
  for (const f of s.F) if (!sent.has(f.id)) { nf.push(desc(f)); sent.add(f.id); }
  if (sent.size > 500) { const live = new Set(s.F.map(f => f.id)); for (const id of [...sent]) if (!live.has(id)) sent.delete(id); }
  const me = s.F.find(f => f.kind === 'p' && f.pid === p.id), b = me && me.b;
  const heavy = b && (p.dirty || p.lastLvl !== b.lvl || p.lastPh !== s.phase || p.lastOff !== s.offers[p.id]); if (b) { p.lastLvl = b.lvl; p.lastPh = s.phase; p.lastOff = s.offers[p.id]; p.dirty = false; }
  return {
    t: 'co', a: 's', tm: r1(s.t), ph: s.phase, pt: Math.ceil(Math.max(0, s.pt)), w: s.wave, ev: s.evt || undefined, k: s.kills, n: s.pend ? s.pend.length : 0, rd: s.round || 0, sc: s.mode === 'ffa' ? s.score : undefined,
    f: s.F.map(f => [f.id, r1(f.x), r1(f.y), Math.round(f.face * 100) / 100, Math.round(f.hp), Math.round(f.maxHp), ST[f.st] || 0, (f.blocking ? 1 : 0) | (f.inv > 0 ? 2 : 0) | (f.dead ? 4 : 0) | (f.flash > 0 ? 8 : 0) | (f.exposed > 0 ? 16 : 0) | (f.wait ? 32 : 0), f.kind === 'p' ? (f.lvOv || f.b.lvl) : f.lvl, f.kind === 'p' ? f.b.w.k : 0, f.kind === 'p' && f.t !== undefined && f.tmax ? Math.round(f.t / f.tmax * 100) : 0]),
    nf, pj: s.pj.map(q => [r1(q.x), r1(q.y), q.mag ? 1 : 0, q.team]), hz: s.hz.map(h => [r1(h.x), r1(h.y), h.r, Math.round(Math.min(1, Math.max(0, h.t / h.warn)) * 100)]),
    br: s.br ? { r: s.br.round, m: s.br.m, alive: s.br.alive, hist: s.br.hist.slice(-10), lv: s.br.lv } : undefined,
    ev: s.ev.slice(), me: me ? Object.assign({ stam: Math.round(me.stam), pts: b.pts, lvl: b.lvl, xp: b.xp, xpn: C.xpNext(b.lvl), gold: b.gold, cls: b.cls, dead: me.dead ? 1 : 0, spd: Math.round(me.spd), sumCd: Math.round(Math.max(0, me.sumCd || 0) * 10) / 10, sums: C.sumsOf(b.cls) ? 1 : 0, offers: s.offers && s.offers[p.id] ? s.offers[p.id].map(o => ({ t: o.t, k: o.k, q: o.q, l: C.label(o) })) : null },
      heavy ? { gl: Object.assign(C.summary(b, shopSeed(p)), worldSummary(p), { acct: !!(p.ctx && p.ctx.d && p.ctx.d()) }) } : {}) : null,
  };
}
function broadcastSnap(room) { for (const p of room.pls) if (p.c) send(p.c, snapshot(room, p)); room.s.ev.length = 0; }
function initMsg(room, p) { p.sent = new Set(); const ct = room.s && room.s.ct; return { t: 'co', a: 'init', me: p.id, mode: room.mode, arena: room.s ? room.s.arena : 'clasica', ct: ct ? { id: room.s.ctId, n: ct.n, waves: ct.waves } : null, W: C.W, H: C.H, pls: roster(room) }; }
function startRoom(room) {
  const ps = room.pls.map(p => ({ name: p.name, build: p.build, patron: room.mode === 'coop' && room.ct ? patronOf(p) : 1 }));
  room.s = C.create((Math.random() * 2 ** 31) | 0, { mode: room.mode, players: ps, contract: room.mode === 'coop' ? room.ct : null, arena: room.arena }); room.phase = 'play'; room.res = null; room.acc = 0; room.last = Date.now(); room.tickN = 0;
  room.pls.forEach((p, i) => { p.id = i; p.sid = i; p.inp = emptyInp(); p.dirty = true; });
  for (const p of room.pls) if (p.c) send(p.c, initMsg(room, p));
  pushRoom(room);
}
// ---- enlace con el mundo vivo (v3.7.0): pelear bajo la bandera de un reino de tu partida del mundo
const worldsOf = p => (p.ctx && p.ctx.worlds && p.ctx.worlds()) || [];
function flagInfo(p) { // bandera elegida: {c,k,wn,kn,rep} o null
  const fl = p.build && p.build.camp && p.build.camp.flag; if (!fl) return null;
  const w = worldsOf(p).find(x => x.code === fl.c), k = w && w.ks.find(x => x.i === fl.k); return k ? { c: fl.c, k: fl.k, wn: w.name, kn: k.n, rep: k.rep } : null;
}
const patronOf = p => { const f = flagInfo(p); return !f ? 1 : f.rep >= 6 ? 1.25 : f.rep >= 3 ? 1.1 : 1; };
function worldSummary(p) { return { ws: worldsOf(p), flag: flagInfo(p) }; }
function worldReward(room, f, p) { // tras ganar: sube tu reputación con el reino de tu bandera en tu partida del mundo
  const fl = flagInfo(p); if (!fl || !p.ctx || !p.ctx.rep) return null; const s = room.s;
  const n = s.ct && s.over && s.over.win ? (s.ct.conq ? 3 : 2) : room.mode !== 'coop' && s.over && s.over.winner === f.pid ? 1 : 0; if (!n) return null;
  const r = p.ctx.rep(fl.c, fl.k, n); return r === null ? null : { kn: fl.kn, wn: fl.wn, n, rep: r };
}
function finish(room) {
  const s = room.s; room.phase = 'over'; room.overAt = Date.now();
  room.res = { mode: room.mode, wave: s.wave, kills: s.kills, win: !!(s.over && s.over.win), winner: s.over && s.over.winner, prize: s.over && s.over.prize, ct: s.ctId || null, ctn: s.ct ? s.ct.n : null, pls: C.players(s).map(f => ({ id: f.pid, name: f.name, cls: f.b.cls, lvl: f.b.lvl, kills: f.kills, dealt: Math.round(f.dealt || 0), score: s.score[f.pid] || 0, gold: f.b.gold, camp: s.over && s.over.camp ? s.over.camp[f.pid] || null : null, rn: C.RANKS[(f.b.camp || { rk: 0 }).rk] })) };
  for (const p of room.pls) { const f = C.players(s).find(x => x.pid === p.id), w = f && worldReward(room, f, p); if (w) { const r = room.res.pls.find(x => x.id === p.id); if (r) r.world = w; } saveP(p); if (p.ctx && p.ctx.fame) p.ctx.fame(); }
  broadcastSnap(room); pushRoom(room);
}
function tickRoom(room, dt) {
  const s = room.s; if (!s || room.phase !== 'play') return;
  room.acc += dt;
  while (room.acc >= TICK_MS / 1000 - 1e-9) {
    room.acc -= TICK_MS / 1000;
    const inps = room.pls.map(p => { const i = Object.assign({}, p.inp); p.inp.dodge = false; p.inp.summon = false; return i; });
    const ph0 = s.phase; C.step(s, inps, TICK_MS / 1000); room.tickN++;
    if (s.phase === 'rest' && ph0 !== 'rest') for (const p of room.pls) saveP(p);
    if (s.over) { finish(room); return; }
    if (room.tickN % SEND_EVERY === 0) broadcastSnap(room);
  }
}
function tickAll() {
  const now = Date.now();
  for (const [code, room] of [...rooms]) {
    if (room.phase === 'play') { const dt = Math.min(.25, (now - room.last) / 1000); room.last = now; try { tickRoom(room, dt); } catch (e) { console.error('Coliseo: error en sala', code, e); room.phase = 'over'; pushRoom(room); } }
    const anyone = room.pls.some(p => p.c);
    if (!anyone) { room.empty = room.empty || now; if (now - room.empty > EMPTY_MS) rooms.delete(code); } else room.empty = 0;
    if (room.phase === 'over' && now - room.overAt > OVER_MS && !anyone) rooms.delete(code);
  }
}
let timer = null;
function start() { if (!timer) { timer = setInterval(tickAll, TICK_MS); if (timer.unref) timer.unref(); } }
function stop() { if (timer) { clearInterval(timer); timer = null; } }

function handle(c, m, ctx) {
  if (!m || m.t !== 'co') return false;
  start();
  const a = String(m.a || ''), ci = byConn.get(c), room = ci && rooms.get(ci.code), me = room && room.pls[ci.pidx];
  try {
    if (a === 'create' || a === 'join') {
      const name = clean(m.name, 14); if (!name) return send(c, { t: 'co', a: 'err', m: 'Escribe tu nombre' }), true;
      if (ci) leave(c);
      let r;
      if (a === 'create') {
        if (rooms.size >= MAX_ROOMS) return send(c, { t: 'co', a: 'err', m: 'Hay demasiadas salas abiertas ahora mismo' }), true;
        r = { code: newCode(), pls: [], host: 0, phase: 'lobby', mode: MODES.includes(m.mode) ? m.mode : 'coop', s: null, res: null, created: Date.now() }; rooms.set(r.code, r);
      } else {
        r = rooms.get(clean(m.code, 8).toUpperCase());
        if (!r) return send(c, { t: 'co', a: 'err', m: 'No existe esa sala' }), true;
        if (r.phase !== 'lobby') return send(c, { t: 'co', a: 'err', m: 'Esa sala ya empezó; solo se puede volver a entrar con el mismo celular' }), true;
        if (r.pls.length >= MAX_PLAYERS) return send(c, { t: 'co', a: 'err', m: 'La sala está llena (máx. ' + MAX_PLAYERS + ')' }), true;
      }
      const p = { id: r.pls.length, sid: r.pls.length, name, tok: newTok(), c, cls: C.CLS[0], weapon: 'espada', inp: emptyInp() }; loadP(p, ctx);
      r.pls.push(p); byConn.set(c, { code: r.code, pidx: r.pls.length - 1 });
      send(c, { t: 'co', a: 'joined', code: r.code, tok: p.tok, pid: p.id }); pushRoom(r); return true;
    }
    if (a === 'rejoin') {
      const r = rooms.get(clean(m.code, 8).toUpperCase()), idx = r ? r.pls.findIndex(p => p.tok && p.tok === String(m.tok || '')) : -1;
      if (idx < 0) return send(c, { t: 'co', a: 'gone' }), true;
      if (ci) leave(c);
      const p = r.pls[idx]; if (p.c && p.c !== c) byConn.delete(p.c);
      p.c = c; byConn.set(c, { code: r.code, pidx: idx }); r.empty = 0; if (ctx) p.ctx = ctx; p.dirty = true;
      send(c, { t: 'co', a: 'joined', code: r.code, tok: p.tok, pid: p.id });
      if (r.phase === 'play') send(c, initMsg(r, p));
      pushRoom(r); return true;
    }
    if (!room || !me) return true;
    if (a === 'leave') { leave(c); send(c, { t: 'co', a: 'left' }); return true; }
    if (a === 'in') {
      me.inp.mx = num(m.mx, -1, 1); me.inp.my = num(m.my, -1, 1); me.inp.aim = m.aim === null || m.aim === undefined ? null : num(m.aim, -Math.PI, Math.PI);
      me.inp.atk = !!m.atk; me.inp.block = !!m.block; if (m.d) me.inp.dodge = true; if (m.sm) me.inp.summon = true; return true;
    }
    if (a === 'pick') { if (room.phase === 'lobby' && fresh(me)) { if (C.CLS.includes(m.cls)) me.cls = m.cls; if (C.WP[m.weapon]) me.weapon = m.weapon; me.build = C.newBuild(me.cls, me.weapon); pushRoom(room); } return true; }
    if (['equip', 'sell', 'buy', 'sub', 'respec', 'reset', 'hire', 'fire'].includes(a)) { glOp(room, me, a, m); return true; }
    if (a === 'flag') {
      if (room.phase !== 'lobby' && !(room.s && room.s.phase === 'rest')) return true;
      if (!m.code) { if (me.build.camp) delete me.build.camp.flag; } else {
        const w = worldsOf(me).find(x => x.code === String(m.code)), k = w && w.ks.find(x => x.i === (m.k | 0));
        if (!k) { send(c, { t: 'co', a: 'err', m: 'Esa partida o reino no está disponible' }); return true; }
        if (k.rep <= -10) { send(c, { t: 'co', a: 'err', m: k.n + ' te odia: no pelearás bajo su bandera' }); return true; }
        C.camp(me.build).flag = { c: w.code, k: k.i };
      }
      me.dirty = true; saveP(me); pushRoom(room); return true;
    }
    if (a === 'cfg') { if (me.id === room.host && room.phase === 'lobby') { room.mode = MODES.includes(m.mode) ? m.mode : 'coop'; if (m.arena !== undefined) room.arena = C.ARENAS[m.arena] ? m.arena : 'clasica'; if (m.ct !== undefined) room.ct = C.CONTRACTS[m.ct] && room.mode === 'coop' ? m.ct : null; pushRoom(room); } return true; }
    if (a === 'start') {
      if (me.id === room.host && room.phase === 'lobby' && (room.mode === 'coop' || room.pls.length >= 2)) {
        if (room.mode === 'coop' && room.ct) { const bad = room.pls.map(p => C.ctOk(p.build, room.ct) && p.name + ': ' + C.ctOk(p.build, room.ct)).find(Boolean); if (bad) { send(c, { t: 'co', a: 'err', m: bad }); return true; } }
        startRoom(room);
      }
      return true;
    }
    if (a === 'skill') { if (room.phase === 'play' && room.s) { C.spend(room.s, me.id, String(m.k)); me.dirty = true; } else if (room.phase === 'lobby') { if (!C.spendB(me.build, String(m.k))) { me.dirty = true; saveP(me); pushRoom(room); } } return true; }
    if (a === 'loot') { if (room.phase === 'play' && room.s) { C.takeLoot(room.s, me.id, m.i | 0); me.dirty = true; saveP(me); } return true; }
    if (a === 'again') { if (me.id === room.host && room.phase === 'over') { room.phase = 'lobby'; room.res = null; room.s = null; pushRoom(room); } return true; }
  } catch (e) { console.error('Coliseo: error en mensaje', a, e); send(c, { t: 'co', a: 'err', m: 'Error interno' }); }
  return true;
}
function glOp(room, me, a, m) { // tienda, mochila, subclase y reinicio (en la sala de espera o en el descanso entre oleadas)
  const play = room.phase === 'play' && room.s; if (play && room.s.phase !== 'rest') return; if (play && room.s.mode !== 'coop') return;
  const b = me.build; let err = null;
  if (a === 'equip') err = C.equipItem(b, m.i | 0); else if (a === 'sell') err = C.sellItem(b, m.i | 0); else if (a === 'buy') err = C.buyItem(b, shopSeed(me), m.i | 0);
  else if (a === 'hire') err = C.hireComp(b, String(m.id)); else if (a === 'fire') err = C.fireComp(b, m.i | 0);
  else if (a === 'sub') err = C.chooseSub(b, String(m.id)); else if (a === 'respec') err = C.respecBuild(b);
  else if (a === 'reset') { if (play || room.phase !== 'lobby') return; me.build = C.newBuild(me.cls, me.weapon); me.saved = false; if (me.ctx && me.ctx.d && me.ctx.d()) { delete me.ctx.d().gl; if (me.ctx.save) Promise.resolve(me.ctx.save(me.ctx.d())).catch(() => {}); } }
  if (a === 'reset') { me.dirty = true; pushRoom(room); return; }
  if (err && me.c) send(me.c, { t: 'co', a: 'err', m: err });
  if (play) { const f = C.players(room.s).find(x => x.pid === me.id); if (f) { f.b = me.build; C.refresh(f); } }
  me.dirty = true; if (!err) saveP(me); if (room.phase === 'lobby') pushRoom(room);
}
function leave(c) {
  const ci = byConn.get(c); byConn.delete(c); if (!ci) return;
  const room = rooms.get(ci.code); if (!room) return; const me = room.pls[ci.pidx];
  if (room.phase === 'lobby') {
    room.pls.splice(ci.pidx, 1); room.pls.forEach((p, i) => { p.id = i; const cc = p.c && byConn.get(p.c); if (cc) cc.pidx = i; });
    if (room.host >= room.pls.length || ci.pidx === room.host) room.host = 0;
    if (!room.pls.length) rooms.delete(room.code); else pushRoom(room);
  } else if (me) { me.c = null; me.inp = emptyInp(); if (room.host === me.id) { const nx = room.pls.find(p => p.c); if (nx) room.host = nx.id; } pushRoom(room); }
}
function close(c) {
  const ci = byConn.get(c); if (!ci) return;
  const room = rooms.get(ci.code), me = room && room.pls[ci.pidx];
  if (room && me && me.c === c && room.phase !== 'lobby') { byConn.delete(c); me.c = null; me.inp = emptyInp(); if (room.host === me.id) { const nx = room.pls.find(p => p.c); if (nx) room.host = nx.id; } pushRoom(room); }
  else leave(c);
}
module.exports = { finish, handle, close, start, stop, rooms, byConn, tickRoom, tickAll, MAX_PLAYERS };
