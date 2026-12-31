'use strict';
/* Aventura de almas — motor del juego (lógica pura, sin red) */
const S = require('./shared.js');
const BC = require('./botchat.js');
const K = S.KINDS;
const cheb = S.cheb;

const COLORS = ['#e5484d', '#3e8bff', '#2fbf71', '#f5b82e', '#a56bff', '#ff7a2f', '#22c3c3', '#ff6fb0', '#9aa7b5', '#9bd13a'];
const MAX_PLAYERS_WORLD = 64, MAX_PLAYERS_CIV = 41;
for (let i = COLORS.length; i < 24; i++) COLORS.push(`hsl(${Math.round((i * 47) % 360)},${60 + (i % 3) * 10}%,${52 + (i % 2) * 8}%)`); // más colores para el mundo abierto
for (let i = COLORS.length; i < MAX_PLAYERS_CIV; i++) COLORS.push(`hsl(${Math.round((i * 137.5) % 360)},${55 + (i % 4) * 8}%,${44 + (i % 3) * 9}%)`); // y para el modo Civilización (hasta 41)
for (let i = COLORS.length; i < MAX_PLAYERS_WORLD; i++) COLORS.push(`hsl(${Math.round((i * 137.5) % 360)},${55 + (i % 4) * 8}%,${44 + (i % 3) * 9}%)`); // reinos y jugadores del mundo vivo
const COLOR_NAMES0 = ['Rojo', 'Azul', 'Verde', 'Dorado', 'Violeta', 'Naranja', 'Turquesa', 'Rosa', 'Plata', 'Lima'];
const COLOR_NAMES = COLOR_NAMES0.concat(Array.from({ length: 14 }, (_, i) => 'Color ' + (11 + i)));
const UNIT_NAMES = ['Aria', 'Brom', 'Cael', 'Dara', 'Eron', 'Fia', 'Gorin', 'Hela', 'Ivo', 'Juna', 'Kael', 'Lira', 'Maro', 'Nyx', 'Orin', 'Pia', 'Quin', 'Rhea', 'Soren', 'Tala', 'Ulf', 'Vera', 'Wren', 'Xan', 'Yara', 'Zed'];
const CITY_NAMES = ['Aldea Bruma', 'Puerto Ceniza', 'Valle Hueco', 'Torre Lunar', 'Fuerte Espina', 'Villa Alba', 'Paso del Cuervo', 'Refugio Ámbar', 'Monte Sombra', 'Claro Plata', 'Ruinas de Oro', 'Atalaya Gris', 'Nido de Roca', 'Vado Rojo'];
const BOT_NAMES = ['Morgana', 'Ragnar', 'Isolda', 'Thorin', 'Selene', 'Kaelen', 'Brynn', 'Dorian', 'Nerea', 'Vlad', 'Aldric', 'Brenna', 'Cael', 'Dagna', 'Eldrin', 'Fenrir', 'Gwen', 'Hakon', 'Ilsa', 'Joren', 'Kira', 'Lothar', 'Mira', 'Njal', 'Orla', 'Percival', 'Quillon', 'Rowan', 'Sigrid', 'Taran', 'Ulric', 'Vesna', 'Wulf', 'Xanthe', 'Ysolde', 'Zephyr', 'Astrid', 'Bran', 'Cora', 'Draven'];
const ROLES = ['frontal', 'arquero', 'tanque', 'medico'];
const ROLE_W = {
  frontal: { dano: 4, salud: 2, defensa: 2, movilidad: 1, doble: 3, medico: 0.2, general: 0.3, embestida: 1.5, esquiva: 1, contra: 1, regen: 1, alcance: 0, provocar: 0.2 },
  arquero: { dano: 4, movilidad: 3, salud: 1.5, defensa: 1, doble: 3, medico: 0.2, general: 0.2, alcance: 2, esquiva: 1.5, regen: 0.6, embestida: 0, contra: 0, provocar: 0 },
  tanque:  { salud: 3, defensa: 4, general: 2.5, dano: 1, movilidad: 0.5, medico: 0.3, doble: 0.3, provocar: 2, contra: 1.5, regen: 1.5, esquiva: 0.5, embestida: 0.3, alcance: 0 },
  medico:  { medico: 4, general: 2, salud: 2, defensa: 2, dano: 1, movilidad: 1.5, doble: 0.3, esquiva: 1, regen: 1, alcance: 0.5, provocar: 0, contra: 0, embestida: 0 },
};
const MAX_UNITS = 14;
const BREED_MAX = 20, BREED_WAIT = 15, BREED_BONUS = { hp: 10, dmg: 2 };
const MAX_LEVEL = 99; // = suma de los topes de habilidades (15+15+15+2+15+1+15 +2+2+3+5+2+7 = 99), con 1 punto por nivel (nivel 1 ya trae 1)
const INV_CAP = 45;
const isAux = u => !!(u.sm || u.cart || u.bld || u.sg || u.gr || u.col); // invocaciones y carretas no cuentan como unidades
const nightOn = g => !!g && g.cfg && g.cfg.dn !== 'no' && g.cfg.mode !== 'laberinto' && S.isNight(g.turn);
const torchOf = u => u && u.eq && u.eq.antorcha || null;
function torchCover(g, t) { // ¿hay una antorcha aliada (o una farola) que ilumine a esta unidad?
  if (g.defs && !t.dg) for (const d of g.defs) if (d.k === 'farola' && cheb(d, t) <= 2 + d.lv) return true;
  for (const u of g.units) { const it = torchOf(u); if (!it || u.dg !== t.dg) continue; if (u.o !== t.o && (u.o === null || pactOf(g, t.o, u.o) !== 'alianza')) continue; if (cheb(u, t) <= S.torchR(it)) return true; }
  return false;
}
const packBonus = u => { const k = u.eq && u.eq.mochila; return k ? (S.PACK[k.t] || 0) : 0; };
const capOf = u => u.gr ? 0 : u.cart ? S.CART.cap : INV_CAP + packBonus(u);
const CRAFTS_PER_TURN = 4;
const cityCrafts = c => (CRAFTS_PER_TURN + 2 * ((c.b && c.b.herreria) || 0)) * (c.cit ? 3 : 1); // v1.82: la ciudad compartida de la Ciudadela forja el triple por turno

/* ---------- aleatoriedad (con semilla guardada en el estado) ---------- */
function rng(g) {
  g.rng = (g.rng + 0x6D2B79F5) | 0;
  let t = g.rng;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const ri = (g, a, b) => a + Math.floor(rng(g) * (b - a + 1));
const pick = (g, arr) => arr[Math.floor(rng(g) * arr.length)];
function wpick(g, table) { // table: [[valor, peso], ...]
  let tot = 0; for (const t of table) tot += t[1];
  let r = rng(g) * tot;
  for (const t of table) { r -= t[1]; if (r <= 0) return t[0]; }
  return table[table.length - 1][0];
}

/* ---------- ruido para el mapa ---------- */
function hash(x, y, s) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
function vnoise(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y, s) {
  let t = 0, amp = 1, f = 1, tot = 0;
  for (let o = 0; o < 4; o++) { t += amp * vnoise(x * f, y * f, s + o * 101); tot += amp; amp *= 0.5; f *= 2; }
  return t / tot;
}

/* ---------- creación / lobby ---------- */
function createGame(code, hostName, hostToken) {
  const g = {
    code, status: 'lobby', created: Date.now(),
    pairs: {}, rv: [], graves: [], rd: {}, nets: {}, chat: [], cid: 0,
    cfg: Object.assign({ turnHours: 4, maxTurns: 0, idleTurns: 2, botLevel: 'normal' }, Object.fromEntries(Object.keys(S.WORLD_OPTS).map(k => [k, S.WORLD_OPTS[k].def]))),
    dip: {}, props: [], trades: [], brk: {}, sites: [],
    players: [], turn: 0, endsAt: 0, units: [], creatures: [], cities: [], events: [],
    nid: 1, eid: 1, rng: (Math.random() * 2147483647) | 0, hostId: 0, winner: null, map: null,
  };
  addPlayer(g, hostName, false, hostToken);
  return g;
}
const maxPlayers = g => g.cfg && g.cfg.mode === 'mundo' ? (g.cfg.worldMap && g.cfg.worldMap !== 'azar' ? MAX_PLAYERS_WORLD : 24) : g.cfg && g.cfg.mode === 'civ' ? MAX_PLAYERS_CIV : 10;
function addPlayer(g, name, bot, token, late) {
  if ((g.status !== 'lobby' && !late) || g.players.length >= maxPlayers(g)) return null;
  const id = g.players.length;
  const used = new Set(g.players.map(p => p.name));
  let nm = String(name || '').trim().slice(0, 14) || 'Jugador';
  if (used.has(nm)) { let i = 2; while (used.has(nm + i)) i++; nm = nm + i; }
  const p = { id, name: nm, color: COLORS[id], bot: !!bot, token: token || null, alive: true, ready: false,
    aggr: rng(g) < 0.5, pers: 'equilibrado', wr: {}, stats: { kills: 0, boss: 0, pk: 0 }, act: true, idle: 0, auto: false, push: [] };
  g.players.push(p);
  return p;
}
function addBot(g, pers) {
  if (g.status !== 'lobby' || g.players.length >= maxPlayers(g) || g.cfg.mode === 'mundo') return null;
  const used = new Set(g.players.map(p => p.name));
  const avail = BOT_NAMES.filter(n => !used.has('Bot ' + n));
  const b = addPlayer(g, 'Bot ' + (avail.length ? pick(g, avail) : g.players.length), true, null);
  if (b) {
    if (S.PERS[pers]) b.pers = pers;
    else { // al azar, intentando que cada bot tenga una personalidad distinta
      const taken = new Set(g.players.filter(p => p.bot && p !== b && p.pers).map(p => p.pers));
      const free = Object.keys(S.PERS).filter(k => !taken.has(k));
      b.pers = pick(g, free.length ? free : Object.keys(S.PERS));
    }
  }
  return b;
}
function trimPlayers(g) { // al cambiar de modo en el lobby: si sobran jugadores, se quitan bots (de los últimos a los primeros)
  let n = 0;
  while (g.players.length > maxPlayers(g)) { let i = -1; for (let k = g.players.length - 1; k > 0; k--) if (g.players[k].bot) { i = k; break; } if (i < 0) break; g.players.splice(i, 1); n++; }
  g.players.forEach((p, k) => { p.id = k; p.color = COLORS[k]; });
  return n;
}
function removePlayer(g, id) {
  if (g.status !== 'lobby') return false;
  const i = g.players.findIndex(p => p.id === id);
  if (i <= 0) return false; // el anfitrión (0) no se quita
  g.players.splice(i, 1);
  g.players.forEach((p, k) => { p.id = k; p.color = COLORS[k]; });
  return true;
}

/* ---------- presencia, piloto automático y reemplazos ---------- */
function markSeen(g, pid) {
  const p = g.players[pid];
  if (!p || p.bot) return;
  p.act = true; p.idle = 0;
  if (p.auto) { p.auto = false; ev(g, `👋 ${p.name} vuelve y retoma el mando de su ejército.`, null, 'sys'); }
}
function replaceableSlots(g) {
  return g.players.filter(p => p.alive && p.bot).map(p => ({
    id: p.id, name: p.name, color: p.color, nat: p.nat || null,
    units: g.units.filter(u => u.o === p.id).length, cities: g.cities.filter(c => c.owner === p.id).length, score: score(g, p),
  }));
}
function replaceBot(g, pid, name, token) {
  if (g.status !== 'playing') return 'Esta partida no admite jugadores nuevos ahora';
  const p = g.players[pid];
  if (!p || !p.bot || !p.alive) return 'Ese lugar ya no está disponible';
  const base = String(name || '').trim().slice(0, 14);
  if (!base) return 'Escribe tu nombre';
  const used = new Set(g.players.filter(x => x !== p).map(x => x.name));
  let nm = base;
  if (used.has(nm)) { let i = 2; while (used.has((base + i).slice(0, 14))) i++; nm = (base + i).slice(0, 14); }
  const old = p.name;
  for (const c of g.cities) if (c.owner === p.id && c.name === 'Capital de ' + old) c.name = 'Capital de ' + nm;
  p.name = nm; p.bot = false; p.auto = false; p.token = token; p.push = []; p.idle = 0; p.act = true; p.ready = false;
  ev(g, `👋 ${nm} entra a la partida y toma el lugar de ${old}.`, null, 'sys');
  return p;
}
function releasePlayer(g, pid) {
  const p = g.players[pid];
  if (!p || p.bot || !p.alive) return 'No se puede liberar a ese jugador';
  if (!p.auto) return 'Solo se puede liberar a un jugador ausente (con bot al mando)';
  p.bot = true; p.auto = false; p.token = null; p.push = [];
  ev(g, `🤖 ${p.name} deja su lugar: queda un bot permanente y alguien nuevo puede ocuparlo.`, null, 'sys');
  return null;
}

/* ---------- diplomacia ---------- */
const pkey = (a, b) => a < b ? a + '-' + b : b + '-' + a;
// reputación con los reinos: sube con las misiones; baja al romper la paz con un reino o al tomar sus ciudades. Con -10 o menos el reino rechaza la paz
const REP_WAR = 8, REP_CITY = 5, REP_MIN = -20, REP_HATE = -10;
function repHit(g, pid, kid, n) { const p = g.players[pid]; if (!p || p.ruler || kid === undefined || kid === null) return; p.rep = p.rep || {}; p.rep[kid] = Math.max(REP_MIN, (p.rep[kid] || 0) - n); }
function pactOf(g, a, b) { return (g.dip && g.dip[pkey(a, b)]) || null; }
function evPair(g, a, b, text, nt) {
  ev(g, text, [a, b], 'dip', nt);
  const rest = g.players.filter(x => x.id !== a && x.id !== b).map(x => x.id);
  if (rest.length) ev(g, text, rest, 'dip');
}
function applyPact(g, a, b, k) {
  const key = pkey(a, b);
  g.dip[key] = k; delete g.brk[key];
  botNote(g, g.players[a], b, 'fv', k === 'alianza' ? 3 : 2); botNote(g, g.players[b], a, 'fv', k === 'alianza' ? 3 : 2);
  g.props = g.props.filter(x => !(pkey(x.from, x.to) === key && (x.k === k || k === 'alianza')));
  evPair(g, a, b, k === 'paz' ? `🕊️ ${g.players[a].name} y ${g.players[b].name} firman la paz.` : `🤝 ${g.players[a].name} y ${g.players[b].name} forman una alianza.`, 'pact');
}
function doDip(g, p, m) {
  const d = m.d;
  if (g.cfg.mode === 'historia') return 'En el modo Historia todos los jugadores están aliados contra el mundo';
  if (g.cfg.mode === 'laberinto') return 'En el Laberinto todos los jugadores están aliados';
  if (g.cfg.mode === 'ciudadela') return 'En la Ciudadela todos los jugadores están aliados';
  if (g.cfg.mode === 'coliseo') return 'En el Coliseo la paz es obligatoria: los duelos se resuelven en los torneos de la arena';
  if (g.cfg.mode === 'oleadas') return 'En el modo Oleadas todos los jugadores están aliados contra las criaturas';
  if (g.cfg.mode === 'equipos') return 'En el modo por equipos las alianzas están fijadas: tus compañeros son aliados y los demás equipos, enemigos';
  if (g.cfg.mode === 'rey') return 'En el reto del Rey Demonio las alianzas están fijadas: el Rey Demonio contra todos los demás';
  if (d === 'accept' || d === 'reject' || d === 'cancel') {
    const pr = g.props.find(x => x.id === (m.id | 0));
    if (!pr) return 'Esa propuesta ya no existe';
    if (d === 'cancel') { if (pr.from !== p.id) return 'No es tu propuesta'; g.props.splice(g.props.indexOf(pr), 1); return { msg: 'Propuesta retirada' }; }
    if (pr.to !== p.id) return 'Esa propuesta no es para ti';
    g.props.splice(g.props.indexOf(pr), 1);
    if (d === 'reject') { ev(g, `❌ ${p.name} rechaza tu propuesta de ${S.PACTS[pr.k].n.toLowerCase()}.`, [pr.from], 'dip'); return { msg: 'Propuesta rechazada' }; }
    const cur = pactOf(g, pr.from, pr.to);
    if (cur === pr.k || cur === 'alianza') return 'Ya existe ese pacto';
    if (pr.k === 'alianza' && cur !== 'paz') return 'Ya no hay paz entre ustedes';
    if (!g.players[pr.from].alive) return 'Ese jugador ya no está en la partida';
    applyPact(g, pr.from, pr.to, pr.k);
    return { msg: 'Pacto firmado' };
  }
  const to = g.players[m.to | 0];
  if (!to || !to.alive || to === p) return 'Jugador no válido';
  const cur = pactOf(g, p.id, to.id);
  if (d === 'offer') {
    const k = m.k;
    if (k !== 'paz' && k !== 'alianza') return 'Propuesta no válida';
    if (cur === 'alianza') return 'Ya son aliados';
    if (k === 'paz' && cur === 'paz') return 'Ya hay paz con ese jugador';
    if (k === 'alianza' && cur !== 'paz') return 'Para aliarse primero deben firmar la paz';
    const rev = g.props.find(x => x.from === to.id && x.to === p.id && x.k === k);
    if (rev) { g.props.splice(g.props.indexOf(rev), 1); applyPact(g, to.id, p.id, k); return { msg: 'Pacto firmado' }; }
    if (g.props.some(x => x.from === p.id && x.to === to.id && x.k === k)) return 'Ya enviaste esa propuesta';
    if (g.props.filter(x => x.from === p.id).length >= 4) return 'Tienes demasiadas propuestas pendientes';
    g.props.push({ id: g.nid++, from: p.id, to: to.id, k, turn: g.turn });
    ev(g, `📨 ${p.name} te propone ${k === 'paz' ? 'la paz' : 'una alianza'}.`, [to.id], 'dip', 'prop');
    return { msg: 'Propuesta enviada a ' + to.name };
  }
  if (d === 'break') {
    if (!cur) return 'No tienes ningún pacto con ese jugador';
    const key = pkey(p.id, to.id);
    if (cur === 'alianza') { g.dip[key] = 'paz'; evPair(g, p.id, to.id, `💔 ${p.name} rompe la alianza con ${to.name}: vuelven a la paz.`, 'pact'); return { msg: 'Alianza rota (siguen en paz)' }; }
    if (g.brk[key] !== undefined) return 'Ya anunciaste la ruptura';
    g.brk[key] = g.turn + 2;
    if (to.ruler !== undefined && to.ruler !== null && !p.ruler) { repHit(g, p.id, to.ruler, REP_WAR); const s = g.states.find(x => x.i === to.ruler); ev(g, `📉 Tu reputación con ${s ? s.n : 'el reino'} cae a ${p.rep[to.ruler]} por romper la paz.`, [p.id], 'sys'); }
    if (g.cfg.mode === 'civ') { evPair(g, p.id, to.id, `⚔️ ${p.name} declara la guerra a ${to.name}. Empieza en 2 turnos.`, 'pact'); return { msg: 'Guerra declarada: empieza en 2 turnos' }; }
    evPair(g, p.id, to.id, `⚔️ ${p.name} rompe la paz con ${to.name}. La guerra empieza en 2 turnos.`, 'pact');
    return { msg: 'Paz rota: la guerra empieza en 2 turnos' };
  }
  return 'Acción de diplomacia desconocida';
}
/* ---------- comercio entre jugadores (v1.25) ---------- */
// Se puede comerciar con quien tengas paz o alianza. Quien propone deja lo que da «en depósito» (sale de su ciudad) hasta que el otro acepta, rechaza o caduca (5 turnos).
const TRADE_MAX_OUT = 3, TRADE_MAX_QTY = 60, TRADE_TTL = 5;
function tradeClean(o) { const r = {}; if (o && typeof o === 'object') for (const k of Object.keys(o)) { const n = Math.floor(+o[k]); if (S.MATS[k] && n > 0) r[k] = Math.min(TRADE_MAX_QTY, n); } return r; }
function tradeValue(mats) { let v = 0; for (const k in mats) { const m = S.MATS[k]; v += mats[k] * (S.MAT_VAL[k] || 1); } return v; }
function tradeHome(g, pid, prefer) { // ciudad donde recibe algo un jugador
  const mine = g.cities.filter(c => c.owner === pid);
  return mine.find(c => c.id === prefer) || mine.find(c => c.cap) || mine[0] || null;
}
function tradeRefund(g, t) { // devuelve lo depositado
  const c = tradeHome(g, t.from, t.fc);
  if (!c) return;
  for (const k in t.give) c.st.m[k] = (c.st.m[k] || 0) + t.give[k];
  if (t.item) c.st.it.push(t.item);
}
function doTrade(g, p, m) {
  g.trades = g.trades || []; g.merch = g.merch || []; g.dungeons = g.dungeons || [];
  const d = m.d;
  if (g.cfg.mode === 'uno') return 'En el reto de una unidad no hay comercio';
  if (d === 'cancel' || d === 'reject' || d === 'accept') {
    const t = g.trades.find(x => x.id === (m.id | 0));
    if (!t) return 'Esa oferta ya no existe';
    if (d === 'cancel') { if (t.from !== p.id) return 'No es tu oferta'; g.trades.splice(g.trades.indexOf(t), 1); tradeRefund(g, t); return { msg: 'Oferta retirada: te devolvemos lo depositado' }; }
    if (t.to !== p.id) return 'Esa oferta no es para ti';
    if (d === 'reject') { g.trades.splice(g.trades.indexOf(t), 1); tradeRefund(g, t); ev(g, `❌ ${p.name} rechaza tu oferta de comercio.`, [t.from], 'trade'); return { msg: 'Oferta rechazada' }; }
    return tradeAccept(g, p, t);
  }
  if (d !== 'offer') return 'Acción de comercio desconocida';
  const to = g.players[m.to | 0];
  if (!to || !to.alive || to === p) return 'Jugador no válido';
  if (!pactOf(g, p.id, to.id)) return 'Solo puedes comerciar con quien tengas paz o alianza';
  if (g.trades.filter(x => x.from === p.id).length >= TRADE_MAX_OUT) return 'Tienes demasiadas ofertas pendientes';
  const c = g.cities.find(x => x.id === (m.fc | 0) && x.owner === p.id);
  if (!c) return 'Elige una ciudad tuya de la que sale la mercancía';
  const give = tradeClean(m.give), want = tradeClean(m.want);
  const item = m.gi ? c.st.it.find(x => x.id === (m.gi | 0)) : null;
  if (m.gi && !item) return 'Ese objeto no está en el almacén de esa ciudad';
  if (!Object.keys(give).length && !item && !Object.keys(want).length) return 'La oferta está vacía';
  if (!canAfford(c.st.m, give)) return 'Esa ciudad no tiene todo lo que ofreces';
  spend(c.st.m, give);
  if (item) c.st.it.splice(c.st.it.indexOf(item), 1);
  g.trades.push({ id: g.nid++, from: p.id, to: to.id, fc: c.id, give, want, item: item || null, turn: g.turn });
  ev(g, `🛒 ${p.name} te ofrece un trato: ${tradeText(g.trades[g.trades.length - 1])}.`, [to.id], 'trade', 'prop');
  return { msg: 'Oferta enviada a ' + to.name };
}
function tradeText(t) {
  const side = (mats, item) => { const a = []; if (Object.keys(mats).length) a.push(fmtMats(mats)); if (item) a.push(S.itemName(item)); return a.length ? a.join(' + ') : 'nada'; };
  return `${side(t.give, t.item)} a cambio de ${side(t.want, null)}`;
}
function tradeAccept(g, p, t) {
  if (!g.players[t.from].alive) return 'Ese jugador ya no está en la partida';
  if (!pactOf(g, t.from, t.to)) return 'Ya no hay paz entre ustedes: no se puede comerciar';
  const src = g.cities.find(c => c.owner === p.id && canAfford(c.st.m, t.want));
  if (!src) return 'Ninguna de tus ciudades tiene todo lo que piden: ' + fmtMats(t.want);
  const dst = tradeHome(g, t.from, t.fc);
  if (!dst) return 'Ese jugador ya no tiene ciudades';
  const rcv = g.cities.find(c => c.owner === p.id && c.id === src.id) || src;
  g.trades.splice(g.trades.indexOf(t), 1);
  botNote(g, g.players[t.from], p.id, 'fv', 2); botNote(g, g.players[p.id], t.from, 'fv', 2);
  spend(src.st.m, t.want);
  for (const k in t.want) dst.st.m[k] = (dst.st.m[k] || 0) + t.want[k];
  for (const k in t.give) rcv.st.m[k] = (rcv.st.m[k] || 0) + t.give[k];
  if (t.item) rcv.st.it.push(t.item);
  ev(g, `🤝 Trato cerrado entre ${g.players[t.from].name} y ${p.name}: ${tradeText(t)}. Recibes la mercancía en ${rcv.name}.`, [t.from, p.id], 'trade');
  return { msg: 'Trato cerrado. Recibido en ' + rcv.name };
}
function tradeTick(g) { // caducidad y respuesta de bots / jugadores ausentes
  if (!g.trades || !g.trades.length) return;
  for (const t of g.trades.slice()) {
    if (!g.trades.includes(t)) continue;
    const a = g.players[t.from], b = g.players[t.to];
    if (g.turn - t.turn >= TRADE_TTL || !a.alive || !b.alive || !pactOf(g, t.from, t.to)) {
      g.trades.splice(g.trades.indexOf(t), 1); tradeRefund(g, t);
      if (a.alive) ev(g, `⌛ Tu oferta de comercio a ${b.name} caducó: te devolvemos lo depositado.`, [a.id], 'trade');
      continue;
    }
    if (!(b.bot || b.auto)) continue;
    const gv = tradeValue(t.give) + S.itemVal(t.item), wv = tradeValue(t.want);
    const fair = gv >= wv * 0.9 && (gv > 0 || wv === 0);
    const r = fair ? tradeAccept(g, b, t) : 'no';
    if (typeof r === 'string') { g.trades.splice(g.trades.indexOf(t), 1); tradeRefund(g, t); ev(g, `❌ ${b.name} rechaza tu oferta de comercio.`, [a.id], 'trade'); if (b.bot && !a.bot) botTalk(g, b, 'pact_no', { n: a.name }, true); }
    else if (b.bot && !a.bot) botTalk(g, b, 'pact_ok', { n: a.name }, true);
  }
}
function botDiplomacy(g) {
  if (g.cfg.mode === 'rey' || g.cfg.mode === 'historia' || g.cfg.mode === 'equipos' || g.cfg.mode === 'oleadas' || g.cfg.mode === 'laberinto' || g.cfg.mode === 'ciudadela' || g.cfg.mode === 'coliseo') return;
  for (const key of Object.keys(g.brk)) {
    if (g.brk[key] <= g.turn) {
      const [a, b] = key.split('-').map(Number);
      delete g.dip[key]; delete g.brk[key];
      evPair(g, a, b, `⚔️ Termina la paz entre ${g.players[a].name} y ${g.players[b].name}: ¡están en guerra!`, 'pact');
    }
  }
  for (const pr of g.props.slice()) {
    if (!g.props.includes(pr)) continue;
    if (g.turn - pr.turn >= 5 || !g.players[pr.from].alive || !g.players[pr.to].alive) { g.props.splice(g.props.indexOf(pr), 1); continue; }
    const to = g.players[pr.to];
    if (!(to.bot || to.auto)) continue;
    const pers = to.auto ? 'granjero' : (to.pers || 'equilibrado');
    const recent = (to.wr && to.wr[pr.from] !== undefined && g.turn - to.wr[pr.from] <= 6) || (to.bot && botMem(to, pr.from).gr >= 5);
    let ok;
    if (to.auto && pr.k !== 'paz') continue; // un humano ausente no firma alianzas: espera a que vuelva
    const pb = to.bot ? botCfg(g, to).pb : (S.PERS[pers] || S.PERS.equilibrado).b, mem = to.bot ? botMem(to, pr.from) : { gr: 0, fv: 0 };
    ok = !recent && mem.gr < 5 && rng(g) < Math.max(0.02, Math.min(0.97, (pr.k === 'paz' ? pb.paz : pb.ali) + 0.07 * mem.fv - 0.1 * mem.gr));
    if (to.ruler) ok = pr.k === 'paz' ? ((g.players[pr.from].rep || {})[to.ruler] || 0) > REP_HATE : ((g.players[pr.from].rep || {})[to.ruler] || 0) >= 6; // un rey solo se alía con quien tiene reputación (misiones)
    g.props.splice(g.props.indexOf(pr), 1);
    const asker = g.players[pr.from];
    if (ok) { applyPact(g, pr.from, pr.to, pr.k); if (to.bot && !asker.bot) botTalk(g, to, 'pact_ok', { n: asker.name }, true); }
    else { ev(g, `❌ ${to.name} rechaza tu propuesta de ${S.PACTS[pr.k].n.toLowerCase()}.`, [pr.from], 'dip'); if (to.bot && !asker.bot) botTalk(g, to, recent ? 'pact_no_recent' : 'pact_no', { n: asker.name }, true); }
  }
}

/* ---------- utilidades de estado ---------- */
function touch(g) { g._v = (g._v || 0) + 1; }
/* El índice de posiciones (idx) se rehacía entero tras cada cambio; en mundos grandes (miles de criaturas) eso era lo que más tardaba.
   Estas funciones cambian el estado y dejan el índice al día en el mismo paso, sin rehacerlo (v1.89). */
const ixOK = g => !!(g._ix && g._iv === g._v);
function touchKeep(g) { const ok = ixOK(g); g._v = (g._v || 0) + 1; if (ok) g._iv = g._v; } // cambio que no mueve ni crea ni quita nada (vida, estados)
function moveCreature(g, c, x, y) {
  const ok = ixOK(g), w = g.map.w;
  if (ok) { const o = c.y * w + c.x; if (g._ix.C.get(o) === c) g._ix.C.delete(o); }
  c.x = x; c.y = y; g._v = (g._v || 0) + 1;
  if (ok) { g._ix.C.set(y * w + x, c); g._iv = g._v; }
}
function idx(g) {
  if (g._ix && g._iv === g._v) return g._ix;
  const w = g.map.w;
  const U = new Map(), C = new Map(), T = new Map();
  for (const u of g.units) U.set(u.y * w + u.x, u);
  for (const c of g.creatures) C.set(c.y * w + c.x, c);
  for (const c of g.cities) T.set(c.y * w + c.x, c);
  g._ix = { U, C, T }; g._iv = g._v;
  return g._ix;
}
function terrAt(g, x, y) { return g.map.t.charAt(y * g.map.w + x); }
const mapH0 = g => g.map.h0 || g.map.h; // alto del mapa «de verdad» (sin la franja de mazmorras)
const mapArea = g => g.map.w * mapH0(g);
function inB(g, x, y) { return x >= 0 && y >= 0 && x < g.map.w && y < g.map.h; }
function ev(g, text, to, kind, nt) {
  g.events.push({ id: g.eid++, turn: g.turn, text, to: to || null, k: kind || '', nt: nt || undefined });
  if (g.events.length > 300) g.events.splice(0, g.events.length - 300);
  if (!to && CHRON_K.includes(kind)) { const ch = g.chron || (g.chron = []); ch.push({ id: g.eid - 1, turn: g.turn, text, k: kind }); if (ch.length > 400) ch.splice(0, ch.length - 400); } // crónica pública: dura mucho más que el registro
}
function vfx(g, x, y, k, tx, ty) { // efectos visuales de habilidades (esquiva, embestida, contraataque, provocar, regeneración): el cliente los dibuja en el mapa
  const a = g.vx || (g.vx = []); a.push({ id: (g.vxid = (g.vxid || 0) + 1), x, y, k, tx: tx === undefined ? x : tx, ty: ty === undefined ? y : ty });
  if (a.length > 40) a.splice(0, a.length - 40);
}
const CHRON_K = ['city', 'boss', 'story', 'season', 'pvp', 'sys'];
function recordHist(g) { // historial: puntos, unidades y ciudades de cada jugador al empezar cada turno
  const h = g.hist || (g.hist = []);
  h.push({ t: g.turn, p: g.players.map(p => p.alive ? [score(g, p), g.units.filter(u => u.o === p.id && !isAux(u)).length, g.cities.filter(c => c.owner === p.id).length] : null) });
  if (h.length > 500) g.hist = h.filter((e, i) => i >= 250 || i % 2 === 0); // al pasar de 500 turnos, se aclara la parte antigua
}
function histInfo(g, pid) { // series para el cliente: los 8 mejores jugadores (y tú) con un máximo de 70 puntos
  const h = g.hist || []; if (!h.length) return null;
  const last = h[h.length - 1].p, ids = g.players.map(p => p.id).filter(i => last[i]).sort((a, b) => last[b][0] - last[a][0]).slice(0, 8);
  if (pid !== undefined && last[pid] && !ids.includes(pid)) ids.push(pid);
  const stride = Math.max(1, Math.ceil(h.length / 70)), rows = [];
  h.forEach((e, i) => { if (i % stride === 0 || i === h.length - 1) rows.push([e.t].concat(ids.map(id => e.p[id] || null))); });
  return { ids, rows };
}
const invW = u => {
  let n = 0; for (const m in u.inv.m) n += u.inv.m[m];
  return n + u.inv.it.length * 2;
};
function putItem(u, it, dropped) { // un objeto vale más que cualquier material: si no cabe, se descarta lo más barato
  if (invW(u) + 2 > capOf(u)) { const d = freeUp(u, 2, 99); if (dropped) for (const k in d) dropped[k] = (dropped[k] || 0) + d[k]; }
  if (invW(u) + 2 > capOf(u)) return false;
  u.inv.it.push(it); return true;
}
const matVal = m => S.MAT_VAL[m] || 0;
// libera `need` espacios descartando los materiales de menor valor (solo los que valen menos que `maxVal`); devuelve lo descartado
function freeUp(u, need, maxVal) {
  const out = {};
  while (capOf(u) - invW(u) < need) {
    let w = null;
    for (const m in u.inv.m) if (u.inv.m[m] > 0 && matVal(m) < maxVal && (w === null || matVal(m) < matVal(w))) w = m;
    if (w === null) break;
    const n = Math.min(u.inv.m[w], need - (capOf(u) - invW(u)));
    u.inv.m[w] -= n; if (u.inv.m[w] <= 0) delete u.inv.m[w];
    out[w] = (out[w] || 0) + n;
  }
  return out;
}
// añade materiales por orden de valor (gemas, escamas, almas… primero); si no caben, descarta cuero/hueso (o lo más barato) de la mochila
// antes que perder lo valioso. Devuelve lo que no cupo; `dropped` (opcional) acumula lo descartado de la mochila para hacer sitio.
function addMats(u, mats, dropped) {
  const lost = {};
  const keys = Object.keys(mats).sort((x, y) => matVal(y) - matVal(x));
  for (const m of keys) {
    let want = mats[m]; if (want <= 0) continue;
    if (capOf(u) - invW(u) < want) {
      const d = freeUp(u, want, matVal(m));
      if (dropped) for (const k in d) dropped[k] = (dropped[k] || 0) + d[k];
    }
    const take = Math.max(0, Math.min(capOf(u) - invW(u), want));
    if (take) u.inv.m[m] = (u.inv.m[m] || 0) + take;
    if (want - take > 0) lost[m] = want - take;
  }
  return lost;
}
const fmtMats = m => Object.keys(m).filter(k => m[k] > 0).map(k => m[k] + ' ' + S.MATS[k].n.toLowerCase()).join(', ');
const canAfford = (store, cost) => { for (const m in cost) if ((store[m] || 0) < cost[m]) return false; return true; };
const spend = (store, cost) => { for (const m in cost) { store[m] -= cost[m]; if (store[m] <= 0) delete store[m]; } };

function newUnit(g, owner, x, y) {
  const used = new Set(g.units.filter(u => u.o === owner).map(u => u.name));
  let name = UNIT_NAMES.find(n => !used.has(n));
  if (!name) name = pick(g, UNIT_NAMES) + g.nid;
  const u = { id: g.nid++, o: owner, sx: used.size % 2 ? 'F' : 'M', name, x, y, lv: 1, xp: 0, hp: 50, pts: 1,
    sk: { dano: 0, salud: 0, movilidad: 0, medico: 0, doble: 0, defensa: 0, general: 0, alcance: 0, provocar: 0, embestida: 0, esquiva: 0, contra: 0, regen: 0 },
    eq: {}, inv: { m: {}, it: [] }, mp: 3, at: 1, hits: 0, moved: false, acted: false };
  g.units.push(u); touch(g);
  return u;
}

/* ---------- estadísticas efectivas ---------- */
function aura(g, u) {
  let a = 0;
  for (const v of g.units) {
    if (v === u || v.o !== u.o) continue;
    const d = cheb(u, v); if (d > 2) continue;
    const ga = (d === 1 ? 0.02 * v.sk.general + (v.cls ? (S.classMods(v).aura || 0) : 0) : 0.01 * v.sk.general); // General: completo pegado, mitad a 2 casillas
    if (ga > a) a = ga;
  }
  return a;
}
function heroAura(g, u) { // +10% daño y defensa cerca del protagonista propio (no a él mismo)
  if (u.hero || g.cfg.hero === 'no') return 0;
  const p = g.players[u.o], h = p && p.hero ? g.units.find(x => x.id === p.hero) : null;
  return h && h.hero && cheb(u, h) <= S.HERO.range ? S.HERO.aura : 0;
}
function wallBonus(g, u) {
  let b = 0;
  for (const c of g.cities) {
    if (c.owner !== u.o || !c.b) continue;
    const d = cheb(c, u);
    let w = 0;
    if (c.b.muralla && wallUp(g, c)) { if (d === 0) w = 5 * c.b.muralla; else if (d === 1) w = 3 * c.b.muralla; }
    if (c.b.iglesia && d <= 2) w += (d <= 1 ? 2 : 1) * c.b.iglesia * (S.CHURCH.def / 2); // aura sagrada: +2/nivel en la ciudad y pegado, +1/nivel a 2 casillas
    { const gd = guildOf(g, u.o); if (gd && d <= 2 && g.cities.some(x => x !== c && x.owner !== null && gd.m.includes(x.owner) && cheb(x, c) <= S.WORLD.guild.dist)) w = Math.max(w, S.WORLD.guild.def); } // territorio del gremio
    b = Math.max(b, w);
  }
  if (!u.cart && !u.sm && g.units.some(v => v.cart && v.o === u.o && !v.dg && cheb(u, v) <= 1)) b = Math.max(b, S.CART.aura); // la carreta: mini ciudad
  return b;
}
const holyOf = c => (c && c.b && c.b.iglesia) || 0;
function holyCost(c, cost) { // la iglesia abarata huesos y almas
  const L = holyOf(c); if (!L) return cost;
  const o = Object.assign({}, cost);
  for (const k of ['hueso', 'alma']) if (o[k]) o[k] = Math.max(1, Math.ceil(o[k] * (1 - S.CHURCH.disc * L)));
  return o;
}
const evMode = g => g.cfg.events || 'todo';
const wxNow = g => (evMode(g) !== 'calma' && g.wx && S.WEATHER[g.wx.k]) || null;
function eff(g, u) {
  if (u.gr) { // guarnición: 4 soldados; el daño depende de cuántos quedan y mejora junto a otras guarniciones
    const G = S.GAR, T = G.types[u.gt || 'esp'], m = garMembers(u), nb = garNear(g, u), mx = garMix(g, u), k = 1 + G.bonus * nb + G.mix * mx;
    return { maxHp: T.hp * G.n, def: Math.round(T.def * k * 10) / 10 + nb, dmg: Math.round(T.dmg * m * k), range: T.range, min: T.min, reach: T.reach, pierce: T.pierce, kind: T.kind, tier: 0, mov: T.mov, attacks: 1, aura: 0, ha: 0, fx: {}, mods: {} };
  }
  if (u.sg) { const D = S.SIEGE[u.sg.k]; return { maxHp: D.hp, def: D.def, dmg: D.dmg, range: D.range, min: D.min, reach: false, pierce: 0, kind: null, tier: 0, mov: D.mov, attacks: 1, aura: 0, ha: 0, fx: {}, mods: {} }; }
  if (u.col) return { maxHp: S.CIV.settler.hp, def: 0, dmg: 0, range: 1, min: 1, reach: false, pierce: 0, kind: null, tier: 0, mov: S.CIV.settler.mov, attacks: 0, aura: 0, ha: 0, fx: {}, mods: {} };
  if (u.bld) return { maxHp: S.BUILDER.hp, def: S.BUILDER.def, dmg: 0, range: 1, min: 1, reach: false, pierce: 0, kind: null, tier: 0, mov: S.BUILDER.mov, attacks: 0, aura: 0, ha: 0, fx: {}, mods: {} };
  if (u.cart) return { maxHp: S.CART.hp, def: S.CART.def, dmg: 0, range: 1, min: 1, reach: false, pierce: 0, kind: null, tier: 0, mov: S.CART.mov, attacks: 0, aura: 0, ha: 0, fx: {}, mods: {} };
  if (u.sm) { // invocación: estadísticas de la criatura según el nivel del invocador
    const d = S.CREATURES[u.sm.k], L = Math.max(1, Math.min(u.lv, d.max));
    const own = g.units.find(x => x.id === u.sm.by), cm = Object.assign({}, own && own.cls ? S.classMods(own) : {});
    { const ow = own && own.eq && own.eq.arma && own.eq.arma.k; if (ow === 'calavera' && own.cls === 'nigromante') cm.sumHp = (cm.sumHp || 0) + 0.20; if (ow === 'silbato' && own.cls === 'invocador') cm.sumDmg = (cm.sumDmg || 0) + 0.20; }
    return { maxHp: Math.round(d.hp * (1 + 0.18 * (L - 1)) * (1 + (cm.sumHp || 0))), def: Math.round((d.def + 1.2 * (L - 1)) * 10) / 10,
      dmg: Math.round(d.dmg * (1 + 0.12 * (L - 1)) * (1 + (cm.sumDmg || 0))), range: 1, min: 1, reach: false, pierce: 0, kind: null, tier: 0,
      mov: d.mov, attacks: 1, aura: 0, fx: {}, mods: {} };
  }
  if (u.bs) { // bestia del Rey Demonio: estadísticas de la criatura según su nivel + habilidades; sin equipo
    const d = S.CREATURES[u.bs], L = Math.max(1, u.lv), au = aura(g, u), ha = heroAura(g, u);
    const bsc = d.boss ? S.KING.boss : { hp: 1, dmg: 1 };
    return { maxHp: Math.round((d.hp * bsc.hp * (1 + 0.18 * (L - 1)) + 6 * u.sk.salud) * (1 + au)),
      def: Math.round((d.def + 1.2 * (L - 1) + 2 * u.sk.defensa + wallBonus(g, u)) * (1 + au) * (1 + ha) * 10) / 10,
      dmg: Math.round((d.dmg * bsc.dmg * (1 + 0.12 * (L - 1)) + 2 * u.sk.dano) * (1 + ha)), range: d.rng || 1, min: 1, reach: false, pierce: 0, kind: null, tier: 0,
      mov: Math.max(1, d.mov + u.sk.movilidad - (u.sl > 0 ? 2 : 0)), attacks: u.sk.doble ? 2 : 1, aura: au, ha, fx: {}, mods: {} };
  }
  const w = u.eq.arma || civWeapon(g, u);
  let dmgBase = 3, range = 1, min = 1, pierce = 0, movB = 0, single = false, reach = false, kind = null, tier = 0, quick = false, magic = false, multi = 0, healK = 0, necro = false, whistle = false;
  if (w) {
    const k = K[w.k];
    dmgBase = Math.round(k.base * S.WM[w.t]); range = k.range; min = k.min; pierce = k.pierce || 0; movB = k.mov || 0; single = !!k.single; reach = !!k.reach; quick = !!k.quick; magic = !!k.magic; multi = k.multi || 0; healK = k.heal || 0; necro = !!k.necro; whistle = !!k.whistle; kind = w.k; tier = w.t;
  }
  let def = 0, aDmg = 0, aDef = 0, aMov = 0, aPierce = 0;
  const fx = {};
  for (const slot of S.SLOTS) {
    const it = u.eq[slot];
    if (!it) continue;
    if (slot !== 'arma') def += K[it.k].def * S.AM[it.t];
    if (it.fx) for (const f of it.fx) {
      const A = S.AFFIX[f]; if (!A) continue;
      const v = A.v[Math.min(5, Math.max(1, it.r || 1)) - 1];
      if (f === 'afilado') aDmg += v; else if (f === 'dureza') aDef += v; else if (f === 'agil') aMov += v; else if (f === 'certero') aPierce += v;
      else fx[f] = (fx[f] || 0) + v;
    }
    if (it.gm) for (const gk of it.gm) { // gemas engastadas
      const gf = S.gemFx(gk, !!K[it.k].w); if (!gf) continue;
      if (gf.f === 'afilado') aDmg += gf.v; else if (gf.f === 'dureza') aDef += gf.v; else if (gf.f === 'agil') aMov += gf.v; else if (gf.f === 'certero') aPierce += gf.v;
      else fx[gf.f] = (fx[gf.f] || 0) + gf.v;
    }
  }
  const cm0 = (u.cls || u.vamp) ? S.classMods(u) : {};
  const set = S.armorSet(u.eq), sb = set ? set.b : {};
  const cm = Object.assign({}, cm0, { execute: (cm0.execute || 0) + (fx.ejecutor || 0), vsCre: (cm0.vsCre || 0) + (fx.bestias || 0) });
  def += 2 * u.sk.defensa + aDef + (cm.def || 0) + (sb.def || 0) + wallBonus(g, u) + civDef(g, u);
  for (const k of ['vida', 'veneno', 'regen', 'espinas', 'fuego', 'hielo']) if (cm[k] || sb[k]) fx[k] = (fx[k] || 0) + (cm[k] || 0) + (sb[k] || 0);
  const au = aura(g, u), ha = heroAura(g, u), wxd = wxNow(g);
  const wm = (wxd && range > 1) ? (magic ? 1 + wxd.mag : 1 - wxd.rng) : 1; // el clima afecta a las armas a distancia
  return {
    maxHp: Math.round((50 + 6 * u.sk.salud) * (1 + au) * (1 + (cm.hpPct || 0) + (sb.hpPct || 0) + (fx.vigor || 0) + civFxOf(g, u.o).hp + (civUq(g, u).hp || 0))) + (u.bn ? u.bn.hp : 0),
    def: Math.round(def * (1 + au) * (1 + ha) * (u.dw > 0 ? 0.75 : 1) * 10) / 10,
    dmg: Math.round(Math.round((dmgBase + 2 * u.sk.dano + aDmg) * (1 + (cm.dmgPct || 0) + (magic ? (cm.magic || 0) : 0) + (necro ? (cm.calav || 0) : 0) + (whistle ? (cm.silb || 0) : 0)) * (1 + ha) * (1 + (civFxOf(g, u.o).dm || 0) + (civUq(g, u).dm || 0))) * wm * (u.pn > 0 ? 0.8 : 1)) + (u.bn ? u.bn.dmg : 0),
    range: range > 1 ? Math.max(min, range + (cm.range || 0) + (u.sk.alcance || 0) + (necro && cm.calav ? 1 : 0) - (wxd ? wxd.rngR : 0)) : range, min, reach, pierce: Math.min(0.9, pierce + aPierce + (cm.certero || 0)), kind, tier,
    mov: Math.max(1, 3 + u.sk.movilidad + movB + aMov + (cm.mov || 0) + (civFxOf(g, u.o).mv || 0) + (civUq(g, u).mv || 0) - (u.sl > 0 ? 2 : 0) - (wxd ? wxd.mov : 0)),
    attacks: multi || (1 + ((u.sk.doble && !single) ? 1 : 0) + (quick ? 1 : 0)),
    heal: healK ? Math.round(Math.round(healK * S.WM[tier]) + 3 * (u.sk.medico + (cm.medico || 0))) * (1 + (cm.heal || 0)) * (1 + ha) | 0 : 0,
    aura: au, ha, fx, mods: cm,
  };
}
function cstats(c, g) {
  const d = S.CREATURES[c.t], L = c.lv;
  const el = c.el ? 1 : 0, win = (g && g.turn > 0 && S.seasonIdx(g.turn) === 3) ? 1 : 0, nt = d.agg > 0 && !c.dg && nightOn(g) ? 1 : 0;
  const solo = d.boss && g && g.cfg && g.cfg.mode === 'uno'; // reto de una unidad: jefes más débiles (60% de vida, 80% de daño)
  return { mhp: Math.round(d.hp * (1 + 0.18 * (L - 1)) * (el ? 1.5 : 1) * (solo ? 0.6 : 1) * (c.wb ? S.WORLD.wb.hpMul : 1) * (c.hm || 1)),
    dmg: Math.round(d.dmg * (1 + 0.12 * (L - 1)) * (el ? 1.25 : 1) * (solo ? 0.8 : 1) * (win && d.agg > 0 ? 1.15 : 1) * (nt ? S.DN.dmg : 1) * (1 + 0.25 * (c.ph || 0)) * (c.wb ? S.WORLD.wb.dmgMul : 1) * (c.hm || 1) * (g && c.bt === g.turn ? c.bm : 1) * (1 + 0.1 * Math.min(5, c.ft || 0))),
    def: d.def + 1.2 * (L - 1) + (el ? 2 : 0) + (nt ? S.DN.def : 0), rng: d.rng || 1, min: 1, mov: Math.max(1, d.mov + (c.ph ? 1 : 0) + (nt ? S.DN.mov : 0) - (c.sl > 0 ? 2 : 0)), agg: d.agg + ((win && d.agg > 0) ? 1 : 0) + (nt ? 1 : 0) };
}
function terrDef(g, x, y) {
  const c = idx(g).T.get(y * g.map.w + x);
  return (S.TERR[terrAt(g, x, y)].def || 0) + (c ? 6 : 0);
}
function skDodge(g, u) { const p = 0.05 * ((u.sk && u.sk.esquiva) || 0); return p > 0 && rng(g) < p; } // habilidad Esquiva
function skCounterDmg(u) { return 0.5 + 0.2 * (((u.sk && u.sk.contra) || 1) - 1); } // Contraataque: 50% / 70%
function calcDamage(raw, def, pierce) {
  const d = Math.max(0, def * (1 - (pierce || 0)));
  return Math.max(1, Math.round(raw * (1 - d / (d + 60))));
}
const xpNeed = lv => 10 + 8 * (lv - 1);
function gainXp(g, u, n, noShare) {
  if (u.sm || u.cart || u.bld || u.sg || u.gr) return;
  /* v1.82: en la Ciudadela, los bots reparten el 30 % de la experiencia con sus unidades de menor nivel a ≤4 casillas (así las débiles también suben) */
  if (!noShare && n >= 4 && g.cfg && g.cfg.mode === 'ciudadela' && g.players[u.o] && g.players[u.o].bot) {
    const sh = Math.max(1, Math.round(n * 0.5));
    for (const v of g.units) if (v !== u && v.o === u.o && !v.dg && !isAux(v) && v.lv < u.lv && cheb(v, u) <= 4 && (v.dg || 0) === (u.dg || 0)) gainXp(g, v, sh, true);
  }
  if (u.hero) n = Math.round(n * S.HERO.xp);
  { const er = eff(g, u).fx.erudito; if (er) n = Math.round(n * (1 + er)); }
  u.xp += n;
  while (u.lv < MAX_LEVEL && u.xp >= xpNeed(u.lv)) {
    u.xp -= xpNeed(u.lv); u.lv++; u.pts++;
    if (g.cfg.mode === 'civ' && u.lv % S.CIV.rank.every === 0 && u.lv <= S.CIV.rank.pick.from) ev(g, `🎖️ ${u.name} asciende a ${S.CIV.rank.names[u.lv / S.CIV.rank.every - 1]} (rango ${u.lv / S.CIV.rank.every}/16): +${S.CIV.rank.dm * 100}% de daño y +${S.CIV.rank.hp * 100}% de vida.`, [u.o], 'lvl');
    else if (g.cfg.mode === 'civ' && u.lv > S.CIV.rank.pick.from) ev(g, `🎖️ ${u.name} llega al nivel ${u.lv}: elige una mejora de rango (más daño, más vida o más movimiento).`, [u.o], 'lvl');
    else ev(g, `⭐ ${u.name} sube a nivel ${u.lv}. Tiene puntos por gastar.`, [u.o], 'lvl');
  }
  if (u.lv >= MAX_LEVEL) u.xp = 0;
}

/* ---------- generación del mundo ---------- */

/* ---------- mundo vivo: mapas importados de Azgaar (v2.3.0) ---------- */
const WORLD_CACHE = {};
function loadWorld(name) {
  if (!name || name === 'azar') return null;
  if (WORLD_CACHE[name] !== undefined) return WORLD_CACHE[name];
  let d = null;
  try { if (typeof require === 'function' && /^[a-z0-9_-]+$/i.test(name)) { const fs = require('fs'), path = require('path'); d = JSON.parse(fs.readFileSync(path.join(__dirname, 'world', name + '.json'), 'utf8')); } } catch (e) { d = null; }
  return WORLD_CACHE[name] = d;
}
const worldMapOn = g => !!(g.cfg && g.cfg.mode === 'mundo' && g.cfg.worldMap && g.cfg.worldMap !== 'azar' && loadWorld(g.cfg.worldMap));
function genWorld(g) {
  const WD = loadWorld(g.cfg.worldMap), w = WD.w, h = WD.h, t = S.rleDec(WD.t).split('');
  const carve = (x0, y0, x1, y1, trail) => { // los caminos despejan bosques y colinas (las montañas altas siguen cerradas)
    let dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, err = dx - dy;
    for (let n = 0; n < 4000; n++) {
      const k = y0 * w + x0; if (k >= 0 && k < t.length && (t[k] === 'f' || (!trail && t[k] === 'h'))) t[k] = 'g';
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err; if (e2 > -dy) { err -= dy; x0 += sx; } if (e2 < dx) { err += dx; y0 += sy; }
    }
  };
  for (const r of WD.routes) for (let i = 1; i < r.pts.length; i++) carve(r.pts[i - 1][0], r.pts[i - 1][1], r.pts[i][0], r.pts[i][1], !r.g);
  g.map = { w, h, t: null };
  g.cities = []; g.worldName = WD.name;
  g.states = WD.states.map(s => ({ i: s.i, n: s.n, full: s.full, form: s.form, color: s.color, pid: null, cap: null }));
  const stP = {};
  for (const s of g.states) {
    const p = addPlayer(g, s.n, true, null, true); if (!p) continue;
    p.ruler = s.i; p.color = s.color || p.color; p.pers = 'equilibrado'; p.act = true; p.title = s.full; s.pid = p.id; stP[s.i] = p.id;
  }
  const want = Math.max(60, Math.min(600, parseInt(g.cfg.worldCities, 10) || 340)), chosen = [];
  for (const b of WD.burgs.slice().sort((a, b) => (b.c - a.c) || (b.p - a.p))) { // todas las capitales y las ciudades más pobladas, separadas entre sí
    if (!stP[b.s]) continue;
    if (!b.c && (chosen.length >= want || chosen.some(c => cheb(c, b) < 5))) continue;
    chosen.push(b);
  }
  for (const b of chosen) {
    const pop = b.p, stash = { cuero: ri(g, 2, 8), hueso: ri(g, 1, 6) }; if (pop > 3) stash.hierro = ri(g, 1, 6); if (pop > 10) stash.acero = ri(g, 1, 4);
    const c = { id: g.nid++, x: b.x, y: b.y, owner: stP[b.s], name: b.n, cap: !!b.c, st: { m: stash, it: [] }, crafts: 0, bp: pop, ws: b.s, bi: b.i };
    const bl = {}; if (b.w || pop > 12) bl.muralla = pop > 25 || b.c ? 2 : 1; if (b.ci) bl.atalaya = 1; if (Object.keys(bl).length) c.b = bl;
    g.cities.push(c);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const k = (c.y + dy) * w + c.x + dx; if (!dx && !dy) t[k] = 'g'; else if (t[k] === 'w' || t[k] === 'm') t[k] = 'g'; }
    if (b.c) { const s = g.states.find(x => x.i === b.s); if (s) s.cap = c.id; }
  }
  { // la tierra inalcanzable desde las capitales vuelve a ser agua; las ciudades aisladas desaparecen
    const seen = new Uint8Array(w * h), q = [];
    for (const c of g.cities) if (c.cap) { const k = c.y * w + c.x; if (!seen[k]) { seen[k] = 1; q.push(k); } }
    for (let i = 0; i < q.length; i++) { const x = q[i] % w, y = (q[i] / w) | 0; for (const [dx, dy] of S.DIRS) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const k = Y * w + X; if (!seen[k] && 'gfhd'.includes(t[k])) { seen[k] = 1; q.push(k); } } }
    for (let k = 0; k < w * h; k++) if (!seen[k] && 'gfhd'.includes(t[k])) t[k] = 'w';
    g.cities = g.cities.filter(c => seen[c.y * w + c.x]);
  }
  g.map.t = t.join('');
  { // peligro por distancia a la ciudad más cercana: 0 seguro, 1 medio, 2 salvaje
    const D = new Uint16Array(w * h).fill(9999), q = [];
    for (const c of g.cities) { const k = c.y * w + c.x; D[k] = 0; q.push(k); }
    for (let i = 0; i < q.length; i++) { const k = q[i], x = k % w, y = (k / w) | 0, d = D[k] + 1; if (d > 30) continue; for (const [dx, dy] of S.DIRS) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const j = Y * w + X; if (D[j] > d) { D[j] = d; q.push(j); } } }
    const dz = new Array(w * h); for (let k = 0; k < w * h; k++) dz[k] = D[k] <= 9 ? '0' : D[k] <= 20 ? '1' : '2';
    g.map.dz = dz.join(''); g.map.st = WD.st;
  }
  provInit(g);
  addDungeonBand(g);
  g.starts = [];
  const WP = ['espada', 'espada', 'lanza', 'hacha'];
  for (const c of g.cities) { // guarniciones: soldados según la población
    const pop = c.bp, n = c.cap ? 8 : pop < 2.5 ? 1 : pop < 6 ? 2 : pop < 14 ? 3 : 4, lv = Math.max(1, Math.min(12, 1 + Math.floor(pop / 3))) + (c.cap ? 3 : 0), armT = c.cap || pop >= 14 ? 3 : pop >= 5 ? 2 : 0;
    const us = placeUnitsAround(g, c, c.owner, n, lv, armT);
    us.forEach((u, i) => {
      u.gar = c.id; u.role = ROLES[i % 3];
      u.eq.arma = { id: g.nid++, k: u.role === 'arquero' ? 'arco' : u.role === 'tanque' ? 'hacha' : pick(g, WP), t: armT || 1 };
      while (u.pts > 0) { const tab = botPickSkill(u); if (!tab) break; applySkill(u, wpick(g, tab)); }
      u.hp = eff(g, u).maxHp;
    });
  }
  for (const a of g.players) for (const b of g.players) if (a.ruler && b.ruler && a.id < b.id) g.dip[pkey(a.id, b.id)] = 'paz';
  g.mis = { offers: [], act: [] }; for (let i = 0; i < 40; i++) misTick(g); // tablones con encargos desde el primer día
  touch(g);
}
/* ---------- misiones de los reinos (v2.4.0) ---------- */
const MIS = { max: 3, perCity: 2, exp: 45, cap: 600 };
const misTier = (g, c) => Math.min(3, 1 + ((c.bp || 0) >= 15 ? 1 : 0) + (g.turn >= 200 ? 1 : 0));
const misOn = g => !!(g.map && g.map.dz && g.mis);
function misReward(g, t, tier) {
  const f = t === 'bandidos' ? 1.5 : t === 'entrega' ? 0.8 : 1;
  const mats = tier === 1 ? { hierro: 3, cuero: 4 } : tier === 2 ? { acero: 2, hierro: 4 } : { acero: 4, alma: 1 };
  for (const k in mats) mats[k] = Math.max(1, Math.round(mats[k] * f));
  return { xp: Math.round((20 + 15 * tier) * f), mats, rep: tier + (t === 'bandidos' ? 1 : 0) - (tier === 3 ? 1 : 0) };
}
function misText(g, m) {
  const c = g.cities.find(x => x.id === m.city), cn = c ? c.name : '?';
  if (m.t === 'caza') return `Elimina ${m.n} criaturas agresivas a menos de ${m.r} casillas de ${cn}` + (m.act ? ` (${m.prog || 0}/${m.n})` : '');
  if (m.t === 'bandidos') { const left = (m.ids || []).filter(id => g.creatures.some(x => x.id === id)).length; return `Acaba con el campamento de bandidos cerca de ${cn}` + (m.act ? ` (quedan ${left}, hacia (${m.tx}, ${m.ty}))` : ''); }
  if (m.t === 'entrega') { const d = g.cities.find(x => x.id === m.to); return `Lleva un mensaje de ${cn} a ${d ? d.name : '?'} (${d ? d.x + ', ' + d.y : ''})`; }
  if (m.t === 'explorar') return `Explora «${m.mn}» en (${m.mx}, ${m.my}) y vuelve a informar`;
  return m.t;
}
function misGen(g, c) {
  const tier = misTier(g, c), st = c.ws, w = [['caza', 3], ['bandidos', 2], ['entrega', 2], ['explorar', 1]];
  const t = wpick(g, w), base = { id: g.nid++, city: c.id, st, t, tier, exp: g.turn + MIS.exp };
  if (t === 'caza') { base.n = 3 + 2 * tier; base.r = 14; }
  else if (t === 'entrega') {
    const dest = g.cities.filter(x => x.owner === c.owner && x.id !== c.id && cheb(x, c) >= 12 && cheb(x, c) <= 45);
    if (!dest.length) return null; const d = pick(g, dest); base.to = d.id; base.dist = cheb(d, c);
  } else if (t === 'explorar') {
    const WD = loadWorld(g.cfg.worldMap), ms = ((WD && WD.markers) || []).filter(m => cheb(m, c) >= 15 && cheb(m, c) <= 70);
    if (!ms.length) return null; const m = pick(g, ms); base.mx = m.x; base.my = m.y; base.mn = m.n || m.t; base.dist = cheb(m, c);
  }
  base.rw = misReward(g, t, tier);
  return base;
}
// ---- Provincias, gobernadores e imperios (v2.6.0) ----
const GOV = { every: 3, max: 6, empBonus: 1, minEmp: 3 };
function provInit(g) {
  const WD = loadWorld(g.cfg.worldMap); if (!WD || !WD.pv) return;
  const pvs = WD._pvd || (WD._pvd = S.rleDec(WD.pv)), w = g.map.w; g.map.pv = WD.pv; g.provs = [];
  for (const c of g.cities) { const k = c.y * w + c.x, ch = pvs.charCodeAt(k); c.pv = ch >= 0x100 ? ch - 0x100 : 0; }
  for (const P of WD.provinces) {
    const cs = g.cities.filter(c => c.pv === P.i && c.bp !== undefined); if (!cs.length) continue;
    const seat = cs.find(c => c.bi === P.b) || cs.slice().sort((a, b) => (b.bp || 0) - (a.bp || 0))[0];
    g.provs.push({ i: P.i, s: P.s, n: P.n, seat: seat.id, gv: null });
  }
}
const provCities = (g, P) => g.cities.filter(c => c.pv === P.i);
function govTick(g) {
  if (!g.provs) return;
  for (const P of g.provs) {
    const seat = g.cities.find(c => c.id === P.seat); if (!seat) { P.gv = null; continue; }
    const o = seat.owner !== null && g.players[seat.owner] && !g.players[seat.owner].ruler ? seat.owner : null;
    if (o !== P.gv) {
      if (P.gv !== null) ev(g, `👑 Dejas de gobernar la provincia ${P.n}.`, [P.gv], 'sys');
      if (o !== null) ev(g, `👑 ¡Ahora gobiernas la provincia ${P.n}! Cobrarás tributo de sus ciudades cada ${GOV.every} turnos.`, [o], 'loot', true);
      P.gv = o;
    }
    if (o === null || g.turn % GOV.every) continue;
    const gd = guildOf(g, o), n = provCities(g, P).length, mat = ['cuero', 'hueso', 'hierro'][(g.turn / GOV.every | 0) % 3];
    const amt = Math.min(GOV.max, n) + (gd && gd.emp ? GOV.empBonus : 0);
    seat.st.m[mat] = (seat.st.m[mat] || 0) + amt;
  }
  for (const gd of g.guilds || []) if (gd.emp && govCount(g, gd) < GOV.minEmp - 1) { ev(g, `🏛️ El imperio ${gd.emp} se desmorona: ya gobierna muy pocas provincias.`, gd.m.slice(), 'dip', true); delete gd.emp; }
}
const govCount = (g, gd) => (g.provs || []).filter(P => P.gv !== null && gd.m.includes(P.gv)).length;
function misRefund(g, m) { // el pago depositado vuelve a la ciudad que publicó el encargo
  if (m.by === undefined || !m.esc) return;
  const c = g.cities.find(x => x.id === m.city && x.owner === m.by) || g.cities.find(x => x.owner === m.by);
  if (c) { for (const k in m.esc) c.st.m[k] = (c.st.m[k] || 0) + m.esc[k]; ev(g, `📜 Tu encargo en ${c.name} terminó sin cumplirse: te devuelven ${fmtMats(m.esc)}.`, [m.by], 'sys'); }
  m.esc = null;
}
function misTick(g) {
  if (!misOn(g)) return;
  const M = g.mis;
  for (const o of M.offers) if (o.exp <= g.turn) misRefund(g, o);
  M.offers = M.offers.filter(o => o.exp > g.turn);
  const towns = g.cities.filter(c => c.owner !== null && g.players[c.owner] && g.players[c.owner].ruler);
  for (let i = 0; i < 14 && M.offers.length < Math.min(MIS.cap, towns.length) && towns.length; i++) {
    const without = towns.filter(t => !M.offers.some(o => o.city === t.id)), c = pick(g, without.length ? without : towns); if (M.offers.filter(o => o.city === c.id).length >= MIS.perCity) continue; // primero las ciudades sin encargos
    const o = misGen(g, c); if (o) M.offers.push(o);
  }
  for (const m of M.act.slice()) {
    const p = g.players[m.o]; if (!p) { M.act.splice(M.act.indexOf(m), 1); misRefund(g, m); continue; }
    let done = false;
    const mine = g.units.filter(u => u.o === m.o && !isAux(u) && !u.dg);
    const near = (x, y) => mine.find(u => cheb(u, { x, y }) <= 1);
    if (m.t === 'bandidos') done = m.ids.every(id => !g.creatures.some(c => c.id === id));
    else if (m.t === 'entrega') { const d = g.cities.find(x => x.id === m.to); done = !d || !!near(d.x, d.y); }
    else if (m.t === 'explorar') done = !!near(m.mx, m.my);
    else if (m.t === 'caza') done = (m.prog || 0) >= m.n;
    if (done) { misDone(g, p, m); continue; }
    if (g.turn > m.dl) { M.act.splice(M.act.indexOf(m), 1); ev(g, `📜 Misión caducada: ${misText(g, m)}.`, [m.o], 'sys'); misRefund(g, m); }
  }
}
function misDone(g, p, m) {
  g.mis.act.splice(g.mis.act.indexOf(m), 1);
  const mine = g.units.filter(u => u.o === p.id && !isAux(u)); if (!mine.length) return;
  const tx = m.t === 'entrega' ? (g.cities.find(x => x.id === m.to) || {}).x : m.mx !== undefined ? m.mx : m.tx, ty = m.t === 'entrega' ? (g.cities.find(x => x.id === m.to) || {}).y : m.my !== undefined ? m.my : m.ty;
  const u = tx === undefined ? mine[0] : mine.slice().sort((a, b) => cheb(a, { x: tx, y: ty }) - cheb(b, { x: tx, y: ty }))[0];
  gainXp(g, u, m.rw.xp); giveLoot(g, u, Object.assign({}, m.rw.mats));
  if (m.by !== undefined) { // encargo de un jugador: el pago sale de su depósito, sin reputación
    m.esc = null; const bp = g.players[m.by];
    ev(g, `📜 ¡Misión cumplida! ${misText(g, m)}. ${u.name}: +${m.rw.xp} de experiencia y ${fmtMats(m.rw.mats)} de parte de ${bp ? bp.name : 'un gobernador'}.`, [p.id], 'loot');
    ev(g, `📜 ${p.name} cumplió tu encargo: ${misText(g, m)}.`, [m.by], 'sys'); touch(g); return;
  }
  p.rep = p.rep || {}; p.rep[m.st] = Math.min(20, (p.rep[m.st] || 0) + m.rw.rep);
  const s = g.states.find(x => x.i === m.st);
  ev(g, `📜 ¡Misión cumplida! ${misText(g, m)}. ${u.name}: +${m.rw.xp} de experiencia y ${fmtMats(m.rw.mats)}. Reputación con ${s ? s.n : 'el reino'}: ${p.rep[m.st]}.`, [p.id], 'loot');
  touch(g);
}
function misKill(g, u, c) { // una criatura agresiva cae cerca de la ciudad de una misión de caza
  if (!misOn(g) || !(S.CREATURES[c.t].agg > 0)) return;
  for (const m of g.mis.act) if (m.o === u.o && m.t === 'caza' && (m.prog || 0) < m.n) { const ci = g.cities.find(x => x.id === m.city); if (ci && cheb(ci, c) <= m.r) m.prog = (m.prog || 0) + 1; }
}
function misCmd(g, p, m) {
  if (!misOn(g)) return { err: 'Las misiones solo existen en el mundo vivo' };
  const M = g.mis;
  if (m.op === 'drop') { const a = M.act.find(x => x.id === (m.id | 0) && x.o === p.id); if (!a) return { err: 'No tienes esa misión' }; M.act.splice(M.act.indexOf(a), 1); misRefund(g, a); return { msg: 'Misión abandonada' }; }
  if (m.op === 'cancel') { const o = M.offers.find(x => x.id === (m.id | 0) && x.by === p.id); if (!o) return { err: 'No tienes ese encargo publicado (o ya lo aceptaron)' }; M.offers.splice(M.offers.indexOf(o), 1); misRefund(g, o); return { msg: 'Encargo retirado: el pago vuelve a tu ciudad' }; }
  if (m.op === 'post') {
    const c = g.cities.find(x => x.id === (m.c | 0) && x.owner === p.id); if (!c) return { err: 'Solo puedes publicar encargos en una ciudad tuya' };
    if (M.offers.filter(x => x.by === p.id).length + M.act.filter(x => x.by === p.id).length >= 3) return { err: 'Ya tienes 3 encargos publicados' };
    const t = m.ty || m.t; if (t !== 'caza' && t !== 'entrega') return { err: 'Solo puedes encargar caza o entregas' };
    const pay = {}; let tot = 0; for (const k of Object.keys(m.mats || {})) { const n = Math.floor(+m.mats[k]); if (S.MATS[k] && n > 0) { pay[k] = Math.min(60, n); tot += pay[k]; } }
    if (!tot) return { err: 'Indica qué pagas como recompensa' };
    if (!canAfford(c.st.m, pay)) return { err: `En ${c.name} no hay materiales suficientes para pagar` };
    const o = { id: g.nid++, city: c.id, st: c.ws || 0, t, tier: 1, exp: g.turn + MIS.exp, by: p.id, rw: { xp: Math.min(60, 10 + 3 * tot), mats: pay, rep: 0 } };
    if (t === 'caza') { o.n = Math.max(1, Math.min(15, Math.floor(+m.n) || 3)); o.r = 14; }
    else { const d = g.cities.find(x => x.id === (m.to | 0) && x.owner === p.id && x.id !== c.id); if (!d || cheb(d, c) < 6) return { err: 'Elige otra ciudad tuya, al menos a 6 casillas, como destino' }; o.to = d.id; o.dist = cheb(d, c); }
    for (const k in pay) c.st.m[k] -= pay[k]; o.esc = Object.assign({}, pay);
    M.offers.push(o); touch(g); return { msg: `Encargo publicado en ${c.name}: ${misText(g, o)}` };
  }
  if (m.op !== 'acc') return { err: 'Orden de misión desconocida' };
  const o = M.offers.find(x => x.id === (m.id | 0)); if (!o) return { err: 'Esa misión ya no está en el tablón' };
  if (M.act.filter(x => x.o === p.id).length >= MIS.max) return { err: `Ya tienes ${MIS.max} misiones activas` };
  const c = g.cities.find(x => x.id === o.city); if (!c) return { err: 'Esa ciudad ya no existe' };
  if (o.by === p.id) return { err: 'No puedes aceptar tu propio encargo' };
  if (o.by !== undefined && c.owner !== o.by) { M.offers.splice(M.offers.indexOf(o), 1); misRefund(g, o); return { err: 'Esa ciudad cambió de dueño: el encargo se canceló' }; }
  if (!g.units.some(u => u.o === p.id && !isAux(u) && cheb(u, c) <= 2)) return { err: `Una de tus unidades debe estar junto a ${c.name} para aceptar` };
  const a = Object.assign({}, o, { o: p.id, act: 1, at: g.turn, prog: 0 });
  a.dl = g.turn + (o.t === 'caza' ? 60 : o.t === 'bandidos' ? 50 : Math.ceil((o.dist || 20) * 0.8) + 14);
  if (o.t === 'bandidos') {
    let pos = null; const ix = idx(g), w = g.map.w;
    for (let t = 0; t < 80 && !pos; t++) {
      const ang = rng(g) * Math.PI * 2, r = 8 + Math.floor(rng(g) * 7), x = Math.round(c.x + Math.cos(ang) * r), y = Math.round(c.y + Math.sin(ang) * r);
      if (!inB(g, x, y) || !'gfhd'.includes(terrAt(g, x, y)) || ix.U.has(y * w + x) || ix.C.has(y * w + x) || ix.T.has(y * w + x)) continue; pos = { x, y };
    }
    if (!pos) return { err: 'No se encuentra el campamento: prueba otra misión' };
    a.ids = []; a.tx = pos.x; a.ty = pos.y;
    const lv = Math.min(9, 2 + 3 * o.tier), spots = [[0, 0], [1, 0], [-1, 0], [0, 1]];
    for (const [dx, dy] of spots) { const x = pos.x + dx, y = pos.y + dy; if (!inB(g, x, y) || !'gfhd'.includes(terrAt(g, x, y)) || idx(g).C.has(y * w + x) || idx(g).U.has(y * w + x)) continue; a.ids.push(spawnCreature(g, 'bandido', x, y, lv).id); }
    if (!a.ids.length) return { err: 'No hay sitio para el campamento: prueba otra misión' };
  }
  M.offers.splice(M.offers.indexOf(o), 1); M.act.push(a); touch(g);
  return { msg: 'Misión aceptada: ' + misText(g, a) };
}
function misInfo(g, pid) {
  if (!misOn(g)) return null;
  const p = g.players[pid], mine = g.units.filter(u => u.o === pid && !isAux(u));
  const nearC = g.cities.filter(c => mine.some(u => cheb(u, c) <= 2));
  const st = id => { const s = g.states.find(x => x.i === id); return s ? s.n : ''; };
  const fmt = m => ({ id: m.id, t: m.t, tier: m.tier, city: m.city, cn: (g.cities.find(x => x.id === m.city) || {}).name, sn: st(m.st), txt: misText(g, m), rw: m.rw, by: m.by !== undefined ? (g.players[m.by] || {}).name : undefined, mine: m.by === pid ? 1 : undefined, left: (m.act ? m.dl : m.exp) - g.turn, tx: m.t === 'entrega' ? (g.cities.find(x => x.id === m.to) || {}).x : m.mx !== undefined ? m.mx : m.tx, ty: m.t === 'entrega' ? (g.cities.find(x => x.id === m.to) || {}).y : m.my !== undefined ? m.my : m.ty });
  return { pub: g.mis.offers.filter(o => o.by === pid).map(fmt).concat(g.mis.act.filter(m => m.by === pid).map(m => Object.assign(fmt(m), { taken: (g.players[m.o] || {}).name }))), act: g.mis.act.filter(m => m.o === pid).map(fmt), board: g.mis.offers.filter(o => nearC.some(c => c.id === o.city)).map(fmt), rep: Object.keys((p && p.rep) || {}).map(k => ({ st: +k, n: st(+k), v: p.rep[k] })), max: MIS.max };
}
function rulerTurn(g, p) { // los reyes bot solo defienden: sus guarniciones atacan lo que se acerca a sus ciudades y luego vuelven a casa
  const mine = g.units.filter(u => u.o === p.id && !isAux(u)); if (!mine.length) return;
  const cities = g.cities.filter(c => c.owner === p.id); if (!cities.length) return;
  const thr = []; p._ok = new Set();
  const near = o => { for (const c of cities) if (cheb(c, o) <= 6) return true; return false; };
  for (const c of g.creatures) if (!c.dg && (S.CREATURES[c.t].agg > 0 || c.prov) && near(c)) { thr.push(c); p._ok.add(c.id); } // solo reaccionan a lo agresivo; no persiguen ciervos
  for (const o of g.units) if (o.o !== p.id && !o.dg && !g.players[o.o].ruler && hostileTo(g, p.id, o.o) && near(o)) { thr.push(o); p._ok.add('u' + o.id); }
  for (const u of mine) {
    if (!g.units.includes(u)) continue;
    if (thr.length && thr.some(x => cheb(x, u) <= 7)) { try { botUnit(g, p, u, null, true); } catch (err) { console.error('ruler unit error', err); } continue; }
    let hd = 1e9, home = null; for (const c of cities) { const d = cheb(c, u); if (d < hd) { hd = d; home = c; } }
    if (home && hd > 2) headTo(g, u, home.x, home.y);
  }
}

function genMap(g) {
  const n = g.players.length, cf = g.cfg;
  const biome = cf.biome || 'azar', base = biome === 'desierto' ? 'd' : 'g';
  const auto = Math.max(28, Math.min(52, 22 + n * 3));
  const mul = ({ pequeno: 0.72, normal: 1, grande: 1.35, enorme: 1.75 })[cf.mapSize] || 1;
  const bigCiv = cf.mode === 'civ' && n > 10; // muchas civilizaciones: mapa más grande y capitales repartidas en cuadrícula
  const size = cf.mode === 'mundo' ? ({ grande: 120, enorme: 160, gigante: 220 })[cf.worldSize] || 160 : bigCiv ? Math.min(200, Math.round(Math.sqrt(n) * 20 * mul)) : Math.max(Math.max(22, Math.ceil(n * 3.6)), Math.min(80, Math.round(auto * mul)));
  g.ratio = Math.max(0.5, Math.min(3.5, (size * size) / (auto * auto)));
  const w = size, h = size;
  const sA = (rng(g) * 1e6) | 0, sB = (rng(g) * 1e6) | 0;
  const t = new Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const nx = x / (w - 1) * 2 - 1, ny = y / (h - 1) * 2 - 1;
    const d = Math.max(Math.abs(nx), Math.abs(ny));
    const hh = fbm(x / 8, y / 8, sA) - Math.pow(d, 5) * 0.4;
    const m = fbm(x / 6, y / 6, sB);
    const land = biome === 'bosque' ? (m > 0.25 ? 'f' : 'g') : biome === 'pradera' ? 'g' : biome === 'desierto' ? 'd' : (m > 0.56 ? 'f' : 'g');
    t[y * w + x] = hh < (biome === 'desierto' ? 0.21 : 0.30) ? 'w' : hh > 0.74 ? 'm' : hh > 0.63 ? 'h' : land;
  }
  const carve = (x0, y0, x1, y1) => {
    let dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, err = dx - dy;
    for (;;) {
      const k = y0 * w + x0;
      if (t[k] === 'w' || t[k] === 'm' || (biome === 'bosque' && t[k] === 'f')) t[k] = base; // en el bosque los caminos son senderos despejados
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 > -dy) { err -= dy; x0 += sx; }
      if (e2 < dx) { err += dx; y0 += sy; }
    }
  };
  const cx = Math.round((w - 1) / 2), cy = Math.round((h - 1) / 2), R = size * 0.36;
  const a0 = rng(g) * Math.PI * 2;
  const starts = [], gcols = Math.ceil(Math.sqrt(n)), grows = Math.ceil(n / gcols), cells = [];
  if (bigCiv) { for (let k = 0; k < gcols * grows; k++) cells.push(k); for (let k = cells.length - 1; k > 0; k--) { const j = ri(g, 0, k); [cells[k], cells[j]] = [cells[j], cells[k]]; } }
  for (let i = 0; i < n; i++) {
    const ang = a0 + (i / n) * Math.PI * 2;
    let sx = Math.max(4, Math.min(w - 5, Math.round(cx + Math.cos(ang) * R)));
    let sy = Math.max(4, Math.min(h - 5, Math.round(cy + Math.sin(ang) * R)));
    if (bigCiv) { const cw = (w - 10) / gcols, ch = (h - 10) / grows, col = cells[i] % gcols, row = (cells[i] / gcols) | 0; sx = Math.max(4, Math.min(w - 5, Math.round(5 + cw * (col + 0.5) + (rng(g) - 0.5) * cw * 0.4))); sy = Math.max(4, Math.min(h - 5, Math.round(5 + ch * (row + 0.5) + (rng(g) - 0.5) * ch * 0.4))); }
    starts.push({ x: sx, y: sy });
    for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
      const X = sx + dx, Y = sy + dy;
      if (X >= 0 && Y >= 0 && X < w && Y < h && Math.max(Math.abs(dx), Math.abs(dy)) <= 2) t[Y * w + X] = base;
    }
  }
  if (bigCiv) { // caminos en árbol (cada capital se une a la más cercana ya conectada): todo el mundo queda unido
    const done = [0]; while (done.length < n) { let bi = -1, bj = -1, bd = 1e9; for (const i of done) for (let j = 0; j < n; j++) { if (done.includes(j)) continue; const d = cheb(starts[i], starts[j]); if (d < bd) { bd = d; bi = i; bj = j; } } carve(starts[bi].x, starts[bi].y, starts[bj].x, starts[bj].y); done.push(bj); }
  } else for (let i = 0; i < n; i++) { carve(starts[i].x, starts[i].y, starts[(i + 1) % n].x, starts[(i + 1) % n].y); carve(starts[i].x, starts[i].y, cx, cy); }
  g.map = { w, h, t: null };
  g.cities = [];
  starts.forEach((s, i) => g.cities.push({ id: g.nid++, x: s.x, y: s.y, owner: i, name: 'Capital de ' + g.players[i].name, cap: true, st: { m: { cuero: 10, hueso: 8 }, it: [] }, crafts: 0 }));
  const names = CITY_NAMES.slice();
  const cm = ({ pocas: 0.5, normal: 1, muchas: 2, abundantes: 3 })[cf.cities] || 1;
  const want = cf.mode === 'mundo' ? Math.max(8, Math.round(size * size / 220 * cm)) : Math.max(1, Math.round((n + 3) * cm * g.ratio));
  const minD = cm >= 3 ? 5 : cm >= 2 ? 6 : 8;
  for (let tries = 0; tries < (cf.mode === 'mundo' ? 30000 : 4000) && g.cities.length < n + want; tries++) {
    const x = ri(g, 3, w - 4), y = ri(g, 3, h - 4);
    if (!'gfhd'.includes(t[y * w + x])) continue;
    if (g.cities.some(c => cheb(c, { x, y }) < minD)) continue;
    let near = null, nd = 1e9;
    for (const c of g.cities) { const d = cheb(c, { x, y }); if (d < nd) { nd = d; near = c; } }
    carve(x, y, near.x, near.y);
    t[y * w + x] = base;
    const stash = {}; stash.cuero = ri(g, 2, 6); stash.hueso = ri(g, 1, 5); if (rng(g) < 0.6) stash.hierro = ri(g, 1, 4); if (rng(g) < 0.2) stash.acero = ri(g, 1, 2);
    g.cities.push({ id: g.nid++, x, y, owner: null, name: names.length ? names.splice(ri(g, 0, names.length - 1), 1)[0] : 'Aldea ' + g.nid, cap: false, st: { m: stash, it: [] }, crafts: 0 });
  }
  for (const c of g.cities) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { // el solar de 3×3 de cada ciudad es siempre transitable
    const k = (c.y + dy) * w + c.x + dx;
    if (!dx && !dy) t[k] = base; else if (t[k] === 'w' || t[k] === 'm') t[k] = base;
  }
  { // sin islas: todo lo que no se pueda alcanzar a pie desde las capitales vuelve a ser agua (así ninguna mazmorra, cofre o ciudad queda aislada)
    const seen = new Uint8Array(w * h), q = [];
    for (const c of g.cities) if (c.owner !== null) { const k = c.y * w + c.x; if (!seen[k]) { seen[k] = 1; q.push(k); } }
    for (let i = 0; i < q.length; i++) {
      const x = q[i] % w, y = (q[i] / w) | 0;
      for (const [dx, dy] of S.DIRS) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const k = Y * w + X; if (!seen[k] && 'gfhd'.includes(t[k])) { seen[k] = 1; q.push(k); } }
    }
    for (let k = 0; k < w * h; k++) if (!seen[k] && 'gfhd'.includes(t[k])) t[k] = 'w';
    g.cities = g.cities.filter(c => c.owner !== null || seen[c.y * w + c.x]);
  }
  g.map.t = t.join('');
  if (cf.mode !== 'civ') addDungeonBand(g); // en Civilización no hay mazmorras
  g.starts = starts;
  touch(g);
}

function zoneOf(g, x, y) {
  if (g.map.dz) return +g.map.dz.charAt(y * g.map.w + x);
  const world = g.cfg.mode === 'mundo';
  let d = 1e9;
  for (const c of g.cities) if (world ? c.owner !== null : c.cap) d = Math.min(d, cheb(c, { x, y }));
  const size = world ? 90 : g.map.w; // en el mundo abierto las zonas peligrosas se miden con distancias fijas
  return d <= size * 0.16 ? 0 : d <= size * 0.30 ? 1 : 2;
}
const ZONE_TABLE = [
  [['ciervo', 4], ['jabali', 3], ['lobo', 2], ['conejo', 3], ['cabra', 2], ['serpiente', 1], ['murcielago', 1]],
  [['lobo', 3], ['oso', 2], ['goblin', 3], ['esqueleto', 2], ['jabali', 1], ['toro', 1], ['arana', 2], ['serpiente', 1], ['escorpion', 1], ['bandido', 1], ['murcielago', 1], ['tortuga', 1]],
  [['goblin', 2], ['esqueleto', 3], ['orco', 3], ['troll', 2], ['oso', 1], ['bandido', 2], ['zombi', 2], ['fantasma', 2], ['golem', 1], ['escorpion', 1], ['arana', 1]],
];
const FAUNA_TABLES = {
  pacifica: [
    [['ciervo', 6], ['jabali', 3], ['lobo', 1], ['conejo', 4], ['cabra', 3]],
    [['ciervo', 3], ['jabali', 3], ['oso', 3], ['lobo', 1], ['goblin', 1], ['toro', 2], ['cabra', 2], ['tortuga', 2], ['conejo', 2]],
    [['oso', 2], ['jabali', 2], ['ciervo', 2], ['goblin', 1], ['esqueleto', 1], ['orco', 1], ['troll', 1], ['toro', 2], ['tortuga', 2], ['zombi', 1]],
  ],
  agresiva: [
    [['lobo', 4], ['jabali', 2], ['ciervo', 1], ['goblin', 2], ['serpiente', 2], ['murcielago', 2], ['arana', 1]],
    [['lobo', 3], ['goblin', 3], ['orco', 2], ['esqueleto', 3], ['oso', 1], ['arana', 2], ['bandido', 2], ['escorpion', 2], ['zombi', 1], ['murcielago', 1]],
    [['orco', 3], ['troll', 3], ['esqueleto', 3], ['goblin', 2], ['bandido', 2], ['zombi', 2], ['fantasma', 3], ['golem', 2], ['escorpion', 1]],
  ],
};
const zoneTable = (g, zone) => (FAUNA_TABLES[g.cfg.fauna] || ZONE_TABLE)[zone];
const siteWant = g => g.cfg.mode === 'mundo' ? Math.min(150, Math.max(10, Math.round(mapArea(g) / 420))) : Math.max(2, Math.round((g.players.length * 0.8 + 3) * (g.ratio || 1)));
function freeLandTile(g, minDistCity, minDistUnit, zone) {
  const w = g.map.w, h = mapH0(g), ix = idx(g);
  for (let tries = 0; tries < 200; tries++) {
    const x = ri(g, 1, w - 2), y = ri(g, 1, h - 2), k = y * w + x;
    if (!'gfhd'.includes(g.map.t.charAt(k))) continue;
    if (isCit(g) && x >= S.CIT.r.x0 - 3 && x <= S.CIT.r.x1 + 3 && y >= S.CIT.r.y0 - 3 && y <= S.CIT.r.y1 + 3) continue; // nada aparece dentro ni pegado a las murallas
    if (ix.U.has(k) || ix.C.has(k) || ix.T.has(k)) continue;
    if (g.cities.some(c => cheb(c, { x, y }) < minDistCity)) continue;
    if (g.units.some(u => cheb(u, { x, y }) < minDistUnit)) continue;
    if (g.sites && g.sites.some(t => t.x === x && t.y === y)) continue;
    if (zone !== undefined && zoneOf(g, x, y) !== zone) continue;
    return { x, y };
  }
  return null;
}
function spawnCreature(g, type, x, y, lv) {
  const d = S.CREATURES[type];
  const c = { id: g.nid++, t: type, x, y, hx: x, hy: y, lv: Math.min(lv, d.max), hp: 1, prov: null, hit: false };
  c.hp = cstats(c, g).mhp;
  const ok = ixOK(g); g.creatures.push(c); g._v = (g._v || 0) + 1; if (ok) { g._ix.C.set(y * g.map.w + x, c); g._iv = g._v; }
  return c;
}
function dirText(g, pos) {
  const mid = (g.map.w - 1) / 2, midY = (mapH0(g) - 1) / 2;
  const ns = pos.y < midY - 4 ? 'norte' : pos.y > midY + 4 ? 'sur' : '';
  const ew = pos.x < mid - 4 ? 'oeste' : pos.x > mid + 4 ? 'este' : '';
  const dir = ns && ew ? ({ norteoeste: 'noroeste', norteeste: 'noreste', suroeste: 'suroeste', sureste: 'sureste' })[ns + ew] : (ns || ew);
  return dir ? 'hacia el ' + dir : 'en el centro';
}
const regionIdx = (g, x, y) => { if (g.map.dz) return +g.map.dz.charAt(y * g.map.w + x); const m = (g.map.w - 1) / 2, f = Math.max(Math.abs(x - m), Math.abs(y - m)) / m, R = S.WORLD.regions; for (let i = 0; i < R.length; i++) if (f <= R[i].to) return i; return R.length - 1; }; // 0 seguras, 1 medias, 2 salvajes
const rndLv = (g, type, x, y) => { const d = S.CREATURES[type], k = x === undefined ? 1 : S.WORLD.regions[regionIdx(g, x, y)].lv; return Math.max(1, Math.min(d.max, 1 + Math.floor(Math.pow(rng(g), 1.5) * d.max * k))); }; // mundo abierto: nivel al azar, no sube con el tiempo
function spawnNormal(g, initial) {
  const world = g.cfg.mode === 'mundo';
  let zone = wpick(g, [[0, initial ? 4 : 3], [1, 3], [2, initial ? 2 : 3]]);
  const pos = freeLandTile(g, initial ? 5 : 4, initial ? 6 : 8, world ? undefined : zone);
  if (!pos) return null;
  if (world) zone = regionIdx(g, pos.x, pos.y); // mundo abierto: el peligro depende de la región (distancia al centro)
  const type = wpick(g, zoneTable(g, zone));
  const lv = g.cfg.mode === 'mundo' ? rndLv(g, type, pos.x, pos.y) : 1 + zone + (initial ? 0 : Math.floor(g.turn / 15));
  const c = spawnCreature(g, type, pos.x, pos.y, lv);
  if (!initial && g.turn >= 6 && zone >= 1 && !S.CREATURES[type].boss && rng(g) < 0.08) {
    const used = new Set(g.creatures.filter(x => x.el).map(x => x.el));
    const free = S.ELITE_NAMES.filter(n => !used.has(n));
    if (free.length) {
      c.el = pick(g, free); c.lv = Math.min(c.lv + 1, S.CREATURES[type].max); c.hp = cstats(c, g).mhp;
      ev(g, `⭐ Ha aparecido ${c.el}, ${S.CREATURES[type].n} élite (nivel ${c.lv}) ${dirText(g, pos)} del mapa. Suelta botín doble y un objeto raro.`, null, 'boss');
    }
  }
  return c;
}
function spawnSite(g) {
  const zone = wpick(g, [[0, 2], [1, 3], [2, 3]]);
  const pos = freeLandTile(g, 4, 5, zone);
  if (!pos || g.sites.some(t => cheb(t, pos) < 4)) return null;
  const k = rng(g) < 0.35 ? 'ruina' : 'cofre';
  const site = { id: g.nid++, x: pos.x, y: pos.y, k };
  g.sites.push(site);
  if (k === 'ruina') { // las ruinas tienen guardianes
    const n = zone >= 2 ? 2 : 1, ix = idx(g);
    for (let i = 0; i < n; i++) {
      for (const [dx, dy] of S.DIRS) {
        const x = pos.x + dx, y = pos.y + dy, kk = y * g.map.w + x;
        if (!inB(g, x, y) || !'gfhd'.includes(terrAt(g, x, y)) || idx(g).U.has(kk) || idx(g).C.has(kk) || idx(g).T.has(kk)) continue;
        spawnCreature(g, wpick(g, zoneTable(g, Math.max(1, zone))), x, y, 2 + zone + Math.floor(g.turn / 15));
        break;
      }
    }
  }
  return site;
}
function spawnHorde(g, o) {
  o = o || {};
  const cands = g.cities.filter(c => c.owner !== null && g.players[c.owner].alive);
  if (!cands.length) return null;
  const city = o.city || pick(g, cands), w = g.map.w;
  const strong = g.turn > 40;
  const types = o.types || (strong ? ['orco', 'esqueleto', 'troll', 'goblin'] : ['goblin', 'lobo', 'esqueleto']);
  const winter = S.seasonIdx(g.turn) === 3;
  const n = o.n || 3 + Math.min(3, Math.floor(g.turn / 25)) + (winter ? 1 : 0);
  const lv = o.lv || 1 + (strong ? 1 : 0) + Math.floor(g.turn / 18);
  let made = 0;
  for (let tries = 0; tries < 80 && made < n; tries++) {
    const ang = rng(g) * Math.PI * 2, r = 7 + Math.floor(rng(g) * 3);
    const x = Math.round(city.x + Math.cos(ang) * r), y = Math.round(city.y + Math.sin(ang) * r);
    if (!inB(g, x, y) || !'gfhd'.includes(terrAt(g, x, y))) continue;
    const k = y * w + x, ix = idx(g);
    if (ix.U.has(k) || ix.C.has(k) || ix.T.has(k)) continue;
    const c = spawnCreature(g, pick(g, types), x, y, lv);
    c.tg = city.id; c.ttl = o.ttl || 14; made++; if (o.ids) o.ids.push(c.id);
  }
  if (!made) return null;
  if (o.quiet) return made;
  ev(g, `🐺 ¡Una horda de ${made} criaturas avanza hacia ${city.name}! Defiende la ciudad con tus unidades.`, [city.owner], 'horde', 'horde');
  const others = g.players.filter(x => x.id !== city.owner).map(x => x.id);
  if (others.length) ev(g, `🐺 Una horda se dirige a ${city.name} (de ${g.players[city.owner].name}).`, others, 'horde');
  botReact(g, 'horda', g.players[city.owner], {}, 0.6);
  return made;
}
function rareItem(g, o) {
  o = o || {};
  const kind = pick(g, Object.keys(K));
  const tw = [[2, 3], [3, 4], [4, g.turn > 30 ? 2 : 1]]; if (o.t5) tw.push([5, o.t5]);
  const t = wpick(g, tw);
  const pool = (K[kind].slot === 'arma' ? S.WEAPON_FX : S.ARMOR_FX).slice();
  // rareza = nº de efectos (1 Poco común … 5 Mítico); pesos según el origen del botín
  const r = wpick(g, (o.w || [60, 30, 9, 1, 0]).map((w, i) => [i + 1, w]).filter(x => x[1] > 0));
  const fx = [];
  for (let i = 0; i < r; i++) fx.push(pool.splice(Math.floor(rng(g) * pool.length), 1)[0]);
  return { id: g.nid++, k: kind, t, r, fx, so: S.SOCKETS_BY_R[r] || 0, gm: [] };
}
// gema al azar: power 0..1 inclina hacia calidades altas (1 astillada, 2 normal, 3 perfecta); el diamante es más raro
function rollGem(g, power) {
  const id = wpick(g, S.GEM_IDS.map(k => [k, k === 'diamante' ? 0.5 : 1]));
  power = Math.min(1, power); const l = wpick(g, [[1, 70 - 45 * power], [2, 25 + 25 * power], [3, 5 + 20 * power]]);
  return id + l;
}
function collectSite(g, u, site) {
  if (invW(u) + 2 > capOf(u)) { ev(g, `🎒 ${u.name} encuentra ${S.SITES[site.k].n} pero lleva la mochila llena. Deposita en una ciudad y vuelve.`, [u.o], 'site'); return; }
  g.sites.splice(g.sites.indexOf(site), 1);
  const mats = {};
  let item = null;
  if (site.k === 'tesoro') {
    const T = site.t || 1;
    mats.hierro = ri(g, 2, 3 + T); mats.acero = ri(g, 1 + (T >> 1), 2 + T); mats.cuero = ri(g, 2, 4 + T); mats.alma = ri(g, 1, 1 + T);
    for (let i = 0, n = 1 + (T >= 3 ? 1 : 0) + (T >= 5 ? 1 : 0); i < n; i++) { const gk = rollGem(g, Math.min(1, 0.25 + 0.12 * T)); mats[gk] = (mats[gk] || 0) + 1; }
    item = rareItem(g, { w: [[30, 40, 22, 7, 1], [15, 35, 30, 17, 3], [5, 25, 35, 28, 7], [0, 15, 35, 35, 15], [0, 5, 25, 40, 30]][Math.min(T, 5) - 1], t5: T >= 5 ? Math.min(0.7, 0.25 + 0.1 * (T - 5)) : 0 });
  } else if (site.k === 'cofre') {
    mats.cuero = ri(g, 2, 5); mats.hierro = ri(g, 1, 4);
    if (rng(g) < 0.3) mats.acero = ri(g, 1, 3);
    if (rng(g) < 0.15) mats.alma = 1;
    if (rng(g) < 0.35) item = rareItem(g, { w: [65, 28, 6, 1, 0] });
    if (rng(g) < 0.3) mats[rollGem(g, 0.1)] = 1;
  } else {
    mats.acero = ri(g, 1, 3); mats.alma = ri(g, 1, 2);
    mats[rollGem(g, 0.45)] = 1; if (rng(g) < 0.4) { const g2 = rollGem(g, 0.45); mats[g2] = (mats[g2] || 0) + 1; }
    item = rareItem(g, { w: [35, 35, 22, 7, 1] });
  }
  const dropped = {}, putOk = item ? putItem(u, item, dropped) : false;
  const lost = addMats(u, mats, dropped);
  const got = {}; for (const m in mats) { const n = mats[m] - (lost[m] || 0); if (n > 0) got[m] = n; }
  let msg = `${S.SITES[site.k].e} ${u.name} abre ${S.SITES[site.k].n.toLowerCase()}.` + (Object.keys(got).length ? ' Botín: ' + fmtMats(got) + '.' : '');
  if (Object.keys(lost).length) msg += ` ⚠️ Mochila llena, se perdió: ${fmtMats(lost)}.`;
  if (Object.keys(dropped).length) msg += ` 🗑️ Para hacer sitio se descartó: ${fmtMats(dropped)}.`;
  if (item) msg += putOk ? ` 🎁 Objeto raro: ${S.itemName(item)}.` : ' ⚠️ Sin espacio para el objeto raro.';
  ev(g, msg, [u.o], 'loot');
}
function bossCount(g) { return g.creatures.filter(c => S.CREATURES[c.t].boss && !c.dg).length; }
function spawnBoss(g, type0, lv0) {
  const pos = freeLandTile(g, 10, 10, 2) || freeLandTile(g, 8, 8) || (type0 && (freeLandTile(g, 6, 5) || freeLandTile(g, 4, 3) || freeLandTile(g, 2, 2)));
  if (!pos) return null;
  const type = type0 || pick(g, S.BOSS_IDS());
  let lv = lv0 || (g.cfg.mode === 'mundo' ? ri(g, 5, 15) : 3 + Math.floor(g.turn / 10));
  if (!lv0 && g.cfg.mode !== 'mundo') { // escala con el nivel de los jugadores: media de sus 3 mejores unidades × 0.9, sin pasarse de +6 sobre el ritmo normal
    const top = g.units.filter(u => !isAux(u) && !g.players[u.o].bot).map(u => u.lv).sort((a, b) => b - a).slice(0, 3); if (top.length) lv = Math.max(lv, Math.min(lv + 6, Math.round(top.reduce((a, b) => a + b, 0) / top.length * 0.9)));
  }
  const c = spawnCreature(g, type, pos.x, pos.y, lv);
  ev(g, `🐉 Ha aparecido un jefe: ${S.CREATURES[type].n} (nivel ${c.lv}) ${dirText(g, pos)} del mapa.`, null, 'boss');
  botAnyTalk(g, 'boss', { b: S.CREATURES[type].n }, 0.6);
  return c;
}


/* ---------- modo Laberinto ---------- */
// Sin mundo exterior: cada piso es un laberinto de pasillos con salas, escaleras y un jefe cada 2 pisos. En vez de ciudades hay velas (una por jugador y piso):
// sirven para forjar, mejorar, guardar y revivir, pero no dan bonos ni producen nada. Todos los jugadores están aliados.
const isLab = g => g.cfg.mode === 'laberinto';
const labFloors = g => Math.max(10, Math.min(20, parseInt(g.cfg.floors, 10) || 12));
function labCarve(g, t, w, ox, oy) {
  const L = S.LAB, W = L.w, H = L.h, cw = (W - 1) / 2, ch = (H - 1) / 2, open = new Uint8Array(W * H), seen = new Uint8Array(cw * ch);
  const O = (x, y) => { open[y * W + x] = 1; };
  const st = [[0, 0]]; seen[0] = 1; O(1, 1);
  while (st.length) { // laberinto perfecto (recorrido en profundidad)
    const [cx, cy] = st[st.length - 1];
    const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [cx + dx, cy + dy, dx, dy]).filter(([x, y]) => x >= 0 && y >= 0 && x < cw && y < ch && !seen[y * cw + x]);
    if (!nb.length) { st.pop(); continue; }
    const [nx, ny, dx, dy] = nb[Math.floor(rng(g) * nb.length)];
    seen[ny * cw + nx] = 1; O(2 * cx + 1 + dx, 2 * cy + 1 + dy); O(2 * nx + 1, 2 * ny + 1); st.push([nx, ny]);
  }
  const room = (x, y, rw, rh) => { for (let j = y; j < y + rh; j++) for (let i = x; i < x + rw; i++) O(i, j); return { x: ox + x, y: oy + y, w: rw, h: rh, cx: ox + x + (rw >> 1), cy: oy + y + (rh >> 1) }; };
  const rooms = [], start = room(1, 1, 5, 5), boss = room(W - 6, H - 6, 5, 5);
  start.start = true; boss.boss = true; rooms.push(start);
  for (let n = 0, tries = 0; n < L.rooms && tries < 80; tries++) { // salas intermedias de 3×3 sobre celdas del laberinto
    const x = 2 * ri(g, 0, cw - 2) + 1, y = 2 * ri(g, 0, ch - 2) + 1;
    if (x < 8 && y < 8) continue; if (x > W - 11 && y > H - 11) continue;
    if (rooms.some(r => Math.abs(r.x - ox - x) < 5 && Math.abs(r.y - oy - y) < 5)) continue;
    rooms.push(room(x, y, 3, 3)); n++;
  }
  rooms.push(boss);
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { // algunos atajos para que no sea un laberinto perfecto
    if (open[y * W + x] || (x % 2 === y % 2)) continue;
    const a = x % 2 ? open[(y - 1) * W + x] && open[(y + 1) * W + x] : open[y * W + x - 1] && open[y * W + x + 1];
    if (a && rng(g) < 0.07) O(x, y);
  }
  const inRoom = (x, y) => rooms.some(r => x >= r.x - ox && x < r.x - ox + r.w && y >= r.y - oy && y < r.y - oy + r.h);
  const dead = [], cor = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (open[y * W + x]) {
    t[(oy + y) * w + ox + x] = 'r';
    if (inRoom(x, y)) continue;
    const n = (open[(y - 1) * W + x] || 0) + (open[(y + 1) * W + x] || 0) + (open[y * W + x - 1] || 0) + (open[y * W + x + 1] || 0);
    if (n === 1) dead.push({ x: ox + x, y: oy + y }); else cor.push({ x: ox + x, y: oy + y });
  }
  const vs = [[1, 1], [5, 1], [1, 5], [2, 1], [4, 1], [1, 3], [1, 2], [1, 4], [2, 2], [4, 2]].map(([a, b]) => ({ x: ox + a, y: oy + b }));
  return { rooms, exit: { x: ox + 3, y: oy + 1 }, down: { x: ox + W - 3, y: oy + H - 3 }, vs, dead, cor };
}
function labFill(g, d) {
  const N = labFloors(g), f = d.floor - 1, T = S.DUNGEON.tiers[d.tier - 1], base = Math.max(1, Math.round(1 + f * 13 / Math.max(1, N - 1)));
  const mk = (type, pos, lv) => { const c = spawnCreature(g, type, pos.x, pos.y, Math.max(1, lv)); c.dg = d.id; return c; };
  const lvl = () => Math.max(1, base + ri(g, -1, 0));
  const free = (p, avoid) => dgFree(g, p.x, p.y) && !g.sites.some(q => q.x === p.x && q.y === p.y) && !(avoid && cheb(p, avoid) < 3) && !(cheb(p, d.exit) < 6);
  const pickFrom = (arr, avoid) => { for (let i = 0; i < 40; i++) { const p = arr[ri(g, 0, arr.length - 1)]; if (p && free(p, avoid)) return p; } return null; };
  for (const r of d.rooms) {
    if (r.start) continue;
    if (r.boss) {
      const bt = d.final ? S.LAB.lastBoss : d.boss ? wpick(g, T.boss) : null, pos = dgRoomTile(g, r, d.down) || { x: r.cx, y: r.cy };
      if (bt) { const bc = mk(bt, pos, base + (d.final ? 5 : 3)); d.bossId = bc.id; bc.bd = true; }
      for (let i = 0, n = bt ? 2 : 3; i < n; i++) { const p2 = dgRoomTile(g, r, d.down); if (p2) mk(wpick(g, T.pool), p2, base + (bt ? 0 : 2)); }
      for (let i = 0; i < 2; i++) { const p2 = dgRoomTile(g, r, d.down); if (p2) g.sites.push({ id: g.nid++, x: p2.x, y: p2.y, k: 'tesoro', dg: d.id, t: d.tier }); }
      continue;
    }
    for (let i = 0, n = ri(g, 1, 2) + (f >= 3 ? 1 : 0); i < n; i++) { const pos = dgRoomTile(g, r); if (pos) mk(wpick(g, T.pool), pos, lvl()); }
    if (rng(g) < 0.5) { const pos = dgRoomTile(g, r); if (pos) g.sites.push({ id: g.nid++, x: pos.x, y: pos.y, k: 'tesoro', dg: d.id, t: d.tier }); }
  }
  for (let i = 0, n = 3 + Math.floor(f / 3); i < n; i++) { const p = pickFrom(d.cor); if (p) mk(wpick(g, T.pool), p, lvl()); } // vigilantes en los pasillos
  for (const p0 of d.dead.slice().sort(() => rng(g) - 0.5).slice(0, 8)) if (free(p0) && rng(g) < 0.7) g.sites.push({ id: g.nid++, x: p0.x, y: p0.y, k: 'tesoro', dg: d.id, t: d.tier }); // los callejones sin salida guardan tesoros
  for (let i = 0, n = 5 + Math.floor(f / 2); i < n; i++) { const p = pickFrom(d.cor); if (p && !g.sites.some(q => q.x === p.x && q.y === p.y)) g.sites.push({ id: g.nid++, x: p.x, y: p.y, k: 'trampa', dg: d.id, t: d.tier, hid: true }); }
}
function labVela(g, p, d) { // la vela de un jugador en un piso (se enciende al llegar)
  if (g.cities.some(c => c.vela && c.owner === p.id && c.dg === d.id)) return null;
  const ix = idx(g); let pos = null;
  for (const s of d.vs) if (!ix.C.has(s.y * g.map.w + s.x) && !ix.U.has(s.y * g.map.w + s.x)) { pos = s; break; }
  if (!pos) pos = dgSpot(g, d.exit.x, d.exit.y + 2, 'r', 5);
  if (!pos) return null;
  const first = !g.cities.some(c => c.vela && c.owner === p.id);
  const c = { id: g.nid++, x: pos.x, y: pos.y, owner: p.id, name: `Vela de ${p.name} (piso ${d.floor})`, cap: false, vela: true, dg: d.id, st: { m: first ? Object.assign({}, S.LAB.mats) : {}, it: [] }, crafts: 0 };
  g.cities.push(c); relinkStores(g); touch(g);
  return c;
}
function labStart(g) {
  const L = S.LAB, N = labFloors(g), w = L.w, H = N * (L.h + L.gap), t = new Array(w * H).fill('k');
  g.cfg.hero = 'no'; g.cfg.breed = 'apagado'; g.cfg.events = 'calma'; g.cfg.maxTurns = 0; g.ratio = 1;
  g.map = { w, h: H, h0: H, t: null }; g.cities = []; g.creatures = []; g.sites = []; g.units = []; g.dungeons = []; g.graves = []; g.rv = []; g.starts = [];
  for (let f = 0; f < N; f++) {
    const oy = f * (L.h + L.gap), lay = labCarve(g, t, w, 0, oy), tier = Math.min(5, 1 + Math.floor(f * 5 / N));
    g.dungeons.push({ id: g.nid++, tier, x: -1, y: -1, ox: 0, oy, rooms: lay.rooms, exit: lay.exit, down: lay.down, vs: lay.vs, dead: lay.dead, cor: lay.cor, cleared: 0, bossId: 0, lab: true, floor: f + 1, boss: (f + 1) % L.boss === 0 || f === N - 1, final: f === N - 1 });
  }
  g.map.t = t.join('');
  for (const d of g.dungeons) labFill(g, d);
  g.lab = { n: N, best: 1 };
  for (const a of g.players) for (const b of g.players) if (a.id < b.id) g.dip[pkey(a.id, b.id)] = 'alianza';
  const lvStart = Math.max(1, Math.min(20, g.cfg.startLevel | 0 || 1)), armT = ({ hierro: 2, acero: 3 })[g.cfg.startArmor] || 0, d1 = g.dungeons[0];
  for (const p of g.players) {
    p.ex = new Uint8Array(w * H);
    labVela(g, p, d1);
    for (let i = 0; i < L.startUnits; i++) {
      const sp = dgSpot(g, d1.exit.x, d1.exit.y + 2, 'r', 6); if (!sp) break;
      const nu = newUnit(g, p.id, sp.x, sp.y); nu.dg = d1.id;
      if (lvStart > 1) { nu.lv = lvStart; nu.pts = lvStart; }
      if (armT) for (const slot of ['casco', 'guantes', 'hombreras', 'pechera', 'pantalones', 'botas']) nu.eq[slot] = { id: g.nid++, k: slot, t: armT };
    }
  }
  g.status = 'playing'; g.turn = 1; g.wx = null;
  g.hist = []; g.chron = []; recordHist(g);
  g.endsAt = Date.now() + g.cfg.turnHours * 3600000;
  for (const p of g.players) p.ready = false;
  refreshUnits(g);
  { const bs = g.players.filter(b => b.bot); for (let i = bs.length - 1; i > 0; i--) { const j = Math.floor(rng(g) * (i + 1)); [bs[i], bs[j]] = [bs[j], bs[i]]; } for (const b of bs.slice(0, 2)) botTalk(g, b, 'start', {}, true); }
  ev(g, `🕯️ ¡El Laberinto! ${N} pisos bajo tierra, un jefe cada ${L.boss}. Cada uno empieza con ${L.startUnits} unidades junto a su vela. Todos estáis aliados: bajad por las escaleras (⬇️) y llegad al fondo.`, null, 'story');
  touch(g);
  return null;
}
function doLab(g, p, m, u) {
  const d = g.dungeons.find(x => x.id === u.dg);
  if (!d) return 'Esta unidad no está en un piso';
  if (m.d === 'down') {
    if (cheb(u, d.down) > 1) return 'Acércate a la escalera de bajada (ⓘ está al fondo del piso)';
    if (d.final) return 'Este es el último piso: derrota a su jefe para ganar';
    if (d.boss && !d.cleared) return 'La escalera está sellada hasta que caiga el jefe de este piso';
    const nx = g.dungeons[d.floor]; if (!nx) return 'No hay más pisos';
    const spot = dgSpot(g, nx.exit.x, nx.exit.y + 1, 'r', 4); if (!spot) return 'La escalera está bloqueada ahora mismo';
    const crew = u.sm ? [] : g.units.filter(v => v.sm && v.sm.by === u.id && v.dg === d.id && cheb(v, u) <= 3);
    u.dg = nx.id; u.x = spot.x; u.y = spot.y; u.mp = 0; u.moved = true; touch(g);
    for (const v of crew) { const sp = dgSpot(g, nx.exit.x, nx.exit.y + 1, 'r', 5); if (!sp) break; v.dg = nx.id; v.x = sp.x; v.y = sp.y; v.mp = 0; v.moved = true; }
    const vl = labVela(g, p, nx);
    if (nx.floor > g.lab.best) { g.lab.best = nx.floor; ev(g, `⬇️ ¡${p.name} llega al piso ${nx.floor} de ${g.lab.n}!${nx.boss ? ' Aquí espera un jefe.' : ''}`, null, 'site'); }
    else ev(g, `⬇️ ${u.name} baja al piso ${nx.floor}.${vl ? ' Tu vela de este piso está encendida junto a la escalera.' : ''}`, [u.o], 'site');
    return { msg: `${u.name} baja al piso ${nx.floor}` };
  }
  if (m.d === 'leave' || m.d === 'up') {
    if (cheb(u, d.exit) > 1) return 'Acércate a la escalera de subida (arriba del piso)';
    if (d.floor === 1) return 'No hay salida: el laberinto no tiene vuelta atrás desde el primer piso';
    const pv = g.dungeons[d.floor - 2], spot = dgSpot(g, pv.down.x, pv.down.y, 'r', 4); if (!spot) return 'La escalera está bloqueada ahora mismo';
    const crew = u.sm ? [] : g.units.filter(v => v.sm && v.sm.by === u.id && v.dg === d.id && cheb(v, u) <= 3);
    u.dg = pv.id; u.x = spot.x; u.y = spot.y; u.mp = 0; u.moved = true; touch(g);
    for (const v of crew) { const sp = dgSpot(g, pv.down.x, pv.down.y, 'r', 5); if (!sp) break; v.dg = pv.id; v.x = sp.x; v.y = sp.y; v.mp = 0; v.moved = true; }
    ev(g, `⬆️ ${u.name} sube al piso ${pv.floor}.`, [u.o], 'site');
    return { msg: `${u.name} sube al piso ${pv.floor}` };
  }
  return 'Aquí no hay entradas: baja por la escalera ⬇️ del fondo de cada piso';
}
function labTick(g) {
  if (!isLab(g) || !g.lab || g.status !== 'playing') return;
  const last = g.dungeons[g.dungeons.length - 1];
  if (last && last.cleared) {
    g.status = 'over'; g.lab.fin = true; const alive = g.players.filter(p => p.alive);
    g.winners = alive.map(p => p.id); g.winner = alive.slice().sort((a, b) => score(g, b) - score(g, a))[0].id; touch(g);
    ev(g, `🏁 ¡El jefe final del piso ${last.floor} ha caído! El Laberinto ha sido conquistado: victoria de todo el grupo.`, null, 'story');
    let said = 0; for (const b of alive.filter(x => x.bot)) if (said < 2) { botTalk(g, b, 'win', {}, true); said++; }
  }
}
function labInfo(g) {
  if (!g.lab) return null;
  return { n: g.lab.n, best: g.lab.best, fin: !!g.lab.fin, lost: !!g.lab.lost, floors: g.dungeons.map(d => ({ f: d.floor, boss: !!d.boss, cleared: d.cleared ? 1 : 0 })), boss: S.LAB.boss };
}
function botLab(g, p, units) {
  const byF = new Map();
  for (const u of units) { if (!byF.has(u.dg)) byF.set(u.dg, []); byF.get(u.dg).push(u); }
  for (const [fid, grp] of byF) {
    const d = g.dungeons.find(x => x.id === fid); if (!d) continue;
    const full = grp.some(u => invW(u) + 2 > capOf(u) - 6), vela = g.cities.find(c => c.vela && c.owner === p.id && c.dg === d.id);
    const cre = g.creatures.filter(c => c.dg === d.id), treas = full ? [] : g.sites.filter(q => q.dg === d.id && q.k === 'tesoro' && !q.used);
    const hpAvg = grp.reduce((a, u) => a + u.hp / eff(g, u).maxHp, 0) / grp.length, sq = squadPower(g, grp);
    const cen = { x: Math.round(grp.reduce((a, u) => a + u.x, 0) / grp.length), y: Math.round(grp.reduce((a, u) => a + u.y, 0) / grp.length) };
    p._ok = new Set(); const ok = [];
    for (const c of cre) { const cs = cstats(c, g), cd = S.CREATURES[c.t], nd = (cd.boss ? 2.4 : 1.6) * botCfg(g, p).lv.need * botCfg(g, p).pb.cNeed; if (sq.pw >= nd * cs.dmg * ehp(cs.mhp, cs.def)) { p._ok.add(c.id); ok.push(c); } }
    const adj = cre.some(c => grp.some(u => cheb(u, c) <= 2));
    const canDown = !d.final && (!d.boss || d.cleared);
    let tg = null; const near = (arr) => arr.slice().sort((a, b) => cheb(a, cen) - cheb(b, cen))[0];
    if (hpAvg < 0.55 && !adj) { for (const u of grp) botStrike(g, p, u); continue; } // descansa para curarse
    if (full && vela && !adj) tg = vela; // mochila casi llena: vuelve a su vela a guardar el botín
    else if (ok.length) tg = near(ok); else if (treas.length) tg = near(treas);
    else if (canDown) tg = d.down;
    else if (cre.length && hpAvg > 0.85) { tg = near(cre); for (const c of cre) p._ok.add(c.id); } // si solo queda lo difícil, ataca igualmente con la salud llena
    if (!tg && cre.length) { for (const u of grp) botStrike(g, p, u); continue; }
    const order = { tanque: 0, frontal: 1, arquero: 2, medico: 3 };
    for (const u of grp.slice().sort((a, b) => (order[a.role] || 1) - (order[b.role] || 1))) {
      if (!g.units.includes(u)) continue;
      botStrike(g, p, u);
      if (g.units.includes(u) && u.at >= eff(g, u).attacks && tg) {
        if (canDown && !full && !ok.length && !treas.length && cheb(u, d.down) <= 1) { doDungeon(g, p, { d: 'down', u: u.id }); continue; }
        headTo(g, u, tg.x, tg.y);
      }
    }
  }
}

/* ---------- mazmorras (v1.29) ---------- */
// Cada mazmorra es un bloque aparte de la «franja» que se añade debajo del mapa, rodeado de muros y a 8 casillas del mundo: al entrar, la unidad desaparece
// del mapa y aparece allí (otro «mundo» con su propia niebla). Salas unidas en serpiente: entrada (salida) → … → sala del jefe.
function dgCount(g) { const w = g.map.w; return g.cfg.mode === 'ciudadela' ? 6 : g.cfg.mode === 'mundo' ? Math.max(6, Math.min(30, Math.round(w * w / 2200))) : Math.max(2, Math.min(8, Math.round(1.5 + w / 14))); }
function addDungeonBand(g) {
  const D = S.DUNGEON, w = g.map.w, h0 = g.map.h, n = dgCount(g), per = Math.max(1, Math.floor(w / D.w)), rows = Math.ceil(n / per);
  const H = D.buf + rows * D.h, t = new Array(w * (h0 + H)).fill('k');
  for (let i = 0; i < w * h0; i++) t[i] = g.map.t.charAt(i);
  for (let y = h0; y < h0 + D.buf; y++) for (let x = 0; x < w; x++) t[y * w + x] = 'k';
  g.dungeons = [];
  for (let i = 0; i < n; i++) {
    const ox = (i % per) * D.w + Math.floor((w - per * D.w) / 2), oy = h0 + D.buf + Math.floor(i / per) * D.h;
    const lay = carveDungeon(g, t, w, ox, oy);
    g.dungeons.push({ id: g.nid++, tier: 1, x: -1, y: -1, ox, oy, rooms: lay.rooms, exit: lay.exit, cleared: 0, bossId: 0 });
  }
  g.map.h0 = h0; g.map.h = h0 + D.buf + rows * D.h; g.map.t = t.join('');
}
function carveDungeon(g, t, w, ox, oy) {
  const floor = (x, y) => { t[y * w + x] = 'r'; };
  const cols = [1, 8, 15], rws = [1, 8], order = [[0, 0], [1, 0], [2, 0], [2, 1], [1, 1], [0, 1]], rooms = [];
  order.forEach(([cx, cy], i) => {
    const boss = i === order.length - 1, rw = boss ? ri(g, 5, 6) : ri(g, 3, 5), rh = boss ? ri(g, 5, 6) : ri(g, 3, 5);
    const rx = ox + cols[cx] + ri(g, 0, 6 - rw), ry = oy + rws[cy] + ri(g, 0, 6 - rh);
    for (let y = ry; y < ry + rh; y++) for (let x = rx; x < rx + rw; x++) floor(x, y);
    rooms.push({ x: rx, y: ry, w: rw, h: rh, cx: rx + (rw >> 1), cy: ry + (rh >> 1), start: i === 0, boss });
  });
  const conn = (a, b) => { let x = a.cx, y = a.cy; while (x !== b.cx) { floor(x, y); x += x < b.cx ? 1 : -1; } while (y !== b.cy) { floor(x, y); y += y < b.cy ? 1 : -1; } floor(x, y); };
  for (let i = 1; i < rooms.length; i++) conn(rooms[i - 1], rooms[i]);
  if (rng(g) < 0.6) conn(rooms[1], rooms[4]); // atajo
  return { rooms, exit: { x: rooms[0].cx, y: rooms[0].y } };
}
function dgFree(g, x, y) { const k = y * g.map.w + x, ix = idx(g); return terrAt(g, x, y) === 'r' && !ix.U.has(k) && !ix.C.has(k); }
function dgRoomTile(g, r, avoid) {
  for (let t = 0; t < 40; t++) { const x = ri(g, r.x, r.x + r.w - 1), y = ri(g, r.y, r.y + r.h - 1); if (dgFree(g, x, y) && !g.sites.some(q => q.x === x && q.y === y) && !(avoid && cheb({ x, y }, avoid) < 2)) return { x, y }; }
  return null;
}
function fillDungeon(g, d) { // (re)crea criaturas, tesoros y trampas
  const T = S.DUNGEON.tiers[d.tier - 1];
  for (const c of g.creatures.slice()) if (c.dg === d.id) g.creatures.splice(g.creatures.indexOf(c), 1);
  g.sites = g.sites.filter(q => q.dg !== d.id); touch(g);
  const cit = isCit(g), pool = cit && T.cit && T.cit.length ? T.pool.concat(T.cit.map(t => [t, 1])) : T.pool; // v1.82: en la Ciudadela se suma la variedad de su bestiario
  const mk = (type, pos, lv) => { const c = spawnCreature(g, type, pos.x, pos.y, Math.max(1, lv)); c.dg = d.id; if (cit && T.hm) { c.hm = T.hm; c.hp = cstats(c, g).mhp; } return c; };
  d.rooms.forEach(r => {
    if (r.start) return;
    if (r.boss) {
      const bt = wpick(g, T.boss), pos = dgRoomTile(g, r) || { x: r.cx, y: r.cy }, bc = mk(bt, pos, T.bossLv);
      d.bossId = bc.id; bc.bd = true;
      for (let i = 0; i < Math.min(3, 1 + Math.floor(d.tier / 2)); i++) { const p2 = dgRoomTile(g, r); if (p2) mk(wpick(g, pool), p2, ri(g, T.lv[0], T.lv[1])); }
      for (let i = 0; i < 2; i++) { const p2 = dgRoomTile(g, r); if (p2) g.sites.push({ id: g.nid++, x: p2.x, y: p2.y, k: 'tesoro', dg: d.id, t: d.tier }); }
      return;
    }
    for (let i = 0, n = ri(g, 2, 3) + (d.tier >= 3 ? 1 : 0); i < n; i++) { const pos = dgRoomTile(g, r); if (pos) mk(wpick(g, pool), pos, ri(g, T.lv[0], T.lv[1])); }
    if (rng(g) < 0.65) { const pos = dgRoomTile(g, r); if (pos) g.sites.push({ id: g.nid++, x: pos.x, y: pos.y, k: 'tesoro', dg: d.id, t: d.tier }); }
    if (rng(g) < 0.7) { const pos = dgRoomTile(g, r); if (pos) g.sites.push({ id: g.nid++, x: pos.x, y: pos.y, k: 'trampa', dg: d.id, t: d.tier, hid: true }); }
  });
  for (const r of d.rooms.slice(1)) { // trampas en los pasillos (entre salas)
    if (rng(g) < 0.5) { const x = r.cx + ri(g, -2, 2), y = r.cy; if (dgFree(g, x, y) && !g.sites.some(q => q.x === x && q.y === y) && !d.rooms.some(q => q.start && x >= q.x && x < q.x + q.w && y >= q.y && y < q.y + q.h)) g.sites.push({ id: g.nid++, x, y, k: 'trampa', dg: d.id, t: d.tier, hid: true }); }
  }
  d.cleared = 0; touch(g);
}
function setupDungeons(g) { // coloca las entradas en el mapa y llena las mazmorras
  const D = S.DUNGEON, world = g.cfg.mode === 'mundo';
  for (const d of g.dungeons) {
    let pos = null;
    for (let t = 0; t < 60 && !pos; t++) { const zone = ri(g, 0, 2), p = freeLandTile(g, 5, 5, zone); if (p && !g.dungeons.some(o => o.x >= 0 && cheb(o, p) < 6) && !g.sites.some(q => cheb(q, p) < 2)) { pos = p; d.zone = zone; } }
    if (!pos) { d.x = d.y = -1; d.off = true; continue; }
    d.x = pos.x; d.y = pos.y;
    d.tier = world ? ri(g, 1, 5) : wpick(g, [[[1, 3], [2, 4], [3, 1]], [[2, 2], [3, 3], [4, 2]], [[3, 2], [4, 3], [5, 2]]][d.zone].map(([a, b]) => [a, b])); 
    fillDungeon(g, d);
  }
  g.dungeons = g.dungeons.filter(d => !d.off);
}
const dgName = d => d.lab ? 'Piso ' + d.floor : S.DUNGEON.tiers[d.tier - 1].n;
function dgSpot(g, cx, cy, wantTerr, maxR) { // casilla libre más cercana
  for (let r = 0; r <= maxR; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
    const x = cx + dx, y = cy + dy; if (!inB(g, x, y)) continue;
    const k = y * g.map.w + x, ix = idx(g), ch = terrAt(g, x, y);
    if (wantTerr.includes(ch) && !ix.U.has(k) && !ix.C.has(k) && !ix.T.has(k)) return { x, y };
  }
  return null;
}
function doDungeon(g, p, m) {
  const u = g.units.find(x => x.id === (m.u | 0) && x.o === p.id);
  if (!u) return 'Unidad no encontrada';
  if (u.cart) return 'La carreta no entra en mazmorras';
  if (isLab(g)) return doLab(g, p, m, u);
  if (m.d === 'enter') {
    if (u.dg) return 'Esta unidad ya está en una mazmorra';
    if (isCit(g) && !u.sm && g.units.filter(v => v.o === p.id && v.dg && !v.sm).length >= S.CIT.raid) return `En la Ciudadela solo puedes tener ${S.CIT.raid} unidades dentro de la mazmorra`;
    const d = g.dungeons.find(x => x.id === (m.id | 0));
    if (!d) return 'Esa entrada ya no existe';
    if (cheb(u, d) > 1) return 'Acerca la unidad a la entrada (a una casilla o menos)';
    const spot = dgSpot(g, d.exit.x, d.exit.y + 1, 'r', 3);
    if (!spot) return 'La entrada está bloqueada ahora mismo';
    const crew = u.sm ? [] : g.units.filter(v => v.sm && v.sm.by === u.id && !v.dg && cheb(v, u) <= 3); // sus invocaciones cercanas lo acompañan
    u.ret = { x: u.x, y: u.y }; u.dg = d.id; u.x = spot.x; u.y = spot.y; u.mp = 0; u.moved = true; touch(g);
    for (const v of crew) { const sp = dgSpot(g, d.exit.x, d.exit.y + 1, 'r', 4); if (!sp) break; v.ret = { x: v.x, y: v.y }; v.dg = d.id; v.x = sp.x; v.y = sp.y; v.mp = 0; v.moved = true; touch(g); }
    if (isCit(g) && g.cw) g.cw.scout = g.cw.n + 1; // al entrar se explora: se conoce la próxima oleada
    ev(g, `🕳️ ${u.name}${crew.length ? ' y sus invocaciones' : ''} entra en la ${dgName(d).toLowerCase()} (nivel recomendado ${S.DUNGEON.tiers[d.tier - 1].rec}).`, [u.o], 'site');
    return { msg: `${u.name} entra en la mazmorra` };
  }
  if (m.d === 'leave') {
    const d = g.dungeons.find(x => x.id === u.dg);
    if (!d) return 'Esta unidad no está en una mazmorra';
    if (cheb(u, d.exit) > 1) return 'Acércate a la puerta de salida';
    const spot = dgSpot(g, d.x, d.y, 'gfhd', 4);
    if (!spot) return 'No hay sitio fuera de la entrada ahora mismo';
    delete u.dg; u.x = spot.x; u.y = spot.y; u.mp = 0; u.moved = true; touch(g);
    if (!u.sm) for (const v of g.units.filter(v2 => v2.sm && v2.sm.by === u.id && v2.dg === d.id && cheb(v2, d.exit) <= 4)) { const sp = dgSpot(g, d.x, d.y, 'gfhd', 5); if (!sp) break; delete v.dg; v.x = sp.x; v.y = sp.y; v.mp = 0; v.moved = true; touch(g); }
    ev(g, `🚪 ${u.name} sale de la mazmorra.`, [u.o], 'site');
    return { msg: `${u.name} sale de la mazmorra` };
  }
  return 'Acción de mazmorra desconocida';
}
function springTrap(g, u, st) {
  st.hid = false; st.used = true; touch(g);
  const e = eff(g, u), dmg = Math.max(1, Math.round(e.maxHp * S.DUNGEON.tiers[(st.t || 1) - 1].trap));
  u.hp = Math.max(1, u.hp - dmg);
  let msg = `⚠️ ¡Trampa! ${u.name} pierde ${dmg} de salud.`;
  if ((st.t || 1) >= 3) { u.pz = { t: 3, d: Math.max(1, Math.round(e.maxHp * 0.03)) }; msg += ' ☠️ Envenenado.'; }
  ev(g, msg, [u.o], 'site');
}
function dgTick(g) { // las mazmorras despejadas se reabastecen pasado un tiempo si no hay nadie dentro
  for (const d of g.dungeons || []) {
    if (d.lab || !d.cleared || g.turn - d.cleared < S.DUNGEON.reset) continue;
    if (g.units.some(u => u.dg === d.id)) continue;
    fillDungeon(g, d);
  }
}
function dgOnKill(g, c, u) {
  const d = (g.dungeons || []).find(x => x.id === c.dg);
  if (!d || c.id !== d.bossId) return;
  d.cleared = g.turn; if (g.story) g.story.dg = (g.story.dg || 0) + 1;
  if (isCit(g) && g.cw && g.cw.n < g.cw.total) { g.cw.weak = Math.min(3, (g.cw.weak || 0) + 1); ev(g, `🕳️ ¡La mazmorra ha caído! La próxima oleada será un ${10 * g.cw.weak}% más pequeña.`, null, 'site'); }
  const T = S.DUNGEON.tiers[d.tier - 1], p = g.players[u.o];
  const gems = {}; for (let i = 0; i < 1 + (d.tier >= 3 ? 1 : 0) + (d.tier >= 6 ? 1 : 0); i++) { const k = rollGem(g, Math.min(1, 0.3 + 0.12 * d.tier)); gems[k] = (gems[k] || 0) + 1; }
  const item = rareItem(g, { w: d.tier >= 6 ? [0, 5, 25, 40, 30] : [0, 15, 35, 35, 15], t5: d.tier >= 5 ? Math.min(0.7, 0.3 + 0.1 * (d.tier - 5)) : 0 });
  giveLoot(g, u, gems, item);
  if (d.lab) ev(g, `🏆 ¡${p.name} vence a ${S.CREATURES[c.t].n}, jefe del piso ${d.floor}! Premio extra: ${fmtMats(gems)} y ${S.itemName(item)}.${d.final ? '' : ' La escalera de bajada se abre para todos.'}`, null, 'boss');
  else ev(g, `🏆 ¡${p.name} despeja la ${T.n.toLowerCase()}! ${S.CREATURES[c.t].n} cae. Premio extra: ${fmtMats(gems)} y ${S.itemName(item)}. Se reabastecerá en ${S.DUNGEON.reset} turnos.`, null, 'boss');
}

function startGame(g) {
  if (g.status !== 'lobby') return 'La partida ya empezó';
  if (g.players.length < 2 && g.cfg.mode !== 'mundo' && g.cfg.mode !== 'ciudadela') return 'Se necesitan al menos 2 jugadores (agrega bots)'; // v1.82: la Ciudadela se puede jugar en solitario
  if (!g.players.some(p => !p.bot)) return 'Debe haber al menos un jugador humano';
  if (g.cfg.mode === 'laberinto') return labStart(g);
  if (g.cfg.mode === 'ciudadela') return citStart(g);
  const living = worldMapOn(g);
  if (living) genWorld(g); else genMap(g);
  const w = g.map.w, h = g.map.h;
  if (g.cfg.mode === 'civ') civSetup(g);
  if (g.cfg.mode === 'uno') { g.cfg.hero = 'no'; g.cfg.breed = 'apagado'; } // reto: una sola vida, sin protagonista ni crías
  if (g.cfg.mode === 'equipos') { // equipos al azar y equilibrados: los compañeros quedan aliados
    const nT = Math.max(2, Math.min(g.cfg.teams === 'cinco' ? 5 : 2, g.players.length));
    const ord = g.players.slice(); for (let i = ord.length - 1; i > 0; i--) { const j = Math.floor(rng(g) * (i + 1)); [ord[i], ord[j]] = [ord[j], ord[i]]; }
    ord.forEach((p, i) => { p.team = i % nT; });
    g.nTeams = nT;
    for (const a of g.players) for (const b of g.players) if (a.id < b.id && a.team === b.team) g.dip[pkey(a.id, b.id)] = 'alianza';
  }
  if (g.cfg.victory === 'tiempo' && !(g.cfg.maxTurns > 0)) g.cfg.maxTurns = S.VICTORY.tiempo.turns; // final por tiempo sin límite elegido: 40 turnos
  if (g.cfg.mode === 'mundo') for (const p of g.players) p.prot = g.turn + S.WORLD.prot; // protección de novato
  if (g.cfg.mode === 'mundo') { g.cfg.maxTurns = 0; g.cfg.idleTurns = 0; if (!g.cfg.breed || g.cfg.breed === 'apagado') g.cfg.breed = 'tres'; } // mundo abierto: sin fin, sin relevo de ausentes, siempre con crías
  if (g.cfg.mode === 'historia') storyStart(g);
  if (g.cfg.mode === 'oleadas') waveStart(g);
  if (g.cfg.mode === 'coliseo') colStart(g);
  if (g.cfg.mode === 'rey') { // un jugador al azar es el Rey Demonio; los demás quedan aliados entre sí
    g.king = Math.floor(rng(g) * g.players.length);
    for (const a of g.players) for (const b of g.players) if (a.id < b.id && a.id !== g.king && b.id !== g.king) g.dip[pkey(a.id, b.id)] = 'alianza';
  }
  const nStart0 = g.cfg.mode === 'uno' ? 1 : Math.max(1, Math.min(14, g.cfg.startUnits | 0 || 4)), nStart = nStart0, lvStart = Math.max(1, Math.min(20, g.cfg.startLevel | 0 || 1)), armT = ({ hierro: 2, acero: 3 })[g.cfg.startArmor] || 0;
  for (const p of g.players) if (!p.ruler) p.ex = new Uint8Array(w * h);
  if (!living) g.cities.filter(c => c.cap).forEach(c => {
    const spots = [];
    for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
      if (!dx && !dy) continue;
      spots.push({ x: c.x + dx, y: c.y + dy, d: Math.abs(dx) + Math.abs(dy) });
    }
    spots.sort((a, b) => a.d - b.d || rng(g) - 0.5);
    let placed = 0;
    for (const s of spots) {
      if (placed >= (g.cfg.mode === 'rey' && c.owner === g.king ? Math.max(nStart, S.KING.n) : nStart)) break;
      if (!inB(g, s.x, s.y) || !'gfhd'.includes(terrAt(g, s.x, s.y))) continue;
      if (idx(g).U.has(s.y * w + s.x) || idx(g).T.has(s.y * w + s.x)) continue;
      const kingC = g.cfg.mode === 'rey' && c.owner === g.king;
      const kh = kingC && placed === 0 && g.cfg.hero !== 'no';
      if (kh) g.kingBoss = pick(g, S.KING.heroes); // protagonista del Rey: un jefe al azar
      const nu = kingC ? newBeast(g, c.owner, s.x, s.y, kh ? g.kingBoss : S.KING.start[placed % S.KING.start.length]) : newUnit(g, c.owner, s.x, s.y); placed++;
      if (kh) { nu.name = S.CREATURES[g.kingBoss].n; }
      const lv0 = kingC ? Math.max(lvStart, S.KING.lv) : lvStart;
      if (lv0 > 1) { nu.lv = lv0; nu.pts = lv0; }
      if (kingC) nu.hp = eff(g, nu).maxHp;
      if (g.cfg.mode === 'civ') { nu.ck = 'garrote'; nu.name = civTitle(g, nu); }
      if (armT && !kingC) for (const slot of ['casco', 'guantes', 'hombreras', 'pechera', 'pantalones', 'botas']) nu.eq[slot] = { id: g.nid++, k: slot, t: armT };
    }
  });
  if (living) for (const p of g.players) if (!p.ruler) spawnPlayer(g, p, { start: g.cfg.hostStart === 'solo' ? 'solo' : 'grupo' });
  const cap = Math.min(900, Math.round(w * mapH0(g) / 55));
  const n0 = Math.round(cap * 0.6);
  const civ0 = g.cfg.mode === 'civ';
  if (!civ0) for (let i = 0; i < n0; i++) spawnNormal(g, true);
  g.sites = [];
  if (!civ0) for (let i = 0, want = siteWant(g), tr = 0; i < want && tr < 200; tr++) if (spawnSite(g)) i++;
  if (!civ0) setupDungeons(g);
  g.status = 'playing'; g.turn = 1; weatherTick(g);
  g.hist = []; g.chron = []; recordHist(g);
  g.endsAt = Date.now() + g.cfg.turnHours * 3600000;
  for (const p of g.players) p.ready = false;
  refreshUnits(g);
  const heroOn = g.cfg.hero !== 'no';
  if (heroOn) for (const p of g.players.filter(x => !isKing(g, x.id) && !x.ruler && !(x.merc))) { // cada jugador empieza con un protagonista (se puede cambiar en el turno 1)
    const f = g.units.find(u => u.o === p.id); if (f) { f.hero = S.HERO.emb[0]; p.hero = f.id; }
  }
  if (heroOn && g.cfg.mode === 'rey') { // el protagonista del Rey Demonio es un jefe al azar y no se puede cambiar
    const f = g.units.find(u => u.o === g.king && u.bs === g.kingBoss); if (f) { f.hero = S.CREATURES[g.kingBoss].e; g.players[g.king].hero = f.id; }
  }
  { const bs = g.players.filter(b => b.bot); for (let i = bs.length - 1; i > 0; i--) { const j = Math.floor(rng(g) * (i + 1)); [bs[i], bs[j]] = [bs[j], bs[i]]; } for (const b of bs.slice(0, 2)) botTalk(g, b, 'start', {}, true); }
  if (g.cfg.mode === 'rey') ev(g, `👑 ¡Reto del Rey Demonio! ${g.players[g.king].name} es el Rey Demonio${g.kingBoss ? ' y su protagonista es ' + S.CREATURES[g.kingBoss].e + ' ' + S.CREATURES[g.kingBoss].n : ''}: solo recluta bestias y está solo contra todos. Los otros ${g.players.length - 1} jugadores están aliados: ¡derrótenlo antes de que los destruya!`, null, 'sys');
  else ev(g, g.cfg.mode === 'uno' ? '⚔️ ¡Reto de una unidad! Cada jugador tiene una sola unidad: no se puede reclutar ni invocar y, si cae, quedas eliminado. ¡Cuídala!' : `⚔️ ¡Comienza Aventura de almas! Cada jugador empieza con ${nStart} unidades idénticas${lvStart > 1 ? ' de nivel ' + lvStart : ''}${armT ? ' con armadura de ' + (armT === 2 ? 'hierro' : 'acero') + ' completa' : ''}.`, null, 'sys');
  { const vk = (g.cfg.mode === 'normal' || g.cfg.mode === 'uno') ? g.cfg.victory : 'ultimo'; if (vk && vk !== 'ultimo' && S.WORLD_OPTS.victory.o[vk]) ev(g, '🎯 Final de esta partida — ' + S.WORLD_OPTS.victory.o[vk] + '.', null, 'sys'); }
  return null;
}

/* ---------- visibilidad ---------- */
function visFor(g, pid) {
  const w = g.map.w, h = g.map.h, v = new Uint8Array(w * h);
  const mark = (x, y, r2, rr) => {
    for (let dy = -rr; dy <= rr; dy++) for (let dx = -rr; dx <= rr; dx++) {
      if (dx * dx + dy * dy > r2) continue;
      const X = x + dx, Y = y + dy;
      if (X >= 0 && Y >= 0 && X < w && Y < h) v[Y * w + X] = 1;
    }
  };
  const mine = o => o === pid || (o !== null && pactOf(g, pid, o) === 'alianza');
  const night = nightOn(g);
  for (const u of g.units) if (mine(u.o)) { const tr = torchOf(u); if (night && !u.dg) { if (tr) { const R = 3 + S.torchR(tr); mark(u.x, u.y, R * R + 1, R); } else mark(u.x, u.y, 10, 3); } else mark(u.x, u.y, 20, 4); }
  if (isCit(g) && g.defs) for (const d of g.defs) if (d.k === 'farola') mark(d.x, d.y, (3 + d.lv) * (3 + d.lv) + 1, 3 + d.lv); // las farolas dan luz a todos
  for (const c of g.cities) if (mine(c.owner)) { const L = (c.b && c.b.atalaya) || 0, rr = 5 + 2 * L; mark(c.x, c.y, L ? (rr + 0.5) * (rr + 0.5) : 30, rr); }
  if (isCit(g)) { const R = S.CIT.r; for (let y = Math.max(0, R.y0 - 4); y <= Math.min(h - 1, R.y1 + 4); y++) for (let x = Math.max(0, R.x0 - 4); x <= Math.min(w - 1, R.x1 + 4); x++) v[y * w + x] = 1; } // la ciudad y su entorno siempre se ven
  if (isCit(g)) { const A = S.CIT.arena; for (let y = Math.max(0, A.y - 5); y <= Math.min(h - 1, A.y + 5); y++) for (let x = Math.max(0, A.x - 5); x <= Math.min(w - 1, A.x + 5); x++) v[y * w + x] = 1; } // y la arena
  return v;
}

/* ---------- inventario, ciudad y equipo ---------- */
function cityZone(g, u) { // 0 = en el centro de una ciudad tuya, 1 = en su anillo de 3×3, null = fuera
  let d = null;
  for (const c of g.cities) if (c.owner === u.o) { const k = cheb(c, u); if (k <= 1 && (d === null || k < d)) d = k; }
  return d;
}
const guardPvp = (g, u) => { const z = cityZone(g, u); return z === null ? 0 : S.CITY_GUARD.pvp[z]; };
const guardHDef = (g, u, c) => { const z = c && c.tg ? cityZone(g, u) : null; return z === null ? 0 : S.CITY_GUARD.hordeDef[z]; };
const guardHAtk = (g, u, c) => { const z = c && c.tg ? cityZone(g, u) : null; return z === null ? 0 : S.CITY_GUARD.hordeAtk[z]; };
function cartNear(g, u) { // estación de suministros: una carreta tuya a 1 casilla (la carreta no se sirve a sí misma)
  if (u.cart || u.sm) return null;
  for (const v of g.units) if (v.cart && v.o === u.o && v !== u && cheb(u, v) <= 1 && !v.dg) return v;
  return null;
}
function stationOf(g, u) { // ciudad cercana o, si no, carreta cercana (almacén = su carga)
  const c = cityNear(g, u); if (c) return c;
  const v = cartNear(g, u); return v ? { st: v.inv, cartU: v, name: v.name } : null;
}
function cityNear(g, u) {
  if (isCit(g)) { const cc = citCity(g); return cc && citAtCity(g, u) ? cc : null; } // en la Ciudadela, estar dentro de las murallas es estar en la ciudad
  for (const c of g.cities) if (c.owner === u.o && cheb(u, c) <= 1) return c;
  if (g.cfg.mode === 'laberinto' && u.dg) { // en el laberinto, junto a la vela de un aliado usas tu propio almacén (el de tus velas)
    const near = g.cities.find(c => c.vela && c.owner !== u.o && c.dg === u.dg && cheb(u, c) <= 1);
    if (near) return g.cities.find(c => c.vela && c.owner === u.o && c.dg === u.dg) || g.cities.find(c => c.vela && c.owner === u.o) || null;
  }
  return null;
}
function doLetGo(g, p, u) { // v1.81: dejar ir a una unidad viva dentro de tu ciudad; recuperas alma, acero y todo su equipo
  if (u.o !== p.id || u.gr || u.cart || u.sg || u.bld) return 'Esa unidad no se puede dejar ir';
  if (u.hero) return 'Tu protagonista no se puede dejar ir';
  if (g.cfg.mode === 'uno') return 'En el reto de una unidad no puedes dejar ir a tu única unidad';
  const c = cityNear(g, u); if (!c || u.dg) return 'Debe estar dentro de tu ciudad (junto a ella, o dentro de la muralla en la Ciudadela)';
  if (g.units.filter(x => x.o === p.id && !isAux(x)).length <= 1) return 'No puedes dejar ir a tu última unidad';
  for (const s of g.units) if (s.sm && s.sm.by === u.id) g.units.splice(g.units.indexOf(s), 1);
  const lv = u.lv || 1, L = S.LETGO, alma = Math.max(1, Math.floor(lv / L.alma)), acero = Math.max(1, Math.floor(lv * L.acero));
  depositAll(g, u, c); for (const k in (u.eq || {})) if (u.eq[k]) c.st.it.push(u.eq[k]); u.eq = {};
  c.st.m.alma = (c.st.m.alma || 0) + alma; c.st.m.acero = (c.st.m.acero || 0) + acero;
  for (const k of Object.keys(g.pairs || {})) { const [a, b] = k.split('-').map(Number); if (a === u.id || b === u.id) delete g.pairs[k]; }
  g.units.splice(g.units.indexOf(u), 1); touch(g);
  return { msg: `${u.name} se despide con gratitud: +${alma} 👻 alma y +${acero} acero (y su equipo queda en el almacén)` };
}
function depositAll(g, u, c) {
  if (c.cartU) { // la carreta tiene capacidad limitada
    const cu = c.cartU;
    for (const m of Object.keys(u.inv.m)) { const n = Math.min(u.inv.m[m], capOf(cu) - invW(cu)); if (n <= 0) break; cu.inv.m[m] = (cu.inv.m[m] || 0) + n; u.inv.m[m] -= n; if (!u.inv.m[m]) delete u.inv.m[m]; }
    while (u.inv.it.length && invW(cu) + 2 <= capOf(cu)) cu.inv.it.push(u.inv.it.shift());
    return;
  }
  for (const m in u.inv.m) c.st.m[m] = (c.st.m[m] || 0) + u.inv.m[m];
  u.inv.m = {};
  for (const it of u.inv.it) c.st.it.push(it);
  u.inv.it = [];
}
function doEquip(g, u, itemId) {
  const i = u.inv.it.findIndex(x => x.id === itemId);
  if (i < 0) return 'Ese objeto no está en la mochila';
  const it = u.inv.it[i], k = K[it.k], slot = k.slot;
  if (slot === 'escudo' && u.eq.arma && K[u.eq.arma.k].two) return 'Tu arma usa las dos manos: quítala para usar escudo';
  u.inv.it.splice(i, 1);
  const old = u.eq[slot];
  if (old) u.inv.it.push(old);
  u.eq[slot] = it;
  if (slot === 'mochila' && invW(u) > capOf(u)) { u.eq[slot] = old; if (old) u.inv.it.pop(); u.inv.it.splice(i, 0, it); return 'La mochila actual tiene demasiada carga para cambiarla por una más pequeña'; }
  if (slot === 'arma' && k.two && u.eq.escudo) { u.inv.it.push(u.eq.escudo); delete u.eq.escudo; }
  return null;
}
function doUnequip(g, u, slot) {
  const it = u.eq[slot];
  if (!it) return 'Nada equipado ahí';
  if (invW(u) + 2 > capOf(u)) return 'Mochila llena';
  if (slot === 'mochila' && invW(u) + 2 > INV_CAP) return 'Vacía algo de carga antes de quitarte la mochila';
  delete u.eq[slot]; u.inv.it.push(it);
  return null;
}
const isKing = (g, pid) => g.cfg.mode === 'rey' && g.king === pid;
function beastCost(g, city, kind) {
  const c = Object.assign({}, S.KING.beasts[kind].cost), L = (city && city.b && city.b.cuartel) || 0;
  if (L) for (const k in c) c[k] = Math.max(1, Math.ceil(c[k] * (1 - 0.2 * L)));
  return holyCost(city, c);
}
function newBeast(g, owner, x, y, kind) {
  const u = newUnit(g, owner, x, y); u.bs = kind; u.name = S.CREATURES[kind].n + ' ' + (g.units.filter(v => v.o === owner && v.bs === kind).length);
  return u;
}
function recruitCost(g, pid, city) {
  if (g.cfg.mode === 'civ') return civCost(g, pid, 'garrote', city);
  if (isKing(g, pid)) return beastCost(g, city, 'lobo');
  const n = Math.min(g.units.filter(u => u.o === pid).length, isCit(g) ? 24 : 999);
  const c = { cuero: 2 + n, hueso: 2 + Math.floor(n / 2) };
  if (n >= 6) c.hierro = n - 4;
  const L = (city && city.b && city.b.cuartel) || 0;
  if (L) for (const k in c) c[k] = Math.max(1, Math.ceil(c[k] * (1 - 0.2 * L)));
  return holyCost(city, c);
}
/* ---------- invocaciones (invocador y nigromante) ---------- */
const summonsOf = (g, o) => g.units.filter(x => x.o === o && x.sm);
const summonsBy = (g, u) => g.units.filter(x => x.sm && x.sm.by === u.id); // el límite es por invocador/nigromante, no por jugador
function summonCity(g, u) {
  let best = null, bd = 99;
  for (const c of g.cities) if (c.owner === u.o) { const d = cheb(u, c); if (d <= S.SUMMON.range && d < bd) { best = c; bd = d; } }
  return best;
}
function summonInfo(g, u) {
  const cl = u.cls && S.CLASSES[u.cls];
  if (u.sm || !cl || !cl.summons || g.cfg.mode === 'uno') return null;
  const c = summonCity(g, u);
  return { n: summonsBy(g, u).length, max: S.SUMMON.max, near: !!c, bones: c ? (c.st.m.hueso || 0) : 0, opts: cl.summons.map(k => ({ k, cost: holyCost(c, S.SUMMON.cost[k]) })) };
}
function doSummon(g, u, k) {
  if (g.cfg.mode === 'uno') return 'En el reto de una unidad no se puede invocar';
  const cl = u.cls && S.CLASSES[u.cls];
  if (u.sm || !cl || !cl.summons || !cl.summons.includes(k)) return 'Tu clase no puede invocar eso';
  if (summonsBy(g, u).length >= S.SUMMON.max) return `${u.name} ya tiene ${S.SUMMON.max} invocaciones (el máximo por invocador)`;
  const c = summonCity(g, u);
  if (!c) return `Debes estar a ${S.SUMMON.range} casillas o menos de una ciudad tuya`;
  const cost = holyCost(c, S.SUMMON.cost[k]);
  if (!canAfford(c.st.m, cost)) return 'Faltan huesos en el almacén de la ciudad: ' + fmtMats(cost);
  const ix = idx(g); let spot = null;
  for (let r = 1; r <= 2 && !spot; r++) for (let dy = -r; dy <= r && !spot; dy++) for (let dx = -r; dx <= r && !spot; dx++) {
    const x = u.x + dx, y = u.y + dy;
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== r || !inB(g, x, y)) continue;
    const key = y * g.map.w + x;
    if (!'gfhd'.includes(terrAt(g, x, y)) || ix.U.has(key) || ix.C.has(key) || ix.T.has(key)) continue;
    spot = { x, y };
  }
  if (!spot) return 'No hay espacio libre junto a la unidad';
  spend(c.st.m, cost);
  const d = S.CREATURES[k], s = newUnit(g, u.o, spot.x, spot.y);
  s.name = d.n + ' de ' + u.name.slice(0, 10); s.sm = { k, by: u.id }; s.pts = 0; s.lv = u.lv;
  s.hp = eff(g, s).maxHp; s.mp = 0; s.at = 0; s.moved = true; s.acted = true;
  ev(g, `🔮 ${u.name} invoca a ${d.n} (${cost.hueso} huesos).`, [u.o], 'summon');
  return null;
}
/* ---------- carreta: almacén móvil, una por ciudad ---------- */
const cartOf = (g, c) => g.units.find(u => u.cart && u.cart.c === c.id);
function doCart(g, p, c) {
  if (g.cfg.mode === 'uno') return 'En el reto de una unidad no hay carretas';
  if (cartOf(g, c)) return 'Esta ciudad ya tiene su carreta';
  if (!canAfford(c.st.m, S.CART.cost)) return 'Faltan materiales en el almacén: ' + fmtMats(S.CART.cost);
  const ix = idx(g); let spot = null;
  for (let r = 1; r <= 2 && !spot; r++) for (let dy = -r; dy <= r && !spot; dy++) for (let dx = -r; dx <= r && !spot; dx++) {
    const x = c.x + dx, y = c.y + dy;
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== r || !inB(g, x, y)) continue;
    const k = y * g.map.w + x;
    if (!'gfhd'.includes(terrAt(g, x, y)) || ix.U.has(k) || ix.C.has(k) || ix.T.has(k)) continue;
    spot = { x, y };
  }
  if (!spot) return 'No hay espacio libre junto a la ciudad';
  spend(c.st.m, S.CART.cost);
  const u = newUnit(g, p.id, spot.x, spot.y);
  u.name = 'Carreta de ' + c.name.slice(0, 10); u.cart = { c: c.id }; u.pts = 0; u.hp = S.CART.hp; u.mp = 0; u.at = 0; u.moved = true; u.acted = true;
  ev(g, `🛒 ${c.name} construye una carreta (almacén móvil de ${S.CART.cap} de capacidad).`, [p.id], 'city');
  return null;
}
/* ---------- mundo abierto fase 2: protección de novato, jefes mundiales y gremios ---------- */
const protLeft = (g, pid) => { if (g.cfg.mode !== 'mundo') return 0; const p = g.players[pid]; return p && p.prot > g.turn ? p.prot - g.turn : 0; };
const guildOf = (g, pid) => { const p = g.players[pid]; return p && p.gd && g.guilds ? g.guilds.find(x => x.id === p.gd) || null : null; };
function wbTick(g) { // cada cierto tiempo aparece un jefe gigante en las tierras salvajes: quien lo dañe se lleva recompensa
  const W = S.WORLD.wb; g.wb = g.wb || { next: g.turn + W.first };
  const cur = g.creatures.find(c => c.wb);
  if (cur) {
    if (g.turn >= cur.wbEnd) { removeCreature(g, cur); g.wb.next = g.turn + W.every; ev(g, `🌋 El jefe mundial ${S.CREATURES[cur.t].n} se retira a las profundidades. Volverá a aparecer en ${W.every} turnos.`, null, 'boss'); }
    return;
  }
  if (g.turn < g.wb.next || !g.players.some(p => p.alive)) return;
  const pos = freeLandTile(g, 10, 10, 2) || freeLandTile(g, 8, 8) || freeLandTile(g, 4, 4); if (!pos) return;
  const type = pick(g, S.BOSS_IDS()), lv = Math.max(1, Math.round(S.CREATURES[type].max * (0.8 + 0.2 * rng(g)))); // del 80% al 100% del nivel máximo de la criatura
  const c = spawnCreature(g, type, pos.x, pos.y, lv); c.wb = 1; c.wbEnd = g.turn + W.stay; c.hp = cstats(c, g).mhp; touch(g);
  g.wb.next = g.turn + W.every;
  ev(g, `🌋 ¡JEFE MUNDIAL! ${S.CREATURES[type].n} (nivel ${c.lv}, ${cstats(c, g).mhp} de vida) ha aparecido ${dirText(g, pos)} del mapa, en (${pos.x}, ${pos.y}). Todos los que le hagan daño reciben recompensa. Se retira en ${W.stay} turnos.`, null, 'boss');
  botAnyTalk(g, 'boss', { b: S.CREATURES[type].n }, 0.6);
}
function wbReward(g, c) { // al caer el jefe mundial, todos los que lo dañaron cobran en su ciudad (más cuanto más daño)
  const W = S.WORLD.wb, pt = c.pt || {}, ids = Object.keys(pt).map(Number).filter(id => g.players[id] && pt[id] > 0).sort((a, b) => pt[b] - pt[a]);
  const tot = ids.reduce((a, id) => a + pt[id], 0) || 1;
  ids.forEach((id, i) => {
    const city = g.cities.filter(x => x.owner === id).sort((a, b) => (b.cap ? 1 : 0) - (a.cap ? 1 : 0))[0], share = pt[id] / tot, mats = {};
    for (const m in W.reward) mats[m] = Math.max(1, Math.round(W.reward[m] * (1 + share)));
    const gk = rollGem(g, 0.9); mats[gk] = (mats[gk] || 0) + 1;
    const best = g.units.filter(u => u.o === id && !isAux(u) && !u.bs).sort((a, b) => b.lv - a.lv)[0]; if (best) gainXp(g, best, 40 + 4 * c.lv);
    if (city) { for (const m in mats) city.st.m[m] = (city.st.m[m] || 0) + mats[m]; if (i === 0) city.st.it.push(rareItem(g, { w: [0, 10, 30, 35, 25], t5: 0.4 })); }
    ev(g, `🌋 Recompensa del jefe mundial (${Math.round(share * 100)}% del daño): ${fmtMats(mats)}${i === 0 ? ' y un objeto raro' : ''}${city ? ' en ' + city.name : ' (no tienes ciudad donde recibirlo)'}.`, [id], 'loot');
  });
  g.wb = g.wb || {}; g.wb.next = g.turn + W.every;
  ev(g, `🌋 ¡El jefe mundial ${S.CREATURES[c.t].n} ha caído! ${ids.length} jugador${ids.length === 1 ? '' : 'es'} reciben recompensa${ids.length ? '; mayor daño: ' + g.players[ids[0]].name : ''}.`, null, 'boss');
}
function guildPact(g, a, b, on) { const key = pkey(a, b); if (on) { g.dip[key] = 'alianza'; delete g.brk[key]; g.props = g.props.filter(x => pkey(x.from, x.to) !== key); } else delete g.dip[key]; }
function guildSay(g, gd, text) { ev(g, text, gd.m.slice(), 'dip'); }
function leaveGuild(g, gd, p, kicked) {
  gd.m = gd.m.filter(x => x !== p.id); p.gd = null;
  for (const o of gd.m) guildPact(g, p.id, o, false);
  if (!gd.m.length) { g.guilds = g.guilds.filter(x => x !== gd); ev(g, `🏰 El gremio [${gd.tag}] ${gd.n} se disuelve.`, [p.id], 'dip'); return; }
  if (gd.lead === p.id) gd.lead = gd.m[0];
  guildSay(g, gd, `🏰 ${p.name} ${kicked ? 'es expulsado del' : 'deja el'} gremio [${gd.tag}].${gd.lead !== p.id && !kicked ? '' : ''}`);
  if (kicked) ev(g, `🏰 Te expulsaron del gremio [${gd.tag}] ${gd.n}.`, [p.id], 'dip');
}
function doGuild(g, p, m) {
  if (g.cfg.mode !== 'mundo') return 'Los gremios solo existen en el mundo abierto';
  g.guilds = g.guilds || [];
  const gd = guildOf(g, p.id), G = S.WORLD.guild, clean = (x, n) => String(x === undefined ? '' : x).replace(/<[^>]*>/g, '').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
  switch (m.d) {
    case 'create': {
      if (gd) return 'Ya estás en un gremio';
      const n = clean(m.n, 16), tag = clean(m.t, 8).replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 4);
      if (n.length < 3) return 'El nombre debe tener al menos 3 letras';
      if (tag.length < 2) return 'La etiqueta debe tener de 2 a 4 letras o números';
      if (g.guilds.some(x => x.tag === tag || x.n.toLowerCase() === n.toLowerCase())) return 'Ya existe un gremio con ese nombre o etiqueta';
      const id = g.nid++; g.guilds.push({ id, n, tag, lead: p.id, m: [p.id], inv: [] }); p.gd = id; touch(g);
      ev(g, `🏰 Fundas el gremio [${tag}] ${n}. Invita a otros jugadores desde el menú 🌍: los miembros son aliados permanentes y comparten visión.`, [p.id], 'dip');
      return { msg: `Gremio [${tag}] ${n} fundado` };
    }
    case 'invite': {
      if (!gd) return 'No tienes gremio'; if (gd.lead !== p.id) return 'Solo el líder puede invitar';
      const to = g.players[m.to | 0]; if (!to || to === p || !to.alive || to.bot) return 'Jugador no válido';
      if (to.gd) return 'Ese jugador ya está en un gremio';
      if (gd.m.length >= G.max) return `El gremio está lleno (máx. ${G.max})`;
      if (!gd.inv.includes(to.id)) gd.inv.push(to.id);
      ev(g, `🏰 ${p.name} te invita al gremio [${gd.tag}] ${gd.n}. Acepta desde el menú 🌍.`, [to.id], 'dip', true);
      return { msg: 'Invitación enviada' };
    }
    case 'accept': {
      if (gd) return 'Ya estás en un gremio';
      const t = g.guilds.find(x => x.id === (m.id | 0)); if (!t || !t.inv.includes(p.id)) return 'Esa invitación ya no es válida';
      if (t.m.length >= G.max) return 'El gremio está lleno';
      for (const o of t.m) guildPact(g, p.id, o, true);
      t.m.push(p.id); t.inv = t.inv.filter(x => x !== p.id); p.gd = t.id; touch(g);
      guildSay(g, t, `🏰 ${p.name} se une al gremio [${t.tag}] ${t.n}.`);
      return { msg: `Ahora eres del gremio [${t.tag}] ${t.n}` };
    }
    case 'decline': { const t = g.guilds.find(x => x.id === (m.id | 0)); if (t) t.inv = t.inv.filter(x => x !== p.id); return { msg: 'Invitación rechazada' }; }
    case 'empire': {
      if (!gd || gd.lead !== p.id) return 'Solo el líder del gremio puede proclamar un imperio';
      if (gd.emp) return 'Ya sois el imperio ' + gd.emp;
      const nm = clean(m.n, 24); if (nm.length < 3) return 'El imperio necesita un nombre de al menos 3 letras';
      if (govCount(g, gd) < GOV.minEmp) return `Para proclamar un imperio, el gremio debe gobernar ${GOV.minEmp} provincias (ahora ${govCount(g, gd)})`;
      if (g.guilds.some(x => x.emp && x.emp.toLowerCase() === nm.toLowerCase())) return 'Ya existe un imperio con ese nombre';
      gd.emp = nm; touch(g); guildSay(g, gd, `🏛️ ¡${p.name} proclama el imperio ${nm}! Sus gobernadores cobran +${GOV.empBonus} de tributo.`);
      return { msg: `Imperio ${nm} proclamado` };
    }
    case 'leave': { if (!gd) return 'No tienes gremio'; leaveGuild(g, gd, p, false); touch(g); return { msg: 'Has dejado el gremio' }; }
    case 'kick': {
      if (!gd || gd.lead !== p.id) return 'Solo el líder puede expulsar';
      const t = g.players[m.to | 0]; if (!t || t === p || !gd.m.includes(t.id)) return 'Ese jugador no es del gremio';
      leaveGuild(g, gd, t, true); touch(g); return { msg: `${t.name} expulsado` };
    }
  }
  return 'Acción de gremio desconocida';
}
/* ---------- asedios: muralla con vida, brechas, cercos y máquinas de asedio ---------- */
const siegeOn = g => g.cfg.siege === 'si';
const wallMax = c => { const L = (c.b && c.b.muralla) || 0; return L ? S.SIEGE.wall[L - 1] : 0; };
const wallHp = c => { const m = wallMax(c); return m ? (c.wh === undefined ? m : Math.max(0, Math.min(m, c.wh))) : 0; };
const wallUp = (g, c) => siegeOn(g) ? wallHp(c) > 0 : !!(c.b && c.b.muralla);
function freeSpotNear(g, x0, y0, rmax) {
  const ix = idx(g);
  for (let r = 1; r <= (rmax || 2); r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    const x = x0 + dx, y = y0 + dy;
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== r || !inB(g, x, y)) continue;
    const k = y * g.map.w + x;
    if (!'gfhd'.includes(terrAt(g, x, y)) || ix.U.has(k) || ix.C.has(k) || ix.T.has(k)) continue;
    return { x, y };
  }
  return null;
}
function neutralLoot(g, u, c, p) { // capturar una aldea neutral por primera vez: una construcción al azar y un soldado de nivel 3
  if (g.cfg.mode === 'uno') return;
  c.b = c.b || {};
  const opts = S.BUILD_ORDER.filter(k => (k !== 'asedio' || siegeOn(g)) && !S.BUILDINGS[k].civ && !c.b[k]);
  let txt = '';
  if (opts.length) { const k = pick(g, opts); c.b[k] = 1; txt = `${S.BUILDINGS[k].e} ${S.BUILDINGS[k].n} (nivel 1)`; }
  let un = '';
  const spot = !isKing(g, u.o) && g.units.filter(x => x.o === u.o && !isAux(x)).length < BREED_MAX ? freeSpotNear(g, c.x, c.y, 2) : null;
  if (spot) { const nu = newUnit(g, u.o, spot.x, spot.y); nu.lv = 3; nu.pts = 3; nu.hp = eff(g, nu).maxHp; nu.moved = true; nu.acted = true; nu.mp = 0; nu.at = 0; un = `${nu.name} (nivel 3)`; }
  if (txt || un) ev(g, `🎁 Los aldeanos de ${c.name} te reciben con regalos${txt ? ': ' + txt : ''}${un ? (txt ? ' y ' : ': ') + 'un nuevo soldado, ' + un : ''}.`, [u.o], 'city');
  touch(g);
}
const hostileTo = (g, a, b) => a !== b && !pactOf(g, a, b) && !protLeft(g, a) && !protLeft(g, b);
function doSiegeUnit(g, p, c, k) {
  if (!siegeOn(g)) return 'Los asedios están desactivados en esta partida';
  if (g.cfg.mode === 'uno') return 'En el reto de una unidad no hay máquinas de asedio';
  if (isKing(g, p.id)) return 'El Rey Demonio solo recluta bestias';
  const D = S.SIEGE[k]; if (!D || !D.cost) return 'Máquina desconocida';
  if (!c.b || (c.b.asedio || 0) < D.lv) return `Necesitas el Taller de asedio nivel ${D.lv}`;
  if ((c.sg || 0) >= 1) return 'La ciudad está en cerco';
  if (g.units.filter(x => x.sg && x.sg.c === c.id).length >= S.SIEGE.maxPerCity) return `Esta ciudad ya tiene ${S.SIEGE.maxPerCity} máquinas de asedio`;
  if (!canAfford(c.st.m, D.cost)) return 'Faltan materiales en el almacén: ' + fmtMats(D.cost);
  const spot = freeSpotNear(g, c.x, c.y, 2); if (!spot) return 'No hay espacio libre junto a la ciudad';
  spend(c.st.m, D.cost);
  const u = newUnit(g, p.id, spot.x, spot.y);
  u.name = D.n + ' de ' + c.name.slice(0, 10); u.sg = { k, c: c.id }; u.pts = 0; u.hp = D.hp; u.mp = 0; u.at = 0; u.moved = true; u.acted = true;
  ev(g, `${D.e} ${c.name} construye ${k === 'ram' ? 'un' : 'una'} ${D.n.toLowerCase()}.`, [p.id], 'city');
  return null;
}
function doSiegeWall(g, u, cid) {
  if (!u.sg) return 'Solo las máquinas de asedio rompen murallas';
  if (!siegeOn(g)) return 'Los asedios están desactivados en esta partida';
  const c = g.cities.find(x => x.id === cid); if (!c || c.owner === null || c.owner === u.o) return 'Objetivo no válido';
  if (pactOf(g, u.o, c.owner)) return `Tienes un pacto con ${g.players[c.owner].name}`;
  if (protLeft(g, c.owner)) return `${g.players[c.owner].name} está bajo protección de novato`;
  if (protLeft(g, u.o)) return 'Estás bajo protección de novato: no puedes atacar a jugadores';
  if (!c.b || !c.b.muralla) return 'Esa ciudad no tiene muralla: entra directamente';
  if (wallHp(c) <= 0) return 'La muralla ya está rota: ¡entra!';
  if (u.at <= 0) return 'Esta máquina ya no tiene ataques este turno';
  const D = S.SIEGE[u.sg.k], inR = d => d - 1 >= D.min && d - 1 <= D.range;
  if (!inR(cheb(u, c))) {
    const r = S.reach(envFor(g, u), u.x, u.y, u.mp); let best = null;
    for (const [k, v] of r) { if (!v.end) continue; const x = k % g.map.w, y = (k - x) / g.map.w; if (inR(cheb({ x, y }, c)) && (!best || v.c < best.c)) best = { x, y, c: v.c }; }
    if (!best) return 'Colócate más cerca (ariete: pegado a la muralla; catapulta: a 3–4 casillas del centro)';
    const err = doMove(g, u, best.x, best.y); if (err) return err;
  }
  const was = wallHp(c), now = Math.max(0, was - D.wall);
  c.wh = now; u.at--; u.mp = 0; u.acted = true; touch(g);
  const pw = g.players[c.owner]; if (pw.wr) pw.wr[u.o] = g.turn; botNote(g, pw, u.o, 'gr', now <= 0 ? 3 : 1);
  if (now <= 0) { ev(g, `💥 ¡${g.players[u.o].name} abre una brecha en la muralla de ${c.name}!`, null, 'city'); return { msg: `¡Brecha en la muralla de ${c.name}! Ya se puede entrar.` }; }
  ev(g, `🧱 ${g.players[u.o].name} golpea la muralla de ${c.name} (−${D.wall}, quedan ${now}/${wallMax(c)}).`, [c.owner], 'phit');
  return { msg: `${u.name} golpea la muralla (−${D.wall}). Quedan ${now}/${wallMax(c)}.` };
}
function doRepair(g, p, c) {
  if (!siegeOn(g)) return 'Los asedios están desactivados en esta partida';
  const m = wallMax(c); if (!m) return 'Esta ciudad no tiene muralla';
  if (wallHp(c) >= m) return 'La muralla está entera';
  if (c.rep === g.turn) return 'Ya reparaste la muralla este turno';
  const L = c.b.muralla, cost = {}; for (const k in S.SIEGE.repair) cost[k] = S.SIEGE.repair[k] * L;
  if (!canAfford(c.st.m, cost)) return 'Faltan materiales en el almacén: ' + fmtMats(cost);
  spend(c.st.m, cost); c.wh = Math.min(m, wallHp(c) + Math.ceil(m / 2)); c.rep = g.turn; if (c.wh >= m) delete c.wh; touch(g);
  return null;
}
function siegeTick(g) {
  if (!siegeOn(g)) return;
  for (const c of g.cities) {
    if (c.owner === null) continue;
    const own = g.players[c.owner]; if (!own) continue;
    const foes = g.units.filter(v => v.o !== c.owner && !v.cart && !v.dg && hostileTo(g, c.owner, v.o) && cheb(v, c) <= S.SIEGE.besiege.dist);
    const was = c.sg || 0;
    if (foes.length >= S.SIEGE.besiege.min) {
      const fed = g.units.some(v => v.cart && v.o === c.owner && cheb(v, c) <= 2);
      if (!fed) c.sg = was + 1; else c.sg = Math.max(1, was);
      if (!was) ev(g, `🔒 ${c.name} está en cerco: no produce ni recluta mientras la rodeen.`, [c.owner], 'city');
    } else if (was) { c.sg = was - 1 || 0; if (!c.sg) delete c.sg; }
    if ((c.sg || 0) >= S.SIEGE.hunger) {
      let n = 0;
      for (const v of g.units) if (v.o === c.owner && !v.cart && cheb(v, c) <= 1) { const m = eff(g, v).maxHp, d = Math.max(1, Math.round(m * S.SIEGE.hungerHp)); if (v.hp > 1) { v.hp = Math.max(1, v.hp - d); n++; } }
      if (n) ev(g, `🍞 Hambre en ${c.name}: las unidades dentro pierden fuerzas (${c.sg} turnos de cerco). Una carreta cerca lo evita.`, [c.owner], 'city');
    }
    const m = wallMax(c);
    if (m && c.wh !== undefined && c.wh > 0 && c.wh < m && !c.sg) { c.wh = Math.min(m, c.wh + Math.ceil(m * S.SIEGE.regen)); if (c.wh >= m) delete c.wh; }
    const L = (c.b && c.b.atalaya) || 0;
    if (L) { // las atalayas disparan a las máquinas de asedio cercanas (y a cualquier enemigo si la ciudad está en cerco)
      const R = S.SIEGE.towerRange + L, tg = g.units.filter(v => hostileTo(g, c.owner, v.o) && v.o !== c.owner && cheb(v, c) <= R && !v.dg && (v.sg || c.sg)).sort((a, b) => (b.sg ? 1 : 0) - (a.sg ? 1 : 0) || cheb(a, c) - cheb(b, c))[0];
      if (tg) {
        const d = calcDamage(S.SIEGE.tower * L, eff(g, tg).def, 0); tg.hp -= d; touch(g);
        ev(g, `🔭 Las atalayas de ${c.name} disparan a ${tg.name} (−${d}).`, [tg.o, c.owner], 'phit');
        if (tg.hp <= 0) killUnit(g, tg, { city: c });
      }
    }
  }
}
function siegeInfo(g, c) { // datos públicos de la muralla y del cerco de una ciudad para el cliente
  if (!siegeOn(g)) return {};
  const m = wallMax(c); return m ? { wm: m, wh: wallHp(c), sg: c.sg || 0 } : { sg: c.sg || 0 };
}
/* ---------- taller del constructor: carreteras y estaciones de suministros ---------- */
const builderOf = (g, c) => g.units.find(u => u.bld && u.bld.c === c.id);
function doBuilder(g, p, c) {
  if (g.cfg.mode === 'uno') return 'En el reto de una unidad no hay constructores';
  if (!c.b || !c.b.taller) return 'Construye primero el Taller del constructor';
  if (builderOf(g, c)) return 'Esta ciudad ya tiene su constructor';
  if (!canAfford(c.st.m, S.BUILDER.cost)) return 'Faltan materiales en el almacén: ' + fmtMats(S.BUILDER.cost);
  const ix = idx(g); let spot = null;
  for (let r = 1; r <= 2 && !spot; r++) for (let dy = -r; dy <= r && !spot; dy++) for (let dx = -r; dx <= r && !spot; dx++) {
    const x = c.x + dx, y = c.y + dy;
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== r || !inB(g, x, y)) continue;
    const k = y * g.map.w + x;
    if (!'gfhd'.includes(terrAt(g, x, y)) || ix.U.has(k) || ix.C.has(k) || ix.T.has(k)) continue;
    spot = { x, y };
  }
  if (!spot) return 'No hay espacio libre junto a la ciudad';
  spend(c.st.m, S.BUILDER.cost);
  const u = newUnit(g, p.id, spot.x, spot.y);
  u.name = 'Constructor de ' + c.name.slice(0, 10); u.bld = { c: c.id }; u.pts = 0; u.hp = S.BUILDER.hp; u.mp = 0; u.at = 0; u.moved = true; u.acted = true;
  ev(g, `👷 ${c.name} contrata a un constructor: traza carreteras${c.b.taller >= 2 ? ' y estaciones de suministros' : ''}.`, [p.id], 'city');
  return null;
}
const stationNear = (g, c) => { // ¿hay una estación de suministros a 2 casillas o menos de la ciudad?
  if (!g.rd) return false; const w = g.map.w, N = S.BUILDER.near;
  for (let dy = -N - 1; dy <= N + 1; dy++) for (let dx = -N - 1; dx <= N + 1; dx++) { const x = c.x + dx, y = c.y + dy; if (inB(g, x, y) && g.rd[y * w + x] === 2) return true; }
  return false;
};
function unlinkCity(g, c) { // la ciudad deja de compartir inventario (si era la última, se queda con el inventario común)
  if (!c.nl) return;
  const o = c.nl - 1, net = g.nets && g.nets[o], rest = g.cities.filter(x => x !== c && x.nl === c.nl && x.owner === o).length;
  delete c.st; c.st = (rest || c.owner !== o) ? { m: {}, it: [] } : (net || { m: {}, it: [] });
  if (!rest && g.nets) delete g.nets[o];
  delete c.nl;
}
function relinkStores(g) { // las ciudades de un mismo dueño con estación de suministros comparten un único inventario
  g.nets = g.nets || {}; g.rd = g.rd || {};
  const want = {};
  for (const c of g.cities) if (c.owner !== null && (c.vela || stationNear(g, c))) (want[c.owner] = want[c.owner] || []).push(c); // las velas de un jugador siempre comparten almacén
  for (const c of g.cities) if (c.nl && !(want[c.nl - 1] && want[c.nl - 1].length >= 2 && c.owner === c.nl - 1)) unlinkCity(g, c);
  for (const o in want) {
    const L = want[o]; if (L.length < 2) continue;
    const net = g.nets[o] = g.nets[o] || { m: {}, it: [] };
    for (const c of L) {
      const d = Object.getOwnPropertyDescriptor(c, 'st');
      if (d && d.get) continue;
      if (c.nl !== +o + 1) { const own = c.st; if (own) { for (const m in own.m) net.m[m] = (net.m[m] || 0) + own.m[m]; for (const it of own.it) net.it.push(it); } }
      delete c.st; c.nl = +o + 1;
      Object.defineProperty(c, 'st', { get() { return g.nets[o]; }, configurable: true, enumerable: false });
    }
  }
}
function doRoad(g, p, u) {
  const c = g.cities.find(x => x.id === u.bld.c); if (!c || c.owner !== p.id || !c.b || !c.b.taller) return 'El taller de este constructor ya no es tuyo';
  if (u.bt === g.turn) return 'Ya construiste algo este turno';
  if (u.dg) return 'No se construye en mazmorras';
  const k = u.y * g.map.w + u.x, ix = idx(g);
  if (!'gfhd'.includes(terrAt(g, u.x, u.y)) || ix.T.has(k)) return 'Aquí no se puede trazar una carretera';
  g.rd = g.rd || {}; if (g.rd[k]) return 'Aquí ya hay una carretera';
  if (!canAfford(c.st.m, S.BUILDER.road)) return 'Faltan materiales en ' + c.name + ': ' + fmtMats(S.BUILDER.road);
  spend(c.st.m, S.BUILDER.road); g.rd[k] = 1; u.bt = g.turn; touch(g);
  return null;
}
function doStation(g, p, u) {
  const c = g.cities.find(x => x.id === u.bld.c); if (!c || c.owner !== p.id || !c.b || !c.b.taller) return 'El taller de este constructor ya no es tuyo';
  if (c.b.taller < 2) return 'Necesitas el Taller del constructor nivel 2';
  if (u.bt === g.turn) return 'Ya construiste algo este turno';
  const k = u.y * g.map.w + u.x;
  if (!g.rd || g.rd[k] !== 1) return 'La estación se levanta sobre una carretera: traza una primero';
  const near = g.cities.filter(x => x.owner === p.id && cheb(x, u) <= S.BUILDER.near + 1).sort((a, b) => cheb(a, u) - cheb(b, u))[0];
  if (!near) return 'La estación debe estar a ' + S.BUILDER.near + ' casillas o menos de una ciudad tuya';
  if (!canAfford(c.st.m, S.BUILDER.station)) return 'Faltan materiales en ' + c.name + ': ' + fmtMats(S.BUILDER.station);
  spend(c.st.m, S.BUILDER.station); g.rd[k] = 2; u.bt = g.turn; touch(g);
  const before = g.cities.filter(x => x.nl).length; relinkStores(g);
  const linked = g.cities.filter(x => x.owner === p.id && x.nl).length;
  ev(g, `📦 Estación de suministros junto a ${near.name}.` + (linked >= 2 ? ` ${linked} ciudades comparten ahora el inventario.` : ' Levanta otra junto a una segunda ciudad para unir sus inventarios.'), [p.id], 'city');
  return null;
}
function doConvert(g, p, c, from, n) { // trueque: N veces (tasa de materiales) → N del material superior
  const r = S.CONVERT.find(x => x.from === from); if (!r) return 'Ese material no se puede convertir';
  const have = c.st.m[from] || 0, max = Math.floor(have / r.rate); n = Math.min(Math.max(n | 0, 0), max, 5000);
  if (n < 1) return `Hacen falta ${r.rate} de ${S.MATS[from].n} para obtener 1 de ${S.MATS[r.to].n}`;
  c.st.m[from] -= n * r.rate; if (c.st.m[from] <= 0) delete c.st.m[from];
  c.st.m[r.to] = (c.st.m[r.to] || 0) + n; touch(g);
  return { n, cost: n * r.rate, from, to: r.to };
}
function doRecruit(g, p, c, kind) {
  if (c.vela) return 'Las velas no reclutan: en el laberinto solo cuentas con tus unidades (puedes revivir a los caídos)';
  if (siegeOn(g) && (c.sg || 0) >= 1) return 'La ciudad está en cerco: no se puede reclutar';
  if (g.cfg.mode === 'mundo') return 'En el mundo abierto no se recluta: las unidades nuevas nacen por reproducción (junto a una ciudad tuya)';
  if (g.cfg.mode === 'uno') return 'En el reto de una unidad no se puede reclutar';
  if (g.cfg.mode === 'civ') return civRecruit(g, p, c, kind);
  if (isKing(g, p.id)) { // el Rey Demonio solo recluta bestias
    if (kind && !S.KING.beasts[kind]) return 'Esa bestia no existe';
    if (!kind) { const aff = Object.keys(S.KING.beasts).filter(k => canAfford(c.st.m, beastCost(g, c, k))); kind = aff.sort((a, b) => S.CREATURES[b].hp * S.CREATURES[b].dmg - S.CREATURES[a].hp * S.CREATURES[a].dmg)[0] || 'lobo'; }
    const nb = g.units.filter(u => u.o === p.id && !isAux(u)).length;
    if (nb >= maxUnitsOf(g)) return `Máximo ${maxUnitsOf(g)} unidades`;
    const bc = beastCost(g, c, kind);
    if (!canAfford(c.st.m, bc)) return 'Faltan materiales en el almacén: ' + fmtMats(bc);
    const ix0 = idx(g); let sp = null;
    for (let r = 1; r <= 2 && !sp; r++) for (let dy = -r; dy <= r && !sp; dy++) for (let dx = -r; dx <= r && !sp; dx++) {
      const x = c.x + dx, y = c.y + dy;
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r || !inB(g, x, y)) continue;
      const k2 = y * g.map.w + x;
      if (!'gfhd'.includes(terrAt(g, x, y)) || ix0.U.has(k2) || ix0.C.has(k2)) continue;
      if (ix0.T.has(k2) && !(x === c.x && y === c.y)) continue;
      sp = { x, y };
    }
    if (!sp) return 'No hay espacio libre alrededor de la ciudad';
    spend(c.st.m, bc);
    const b = newBeast(g, p.id, sp.x, sp.y, kind);
    if (c.b && c.b.cuartel >= 2) { b.lv = 2; b.pts = 2; }
    b.hp = eff(g, b).maxHp; b.mp = 0; b.at = 0;
    return null;
  }
  const n = g.units.filter(u => u.o === p.id && !isAux(u)).length;
  if (n >= maxUnitsOf(g)) return `Máximo ${maxUnitsOf(g)} unidades`;
  const cost = recruitCost(g, p.id, c);
  if (!canAfford(c.st.m, cost)) return 'Faltan materiales en el almacén: ' + fmtMats(cost);
  const w = g.map.w, ix = idx(g);
  let spot = null;
  for (let r = 1, R = c.cit ? 9 : 2; r <= R && !spot; r++) for (let dy = -r; dy <= r && !spot; dy++) for (let dx = -r; dx <= r && !spot; dx++) {
    const x = c.x + dx, y = c.y + dy;
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== r || !inB(g, x, y)) continue;
    const k = y * w + x;
    if (!'gfhd'.includes(terrAt(g, x, y)) || ix.U.has(k) || ix.C.has(k)) continue;
    if (ix.T.has(k) && !(x === c.x && y === c.y)) continue;
    spot = { x, y };
  }
  if (!spot) return 'No hay espacio libre alrededor de la ciudad';
  spend(c.st.m, cost);
  const u = newUnit(g, p.id, spot.x, spot.y);
  if (c.b && c.b.cuartel >= 2) { u.lv = 2; u.pts = 2; }
  u.mp = 0; u.at = 0; // llega cansada
  return null;
}
function doCraft(g, p, c, kind, tier) {
  if (!K[kind] || !(tier >= 1 && tier <= S.MAX_TIER)) return 'Receta inválida';
  if (c.crafts >= cityCrafts(c)) return 'Esta ciudad ya forjó el máximo este turno';
  const cost = S.recipe(kind, tier);
  if (!canAfford(c.st.m, cost)) return 'Faltan materiales: ' + fmtMats(cost);
  spend(c.st.m, cost);
  const it = { id: g.nid++, k: kind, t: tier };
  c.st.it.push(it); c.crafts++;
  return it;
}

function doUpgrade(g, c, itemId) {
  const it = c.st.it.find(x => x.id === itemId);
  if (!it) return 'Ese objeto no está en el almacén';
  if (it.t >= S.MAX_TIER) return 'Ya es de la mejor calidad';
  if (c.crafts >= cityCrafts(c)) return 'Esta ciudad ya trabajó el máximo este turno';
  const cost = S.upgradeCost(it.k, it.t + 1);
  if (!canAfford(c.st.m, cost)) return 'Faltan materiales: ' + fmtMats(cost);
  spend(c.st.m, cost);
  it.t++; c.crafts++;
  return it;
}
function doEnchant(g, c, itemId, fxKey) {
  const it = c.st.it.find(x => x.id === itemId);
  if (!it) return 'Ese objeto no está en el almacén';
  it.fx = it.fx || [];
  if (it.fx.length >= S.MAX_FX) return 'Ya es Mítico: tiene cinco efectos';
  const step = S.ENCHANT_STEPS[it.fx.length];
  if (it.t < step.tier) return `El efecto nº ${it.fx.length + 1} (${S.RARITY[it.fx.length + 1].n}) exige calidad ${S.tierName(it.k, step.tier)} o superior`;
  if (c.crafts >= cityCrafts(c)) return 'Esta ciudad ya trabajó el máximo este turno';
  const pool = (K[it.k].slot === 'arma' ? S.WEAPON_FX : S.ARMOR_FX).filter(f => !it.fx.includes(f));
  if (fxKey && !pool.includes(fxKey)) return 'Ese efecto no sirve para este objeto';
  if (!canAfford(c.st.m, step.cost)) return 'Faltan materiales: ' + fmtMats(step.cost);
  spend(c.st.m, step.cost);
  it.fx.push(fxKey || pick(g, pool));
  it.r = it.fx.length; c.crafts++;
  return it;
}
function doSocket(g, c, itemId) { // perfora un engarce nuevo
  const it = c.st.it.find(x => x.id === itemId);
  if (!it) return 'Ese objeto no está en el almacén';
  const n = it.so || 0;
  if (n >= S.MAX_SOCKETS) return 'Ya tiene el máximo de engarces (' + S.MAX_SOCKETS + ')';
  const st = S.SOCKET_STEPS[n];
  if (it.t < st.tier) return `El engarce nº ${n + 1} exige calidad ${S.tierName(it.k, st.tier)} o superior`;
  if (c.crafts >= cityCrafts(c)) return 'Esta ciudad ya trabajó el máximo este turno';
  if (!canAfford(c.st.m, st.cost)) return 'Faltan materiales: ' + fmtMats(st.cost);
  spend(c.st.m, st.cost);
  it.so = n + 1; it.gm = it.gm || []; c.crafts++;
  return it;
}
function doScrap(g, c, ids) { // v1.81: destruir objetos del almacén; devuelve materiales (no las gemas)
  const got = {}; let n = 0;
  for (const id of ids) {
    const i = c.st.it.findIndex(x => x.id === id); if (i < 0) continue;
    const it = c.st.it[i], rf = S.scrapRefund(it);
    for (const k in rf) { c.st.m[k] = (c.st.m[k] || 0) + rf[k]; got[k] = (got[k] || 0) + rf[k]; }
    c.st.it.splice(i, 1); n++;
  }
  return n ? { n, got } : 'Esos objetos no están en el almacén';
}
function doGem(g, c, itemId, key, x) { // engasta una gema del almacén; si no hay engarce libre, x elige cuál sustituir (la gema vieja se pierde)
  const it = c.st.it.find(y => y.id === itemId);
  if (!it) return 'Ese objeto no está en el almacén';
  if (!S.gemOf(key)) return 'Gema inválida';
  if (!(c.st.m[key] > 0)) return 'No tienes esa gema en el almacén';
  if (!it.so) return 'Ese objeto no tiene engarces';
  it.gm = it.gm || [];
  let slot = -1;
  for (let i = 0; i < it.so; i++) if (!it.gm[i]) { slot = i; break; }
  if (x !== undefined && x !== null && x >= 0 && x < it.so) slot = x; // sustituir elegida
  if (slot < 0) return 'No quedan engarces libres: elige una gema para sustituir';
  if (c.crafts >= cityCrafts(c)) return 'Esta ciudad ya trabajó el máximo este turno';
  spend(c.st.m, { [key]: 1 });
  it.gm[slot] = key; c.crafts++;
  return it;
}
function doGemUp(g, c, key) { // 3 gemas iguales → 1 de la calidad siguiente
  const m = S.gemOf(key);
  if (!m) return 'Gema inválida';
  if (m.lv >= 3) return 'Esa gema ya es perfecta';
  if ((c.st.m[key] || 0) < S.GEM_UP) return `Hacen falta ${S.GEM_UP} gemas iguales`;
  spend(c.st.m, { [key]: S.GEM_UP });
  const nk = m.gem + (m.lv + 1); c.st.m[nk] = (c.st.m[nk] || 0) + 1;
  return nk;
}
function doReforge(g, c, itemId, x) { // cambia el efecto número x por otro al azar
  const it = c.st.it.find(y => y.id === itemId);
  if (!it) return 'Ese objeto no está en el almacén';
  if (!it.fx || !it.fx.length) return 'Ese objeto no tiene efectos que reforjar';
  if (!(x >= 0 && x < it.fx.length)) return 'Efecto inválido';
  if (c.crafts >= cityCrafts(c)) return 'Esta ciudad ya trabajó el máximo este turno';
  const pool = (K[it.k].slot === 'arma' ? S.WEAPON_FX : S.ARMOR_FX).filter(f => !it.fx.includes(f));
  if (!pool.length) return 'No hay otros efectos disponibles';
  if (!canAfford(c.st.m, S.REFORGE_COST)) return 'Faltan materiales: ' + fmtMats(S.REFORGE_COST);
  spend(c.st.m, S.REFORGE_COST);
  it.fx[x] = pick(g, pool); it.rf = (it.rf || 0) + 1; c.crafts++;
  return it;
}

/* ---------- movimiento y combate ---------- */
function envFor(g, u) {
  const ix = idx(g), w = g.map.w, t = g.map.t;
  return {
    w, h: g.map.h,
    terr: (x, y) => t.charAt(y * w + x),
    road: (x, y) => !!(g.rd && g.rd[y * w + x]),
    occ: (x, y) => {
      const k = y * w + x;
      if (ix.C.has(k)) return 2;
      const ct = ix.T.get(k);
      if (ct && ct.owner !== null && ct.owner !== u.o && pactOf(g, u.o, ct.owner)) return 2; // ciudades de pactos: no se pisan
      if (ct && ct.owner !== null && ct.owner !== u.o && protLeft(g, ct.owner)) return 2; // ciudades de jugadores nuevos: no se pisan
      if (ct && ct.owner !== null && ct.owner !== u.o && siegeOn(g) && wallHp(ct) > 0) return 2; // con asedios, no se entra a una ciudad con la muralla en pie
      const o = ix.U.get(k);
      if (!o) return 0;
      if (o.o === u.o) return 1;
      return pactOf(g, u.o, o.o) === 'alianza' ? 1 : 2;
    },
    stop: (x, y) => { const c = ix.T.get(y * w + x); return !!c && c.owner !== u.o; },
  };
}
function capture(g, u, c) {
  const prev = c.owner;
  unlinkCity(g, c);
  if (prev !== null) {
    for (const m in c.st.m) c.st.m[m] = Math.floor(c.st.m[m] / 2);
    c.st.it = c.st.it.filter(() => rng(g) < 0.5);
  }
  if (prev !== null && g.players[prev] && g.players[prev].ruler !== undefined && g.players[prev].ruler !== null) repHit(g, u.o, g.players[prev].ruler, REP_CITY); // tomar una ciudad de un reino
  const first = prev === null && !c.lt; // primera captura de una ciudad neutral: botín
  c.owner = u.o; delete c.wh; delete c.sg;
  relinkStores(g);
  u.mp = 0;
  const p = g.players[u.o];
  ev(g, `🏰 ${p.name} conquista ${c.name}.`, null, 'city');
  if (first) { c.lt = 1; neutralLoot(g, u, c, p); }
  if (prev !== null) { const pp = g.players[prev]; if (pp.wr) pp.wr[u.o] = g.turn; botNote(g, pp, u.o, 'gr', 3); botReact(g, 'city_lose', pp, { c: c.name, n: p.name }, 0.7); }
  botReact(g, 'city_win', p, { c: c.name }, 0.7);
}
function doMove(g, u, x, y) {
  if (x === u.x && y === u.y) return 'Ya estás ahí';
  if (!inB(g, x, y)) return 'Fuera del mapa';
  const r = S.reach(envFor(g, u), u.x, u.y, u.mp);
  const e = r.get(y * g.map.w + x);
  if (!e || !e.end) return 'No puedes llegar ahí este turno';
  if (!u.mvd) { u.ox = u.x; u.oy = u.y; } u.mvd = (u.mvd || 0) + cheb(u, { x, y }); u.mp -= e.c; u.x = x; u.y = y; u.moved = true; touch(g);
  const c = idx(g).T.get(y * g.map.w + x);
  if (c && c.owner !== u.o) capture(g, u, c);
  const st = g.sites.find(q => q.x === x && q.y === y);
  if (st) { if (st.k === 'trampa') { if (!st.used) springTrap(g, u, st); } else if (st.k === 'tumba') takeTomb(g, u, st); else collectSite(g, u, st); }
  return null;
}
function rollDrops(g, c) {
  const d = S.CREATURES[c.t], out = {};
  const mul = (1 + 0.25 * (c.lv - 1)) * (S.seasonIdx(g.turn) === 2 ? 1.25 : 1) * (c.el ? 2 : 1) * (g.cfg.mode === 'mundo' ? S.WORLD.regions[regionIdx(g, c.x, c.y)].loot : 1);
  for (const m in d.drops) {
    const lo = d.drops[m][0], hi = d.drops[m][1];
    const n = Math.round(ri(g, lo, hi) * mul);
    if (n > 0) out[m] = n;
  }
  if (d.boss && !d.drops.escama && rng(g) < 0.35) out.escama = 1;
  if (d.soul && rng(g) < d.soul * c.lv * (c.el ? 1.5 : 1)) out.alma = (out.alma || 0) + 1;
  return out;
}
function removeCreature(g, c) {
  const ok = ixOK(g); g.creatures.splice(g.creatures.indexOf(c), 1); g._v = (g._v || 0) + 1;
  if (ok) { const k = c.y * g.map.w + c.x; if (g._ix.C.get(k) === c) g._ix.C.delete(k); g._iv = g._v; }
  for (const o of g.creatures) if (o.prov === c.id) o.prov = null;
}
function killCreature(g, c, u) {
  const d = S.CREATURES[c.t], p = g.players[u.o];
  if (d.rv && !c.rvd) { c.rvd = true; c.hp = Math.max(1, Math.round(cstats(c, g).mhp * d.rv)); ev(g, `🔥 ¡${d.n} resurge de sus cenizas!`, [u.o], 'boss'); touch(g); return; } // fénix: revive una vez
  removeCreature(g, c);
  u.kl = (u.kl || 0) + 1; // contador de enemigos eliminados por esta unidad
  if (c.min) { p.stats.kills++; gainXp(g, u, 4 + 2 * c.lv); return; } // secuaces de jefe: solo experiencia
  try { misKill(g, u, c); } catch (err) { console.error('mis kill error', err); }
  if (g.cfg.mode === 'civ') { // sin mochila
    p.stats.kills++; // sin mochila: el botín va al almacén de la capital y la carne a la reserva de comida
    const drops = rollDrops(g, c), home = tradeHome(g, u.o), food = Math.max(1, Math.round(d.hp / 8)), cv = civOf(p), xp = Math.round((d.xp + 3 * c.lv) * S.CIV.wild.xp);
    if (home) for (const m in drops) home.st.m[m] = (home.st.m[m] || 0) + drops[m];
    cv.food = (cv.food === undefined ? S.CIV.food.start : cv.food) + food; gainXp(g, u, xp);
    ev(g, `${d.e} ${u.name} derrota a ${d.n} (niv. ${c.lv}): +${xp} de experiencia, +${food} 🍖${Object.keys(drops).length && home ? ', botín en ' + home.name + ': ' + fmtMats(drops) : ''}.`, [u.o], 'loot');
    return;
  }
  if (d.boss || c.bd || d.ab === 'llamado') for (const m of g.creatures.filter(x => x.bo === c.id)) removeCreature(g, m);
  if (c.dg) dgOnKill(g, c, u);
  p.stats.kills++; if (d.boss) { p.stats.boss++; if (g.story) g.story.killed[c.t] = true; }
  const gemsDrop = {};
  { // gemas: los jefes y élites casi siempre; las demás criaturas, de vez en cuando (se guardan antes que los materiales)
    const pg = d.boss ? 1 : c.el ? 0.6 : Math.min(0.22, 0.05 + 0.008 * c.lv);
    const n = d.boss ? 2 : 1;
    for (let i = 0; i < n; i++) if (rng(g) < (i ? 0.5 : pg)) { const gk = rollGem(g, d.boss ? 0.8 : c.el ? 0.5 : Math.min(1, c.lv / 25)); gemsDrop[gk] = (gemsDrop[gk] || 0) + 1; }
  }
  const drops = rollDrops(g, c);
  let rare = null; const dropped = {};
  if (d.boss || c.el) {
    rare = rareItem(g, { w: d.boss ? [15, 30, 30, 18, 7] : [45, 35, 15, 4, 1], t5: c.t === 'dragon' ? 3 : d.boss ? 0.4 : 0 });
    if (!putItem(u, rare, dropped)) rare = { lost: true }; else rare = { ok: rare }; // el objeto raro va primero
  }
  const gemLost = addMats(u, gemsDrop, dropped);
  const lost = addMats(u, drops, dropped);
  gainXp(g, u, (d.xp + 3 * c.lv) * (c.el ? 2 : 1));
  const got = {}; for (const m in drops) { const n = drops[m] - (lost[m] || 0); if (n > 0) got[m] = n; }
  let msg = `${u.name} derrota a ${c.el ? c.el + ' (' + d.n + ')' : d.n} (niv. ${c.lv}).` + (Object.keys(got).length ? ' Botín: ' + fmtMats(got) + '.' : '');
  if (Object.keys(lost).length) msg += ` ⚠️ Mochila llena, se perdió: ${fmtMats(lost)}.`;
  if (Object.keys(dropped).length) msg += ` 🗑️ Para hacer sitio se descartó: ${fmtMats(dropped)}.`;
  if (rare) msg += rare.ok ? ` 🎁 Objeto raro: ${S.itemName(rare.ok)}.` : ' ⚠️ Mochila llena: se perdió un objeto raro.';
  for (const gk in gemsDrop) { const k2 = gemsDrop[gk] - (gemLost[gk] || 0); if (k2 > 0) msg += ` 💎 ${k2} ${S.MATS[gk].n.toLowerCase()}.`; else msg += ' ⚠️ Mochila llena: se perdió una gema.'; }
  ev(g, msg, [u.o], 'loot');
  if (d.boss) { ev(g, `🏆 ${p.name} ha derrotado al jefe ${d.n}.`, null, 'boss'); botAnyTalk(g, 'boss_kill', { n: p.name, b: d.n }, 0.5); }
  if (c.el) ev(g, `⭐ ${p.name} abate a la criatura élite ${c.el}.`, null, 'boss');
  if (c.wb) wbReward(g, c);
}
function killUnit(g, u, by) { // by: {unit} o {creature}
  if (typeof global !== "undefined" && global.__bd) global.__bd(g, u, by); // diagnóstico (solo pruebas)
  g.units.splice(g.units.indexOf(u), 1); touch(g);
  if (!u.sm) { const mine = g.units.filter(x => x.sm && x.sm.by === u.id); if (mine.length) { g.units = g.units.filter(x => !(x.sm && x.sm.by === u.id)); ev(g, `🌫️ Las invocaciones de ${u.name} se desvanecen.`, [u.o], 'summon'); } }
  const p = g.players[u.o];
  if (u.hero && !u.sm && g.cfg.hero !== 'no') { // el protagonista reaparece en la capital
    g.rv = g.rv || [];
    g.rv.push({ o: u.o, name: u.name, bs: u.bs || null, emb: u.hero, lv: u.lv, pts: u.pts, sk: Object.assign({}, u.sk), cls: u.cls || null, sub: u.sub || null, bn: u.bn || null, gen: u.gen || 0, kl: u.kl || 0, sx: u.sx, hd: u.hd || null, sx0: u.sx0, keep: by.unit ? null : { eq: u.eq, inv: u.inv }, due: g.turn + S.HERO.wait }); // si lo mata una criatura conserva su equipo
    ev(g, `${u.hero} ¡Tu protagonista ${u.name} ha caído! Volverá a tu ciudad en ${S.HERO.wait} turnos, ${S.HERO.loss} niveles más débil.`, [u.o], 'dead');
  }
  if (by.unit && by.unit.o !== u.o) { botReact(g, 'kill_win', g.players[by.unit.o], { n: g.players[u.o].name }, 0.35); botReact(g, 'kill_lose', g.players[u.o], { n: g.players[by.unit.o].name }, 0.3); }
  if (by.unit) {
    const k = by.unit, kp = g.players[k.o];
    kp.stats.pk++; k.kl = (k.kl || 0) + 1;
    addMats(k, u.inv.m);
    for (const it of u.inv.it) if (invW(k) + 2 <= capOf(k)) k.inv.it.push(it);
    for (const s in u.eq) if (rng(g) < 0.5 && invW(k) + 2 <= capOf(k)) k.inv.it.push(u.eq[s]);
    gainXp(g, k, 12 + 3 * u.lv);
    ev(g, `💀 ${kp.name} abate a ${u.name} de ${p.name}.`, null, 'pvp');
  } else if (by.city) {
    ev(g, `💀 ${u.name} cae bajo el fuego de las atalayas de ${by.city.name}.`, [u.o], 'dead');
  } else {
    ev(g, `💀 ${u.name} ha caído ante ${S.CREATURES[by.creature.t].n}.`, [u.o], 'dead');
  }
  if (!u.sm && !u.cart && !u.bld && !u.sg && !u.gr && !u.bs && !u.hero && g.cfg.mode !== 'uno' && g.cfg.mode !== 'civ') { // lápida: se puede resucitar en una ciudad; si cayó ante una criatura deja su equipo en una tumba
    g.graves = g.graves || [];
    g.graves.push({ id: g.nid++, o: u.o, name: u.name, lv: u.lv, pts: u.pts, sk: Object.assign({}, u.sk), cls: u.cls || null, sub: u.sub || null, bn: u.bn || null, gen: u.gen || 0, kl: u.kl || 0, sx: u.sx, turn: g.turn });
    const mine = g.graves.filter(x => x.o === u.o); if (mine.length > 8) g.graves.splice(g.graves.indexOf(mine[0]), 1);
    if (!by.unit) dropTomb(g, u);
    if (!by.unit || by.unit.o === u.o) ev(g, `🪦 Puedes resucitar a ${u.name} en una ciudad tuya (cuesta ${fmtMats(reviveCost({ lv: u.lv }))}).`, [u.o], 'dead');
  }
}
function doAttack(g, u, tt, tid) {
  if (u.cart) return 'La carreta no puede atacar';
  const tgt = tt === 'c' ? g.creatures.find(c => c.id === tid) : g.units.find(x => x.id === tid && x.o !== u.o);
  if (!tgt) return 'Objetivo no válido';
  if (tt === 'u') {
    const pk = pactOf(g, u.o, tgt.o);
    if (pk) return `Tienes ${pk === 'paz' ? 'paz' : 'una alianza'} con ${g.players[tgt.o].name}`;
    if (protLeft(g, tgt.o)) return `${g.players[tgt.o].name} está bajo protección de novato (${protLeft(g, tgt.o)} turnos)`;
    if (protLeft(g, u.o)) return 'Estás bajo protección de novato: no puedes atacar a jugadores (puedes terminarla antes desde el menú 🌍)';
  }
  if (u.at <= 0) return 'Esta unidad ya no tiene ataques este turno';
  const e = eff(g, u);
  let dist = cheb(u, tgt);
  if (dist < e.min || dist > e.range) {
    const w = g.map.w;
    const r = S.reach(envFor(g, u), u.x, u.y, u.mp);
    let best = null;
    for (const [k, v] of r) {
      if (!v.end) continue;
      const x = k % w, y = (k - x) / w, d = cheb({ x, y }, tgt);
      if (d >= e.min && d <= e.range && (!best || v.c < best.c || (v.c === best.c && d > best.d))) best = { x, y, c: v.c, d };
    }
    if (!best) return dist < e.min ? 'Demasiado cerca para esta arma' : 'Fuera de alcance';
    const err = doMove(g, u, best.x, best.y);
    if (err) return err;
    dist = cheb(u, tgt);
  }
  const factor = u.hits === 0 ? 1 : 0.6;
  let raw = e.dmg * factor;
  if (e.range > 1 && !e.reach && dist === 1) raw *= 0.6;
  let defv, te = null;
  if (tt === 'c') defv = cstats(tgt, g).def + terrDef(g, tgt.x, tgt.y);
  else { te = eff(g, tgt); defv = te.def + terrDef(g, tgt.x, tgt.y) + guardPvp(g, tgt); }
  if (tt === 'c') raw *= 1 + guardHAtk(g, u, tgt); // defender la ciudad de una horda da ataque
  const mo = e.mods || {};
  const charge = (u.sk.embestida || 0) > 0 && (u.mvd || 0) >= 3;
  if (charge) raw *= 1 + 0.12 * u.sk.embestida;
  if (u.hits === 0 && mo.first) raw *= 1 + mo.first;
  if (tt === 'c' && mo.vsCre) raw *= 1 + mo.vsCre;
  if (tt === 'c' && u.gr && S.GAR.types[u.gt] && S.GAR.types[u.gt].air && S.CREATURES[tgt.t].cross === 'g') raw *= S.GAR.air; // v1.80: arqueros y magos son letales contra voladoras
  if (mo.execute && tgt.hp < (tt === 'c' ? cstats(tgt, g).mhp : te.maxHp) * 0.5) raw *= 1 + mo.execute;
  const wk = e.kind ? K[e.kind] : null;
  if (wk && wk.exe && tgt.hp < (tt === 'c' ? cstats(tgt, g).mhp : te.maxHp) * 0.5) raw *= 1 + wk.exe;
  let crit = false;
  const wxa = wxNow(g);
  if (e.fx.critico && !(wxa && !wxa.crit) && rng(g) < e.fx.critico) { raw *= 1.8; crit = true; }
  if (tt === 'u' && skDodge(g, tgt)) { vfx(g, tgt.x, tgt.y, 'miss'); u.at--; u.hits++; u.mp = 0; u.acted = true; return { msg: `${tgt.name} esquiva el golpe.` }; }
  let dmg = calcDamage(raw, defv, e.pierce), blocked = false;
  if (te && te.fx.bloqueo && rng(g) < te.fx.bloqueo) { dmg = Math.max(1, Math.round(dmg / 2)); blocked = true; }
  if (tt === 'c') { // habilidades defensivas del bestiario
    const cab = S.CREATURES[tgt.t].ab;
    if (cab === 'sombra' && rng(g) < 0.25) { u.at--; u.hits++; u.mp = 0; u.acted = true; return { msg: `${S.CREATURES[tgt.t].n} se funde con las sombras y esquiva el golpe.` }; }
    if (cab === 'hierro' && dmg <= 10) dmg = Math.max(1, Math.round(dmg / 2));
    if (S.CREATURES[tgt.t].dd && rng(g) < S.CREATURES[tgt.t].dd) { u.at--; u.hits++; u.mp = 0; u.acted = true; return { msg: `${S.CREATURES[tgt.t].n} esquiva el golpe.` }; }
    { const cd = S.CREATURES[tgt.t]; if (cd.rd) dmg = Math.max(1, Math.round(dmg * cd.rd)); if (cd.rr && dist > 1) dmg = Math.max(1, Math.round(dmg * cd.rr)); }
  }
  tgt.hp -= dmg; tgt.hit = true;
  if (tt === 'c') {
    const cd = S.CREATURES[tgt.t];
    if (cd.sp) { const sd = Math.max(1, Math.round(cstats(tgt, g).dmg * cd.sp.pct)); areaStatus(g, tgt, cd.sp.r, v => { if (!v.pz || v.pz.d < sd) v.pz = { t: cd.sp.t, d: sd }; v.pn = Math.max(v.pn || 0, 1); }); }
    if (cd.mt && tgt.hp > 0 && (tgt.sp || 0) < 2 && dmg >= 0.18 * cstats(tgt, g).mhp) splitCreature(g, tgt, cd);
  }
  if (tt === 'c' && tgt.wb) { tgt.pt = tgt.pt || {}; tgt.pt[u.o] = (tgt.pt[u.o] || 0) + dmg; }
  u.at--; u.hits++; u.mp = 0; u.acted = true;
  gainXp(g, u, 1);
  let msg = `${u.name} golpea a ${tt === 'c' ? (tgt.el || S.CREATURES[tgt.t].n) : tgt.name} (−${dmg}).`;
  if (e.fx.vida) { const hh = Math.max(1, Math.round(dmg * e.fx.vida)); u.hp = Math.min(e.maxHp, u.hp + hh); msg += ` 🩸 +${hh}.`; }
  if (tt === 'c' && tgt.hp > 0 && S.CREATURES[tgt.t].ab === 'reflejo' && dist === 1) { const rf = Math.max(1, Math.round(dmg * 0.2)); u.hp -= rf; msg += ` 🪲 El caparazón devuelve −${rf}.`; if (u.hp <= 0) { killUnit(g, u, { creature: tgt }); return { msg: msg + ' Tu unidad cae.' }; } }
  if (tt === 'c' && tgt.hp > 0 && S.CREATURES[tgt.t].th && dist === 1) { const th = S.CREATURES[tgt.t].th, td = Math.max(1, Math.round(cstats(tgt, g).dmg * th.pct)); if (!u.pz || u.pz.d < td) u.pz = { t: th.t, d: td }; msg += th.tm ? ' ☠️ ' + th.tm : ' 🔥 Te quemas al golpearla.'; }
  if (charge) { vfx(g, tgt.x, tgt.y, 'charge', u.ox === undefined ? u.x : u.ox, u.oy === undefined ? u.y : u.oy); msg += ' 🐎 ¡Embestida!'; if (u.sk.embestida >= 3 && tgt.hp > 0) { tgt.sl = 1; msg += ' 💫 Aturdido.'; } }
  if (crit) msg += ' 💥 ¡Crítico!';
  if (blocked) msg += ' 🛡️ Bloqueado.';
  if (e.fx.fuego && tgt.hp > 0 && !(wxa && !wxa.fire)) { const d = Math.max(1, Math.round(e.dmg * e.fx.fuego)); if (!tgt.pz || tgt.pz.d < d) tgt.pz = { t: 2, d }; msg += ' 🔥 Quemado.'; }
  if (e.fx.hielo && tgt.hp > 0 && ((wxa && wxa.ice) || rng(g) < e.fx.hielo)) { tgt.sl = 1; msg += ' ❄️ Ralentizado.'; }
  if (wk && wk.slow && tgt.hp > 0 && rng(g) < wk.slow) { tgt.sl = 1; msg += ' 💫 Aturdido.'; }
  if (e.fx.veneno && tgt.hp > 0) { tgt.pz = { t: 3, d: Math.max(1, Math.round(e.dmg * e.fx.veneno)) }; msg += ' ☠️ Envenenado.'; }
  if (tt === 'c') {
    if (tgt.hp <= 0) { killCreature(g, tgt, u); return { msg: msg + ' ¡Derrotado!' }; }
    tgt.prov = u.id;
    const cs = cstats(tgt, g);
    if (dist >= cs.min && dist <= cs.rng && skDodge(g, u)) { vfx(g, u.x, u.y, 'miss'); msg += ' 💨 Esquivas el contraataque.'; }
    else if (dist >= cs.min && dist <= cs.rng) {
      const rd = calcDamage(cs.dmg * factor, e.def + terrDef(g, u.x, u.y) + guardHDef(g, u, tgt), 0); // el segundo golpe del turno recibe un contraataque al 60%
      u.hp -= rd; msg += ` Contraataque −${rd}.`;
      if (u.hp <= 0) { killUnit(g, u, { creature: tgt }); return { msg: msg + ' Tu unidad cae.' }; }
    }
  } else {
    const pw = g.players[tgt.o];
    if (pw.wr) pw.wr[u.o] = g.turn;
    botNote(g, pw, u.o, 'gr', tgt.hp <= 0 ? 2 : 1);
    if (tgt.hp <= 0) { killUnit(g, tgt, { unit: u }); return { msg: msg + ' ¡Eliminada!' }; }
    ev(g, `⚔️ ${g.players[u.o].name} ataca a ${tgt.name} (−${dmg}).`, [tgt.o], 'phit');
    if (dist === 1 && te.fx.espinas) {
      const th = Math.max(1, Math.round(dmg * te.fx.espinas));
      u.hp -= th; msg += ` 🌵 Espinas −${th}.`;
      if (u.hp <= 0) { killUnit(g, u, { unit: tgt }); return { msg: msg + ' Tu unidad cae.' }; }
    }
    if (dist >= te.min && dist <= te.range && skDodge(g, u)) { vfx(g, u.x, u.y, 'miss'); msg += ' 💨 Esquivas el contraataque.'; }
    else if (dist >= te.min && dist <= te.range) {
      let rraw = te.dmg * factor;
      if (te.range > 1 && !te.reach && dist === 1) rraw *= 0.6;
      const rd = calcDamage(rraw, e.def + terrDef(g, u.x, u.y) + guardPvp(g, u), te.pierce);
      u.hp -= rd; msg += ` Contraataque −${rd}.`;
      if (u.hp <= 0) { killUnit(g, u, { unit: tgt }); return { msg: msg + ' Tu unidad cae.' }; }
    }
    if (dist === 1 && tgt.sk && tgt.sk.contra && !tgt.ctt && tgt.hp > 0) { // habilidad Contraataque
      tgt.ctt = 1;
      const xd = calcDamage(te.dmg * skCounterDmg(tgt), e.def + terrDef(g, u.x, u.y) + guardPvp(g, u), te.pierce);
      vfx(g, u.x, u.y, 'counter', tgt.x, tgt.y); u.hp -= xd; msg += ` ↩️ Contraataque extra −${xd}.`;
      if (u.hp <= 0) { killUnit(g, u, { unit: tgt }); return { msg: msg + ' Tu unidad cae.' }; }
    }
  }
  return { msg };
}

/* ---------- clases, edificios, órdenes y resumen ---------- */
function doClass(u, k) {
  if (u.lv < S.CLASS_LV) return `Necesitas nivel ${S.CLASS_LV} para elegir una clase`;
  if (u.cls) return 'Esta unidad ya tiene clase';
  if (!S.CLASSES[k]) return 'Clase desconocida';
  u.cls = k; return null;
}
function doSub(u, k) {
  if (!u.cls) return 'Primero elige una clase';
  if (u.lv < S.SUB_LV) return `Necesitas nivel ${S.SUB_LV} para especializarte`;
  if (u.sub) return 'Ya tiene especialización';
  if (!S.CLASSES[u.cls].sub[k]) return 'Especialización desconocida';
  u.sub = k; return null;
}
function doBuild(g, p, c, k) {
  if (c.vela) return 'Las velas no tienen edificios ni dan bonos';
  const B = S.BUILDINGS[k];
  if (!B) return 'Edificio desconocido';
  if (k === 'asedio' && !siegeOn(g)) return 'Los asedios están desactivados en esta partida';
  if (B.civ && g.cfg.mode !== 'civ') return 'Esa construcción solo existe en Civilización';
  if (B.nw && g.cities.some(x => x.owner === p.id && x.b && x.b[k])) return 'Ya tienes esa maravilla nacional en otra ciudad: solo puede haber una por imperio';
  if (g.cfg.mode === 'civ' && !civFxOf(g, p.id).bld.includes(k)) return 'Aún no has investigado esa construcción';
  c.b = c.b || {};
  const lv = c.b[k] || 0;
  if (lv >= S.bMax(k)) return 'Ya está al máximo';
  if (c.built) return 'Esta ciudad ya construyó este turno';
  const cost = g.cfg.mode === 'civ' ? civDisc(g, p.id, B.cost[lv]) : B.cost[lv];
  if (!canAfford(c.st.m, cost)) return 'Faltan materiales: ' + fmtMats(cost);
  spend(c.st.m, cost);
  c.b[k] = lv + 1; c.built = 1;
  ev(g, `${B.e} ${c.name}: ${B.n} nivel ${lv + 1}.`, [p.id], 'city');
  return null;
}
function doOrder(g, u, m) {
  if (m.o === 'clear') { u.ord = null; return null; }
  if (m.o === 'guard') { u.ord = { t: 'guard' }; return null; }
  if (m.o === 'home') { if (!g.cities.some(c => c.owner === u.o)) return 'No tienes ciudades'; u.ord = { t: 'home' }; return null; }
  if (m.o === 'goto') {
    const x = m.x | 0, y = m.y | 0;
    if (!inB(g, x, y) || S.TERR[terrAt(g, x, y)].c >= 99) return 'No se puede ir a esa casilla';
    if (x === u.x && y === u.y) return 'Ya estás ahí';
    u.ord = { t: 'goto', x, y, st: 0 }; return null;
  }
  return 'Orden desconocida';
}
function runOrder(g, u) {
  const o = u.ord;
  if (!o || !g.units.includes(u)) return;
  if (o.t === 'guard') {
    for (let i = 0; i < 2 && u.at > 0 && g.units.includes(u); i++) {
      const e = eff(g, u); let best = null;
      for (const c of g.creatures) { const d = cheb(c, u); if (d >= e.min && d <= e.range && (!best || c.hp < best.hp)) best = c; }
      if (!best || typeof doAttack(g, u, 'c', best.id) === 'string') break;
    }
    return;
  }
  const w = g.map.w;
  let tx, ty, home = null;
  if (o.t === 'goto') {
    tx = o.x; ty = o.y;
    if (u.hp < eff(g, u).maxHp * 0.35) { u.ord = null; ev(g, `🩹 ${u.name} se detiene: está muy herida.`, [u.o], 'ord'); return; }
    if (cheb(u, { x: tx, y: ty }) === 0) { u.ord = null; ev(g, `📍 ${u.name} llegó a su destino.`, [u.o], 'ord'); return; }
  } else {
    let hd = 1e9;
    for (const c of g.cities) if (c.owner === u.o) { const d = cheb(c, u); if (d < hd) { hd = d; home = c; } }
    if (!home) { u.ord = null; return; }
    tx = home.x; ty = home.y;
    if (hd <= 1) { depositAll(g, u, home); u.ord = null; ev(g, `🏠 ${u.name} llegó a ${home.name} y depositó su botín.`, [u.o], 'ord'); return; }
  }
  if (u.mp <= 0) return;
  const bx = u.x, by = u.y;
  headTo(g, u, tx, ty);
  if (o.t === 'home') {
    if (cheb(u, home) <= 1) { depositAll(g, u, home); u.ord = null; ev(g, `🏠 ${u.name} llegó a ${home.name} y depositó su botín.`, [u.o], 'ord'); return; }
  } else if (cheb(u, { x: tx, y: ty }) === 0 || (cheb(u, { x: tx, y: ty }) <= 1 && idx(g).U.has(ty * w + tx))) {
    u.ord = null; ev(g, `📍 ${u.name} llegó a su destino.`, [u.o], 'ord'); return;
  }
  if (u.x === bx && u.y === by) {
    o.st = (o.st || 0) + 1;
    if (o.st >= 2) { u.ord = null; ev(g, `🚧 ${u.name} no puede avanzar y cancela su orden.`, [u.o], 'ord'); }
  } else o.st = 0;
}
function runOrders(g) {
  for (const u of g.units.slice()) {
    if (!u.ord) continue;
    const p = g.players[u.o];
    if (!p || p.bot || p.auto || !p.alive) { u.ord = null; continue; }
    runOrder(g, u);
  }
}
function recapFor(g, p) {
  if (p.ack === undefined || g.turn <= p.ack) return null;
  const evs = g.events.filter(e => e.turn >= p.ack && e.k !== 'turn' && (!e.to || e.to.includes(p.id)));
  const c = { lost: 0, hits: 0, atk: 0, kills: 0, lvl: 0 };
  const lines = [];
  const show = ['dead', 'pvp', 'city', 'boss', 'horde', 'dip', 'season', 'sys', 'ord'];
  for (const e of evs) {
    if (e.k === 'dead') c.lost++;
    else if (e.k === 'hit') c.hits++;
    else if (e.k === 'phit') c.atk++;
    else if (e.k === 'loot') c.kills++;
    else if (e.k === 'lvl') c.lvl++;
    if (show.includes(e.k) && lines.length < 40) lines.push({ turn: e.turn, text: e.text, k: e.k });
  }
  if (!lines.length && !c.lost && !c.hits && !c.atk && !c.kills && !c.lvl) return null;
  return { from: p.ack, to: g.turn, c, lines };
}

/* ---------- comandos de jugadores ---------- */
function applySkill(u, s) {
  const d = S.SKILLS[s];
  if (!d) return 'Habilidad desconocida';
  if (u.pts <= 0) return 'No tienes puntos disponibles';
  if ((u.sk[s] || 0) >= d.cap) return `${d.n} ya está al máximo`;
  u.sk[s] = (u.sk[s] || 0) + 1; u.pts--;
  return null;
}
const CIV_NO = ['equip', 'unequip', 'dep', 'depi', 'wd', 'wdi', 'craft', 'conv', 'upgrade', 'scrap', 'enchant', 'reforge', 'socket', 'gem', 'gemup', 'dungeon', 'def', 'coltrain', 'colbuy', 'colbet', 'colwatch', 'bar', 'npc', 'arena', 'merch', 'trade', 'cls', 'sub', 'summon', 'purify', 'builder', 'cart', 'rename', 'garrison', 'siegeunit', 'siegewall', 'repair', 'road', 'station', 'hero', 'design', 'instinct', 'revive', 'guild', 'sq', 'sqrun', 'dismiss', 'letgrave', 'release'];
function cmd(g, pid, m) {
  if (g.status !== 'playing') return { err: 'La partida no está en curso' };
  const p = g.players[pid];
  if (!p || !p.alive) return { err: 'Estás eliminado' };
  markSeen(g, pid);
  const SM_NO = ['skill', 'cls', 'sub', 'equip', 'unequip', 'dep', 'depi', 'wd', 'wdi', 'summon'];
  const CART_NO = ['skill', 'cls', 'sub', 'equip', 'unequip', 'summon', 'hero'];
  const BLD_NO = ['skill', 'cls', 'sub', 'equip', 'unequip', 'dep', 'depi', 'wd', 'wdi', 'summon', 'hero', 'attack'];
  const SG_NO = BLD_NO.filter(a => a !== 'attack');
  const BS_NO = ['cls', 'sub', 'equip', 'unequip', 'summon', 'hero'];
  const GR_NO = BLD_NO.filter(a => a !== 'attack');
  const unitOf = () => { const u = g.units.find(x => x.id === m.u && (x.o === pid || (x.gr && isCit(g)))); return (u && ((u.gr && GR_NO.includes(m.a)) || (u.sm && SM_NO.includes(m.a)) || (u.cart && CART_NO.includes(m.a)) || (u.bld && BLD_NO.includes(m.a)) || (u.sg && SG_NO.includes(m.a)) || (u.bs && BS_NO.includes(m.a)))) ? null : u; };
  const cityOf = () => g.cities.find(c => c.id === m.c && (c.owner === pid || (c.cit && isCit(g))));
  let err = null, msg = '';
  if (isLab(g) && ['recruit', 'build', 'builder', 'cart', 'road', 'station', 'siegeunit', 'siegewall', 'repair', 'ord'].includes(m.a)) return { err: 'Eso no existe en el laberinto: las velas solo sirven para forjar, mejorar, guardar y revivir' };
  if (g.cfg.mode === 'civ' && CIV_NO.includes(m.a)) return { err: 'Eso no existe en el modo Civilización: no hay inventario ni equipo; el arma y la armadura vienen de la investigación' };
  switch (m.a) {
    case 'fe': { if (g.cfg.mode !== 'civ') return { err: 'Solo en Civilización' }; err = civFe(g, p, String(m.k || '')); if (!err) msg = '🙏 Fe gastada'; break; }
    case 'cultura': { err = civCultura(g, p, m.k); if (!err) msg = S.CIV.cult.list[m.k].e + ' ' + S.CIV.cult.list[m.k].n + ': nivel ' + civOf(p).cl[m.k]; break; }
    case 'research': { err = civResearch(g, p, m.k); if (!err) msg = 'Investigando: ' + S.CIV.techs[m.k].n; break; }
    case 'cauto': { const u = unitOf(); if (!u || !u.bld || g.cfg.mode !== 'civ') return { err: 'Solo un constructor puede automatizarse' }; u.auto = m.v ? 1 : 0; touch(g); msg = u.auto ? '🤖 Constructor automático: construirá lo que falte y luego trazará carreteras entre tus ciudades' : 'Constructor en manual'; break; }
    case 'cbuild': { const u = unitOf(); if (!u) return { err: 'Unidad no encontrada' }; err = civBuild(g, p, u); if (!err) msg = '🔨 Construido'; break; }
    case 'found': { const u = unitOf(); if (!u) return { err: 'Unidad no encontrada' }; err = civFound(g, p, u); if (!err) msg = '🏛️ ¡Nueva ciudad fundada!'; break; }
    case 'move': {
      const u = unitOf(); if (!u) return { err: 'Unidad no encontrada' };
      u.ord = null; err = doMove(g, u, m.x | 0, m.y | 0); break;
    }
    case 'attack': {
      const u = unitOf(); if (!u) return { err: 'Unidad no encontrada' };
      u.ord = null;
      const r = doAttack(g, u, m.tt === 'u' ? 'u' : 'c', m.id | 0);
      if (typeof r === 'string') err = r; else msg = r.msg;
      break;
    }
    case 'hero': {
      const u = unitOf(); if (!u) return { err: 'Unidad no encontrada' };
      if (g.cfg.hero === 'no') return { err: 'Esta partida no tiene protagonistas' };
      if (u.sm) return { err: 'Una invocación no puede ser protagonista' };
      if (g.turn > S.HERO.pickTurn) return { err: 'El protagonista ya quedó fijo (solo se elige en el turno 1)' };
      const emb = S.HERO.emb.includes(m.emb) ? m.emb : (u.hero || S.HERO.emb[0]);
      const old = p.hero ? g.units.find(x => x.id === p.hero) : null;
      if (old && old !== u) { old.hero = null; if (old.hd) { u.sx0 = u.sx; u.hd = old.hd; u.sx = old.hd.sx; old.sx = old.sx0 || old.sx; delete old.hd; delete old.sx0; } } // el diseño pasa al nuevo protagonista
      u.hero = emb; p.hero = u.id; touch(g); msg = `${u.name} es tu protagonista ${emb}`; break;
    }
    case 'design': { // el jugador diseña a su protagonista (o a su única unidad en el reto de una unidad)
      const u = unitOf(); if (!u) return { err: 'Unidad no encontrada' };
      if (u.sm || !(u.hero || g.cfg.mode === 'uno')) return { err: 'Solo puedes diseñar a tu protagonista' };
      const d = S.cleanDesign(m.d); if (!d) return { err: 'Diseño no válido' };
      let paid = '';
      if (u.hd && g.turn > S.HERO.pickTurn) { // rediseñar después del turno 1 cuesta almas, en una ciudad con iglesia
        const c = g.cities.filter(ct => ct.owner === pid && holyOf(ct) >= 1 && cheb(u, ct) <= 1)[0];
        if (!c) return { err: 'Para rediseñarlo debe estar junto a una ciudad tuya con iglesia' };
        if (!canAfford(c.st.m, S.DESIGN.cost)) return { err: 'Faltan materiales en el almacén: ' + fmtMats(S.DESIGN.cost) };
        spend(c.st.m, S.DESIGN.cost); paid = ' (' + fmtMats(S.DESIGN.cost) + ')';
      }
      if (!u.hd) u.sx0 = u.sx;
      u.hd = d; u.sx = d.sx;
      const nm = String(m.name === undefined ? '' : m.name).replace(/<[^>]*>/g, '').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16); if (nm) u.name = nm;
      touch(g); msg = u.name + ' tiene su nuevo aspecto' + paid; break;
    }
    case 'rename': {
      const u = unitOf(); if (!u) return { err: 'Unidad no encontrada' };
      const nm = String(m.name === undefined ? '' : m.name).replace(/<[^>]*>/g, '').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16);
      if (!nm) return { err: 'Escribe un nombre' };
      u.name = nm; touch(g); msg = 'Ahora se llama ' + nm; break;
    }
    case 'summon': {
      const u = unitOf(); if (!u) return { err: 'Unidad no encontrada' };
      err = doSummon(g, u, m.k); if (!err) msg = 'Invocación lista (descansa este turno)'; break;
    }
    case 'purify': {
      const u = unitOf(); if (!u) return { err: 'Unidad no encontrada' };
      if (!u.vamp) return { err: 'Esa unidad no es un vampiro' };
      const c = g.cities.filter(ct => ct.owner === pid && holyOf(ct) >= 1 && cheb(u, ct) <= 1).sort((a, b) => holyOf(b) - holyOf(a))[0];
      if (!c) return { err: 'Debe estar en una ciudad tuya con iglesia' };
      const cost = holyCost(c, S.VAMP.purify); if (!canAfford(c.st.m, cost)) return { err: 'Faltan materiales en el almacén: ' + fmtMats(cost) };
      spend(c.st.m, cost); delete u.vamp; touch(g); msg = `${u.name} fue purificado (${fmtMats(cost)})`; break;
    }
    case 'dismiss': {
      const u = unitOf(); if (!u) return { err: 'Unidad no encontrada' };
      if (u.sm) { g.units.splice(g.units.indexOf(u), 1); touch(g); msg = 'Invocación despedida'; break; }
      const r = doLetGo(g, p, u); if (typeof r === 'string') err = r; else msg = r.msg; break;
    }
    case 'builder': {
      const c = cityOf(); if (!c) return { err: 'Ciudad no encontrada' };
      err = doBuilder(g, p, c); if (!err) msg = 'Constructor contratado (descansa este turno)'; break;
    }
    case 'guild': {
      const r = doGuild(g, p, m); if (typeof r === 'string') err = r; else msg = r.msg || ''; break;
    }
    case 'mis': { const r = misCmd(g, p, m); if (r.err) return r; msg = r.msg; touch(g); break; }
    case 'endprot': { if (!protLeft(g, pid)) return { err: 'No tienes protección activa' }; p.prot = 0; touch(g); msg = 'Protección terminada: ya puedes atacar (y te pueden atacar)'; break; }
    case 'garrison': { err = doGarrison(g, p, m.k); if (!err) msg = 'Guarnición reclutada (descansa este turno)'; break; }
    case 'siegeunit': {
      const c = cityOf(); if (!c) return { err: 'Ciudad no encontrada' };
      err = doSiegeUnit(g, p, c, m.k); if (!err) msg = 'Máquina de asedio construida (descansa este turno)'; break;
    }
    case 'siegewall': {
      const u = unitOf(); if (!u) return { err: 'Unidad no encontrada' };
      u.ord = null; const r = doSiegeWall(g, u, m.cid | 0);
      if (typeof r === 'string') err = r; else msg = r.msg; break;
    }
    case 'repair': {
      const c = cityOf(); if (!c) return { err: 'Ciudad no encontrada' };
      err = doRepair(g, p, c); if (!err) msg = 'Muralla reparada'; break;
    }
    case 'road': case 'station': {
      const u = unitOf(); if (!u || !u.bld) return { err: 'Solo un constructor puede hacer eso' };
      err = (m.a === 'road' ? doRoad : doStation)(g, p, u); if (!err) msg = m.a === 'road' ? 'Carretera trazada' : 'Estación de suministros levantada'; break;
    }
    case 'cart': {
      const c = cityOf(); if (!c) return { err: 'Ciudad no encontrada' };
      err = doCart(g, p, c); if (!err) msg = 'Carreta construida (descansa este turno)'; break;
    }
    case 'sq': { const r = doSquad(g, p, m); if (typeof r === 'string') return { err: r }; msg = r ? r.msg : null; break; }
    case 'sqrun': {
      if (!isCit(g)) return { err: 'Las escuadras son del modo Ciudadela' };
      const n = squadRun(g, p); msg = n ? `🏰 ${n} ${n === 1 ? 'unidad cumplió' : 'unidades cumplieron'} sus órdenes` : 'Las escuadras no tenían nada que hacer'; break;
    }
    case 'heal': {
      const u = unitOf(); if (!u) return { err: 'Unidad no encontrada' };
      const r = doHeal(g, u, m.to | 0); if (typeof r === 'string') return { err: r };
      msg = r.msg; break;
    }
    case 'instinct': { // v1.82: activar/desactivar los instintos de la unidad (se desbloquean con la generación)
      const u = unitOf(); if (!u || isAux(u) || u.bs) return { err: 'Unidad no encontrada' };
      if (!isCit(g)) return { err: 'Los instintos solo funcionan en la Ciudadela' };
      if (!(u.gen > 0)) return { err: 'Solo las crías (generación 1 o más) tienen instintos' };
      if (m.v) u.ins = 1; else delete u.ins; touch(g); msg = m.v ? `🧠 ${u.name} actúa por instinto` : `🧠 ${u.name}: control manual`; break;
    }
    case 'auto': { // automatizar unidades: m = 0 (manual) | 1 (moverse y atacar) | 2 (equiparse) | 3 (ambas)
      const mask = Math.max(0, Math.min(3, m.m | 0));
      const list = m.all ? g.units.filter(x => x.o === pid && !isAux(x) && !x.bs) : [unitOf()].filter(x => x && !isAux(x) && !x.bs);
      if (!list.length) return { err: 'Unidad no encontrada' };
      for (const x of list) { if (mask) x.au = mask; else delete x.au; }
      touch(g); msg = mask ? `🤖 ${list.length === 1 ? list[0].name : list.length + ' unidades'} en automático` : `${list.length === 1 ? list[0].name : list.length + ' unidades'}: control manual`; break;
    }
    case 'autorun': { // ejecuta ya las acciones automáticas
      const n = autoRun(g, p, true); msg = n ? `🤖 ${n} ${n === 1 ? 'unidad actuó' : 'unidades actuaron'} por su cuenta` : 'Ninguna unidad automatizada tenía algo que hacer'; break;
    }
    case 'skill': {
      const u = unitOf(); if (!u) return { err: 'Unidad no encontrada' };
      err = applySkill(u, m.s); break;
    }
    case 'equip': case 'unequip': case 'dep': case 'depi': case 'wd': case 'wdi': {
      const u = unitOf(); if (!u) return { err: 'Unidad no encontrada' };
      const c = stationOf(g, u);
      if (!c) return { err: 'La unidad debe estar junto a una de tus ciudades (o a una carreta tuya)' };
      if (m.a === 'equip') err = doEquip(g, u, m.i | 0);
      else if (m.a === 'unequip') err = doUnequip(g, u, m.s);
      else if (m.a === 'dep') {
        if (m.all) depositAll(g, u, c);
        else if (!S.MATS[m.m]) err = 'Material inválido';
        else {
          let n = Math.min(m.n | 0, u.inv.m[m.m] || 0);
          const nn = c.cartU ? Math.min(n, capOf(c.cartU) - invW(c.cartU)) : n;
          if (n <= 0) err = 'No tienes eso'; else if (nn <= 0) err = 'La carreta está llena'; else { n = nn; u.inv.m[m.m] -= n; if (!u.inv.m[m.m]) delete u.inv.m[m.m]; c.st.m[m.m] = (c.st.m[m.m] || 0) + n; }
        }
      } else if (m.a === 'depi') {
        const i = u.inv.it.findIndex(x => x.id === (m.i | 0));
        if (i < 0) err = 'No tienes ese objeto'; else if (c.cartU && invW(c.cartU) + 2 > capOf(c.cartU)) err = 'La carreta está llena'; else c.st.it.push(u.inv.it.splice(i, 1)[0]);
      } else if (m.a === 'wd') {
        if (!S.MATS[m.m]) return { err: 'Material inválido' };
        const room = capOf(u) - invW(u);
        const n = Math.min(m.n | 0, c.st.m[m.m] || 0, room);
        if (n <= 0) err = room <= 0 ? 'Mochila llena' : 'No hay en el almacén';
        else { c.st.m[m.m] -= n; if (!c.st.m[m.m]) delete c.st.m[m.m]; u.inv.m[m.m] = (u.inv.m[m.m] || 0) + n; }
      } else if (m.a === 'wdi') {
        const i = c.st.it.findIndex(x => x.id === (m.i | 0));
        if (i < 0) err = 'No está en el almacén';
        else if (invW(u) + 2 > capOf(u)) err = 'Mochila llena';
        else u.inv.it.push(c.st.it.splice(i, 1)[0]);
      }
      break;
    }
    case 'craft': {
      const c = cityOf(); if (!c) return { err: 'Ciudad no encontrada' };
      const r = doCraft(g, p, c, m.k, m.tr | 0);
      if (typeof r === 'string') err = r; else msg = `Forjado: ${S.itemName(r)}`;
      break;
    }
    case 'conv': {
      const c = cityOf(); if (!c) return { err: 'Ciudad no encontrada' };
      const r = doConvert(g, p, c, m.from, m.n);
      if (typeof r === 'string') err = r; else msg = `Trueque: ${r.cost} ${S.MATS[r.from].n} → ${r.n} ${S.MATS[r.to].n}`;
      break;
    }
    case 'recruit': {
      const c = cityOf(); if (!c) return { err: 'Ciudad no encontrada' };
      err = doRecruit(g, p, c, m.k || null); if (!err) msg = isKing(g, pid) ? 'Nueva bestia reclutada (descansa este turno)' : 'Nueva unidad reclutada (descansa este turno)';
      break;
    }
    case 'letgrave': case 'release': { // dejar ir: el caído se borra de la lista y ya no se puede resucitar
      const gr = (g.graves || []).find(x => x.id === (m.g | 0) && x.o === p.id); if (!gr) { err = 'Esa unidad no está entre los caídos'; break; }
      g.graves.splice(g.graves.indexOf(gr), 1); msg = `${gr.name} descansa en paz`; break;
    }
    case 'revive': {
      const c = cityOf(); if (!c) return { err: 'Ciudad no encontrada' };
      const r = doRevive(g, p, c, m.g | 0);
      if (typeof r === 'string') err = r; else msg = `${r.name} volverá en 2 turnos`;
      break;
    }
    case 'upgrade': {
      const c = cityOf(); if (!c) return { err: 'Ciudad no encontrada' };
      const r = doUpgrade(g, c, m.i | 0);
      if (typeof r === 'string') err = r; else msg = `Mejorado: ${S.itemName(r)}`;
      break;
    }
    case 'scrap': {
      const c = cityOf(); if (!c) return { err: 'Ciudad no encontrada' };
      const ids = (Array.isArray(m.ids) ? m.ids : [m.i]).map(x => x | 0).slice(0, 200), r = doScrap(g, c, ids);
      if (typeof r === 'string') err = r; else { touch(g); msg = `Destruidos ${r.n}: recuperas ${fmtMats(r.got)}`; }
      break;
    }
    case 'enchant': {
      const c = cityOf(); if (!c) return { err: 'Ciudad no encontrada' };
      const r = doEnchant(g, c, m.i | 0, m.f || null);
      if (typeof r === 'string') err = r; else msg = `Encantado: ${S.itemName(r)}`;
      break;
    }
    case 'reforge': {
      const c = cityOf(); if (!c) return { err: 'Ciudad no encontrada' };
      const r = doReforge(g, c, m.i | 0, m.x | 0);
      if (typeof r === 'string') err = r; else msg = `Reforjado: ${S.itemName(r)}`;
      break;
    }
    case 'socket': {
      const c = cityOf(); if (!c) return { err: 'Ciudad no encontrada' };
      const r = doSocket(g, c, m.i | 0);
      if (typeof r === 'string') err = r; else msg = `Engarce perforado: ${S.itemName(r)}`;
      break;
    }
    case 'gem': {
      const c = cityOf(); if (!c) return { err: 'Ciudad no encontrada' };
      const r = doGem(g, c, m.i | 0, String(m.k || ''), m.x === undefined ? undefined : m.x | 0);
      if (typeof r === 'string') err = r; else msg = `Gema engastada: ${S.itemName(r)}`;
      break;
    }
    case 'gemup': {
      const c = cityOf(); if (!c) return { err: 'Ciudad no encontrada' };
      const r = doGemUp(g, c, String(m.k || ''));
      if (S.gemOf(r)) msg = `Gema mejorada: ${S.MATS[r].n}`; else err = r;
      break;
    }
    case 'dungeon': {
      const r = doDungeon(g, p, m);
      if (typeof r === 'string') err = r; else msg = r.msg || '';
      break;
    }
    case 'def': {
      if (!isCit(g)) { err = 'Solo existe en la Ciudadela'; break; }
      const r = doDef(g, p, m); if (typeof r === 'string') err = r; else msg = r.msg || '';
      break;
    }
    case 'coltrain': case 'colbuy': case 'colbet': case 'colwatch': { // Coliseo (v1.85)
      if (g.cfg.mode !== 'coliseo' || !g.col) { err = 'Solo existe en el Coliseo'; break; }
      if (m.a === 'colwatch') { p.cw = m.i === undefined || m.i === null ? null : (m.i | 0); touch(g); break; }
      const r = m.a === 'coltrain' ? doColTrain(g, p, m) : m.a === 'colbuy' ? doColBuy(g, p, m) : doColBet(g, p, m);
      if (typeof r === 'string') err = r; else msg = r.msg || '';
      break;
    }
    case 'bar': case 'npc': case 'arena': {
      if (!isCit(g)) { err = 'Solo existe en la Ciudadela'; break; }
      const r = m.a === 'bar' ? doBar(g, p, m) : m.a === 'npc' ? doNpc(g, p, m) : doArena(g, p, m);
      if (typeof r === 'string') err = r; else msg = r.msg || '';
      break;
    }
    case 'merch': {
      const r = doMerch(g, p, m);
      if (typeof r === 'string') err = r; else msg = r.msg || '';
      break;
    }
    case 'trade': {
      const r = doTrade(g, p, m);
      if (typeof r === 'string') err = r; else msg = r.msg || '';
      break;
    }
    case 'dip': {
      const r = doDip(g, p, m);
      if (typeof r === 'string') err = r; else msg = r.msg || '';
      break;
    }
    case 'rango': { const u = unitOf(); if (!u || g.cfg.mode !== 'civ') return { err: 'Unidad no encontrada' }; err = civPickRank(g, u, m.k); if (!err) { msg = `${u.name}: ${({ dm: 'más daño', hp: 'más vida', mv: 'más movimiento' })[m.k]}`; touch(g); } break; }
    case 'cls': { const u = unitOf(); if (!u) return { err: 'Unidad no encontrada' }; if (g.cfg.mode === 'civ') return { err: 'En Civilización no hay clases: cada 6 niveles tus unidades ascienden de rango' }; err = doClass(u, m.k); if (!err) msg = `${u.name} ahora es ${S.CLASSES[u.cls].n}`; break; }
    case 'sub': { const u = unitOf(); if (!u) return { err: 'Unidad no encontrada' }; err = doSub(u, m.k); if (!err) msg = `${u.name} se especializa: ${S.CLASSES[u.cls].sub[u.sub].n}`; break; }
    case 'build': {
      const c = cityOf(); if (!c) return { err: 'Ciudad no encontrada' };
      err = doBuild(g, p, c, m.k); if (!err) msg = `${S.BUILDINGS[m.k].n} nivel ${c.b[m.k]}`;
      break;
    }
    case 'ord': {
      const u = unitOf(); if (!u) return { err: 'Unidad no encontrada' };
      err = doOrder(g, u, m);
      if (!err && m.o !== 'clear') { runOrder(g, u); msg = u.ord ? 'Orden dada: ' + S.ORDERS[u.ord.t].n : 'Hecho'; }
      else if (!err) msg = 'Orden cancelada';
      break;
    }
    case 'ack': p.ack = g.turn; return { ok: true, msg: '' };
    case 'ready': p.ready = !!m.v; break;
    default: return { err: 'Comando desconocido' };
  }
  if (err) return { err };
  g.dirty = true;
  return { ok: true, msg };
}

/* ---------- criaturas ---------- */
function creatureEnv(g, c) {
  const ix = idx(g), w = g.map.w, t = g.map.t, wall = c ? S.CREATURES[c.t].cross || null : null; // etéreo: atraviesa la muralla; trepa: la escala (cuesta 3)
  const bars = new Set(); if (g.defs && !wall) for (const d of g.defs) if (d.k === 'barricada') bars.add(d.y * w + d.x);
  return {
    w, h: g.map.h,
    terr: (x, y) => { if (ix.T.has(y * w + x)) return 'm'; if (bars.size && bars.has(y * w + x)) return 'W'; const ch = t.charAt(y * w + x); return wall && ch === 'W' ? wall : ch; },
    occ: (x, y) => (ix.U.has(y * w + x) || ix.C.has(y * w + x)) ? 2 : 0,
  };
}
function creatureStep(g, c, cs, tx, ty) {
  const w = g.map.w, r = S.reach(creatureEnv(g, c), c.x, c.y, cs.mov), dm = S.CREATURES[c.t].cross ? new Proxy({}, { get: (o, k) => cheb({ x: k % w, y: (k - (k % w)) / w }, { x: tx, y: ty }) }) : distMap(g, tx, ty, isCit(g) && !c.dg); // los que cruzan murallas van en línea recta
  const cur = dm[c.y * w + c.x];
  let best = null;
  for (const [k, v] of r) {
    if (k === c.y * w + c.x || !v.end) continue;
    const d = dm[k];
    if (d >= cur) continue;
    if (!best || d < best.d || (d === best.d && v.c < best.c)) best = { k, d, c: v.c };
  }
  if (best) { const nx = best.k % w, ny = (best.k - nx) / w; c.x = nx; c.y = ny; touch(g); }
}
/* ---------- jefes con fases (v1.35): se enfurecen al 60% de vida y piden refuerzos al 30% ---------- */
function bossPhase(g, c) {
  const d = S.CREATURES[c.t]; if (!(d.boss || c.bd) || g.cfg.mode === 'uno') return;
  const r = c.hp / cstats(c, g).mhp;
  if (r <= 0.6 && !c.ph) { c.ph = 1; ev(g, `🔥 ¡${d.n} se enfurece! Golpea un 25% más fuerte y se mueve más rápido.`, null, 'boss'); touch(g); }
  if (r <= 0.3 && (c.ph || 0) < 2) {
    c.ph = 2; let n = 0; const ix = idx(g), types = ['lobo', 'esqueleto', 'goblin'];
    for (let dy = -2; dy <= 2 && n < 2; dy++) for (let dx = -2; dx <= 2 && n < 2; dx++) {
      const x = c.x + dx, y = c.y + dy; if (!dx && !dy) continue;
      const k = y * g.map.w + x; if (!inB(g, x, y) || ix.U.has(k) || ix.C.has(k) || ix.T.has(k)) continue;
      if (c.dg ? !dgFree(g, x, y) : !'gfhd'.includes(terrAt(g, x, y))) continue;
      const m = spawnCreature(g, pick(g, types), x, y, Math.max(1, c.lv - 3)); m.min = true; m.bo = c.id; if (c.dg) m.dg = c.dg; ix.C.set(k, m); n++;
    }
    ev(g, `⚡ ¡${d.n} arde en furia${n ? ' y llama a ' + n + ' secuaces' : ''}! Golpea un 50% más fuerte que al principio.`, null, 'boss'); touch(g);
  }
}
function takeTomb(g, u, st) { // recoger (o saquear) lo que dejó una unidad caída
  const L = st.loot; let moved = 0;
  const lostM = addMats(u, L.m); const hadM = Object.keys(L.m).length; L.m = {}; for (const k in lostM) if (lostM[k] > 0) L.m[k] = lostM[k];
  const pool = L.eq.concat(L.it); L.eq = []; L.it = [];
  for (const it of pool) { if (putItem(u, it)) moved++; else L.it.push(it); }
  const left = Object.keys(L.m).length + L.it.length;
  if (!left) { g.sites.splice(g.sites.indexOf(st), 1); }
  touch(g);
  const own = st.o === u.o;
  ev(g, `🪦 ${u.name} ${own ? 'recupera lo que dejó' : 'saquea la tumba de'} ${st.nm}${left ? '. ⚠️ Mochila llena: queda parte en la tumba' : '.'}`, [u.o], 'site');
}
function dropTomb(g, u) { // al caer ante una criatura, la unidad deja su equipo y mochila en una tumba (30 turnos)
  const eq = Object.values(u.eq).filter(Boolean), loot = { eq, it: u.inv.it.slice(), m: Object.assign({}, u.inv.m) };
  if (!eq.length && !loot.it.length && !Object.keys(loot.m).length) return;
  g.sites.push({ id: g.nid++, x: u.x, y: u.y, k: 'tumba', o: u.o, nm: u.name, loot, exp: g.turn + 30, dg: u.dg || undefined }); touch(g);
}
function reviveCost(gr, c) { return holyCost(c, { alma: 2 + Math.ceil(gr.lv / 4), hueso: 6 }); }
function doRevive(g, p, c, gid, free) {
  const gr = (g.graves || []).find(x => x.id === gid && x.o === p.id); if (!gr) return 'Esa unidad no está entre los caídos';
  if (g.units.filter(u => u.o === p.id && !isAux(u)).length + (g.rv || []).filter(r => r.o === p.id).length >= maxUnitsOf(g)) return `Máximo ${MAX_UNITS} unidades`;
  const cost = reviveCost(gr, c); if (!free && !canAfford(c.st.m, cost)) return 'Faltan materiales en el almacén: ' + fmtMats(cost);
  if (!free) spend(c.st.m, cost); g.graves.splice(g.graves.indexOf(gr), 1);
  g.rv = g.rv || []; g.rv.push({ o: p.id, name: gr.name, bs: null, emb: null, lv: gr.lv, pts: gr.pts, sk: Object.assign({}, gr.sk), cls: gr.cls || null, sub: gr.sub || null, bn: gr.bn || null, gen: gr.gen || 0, kl: gr.kl || 0, sx: gr.sx, keep: null, due: g.turn + 2, city: c.id });
  touch(g);
  return gr;
}
/* ---------- beneficios con ánimas (v3.22.0) ---------- */
// Se pagan con las ánimas de la cuenta al usarlos. Máx. 3 por partida y 1 de cada tipo; el precio sube un 50 % por cada uso. No valen en la clasificatoria.
const PERK = {
  xp:  { n: 'Poción de experiencia', e: '🧪', p: 60,  d: 'Una unidad sube un nivel (hasta el nivel 15)', cap: 15 },
  mon: { n: 'Reclutar un monstruo', e: '🐺', p: 120, d: 'Una bestia al azar de nivel 1 en una ciudad tuya' },
  mat: { n: 'Paquete de materiales', e: '📦', p: 50,  d: '20 cuero, 20 hueso y 10 hierro en el almacén de una ciudad', m: { cuero: 20, hueso: 20, hierro: 10 } },
  rev: { n: 'Resurrección gratis', e: '🪦', p: 80,  d: 'Devuelve a una unidad caída sin gastar materiales' },
  max: 3,
};
const PERK_NO = ['mundo', 'civ', 'uno', 'laberinto', 'coliseo'];
function perkBlock(g) {
  if (g.ranked) return 'No se pueden usar en la clasificatoria';
  if (PERK_NO.includes(g.cfg.mode)) return 'Este modo no admite beneficios';
  if (g.status !== 'playing') return 'Solo durante la partida';
  return null;
}
function perkPrice(p, k) { return Math.round(PERK[k].p * (1 + 0.5 * ((p.perks && p.perks.n) || 0))); }
function perkInfo(g, p) {
  const t = (p.perks && p.perks.t) || {}, n = (p.perks && p.perks.n) || 0;
  return { off: perkBlock(g), n, max: PERK.max, list: Object.keys(PERK).filter(k => k !== 'max').map(k => ({ k, n: PERK[k].n, e: PERK[k].e, d: PERK[k].d, p: perkPrice(p, k), used: !!t[k] })) };
}
function perkDo(g, p, k, m) { // devuelve { err } o { ok, msg, price } (el servidor cobra las ánimas)
  const blk = perkBlock(g); if (blk) return { err: blk };
  if (!PERK[k] || k === 'max') return { err: 'Ese beneficio no existe' };
  const pk = p.perks = p.perks || { n: 0, t: {} };
  if (pk.t[k]) return { err: 'Ya usaste ese beneficio en esta partida' };
  if (pk.n >= PERK.max) return { err: `Máximo ${PERK.max} beneficios por partida` };
  const price = perkPrice(p, k), cityOwn = () => g.cities.find(c => c.id === (m.c | 0) && c.owner === p.id);
  let msg = '';
  if (k === 'xp') {
    const u = g.units.find(x => x.id === (m.u | 0) && x.o === p.id); if (!u || isAux(u)) return { err: 'Elige una de tus unidades' };
    if (u.lv >= PERK.xp.cap) return { err: `Esa unidad ya está en el nivel ${PERK.xp.cap} o más` };
    const lv0 = u.lv; gainXp(g, u, Math.max(1, xpNeed(u.lv) - u.xp), true); msg = `${u.name} sube a nivel ${u.lv}`; if (u.lv === lv0) return { err: 'No se pudo subir de nivel' };
  } else if (k === 'mon') {
    const c = cityOwn(); if (!c) return { err: 'Elige una ciudad tuya' };
    if (c.vela) return { err: 'Las velas no reclutan' };
    if (g.units.filter(u => u.o === p.id && !isAux(u)).length >= maxUnitsOf(g)) return { err: `Máximo ${maxUnitsOf(g)} unidades` };
    const ix = idx(g); let sp = null;
    for (let r = 1, R = c.cit ? 9 : 2; r <= R && !sp; r++) for (let dy = -r; dy <= r && !sp; dy++) for (let dx = -r; dx <= r && !sp; dx++) {
      const x = c.x + dx, y = c.y + dy; if (Math.max(Math.abs(dx), Math.abs(dy)) !== r || !inB(g, x, y)) continue;
      const kk = y * g.map.w + x; if (!'gfhd'.includes(terrAt(g, x, y)) || ix.U.has(kk) || ix.C.has(kk)) continue;
      if (ix.T.has(kk) && !(x === c.x && y === c.y)) continue; sp = { x, y };
    }
    if (!sp) return { err: 'No hay espacio libre alrededor de la ciudad' };
    const kind = pick(g, Object.keys(S.KING.beasts)), b = newBeast(g, p.id, sp.x, sp.y, kind);
    b.hp = eff(g, b).maxHp; b.mp = 0; b.at = 0; msg = `${S.CREATURES[kind].e || ''} ${b.name} se une a ti (nivel 1)`;
  } else if (k === 'mat') {
    const c = cityOwn(); if (!c) return { err: 'Elige una ciudad tuya' };
    for (const mm in PERK.mat.m) c.st.m[mm] = (c.st.m[mm] || 0) + PERK.mat.m[mm];
    touch(g); msg = `Almacén de ${c.name}: +${fmtMats(PERK.mat.m)}`;
  } else if (k === 'rev') {
    const c = cityOwn(); if (!c) return { err: 'Elige una ciudad tuya' };
    const r = doRevive(g, p, c, m.g | 0, true); if (typeof r === 'string') return { err: r }; msg = `${r.name} volverá en 2 turnos`;
  }
  pk.n++; pk.t[k] = 1; touch(g);
  return { ok: true, msg, price };
}
/* ---------- iglesia: ángel guardián (nivel 5) ---------- */
// No es una unidad: vive en la ciudad (c.ang = {x, y}), actúa solo cada turno y solo daña criaturas. Es sagrado: nada puede herirlo.
function angelsTurn(g) {
  for (const c of g.cities) {
    if (c.owner === null || !c.b || (c.b.iglesia || 0) < S.CHURCH.angelLv) { if (c.ang) { delete c.ang; touch(g); } continue; }
    const home = { x: Math.min(g.map.w - 1, c.x + 2), y: c.y };
    if (!c.ang) { c.ang = { x: home.x, y: home.y, n: pick(g, S.ANGEL.names) }; touch(g); ev(g, `👼 ¡El ángel ${c.ang.n} desciende sobre ${c.name}! Protegerá la ciudad de las criaturas.`, [c.owner], 'city'); }
    const A = S.ANGEL, ix = idx(g);
    let tg = null, bd = 1e9;
    for (const m of g.creatures) {
      if (m.dg) continue;
      const d = cheb(c, m); if (d > S.CHURCH.range) continue;
      const sc = d - (m.tg === c.id ? 3 : 0) - (S.CREATURES[m.t].boss ? 1 : 0);
      if (sc < bd) { bd = sc; tg = m; }
    }
    if (!tg) { if (c.ang.x !== home.x || c.ang.y !== home.y) { c.ang.x = home.x; c.ang.y = home.y; touch(g); } continue; }
    const holder = { o: c.owner, name: '👼 ' + c.ang.n, inv: { it: [], m: {} }, eq: {}, xp: 0, lv: 1, cart: true, sk: {}, hp: 1 };
    let hits = 0, dealt = 0, killed = null; const tname = S.CREATURES[tg.t].n;
    for (let i = 0; i < A.attacks && tg; i++) {
      if (cheb(c.ang, tg) > A.rng) { // vuela hasta quedar a tiro, sin salirse del radio de la ciudad
        let best = null;
        for (let dy = -A.rng; dy <= A.rng; dy++) for (let dx = -A.rng; dx <= A.rng; dx++) {
          const x = tg.x + dx, y = tg.y + dy; if (!inB(g, x, y) || (dx === 0 && dy === 0) || ix.C.has(y * g.map.w + x)) continue;
          const dd = cheb(c.ang, { x, y }); if (!best || dd < best.dd) best = { x, y, dd };
        }
        if (best) { c.ang.x = best.x; c.ang.y = best.y; touch(g); }
      }
      const cs = cstats(tg, g), dmg = calcDamage(A.dmg, cs.def + terrDef(g, tg.x, tg.y), A.pierce);
      tg.hp -= dmg; tg.hit = true; hits++; dealt += dmg;
      if (tg.hp <= 0) { killed = S.CREATURES[tg.t].n; killCreature(g, tg, holder); tg = null; }
    }
    if (hits) ev(g, `👼 ${c.ang.n}, el ángel de ${c.name}, golpea a ${tname} (−${dealt})${killed ? ' ¡y lo derrota!' : ''}.`, [c.owner], 'loot');
    for (const k in holder.inv.m) c.st.m[k] = (c.st.m[k] || 0) + holder.inv.m[k];
    for (const it of holder.inv.it) c.st.it.push(it);
  }
}
function vampBite(g, c, u) { // las criaturas vampiro pueden contagiar a quien muerden (y no matan)
  if (!S.VAMP.by.includes(c.t) || u.vamp || isAux(u) || u.bs) return;
  if (g.cities.some(ct => ct.owner === u.o && holyOf(ct) >= S.VAMP.shield && cheb(u, ct) <= 2)) return; // una iglesia de nivel 2 cercana protege
  if (rng(g) >= S.VAMP.chance) return;
  u.vamp = 1; touch(g);
  ev(g, `${S.VAMP.e} ¡${S.CREATURES[c.t].n} muerde a ${u.name}! Se convierte en vampiro: sigue siendo tuyo y gana +10% de daño, roba 20% de vida y se regenera. Una iglesia puede purificarlo.`, [u.o], 'boss');
}
/* ---------- bestiario de la Ciudadela (v1.65): habilidades de las criaturas ---------- */
function packPass(g) { // manada y furia del alfa: bonos de daño de este turno
  const wolves = g.creatures.filter(c => S.CREATURES[c.t].fam === 'lobo'); 
  for (const c of wolves) {
    const d = S.CREATURES[c.t]; let m = 1;
    if (d.ab === 'manada') m += 0.1 * Math.min(3, wolves.filter(o => o !== c && cheb(o, c) <= 2).length);
    if (wolves.some(o => o.t === 'alfa' && o !== c && cheb(o, c) <= 6)) m += 0.25;
    c.bm = m; c.bt = g.turn;
  }
  for (const c of g.creatures) { const d = S.CREATURES[c.t]; if (!d.pk) continue; // leones, cuervos…: bono por cada igual cercano
    const n = g.creatures.filter(o => o !== c && o.t === c.t && cheb(o, c) <= d.pk.r).length; c.bm = 1 + d.pk.pct * Math.min(d.pk.max, n); c.bt = g.turn; }
}
function areaStatus(g, c, r, f) { let n = 0; for (const u of g.units) if (cheb(u, c) <= r && !u.cart) { f(u); n++; } return n; }
function pushUnit(g, c, u, n) { // empuja a u hasta n casillas alejándola de c (si el camino está libre)
  const ix = idx(g), dx = Math.sign(u.x - c.x), dy = Math.sign(u.y - c.y); let moved = 0;
  if (!dx && !dy) return 0;
  for (let i = 0; i < n; i++) {
    const x = u.x + dx, y = u.y + dy, k = y * g.map.w + x; if (!inB(g, x, y) || S.TERR[terrAt(g, x, y)].c >= 99 || ix.U.has(k) || ix.C.has(k) || ix.T.has(k) || (u.dg ? !dgFree(g, x, y) : false)) break;
    ix.U.delete(u.y * g.map.w + u.x); u.x = x; u.y = y; ix.U.set(k, u); moved++;
  }
  if (moved) touch(g); return moved;
}
function creatureAbility(g, c, d, target, dmg, cs) { // tras un golpe que no mató al objetivo
  const nm = d.n;
  if (d.st) target.sl = Math.max(target.sl || 0, d.st); // derriba / aturde / congela
  if (d.pn) target.pn = Math.max(target.pn || 0, d.pn); // ciega / intimida
  if (d.dwh) target.dw = Math.max(target.dw || 0, d.dwh); // corroe la armadura
  if (d.cf && rng(g) < d.cf) { target.cf = 1; ev(g, `💫 ${nm} confunde a ${target.name}: perderá su ataque el próximo turno.`, [target.o], 'hit'); }
  if (d.ls) c.hp = Math.min(cs.mhp, c.hp + Math.max(1, Math.round(dmg * d.ls)));
  if (d.pull) { const m = pullUnit(g, c, target, d.pull); if (m) ev(g, `⛓️ ${nm} arrastra a ${target.name} ${m} casilla${m === 1 ? '' : 's'}.`, [target.o], 'hit'); }
  if (d.fr) areaStatus(g, c, d.fr.r, u => { u.pn = Math.max(u.pn || 0, d.fr.t); });
  if (d.ps) { const pd = Math.max(1, Math.round(cs.dmg * d.ps.pct)); if (!target.pz || target.pz.d < pd) target.pz = { t: d.ps.t, d: pd }; }
  if (d.bn) { const bd = Math.max(1, Math.round(cs.dmg * d.bn.pct)); if (!target.pz || target.pz.d < bd) target.pz = { t: d.bn.t, d: bd }; }
  if (d.ar) { const o = d.ar.at === 't' ? target : c, n = areaStatus(g, o, d.ar.r, u => { u.sl = Math.max(u.sl || 0, d.ar.s); }); if (n > 1) ev(g, `${nm} sacude o hiela el terreno: ${n} unidades ralentizadas.`, [target.o], 'hit'); }
  if (d.ch) { const others = g.units.filter(u => u !== target && !u.cart && u.hp > 0 && cheb(u, target) <= 3 && !!u.dg === !!target.dg).sort((a, b) => cheb(a, target) - cheb(b, target)).slice(0, d.ch[0]);
    for (const u of others) { const e = eff(g, u), cd = calcDamage(cs.dmg * d.ch[1], e.def, 0); u.hp -= cd; ev(g, `⚡ El rayo de ${nm} salta a ${u.name} (−${cd}).`, [u.o], 'hit'); if (u.hp <= 0) killUnit(g, u, { creature: c }); } }
  if (d.push) { const m = pushUnit(g, c, target, d.push); if (m) ev(g, `🌪️ ${nm} empuja a ${target.name} ${m} casilla${m === 1 ? '' : 's'}.`, [target.o], 'hit'); }
  switch (d.ab) {
    case 'escarcha': { const n = areaStatus(g, c, 2, u => { u.sl = Math.max(u.sl || 0, 1); }); ev(g, `❄️ ¡${nm} aúlla! Ralentiza a ${n} unidad${n === 1 ? '' : 'es'} cercana${n === 1 ? '' : 's'}.`, [target.o], 'hit'); break; }
    case 'brasas': { const bd = Math.max(1, Math.round(cs.dmg * 0.25)); if (!target.pz || target.pz.d < bd) target.pz = { t: 2, d: bd }; ev(g, `🔥 Las garras de ${nm} dejan brasas en ${target.name}.`, [target.o], 'hit'); break; }
    case 'aguijon': { if (target.pz) { target.sl = Math.max(target.sl || 0, 2); ev(g, `💫 ¡${nm} pica a ${target.name}, que ya estaba envenenado, y lo aturde!`, [target.o], 'hit'); } else { target.pz = { t: 3, d: Math.max(1, Math.round(cs.dmg * 0.2)) }; ev(g, `☠️ ${nm} envenena a ${target.name}.`, [target.o], 'hit'); } break; }
    case 'polvo': { const n = areaStatus(g, c, 2, u => { u.sl = Math.max(u.sl || 0, 2); }); ev(g, `💤 ${nm} esparce polvo onírico: ${n} unidad${n === 1 ? '' : 'es'} adormecida${n === 1 ? '' : 's'}.`, [target.o], 'hit'); break; }
    case 'gelido': { const h = Math.max(1, Math.round(dmg * 0.4)); c.hp = Math.min(cs.mhp, c.hp + h); target.sl = Math.max(target.sl || 0, 1); break; }
    case 'devora': { const h = Math.max(1, Math.round(dmg * 0.25)); c.hp = Math.min(cs.mhp, c.hp + h); break; }
    case 'profano': { target.nh = 2; target.nhp = target.hp; ev(g, `🗡️ ¡La hoja profanada de ${nm} impide curarse a ${target.name} durante 2 turnos!`, [target.o], 'hit'); break; }
    case 'alarido': { const n = areaStatus(g, c, 4, u => { u.pn = 2; u.sl = Math.max(u.sl || 0, 1); }); ev(g, `😱 ¡${nm} lanza su alarido! ${n} unidad${n === 1 ? '' : 'es'} presa${n === 1 ? '' : 's'} del pánico (−20% de daño).`, [target.o], 'hit'); break; }
  }
}
function blink(g, c, d) { // gato astral: salto dimensional junto a su presa
  if (g.turn - (c.tb === undefined ? -9 : c.tb) < d.tp) return;
  let best = null, bd = 99; for (const u of g.units) { if (u.cart || !!u.dg !== !!c.dg) continue; const k = cheb(u, c); if (k > 2 && k <= 9 && k < bd) { best = u; bd = k; } }
  if (!best) return; const ix = idx(g);
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    const x = best.x + dx, y = best.y + dy, k = y * g.map.w + x; if ((!dx && !dy) || !inB(g, x, y) || ix.U.has(k) || ix.C.has(k) || ix.T.has(k)) continue;
    if (c.dg ? !dgFree(g, x, y) : !'gfhd'.includes(terrAt(g, x, y))) continue;
    ix.C.delete(c.y * g.map.w + c.x); c.x = x; c.y = y; ix.C.set(k, c); c.tb = g.turn; ev(g, `✨ ¡${S.CREATURES[c.t].n} salta junto a ${best.name}!`, [best.o], 'hit'); touch(g); return;
  }
}
function queenCall(g, c, d) { // la reina de la colmena invoca crías mientras hay enemigos cerca
  if (g.turn - (c.cl === undefined ? -9 : c.cl) < 3 || !g.units.some(u => cheb(u, c) <= 9 && !!u.dg === !!c.dg)) return;
  const mine = g.creatures.filter(m => m.bo === c.id).length; if (mine >= 4) return;
  c.cl = g.turn; let n = 0; const ix = idx(g), types = ['hormiga', 'hormiga', 'mantis', 'avispa'];
  for (let dy = -2; dy <= 2 && n < 2 && mine + n < 4; dy++) for (let dx = -2; dx <= 2 && n < 2 && mine + n < 4; dx++) {
    const x = c.x + dx, y = c.y + dy; if (!dx && !dy) continue;
    const k = y * g.map.w + x; if (!inB(g, x, y) || ix.U.has(k) || ix.C.has(k) || ix.T.has(k)) continue;
    if (c.dg ? !dgFree(g, x, y) : !'gfhd'.includes(terrAt(g, x, y))) continue;
    const m = spawnCreature(g, pick(g, types), x, y, Math.max(1, c.lv - 3)); m.min = true; m.bo = c.id; if (c.dg) m.dg = c.dg;
    if (c.tg) { m.tg = c.tg; m.ttl = c.ttl || 100; if (g.cw && g.cw.ids.includes(c.id)) g.cw.ids.push(m.id); } // las crías de una oleada cuentan para superarla
    ix.C.set(k, m); n++;
  }
  if (n) { ev(g, `🐝 ¡${d.n} llama al enjambre! Aparecen ${n} crías.`, null, 'boss'); touch(g); }
}
const cs0 = (c, g) => cstats(c, g);
function pullUnit(g, c, u, n) { // atrae a u hacia c hasta quedar a su lado
  const ix = idx(g); let moved = 0;
  for (let i = 0; i < n && cheb(u, c) > 1; i++) {
    const x = u.x + Math.sign(c.x - u.x), y = u.y + Math.sign(c.y - u.y), k = y * g.map.w + x;
    if (!inB(g, x, y) || S.TERR[terrAt(g, x, y)].c >= 99 || ix.U.has(k) || ix.C.has(k) || ix.T.has(k) || (u.dg ? !dgFree(g, x, y) : false)) break;
    ix.U.delete(u.y * g.map.w + u.x); u.x = x; u.y = y; ix.U.set(k, u); moved++;
  }
  if (moved) touch(g); return moved;
}
function splitCreature(g, c, d) { // mitosis: la baba se divide en dos más pequeñas
  const ix = idx(g);
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    const x = c.x + dx, y = c.y + dy, k = y * g.map.w + x; if ((!dx && !dy) || !inB(g, x, y) || ix.U.has(k) || ix.C.has(k) || ix.T.has(k)) continue;
    if (c.dg ? !dgFree(g, x, y) : !'gfhd'.includes(terrAt(g, x, y))) continue;
    const m = spawnCreature(g, c.t, x, y, c.lv); const half = Math.max(1, Math.ceil(c.hp / 2)); c.hp = half; m.hp = half; m.sp = (c.sp || 0) + 1; c.sp = m.sp; if (c.dg) m.dg = c.dg; if (c.tg) { m.tg = c.tg; m.ttl = c.ttl || 100; if (g.cw && g.cw.ids.includes(c.id)) g.cw.ids.push(m.id); }
    ix.C.set(k, m); ev(g, `🟣 ¡${d.n} se divide en dos!`, null, 'hit'); touchKeep(g); return true;
  }
  return false;
}
function creaturesTurn(g) {
  packPass(g);
  const occ = isLab(g) ? new Set(g.units.map(u => u.dg)) : null; // en el laberinto solo se mueven las criaturas de los pisos donde hay alguien
  for (const c of g.creatures.slice()) {
    if (!g.creatures.includes(c)) continue;
    if (occ && !occ.has(c.dg)) continue;
    bossPhase(g, c);
    const d = S.CREATURES[c.t];
    if (d.ab === 'llamado') queenCall(g, c, d);
    if (d.tp) blink(g, c, d);
    if (d.rg) { const mh = cstats(c, g).mhp; if (c.hp < mh) { c.hp = Math.min(mh, c.hp + Math.round(mh * d.rg)); touchKeep(g); } }
    if (d.au) { const bd = d.au.bn ? Math.max(1, Math.round(cs0(c, g).dmg * d.au.bn)) : 0; areaStatus(g, c, d.au.r, u => { if (d.au.s) u.sl = Math.max(u.sl || 0, d.au.s); if (d.au.pn) u.pn = Math.max(u.pn || 0, d.au.pn); if (d.au.dw) u.dw = Math.max(u.dw || 0, d.au.dw); if (bd && (!u.pz || u.pz.d < bd)) u.pz = { t: 2, d: bd }; }); }
    if (d.amb && !c.aw) { // emboscada: inmóvil hasta que una presa se acerca; si nadie llega en 20 turnos, se marchita
      if (g.units.some(u => !u.cart && cheb(u, c) <= 3 && !!u.dg === !!c.dg)) c.aw = true;
      else { c.wl = (c.wl || 0) + 1; if (c.wl > 20) removeCreature(g, c); continue; }
    }
    const cs = cstats(c, g);
    let hcity = null;
    if (c.tg) {
      c.ttl = (c.ttl || 0) - 1;
      hcity = g.cities.find(x => x.id === c.tg);
      if (c.ttl <= 0 || !hcity) { delete c.tg; delete c.ttl; c.hx = c.x; c.hy = c.y; hcity = null; }
    }
    const agg = c.tg ? Math.max(cs.agg, 4) : cs.agg;
    let target = null;
    if (c.prov) {
      const pu = g.units.find(u => u.id === c.prov);
      if (pu && cheb(pu, c) <= 10) target = pu; else c.prov = null;
    }
    if (!target && agg > 0) {
      let bd = 1e9;
      for (const u of g.units) { const dd = cheb(u, c); if (dd <= agg && (dd < bd || (dd === bd && target && u.hp < target.hp))) { bd = dd; target = u; } }
      if (target && !c.tg && cheb(target, { x: c.hx, y: c.hy }) > (d.boss ? 9 : 7)) target = null; // correa
    }
    { // habilidad Provocar: las criaturas cercanas atacan al provocador
      let tb = null, tbd = 1e9;
      for (const u of g.units) { const pv = u.sk && u.sk.provocar; if (!pv) continue; const dd = cheb(u, c); if (dd <= pv && (dd < tbd || (dd === tbd && tb && u.hp < tb.hp))) { tbd = dd; tb = u; } }
      if (tb && target !== tb && (target || (agg > 0 && cheb(tb, c) <= agg))) { target = tb; vfx(g, tb.x, tb.y, 'taunt', c.x, c.y); }
    }
    if (target) {
      let dist = cheb(c, target);
      if (dist > cs.rng) {
        const r = S.reach(creatureEnv(g, c), c.x, c.y, cs.mov);
        const w = g.map.w;
        let best = null;
        for (const [k, v] of r) {
          if (k === c.y * w + c.x) continue;
          if (!v.end) continue;
          const x = k % w, y = (k - x) / w, dd = cheb({ x, y }, target);
          const inRange = dd <= cs.rng ? 0 : 1;
          if (!best || inRange < best.ir || (inRange === best.ir && (dd < best.dd || (dd === best.dd && v.c < best.c)))) best = { x, y, dd, c: v.c, ir: inRange };
        }
        if (best && best.dd < dist) { moveCreature(g, c, best.x, best.y); dist = best.dd; }
        else if (c.tg || cheb(c, target) <= Math.max(cs.agg, 4)) { if (wallBreak(g, c, cs, target.x, target.y)) continue; }
      }
      if (dist <= cs.rng) {
        const e = eff(g, target);
        let dmg = calcDamage(cs.dmg * (d.agg > 0 && !c.dg && nightOn(g) && torchCover(g, target) ? 1 / S.DN.dmg : 1) * (d.rnd ? d.rnd[0] + (d.rnd[1] - d.rnd[0]) * rng(g) : 1), e.def + terrDef(g, target.x, target.y) + guardHDef(g, target, c), d.pierce || 0);
        if (d.cr) { if (c.lt === target.id) c.cn = Math.min(d.cr.max, (c.cn || 0) + 1); else c.cn = 0; c.lt = target.id; dmg = Math.round(dmg * (1 + d.cr.pct * c.cn)); }
        if (d.crit && ((d.crit.sure && terrAt(g, target.x, target.y) === d.crit.sure) || (d.crit.dg && c.dg) || rng(g) < d.crit.p)) dmg = Math.round(dmg * 1.5);
        if (d.op) { c.oh = c.oh || {}; if (!c.oh[target.id]) { c.oh[target.id] = 1; dmg = Math.round(dmg * d.op); } } // primer golpe a cada objetivo (emboscada / caída)
        if (e.fx.bloqueo && rng(g) < e.fx.bloqueo) dmg = Math.max(1, Math.round(dmg / 2));
        if (skDodge(g, target)) { vfx(g, target.x, target.y, 'miss'); ev(g, `💨 ${target.name} esquiva el ataque de ${c.el ? c.el : S.CREATURES[c.t].n}.`, [target.o], 'hit'); continue; }
        target.hp -= dmg;
        ev(g, `🩸 ${c.el ? c.el : S.CREATURES[c.t].n} (niv. ${c.lv}) ataca a ${target.name} (−${dmg}).`, [target.o], 'hit', c.tg ? 'raid' : undefined);
        if (target.hp <= 0) { killUnit(g, target, { creature: c }); c.prov = null; if (d.ab === 'devora') c.ft = (c.ft || 0) + 1; continue; }
        vampBite(g, c, target);
        if (d.ab) creatureAbility(g, c, d, target, dmg, cs);
        if (dist === 1 && e.fx.espinas) {
          c.hp -= Math.max(1, Math.round(dmg * e.fx.espinas)); c.hit = true;
          if (c.hp <= 0) { killCreature(g, c, target); continue; }
        }
        // contraataque
        const ue = e;
        if (dist >= ue.min && dist <= ue.range) {
          const rd = calcDamage(ue.dmg * ((ue.range > 1 && !ue.reach && dist === 1) ? 0.6 : 1) * (1 + guardHAtk(g, target, c)), cs.def + terrDef(g, c.x, c.y), ue.pierce);
          c.hp -= rd; c.hit = true;
          if (c.hp <= 0) { killCreature(g, c, target); continue; }
          if (ue.fx.vida) { target.hp = Math.min(ue.maxHp, target.hp + Math.max(1, Math.round(rd * ue.fx.vida))); }
          if (ue.fx.veneno) c.pz = { t: 3, d: Math.max(1, Math.round(ue.dmg * ue.fx.veneno)) };
        }
        if (dist === 1 && target.sk && target.sk.contra && !target.ctt) { // habilidad Contraataque: golpe extra una vez por turno
          target.ctt = 1;
          const cd2 = calcDamage(ue.dmg * skCounterDmg(target), cs.def + terrDef(g, c.x, c.y), ue.pierce);
          c.hp -= cd2; c.hit = true; vfx(g, c.x, c.y, 'counter', target.x, target.y); ev(g, `↩️ ${target.name} contraataca (−${cd2}).`, [target.o], 'hit');
          if (c.hp <= 0) { killCreature(g, c, target); continue; }
        }
      }
    } else if (hcity) {
      if (cheb(c, hcity) > 1) {
        const bx = c.x, by = c.y; creatureStep(g, c, cs, hcity.x, hcity.y);
        if (c.x === bx && c.y === by && !wallBreak(g, c, cs, hcity.x, hcity.y)) { c.sk = (c.sk || 0) + 1; if (c.sk >= 15 && g.cfg.mode === 'ciudadela') { ev(g, `🌫️ ${c.el ? c.el : S.CREATURES[c.t].n} (niv. ${c.lv}) se pierde por el camino y abandona el asalto.`, null, 'horde'); removeCreature(g, c); continue; } } // v1.82: atascada 15 turnos → se retira (antes bloqueaba las oleadas siguientes)
        else c.sk = 0;
      }
    } else if (rng(g) < 0.4) {
      const dir = pick(g, S.DIRS);
      const x = c.x + dir[0], y = c.y + dir[1];
      if (inB(g, x, y) && 'gfhd'.includes(terrAt(g, x, y)) && cheb({ x, y }, { x: c.hx, y: c.hy }) <= 5) {
        const ix = idx(g), k = y * g.map.w + x;
        if (!ix.U.has(k) && !ix.C.has(k) && !ix.T.has(k)) moveCreature(g, c, x, y);
      }
    }
  }
}
/* ---------- economía: producción pasiva de las ciudades ---------- */
function cityIncome(g, c) { // materiales por turno (fracciones) según terreno cercano y edificios
  if (c.vela) return {}; // las velas no producen nada
  const I = S.INCOME, inc = {}, add = (o, k) => { for (const m in o) inc[m] = (inc[m] || 0) + o[m] * (k || 1); };
  add(I.base); if (c.cap) add(I.cap);
  for (let dy = -I.r; dy <= I.r; dy++) for (let dx = -I.r; dx <= I.r; dx++) {
    const x = c.x + dx, y = c.y + dy; if (!inB(g, x, y)) continue;
    const t = I[terrAt(g, x, y)]; if (t && typeof t === 'object') add(t);
  }
  for (const b of ['herreria', 'cuartel', 'atalaya', 'iglesia', 'mina', 'cazadero']) if (c.b && c.b[b]) add(I[b], c.b[b]);
  const mult = I.mult[g.cfg.income || 'normal'] === undefined ? 1 : I.mult[g.cfg.income || 'normal'];
  const king = isKing(g, c.owner), cvm = g.cfg.mode === 'civ' ? (1 + civFxOf(g, c.owner).inc) * (1 + S.CIV.food.popInc * ((c.pop || 1) - 1)) : 1;
  for (const m in inc) inc[m] *= mult * cvm * (king && m === 'hueso' ? I.rey : 1);
  return inc;
}
const FAME_HIERRO = [0, 0, 1, 2, 3, 4]; // renta por turno según el rango del Coliseo (v3.7.0), +1 por territorio conquistado
function fameTick(g) {
  for (const p of g.players) { if (!p.alive || !p.fame) continue; const n = (FAME_HIERRO[p.fame.rk] || 0) + (p.fame.conq || 0); if (n <= 0) continue;
    const cap = g.cities.find(c => c.owner === p.id); if (!cap) continue; cap.st.m.hierro = (cap.st.m.hierro || 0) + n;
    if (g.turn % 5 === 0) ev(g, `🏟️ Tu fama del Coliseo (${['Esclavo', 'Hombre libre', 'Mercenario', 'Capitán', 'Señor de la guerra', 'Rey'][p.fame.rk]}) trae ${n} de hierro a ${cap.name}.`, [p.id], 'city'); }
}
function incomeTick(g) {
  if (!g.cities) return;
  fameTick(g);
  for (const c of g.cities) {
    if (c.owner === null || !g.players[c.owner] || !g.players[c.owner].alive) continue;
    if (siegeOn(g) && (c.sg || 0) >= 1) continue; // ciudad en cerco: no produce
    const inc = cityIncome(g, c); c.pa = c.pa || {}; const got = {};
    if (c.cit) { const k = 1 + 0.6 * (g.players.filter(x => x.alive).length - 1); for (const m in inc) inc[m] *= k; } // la ciudad compartida produce más cuantos más jugadores
    for (const m in inc) { c.pa[m] = (c.pa[m] || 0) + inc[m]; const n = Math.floor(c.pa[m]); if (n > 0) { c.pa[m] -= n; c.st.m[m] = (c.st.m[m] || 0) + n; got[m] = n; } }
    if (Object.keys(got).length && g.turn % 5 === 0) ev(g, `🏭 ${c.name} produjo: ${fmtMats(got)}.`, [c.owner], 'city');
  }
}
const CIV_WILD = [
  [['ciervo', 3], ['jabali', 2], ['lobo', 3], ['goblin', 2], ['bandido', 2], ['conejo', 1]],
  [['lobo', 2], ['oso', 2], ['goblin', 3], ['esqueleto', 2], ['bandido', 3], ['arana', 2], ['serpiente', 1], ['toro', 1], ['jabali', 1]],
  [['orco', 3], ['bandido', 3], ['zombi', 2], ['escorpion', 2], ['esqueleto', 2], ['arana', 1], ['oso', 1], ['troll', 1]],
  [['troll', 3], ['orco', 3], ['golem', 2], ['fantasma', 2], ['bandido', 3], ['zombi', 1], ['escorpion', 1]],
];
function civWildTick(g) { // v2.2.1: bandidos y criaturas del juego base como fuente de experiencia fuera de la guerra
  const W = S.CIV.wild, k = W.mult[g.cfg.wild === undefined ? 'normal' : g.cfg.wild] || 0;
  if (!k || g.turn < W.first) return;
  const cap = Math.max(3, Math.round(g.players.length * 0.7 * k)), have = g.creatures.length;
  if (have >= cap) return;
  const n = g.turn === W.first ? Math.ceil(cap / 2) : g.turn % 2 === 0 ? Math.ceil(g.players.length / 10) : 0;
  const tier = Math.min(CIV_WILD.length - 1, Math.floor(g.turn / 30));
  for (let i = 0, made = 0; i < n * 3 && made < n && g.creatures.length < cap; i++) {
    const pos = freeLandTile(g, 7, 3); if (!pos) break;
    const type = wpick(g, CIV_WILD[tier]), lv = 1 + Math.floor(g.turn / 18);
    spawnCreature(g, type, pos.x, pos.y, lv); made++;
    if (type === 'bandido') { // campamento: hasta 2 bandidos más a su lado
      let extra = 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1]]) {
        if (extra >= W.camp) break;
        const x = pos.x + dx, y = pos.y + dy, kk = y * g.map.w + x;
        if (x < 1 || y < 1 || x >= g.map.w - 1 || y >= mapH0(g) - 1 || !'gfhd'.includes(g.map.t.charAt(kk))) continue;
        const ix = idx(g); if (ix.U.has(kk) || ix.C.has(kk) || ix.T.has(kk)) continue;
        spawnCreature(g, 'bandido', x, y, lv); extra++;
      }
    }
  }
}
function worldTick(g) {
  if (isLab(g)) return; // el laberinto no tiene mundo exterior: ni clima, ni mercaderes, ni hordas
  siegeTick(g);
  incomeTick(g);
  if (g.cfg.mode === 'civ') { civWildTick(g); return; } // Civilización: sin jefes, hordas ni tesoros; solo bandidos y fauna que dan experiencia
  for (const u of g.units.slice()) if (u.bld) { const c = g.cities.find(x => x.id === u.bld.c); if (!c || c.owner !== u.o) { g.units.splice(g.units.indexOf(u), 1); touch(g); ev(g, `👷 ${u.name} se queda sin taller y se marcha.`, [u.o], 'city'); } }
  if (g.turn % 10 === 0 && g.cfg.mode !== 'mundo') {
    for (const c of g.creatures) {
      if (!c.dg && c.lv < S.CREATURES[c.t].max) { // sube de nivel conservando su proporción de salud (ya no se cura entera)
        const ratio = c.hp / cstats(c, g).mhp; c.lv++; c.hp = Math.max(1, Math.round(ratio * cstats(c, g).mhp));
      }
    }
  }
  if (g.sites.some(q => q.k === 'tumba' && g.turn > q.exp)) { g.sites = g.sites.filter(q => !(q.k === 'tumba' && g.turn > q.exp)); touch(g); }
  for (const c of g.creatures.slice()) {
    if (c.pz) { c.hp = Math.max(1, c.hp - c.pz.d); c.pz.t--; if (c.pz.t <= 0) delete c.pz; }
    // los jefes se recuperan despacio (3%): un solo aventurero que se retira a curarse no debe verlos volver a tope
    if (!c.hit) c.hp = Math.min(cstats(c, g).mhp, c.hp + Math.ceil(cstats(c, g).mhp * (S.CREATURES[c.t].boss ? ({ lenta: 0.03, normal: 0.1, ninguna: 0 })[g.cfg.bossRegen] ?? 0.03 : 0.1)));
    c.hit = false;
    if (c.sl > 0) c.sl--;
  }
  const si = S.seasonIdx(g.turn);
  const cap = Math.min(900, Math.round(mapArea(g) / 55));
  const world = g.cfg.mode === 'mundo';
  const n = world ? Math.max(2, Math.round(cap * 0.02)) : Math.max(1, Math.round(g.players.length * 0.5));
  const wild = () => g.creatures.filter(c => !c.tg && !c.dg).length;
  for (let i = 0; i < n && wild() < cap; i++) spawnNormal(g, false);
  if (si === 0) { // primavera: más animales
    for (let i = 0; i < 2 && wild() < cap + 4; i++) {
      const pos = freeLandTile(g, 4, 6, 0);
      if (pos) { const ty = pick(g, ['ciervo', 'jabali', 'conejo', 'cabra', 'tortuga']); spawnCreature(g, ty, pos.x, pos.y, world ? rndLv(g, ty) : 1 + Math.floor(g.turn / 15)); }
    }
  }
  if (world) { if (g.turn % 3 === 0 && bossCount(g) < Math.floor(mapArea(g) / 4000) + 1) spawnBoss(g); }
  else if (g.cfg.mode !== 'historia' && g.cfg.mode !== 'oleadas' && !isCit(g) && g.cfg.victory === 'jefes' && g.turn >= 3 && g.turn % 3 === 0 && bossCount(g) < Math.floor(g.players.length / 2) + 1) spawnBoss(g);
  else if (g.cfg.mode !== 'historia' && g.cfg.mode !== 'oleadas' && !isCit(g) && g.turn >= 4 && g.turn % 5 === 0 && bossCount(g) < Math.floor(g.players.length / 3) + 1) spawnBoss(g);
  const wantSites = siteWant(g);
  if (g.turn % 4 === 0 && g.sites.filter(q => !q.dg).length < wantSites) for (let t = 0; t < 3; t++) if (spawnSite(g)) break;
  const gap = (si === 3 ? 10 : 16) * (g.cfg.fauna === 'pacifica' ? 1.8 : g.cfg.fauna === 'agresiva' ? 0.65 : 1);
  if (!world && g.cfg.mode !== 'oleadas' && !isCit(g) && g.turn >= 10 && g.turn - (g.lh || 0) >= gap && rng(g) < 0.4) { if (spawnHorde(g)) g.lh = g.turn; }
}

/* ---------- inicio de turno ---------- */
function refreshUnits(g) {
  for (const u of g.units.slice()) {
    if (u.sm) { const own = g.units.find(x => x.id === u.sm.by); if (!own) { g.units.splice(g.units.indexOf(u), 1); continue; } u.lv = own.lv; }
    const e = eff(g, u);
    if (u.sl > 0) u.sl--;
    if (u.pn > 0) u.pn--;
    if (u.dw > 0) u.dw--;
    if (u.pz) { u.hp = Math.max(1, u.hp - u.pz.d); u.pz.t--; if (u.pz.t <= 0) delete u.pz; }
    let heal = 0, mpct = 0;
    for (const v of g.units) {
      if (v === u || v.o !== u.o || cheb(u, v) !== 1) continue;
      const mp = v.sk.medico + (v.cls ? (S.classMods(v).medico || 0) : 0);
      if (mp) mpct += mp * 0.04;
    }
    heal += Math.min(mpct, 0.5) * e.maxHp;
    if (e.fx.regen) heal += e.fx.regen * e.maxHp;
    if (u.sk.regen) { heal += 0.03 * u.sk.regen * e.maxHp; if (u.hp < e.maxHp) vfx(g, u.x, u.y, 'regen'); } // habilidad Regeneración
    if (cityNear(g, u) && !cityNear(g, u).vela) heal += 0.25 * e.maxHp; else if (cartNear(g, u)) heal += S.CART.heal * e.maxHp;
    if (!u.moved && !u.acted && u.hp < e.maxHp) heal += 0.1 * e.maxHp;
    u.hp = Math.min(e.maxHp, Math.round(u.hp + heal));
    if (u.nh > 0) { u.hp = Math.min(u.hp, u.nhp); u.nh--; if (u.nh <= 0) { delete u.nh; delete u.nhp; } } // hoja profanada: sin curación
    u.mp = e.mov; u.at = e.attacks; u.hits = 0; u.moved = false; u.acted = false; u.mvd = 0; u.ctt = 0;
    if (u.cf > 0) { u.cf--; u.at = 0; u.mp = Math.floor(u.mp / 2); } // encantada/confusa: pierde su ataque este turno
  }
  for (const c of g.cities) { c.crafts = 0; c.built = 0; }
}
function score(g, p) {
  let s = 0;
  for (const u of g.units) if (u.o === p.id) s += u.lv * 5;
  s += g.cities.filter(c => c.owner === p.id).length * 30;
  return s + p.stats.kills * 2 + p.stats.boss * 50 + p.stats.pk * 20;
}
/* ---------- modo Historia ---------- */
const storyUnits = g => g.units.filter(u => !isAux(u) && g.players[u.o] && g.players[u.o].alive);
function storyGoals(g) {
  const st = g.story, ch = S.STORY.chapters[st.ch];
  if (!ch) return [];
  const kills = g.players.reduce((a, p) => a + p.stats.kills, 0), us = storyUnits(g);
  return ch.goals.map(go => {
    let have = 0, need = go.n || 1;
    if (go.k === 'kills') have = kills - st.base;
    else if (go.k === 'cities') { need = Math.min(g.players.length + (go.extra || 0), g.cities.length); have = g.cities.filter(c => c.owner !== null && g.players[c.owner].alive).length; }
    else if (go.k === 'level') have = us.reduce((a, u) => Math.max(a, u.lv), 0);
    else if (go.k === 'tier') have = us.reduce((a, u) => Math.max(a, ...Object.values(u.eq).map(it => it.t || 0), 0), 0);
    else if (go.k === 'boss') have = st.killed[go.t] ? 1 : 0;
    else if (go.k === 'church') have = g.cities.reduce((a, c) => Math.max(a, c.owner !== null && g.players[c.owner].alive && c.b ? c.b.iglesia || 0 : 0), 0);
    else if (go.k === 'dungeon') have = (st.dg || 0) - (st.bdg || 0);
    return { txt: go.txt, have: Math.min(have, need), need, ok: have >= need };
  });
}
function storySpawn(g, ch) {
  if (!ch.boss) return;
  const maxLv = storyUnits(g).reduce((a, u) => Math.max(a, u.lv), 1), lv = Math.max(ch.lv[1], Math.min(ch.lv[2], maxLv + ch.lv[0]));
  spawnBoss(g, ch.boss, lv);
}
function storyStart(g) {
  for (const a of g.players) for (const b of g.players) if (a.id < b.id) g.dip[pkey(a.id, b.id)] = 'alianza';
  g.story = { ch: 0, base: 0, killed: {}, done: [] };
  ev(g, `📖 ${S.STORY.title}: ${S.STORY.intro}`, null, 'story');
  const c0 = S.STORY.chapters[0];
  ev(g, `📖 Capítulo 1 — ${c0.t}: ${c0.txt}`, null, 'story');
}
function storyTick(g) {
  const st = g.story; if (!st || g.status !== 'playing') return;
  const ch = S.STORY.chapters[st.ch];
  if (ch.boss && !st.killed[ch.boss] && !g.creatures.some(c => c.t === ch.boss)) storySpawn(g, ch); // el jefe del capítulo siempre debe existir
  if (!storyGoals(g).every(x => x.ok)) return;
  if (st.ch >= S.STORY.chapters.length - 1) { // final
    g.status = 'over';
    const alive = g.players.filter(p => p.alive);
    g.winners = alive.map(p => p.id); g.winner = alive.slice().sort((a, b) => score(g, b) - score(g, a))[0].id;
    st.done.push(st.ch); st.fin = true; touch(g);
    ev(g, `🏁 ¡Capítulo ${st.ch + 1} completado! ${S.STORY.outro}`, null, 'story');
    let said = 0; for (const b of alive.filter(x => x.bot)) if (said < 2) { botTalk(g, b, 'win', {}, true); said++; }
    return true;
  }
  const rw = ch.reward;
  if (rw) for (const p of g.players.filter(x => x.alive)) {
    const c = g.cities.filter(x => x.owner === p.id).sort((a, b) => (b.cap ? 1 : 0) - (a.cap ? 1 : 0))[0]; if (!c) continue;
    for (const k in rw.m) c.st.m[k] = (c.st.m[k] || 0) + rw.m[k];
    if (rw.w) c.st.it.push(rareItem(g, { w: rw.w }));
  }
  st.done.push(st.ch); st.ch++; st.base = g.players.reduce((a, p) => a + p.stats.kills, 0); st.bdg = st.dg || 0; touch(g);
  const nx = S.STORY.chapters[st.ch];
  ev(g, `📖 ¡Capítulo ${st.ch} completado! ${ch.done}${rw ? ' Cada capital recibe materiales y un objeto de botín.' : ''}`, null, 'story');
  ev(g, `📖 Capítulo ${st.ch + 1} — ${nx.t}: ${nx.txt}`, null, 'story');
  storySpawn(g, nx);
}
function storyInfo(g) {
  const st = g.story; if (!st) return null;
  const ch = S.STORY.chapters[Math.min(st.ch, S.STORY.chapters.length - 1)];
  return { n: S.STORY.chapters.length, ch: st.ch, fin: !!st.fin, title: ch.t, txt: ch.txt, goals: storyGoals(g), done: st.done.map(i => ({ t: S.STORY.chapters[i].t, txt: S.STORY.chapters[i].done || S.STORY.outro })), intro: S.STORY.intro, lost: !!st.lost };
}
/* ---------- modo Oleadas ---------- */
function waveStart(g) {
  for (const a of g.players) for (const b of g.players) if (a.id < b.id) g.dip[pkey(a.id, b.id)] = 'alianza';
  g.wave = { n: 0, next: S.WAVES.first, ids: [], cleared: 0, boss: null };
  ev(g, `🌊 Modo Oleadas: resistid ${S.WAVES.total} oleadas de criaturas. La primera llega en el turno ${S.WAVES.first}. Cada ${S.WAVES.boss} oleadas viene un jefe. ¡Todos estáis aliados!`, null, 'story');
}
function waveLeft(g) { // cuenta las criaturas de la oleada que siguen atacando (las que se dispersan tras agotar su tiempo dejan de contar; los jefes siempre)
  const w = g.wave, ids = new Set(w.ids), left = g.creatures.filter(c => ids.has(c.id) && (c.tg || S.CREATURES[c.t].boss));
  w.ids = left.map(c => c.id); return left.length;
}
function waveSpawn(g) {
  const w = g.wave; w.n++;
  const n = w.n, lv = 1 + Math.round(n * 1.1), cnt = 3 + Math.floor(n * 0.7);
  const types = n < 5 ? ['goblin', 'lobo', 'esqueleto'] : n < 10 ? ['goblin', 'orco', 'zombi', 'arana', 'lobo'] : n < 15 ? ['orco', 'troll', 'esqueleto', 'zombi'] : ['troll', 'orco', 'golem', 'esqueleto'];
  const cities = g.cities.filter(c => c.owner !== null && g.players[c.owner].alive);
  const hum = g.players.filter(p => p.alive).length, targets = Math.min(cities.length, Math.max(1, Math.ceil(hum / 2)));
  const picked = []; while (picked.length < targets) { const c = pick(g, cities.filter(x => !picked.includes(x))); picked.push(c); }
  let made = 0; for (const city of picked) { const m = spawnHorde(g, { city, n: cnt, lv, types, ttl: 40, ids: w.ids, quiet: true }); if (m) made += m; }
  let boss = '';
  if (n % S.WAVES.boss === 0) {
    const bt = S.WAVES.bosses[Math.min(S.WAVES.bosses.length - 1, n / S.WAVES.boss - 1)], c = spawnBoss(g, bt, lv + 3);
    if (c) { w.ids.push(c.id); boss = ` ¡Y viene un jefe: ${S.CREATURES[bt].n}!`; }
  }
  w.cleared = 0; w.next = g.turn + S.WAVES.every; touch(g);
  ev(g, `🌊 ¡Oleada ${n} de ${S.WAVES.total}! ${made} criaturas de nivel ${lv} marchan sobre ${picked.map(c => c.name).join(', ')}.${boss}`, null, 'horde', 'horde');
  for (const p of g.players.filter(x => x.alive && x.bot)) botReact(g, 'horda', p, {}, 0.3);
}
function waveTick(g) {
  const w = g.wave; if (!w || g.status !== 'playing') return;
  if (w.n && !w.cleared && w.ids.length && !waveLeft(g)) { // oleada superada: botín para cada capital
    w.cleared = w.n; w.ids = [];
    for (const p of g.players.filter(x => x.alive)) {
      const c = g.cities.filter(x => x.owner === p.id).sort((a, b) => (b.cap ? 1 : 0) - (a.cap ? 1 : 0))[0]; if (!c) continue;
      const m = { hueso: 4 + 2 * w.n, cuero: 4 + 2 * w.n, hierro: 2 + w.n }; if (w.n >= 6) m.acero = Math.floor(w.n / 3); if (w.n >= 10) m.alma = Math.floor(w.n / 5);
      for (const k in m) c.st.m[k] = (c.st.m[k] || 0) + m[k];
      if (w.n % S.WAVES.boss === 0) c.st.it.push(rareItem(g, {}));
    }
    ev(g, `✅ ¡Oleada ${w.n} superada! Cada capital recibe materiales${w.n % S.WAVES.boss === 0 ? ' y un objeto de botín' : ''}.`, null, 'story');
    touch(g);
  }
  if (w.n >= S.WAVES.total) {
    if (w.cleared >= S.WAVES.total) {
      g.status = 'over'; w.fin = true; const alive = g.players.filter(p => p.alive);
      g.winners = alive.map(p => p.id); g.winner = alive.slice().sort((a, b) => score(g, b) - score(g, a))[0].id; touch(g);
      ev(g, `🏁 ¡Las ${S.WAVES.total} oleadas han sido derrotadas! Las ciudades están a salvo. Victoria de todo el grupo.`, null, 'story');
      let said = 0; for (const b of alive.filter(x => x.bot)) if (said < 2) { botTalk(g, b, 'win', {}, true); said++; }
    }
    return;
  }
  if (g.turn >= w.next) waveSpawn(g);
}
function waveInfo(g) {
  const w = g.wave; if (!w) return null;
  return { n: w.n, total: S.WAVES.total, next: Math.max(0, w.next - g.turn), left: w.ids.length ? waveLeft(g) : 0, boss: S.WAVES.boss, fin: !!w.fin, lost: !!w.lost, cleared: w.cleared || 0, every: S.WAVES.every };
}
/* ---------- mundo abierto ---------- */
function placeUnitsAround(g, c, owner, n, lv, armT) {
  const w = g.map.w, spots = [];
  for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) if (dx || dy) spots.push({ x: c.x + dx, y: c.y + dy, d: Math.abs(dx) + Math.abs(dy) });
  spots.sort((a, b) => a.d - b.d || rng(g) - 0.5);
  const out = [];
  for (const s of spots) {
    if (out.length >= n) break;
    if (!inB(g, s.x, s.y) || !'gfhd'.includes(terrAt(g, s.x, s.y))) continue;
    const ix = idx(g);
    if (ix.U.has(s.y * w + s.x) || ix.T.has(s.y * w + s.x) || ix.C.has(s.y * w + s.x)) continue;
    const nu = newUnit(g, owner, s.x, s.y); out.push(nu);
    if (lv > 1) { nu.lv = lv; nu.pts = lv; }
    if (armT) for (const slot of ['casco', 'guantes', 'hombreras', 'pechera', 'pantalones', 'botas']) nu.eq[slot] = { id: g.nid++, k: slot, t: armT };
  }
  return out;
}
function spawnMerc(g, p) { // mercenario: una sola unidad que despierta junto a una ciudad de algún reino (sin ciudad propia)
  const w = g.map.w, towns = g.cities.filter(c => c.owner !== null && g.players[c.owner] && g.players[c.owner].ruler && (c.bp || 0) >= 3 && (c.bp || 0) < 25);
  const pool = towns.length ? towns : g.cities.filter(c => c.owner !== null); if (!pool.length) return null;
  const city = pick(g, pool), lvStart = Math.max(1, Math.min(20, g.cfg.startLevel | 0 || 1));
  p.ex = p.ex || new Uint8Array(w * g.map.h); p.merc = true; p.prot = g.turn + S.WORLD.prot;
  const spots = []; for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) if (dx || dy) spots.push({ x: city.x + dx, y: city.y + dy, d: Math.abs(dx) + Math.abs(dy) });
  spots.sort((a, b) => a.d - b.d || rng(g) - 0.5);
  const ix = idx(g);
  for (const s of spots) {
    if (!inB(g, s.x, s.y) || !'gfhd'.includes(terrAt(g, s.x, s.y)) || ix.U.has(s.y * w + s.x) || ix.C.has(s.y * w + s.x) || ix.T.has(s.y * w + s.x)) continue;
    const u = newUnit(g, p.id, s.x, s.y); if (lvStart > 1) { u.lv = lvStart; u.pts = lvStart; }
    if (g.cfg.hero !== 'no') { u.hero = S.HERO.emb[0]; p.hero = u.id; }
    refreshUnits(g); ev(g, `🎒 Despiertas en una posada de ${city.name} (${g.players[city.owner].name}). Eres un mercenario: una sola unidad, sin ciudad propia.`, [p.id], 'sys');
    return city;
  }
  return null;
}
function worldPeace(g, p) { for (const r of g.players) if (r.ruler && r.id !== p.id && !pactOf(g, p.id, r.id)) g.dip[pkey(p.id, r.id)] = 'paz'; } // los jugadores nuevos empiezan en paz con todos los reinos
function spawnPlayer(g, p, opt) { // nace en un lugar libre y lejos de los demás
  const w = g.map.w, h = g.map.h;
  if (g.map.dz) worldPeace(g, p);
  if (opt && opt.start === 'solo' && worldMapOn(g)) return spawnMerc(g, p);
  p.merc = false;
  let pos = null;
  if (g.map.dz) { // mundo vivo: tierras libres entre los reinos, lejos de las ciudades
    for (let pass = 0; pass < 4 && !pos; pass++) {
      const minC = [11, 8, 6, 4][pass];
      for (let t = 0; t < 1500 && !pos; t++) {
        const x = ri(g, 4, w - 5), y = ri(g, 4, mapH0(g) - 5), k = y * w + x;
        if (!'gfd'.includes(g.map.t.charAt(k)) || +g.map.dz.charAt(k) > Math.min(1, pass)) continue;
        if (g.cities.some(c => cheb(c, { x, y }) < minC)) continue;
        pos = { x, y };
      }
    }
  } else
  for (let pass = 0; pass < 3 && !pos; pass++) {
    const minOwned = [18, 10, 6][pass], minNeutral = [7, 5, 3][pass];
    for (let t = 0; t < 600 && !pos; t++) {
      const x = ri(g, 5, w - 6), y = ri(g, 5, h - 6);
      if (!'gfhd'.includes(g.map.t.charAt(y * w + x))) continue;
      if (pass < 2 && regionIdx(g, x, y) > pass) continue; // los jugadores nuevos empiezan en las tierras seguras (o medias si están llenas)
      if (g.cities.some(c => cheb(c, { x, y }) < (c.owner !== null ? minOwned : minNeutral))) continue;
      pos = { x, y };
    }
  }
  if (!pos) return null;
  const base = g.cfg.biome === 'desierto' ? 'd' : 'g', arr = g.map.t.split('');
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const k = (pos.y + dy) * w + pos.x + dx; if (!'gfhd'.includes(arr[k])) arr[k] = base; }
  g.map.t = arr.join('');
  for (const c of g.creatures.slice()) if (cheb(c, pos) <= 8) removeCreature(g, c); // zona segura al llegar
  const city = { id: g.nid++, x: pos.x, y: pos.y, owner: p.id, name: 'Capital de ' + p.name, cap: true, st: { m: { cuero: 10, hueso: 8 }, it: [] }, crafts: 0 };
  g.cities.push(city); touch(g);
  p.ex = new Uint8Array(w * h);
  p.prot = g.turn + S.WORLD.prot; // protección de novato
  const nStart = Math.max(1, Math.min(14, g.cfg.startUnits | 0 || 4)), lvStart = Math.max(1, Math.min(20, g.cfg.startLevel | 0 || 1)), armT = ({ hierro: 2, acero: 3 })[g.cfg.startArmor] || 0;
  const us = placeUnitsAround(g, city, p.id, nStart, lvStart, armT);
  if (g.cfg.hero !== 'no' && us[0]) { us[0].hero = S.HERO.emb[0]; p.hero = us[0].id; }
  refreshUnits(g);
  return city;
}
function joinWorld(g, name, token, opts) {
  if (g.cfg.mode !== 'mundo' || g.status !== 'playing') return null;
  const p = addPlayer(g, name, false, token, true);
  if (!p) return null;
  p.act = true;
  const c = spawnPlayer(g, p, opts);
  if (!c) { g.players.pop(); return null; }
  ev(g, p.merc ? `🎒 ${p.name} llega al mundo como mercenario.` : `🌱 ${p.name} ha llegado al mundo.`, null, 'sys');
  touch(g);
  return p;
}
function decayTick(g) { // las ciudades sin unidades de su dueño cerca vuelven a ser neutrales
  const N = Math.max(1, parseInt(g.cfg.decay, 10) || 24);
  for (const c of g.cities) {
    if (c.owner === null) { c.idle = 0; continue; }
    if (g.units.some(u => u.o === c.owner && cheb(u, c) <= 2)) { c.idle = 0; continue; }
    c.idle = (c.idle || 0) + 1;
    if (N > 4 && c.idle === N - 3) ev(g, `⚠️ ${c.name} quedará abandonada en 3 turnos si no llevas una unidad a ella.`, [c.owner], 'city');
    if (c.idle >= N) {
      const old = c.owner, was = c.name;
      unlinkCity(g, c); c.owner = null; c.idle = 0; c.crafts = 0; touch(g); // las mejoras se conservan
      c.name = c.cap ? 'Ruinas de ' + g.players[old].name : c.name; c.cap = false;
      c.st = { m: { cuero: ri(g, 2, 6), hueso: ri(g, 1, 5) }, it: [] };
      ev(g, `🏚️ ${was} fue abandonada y vuelve a ser neutral (${N} turnos sin unidades tuyas cerca).`, [old], 'city');
    }
  }
}
function respawnTick(g) { // un jugador sin unidades recibe unos refugiados para no quedarse bloqueado (no se puede reclutar)
  for (const p of g.players) {
    if (p.ruler) continue; // los reinos no renacen: si pierden sus soldados, sus ciudades quedan expuestas
    if (g.units.some(u => u.o === p.id && !isAux(u)) || (g.rv || []).some(r => r.o === p.id)) continue;
    if (p.merc && !g.cities.some(c => c.owner === p.id)) { if (spawnMerc(g, p)) ev(g, '🎒 Tu mercenario cayó: despiertas de nuevo en una posada.', [p.id], 'sys'); continue; }
    const city = g.cities.filter(c => c.owner === p.id).sort((a, b) => (b.cap ? 1 : 0) - (a.cap ? 1 : 0))[0];
    if (city) { if (placeUnitsAround(g, city, p.id, 2, 1, 0).length) ev(g, `🌱 Dos refugiados se unen a ${city.name}: te habías quedado sin unidades.`, [p.id], 'sys'); }
    else if (spawnPlayer(g, p)) ev(g, `🌱 Empiezas de nuevo en un lugar libre del mundo: perdiste todas tus unidades y ciudades.`, [p.id], 'sys');
  }
}
/* ---------- tipos de final (modos Normal y Reto de una unidad) ---------- */
const victoryKind = g => (g.cfg.mode === 'normal' || g.cfg.mode === 'uno') ? (g.cfg.victory || 'ultimo') : 'ultimo';
function champLv(g, p) { return g.units.reduce((a, u) => (u.o === p.id && !isAux(u) && !u.bs) ? Math.max(a, u.lv) : a, 0); }
function domShare(g, p) { return g.cities.length ? g.cities.filter(c => c.owner === p.id).length / g.cities.length : 0; }
function victoryInfo(g) { // progreso hacia el final elegido (para el cliente)
  const k = victoryKind(g), V = S.VICTORY[k];
  if (k === 'ultimo' || !V) return null;
  const rows = g.players.filter(p => p.alive).map(p => ({ id: p.id, v: k === 'dominio' ? Math.round(domShare(g, p) * 100) : k === 'jefes' ? p.stats.boss : k === 'campeon' ? champLv(g, p) : k === 'puntos' ? score(g, p) : score(g, p) }));
  rows.sort((a, b) => b.v - a.v);
  const hold = g.vic && g.vic.hold ? { id: g.vic.hold.id, n: g.vic.hold.n } : null;
  return { k, goal: k === 'dominio' ? Math.round(V.pct * 100) : k === 'jefes' ? V.n : k === 'campeon' ? V.lv : k === 'puntos' ? V.pts : g.cfg.maxTurns, hold: hold, need: V.hold || 0, rows: rows.slice(0, 6) };
}
function victoryWin(g, p, text) {
  g.status = 'over'; g.winner = p.id; g.winners = null;
  ev(g, `🏁 ${text}`, null, 'sys');
  let said = 0; for (const b of g.players.filter(x => x.bot && x.alive)) if (said < 2) { botTalk(g, b, b.id === p.id ? 'win' : 'lose', {}, true); said++; }
  return true;
}
function victoryCheck(g) {
  const k = victoryKind(g), V = S.VICTORY[k];
  if (!V || k === 'ultimo' || k === 'tiempo') return false;
  g.vic = g.vic || {};
  const al = g.players.filter(p => p.alive);
  if (k === 'jefes') { const w = al.filter(p => p.stats.boss >= V.n).sort((a, b) => b.stats.boss - a.stats.boss || score(g, b) - score(g, a))[0]; if (w) return victoryWin(g, w, `¡${w.name} ha derrotado a ${w.stats.boss} jefes y gana la partida!`); }
  else if (k === 'campeon') { const w = al.filter(p => champLv(g, p) >= V.lv).sort((a, b) => champLv(g, b) - champLv(g, a))[0]; if (w) return victoryWin(g, w, `¡${w.name} ha llevado una unidad a nivel ${champLv(g, w)} y gana la partida!`); }
  else if (k === 'puntos') { const w = al.filter(p => score(g, p) >= V.pts).sort((a, b) => score(g, b) - score(g, a))[0]; if (w) return victoryWin(g, w, `¡${w.name} llega a ${score(g, w)} puntos y gana la partida!`); }
  else if (k === 'dominio') {
    const lead = al.slice().sort((a, b) => domShare(g, b) - domShare(g, a))[0];
    if (lead && domShare(g, lead) >= V.pct) {
      if (!g.vic.hold || g.vic.hold.id !== lead.id) { g.vic.hold = { id: lead.id, n: 0 }; ev(g, `⚠️ ${lead.name} controla el ${Math.round(domShare(g, lead) * 100)}% de las ciudades. Si lo mantiene ${V.hold} turnos, gana la partida.`, null, 'sys'); }
      else { g.vic.hold.n++; if (g.vic.hold.n < V.hold) ev(g, `⏳ ${lead.name} domina el mapa: ${g.vic.hold.n}/${V.hold} turnos.`, null, 'sys'); }
      if (g.vic.hold.n >= V.hold) return victoryWin(g, lead, `¡${lead.name} ha dominado el mapa ${V.hold} turnos y gana la partida!`);
    } else if (g.vic.hold) { const pr = g.players[g.vic.hold.id]; ev(g, `🛡️ Se ha roto el dominio de ${pr ? pr.name : 'un jugador'}: la cuenta vuelve a empezar.`, null, 'sys'); g.vic.hold = null; }
  }
  return false;
}
function checkEnd(g) {
  if (g.cfg.mode === 'mundo') return false; // el mundo abierto no termina
  for (const p of g.players) {
    if (!p.alive) continue;
    const units = g.units.filter(u => u.o === p.id && !isAux(u)).length;
    const cities = isCit(g) ? g.cities.filter(c => c.cit) : g.cities.filter(c => c.owner === p.id);
    const canRec = isLab(g) ? ((g.rv || []).some(r => r.o === p.id) || (g.graves || []).some(gr => gr.o === p.id && cities.some(c => canAfford(c.st.m, reviveCost(gr, c))))) : g.cfg.mode !== 'uno' && cities.some(c => isKing(g, p.id) ? Object.keys(S.KING.beasts).some(k => canAfford(c.st.m, beastCost(g, c, k))) : canAfford(c.st.m, recruitCost(g, p.id, c)));
    if (units === 0 && !canRec) {
      p.alive = false;
      if (!isCit(g)) for (const c of cities) { unlinkCity(g, c); c.owner = null; }
      g.props = g.props.filter(x => x.from !== p.id && x.to !== p.id);
      for (const k of Object.keys(g.dip)) { const [a, b] = k.split('-').map(Number); if (a === p.id || b === p.id) { delete g.dip[k]; delete g.brk[k]; } }
      ev(g, `☠️ ${p.name} ha sido eliminado.`, null, 'sys');
      if (p.bot) botTalk(g, p, 'elim', {}, true);
    }
  }
  if (g.cfg.mode === 'historia' && g.story) { // fin de la historia: victoria al completar el último capítulo, derrota si cae todo el grupo
    if (g.status === 'over') return true;
    const al = g.players.filter(p => p.alive);
    if (!al.length) { g.status = 'over'; g.story.lost = true; g.winner = g.players.slice().sort((a, b) => score(g, b) - score(g, a))[0].id; ev(g, `💀 ${S.STORY.lost}`, null, 'story'); return true; }
    if (!al.some(p => !p.bot) && !g.cfg.sim) { g.status = 'over'; g.story.lost = true; g.winner = al[0].id; ev(g, '🏁 Fin de la partida: no quedan jugadores humanos.', null, 'sys'); return true; }
    return false;
  }
  if (isCit(g) && g.cw) { // ciudadela: la victoria y la caída de la plaza llegan en citTick; aquí, si no queda nadie
    if (g.status === 'over') return true;
    const al = g.players.filter(p => p.alive);
    if (!al.length) { g.status = 'over'; g.cw.lost = true; g.winner = g.players.slice().sort((a, b) => score(g, b) - score(g, a))[0].id; ev(g, '💀 Nadie queda para defender la Ciudadela.', null, 'story'); return true; }
    if (!al.some(p => !p.bot) && !g.cfg.sim) { g.status = 'over'; g.cw.lost = true; g.winner = al[0].id; ev(g, '🏁 Fin de la partida: no quedan jugadores humanos.', null, 'sys'); return true; }
    return false;
  }
  if (isLab(g) && g.lab) { // laberinto: la victoria llega en labTick; aquí solo la derrota
    if (g.status === 'over') return true;
    const al = g.players.filter(p => p.alive);
    if (!al.length) { g.status = 'over'; g.lab.lost = true; g.winner = g.players.slice().sort((a, b) => score(g, b) - score(g, a))[0].id; ev(g, '💀 Las velas se apagaron: nadie queda con vida en el laberinto.', null, 'story'); return true; }
    if (!al.some(p => !p.bot) && !g.cfg.sim) { g.status = 'over'; g.lab.lost = true; g.winner = al[0].id; ev(g, '🏁 Fin de la partida: no quedan jugadores humanos.', null, 'sys'); return true; }
    return false;
  }
  if (g.cfg.mode === 'coliseo' && g.status === 'over') return true; // el Coliseo termina en colRun; el resto de finales (un solo jugador vivo, sin humanos…) sigue el camino general
  if (g.cfg.mode === 'oleadas' && g.wave) { // oleadas: la victoria llega en waveTick; aquí solo la derrota
    if (g.status === 'over') return true;
    const al = g.players.filter(p => p.alive);
    if (!al.length) { g.status = 'over'; g.wave.lost = true; g.winner = g.players.slice().sort((a, b) => score(g, b) - score(g, a))[0].id; ev(g, '💀 Las criaturas han arrasado todas las ciudades. Las oleadas vencieron.', null, 'story'); return true; }
    if (!al.some(p => !p.bot) && !g.cfg.sim) { g.status = 'over'; g.wave.lost = true; g.winner = al[0].id; ev(g, '🏁 Fin de la partida: no quedan jugadores humanos.', null, 'sys'); return true; }
    return false;
  }
  if (g.cfg.mode === 'equipos' && g.nTeams) { // fin por equipos: gana el último equipo con jugadores vivos
    const al = g.players.filter(p => p.alive), tm = new Set(al.map(p => p.team));
    if (tm.size <= 1) {
      g.status = 'over';
      const t = al.length ? al[0].team : 0, mem = g.players.filter(p => p.team === t);
      g.winners = mem.map(p => p.id); g.winner = mem.slice().sort((a, b) => score(g, b) - score(g, a))[0].id;
      ev(g, `🏁 Fin de la partida. ¡Gana el equipo ${S.TEAM_E[t]} ${t + 1}!: ${mem.map(p => p.name).join(', ')}.`, null, 'sys');
      const win = new Set(g.winners); let said = 0; for (const b of g.players.filter(x => x.bot && x.alive)) if (said < 2) { botTalk(g, b, win.has(b.id) ? 'win' : 'lose', {}, true); said++; }
      return true;
    }
    if (!al.some(p => !p.bot) && !g.cfg.sim) { g.status = 'over'; g.winner = al.slice().sort((a, b) => score(g, b) - score(g, a))[0].id; ev(g, '🏁 Fin de la partida: no quedan jugadores humanos.', null, 'sys'); return true; }
    return false;
  }
  if (g.cfg.mode === 'rey' && g.king !== undefined && g.king !== null) { // fin del reto del Rey Demonio
    const kp = g.players[g.king], rest = g.players.filter(p => p.alive && p.id !== g.king);
    if (!kp.alive || !rest.length) {
      g.status = 'over';
      if (!kp.alive) { g.winners = rest.map(p => p.id); g.winner = rest.sort((a, b) => score(g, b) - score(g, a))[0].id; ev(g, `🏁 ¡El Rey Demonio ${kp.name} ha caído! Victoria de la alianza: ${g.winners.map(i => g.players[i].name).join(', ')}.`, null, 'sys'); }
      else { g.winner = g.king; g.winners = null; ev(g, `🏁 ¡El Rey Demonio ${kp.name} ha derrotado a todos! Gana ${kp.name}.`, null, 'sys'); }
      const win = new Set(g.winners || [g.winner]); let said = 0; for (const b of g.players.filter(x => x.bot && x.alive)) if (said < 2) { botTalk(g, b, win.has(b.id) ? 'win' : 'lose', {}, true); said++; }
      return true;
    }
    if (!g.players.some(p => p.alive && !p.bot) && !g.cfg.sim) { g.status = 'over'; g.winner = kp.alive ? g.king : rest[0].id; ev(g, '🏁 Fin de la partida: no quedan jugadores humanos.', null, 'sys'); return true; }
    return false;
  }
  if (g.cfg.mode === 'civ') return civEnd(g);
  if (victoryCheck(g)) return true;
  const alive = g.players.filter(p => p.alive);
  const humans = alive.filter(p => !p.bot);
  const limit = g.cfg.maxTurns > 0 && g.turn >= g.cfg.maxTurns;
  const allied = alive.length > 1 && humans.length > 0 && alive.every(a => alive.every(b => a === b || pactOf(g, a.id, b.id) === 'alianza'));
  if (alive.length <= 1 || allied || (humans.length === 0 && !g.cfg.sim) || limit) {
    g.status = 'over';
    const pool = alive.length ? alive : g.players;
    g.winner = pool.slice().sort((a, b) => score(g, b) - score(g, a))[0].id;
    if (allied) { g.winners = alive.map(p => p.id); ev(g, `🏁 Fin de la partida. Victoria compartida de la alianza: ${alive.map(p => p.name).join(', ')}.`, null, 'sys'); }
    else ev(g, `🏁 Fin de la partida. Gana ${g.players[g.winner].name}.`, null, 'sys');
    { const win = new Set(g.winners || [g.winner]); let said = 0; for (const b of g.players.filter(x => x.bot && x.alive)) if (said < 2) { botTalk(g, b, win.has(b.id) ? 'win' : 'lose', {}, true); said++; } }
    return true;
  }
  return false;
}

/* ---------- eventos del mundo (v1.26): clima, torneos y mercaderes ambulantes ---------- */
function dayNightTick(g) {
  if (g.cfg.dn === 'no' || g.cfg.mode === 'laberinto') return;
  const nt = S.isNight(g.turn);
  if (g.nt === undefined) { g.nt = nt; if (nt) ev(g, '🌙 Cae la noche: las criaturas son más fuertes y agresivas, y ves menos. ¡Enciende una antorcha 🔦!', null, 'season'); return; }
  if (nt === g.nt) return; g.nt = nt; touch(g);
  ev(g, nt ? `🌙 Cae la noche (${S.DN.night} turnos): las criaturas agresivas pegan un 25% más, se mueven más y ven mejor que tú. ¡Quédate junto a una antorcha 🔦 o a tu ciudad!` : `☀️ Amanece: vuelve el día (${S.DN.len - S.DN.night} turnos tranquilos).`, null, 'season');
}
function weatherTick(g) {
  if (evMode(g) === 'calma') { g.wx = null; return; }
  if (!g.wx) { g.wx = { k: 'sol', left: 2 }; return; }
  if (--g.wx.left > 0) return;
  const si = S.seasonIdx(g.turn);
  const k = wpick(g, S.WEATHER_ORDER.map(x => [x, S.WEATHER[x].w[si]]).filter(x => x[1] > 0)), prev = g.wx.k;
  g.wx = { k, left: ri(g, 2, 4) };
  if (k !== prev) { const W = S.WEATHER[k]; ev(g, `${W.e} ${W.n}: ${W.d}`, null, 'season'); }
}
function giveLoot(g, u, mats, item) { // lo que no cabe en la mochila va al almacén de la capital
  const lost = addMats(u, mats), home = tradeHome(g, u.o);
  for (const m in lost) if (home) home.st.m[m] = (home.st.m[m] || 0) + lost[m];
  if (item) { if (invW(u) + 2 <= capOf(u)) u.inv.it.push(item); else if (home) home.st.it.push(item); }
  return Object.keys(lost).length > 0 || (item && !u.inv.it.includes(item));
}
function tournTick(g) {
  if (evMode(g) !== 'todo' || g.cfg.mode === 'historia') { g.tourn = null; return; }
  const T = S.TOURN, t = g.tourn;
  if (t) { if (g.turn >= t.end) { tournResolve(g, t); g.tourn = null; } return; }
  if (g.turn >= T.first && (g.turn - T.first) % T.every === 0) {
    const pos = freeLandTile(g, 6, 5, 1) || freeLandTile(g, 4, 3, 0);
    if (!pos) return;
    g.tourn = { x: pos.x, y: pos.y, start: g.turn, end: g.turn + T.len };
    botAnyTalk(g, 'tn_new', {}, 0.5);
    ev(g, `🏟️ ¡Torneo! Se abre una arena ${dirText(g, pos)} del mapa (${pos.x}, ${pos.y}). Quien tenga la mejor unidad en la arena (o pegada a ella) dentro de ${T.len} turnos gana gemas, un objeto raro y experiencia.`, null, 'season');
  }
}
function tournResolve(g, t) {
  const rad = S.TOURN.radius;
  const ent = g.units.filter(u => !isAux(u) && !u.bs && cheb(u, t) <= rad);
  if (!ent.length) { ev(g, '🏟️ El torneo termina sin participantes: nadie se presentó en la arena.', null, 'season'); return; }
  const sc = u => { const e = eff(g, u); return u.lv * 10 + e.dmg + e.def + e.maxHp / 10 + rng(g) * 4; };
  const best = ent.map(u => ({ u, s: sc(u) })).sort((a, b) => b.s - a.s)[0].u, p = g.players[best.o];
  const gems = {}; for (let i = 0; i < 2; i++) { const k = rollGem(g, 0.7); gems[k] = (gems[k] || 0) + 1; }
  const item = rareItem(g, { w: [20, 35, 30, 12, 3] });
  const full = giveLoot(g, best, gems, item);
  const xp = 60 + 4 * best.lv; gainXp(g, best, xp);
  p.stats.tourn = (p.stats.tourn || 0) + 1;
  if (p.bot) botReact(g, 'tn_win', p, {}, 1); else botAnyTalk(g, 'tn_gz', { n: p.name }, 0.6);
  ev(g, `🏆 ¡${best.name} (nivel ${best.lv}) de ${p.name} gana el torneo entre ${ent.length} participante(s)! Premio: ${fmtMats(gems)}, ${S.itemName(item)} y ${xp} de experiencia${full ? ' (lo que no cupo en su mochila va al almacén de su capital)' : ''}.`, null, 'boss');
}
const MERCH_NAMES = ['Barnabás', 'Zora', 'Tibalt', 'Marisol', 'Hakim', 'Odalys', 'Fenwick', 'Lirio'];
function merchCap(g) { return g.cfg.mode === 'mundo' ? 1 + Math.floor(mapArea(g) / 5000) : Math.min(S.MERCH.max, 1 + Math.floor(g.players.length / 4)); }
function gemValue(k) { const m = S.MATS[k]; return m && m.gem ? [0, 5, 14, 40][m.lv] : 1; }
const MERCH_MARKUP = 1.3, MERCH_RISE = 1.1; // recargo del mercader y subida de precio de lo que queda tras cada venta
function merchOffers(g) {
  const pay = v => { v *= MERCH_MARKUP; return v <= 12 ? { hierro: Math.max(1, Math.ceil(v / 1.5)) } : { acero: Math.ceil(v / 3) }; };
  const o = [];
  const gk = rollGem(g, 0.5); o.push({ k: 'gem', give: { [gk]: 1 }, cost: pay(gemValue(gk)) });
  const gk2 = rollGem(g, 0.2); if (gk2 !== gk) o.push({ k: 'gem', give: { [gk2]: 1 }, cost: pay(gemValue(gk2)) });
  const bun = pick(g, [{ alma: 3 }, { escama: 1 }, { acero: 6 }, { alma: 2, acero: 2 }]); o.push({ k: 'mat', give: bun, cost: pay(tradeValue(bun)) });
  const it = rareItem(g, { w: [30, 40, 22, 7, 1] }); // objeto: precio según su valor de referencia (nivel de material + efectos), mitad en almas y mitad en acero
  const P = S.itemVal(it) * MERCH_MARKUP; o.push({ k: 'item', item: it, give: {}, cost: { alma: Math.max(1, Math.ceil(P * 0.5 / 4)), acero: Math.max(1, Math.ceil(P * 0.5 / 3)) } });
  o.push({ k: 'map', give: {}, cost: { hierro: 8 } });
  return o;
}
function merchRise(mer) { // cada venta encarece un 10% lo que queda (no se puede vaciar el carro a precio base)
  for (const q of mer.offers) if (!q.sold) for (const m in q.cost) q.cost[m] = Math.max(q.cost[m] + 1, Math.ceil(q.cost[m] * MERCH_RISE));
}
function merchTick(g) {
  g.merch = g.merch || []; const cit = isCit(g);
  if (!cit && evMode(g) !== 'todo') { g.merch = []; return; }
  for (const m of g.merch.slice()) {
    if (g.turn >= m.until) { g.merch.splice(g.merch.indexOf(m), 1); ev(g, `🛒 ${m.name} recoge su carro y se marcha.`, null, 'season'); continue; }
    if (!cit && rng(g) < 0.6) { // deambula
      const [dx, dy] = pick(g, S.DIRS), x = m.x + dx, y = m.y + dy, k = y * g.map.w + x, ix = idx(g);
      if (inB(g, x, y) && 'gfhd'.includes(terrAt(g, x, y)) && !ix.U.has(k) && !ix.C.has(k) && !ix.T.has(k)) { m.x = x; m.y = y; }
    }
  }
  if (cit) { citMerchSpawn(g); return; }
  if (g.turn % S.MERCH.every === S.MERCH.offset && g.merch.length < merchCap(g)) {
    const pos = freeLandTile(g, 5, 4, 0) || freeLandTile(g, 3, 3, 1);
    if (pos) {
      const m = { id: g.nid++, x: pos.x, y: pos.y, name: pick(g, MERCH_NAMES), until: g.turn + S.MERCH.stay, offers: merchOffers(g) };
      g.merch.push(m);
      ev(g, `🛒 Llega un mercader ambulante, ${m.name}, ${dirText(g, pos)} del mapa (${pos.x}, ${pos.y}). Se queda ${S.MERCH.stay} turnos, pero deambula. Pon una unidad a su lado y toca el 🛒 para comprar.`, null, 'season');
    }
  }
}
function offerText(o) { const a = []; if (o.item) a.push(S.itemName(o.item)); if (Object.keys(o.give).length) a.push(fmtMats(o.give)); if (o.k === 'map') a.push('mapa de un cofre cercano'); return a.join(' + '); }
function doMerch(g, p, m) {
  const mer = (g.merch || []).find(x => x.id === (m.id | 0));
  if (!mer) return 'Ese mercader ya no está';
  const u = g.units.find(x => x.id === (m.u | 0) && x.o === p.id && !isAux(x));
  if (!u) return 'Elige una de tus unidades junto al mercader';
  const cit = isCit(g), city = cit ? citCity(g) : null;
  if (cit ? !citAtCity(g, u) : cheb(u, mer) > 1) return cit ? 'Tu unidad debe estar dentro de las murallas' : 'Tu unidad debe estar al lado del mercader';
  const o = mer.offers[m.i | 0];
  if (!o) return 'Oferta no válida';
  if (o.sold) return 'Eso ya está vendido';
  if (cit && !city) return 'La ciudad no está disponible';
  if (!canAfford(cit ? city.st.m : u.inv.m, o.cost)) return cit ? `Faltan materiales en el almacén de la ciudad: ${fmtMats(o.cost)}` : `${u.name} no lleva lo necesario: ${fmtMats(o.cost)}. Pagas con lo que lleva la unidad en la mochila`;
  const pay = Object.values(o.cost).reduce((a, b) => a + b, 0), get = Object.values(o.give).reduce((a, b) => a + b, 0) + (o.item ? 2 : 0);
  if (!cit && o.k !== 'map' && invW(u) - pay + get > capOf(u)) return 'No te cabe en la mochila';
  spend(cit ? city.st.m : u.inv.m, o.cost);
  if (o.k === 'map') {
    let pos = null;
    for (let t = 0; t < 60 && !pos; t++) { const bs = cit ? S.CIT.plaza : u, R = cit ? 26 : 9, x = bs.x + ri(g, -R, R), y = bs.y + ri(g, -R, R), k = y * g.map.w + x, ix = idx(g); if (inB(g, x, y) && 'gfhd'.includes(terrAt(g, x, y)) && !ix.U.has(k) && !ix.C.has(k) && !ix.T.has(k) && !g.sites.some(q => q.x === x && q.y === y) && cheb(bs, { x, y }) >= (cit ? 12 : 3)) pos = { x, y }; }
    if (!pos) { const pool = cit ? city.st.m : u.inv.m; for (const c in o.cost) pool[c] = (pool[c] || 0) + o.cost[c]; return 'El mercader no encuentra ningún sitio cercano: prueba en otro momento'; }
    g.sites.push({ id: g.nid++, x: pos.x, y: pos.y, k: 'cofre' }); o.sold = true; merchRise(mer); touch(g);
    return { msg: `🗺️ Mapa del tesoro: hay un cofre en (${pos.x}, ${pos.y}).` };
  }
  if (cit) { for (const k in o.give) city.st.m[k] = (city.st.m[k] || 0) + o.give[k]; if (o.item) city.st.it.push(o.item); }
  else { addMats(u, o.give); if (o.item) u.inv.it.push(o.item); }
  o.sold = true; merchRise(mer);
  return { msg: `Comprado: ${offerText(o)}${cit ? ' (va al almacén de la ciudad)' : ''}` };
}
/* ---------- crías: dos unidades juntas cerca de una ciudad ---------- */
const BREED_NEED = { tres: 3, cinco: 5 };
function breedTick(g) {
  const need = BREED_NEED[g.cfg.breed];
  g.pairs = g.pairs || {};
  if (!need) { g.pairs = {}; return; }
  const near = u => isCit(g) ? citInside(u.x, u.y) : g.cities.some(c => c.owner === u.o && cheb(u, c) <= 2); // v1.79: en la Ciudadela vale cualquier lugar dentro de la muralla (y para todos los jugadores)
  const ok = u => u.hp >= eff(g, u).maxHp * 0.5 && (u.bc || 0) <= g.turn && near(u);
  const seen = {}, used = new Set(), next = {};
  const list = g.units.filter(u => !isAux(u) && !u.bs && ok(u));
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const a = list[i], b = list[j];
    if (a.o !== b.o || cheb(a, b) !== 1 || used.has(a.id) || used.has(b.id)) continue;
    if (g.cfg.gender !== 'no' && S.sexOf(a) === S.sexOf(b)) continue; // hace falta pareja ♂ + ♀
    used.add(a.id); used.add(b.id);
    const key = Math.min(a.id, b.id) + '-' + Math.max(a.id, b.id);
    let n = Math.min(need, (g.pairs[key] || 0) + 1);
    if (n >= need) {
      if (g.units.filter(u => u.o === a.o && !isAux(u)).length >= (isCit(g) ? ((g.players[a.o] || {}).bot ? S.CIT.botUnits : maxUnitsOf(g)) : BREED_MAX)) { next[key] = n; continue; } // espera a que haya sitio (v1.82: los bots tienen tope propio en la Ciudadela)
      const ix = idx(g); let spot = null;
      for (const p of [a, b]) for (let r = 1; r <= 2 && !spot; r++) for (let dy = -r; dy <= r && !spot; dy++) for (let dx = -r; dx <= r && !spot; dx++) {
        const x = p.x + dx, y = p.y + dy;
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r || !inB(g, x, y)) continue;
        const k = y * g.map.w + x;
        if (!'gfhd'.includes(terrAt(g, x, y)) || ix.U.has(k) || ix.C.has(k) || ix.T.has(k)) continue;
        spot = { x, y };
      }
      if (!spot) { next[key] = n; continue; }
      const kid = newUnit(g, a.o, spot.x, spot.y);
      const pb = x => (x.bn || { hp: 0, dmg: 0 }); // la cría hereda lo mejor de sus padres y suma el bonus de nacimiento: cada generación es más fuerte
      kid.bn = { hp: Math.max(pb(a).hp, pb(b).hp) + BREED_BONUS.hp, dmg: Math.max(pb(a).dmg, pb(b).dmg) + BREED_BONUS.dmg };
      kid.sx = S.sexSeed(S.ptSeed(kid.id * 13 + g.turn)); kid.gen = Math.max(a.gen || 0, b.gen || 0) + 1; kid.bc = g.turn + BREED_WAIT; kid.born = g.turn;
      { const L = Math.max(1, Math.min(S.MAX_LEVEL || 53, Math.round(((a.lv || 1) + (b.lv || 1)) / 2))); kid.lv = L; kid.pts = L; } // nace con el nivel promedio de sus padres
      kid.hp = eff(g, kid).maxHp; kid.moved = true; kid.acted = true; kid.mp = 0; kid.at = 0;
      a.bc = b.bc = g.turn + BREED_WAIT;
      ev(g, `👶 ${a.name} y ${b.name} tienen una cría: ${kid.name} (generación ${kid.gen}, nivel ${kid.lv}, +${kid.bn.hp} salud y +${kid.bn.dmg} daño de nacimiento).`, [a.o], 'birth');
      continue; // el contador de la pareja se reinicia
    }
    next[key] = n;
  }
  g.pairs = next;
}

/* ---------- chat de la partida ---------- */
const CHAT_KEEP = 80, CHAT_SHOW = 60;
/* ---------- bots que hablan ---------- */
function pushChat(g, pid, x, bot) {
  g.chat.push({ id: ++g.cid, p: pid, x, tu: g.turn, ts: Date.now(), al: 0, bot: bot ? 1 : 0 });
  if (g.chat.length > CHAT_KEEP) g.chat.splice(0, g.chat.length - CHAT_KEEP);
}
function botTalk(g, bot, key, vars, force) { // force: respuesta directa (sin límites de frecuencia)
  if (g.cfg.botChat !== 'si' || !bot || !bot.bot || g.status === 'lobby') return false;
  if (bot.ruler && !force) return false; // los reyes solo hablan cuando se les responde
  if (!force) {
    if (g._bt && g._bt.t === g.turn && g._bt.n >= 2) return false; // máx. 2 comentarios espontáneos por turno
    if (bot._bc !== undefined && g.turn - bot._bc < 3) return false; // y cada bot calla unos turnos entre comentarios
    g._bt = g._bt && g._bt.t === g.turn ? g._bt : { t: g.turn, n: 0 }; g._bt.n++; bot._bc = g.turn;
  }
  pushChat(g, bot.id, BC.line(bot.pers || 'equilibrado', key, () => rng(g), vars, g.turn), true);
  touch(g);
  return true;
}
function botReplies(g, pid, text, allies) { // un bot contesta si lo nombras («Morgana, ...») o dices «bots»
  if (g.cfg.botChat !== 'si') return;
  const from = g.players[pid];
  const bots = g.players.filter(b => b.bot && b.alive && (!allies || pactOf(g, pid, b.id) === 'alianza'));
  let who = bots.filter(b => BC.addressed(text, b.name));
  if (!who.length && BC.mentionsBots(text) && bots.length) who = [bots[Math.floor(rng(g) * bots.length)]];
  const it = BC.intent(text);
  for (const b of who.slice(0, 2)) {
    let key = it;
    if (it === 'paz') {
      const recent = b.wr && b.wr[pid] !== undefined && g.turn - b.wr[pid] <= 6;
      key = pactOf(g, pid, b.id) ? 'paz_ya' : recent ? 'paz_no' : 'paz_si';
    }
    const mm = botMem(b, pid); if (['hola', 'estado', 'otro', 'gracias'].includes(key)) { if (mm.gr >= 4) key = 'rencor'; else if (mm.fv >= 4) key = 'leal'; }
    botTalk(g, b, key, { n: from.name }, true);
  }
}
function botReact(g, key, bot, vars, prob) { if (bot && bot.bot && bot.alive !== false && rng(g) < prob) botTalk(g, bot, key, vars, false); }
function botAnyTalk(g, key, vars, prob) { const bs = g.players.filter(b => b.bot && b.alive); if (bs.length && rng(g) < prob) botTalk(g, bs[Math.floor(rng(g) * bs.length)], key, vars, false); }
function chat(g, pid, text, allies) {
  if (g.status === 'lobby') return 'El chat se abre cuando empieza la partida';
  const p = g.players[pid];
  if (!p || p.bot) return 'No puedes escribir en el chat';
  const x = String(text === undefined || text === null ? '' : text).replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 200);
  if (!x) return 'Escribe un mensaje';
  const now = Date.now();
  p._ct = (p._ct || []).filter(t => now - t < 10000);
  if (p._ct.length >= 5) return 'Estás escribiendo muy rápido: espera unos segundos';
  p._ct.push(now);
  g.chat.push({ id: ++g.cid, p: pid, x, tu: g.turn, ts: now, al: allies ? 1 : 0 });
  if (g.chat.length > CHAT_KEEP) g.chat.splice(0, g.chat.length - CHAT_KEEP);
  try { botReplies(g, pid, x, !!allies); } catch (e) { console.error('bot chat', e.message); }
  return null;
}
const chatFor = (g, pid) => (g.chat || []).filter(m => !m.al || m.p === pid || pactOf(g, m.p, pid) === 'alianza').slice(-CHAT_SHOW);

/* ---------- protagonista ---------- */
function reviveTick(g) {
  if (!g.rv || !g.rv.length) return;
  const left = [];
  for (const r of g.rv) {
    const p = g.players[r.o];
    if (!p || !p.alive) continue;
    if (r.due > g.turn + 1) { left.push(r); continue; } // el tick ocurre antes de pasar al turno siguiente
    const cs = g.cities.filter(c => c.owner === r.o).sort((a, b) => (b.cap ? 1 : 0) - (a.cap ? 1 : 0) + (r.city ? (b.id === r.city ? 2 : 0) - (a.id === r.city ? 2 : 0) : 0));
    if (!cs.length && p.merc) { const towns = g.cities.filter(c => c.owner !== null && g.players[c.owner] && g.players[c.owner].ruler && (c.bp || 0) >= 3 && (c.bp || 0) < 25); if (towns.length) cs.push(pick(g, towns)); } // el mercenario despierta en una posada
    if (!cs.length) { left.push(r); continue; } // sin ciudad no puede volver
    const ix = idx(g); let spot = null; const c0 = cs[0];
    for (let d = 1; d <= 3 && !spot; d++) for (let dy = -d; dy <= d && !spot; dy++) for (let dx = -d; dx <= d && !spot; dx++) {
      const x = c0.x + dx, y = c0.y + dy;
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== d || !inB(g, x, y)) continue;
      const k = y * g.map.w + x;
      if (!(c0.dg ? 'r' : 'gfhd').includes(terrAt(g, x, y)) || ix.U.has(k) || ix.C.has(k) || ix.T.has(k)) continue;
      spot = { x, y };
    }
    if (!spot) { left.push(r); continue; }
    const u = newUnit(g, r.o, spot.x, spot.y); if (c0.dg) u.dg = c0.dg;
    if (r.keep) { u.eq = r.keep.eq; u.inv = r.keep.inv; }
    if (r.bs) u.bs = r.bs;
    u.name = r.name; u.hero = r.emb; u.cls = r.cls; u.sub = r.sub; u.bn = r.bn; u.gen = r.gen || 0; u.kl = r.kl || 0; if (r.sx) u.sx = r.sx; if (r.hd) { u.hd = r.hd; u.sx0 = r.sx0; u.sx = r.hd.sx; } u.sk = r.sk; u.lv = r.lv; u.pts = r.pts; u.xp = 0;
    for (let i = 0; i < (r.emb ? S.HERO.loss : 1) && u.lv > 1; i++) { // pierde niveles: primero puntos sin gastar, luego habilidades
      u.lv--;
      if (u.pts > 0) u.pts--; else { const k = Object.keys(u.sk).sort((a, b) => u.sk[b] - u.sk[a])[0]; if (u.sk[k] > 0) u.sk[k]--; }
    }
    u.hp = eff(g, u).maxHp; u.mp = 0; u.at = 0; u.moved = true; u.acted = true;
    if (r.emb) p.hero = u.id;
    ev(g, `${u.hero || '🪦'} ¡${u.name} regresa a ${c0.name} (nivel ${u.lv})!`, [r.o], 'lvl');
  }
  g.rv = left;
}
function advanceTurn(g) {
  if (g.status !== 'playing') return;
  g._dm = {};
  const lim = g.cfg.mode === 'mundo' ? 0 : g.cfg.idleTurns === undefined ? 2 : g.cfg.idleTurns;
  for (const p of g.players) {
    if (!p.alive || p.bot) continue;
    if (p.act) p.idle = 0; else p.idle = (p.idle || 0) + 1;
    p.act = false;
    if (lim > 0 && !p.auto && p.idle >= lim) {
      p.auto = true;
      ev(g, `🤖 ${p.name} lleva ${p.idle} turnos sin aparecer: un bot dirige su ejército hasta que vuelva.`, null, 'sys');
    }
  }
  for (const p of g.players) if (p.alive && !p.bot && !p.auto) { try { autoRun(g, p); } catch (e) { console.error('auto error', e); } }
  if (isCit(g)) for (const p of g.players) if (p.alive && !p.bot && !p.auto) { try { squadRun(g, p); } catch (e) { console.error('squad error', e); } }
  if (isCit(g)) for (const p of g.players) if (p.alive && !p.bot && !p.auto) { try { instinctRun(g, p); } catch (e) { console.error('instinct error', e); } }
  botDiplomacy(g); tradeTick(g);
  for (const p of g.players) if (p.alive && (p.bot || p.auto)) { try { botTurn(g, p); } catch (e) { console.error('bot error', e); } }
  if (g.cfg.mode === 'civ') for (const p of g.players) if (p.alive && !p.bot && !p.auto) for (const u of g.units.filter(x => x.o === p.id && x.bld && x.auto)) { try { civAutoBuilder(g, p, u); } catch (e) { console.error('auto builder error', e); } }
  angelsTurn(g);
  try { garAuto(g); } catch (e) { console.error('gar error', e); }
  creaturesTurn(g);
  worldTick(g);
  try { breedTick(g); reviveTick(g); } catch (e) { console.error('breed/revive error', e); }
  try { storyTick(g); } catch (e) { console.error('story error', e); }
  try { waveTick(g); } catch (e) { console.error('wave error', e); }
  try { if (isCit(g)) citTick(g); } catch (e) { console.error('cit error', e); }
  try { labTick(g); } catch (e) { console.error('lab error', e); }
  try { if (g.cfg.mode === 'civ') civTick(g); } catch (e) { console.error('civ error', e); }
  try { colTick(g); } catch (e) { console.error('coliseo error', e); }
  if (g.cfg.mode === 'mundo') { try { decayTick(g); respawnTick(g); wbTick(g); misTick(g); govTick(g); } catch (e) { console.error('world error', e); } }
  if (checkEnd(g)) { g.dirty = true; return; }
  g.turn++;
  recordHist(g);
  refreshUnits(g);
  runOrders(g);
  for (const p of g.players) p.ready = false;
  g.endsAt = Date.now() + g.cfg.turnHours * 3600000;
  ev(g, `— Turno ${g.turn} —`, null, 'turn');
  if (g.turn > 1 && (g.turn - 1) % S.SEASON_LEN === 0) { const se = S.SEASONS[S.seasonIdx(g.turn)]; ev(g, `${se.e} Llega ${se.lead}. ${se.d}`, null, 'season'); }
  try { dayNightTick(g); weatherTick(g); tournTick(g); merchTick(g); dgTick(g); } catch (e) { console.error('events error', e); }
  g.dirty = true;
}

/* ---------- bots ---------- */
const BOT_LV = {
  facil:   { need: 1.7, recruit: 5, tier: 2, ench: false, flat: true },
  normal:  { need: 1,   recruit: 8, tier: 4, ench: false, flat: false },
  dificil: { need: 0.8, recruit: 11, tier: 4, ench: true, flat: false },
};
function botCfg(g, p) {
  const pers = p.auto ? 'granjero' : (p.pers || 'equilibrado');
  let pb = (S.PERS[pers] || S.PERS.equilibrado).b;
  const mood = p.bot ? botMood(g, p) : null; // adaptación: cauto si va perdiendo, ambicioso si domina
  if (mood === 'cauto') pb = Object.assign({}, pb, { al: pb.al === 'always' ? 'recent' : pb.al, need: pb.need * 1.25, uVal: pb.uVal * 0.8, cityVal: pb.cityVal - 8, paz: Math.min(1, pb.paz + 0.3), ali: Math.min(1, pb.ali + 0.2) });
  else if (mood === 'ambicioso') pb = Object.assign({}, pb, { al: pb.al === 'always' ? 'always' : pb.al === 'recent' ? 30 : Math.min(pb.al, 30), need: pb.need * 0.85, cityVal: pb.cityVal + 10, paz: pb.paz * 0.5 });
  return { pers, pb, lv: BOT_LV[g.cfg.botLevel] || BOT_LV.normal, mood };
}
function botPickSkill(u) {
  const w = ROLE_W[u.role] || ROLE_W.frontal;
  const tab = [];
  for (const s of S.SKILL_ORDER) if ((u.sk[s] || 0) < S.SKILLS[s].cap) tab.push([s, (w[s] || 0.2) * (1 + 0.3 * (u.sk[s] || 0))]);
  return tab.length ? tab : null;
}
function ehp(hp, def) { return hp / (1 - def / (def + 60)); }
function botGear(g, p, c, u) {
  if (!u.role || !u.pref) return;
  const maxT = botCfg(g, p).lv.tier;
  const slots = ['arma', 'pechera', 'casco', 'pantalones', 'escudo', 'botas', 'hombreras', 'guantes'];
  const sc = it => it.t * 10 + (it.r || 0) * 4;
  for (const slot of slots) {
    let kinds;
    if (slot === 'arma') kinds = [u.pref];
    else if (slot === 'escudo') { if (!(u.role === 'frontal' || u.role === 'tanque') || (u.eq.arma && K[u.eq.arma.k].two) || K[u.pref].two) continue; kinds = ['escudo']; }
    else kinds = [slot];
    const curIt = u.eq[slot], cur = curIt ? curIt.t : 0, curS = curIt ? sc(curIt) : 0;
    const have = c.st.it.filter(it => kinds.includes(it.k) && (it.r || it.t <= maxT) && sc(it) > curS).sort((a, b) => sc(b) - sc(a))[0];
    let item = have;
    if (!item && c.crafts < cityCrafts(c)) {
      for (let t = maxT; t > cur; t--) {
        if (canAfford(c.st.m, S.recipe(kinds[0], t))) { const r = doCraft(g, p, c, kinds[0], t); if (typeof r !== 'string') item = r; break; }
      }
    }
    if (item) {
      const i = c.st.it.indexOf(item);
      if (i >= 0) { c.st.it.splice(i, 1); u.inv.it.push(item); doEquip(g, u, item.id); }
    }
  }
}
function botManage(g, p) {
  if (g.cfg.mode === 'civ') return civBotManage(g, p);
  for (const u of g.units.filter(x => x.o === p.id && !x.sm && x.cls && S.CLASSES[x.cls].summons)) { // invocadores y nigromantes
    if (summonsBy(g, u).length >= S.SUMMON.max) continue;
    const k = S.CLASSES[u.cls].summons[Math.floor(rng(g) * S.CLASSES[u.cls].summons.length)];
    const c = summonCity(g, u);
    if (c && (c.st.m.hueso || 0) >= holyCost(c, S.SUMMON.cost[k]).hueso + 6) doSummon(g, u, k);
  }
  const bc = botCfg(g, p);
  const cap = bc.lv.recruit + bc.pb.rec + (isKing(g, p.id) ? 3 : 0);
  for (const c of g.cities.filter(c => c.owner === p.id)) {
    const near = g.units.filter(u => u.o === p.id && cheb(u, c) <= 1);
    for (const u of near) depositAll(g, u, c);
    if (bc.lv.ench && (c.st.m.alma || 0) >= 3) { // los bots difíciles encantan su mejor equipo
      const it = c.st.it.filter(x => x.t >= 3 && (x.fx || []).length < 2).sort((a, b) => b.t - a.t)[0];
      if (it) doEnchant(g, c, it.id, null);
    }
    for (const gk of Object.keys(c.st.m).filter(k => S.gemOf(k))) { // los bots engastan sus gemas en lo mejor que tengan con engarces libres
      const it = c.st.it.filter(x => x.so && (x.gm || []).filter(Boolean).length < x.so).sort((a, b) => b.t - a.t)[0];
      if (it && c.crafts < cityCrafts(c)) doGem(g, c, it.id, gk);
    }
    if (bc.lv.ench && (c.st.m.acero || 0) >= 4) { const it = c.st.it.filter(x => x.t >= 3 && (x.so || 0) < 2).sort((a, b) => b.t - a.t)[0]; if (it) doSocket(g, c, it.id); }
    for (const u of near) if (!u.bs) botGear(g, p, c, u);
    for (const u of near) { // sobrante de objetos desequipados vuelve al almacén
      for (const it of u.inv.it) c.st.it.push(it);
      u.inv.it = [];
    }
    if (bc.lv !== BOT_LV.facil && g.turn >= 6) {
      const order = bc.pb.order.filter((k, i2, a2) => a2.indexOf(k) === i2).concat(['cuartel', 'herreria', 'muralla', 'iglesia', 'atalaya']).concat(g.cities.filter(x => x.owner === p.id).length >= 2 ? ['taller'] : []).concat(siegeOn(g) && p.aggr && g.turn >= 8 ? ['asedio'] : []).filter((k, i2, a2) => a2.indexOf(k) === i2);
      for (const k of order) {
        const lv = (c.b && c.b[k]) || 0; if (lv >= S.bMax(k)) continue;
        const cost = S.BUILDINGS[k].cost[lv];
        if (canAfford(c.st.m, Object.assign({}, cost, { hierro: (cost.hierro || 0) + 6 }))) { doBuild(g, p, c, k); break; }
      }
    }
    if (c.b && c.b.taller && !builderOf(g, c) && canAfford(c.st.m, Object.assign({}, S.BUILDER.cost, { hierro: S.BUILDER.cost.hierro + 12, cuero: S.BUILDER.cost.cuero + 8 }))) doBuilder(g, p, c);
    const n = g.units.filter(u => u.o === p.id && !isAux(u)).length;
    { const gr = (g.graves || []).filter(x => x.o === p.id).sort((a2, b2) => b2.lv - a2.lv)[0]; if (gr && n < cap && typeof doRevive(g, p, c, gr.id) !== 'string') continue; } // resucita a sus caídos antes de reclutar
    if (n < cap && g.turn >= 2) doRecruit(g, p, c);
  }
}
function botBuilder(g, p, u) { // el constructor de un bot: une sus ciudades con carretera y levanta estaciones de suministros
  const home = g.cities.find(x => x.id === u.bld.c); if (!home) return;
  const mine = g.cities.filter(x => x.owner === p.id);
  const lacks = mine.filter(x => !stationNear(g, x));
  const k = u.y * g.map.w + u.x, onRoad = g.rd && g.rd[k] === 1;
  const nc = mine.find(x => cheb(x, u) <= 3 && !stationNear(g, x));
  if (home.b && home.b.taller >= 2 && onRoad && nc && canAfford(home.st.m, Object.assign({}, S.BUILDER.station, { hierro: S.BUILDER.station.hierro + 4 }))) doStation(g, p, u);
  else if (!(g.rd && g.rd[k]) && canAfford(home.st.m, Object.assign({}, S.BUILDER.road, { hierro: 6 }))) doRoad(g, p, u);
  if (!(home.b && home.b.taller >= 2) || mine.length < 2) return;
  const target = (lacks.filter(x => x !== nc).sort((a, b) => cheb(a, u) - cheb(b, u))[0]) || null;
  if (!target || cheb(target, u) <= 2 || u.mp <= 0) return;
  const r = S.reach(envFor(g, u), u.x, u.y, u.mp); let best = null;
  for (const [key, e] of r) { if (!e.end || key === k) continue; const x = key % g.map.w, y = (key / g.map.w) | 0; if (cheb(u, { x, y }) !== 1) continue; const d = cheb(target, { x, y }) + (g.rd && g.rd[key] ? -0.4 : 0); if (!best || d < best.d) best = { x, y, d }; }
  if (best && best.d < cheb(target, u)) doMove(g, u, best.x, best.y);
}
function distMap(g, tx, ty, br) { // br: las murallas de la Ciudadela cuentan como transitables (rompibles) con coste 4
  const key = tx + ',' + ty + (br ? 'b' : '');
  g._dm = g._dm || {};
  if (g._dm[key]) return g._dm[key];
  const w = g.map.w, h = g.map.h, t = g.map.t;
  const dm = new Float32Array(w * h).fill(1e9);
  dm[ty * w + tx] = 0;
  // cola por cubos (los costes de terreno son enteros): mucho más rápida que un montículo con objetos
  const buckets = [[ty * w + tx]], DX = S.DIRS;
  for (let d = 0; d < buckets.length; d++) {
    const b = buckets[d]; if (!b) continue;
    for (let i = 0; i < b.length; i++) {
      const k = b[i]; if (dm[k] !== d) continue;
      const x = k % w, y = (k - x) / w;
      for (let q = 0; q < DX.length; q++) {
        const nx = x + DX[q][0], ny = y + DX[q][1];
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const nk = ny * w + nx, ch = t.charAt(nk), tc = (br && ch === 'W') ? 4 + Math.round(wlHp(g, nk) / 120) : S.TERR[ch].c;
        if (tc >= 99) continue;
        const nc = d + tc;
        if (nc < dm[nk]) { dm[nk] = nc; (buckets[nc] || (buckets[nc] = [])).push(nk); }
      }
    }
    buckets[d] = null;
  }
  const keys = Object.keys(g._dm);
  if (keys.length > Math.max(60, Math.min(600, Math.floor(48e6 / (w * h * 4))))) delete g._dm[keys[0]]; // más caché en mapas grandes (muchas ciudades como destino)
  g._dm[key] = dm;
  return dm;
}
function headTo(g, u, tx, ty) {
  if (u.mp <= 0) return;
  const w = g.map.w, dm = distMap(g, tx, ty);
  const r = S.reach(envFor(g, u), u.x, u.y, u.mp);
  let best = null, cur = dm[u.y * w + u.x];
  for (const [k, v] of r) {
    if (!v.end) continue;
    const d = dm[k];
    if (d >= cur) continue;
    if (!best || d < best.d || (d === best.d && v.c < best.c)) best = { k, d, c: v.c };
  }
  if (best) doMove(g, u, best.k % w, (best.k - (best.k % w)) / w);
}
function squadPower(g, units) {
  let dpt = 0, hp = 0;
  for (const u of units) { const e = eff(g, u); dpt += e.dmg * e.attacks; hp += ehp(u.hp, e.def); }
  return { dpt, hp, pw: dpt * hp };
}
function botTarget(g, p, squad) {
  p._ok = new Set();
  if (!squad.length) return null;
  const bc = botCfg(g, p), pb = bc.pb;
  const recent = o => p.wr && p.wr[o] !== undefined && g.turn - p.wr[o] <= 8;
  const allow = o => { // ¿puede este bot atacar a ese jugador?
    if (p.auto && g.cfg.mode !== 'rey') return false;
    if (pactOf(g, p.id, o)) return false;
    if (g.cfg.mode === 'equipos') return true; // otros equipos: siempre enemigos
    if (g.cfg.mode === 'rey' && (o === g.king || p.id === g.king)) return true; // el Rey Demonio y sus enemigos siempre están en guerra
    { const mm = botMem(p, o); if (mm.fv >= 6 && mm.gr < 2) return false; if (mm.gr >= 4) return true; }
    if (pb.al === 'recent') return recent(o);
    if (pb.al === 'always') return true;
    return p.aggr || g.turn > pb.al;
  };
  const need = bc.lv.need * pb.need;
  const sq = squadPower(g, squad);
  let cx = 0, cy = 0; for (const u of squad) { cx += u.x; cy += u.y; }
  const cen = { x: Math.round(cx / squad.length), y: Math.round(cy / squad.length) };
  let best = null;
  const consider = (cand, value, dist) => { const s = value / (dist + 4); if (!best || s > best.s) best = { s, ...cand }; };
  for (const c of g.creatures) {
    if (c.dg) continue; // las de mazmorra las gestiona botDgInside
    const d = cheb(c, cen); if (d > 18) continue;
    const cs = cstats(c, g), cd = S.CREATURES[c.t];
    const power = cs.dmg * ehp(cs.mhp, cs.def);
    const nd = (cd.boss ? 2.2 : 1.3) * bc.lv.need * pb.cNeed;
    if (sq.pw < nd * power) continue;
    p._ok.add(c.id);
    let val = 10 + 4 * c.lv + (cd.boss ? 60 : 0) + cd.xp * 0.5 + (c.el ? 25 : 0) + (c.tg ? 15 : 0);
    val *= pb.cVal * (cd.boss ? pb.bVal : 1);
    consider({ x: c.x, y: c.y, ty: 'c' }, val, d);
  }
  for (const c of g.cities) {
    if (c.owner === p.id) continue;
    const d = cheb(c, cen);
    if (c.owner === null) consider({ x: c.x, y: c.y, ty: 'city' }, pb.nCity, d);
    else if (allow(c.owner)) {
      const defenders = g.units.filter(u => u.o === c.owner && cheb(u, c) <= 3);
      const dp = squadPower(g, defenders);
      if (sq.pw > 1.3 * need * dp.pw) consider({ x: c.x, y: c.y, ty: 'city' }, pb.cityVal, d);
    }
  }
  for (const o of g.units) { // v1.69: defensa del hogar: un rival cerca de una ciudad propia se ataca con prioridad, aunque el grupo esté algo por debajo (la ciudad ayuda)
    if (o.o === p.id || o.dg || isAux(o) || pactOf(g, p.id, o.o)) continue;
    const hc = g.cities.find(c => c.owner === p.id && cheb(c, o) <= 6); if (!hc) continue;
    const near = g.units.filter(v => v.o === o.o && cheb(v, o) <= 3), op = squadPower(g, near);
    if (sq.pw > 0.8 * op.pw) { p._ok.add('u' + o.id); consider({ x: o.x, y: o.y, ty: 'u' }, 95 + o.lv * 2, cheb(hc, cen) * 0.5); }
  }
  for (const o of g.units) {
    if (o.o === p.id || !allow(o.o)) continue;
    const d = cheb(o, cen); if (d > 12) continue;
    const near = g.units.filter(v => v.o === o.o && cheb(v, o) <= 3);
    const op = squadPower(g, near);
    if (sq.pw > 1.3 * need * op.pw) { p._ok.add('u' + o.id); consider({ x: o.x, y: o.y, ty: 'u' }, (38 + o.lv * 2) * pb.uVal, d); }
  }
  return best;
}
function bestAttack(g, p, u, e) {
  const w = g.map.w;
  const r = S.reach(envFor(g, u), u.x, u.y, u.mp);
  const reachRange = u.mp + e.range + 1;
  const targets = [];
  for (const c of g.creatures) if (cheb(c, u) <= reachRange && p._ok.has(c.id)) {
    const cs = cstats(c, g);
    targets.push({ tt: 'c', ref: c, x: c.x, y: c.y, hp: c.hp, mhp: cs.mhp, def: cs.def + terrDef(g, c.x, c.y), boss: !!S.CREATURES[c.t].boss });
  }
  for (const o of g.units) if (o.o !== p.id && cheb(o, u) <= reachRange && p._ok.has('u' + o.id)) {
    targets.push({ tt: 'u', ref: o, x: o.x, y: o.y, hp: o.hp, mhp: eff(g, o).maxHp, def: eff(g, o).def + terrDef(g, o.x, o.y), boss: false });
  }
  if (!targets.length) return null;
  const threats = [];
  for (const c of g.creatures) { const cs = cstats(c, g); if (cs.agg > 0 || c.prov) threats.push({ x: c.x, y: c.y, dmg: cs.dmg }); }
  let best = null;
  for (const [k, v] of r) {
    const isStart = k === u.y * w + u.x;
    if (!isStart && !v.end) continue;
    const x = k % w, y = (k - x) / w;
    let danger = 0;
    for (const th of threats) if (cheb(th, { x, y }) <= 2) danger += th.dmg;
    for (const t of targets) {
      const d = cheb({ x, y }, t);
      if (d < e.min || d > e.range) continue;
      const raw = e.dmg * (u.hits === 0 ? 1 : 0.6) * ((e.range > 1 && !e.reach && d === 1) ? 0.6 : 1);
      const dmg = calcDamage(raw, t.def, e.pierce);
      const kill = dmg >= t.hp;
      const ft = p._ft && p._ft.tt === t.tt && p._ft.id === t.ref.id && p._ft.t === g.turn; // focus: remata al herido y sigue el objetivo del grupo
      const s = (kill ? 60 : 0) + dmg + (1 - t.hp / Math.max(1, t.mhp || t.hp)) * 18 + (ft ? 14 : 0) - 0.4 * (danger / Math.max(1, u.hp)) * (e.range > 1 ? 14 : 10) + (e.range > 1 ? d * 3 : 0) - v.c * 0.3;
      if (!best || s > best.s) best = { s, x, y, t, isStart };
    }
  }
  return best;
}
/* ---------- modo Ciudadela (v1.58): una gran ciudad amurallada compartida por todos ---------- */
const isCit = g => g.cfg.mode === 'ciudadela';
const maxUnitsOf = g => isCit(g) ? S.CIT.units : g.cfg.mode === 'civ' ? S.CIV.maxUnits : MAX_UNITS;
const citCity = g => g.cities.find(c => c.cit) || null;
function citInside(x, y) { const r = S.CIT.r; return x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1; }
function citAtCity(g, u) { return citInside(u.x, u.y) || terrAt(g, u.x, u.y) === 'O'; } // dentro de las murallas (o en una puerta) cuenta como «en la ciudad»
function citMap(g) {
  const C = S.CIT, w = C.w, h = C.h, r = C.r, sA = (rng(g) * 1e6) | 0, sB = (rng(g) * 1e6) | 0, t = new Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const nx = x / (w - 1) * 2 - 1, ny = y / (h - 1) * 2 - 1, d = Math.max(Math.abs(nx), Math.abs(ny));
    const hh = fbm(x / 8, y / 8, sA) - Math.pow(d, 5) * 0.4, m = fbm(x / 6, y / 6, sB);
    t[y * w + x] = hh < 0.28 ? 'w' : hh > 0.76 ? 'm' : hh > 0.66 ? 'h' : (m > 0.54 ? 'f' : 'g');
  }
  for (let y = r.y0 - 4; y <= r.y1 + 4; y++) for (let x = r.x0 - 4; x <= r.x1 + 4; x++) t[y * w + x] = 'g'; // claro alrededor de la ciudad
  { const A = C.arena; for (let y = A.y - 3; y <= A.y + 3; y++) for (let x = A.x - 3; x <= A.x + 3; x++) t[y * w + x] = 'g'; for (let y = A.y + 3; y <= C.gates[2].y; y++) t[y * w + A.x] = 'g'; } // claro de la arena y su camino
  for (let y = r.y0 - 1; y <= r.y1 + 1; y++) for (let x = r.x0 - 1; x <= r.x1 + 1; x++) t[y * w + x] = (x < r.x0 || x > r.x1 || y < r.y0 || y > r.y1) ? 'W' : 'g';
  for (const gt of C.gates) {
    t[gt.y * w + gt.x] = 'O';
    const dx = gt.k === 'E' ? 1 : 0, dy = gt.k === 'S' ? 1 : gt.k === 'N' ? -1 : 0; // camino hacia fuera
    for (let i = 1; i <= 12; i++) { const x = gt.x + dx * i, y = gt.y + dy * i; if (x < 1 || y < 1 || x >= w - 1 || y >= h - 1) break; if (t[y * w + x] !== 'g' && t[y * w + x] !== 'W') t[y * w + x] = 'g'; }
  }
  // sin islas: lo que no se alcance a pie desde la plaza pasa a ser agua
  const seen = new Uint8Array(w * h), q = [C.plaza.y * w + C.plaza.x]; seen[q[0]] = 1;
  for (let i = 0; i < q.length; i++) { const x = q[i] % w, y = (q[i] / w) | 0; for (const [dx, dy] of S.DIRS) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const k = Y * w + X; if (!seen[k] && 'gfhdO'.includes(t[k])) { seen[k] = 1; q.push(k); } } }
  for (let k = 0; k < w * h; k++) if (!seen[k] && 'gfhd'.includes(t[k])) t[k] = 'w';
  g.map = { w, h, h0: h, t: t.join('') };
  g.cities = [{ id: g.nid++, x: C.plaza.x, y: C.plaza.y, owner: 0, name: 'La Ciudadela', cap: true, cit: true, st: { m: { cuero: 40, hueso: 30, hierro: 16, acero: 4 }, it: [] }, crafts: 0, b: {} }];
}
const citHell = g => !!(g.cfg && g.cfg.citDiff === 'infierno'); // v1.78: dificultad Infierno (100 oleadas, cada 100 turnos)
const citGap = g => { if (citHell(g)) return 100; const v = +(g.cfg && g.cfg.waveGap); return v > 0 ? v : S.CIT.rest; }; // turnos entre oleadas (ajuste del lobby)
const CIT_DG_BASE = [1, 2, 3, 4, 6, 7]; // v1.82: 6 mazmorras (nivel inicial de cada una); suben +1 cada 6 oleadas hasta el nivel 8
function citDungeons(g) { // 6 entradas fuera de las murallas; se renuevan en cada oleada y suben de nivel
  const C = S.CIT, r = C.r, P = C.plaza, want = [{ x: r.x0 - 3, y: P.y - 5 }, { x: r.x0 - 3, y: P.y + 5 }, { x: r.x1 + 3, y: r.y1 - 1 }, { x: P.x - 4, y: r.y0 - 5 }, { x: r.x1 + 5, y: r.y0 - 2 }, { x: r.x0 + 3, y: r.y1 + 6 }];
  addDungeonBand(g);
  const spots = [];
  for (const w of want) { // la tierra firme más cercana al punto deseado, sin pisar otra entrada ni la muralla
    let best = null;
    for (let dy = -5; dy <= 5; dy++) for (let dx = -5; dx <= 5; dx++) {
      const x = w.x + dx, y = w.y + dy; if (!inB(g, x, y) || !'gfhd'.includes(terrAt(g, x, y)) || citInside(x, y) || spots.some(q => cheb(q, { x, y }) < 5)) continue;
      const d = Math.max(Math.abs(dx), Math.abs(dy)); if (!best || d < best.d) best = { x, y, d };
    }
    spots.push(best || w);
  }
  g.dungeons.forEach((d, i) => { const s = spots[i] || spots[0]; d.x = s.x; d.y = s.y; d.base = d.tier = CIT_DG_BASE[i] || 1; d.zone = i % 3; fillDungeon(g, d); });
}
const citWeak = g => Math.min(3, (g.cw && g.cw.weak) || 0);
const citCnt = (g, pl) => Math.max(1, Math.round(pl.cnt * (1 - 0.1 * citWeak(g))));
function citStart(g) {
  const C = S.CIT;
  g.cfg.hero = 'no'; g.cfg.maxTurns = 0; g.cfg.events = g.cfg.events === 'calma' ? 'calma' : 'clima'; g.cfg.victory = 'ultimo'; g.ratio = 2;
  g.creatures = []; g.sites = []; g.units = []; g.dungeons = []; g.graves = []; g.rv = []; g.starts = [];
  citMap(g); citDungeons(g);
  const w = g.map.w, h = g.map.h;
  for (const a of g.players) for (const b of g.players) if (a.id < b.id) g.dip[pkey(a.id, b.id)] = 'alianza';
  const lvStart = Math.max(1, Math.min(20, g.cfg.startLevel | 0 || 1)), armT = ({ hierro: 2, acero: 3 })[g.cfg.startArmor] || 0, nStart = Math.max(2, Math.min(14, g.cfg.startUnits | 0 || C.startUnits));
  for (const p of g.players) {
    p.ex = new Uint8Array(w * h); p.sq = []; p.sqn = 0;
    for (let i = 0; i < nStart; i++) {
      const sp = dgSpot(g, C.plaza.x, C.plaza.y + 3, 'g', 9); if (!sp) break;
      const nu = newUnit(g, p.id, sp.x, sp.y);
      if (lvStart > 1) { nu.lv = lvStart; nu.pts = lvStart; }
      if (armT) for (const slot of ['casco', 'guantes', 'hombreras', 'pechera', 'pantalones', 'botas']) nu.eq[slot] = { id: g.nid++, k: slot, t: armT };
    }
  }
  ['esp', 'arq', 'lan', 'mag'].slice(0, S.GAR.free).forEach(t => garSpawn(g, g.players[0].id, t)); // dos guarniciones iniciales, de todos
  for (let i = 0; i < 64; i++) spawnNormal(g, true);
  for (let i = 0, tr = 0; i < 22 && tr < 500; tr++) if (spawnSite(g)) i++;
  g.cit = { hp: C.hp, max: C.hp }; g.npcs = []; g.arena = null; g.bar = null; g.merch = [];
  g.cw = { n: 0, next: citGap(g), ids: [], cleared: 0, total: citHell(g) ? 100 : C.waves };
  g.status = 'playing'; g.turn = 1; weatherTick(g);
  for (let i = 0; i < 7; i++) npcMake(g, i < 5 ? 'recluta' : i === 5 ? 'sanador' : 'maestro');
  barRefresh(g);
  g.hist = []; g.chron = []; recordHist(g);
  g.endsAt = Date.now() + g.cfg.turnHours * 3600000;
  for (const p of g.players) p.ready = false;
  refreshUnits(g);
  { const bs = g.players.filter(b => b.bot); for (let i = bs.length - 1; i > 0; i--) { const j = Math.floor(rng(g) * (i + 1)); [bs[i], bs[j]] = [bs[j], bs[i]]; } for (const b of bs.slice(0, 2)) botTalk(g, b, 'start', {}, true); }
  ev(g, `🏰 ¡La Ciudadela! Todos sois dueños de esta ciudad amurallada. ${citHell(g) ? '🔥 ¡MODO INFIERNO! ' : ''}Resistid ${g.cw.total} oleadas: la primera llega en el turno ${citGap(g)}. Entre oleadas, mejorad la ciudad, reclutad y salid a por recursos. Usad las escuadras (🏰) para dar órdenes a muchas unidades a la vez.`, null, 'story');
  touch(g);
  return null;
}
function citPlan(g, n) { // qué trae la oleada n (según los jugadores vivos)
  const C = S.CIT, P = Math.max(1, g.players.filter(p => p.alive).length), k = 1 + C.perPlayer * (P - 1);
  const boss = n % C.boss === 0 ? C.bosses[Math.min(C.bosses.length - 1, n / C.boss - 1)] : null;
  const types = n < 5 ? ['goblin', 'lobo', 'esqueleto'] : n < 10 ? ['goblin', 'orco', 'zombi', 'arana', 'lobo'] : n < 15 ? ['orco', 'troll', 'esqueleto', 'zombi'] : ['troll', 'orco', 'golem', 'esqueleto'];
  let theme = null, ratio = 1, pw0 = 0;
  if (n >= 2) { // v1.65: oleadas temáticas con el bestiario de la Ciudadela (lobos, enjambres, no-muertos) + una criatura clásica para mezclar
    theme = C.themeOrder[(n - 2) % C.themeOrder.length];
    const tier = n < 8 ? 0 : n < 14 ? 1 : 2;
    const old = types.slice(), lv = 1 + Math.round(n * 1.15);
    const tl = C.themes[theme].t, pool = [...new Set(tl.slice(0, tier + 1).flat())]; if (tier < 2 && n >= 5) for (const t of tl[1].concat(tl[2])) if (!pool.includes(t)) pool.push(t); types.splice(0, types.length, ...pool, old[(n * 7) % old.length]); // acumulativo: cada fase suma criaturas; desde la oleada 5 asoman también las de fases siguientes (los jefes menores van de 1 en 1) // en la fase media ya asoma el jefe menor del tema (con 20 oleadas no todos los temas llegan a la fase final)
    const pw = t => { const cs = cstats({ t, lv: Math.min(lv, S.CREATURES[t].max) }); return cs.mhp * cs.dmg * (1 + cs.def / 40); }, avg = a => a.reduce((m, t) => m + pw(t), 0) / a.length;
    const nw = types.filter(t => !(S.CREATURES[t].cit && S.CREATURES[t].xp >= 28)); // sin contar a los jefes menores (van de 1 en 1)
    ratio = nw.length ? avg(nw) / avg(old) : 1; pw0 = nw.length ? avg(nw) : 0; // si las criaturas del tema pegan más que las clásicas, la oleada trae menos para que la dificultad sea parecida
  }
  // v1.77: la cantidad se calcula para que la FUERZA TOTAL de la oleada siga una curva suave (antes daba picos: la 10 y la 14 triplicaban a la anterior)
  const AN = [[1, 1.5], [4, 7], [7, 30], [10, 75], [13, 130], [16, 200], [20, 300]]; // en miles de «fuerza» (vida×daño×defensa) por oleada con 1 jugador; calibrado con la media de las simulaciones anteriores
  let T = AN[AN.length - 1][1];
  if (n > 20) T = AN[AN.length - 1][1] * Math.pow(1.035, n - 20); // más allá de la 20 (solo Infierno) sigue creciendo un 3.5% por oleada
  else if (n <= 1) T = AN[0][1]; else for (let i = 1; i < AN.length; i++) if (n <= AN[i][0]) { const t = (n - AN[i - 1][0]) / (AN[i][0] - AN[i - 1][0]); T = Math.exp(Math.log(AN[i - 1][1]) + (Math.log(AN[i][1]) - Math.log(AN[i - 1][1])) * t); break; }
  const f = ratio > 0.75 ? 0.75 / ratio : 1, byPow = pw0 > 0 ? Math.round(T * 1000 * k * (citHell(g) ? 1.5 : 1) / pw0) : 0;
  return { n, cnt: Math.max(3, Math.min(C.maxEnemies, byPow || Math.round((C.base + C.grow * n) * k * f))), lv: 1 + Math.round(n * 1.15) + (citHell(g) ? 2 + Math.round(n * 0.2) : 0), types, boss, theme };
}
function citLeft(g) { const w = g.cw, ids = new Set(w.ids), left = g.creatures.filter(c => ids.has(c.id) && c.tg); /* v1.82: la que se suelta de la oleada (tg borrado) ya no la retiene */ w.ids = left.map(c => c.id); return left.length; }
function citSpawn(g) {
  const C = S.CIT, w = g.cw; w.n++;
  const pl = citPlan(g, w.n), city = citCity(g), W = g.map.w, H = C.h, ix = idx(g);
  const camps = [];
  for (let tries = 0; tries < 600 && camps.length < Math.min(4, 2 + Math.floor(w.n / 6)); tries++) {
    const x = C.plaza.x + ri(g, -30, 30), y = C.plaza.y + ri(g, -25, 25); if (x < 2 || y < 2 || x > W - 3 || y > H - 3) continue;
    if (!'gfhd'.includes(terrAt(g, x, y)) || cheb({ x, y }, C.plaza) < C.spawnDist + 1 || camps.some(c => cheb(c, { x, y }) < 12)) continue;
    camps.push({ x, y });
  }
  if (!camps.length) camps.push({ x: 3, y: 3 });
  let made = 0;
  const place = (type, lv) => {
    for (let tr = 0; tr < 30; tr++) {
      const cp = pick(g, camps), x = cp.x + ri(g, -3, 3), y = cp.y + ri(g, -3, 3);
      if (!inB(g, x, y) || !'gfhd'.includes(terrAt(g, x, y)) || citInside(x, y)) continue;
      const k = y * W + x; if (ix.U.has(k) || ix.C.has(k) || ix.T.has(k) || g.creatures.some(c => c.x === x && c.y === y)) continue;
      const c = spawnCreature(g, type, x, y, lv); if (citHell(g)) { c.hm = Math.round((1 + 0.06 * (w.n - 1)) * 100) / 100; c.hp = cstats(c, g).mhp; } /* v1.82 Infierno: vida y daño +6% por oleada (el nivel de las criaturas tiene tope y un ejército nivel 99 las barría) */ c.tg = city.id; c.ttl = 150; w.ids.push(c.id); return true; // v1.82: 150 turnos (antes 400) y, pasado ese plazo, deja de contar para superar la oleada
    }
    return false;
  };
  const eliteMax = 1 + Math.floor(w.n / 8); let elites = 0;
  for (let i = 0, n = citCnt(g, pl); i < n; i++) {
    let ty = pick(g, pl.types), dd = S.CREATURES[ty];
    if (dd.cit && dd.xp >= 28) { if (elites >= eliteMax) { for (let t = 0; t < 8 && S.CREATURES[ty].cit && S.CREATURES[ty].xp >= 28; t++) ty = pick(g, pl.types); if (S.CREATURES[ty].cit && S.CREATURES[ty].xp >= 28) continue; } else elites++; } // jefes menores (alfa, reina, liche, caballero): pocos por oleada
    if (place(ty, pl.lv)) made++;
  }
  let boss = '';
  if (pl.boss && place(pl.boss, pl.lv + 3)) { made++; boss = ` ¡Y viene un jefe: ${S.CREATURES[pl.boss].n}!`; for (let b = 1, nb = citHell(g) ? Math.floor(w.n / 25) : 0; b <= nb; b++) if (place(S.CREATURES[C.bosses[(w.n / C.boss + b) % C.bosses.length | 0]] ? C.bosses[(w.n / C.boss + b) % C.bosses.length | 0] : pl.boss, pl.lv + 3)) made++; } // Infierno: +1 jefe extra cada 25 oleadas
  w.cleared = 0; w.cnt = made; w.next = w.n < w.total ? (w.n + 1) * citGap(g) : 0; w.weak = 0; touch(g); /* v1.82: calendario fijo, la oleada n llega en el turno n×separación (100, 200, 300…) */
  for (const d of g.dungeons) if (!g.units.some(u => u.dg === d.id)) { d.tier = Math.min(8, (d.base || 1) + Math.floor(w.n / 6)); fillDungeon(g, d); } // las mazmorras se renuevan (v1.82: hasta el nivel 8)
  const th = pl.theme ? S.CIT.themes[pl.theme] : null;
  ev(g, `🌊 ¡Oleada ${w.n} de ${w.total}!${th ? ' ' + th.e + ' ' + th.n + '.' : ''} ${made} criaturas de nivel ${pl.lv} avanzan hacia la Ciudadela desde ${camps.length > 1 ? camps.length + ' direcciones' : 'el exterior'}.${boss}`, null, 'horde', 'horde');
  for (const p of g.players.filter(x => x.alive && x.bot)) botReact(g, 'horda', p, {}, 0.3);
}

/* ---------- eventos entre oleadas (v1.71): sorpresas mientras se espera la siguiente oleada ---------- */
const CIT_EVENTS = [
  ['caravana', 3, '🐪 Una caravana de suministros llega a la Ciudadela'],
  ['bendicion', 2, '🕊️ Las Guardianas bendicen la Ciudadela'],
  ['taberna', 2, '🍺 Llegan viajeros nuevos a la taberna'],
  ['entreno', 2, '📖 Fiesta de entrenamiento'],
  ['reliquia', 1, '🏺 Se halla una reliquia'],
  ['incursion', 3, '🌑 Noche de sombras'],
];
function citEvent(g) {
  const w = g.cw, C = S.CIT; if (!w || g.status !== 'playing') return;
  if (!(!w.n || w.cleared) || !w.next || w.next - g.turn <= 8) { return; } // solo en la calma, y no justo antes de la oleada
  if (!w.evt) w.evt = g.turn + ri(g, 8, 16);
  if (g.turn < w.evt) return;
  w.evt = g.turn + ri(g, 14, 26);
  const city = citCity(g), k = wpick(g, CIT_EVENTS.map(e => [e[0], e[1]])), n = Math.max(1, w.cleared || w.n || 1), P = Math.max(1, g.players.filter(p => p.alive).length), kk = 1 + 0.6 * (P - 1);
  const head = CIT_EVENTS.find(e => e[0] === k)[2];
  if (k === 'caravana') {
    const m = { hueso: 4 + n, cuero: 4 + n, hierro: 3 + Math.ceil(n / 2) }; if (n >= 4) m.acero = Math.ceil(n / 3); if (n >= 9) m.alma = 1 + Math.floor(n / 6);
    for (const key in m) { m[key] = Math.round(m[key] * kk); city.st.m[key] = (city.st.m[key] || 0) + m[key]; }
    ev(g, `${head}: ${fmtMats(m)} al almacén.`, null, 'season');
  } else if (k === 'bendicion') {
    let c = 0; for (const u of g.units) if (!isAux(u) && !u.dg && S.CIT && u.o !== undefined && g.players[u.o] && g.players[u.o].alive) { const mh = eff(g, u).maxHp; if (u.hp < mh || u.pz) { u.hp = mh; delete u.pz; c++; } }
    ev(g, `${head}: ${c} unidad(es) recuperan toda su vida.`, null, 'season');
  } else if (k === 'taberna') {
    barRefresh(g); ev(g, `${head}: ¡mira la taberna, hay clientes nuevos!`, null, 'season');
  } else if (k === 'entreno') {
    let c = 0; for (const u of g.units) if (!isAux(u) && !u.dg && g.players[u.o] && g.players[u.o].alive) { u.pts = (u.pts | 0) + 1; c++; }
    ev(g, `${head}: ${c} unidad(es) ganan +1 punto de habilidad.`, null, 'season');
  } else if (k === 'reliquia') {
    city.st.it.push(rareItem(g, { w: [0, 10, 30, 35, 25] }));
    ev(g, `${head}: un objeto raro se guarda en el almacén de la Ciudadela.`, null, 'season');
  } else { // incursión: una pequeña banda sin oleada, a cazar antes de que se acerque
    const pl = citPlan(g, n), ix = idx(g), W = g.map.w, H = C.h; let cx = 0, cy = 0, ok = false;
    for (let t = 0; t < 200 && !ok; t++) { cx = C.plaza.x + ri(g, -26, 26); cy = C.plaza.y + ri(g, -22, 22); ok = inB(g, cx, cy) && cx > 3 && cy > 3 && cx < W - 4 && cy < H - 4 && 'gfhd'.includes(terrAt(g, cx, cy)) && cheb({ x: cx, y: cy }, C.plaza) > C.spawnDist; }
    if (!ok) return;
    let made = 0;
    for (let i = 0; i < 3 + Math.min(3, Math.floor(n / 6)) && made < 6; i++) for (let tr = 0; tr < 20; tr++) {
      const x = cx + ri(g, -3, 3), y = cy + ri(g, -3, 3), kx = y * W + x;
      if (!inB(g, x, y) || !'gfhd'.includes(terrAt(g, x, y)) || citInside(x, y) || ix.U.has(kx) || ix.C.has(kx) || ix.T.has(kx) || g.creatures.some(c => c.x === x && c.y === y)) continue;
      const c = spawnCreature(g, pick(g, pl.types), x, y, Math.max(1, pl.lv)); c.ttl = 150; made++; break;
    }
    if (!made) return;
    ev(g, `${head}: una banda de ${made} criaturas (nivel ${Math.max(1, pl.lv)}) merodea cerca de (${cx}, ${cy}). ¡Caza buena!`, null, 'horde');
  }
  touch(g);
}

/* ---------- guarniciones (v1.73) y muralla con vida ---------- */
const garMembers = u => Math.max(1, Math.min(S.GAR.n, Math.ceil(u.hp / S.GAR.types[u.gt || 'esp'].hp)));
function garMix(g, u) { const t = new Set(); for (const v of g.units) if (v !== u && v.gr && (v.gt || 'esp') !== (u.gt || 'esp') && cheb(u, v) <= S.GAR.near) t.add(v.gt || 'esp'); return Math.min(t.size, S.GAR.maxMix); } // tipos distintos cerca: ejército combinado
function garNear(g, u) { let n = 0; for (const v of g.units) if (v !== u && v.gr && cheb(u, v) <= S.GAR.near) n++; return Math.min(n, S.GAR.maxNear); }
const garList = g => g.units.filter(u => u.gr);
const garCap = g => S.GAR.cap + S.GAR.perPlayer * Math.max(1, g.players.filter(p => p.alive).length);
function garCost(g, t) { const n = garList(g).length, k = 1 + S.GAR.step * n, c = {}, B = S.GAR.types[t || 'esp'].cost; for (const m in B) c[m] = Math.ceil(B[m] * k); return c; }
function garSpawn(g, owner, t) {
  const C = S.CIT, sp = dgSpot(g, C.plaza.x, C.plaza.y + 3, 'g', 9); if (!sp) return null;
  const u = newUnit(g, owner, sp.x, sp.y); g.garN = (g.garN | 0) + 1;
  t = S.GAR.types[t] ? t : 'esp'; u.gt = t; u.name = S.GAR.types[t].n + ' ' + g.garN; u.gr = true; u.pts = 0; u.hp = S.GAR.types[t].hp * S.GAR.n; u.lv = 1; return u;
}
function doGarrison(g, p, t) {
  t = S.GAR.types[t] ? t : 'esp';
  if (!isCit(g)) return 'Las guarniciones solo existen en la Ciudadela';
  const city = citCity(g); if (!city) return 'Ciudad no encontrada';
  if (garList(g).length >= garCap(g)) return `Ya hay ${garList(g).length} guarniciones (máximo ${garCap(g)})`;
  const cost = garCost(g, t); if (!canAfford(city.st.m, cost)) return 'Faltan materiales en el almacén: ' + fmtMats(cost);
  const u = garSpawn(g, p.id, t); if (!u) return 'No hay espacio libre en la plaza';
  spend(city.st.m, cost); u.mp = 0; u.at = 0; u.moved = true; u.acted = true; touch(g);
  ev(g, `${S.GAR.e} ${p.name} recluta ${u.name} (4 ${S.GAR.types[t].n.toLowerCase()}). Cuesta ${fmtMats(cost)}.`, null, 'city');
  return null;
}
function garAuto(g) { // las guarniciones sin órdenes defienden solas: golpean a la criatura adyacente
  if (!isCit(g)) return;
  for (const u of garList(g)) {
    if (u.acted || u.at <= 0 || u.hp <= 0) continue;
    const rg = eff(g, u).range, foe = g.creatures.filter(c => cheb(u, c) <= rg && cheb(u, c) >= (rg > 1 ? 1 : 1) && !c.dg).sort((a, b) => a.hp - b.hp)[0]; if (!foe) continue;
    try { const r = doAttack(g, u, 'c', foe.id); if (typeof r !== 'string') u.at = 0; } catch (e) { /* sin objetivo válido */ }
  }
}
const wlMax = g => { const c = citCity(g); return S.WALL.hp + S.WALL.perLevel * ((c && c.b && c.b.muralla) | 0); };
const wlHp = (g, k) => (g.wl && g.wl[k] !== undefined) ? g.wl[k] : wlMax(g);
function setTerrCh(g, k, ch) { const t = g.map.t; g.map.t = t.slice(0, k) + ch + t.slice(k + 1); g._dm = {}; touch(g); }
function wallHit(g, x, y, dmg) {
  const w = g.map.w, k = y * w + x, hp = wlHp(g, k) - dmg; g.wl = g.wl || {};
  if (!g.cw.wm) { g.cw.wm = 1; ev(g, '🧱 ¡Las criaturas atacan la muralla! Si cae un tramo se abrirá una brecha.', null, 'horde'); }
  if (hp <= 0) { g.wl[k] = 0; setTerrCh(g, k, 'd'); ev(g, `🧱 ¡Brecha! Las criaturas derriban un tramo de la muralla en (${x}, ${y}).`, null, 'horde'); return true; }
  g.wl[k] = hp; touch(g); return false;
}
function wallBreak(g, c, cs, gx, gy) { // criatura terrestre atascada ante la muralla: la golpea
  if (!isCit(g) || c.dg || S.CREATURES[c.t].cross) return false;
  const w = g.map.w, dm = distMap(g, gx, gy, true), cur = dm[c.y * w + c.x]; let best = null;
  for (const [dx, dy] of S.DIRS) {
    const x = c.x + dx, y = c.y + dy; if (!inB(g, x, y) || g.map.t.charAt(y * w + x) !== 'W') continue;
    const dd = dm[y * w + x]; if (dd < cur && (!best || dd < best.dd)) best = { x, y, dd };
  }
  if (!best) return false;
  wallHit(g, best.x, best.y, Math.max(1, Math.round(cs.dmg * (S.CREATURES[c.t].boss ? 3 : 1)))); return true;
}
function wallTick(g) { // reparación entre oleadas: tramos dañados se curan solos y las brechas se reconstruyen con materiales
  if (!g.wl) return; const city = citCity(g), mx = wlMax(g), w = g.map.w, ix = idx(g); let fixed = 0;
  for (const key of Object.keys(g.wl)) {
    const k = +key, x = k % w, y = (k - x) / w;
    if (g.creatures.some(c => c.tg && cheb(c, { x, y }) <= 5)) continue; // con enemigos cerca no se repara
    if (g.wl[k] === 0) {
      if (fixed >= S.WALL.perTurn || ix.U.has(k) || ix.C.has(k) || !canAfford(city.st.m, S.WALL.repair)) continue;
      spend(city.st.m, S.WALL.repair); setTerrCh(g, k, 'W'); g.wl[k] = Math.round(mx * 0.5); fixed++;
    } else { g.wl[k] = Math.min(mx, g.wl[k] + Math.ceil(mx * S.WALL.regen)); if (g.wl[k] >= mx) delete g.wl[k]; touch(g); }
  }
  if (fixed) ev(g, `🧱 Se reconstruyen ${fixed} tramo(s) de muralla (${fmtMats(S.WALL.repair)} cada uno).`, null, 'city');
}
/* ---------- criaturas errantes (v1.80): merodean por el mundo entre oleadas; siguen el tema de la próxima oleada ---------- */
function citRoam(g) {
  if (!g.cw || (g.cfg && g.cfg.citRoam === 'no') || g.status !== 'playing') return;
  const R = S.CIT.roam, w = g.cw, C = S.CIT;
  for (const c of g.creatures.slice()) if (c.rm && g.turn >= c.rm) removeCreature(g, c); // se alejan con el tiempo
  const mine = g.creatures.filter(c => c.rm).length, cap = Math.min(R.max, R.cap + Math.floor(w.n / R.per)) + (citHell(g) ? 3 : 0);
  if (mine >= cap || rng(g) > R.chance || (w.ids.length && g.creatures.some(c => w.ids.includes(c.id)))) return; // (sin tocar w.ids) mientras hay una oleada en marcha no salen más
  const pl = citPlan(g, Math.max(1, Math.min(w.total, w.n + 1))), pool = pl.types.filter(t => !(S.CREATURES[t].cit && S.CREATURES[t].xp >= 28) && !S.CREATURES[t].boss);
  if (!pool.length) return;
  const W = g.map.w, H = C.h, ix = idx(g);
  for (let tries = 0; tries < 40; tries++) {
    const x = C.plaza.x + ri(g, -34, 34), y = C.plaza.y + ri(g, -28, 28);
    if (x < 2 || y < 2 || x > W - 3 || y > H - 3 || !'gfhd'.includes(terrAt(g, x, y)) || citInside(x, y) || cheb({ x, y }, C.plaza) < R.minDist) continue;
    const k = y * W + x; if (ix.U.has(k) || ix.C.has(k) || ix.T.has(k) || g.creatures.some(c => c.x === x && c.y === y)) continue;
    const lv = Math.max(1, pl.lv - 2 + ri(g, 0, 2)), c = spawnCreature(g, pick(g, pool), x, y, lv); c.rm = g.turn + R.life + ri(g, 0, 40); return;
  }
}
function citTick(g) {
  const C = S.CIT, w = g.cw, city = citCity(g); if (!w || !city || g.status !== 'playing') return;
  try { citWorldTick(g); } catch (e) { console.error('cit world error', e); }
  try { citDefTick(g); } catch (e) { console.error('cit def error', e); }
  try { citEvent(g); } catch (e) { console.error('cit event error', e); }
  try { citRoam(g); } catch (e) { console.error('cit roam error', e); }
  try { wallTick(g); } catch (e) { console.error('wall error', e); }
  { const mx = C.hp + (C.hpPerWall || 50) * ((city.b && city.b.muralla) || 0); if (mx !== g.cit.max) { if (mx > g.cit.max) g.cit.hp += mx - g.cit.max; g.cit.max = mx; g.cit.hp = Math.min(g.cit.hp, mx); touch(g); } } // v1.77: la integridad de la plaza crece con la muralla
  // las criaturas que llegan a la plaza dañan la integridad de la ciudad
  let dmg = 0;
  for (const c of g.creatures) if (c.tg === city.id && cheb(c, city) <= 2) { const cs = cstats(c, g); dmg += Math.max(1, Math.ceil(cs.dmg / 10)) * (S.CREATURES[c.t].boss ? 3 : 1); }
  if (dmg) { g.cit.hp = Math.max(0, g.cit.hp - dmg); ev(g, `💥 ¡Las criaturas golpean la plaza de la Ciudadela! Integridad −${dmg} (${g.cit.hp}/${g.cit.max}).`, null, 'horde'); touch(g); }
  else if (g.cit.hp < g.cit.max) { g.cit.hp = Math.min(g.cit.max, g.cit.hp + C.repair + ((city.b && city.b.muralla) || 0) * 2); touch(g); }
  if (g.cit.hp <= 0) { g.status = 'over'; w.lost = true; g.winner = g.players.slice().sort((a, b) => score(g, b) - score(g, a))[0].id; ev(g, '💀 La plaza de la Ciudadela ha caído. Las criaturas han vencido.', null, 'story'); return; }
  if (w.n && !w.cleared && w.ids.length && !citLeft(g)) { // oleada superada
    w.cleared = w.n; w.ids = [];
    const P = Math.max(1, g.players.filter(p => p.alive).length), k = 1 + 0.6 * (P - 1), n = w.n;
    const m = { hueso: 5 + 2 * n, cuero: 5 + 2 * n, hierro: 3 + n }; if (n >= 5) m.acero = Math.floor(n / 2); if (n >= 10) m.alma = Math.floor(n / 4);
    for (const key in m) city.st.m[key] = (city.st.m[key] || 0) + Math.round(m[key] * k);
    if (n % C.boss === 0) city.st.it.push(rareItem(g, {}));
    defRepair(g); touch(g);
    ev(g, `✅ ¡Oleada ${n} superada! La Ciudadela recibe materiales${n % C.boss === 0 ? ' y un objeto de botín' : ''}. ${w.n < w.total ? `La siguiente llega en el turno ${w.next} (en ${Math.max(0, w.next - g.turn)} turnos): ¡a mejorar y reclutar!` : ''}`, null, 'story');
  }
  if (w.n >= w.total && w.cleared >= w.total) {
    g.status = 'over'; w.fin = true; const alive = g.players.filter(p => p.alive);
    g.winners = alive.map(p => p.id); g.winner = alive.slice().sort((a, b) => score(g, b) - score(g, a))[0].id; touch(g);
    ev(g, `🏁 ¡Las ${w.total} oleadas han sido derrotadas! La Ciudadela resiste. Victoria de todo el grupo.`, null, 'story');
    return;
  }
  if (w.n < w.total && w.next && g.turn >= w.next) citSpawn(g); // calendario fijo: llega aunque la anterior siga viva
}
/* ---------- Ciudadela (v1.68): defensas de la ciudad ---------- */
const defCap = g => 8 + 2 * ((((citCity(g) || {}).b) || {}).muralla || 0);
function defStat(g, d) {
  const n = (g.cw && g.cw.n) || 0, lv = d.lv;
  switch (d.k) {
    case 'torre': return { range: lv >= 3 ? 6 : 5, shots: lv >= 3 ? 2 : 1, dmg: 14 + 10 * lv + 2 * n };
    case 'escarcha': return { range: 3, hits: 1 + lv, dmg: 4 + 3 * lv + Math.floor(n / 2), slow: lv >= 3 ? 2 : 1 };
    case 'trampa': return { dmg: 40 + 25 * lv + 4 * n, ch: 3, slow: 1 };
    case 'farola': return { light: 2 + lv };
    default: return { hp: 70 + 50 * lv }; // barricada
  }
}
function defZoneOk(g, x, y, k) { // fuera de la muralla, a como mucho 7 casillas; nunca sobre puertas, arena ni terreno impracticable
  const R = S.CIT.r; if (!inB(g, x, y) || y >= mapH0(g)) return 'Casilla fuera del mapa';
  if (x < R.x0 - 7 || x > R.x1 + 7 || y < R.y0 - 7 || y > R.y1 + 7) return 'Demasiado lejos de la muralla (máx. 7 casillas)';
  if (k !== 'farola' && x >= R.x0 - 1 && x <= R.x1 + 1 && y >= R.y0 - 1 && y <= R.y1 + 1) return 'Las defensas se construyen fuera de la muralla';
  if (k === 'farola' && g.map.t.charAt(y * g.map.w + x) === 'W') return 'No sobre la muralla';
  if (S.CIT.gates.some(gt => gt.x === x && gt.y === y)) return 'No puedes bloquear la puerta';
  const A = S.CIT.arena; if (cheb({ x, y }, A) <= 3) return 'Demasiado cerca de la arena';
  if (!'gfhd'.includes(terrAt(g, x, y))) return 'Ahí no se puede construir';
  return null;
}
function doDef(g, p, m) {
  const city = citCity(g); if (!city) return 'Sin ciudad';
  g.defs = g.defs || [];
  const op = m.op;
  if (op === 'build') {
    const T = S.DEFS[m.k]; if (!T) return 'Defensa desconocida';
    const x = m.x | 0, y = m.y | 0, bad = defZoneOk(g, x, y, m.k); if (bad) return bad;
    const ix = idx(g), k = y * g.map.w + x;
    if (ix.U.has(k) || ix.C.has(k) || ix.T.has(k) || g.defs.some(d => d.x === x && d.y === y) || (g.npcs || []).some(n => n.x === x && n.y === y)) return 'Casilla ocupada';
    if (T.free) { if (g.defs.filter(q => q.k === m.k).length >= 12) return 'Máximo 12 farolas'; }
    else if (g.defs.filter(q => !S.DEFS[q.k].free).length >= defCap(g)) return `Máximo ${defCap(g)} defensas (mejorar la muralla sube el límite)`;
    if (!canAfford(city.st.m, T.cost)) return 'Faltan materiales en el almacén: ' + fmtMats(T.cost);
    spend(city.st.m, T.cost);
    const d = { id: (g.defid = (g.defid || 0) + 1), k: m.k, x, y, lv: 1 }; const st = defStat(g, d); d.max = st.hp || 0; d.hp = d.max; d.ch = st.ch || 0;
    g.defs.push(d); touch(g);
    ev(g, `🛡️ ${p.name} construye ${T.e} ${T.n}.`, null, 'site');
    return { msg: `${T.n} construida` };
  }
  const d = g.defs.find(q => q.id === (m.id | 0)); if (!d) return 'Esa defensa ya no existe';
  const T = S.DEFS[d.k];
  if (op === 'up') {
    if (d.lv >= 3) return 'Ya está al máximo';
    const cost = T.up[d.lv - 1]; if (!canAfford(city.st.m, cost)) return 'Faltan materiales en el almacén: ' + fmtMats(cost);
    spend(city.st.m, cost); d.lv++; const st = defStat(g, d); if (d.k === 'barricada') { d.max = st.hp; d.hp = d.max; } if (d.k === 'trampa') d.ch = st.ch; touch(g);
    return { msg: `${T.n} mejorada al nivel ${d.lv}` };
  }
  if (op === 'sell') {
    const back = {}; for (const mt in T.cost) { const n = Math.floor(T.cost[mt] / 2); if (n) back[mt] = n; }
    for (const mt in back) city.st.m[mt] = (city.st.m[mt] || 0) + back[mt];
    g.defs.splice(g.defs.indexOf(d), 1); touch(g);
    return { msg: `${T.n} desmontada` + (Object.keys(back).length ? ' (recuperas ' + fmtMats(back) + ')' : '') };
  }
  return 'Orden desconocida';
}
function defKill(g, c, d) { // una criatura cae por una defensa: el botín va al almacén de la ciudad
  const T = S.CREATURES[c.t], city = citCity(g);
  if (T.rv && !c.rvd) { c.rvd = true; c.hp = Math.max(1, Math.round(cstats(c, g).mhp * T.rv)); ev(g, `🔥 ¡${T.n} resurge de sus cenizas!`, null, 'boss'); touch(g); return; }
  removeCreature(g, c);
  if (T.boss || c.bd || T.ab === 'llamado') for (const mm of g.creatures.filter(x => x.bo === c.id)) removeCreature(g, mm);
  if (city && !c.min) { const dr = rollDrops(g, c); for (const mt in dr) city.st.m[mt] = (city.st.m[mt] || 0) + dr[mt]; }
  g.cit.dk = (g.cit.dk || 0) + 1; touch(g);
}
function defHit(g, d, c, raw, kind) {
  const cs = cstats(c, g), dmg = calcDamage(raw, cs.def, 0);
  c.hp -= dmg; c.hit = true; vfx(g, c.x, c.y, kind, d.x, d.y);
  if (c.hp <= 0) defKill(g, c, d);
}
function citDefTick(g) {
  const ds = g.defs; if (!ds || !ds.length) return;
  const foes = () => g.creatures.filter(c => c.tg && c.hp > 0);
  const near = (d, r) => foes().filter(c => cheb(c, d) <= r).sort((a, b) => cheb(a, d) - cheb(b, d) || a.hp - b.hp);
  for (const d of ds.slice()) {
    const st = defStat(g, d);
    if (d.k === 'torre') { for (let s = 0; s < st.shots; s++) { const t = near(d, st.range)[0]; if (!t) break; defHit(g, d, t, st.dmg, 'shot'); } }
    else if (d.k === 'escarcha') { for (const t of near(d, st.range).slice(0, st.hits)) { t.sl = Math.max(t.sl || 0, st.slow); defHit(g, d, t, st.dmg, 'frost'); } }
    else if (d.k === 'trampa' && d.ch > 0) { const t = near(d, 1)[0]; if (t) { d.ch--; t.sl = Math.max(t.sl || 0, st.slow); defHit(g, d, t, st.dmg, 'trap'); touch(g); } }
    else if (d.k === 'barricada') { // las criaturas pegadas a la barricada la golpean
      let hit = 0; for (const c of g.creatures) if (c.tg && cheb(c, d) <= 1) hit += Math.max(1, Math.ceil(cstats(c, g).dmg * 0.6));
      if (hit) { d.hp -= hit; touch(g); if (d.hp <= 0) { g.defs.splice(g.defs.indexOf(d), 1); ev(g, `💥 ¡Las criaturas destrozan una ${S.DEFS.barricada.n.toLowerCase()}!`, null, 'horde'); } }
    }
  }
}
function defRepair(g) { for (const d of g.defs || []) { const st = defStat(g, d); if (d.k === 'barricada') { d.max = st.hp; d.hp = d.max; } if (d.k === 'trampa') d.ch = st.ch; } }
function citInfo(g, pid, vis) {
  const w = g.cw, p = g.players[pid]; if (!w) return null;
  const left = w.ids.length ? citLeft(g) : 0;
  const wv = vis || visFor(g, pid), W0 = g.map.w;
  const w0 = g.map.w;
  return { gar: { n: garList(g).length, cap: garCap(g), costs: Object.fromEntries(Object.keys(S.GAR.types).map(t => [t, garCost(g, t)])), nb: S.GAR.maxNear }, wm: wlMax(g), wl: Object.keys(g.wl || {}).map(k => { const x = k % w0; return [x, (k - x) / w0, g.wl[k]]; }), hp: g.cit.hp, max: g.cit.max, df: (g.defs || []).map(d => ({ id: d.id, k: d.k, x: d.x, y: d.y, lv: d.lv, hp: d.hp, mx: d.max, ch: d.ch })), dcap: defCap(g), dk: g.cit.dk || 0, arena: S.CIT.arena, lots: S.CIT.lots, market: S.CIT.market,
    npcs: (g.npcs || []).filter(n => wv[n.y * W0 + n.x]).map(n => ({ id: n.id, k: n.k, x: n.x, y: n.y, name: n.name, left: Math.max(0, n.until - g.turn), lv: n.lv, sk: n.sk, cost: n.cost, cls: n.cls, uses: n.uses | 0 })),
    bar: g.bar ? { left: Math.max(0, g.bar.next - g.turn), c: g.bar.c.map(c => ({ id: c.id, rar: c.rar, name: c.name, lv: c.lv, sk: c.sk, cls: c.cls, sub: c.sub, vamp: c.vamp ? 1 : 0, sx: c.sx || 'M', cost: c.cost, taken: c.taken !== undefined })) } : null,
    ar: g.arena ? { open: 1, left: Math.max(0, g.arena.end - g.turn), ent: Object.keys(g.arena.ent).map(Number), rounds: S.ARENA.rounds, last: g.arena.last || null } : { open: 0, next: Math.max(0, arenaNext(g) - g.turn), rounds: S.ARENA.rounds, ent: [] }, r: S.CIT.r, gates: S.CIT.gates, plaza: S.CIT.plaza, units: S.CIT.units,
    pv: (w.scout === w.n + 1 && w.n < w.total) ? (q => ({ n: q.n, cnt: citCnt(g, q), lv: q.lv, types: q.types, boss: q.boss, theme: q.theme }))(citPlan(g, w.n + 1)) : null, weak: citWeak(g), raid: S.CIT.raid, inDg: g.units.filter(u => u.o === pid && u.dg && !u.sm).length,
    w: { n: w.n, total: w.total, next: w.next ? Math.max(0, w.next - g.turn) : 0, left, cnt: w.cnt || 0, cleared: w.cleared || 0, fin: !!w.fin, lost: !!w.lost, boss: S.CIT.boss },
    sq: ((p && p.sq) || []).map(s => ({ id: s.id, n: s.n, k: s.k, x: s.x, y: s.y, g: s.g || null, auto: s.auto ? 1 : 0, pa: s.pa || null, ...(sqStat(g, pid, s)) })) };
}

/* ---------- Coliseo (v1.83): escuela de gladiadores con ejército grande, paz obligatoria y torneos periódicos; v1.85: repeticiones, escuela (entrenar y mercado), apuestas, MVP y títulos ---------- */
const colSeasons = g => Math.max(3, Math.min(30, parseInt(g.cfg.colSeasons, 10) || S.COL.seasons));
const colEvery = g => Math.max(3, Math.min(100, parseInt(g.cfg.colEvery, 10) || S.COL.every));
const colCapital = (g, p) => g.cities.find(c => c.owner === p.id && c.cap) || g.cities.find(c => c.owner === p.id);
const colTitle = pts => { let t = S.COL.ranks[0][1]; for (const r of S.COL.ranks) if (pts >= r[0]) t = r[1]; return t; };
function colStart(g) {
  g.cfg.hero = 'no'; g.cfg.startLevel = 1; g.cfg.startArmor = 'no'; // todos empiezan iguales
  if ((g.cfg.startUnits | 0) < 8) g.cfg.startUnits = 12; // ejército grande desde el principio
  if (!g.cfg.breed || g.cfg.breed === 'apagado') g.cfg.breed = 'tres';
  for (const a of g.players) for (const b of g.players) if (a.id < b.id) g.dip[pkey(a.id, b.id)] = 'paz'; // sin ataques entre jugadores fuera de la arena
  g.col = { n: 0, total: colSeasons(g), next: colEvery(g), glory: {}, last: null, hist: [], bets: {}, mk: {}, rp: [] };
  for (const p of g.players) colMarket(g, p);
  ev(g, `🏟️ ¡El Coliseo! Cada jugador dirige una escuela de gladiadores. Hay paz entre vosotros: cazad, forjad, criad, entrenad y fichad gladiadores en el mercado. Cada ${colEvery(g)} turnos (primero en el turno ${g.col.next}) se celebra un torneo: vuestros ${S.COL.team} mejores gladiadores se enfrentan a los de los demás, y podéis apostar acero por el campeón. Tras ${g.col.total} torneos gana quien tenga más gloria.`, null, 'story');
}
function colMarket(g, p) { // 4 gladiadores a la venta para este jugador hasta el próximo torneo
  const n = g.col.n, mul = 1 + n * 0.25, c = [];
  const W = S.BAR.rar.map((r, i) => [i, r[2] + (i >= 2 ? n * 1.2 : -n * 0.8)]).filter(x => x[1] > 0);
  for (let i = 0; i < S.COL.market; i++) {
    const rar = wpick(g, W), lv = Math.max(1, 1 + n * 2 + rar * 2 + ri(g, 0, 2)), cost = {};
    for (const k in S.BAR.cost[rar]) cost[k] = Math.ceil(S.BAR.cost[rar][k] * mul);
    const cand = { id: g.nid++, rar, name: pick(g, NPC_NAMES), lv, sk: citRandSk(g, lv), cost, sx: (i + g.turn) % 2 ? 'F' : 'M' };
    if (rar >= 3) { cand.cls = pick(g, Object.keys(S.CLASSES)); if (rar === 4) { const sb = Object.keys(S.CLASSES[cand.cls].sub || {}); if (sb.length) cand.sub = pick(g, sb); cand.vamp = 1; } }
    c.push(cand);
  }
  g.col.mk[p.id] = c;
}
function colPower(g, u) { const e = eff(g, u); return e.dmg * Math.max(1, e.attacks) * ehp(e.maxHp, e.def) + (e.heal || 0) * 50; }
function colTeam(g, p) { return g.units.filter(u => u.o === p.id && !isAux(u) && !u.dg && !u.gr).sort((a, b) => colPower(g, b) - colPower(g, a)).slice(0, S.COL.team); }
function colFight(g, A, B, rec) { // combate de equipos resuelto por rondas (sin bajas permanentes): gana quien conserve más vida; con rec se anota cada golpe para repetirlo
  const mk = (u, side, i) => { const e = eff(g, u); return { e, side, i, hp: e.maxHp, dm: 0 }; };
  const sides = [A.map((u, i) => mk(u, 0, i)), B.map((u, i) => mk(u, 1, A.length + i))], all = sides[0].concat(sides[1]), rounds = [];
  const live = s => sides[s].filter(x => x.hp > 0);
  for (let r = 0; r < S.COL.rounds && live(0).length && live(1).length; r++) {
    const ord = all.filter(x => x.hp > 0); for (let i = ord.length - 1; i > 0; i--) { const j = Math.floor(rng(g) * (i + 1)); [ord[i], ord[j]] = [ord[j], ord[i]]; }
    const R = []; rounds.push(R);
    for (const x of ord) {
      if (x.hp <= 0) continue;
      if (x.e.heal > 0) { const al = live(x.side).filter(y => y.hp < y.e.maxHp).sort((p, q) => p.hp / p.e.maxHp - q.hp / q.e.maxHp)[0]; if (al) { al.hp = Math.min(al.e.maxHp, al.hp + x.e.heal); if (rec) R.push([x.i, al.i, -Math.round(x.e.heal)]); continue; } }
      for (let k = 0, n = Math.min(4, Math.max(1, x.e.attacks)); k < n; k++) {
        const t = live(1 - x.side); if (!t.length) break;
        const y = t[Math.floor(rng(g) * t.length)], d = Math.max(1, Math.round(x.e.dmg * 60 / (60 + Math.max(0, y.e.def))));
        y.hp -= d; x.dm += d; if (rec) R.push([x.i, y.i, d]);
      }
    }
  }
  const fr = s => { let h = 0, m = 0; for (const x of sides[s]) { h += Math.max(0, x.hp); m += x.e.maxHp; } return m ? h / m : 0; };
  const a = fr(0), b = fr(1);
  return { w: Math.abs(a - b) < 0.005 ? -1 : (a > b ? 0 : 1), a, b, dm: [sides[0].map(x => x.dm), sides[1].map(x => x.dm)], rounds };
}
const colLook = (g, u) => { const e = u.eq && u.eq.arma; return { n: u.name, lv: u.lv, hp: eff(g, u).maxHp, w: e && e.k || null, sx: u.sx }; };
function colBetResolve(g, champ) {
  const C = g.col, ids = Object.keys(C.bets).map(Number), total = ids.reduce((a, i) => a + C.bets[i].amt, 0); if (!total) return;
  const win = ids.filter(i => C.bets[i].on === champ), ws = win.reduce((a, i) => a + C.bets[i].amt, 0), pay = (i, n) => { const city = colCapital(g, g.players[i]); if (city && city.st && n > 0) city.st.m.acero = (city.st.m.acero || 0) + n; };
  if (!ws) { for (const i of ids) pay(i, C.bets[i].amt); ev(g, `🎲 Nadie apostó por ${g.players[champ].name}: se devuelven las apuestas.`, null, 'season'); }
  else { for (const i of win) pay(i, Math.floor(total * C.bets[i].amt / ws)); ev(g, `🎲 Apuestas: el bote de ${total} de acero se reparte entre ${win.map(i => g.players[i].name).join(', ')} por acertar al campeón.`, null, 'season'); }
  C.bets = {};
}
function colBuyFor(g, p, cand) { // compra un gladiador del mercado (la usan el jugador y los bots)
  if (cand.taken !== undefined) return 'Ese gladiador ya fue fichado';
  const city = colCapital(g, p); if (!city) return 'No tienes escuela';
  if (g.units.filter(u => u.o === p.id && !isAux(u)).length >= S.COL.maxUnits) return `Máximo ${S.COL.maxUnits} gladiadores`;
  if (!canAfford(city.st.m, cand.cost)) return 'Faltan materiales en el almacén de tu capital: ' + fmtMats(cand.cost);
  const spot = dgSpot(g, city.x, city.y + 2, 'gfhd', 5); if (!spot) return 'No hay espacio libre junto a tu escuela';
  spend(city.st.m, cand.cost);
  const u = citMkUnit(g, p, spot, cand);
  if (cand.rar >= 3) u.inv.it.push(rareItem(g, { w: cand.rar === 4 ? [5, 20, 35, 30, 10] : [20, 35, 30, 12, 3] }));
  cand.taken = p.id; touch(g); return u;
}
function colRun(g) {
  const C = g.col, n = ++C.n;
  const ent = g.players.filter(p => p.alive).map(p => ({ p, team: colTeam(g, p), pts: 0, w: 0, d: 0, l: 0, hp: 0 })).filter(x => x.team.length);
  if (ent.length < 2) { ev(g, `🏟️ Torneo ${n}: no hay suficientes participantes y se aplaza.`, null, 'season'); }
  else {
    for (const x of ent) if (x.p.bot && !C.bets[x.p.id] && rng(g) < 0.4) { // los bots apuestan un poco por el equipo más fuerte
      const city = colCapital(g, x.p), have = city && city.st ? city.st.m.acero || 0 : 0, amt = Math.min(have, ri(g, 2, 6));
      if (amt > 0) { const top = ent.slice().sort((a, b) => b.team.reduce((s, u) => s + colPower(g, u), 0) - a.team.reduce((s, u) => s + colPower(g, u), 0))[0]; city.st.m.acero -= amt; if (city.st.m.acero <= 0) delete city.st.m.acero; C.bets[x.p.id] = { on: top.p.id, amt }; }
    }
    const fights = [], rp = [], dmg = new Map();
    for (let i = 0; i < ent.length; i++) for (let j = i + 1; j < ent.length; j++) {
      const A = ent[i], B = ent[j], human = !A.p.bot || !B.p.bot, r = colFight(g, A.team, B.team, human);
      A.hp += r.a; B.hp += r.b;
      A.team.forEach((u, k) => dmg.set(u.id, (dmg.get(u.id) || 0) + r.dm[0][k])); B.team.forEach((u, k) => dmg.set(u.id, (dmg.get(u.id) || 0) + r.dm[1][k]));
      if (r.w === 0) { A.pts += 3; A.w++; B.l++; } else if (r.w === 1) { B.pts += 3; B.w++; A.l++; } else { A.pts++; B.pts++; A.d++; B.d++; }
      fights.push([A.p.id, B.p.id, r.w]);
      if (human) rp.push({ a: A.p.id, b: B.p.id, w: r.w, ta: A.team.map(u => colLook(g, u)), tb: B.team.map(u => colLook(g, u)), r: r.rounds });
    }
    ent.sort((x, y) => y.pts - x.pts || y.w - x.w || y.hp - x.hp);
    const rank = [];
    ent.forEach((x, i) => {
      const gl = S.COL.glory[i] !== undefined ? S.COL.glory[i] : 1, mult = 1 + 0.6 * i / Math.max(1, ent.length - 1); // ayuda a los de atrás: el último recibe más materiales y experiencia que el campeón
      C.glory[x.p.id] = (C.glory[x.p.id] || 0) + gl;
      const city = colCapital(g, x.p);
      if (city && city.st) {
        const m = { hierro: 4 + 2 * n, acero: Math.floor(1.5 * n) + 1, alma: Math.floor(n / 2), hueso: 6 + 3 * n, cuero: 6 + 3 * n };
        for (const k in m) if (m[k] > 0) city.st.m[k] = (city.st.m[k] || 0) + Math.round(m[k] * mult);
        if (i === 0) city.st.it.push(rareItem(g, {}));
      }
      const xp = Math.round((10 + 5 * n) * mult);
      for (const u of x.team) { gainXp(g, u, xp); u.hp = eff(g, u).maxHp; }
      rank.push({ p: x.p.id, name: x.p.name, pts: x.pts, w: x.w, d: x.d, l: x.l, gl });
    });
    let mvp = null; for (const [id, d] of dmg) if (!mvp || d > mvp.d) mvp = { id, d: Math.round(d) };
    if (mvp) { const u = g.units.find(q => q.id === mvp.id); if (u) { gainXp(g, u, 20 + 8 * n); mvp.name = u.name; mvp.o = u.o; mvp.on = g.players[u.o].name; ev(g, `⭐ MVP del torneo ${n}: ${u.name} de ${g.players[u.o].name} (${mvp.d} de daño). Gana experiencia extra.`, null, 'season'); } }
    C.last = { n, rank, fights, mvp: mvp && mvp.name ? { name: mvp.name, o: mvp.o, on: mvp.on, d: mvp.d } : null }; C.rp = rp;
    C.hist.push({ n, win: rank[0].p });
    ev(g, `🏟️ ¡Torneo ${n} de ${C.total} del Coliseo! 🥇 ${rank[0].name} (${rank[0].w} victorias)${rank[1] ? ' · 🥈 ' + rank[1].name : ''}${rank[2] ? ' · 🥉 ' + rank[2].name : ''}. Los gladiadores ganan experiencia y se curan; la escuela campeona recibe un objeto raro.`, null, 'story');
    colBetResolve(g, rank[0].p);
    for (const b of g.players.filter(x => x.bot && x.alive)) if (rng(g) < 0.3) botTalk(g, b, b.id === rank[0].p ? 'win' : 'lose', {}, true);
  }
  // mercado nuevo para todos; los bots fichan lo que puedan pagar (como mucho 2)
  for (const p of g.players) colMarket(g, p);
  for (const b of g.players.filter(x => x.bot && x.alive)) { let k = 0; for (const c of (g.col.mk[b.id] || []).slice().sort((x, y) => y.lv - x.lv)) { if (k >= 2) break; const r = colBuyFor(g, b, c); if (typeof r !== 'string') k++; } }
  touch(g);
  if (n >= C.total) {
    const order = g.players.slice().sort((a, b) => (C.glory[b.id] || 0) - (C.glory[a.id] || 0) || score(g, b) - score(g, a));
    order.slice(0, 3).forEach((p, i) => { const city = colCapital(g, p); if (city && city.st) for (let k = 0; k < (i === 0 ? 2 : 1); k++) city.st.it.push(rareItem(g, { w: [0, 10, 30, 40, 20] })); });
    g.status = 'over'; g.winner = order[0].id; g.winners = null;
    ev(g, `🏁 ¡Fin del Coliseo! El campeón es ${order[0].name} (${colTitle(C.glory[order[0].id] || 0)}) con ${C.glory[order[0].id] || 0} puntos de gloria. Los tres primeros reciben objetos épicos.`, null, 'sys');
  }
}
function doColTrain(g, p, m) { // entrenar: gasta materiales del almacén de la ciudad para dar experiencia a un gladiador
  const u = g.units.find(x => x.id === (m.u | 0) && x.o === p.id && !isAux(x)); if (!u) return 'Unidad no encontrada';
  const city = g.cities.find(c => c.owner === p.id && cheb(c, u) <= 2); if (!city) return 'El gladiador debe estar junto a una de tus ciudades';
  if (u.lv >= MAX_LEVEL) return 'Ya está al nivel máximo';
  if ((u.ctr || 0) > g.turn) return `${u.name} descansa: podrá entrenar en ${u.ctr - g.turn} turno(s)`;
  const cost = { hueso: 4 + u.lv, cuero: 4 + u.lv, hierro: 1 + Math.floor(u.lv / 2) };
  if (!canAfford(city.st.m, cost)) return 'Faltan materiales en el almacén: ' + fmtMats(cost);
  spend(city.st.m, cost); const lv0 = u.lv; gainXp(g, u, Math.ceil(xpNeed(u.lv) * 0.6)); u.ctr = g.turn + 2; touch(g);
  return { msg: `${u.name} entrena${u.lv > lv0 ? ' y sube a nivel ' + u.lv : ' (+60 % de un nivel)'}` };
}
function doColBuy(g, p, m) {
  const cand = ((g.col && g.col.mk[p.id]) || []).find(x => x.id === (m.id | 0)); if (!cand) return 'Ese gladiador ya no está a la venta';
  const r = colBuyFor(g, p, cand); if (typeof r === 'string') return r;
  ev(g, `🏟️ ${p.name} ficha a ${r.name} (${S.BAR.rar[cand.rar][0]}, nivel ${r.lv}) en el mercado de gladiadores.`, [p.id], 'site');
  return { msg: `${r.name} (${S.BAR.rar[cand.rar][0]}) se une a tu escuela` };
}
function doColBet(g, p, m) {
  const C = g.col, on = m.on | 0, amt = Math.max(0, Math.min(S.COL.betMax, m.amt | 0)), city = colCapital(g, p);
  if (!city || !city.st) return 'No tienes ciudad';
  if (!g.players[on] || !g.players[on].alive) return 'Jugador no válido';
  const old = C.bets[p.id]; if (old) { city.st.m.acero = (city.st.m.acero || 0) + old.amt; delete C.bets[p.id]; }
  if (!amt) { touch(g); return { msg: 'Apuesta retirada: recuperas el acero' }; }
  if ((city.st.m.acero || 0) < amt) { if (old) { city.st.m.acero -= old.amt; C.bets[p.id] = old; } return 'Te falta acero en el almacén de tu capital'; }
  city.st.m.acero -= amt; if (city.st.m.acero <= 0) delete city.st.m.acero; C.bets[p.id] = { on, amt }; touch(g);
  return { msg: `Apuestas ${amt} de acero por ${g.players[on].name}` };
}
function colTick(g) {
  const C = g.col; if (g.cfg.mode !== 'coliseo' || !C || g.status !== 'playing') return;
  if (g.turn >= C.next) { colRun(g); C.next = g.turn + colEvery(g); }
}
function colInfo(g, pid) {
  const C = g.col; if (!C) return null;
  const me = g.players[pid], mine = me && g.status !== 'lobby' ? colTeam(g, me).map(u => u.id) : [];
  const fl = me ? (C.rp || []).map((f, i) => ({ i, a: f.a, b: f.b, w: f.w })).filter(f => f.a === pid || f.b === pid) : [];
  const bets = Object.values(C.bets), pot = bets.reduce((a, x) => a + x.amt, 0);
  return { n: C.n, total: C.total, next: Math.max(0, C.next - g.turn), every: colEvery(g), team: S.COL.team, last: C.last, hist: C.hist.slice(-30),
    glory: g.players.map(p => ({ id: p.id, name: p.name, color: p.color, pts: C.glory[p.id] || 0, title: colTitle(C.glory[p.id] || 0) })).sort((a, b) => b.pts - a.pts),
    mine, mk: (C.mk[pid] || []).filter(c => c.taken === undefined).map(c => ({ id: c.id, rar: c.rar, name: c.name, lv: c.lv, cost: c.cost, cls: c.cls || null, vamp: !!c.vamp, sx: c.sx })),
    bet: C.bets[pid] || null, pot, nbets: bets.length, fl, rp: me && me.cw !== undefined && me.cw !== null && fl.find(f => f.i === me.cw) ? C.rp[me.cw] : null };
}
/* ---------- Ciudadela (v1.61): viajeros del mundo exterior, taberna, mercado y torneo de la arena ---------- */
const NPC_NAMES = ['Alden', 'Brisa', 'Cato', 'Dunia', 'Eloy', 'Faro', 'Gaia', 'Hugo', 'Inés', 'Jairo', 'Kora', 'Lauro', 'Mira', 'Nilo', 'Olga', 'Pelayo', 'Quira', 'Rolo', 'Sabina', 'Tadeo', 'Urko', 'Valen', 'Wanda', 'Yago', 'Zoe'];
const citProg = g => (g.cw ? g.cw.n : 0);
function citRandSk(g, pts) { // reparte los puntos de habilidad al azar (movilidad máx. 2, doble ataque una vez)
  const sk = { dano: 0, salud: 0, movilidad: 0, medico: 0, doble: 0, defensa: 0, general: 0 };
  const W = [['dano', 4], ['salud', 3], ['defensa', 3], ['general', 1], ['medico', 1], ['movilidad', 1], ['doble', 1], ['esquiva', 1], ['regen', 1], ['contra', 0.5], ['embestida', 0.5], ['provocar', 0.3], ['alcance', 0.3]];
  for (let i = 0; i < pts; i++) { const k = wpick(g, W); if ((sk[k] || 0) >= S.SKILLS[k].cap) sk.dano = Math.min(S.SKILLS.dano.cap, sk.dano + 1); else sk[k] = (sk[k] || 0) + 1; }
  return sk;
}
function citMkUnit(g, p, spot, c) { // crea una unidad a partir de un candidato (viajero o taberna)
  const u = newUnit(g, p.id, spot.x, spot.y);
  if (!g.units.some(v => v.o === p.id && v !== u && v.name === c.name)) u.name = c.name;
  u.lv = c.lv; u.pts = 0; u.sk = Object.assign({}, c.sk);
  if (c.cls && S.CLASSES[c.cls]) { u.cls = c.cls; if (c.sub && S.CLASSES[c.cls].sub && S.CLASSES[c.cls].sub[c.sub]) u.sub = c.sub; }
  if (c.vamp) u.vamp = 1;
  u.pt = S.ptSeed(c.k ? c.id * 5 + 2 : c.id * 3 + 1); u.sx = c.sx || S.sexSeed(u.pt); // mismo retrato que tenía en la taberna / el camino
  u.hp = eff(g, u).maxHp; u.mp = 0; u.at = 0;
  return u;
}
function npcSpot(g) {
  const P = S.CIT.plaza, ix = idx(g);
  for (let t = 0; t < 120; t++) {
    const x = P.x + ri(g, -34, 34), y = P.y + ri(g, -28, 28), k = y * g.map.w + x;
    if (!inB(g, x, y) || y >= (g.map.h0 || g.map.h) || cheb({ x, y }, P) < 9 || !'gfhd'.includes(terrAt(g, x, y)) || ix.U.has(k) || ix.C.has(k) || ix.T.has(k)) continue;
    if ((g.npcs || []).some(n => n.x === x && n.y === y) || g.creatures.some(c => cheb(c, { x, y }) < 3) || g.sites.some(q => q.x === x && q.y === y) || g.dungeons.some(d => d.x === x && d.y === y)) continue;
    return { x, y };
  }
  return null;
}
function npcMake(g, k) {
  const pos = npcSpot(g); if (!pos) return null;
  const n = { id: g.nid++, k, x: pos.x, y: pos.y, name: pick(g, NPC_NAMES), until: g.turn + S.NPC.stay };
  if (k === 'recluta') {
    const lv = Math.max(1, 1 + citProg(g) + ri(g, -1, 2)); n.lv = lv; n.sk = citRandSk(g, lv);
    n.cost = { cuero: 6 + 2 * lv, hierro: 1 + lv }; if (lv >= 8) n.cost.acero = Math.floor(lv / 4);
    if (lv >= S.CLASS_LV && rng(g) < 0.5) n.cls = pick(g, Object.keys(S.CLASSES));
  }
  g.npcs.push(n); return n;
}
function barRefresh(g) {
  const prog = citProg(g), W = S.BAR.rar.map((r, i) => [i, r[2] + (i >= 2 ? prog * (i === 4 ? 0.5 : 1.2) : -prog * 0.8)]).filter(x => x[1] > 0), c = [];
  for (let i = 0; i < S.BAR.n; i++) {
    const rar = wpick(g, W), lv = Math.max(1, 1 + prog + rar * 2 + ri(g, 0, 2));
    const cand = { id: g.nid++, rar, name: pick(g, NPC_NAMES), lv, sk: citRandSk(g, lv), cost: Object.assign({}, S.BAR.cost[rar]) };
    if (rar >= 3) { cand.cls = pick(g, Object.keys(S.CLASSES)); if (rar === 4) { const sb = Object.keys(S.CLASSES[cand.cls].sub || {}); if (sb.length) cand.sub = pick(g, sb); cand.vamp = 1; } }
    cand.sx = (i + g.turn) % 2 ? 'F' : 'M'; // siempre hay de los dos géneros
    c.push(cand);
  }
  g.bar = { next: g.turn + S.BAR.every, c }; touch(g);
  if (g.turn > 1) ev(g, '🍺 La taberna renueva a sus clientes: ¡hay caras nuevas' + (c.some(x => x.rar === 4) ? ' y un LEGENDARIO!' : '!'), null, 'site');
}
function citMerchSpawn(g) {
  if (g.turn % 6 !== 3 || g.merch.length >= 3) return;
  const P = S.CIT.plaza, M = S.CIT.market, free = M.dx.map(dx => ({ x: P.x + dx, y: P.y + M.dy })).filter(s => !g.merch.some(m => m.x === s.x && m.y === s.y) && !g.units.some(u => u.x === s.x && u.y === s.y));
  if (!free.length) return;
  const pos = pick(g, free), m = { id: g.nid++, x: pos.x, y: pos.y, name: pick(g, MERCH_NAMES), until: g.turn + S.MERCH.stay, offers: merchOffers(g), fixed: true };
  g.merch.push(m); touch(g);
  ev(g, `🛒 ${m.name} monta su puesto en la calle del mercado de la Ciudadela y se queda ${S.MERCH.stay} turnos. Compras con el almacén de la ciudad.`, null, 'season');
}
const arenaNext = g => g.turn <= S.ARENA.first ? S.ARENA.first : S.ARENA.first + Math.ceil((g.turn - S.ARENA.first) / S.ARENA.every) * S.ARENA.every;
function citWorldTick(g) {
  g.npcs = g.npcs || [];
  for (const n of g.npcs.slice()) {
    if (g.turn >= n.until) { g.npcs.splice(g.npcs.indexOf(n), 1); touch(g); continue; }
    if (rng(g) < 0.4) { const [dx, dy] = pick(g, S.DIRS), x = n.x + dx, y = n.y + dy, k = y * g.map.w + x, ix = idx(g); if (inB(g, x, y) && y < (g.map.h0 || g.map.h) && 'gfhd'.includes(terrAt(g, x, y)) && !ix.U.has(k) && !ix.C.has(k) && !ix.T.has(k) && cheb({ x, y }, S.CIT.plaza) >= 9 && cheb({ x, y }, S.CIT.plaza) <= 36 && !g.npcs.some(o => o.x === x && o.y === y)) { n.x = x; n.y = y; touch(g); } }
  }
  if (g.turn % S.NPC.every === 0 && g.npcs.length < S.NPC.cap) { const k = wpick(g, Object.keys(S.NPC.kinds).map(q => [q, S.NPC.kinds[q].w])); if (npcMake(g, k)) touch(g); }
  if (!g.bar || g.turn >= g.bar.next) barRefresh(g);
  const A = g.arena;
  if (A && g.turn >= A.end) { ev(g, '🏟️ El torneo de la Ciudadela ha terminado: se cierran las puertas de la arena.', null, 'season'); g.arena = null; touch(g); }
  else if (!A && g.turn >= S.ARENA.first && (g.turn - S.ARENA.first) % S.ARENA.every === 0) { g.arena = { start: g.turn, end: g.turn + S.ARENA.len, ent: {} }; touch(g); ev(g, `🏟️ ¡Torneo de la arena! Abierto ${S.ARENA.len} turnos: envía a tus unidades a luchar contra ${S.ARENA.rounds} gladiadores. Si caen, solo salen de la arena: no pierdes a nadie.`, null, 'season'); }
}
function doBar(g, p, m) {
  const city = citCity(g), c = g.bar && g.bar.c.find(x => x.id === (m.id | 0));
  if (!c) return 'Ese cliente ya no está en la taberna';
  if (c.taken !== undefined) return 'Ese personaje ya fue reclutado';
  if (g.units.filter(u => u.o === p.id && !isAux(u)).length >= maxUnitsOf(g)) return `Máximo ${maxUnitsOf(g)} unidades`;
  if (!canAfford(city.st.m, c.cost)) return 'Faltan materiales en el almacén: ' + fmtMats(c.cost);
  const spot = dgSpot(g, S.CIT.plaza.x, S.CIT.plaza.y + 3, 'g', 9); if (!spot) return 'No hay espacio libre en la plaza';
  spend(city.st.m, c.cost);
  const u = citMkUnit(g, p, spot, c);
  if (c.rar >= 3) u.inv.it.push(rareItem(g, { w: c.rar === 4 ? [5, 20, 35, 30, 10] : [20, 35, 30, 12, 3] }));
  c.taken = p.id; touch(g);
  ev(g, `🍺 ${p.name} recluta en la taberna a ${u.name} (${S.BAR.rar[c.rar][0]}, nivel ${u.lv})${c.vamp ? ` ${S.VAMP.e} ¡es un vampiro!` : ''}.`, null, 'site');
  return { msg: `${u.name} (${S.BAR.rar[c.rar][0]}) se une a tus filas` };
}
function doNpc(g, p, m) {
  const n = (g.npcs || []).find(x => x.id === (m.id | 0)); if (!n) return 'Ese viajero ya no está';
  const u = g.units.find(x => x.id === (m.u | 0) && x.o === p.id && !isAux(x)); if (!u) return 'Acerca una de tus unidades al viajero';
  if (cheb(u, n) > 1) return 'Tu unidad debe estar al lado del viajero';
  const city = citCity(g), done = () => { g.npcs.splice(g.npcs.indexOf(n), 1); touch(g); };
  if (n.k === 'recluta') {
    if (g.units.filter(x => x.o === p.id && !isAux(x)).length >= maxUnitsOf(g)) return `Máximo ${maxUnitsOf(g)} unidades`;
    if (!canAfford(city.st.m, n.cost)) return 'Faltan materiales en el almacén: ' + fmtMats(n.cost);
    const spot = dgSpot(g, n.x, n.y, 'gfhd', 2); if (!spot) return 'No hay sitio libre junto al viajero';
    spend(city.st.m, n.cost); const nu = citMkUnit(g, p, spot, n); done();
    ev(g, `🧑 ${nu.name} (nivel ${nu.lv}) se une a ${p.name} tras encontrarlo en el camino.`, [p.id], 'site');
    return { msg: `${nu.name} se une a tus filas` };
  }
  if (n.k === 'sanador') {
    let k = 0; for (const x of g.units) if (x.o === p.id && !isAux(x) && cheb(x, n) <= 4) { const mh = eff(g, x).maxHp; if (x.hp < mh || x.pz) { x.hp = mh; delete x.pz; k++; } }
    if (!k) return 'Ninguna de tus unidades cercanas necesita curación';
    n.uses = (n.uses | 0) + 1; touch(g); if (n.uses >= 3) done();
    return { msg: `✚ ${n.name} cura a ${k} unidad(es) por completo` };
  }
  if (n.k === 'maestro') {
    if (!canAfford(city.st.m, S.NPC.teach)) return 'Faltan materiales en el almacén: ' + fmtMats(S.NPC.teach);
    spend(city.st.m, S.NPC.teach); u.pts += 2; n.uses = (n.uses | 0) + 1; touch(g); if (n.uses >= 3) done();
    return { msg: `📖 ${n.name} entrena a ${u.name}: +2 puntos de habilidad` };
  }
  return 'Viajero desconocido';
}
function doArena(g, p, m) {
  const A = g.arena; if (!A) return 'No hay ningún torneo abierto ahora mismo';
  const u = g.units.find(x => x.id === (m.u | 0) && x.o === p.id && !isAux(x) && !x.bs); if (!u) return 'Unidad no encontrada';
  if (u.dg || !citAtCity(g, u)) return 'La unidad debe estar dentro de las murallas';
  if (A.ent[u.id] !== undefined) return `${u.name} ya compitió en este torneo`;
  const e = eff(g, u), city = citCity(g), prog = citProg(g), pool = citPlan(g, Math.max(1, prog + 1)).types.slice();
  let hp = e.maxHp, won = 0; const log = [];
  for (let r = 0; r < S.ARENA.rounds; r++) {
    const last = r === S.ARENA.rounds - 1, type = last ? 'troll' : pick(g, pool), lv = Math.max(1, Math.round(1 + prog * 1.1) + r * 2 + (last ? 2 : 0)), cs = cstats({ t: type, lv }, g);
    let gh = cs.mhp;
    for (let t = 0; t < 40 && hp > 0 && gh > 0; t++) {
      for (let a = 0, n = Math.max(1, e.attacks); a < n && gh > 0; a++) { const d = calcDamage(e.dmg * (a === 0 ? 1 : 0.6), cs.def, e.pierce || 0); gh -= d; if (e.fx.vida) hp = Math.min(e.maxHp, hp + Math.round(d * e.fx.vida)); }
      if (gh > 0) hp -= calcDamage(cs.dmg, e.def, 0);
    }
    const nm = `${S.CREATURES[type].e} ${S.CREATURES[type].n} nv ${lv}`;
    if (hp <= 0) { log.push(`ronda ${r + 1}: cae ante ${nm}`); break; }
    won++; log.push(`ronda ${r + 1}: vence a ${nm}`);
    hp = Math.min(e.maxHp, hp + Math.round(e.maxHp * 0.25));
    gainXp(g, u, 10 + 3 * lv);
    city.st.m.cuero = (city.st.m.cuero || 0) + 6 + 2 * r; city.st.m.hierro = (city.st.m.hierro || 0) + 1 + r; if (r >= 2) city.st.m.acero = (city.st.m.acero || 0) + r - 1;
  }
  A.ent[u.id] = won; u.kl = (u.kl || 0) + won; A.last = { name: u.name, won, rounds: S.ARENA.rounds, p: p.name };
  let extra = '';
  if (won === S.ARENA.rounds) {
    const gems = {}; for (let i = 0; i < 2; i++) { const k = rollGem(g, 0.7); gems[k] = (gems[k] || 0) + 1; } for (const k in gems) city.st.m[k] = (city.st.m[k] || 0) + gems[k];
    const it = rareItem(g, { w: [15, 35, 32, 15, 3] }); city.st.it.push(it); p.stats.tourn = (p.stats.tourn || 0) + 1;
    extra = ` 🏆 ¡CAMPEÓN! Premio al almacén: ${fmtMats(gems)} y ${S.itemName(it)}.`;
  }
  touch(g);
  const msg = `🏟️ ${u.name} (nivel ${u.lv}) ${won === S.ARENA.rounds ? 'vence a los 5 gladiadores' : won ? `cae tras ${won} victoria(s)` : 'cae en la primera ronda'}. ${log.join(' · ')}.${extra} (${won === S.ARENA.rounds ? '' : 'Solo sale de la arena, sin perder nada. '}Cada ronda ganada dio experiencia y materiales al almacén.)`;
  ev(g, msg, [p.id], 'site');
  return { msg };
}
/* escuadras: órdenes permanentes para muchas unidades a la vez (se cumplen al terminar el turno y con «Ejecutar ahora») */
const SQ_ORDERS = ['free', 'guard', 'hunt', 'city', 'raid', 'patrol'];
function gateIn(gt) { return { x: gt.x - (gt.k === 'E' ? 2 : 0), y: gt.y + (gt.k === 'S' ? -2 : gt.k === 'N' ? 2 : 0) }; } // casilla dentro de la puerta
function doSquad(g, p, m) {
  if (!isCit(g)) return 'Las escuadras son del modo Ciudadela';
  p.sq = p.sq || [];
  const units = ids => g.units.filter(u => (ids || []).includes(u.id) && u.o === p.id && !isAux(u) && !u.bs);
  const sq = p.sq.find(s => s.id === (m.id | 0));
  if (m.d === 'new') {
    if (p.sq.length >= 8) return 'Máximo 8 escuadras';
    const id = p.sqn = (p.sqn || 0) + 1, s = { id, n: String(m.n || 'Escuadra ' + id).replace(/[<>]/g, '').slice(0, 14), k: 'free', x: S.CIT.plaza.x, y: S.CIT.plaza.y };
    p.sq.push(s); for (const u of units(m.ids)) u.sq = id; touch(g); return null;
  }
  if (m.d === 'unit') { // asignar una unidad (id de escuadra 0 = sin escuadra)
    const u = units([m.u | 0])[0]; if (!u) return 'Unidad no encontrada';
    if ((m.id | 0) && !sq) return 'Esa escuadra no existe';
    if (m.id | 0) u.sq = sq.id; else delete u.sq; touch(g); return null;
  }
  if (m.d === 'fm') { // formación de una unidad: f frente, c centro, b retaguardia; otro valor = automática
    const u = units([m.u | 0])[0]; if (!u) return 'Unidad no encontrada';
    if (['f', 'c', 'b'].includes(m.v)) u.fm = m.v; else delete u.fm; touch(g); return null;
  }
  if (m.d === 'fill') { // meter en la escuadra a todas las unidades que no tienen escuadra
    if (!sq) return 'Esa escuadra no existe';
    for (const u of g.units.filter(x => x.o === p.id && !isAux(x) && !x.bs && !x.sq)) u.sq = sq.id; touch(g); return null;
  }
  if (!sq) return 'Esa escuadra no existe';
  if (m.d === 'del') { p.sq = p.sq.filter(s => s !== sq); for (const u of g.units) if (u.o === p.id && u.sq === sq.id) delete u.sq; touch(g); return null; }
  if (m.d === 'rule') { // reglas de la escuadra: se retiran por debajo de rt % de salud y vuelven al llegar a rb %
    if (m.rt !== undefined && [0, 25, 35, 50, 65].includes(m.rt | 0)) sq.rt = m.rt | 0;
    if (m.rb !== undefined && [50, 80, 100].includes(m.rb | 0)) sq.rb = m.rb | 0;
    touch(g); return null;
  }
  if (m.d === 'name') { sq.n = String(m.n || '').replace(/[<>]/g, '').trim().slice(0, 14) || sq.n; touch(g); return null; }
  if (m.d === 'ord') {
    if (!SQ_ORDERS.includes(m.k)) return 'Orden no válida';
    sq.k = m.k;
    if (m.k === 'guard') {
      const gt = S.CIT.gates.find(x => x.k === m.g);
      if (gt) { const pt = gateIn(gt); sq.x = pt.x; sq.y = pt.y; sq.g = gt.k; }
      else if (m.g === 'P') { sq.x = S.CIT.plaza.x; sq.y = S.CIT.plaza.y; sq.g = 'P'; }
      else if (inB(g, m.x | 0, m.y | 0) && 'gfhdO'.includes(terrAt(g, m.x | 0, m.y | 0))) { sq.x = m.x | 0; sq.y = m.y | 0; sq.g = null; }
      else if (!sq.g && sq.x === S.CIT.plaza.x) { const pt = gateIn(S.CIT.gates[0]); sq.x = pt.x; sq.y = pt.y; sq.g = S.CIT.gates[0].k; }
    }
    if (m.k === 'patrol') { // zona rectangular marcada por el jugador (esquinas x0,y0 – x1,y1); sin zona nueva se conserva la anterior
      if (m.x0 !== undefined) {
        const cl = (v, hi) => Math.max(1, Math.min(hi - 2, v | 0)); let x0 = cl(m.x0, g.map.w), x1 = cl(m.x1, g.map.w), y0 = cl(m.y0, g.map.h0 || g.map.h), y1 = cl(m.y1, g.map.h0 || g.map.h);
        if (x0 > x1) [x0, x1] = [x1, x0]; if (y0 > y1) [y0, y1] = [y1, y0];
        if (x1 - x0 + 1 > S.PATROL_MAX) x1 = x0 + S.PATROL_MAX - 1; if (y1 - y0 + 1 > S.PATROL_MAX) y1 = y0 + S.PATROL_MAX - 1;
        sq.pa = { x0, y0, x1, y1 };
      }
      if (!sq.pa) { sq.k = 'free'; return 'Marca primero la zona de patrulla (arrastra un recuadro en el mapa)'; }
      for (const u of g.units) if (u.o === p.id && u.sq === sq.id) delete u.pwp;
    }
    touch(g); const n = squadRun(g, p, sq); return n ? { msg: `${n} unidad(es) se ponen en marcha ya` } : null;
  }
  if (m.d === 'auto') { for (const q of p.sq) if (q !== sq) delete q.auto; if (sq.auto) delete sq.auto; else sq.auto = 1; touch(g); return { msg: sq.auto ? 'Las unidades nuevas se unirán a esta escuadra' : 'Ya no se unen solas las unidades nuevas' }; }
  return 'Orden no válida';
}
function sqStat(g, pid, s) { // resumen para la pantalla de escuadras
  const us = g.units.filter(u => u.o === pid && u.sq === s.id && !isAux(u)), has = s.k === 'guard' && s.x !== undefined;
  const hpPct = us.length ? Math.round(100 * us.reduce((a, u) => a + u.hp / Math.max(1, eff(g, u).maxHp), 0) / us.length) : 0;
  return { c: us.length, hp: hpPct, hurt: us.filter(u => u.hp / Math.max(1, eff(g, u).maxHp) < 0.5).length, pos: has ? us.filter(u => cheb(u, s) <= 3).length : 0, dg: us.filter(u => u.dg).length, rtr: us.filter(u => u.rtr).length, pw: Math.round(us.reduce((a, u) => { const q = eff(g, u); return a + q.dmg * q.attacks + q.maxHp * 0.2 + q.def * 1.5; }, 0)), fr: us.filter(u => sqRole(g, u) !== 'b').length, bk: us.filter(u => sqRole(g, u) === 'b').length, rt: s.rt === undefined ? (s.k === 'raid' ? 65 : 50) : s.rt, rb: s.rb || 80, foes: has ? g.creatures.filter(c => c.tg && cheb(c, s) <= 6).length : 0, ids: us.map(u => u.id) };
}
function raidUnit(g, p, u, sq) { // invadir la mazmorra EN GRUPO: entran juntos, avanzan juntos, pelean cerca unos de otros y salen juntos si van mal
  const e0 = eff(g, u), plaza = S.CIT.plaza, frac = u.hp / e0.maxHp * 100, rt = sq && sq.rt !== undefined ? sq.rt : 65, rb = sq && sq.rb || 80; let did = false; // en mazmorra se retiran antes (65 %)
  const R = 3; // radio máximo del grupo
  if (u.dg) {
    const d = g.dungeons.find(x => x.id === u.dg); if (!d) return false;
    const foes = g.creatures.filter(c => c.dg === d.id), tre = g.sites.filter(q => q.dg === d.id && q.k === 'tesoro');
    const gm = g.units.filter(x => x.o === p.id && x.dg === d.id && !isAux(x) && (!sq || x.sq === sq.id)), n = gm.length || 1;
    if (!sq || !sq.gc || sq.gc.d !== d.id) { const c = { d: d.id, x: Math.round(gm.reduce((a, x) => a + x.x, 0) / n), y: Math.round(gm.reduce((a, x) => a + x.y, 0) / n) }; if (sq) sq.gc = c; }
    const c = sq && sq.gc ? sq.gc : { x: u.x, y: u.y };
    if (sq && !foes.length && !tre.length && sq.nd !== d.id) { sq.nd = d.id; ev(g, `🗝️ ${sq.n} terminó la mazmorra: sin enemigos ni tesoros`, [p.id]); }
    // ¿sale todo el grupo? sí si no queda nada, si la salud media es baja, o si una tercera parte ya está por debajo de su umbral
    const hpAvg = gm.reduce((a, x) => a + x.hp / eff(g, x).maxHp * 100, 0) / n, low = gm.filter(x => rt > 0 && x.hp / eff(g, x).maxHp * 100 < rt).length;
    const hot = foes.some(f => cheb(f, c) <= R + 3); // hay enemigos cerca del grupo: nadie sale solo, se retira todo el grupo a la vez
    const leaveAll = !foes.length && !tre.length || (rt > 0 && (hpAvg < Math.max(55, rt) || low >= Math.max(2, Math.ceil(n / 3)) || (hot && low >= 1 && n > 1)));
    if (leaveAll && sq && sq.lv !== d.id + ':' + g.turn && foes.length) { sq.lv = d.id + ':' + g.turn; ev(g, `🚪 ${sq.n} sale de la mazmorra: el grupo está muy herido`, [p.id]); }
    if (leaveAll || (rt > 0 && frac < rt)) {
      if (foes.length) u.rtr = 1;
      if (cheb(u, d.exit) <= 1) { doDungeon(g, p, { d: 'leave', u: u.id }); return true; }
      headTo(g, u, d.exit.x, d.exit.y); return true;
    }
    const formed = gm.every(x => cheb(x, c) <= R), far = cheb(u, c) > R;
    const reach = u.mp + e0.range + 1; // solo ataca a lo que está cerca del grupo (nunca se aleja a perseguir)
    const ok = new Set(foes.filter(f => cheb(f, c) <= R + 2 && (far ? cheb(f, u) <= Math.max(1, e0.range) : cheb(f, u) <= reach)).map(f => f.id)), sv = p._ok; p._ok = ok;
    try { const b = u.at; botStrike(g, p, u); if (u.at < b) did = true; } finally { p._ok = sv; }
    if (!g.units.includes(u)) return true;
    if (u.at >= eff(g, u).attacks && u.mp > 0) {
      if (far) { headTo(g, u, c.x, c.y); did = true; } // se despegó del grupo: vuelve con él
      else if (formed) { const tg = foes.concat(tre).sort((a, b) => cheb(a, c) - cheb(b, c))[0]; if (tg) { headTo(g, u, tg.x, tg.y); did = true; } } // el grupo avanza solo cuando está junto
      else if (cheb(u, c) > 1) { headTo(g, u, c.x, c.y); did = true; } // espera a los rezagados
    }
    return did;
  }
  { // fuera de la mazmorra también se defiende de lo que tenga cerca (esperando a su grupo en la entrada, o de camino)
    const near = g.creatures.filter(c => !c.dg && cheb(c, u) <= u.mp + e0.range + 1);
    if (near.length && u.at < eff(g, u).attacks) { const sv = p._ok; p._ok = new Set(near.map(c => c.id)); try { const b = u.at; botStrike(g, p, u); if (u.at < b) did = true; } finally { p._ok = sv; } if (!g.units.includes(u)) return true; }
  }
  const crew = g.units.filter(x => x.o === p.id && !isAux(x) && !x.bs && (!sq || x.sq === sq.id)).sort((a, b) => b.lv - a.lv).slice(0, S.CIT.raid), avgL = crew.length ? crew.reduce((a, x) => a + x.lv, 0) / crew.length : u.lv;
  const useful = g.dungeons.filter(d => d.x >= 0 && S.DUNGEON.tiers[d.tier - 1].rec <= avgL + 3 && (g.creatures.some(c => c.dg === d.id) || g.sites.some(q => q.dg === d.id && q.k === 'tesoro'))).sort((a, b) => cheb(a, u) - cheb(b, u)); // v1.82: solo mazmorras a su alcance (hay 6 y de nivel 1 a 8)
  if (u.rtr && frac >= rb) delete u.rtr;
  if (frac < (u.rtr ? rb : 70) || !useful.length) { if (cheb(u, plaza) > 4) { headTo(g, u, plaza.x, plaza.y); did = true; } return did; }
  if (sq && !g.units.some(x => x.o === p.id && x.sq === sq.id && x.dg)) { // empezar de cero: espera en la plaza a que todo el grupo esté curado (máx. 15 turnos)
    const team = g.units.filter(x => x.o === p.id && x.sq === sq.id && !isAux(x) && !x.bs).sort((x, y) => x.id - y.id).slice(0, S.CIT.raid), sick = team.filter(x => x.hp / eff(g, x).maxHp * 100 < rb).length;
    if (sick * 3 >= team.length) { if (sq.hwt !== g.turn) { sq.hwt = g.turn; sq.hw = (sq.hw || 0) + 1; } if (sq.hw < 15) { if (cheb(u, plaza) > 4) { headTo(g, u, plaza.x, plaza.y); did = true; } return did; } } else sq.hw = 0;
  }
  const d = (sq && useful.find(x => x.id === sq.td)) || useful[0]; // todos al mismo objetivo: el de la escuadra mientras siga teniendo algo
  if (sq) sq.td = d.id;
  if (cheb(u, d) <= 1) { // espera a que todo el grupo sano esté en la entrada para entrar a la vez
    const mates = g.units.filter(x => x.o === p.id && !isAux(x) && (!sq || x.sq === sq.id) && !x.dg && !x.rtr && x.hp / eff(g, x).maxHp >= 0.7).slice(0, S.CIT.raid);
    const ready = mates.every(x => cheb(x, d) <= 1);
    if (sq && !ready && sq.go !== g.turn) { if (sq.wtt !== g.turn) { sq.wtt = g.turn; sq.wt = (sq.wt || 0) + 1; } if (sq.wt < 8) return true; sq.go = g.turn; } // si alguien tarda demasiado, entran sin él
    if (sq && ready) sq.wt = 0;
    const r = doDungeon(g, p, { d: 'enter', u: u.id, id: d.id }); if (typeof r === 'string') { if (cheb(u, plaza) > 4) headTo(g, u, plaza.x, plaza.y); } return true;
  }
  headTo(g, u, d.x, d.y); return true;
}
function sqRole(g, u) { // frente 'f', centro 'c' o retaguardia 'b': lo que eligió el jugador o, si no, según el arma (a distancia y sanadores atrás)
  if (u.fm === 'f' || u.fm === 'c' || u.fm === 'b') return u.fm;
  const e = eff(g, u); return e.range >= 2 || e.heal ? 'b' : 'f';
}
function sqSlot(g, u, sq) { // casilla donde se coloca la unidad al defender: el frente en el puesto, el centro 1 casilla atrás y la retaguardia 2 (hacia la plaza)
  const d = ({ f: 0, c: 1, b: 2 })[sqRole(g, u)]; if (!d) return sq;
  const P = S.CIT.plaza; let dx = Math.sign(P.x - sq.x), dy = Math.sign(P.y - sq.y); if (!dx && !dy) dy = 1;
  const t = { x: sq.x + dx * d, y: sq.y + dy * d };
  return inB(g, t.x, t.y) && 'gfhdO'.includes(terrAt(g, t.x, t.y)) ? t : sq;
}
function squadUnit(g, p, u, sq) {
  let did = false;
  const e0 = eff(g, u), plaza = S.CIT.plaza, inCity = citAtCity(g, u);
  if (inCity) { const c = cityNear(g, u); if (c) { if (autoGear(g, u, c)) did = true; if (invW(u) >= 12) { depositAll(g, u, c); did = true; } } }
  if (autoHeal(g, u)) did = true;
  if (!g.units.includes(u)) return true;
  if (sq.k === 'raid') return raidUnit(g, p, u, sq) || did;
  const back = () => { if (!inCity || cheb(u, plaza) > 4) { headTo(g, u, plaza.x, plaza.y); did = true; } };
  { // retirada automática: baja de su umbral → vuelve a curarse; hasta recuperarse (umbral de regreso) no vuelve a su puesto, y entonces sigue con la orden
    const fr = u.hp / e0.maxHp * 100, rt = sq.rt === undefined ? 50 : sq.rt, rb = sq.rb || 80;
    if (u.rtr && fr >= rb) delete u.rtr;
    if (!u.rtr && rt > 0 && fr < rt) { u.rtr = 1; sq.rn = (sq.rn || 0) + 1; }
    if (sq.k === 'city' || u.rtr) { back(); return did; }
  }
  if (!inCity && invW(u) >= 14) { back(); return true; }
  if (sq.k === 'patrol' && sq.pa) return patrolUnit(g, p, u, sq, e0) || did;
  if (sq.k === 'hunt') { const sv = u.au; u.au = 1; try { if (autoUnit(g, p, u)) did = true; } finally { if (sv) u.au = sv; else delete u.au; } return did; }
  // defender: mantiene su puesto; ataca a los enemigos que se acercan (a 4 casillas del puesto) y vuelve, sin perseguir lejos
  const reach = u.mp + e0.range + 1, ok = new Set();
  for (const c of g.creatures) if (cheb(c, u) <= reach && cheb(c, sq) <= 4) ok.add(c.id);
  const saveOk = p._ok; p._ok = ok;
  try { const before = u.at; botStrike(g, p, u); if (u.at < before) did = true; } finally { p._ok = saveOk; }
  if (!g.units.includes(u)) return true;
  const slot = sqSlot(g, u, sq);
  if (u.at >= eff(g, u).attacks && u.mp > 0 && cheb(u, slot) > 1) { headTo(g, u, slot.x, slot.y); did = true; }
  return did;
}
function patrolUnit(g, p, u, sq, e0) { // v1.82: patrulla una zona rectangular: ataca lo que entra en ella, se pasea por dentro y no sale de ella
  const A = sq.pa, inA = (x, y) => x >= A.x0 && x <= A.x1 && y >= A.y0 && y <= A.y1, did0 = false; let did = did0;
  const clampTo = o => ({ x: Math.max(A.x0, Math.min(A.x1, o.x)), y: Math.max(A.y0, Math.min(A.y1, o.y)) });
  if (!inA(u.x, u.y)) { const t = clampTo(u); if (u.mp > 0) { headTo(g, u, t.x, t.y); did = true; } return did; } // fuera de la zona: vuelve a ella
  const reach = u.mp + e0.range + 1, ok = new Set();
  const nearA = c => Math.max(A.x0 - c.x, c.x - A.x1, A.y0 - c.y, c.y - A.y1) <= 2; // dentro de la zona o pegada a su borde (también se defienden de lo que las ataca desde fuera)
  for (const c of g.creatures) if (!c.dg && nearA(c) && cheb(c, u) <= reach) ok.add(c.id);
  if (ok.size) { const saveOk = p._ok; p._ok = ok; try { const before = u.at; botStrike(g, p, u); if (u.at < before) did = true; } finally { p._ok = saveOk; } if (!g.units.includes(u)) return true; }
  if (!inA(u.x, u.y)) { const t = clampTo(u); if (u.mp > 0) headTo(g, u, t.x, t.y); return true; } // si al pelear se asomó fuera, regresa
  if (ok.size && u.at < eff(g, u).attacks) return did; // en combate no se pasea
  if (u.mp > 0) { // paseo: va de punto en punto dentro de la zona
    if (!u.pwp || !inA(u.pwp.x, u.pwp.y) || cheb(u, u.pwp) <= 1 || (u.pwt || 0) < g.turn - 8) {
      for (let t = 0; t < 12; t++) { const x = ri(g, A.x0, A.x1), y = ri(g, A.y0, A.y1); if ('gfhdO'.includes(terrAt(g, x, y))) { u.pwp = { x, y }; u.pwt = g.turn; break; } }
    }
    if (u.pwp) { const bx = u.x, by = u.y; headTo(g, u, u.pwp.x, u.pwp.y); if (u.x !== bx || u.y !== by) did = true; }
    if (!inA(u.x, u.y)) { const t = clampTo(u); headTo(g, u, t.x, t.y); }
  }
  return did;
}
function squadRun(g, p, only) {
  let n = 0;
  const au = (p.sq || []).find(q => q.auto); // escuadra que acoge a las unidades nuevas
  if (au) for (const u of g.units) if (u.o === p.id && !u.sq && !isAux(u) && !u.bs && !u.dg) u.sq = au.id;
  for (const sq of p.sq || []) {
    if (sq.k === 'free' || (only && sq !== only)) continue;
    delete sq.gc; // el centro del grupo en la mazmorra se calcula una vez por ronda
    for (const u of g.units.filter(x => x.o === p.id && x.sq === sq.id && !isAux(x) && !x.bs)) { if (g.units.includes(u) && squadUnit(g, p, u, sq)) n++; }
    delete sq.gc;
  }
  for (const sq of p.sq || []) { // avisos (solo al cerrar el turno, no con las órdenes manuales)
    if (sq.rn) { if (!only) ev(g, `🩹 ${sq.n}: ${sq.rn} ${sq.rn === 1 ? 'unidad se retira' : 'unidades se retiran'} a curarse`, [p.id]); sq.rn = 0; }
    if (only) continue;
    const st = sqStat(g, p.id, sq);
    if (st.c && st.hp < 50 && !sq.low) { sq.low = 1; ev(g, `⚠️ ${sq.n} tiene la salud media por debajo de la mitad (${st.hp}%)`, [p.id]); }
    else if (st.hp >= 65) sq.low = 0;
  }
  return n;
}
/* v1.69: los bots de la Ciudadela aprovechan el tiempo entre oleadas: cazan, suben de nivel, se equipan y construyen defensas */
function citBotHunt(g, p, mine) {
  const plaza = S.CIT.plaza, sqp = squadPower(g, mine);
  let tg = null, bs = -1;
  for (const c of g.creatures) {
    if (c.tg || c.dg || cheb(c, plaza) > 36) continue;
    const cs = cstats(c, g); if (sqp.pw < 2.4 * cs.dmg * ehp(cs.mhp, cs.def)) continue; // solo lo que el grupo vence con holgura
    const s = (10 + 4 * c.lv + S.CREATURES[c.t].xp * 0.5 + (c.el ? 25 : 0) + (S.CREATURES[c.t].boss ? 30 : 0)) / (cheb(c, plaza) + 8);
    if (s > bs) { bs = s; tg = c; }
  }
  const hs = p._hq || (p._hq = { k: 'hunt', id: -1, n: 'bot', rt: 50, rb: 80 });
  let cx = 0, cy = 0; for (const u of mine) { cx += u.x; cy += u.y; } const cen = { x: cx / mine.length, y: cy / mine.length };
  for (const u of mine) {
    if (!g.units.includes(u)) continue;
    const fr = u.hp / eff(g, u).maxHp;
    if (!tg || fr < 0.6 || u.rtr) { squadUnit(g, p, u, hs); continue; } // heridos: a la ciudad a curarse
    const d = cheb(u, tg);
    if (d <= 9) { squadUnit(g, p, u, hs); continue; } // cerca: ataca (autoUnit)
    if (d < cheb(cen, tg) - 3) continue; // no se adelanta al grupo
    headTo(g, u, tg.x, tg.y);
  }
}
function citBotDefs(g, p) {
  const city = citCity(g); if (!city || g.turn % 2) return;
  const m = city.st.m, ds = g.defs || [], cap = defCap(g), nd = ds.filter(q => !S.DEFS[q.k].free).length;
  const x2 = c => { const o = {}; for (const k in c) o[k] = c[k] * 2; return o; }; // solo con excedente: debe sobrar el doble
  const tryBuild = (k, x, y) => { if ((S.DEFS[k].free ? ds.filter(q => q.k === k).length >= 12 : nd >= cap) || !canAfford(m, x2(S.DEFS[k].cost))) return false; if (defZoneOk(g, x, y, k)) return false; return typeof doDef(g, p, { op: 'build', k, x, y }) !== 'string'; };
  const dir = { E: [1, 0], S: [0, 1], N: [0, -1], W: [-1, 0] };
  // 0) farolas (v1.76): cuando ya hay algo de defensa, una junto a cada puerta por dentro y otra por fuera; no gastan el cupo de defensas
  if (nd >= 3) for (const gt of S.CIT.gates) {
    const [dx, dy] = dir[gt.k] || [1, 0], px = -dy, py = dx;
    for (const [x, y] of [[gt.x - dx * 2 + px, gt.y - dy * 2 + py], [gt.x + dx * 3 + px, gt.y + dy * 3 + py]]) { if (ds.some(d => d.x === x && d.y === y)) continue; if (tryBuild('farola', x, y)) return; }
  }
  // 1) mejorar lo que ya hay (torres primero)
  for (const d of ds.slice().sort((a, b) => (a.k === 'torre' ? 0 : 1) - (b.k === 'torre' ? 0 : 1) || a.lv - b.lv)) {
    if (d.lv >= 3 || d.k === 'barricada') continue; const up = S.DEFS[d.k].up[d.lv - 1];
    if (canAfford(m, x2(up)) && typeof doDef(g, p, { op: 'up', id: d.id }) !== 'string') return;
  }
  // 2) construir en cada puerta: 2 torres a los lados del camino, 1 trampa sobre el camino, 1 torre de escarcha y 1 barricada más adelante
  for (const gt of S.CIT.gates) {
    const [dx, dy] = dir[gt.k] || [1, 0], px = -dy, py = dx;
    const plan = [['torre', gt.x + dx * 4 + px * 2, gt.y + dy * 4 + py * 2], ['torre', gt.x + dx * 4 - px * 2, gt.y + dy * 4 - py * 2], ['trampa', gt.x + dx * 5, gt.y + dy * 5], ['escarcha', gt.x + dx * 4 + px * 3, gt.y + dy * 5 + py * 3], ['barricada', gt.x + dx * 7, gt.y + dy * 7]];
    for (const [k, x, y] of plan) { if (ds.some(d => d.x === x && d.y === y)) continue; if (tryBuild(k, x, y)) return; }
  }
}
function citBotGar(g, p) { // v1.76: un bot por turno recluta guarniciones (mezclando tipos) y mueve solo las suyas al punto de defensa
  const city = citCity(g); if (!city) return;
  const mineG = garList(g).filter(u => u.bg === p.id), foes = g.creatures.filter(c => c.tg).sort((a, b) => cheb(a, S.CIT.plaza) - cheb(b, S.CIT.plaza));
  const all = garList(g), want = Math.min(garCap(g), 2 + 2 * g.players.filter(q => q.alive !== false).length);
  if (all.length < want && g.turn % 2 === 0) {
    const cnt = t => all.filter(u => u.gt === t).length, types = Object.keys(S.GAR.types).sort((a, b) => cnt(a) - cnt(b));
    for (const t of types) { const cost = garCost(g, t), dbl = {}; for (const k in cost) dbl[k] = cost[k] * 2; if (!canAfford(city.st.m, dbl)) continue;
      const before = new Set(all.map(u => u.id)); if (doGarrison(g, p, t) === null) { const nu = garList(g).find(u => !before.has(u.id)); if (nu) nu.bg = p.id; break; } }
  }
  let pt = { x: S.CIT.plaza.x, y: S.CIT.plaza.y + 4 };
  if (foes.length) { const gt = S.CIT.gates.slice().sort((a, b) => cheb(a, foes[0]) - cheb(b, foes[0]))[0]; pt = gateIn(gt); }
  mineG.forEach((u, i) => { if (!g.units.includes(u) || u.mp <= 0) return; const ox = (i % 3) - 1, oy = (Math.floor(i / 3) % 3) - 1; headTo(g, u, pt.x + ox, pt.y + oy); });
}
function citBot(g, p) { // los bots de la Ciudadela defienden la puerta más cercana a los enemigos
  const plaza = S.CIT.plaza, foes = g.creatures.filter(c => c.tg).sort((a, b) => cheb(a, plaza) - cheb(b, plaza));
  let pt = { x: plaza.x, y: plaza.y };
  if (foes.length) { const gt = S.CIT.gates.slice().sort((a, b) => cheb(a, foes[0]) - cheb(b, foes[0]))[0]; pt = gateIn(gt); }
  const sq = { k: 'guard', x: pt.x, y: pt.y, rt: 35, rb: 50 };
  const mine = g.units.filter(x => x.o === p.id && !isAux(x) && !x.dg);
  const free = !foes.length && g.cw && g.cw.next - g.turn > 12; // tiempo de sobra hasta la próxima oleada
  if (free && mine.length) citBotHunt(g, p, mine);
  else for (const u of mine) if (g.units.includes(u)) squadUnit(g, p, u, sq);
  if (g.players.find(q => q.bot && q.alive !== false) === p) { if (!foes.length) citBotDefs(g, p); citBotGar(g, p); } // un solo bot por turno construye y gestiona las guarniciones
  const city = citCity(g); // los bots también reclutan (sin vaciar el almacén)
  if (city && g.units.filter(x => x.o === p.id && !isAux(x)).length < 10) { const cost = recruitCost(g, p.id, city); if (canAfford(city.st.m, cost) && (city.st.m.cuero || 0) >= 3 * (cost.cuero || 0)) doRecruit(g, p, city); }
}

/* ---------- curar con el báculo del sanador ---------- */
function allyOf(g, u, x) { return x.id !== u.id && (x.o === u.o || (x.o !== null && pactOf(g, u.o, x.o) === 'alianza')) && (x.dg || 0) === (u.dg || 0); }
function doHeal(g, u, tid) {
  const e = eff(g, u);
  if (!e.heal) return 'Esta arma no cura: equipa el báculo del sanador';
  if (u.at <= 0) return 'Esta unidad ya no tiene ataques este turno';
  const tgt = g.units.find(x => x.id === tid && allyOf(g, u, x));
  if (!tgt) return 'Elige a un aliado (de tu bando o aliado por pacto)';
  const te = eff(g, tgt);
  if (tgt.hp >= te.maxHp) return `${tgt.name} ya tiene toda la salud`;
  let dist = cheb(u, tgt);
  if (dist < e.min || dist > e.range) {
    const w = g.map.w, r = S.reach(envFor(g, u), u.x, u.y, u.mp);
    let best = null;
    for (const [k, v] of r) {
      if (!v.end) continue;
      const x = k % w, y = (k - x) / w, d = cheb({ x, y }, tgt);
      if (d >= e.min && d <= e.range && (!best || v.c < best.c || (v.c === best.c && d > best.d))) best = { x, y, c: v.c, d };
    }
    if (!best) return 'Fuera de alcance';
    const err = doMove(g, u, best.x, best.y); if (err) return err;
    dist = cheb(u, tgt);
  }
  const n = Math.min(e.heal, te.maxHp - tgt.hp);
  tgt.hp += n; u.at--; u.acted = true; u.mp = 0;
  gainXp(g, u, 1); touch(g);
  return { msg: `✚ ${u.name} cura a ${tgt.name} (+${n}).` };
}
function autoHeal(g, u) { // cura a los aliados heridos que pueda alcanzar; devuelve cuántas curaciones hizo
  let n = 0;
  for (let i = 0; i < 4 && g.units.includes(u) && u.at > 0; i++) {
    const e = eff(g, u); if (!e.heal) break;
    const reach = u.mp + e.range + 1;
    const hurt = g.units.filter(x => allyOf(g, u, x) && cheb(x, u) <= reach && x.hp < eff(g, x).maxHp * 0.85).sort((a, b) => a.hp / eff(g, a).maxHp - b.hp / eff(g, b).maxHp);
    if (!hurt.length || typeof doHeal(g, u, hurt[0].id) === 'string') break;
    n++;
  }
  return n;
}

/* ---------- automatizar unidades (botón 🤖) ---------- */
function autoGear(g, u, c) { // se equipa lo mejor que tenga en la mochila o en el almacén de la ciudad junto a la que está
  const sc = it => it.t * 10 + (it.r || 0) * 4 + (it.fx ? it.fx.length : 0) * 2 + ((it.gm || []).filter(Boolean).length);
  let changed = false;
  for (const slot of ['arma', 'escudo', 'casco', 'guantes', 'hombreras', 'pechera', 'pantalones', 'botas', 'mochila', 'antorcha']) {
    const cur = u.eq[slot];
    const ok = it => K[it.k] && K[it.k].slot === slot && sc(it) > (cur ? sc(cur) : -1)
      && (slot !== 'arma' || !cur || it.k === cur.k || (K[it.k].magic === K[cur.k].magic && (K[it.k].range > 1) === (K[cur.k].range > 1) && ![it.k, cur.k].some(x => K[x].heal || K[x].multi || K[x].necro)))
      && (slot !== 'escudo' || !(u.eq.arma && K[u.eq.arma.k].two))
      && (slot !== 'mochila' || true);
    const mine = u.inv.it.filter(ok), city = c ? c.st.it.filter(ok) : [];
    const pool = mine.concat(city).sort((a, b) => sc(b) - sc(a));
    const best = pool[0]; if (!best) continue;
    if (city.includes(best)) { if (invW(u) + 2 > capOf(u)) continue; c.st.it.splice(c.st.it.indexOf(best), 1); u.inv.it.push(best); }
    if (!doEquip(g, u, best.id)) changed = true;
  }
  if (changed) touch(g);
  return changed;
}
/* ---------- v1.82: instintos por generación (Ciudadela). Las crías heredan más «inteligencia» cuanto mayor es su generación; el jugador los activa por unidad ----------
   gen 1 Supervivencia (herida <50 % vuelve a la ciudad hasta el 80 %) + Crecimiento (gasta sola sus puntos de habilidad).  gen 2 Autocuidado (en la ciudad se equipa y guarda el botín) + Vocación (elige clase y especialización).
   gen 3 Compañerismo (defiende la puerta amenazada; fuera, no se queda sola).  gen 4 Cazador (en la calma entre oleadas caza lo que vence con su grupo).  gen 5+ Linaje (busca pareja ♂+♀ dentro de la ciudad para criar, con tope de 40 unidades). */
function insGrow(g, u, gen) { // crecimiento autónomo: reparte puntos según su papel y elige clase/especialización como lo haría un bot
  const e = eff(g, u);
  if (!u.role) u.role = e.heal ? 'medico' : e.range > 1 ? 'arquero' : (u.sk.defensa || 0) > (u.sk.dano || 0) + 1 ? 'tanque' : 'frontal';
  if (gen >= 2 && !u.cls && u.lv >= S.CLASS_LV) {
    const k = ({ frontal: pick(g, ['duelista', 'duelista', 'asesino', 'berserker', 'monje']), arquero: pick(g, ['cazador', 'cazador', 'mago', 'elementalista']), tanque: pick(g, ['guardian', 'paladin']), medico: pick(g, ['sanador', 'sanador', 'bardo', 'alquimista']) })[u.role] || 'duelista';
    doClass(u, k);
  }
  if (gen >= 2 && u.cls && !u.sub && u.lv >= S.SUB_LV) doSub(u, pick(g, Object.keys(S.CLASSES[u.cls].sub)));
  let guard = 0; while (u.pts > 0 && guard++ < 40) { const tab = botPickSkill(u); if (!tab) break; applySkill(u, wpick(g, tab)); }
}
const INS_MAX = 5;
function instinctRun(g, p) {
  const plaza = S.CIT.plaza, foes = g.creatures.filter(c => c.tg);
  const free = !foes.length && g.cw && g.cw.next - g.turn > 12;
  const guard = p._ig || (p._ig = { k: 'guard', rt: 35, rb: 50 }), hunt = p._ih || (p._ih = { k: 'hunt', id: -1, n: 'instinto', rt: 50, rb: 80 });
  for (const u of g.units.filter(x => x.o === p.id && x.ins && !x.au && !x.sq && !x.ord && !isAux(x) && !x.bs && !x.dg)) {
    if (!g.units.includes(u)) continue;
    const gen = Math.min(INS_MAX, u.gen || 0); if (gen < 1) continue;
    const e0 = eff(g, u), inCity = citAtCity(g, u), fr = u.hp / e0.maxHp, home = citCity(g) || plaza;
    insGrow(g, u, gen);
    if (gen >= 2 && inCity) { const c = cityNear(g, u); if (c) { autoGear(g, u, c); if (invW(u) >= 12) depositAll(g, u, c); } }
    if (gen >= 3) autoHeal(g, u);
    if (!g.units.includes(u)) continue;
    if (u.rtr && fr >= 0.8) delete u.rtr;
    if (!u.rtr && fr < 0.5) u.rtr = 1;
    if (u.rtr) { if (!inCity || cheb(u, plaza) > 6) headTo(g, u, home.x, home.y); continue; } // supervivencia
    if (gen >= 3 && foes.length) { // compañerismo: defiende la puerta más cercana al enemigo
      const near = foes.slice().sort((a, b) => cheb(a, plaza) - cheb(b, plaza))[0], gt = S.CIT.gates.slice().sort((a, b) => cheb(a, near) - cheb(b, near))[0], pt = gateIn(gt);
      guard.x = pt.x; guard.y = pt.y; squadUnit(g, p, u, guard); continue;
    }
    if (gen >= 5 && inCity && g.cfg.breed !== 'apagado' && !foes.length && (u.bc || 0) <= g.turn) { // linaje: busca pareja dentro de la ciudad (la cría nace por la regla normal de reproducción)
      const mine = g.units.filter(x => x.o === p.id && !isAux(x) && !x.bs && !x.gr);
      if (mine.length < 40 && fr >= 0.5) {
        const ok = x => x !== u && !x.dg && citInside(x.x, x.y) && (x.bc || 0) <= g.turn && x.hp >= eff(g, x).maxHp * 0.5 && (g.cfg.gender === 'no' || S.sexOf(x) !== S.sexOf(u));
        const mate = mine.filter(ok).sort((a, b) => cheb(a, u) - cheb(b, u))[0];
        if (mate) { if (cheb(mate, u) > 1 && u.mp > 0) headTo(g, u, mate.x, mate.y); continue; } // junto a su pareja se queda hasta que nace la cría
      }
    }
    if (gen >= 4 && free) { squadUnit(g, p, u, hunt); continue; } // cazador
    if (gen >= 3 && !inCity && u.mp > 0) { // no se queda sola fuera de la ciudad
      const mates = g.units.filter(x => x.o === p.id && x !== u && !isAux(x) && !x.dg);
      if (mates.length && !mates.some(x => cheb(x, u) <= 3)) { const m = mates.sort((a, b) => cheb(a, u) - cheb(b, u))[0]; if (cheb(m, u) <= 14) headTo(g, u, m.x, m.y); }
    }
  }
}
function autoRun(g, p, force) {
  let n = 0;
  for (const u of g.units.filter(x => x.o === p.id && x.au && !isAux(x) && !x.bs)) {
    if (!g.units.includes(u)) continue;
    const acted = autoUnit(g, p, u);
    if (acted) n++;
  }
  return n;
}
function autoUnit(g, p, u) {
  let did = false;
  const mv = u.au & 1, eqp = u.au & 2;
  if (eqp) { const c = cityNear(g, u); if (c && autoGear(g, u, c)) did = true; }
  if (!mv) return did;
  const e0 = eff(g, u), dg = u.dg || 0;
  let home = null, hd = 1e9;
  if (!dg) for (const c of g.cities) if (c.owner === p.id || (c.cit && isCit(g))) { const d = cheb(c, u); if (d < hd) { hd = d; home = c; } }
  if (home && home.cit) hd = citAtCity(g, u) ? 1 : Math.max(2, hd - 8);
  if (autoHeal(g, u)) did = true;
  if (!g.units.includes(u)) return true;
  if (!dg && home && u.hp / e0.maxHp < 0.5) { if (hd > 1) { headTo(g, u, home.x, home.y); did = true; } return did; } // herida: vuelve a casa
  if (!dg && home && invW(u) >= 14) { if (hd > 1) headTo(g, u, home.x, home.y); else { depositAll(g, u, home); } return true; } // mochila llena: va a guardar
  // criaturas que se atreve a pelear: su fuerza (con los aliados cercanos) contra la de la criatura
  const near = g.units.filter(x => x.o === p.id && !isAux(x) && cheb(x, u) <= 3 && (x.dg || 0) === dg);
  const sq = squadPower(g, near.length ? near : [u]);
  const ok = new Set(), cand = [];
  for (const c of g.creatures) {
    if ((c.dg || 0) !== dg) continue;
    const cs = cstats(c, g), nd = S.CREATURES[c.t].boss ? 3.2 : 2;
    if (sq.pw >= nd * cs.dmg * ehp(cs.mhp, cs.def)) { ok.add(c.id); cand.push(c); }
  }
  const saveOk = p._ok; p._ok = ok;
  try {
    const before = u.at;
    if (e0.dmg > 0 && !e0.heal) botStrike(g, p, u); else if (e0.heal) botStrike(g, p, u);
    if (u.at < before) did = true;
  } finally { p._ok = saveOk; }
  if (!g.units.includes(u)) return true;
  if (u.at >= eff(g, u).attacks && !dg && u.mp > 0) { // sin pelea: sale a cazar lo más cercano que pueda vencer
    const tg = cand.filter(c => cheb(c, u) <= 9).sort((a, b) => cheb(a, u) - cheb(b, u))[0];
    if (tg) { headTo(g, u, tg.x, tg.y); did = true; }
    else if (home && hd > 6) { headTo(g, u, home.x, home.y); did = true; }
  }
  return did;
}
/* v1.69.1: los bots reconocen el beneficio de criar (nivel promedio de los padres + bonus de nacimiento que se acumula por generación) y buscan activamente a una pareja */
function botBreed(g, p, outside, done) {
  const need = BREED_NEED[g.cfg.breed]; if (!need || isCit(g) || g.cfg.mode === 'uno' || (typeof global !== "undefined" && global.__nobreed)) { p.brd = null; return; }
  const mine = g.units.filter(u => u.o === p.id && !isAux(u) && !u.bs);
  const cities = g.cities.filter(c => c.owner === p.id);
  if (!cities.length || mine.length >= BREED_MAX - 1) { p.brd = null; return; }
  const sexOk = (a, b) => g.cfg.gender === 'no' || S.sexOf(a) !== S.sexOf(b);
  const fit = u => !u.dg && u.hp >= eff(g, u).maxHp * 0.6 && (u.bc || 0) <= g.turn && outside.includes(u) && g.units.includes(u);
  let a = null, b = null, city = null;
  if (p.brd) { a = g.units.find(u => u.id === p.brd.a); b = g.units.find(u => u.id === p.brd.b); city = cities.find(c => c.id === p.brd.c); if (!a || !b || !city || g.turn > p.brd.until || !fit(a) || !fit(b)) { p.brd = null; a = b = city = null; } }
  if (!p.brd) { // elegir la mejor pareja: la de más nivel y más cercana a una ciudad
    let best = null; const list = outside.filter(fit);
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const x = list[i], y = list[j]; if (!sexOk(x, y)) continue;
      for (const c of cities) { const d = Math.max(cheb(x, c), cheb(y, c)); if (d > 14) continue; const s = (x.lv + y.lv) * 1.5 - d * 0.4 + ((x.gen || 0) + (y.gen || 0)) * 0.5; if (!best || s > best.s) best = { s, x, y, c }; }
    }
    if (!best) return;
    a = best.x; b = best.y; city = best.c; p.brd = { a: a.id, b: b.id, c: city.id, until: g.turn + need + 10 };
  }
  // peligro: con amenazas cerca de la ciudad o de la pareja, que defiendan (se cancela hasta que pase)
  for (const c of g.creatures) { if ((c.dg || 0) !== 0) continue; const cs = cstats(c, g); if ((cs.agg > 0 || c.prov) && (cheb(c, city) <= 7 || cheb(c, a) <= 6 || cheb(c, b) <= 6)) { p.brd = null; return; } }
  for (const o of g.units) if (o.o !== p.id && !o.dg && !isAux(o) && !pactOf(g, p.id, o.o) && (cheb(o, city) <= 9 || cheb(o, a) <= 7)) { p.brd = null; return; }
  const near = u => cheb(u, city) <= 2;
  if (!near(a)) headTo(g, a, city.x, city.y);
  if (near(a) && cheb(a, b) !== 1 || !near(b)) { // la pareja se coloca junto a la ciudad, una al lado de la otra
    const w = g.map.w, r = S.reach(envFor(g, b), b.x, b.y, b.mp); let best = null;
    for (const [k, v] of r) { if (!v.end) continue; const x = k % w, y = (k - x) / w; if (cheb({ x, y }, a) !== 1 || cheb({ x, y }, city) > 2) continue; if (!best || v.c < best.c) best = { x, y, c: v.c }; }
    if (best) doMove(g, b, best.x, best.y); else if (cheb(a, b) > 1) headTo(g, b, a.x, a.y);
  }
  done.add(a.id); done.add(b.id);
}
function botFlee(g, p, u, e) { // v1.69: si una criatura que el grupo no puede vencer le alcanza este turno, se aparta (o se pega a sus aliados) en vez de esperar la muerte
  const dg = u.dg || 0, thr = [];
  for (const c of g.creatures) {
    if ((c.dg || 0) !== dg || (p._ok && p._ok.has(c.id))) continue;
    const cs = cstats(c, g); if (!(cs.agg > 0 || c.prov)) continue;
    const reach = cs.mov + cs.rng + 1; if (cheb(c, u) > reach + 2) continue;
    thr.push({ x: c.x, y: c.y, reach, pw: cs.dmg * ehp(cs.mhp, cs.def) });
  }
  for (const o of g.units) { // y de grupos rivales que no puede vencer (no aliados)
    if (o.o === p.id || (o.dg || 0) !== dg || cheb(o, u) > 14 || isAux(o) || pactOf(g, p.id, o.o) || (p._ok && p._ok.has('u' + o.id))) continue; // (14 = más que el mayor alcance posible: evita calcular a todo el mapa)
    const oe = eff(g, o), reach = oe.mov + oe.range + 1; if (cheb(o, u) > reach + 2) continue;
    thr.push({ x: o.x, y: o.y, reach, pw: oe.dmg * oe.attacks * ehp(o.hp, oe.def) });
  }
  if (!thr.length) return false;
  const near = g.units.filter(v => v.o === p.id && !isAux(v) && cheb(v, u) <= 3 && (v.dg || 0) === dg);
  if (squadPower(g, near).pw >= 1.2 * thr.reduce((a, t) => a + t.pw, 0)) return false; // el grupo cercano puede con ellas: se queda
  const w = g.map.w, r = S.reach(envFor(g, u), u.x, u.y, u.mp);
  const margin = (x, y) => thr.reduce((a, t) => Math.min(a, cheb({ x, y }, t) - t.reach), 99);
  const homes = g.cities.filter(c => c.owner === p.id);
  const score = (x, y, c) => margin(x, y) * 3 + near.filter(v => v !== u && cheb(v, { x, y }) <= 2).length * 1.5 - c * 0.15 - (homes.length ? Math.min(...homes.map(h => cheb(h, { x, y }))) * 0.25 : 0);
  let best = null; const cur = score(u.x, u.y, 0), curM = margin(u.x, u.y);
  for (const [k, v] of r) { if (!v.end) continue; const x = k % w, y = (k - x) / w, s = score(x, y, v.c); if (!best || s > best.s) best = { s, x, y }; }
  if (!best || best.s <= cur + 1 || margin(best.x, best.y) <= curM) return false; // sin salida mejor: pelea
  if (doMove(g, u, best.x, best.y)) return false;
  return true;
}
function botUnit(g, p, u, target, solo) {
  if (!g.units.includes(u)) return;
  const w = g.map.w;
  let e = eff(g, u);
  if (e.heal) { autoHeal(g, u); if (!g.units.includes(u)) return; e = eff(g, u); }
  if (e.heal && u.ck === 'sanador') { civHealerStep(g, p, u, e); return; } // el sanador de un bot no pelea: acompaña al grupo desde atrás
  let home = null, hd = 1e9;
  for (const c of g.cities) if (c.owner === p.id) { const d = cheb(c, u); if (d < hd) { hd = d; home = c; } }
  if (home && u.hp / e.maxHp < 0.5) { if (hd > 1) headTo(g, u, home.x, home.y); return; }
  if (home && invW(u) >= 14) { if (hd > 1) headTo(g, u, home.x, home.y); return; }
  if (botFlee(g, p, u, e)) return;
  for (let i = 0, n = Math.max(2, e.attacks); i < n; i++) {
    if (!g.units.includes(u) || u.at <= 0) break;
    e = eff(g, u);
    const b = bestAttack(g, p, u, e);
    if (!b) break;
    if (!b.isStart) { if (doMove(g, u, b.x, b.y)) break; }
    p._ft = { tt: b.t.tt, id: b.t.ref.id, t: g.turn };
    const r = doAttack(g, u, b.t.tt, b.t.ref.id);
    if (typeof r === 'string') break;
  }
  if (!g.units.includes(u)) return;
  if (u.at < eff(g, u).attacks) return; // ya atacó este turno
  const cen = p._cen;
  if (!solo && cen && cheb(u, cen) > 5) { headTo(g, u, cen.x, cen.y); return; }
  if (target) headTo(g, u, target.x, target.y);
  else if (home && hd > 3) headTo(g, u, home.x, home.y);
}

/* ---------- bots: memoria, ánimo y eventos (mazmorras, torneos, mercaderes) ---------- */
function botMem(p, o) { p.mem = p.mem || {}; return p.mem[o] || (p.mem[o] = { gr: 0, fv: 0, t: 0 }); }
function botNote(g, p, o, kind, n) { if (!p || !p.bot || o === undefined || o === p.id) return; const m = botMem(p, o); m[kind] = Math.min(10, (m[kind] || 0) + n); m.t = g.turn; }
function botDecay(g, p) { if (p._dk === g.turn || g.turn % 6) return; p._dk = g.turn; for (const o in (p.mem || {})) { const m = p.mem[o]; m.gr = Math.max(0, m.gr - 1); m.fv = Math.max(0, m.fv - 0.5); } }
function botMood(g, p) {
  if (g.turn < 12 || g.cfg.mode === 'historia') return p.mood || null;
  if (p._mv !== undefined && g.turn - p._mv < 5) return p.mood || null;
  p._mv = g.turn;
  const others = g.players.filter(o => o.alive && o.id !== p.id); if (!others.length) return p.mood || null;
  const avg = others.reduce((a, o) => a + score(g, o), 0) / others.length, rel = avg > 0 ? score(g, p) / avg : 1, old = p.mood || null;
  let m = old;
  if (rel < 0.65) m = 'cauto'; else if (rel > 1.45 && g.turn > 20) m = 'ambicioso'; else if (rel > 0.85 && rel < 1.2) m = null;
  if (m !== old) { p.mood = m; if (m) botReact(g, 'mood_' + m, p, {}, 0.8); }
  return m;
}
function botStrike(g, p, u) { // todos los ataques que tenga con la mejor opción
  for (let i = 0, n = Math.max(2, eff(g, u).attacks); i < n; i++) {
    if (!g.units.includes(u) || u.at <= 0) break;
    const b = bestAttack(g, p, u, eff(g, u)); if (!b) break;
    if (!b.isStart && doMove(g, u, b.x, b.y)) break;
    if (typeof doAttack(g, u, b.t.tt, b.t.ref.id) === 'string') break;
  }
}
function botDgPlan(g, p, units, pb, lvl, done) { // acercarse y entrar a una mazmorra
  let pl = p.dgp;
  const real = units.filter(u => !isAux(u) && !u.bs);
  if (!pl) {
    if (pb.dg <= 0 || !g.dungeons.length || real.length < 3 || g.turn < 6 || g.turn < (p.dgcd || 0) || g.cfg.mode === 'uno' || rng(g) > pb.dg * 0.3) return;
    const party = real.slice().sort((a, b) => b.lv - a.lv).slice(0, 5), avg = party.reduce((a, u) => a + u.lv, 0) / party.length;
    const hp = party.reduce((a, u) => a + u.hp / eff(g, u).maxHp, 0) / party.length; if (hp < 0.8) return;
    const slack = (lvl.need <= 0.8 ? 2 : lvl.need >= 1.2 ? 0 : 1) + (pb.dg >= 0.8 ? 1 : 0) + (pb.dg >= 0.4 ? 1 : 0), cen = p._cen || party[0];
    const ds = g.dungeons.filter(d => !d.cleared && d.x >= 0 && S.DUNGEON.tiers[d.tier - 1].rec <= avg + slack && cheb(cen, d) <= 32).sort((a, b) => b.tier - a.tier || cheb(cen, a) - cheb(cen, b));
    if (!ds.length) return;
    pl = p.dgp = { id: ds[0].id, t0: g.turn, party: party.map(u => u.id), in: false, tin: 0 };
  }
  const d = g.dungeons.find(x => x.id === pl.id);
  if (!d || pl.in || g.turn - pl.t0 > 14) { if (!pl.in) { p.dgp = null; p.dgcd = g.turn + 8; } return; }
  const party = units.filter(u => pl.party.includes(u.id) && !u.dg);
  if (!party.length || party.reduce((a, u) => a + u.hp / eff(g, u).maxHp, 0) / party.length < 0.6) { p.dgp = null; p.dgcd = g.turn + 8; return; }
  for (const u of party) {
    done.add(u.id);
    if (cheb(u, d) <= 1) { const r = doDungeon(g, p, { d: 'enter', u: u.id, id: d.id }); if (typeof r !== 'string' && !pl.in) { pl.in = true; botReact(g, 'dg_enter', p, {}, 0.7); } }
    else botUnit(g, p, u, { x: d.x, y: d.y }, true);
  }
}
function botDgInside(g, p, inside) {
  const d = g.dungeons.find(x => x.id === inside[0].dg); if (!d) return;
  const pl = p.dgp && p.dgp.id === d.id ? p.dgp : (p.dgp = { id: d.id, t0: g.turn, party: inside.map(u => u.id), in: true, tin: 0 });
  pl.in = true; if (pl._t !== g.turn) { pl._t = g.turn; pl.tin++; }
  const hpAvg = inside.reduce((a, u) => a + u.hp / eff(g, u).maxHp, 0) / inside.length;
  const cre = g.creatures.filter(c => c.dg === d.id), sq = squadPower(g, inside), ok = [];
  p._ok = new Set();
  for (const c of cre) { const cs = cstats(c, g), cd = S.CREATURES[c.t], nd = (cd.boss ? 2.4 : 1.6) * botCfg(g, p).lv.need * botCfg(g, p).pb.cNeed; if (sq.pw >= nd * cs.dmg * ehp(cs.mhp, cs.def)) { p._ok.add(c.id); ok.push(c); } }
  const treas = g.sites.filter(q => q.dg === d.id && q.k === 'tesoro');
  let why = null;
  const hpMin = Math.min(...inside.map(u => u.hp / eff(g, u).maxHp));
  if (hpAvg < 0.6 || hpMin < 0.35) why = 'flee'; else if (pl.tin > 14) why = 'time'; else if (!cre.length && !treas.length) why = 'clear'; else if (!ok.length && !treas.length) why = 'flee';
  if (why) {
    if (why === 'flee' && !pl.fled) { pl.fled = true; botReact(g, 'dg_flee', p, {}, 0.6); }
    if (why === 'clear' && !pl.won) { pl.won = true; botReact(g, 'dg_win', p, {}, 0.8); }
    for (const u of inside) { if (cheb(u, d.exit) <= 1) doDungeon(g, p, { d: 'leave', u: u.id }); else headTo(g, u, d.exit.x, d.exit.y); }
    if (!g.units.some(u => u.o === p.id && u.dg)) { p.dgp = null; p.dgcd = g.turn + 10; }
    return;
  }
  const cen = { x: Math.round(inside.reduce((a, u) => a + u.x, 0) / inside.length), y: Math.round(inside.reduce((a, u) => a + u.y, 0) / inside.length) };
  let tg = null; for (const c of ok) { const dist = cheb(c, cen); if (!tg || dist < tg.dist) tg = { x: c.x, y: c.y, dist }; }
  if (!tg) for (const q of treas) { const dist = cheb(q, cen); if (!tg || dist < tg.dist) tg = { x: q.x, y: q.y, dist }; }
  const order = { tanque: 0, frontal: 1, arquero: 2, medico: 3 };
  for (const u of inside.slice().sort((a, b) => (order[a.role] || 1) - (order[b.role] || 1))) {
    if (!g.units.includes(u)) continue;
    botStrike(g, p, u);
    if (g.units.includes(u) && u.at >= eff(g, u).attacks && tg) headTo(g, u, tg.x, tg.y);
  }
}
function botTournGo(g, p, units, pb, done) {
  const t = g.tourn; if (!t || !p.bot || g.cfg.mode === 'uno') return;
  if (!p._tn || p._tn.t0 !== t.start) p._tn = { t0: t.start, on: rng(g) < pb.tn && units.length >= 2, said: false };
  if (!p._tn.on) return;
  const left = t.end - g.turn, cand = units.filter(u => !done.has(u.id) && !isAux(u) && !u.bs && !u.dg && cheb(u, t) <= left * 3 + 1).sort((a, b) => b.lv - a.lv).slice(0, 2);
  for (const u of cand) { done.add(u.id); if (cheb(u, t) > S.TOURN.radius) botUnit(g, p, u, { x: t.x, y: t.y }, true); }
  if (cand.length && !p._tn.said) { p._tn.said = true; botReact(g, 'tn_go', p, {}, 0.6); }
}
function botSurplus(c, cost, doIt) { // ¿puede la ciudad pagar el valor de «cost» solo con excedentes (por encima de una reserva)? Si doIt, los gasta
  const need = tradeValue(cost), res = { hueso: 4, cuero: 4, hierro: 4, acero: 3 }, take = {}; let got = 0;
  for (const k of ['hueso', 'cuero', 'hierro', 'acero']) { const free = Math.max(0, (c.st.m[k] || 0) - res[k]), val = tradeValue({ [k]: 1 }); const n = Math.min(free, Math.ceil((need - got) / val)); if (n > 0) { take[k] = n; got += n * val; } if (got >= need) break; }
  if (got < need) return false;
  if (doIt) spend(c.st.m, take);
  return true;
}
function botMerchGo(g, p, units, pb, done) {
  if (!g.merch || !g.merch.length || !p.bot || g.cfg.mode === 'uno' || rng(g) > pb.mc) return;
  const cen = p._cen; if (!cen) return;
  for (const m of g.merch) {
    if (cheb(cen, m) > 22) continue;
    const afford = u => m.offers.map((o, i) => ({ o, i })).filter(x => !x.o.sold && (x.o.k !== 'map' || pb.mc > 0.7) && canAfford(u.inv.m, x.o.cost));
    const cand = units.filter(u => !done.has(u.id) && !isAux(u) && !u.bs && !u.dg && afford(u).length && cheb(u, m) <= (m.until - g.turn) * 3).sort((a, b) => cheb(a, m) - cheb(b, m))[0];
    let who = cand;
    if (!who && pb.mc >= 0.5) { // sin dinero encima: una unidad junto a una ciudad propia coge del almacén lo que cuesta una oferta
      for (const c of g.cities) { if (c.owner !== p.id || cheb(c, m) > 22) continue;
        const u = units.find(x => !done.has(x.id) && !isAux(x) && !x.bs && !x.dg && cheb(x, c) <= 1); if (!u) continue;
        const of = m.offers.filter(o => !o.sold && o.k !== 'map' && botSurplus(c, o.cost, false)).sort((a, b) => (a.k === 'item' ? -1 : 1) - (b.k === 'item' ? -1 : 1))[0];
        const pay = of ? Object.values(of.cost).reduce((a, b) => a + b, 0) : 0;
        if (of && invW(u) + pay <= capOf(u) - 2 && botSurplus(c, of.cost, true)) { addMats(u, of.cost); touch(g); who = u; break; } }
    }
    if (!who) continue;
    const cand2 = who; done.add(cand2.id);
    if (cheb(cand2, m) <= 1) {
      let bought = 0;
      for (const x of afford(cand2).sort((a, b) => (a.o.k === 'item' ? -1 : 0) - (b.o.k === 'item' ? -1 : 0))) { if (bought >= 2) break; const r = doMerch(g, p, { id: m.id, u: cand2.id, i: x.i }); if (typeof r !== 'string') bought++; }
      if (bought) botReact(g, 'merch_buy', p, {}, 0.6);
    } else botUnit(g, p, cand2, { x: m.x, y: m.y }, true);
    return;
  }
}
function botSiege(g, p) { // los bots reparan sus murallas; los agresivos construyen arietes/catapultas y rompen las murallas enemigas cercanas
  for (const c of g.cities.filter(x => x.owner === p.id)) {
    if (c.b && c.b.muralla && wallHp(c) < wallMax(c) && c.rep !== g.turn) doRepair(g, p, c);
    if (p.aggr && c.b && c.b.asedio && g.turn >= 8 && !c.sg) {
      const have = g.units.filter(u => u.sg && u.sg.c === c.id).length;
      if (have < (c.b.asedio >= 2 ? 2 : 1)) doSiegeUnit(g, p, c, c.b.asedio >= 2 && have === 1 ? 'cata' : 'ram');
    }
  }
  const foes = g.cities.filter(c => c.owner !== null && c.owner !== p.id && hostileTo(g, p.id, c.owner) && c.b && c.b.muralla && wallHp(c) > 0);
  for (const u of g.units.filter(x => x.o === p.id && x.sg && !x.acted)) {
    const t = foes.filter(c => cheb(c, u) <= 25).sort((a, b) => cheb(a, u) - cheb(b, u))[0]; if (!t) continue;
    const r = doSiegeWall(g, u, t.id);
    if (typeof r === 'string' && u.mp > 0) { // aún lejos: avanza hacia la ciudad
      const rr = S.reach(envFor(g, u), u.x, u.y, u.mp); let best = null;
      for (const [k, v] of rr) { if (!v.end) continue; const x = k % g.map.w, y = (k - x) / g.map.w, d = cheb({ x, y }, t); if (d >= 2 && (!best || d < best.d)) best = { x, y, d }; }
      if (best && best.d < cheb(u, t)) doMove(g, u, best.x, best.y);
    }
  }
}
function botTurn(g, p) {
  if (p.ruler) return rulerTurn(g, p);
  if (isCit(g)) return citBot(g, p);
  let units = g.units.filter(u => u.o === p.id);
  units.forEach((u, i) => {
    if (u.sm || u.cart || u.bld || u.sg || u.gr || u.col) { u.role = 'frontal'; return; }
    if (u.bs) { u.role = (S.CREATURES[u.bs].rng || 1) > 1 ? 'arquero' : u.bs === 'troll' || u.bs === 'orco' || u.bs === 'golem' ? 'tanque' : 'frontal'; while (u.pts > 0) { const tab = botPickSkill(u); if (!tab) break; applySkill(u, wpick(g, tab)); } return; }
    if (!u.role) {
      u.role = ROLES[i % ROLES.length];
      u.pref = u.role === 'arquero' ? pick(g, ['arco', 'arcolargo', 'ballesta', 'bumeran']) : u.role === 'medico' ? 'daga' : u.role === 'tanque' ? pick(g, ['espada', 'hacha']) : pick(g, ['espada', 'espada', 'hacha', 'katana', 'hachabatalla', 'lanza', 'estoque', 'maza', 'guadana']);
    }
    if (!u.cls && u.lv >= S.CLASS_LV && g.cfg.mode !== 'civ') {
      u.cls = ({ frontal: pick(g, ['duelista', 'duelista', 'asesino', 'invocador', 'nigromante', 'berserker', 'monje']), arquero: pick(g, ['cazador', 'cazador', 'mago', 'elementalista']), tanque: pick(g, ['guardian', 'paladin']), medico: pick(g, ['sanador', 'sanador', 'nigromante', 'bardo', 'alquimista']) })[u.role] || 'duelista';
      if (g.cfg.mode === 'uno' && u.cls === 'invocador') u.cls = 'duelista';
      if (u.cls === 'mago' || u.cls === 'elementalista') u.pref = pick(g, ['baston', 'varita', 'orbe']); else if (u.cls === 'nigromante') u.pref = 'calavera'; else if (u.cls === 'sanador') u.pref = pick(g, ['baculosan', 'varita']); else if (u.cls === 'invocador') u.pref = 'silbato';
    }
    if (u.cls && !u.sub && u.lv >= S.SUB_LV) u.sub = pick(g, Object.keys(S.CLASSES[u.cls].sub));
    if (u.col) return;
    while (u.pts > 0) {
      const tab = botPickSkill(u); if (!tab) break;
      applySkill(u, wpick(g, botCfg(g, p).lv.flat ? tab.map(t => [t[0], 1]) : tab));
    }
  });
  botManage(g, p);
  units = g.units.filter(u => u.o === p.id);
  units.forEach((u, i) => { if (!u.role) { u.role = ROLES[i % ROLES.length]; u.pref = u.role === 'arquero' ? 'arco' : u.role === 'medico' ? 'daga' : 'espada'; } });
  botDecay(g, p);
  if (isLab(g)) { botLab(g, p, units.filter(u => !isAux(u) && u.dg && g.units.includes(u))); return; }
  const outside = units.filter(u => !u.dg), inside = units.filter(u => u.dg);
  const target = botTarget(g, p, outside);
  p._cen = null;
  if (outside.length) { let cx = 0, cy = 0; for (const u of outside) { cx += u.x; cy += u.y; } p._cen = { x: Math.round(cx / outside.length), y: Math.round(cy / outside.length) }; }
  const order = { tanque: 0, frontal: 1, arquero: 2, medico: 3 };
  outside.sort((a, b) => order[a.role] - order[b.role]);
  const done = new Set();
  if (p.dgp && p.dgp.in && !inside.length && p.dgp._t !== g.turn) { p.dgp = null; p.dgcd = g.turn + 10; }
  if (p.bot && !inside.length) { const bc = botCfg(g, p); botDgPlan(g, p, outside, bc.pb, bc.lv, done); botTournGo(g, p, outside, bc.pb, done); botMerchGo(g, p, outside, bc.pb, done); }
  else if (p.bot) { const bc = botCfg(g, p); botTournGo(g, p, outside, bc.pb, done); botMerchGo(g, p, outside, bc.pb, done); }
  for (const u of outside) if (u.bld && g.units.includes(u) && (p.bot || (g.cfg.mode === 'civ' && (p.auto || u.auto)))) { if (g.cfg.mode === 'civ') civBotBuilder(g, p, u); else if (p.bot) botBuilder(g, p, u); }
  if (g.cfg.mode === 'civ') for (const u of outside) if (u.col && g.units.includes(u)) civBotSettler(g, p, u);
  if (p.bot && siegeOn(g)) botSiege(g, p);
  if (p.bot) botBreed(g, p, outside, done);
  for (const u of outside) if (!u.cart && !u.bld && !u.sg && !u.gr && !u.col && !done.has(u.id) && g.units.includes(u)) botUnit(g, p, u, target);
  if (inside.length) botDgInside(g, p, inside.filter(u => g.units.includes(u)));
}

/* ---------- modo Civilización (v1.90) ---------- */
const civOf = p => p.civ || (p.civ = { t: {}, cur: null, rp: 0, era: 0, fx: civCalc({}), cl: {}, cp: 0, cg: 0, fe: 0, fgn: 0, rl: null, food: S.CIV.food.start });
function civCalc(t, cl, nat, wn, rl) { // efectos acumulados de las tecnologías investigadas y de los niveles de cultura
  const f = { wp: 1, ar: 0, hp: 0, inc: 0, sci: 0, dm: 0, mv: 0, scp: 0, cul: 0, bc: 0, rc: 0, tr: 0, rg: 0, al: 0, py: 0, units: ['garrote'], bld: [] };
  for (const id in t) { const T = S.CIV.techs[id]; if (!T) continue; const x = T.fx;
    if (x.wp) f.wp = Math.max(f.wp, x.wp); if (x.ar) f.ar = Math.max(f.ar, x.ar);
    f.hp += x.hp || 0; f.inc += x.inc || 0; f.sci += x.sci || 0;
    for (const k of (x.units || [])) if (!f.units.includes(k)) f.units.push(k);
    for (const k of (x.bld || [])) if (!f.bld.includes(k)) f.bld.push(k); }
  { const N = nat && S.natOf(nat); if (N) for (const k in N.fx) f[k] += N.fx[k]; }
  if (rl && rl.id && S.REL[rl.id]) { const D = S.REL[rl.id]; for (const k in D.lv) f[k] += D.lv[k][Math.min(6, rl.lv || 1) - 1]; }
  for (const id of (wn || [])) { const Wn = S.wonderOf(id); if (Wn) for (const k in Wn.fx) f[k] += Wn.fx[k]; }
  for (const id in (cl || {})) { const D = S.CIV.cult.list[id], n = cl[id]; if (!D || !n) continue; for (const k in D.lv) f[k] += D.lv[k][Math.min(6, n) - 1]; }
  return f;
}
const CIV_DEF = { wp: 1, ar: 0, hp: 0, inc: 0, sci: 0, dm: 0, mv: 0, scp: 0, cul: 0, bc: 0, rc: 0, tr: 0, rg: 0, al: 0, py: 0, units: ['garrote'], bld: [] };
const civFxOf = (g, pid) => { const p = g.players[pid]; return (p && p.civ && p.civ.fx) || CIV_DEF; };
function civEq(g, u) { // equipo «virtual» solo para dibujar: arma y armadura según la investigación
  const f = civFxOf(g, u.o), eq = {}, T = S.CIV.units[u.ck]; if (T) eq.arma = { k: T.k, t: f.wp };
  if (f.ar >= 1) eq.pechera = { k: 'pechera', t: f.ar }; if (f.ar >= 2) { eq.casco = { k: 'casco', t: f.ar - 1 }; eq.botas = { k: 'botas', t: f.ar - 1 }; }
  return eq;
}
function civWeapon(g, u) { if (g.cfg.mode !== 'civ' || u.col || !u.ck) return null; const T = S.CIV.units[u.ck]; return T ? { k: T.k, t: civFxOf(g, u.o).wp } : null; }
const UQ0 = {};
const civRank = u => Math.min(16, Math.floor(u.lv / S.CIV.rank.every));
const civPending = u => Math.max(0, u.lv - S.CIV.rank.pick.from - (u.pk ? (u.pk.dm || 0) + (u.pk.hp || 0) + (u.pk.mv || 0) : 0));
function civPickRank(g, u, k) { // del nivel 97 al 99: más daño, más vida o más movimiento
  const R = S.CIV.rank.pick; if (!R[k] || !['dm', 'hp', 'mv'].includes(k)) return 'Mejora desconocida';
  if (civPending(u) <= 0) return u.lv <= R.from ? `Hasta el nivel ${R.from + 1} no hay mejoras que elegir` : 'Ya elegiste todas las mejoras disponibles';
  u.pk = u.pk || { dm: 0, hp: 0, mv: 0 }; if (k === 'mv' && (u.pk.mv || 0) >= R.mvMax) return 'El movimiento solo se puede mejorar ' + R.mvMax + ' veces';
  u.pk[k] = (u.pk[k] || 0) + 1; return null;
}
const civUq = (g, u) => { // bonos propios de la unidad en Civilización: su unidad única y el ascenso a élite (sustituye a las clases)
  if (g.cfg.mode !== 'civ') return UQ0;
  const N = u.un && S.natOf(u.un), m = (N && N.uu && N.uu.m) || null, R = S.CIV.rank, rk = civRank(u), pk = u.pk || null;
  if (!rk && !pk) return m || UQ0;
  const o = Object.assign({}, m || {}); o.dm = (o.dm || 0) + rk * R.dm + (pk ? (pk.dm || 0) * R.pick.dm : 0); o.hp = (o.hp || 0) + rk * R.hp + (pk ? (pk.hp || 0) * R.pick.hp : 0); o.mv = (o.mv || 0) + (pk ? (pk.mv || 0) * R.pick.mv : 0); return o;
};
const civDef = (g, u) => g.cfg.mode === 'civ' && !u.col ? (S.CIV.armor[civFxOf(g, u.o).ar] || 0) + (civUq(g, u).def || 0) : 0;
function civEra(p) { const c = civOf(p); let e = 0; while (e < 3 && Object.keys(c.t).filter(id => S.CIV.techs[id].era === e).length >= S.CIV.need) e++; return e; }
function civAvail(p) { const c = civOf(p), e = civEra(p); return Object.keys(S.CIV.techs).filter(id => S.CIV.techs[id].era <= e && !c.t[id]); }
function civSci(g, p) { const f = civFxOf(g, p.id); let n = 0; for (const c of g.cities) if (c.owner === p.id && !((c.sg || 0) >= 1 && siegeOn(g))) n += S.CIV.sciCity + f.sci + (c.cap ? S.CIV.sciCap : 0) + ((c.pop || 1) - 1) * S.CIV.food.popSci + 1.5 * ((c.b && c.b.biblioteca) || 0) + 2 * nwIn(c); return n * (1 + (f.scp || 0)); }
function civResearch(g, p, id) {
  const c = civOf(p), T = S.CIV.techs[id];
  if (!T) return 'Tecnología desconocida';
  if (c.t[id]) return 'Ya la has investigado';
  if (!civAvail(p).includes(id)) return 'Todavía no has llegado a esa era';
  c.cur = id; return null;
}
function civCultura(g, p, k) { // gastar puntos de cultura en desbloquear o subir una cultura
  const D = S.CIV.cult.list[k]; if (!D) return 'Cultura desconocida';
  const c = civOf(p); c.cl = c.cl || {}; const lv = c.cl[k] || 0;
  if (lv >= 6) return 'Ya está al nivel máximo';
  const cost = S.CIV.cult.cost[lv]; if ((c.cp || 0) < cost) return `Faltan puntos de cultura: ${Math.ceil(c.cp || 0)}/${cost}`;
  c.cp -= cost; c.cl[k] = lv + 1; c.fx = civCalc(c.t, c.cl, c.nat, c.wn, c.rl); touch(g);
  ev(g, `${D.e} Cultura ${D.n}: nivel ${lv + 1}${lv ? '' : ' (¡desbloqueada!)'}.`, p.bot ? [] : [p.id], 'city');
  return null;
}
const CULT_PRI = { mil: ['marcial', 'fortaleza', 'reclutadora', 'nomada', 'sanadora', 'agraria', 'expansionista'], eco: ['sabia', 'agraria', 'artistica', 'prospectora', 'constructora', 'diplomatica', 'expansionista'], bal: ['agraria', 'marcial', 'sabia', 'expansionista', 'fortaleza', 'constructora', 'artistica'] };
function civBotCultura(g, p) { // el bot reparte sus puntos entre las culturas de su estilo: sube la más barata de las tres primeras que no estén al máximo
  const c = civOf(p), pb = botCfg(g, p).pb; c.cl = c.cl || {};
  let pri = (CULT_PRI[pb.rs] || CULT_PRI.bal).slice(); if ((pb.ex || 1) > 1.2) pri.unshift('expansionista'); if (pb.ali > 0.7) pri.unshift('diplomatica');
  for (let n = 0; n < 3; n++) {
    const opts = pri.filter(k => (c.cl[k] || 0) < 6).slice(0, 3).sort((a, b) => (c.cl[a] || 0) - (c.cl[b] || 0)); if (!opts.length) return;
    if (civCultura(g, p, opts[0]) !== null) return;
  }
}
function civTitle(g, u) { // en Civilización las unidades no tienen nombre propio: se llaman por su arma y su armadura, con un número por tipo
  const key = u.col ? 'col' : u.bld ? 'bld' : u.ck; if (!key) return u.name;
  if (!u.nm) { const c = civOf(g.players[u.o]); c.un = c.un || {}; u.nm = c.un[key] = (c.un[key] || 0) + 1; }
  if (u.col) return 'Colono #' + u.nm; if (u.bld) return 'Constructor #' + u.nm;
  const T = S.CIV.units[u.ck]; if (!T) return u.name;
  const UN = u.un && S.natOf(u.un) && S.natOf(u.un).uu;
  const f = civFxOf(g, u.o); return (UN ? UN.n : T.n) + ' · ' + S.CIV.wpName[f.wp] + (f.ar > 0 ? ' · ' + S.CIV.arName[f.ar] : '') + ' #' + u.nm + (civRank(u) ? ' · ' + S.CIV.rank.names[civRank(u) - 1] : '');
}
function civRename(g, pid) { for (const u of g.units) if (u.o === pid && !u.bs && (pid === undefined || u.o === pid)) { const n = civTitle(g, u); if (n !== u.name) { u.name = n; } } }
function civDisc(g, pid, cost) { const d = Math.min(0.6, civFxOf(g, pid).bc || 0), o = {}; for (const k in cost) o[k] = Math.max(1, Math.ceil(cost[k] * (1 - d))); return o; }
function civBuild(g, p, u) { // el constructor mejora el punto de interés sobre el que está, o traza una carretera en su casilla (siempre en tu territorio)
  if (!u || !u.bld || u.o !== p.id) return 'Solo un constructor puede hacer eso';
  if (u.bt === g.turn) return 'Ya construiste algo este turno';
  const w = g.map.w, k = u.y * w + u.x, tr = civTerr(g);
  if (tr.own[k] !== p.id) return 'Solo se construye dentro de tu territorio (hazlo crecer con cultura o funda una ciudad cerca)';
  const c = g.cities.find(x => x.id === tr.cid[k]); if (!c) return 'Aquí no llega ninguna de tus ciudades';
  const q = (g.pois || []).find(x => x.x === u.x && x.y === u.y);
  if (q) {
    const R = S.CIV.res[q.r]; if (q.imp) return 'Esto ya está mejorado';
    const ic = civDisc(g, p.id, R.cost || S.CIV.impCost);
    if (!canAfford(c.st.m, ic)) return 'Faltan materiales en ' + c.name + ': ' + fmtMats(ic);
    spend(c.st.m, ic); q.imp = 1; u.bt = g.turn; u.mp = 0; touch(g);
    ev(g, `${R.e} Levantas: ${R.imp}. ${R.need && !civOf(p).t[R.need] ? 'Empezará a producir cuando investigues ' + R.needTxt + '.' : 'Ya produce.'}`, [p.id], 'city');
    return null;
  }
  const ix = idx(g);
  if (!'gfhd'.includes(terrAt(g, u.x, u.y)) || ix.T.has(k)) return 'Aquí no se puede trazar una carretera';
  g.rd = g.rd || {}; if (g.rd[k]) return 'Aquí ya hay una carretera';
  const rcst = civDisc(g, p.id, S.CIV.roadCost);
  if (!canAfford(c.st.m, rcst)) return 'Faltan materiales en ' + c.name + ': ' + fmtMats(rcst);
  spend(c.st.m, rcst); g.rd[k] = 1; u.bt = g.turn; touch(g);
  return null;
}
function civNextWork(g, p, u) { // trabajo siguiente del constructor automático: 1) mejorar puntos de interés (maravillas primero) 2) carreteras entre ciudades
  const w = g.map.w, tr = civTerr(g), ix = idx(g), me = g.cities.filter(c => c.owner === p.id);
  const aff = (k, cost) => { const c = g.cities.find(x => x.id === tr.cid[k]); return c && canAfford(c.st.m, civDisc(g, p.id, cost)); };
  const pois = (g.pois || []).filter(q => !q.imp && q.o === p.id && aff(q.y * w + q.x, S.CIV.res[q.r].cost || S.CIV.impCost));
  pois.sort((a, b) => ((S.CIV.res[b.r].wd ? 1 : 0) - (S.CIV.res[a.r].wd ? 1 : 0)) || cheb(a, u) - cheb(b, u));
  if (pois[0]) return { x: pois[0].x, y: pois[0].y };
  g.rd = g.rd || {}; const ok = k => tr.own[k] === p.id && 'gfhd'.includes(g.map.t.charAt(k)) && !ix.T.has(k); let best = null;
  for (const a of me) {
    const others = me.filter(c => c !== a).sort((m, n) => cheb(m, a) - cheb(n, a)), b = others[0]; if (!b) continue;
    const prev = new Map([[a.y * w + a.x, -1]]), q = [a.y * w + a.x]; let hit = false;
    for (let i = 0; i < q.length && !hit; i++) { const k = q[i], x = k % w, y = (k - x) / w;
      for (let dy = -1; dy <= 1 && !hit; dy++) for (let dx = -1; dx <= 1; dx++) { const nx = x + dx, ny = y + dy; if ((!dx && !dy) || !inB(g, nx, ny)) continue; const nk = ny * w + nx; if (prev.has(nk)) continue;
        if (nx === b.x && ny === b.y) { prev.set(nk, k); hit = true; break; } if (!ok(nk) || ix.C.has(nk)) continue; prev.set(nk, k); q.push(nk); } }
    if (!hit) continue;
    for (let k = prev.get(b.y * w + b.x); k !== -1 && k !== undefined; k = prev.get(k)) { if (k === a.y * w + a.x || ix.C.has(k) || g.rd[k]) continue; if (!aff(k, S.CIV.roadCost)) continue; const x = k % w, y = (k - x) / w, d = cheb({ x, y }, u); if (!best || d < best.d) best = { x, y, d }; }
  }
  return best;
}
function civAutoBuilder(g, p, u) { // botón «automático» del constructor: primero construye, después traza carreteras entre tus ciudades
  if (u.bt === g.turn) return;
  const t = civNextWork(g, p, u); if (!t) return;
  if (u.x !== t.x || u.y !== t.y) { if (u.mp > 0) headTo(g, u, t.x, t.y); }
  if (u.x === t.x && u.y === t.y) civBuild(g, p, u);
}
const civBotBuilder = civAutoBuilder;
function civBotDiplo(g) { // los bots de Civilización proponen alianzas y declaran guerras según su personalidad
  const n = id => g.units.filter(u => u.o === id && !isAux(u)).length;
  for (const p of g.players) {
    if (!p.bot || !p.alive || g.turn < 8) continue;
    const pb = botCfg(g, p).pb, os = g.players.filter(o => o.alive && o.id !== p.id);
    if (!os.length) continue;
    const cand = os.filter(o => pactOf(g, p.id, o.id) === 'paz' && g.brk[pkey(p.id, o.id)] === undefined);
    const atWar = os.some(o => !pactOf(g, p.id, o.id) || g.brk[pkey(p.id, o.id)] !== undefined);
    if (!cand.length) continue;
    const mine = n(p.id);
    // guerra: más probable cuanto menos pacífico; ataca a un vecino (no aliado) más débil
    if (!atWar && rng(g) < Math.max(0, 0.85 - pb.paz) * 0.035 && mine >= 6) {
      const near = o => { let d = 99; for (const a of g.cities) if (a.owner === p.id) for (const b of g.cities) if (b.owner === o.id) d = Math.min(d, cheb(a, b)); return d; };
      const tg = cand.filter(o => pactOf(g, p.id, o.id) === 'paz' && n(o.id) < mine * 0.9).sort((a, b) => near(a) - near(b))[0];
      if (tg && near(tg) <= 40) { doDip(g, p, { d: 'break', to: tg.id }); continue; }
    }
    // alianzas: los pacíficos las buscan
    if (rng(g) < pb.ali * 0.045) {
      const al = cand.filter(o => !g.props.some(x => x.from === p.id && x.to === o.id)); const t = al[(rng(g) * al.length) | 0];
      if (t && g.props.filter(x => x.from === p.id).length < 2) doDip(g, p, { d: 'offer', to: t.id, k: 'alianza' });
    }
  }
}
/* ---------- territorio y recursos (v1.91) ---------- */
function civRad(c, g) { const T = S.CIV.terr; let r = T.base + ((g && c.owner !== null && civFxOf(g, c.owner).tr) || 0); for (let i = 1; i < T.th.length; i++) if ((c.cul || 0) >= T.th[i]) r = T.base + i; return r; }
function civNextCul(c) { const T = S.CIV.terr; for (let i = 1; i < T.th.length; i++) if ((c.cul || 0) < T.th[i]) return T.th[i]; return 0; }
function civTerr(g) { // dueño de cada casilla (la ciudad más cercana dentro de su radio; a igual distancia, la de más cultura)
  const key = g.turn + ':' + g.cities.length + ':' + g.cities.map(c => c.owner + '.' + civRad(c, g)).join(',');
  if (g._trk === key && g._tr) return g._tr;
  const w = g.map.w, h = g.map.h, own = new Int16Array(w * h).fill(-1), cid = new Int32Array(w * h).fill(-1), dist = new Int8Array(w * h).fill(99), cul = new Float32Array(w * h);
  for (const c of g.cities) {
    if (c.owner === null || !g.players[c.owner]) continue;
    const r = civRad(c, g);
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      const x = c.x + dx, y = c.y + dy; if (x < 0 || y < 0 || x >= w || y >= h) continue;
      const k = y * w + x, d = Math.max(Math.abs(dx), Math.abs(dy)) <= 1 ? -1 : Math.max(Math.abs(dx), Math.abs(dy));
      if (d < dist[k] || (d === dist[k] && (c.cul || 0) > cul[k])) { dist[k] = d; own[k] = c.owner; cid[k] = c.id; cul[k] = c.cul || 0; }
    }
  }
  g._trk = key; g._tr = { own, cid }; return g._tr;
}
function civPlacePois(g) { // puntos de interés: cada capital tiene cerca cuero y hueso y un tercero; el resto, repartidos al azar
  g.pois = []; const w = g.map.w, h = g.map.h0 || g.map.h, R = S.CIV.res, keys = Object.keys(R), occ = new Set(g.units.map(u => u.y * w + u.x));
  const okAt = (x, y) => x >= 1 && y >= 1 && x < w - 1 && y < h - 1 && 'gfh'.includes(terrAt(g, x, y)) && !occ.has(y * w + x) && !g.cities.some(c => cheb(c, { x, y }) < 3) && !g.pois.some(q => cheb(q, { x, y }) < 3);
  const put = (k, x, y) => { if (!okAt(x, y)) return false; g.pois.push({ id: g.nid++, x, y, r: k, o: null }); return true; };
  const near = (c, k, a, b) => { for (let t = 0; t < 80; t++) { const d = ri(g, a, b), x = c.x + ri(g, -d, d), y = c.y + ri(g, -d, d); if (cheb(c, { x, y }) >= a && put(k, x, y)) return true; } return false; };
  for (const c of g.cities) if (c.cap) { near(c, 'cuero', 4, 6); near(c, 'hueso', 4, 6); near(c, keys[ri(g, 2, 3)], 6, 9); }
  { const ids = Object.keys(S.WONDERS); for (let i = ids.length - 1; i > 0; i--) { const j = ri(g, 0, i); [ids[i], ids[j]] = [ids[j], ids[i]]; }
    const nW = Math.min(ids.length, Math.max(3, Math.ceil(g.players.length / 3)));
    for (let i = 0; i < nW; i++) for (let t = 0; t < 200; t++) { const x = ri(g, 1, w - 2), y = ri(g, 1, h - 2); if (g.pois.some(q => S.CIV.res[q.r].wd && cheb(q, { x, y }) < 8)) continue; if (put('w_' + ids[i], x, y)) break; } }
  const want = Math.max(8, Math.round(w * h / 230)), bag = []; for (const k of keys) for (let i = 0; i < R[k].w; i++) bag.push(k);
  for (let t = 0; t < want * 20 && g.pois.length < want; t++) put(bag[ri(g, 0, bag.length - 1)], ri(g, 1, w - 2), ri(g, 1, h - 2));
}
function civCultureTick(g) { // cultura (técnicos + población cercana) → territorio → extracción
  const T = S.CIV.terr, byO = {}, poolG = {};
  for (const u of g.units) if (!isAux(u)) (byO[u.o] = byO[u.o] || []).push(u);
  for (const c of g.cities) {
    if (c.owner === null || !g.players[c.owner] || !g.players[c.owner].alive) continue;
    const p = g.players[c.owner], techs = Object.keys(civOf(p).t).length;
    let near = 0; for (const u of byO[c.owner] || []) if (cheb(u, c) <= T.popR) near++;
    const before = civRad(c, g), gain = (1 + techs * T.tech + Math.min(T.popCap, near) * T.pop + ((c.pop || 1) - 1) * S.CIV.food.popCul + 1.5 * ((c.b && c.b.templo) || 0) + 4 * nwIn(c)) * (1 + (civFxOf(g, p.id).cul || 0));
    c.cul = (c.cul || 0) + gain; poolG[p.id] = (poolG[p.id] || 0) + gain;
    if (civRad(c, g) > before && !p.bot) ev(g, `🌍 El territorio de ${c.name} se ensancha (radio ${civRad(c, g)}).`, [p.id], 'city');
  }
  for (const p of g.players) { // puntos de cultura para gastar en las culturas (+ bono de la cultura Diplomática por aliado)
    if (!p.alive) continue; const c = civOf(p), f = civFxOf(g, p.id);
    const allies = f.al ? Math.min(5, g.players.filter(o => o.alive && o.id !== p.id && pactOf(g, p.id, o.id) === 'alianza').length) : 0;
    c.cg = (poolG[p.id] || 0) + allies * (f.al || 0) * (1 + (f.cul || 0)); c.cp = (c.cp || 0) + c.cg;
  }
  const tr = civTerr(g), w = g.map.w;
  for (const q of g.pois || []) {
    const k = q.y * w + q.x, o = tr.own[k] >= 0 ? tr.own[k] : null, R = S.CIV.res[q.r];
    if (o !== q.o) {
      const old = q.o; q.o = o;
      if (o !== null && !g.players[o].bot) { const need = R.need && !civOf(g.players[o]).t[R.need]; ev(g, `${R.e} Tu territorio alcanza: ${R.n}.${need ? ' Para aprovecharla necesitas investigar ' + R.needTxt + '.' : ''}${q.imp ? ' ' + R.d + '.' : ' Envía un constructor para levantar: ' + R.imp + '.'}`, [o], 'city'); }
      if (old !== null && g.players[old] && !g.players[old].bot) ev(g, `${R.e} Pierdes el control de: ${R.n}.`, [old], 'city');
    }
    if (o === null) continue;
    const p = g.players[o]; if (!q.imp || !p.alive || (R.need && !civOf(p).t[R.need])) continue;
    const f = (1 + civFxOf(g, o).inc) * (1 + (civFxOf(g, o).py || 0));
    if (R.m === 'comida') civOf(p).food = (civOf(p).food || 0) + R.y * f;
    else if (R.m) { const c = g.cities.find(x => x.id === tr.cid[k]); if (c && c.st) c.st.m[R.m] = (c.st.m[R.m] || 0) + Math.round(R.y * f); }
    else if (R.sci) civOf(p).rp = (civOf(p).rp || 0) + Math.round(R.sci * f);
  }
  for (const p of g.players) { // maravillas: bonos mientras las cubra tu territorio
    const c = civOf(p), own = (g.pois || []).filter(q => q.o === p.id && q.imp && S.CIV.res[q.r].wd).map(q => S.CIV.res[q.r].wd).concat(Object.keys(S.NWONDERS).filter(id => g.cities.some(x => x.owner === p.id && x.b && x.b[id]))).sort();
    if (JSON.stringify(own) !== JSON.stringify(c.wn || [])) { const old = c.wn || []; c.wn = own; c.fx = civCalc(c.t, c.cl, c.nat, own, c.rl); touch(g);
      for (const id of own) if (!old.includes(id)) ev(g, `${S.wonderOf(id).e} ${p.name} tiene la maravilla${S.NWONDERS[id] ? ' nacional' : ''}: ${S.wonderOf(id).n} (${S.wonderOf(id).txt}).`, null, 'sys');
      for (const id of old) if (!own.includes(id)) ev(g, `${S.wonderOf(id).e} ${p.name} pierde la maravilla: ${S.wonderOf(id).n}.`, null, 'sys'); }
  }
}
function civHealerStep(g, p, u, e) { // sanador de bot: huye de las amenazas, se queda con el grupo y se acerca al aliado más herido para curarlo
  if (botFlee(g, p, u, e)) return;
  const fs = g.units.filter(x => x.o === u.o && x !== u && !x.col && !x.bld && x.ck !== 'sanador'); if (!fs.length) return;
  const hurt = fs.filter(x => x.hp < eff(g, x).maxHp * 0.85).sort((a, b) => cheb(a, u) - cheb(b, u))[0];
  let cx = 0, cy = 0; for (const x of fs) { cx += x.x; cy += x.y; }
  const tgt = hurt || { x: Math.round(cx / fs.length), y: Math.round(cy / fs.length) };
  if (cheb(u, tgt) > (hurt ? Math.max(1, e.range - 1) : 2)) headTo(g, u, tgt.x, tgt.y);
  if (g.units.includes(u)) autoHeal(g, u);
}
function civHealAura(g) {
  for (const x of g.units) { const rg = civFxOf(g, x.o).rg; if (!rg) continue; const mh = eff(g, x).maxHp; if (x.hp < mh) x.hp = Math.min(mh, x.hp + Math.max(1, Math.round(mh * rg))); } // cultura Sanadora
  for (const c of g.cities) { // hospital: cura a las unidades dentro de la ciudad
    const L = c.b && c.b.hospital; if (!L || c.owner === null) continue;
    for (const x of g.units) { if (x.o !== c.owner || cheb(x, c) > 1) continue; const mh = eff(g, x).maxHp; if (x.hp < mh) { x.hp = Math.min(mh, x.hp + Math.round(mh * 0.15 * L)); vfx(g, x.x, x.y, 'regen'); } }
  } // el sanador cura un poco a los aliados que tiene al lado cada turno, sin gastar su ataque
  for (const u of g.units) {
    if (u.ck !== 'sanador') continue;
    const e = eff(g, u), amt = Math.round(2 + 0.2 * (e.heal || 0));
    for (const x of g.units) {
      if (x === u || cheb(x, u) > 1 || !allyOf(g, u, x)) continue;
      const mh = eff(g, x).maxHp; if (x.hp >= mh) continue;
      x.hp = Math.min(mh, x.hp + amt); vfx(g, x.x, x.y, 'regen');
    }
  }
}
function civFoodTick(g) { // comida: cada casilla de tu territorio da comida o huesos; las unidades comen; la ciudad crece con la comida
  const F = S.CIV.food, tr = civTerr(g), w = g.map.w, byC = new Map();
  for (const c of g.cities) if (c.owner !== null && g.players[c.owner] && g.players[c.owner].alive) byC.set(c.id, { fd: F.city + (c.cap ? F.cap : 0), c });
  for (let k = 0; k < tr.cid.length; k++) { const id = tr.cid[k]; if (id < 0) continue; const r = byC.get(id); if (!r) continue; const Y = F.tile[g.map.t.charAt(k)]; if (!Y) continue; if (Y.comida) r.fd += Y.comida; if (Y.hueso) { const c = r.c; c.pa = c.pa || {}; c.pa.hueso = (c.pa.hueso || 0) + Y.hueso * (1 + civFxOf(g, c.owner).inc); } }
  for (const p of g.players) {
    if (!p.alive) continue; const cv = civOf(p), mine = g.cities.filter(c => c.owner === p.id);
    let gain = 0; for (const c of mine) { const r = byC.get(c.id); if (!r) continue; c.fy = r.fd * (1 + 0.25 * ((c.b && c.b.granero) || 0)) * (1 + civFxOf(g, p.id).inc); gain += c.fy; c.pop = c.pop || 1;
      if (c.pa && c.pa.hueso >= 1) { const n = Math.floor(c.pa.hueso); c.pa.hueso -= n; c.st.m.hueso = (c.st.m.hueso || 0) + n; } }
    const units = g.units.filter(u => u.o === p.id && !isAux(u)).length, up = units * F.up;
    if (cv.food === undefined) cv.food = F.start; cv.fg = gain - up; cv.fu = up; cv.food = (cv.food || 0) + gain - up; cv.hun = 0;
    if (cv.food < 0) { cv.food = 0; cv.hun = 1; for (const u of g.units) if (u.o === p.id && !isAux(u)) { const mh = eff(g, u).maxHp; u.hp = Math.max(1, u.hp - Math.ceil(mh * F.hunger)); }
      if (!p.bot) ev(g, '🍖 ¡Hambre! Tus unidades pasan hambre y pierden vida: amplía tu territorio, mejora valles y manadas o reduce tu ejército.', [p.id], 'city'); }
    const cand = mine.filter(c => (c.pop || 1) < F.maxPop + 3 * ((c.b && c.b.acueducto) || 0)).sort((a, b) => (a.pop || 1) - (b.pop || 1))[0];
    if (cand) { const cost = Math.ceil((F.grow[0] + F.grow[1] * (cand.pop || 1)) * (1 - 0.2 * ((cand.b && cand.b.acueducto) || 0)));
      if (cv.food >= cost + F.reserve) { cv.food -= cost; cand.pop = (cand.pop || 1) + 1; touch(g); if (!p.bot) ev(g, `👨‍👩‍👧 ${cand.name} crece: ${cand.pop} habitantes (más cultura, ciencia y producción).`, [p.id], 'city'); } }
  }
}
function civBotRanks(g, p) { // los bots y los jugadores automáticos eligen sus mejoras de rango según el papel de la unidad
  for (const u of g.units) { if (u.o !== p.id || isAux(u)) continue; let n = 8; while (n-- > 0 && civPending(u) > 0) { const e = eff(g, u), pk = u.pk || {}; const k = (pk.mv || 0) < S.CIV.rank.pick.mvMax && e.range > 1 && (pk.mv || 0) <= (pk.dm || 0) ? 'mv' : e.heal || (u.sk.defensa || 0) > (u.sk.dano || 0) + 1 ? 'hp' : 'dm'; if (civPickRank(g, u, k)) break; } }
}
function civFaithTick(g) { // fe: cada ciudad, templo, santuario, ruinas sagradas y catedral dan fe por turno
  const F = S.CIV.rel.faith;
  for (const p of g.players) { if (!p.alive) continue; const c = civOf(p); let gain = 0;
    for (const x of g.cities) if (x.owner === p.id) { const b = x.b || {}; gain += F.city + (x.cap ? F.cap : 0) + F.templo * (b.templo || 0) + S.CIV.rel.faith.santuario * (b.santuario || 0) + ((x.pop || 1) - 1) * F.pop + (b.catedral ? F.catedral : 0); }
    for (const q of g.pois || []) if (q.o === p.id && q.imp && q.r === 'ruinas') gain += F.ruinas;
    c.fgn = gain; c.fe = (c.fe || 0) + gain; }
}
function civFe(g, p, k) { // fundar una religión (primera vez) o subirla de nivel
  const D = S.REL[k]; if (!D) return 'Religión desconocida';
  const c = civOf(p); g.rel = g.rel || {};
  if (c.rl && c.rl.id !== k) return `Ya sigues ${S.REL[c.rl.id].n}: solo puedes tener una religión`;
  if (!c.rl && g.rel[k] !== undefined && g.rel[k] !== p.id) return `${D.n} ya fue fundada por ${g.players[g.rel[k]].name}`;
  const lv = c.rl ? c.rl.lv : 0; if (lv >= 6) return 'Tu religión ya está al nivel máximo';
  const cost = S.CIV.rel.cost[lv]; if ((c.fe || 0) < cost) return `Falta fe: ${Math.ceil(c.fe || 0)}/${cost}`;
  c.fe -= cost; c.rl = { id: k, lv: lv + 1 }; g.rel[k] = p.id; c.fx = civCalc(c.t, c.cl, c.nat, c.wn, c.rl); touch(g);
  if (!lv) ev(g, `${D.e} ${p.name} funda ${D.n}.`, null, 'sys'); else ev(g, `${D.e} ${D.n}: nivel ${lv + 1}.`, p.bot ? [] : [p.id], 'city');
  return null;
}
function civBotFe(g, p) {
  const c = civOf(p); g.rel = g.rel || {};
  if (!c.rl) { const free = Object.keys(S.REL).filter(k => g.rel[k] === undefined); if (!free.length || c.fe < S.CIV.rel.cost[0]) return; const pb = botCfg(g, p).pb, want = pb.rs === 'mil' ? ['sol', 'tormenta', 'muerte', 'ancestros', 'forja'] : pb.rs === 'eco' ? ['tierra', 'sabiduria', 'fuego', 'mar', 'luna'] : ['paz', 'caza', 'luna', 'sol', 'tierra']; const k = want.find(x => free.includes(x)) || free[Math.floor(rng(g) * free.length)]; civFe(g, p, k); return; }
  for (let n = 0; n < 2; n++) if (civFe(g, p, c.rl.id)) break;
}
function civTick(g) {
  civBotDiplo(g); civCultureTick(g); civFoodTick(g); civFaithTick(g); civHealAura(g);
  for (const p of g.players) civRename(g, p.id);
  for (const p of g.players) {
    if (!p.alive) continue;
    const c = civOf(p);
    c.rp = (c.rp || 0) + civSci(g, p);
    if (p.bot || p.auto) { civBotCultura(g, p); civBotRanks(g, p); civBotFe(g, p); }
    if (!c.cur && (p.bot || p.auto)) c.cur = civPickTech(civAvail(p), p.bot ? botCfg(g, p).pb.rs : 'bal');
    while (c.cur && c.rp >= S.CIV.techs[c.cur].cost) {
      const T = S.CIV.techs[c.cur]; c.rp -= T.cost; c.t[c.cur] = 1; c.cur = null; c.fx = civCalc(c.t, c.cl, c.nat, c.wn, c.rl);
      ev(g, `🔬 ${p.name} ha investigado ${T.e} ${T.n}.`, p.bot ? [] : [p.id], 'city');
      for (const u of g.units) if (u.o === p.id) { const e = eff(g, u); u.hp = Math.min(e.maxHp, u.hp + (T.fx.hp ? Math.round(e.maxHp * T.fx.hp / (1 + c.fx.hp)) : 0)); }
      if (p.bot || p.auto) c.cur = civPickTech(civAvail(p), p.bot ? botCfg(g, p).pb.rs : 'bal');
    }
    const e = civEra(p);
    if (e > (c.era || 0)) { c.era = e; ev(g, `${S.CIV.eras[e].e} ¡${p.name} entra en la ${S.CIV.eras[e].n}!`, null, 'sys'); }
  }
}
function civAssignNations(g) { g.rel = {}; // cada humano conserva la civilización que eligió; los bots reciben las que quedan libres (y se llaman como ellas)
  const N = S.NATIONS, used = new Set(g.players.filter(p => !p.bot && p.nat && S.natOf(p.nat)).map(p => p.nat));
  for (const p of g.players) if (!p.bot && (!p.nat || !S.natOf(p.nat) || g.players.some(q => q !== p && !q.bot && q.nat === p.nat && q.id < p.id))) p.nat = null;
  const free = () => N.filter(x => !g.players.some(q => q.nat === x.id));
  for (const p of g.players.filter(q => !q.bot && !q.nat)) { const f = free(); p.nat = f[Math.floor(rng(g) * f.length)].id; }
  for (const p of g.players.filter(q => q.bot)) { const f = free(); if (!f.length) { p.nat = null; continue; } const x = f[Math.floor(rng(g) * f.length)]; p.nat = x.id; p.name = x.e + ' ' + x.n; }
}
function civSetNation(g, pid, id) { // en la sala: elegir con qué civilización juegas (cada una solo la puede tener un humano; '' = al azar)
  if (g.status !== 'lobby' || g.cfg.mode !== 'civ') return 'Solo en la sala del modo Civilización';
  const p = g.players[pid]; if (!p || p.bot) return 'Jugador no válido';
  if (!id) { p.nat = null; return null; }
  if (!S.natOf(id)) return 'Civilización desconocida';
  if (g.players.some(q => q !== p && !q.bot && q.nat === id)) return 'Esa civilización ya la eligió otro jugador';
  p.nat = id; return null;
}
function civSetup(g) {
  Object.assign(g.cfg, { events: 'calma', dn: 'no', breed: 'apagado', hero: 'no', siege: 'no', maxTurns: 0, startLevel: 1, startArmor: 'ninguna', victory: 'ultimo' });
  civAssignNations(g);
  for (const p of g.players) { p.civ = null; const c = civOf(p); c.nat = p.nat || null; c.fx = civCalc({}, {}, c.nat); }
  g.civAl = 0; g.dungeons = []; // sin mazmorras
  for (const p of g.players) { // cada civilización empieza con un constructor (no cuenta para el límite de unidades)
    const c = g.cities.find(x => x.owner === p.id && x.cap) || g.cities.find(x => x.owner === p.id), sp = c && civSpot(g, c); if (!sp) continue;
    const u = newUnit(g, p.id, sp.x, sp.y); u.bld = { c: c.id }; u.name = 'Constructor ' + u.id; u.pts = 0; u.hp = S.BUILDER.hp; u.mp = 0; u.at = 0;
  }
  civPlacePois(g); for (const p of g.players) civRename(g, p.id);
  for (const a of g.players) for (const b of g.players) if (a.id < b.id) g.dip[pkey(a.id, b.id)] = 'paz'; // todos empiezan en paz: para atacar hay que declarar la guerra
  ev(g, '🗿 ¡Civilización! Empiezas en la Edad de Piedra con 4 unidades y un constructor: investiga (botón 🔬), funda ciudades con colonos y todos empiezan en paz (para atacar declara la guerra desde 🌍) y se gana por diplomacia (todos aliados 5 turnos) o por dominación total. Máximo 100 unidades; sin monstruos, equipo ni crías.', null, 'sys');
}
function civCost(g, pid, kind, city) {
  const base = kind === 'colono' ? S.CIV.settler.cost : kind === 'constructor' ? S.CIV.builder.cost : (S.CIV.units[kind] || S.CIV.units.garrote).cost;
  const n = g.units.filter(u => u.o === pid && !isAux(u)).length, f = 1 + S.CIV.rcost * n, L = (city && city.b && city.b.cuartel) || 0;
  const o = {}; for (const k in base) o[k] = Math.max(1, Math.ceil(base[k] * f * (1 - 0.2 * L) * (1 - Math.min(0.5, civFxOf(g, pid).rc || 0)))); return o;
}
const nwIn = c => c.b ? Object.keys(S.NWONDERS).filter(id => c.b[id]).length : 0;
function civFood(g, pid, kind) { // comida que cuesta reclutar (sale de la reserva del imperio)
  const F = S.CIV.food, base = kind === 'colono' ? F.colono : kind === 'constructor' ? F.constructor : F.rec;
  const n = g.units.filter(u => u.o === pid && !isAux(u)).length;
  return Math.max(1, Math.ceil(base * (1 + S.CIV.rcost * n) * (1 - Math.min(0.5, civFxOf(g, pid).rc || 0))));
}
function civSpot(g, c) {
  const w = g.map.w, ix = idx(g);
  for (let r = 1; r <= 2; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    const x = c.x + dx, y = c.y + dy;
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== r || !inB(g, x, y)) continue;
    const k = y * w + x;
    if (!'gfhd'.includes(terrAt(g, x, y)) || ix.U.has(k) || ix.C.has(k) || ix.T.has(k)) continue;
    return { x, y };
  }
  return null;
}
function civPick(g, p, c) { // unidad por defecto (bots y clic rápido): la mejor que puede pagar, alternando cuerpo a cuerpo y distancia
  const f = civFxOf(g, p.id), mine = g.units.filter(u => u.o === p.id && u.ck);
  let best = null, bs = -1;
  for (const k of f.units) {
    const T = S.CIV.units[k]; if (!canAfford(c.st.m, civCost(g, p.id, k, c)) || (civOf(p).food || 0) < civFood(g, p.id, k)) continue;
    const kk = K[T.k]; if (kk.heal) continue; const ranged = kk.range > 1, nr = mine.filter(u => (K[S.CIV.units[u.ck].k].range > 1)).length, want = nr * 3 < mine.length ? 1 : 0;
    const sc = kk.base * (kk.pierce ? 1.1 : 1) * (kk.multi || (kk.quick ? 1.6 : 1)) + (ranged ? want * 4 : (1 - want) * 2) + rng(g) * 2;
    if (sc > bs) { bs = sc; best = k; }
  }
  return best;
}
function civRecruit(g, p, c, kind) {
  const f = civFxOf(g, p.id);
  if (!kind) kind = civPick(g, p, c) || 'garrote';
  if (kind !== 'colono' && kind !== 'constructor' && !f.units.includes(kind)) return 'Aún no has investigado esa unidad';
  const n = g.units.filter(u => u.o === p.id && !u.bld).length; // los constructores no cuentan
  if (n >= S.CIV.maxUnits) return `Máximo ${S.CIV.maxUnits} unidades`;
  if (kind === 'colono') {
    if (g.units.filter(u => u.o === p.id && u.col).length >= S.CIV.maxSettlers) return `Máximo ${S.CIV.maxSettlers} colonos a la vez`;
    if (g.cities.filter(x => x.owner === p.id).length >= S.CIV.maxCities) return `Máximo ${S.CIV.maxCities} ciudades`;
  }
  if (kind === 'constructor' && !civOf(p).t[S.CIV.builder.need]) return 'Investiga primero ' + S.CIV.builder.needTxt;
  if (kind === 'constructor' && g.units.filter(u => u.o === p.id && u.bld).length >= S.CIV.builder.max) return `Máximo ${S.CIV.builder.max} constructores a la vez`;
  const cost = civCost(g, p.id, kind, c);
  if (!canAfford(c.st.m, cost)) return 'Faltan materiales en el almacén: ' + fmtMats(cost);
  const fd = civFood(g, p.id, kind); if ((civOf(p).food || 0) < fd) return `Falta comida 🍖 ${Math.floor(civOf(p).food || 0)}/${fd}: amplía tu territorio o mejora valles y manadas`;
  const spot = civSpot(g, c); if (!spot) return 'No hay espacio libre alrededor de la ciudad';
  spend(c.st.m, cost); civOf(p).food -= fd;
  const u = newUnit(g, p.id, spot.x, spot.y);
  if (kind === 'colono') { u.col = 1; u.name = 'Colono ' + u.id; u.hp = S.CIV.settler.hp; }
  else if (kind === 'constructor') { u.bld = { c: c.id }; u.name = 'Constructor ' + u.id; u.pts = 0; u.hp = S.BUILDER.hp; }
  else { u.ck = kind; { const N = S.natOf(p.nat); if (N && N.uu && N.uu.base === kind) u.un = N.id; } if (c.b && c.b.cuartel >= 2) { u.lv = 2; u.pts = 2; } u.hp = eff(g, u).maxHp; }
  u.mp = 0; u.at = 0; u.name = civTitle(g, u);
  return null;
}
function civSiteOk(g, x, y, self) { // ¿se puede fundar una ciudad aquí?
  if (!inB(g, x, y) || !'gfh'.includes(terrAt(g, x, y))) return false;
  for (const c of g.cities) if (cheb(c, { x, y }) < S.CIV.minDist) return false;
  const ix = idx(g), k = y * g.map.w + x;
  if (ix.C.has(k)) return false; const o = ix.U.get ? ix.U.get(k) : null; void o; void self;
  return true;
}
function civFound(g, p, u) {
  if (!u.col) return 'Solo los colonos fundan ciudades';
  if (g.cities.filter(x => x.owner === p.id).length >= S.CIV.maxCities) return `Máximo ${S.CIV.maxCities} ciudades`;
  if (!'gfh'.includes(terrAt(g, u.x, u.y))) return 'Aquí no se puede fundar una ciudad';
  for (const c of g.cities) if (cheb(c, u) < S.CIV.minDist) return `Demasiado cerca de otra ciudad (mínimo ${S.CIV.minDist} casillas)`;
  const used = new Set(g.cities.map(c => c.name));
  let name = CITY_NAMES.find(n => !used.has(n)); if (!name) { let i = g.cities.filter(c => c.owner === p.id).length + 1; do { name = 'Aldea de ' + p.name + ' ' + i++; } while (used.has(name)); }
  g.units.splice(g.units.indexOf(u), 1);
  g.cities.push({ id: g.nid++, x: u.x, y: u.y, owner: p.id, name, cap: false, st: { m: { cuero: 4, hueso: 3 }, it: [] }, crafts: 0, b: {} });
  touch(g); ev(g, `🏛️ ${p.name} funda ${name}.`, null, 'city');
  return null;
}
function civBotSettler(g, p, u) {
  if (u.mp <= 0) return;
  if (civFound(g, p, u) === null) return;
  const mine = g.cities.filter(c => c.owner === p.id); if (!mine.length) return;
  if (!u.ft || !civSiteOk(g, u.ft.x, u.ft.y)) {
    let best = null;
    for (let dy = -10; dy <= 10; dy++) for (let dx = -10; dx <= 10; dx++) {
      const x = u.x + dx, y = u.y + dy; if (!civSiteOk(g, x, y)) continue;
      const dh = Math.min(...mine.map(c => cheb(c, { x, y }))); if (dh > 9) continue;
      let sc = Math.max(Math.abs(dx), Math.abs(dy)) + dh * 0.5; for (const q of g.pois || []) if (cheb(q, { x, y }) <= 3 && q.o !== p.id) sc -= 3; if (!best || sc < best.sc) best = { x, y, sc };
    }
    u.ft = best;
  }
  if (u.ft) headTo(g, u, u.ft.x, u.ft.y);
}
function civPickTech(a, rs) { // investigación del bot según su personalidad
  if (!a.length) return null; if (!rs || rs === 'bal') return a.includes(S.CIV.builder.need) && a.length > 3 ? S.CIV.builder.need : a[0];
  const sc = id => { const T = S.CIV.techs[id], x = T.fx; return (id === S.CIV.builder.need ? 2.5 : 0) + (id === 'medicina' ? 1.5 : 0) + (rs === 'mil' ? (x.wp ? 3 : 0) + (x.ar ? 3 : 0) + (x.units ? 2 : 0) + (x.bld ? 1 : 0) : (x.sci ? 3 : 0) + (x.inc ? 3 : 0) + (x.hp ? 1 : 0)) - T.cost / 1000; };
  return a.slice().sort((x, y) => sc(y) - sc(x))[0];
}
function civBotManage(g, p) {
  const c0 = civOf(p), pbx = botCfg(g, p).pb; if (!c0.cur) c0.cur = civPickTech(civAvail(p), pbx.rs);
  const mine = g.cities.filter(c => c.owner === p.id), n = g.units.filter(u => u.o === p.id && !isAux(u)).length;
  const sets = g.units.filter(u => u.o === p.id && u.col).length, bc = botCfg(g, p);
  const cap = Math.min(S.CIV.maxUnits, Math.round((bc.lv.recruit + 4 * mine.length + Math.floor(g.turn / 10)) * (pbx.ar || 1)));
  const wantCities = Math.min(S.CIV.maxCities, Math.round((2 + Math.floor(g.turn / 20)) * (pbx.ex || 1)));
  const f = civFxOf(g, p.id);
  for (const c of mine) {
    if (g.turn >= 6) for (const k of ['granero', 'cuartel', 'templo', 'santuario', 'biblioteca', 'herreria', 'cazadero', 'mina', 'acueducto', 'hospital', 'muralla', 'atalaya'].concat(Object.keys(S.NWONDERS))) {
      if (!f.bld.includes(k)) continue; const lv = (c.b && c.b[k]) || 0; if (lv >= S.bMax(k)) continue;
      const cost = S.BUILDINGS[k].cost[lv];
      if (canAfford(c.st.m, Object.assign({}, cost, { hierro: (cost.hierro || 0) + 4 }))) { doBuild(g, p, c, k); break; }
    }
    if (g.turn >= 5 && civOf(p).t[S.CIV.builder.need] && g.units.filter(u => u.o === p.id && u.bld).length < Math.min(2, S.CIV.builder.max) && (g.pois || []).some(q => q.o === p.id && !q.imp) && civRecruit(g, p, c, 'constructor') === null) continue;
    if (civOf(p).t.medicina && n >= 6) { const hl = g.units.filter(u => u.o === p.id && u.ck === 'sanador').length; if (hl < Math.min(3, Math.floor(n / 6)) && civRecruit(g, p, c, 'sanador') === null) continue; } // un sanador por cada 6 unidades (máx. 3)
    if (n >= 4 && !sets && mine.length < wantCities && civRecruit(g, p, c, 'colono') === null) continue;
    if (n < cap && g.turn >= 2) doRecruit(g, p, c);
  }
}
function civEnd(g) {
  if (g.status === 'over') return true;
  const al = g.players.filter(p => p.alive), hum = al.filter(p => !p.bot);
  const win = (list, text) => { g.status = 'over'; g.winners = list.length > 1 ? list.map(p => p.id) : null; g.winner = list.slice().sort((a, b) => score(g, b) - score(g, a))[0].id; ev(g, '🏁 ' + text, null, 'sys');
    const set = new Set(list.map(p => p.id)); let said = 0; for (const b of g.players.filter(x => x.bot && x.alive)) if (said < 2) { botTalk(g, b, set.has(b.id) ? 'win' : 'lose', {}, true); said++; } return true; };
  if (!al.length) { g.status = 'over'; g.winner = g.players.slice().sort((a, b) => score(g, b) - score(g, a))[0].id; ev(g, '🏁 Fin de la partida: nadie sobrevive.', null, 'sys'); return true; }
  if (al.length === 1) return win(al, `¡Dominación total! ${al[0].name} es la única civilización que queda en pie.`);
  if (!hum.length && !g.cfg.sim) { g.status = 'over'; g.winner = al[0].id; ev(g, '🏁 Fin de la partida: no quedan jugadores humanos.', null, 'sys'); return true; }
  const allied = al.every(a => al.every(b => a === b || pactOf(g, a.id, b.id) === 'alianza'));
  if (allied) {
    g.civAl = (g.civAl || 0) + 1;
    if (g.civAl >= S.CIV.hold) return win(al, `¡Victoria diplomática! Todas las civilizaciones vivas se mantuvieron aliadas ${S.CIV.hold} turnos: ${al.map(p => p.name).join(', ')}.`);
    ev(g, `🕊️ Todas las civilizaciones están aliadas: ${g.civAl}/${S.CIV.hold} turnos para la victoria diplomática.`, null, 'sys');
  } else if (g.civAl) { g.civAl = 0; ev(g, '⚔️ La alianza total se ha roto: la cuenta de la victoria diplomática vuelve a empezar.', null, 'sys'); }
  return false;
}
function civInfo(g, pid) {
  const p = g.players[pid]; if (g.cfg.mode !== 'civ' || !p || g.status === 'lobby') return null;
  const c = civOf(p), f = c.fx || CIV_DEF, cur = c.cur, sci = civSci(g, p);
  return { fe: Math.floor(c.fe || 0), fgn: Math.round((c.fgn || 0) * 10) / 10, rl: c.rl || null, rt: g.rel || {}, wn: c.wn || [], food: Math.floor(c.food === undefined ? S.CIV.food.start : c.food), fg: Math.round((c.fg || 0) * 10) / 10, fu: Math.round((c.fu || 0) * 10) / 10, hun: c.hun ? 1 : 0, nat: c.nat || null, era: civEra(p), t: Object.keys(c.t), avail: civAvail(p), cur, rp: Math.floor(c.rp || 0), cost: cur ? S.CIV.techs[cur].cost : 0, sci, units: f.units, bld: f.bld, wp: f.wp, ar: f.ar, hp: f.hp, inc: f.inc, cp: Math.floor(c.cp || 0), cg: Math.round((c.cg || 0) * 10) / 10, cl: c.cl || {}, fxs: { dm: f.dm, mv: f.mv, scp: f.scp, cul: f.cul, bc: f.bc, rc: f.rc, tr: f.tr, rg: f.rg, al: f.al, py: f.py }, al: g.civAl || 0, hold: S.CIV.hold,
    others: g.players.filter(o => o.id !== pid && o.alive).map(o => ({ id: o.id, era: civEra(o), n: Object.keys(civOf(o).t).length })) };
}

/* ---------- instantánea para un jugador ---------- */
function heroInfo(g, p) {
  if (g.cfg.hero === 'no' || g.status === 'lobby') return null;
  const u = p.hero ? g.units.find(x => x.id === p.hero) : null;
  if (u) return { n: u.name, emb: u.hero, lv: u.lv, w: 0 };
  const r = (g.rv || []).find(x => x.o === p.id && x.emb);
  return r ? { n: r.name, emb: r.emb, lv: Math.max(1, r.lv - S.HERO.loss), w: Math.max(1, r.due - g.turn) } : null;
}
function pairInfo(g, u) {
  const need = BREED_NEED[g.cfg.breed]; if (!need) return null;
  for (const k in (g.pairs || {})) { const [a, b] = k.split('-').map(Number); if (a === u.id || b === u.id) { const o = g.units.find(x => x.id === (a === u.id ? b : a)); return o ? { w: o.name, n: g.pairs[k], need } : null; } }
  return { cd: Math.max(0, (u.bc || 0) - g.turn), need, gd: g.cfg.gender !== 'no' ? 1 : 0 };
}
function summary(g) { // resumen de fin de partida: clasificación y premios
  const rows = g.players.map(p => {
    const us = g.units.filter(u => u.o === p.id && !isAux(u)), best = us.slice().sort((a, b) => b.lv - a.lv)[0];
    return { id: p.id, name: p.name, color: p.color, team: p.team === undefined ? null : p.team, bot: !!p.bot, score: score(g, p), kills: p.stats.kills, boss: p.stats.boss, pk: p.stats.pk,
      cities: g.cities.filter(c => c.owner === p.id).length, units: us.length, best: best ? { name: best.name, lv: best.lv, cls: best.cls || null, bs: best.bs || null } : null };
  }).sort((a, b) => b.score - a.score);
  const top = (f, min) => { const r = rows.slice().sort((a, b) => f(b) - f(a))[0]; return r && f(r) >= (min || 1) ? r : null; };
  const aw = [], add = (e, t, r, txt) => { if (r) aw.push({ e, t, id: r.id, name: r.name, txt }); };
  add('⚔️', 'Más criaturas derrotadas', top(r => r.kills), r => `${r.kills} criaturas`);
  add('🐉', 'Cazador de jefes', top(r => r.boss), r => `${r.boss} ${r.boss === 1 ? 'jefe' : 'jefes'}`);
  add('🏰', 'Más ciudades', top(r => r.cities), r => `${r.cities} ciudades`);
  add('🗡️', 'Más victorias contra jugadores', top(r => r.pk), r => `${r.pk} unidades rivales`);
  add('⭐', 'Mejor unidad', top(r => (r.best ? r.best.lv : 0), 2), r => `${r.best.name} (nivel ${r.best.lv})`);
  for (const a of aw) a.txt = a.txt(rows.find(r => r.id === a.id));
  return { turns: g.turn, mode: g.cfg.mode || 'normal', rows, awards: aw, kills: rows.reduce((a, r) => a + r.kills, 0), story: g.story ? { fin: !!g.story.fin, ch: g.story.ch + 1 } : null, wave: g.wave ? { fin: !!g.wave.fin, n: g.wave.n } : null };
}
function snapshot(g, pid, now, packed) {
  const base = {
    code: g.code, status: g.status, rk: g.ranked ? { mode: g.ranked.mode, startAt: g.ranked.startAt } : undefined, perks: (g.status === 'playing' && g.players[pid] && !g.players[pid].bot && g.players[pid].acc) ? perkInfo(g, g.players[pid]) : undefined, turn: g.turn, endsAt: g.endsAt, now: now || Date.now(), hostId: g.hostId, you: pid, cfg: g.cfg, dn: (g.cfg.dn !== 'no' && g.cfg.mode !== 'laberinto' && g.status === 'playing') ? (nightOn(g) ? { n: 1, left: S.nightLeft(g.turn) } : { n: 0, left: S.dayLeft(g.turn) }) : null, story: storyInfo(g), wv: waveInfo(g), ct: citInfo(g, pid), lab: labInfo(g), col: colInfo(g, pid), cv: civInfo(g, pid), king: g.king === undefined ? null : g.king, winner: g.winner, winners: g.winners || null,
    players: g.players.map(p => ({ id: p.id, name: p.name, nat: p.nat || null, color: p.color, team: p.team === undefined ? null : p.team, bot: p.bot, pers: p.bot ? (p.pers || 'equilibrado') : undefined, auto: !!p.auto, alive: p.alive, ready: p.ready,
      score: g.status === 'lobby' ? 0 : score(g, p), units: g.units.filter(u => u.o === p.id && !isAux(u)).length, cities: g.cities.filter(c => c.owner === p.id).length,
      ti: p.cos && p.cos.ti || undefined, fr: p.cos && p.cos.fr || undefined, kills: p.stats.kills, boss: p.stats.boss, pk: p.stats.pk, hero: heroInfo(g, p), gt: (guildOf(g, p.id) || {}).tag, pr: protLeft(g, p.id) || undefined })),
  };
  if (g.cfg.mode === 'mundo' && g.status === 'playing') {
    const gd = guildOf(g, pid), wb = g.creatures.find(c => c.wb);
    base.prot = protLeft(g, pid);
    base.mis = misInfo(g, pid);
    if (g.provs) { base.prov = g.provs.map(P => { const c = g.cities.find(x => x.id === P.seat), gd = P.gv !== null ? guildOf(g, P.gv) : null; return { i: P.i, n: P.n, s: P.s, seat: P.seat, sx: c ? c.x : 0, sy: c ? c.y : 0, sn: c ? c.name : '', gv: P.gv, em: gd && gd.emp ? gd.emp : undefined, nc: provCities(g, P).length }; }); }
    base.gd = gd ? { id: gd.id, n: gd.n, tag: gd.tag, emp: gd.emp, gov: govCount(g, gd), lead: gd.lead, m: gd.m.slice(), inv: gd.lead === pid ? gd.inv.slice() : [] } : null;
    base.ginv = (g.guilds || []).filter(x => x.inv.includes(pid)).map(x => ({ id: x.id, n: x.n, tag: x.tag, by: x.lead }));
    base.guilds = (g.guilds || []).map(x => ({ id: x.id, n: x.n, tag: x.tag, size: x.m.length, pts: x.m.reduce((a, id) => a + score(g, g.players[id]), 0) }));
    base.wb = wb ? { id: wb.id, t: wb.t, lv: wb.lv, hp: wb.hp, mhp: cstats(wb, g).mhp, x: wb.x, y: wb.y, left: Math.max(0, wb.wbEnd - g.turn) } : (g.wb ? { next: Math.max(0, g.wb.next - g.turn) } : null);
  }
  if (g.status === 'over') base.sum = summary(g);
  { const vi = victoryInfo(g); if (vi) base.vic = vi; }
  if (g.status === 'playing' && g.players[pid] && g.players[pid].ack === undefined) g.players[pid].ack = g.turn;
  if (g.status === 'lobby') return base;
  const w = g.map.w, h = g.map.h, me = g.players[pid];
  const vis = visFor(g, pid);
  if (me && me.ex) for (let i = 0; i < vis.length; i++) if (vis[i]) me.ex[i] = 1;
  const ex = me && me.ex ? me.ex : vis;
  let terr = '', vs = '';
  const tarr = new Array(w * h), varr = new Array(w * h);
  for (let i = 0; i < w * h; i++) { tarr[i] = ex[i] ? g.map.t.charAt(i) : '?'; varr[i] = vis[i] ? '1' : '0'; }
  terr = tarr.join(''); vs = varr.join('');
  if (packed) { terr = S.rleEnc(terr); vs = S.visEnc(vs); }
  const mine = [], others = [], cre = [];
  const civM = g.cfg.mode === 'civ';
  for (const u of g.units) {
    const ueq = civM && !u.col ? civEq(g, u) : u.eq;
    if (u.o === pid || (u.gr && isCit(g))) {
      const e = eff(g, u);
      mine.push({ id: u.id, o: u.o, name: u.name, x: u.x, y: u.y, dg: u.dg || 0, lv: u.lv, xp: u.xp, xpn: xpNeed(u.lv), hp: u.hp, pts: u.pts, sk: u.sk, eq: ueq, inv: u.inv, mp: u.mp, at: u.at,
        e: { maxHp: e.maxHp, def: e.def, dmg: e.dmg, range: e.range, min: e.min, mov: e.mov, attacks: e.attacks, pierce: e.pierce, aura: e.aura, ha: e.ha, fx: e.fx, heal: e.heal || 0 }, au: u.au || 0, cs: u.cs || undefined, ins: u.ins ? 1 : 0, sq: u.sq || 0, pz: u.pz ? 1 : 0, bn: u.bn || null, gen: u.gen || 0, cz: cityZone(g, u), bc: u.bc || 0, pr: pairInfo(g, u), sm: u.sm ? u.sm.k : null, bs: u.bs || null, hr: u.hero || null, gr: u.gr ? garMembers(u) : 0, gn: u.gr ? garNear(g, u) : 0, gx: u.gr ? garMix(g, u) : 0, gt: u.gr ? (u.gt || 'esp') : null, cart: u.cart ? 1 : 0, ck: u.ck || null, col: u.col ? 1 : 0, sg: u.sg ? { k: u.sg.k, c: u.sg.c } : null, bld: u.bld ? { c: u.bld.c, bt: u.bt === g.turn ? 1 : 0, au: u.auto ? 1 : 0 } : null, un: u.un || null, pk: u.pk || null, cap: capOf(u), sc: summonInfo(g, u), vp: u.vamp ? 1 : 0, pt: u.pt || 0, kl: u.kl || 0, hd: u.hd || null, fm: u.fm || null, rtr: u.rtr ? 1 : 0, sx: S.sexOf(u), cls: u.cls || null, sub: u.sub || null, ord: u.ord || null, nearCity: !!cityNear(g, u), nearCart: !!cartNear(g, u) });
    } else if (vis[u.y * w + u.x]) {
      const e = eff(g, u);
      others.push({ id: u.id, o: u.o, cs: u.cs || undefined, name: u.name, x: u.x, y: u.y, lv: u.lv, hp: u.hp, mhp: e.maxHp, w: e.kind, def: e.def, dmg: e.dmg, pz: u.pz ? 1 : 0, sm: u.sm ? u.sm.k : null, bs: u.bs || null, hr: u.hero || null, vp: u.vamp ? 1 : 0, ct: u.cart ? 1 : 0, bl: u.bld ? 1 : 0, sg: u.sg ? u.sg.k : null, ah: ueq && ueq.casco ? ueq.casco.t : 0, ac: ueq && ueq.pechera ? ueq.pechera.t : 0, ck: u.ck || null, pt: u.pt || 0, sx: u.sx || null, cls: u.cls || null, hd: u.hd || null, wk: ueq && ueq.arma ? ueq.arma.k : (u.ck && S.CIV.units[u.ck] ? S.CIV.units[u.ck].k : null), cl: u.col ? 1 : 0, wt: ueq && ueq.arma ? ueq.arma.t : 0, hm: ueq && ueq.hombreras ? ueq.hombreras.t : 0, bt: ueq && ueq.botas ? ueq.botas.t : 0, sh: ueq && ueq.escudo ? ueq.escudo.t : 0, gl: ueq && ueq.guantes ? ueq.guantes.t : 0 });
    }
  }
  for (const c of g.creatures) if (vis[c.y * w + c.x]) {
    const cs = cstats(c, g);
    cre.push({ id: c.id, t: c.t, x: c.x, y: c.y, lv: c.lv, hp: c.hp, mhp: cs.mhp, dmg: cs.dmg, def: Math.round(cs.def * 10) / 10, boss: !!S.CREATURES[c.t].boss, el: c.el || null, hd: c.tg ? 1 : 0, pz: c.pz ? 1 : 0, wb: c.wb ? 1 : 0 });
  }
  const pois = g.cfg.mode === 'civ' ? (g.pois || []).filter(q => ex[q.y * w + q.x]).map(q => { const R = S.CIV.res[q.r]; return { id: q.id, x: q.x, y: q.y, r: q.r, o: q.o, imp: q.imp ? 1 : 0, ok: q.o === pid && q.imp && (!R.need || !!(me && civOf(me).t[R.need])) ? 1 : 0 }; }) : undefined;
  const sites = g.sites.filter(q => vis[q.y * w + q.x] && !q.hid).map(q => ({ id: q.id, x: q.x, y: q.y, k: q.k, t: q.t || 0, used: q.used ? 1 : 0, nm: q.nm || undefined, mine: q.o === pid ? 1 : 0 }));
  const mineDg = new Set(g.units.filter(u => u.o === pid && u.dg).map(u => u.dg));
  const dungeons = (g.dungeons || []).filter(d => vis[d.y * w + d.x] || mineDg.has(d.id)).map(d => ({ id: d.id, x: d.x, y: d.y, tier: d.tier, name: dgName(d), rec: S.DUNGEON.tiers[d.tier - 1].rec, cleared: d.cleared ? 1 : 0, exit: d.exit, inside: g.units.filter(u => u.o === pid && u.dg === d.id).length, box: d.lab ? { x: d.ox, y: d.oy, w: S.LAB.w, h: S.LAB.h } : undefined, lab: d.lab ? { f: d.floor, down: d.down, boss: !!d.boss, final: !!d.final, open: !!(d.cleared || !d.boss) } : undefined }));
  const merch = (g.merch || []).filter(m => vis[m.y * w + m.x]).map(m => ({ id: m.id, x: m.x, y: m.y, name: m.name, left: Math.max(0, m.until - g.turn), offers: m.offers.map(o => ({ k: o.k, txt: offerText(o), cost: o.cost, sold: !!o.sold })) }));
  const wxs = wxNow(g) ? { k: g.wx.k, left: g.wx.left } : null, tourn = g.tourn ? { x: g.tourn.x, y: g.tourn.y, left: Math.max(0, g.tourn.end - g.turn) } : null;
  const dip = {};
  for (const o of g.players) if (o.id !== pid && pactOf(g, pid, o.id)) dip[o.id] = pactOf(g, pid, o.id);
  const props = g.props.filter(q => q.from === pid || q.to === pid);
  const trades = (g.trades || []).filter(q => q.from === pid || q.to === pid).map(q => ({ id: q.id, from: q.from, to: q.to, give: q.give, want: q.want, item: q.item ? { id: q.item.id, name: S.itemName(q.item) } : null, left: Math.max(0, TRADE_TTL - (g.turn - q.turn)), txt: tradeText(q) }));
  const brk = {};
  for (const k of Object.keys(g.brk)) { const [a, b] = k.split('-').map(Number); if (a === pid) brk[b] = g.brk[k]; else if (b === pid) brk[a] = g.brk[k]; }
  const cities = [];
  for (const c of g.cities) if (ex[c.y * w + c.x]) {
    const shared = !!(c.cit && isCit(g)), o = { id: c.id, x: c.x, y: c.y, name: c.name, o: shared ? pid : c.owner, cit: shared ? 1 : undefined, cap: c.cap, vela: c.vela ? 1 : undefined, dgf: c.dg || undefined, b: c.b || {}, cart: c.cart ? 1 : 0, ang: c.ang ? { x: c.ang.x, y: c.ang.y, n: c.ang.n } : undefined };
    if (c.owner === pid || shared) { o.st = c.st; o.crafts = c.crafts; o.cm = cityCrafts(c); o.built = c.built || 0; o.inc = (() => { const i = cityIncome(g, c), r = {}; for (const m in i) if (i[m] > 0.005) r[m] = Math.round(i[m] * 100) / 100; return r; })(); o.rc = c.vela ? {} : recruitCost(g, pid, c); if (g.cfg.mode === 'civ') { o.rck = {}; for (const k of civFxOf(g, pid).units.concat(['colono', 'constructor'])) o.rck[k] = civCost(g, pid, k, c); o.rfd = {}; for (const k in o.rck) o.rfd[k] = civFood(g, pid, k); o.pop = c.pop || 1; o.fy = Math.round((c.fy || 0) * 10) / 10; o.mp = S.CIV.food.maxPop + 3 * ((c.b && c.b.acueducto) || 0); } if (isKing(g, pid)) { o.rcb = {}; for (const k of Object.keys(S.KING.beasts)) o.rcb[k] = beastCost(g, c, k); } const ca = cartOf(g, c); o.cart = ca ? { id: ca.id, x: ca.x, y: ca.y } : null; const bu = builderOf(g, c); o.bu = bu ? { id: bu.id, x: bu.x, y: bu.y } : null; o.net = c.nl ? 1 : 0; o.st2 = stationNear(g, c) ? 1 : 0; }
    Object.assign(o, siegeInfo(g, c));
    if (g.cfg.mode === 'civ' && c.owner !== null) { o.rad = civRad(c, g); if (c.owner === pid) { o.cul = Math.floor(c.cul || 0); o.nx = civNextCul(c); } }
    cities.push(o);
  }
  const log = [];
  for (let i = g.events.length - 1; i >= 0 && log.length < 150; i--) {
    const e = g.events[i];
    if (!e.to || e.to.includes(pid)) log.push({ id: e.id, turn: e.turn, text: e.text, k: e.k });
  }
  base.vx = (g.vx || []).filter(q => vis[q.y * w + q.x] || vis[q.ty * w + q.tx]).slice(-20);
  const roads = []; if (g.rd) for (const k in g.rd) if (ex[k]) roads.push([+k, g.rd[k]]);
  base.hist = histInfo(g, pid);
  base.chron = (g.chron || []).slice(-150);
  return Object.assign(base, { roads, pn: (me && me.pn) || {}, graves: (g.graves || []).filter(x => x.o === pid).map(x => ({ id: x.id, name: x.name, lv: x.lv, cls: x.cls, cost: reviveCost(x) })), chat: chatFor(g, pid), recap: me ? recapFor(g, me) : null, w, h, h0: mapH0(g), terr, vis: vs, pk: packed ? 1 : undefined, mine, others, cre, cities, sites, dip, props, trades, brk, merch, pois, dungeons, wx: wxs, tourn, season: { i: S.seasonIdx(g.turn), left: S.SEASON_LEN - ((g.turn - 1) % S.SEASON_LEN) }, log, craftsMax: CRAFTS_PER_TURN, invCap: INV_CAP, maxUnits: maxUnitsOf(g) });
}

/* ---------- persistencia ---------- */
function serialize(g) {
  return JSON.stringify(g, (k, v) => {
    if (k && k[0] === '_') return undefined;
    if (v instanceof Uint8Array) return { __u8: Buffer.from(v).toString('base64') };
    return v;
  });
}
function deserialize(s) {
  const g = JSON.parse(s, (k, v) => (v && typeof v === 'object' && v.__u8 !== undefined) ? new Uint8Array(Buffer.from(v.__u8, 'base64')) : v);
  g.pairs = g.pairs || {}; g.rv = g.rv || [];
  g.chat = g.chat || []; g.cid = g.cid || g.chat.reduce((a, m) => Math.max(a, m.id), 0);
  if (g.cfg && g.cfg.breed === undefined) g.cfg.breed = 'apagado'; // partidas ya empezadas: sin cambios
  if (!g.hist) g.hist = []; if (!g.chron) g.chron = [];
  if (g.cfg && g.cfg.siege === undefined) g.cfg.siege = 'no'; // partidas ya empezadas: sin asedios
  if (g.cfg && g.cfg.hero === undefined) g.cfg.hero = 'no';
  if (g.cfg && g.cfg.botChat === undefined) g.cfg.botChat = 'no';
  g.rd = g.rd || {}; g.nets = g.nets || {};
  g.dip = g.dip || {}; if (g.map && g.map.dz && !g.provs) { try { provInit(g); } catch (e) { console.error("provInit", e.message); } } if (g.map && g.map.dz && !g.mis) g.mis = { offers: [], act: [] }; g.props = g.props || []; g.trades = g.trades || []; g.brk = g.brk || {}; g.sites = g.sites || []; if (g.cfg && g.cfg.mode === 'civ') g.pois = g.pois || []; g.graves = g.graves || [];
  if (g.cfg) g.cfg.botLevel = g.cfg.botLevel || 'normal';
  if (g.cfg) for (const k of Object.keys(S.WORLD_OPTS)) if (g.cfg[k] === undefined) g.cfg[k] = S.WORLD_OPTS[k].def;
  if (!g.ratio) g.ratio = g.map ? Math.max(0.5, (g.map.w * g.map.w) / Math.pow(Math.max(28, Math.min(52, 22 + g.players.length * 3)), 2)) : 1;
  for (const p of g.players || []) { p.pers = p.pers || 'equilibrado'; p.wr = p.wr || {}; }
  if (g.cities && g.map) relinkStores(g);
  return g;
}

module.exports = { ev, fameTick, capture, civFood, civFoodTick, civSetNation, civAssignNations, civCalc, civPick, trimPlayers, maxPlayers, civFxOf, civCost, civResearch, civFound, civAvail, civTick, civEra, civSci, civSiteOk, citEvent, dayNightTick,
  citPlan, aura, creaturesTurn, citSpawn, citLeft,
  rndLvTest: (g, t, x, y) => rndLv(g, t, x, y), createGame, addPlayer, addBot, joinWorld, removePlayer, startGame, cmd, advanceTurn, snapshot, serialize, deserialize,
  refreshUnits, newUnit, doMove, doAttack, score, COLORS, COLOR_NAMES, eff, cstats, visFor, idx, touch,
  collectSite, springTrap, citDefTick, colRun, colFight, colTeam, colTick, garSpawn, doGarrison, garAuto, garNear, garMembers, wlMax, wallTick, wallHit, citCity, defStat, botBreed, botFlee, citBotDefs, citBotHunt, gainXp, chat, chatFor, botMem, botNote, reviveCost, perkDo, perkPrice, perkInfo, PERK, holyCost, cityIncome, relinkStores, stationNear, builderOf, envFor, botMood, spawnCreature, spawnBoss, cstats, fillDungeon, dgName, gainXp, killUnit, killCreature, rareItem, addMats, capOf, invW, merchOffers, vampBite, markSeen, replaceableSlots, replaceBot, releasePlayer, pactOf,
};
