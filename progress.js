'use strict';
/* Aventura de almas — progreso de la cuenta (v3.18.0)
 *  - Nivel de cuenta 1–99 y experiencia por partidas terminadas (según puntos y posición).
 *  - Moneda «Ánimas».
 *  - Clasificatoria diaria: el servidor abre una sala al día, rotando los 12 modos por turnos. */
const MAX_LVL = 99;
const need = L => 50 + 8 * L;                       // experiencia para pasar del nivel L al L+1
const ORDER = ['clasica', 'rapida', 'epica', 'reto', 'equipos', 'rey', 'historia', 'oleadas', 'ciudadela', 'coliseo', 'laberinto', 'civ'];
const SCORE_MODES = ['clasica', 'rapida', 'epica', 'reto'];   // modos donde hay «carrera de puntos»
const TZ = -5 * 3600000;                            // el día de la clasificatoria cambia a medianoche de Ecuador
const START_H = 21;                                 // hora (Ecuador) a la que arranca si no se llena
const FILL_TO = 6;                                  // jugadores totales (humanos + bots) al empezar
const NOCAP_DAY_XP = 600;                           // tope diario de experiencia en partidas no clasificatorias

function pg(d) {
  if (!d.pg) d.pg = { lvl: 1, xp: 0, ani: 0, g: 0, w: 0, rk: 0, day: { k: 0, xp: 0 }, pend: [] };
  const p = d.pg; p.pend = p.pend || []; p.day = p.day || { k: 0, xp: 0 };
  return p;
}
function brief(d) { const p = pg(d); return { lvl: p.lvl, xp: p.xp, next: p.lvl >= MAX_LVL ? 0 : need(p.lvl), ani: p.ani, g: p.g, w: p.w, rk: p.rk, pend: p.pend.slice(0, 5), own: p.own || [], eq: p.eq || {} }; }
function buy(d, S, id) { // compra un cosmético con ánimas
  const it = S.SHOP_ALL[id], a = pg(d); if (!it) throw new Error('Ese objeto no existe');
  a.own = a.own || []; a.eq = a.eq || {};
  if (a.own.includes(id)) throw new Error('Ya lo tienes');
  if (it.lv && a.lvl < it.lv) throw new Error('Necesitas el nivel ' + it.lv);
  if (a.ani < it.p) throw new Error('Te faltan ' + (it.p - a.ani) + ' ánimas');
  a.ani -= it.p; a.own.push(id);
  if ((it.k === 'title' || it.k === 'frame') && !a.eq[it.k]) a.eq[it.k] = id; // el primer marco o título se equipa solo
  return it;
}
function equip(d, S, slot, id) { // marco y título del perfil
  const a = pg(d); a.own = a.own || []; a.eq = a.eq || {};
  if (slot !== 'title' && slot !== 'frame') throw new Error('Ese espacio no existe');
  if (id === null || id === '' || id === undefined) { delete a.eq[slot]; return; }
  const it = S.SHOP_ALL[id]; if (!it || it.k !== slot) throw new Error('Ese objeto no va ahí');
  if (!a.own.includes(id)) throw new Error('Todavía no lo tienes');
  a.eq[slot] = id;
}
function addXp(p, xp) { // devuelve { from, to, bonus } (bonus = ánimas por subir de nivel)
  const from = p.lvl; let bonus = 0;
  if (p.lvl >= MAX_LVL) return { from, to: from, bonus };
  p.xp += xp;
  while (p.lvl < MAX_LVL && p.xp >= need(p.lvl)) { p.xp -= need(p.lvl); p.lvl++; bonus += 20 + p.lvl; }
  if (p.lvl >= MAX_LVL) p.xp = 0;
  return { from, to: p.lvl, bonus };
}
const dayNo = now => Math.floor((now + TZ) / 86400000);
const dayStart = now => dayNo(now) * 86400000 - TZ;
const modeOfDay = now => ORDER[((dayNo(now) % 12) + 12) % 12];

