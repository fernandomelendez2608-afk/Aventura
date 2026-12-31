/* Aventura de almas — Tierras Rotas (v3.8.0, supervivencia en v3.9.0): UN solo mundo siempre abierto para todos (sin códigos).
   El servidor corre la simulación de public/tierras.js a 30 Hz mientras haya alguien conectado y envía a cada celular
   solo lo que tiene cerca (~15 veces por segundo). Muerte permanente: al morir, la ficha de tu cuenta se borra y tu equipo
   queda en una tumba que cualquiera puede saquear. Mensajes (t:'tr'): hello, enter, in, skill, op, loot, leave.
   El estado del mundo (tumbas y cementerio) se guarda aparte; el personaje, en la cuenta (d.tier). Sin dependencias. */
'use strict';
const C = require('./public/coliseo.js');
const T = require('./public/tierras.js');
const SH = require('./shared.js');
const PG = require('./progress.js');

const TICK_MS = 33, SEND_EVERY = 2, SAVE_CHAR_MS = 20000, SAVE_WORLD_MS = 45000, DORMANT_MS = 20000, MAX_ONLINE = 40;
const ST = { idle: 0, wu: 1, act: 2, rec: 3, roll: 4, stg: 5, dead: 6 };
let world = null, ready = false, store = null, timer = null, acc = 0, last = Date.now(), tickN = 0, nextPid = 1, lastWorldSave = 0, lastCharSave = 0;
const chatLog = []; let newsSeen = 0; // chat del mundo: últimos mensajes
const pls = new Map(), byConn = new Map(); // pid → jugador · conexión → jugador

const send = (c, o) => { try { c.send(JSON.stringify(o)); } catch (e) { /* conexión cerrada */ } };
const num = (v, lo, hi) => { v = +v; return Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : 0; };
const r1 = v => Math.round(v * 10) / 10;
const clean = (t, n) => String(t === undefined || t === null ? '' : t).replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, n);
const emptyInp = () => ({ mx: 0, my: 0, aim: null, atk: false, block: false, dodge: false, summon: false });
const dayN = () => Math.floor(Date.now() / 86400000), shopSeed = () => (dayN() * 31 + 7) | 0;

async function init(st) { // carga el mundo guardado (tumbas y cementerio); si falla, empieza uno nuevo
  store = st || null; let saved = null;
  try { const raw = store && await store.get('tierras'); if (raw) saved = JSON.parse(raw); } catch (e) { console.error('Tierras Rotas: no se pudo leer el mundo guardado:', e && e.message); }
  world = T.create((Math.random() * 2 ** 31) | 0, saved); ready = true;
}
function saveWorld(force) {
  if (!world || !store || (!force && !world.dirty)) return; world.dirty = false; lastWorldSave = Date.now();
  Promise.resolve(store.set('tierras', JSON.stringify(T.serialize(world)))).catch(e => console.error('Tierras Rotas: no se pudo guardar el mundo', e && e.message));
}
function saveChar(p) { // la ficha vive en la cuenta: d.tier
  const d = p.ctx && p.ctx.d && p.ctx.d(); if (!d || !p.f || p.f.dead) return;
  flushAcct(p, d); d.trp = T.cleanTrp(p.f.trp); d.tier = { of: T.cleanOf(p.f.of), cos: p.f.cos, b: C.saveBuild(p.f.b), name: p.f.name, born: p.born, kills: p.f.kills | 0, mats: T.cleanMats(p.f.mats), sv: T.cleanSv(p.f.sv), q: T.cleanQ(p.f.q), qd: T.cleanQd(p.f.qd) }; p.f.pdirty = false;
  if (p.ctx.save) Promise.resolve(p.ctx.save(d)).catch(e => console.error('Tierras Rotas: no se pudo guardar el personaje', e && e.message));
}
const charOf = d => { const t = d && d.tier; if (!t || !t.b) return null; const b = C.loadBuild(t.b); return b ? { trp: T.cleanTrp(d.trp), of: T.cleanOf(t.of), cos: cosOk(d, t.cos), al: (d.pg && d.pg.lvl) | 0, b, name: clean(t.name, 14) || 'Héroe', born: +t.born || Date.now(), kills: t.kills | 0, mats: T.cleanMats(t.mats), sv: T.cleanSv(t.sv), q: T.cleanQ(t.q), qd: T.cleanQd(t.qd) } : null; };

