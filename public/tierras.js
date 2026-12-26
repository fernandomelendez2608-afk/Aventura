/* ADA_BUILD:3.17.0 */
/* Aventura de almas — Tierras Rotas (v3.17.0, supervivencia en v3.17.0, guaridas y misiones en v3.17.0): un mundo único, siempre abierto, con muerte permanente.
   Lógica pura (sin DOM) sobre el motor de combate del Coliseo: la corre el servidor (tierras-rooms.js) y las pruebas.
   Mundo de 2400×2400 px con un pueblo seguro en el centro y tres anillos cada vez más peligrosos.
   Si tu personaje muere, se borra: su equipo y su oro quedan en una tumba que cualquiera puede saquear. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./coliseo.js'), require('../shared.js')); else root.Tierras = factory(root.Coliseo, root.SH);
})(typeof self !== 'undefined' ? self : this, function (C, SH) {
  'use strict';
  const I = C._i, clamp = I.clamp;
  const WW = 2400, WH = 2400, CX = 1200, CY = 1200, TOWN_R = 280, R1 = 520, R2 = 900;
  const TOMB_TTL = 3600, BAG_TTL = 180, MAX_TOMBS = 80, MAX_BAGS = 120, ACTIVE_R = 300, VIEW_R = 380, BOSS_RESPAWN = 600;
  const ZONES = [{ id: 'pueblo', n: 'Pueblo de Ceniza', r: TOWN_R, col: '#6b5a3c', pvp: false }, { id: 'pradera', n: 'Pradera', r: R1, col: '#3f6b36', pvp: false },
    { id: 'bosque', n: 'Bosque Oscuro', r: R2, col: '#24452b', pvp: false }, { id: 'desolacion', n: 'Desolación (PvP)', r: 99999, col: '#5a4034', pvp: true }];
  const dist = (x, y) => Math.hypot(x - CX, y - CY);
  const zoneOf = (x, y) => { const d = dist(x, y); return ZONES.find(z => d < z.r) || ZONES[3]; };
  const inTown = (x, y) => dist(x, y) < TOWN_R;
  // ---- el pueblo amurallado: una cuadrícula de 24×24 casillas de 16 px (muralla, calles, plaza y 8 casas con interior)
  const TS = 16, TN = 24, TX0 = CX - TS * TN / 2, TY0 = CY - TS * TN / 2;
  const K = { PASTO: 0, ADOQ: 1, MURO: 2, CASA: 3, PUERTA: 4, VENTANA: 5, SUELO: 6, MUEBLE: 8, ARBOL: 9 }, SOLID = [0, 0, 1, 1, 0, 1, 0, 0, 1, 1];
  const HOUSES = [['iglesia', 'Iglesia', 1, 1, 0], ['casa', 'Casa', 6, 1, 0], ['herreria', 'Herrería', 13, 1, 0], ['casa', 'Casa', 18, 1, 0], ['posada', 'Posada', 1, 17, 1], ['casa', 'Casa', 6, 17, 1], ['mercado', 'Mercado', 13, 17, 1], ['casa', 'Casa', 18, 17, 1]];
  const FURN = { iglesia: [[1, 0, '⛪'], [0, 2, '🪑'], [2, 2, '🪑']], herreria: [[0, 0, '⚒️'], [2, 0, '🔥'], [2, 1, '🛢️']], casa: [[0, 0, '🛏️'], [2, 1, '🍲'], [2, 0, '📦']], posada: [[0, 0, '🛏️'], [2, 0, '🛏️'], [0, 1, '🛏️'], [2, 2, '🍺']], mercado: [[0, 0, '📦'], [2, 0, '📦'], [0, 1, '🧺'], [2, 1, '🛒']] };
  const TREES = [[2, 8], [2, 15], [21, 8], [21, 15], [5, 9], [18, 9], [5, 14], [18, 14]], DECO = [[1, 9, '🪦'], [2, 10, '🪦'], [3, 9, '🪦'], [8, 8, '🌾'], [9, 9, '🌾'], [15, 8, '🌾'], [16, 9, '🌾'], [8, 14, '🥬'], [9, 15, '🥬'], [15, 14, '🥬'], [16, 15, '🥬'], [10, 10, '🏮'], [13, 10, '🏮'], [10, 13, '🏮'], [13, 13, '🏮'], [4, 10, '🌳'], [19, 10, '🌳']];
  const TOWNG = new Uint8Array(TN * TN), BLD = [];
  (function buildTown() {
    const set = (x, y, k) => { if (x >= 0 && y >= 0 && x < TN && y < TN) TOWNG[y * TN + x] = k; };
    for (let j = 0; j < TN; j++) for (let i = 0; i < TN; i++) set(i, j, (i === 11 || i === 12 || j === 11 || j === 12 || (i >= 8 && i <= 15 && j >= 8 && j <= 15)) ? K.ADOQ : K.PASTO);
    for (let i = 0; i < TN; i++) for (const [x, y] of [[i, 0], [i, TN - 1], [0, i], [TN - 1, i]]) set(x, y, K.MURO);
    for (const g of [11, 12]) { set(g, 0, K.ADOQ); set(g, TN - 1, K.ADOQ); set(0, g, K.ADOQ); set(TN - 1, g, K.ADOQ); }
    HOUSES.forEach(([kind, name, x0, y0, south], id) => {
      const w = 5, h = 6; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) set(x0 + i, y0 + j, i === 0 || j === 0 || i === w - 1 || j === h - 1 ? K.CASA : K.SUELO);
      const door = { x: x0 + 2, y: south ? y0 : y0 + h - 1 }, wy = south ? y0 + h - 1 : y0; set(door.x, door.y, K.PUERTA); set(x0 + 1, wy, K.VENTANA); set(x0 + 3, wy, K.VENTANA);
      const fu = []; for (const [rx, ry, e] of FURN[kind]) { const fx = x0 + 1 + rx, fy = south ? y0 + h - 2 - ry : y0 + 1 + ry; set(fx, fy, K.MUEBLE); fu.push([fx, fy, e]); }
      BLD.push({ id, kind, name, x0, y0, w, h, door, furn: fu, south });
    });
    for (const [x, y] of TREES) set(x, y, K.ARBOL);
  })();
  // ---- construcción: casillas de 16 px en todo el mundo (150×150), alineadas con el pueblo. Cada casilla puede tener suelo, pared (o puerta/ventana), techo y un objeto (cofre/fogata)
  const BK = WW / TS, TOFF = TX0 / TS, PIECES = { suelo: { madera: 1 }, pared: { madera: 2, piedra: 1 }, techo: { madera: 2 }, puerta: { madera: 3, hierro: 1 }, ventana: { madera: 2, piedra: 1 }, fogata: { madera: 5, piedra: 3 }, cofre: { madera: 8, hierro: 2 }, candado: { hierro: 3, madera: 2 } };
  const MAX_OWN = 250, MAX_WORLD = 4000, MAX_CHESTS = 8, REACH = 72, BUILD_IDLE = 30 * 864e5, CHEST_MATS = 300, CHEST_ITEMS = 24;
  const bOwned = (b, key) => b.mine !== undefined ? !!b.mine : !!key && b.own === key;
  const blockSolid = (b, key) => !!b && (b.w === 1 || b.w === 3 || b.o === 1 || (b.w === 2 && !!b.lk && !bOwned(b, key)));
  const solidTile = (tx, ty) => tx >= 0 && ty >= 0 && tx < TN && ty < TN && SOLID[TOWNG[ty * TN + tx]] === 1;
  // cx = { b: Map de piezas, key: tu cuenta, nt: true para ignorar el pueblo } (opcional)
  const solidW = (wx, wy, cx) => (!(cx && cx.nt) && solidTile(wx - TOFF, wy - TOFF)) || !!(cx && cx.b && wx >= 0 && wy >= 0 && wx < BK && wy < BK && blockSolid(cx.b.get(wy * BK + wx), cx.key));
  const blockedAt = (x, y, r, cx) => { for (let ty = Math.floor((y - r) / TS); ty <= Math.floor((y + r) / TS); ty++) for (let tx = Math.floor((x - r) / TS); tx <= Math.floor((x + r) / TS); tx++) if (solidW(tx, ty, cx)) { const cxx = clamp(x, tx * TS, tx * TS + TS), cyy = clamp(y, ty * TS, ty * TS + TS); if ((x - cxx) ** 2 + (y - cyy) ** 2 < r * r) return true; } return false; };
  function pushOut(f, cx) { // un personaje no atraviesa muros, ventanas, muebles ni construcciones ajenas con candado
    let lx = f.x, ly = f.y; const r = f.r || 5;
    for (let it = 0; it < 3; it++) {
      let hit = false;
      for (let ty = Math.floor((ly - r) / TS); ty <= Math.floor((ly + r) / TS); ty++) for (let tx = Math.floor((lx - r) / TS); tx <= Math.floor((lx + r) / TS); tx++) {
        if (!solidW(tx, ty, cx)) continue; const x0 = tx * TS, y0 = ty * TS, ccx = clamp(lx, x0, x0 + TS), ccy = clamp(ly, y0, y0 + TS), dx = lx - ccx, dy = ly - ccy, d2 = dx * dx + dy * dy;
        if (d2 >= r * r) continue; hit = true;
        if (d2 > 1e-6) { const d = Math.sqrt(d2), m = r - d; lx += dx / d * m; ly += dy / d * m; }
        else { const l = lx - x0, rr = x0 + TS - lx, t = ly - y0, b = y0 + TS - ly, m = Math.min(l, rr, t, b); if (m === l) lx = x0 - r; else if (m === rr) lx = x0 + TS + r; else if (m === t) ly = y0 - r; else ly = y0 + TS + r; }
      }
      if (!hit) break;
    }
    f.x = lx; f.y = ly;
  }
  function lineBlocked(cx, x0, y0, x1, y1) { // ¿hay un muro de construcción entre dos puntos? (no cuentan las casillas de los extremos)
    const d = Math.hypot(x1 - x0, y1 - y0); if (d < 10) return false;
    for (let t = 6; t < d - 6; t += 6) { const x = x0 + (x1 - x0) * t / d, y = y0 + (y1 - y0) * t / d, tx = Math.floor(x / TS), ty = Math.floor(y / TS), b = cx.b.get(ty * BK + tx); if (b && (b.w === 1 || b.w === 3 || (b.w === 2 && b.lk) || b.o === 1)) { if (Math.floor(x0 / TS) === tx && Math.floor(y0 / TS) === ty) continue; if (Math.floor(x1 / TS) === tx && Math.floor(y1 / TS) === ty) continue; return true; } }
    return false;
  }
  const insideB = (x, y) => { const tx = Math.floor((x - TX0) / TS), ty = Math.floor((y - TY0) / TS); for (const b of BLD) if ((tx > b.x0 && tx < b.x0 + b.w - 1 && ty > b.y0 && ty < b.y0 + b.h - 1) || (tx === b.door.x && ty === b.door.y)) return b.id; return -1; };
  const isPvp = (x, y) => dist(x, y) >= R2;
  function lvlAt(x, y) { // nivel base de las criaturas según la distancia al pueblo
    const d = dist(x, y); if (d < TOWN_R) return 0;
    if (d < R1) return 1 + (d - TOWN_R) / (R1 - TOWN_R) * 5;
    if (d < R2) return 6 + (d - R1) / (R2 - R1) * 9;
    return 15 + Math.min(30, (d - R2) / 28);
  }
  const CAPS = { pradera: 5, bosque: 7, desolacion: 9 };
  // ---- supervivencia (v3.17.0): hambre, sed, recursos, fogatas, noche y herrería
  const DAY_LEN = 480, NIGHT_AT = .7, HUNGER_S = 1500, THIRST_S = 900, FIRE_TTL = 600, FIRE_R = 55, FIRE_SAFE = 130, MAX_FIRES = 3, MAT_CAP = 99;
  const BASE_COST = { madera: 25, piedra: 25, hierro: 6 }, BASE_R = 60, BASE_SAFE = 160, BASE_MAXLV = 3, BASE_CAP = [0, 150, 300, 600], BASE_IDLE = 14 * 864e5, BASE_GAP = 220;
  const baseUpCost = lv => ({ madera: 30 * lv, piedra: 30 * lv, hierro: 8 * lv });
  const heroScore = r => (r.lvl | 0) * 50 + (r.kills | 0) * 3 + Math.floor((r.life | 0) / 60);
  const MATS = { madera: '🪵', piedra: '🪨', hierro: '⛓️', bayas: '🫐', carne: '🥩', asada: '🍖' };
  const NODE_T = { arbol: { e: '🌲', m: 'madera', n: [2, 4], rs: 120 }, roca: { e: '🪨', m: 'piedra', n: [2, 3], rs: 150 }, hierro: { e: '⛏️', m: 'hierro', n: [1, 2], rs: 240 }, bayas: { e: '🫐', m: 'bayas', n: [2, 3], rs: 90 }, agua: { e: '💧', m: null, n: [0, 0], rs: 40 } };
  const NODE_MIX = { pradera: [['arbol', 4], ['roca', 2], ['bayas', 3], ['agua', 1.5]], bosque: [['arbol', 3.5], ['roca', 2.5], ['hierro', 1.5], ['bayas', 1.5], ['agua', 1]], desolacion: [['roca', 3], ['hierro', 3.5], ['arbol', 2], ['agua', 1.5]] };
  const EAT = { bayas: { h: 10, hp: .03 }, carne: { h: 10, hp: 0 }, asada: { h: 35, hp: .1 } };
  const RATION = { cost: 15, h: 45 };
  // ---- guaridas y misiones (v3.17.0)
  const LAIR_RESPAWN = 900, MAX_QUESTS = 3;
  const LAIRS = [['alfa', 10, 640, 'Cubil del Alfa'], ['reina', 130, 700, 'Nido de la Reina'], ['conde', 250, 820, 'Cripta del Conde'], ['coloso', 80, 960, 'Forja del Coloso'], ['dracoroca', 300, 1000, 'Cueva del Dragón de Roca'], ['cabmuerte', 170, 1020, 'Trono del Caballero Muerto'], ['behemot', 215, 1080, 'Foso del Behemot'], ['dragon', 350, 1120, 'Cima del Dragón de Ceniza']]
    .map(([id, a, d, n]) => ({ id, n, x: Math.round(CX + Math.cos(a * Math.PI / 180) * d), y: Math.round(CY + Math.sin(a * Math.PI / 180) * d) }));
  const QKILL = [['lobo', 'bandido', 'goblin', 'murcielago', 'serpiente', 'lgris', 'hormiga', 'esqueleto'], ['orco', 'zombi', 'escorpion', 'mantis', 'lsomb', 'arana', 'diablillo', 'escarab'], ['troll', 'espectro', 'golem', 'gargola', 'ospardo', 'rino', 'lceniza', 'jabpiedra']];
  const QGET = [['madera', 20, 40, .15], ['piedra', 15, 50, .15], ['bayas', 12, 30, .1], ['carne', 6, 45, .15], ['hierro', 8, 90, .3]];
  function questsFor(day) { // el tablón del pueblo: las mismas 6 misiones para todos durante un día (real)
    const r = I.mulberry((day * 7919 + 13) | 0), pk = a => a[Math.floor(r() * a.length)], q = [];
    [[8, 6, .3], [10, 10, .45], [8, 14, .6]].forEach(([n, gp, x], i) => q.push({ id: day * 10 + i, t: 'caza', k: pk(QKILL[i].filter(k => C.FOES[k] && SH.CREATURES[k])), n, g: n * gp, x }));
    const g1 = QGET[Math.floor(r() * QGET.length)]; let g2 = QGET[Math.floor(r() * QGET.length)]; if (g2 === g1) g2 = QGET[(QGET.indexOf(g1) + 1) % QGET.length];
    [g1, g2].forEach(([k, n, g, x], i) => q.push({ id: day * 10 + 3 + i, t: 'recolecta', k, n, g, x }));
    q.push({ id: day * 10 + 5, t: 'guarida', k: pk(LAIRS).id, n: 1, g: 300, x: 1 });
    return q;
  }
  const cleanQ = a => (Array.isArray(a) ? a : []).slice(0, MAX_QUESTS).filter(q => q && ['caza', 'recolecta', 'guarida'].includes(q.t)).map(q => ({ id: q.id | 0, t: q.t, k: String(q.k).slice(0, 16), n: clamp(q.n | 0, 1, 60), p: clamp(q.p | 0, 0, 60), g: clamp(q.g | 0, 0, 2000), x: clamp(+q.x || 0, 0, 3) }));
  const cleanQd = a => (Array.isArray(a) ? a : []).slice(-14).map(v => v | 0);
  const isNight = t => (t % DAY_LEN) / DAY_LEN >= NIGHT_AT;
  function darkness(t) { // 0 = día, 1 = noche cerrada (sube y baja suave en 20 s)
    const ph = t % DAY_LEN, ns = NIGHT_AT * DAY_LEN; if (ph < ns) return ph > ns - 20 ? (ph - (ns - 20)) / 20 : 0; return ph > DAY_LEN - 20 ? (DAY_LEN - ph) / 20 : Math.min(1, (ph - ns) / 20);
  }
  const FORGE_Q = [1, 2, 3], forgeCost = q => ({ madera: 2, piedra: 4 * q, hierro: 3 * q });
  const hasMats = (f, c) => Object.keys(c).every(k => (f.mats[k] | 0) >= c[k]), takeMats = (f, c) => { for (const k in c) f.mats[k] = (f.mats[k] | 0) - c[k]; };
  const addMat = (f, k, n) => { f.mats[k] = Math.min(MAT_CAP, (f.mats[k] | 0) + n); };
  const cleanMats = (o, cap) => { const r = {}; if (o && typeof o === 'object') for (const k in MATS) { const v = Math.floor(+o[k] || 0); if (v > 0) r[k] = Math.min(cap || MAT_CAP, v); } return r; };
  const cleanSv = o => ({ h: clamp(o && Number.isFinite(+o.h) ? +o.h : 100, 0, 100), s: clamp(o && Number.isFinite(+o.s) ? +o.s : 100, 0, 100) });
  const BOSS_SPOTS = [0, 1, 2, 3].map(i => { const a = Math.PI / 4 + i * Math.PI / 2; return { x: Math.round(CX + Math.cos(a) * 1130), y: Math.round(CY + Math.sin(a) * 1130), id: ['reylobo', 'minotauro', 'hidra', 'liche'][i] }; });

  function create(seed, saved) {
    const s = { arena: 'clasica', env: { x: 0, y: 0, team: 9, kind: 'env', dealt: 0 }, evt: null, seed: seed | 0, rng: I.mulberry(seed | 0 || 1), t: 0, mode: 'tierras', n: 1, F: [], pj: [], hz: [], ev: [], fid: 1, wave: 0, phase: 'fight', pt: 0, over: null, kills: 0,
      tm: { cnt: 1, hp: 1 }, score: {}, round: 0, offers: {}, rest: 0, AR: { x0: 0, y0: 0, x1: WW, y1: WH } };
    const w = { s, tombs: [], cem: [], spawnT: {}, nid: 1, nodes: [], fires: [], fid: 1, blocks: new Map(), owners: {}, ownN: {}, bver: 1, bases: [], hof: [], news: [], bossSpots: BOSS_SPOTS.map(b => Object.assign({ fid: 0, rt: 0 }, b)), dirty: false, sweepT: 0 };
    s.nohit = (a, t) => {
      if (w.blocks.size && lineBlocked({ b: w.blocks }, a.x, a.y, t.x, t.y)) return true;                   // los muros construidos frenan golpes y flechas
      if (t.kind === 'p' && inTown(t.x, t.y)) return true;                                   // el pueblo es seguro
      const ao = a.kind === 'p' || a.kind === 'm', to = t.kind === 'p' || t.kind === 'm';
      return ao && to ? !(isPvp(a.x, a.y) && isPvp(t.x, t.y)) : false;                       // jugador contra jugador: solo en la Desolación
    };
    s.onKill = (s2, t, att) => killFoe(w, t, att);
    if (saved) {
      for (const o of saved.tombs || []) if (o && Array.isArray(o.items)) w.tombs.push({ id: w.nid++, kind: 'tomb', x: clamp(+o.x || CX, 0, WW), y: clamp(+o.y || CY, 0, WH), name: String(o.name || '?').slice(0, 14), cls: String(o.cls || ''), lvl: o.lvl | 0, by: String(o.by || '').slice(0, 30), items: o.items.slice(0, 60).filter(i => i && i.t && i.k), gold: Math.max(0, o.gold | 0), mats: cleanMats(o.mats), t0: -(Math.max(0, +o.age || 0)) });
      for (const o of saved.cem || []) if (o && o.n) w.cem.push({ n: String(o.n).slice(0, 14), cls: String(o.cls || ''), lvl: o.lvl | 0, by: String(o.by || '').slice(0, 30), at: +o.at || 0, life: +o.life || 0 });
      for (const o of saved.bases || []) if (o && o.key && Date.now() - (+o.seen || 0) < BASE_IDLE) w.bases.push({ id: w.nid++, key: String(o.key).slice(0, 80), own: String(o.own || '?').slice(0, 14), x: clamp(+o.x || CX, 0, WW), y: clamp(+o.y || CY, 0, WH), lv: clamp(o.lv | 0, 1, BASE_MAXLV), mats: cleanMats(o.mats, 600), seen: +o.seen || Date.now() });
      for (const o of saved.owners && typeof saved.owners === 'object' ? Object.keys(saved.owners) : []) if (Date.now() - (+saved.owners[o] || 0) < BUILD_IDLE) w.owners[String(o).slice(0, 80)] = +saved.owners[o];
      for (const o of saved.blocks || []) { if (!Array.isArray(o) || w.blocks.size >= MAX_WORLD) continue; const [k, f, wl, r, ob, lk, own, on, ch] = o, tx = k % BK, ty = Math.floor(k / BK); if (!(k >= 0 && k < BK * BK) || !w.owners[own]) continue; const x = tx * TS + 8, y = ty * TS + 8; if (dist(x, y) < TOWN_R) continue;
        const b = { f: f ? 1 : 0, w: clamp(wl | 0, 0, 3), r: r ? 1 : 0, o: clamp(ob | 0, 0, 2), lk: lk ? 1 : 0, own: String(own).slice(0, 80), on: String(on || '?').slice(0, 14), ch: null }; if (b.o === 1) b.ch = { mats: cleanMats(ch && ch.mats, CHEST_MATS), items: Array.isArray(ch && ch.items) ? ch.items.slice(0, CHEST_ITEMS).filter(i => i && i.t && i.k).map(i => ({ t: i.t, k: i.k, q: i.q | 0 })) : [] };
        w.blocks.set(k, b); w.ownN[b.own] = (w.ownN[b.own] | 0) + 1; if (b.o === 2) w.fires.push({ id: w.fid++, x: tx * TS + 8, y: ty * TS + 8, t1: Infinity, own: 0, blk: k }); }
      for (const o of saved.hof || []) if (o && o.n) w.hof.push({ n: String(o.n).slice(0, 14), cls: String(o.cls || ''), lvl: o.lvl | 0, kills: o.kills | 0, by: String(o.by || '').slice(0, 30), life: +o.life || 0, at: +o.at || 0 });
    }
    const nr = I.mulberry((seed | 0) ^ 0x5eed1234), pick = z => { const l = NODE_MIX[z], tot = l.reduce((a, b) => a + b[1], 0); let r = nr() * tot; for (const [k, wt] of l) { if ((r -= wt) <= 0) return k; } return l[0][0]; };
    for (let i = 0; i < 340; i++) { const a = nr() * 6.283, d = TOWN_R + 30 + Math.sqrt(nr()) * 1150, x = CX + Math.cos(a) * d, y = CY + Math.sin(a) * d; if (x < 30 || y < 30 || x > WW - 30 || y > WH - 30) continue; const z = zoneOf(x, y).id; w.nodes.push({ id: i + 1, k: pick(z), x: Math.round(x), y: Math.round(y), rt: 0 }); }
    w.lairs = LAIRS.map(l => Object.assign({ fids: [], rt: 0, dead: false }, l)); for (const l of w.lairs) spawnLair(w, l);
    w.nodes.push({ id: 9001, k: 'agua', x: CX + 6, y: CY + 52, rt: 0, well: 1 }); // el pozo del pueblo nunca se agota
    for (const b of w.bossSpots) spawnBoss(w, b);
    return w;
  }
  const serialize = w => ({ tombs: w.tombs.filter(t => t.kind === 'tomb').map(t => ({ x: Math.round(t.x), y: Math.round(t.y), name: t.name, cls: t.cls, lvl: t.lvl, by: t.by, items: t.items, gold: t.gold, mats: t.mats, age: Math.round(w.s.t - t.t0) })), cem: w.cem.slice(-50), hof: w.hof.slice(0, 10), owners: w.owners, blocks: [...w.blocks].map(([k, b]) => [k, b.f, b.w, b.r, b.o, b.lk, b.own, b.on, b.ch]), bases: w.bases.map(b => ({ key: b.key, own: b.own, x: Math.round(b.x), y: Math.round(b.y), lv: b.lv, mats: b.mats, seen: b.seen })) });

  function spawnBoss(w, b) {
    const s = w.s, E = Math.round(lvlAt(b.x, b.y)) + 4, f = I.mkEnemy(s, b.id, E, b.x, b.y, true, false); f.home = { x: b.x, y: b.y }; f.name = '👑 ' + f.name; s.F.push(f); b.fid = f.id; b.rt = 0; return f;
  }
  function spawnLair(w, l) { // un jefe con su escolta de élites, siempre en el mismo sitio
    const s = w.s, base = Math.round(lvlAt(l.x, l.y)); l.dead = false; l.rt = 0; l.fids = [];
    const b = I.mkEnemy(s, l.id, base + 3, l.x, l.y, true, false); b.lair = l.id; b.home = { x: l.x, y: l.y }; b.name = '💀 ' + b.name; s.F.push(b); l.fids.push(b.id);
    for (let i = 0; i < 5; i++) { const a = i * 1.2566 + s.rng(), E = Math.max(1, base + 1), id = pickFoe(s, E); if (!id) continue; const e = I.mkEnemy(s, id, E, l.x + Math.cos(a) * 48, l.y + Math.sin(a) * 48, false, true); e.lair = l.id; s.F.push(e); l.fids.push(e.id); }
  }
  function pickFoe(s, lvl) {
    const maxMin = 1 + (lvl - 1) / 1.25, pool = Object.keys(C.FOES).filter(k => SH.CREATURES[k] && C.FOES[k].min <= maxMin);
    return pool[Math.floor(s.rng() * pool.length)];
  }
  function spawnNear(w, f) { // una criatura nueva a 220–330 px de un jugador, nunca dentro del pueblo
    const s = w.s, z = zoneOf(f.x, f.y); if (z.id === 'pueblo') return;
    let n = 0; for (const e of s.F) if (e.team === 1 && !e.dead && !e.boss && !e.lair && Math.abs(e.x - f.x) < 380 && Math.abs(e.y - f.y) < 380) n++;
    const night = isNight(s.t); if (n >= Math.round((CAPS[z.id] || 5) * (night ? 1.6 : 1))) return;
    for (let k = 0; k < 6; k++) {
      const a = s.rng() * 6.283, d = 220 + s.rng() * 110, x = f.x + Math.cos(a) * d, y = f.y + Math.sin(a) * d;
      if (x < 20 || y < 20 || x > WW - 20 || y > WH - 20 || dist(x, y) < TOWN_R + 40 || w.fires.some(fr => Math.hypot(fr.x - x, fr.y - y) < FIRE_SAFE) || w.bases.some(b => Math.hypot(b.x - x, b.y - y) < BASE_SAFE)) continue;
      const base = lvlAt(x, y) + (night ? 1.5 : 0), E = Math.max(1, Math.round(base + (s.rng() * 3 - 1.5))), id = pickFoe(s, E); if (!id) return;
      const el = zoneOf(x, y).id !== 'pradera' ? s.rng() < (zoneOf(x, y).pvp ? .07 : .04) * (night ? 2.5 : 1) : s.rng() < .02 * (night ? 2.5 : 1);
      s.F.push(I.mkEnemy(s, id, E, x, y, false, el)); return;
    }
  }
  const itemFrom = (s, lvl, boost) => {
    const q = clamp(Math.floor(lvl / 6) + boost + (s.rng() < .3 ? 1 : 0) - (s.rng() < .3 ? 1 : 0), 0, C.TIERS.length - 1), r = s.rng();
    return r < .3 ? { t: 'w', k: C.WEAPON_KINDS[Math.floor(s.rng() * C.WEAPON_KINDS.length)], q } : r < .9 ? { t: 'g', k: C.GEAR_SLOTS[Math.floor(s.rng() * C.GEAR_SLOTS.length)], q } : { t: 's', k: 'escudo', q };
  };
  function addBag(w, x, y, items, gold, name, ttl, mats) {
    const bags = w.tombs.filter(t => t.kind === 'bag'); if (bags.length >= MAX_BAGS) w.tombs.splice(w.tombs.indexOf(bags[0]), 1);
    w.tombs.push({ id: w.nid++, kind: 'bag', x, y, name: name || 'Botín', cls: '', lvl: 0, by: '', items, gold: gold | 0, mats: mats || {}, ttl: ttl || 0, t0: w.s.t });
  }
  function killFoe(w, t, att) { // una criatura muere: experiencia y oro para quien la mató (y un poco para quien estaba cerca), y a veces un botín
    const s = w.s; s.kills++;
    const k = att && (att.kind === 'p' ? att : att.kind === 'm' ? s.F.find(p => p.kind === 'p' && p.pid === att.own) : null);
    for (const f of s.F) if (f.kind === 'p' && !f.dead) {
      const near = f === k, share = Math.hypot(f.x - t.x, f.y - t.y) < 140; if (!near && !share) continue;
      I.gainXp(s, f, t.xpv * (near ? 1 : .35)); f.b.gold += Math.round(t.xpv * (near ? .9 : .45)); f.pdirty = true;
      for (const q of f.q) if (q.p < q.n && ((q.t === 'caza' && q.k === t.eid) || (q.t === 'guarida' && t.lair === q.k && t.boss))) q.p++;
    }
    if (k && t.boss) w.news.push('⚔️ ' + k.name + ' derrotó a ' + t.name.replace(/^[^ ]+ /, ''));
    if (k) { k.kills++; if (s.rng() < (t.boss ? 1 : t.elite ? .6 : .35)) { addMat(k, 'carne', t.boss ? 3 : 1 + (s.rng() < .3 ? 1 : 0)); k.pdirty = true; } }
    const items = [], n = t.lair && t.boss ? 4 : t.boss ? 3 : 1;
    if (t.boss || s.rng() < (t.elite ? .4 : .1)) for (let i = 0; i < n; i++) items.push(itemFrom(s, t.lvl, t.boss ? 1 : 0));
    if (items.length) addBag(w, t.x, t.y, items, t.boss ? Math.round(t.xpv * 2) : 0, t.lair && t.boss ? 'Cofre' : 'Botín', t.lair && t.boss ? 600 : 0, t.lair && t.boss ? { hierro: 4 + Math.floor(s.rng() * 4), madera: 3, piedra: 3 } : null);
    if (t.lair && t.boss) { const l = w.lairs.find(x => x.id === t.lair); if (l) { l.dead = true; l.rt = LAIR_RESPAWN; } }
    const b = w.bossSpots.find(x => x.fid === t.id); if (b) { b.fid = 0; b.rt = BOSS_RESPAWN; w.dirty = true; }
  }
  function gearOf(b) { // todo lo que lleva un personaje, para la tumba
    const it = [{ t: 'w', k: b.w.k, q: b.w.t }]; if (b.sh !== null && b.sh >= 0) it.push({ t: 's', k: 'escudo', q: b.sh });
    for (const k of C.GEAR_SLOTS) if (b.g[k] >= 0) it.push({ t: 'g', k, q: b.g[k] });
    for (const o of b.inv) it.push({ t: o.t, k: o.k, q: o.q });
    return it;
  }
  function join(w, pid, name, build, tmpPos, extra) {
    const s = w.s, f = I.mkPlayer(s, pid, name, build, pid + 2); let sx = CX, sy = CY + 40; for (let k = 0; k < 40; k++) { const a = s.rng() * 6.283, r = 20 + s.rng() * 50, x = CX + Math.cos(a) * r, y = CY + Math.sin(a) * r; if (!blockedAt(x, y, 8)) { sx = x; sy = y; break; } }
    f.x = tmpPos ? tmpPos.x : sx; f.y = tmpPos ? tmpPos.y : sy; f.mats = cleanMats(extra && extra.mats); f.sv = cleanSv(extra && extra.sv); f.q = cleanQ(extra && extra.q); f.qd = cleanQd(extra && extra.qd); f.key = extra && extra.key ? String(extra.key) : ''; f.inv = 2; f.hurtT = -99; f._tk = 0; f.t0 = s.t; s.F.push(f); return f;
  }
  function removeP(w, pid) { const s = w.s; s.F = s.F.filter(f => !(f.kind === 'p' && f.pid === pid) && !(f.kind === 'm' && f.own === pid)); }
  function die(w, f) { // muerte permanente: la ficha se acaba y todo lo que llevaba queda en una tumba
    const s = w.s, b = f.b, by = f.by ? (f.by.kind === 'p' ? f.by.name : f.by.kind === 'm' ? f.by.name : f.by.name || 'el mundo') : 'el mundo';
    const tomb = { id: w.nid++, kind: 'tomb', x: f.x, y: f.y, name: f.name, cls: b.cls, lvl: b.lvl, by, items: gearOf(b), gold: b.gold, mats: Object.assign({}, f.mats), t0: s.t };
    const tombs = w.tombs.filter(t => t.kind === 'tomb'); if (tombs.length >= MAX_TOMBS) w.tombs.splice(w.tombs.indexOf(tombs[0]), 1);
    w.tombs.push(tomb);
    const rec = { n: f.name, cls: b.cls, lvl: b.lvl, by, at: Date.now(), life: Math.round(s.t - f.t0) }; w.cem.push(rec); if (w.cem.length > 50) w.cem.shift();
    rec.kills = f.kills | 0; w.hof.push(Object.assign({}, rec)); w.hof.sort((a, c) => heroScore(c) - heroScore(a)); w.hof.length = Math.min(w.hof.length, 10);
    w.news.push('☠️ ' + f.name + ' (nv ' + b.lvl + ') murió a manos de ' + by);
    const bi = f.key ? w.bases.findIndex(x => x.key === f.key) : -1; if (bi >= 0) { const bs = w.bases.splice(bi, 1)[0]; addBag(w, bs.x, bs.y, [], 0, 'Refugio abandonado', 900, bs.mats); w.news.push('🏚️ El refugio de ' + f.name + ' quedó abandonado'); }
    s.F = s.F.filter(x => !(x.kind === 'm' && x.own === f.pid)); w.dirty = true;
    return rec;
  }
  function lootTomb(w, f, id) { // recoge lo que quepa de una tumba o bolsa cercana; devuelve el texto del resultado
    const t = w.tombs.find(x => x.id === id); if (!t) return 'Ya no está';
    if (Math.hypot(t.x - f.x, t.y - f.y) > 30) return 'Acércate más';
    const b = f.b; let took = 0, left = [];
    b.gold += t.gold; const g = t.gold; t.gold = 0; let mt = 0; for (const k in (t.mats || {})) { const room = MAT_CAP - (f.mats[k] | 0), n = Math.min(room, t.mats[k]); if (n > 0) { addMat(f, k, n); t.mats[k] -= n; mt += n; } if (t.mats[k] <= 0) delete t.mats[k]; }
    for (const o of t.items) { if (b.inv.length >= C.MAXINV) { left.push(o); continue; } C.giveLoot(b, o); took++; }
    t.items = left; C.refresh(f); f.pdirty = true;
    if (!left.length && !Object.keys(t.mats || {}).length) { w.tombs.splice(w.tombs.indexOf(t), 1); } w.dirty = true;
    return (took || g || mt ? 'Recogiste ' + took + ' objetos' + (g ? ' y ' + g + ' de oro' : '') + (mt ? ' y ' + mt + ' materiales' : '') : '') + (left.length ? (took ? '. ' : '') + 'Mochila llena: quedan ' + left.length + ' objetos' : '');
  }
  function harvest(w, f, id) { // recolectar un árbol, roca, mineral, arbusto o beber de una fuente
    const s = w.s, n = w.nodes.find(x => x.id === id); if (!n) return 'No válido';
    if (Math.hypot(n.x - f.x, n.y - f.y) > 28) return 'Acércate más'; if (n.rt > s.t) return 'Está agotado, vuelve más tarde';
    if (f.gcd > s.t) return null; f.gcd = s.t + .5; const nt = NODE_T[n.k];
    if (n.k === 'agua') { f.sv.s = Math.min(100, f.sv.s + (n.well ? 70 : 45)); if (!n.well) n.rt = s.t + nt.rs; f.pdirty = true; return '💧 Bebes agua'; }
    if ((f.mats[nt.m] | 0) >= MAT_CAP) return 'No puedes llevar más ' + nt.m;
    const q = nt.n[0] + Math.floor(s.rng() * (nt.n[1] - nt.n[0] + 1)); addMat(f, nt.m, q); n.rt = s.t + nt.rs; f.pdirty = true; return nt.e + ' +' + q + ' ' + nt.m;
  }
  function eat(f, k) {
    const e = EAT[k]; if (!e || (f.mats[k] | 0) < 1) return 'No tienes eso'; if (f.sv.h >= 99) return 'No tienes hambre';
    f.mats[k]--; if (!f.mats[k]) delete f.mats[k]; f.sv.h = Math.min(100, f.sv.h + e.h); if (e.hp) f.hp = Math.min(f.maxHp, f.hp + f.maxHp * e.hp); f.pdirty = true; return 'Comes ' + k + (k === 'carne' ? ' cruda (mejor asada en una fogata)' : '');
  }
  function ration(f) { if (!inTown(f.x, f.y)) return 'Solo en el pueblo'; if (f.b.gold < RATION.cost) return 'Te faltan monedas'; if (f.sv.h >= 99) return 'No tienes hambre'; f.b.gold -= RATION.cost; f.sv.h = Math.min(100, f.sv.h + RATION.h); f.pdirty = true; return 'Compras una ración'; }
  function craft(w, f, r) { // devuelve el texto del resultado (empieza con '!' si es un error)
    const s = w.s, b = f.b, R = String(r || '').split(':');
    if (R[0] === 'fogata') {
      const c = { madera: 5, piedra: 3 }; if (!hasMats(f, c)) return '!Necesitas 5 madera y 3 piedra'; takeMats(f, c);
      const mine = w.fires.filter(x => x.own === f.pid); if (mine.length >= MAX_FIRES) w.fires.splice(w.fires.indexOf(mine[0]), 1);
      w.fires.push({ id: w.fid++, x: Math.round(f.x), y: Math.round(f.y), t1: s.t + FIRE_TTL, own: f.pid }); f.pdirty = true; return '🔥 Enciendes una fogata (10 min): cura y evita que aparezcan criaturas cerca';
    }
    if (R[0] === 'base') {
      if (!f.key) return '!Necesitas una cuenta'; if (w.bases.some(x => x.key === f.key)) return '!Ya tienes un refugio (solo uno por héroe)';
      if (dist(f.x, f.y) < TOWN_R + 70) return '!Constrúyelo más lejos del pueblo'; if (f.x < 60 || f.y < 60 || f.x > WW - 60 || f.y > WH - 60) return '!Muy cerca del borde';
      if (w.bases.some(x => Math.hypot(x.x - f.x, x.y - f.y) < BASE_GAP)) return '!Hay otro refugio demasiado cerca';
      if (!hasMats(f, BASE_COST)) return '!Necesitas 25 madera, 25 piedra y 6 hierro'; takeMats(f, BASE_COST);
      w.bases.push({ id: w.nid++, key: f.key, own: f.name, x: Math.round(f.x), y: Math.round(f.y), lv: 1, mats: {}, seen: Date.now() }); w.dirty = true; f.pdirty = true;
      w.news.push('🏕️ ' + f.name + ' levantó un refugio'); return '🏕️ Levantas tu refugio: cura, aleja criaturas y guarda materiales (solo tú)';
    }
    if (R[0] === 'asar') {
      if (!w.fires.some(fr => Math.hypot(fr.x - f.x, fr.y - f.y) < FIRE_R)) return '!Acércate a una fogata'; const n = f.mats.carne | 0; if (!n) return '!No tienes carne';
      delete f.mats.carne; addMat(f, 'asada', n); f.pdirty = true; return '🍖 Asas ' + n + ' carne';
    }
    if (R[0] === 'forja') {
      if (!inTown(f.x, f.y)) return '!La herrería está en el pueblo'; const q = +R[R.length - 1]; if (!FORGE_Q.includes(q)) return '!No válido';
      let item; if (R[1] === 'arma') { if (b.w.t >= q) return '!Ya tienes un arma igual o mejor'; item = { t: 'w', k: b.w.k, q }; }
      else if (R[1] === 'pieza' && C.GEAR_SLOTS.includes(R[2])) { if (b.g[R[2]] >= q) return '!Ya tienes esa pieza igual o mejor'; item = { t: 'g', k: R[2], q }; } else return '!No válido';
      const c = forgeCost(q); if (!hasMats(f, c)) return '!Faltan materiales'; if (b.inv.length >= C.MAXINV) return '!Mochila llena';
      takeMats(f, c); C.giveLoot(b, item); C.refresh(f); f.pdirty = true; return '⚒️ Fabricas ' + C.label(item);
    }
    return '!No válido';
  }
  const baseOf = (w, f) => f.key ? w.bases.find(x => x.key === f.key) : null;
  const stashTotal = b => { let n = 0; for (const k in b.mats) n += b.mats[k]; return n; };
  function baseOp(w, f, o, k, n) { // guardar y sacar materiales, mejorar o desmontar tu refugio (devuelve texto; '!' = error)
    const b = baseOf(w, f); if (!b) return '!No tienes refugio'; if (Math.hypot(b.x - f.x, b.y - f.y) > BASE_R) return '!Acércate a tu refugio';
    b.seen = Date.now(); w.dirty = true;
    if (o === 'dep' || o === 'ret') {
      if (!Object.prototype.hasOwnProperty.call(MATS, k)) return '!No válido'; n = Math.max(1, Math.min(999, n | 0 || 1));
      if (o === 'dep') { const m = Math.min(n, f.mats[k] | 0, BASE_CAP[b.lv] - stashTotal(b)); if (m < 1) return '!' + ((f.mats[k] | 0) < 1 ? 'No tienes eso' : 'El almacén está lleno'); f.mats[k] -= m; if (!f.mats[k]) delete f.mats[k]; b.mats[k] = (b.mats[k] | 0) + m; f.pdirty = true; return 'Guardas ' + m + ' ' + k; }
      const m = Math.min(n, b.mats[k] | 0, MAT_CAP - (f.mats[k] | 0)); if (m < 1) return '!' + ((b.mats[k] | 0) < 1 ? 'No hay de eso guardado' : 'No puedes llevar más'); b.mats[k] -= m; if (!b.mats[k]) delete b.mats[k]; addMat(f, k, m); f.pdirty = true; return 'Sacas ' + m + ' ' + k;
    }
    if (o === 'up') { if (b.lv >= BASE_MAXLV) return '!Ya está al máximo'; const c = baseUpCost(b.lv); if (!hasMats(f, c)) return '!Faltan materiales (' + Object.keys(c).map(x => c[x] + ' ' + x).join(', ') + ')'; takeMats(f, c); b.lv++; f.pdirty = true; return '🏕️ Tu refugio sube al nivel ' + b.lv + ' (almacén ' + BASE_CAP[b.lv] + ')'; }
    if (o === 'down') { w.bases.splice(w.bases.indexOf(b), 1); addBag(w, b.x, b.y, [], 0, 'Materiales del refugio', 600, b.mats); return 'Desmontas el refugio: lo guardado queda en una bolsa en el suelo'; }
    return '!No válido';
  }
  // ---- sistema de construcción
  const bTile = (w, tx, ty) => w.blocks.get(ty * BK + tx), bFlush = (w, k) => { const b = w.blocks.get(k); if (b && !b.f && !b.w && !b.r && !b.o) { w.blocks.delete(k); } };
  const floorOf = (w, tx, ty, key) => { const b = bTile(w, tx, ty); return !!b && !!b.f && b.own === key; };
  const piecesOf = (w, key) => w.ownN[key] | 0;
  const refund = (f, c) => { for (const k in c) { const n = Math.floor(c[k] * .6); if (n > 0) addMat(f, k, n); } };
  function build(w, f, o, kind, tx, ty) { // devuelve texto ('!' al inicio = error)
    const key = f.key; if (!key) return '!Necesitas una cuenta'; tx |= 0; ty |= 0; if (tx < 1 || ty < 1 || tx >= BK - 1 || ty >= BK - 1) return '!Fuera del mapa';
    const cx = tx * TS + TS / 2, cy = ty * TS + TS / 2; if (Math.hypot(cx - f.x, cy - f.y) > REACH) return '!Está muy lejos: acércate'; if (dist(cx, cy) < TOWN_R) return '!No se puede construir dentro de la zona del pueblo';
    const k = ty * BK + tx; let b = w.blocks.get(k); if (b && b.own !== key) return '!Ese terreno es de otro jugador'; w.owners[key] = Date.now();
    const solidNew = kind === 'pared' || kind === 'cofre' || kind === 'ventana';
    if (o === 'remove') {
      if (!b) return '!No hay nada que recoger'; let c, name;
      if (b.r) { b.r = 0; c = PIECES.techo; name = 'techo'; } else if (b.o) { if (b.lk) { b.lk = 0; refund(f, PIECES.candado); name = 'candado'; c = null; } else { if (b.o === 1) { if (b.ch && (Object.keys(b.ch.mats).length || b.ch.items.length)) addBag(w, cx, cy, b.ch.items, 0, 'Cofre abierto', 600, b.ch.mats); b.ch = null; c = PIECES.cofre; name = 'cofre'; } else { c = PIECES.fogata; name = 'fogata'; const i = w.fires.findIndex(x => x.blk === k); if (i >= 0) w.fires.splice(i, 1); } b.o = 0; } }
      else if (b.w) { if (b.w === 2 && b.lk) { b.lk = 0; refund(f, PIECES.candado); name = 'candado'; c = null; } else { c = b.w === 1 ? PIECES.pared : b.w === 2 ? PIECES.puerta : PIECES.ventana; name = b.w === 1 ? 'pared' : b.w === 2 ? 'puerta' : 'ventana'; b.w = 0; } }
      else { b.f = 0; c = PIECES.suelo; name = 'suelo'; }
      if (c) { refund(f, c); w.ownN[key] = Math.max(0, (w.ownN[key] | 0) - 1); } bFlush(w, k); w.bver++; w.dirty = true; f.pdirty = true; return '♻️ Recoges ' + name;
    }
    if (kind === 'candado') { if (!b) return '!Ponlo sobre tu puerta o tu cofre'; if (b.lk) return '!Ya tiene candado'; if (!(b.w === 2 || b.o === 1)) return '!El candado va en una puerta o en un cofre'; }
    else if (!PIECES[kind]) return '!No válido';
    if (!hasMats(f, PIECES[kind])) return '!Faltan materiales (' + Object.keys(PIECES[kind]).map(m => PIECES[kind][m] + ' ' + m).join(', ') + ')';
    if (kind !== 'candado' && !(kind === 'puerta' || kind === 'ventana')) { if (piecesOf(w, key) >= MAX_OWN) return '!Llegaste al límite de ' + MAX_OWN + ' piezas'; if (w.blocks.size >= MAX_WORLD && !b) return '!El mundo ya no admite más construcciones'; }
    if (solidNew && w.s.F.some(e => !e.dead && (e.kind === 'p' || e.kind === 'e' || e.kind === 'm') && Math.hypot(e.x - cx, e.y - cy) < TS * .5 + e.r)) return '!Hay alguien en esa casilla';
    const nb = b || { f: 0, w: 0, r: 0, o: 0, lk: 0, own: key, on: f.name, ch: null }; let add = 1;
    if (kind === 'suelo') { if (nb.f) return '!Ya hay suelo'; nb.f = 1; }
    else if (kind === 'pared') { if (nb.w || nb.o) return '!Ya hay algo ahí'; if (![[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]].some(([dx, dy]) => floorOf(w, tx + dx, ty + dy, key))) return '!Primero el suelo: las paredes van junto a tu suelo'; nb.w = 1; }
    else if (kind === 'puerta' || kind === 'ventana') { if (nb.w !== 1) return '!Se coloca sobre una pared tuya'; nb.w = kind === 'puerta' ? 2 : 3; add = 0; }
    else if (kind === 'techo') { if (!nb.f) return '!El techo va sobre tu suelo'; if (nb.r) return '!Ya hay techo'; nb.r = 1; }
    else if (kind === 'fogata' || kind === 'cofre') { if (nb.w || nb.o) return '!Ya hay algo ahí'; if (kind === 'cofre') { let n = 0; for (const x of w.blocks.values()) if (x.o === 1 && x.own === key) n++; if (n >= MAX_CHESTS) return '!Máximo ' + MAX_CHESTS + ' cofres'; nb.o = 1; nb.ch = { mats: {}, items: [] }; } else { nb.o = 2; w.fires.push({ id: w.fid++, x: cx, y: cy, t1: Infinity, own: 0, blk: k }); } }
    else if (kind === 'candado') { nb.lk = 1; add = 0; }
    takeMats(f, PIECES[kind]); if (!b) w.blocks.set(k, nb); if (add) w.ownN[key] = (w.ownN[key] | 0) + 1; w.bver++; w.dirty = true; f.pdirty = true;
    return kind === 'candado' ? '🔒 Candado puesto: solo tú podrás pasar o abrir' : '🔨 Colocas ' + kind;
  }
  function chestOp(w, f, tx, ty, o, k, n, i) { // abrir, guardar y sacar cosas de tu cofre
    const b = bTile(w, tx | 0, ty | 0); if (!b || b.o !== 1 || !b.ch) return { err: 'No hay cofre ahí' }; if (b.own !== f.key) return { err: 'Ese cofre es de otro jugador' };
    if (Math.hypot(tx * TS + 8 - f.x, ty * TS + 8 - f.y) > 40) return { err: 'Acércate al cofre' }; const ch = b.ch, st = () => { let t = 0; for (const m in ch.mats) t += ch.mats[m]; return t; }; let msg = '';
    if (o === 'dep' || o === 'ret') {
      if (!Object.prototype.hasOwnProperty.call(MATS, k)) return { err: 'No válido' }; n = Math.max(1, Math.min(999, n | 0 || 1));
      if (o === 'dep') { const m = Math.min(n, f.mats[k] | 0, CHEST_MATS - st()); if (m < 1) return { err: (f.mats[k] | 0) < 1 ? 'No tienes eso' : 'El cofre está lleno' }; f.mats[k] -= m; if (!f.mats[k]) delete f.mats[k]; ch.mats[k] = (ch.mats[k] | 0) + m; msg = 'Guardas ' + m + ' ' + k; }
      else { const m = Math.min(n, ch.mats[k] | 0, MAT_CAP - (f.mats[k] | 0)); if (m < 1) return { err: (ch.mats[k] | 0) < 1 ? 'No hay de eso' : 'No puedes llevar más' }; ch.mats[k] -= m; if (!ch.mats[k]) delete ch.mats[k]; addMat(f, k, m); msg = 'Sacas ' + m + ' ' + k; }
    } else if (o === 'depi') { const it = f.b.inv[i | 0]; if (!it) return { err: 'No válido' }; if (ch.items.length >= CHEST_ITEMS) return { err: 'El cofre está lleno' }; ch.items.push({ t: it.t, k: it.k, q: it.q }); f.b.inv.splice(i | 0, 1); msg = 'Guardas ' + C.label(it); }
    else if (o === 'reti') { const it = ch.items[i | 0]; if (!it) return { err: 'No válido' }; if (f.b.inv.length >= C.MAXINV) return { err: 'Mochila llena' }; ch.items.splice(i | 0, 1); C.giveLoot(f.b, it); C.refresh(f); msg = 'Sacas ' + C.label(it); }
    else if (o !== 'open') return { err: 'No válido' };
    if (o !== 'open') { f.pdirty = true; w.dirty = true; } w.owners[f.key] = Date.now();
    return { msg, mats: ch.mats, items: ch.items, tx, ty, tot: st(), cap: CHEST_MATS, icap: CHEST_ITEMS };
  }
  function qAccept(w, f, id, day) {
    if (!inTown(f.x, f.y)) return '!El tablón está en el pueblo'; const d = questsFor(day).find(q => q.id === id); if (!d) return '!Esa misión ya no está';
    if (f.qd.includes(id)) return '!Ya la cumpliste hoy'; if (f.q.some(q => q.id === id)) return '!Ya la tienes'; if (f.q.length >= MAX_QUESTS) return '!Solo puedes llevar ' + MAX_QUESTS + ' misiones a la vez';
    f.q.push(Object.assign({}, d, { p: 0 })); f.pdirty = true; return '📜 Misión aceptada';
  }
  function qTurn(w, f, id) {
    const q = f.q.find(x => x.id === id); if (!q) return '!No tienes esa misión'; if (!inTown(f.x, f.y)) return '!Entrégala en el pueblo';
    if (q.t === 'recolecta') { if ((f.mats[q.k] | 0) < q.n) return '!Te faltan materiales'; f.mats[q.k] -= q.n; if (!f.mats[q.k]) delete f.mats[q.k]; } else if (q.p < q.n) return '!Aún no la has cumplido (' + q.p + '/' + q.n + ')';
    f.b.gold += q.g; I.gainXp(w.s, f, C.xpNext(f.b.lvl) * q.x); let extra = '';
    if (q.t === 'guarida' && f.b.inv.length < C.MAXINV) { const it = itemFrom(w.s, f.b.lvl * 1.25, 1); C.giveLoot(f.b, it); extra = ' y ' + C.label(it); }
    f.q = f.q.filter(x => x !== q); f.qd = cleanQd(f.qd.concat([q.id])); C.refresh(f); f.pdirty = true; return '🏅 Misión cumplida: +' + q.g + ' de oro, experiencia' + extra;
  }
  function qDrop(f, id) { const n = f.q.length; f.q = f.q.filter(x => x.id !== id); f.pdirty = true; return n === f.q.length ? '!No tienes esa misión' : 'Misión abandonada'; }
  function physics(s, act, dt, w) {
    const k = Math.exp(-10 * dt), AR = s.AR;
    for (const f of act) { f.x += (f.vx + f.kx) * dt; f.y += (f.vy + f.ky) * dt; f.kx *= k; f.ky *= k; f.x = clamp(f.x, AR.x0 + f.r, AR.x1 - f.r); f.y = clamp(f.y, AR.y0 + f.r, AR.y1 - f.r); }
    for (let i = 0; i < act.length; i++) for (let j = i + 1; j < act.length; j++) {
      const a = act[i], b = act[j]; if (a.st === 'roll' || b.st === 'roll') continue;
      const dx = b.x - a.x, dy = b.y - a.y; if (Math.abs(dx) > 14 || Math.abs(dy) > 14) continue;
      const d = Math.hypot(dx, dy) || .01, m = a.r + b.r - d;
      if (m > 0) { const px = dx / d * m * .5, py = dy / d * m * .5; a.x -= px; a.y -= py; b.x += px; b.y += py; }
    }
    for (const f of act) if (f.kind === 'p' || f.kind === 'm') pushOut(f, { b: w.blocks, key: f.key || (f.kind === 'm' ? (w.keyOf && w.keyOf[f.own]) : '') }); else if (w.blocks.size && f.kind === 'e') pushOut(f, { b: w.blocks, key: '', nt: true });
    for (const f of act) if (f.team === 1 && f.kind === 'e') { const dx = f.x - CX, dy = f.y - CY, d = Math.hypot(dx, dy) || 1, lim = TOWN_R + f.r + 4; if (d < lim) { f.x = CX + dx / d * lim; f.y = CY + dy / d * lim; } } // las criaturas no entran al pueblo
  }
  function step(w, inps, dt) { // inps: pid → entrada. Devuelve la lista de personajes que murieron este paso (ya procesados)
    const s = w.s, dead = []; s.t += dt; s.ev = s.ev.length > 300 ? [] : s.ev;
    const pls = s.F.filter(f => f.kind === 'p' && !f.dead);
    const act = s.F.filter(f => {
      if (f.dead) return false; if (f.kind === 'p') return true;
      for (const p of pls) if (Math.abs(p.x - f.x) < ACTIVE_R && Math.abs(p.y - f.y) < ACTIVE_R) return true; return false;
    });
    for (const f of act) {
      if (f.dead) continue; I.passive(s, f, dt); I.stepState(s, f, dt); if (f.dead) continue;
      if (f.boss && f.kind === 'e') I.bossAi(s, f, dt);
      if (f.kind === 'p') I.playerCtl(s, f, (inps && inps[f.pid]) || {}, dt); else I.ai(s, f, dt);
    }
    I.hazards(s, dt); I.projectiles(s, dt); physics(s, act.filter(f => !f.dead), dt, w);
    for (const f of pls) { // recuperación: rápida en el pueblo, lenta fuera del combate
      if (f.dead) continue; if ((f.taken || 0) > f._tk) { f._tk = f.taken; f.hurtT = s.t; }
      const sv = f.sv; sv.h = Math.max(0, sv.h - 100 / HUNGER_S * dt); sv.s = Math.max(0, sv.s - 100 / THIRST_S * dt);
      const bad = (sv.h <= 0 ? 1 : 0) + (sv.s <= 0 ? 1 : 0), fire = w.fires.some(fr => Math.hypot(fr.x - f.x, fr.y - f.y) < FIRE_R), home = w.bases.some(b => Math.hypot(b.x - f.x, b.y - f.y) < BASE_R);
      let r = inTown(f.x, f.y) ? .12 : home ? .07 : fire ? .04 : s.t - f.hurtT > 8 ? .012 : 0; if (bad) r = 0;
      if (r) f.hp = Math.min(f.maxHp, f.hp + f.maxHp * r * dt);
      if (bad) { f.hp -= f.maxHp * .01 * bad * dt; f.pdirty = true; if (f.hp <= 0) { f.hp = 0; f.dead = true; f.dtime = s.t; f.by = { kind: 'env', name: sv.h <= 0 && sv.s <= 0 ? 'el hambre y la sed' : sv.h <= 0 ? 'el hambre' : 'la sed' }; continue; } }
      if (inTown(f.x, f.y)) f.stam = Math.min(f.maxSt, f.stam + 40 * dt);
    }
    // aparición de criaturas, jefes y limpieza
    for (const f of pls) { w.spawnT[f.pid] = (w.spawnT[f.pid] || 0) - dt; if (w.spawnT[f.pid] <= 0) { w.spawnT[f.pid] = .6; spawnNear(w, f); } }
    for (const b of w.bossSpots) if (!b.fid) { b.rt -= dt; if (b.rt <= 0) spawnBoss(w, b); }
    w.fires = w.fires.filter(fr => s.t < fr.t1);
    for (const l of w.lairs) if (l.dead) { l.rt -= dt; if (l.rt <= 0) { s.F = s.F.filter(f => f.lair !== l.id); spawnLair(w, l); } }
    w.sweepT -= dt;
    if (w.sweepT <= 0) {
      w.sweepT = 2;
      s.F = s.F.filter(f => { if (f.kind !== 'e' || f.boss || f.lair || f.dead) return true; for (const p of pls) if (Math.abs(p.x - f.x) < 700 && Math.abs(p.y - f.y) < 700) return true; return false; });
      w.tombs = w.tombs.filter(t => s.t - t.t0 < (t.ttl || (t.kind === 'tomb' ? TOMB_TTL : BAG_TTL)));
    }
    for (const f of s.F) if (f.kind === 'p' && f.dead && !f.processed) { f.processed = true; dead.push({ f, rec: die(w, f) }); }
    s.F = s.F.filter(f => !(f.dead && f.kind !== 'p' && s.t - f.dtime > 2) && !(f.kind === 'p' && f.processed));
    return dead;
  }
  const players = w => w.s.F.filter(f => f.kind === 'p');
  return { PIECES, BK, build, chestOp, lineBlocked, blockSolid, MAX_OWN, MAX_WORLD, REACH, CHEST_MATS, CHEST_ITEMS, TOWN: { TS, TN, X0: TX0, Y0: TY0, g: TOWNG, B: BLD, K, DECO, TREES }, solidTile, blockedAt, pushOut, insideB, BASE_COST, BASE_R, BASE_SAFE, BASE_CAP, BASE_MAXLV, BASE_IDLE, baseUpCost, baseOf, baseOp, stashTotal, heroScore, LAIRS, LAIR_RESPAWN, MAX_QUESTS, questsFor, cleanQ, cleanQd, qAccept, qTurn, qDrop, MATS, NODE_T, EAT, RATION, DAY_LEN, NIGHT_AT, FIRE_R, MAX_FIRES, FORGE_Q, forgeCost, isNight, darkness, cleanMats, cleanSv, harvest, eat, ration, craft, WW, WH, CX, CY, TOWN_R, R1, R2, ZONES, TOMB_TTL, BAG_TTL, VIEW_R, ACTIVE_R, BOSS_SPOTS, zoneOf, inTown, isPvp, lvlAt, dist, create, serialize, join, removeP, step, lootTomb, die, gearOf, players, addBag, spawnNear };
});