function rewardFor(g, p, ctx) { // cálculo puro de lo que gana un jugador al terminar la partida
  const score = ctx.E.score(g, p);
  const lost = !!((g.story && g.story.lost) || (g.cw && g.cw.lost) || (g.lab && g.lab.lost) || (g.wave && g.wave.lost));
  const wins = g.winners && g.winners.length ? g.winners : (g.winner !== null && g.winner !== undefined ? [g.winner] : []);
  const isWin = !lost && wins.includes(p.id);
  const order = g.players.slice().sort((a, b) => (wins.includes(b.id) - wins.includes(a.id)) || (ctx.E.score(g, b) - ctx.E.score(g, a)));
  const pos = order.findIndex(x => x.id === p.id) + 1;
  const base = Math.max(15, Math.min(250, Math.round(score * 0.2)));
  const mult = isWin ? 1.5 : pos === 2 ? 1.25 : pos === 3 ? 1.1 : 1;
  const rk = !!g.ranked;
  let xp = Math.round(base * mult * (rk ? 2 : 1));
  let ani = Math.round((10 + base / 5) * mult * (rk ? 2 : 1));
  return { score, pos, win: isWin, xp, ani, rk };
}
async function settle(g, ctx) { // ctx: { E, accounts, notify(g, p, rw), log }
  if (g.status !== 'over' || g.settled) return 0;
  g.settled = true;
  if (g.cfg.mode === 'mundo' || g.cfg.sim || g.cfg.local || g.turn < (g.ranked ? 3 : 10)) return 0;
  let n = 0; const today = dayNo(Date.now());
  for (const p of g.players) {
    if (p.bot || !p.acc) continue;
    try {
      const d = await ctx.accounts.load(p.acc); if (!d) continue;
      const a = pg(d), r = rewardFor(g, p, ctx);
      if (!r.rk) { // anti-abuso: tope diario fuera de la clasificatoria
        if (a.day.k !== today) a.day = { k: today, xp: 0 };
        const room = Math.max(0, NOCAP_DAY_XP - a.day.xp); if (r.xp > room) { r.ani = Math.round(r.ani * room / Math.max(1, r.xp)); r.xp = room; }
        a.day.xp += r.xp;
      }
      const up = addXp(a, r.xp); r.up = up.to > up.from ? [up.from, up.to] : null; r.ani += up.bonus; r.up && (r.lvBonus = up.bonus);
      a.ani += r.ani; track(d, 'finish', 1); if (r.win) track(d, 'win', 1); a.g++; if (r.win) a.w++; if (r.rk) a.rk++;
      const rw = { code: g.code, mode: g.cfg.mode, pos: r.pos, of: g.players.length, win: r.win, score: r.score, xp: r.xp, ani: r.ani, rk: r.rk, up: r.up, lvl: a.lvl, t: Date.now() };
      a.pend.push(rw); if (a.pend.length > 10) a.pend.shift();
      await ctx.accounts.save(d); n++;
      if (ctx.notify) ctx.notify(g, p, rw);
    } catch (e) { (ctx.log || console).error('Recompensas', g.code, e.message); }
  }
  if (g.ranked && ctx.onResult) { // resultado para Discord
    try {
      const lost = !!((g.story && g.story.lost) || (g.cw && g.cw.lost) || (g.lab && g.lab.lost) || (g.wave && g.wave.lost));
      const wins = g.winners && g.winners.length ? g.winners : (g.winner !== null && g.winner !== undefined ? [g.winner] : []);
      const order = g.players.slice().sort((a, b) => (wins.includes(b.id) - wins.includes(a.id)) || (ctx.E.score(g, b) - ctx.E.score(g, a)));
      ctx.onResult(g, { rows: order.slice(0, 3).map(p => ({ name: p.name, bot: !!p.bot, score: ctx.E.score(g, p), win: wins.includes(p.id) })), lost, turn: g.turn });
    } catch (e) { /* idem */ }
  }
  return n;
}