function cosOk(d, c) { // aura y capa de tu cuenta: solo si de verdad las tienes
  const own = (d && d.pg && d.pg.own) || [], g = (id, k) => id && own.includes(id) && SH.SHOP_ALL[id] && SH.SHOP_ALL[id].k === k ? id : '';
  return { a: g(c && c.a, 'aura'), c: g(c && c.c, 'cape') };
}
function flushAcct(p, d) { // lo que hiciste en Tierras Rotas se anota en tu cuenta (experiencia, ánimas y misiones)
  const ap = p.f && p.f.ap; if (!ap || !d) return; p.f.ap = null;
  let r = null; try { r = PG.tierrasReward(d, ap); } catch (e) { console.error('Tierras Rotas: no se pudo anotar en la cuenta', e && e.message); }
  if (r) { p.f.al = r.lvl; if (p.c) send(p.c, { t: 'tr', a: 'msg', m: '✨ Tu cuenta: +' + r.xp + ' XP' + (r.ani ? ', +' + r.ani + ' ánimas' : '') + (r.up ? ' · ¡nivel ' + r.up + '!' : '') }); }
}
function desc(f) { return { id: f.id, kd: f.kind, pid: f.kind === 'm' ? f.own : f.pid, nm: f.name, sp: f.eid || 'unit', r: f.r, big: f.big || 0, boss: f.boss ? 1 : 0, el: f.elite ? 1 : 0, team: f.team, cls: f.b ? f.b.cls : undefined, au: f.cos && f.cos.a ? (SH.SHOP_ALL[f.cos.a] || {}).c : undefined, cp: f.cos && f.cos.c ? (SH.SHOP_ALL[f.cos.c] || {}).c : undefined, al: f.al || undefined, gt: f.gtag || undefined, mt: f.mnt ? 1 : undefined }; }
function acctInfo(p) { // tu cuenta, para la ficha: nivel, ánimas y las auras y capas que tienes
  const d = p.ctx && p.ctx.d && p.ctx.d(); if (!d) return null; const pg = PG.pg(d), own = (pg.own || []).map(id => SH.SHOP_ALL[id]).filter(x => x && (x.k === 'aura' || x.k === 'cape'));
  return { lvl: pg.lvl, ani: pg.ani, cos: p.f.cos, own: own.map(x => ({ id: x.id, n: x.n, k: x.k, c: x.c })) };
}
function summary(p) { return Object.assign(C.summary(p.f.b, shopSeed()), { town: T.inTown(p.f.x, p.f.y), acct: acctInfo(p), of: T.ofInfo(p.f), pm: { pet: p.f.trp && p.f.trp.pet ? { n: T.petName(p.f.trp.pet), r: p.f.trp.pet.r, c: T.PET_R[p.f.trp.pet.r].c } : null, on: p.f.petOn ? 1 : 0, mount: p.f.trp && p.f.trp.mount ? 1 : 0, mnt: p.f.mnt ? 1 : 0, egg: T.PET_EGG, mc: T.MOUNT_COST } }); }
function hello(c, ctx) {
  const d = ctx && ctx.d && ctx.d(), ch = charOf(d);
  send(c, { t: 'tr', a: 'hello', ready, acct: !!d, has: !!ch, hero: ch ? { name: ch.name, cls: ch.b.cls, lvl: ch.b.lvl } : null, online: pls.size, rank: ready ? rankOf() : null, cem: world ? world.cem.slice(-8).reverse() : [], mine: d && d.cem ? d.cem.slice(-8).reverse() : [] });
}
function enter(c, m, ctx) {
  if (!ready) return send(c, { t: 'tr', a: 'err', m: 'El mundo se está despertando; inténtalo en unos segundos' });
  const d = ctx && ctx.d && ctx.d(); if (!d) return send(c, { t: 'tr', a: 'err', m: 'Inicia sesión en el juego principal: tu héroe vive en tu cuenta' });
  const prev = [...pls.values()].find(p => p.key === d.key);
  if (prev) { // ya estaba dentro (otro celular o conexión caída): se toma el control de su personaje
    if (prev.c && prev.c !== c) { byConn.delete(prev.c); send(prev.c, { t: 'tr', a: 'kicked' }); }
    prev.c = c; prev.ctx = ctx; prev.leaveAt = 0; prev.sent = new Set(); prev.dirty = true; byConn.set(c, prev); start(); return welcome(prev);
  }
  if (pls.size >= MAX_ONLINE) return send(c, { t: 'tr', a: 'err', m: 'El mundo está lleno (máx. ' + MAX_ONLINE + ' a la vez)' });
  let ch = charOf(d);
  if (!ch) { // héroe nuevo
    const name = clean(m.name, 14); if (!name) return send(c, { t: 'tr', a: 'err', m: 'Escribe el nombre de tu héroe' });
    if (!C.CLS.includes(m.cls) || !C.WP[m.weapon]) return send(c, { t: 'tr', a: 'err', m: 'Elige clase y arma' });
    ch = { b: C.newBuild(m.cls, m.weapon), name, born: Date.now(), kills: 0, mats: {}, sv: { h: 100, s: 100 }, q: [], qd: [] };
  }
  if (!ch.al) ch.al = (d.pg && d.pg.lvl) | 0; if (!ch.trp) ch.trp = T.cleanTrp(d.trp); ch.key = d.key; const pid = nextPid++, f = T.join(world, pid, ch.name, ch.b, null, ch);
  T.spawnAtBed(world, f); const bs = T.baseOf(world, f); if (bs) { bs.seen = Date.now(); world.dirty = true; } if (world.ownN[d.key]) { world.owners[d.key] = Date.now(); world.dirty = true; }
  T.gdSync(world, f); f.kills = ch.kills; f.cos = ch.cos || { a: '', c: '' }; f.al = ch.al | 0; const p = { pid, key: d.key, c, ctx, f, born: ch.born, inp: emptyInp(), sent: new Set(), dirty: true, leaveAt: 0, chatAt: 0 };
  pls.set(pid, p); byConn.set(c, p); { const g = T.mkCollect(world, f); if (g) send(c, { t: 'tr', a: 'msg', m: g }); } saveChar(p); start(); welcome(p);
}
function welcome(p) { send(p.c, { t: 'tr', a: 'init', me: p.pid, W: T.WW, H: T.WH, online: pls.size, chat: chatLog.slice(-20) }); }
const rankOf = () => ({ live: [...pls.values()].filter(p => p.f && !p.f.dead).map(p => ({ n: p.f.name, cls: p.f.b.cls, lvl: p.f.b.lvl, kills: p.f.kills | 0 })).sort((a, b) => b.lvl - a.lvl || b.kills - a.kills).slice(0, 10), hof: world ? world.hof.slice(0, 10) : [] });
function say(from, text, sys) { // chat global (from = nombre; sys = aviso del mundo)
  const m = { t: 'tr', a: 'chat', n: from, m: text, sys: sys ? 1 : 0, at: Date.now() }; chatLog.push(m); if (chatLog.length > 40) chatLog.shift();
  for (const p of pls.values()) if (p.c) send(p.c, m);
}
function leaveNow(p) { // el personaje sale del mundo (ya guardado)
  saveChar(p); if (p.f && !p.f.dead) T.removeP(world, p.pid); pls.delete(p.pid); if (p.c) byConn.delete(p.c); p.c = null;
}
function close(c) {
  const p = byConn.get(c); if (!p) return; byConn.delete(c); if (p.c !== c) return; p.c = null; p.inp = emptyInp();
  if (!p.f || p.f.dead) return void pls.delete(p.pid);
  const f = p.f, danger = !T.inTown(f.x, f.y) && world.s.F.some(e => e.team !== f.team && !e.dead && Math.abs(e.x - f.x) < 220 && Math.abs(e.y - f.y) < 220);
  if (!danger) leaveNow(p); else p.leaveAt = Date.now() + DORMANT_MS; // si hay peligro cerca, el personaje se queda un rato dormido (no se puede huir desconectando)
}
function onDeath(x) {
  const p = pls.get(x.f.pid); if (!p) return;
  const d = p.ctx && p.ctx.d && p.ctx.d(); if (d) { flushAcct(p, d); delete d.tier; d.cem = (d.cem || []).concat([x.rec]).slice(-30); if (p.ctx.save) Promise.resolve(p.ctx.save(d)).catch(e => console.error('Tierras Rotas: no se pudo borrar el personaje', e && e.message)); }
  if (p.c) { send(p.c, { t: 'tr', a: 'dead', rec: x.rec, x: Math.round(x.f.x), y: Math.round(x.f.y), kills: x.f.kills | 0 }); byConn.delete(p.c); }
  pls.delete(p.pid); p.c = null; p.f = null; saveWorld(true);
}
function snapshot(p) {
  const w = world, s = w.s, f = p.f, R = T.VIEW_R, sent = p.sent, rows = [], nf = [];
  for (const e of s.F) {
    if (Math.abs(e.x - f.x) > R || Math.abs(e.y - f.y) > R) continue;
    if (!sent.has(e.id)) { nf.push(desc(e)); sent.add(e.id); }
    const pl = e.kind === 'p';
    rows.push([e.id, r1(e.x), r1(e.y), Math.round(e.face * 100) / 100, Math.round(e.hp), Math.round(e.maxHp), ST[e.st] || 0, (e.blocking ? 1 : 0) | (e.inv > 0 ? 2 : 0) | (e.dead ? 4 : 0) | (e.flash > 0 ? 8 : 0) | (e.exposed > 0 ? 16 : 0), pl ? e.b.lvl : e.lvl, pl ? e.b.w.k : 0, pl && e.t !== undefined && e.tmax ? Math.round(e.t / e.tmax * 100) : 0]);
  }
  if (sent.size > 700) { const live = new Set(s.F.map(e => e.id)); for (const id of [...sent]) if (!live.has(id)) sent.delete(id); }
  const tb = []; for (const t of w.tombs) if (Math.abs(t.x - f.x) < R + 60 && Math.abs(t.y - f.y) < R + 60) tb.push([t.id, t.kind === 'tomb' ? 0 : 1, Math.round(t.x), Math.round(t.y), t.name, t.lvl, t.items.length, t.gold]);
  const nd = []; for (const n of w.nodes) if (Math.abs(n.x - f.x) < R + 40 && Math.abs(n.y - f.y) < R + 40) nd.push([n.id, n.k, n.x, n.y, n.rt > s.t ? 0 : 1]);
  const fr = []; for (const x of w.fires) if (Math.abs(x.x - f.x) < R + 60 && Math.abs(x.y - f.y) < R + 60) fr.push([x.id, x.x, x.y, isFinite(x.t1) ? Math.round(x.t1 - s.t) : 99999]);
  const b = f.b, heavy = p.dirty || p.lastLvl !== b.lvl; p.lastLvl = b.lvl; p.dirty = false;
  const pj = []; for (const q of s.pj) if (Math.abs(q.x - f.x) < R && Math.abs(q.y - f.y) < R) pj.push([r1(q.x), r1(q.y), q.mag ? 1 : 0, q.team]);
  const hz = []; for (const h of s.hz) if (Math.abs(h.x - f.x) < R && Math.abs(h.y - f.y) < R) hz.push([r1(h.x), r1(h.y), h.r, Math.round(Math.min(1, Math.max(0, h.t / h.warn)) * 100)]);
  const ev = s.ev.filter(e => e[0] !== 's' && e[0] !== 'say' && typeof e[1] === 'number' && Math.abs(e[1] - f.x) < R && Math.abs(e[2] - f.y) < R);
  const ptx = Math.floor(f.x / 16), pty = Math.floor(f.y / 16); let bl = null, br = null;
  if (p.bv !== w.bver || Math.abs(ptx - (p.bcx | 0)) > 6 || Math.abs(pty - (p.bcy | 0)) > 6 || p.bcx === undefined) { // las construcciones cercanas se reenvían solo si cambian o te alejas
    p.bv = w.bver; p.bcx = ptx; p.bcy = pty; const x0 = ptx - 34, y0 = pty - 34, x1 = ptx + 34, y1 = pty + 34; br = [x0, y0, x1, y1]; bl = [];
    for (let ty = Math.max(0, y0); ty <= Math.min(T.BK - 1, y1); ty++) for (let tx = Math.max(0, x0); tx <= Math.min(T.BK - 1, x1); tx++) { const b = w.blocks.get(ty * T.BK + tx); if (b) bl.push([tx, ty, b.f, b.w, b.r, b.o, b.lk, b.own === f.key || (f.gid && b.gid === f.gid) ? 1 : 0, b.on, b.o === 5 ? T.farmReady(b) : undefined, b.wt | 0, b.w ? Math.max(1, Math.round(T.wallHp(b) / T.wallMax(b) * 100)) : 100]); }
  }
  const bsd = []; for (const x of w.bases) if (Math.abs(x.x - f.x) < R + 60 && Math.abs(x.y - f.y) < R + 60) bsd.push([x.id, x.x, x.y, x.lv, x.own]);
  const mb = T.baseOf(w, f), z = T.zoneOf(f.x, f.y);
  return { t: 'tr', a: 's', tm: r1(s.t), dk: Math.round(T.darkness(s.t) * 100) / 100, f: rows, nf, tb, nd, fr, bsd, pj, hz, ev, on: pls.size, wv: w.wev ? [w.wev.k, Math.max(0, Math.round(w.wev.t1 - s.t))] : 0, tc: Object.keys(w.tc || {}).map(id => { const g = T.townOwner(w, id); return [+id, g ? g.tag : '']; }), sg: Object.keys(w.sg || {}).map(id => [+id, Math.max(0, Math.round(330 - (s.t - w.sg[id].t0)))]), bl, br,
    me: Object.assign({ x: r1(f.x), y: r1(f.y), stam: Math.round(f.stam), pts: b.pts, lvl: b.lvl, xp: b.xp, xpn: C.xpNext(b.lvl), gold: b.gold, cls: b.cls, spd: Math.round(f.spd), sumCd: r1(Math.max(0, f.sumCd || 0)), sums: C.sumsOf(b.cls) ? 1 : 0, zn: z.n, pvp: z.pvp ? 1 : 0, town: z.id === 'pueblo' ? 1 : 0, bio: T.biomeOf(f.x, f.y) || undefined, zl: Math.round(T.lvlAt(f.x, f.y)), kills: f.kills | 0, hg: Math.round(f.sv.h), th: Math.round(f.sv.s), mats: f.mats, q: f.q, hb: mb ? { x: mb.x, y: mb.y, lv: mb.lv, mats: mb.mats, cap: T.BASE_CAP[mb.lv], tot: T.stashTotal(mb), near: Math.hypot(mb.x - f.x, mb.y - f.y) < T.BASE_R ? 1 : 0, up: mb.lv < T.BASE_MAXLV ? T.baseUpCost(mb.lv) : null } : null, bd: z.id === 'pueblo' ? T.questsFor(dayN()).filter(q => !f.qd.includes(q.id) && !f.q.some(x => x.id === q.id)) : null },
      heavy ? { gl: summary(p) } : {}) };
}
function tick() {
  const now = Date.now(); let dt = Math.min(.25, (now - last) / 1000); last = now;
  if (!pls.size) { stop(); return; }
  acc += dt;
  while (acc >= TICK_MS / 1000 - 1e-9) {
    acc -= TICK_MS / 1000; const inps = {};
    for (const p of pls.values()) if (p.f && !p.f.dead) { inps[p.pid] = Object.assign({}, p.inp); p.inp.dodge = false; p.inp.summon = false; }
    let dead = []; try { dead = T.step(world, inps, TICK_MS / 1000); } catch (e) { console.error('Tierras Rotas: error en el mundo', e); }
    for (const x of dead) onDeath(x);
    if (world.mnt && world.mnt.length) for (const [pid, txt] of world.mnt.splice(0)) { const q = pls.get(pid); if (q && q.c) { send(q.c, { t: 'tr', a: 'msg', m: txt }); q.dirty = true; } }
    if (world.gdMsg && world.gdMsg.length) for (const [pid, txt] of world.gdMsg.splice(0)) { const q = pls.get(pid); if (q && q.c) send(q.c, { t: 'tr', a: 'msg', m: txt }); }
    if (world.mkMsg && world.mkMsg.length) for (const [pid, txt] of world.mkMsg.splice(0)) { const q = pls.get(pid); if (q && q.c) send(q.c, { t: 'tr', a: 'msg', m: txt }); }
    if (world.news.length) for (const n of world.news.splice(0)) say('', n, true);
    tickN++;
    if (tickN % SEND_EVERY === 0) {
      for (const p of pls.values()) if (p.c && p.f && !p.f.dead) send(p.c, snapshot(p));
      world.s.ev.length = 0;
    }
  }
  for (const p of [...pls.values()]) if (p.leaveAt && now > p.leaveAt && p.f && !p.f.dead) leaveNow(p);
  if (now - lastCharSave > SAVE_CHAR_MS) { lastCharSave = now; for (const p of pls.values()) if (p.f && p.f.pdirty) saveChar(p); }
  if (now - lastWorldSave > SAVE_WORLD_MS) saveWorld(false);
}
function start() { if (!timer) { last = Date.now(); acc = 0; timer = setInterval(tick, TICK_MS); if (timer.unref) timer.unref(); } }
function stop() { if (timer) { clearInterval(timer); timer = null; } saveWorld(true); }