/* ---------- clasificatoria diaria ---------- */
function rankedCfg(S, id) {
  const pre = S.PRESETS.find(x => x.id === id); if (!pre) return null;
  const cfg = Object.assign({}, pre.cfg, { turnHours: 6, maxTurns: 0 });
  if (SCORE_MODES.includes(id)) cfg.victory = 'puntos';
  if (id === 'coliseo') { cfg.colEvery = 4; cfg.colSeasons = 6; } // con turnos de 6 h: un torneo al día y 6 días en total (con 10 y 8 serían 20 días)
  return cfg;
}
function ensureRanked(ctx) { // ctx: { games, E, S, newCode, touchGame, dropGame, log, now? }
  const now = ctx.now || Date.now(), dn = dayNo(now), id = modeOfDay(now);
  const rk = [...ctx.games.values()].filter(g => g.ranked);
  for (const g of rk) { // salas de días anteriores
    if (g.status !== 'lobby' || g.ranked.day === dn) continue;
    if (g.players.some(p => !p.bot)) startRanked(g, ctx, now); else ctx.dropGame(g.code);
  }
  const today = rk.filter(g => g.ranked.day === dn && ctx.games.get(g.code) === g);
  const open = today.find(g => g.status === 'lobby');
  if (open) {
    const humans = open.players.filter(p => !p.bot).length, full = open.players.length >= ctx.E.maxPlayers(open);
    if (humans && (full || now >= open.ranked.startAt)) { if (full) open.ranked.full = true; startRanked(open, ctx, now); if (open.status === 'playing') return ensureRanked(ctx); }
    return open;
  }
  const lastFull = today.length && today.every(g => g.ranked.full);
  if (today.length && !lastFull) return null;   // ya hubo una clasificatoria hoy y no se llenó: se puede entrar reemplazando bots
  const cfg = rankedCfg(ctx.S, id); if (!cfg) return null;
  const code = ctx.newCode(), g = ctx.E.createGame(code, 'Clasificatoria', null);
  g.players[0].bot = true; g.players[0].pers = 'equilibrado'; g.players[0].name = 'Bot Anfitrión';
  Object.assign(g.cfg, cfg);
  const st = dayStart(now) + START_H * 3600000;
  g.ranked = { day: dn, mode: id, startAt: Math.max(st, now + 2 * 3600000) };
  ctx.games.set(code, g); ctx.touchGame(g, true);
  if (ctx.onOpen) { try { ctx.onOpen(g); } catch (e) { /* los avisos nunca rompen la clasificatoria */ } }
  return g;
}
function startRanked(g, ctx, now) {
  while (g.players.length < Math.min(FILL_TO, ctx.E.maxPlayers(g))) if (!ctx.E.addBot(g, '')) break;
  const err = ctx.E.startGame(g);
  if (err) { (ctx.log || console).error('Clasificatoria', g.code, err); g.ranked.startAt = now + 1800000; return err; }
  g.ranked.started = now; ctx.touchGame(g, true); if (ctx.onStart) { try { ctx.onStart(g); } catch (e) { /* idem */ } }
  return null;
}
function info(ctx) { // para /api/ranked
  const now = ctx.now || Date.now(), dn = dayNo(now), id = modeOfDay(now), pre = ctx.S.PRESETS.find(x => x.id === id) || {};
  const rooms = [...ctx.games.values()].filter(g => g.ranked && g.ranked.day === dn && g.status !== 'over').map(g => ({
    code: g.code, status: g.status, n: g.players.filter(p => !p.bot).length, max: ctx.E.maxPlayers(g), startAt: g.ranked.startAt, turn: g.turn }));
  return { day: dn, mode: id, e: pre.e, n: pre.n, d: pre.d, score: SCORE_MODES.includes(id), turnHours: 6, startAt: dayStart(now) + START_H * 3600000, next: dayStart(now) + 86400000, rooms };
}

/* ---------- premio diario y misiones (v3.21.0) ---------- */
const STREAK = [10, 15, 20, 25, 30, 40, 60];            // ánimas del día 1 al 7 de racha (luego se repite)
const MIS_D = [
  { id: 'd_k15', m: 'kills', n: 15, r: 25, t: 'Elimina 15 enemigos' }, { id: 'd_k40', m: 'kills', n: 40, r: 45, t: 'Elimina 40 enemigos' },
  { id: 'd_boss', m: 'boss', n: 1, r: 60, t: 'Derrota a un jefe' }, { id: 'd_s60', m: 'score', n: 60, r: 30, t: 'Suma 60 puntos en tus partidas' },
  { id: 'd_s150', m: 'score', n: 150, r: 50, t: 'Suma 150 puntos en tus partidas' }, { id: 'd_fin', m: 'finish', n: 1, r: 50, t: 'Termina una partida' },
  { id: 'd_rk', m: 'ranked', n: 1, r: 40, t: 'Únete a la clasificatoria del día' }, { id: 'd_win', m: 'win', n: 1, r: 70, t: 'Gana una partida' },
  { id: 'd_trk', m: 'trkills', n: 20, r: 40, t: 'Elimina 20 criaturas en Tierras Rotas' }, { id: 'd_trq', m: 'trquest', n: 1, r: 45, t: 'Cumple una misión del tablón de Tierras Rotas' }];
const MIS_W = [
  { id: 'w_k150', m: 'kills', n: 150, r: 120, t: 'Elimina 150 enemigos' }, { id: 'w_boss3', m: 'boss', n: 3, r: 150, t: 'Derrota a 3 jefes' },
  { id: 'w_s600', m: 'score', n: 600, r: 150, t: 'Suma 600 puntos en tus partidas' }, { id: 'w_fin3', m: 'finish', n: 3, r: 160, t: 'Termina 3 partidas' },
  { id: 'w_win1', m: 'win', n: 1, r: 140, t: 'Gana una partida' }, { id: 'w_rk3', m: 'ranked', n: 3, r: 180, t: 'Únete a 3 clasificatorias' },
  { id: 'w_trb', m: 'trboss', n: 2, r: 150, t: 'Derrota a 2 jefes de guarida en Tierras Rotas' }];
const BONUS_D = 30, BONUS_W = 100;
const weekNo = now => Math.floor((dayNo(now) + 3) / 7);       // las semanas empiezan el lunes
const weekStart = now => (weekNo(now) * 7 - 3) * 86400000 - TZ;
function pickN(pool, seed, n) { // sorteo repetible: todos los jugadores tienen las mismas misiones ese día
  const a = pool.slice(); let s = (seed * 2654435761) >>> 0;
  const rnd = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a.slice(0, n);
}
const dirty = new Set();
function roll(d, now) {
  const a = pg(d), dn = dayNo(now), wn = weekNo(now);
  if (!a.dq || a.dq.k !== dn) a.dq = { k: dn, m: {}, c: [], rc: '' };
  if (!a.wq || a.wq.k !== wn) a.wq = { k: wn, m: {}, c: [] };
  return a;
}
function track(d, metric, amount, now) {
  if (!(amount > 0)) return; const a = roll(d, now || Date.now());
  a.dq.m[metric] = (a.dq.m[metric] || 0) + amount; a.wq.m[metric] = (a.wq.m[metric] || 0) + amount; dirty.add(d);
}
const TR_DAY_CAP = 60; // tope de ánimas por día ganadas en Tierras Rotas (evita granjear)
function tierrasReward(d, ap, now) { // lo hecho en Tierras Rotas suma a tu cuenta: experiencia, ánimas (con tope diario) y misiones; devuelve null si no hubo nada
  if (!ap || !(ap.k > 0 || ap.q > 0)) return null; now = now || Date.now();
  const a = roll(d, now), dn = dayNo(now); a.trd = a.trd && a.trd.k === dn ? a.trd : { k: dn, a: 0 };
  track(d, 'trkills', ap.k, now); track(d, 'kills', ap.k, now); track(d, 'trquest', ap.q, now); track(d, 'trboss', ap.l, now); track(d, 'boss', ap.b, now);
  const xp = ap.k * 2 + ap.b * 15 + ap.l * 25 + ap.q * 20, wantA = ap.b * 3 + ap.l * 6 + ap.q * 4, ani = Math.max(0, Math.min(wantA, TR_DAY_CAP - a.trd.a));
  const r = addXp(a, xp); a.trd.a += ani; a.ani += ani + r.bonus; dirty.add(d);
  return { xp, ani: ani + r.bonus, up: r.to > r.from ? r.to : 0, lvl: a.lvl };
}
function rankedJoin(d, code, now) { const a = roll(d, now || Date.now()); if (a.dq.rc === code) return; a.dq.rc = code; track(d, 'ranked', 1, now); }
function login(d, now) { // premio por conectarte a una partida hoy; null si ya lo cobraste
  now = now || Date.now(); const a = pg(d), dn = dayNo(now); a.lg = a.lg || { k: 0, s: 0 };
  if (a.lg.k === dn) return null;
  const s = a.lg.k === dn - 1 ? a.lg.s + 1 : 1, ani = STREAK[(s - 1) % STREAK.length];
  a.lg = { k: dn, s }; a.ani += ani; dirty.add(d);
  const rw = { type: 'login', streak: s, ani, t: now }; a.pend.push(rw); if (a.pend.length > 10) a.pend.shift();
  return rw;
}
function dailyList(a, dn) { // las 3 del día, con la que se cambió (si hubo cambio)
  const sw = (a.dq && a.dq.sw) || {};
  return pickN(MIS_D, dn, 3).map(x => sw[x.id] ? (MIS_D.find(y => y.id === sw[x.id]) || x) : x);
}
const SWAP_COST = 15;
function swapMission(d, id, now) { // cambia una misión diaria sin completar por otra; una vez al día, cuesta ánimas; el progreso de la nueva empieza de cero
  now = now || Date.now(); const a = roll(d, now), dn = dayNo(now), q = a.dq;
  if (q.sw && Object.keys(q.sw).length) throw new Error('Hoy ya cambiaste una misión');
  const cur = dailyList(a, dn), m = cur.find(x => x.id === id); if (!m) throw new Error('Esa misión no está activa hoy');
  if (q.c.includes(id) || (q.m[m.m] || 0) - ((q.b && q.b[id]) || 0) >= m.n) throw new Error('Esa misión ya está completa');
  if (a.ani < SWAP_COST) throw new Error('Te faltan ' + (SWAP_COST - a.ani) + ' ánimas');
  const pool = MIS_D.filter(x => !cur.some(y => y.id === x.id || y.m === x.m)); if (!pool.length) throw new Error('No hay otra misión distinta disponible');
  const nu = pool[(dn * 7 + id.length) % pool.length];
  const orig = pickN(MIS_D, dn, 3).find(x => x.id === id || (q.sw && q.sw[x.id] === id)).id;
  q.sw = q.sw || {}; q.sw[orig] = nu.id; q.b = q.b || {}; q.b[nu.id] = q.m[nu.m] || 0;
  a.ani -= SWAP_COST; dirty.add(d); return nu;
}
function missions(d, now) {
  now = now || Date.now(); const a = roll(d, now), dn = dayNo(now), wn = weekNo(now);
  const fmt = (list, q) => list.map(x => { const v = Math.max(0, (q.m[x.m] || 0) - ((q.b && q.b[x.id]) || 0)); return { id: x.id, t: x.t, n: x.n, v: Math.min(x.n, v), r: x.r, done: v >= x.n, claimed: q.c.includes(x.id) }; });
  const daily = fmt(dailyList(a, dn), a.dq), weekly = fmt(pickN(MIS_W, wn + 5000, 3), a.wq);
  const lg = a.lg || { k: 0, s: 0 }, streak = lg.k === dn || lg.k === dn - 1 ? lg.s : 0;
  return { daily, weekly, dBonus: { r: BONUS_D, ok: daily.every(x => x.claimed), claimed: a.dq.c.includes('bonus') }, wBonus: { r: BONUS_W, ok: weekly.every(x => x.claimed), claimed: a.wq.c.includes('bonus') },
    swap: { cost: SWAP_COST, used: !!(a.dq.sw && Object.keys(a.dq.sw).length) },
    streak, today: lg.k === dn, next: STREAK[streak % STREAK.length], steps: STREAK, dEnd: dayStart(now) + 86400000, wEnd: weekStart(now) + 7 * 86400000 };
}
function claim(d, id, now) {
  now = now || Date.now(); const a = roll(d, now), ms = missions(d, now); let q, it, r;
  if (id === 'bonus_d') { q = a.dq; it = ms.dBonus; if (!it.ok) throw new Error('Completa y reclama las 3 misiones del día'); r = BONUS_D; id = 'bonus'; }
  else if (id === 'bonus_w') { q = a.wq; it = ms.wBonus; if (!it.ok) throw new Error('Completa y reclama las 3 misiones de la semana'); r = BONUS_W; id = 'bonus'; }
  else { const m = ms.daily.concat(ms.weekly).find(x => x.id === id); if (!m) throw new Error('Esa misión no está activa'); if (!m.done) throw new Error('Aún no la completas'); q = id[0] === 'd' ? a.dq : a.wq; r = m.r; it = m; }
  if (q.c.includes(id)) throw new Error('Ya la reclamaste');
  q.c.push(id); a.ani += r; const up = addXp(a, Math.round(r / 2)); a.ani += up.bonus; dirty.add(d);
  return { ani: r + up.bonus, up: up.to > up.from ? up.to : null };
}
function sample(g, E, getAcc, warm, now) { // acredita a las misiones lo que cada jugador hizo en la partida desde la última revisión
  now = now || Date.now(); if (g.status !== 'playing' || g.cfg.mode === 'mundo' || (g.msAt && now - g.msAt < 30000)) return; g.msAt = now;
  for (const p of g.players) {
    if (p.bot || !p.acc) continue;
    const st = p.stats || {}, cur = { k: st.kills | 0, b: st.boss | 0, s: E.score(g, p) }, prev = p.ms;
    if (!prev) { p.ms = cur; continue; }
    cur.s = Math.max(cur.s, prev.s);
    const dk = cur.k - prev.k, db = cur.b - prev.b, ds = cur.s - prev.s;
    if (dk <= 0 && db <= 0 && ds <= 0) { p.ms = cur; continue; }
    const d = getAcc(p.acc); if (!d) { warm(p.acc); continue; }   // se acredita en la próxima revisión
    p.ms = cur; track(d, 'kills', dk, now); track(d, 'boss', db, now); track(d, 'score', ds, now);
  }
}
async function flush(accounts) { for (const d of [...dirty]) { dirty.delete(d); try { await accounts.save(d); } catch (e) { dirty.add(d); } } }