function op(p, a, m) { // tienda, mochila, subclase y habilidades de tu héroe
  const f = p.f, b = f.b, town = T.inTown(f.x, f.y); let err = null;
  if (a === 'cos') { const d = p.ctx && p.ctx.d && p.ctx.d(), k = m.k === 'c' ? 'c' : 'a', id = m.id ? String(m.id) : ''; if (!d) err = 'Inicia sesión para usar tu aspecto'; else { const ok = cosOk(d, { a: k === 'a' ? id : f.cos.a, c: k === 'c' ? id : f.cos.c }); if (id && !ok[k]) err = 'No tienes ese objeto'; else { f.cos = ok; for (const q of pls.values()) q.sent && q.sent.delete(f.id); } } }
  else if (a === 'skill') err = C.spendB(b, String(m.k));
  else if (a === 'equip') err = C.equipItem(b, m.i | 0);
  else if (!town) err = 'Eso solo se puede hacer en el pueblo';
  else if (a === 'sell') err = C.sellItem(b, m.i | 0);
  else if (a === 'buy') err = C.buyItem(b, shopSeed(), m.i | 0);
  else if (a === 'sub') err = C.chooseSub(b, String(m.id));
  else if (a === 'respec') err = C.respecBuild(b);
  else err = 'No válido';
  if (err) { if (p.c) send(p.c, { t: 'tr', a: 'msg', m: err }); return; }
  C.refresh(f); f.pdirty = true; p.dirty = true; saveChar(p);
}
function handle(c, m, ctx) {
  if (!m || m.t !== 'tr') return false;
  const a = String(m.a || ''), p = byConn.get(c);
  try {
    if (a === 'hello') { hello(c, ctx); return true; }
    if (a === 'enter') { if (p) { send(c, { t: 'tr', a: 'err', m: 'Ya estás dentro' }); return true; } enter(c, m, ctx); return true; }
    if (!p || !p.f || p.f.dead) return true;
    if (a === 'in') { const i = p.inp; i.mx = num(m.mx, -1, 1); i.my = num(m.my, -1, 1); i.aim = m.aim === null || m.aim === undefined ? null : num(m.aim, -Math.PI, Math.PI); i.atk = !!m.atk; i.block = !!m.block; if (m.d) i.dodge = true; if (m.sm) i.summon = true; return true; }
    if (a === 'op') { op(p, String(m.o || ''), m); return true; }
    if (a === 'harvest') { const r = T.harvest(world, p.f, m.id | 0); if (r) send(c, { t: 'tr', a: 'msg', m: r }); p.dirty = true; return true; }
    if (a === 'sv') { // comer, comprar ración, cocinar y fabricar
      const o = String(m.o || ''); let r;
      if (o === 'eat') r = T.eat(p.f, String(m.k)); else if (o === 'ration') r = T.ration(p.f); else r = T.craft(world, p.f, String(m.r));
      if (r) send(c, { t: 'tr', a: 'msg', m: r.replace(/^!/, '') }); p.dirty = true; return true;
    }
    if (a === 'q') { // tablón de misiones del pueblo
      const o = String(m.o || ''), id = m.id | 0; const r = o === 'accept' ? T.qAccept(world, p.f, id, dayN()) : o === 'turn' ? T.qTurn(world, p.f, id) : o === 'drop' ? T.qDrop(p.f, id) : '!No válido';
      send(c, { t: 'tr', a: 'msg', m: r.replace(/^!/, '') }); p.dirty = true; if (r[0] !== '!') saveChar(p); return true;
    }
    if (a === 'pet') { // mascota y montura
      const o = String(m.o || ''), r = o === 'egg' ? T.petEgg(world, p.f) : o === 'toggle' ? T.petToggle(world, p.f) : o === 'mbuy' ? T.mountBuy(world, p.f) : o === 'mount' ? T.mountToggle(world, p.f) : '!No válido';
      send(c, { t: 'tr', a: 'msg', m: r.replace(/^!/, '') }); if (r[0] !== '!') { p.dirty = true; if (p.f.trpDirty) { p.f.trpDirty = false; saveChar(p); } } return true;
    }
    if (a === 'mk') { // mercado entre jugadores
      const o = String(m.o || ''); let r = '';
      if (o === 'list') r = T.mkList(world, p.f, m.i | 0, m.p); else if (o === 'buy') r = T.mkBuy(world, p.f, m.id | 0); else if (o === 'cancel') r = T.mkCancel(world, p.f, m.id | 0); else if (o !== 'view') r = '!No válido';
      if (o === 'view') { const g = T.mkCollect(world, p.f); if (g) send(c, { t: 'tr', a: 'msg', m: g }); }
      if (r) send(c, { t: 'tr', a: 'msg', m: r.replace(/^!/, '') }); if (r && r[0] !== '!') { p.dirty = true; saveChar(p); saveWorld(true); }
      send(c, Object.assign({ t: 'tr', a: 'mk' }, T.mkView(world, p.f))); return true;
    }
    if (a === 'gd') { // gremio
      const o = String(m.o || ''); let r = '';
      if (o === 'create') r = T.gdCreate(world, p.f, m.n, m.g); else if (o === 'invite') r = T.gdInvite(world, p.f, m.n); else if (o === 'accept') r = T.gdAccept(world, p.f); else if (o === 'leave') r = T.gdLeave(world, p.f); else if (o === 'claim') r = T.claimStart(world, p.f); else if (o === 'kick') r = T.gdKick(world, p.f, m.n); else if (o !== 'view') r = '!No válido';
      if (r) send(c, { t: 'tr', a: 'msg', m: r.replace(/^!/, '') }); if (r && r[0] !== '!') { p.dirty = true; for (const q of pls.values()) q.sent && q.sent.delete(p.f.id); saveChar(p); saveWorld(true); }
      send(c, Object.assign({ t: 'tr', a: 'gd' }, T.gdView(world, p.f))); return true;
    }
    if (a === 'chat') { if (m.g) { if (!p.f.gid) { send(c, { t: 'tr', a: 'msg', m: 'No tienes gremio' }); return true; } const now = Date.now(), t = clean(m.m, 140); if (!t || now - p.chatAt < 1200) return true; p.chatAt = now; const mm = { t: 'tr', a: 'chat', n: '🛡️ ' + p.f.name, m: t, sys: 0, at: now }; for (const q of pls.values()) if (q.c && q.f && q.f.gid === p.f.gid) send(q.c, mm); return true; }
      const now = Date.now(), t = clean(m.m, 140); if (!t || now - p.chatAt < 1200) return true; p.chatAt = now; say(p.f.name, t, false); return true; }
    if (a === 'rank') { send(c, Object.assign({ t: 'tr', a: 'rank' }, rankOf())); return true; }
    if (a === 'base') { const r = T.baseOp(world, p.f, String(m.o || ''), String(m.k || ''), m.n | 0); send(c, { t: 'tr', a: 'msg', m: r.replace(/^!/, '') }); p.dirty = true; if (r[0] !== '!') saveChar(p); return true; }
    if (a === 'build') { const r = T.build(world, p.f, String(m.o || ''), String(m.k || ''), m.tx, m.ty); send(c, { t: 'tr', a: 'msg', m: r.replace(/^!/, '') }); p.dirty = true; if (r[0] !== '!') saveChar(p); return true; }
    if (a === 'barea') { const r = T.buildArea(world, p.f, String(m.k || ''), m.x0, m.y0, m.x1, m.y1); send(c, { t: 'tr', a: 'msg', m: r.replace(/^!/, '') }); p.dirty = true; if (r[0] !== '!') saveChar(p); return true; }
    if (a === 'sleep' || a === 'farm') { const r = a === 'sleep' ? T.sleepBed(world, p.f) : T.farmHarvest(world, p.f); send(c, { t: 'tr', a: 'msg', m: r.replace(/^!/, '') }); p.dirty = true; if (r[0] !== '!') { p.f.trpDirty = false; saveChar(p); } return true; }
    if (a === 'chest') { const r = T.chestOp(world, p.f, m.tx | 0, m.ty | 0, String(m.o || ''), String(m.k || ''), m.n | 0, m.i | 0); if (r.err) send(c, { t: 'tr', a: 'msg', m: r.err }); else { send(c, Object.assign({ t: 'tr', a: 'chest' }, r)); p.dirty = true; if (m.o !== 'open') saveChar(p); } return true; }
    if (a === 'loot') { const r = T.lootTomb(world, p.f, m.id | 0); p.dirty = true; saveChar(p); if (p.c) send(p.c, { t: 'tr', a: 'msg', m: r }); return true; }
    if (a === 'leave') { if (!T.inTown(p.f.x, p.f.y) && world.s.F.some(e => e.team !== p.f.team && !e.dead && Math.abs(e.x - p.f.x) < 220 && Math.abs(e.y - p.f.y) < 220)) { send(c, { t: 'tr', a: 'msg', m: 'Hay peligro cerca: no puedes salir ahora' }); return true; } const cc = p.c; leaveNow(p); send(cc, { t: 'tr', a: 'left' }); return true; }
  } catch (e) { console.error('Tierras Rotas: error en mensaje', a, e); send(c, { t: 'tr', a: 'err', m: 'Error interno' }); }
  return true;
}
const stats = () => ({ ready, online: pls.size, tombs: world ? world.tombs.length : 0, foes: world ? world.s.F.length : 0 });
module.exports = { init, handle, close, start, stop, stats, saveWorld, _w: () => world, _pls: pls };