/* ---------- Top 100 de jugadores (v3.20.0) ---------- */
const crypto = require('crypto');
const tid = key => crypto.createHash('sha256').update('top:' + key).digest('hex').slice(0, 10); // identificador público, no revela la cuenta
class Top {
  constructor(io, S, log) { this.io = io; this.S = S; this.log = log || console; this.m = new Map(); this.dirty = false; this.ready = false; }
  async load() {
    try { const raw = await this.io.get('top'); if (raw) for (const e of JSON.parse(raw)) if (!this.m.has(e.id)) this.m.set(e.id, e); } catch (e) { this.log.error('Top: no se pudo leer', e.message); }
    this.ready = true;
  }
  update(d) { // se llama cada vez que se guarda una cuenta
    const a = d && d.pg; if (!a || !(a.g > 0 || a.xp > 0 || a.lvl > 1)) return;
    const eq = a.eq || {};
    this.m.set(tid(d.key), { id: tid(d.key), n: String(d.name || 'Jugador').slice(0, 24), lvl: a.lvl, xp: a.xp, w: a.w | 0, g: a.g | 0, rk: a.rk | 0, ti: eq.title || null, fr: eq.frame || null });
    this.dirty = true;
    if (this.m.size > 400) { const keep = this.sorted().slice(0, 300); this.m = new Map(keep.map(e => [e.id, e])); }
  }
  sorted() { return [...this.m.values()].sort((a, b) => b.lvl - a.lvl || b.xp - a.xp || b.w - a.w || b.g - a.g || (a.id < b.id ? -1 : 1)); }
  list(me, n = 100) {
    const all = this.sorted(), top = all.slice(0, n).map((e, i) => ({ r: i + 1, n: e.n, lvl: e.lvl, w: e.w, g: e.g, rk: e.rk, ti: e.ti, fr: e.fr, me: e.id === me ? 1 : 0 }));
    const i = me ? all.findIndex(e => e.id === me) : -1;
    return { top, total: all.length, me: i >= 0 ? { r: i + 1, n: all[i].n, lvl: all[i].lvl, w: all[i].w, g: all[i].g } : null };
  }
  async flush() { if (!this.dirty || !this.ready) return; this.dirty = false; try { await this.io.set('top', JSON.stringify(this.sorted().slice(0, 300))); } catch (e) { this.dirty = true; this.log.error('Top: no se pudo guardar', e.message); } }
}
module.exports = { tierrasReward, SCORE_MODES, login, missions, claim, swapMission, SWAP_COST, track, rankedJoin, sample, flush, Top, tid, buy, equip, MAX_LVL, need, ORDER, pg, brief, addXp, dayNo, dayStart, modeOfDay, rewardFor, settle, rankedCfg, ensureRanked, startRanked, info, START_H, FILL_TO };
