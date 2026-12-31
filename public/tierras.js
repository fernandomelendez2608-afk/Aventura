/* ADA_BUILD:3.39.1 */
/* Aventura de almas — Tierras Rotas (v3.39.1, supervivencia en v3.39.1, guaridas y misiones en v3.39.1): un mundo único, siempre abierto, con muerte permanente.
   Lógica pura (sin DOM) sobre el motor de combate del Coliseo: la corre el servidor (tierras-rooms.js) y las pruebas.
   Mundo de 2400×2400 px con un pueblo seguro en el centro y tres anillos cada vez más peligrosos.
   Si tu personaje muere, se borra: su equipo y su oro quedan en una tumba que cualquiera puede saquear. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./coliseo.js'), require('../shared.js'), require('./tierras-mapa.js')); else root.Tierras = factory(root.Coliseo, root.SH, root.TMAP);
})(typeof self !== 'undefined' ? self : this, function (C, SH, MAP) {
  'use strict';
  const I = C._i, clamp = I.clamp;
  const MN_ = MAP.n, MCS = MAP.cs, WW = MN_ * MCS, WH = WW, CX = Math.round(MAP.hub[0] / 16) * 16, CY = Math.round(MAP.hub[1] / 16) * 16, TOWN_R = 280, R1 = 1300, R2 = 2800;
  // ---- el mapa (v3.39.1): cada casilla de 32 px del mapa es mar (0), pradera (1), bosque (2), desierto (3), nevado (4), pantano (5) o montaña (6)
  const TERR = new Uint8Array(MN_ * MN_); MAP.rows.forEach((r, y) => { let x = 0; const re = /([a-g])(\d*)/g; let m; while ((m = re.exec(r))) { const n = m[2] ? +m[2] : 1; for (let i = 0; i < n && x < MN_; i++) TERR[y * MN_ + x++] = 'abcdefg'.indexOf(m[1]); } });
  const terr = (x, y) => { const cx = Math.floor(x / MCS), cy = Math.floor(y / MCS); return cx < 0 || cy < 0 || cx >= MN_ || cy >= MN_ ? 0 : TERR[cy * MN_ + cx]; };
  const isWater = (x, y) => terr(x, y) === 0 && !townAt(x, y);
  function landNear(x, y) { // la casilla de tierra más cercana (para colocar guaridas y jefes)
    const cx = Math.floor(x / MCS), cy = Math.floor(y / MCS); if (!isWater(x, y)) return { x: cx * MCS + MCS / 2, y: cy * MCS + MCS / 2 };
    for (let r = 1; r < 60; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue; const gx = cx + dx, gy = cy + dy; if (gx >= 1 && gy >= 1 && gx < MN_ - 1 && gy < MN_ - 1 && TERR[gy * MN_ + gx]) return { x: gx * MCS + MCS / 2, y: gy * MCS + MCS / 2 }; }
    return { x: CX, y: CY };
  }
  const TOMB_TTL = 3600, BAG_TTL = 180, MAX_TOMBS = 80, MAX_BAGS = 120, ACTIVE_R = 300, VIEW_R = 380, BOSS_RESPAWN = 600;
  const ZONES = [{ id: 'pueblo', n: 'Pueblo de Ceniza', r: TOWN_R, col: '#6b5a3c', pvp: false }, { id: 'pradera', n: 'Pradera', r: R1, col: '#3f6b36', pvp: false },
    { id: 'bosque', n: 'Bosque Oscuro', r: R2, col: '#24452b', pvp: false }, { id: 'desolacion', n: 'Desolación (PvP)', r: 99999, col: '#5a4034', pvp: true }];
  const dist = (x, y) => Math.hypot(x - CX, y - CY);
  const zoneOf = (x, y) => { if (inTown(x, y)) return ZONES[0]; const d = dist(x, y); return ZONES.slice(1).find(z => d < z.r) || ZONES[3]; };
  const inTown = (x, y) => !!townAt(x, y);
  // ---- el pueblo amurallado: una cuadrícula de 24×24 casillas de 16 px (muralla, calles, plaza y 8 casas con interior)
  const TS = 16, TN = 24, TX0 = CX - TS * TN / 2, TY0 = CY - TS * TN / 2;
  // ---- las ciudades del mapa son pueblos amurallados iguales al inicial (v3.39.1); el 0 es el pueblo inicial
  const TOWNS = [{ id: 0, name: MAP.hub[2], x: CX, y: CY, cap: 1, st: '', tx0: TX0 / TS, ty0: TY0 / TS }], TB = new Map();
  for (const c of MAP.cities.filter(c => c[3]).concat(MAP.cities.filter(c => !c[3]))) { const x = Math.round(c[1] / 16) * 16, y = Math.round(c[2] / 16) * 16; if (x < 260 || y < 260 || x > WW - 260 || y > WH - 260 || Math.hypot(x - CX, y - CY) < 1000 || TOWNS.some(t => Math.hypot(t.x - x, t.y - y) < 420)) continue; TOWNS.push({ id: TOWNS.length, name: c[0], x, y, cap: c[3] ? 1 : 0, st: c[4], tx0: (x - TS * TN / 2) / TS, ty0: (y - TS * TN / 2) / TS }); }
  for (const t of TOWNS) for (let i = Math.floor((t.x - TOWN_R - 150) / 512); i <= Math.floor((t.x + TOWN_R + 150) / 512); i++) for (let j = Math.floor((t.y - TOWN_R - 150) / 512); j <= Math.floor((t.y + TOWN_R + 150) / 512); j++) { const k = i * 1000 + j; if (!TB.has(k)) TB.set(k, []); TB.get(k).push(t); }
  function townAt(x, y, r) { const l = TB.get(Math.floor(x / 512) * 1000 + Math.floor(y / 512)); if (l) for (const t of l) if (Math.hypot(x - t.x, y - t.y) < (r || TOWN_R)) return t; return null; }
  const clearOfTowns = q => { for (let i = 0; i < 40 && townAt(q.x, q.y, TOWN_R + 80); i++) q = landNear(q.x + 260, q.y + (i % 2 ? 140 : -140)); return q; };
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
  const BK = WW / TS, TOFF = TX0 / TS, TOFY = TY0 / TS, PIECES = { suelo: { madera: 1 }, pared: { madera: 2, piedra: 1 }, techo: { madera: 2 }, puerta: { madera: 3, hierro: 1 }, ventana: { madera: 2, piedra: 1 }, fogata: { madera: 5, piedra: 3 }, cofre: { madera: 8, hierro: 2 }, candado: { hierro: 3, madera: 2 }, cama: { madera: 8, piedra: 2 }, forja: { piedra: 10, hierro: 4 }, huerto: { madera: 3, bayas: 2 }, bandera: { madera: 40, piedra: 20, hierro: 10 } };
  const MAX_OWN = 250, MAX_WORLD = 4000, MAX_CHESTS = 8, REACH = 72, BUILD_IDLE = 30 * 864e5, CHEST_MATS = 300, CHEST_ITEMS = 24;
  const bOwned = (b, key, gid) => b.mine !== undefined ? !!b.mine : (!!key && b.own === key) || (!!gid && b.gid === gid);
  const blockSolid = (b, key, gid) => !!b && (b.w === 1 || b.w === 3 || b.o === 1 || b.o === 4 || (b.w === 2 && !!b.lk && !bOwned(b, key, gid)));
  const solidTile = (tx, ty) => tx >= 0 && ty >= 0 && tx < TN && ty < TN && SOLID[TOWNG[ty * TN + tx]] === 1;
  // cx = { b: Map de piezas, key: tu cuenta, nt: true para ignorar el pueblo } (opcional)
  const townSolid = (wx, wy) => { const tw = townAt(wx * TS + 8, wy * TS + 8); return !!tw && solidTile(wx - tw.tx0, wy - tw.ty0); };
  const solidW = (wx, wy, cx) => isWater(wx * TS + 8, wy * TS + 8) || (!(cx && cx.nt) && townSolid(wx, wy)) || !!(cx && cx.b && wx >= 0 && wy >= 0 && wx < BK && wy < BK && blockSolid(cx.b.get(wy * BK + wx), cx.key, cx.gid));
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
  const insideB = (x, y, tw) => { tw = tw || townAt(x, y); if (!tw) return -1; const tx = Math.floor((x - tw.tx0 * TS) / TS), ty = Math.floor((y - tw.ty0 * TS) / TS); for (const b of BLD) if ((tx > b.x0 && tx < b.x0 + b.w - 1 && ty > b.y0 && ty < b.y0 + b.h - 1) || (tx === b.door.x && ty === b.door.y)) return b.id; return -1; };
  const isPvp = (x, y) => dist(x, y) >= R2;
  // ---- biomas (v3.39.1): más allá de la Pradera el mundo se divide en cuatro sectores con criaturas, recursos y clima propios
  const BIO = {
    desierto: { n: '🏜️ Desierto', d: 'la sed baja más rápido; hay cactus con agua', col: 'rgba(214,170,80,.40)', a0: -Math.PI / 4, a1: Math.PI / 4, foes: ['escorpion', 'serpiente', 'escarab', 'mantis', 'hormiga', 'rino', 'drake', 'ciempies'] },
    cenizas: { n: '🌋 Tierra de Cenizas', d: 'criaturas de fuego que dan 25 % más de experiencia', col: 'rgba(200,70,40,.38)', a0: Math.PI / 4, a1: 3 * Math.PI / 4, foes: ['lceniza', 'salamandra', 'drake', 'dracoroca', 'golem', 'wyvern', 'diablillo', 'gargola', 'cabmuerte', 'lichem'] },
    pantano: { n: '🐸 Pantano', d: 'hay hongos comestibles y mucho no-muerto', col: 'rgba(70,120,70,.42)', a0: 3 * Math.PI / 4, a1: 5 * Math.PI / 4, foes: ['zombi', 'zombierr', 'necrofago', 'ciempies', 'avispa', 'arana', 'serpiente', 'espectro', 'troll', 'murcielago'] },
    nevado: { n: '❄️ Tierras Nevadas', d: 'el frío da más hambre; hay más hierro', col: 'rgba(190,225,245,.42)', a0: 5 * Math.PI / 4, a1: 7 * Math.PI / 4, foes: ['lobo', 'lgris', 'lsomb', 'mamut', 'banshee', 'esqueleto', 'ospardo', 'lhierro'] } };
  const BIO_T = [null, null, null, 'desierto', 'nevado', 'pantano', 'cenizas'], biomeOf = (x, y) => dist(x, y) < R1 ? null : BIO_T[terr(x, y)] || null;
  function lvlAt(x, y) { // nivel base de las criaturas según la distancia al pueblo
    const d = dist(x, y); if (inTown(x, y)) return 0;
    if (d < R1) return 1 + (d - TOWN_R) / (R1 - TOWN_R) * 5;
    if (d < R2) return 6 + (d - R1) / (R2 - R1) * 9;
    return 15 + Math.min(30, (d - R2) / 90);
  }
  const CAPS = { pradera: 5, bosque: 7, desolacion: 9 };
  // ---- eventos del mundo (v3.39.1): cada 7 a 13 minutos con gente conectada pasa uno
  const WEV = { luna: { n: '🩸 Luna de sangre', d: 150, a: '🩸 ¡Luna de sangre! Más criaturas y más élites, pero dan 50 % más de experiencia y oro', z: '🌑 La luna de sangre se apaga' },
    invasion: { n: '⚔️ Invasión', d: 200, a: '⚔️ ¡Invasión! Una horda ataca los alrededores del pueblo: vencer a sus criaturas da el doble de experiencia y oro', z: '🛡️ La invasión se dispersó' },
    titan: { n: '🌋 Titán', d: 600, a: '🌋 ¡Un Titán despertó en la Desolación!', z: '🌋 El Titán se retiró a las profundidades' },
    lluvia: { n: '🌧️ Lluvia', d: 240, a: '🌧️ Llueve: durante unos minutos la sed no baja', z: '☀️ Dejó de llover' } };
  const wevOn = (w, k) => !!(w.wev && w.wev.k === k);
  function startEvent(w, k) {
    const s = w.s, e = WEV[k]; if (!e) return false; w.wev = { k, t1: s.t + e.d }; w.news.push(e.a);
    if (k === 'invasion') for (let i = 0; i < 10; i++) {
      const a = s.rng() * 6.283, r = TOWN_R + 70 + s.rng() * 120, x = CX + Math.cos(a) * r, y = CY + Math.sin(a) * r, E = Math.max(1, Math.round(lvlAt(x, y) + 2 + s.rng() * 2)), id = pickFoe(s, E); if (!id) continue;
      const f = I.mkEnemy(s, id, E, x, y, false, i < 2); f.raid = 1; s.F.push(f);
    }
    if (k === 'titan') { // jefe mundial: aparece lejos del pueblo, con mucha vida y botín grande
      let x = 0, y = 0; for (let k = 0; k < 200; k++) { x = 80 + s.rng() * (WW - 160); y = 80 + s.rng() * (WH - 160); if (!isWater(x, y) && dist(x, y) > R2 + 300) break; } const id = ['dragon', 'coloso', 'conde', 'hidra'][Math.floor(s.rng() * 4)];
      const f = I.mkEnemy(s, id, Math.round(lvlAt(x, y)) + 8, x, y, true, false); f.titan = 1; f.maxHp *= 3; f.hp = f.maxHp; f.xpv *= 4; f.name = '🌋 Titán ' + f.name.replace(/^[^ ]+ /, ''); f.home = { x: Math.round(x), y: Math.round(y) }; s.F.push(f); w.wev.fid = f.id;
      const dy = y - CY, dx = x - CX, dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'el este' : 'el oeste') : (dy > 0 ? 'el sur' : 'el norte'); w.news.push('🌋 Está hacia ' + dir + ' del pueblo, a unos ' + Math.round(dist(x, y)) + ' pasos. Quien lo derrote se lleva un botín enorme');
    }
    return true;
  }
  function worldEvents(w, pls) { // programa y termina los eventos
    const s = w.s; if (!pls.length) return; if (w.wnext === undefined) w.wnext = s.t + 240;
    if (w.wev && w.wev.k === 'titan' && !s.F.some(e => e.id === w.wev.fid && !e.dead)) { w.wev.t1 = Math.min(w.wev.t1, s.t); w.wev.done = 1; } // el Titán cayó o ya no está
    if (w.wev && s.t >= w.wev.t1) { if (w.wev.k === 'titan' && !w.wev.done) s.F = s.F.filter(e => e.id !== w.wev.fid); w.news.push(w.wev.done ? '🏆 ¡El Titán cayó!' : WEV[w.wev.k].z); w.wev = null; w.wnext = s.t + 420 + s.rng() * 360; }
    else if (!w.wev && s.t >= w.wnext) { const ks = Object.keys(WEV); startEvent(w, ks[Math.floor(s.rng() * ks.length)]); }
  }
  // ---- supervivencia (v3.39.1): hambre, sed, recursos, fogatas, noche y herrería
  const DAY_LEN = 480, NIGHT_AT = .7, HUNGER_S = 1500, THIRST_S = 900, FIRE_TTL = 600, FIRE_R = 55, FIRE_SAFE = 130, MAX_FIRES = 3, MAT_CAP = 99;
  const BASE_COST = { madera: 25, piedra: 25, hierro: 6 }, BASE_R = 60, BASE_SAFE = 160, BASE_MAXLV = 3, BASE_CAP = [0, 150, 300, 600], BASE_IDLE = 14 * 864e5, BASE_GAP = 220;
  const baseUpCost = lv => ({ madera: 30 * lv, piedra: 30 * lv, hierro: 8 * lv });
  const heroScore = r => (r.lvl | 0) * 50 + (r.kills | 0) * 3 + Math.floor((r.life | 0) / 60);
  const MATS = { madera: '🪵', piedra: '🪨', hierro: '⛓️', bayas: '🫐', carne: '🥩', asada: '🍖' };
  const NODE_T = { arbol: { e: '🌲', m: 'madera', n: [2, 4], rs: 120 }, roca: { e: '🪨', m: 'piedra', n: [2, 3], rs: 150 }, hierro: { e: '⛏️', m: 'hierro', n: [1, 2], rs: 240 }, bayas: { e: '🫐', m: 'bayas', n: [2, 3], rs: 90 }, agua: { e: '💧', m: null, n: [0, 0], rs: 40 }, cactus: { e: '🌵', m: null, n: [0, 0], rs: 90 }, hongo: { e: '🍄', m: 'bayas', n: [2, 4], rs: 80 } };
  const NODE_MIX = { pradera: [['arbol', 4], ['roca', 2], ['bayas', 3], ['agua', 1.5]], bosque: [['arbol', 3.5], ['roca', 2.5], ['hierro', 1.5], ['bayas', 1.5], ['agua', 1]], desolacion: [['roca', 3], ['hierro', 3.5], ['arbol', 2], ['agua', 1.5]] };
  const EAT = { bayas: { h: 10, hp: .03 }, carne: { h: 10, hp: 0 }, asada: { h: 35, hp: .1 } };
  const RATION = { cost: 15, h: 45 };
  // ---- guaridas y misiones (v3.39.1)
  const LAIR_RESPAWN = 900, MAX_QUESTS = 3;
  const LAIRS = [['alfa', 10, 640, 'Cubil del Alfa'], ['reina', 130, 700, 'Nido de la Reina'], ['conde', 250, 820, 'Cripta del Conde'], ['coloso', 80, 960, 'Forja del Coloso'], ['dracoroca', 300, 1000, 'Cueva del Dragón de Roca'], ['cabmuerte', 170, 1020, 'Trono del Caballero Muerto'], ['behemot', 215, 1080, 'Foso del Behemot'], ['dragon', 350, 1120, 'Cima del Dragón de Ceniza']]
    .map(([id, a, d, n]) => Object.assign({ id, n }, clearOfTowns(landNear(CX + Math.cos(a * Math.PI / 180) * d * 2.4, CY + Math.sin(a * Math.PI / 180) * d * 2.4))));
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
  const FORGE_Q = [1, 2, 3], forgeCost = (q, hl) => { const k = 1 - .05 * (ofLvl(hl) - 1), c = { madera: 2, piedra: 4 * q, hierro: 3 * q }; for (const m in c) c[m] = Math.max(1, Math.ceil(c[m] * k - 1e-9)); return c; };
  // ---- oficios (v3.39.1): se suben haciendo cosas y dan ventajas. r = Recolector (árboles, bayas), m = Minero (rocas, hierro), c = Cocinero, h = Herrero
  const OF = { r: { n: 'Recolector', e: '🌿', d: 'más madera y bayas por recolección' }, m: { n: 'Minero', e: '⛏️', d: 'más piedra y hierro por recolección' }, c: { n: 'Cocinero', e: '🍳', d: 'la comida asada sacia más y a veces asas de más' }, h: { n: 'Herrero', e: '⚒️', d: 'fabricar equipo cuesta menos materiales' } }, OF_MAX = 10;
  const ofLvl = xp => Math.min(OF_MAX, 1 + Math.floor(Math.sqrt(Math.max(0, +xp || 0) / 8))), ofNeed = lv => lv >= OF_MAX ? 0 : 8 * lv * lv;
  const cleanOf = o => { const r = {}; for (const k in OF) r[k] = Math.max(0, Math.min(99999, Math.floor(+(o && o[k]) || 0))); return r; };
  function ofGain(f, k, n) { // suma práctica a un oficio; devuelve un aviso si sube de nivel
    f.of = f.of || cleanOf(); const a = ofLvl(f.of[k]); f.of[k] = Math.min(99999, f.of[k] + n); const b = ofLvl(f.of[k]); f.pdirty = true;
    return b > a ? ' · ' + OF[k].e + ' ' + OF[k].n + ' nivel ' + b + '!' : '';
  }
  const ofInfo = f => { const o = f.of || cleanOf(), r = {}; for (const k in OF) { const lv = ofLvl(o[k]); r[k] = { lv, xp: o[k], nx: ofNeed(lv), pv: ofNeed(lv - 1) }; } return r; };
  const hasMats = (f, c) => Object.keys(c).every(k => (f.mats[k] | 0) >= c[k]), takeMats = (f, c) => { for (const k in c) f.mats[k] = (f.mats[k] | 0) - c[k]; };
  const addMat = (f, k, n) => { f.mats[k] = Math.min(MAT_CAP, (f.mats[k] | 0) + n); };
  const cleanMats = (o, cap) => { const r = {}; if (o && typeof o === 'object') for (const k in MATS) { const v = Math.floor(+o[k] || 0); if (v > 0) r[k] = Math.min(cap || MAT_CAP, v); } return r; };
  const cleanSv = o => ({ h: clamp(o && Number.isFinite(+o.h) ? +o.h : 100, 0, 100), s: clamp(o && Number.isFinite(+o.s) ? +o.s : 100, 0, 100) });
  const BOSS_SPOTS = [0, 1, 2, 3].map(i => { const a = Math.PI / 4 + i * Math.PI / 2; const q = clearOfTowns(landNear(CX + Math.cos(a) * 3400, CY + Math.sin(a) * 3400)); return { x: q.x, y: q.y, id: ['reylobo', 'minotauro', 'hidra', 'liche'][i] }; });

  function create(seed, saved) {
    const s = { arena: 'clasica', env: { x: 0, y: 0, team: 9, kind: 'env', dealt: 0 }, evt: null, seed: seed | 0, rng: I.mulberry(seed | 0 || 1), t: 0, mode: 'tierras', n: 1, F: [], pj: [], hz: [], ev: [], fid: 1, wave: 0, phase: 'fight', pt: 0, over: null, kills: 0,
      tm: { cnt: 1, hp: 1 }, score: {}, round: 0, offers: {}, rest: 0, AR: { x0: 0, y0: 0, x1: WW, y1: WH } };
    const w = { s, tombs: [], cem: [], spawnT: {}, nid: 1, nodes: [], fires: [], fid: 1, blocks: new Map(), owners: {}, ownN: {}, bver: 1, bases: [], hof: [], news: [], bossSpots: BOSS_SPOTS.map(b => Object.assign({ fid: 0, rt: 0 }, b)), dirty: false, sweepT: 0 };
    s.nohit = (a, t) => {
      if (w.blocks.size && lineBlocked({ b: w.blocks }, a.x, a.y, t.x, t.y)) return true;                   // los muros construidos frenan golpes y flechas
      if (t.kind === 'p' && inTown(t.x, t.y) && !a.siege) return true;                                   // el pueblo es seguro
      const ao = a.kind === 'p' || a.kind === 'm', to = t.kind === 'p' || t.kind === 'm';
      if (ao && to && sameGd(w, a, t)) return true;                                          // sin fuego amigo entre miembros de un gremio
      return ao && to ? !(isPvp(a.x, a.y) && isPvp(t.x, t.y)) : false;                       // jugador contra jugador: solo en la Desolación
    };
    s.onKill = (s2, t, att) => killFoe(w, t, att);
    if (saved && saved.gd && Array.isArray(saved.gd.list)) { const G = gdOf(w); G.nid = Math.max(1, saved.gd.nid | 0); for (const g of saved.gd.list.slice(0, 60)) if (g && g.name && g.tag && Array.isArray(g.mem) && g.mem.length) { const mem = g.mem.filter(m => m && m.k).slice(0, GD_MAX).map(m => ({ k: String(m.k).slice(0, 80), n: String(m.n || '?').slice(0, 14) })); if (!mem.length) continue; const o = { id: g.id | 0, name: String(g.name).slice(0, 16), tag: String(g.tag).slice(0, 4), leader: mem.some(m => m.k === g.leader) ? g.leader : mem[0].k, mem, at: +g.at || Date.now() }; G.list.push(o); for (const m of mem) G.by[m.k] = o.id; } }
    if (saved && saved.mk && Array.isArray(saved.mk.list)) { const m = mkOf(w); m.nid = Math.max(1, saved.mk.nid | 0); for (const l of saved.mk.list.slice(0, MK_MAX)) if (l && l.item && typeof l.item === 'object' && typeof l.item.t === 'string' && l.key && l.price >= 1 && l.price <= MK_MAXP) m.list.push({ id: l.id | 0, key: String(l.key).slice(0, 80), seller: String(l.seller || '?').slice(0, 14), item: l.item, price: Math.floor(l.price), at: +l.at || Date.now() }); for (const k in saved.mk.pay || {}) if (saved.mk.pay[k] > 0) m.pay[String(k).slice(0, 80)] = Math.min(1e9, Math.floor(saved.mk.pay[k])); }
    const mig = !!saved && saved.ver !== 2; w.tc = {}; for (const o of (saved && Array.isArray(saved.tc) ? saved.tc : [])) if (Array.isArray(o) && TOWNS[o[0] | 0] && o[0] > 0) w.tc[o[0] | 0] = { gid: o[1] | 0, since: +o[2] || Date.now(), seen: +o[3] || Date.now() }; // un mundo guardado antes del mapa nuevo: se conservan cementerio, gremios y mercado, no las piezas ni tumbas
    if (saved) {
      for (const o of mig ? [] : saved.tombs || []) if (o && Array.isArray(o.items)) w.tombs.push({ id: w.nid++, kind: 'tomb', x: clamp(+o.x || CX, 0, WW), y: clamp(+o.y || CY, 0, WH), name: String(o.name || '?').slice(0, 14), cls: String(o.cls || ''), lvl: o.lvl | 0, by: String(o.by || '').slice(0, 30), items: o.items.slice(0, 60).filter(i => i && i.t && i.k), gold: Math.max(0, o.gold | 0), mats: cleanMats(o.mats), t0: -(Math.max(0, +o.age || 0)) });
      for (const o of saved.cem || []) if (o && o.n) w.cem.push({ n: String(o.n).slice(0, 14), cls: String(o.cls || ''), lvl: o.lvl | 0, by: String(o.by || '').slice(0, 30), at: +o.at || 0, life: +o.life || 0 });
      for (const o of mig ? [] : saved.bases || []) if (o && o.key && Date.now() - (+o.seen || 0) < BASE_IDLE) w.bases.push({ id: w.nid++, key: String(o.key).slice(0, 80), own: String(o.own || '?').slice(0, 14), x: clamp(+o.x || CX, 0, WW), y: clamp(+o.y || CY, 0, WH), lv: clamp(o.lv | 0, 1, BASE_MAXLV), mats: cleanMats(o.mats, 600), seen: +o.seen || Date.now() });
      for (const o of !mig && saved.owners && typeof saved.owners === 'object' ? Object.keys(saved.owners) : []) if (Date.now() - (+saved.owners[o] || 0) < BUILD_IDLE) w.owners[String(o).slice(0, 80)] = +saved.owners[o];
      for (const o of mig ? [] : saved.blocks || []) { if (!Array.isArray(o) || w.blocks.size >= MAX_WORLD) continue; const [k, f, wl, r, ob, lk, own, on, ch, gg, gi, wtt, hpp] = o, tx = k % BK, ty = Math.floor(k / BK); if (!(k >= 0 && k < BK * BK) || !w.owners[own]) continue; const x = tx * TS + 8, y = ty * TS + 8; if (dist(x, y) < TOWN_R) continue;
        const b = { f: f ? 1 : 0, w: clamp(wl | 0, 0, 3), r: r ? 1 : 0, o: clamp(ob | 0, 0, 6), gid: gi | 0, wt: b0wt(wtt), hp: hpp > 0 ? +hpp : undefined, g: ob === 5 ? Math.max(0, +gg || Date.now()) : 0, lk: lk ? 1 : 0, own: String(own).slice(0, 80), on: String(on || '?').slice(0, 14), ch: null }; if (b.o === 1) b.ch = { mats: cleanMats(ch && ch.mats, CHEST_MATS), items: Array.isArray(ch && ch.items) ? ch.items.slice(0, CHEST_ITEMS).filter(i => i && i.t && i.k).map(i => ({ t: i.t, k: i.k, q: i.q | 0 })) : [] };
        w.blocks.set(k, b); w.ownN[b.own] = (w.ownN[b.own] | 0) + 1; if (b.o === 2) w.fires.push({ id: w.fid++, x: tx * TS + 8, y: ty * TS + 8, t1: Infinity, own: 0, blk: k }); }
      gdFlags(w);
      for (const o of saved.hof || []) if (o && o.n) w.hof.push({ n: String(o.n).slice(0, 14), cls: String(o.cls || ''), lvl: o.lvl | 0, kills: o.kills | 0, by: String(o.by || '').slice(0, 30), life: +o.life || 0, at: +o.at || 0 });
    }
    const nr = I.mulberry((seed | 0) ^ 0x5eed1234), pick = z => { const l = NODE_MIX[z], tot = l.reduce((a, b) => a + b[1], 0); let r = nr() * tot; for (const [k, wt] of l) { if ((r -= wt) <= 0) return k; } return l[0][0]; };
    for (let i = 0; i < 5400; i++) { const x = Math.round(nr() * WW), y = Math.round(nr() * WH); if (x < 30 || y < 30 || x > WW - 30 || y > WH - 30 || isWater(x, y) || townAt(x, y, TOWN_R + 30)) continue; const z = zoneOf(x, y).id; let k = pick(z); const bo = biomeOf(x, y); if (bo === 'desierto' && k === 'arbol') k = 'cactus'; else if (bo === 'pantano' && (k === 'arbol' || k === 'bayas') && nr() < .6) k = 'hongo'; else if (bo === 'nevado' && k === 'roca' && nr() < .5) k = 'hierro'; else if (bo === 'cenizas' && k === 'bayas') k = 'roca'; w.nodes.push({ id: i + 1, k, x: Math.round(x), y: Math.round(y), rt: 0 }); }
    w.lairs = LAIRS.map(l => Object.assign({ fids: [], rt: 0, dead: false }, l)); for (const l of w.lairs) spawnLair(w, l);
    for (const t of TOWNS) w.nodes.push({ id: 9001 + t.id, k: 'agua', x: t.x + 6, y: t.y + 52, rt: 0, well: 1 }); // el pozo del pueblo nunca se agota
    for (const b of w.bossSpots) spawnBoss(w, b);
    return w;
  }
  // ---- mercado entre jugadores (v3.39.1): se vende desde la mochila en el pueblo; el oro llega aunque el vendedor no esté conectado
  const MK_MAX_OWN = 5, MK_MAX = 80, MK_TTL = 3 * 86400000, MK_FEE = .05, MK_MAXP = 99999;
  const mkOf = w => w.mk || (w.mk = { list: [], pay: {}, nid: 1 });
  const mkClean = (w, now) => { const m = mkOf(w); const n0 = m.list.length; m.list = m.list.filter(l => now - l.at < MK_TTL); if (m.list.length !== n0) w.dirty = true; return m; };
  function mkList(w, f, i, price) {
    if (!f.key) return '!Necesitas una cuenta'; if (!inTown(f.x, f.y)) return '!El mercado está en el pueblo'; const m = mkClean(w, Date.now()), it = f.b.inv[i | 0]; if (!it) return '!No válido';
    price = Math.floor(+price); if (!(price >= 1 && price <= MK_MAXP)) return '!El precio va de 1 a ' + MK_MAXP;
    if (m.list.filter(l => l.key === f.key).length >= MK_MAX_OWN) return '!Solo puedes tener ' + MK_MAX_OWN + ' a la venta'; if (m.list.length >= MK_MAX) return '!El mercado está lleno';
    f.b.inv.splice(i | 0, 1); m.list.push({ id: m.nid++, key: f.key, seller: f.name, item: it, price, at: Date.now() }); w.dirty = true; f.pdirty = true; C.refresh(f); return '🏪 Pones a la venta ' + C.label(it) + ' por ' + price + ' 💰 (comisión ' + Math.round(MK_FEE * 100) + ' % al vender, dura 3 días)';
  }
  function mkBuy(w, f, id) {
    if (!inTown(f.x, f.y)) return '!El mercado está en el pueblo'; const m = mkClean(w, Date.now()), l = m.list.find(x => x.id === (id | 0)); if (!l) return '!Ya no está a la venta';
    if (l.key === f.key) return '!Es tuyo: cancélalo para recuperarlo'; if (f.b.gold < l.price) return '!Te faltan monedas'; if (f.b.inv.length >= C.MAXINV) return '!Mochila llena';
    f.b.gold -= l.price; C.giveLoot(f.b, l.item); m.list.splice(m.list.indexOf(l), 1); const net = Math.floor(l.price * (1 - MK_FEE));
    const sl = w.s.F.find(e => e.kind === 'p' && e.key === l.key && !e.dead); if (sl) { sl.b.gold += net; sl.pdirty = true; (w.mkMsg = w.mkMsg || []).push([sl.pid, '🏪 Vendiste ' + C.label(l.item) + ': +' + net + ' 💰']); } else m.pay[l.key] = Math.min(1e9, (m.pay[l.key] || 0) + net);
    w.dirty = true; f.pdirty = true; C.refresh(f); return '🏪 Compras ' + C.label(l.item) + ' por ' + l.price + ' 💰';
  }
  function mkCancel(w, f, id) {
    const m = mkClean(w, Date.now()), l = m.list.find(x => x.id === (id | 0) && x.key === f.key); if (!l) return '!No es tuyo o ya no está'; if (!inTown(f.x, f.y)) return '!El mercado está en el pueblo'; if (f.b.inv.length >= C.MAXINV) return '!Mochila llena';
    m.list.splice(m.list.indexOf(l), 1); C.giveLoot(f.b, l.item); w.dirty = true; f.pdirty = true; C.refresh(f); return '🏪 Recuperas ' + C.label(l.item);
  }
  function mkCollect(w, f) { // el oro de lo que vendiste mientras no estabas; devuelve el texto o ''
    const m = mkOf(w), g = f.key && m.pay[f.key] | 0; if (!g) return ''; delete m.pay[f.key]; f.b.gold += g; f.pdirty = true; w.dirty = true; return '🏪 Tus ventas del mercado: +' + g + ' 💰';
  }
  function mkView(w, f) { const m = mkClean(w, Date.now()); return { list: m.list.map(l => ({ id: l.id, s: l.seller, it: l.item, p: l.price, mine: l.key === f.key ? 1 : 0 })), max: MK_MAX_OWN, fee: MK_FEE }; }
  // ---- gremios (v3.39.1): hasta 8 miembros, sin fuego amigo, +10 % de experiencia y oro si un compañero está cerca
  const GD_MAX = 8, GD_COST = 500, GD_NEAR = 260;
  // ---- asedios (v3.39.1): las paredes tienen vida, se mejoran y las criaturas de los eventos las atacan
  const WALL_HP = [60, 160, 320], wallMax = b => Math.round(WALL_HP[b.wt | 0] * (b.w === 2 ? .7 : 1)), wallHp = b => b.hp == null ? wallMax(b) : b.hp;
  const UP_COST = [{ piedra: 6, madera: 2 }, { hierro: 5, piedra: 4 }], FIX_COST = { madera: 1, piedra: 1 };
  function siege(w, act, dt) {
    if (!w.blocks.size) return; const on = wevOn(w, 'luna') || wevOn(w, 'invasion') || wevOn(w, 'titan'), pls = act.filter(f => f.kind === 'p' && !f.dead);
    for (const f of act) {
      if (f.kind !== 'e' || f.dead || !(on || f.raid || f.titan) || (f.boss && !f.titan && !f.lair) || !pls.some(p => Math.hypot(p.x - f.x, p.y - f.y) < 260)) continue;
      let best = null, bd = 1e9; const tx0 = Math.floor((f.x - f.r - 8) / TS), tx1 = Math.floor((f.x + f.r + 8) / TS), ty0 = Math.floor((f.y - f.r - 8) / TS), ty1 = Math.floor((f.y + f.r + 8) / TS);
      for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) { const k = ty * BK + tx, b = w.blocks.get(k); if (!b || !b.w || (b.w === 2 && !b.lk)) continue; const d = Math.hypot(tx * TS + 8 - f.x, ty * TS + 8 - f.y); if (d < bd) { bd = d; best = [k, b]; } }
      if (!best) continue; const [k, b] = best, mx = wallMax(b), dmg = Math.max(2, (f.dmg || 5)) * .5 * (f.titan ? 3 : 1) * dt * (wevOn(w, 'invasion') ? 1.3 : 1);
      b.hp = wallHp(b) - dmg; const q = Math.max(0, Math.ceil(b.hp / mx * 10)); if (q !== b._q) { b._q = q; w.bver++; w.dirty = true; }
      if (b.hp <= 0) { b.w = 0; b.lk = 0; b.wt = 0; b.hp = undefined; w.ownN[b.own] = Math.max(0, (w.ownN[b.own] | 0) - 1); bFlush(w, k); w.bver++; w.dirty = true; w.news.push('💥 ¡Una criatura derribó una pared de ' + (b.on || '?') + '!'); }
    }
  }
  const gdOf = w => w.gd || (w.gd = { list: [], nid: 1, by: {}, inv: {} });
  const gdFind = (w, f) => { const g = gdOf(w), id = f.key && g.by[f.key]; return id ? g.list.find(x => x.id === id) || null : null; };
  // ---- bases de gremio (v3.39.1): la bandera marca un territorio de ZR casillas a la redonda
  const ZR = 8, b0wt = v => Math.max(0, Math.min(2, v | 0));
  function gdFlags(w) { // recalcula banderas y quita 'gid' a piezas que ya no pertenecen al territorio
    const G = w.gd ? w.gd.list : []; w.flg = [];
    for (const [k, b] of w.blocks) if (b.o === 6) { const g = G.find(x => x.id === b.gid); if (g) w.flg.push({ gid: g.id, tx: k % BK, ty: Math.floor(k / BK) }); else b.gid = 0; }
    for (const [k, b] of w.blocks) { if (b.o === 6 || !b.gid) continue; const g = G.find(x => x.id === b.gid), fl = w.flg.find(x => x.gid === b.gid), tx = k % BK, ty = Math.floor(k / BK);
      if (!g || !fl || !g.mem.some(m => m.k === b.own) || Math.abs(tx - fl.tx) > ZR || Math.abs(ty - fl.ty) > ZR) b.gid = 0; }
    w.bver++;
  }
  const zoneAt = (w, tx, ty) => (w.flg || []).find(x => Math.abs(tx - x.tx) <= ZR && Math.abs(ty - x.ty) <= ZR) || null;
  function gdSync(w, f) { const g = gdFind(w, f); f.gid = g ? g.id : 0; f.gtag = g ? g.tag : ''; const m = g && g.mem.find(x => x.k === f.key); if (m && m.n !== f.name) { m.n = String(f.name).slice(0, 14); w.dirty = true; } }
  function gdCreate(w, f, name, tag) {
    if (!f.key) return '!Necesitas una cuenta'; const G = gdOf(w); if (gdFind(w, f)) return '!Ya tienes gremio: sal primero';
    name = String(name || '').replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, 16); tag = String(tag || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
    if (name.length < 3) return '!El nombre necesita al menos 3 letras'; if (tag.length < 2) return '!La etiqueta necesita 2 a 4 letras o números';
    if (G.list.some(x => x.name.toLowerCase() === name.toLowerCase() || x.tag === tag)) return '!Ese nombre o etiqueta ya existe'; if (G.list.length >= 60) return '!Hay demasiados gremios';
    if (f.b.gold < GD_COST) return '!Fundar un gremio cuesta ' + GD_COST + ' 💰'; f.b.gold -= GD_COST;
    const g = { id: G.nid++, name, tag, leader: f.key, mem: [{ k: f.key, n: f.name }], at: Date.now() }; G.list.push(g); G.by[f.key] = g.id; gdSync(w, f); w.dirty = true; f.pdirty = true; w.news.push('🛡️ ' + f.name + ' fundó el gremio ' + name + ' [' + tag + ']'); return '🛡️ Fundas el gremio ' + name + ' [' + tag + ']';
  }
  function gdInvite(w, f, who) {
    const g = gdFind(w, f); if (!g) return '!No tienes gremio'; if (g.leader !== f.key) return '!Solo el líder invita'; if (g.mem.length >= GD_MAX) return '!El gremio está lleno (' + GD_MAX + ')';
    const t = w.s.F.find(e => e.kind === 'p' && !e.dead && e !== f && String(e.name).toLowerCase() === String(who || '').trim().toLowerCase()); if (!t) return '!No hay nadie conectado con ese nombre'; if (gdFind(w, t)) return '!Ya tiene gremio';
    gdOf(w).inv[t.key] = { g: g.id, t: Date.now() }; (w.gdMsg = w.gdMsg || []).push([t.pid, '🛡️ ' + f.name + ' te invita al gremio ' + g.name + ' [' + g.tag + ']: ábrelo en tu ficha para aceptar']); return '🛡️ Invitación enviada a ' + t.name;
  }
  function gdAccept(w, f) {
    const G = gdOf(w), iv = f.key && G.inv[f.key]; if (!iv || Date.now() - iv.t > 600000) { if (iv) delete G.inv[f.key]; return '!No tienes invitaciones (duran 10 minutos)'; }
    const g = G.list.find(x => x.id === iv.g); delete G.inv[f.key]; if (!g) return '!Ese gremio ya no existe'; if (g.mem.length >= GD_MAX) return '!El gremio se llenó'; if (gdFind(w, f)) return '!Ya tienes gremio';
    g.mem.push({ k: f.key, n: f.name }); G.by[f.key] = g.id; gdSync(w, f); w.dirty = true; return '🛡️ Te unes a ' + g.name + ' [' + g.tag + ']';
  }
  function gdRemove(w, g, key) { // saca a alguien; si era el líder pasa al más antiguo, y si no queda nadie el gremio se disuelve
    const G = gdOf(w); g.mem = g.mem.filter(m => m.k !== key); delete G.by[key]; for (const e of w.s.F) if (e.kind === 'p' && e.key === key) gdSync(w, e);
    if (!g.mem.length) G.list.splice(G.list.indexOf(g), 1); else if (g.leader === key) g.leader = g.mem[0].k; w.dirty = true; gdFlags(w);
  }
  function gdLeave(w, f) { const g = gdFind(w, f); if (!g) return '!No tienes gremio'; gdRemove(w, g, f.key); return '🛡️ Sales del gremio ' + g.name; }
  function gdKick(w, f, who) {
    const g = gdFind(w, f); if (!g) return '!No tienes gremio'; if (g.leader !== f.key) return '!Solo el líder expulsa'; const m = g.mem.find(x => x.n.toLowerCase() === String(who || '').trim().toLowerCase()); if (!m || m.k === f.key) return '!No válido';
    gdRemove(w, g, m.k); return '🛡️ Expulsas a ' + m.n;
  }
  function gdView(w, f) {
    const G = gdOf(w), g = gdFind(w, f), iv = f.key && G.inv[f.key], ig = iv && Date.now() - iv.t < 600000 ? G.list.find(x => x.id === iv.g) : null;
    const on = new Set(w.s.F.filter(e => e.kind === 'p').map(e => e.key));
    const tw = townAt(f.x, f.y, TOWN_R), tdat = tw && tw.id ? { id: tw.id, name: tw.name, cap: tw.cap, own: (townOwner(w, tw.id) || {}).tag || '', mine: !!g && !!w.tc && !!w.tc[tw.id] && w.tc[tw.id].gid === g.id, sg: w.sg && w.sg[tw.id] ? 1 : 0, cost: SG_COST * (tw.cap ? 3 : 1) } : null, cit = g ? Object.keys(w.tc || {}).filter(id => w.tc[id].gid === g.id).map(id => TOWNS[id].name) : [];
    return { town: tdat, cities: cit, me: g ? { name: g.name, tag: g.tag, lead: g.leader === f.key ? 1 : 0, mem: g.mem.map(m => ({ n: m.n, l: m.k === g.leader ? 1 : 0, on: on.has(m.k) ? 1 : 0 })), max: GD_MAX } : null, inv: ig ? { name: ig.name, tag: ig.tag } : null, cost: GD_COST, top: G.list.slice().sort((a, b) => b.mem.length - a.mem.length).slice(0, 8).map(x => ({ name: x.name, tag: x.tag, n: x.mem.length })) };
  }
  const sameGd = (w, a, t) => { const ga = a.kind === 'm' ? w.s.F.find(e => e.kind === 'p' && e.pid === a.own) : a, gt = t.kind === 'm' ? w.s.F.find(e => e.kind === 'p' && e.pid === t.own) : t; return !!(ga && gt && ga.gid && ga.gid === gt.gid); };
  // ---- mascotas y monturas (v3.39.1): van ligadas a tu cuenta, así que sobreviven aunque tu héroe muera
  const PETS = ['lgris', 'lobo', 'jabpiedra', 'lsomb', 'mantis', 'ospardo', 'salamandra'], PET_R = [{ n: '', m: 1, c: '#c9c5b8' }, { n: 'rara', m: 1.3, c: '#5aa9ff' }, { n: 'épica', m: 1.7, c: '#c77dff' }];
  const PET_EGG = 400, MOUNT_COST = 900, MOUNT_SPD = 1.3, PET_RESPAWN = 45;
  const cleanTrp = o => { const r = { pet: null, mount: o && o.mount ? 1 : 0, bed: o && o.bed && Number.isInteger(o.bed.tx) && Number.isInteger(o.bed.ty) && o.bed.tx > 0 && o.bed.ty > 0 && o.bed.tx < BK && o.bed.ty < BK ? { tx: o.bed.tx, ty: o.bed.ty } : null }, p = o && o.pet; if (p && PETS.includes(p.k)) r.pet = { k: p.k, r: Math.max(0, Math.min(2, p.r | 0)) }; return r; };
  const petName = pt => (SH.CREATURES[pt.k].n.split(' ')[0] + (PET_R[pt.r].n ? ' ' + PET_R[pt.r].n : ''));
  const petMinion = (w, f) => w.s.F.find(e => e.kind === 'm' && e.own === f.pid && e.pet && !e.dead);
  function petDismiss(w, f) { w.s.F = w.s.F.filter(e => !(e.kind === 'm' && e.own === f.pid && e.pet)); }
  function petSpawn(w, f) {
    const pt = f.trp && f.trp.pet; if (!pt || !f.petOn || f.dead || petMinion(w, f)) return; const r = PET_R[pt.r], m = C._i.mkMinion(w.s, f, pt.k);
    m.maxHp *= r.m * 1.15; m.hp = m.maxHp; m.dmg *= r.m; m.name = petName(pt); m.comp = 1; m.pet = 1; m.spd *= 1.12; w.s.F.push(m); return m;
  }
  function petEgg(w, f) {
    if (!f.key) return '!Necesitas una cuenta'; if (!inTown(f.x, f.y)) return '!Los huevos se compran en el pueblo'; if (f.b.gold < PET_EGG) return '!Un huevo cuesta ' + PET_EGG + ' 💰';
    f.b.gold -= PET_EGG; const rr = w.s.rng(), r = rr < .1 ? 2 : rr < .4 ? 1 : 0, k = PETS[Math.floor(w.s.rng() * PETS.length)]; f.trp = f.trp || cleanTrp(); f.trp.pet = { k, r }; f.petOn = 1; petDismiss(w, f); f.petCd = 0; f.pdirty = true; f.trpDirty = true;
    return '🥚 ¡Del huevo nace ' + petName(f.trp.pet) + '! Te seguirá y peleará a tu lado' + (r === 2 ? ' (¡épica!)' : r === 1 ? ' (rara)' : '');
  }
  function petToggle(w, f) { if (!f.trp || !f.trp.pet) return '!No tienes mascota: compra un huevo en el pueblo'; f.petOn = f.petOn ? 0 : 1; if (!f.petOn) petDismiss(w, f); else f.petCd = 0; return f.petOn ? '🐾 Llamas a tu mascota' : '🐾 Tu mascota descansa'; }
  function mountBuy(w, f) {
    if (!f.key) return '!Necesitas una cuenta'; f.trp = f.trp || cleanTrp(); if (f.trp.mount) return '!Ya tienes montura'; if (!inTown(f.x, f.y)) return '!Las monturas se compran en el pueblo'; if (f.b.gold < MOUNT_COST) return '!Una montura cuesta ' + MOUNT_COST + ' 💰';
    f.b.gold -= MOUNT_COST; f.trp.mount = 1; f.pdirty = true; f.trpDirty = true; return '🐎 ¡Compras una montura! Súbete desde tu ficha: +30 % de velocidad hasta que te hieran';
  }
  function mountToggle(w, f) { if (!f.trp || !f.trp.mount) return '!No tienes montura'; f.mnt = f.mnt ? 0 : 1; f.mntHp = f.hp; return f.mnt ? '🐎 Montas: +30 % de velocidad, pero un golpe te derriba' : '🐎 Desmontas'; }
  function petTick(w, f, dt) { // la mascota reaparece sola 45 s después de caer; la montura se pierde al recibir daño
    if (f.mnt) { if (f.dead || f.hp < f.mntHp - .01) { f.mnt = 0; if (!f.dead) (w.mnt = w.mnt || []).push([f.pid, '🐎 ¡Te derriban de la montura!']); } f.mntHp = f.hp; }
    if (f.mnt) f.spd = f.d.spd * MOUNT_SPD;
    if (!f.trp || !f.trp.pet || !f.petOn || f.dead) return; if (petMinion(w, f)) { f.petCd = PET_RESPAWN; return; }
    f.petCd = (f.petCd === undefined ? 0 : f.petCd) - dt; if (f.petCd <= 0) { petSpawn(w, f); f.petCd = PET_RESPAWN; }
  }
  const serialize = w => ({ ver: 2, tc: Object.keys(w.tc || {}).map(id => [+id, w.tc[id].gid, w.tc[id].since, w.tc[id].seen]), gd: w.gd ? { list: w.gd.list, nid: w.gd.nid } : undefined, mk: w.mk ? { list: w.mk.list, pay: w.mk.pay, nid: w.mk.nid } : undefined, tombs: w.tombs.filter(t => t.kind === 'tomb').map(t => ({ x: Math.round(t.x), y: Math.round(t.y), name: t.name, cls: t.cls, lvl: t.lvl, by: t.by, items: t.items, gold: t.gold, mats: t.mats, age: Math.round(w.s.t - t.t0) })), cem: w.cem.slice(-50), hof: w.hof.slice(0, 10), owners: w.owners, blocks: [...w.blocks].map(([k, b]) => [k, b.f, b.w, b.r, b.o, b.lk, b.own, b.on, b.ch, b.o === 5 ? b.g : undefined, b.gid || undefined, b.wt || undefined, b.hp != null && b.w ? Math.round(b.hp) : undefined]), bases: w.bases.map(b => ({ key: b.key, own: b.own, x: Math.round(b.x), y: Math.round(b.y), lv: b.lv, mats: b.mats, seen: b.seen })) });

  function spawnBoss(w, b) {
    const s = w.s, E = Math.round(lvlAt(b.x, b.y)) + 4, f = I.mkEnemy(s, b.id, E, b.x, b.y, true, false); f.home = { x: b.x, y: b.y }; f.name = '👑 ' + f.name; s.F.push(f); b.fid = f.id; b.rt = 0; return f;
  }
  // ---- reclamar ciudades (v3.39.1): el líder del gremio inicia un asedio en la plaza; si sus miembros vencen las 3 oleadas y al capitán, la ciudad es del gremio
  const SG_WAVES = [[0, 4], [50, 6], [100, 4]], SG_END = 330, SG_COST = 300, SG_CD = 900, TC_IDLE = 10 * 86400000, TRIB_EVERY = 300, TRIB = 40;
  const townOwner = (w, id) => { const o = w.tc && w.tc[id]; return o ? (w.gd ? w.gd.list.find(g => g.id === o.gid) : null) || null : null; };
  function claimStart(w, f) {
    const tw = townAt(f.x, f.y, TOWN_R); if (!tw) return '!Ve a una ciudad del mapa'; if (tw.id === 0) return '!El pueblo inicial es de todos: no se reclama';
    const g = gdFind(w, f); if (!g) return '!Necesitas un gremio'; if (g.leader !== f.key) return '!Solo el líder del gremio reclama ciudades';
    if (Math.hypot(f.x - tw.x, f.y - tw.y) > 150) return '!Ve a la plaza (el centro de la ciudad)';
    const own = townOwner(w, tw.id); if (own && own.id === g.id) return '!Esta ciudad ya es de tu gremio'; w.sg = w.sg || {}; w.sgCd = w.sgCd || {};
    if (w.sg[tw.id]) return '!Ya hay un asedio aquí'; if ((w.sgCd[tw.id] || 0) > Date.now()) return '!La ciudad aún se defiende: espera ' + Math.ceil((w.sgCd[tw.id] - Date.now()) / 60000) + ' min';
    const near = w.s.F.filter(e => e.kind === 'p' && !e.dead && e.gid === g.id && Math.hypot(e.x - tw.x, e.y - tw.y) < 260).length; if (near < 2) return '!Hacen falta al menos 2 miembros de tu gremio en la ciudad';
    const cost = SG_COST * (tw.cap ? 3 : 1); if (f.b.gold < cost) return '!Reclamar esta ciudad cuesta ' + cost + ' 💰'; f.b.gold -= cost;
    w.sg[tw.id] = { id: tw.id, gid: g.id, t0: w.s.t, wv: 0, fids: [], ok: w.s.t, boss: 0, own: own ? own.id : 0 }; w.news.push('🏰 ¡' + g.name + ' [' + g.tag + '] asedia ' + tw.name + (own ? ' (de ' + own.name + ')' : '') + '!'); w.dirty = true;
    return '🏰 ¡Asedio! Sobrevivan a las 3 oleadas y venzan al capitán de ' + tw.name;
  }
  function townTick(w, dt) {
    const s = w.s, now = Date.now(); w.tc = w.tc || {};
    for (const id in w.sg || {}) {
      const sg = w.sg[id], tw = TOWNS[id], g = w.gd && w.gd.list.find(x => x.id === sg.gid), t = s.t - sg.t0, pls = s.F.filter(e => e.kind === 'p' && !e.dead && g && e.gid === g.id && Math.hypot(e.x - tw.x, e.y - tw.y) < 330);
      const base = Math.max(tw.cap ? 16 : 10, Math.round(lvlAt(tw.x + TOWN_R + 30, tw.y))), mul = (tw.cap ? 1.5 : 1) * (sg.own ? 1.3 : 1);
      while (sg.wv < SG_WAVES.length && t >= SG_WAVES[sg.wv][0]) {
        const n = Math.ceil(SG_WAVES[sg.wv][1] * mul), E = base + sg.wv * 2, bio = biomeOf(tw.x + TOWN_R + 30, tw.y);
        for (let i = 0; i < n; i++) { const a = s.rng() * 6.283, x = tw.x + Math.cos(a) * 235, y = tw.y + Math.sin(a) * 235, ei = pickFoe(s, E, bio); if (!ei) continue; const e = I.mkEnemy(s, ei, E, x, y, false, sg.wv > 0); e.siege = tw.id; s.F.push(e); sg.fids.push(e.id); }
        if (sg.wv === SG_WAVES.length - 1) { const a = s.rng() * 6.283, b = I.mkEnemy(s, 'coloso', E + 4, tw.x + Math.cos(a) * 235, tw.y + Math.sin(a) * 235, true, false); b.siege = tw.id; b.name = '🏰 Capitán de ' + tw.name; s.F.push(b); sg.fids.push(b.id); sg.boss = b.id; }
        w.news.push('⚔️ ' + tw.name + ': oleada ' + (sg.wv + 1) + ' de ' + SG_WAVES.length); sg.wv++;
      }
      if (pls.length) sg.ok = s.t; const alive = s.F.some(e => e.siege === tw.id && !e.dead), won = sg.wv >= SG_WAVES.length && !alive, lost = !g || t > SG_END || s.t - sg.ok > 25;
      if (won) { w.tc[id] = { gid: g.id, since: now, seen: now }; w.news.push('🏰 ¡' + g.name + ' [' + g.tag + '] conquistó ' + tw.name + '!'); for (const e of pls) { e.b.gold += 100; } delete w.sg[id]; w.sgCd = w.sgCd || {}; w.sgCd[id] = now + 120000; w.dirty = true; }
      else if (lost) { s.F = s.F.filter(e => e.siege !== tw.id); w.news.push('🛡️ ' + tw.name + ' resistió el asedio'); delete w.sg[id]; w.sgCd = w.sgCd || {}; w.sgCd[id] = now + SG_CD * 1000; w.dirty = true; }
    }
    w.tcT = (w.tcT || 0) + dt; if (w.tcT < 5) return; w.tcT = 0;
    for (const id in w.tc) { const o = w.tc[id], g = w.gd && w.gd.list.find(x => x.id === o.gid), tw = TOWNS[id]; if (!g || now - o.seen > TC_IDLE) { delete w.tc[id]; w.news.push('🏚️ ' + tw.name + ' quedó sin dueño'); w.dirty = true; continue; } if (s.F.some(e => e.kind === 'p' && !e.dead && e.gid === g.id && inTown(e.x, e.y) && townAt(e.x, e.y) === tw)) o.seen = now; }
    w.trT = (w.trT || 0) + 5; if (w.trT >= TRIB_EVERY) { w.trT = 0; const by = {}; for (const id in w.tc) { const o = w.tc[id]; by[o.gid] = (by[o.gid] || 0) + (TOWNS[id].cap ? 3 : 1); }
      for (const gid in by) { const g = w.gd.list.find(x => x.id === +gid), pay = TRIB * Math.min(6, by[gid]); if (!g) continue; let n = 0; for (const e of s.F) if (e.kind === 'p' && !e.dead && e.gid === g.id) { e.b.gold += pay; e.pdirty = true; n++; } if (n) w.news.push('💰 Las ciudades de ' + g.name + ' pagan ' + pay + ' 💰 a cada miembro conectado'); } }
  }
  function spawnLair(w, l) { // un jefe con su escolta de élites, siempre en el mismo sitio
    const s = w.s, base = Math.round(lvlAt(l.x, l.y)); l.dead = false; l.rt = 0; l.fids = [];
    const b = I.mkEnemy(s, l.id, base + 3, l.x, l.y, true, false); b.lair = l.id; b.home = { x: l.x, y: l.y }; b.name = '💀 ' + b.name; s.F.push(b); l.fids.push(b.id);
    for (let i = 0; i < 5; i++) { const a = i * 1.2566 + s.rng(), E = Math.max(1, base + 1), id = pickFoe(s, E); if (!id) continue; let ex = l.x + Math.cos(a) * 48, ey = l.y + Math.sin(a) * 48; if (isWater(ex, ey)) { ex = l.x + Math.cos(a) * 10; ey = l.y + Math.sin(a) * 10; } const e = I.mkEnemy(s, id, E, ex, ey, false, true); e.lair = l.id; s.F.push(e); l.fids.push(e.id); }
  }
  function pickFoe(s, lvl, bio) {
    const maxMin = 1 + (lvl - 1) / 1.25, all = Object.keys(C.FOES).filter(k => SH.CREATURES[k] && C.FOES[k].min <= maxMin), bp = bio && BIO[bio] ? all.filter(k => BIO[bio].foes.includes(k)) : [], pool = bp.length ? bp : all;
    return pool[Math.floor(s.rng() * pool.length)];
  }
  function spawnNear(w, f) { // una criatura nueva a 220–330 px de un jugador, nunca dentro del pueblo
    const s = w.s, z = zoneOf(f.x, f.y); if (z.id === 'pueblo') return;
    let n = 0; for (const e of s.F) if (e.team === 1 && !e.dead && !e.boss && !e.lair && Math.abs(e.x - f.x) < 380 && Math.abs(e.y - f.y) < 380) n++;
    const night = isNight(s.t); if (n >= Math.round((CAPS[z.id] || 5) * (night ? 1.6 : 1) * (wevOn(w, 'luna') ? 1.8 : 1))) return;
    for (let k = 0; k < 6; k++) {
      const a = s.rng() * 6.283, d = 220 + s.rng() * 110, x = f.x + Math.cos(a) * d, y = f.y + Math.sin(a) * d;
      if (x < 20 || y < 20 || x > WW - 20 || y > WH - 20 || isWater(x, y) || townAt(x, y, TOWN_R + 40) || w.fires.some(fr => Math.hypot(fr.x - x, fr.y - y) < FIRE_SAFE) || w.bases.some(b => Math.hypot(b.x - x, b.y - y) < BASE_SAFE)) continue;
      const base = lvlAt(x, y) + (night ? 1.5 : 0), E = Math.max(1, Math.round(base + (s.rng() * 3 - 1.5))), id = pickFoe(s, E, biomeOf(x, y)); if (!id) return;
      const eb = wevOn(w, 'luna') ? 2.5 : 1, el = zoneOf(x, y).id !== 'pradera' ? s.rng() < (zoneOf(x, y).pvp ? .07 : .04) * (night ? 2.5 : 1) * eb : s.rng() < .02 * (night ? 2.5 : 1) * eb;
      s.F.push(I.mkEnemy(s, id, E, x, y, false, el)); return;
    }
  }
  const itemFrom = (s, lvl, boost) => {
    const q = clamp(Math.floor(lvl / 6) + boost + (s.rng() < .3 ? 1 : 0) - (s.rng() < .3 ? 1 : 0), 0, C.TIERS.length - 1), r = s.rng();
    return r < .3 ? { t: 'w', k: C.WEAPON_KINDS[Math.floor(s.rng() * C.WEAPON_KINDS.length)], q } : r < .72 ? { t: 'g', k: C.GEAR_SLOTS[Math.floor(s.rng() * C.GEAR_SLOTS.length)], q } : r < .9 ? (() => { const ks = Object.keys(C.ACC); return { t: 'a', k: ks[Math.floor(s.rng() * ks.length)], q }; })() : { t: 's', k: 'escudo', q };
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
      const mu = (biomeOf(t.x, t.y) === 'cenizas' ? 1.25 : 1) * (wevOn(w, 'luna') ? 1.5 : 1) * (t.raid ? 2 : 1) * (f.gid && s.F.some(o => o !== f && o.kind === 'p' && !o.dead && o.gid === f.gid && Math.hypot(o.x - f.x, o.y - f.y) < GD_NEAR) ? 1.1 : 1); I.gainXp(s, f, t.xpv * mu * (1 + C.accVal(f.b, 'xp')) * (near ? 1 : .35)); f.b.gold += Math.round(t.xpv * mu * (1 + C.accVal(f.b, 'oro')) * (near ? .9 : .45)); f.pdirty = true;
      for (const q of f.q) if (q.p < q.n && ((q.t === 'caza' && q.k === t.eid) || (q.t === 'guarida' && t.lair === q.k && t.boss))) q.p++;
    }
    if (k && t.titan) { k.ap = k.ap || { k: 0, b: 0, l: 0, q: 0 }; k.ap.l += 2; w.news.push('🌋 ' + k.name + ' acabó con el Titán'); } else if (k && t.boss) w.news.push('⚔️ ' + k.name + ' derrotó a ' + t.name.replace(/^[^ ]+ /, ''));
    if (k) { k.kills++; const ap = k.ap = k.ap || { k: 0, b: 0, l: 0, q: 0 }; ap.k++; if (t.boss) ap.b++; if (t.lair && t.boss) ap.l++; if (s.rng() < (t.boss ? 1 : t.elite ? .6 : .35)) { addMat(k, 'carne', t.boss ? 3 : 1 + (s.rng() < .3 ? 1 : 0)); k.pdirty = true; } }
    const items = [], n = t.titan ? 8 : t.lair && t.boss ? 4 : t.boss ? 3 : 1;
    if (t.boss || s.rng() < (t.elite ? .4 : .1)) for (let i = 0; i < n; i++) items.push(itemFrom(s, t.lvl, t.boss ? 1 : 0));
    if (items.length) addBag(w, t.x, t.y, items, t.boss ? Math.round(t.xpv * 2) : 0, t.lair && t.boss ? 'Cofre' : 'Botín', t.lair && t.boss ? 600 : 0, t.lair && t.boss ? { hierro: 4 + Math.floor(s.rng() * 4), madera: 3, piedra: 3 } : null);
    if (t.lair && t.boss) { const l = w.lairs.find(x => x.id === t.lair); if (l) { l.dead = true; l.rt = LAIR_RESPAWN; } }
    const b = w.bossSpots.find(x => x.fid === t.id); if (b) { b.fid = 0; b.rt = BOSS_RESPAWN; w.dirty = true; }
  }
  function gearOf(b) { // todo lo que lleva un personaje, para la tumba
    const it = [{ t: 'w', k: b.w.k, q: b.w.t }]; if (b.sh !== null && b.sh >= 0) it.push({ t: 's', k: 'escudo', q: b.sh });
    for (const k of C.GEAR_SLOTS) if (b.g[k] >= 0) it.push({ t: 'g', k, q: b.g[k] });
    for (const sl of C.ACC_SLOTS) if (b.ac && b.ac[sl]) it.push({ t: 'a', k: b.ac[sl].k, q: b.ac[sl].q });
    for (const o of b.inv) it.push({ t: o.t, k: o.k, q: o.q });
    return it;
  }
  function join(w, pid, name, build, tmpPos, extra) {
    const s = w.s, f = I.mkPlayer(s, pid, name, build, pid + 2); let sx = CX, sy = CY + 40; for (let k = 0; k < 40; k++) { const a = s.rng() * 6.283, r = 20 + s.rng() * 50, x = CX + Math.cos(a) * r, y = CY + Math.sin(a) * r; if (!blockedAt(x, y, 8)) { sx = x; sy = y; break; } }
    f.x = tmpPos ? tmpPos.x : sx; f.y = tmpPos ? tmpPos.y : sy; f.mats = cleanMats(extra && extra.mats); f.sv = cleanSv(extra && extra.sv); f.q = cleanQ(extra && extra.q); f.qd = cleanQd(extra && extra.qd); f.of = cleanOf(extra && extra.of); f.trp = cleanTrp(extra && extra.trp); f.petOn = 1; f.key = extra && extra.key ? String(extra.key) : ''; f.cos = extra && extra.cos ? { a: String(extra.cos.a || ''), c: String(extra.cos.c || '') } : { a: '', c: '' }; f.al = extra && extra.al | 0; f.inv = 2; f.hurtT = -99; f._tk = 0; f.t0 = s.t; s.F.push(f); return f;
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
    if (n.k === 'cactus') { f.sv.s = Math.min(100, f.sv.s + 25); n.rt = s.t + nt.rs; f.pdirty = true; return '🌵 Bebes la savia del cactus'; }
    if ((f.mats[nt.m] | 0) >= MAT_CAP) return 'No puedes llevar más ' + nt.m;
    const tr = n.k === 'roca' || n.k === 'hierro' ? 'm' : 'r', lv = ofLvl((f.of || {})[tr]), bon = n.k === 'bayas' || n.k === 'arbol' || n.k === 'roca' ? Math.floor(lv / 3) : Math.floor(lv / 4);
    const q = nt.n[0] + Math.floor(s.rng() * (nt.n[1] - nt.n[0] + 1)) + bon; addMat(f, nt.m, q); n.rt = s.t + nt.rs; f.pdirty = true; return nt.e + ' +' + q + ' ' + nt.m + (bon ? ' (oficio +' + bon + ')' : '') + ofGain(f, tr, n.k === 'hierro' ? 3 : 2);
  }
  function eat(f, k) {
    const e = EAT[k]; if (!e || (f.mats[k] | 0) < 1) return 'No tienes eso'; if (f.sv.h >= 99) return 'No tienes hambre';
    f.mats[k]--; if (!f.mats[k]) delete f.mats[k]; f.sv.h = Math.min(100, f.sv.h + e.h + (k === 'asada' ? 2 * (ofLvl((f.of || {}).c) - 1) : 0)); if (e.hp) f.hp = Math.min(f.maxHp, f.hp + f.maxHp * e.hp); f.pdirty = true; return 'Comes ' + k + (k === 'carne' ? ' cruda (mejor asada en una fogata)' : '');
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
      if (townAt(f.x, f.y, TOWN_R + 70)) return '!Constrúyelo más lejos del pueblo'; if (f.x < 60 || f.y < 60 || f.x > WW - 60 || f.y > WH - 60) return '!Muy cerca del borde';
      if (w.bases.some(x => Math.hypot(x.x - f.x, x.y - f.y) < BASE_GAP)) return '!Hay otro refugio demasiado cerca';
      if (!hasMats(f, BASE_COST)) return '!Necesitas 25 madera, 25 piedra y 6 hierro'; takeMats(f, BASE_COST);
      w.bases.push({ id: w.nid++, key: f.key, own: f.name, x: Math.round(f.x), y: Math.round(f.y), lv: 1, mats: {}, seen: Date.now() }); w.dirty = true; f.pdirty = true;
      w.news.push('🏕️ ' + f.name + ' levantó un refugio'); return '🏕️ Levantas tu refugio: cura, aleja criaturas y guarda materiales (solo tú)';
    }
    if (R[0] === 'asar') {
      if (!w.fires.some(fr => Math.hypot(fr.x - f.x, fr.y - f.y) < FIRE_R)) return '!Acércate a una fogata'; const n = f.mats.carne | 0; if (!n) return '!No tienes carne';
      delete f.mats.carne; const lv = ofLvl((f.of || {}).c); let ex = 0; for (let i = 0; i < n; i++) if (w.s.rng() < .06 * (lv - 1)) ex++;
      addMat(f, 'asada', n + ex); f.pdirty = true; return '🍖 Asas ' + n + ' carne' + (ex ? ' (+' + ex + ' de más por tu oficio)' : '') + ofGain(f, 'c', 2 * n);
    }
    if (R[0] === 'forja') {
      if (!inTown(f.x, f.y) && !nearBlk(w, f, 4, 46)) return '!La herrería está en el pueblo (o en tu forja)'; const q = +R[R.length - 1]; if (!FORGE_Q.includes(q)) return '!No válido';
      let item; if (R[1] === 'arma') { if (b.w.t >= q) return '!Ya tienes un arma igual o mejor'; item = { t: 'w', k: b.w.k, q }; }
      else if (R[1] === 'pieza' && C.GEAR_SLOTS.includes(R[2])) { if (b.g[R[2]] >= q) return '!Ya tienes esa pieza igual o mejor'; item = { t: 'g', k: R[2], q }; } else return '!No válido';
      const c = forgeCost(q, (f.of || {}).h); if (!hasMats(f, c)) return '!Faltan materiales'; if (b.inv.length >= C.MAXINV) return '!Mochila llena';
      takeMats(f, c); C.giveLoot(b, item); C.refresh(f); f.pdirty = true; return '⚒️ Fabricas ' + C.label(item) + ofGain(f, 'h', 5 * q);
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
  const floorOf = (w, tx, ty, key, gid) => { const b = bTile(w, tx, ty); return !!b && !!b.f && (b.own === key || (!!gid && b.gid === gid)); };
  const piecesOf = (w, key) => w.ownN[key] | 0;
  const refund = (f, c) => { for (const k in c) { const n = Math.floor(c[k] * .6); if (n > 0) addMat(f, k, n); } };
  function build(w, f, o, kind, tx, ty, reach) { // devuelve texto ('!' al inicio = error)
    const key = f.key; if (!key) return '!Necesitas una cuenta'; tx |= 0; ty |= 0; if (tx < 1 || ty < 1 || tx >= BK - 1 || ty >= BK - 1) return '!Fuera del mapa';
    const cx = tx * TS + TS / 2, cy = ty * TS + TS / 2; if (Math.hypot(cx - f.x, cy - f.y) > (reach || REACH)) return '!Está muy lejos: acércate'; if (townAt(cx, cy, TOWN_R)) return '!No se puede construir dentro de la zona del pueblo';
    const k = ty * BK + tx; let b = w.blocks.get(k); const zn = zoneAt(w, tx, ty), gAt = zn && w.gd.list.find(x => x.id === zn.gid), mem = !!zn && !!f.gid && f.gid === zn.gid;
    if (zn && !mem) return '!Territorio del gremio ' + (gAt ? gAt.name : '?') + ': no puedes construir aquí';
    if (b && b.own !== key && !(mem && b.gid === f.gid)) return '!Ese terreno es de otro jugador'; w.owners[key] = Date.now();
    let flagGone = 0; const solidNew = kind === 'pared' || kind === 'cofre' || kind === 'ventana';
    if (o === 'remove') {
      if (!b) return '!No hay nada que recoger'; let c, name;
      if (b.own !== key && !(gAt && gAt.leader === key)) return '!Solo su dueño o el líder del gremio recoge esa pieza';
      if (b.r) { b.r = 0; c = PIECES.techo; name = 'techo'; } else if (b.o) { if (b.lk) { b.lk = 0; refund(f, PIECES.candado); name = 'candado'; c = null; } else { if (b.o === 1) { if (b.ch && (Object.keys(b.ch.mats).length || b.ch.items.length)) addBag(w, cx, cy, b.ch.items, 0, 'Cofre abierto', 600, b.ch.mats); b.ch = null; c = PIECES.cofre; name = 'cofre'; } else { if (b.o === 3 || b.o === 4 || b.o === 5 || b.o === 6) { name = b.o === 3 ? 'cama' : b.o === 4 ? 'forja' : b.o === 5 ? 'huerto' : 'bandera'; c = PIECES[name]; b.g = 0; if (b.o === 6) { b.gid = 0; flagGone = 1; } } else { c = PIECES.fogata; name = 'fogata'; const i = w.fires.findIndex(x => x.blk === k); if (i >= 0) w.fires.splice(i, 1); } } b.o = 0; } }
      else if (b.w) { if (b.w === 2 && b.lk) { b.lk = 0; refund(f, PIECES.candado); name = 'candado'; c = null; } else { c = b.w === 1 ? PIECES.pared : b.w === 2 ? PIECES.puerta : PIECES.ventana; name = b.w === 1 ? 'pared' : b.w === 2 ? 'puerta' : 'ventana'; b.w = 0; } }
      else { b.f = 0; c = PIECES.suelo; name = 'suelo'; }
      if (!b.w) { b.wt = 0; b.hp = undefined; }
      if (c) { refund(f, c); w.ownN[b.own] = Math.max(0, (w.ownN[b.own] | 0) - 1); } bFlush(w, k); if (flagGone) gdFlags(w); w.bver++; w.dirty = true; f.pdirty = true; return '♻️ Recoges ' + name;
    }
    if (kind === 'mejorar') {
      if (!b || !b.w) return '!Apunta a una pared, puerta o ventana tuya'; const mx = wallMax(b), tier = b.wt | 0;
      if (wallHp(b) < mx - .5) { if (!hasMats(f, FIX_COST)) return '!Faltan materiales (1 madera, 1 piedra)'; takeMats(f, FIX_COST); b.hp = undefined; b._q = 10; w.bver++; w.dirty = true; f.pdirty = true; return '🔧 Reparas la pieza'; }
      if (tier >= 2) return '!Ya es de hierro: no se puede mejorar más'; const c = UP_COST[tier]; if (!hasMats(f, c)) return '!Faltan materiales (' + Object.keys(c).map(m => c[m] + ' ' + m).join(', ') + ')';
      takeMats(f, c); b.wt = tier + 1; b.hp = undefined; w.bver++; w.dirty = true; f.pdirty = true; return '⬆️ Mejoras a ' + (tier ? 'hierro' : 'piedra') + ': aguanta ' + wallMax(b) + ' de daño';
    }
    if (kind === 'candado') { if (!b) return '!Ponlo sobre tu puerta o tu cofre'; if (b.lk) return '!Ya tiene candado'; if (!(b.w === 2 || b.o === 1)) return '!El candado va en una puerta o en un cofre'; }
    else if (!PIECES[kind]) return '!No válido';
    if (!hasMats(f, PIECES[kind])) return '!Faltan materiales (' + Object.keys(PIECES[kind]).map(m => PIECES[kind][m] + ' ' + m).join(', ') + ')';
    if (kind !== 'candado' && !(kind === 'puerta' || kind === 'ventana')) { if (piecesOf(w, key) >= MAX_OWN) return '!Llegaste al límite de ' + MAX_OWN + ' piezas'; if (w.blocks.size >= MAX_WORLD && !b) return '!El mundo ya no admite más construcciones'; }
    if (solidNew && w.s.F.some(e => !e.dead && (e.kind === 'p' || e.kind === 'e' || e.kind === 'm') && Math.hypot(e.x - cx, e.y - cy) < TS * .5 + e.r)) return '!Hay alguien en esa casilla';
    const nb = b || { f: 0, w: 0, r: 0, o: 0, lk: 0, own: key, on: f.name, ch: null }; let add = 1;
    if (kind === 'suelo') { if (nb.f) return '!Ya hay suelo'; nb.f = 1; }
    else if (kind === 'pared') { if (nb.w || nb.o) return '!Ya hay algo ahí'; if (![[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]].some(([dx, dy]) => floorOf(w, tx + dx, ty + dy, key, f.gid))) return '!Primero el suelo: las paredes van junto a tu suelo'; nb.w = 1; }
    else if (kind === 'puerta' || kind === 'ventana') { if (nb.w !== 1) return '!Se coloca sobre una pared tuya'; nb.w = kind === 'puerta' ? 2 : 3; add = 0; }
    else if (kind === 'techo') { if (!nb.f) return '!El techo va sobre tu suelo'; if (nb.r) return '!Ya hay techo'; nb.r = 1; }
    else if (kind === 'cama' || kind === 'forja' || kind === 'huerto') { if (nb.w || nb.o) return '!Ya hay algo ahí'; if (kind === 'cama' && !nb.f) return '!La cama va sobre tu suelo'; nb.o = kind === 'cama' ? 3 : kind === 'forja' ? 4 : 5; if (kind === 'huerto') nb.g = Date.now(); }
    else if (kind === 'bandera') {
      const g = gdFind(w, f); if (!g) return '!Necesitas un gremio'; if (g.leader !== key) return '!Solo el líder del gremio pone la bandera'; if (nb.w || nb.o) return '!Ya hay algo ahí';
      if (!w.flg) w.flg = []; if (w.flg.some(x => x.gid === g.id)) return '!Tu gremio ya tiene bandera (recógela para moverla)'; if (w.flg.some(x => Math.max(Math.abs(x.tx - tx), Math.abs(x.ty - ty)) <= 2 * ZR)) return '!Hay otra bandera demasiado cerca';
      for (const [bk, x] of w.blocks) if (bk !== k && x.own !== key && !g.mem.some(m => m.k === x.own) && Math.abs(bk % BK - tx) <= ZR && Math.abs(Math.floor(bk / BK) - ty) <= ZR) return '!Hay construcciones de otros jugadores dentro del territorio';
      nb.o = 6; nb.gid = g.id; w.blocks.set(k, nb); w.flg.push({ gid: g.id, tx, ty }); takeMats(f, PIECES.bandera); w.ownN[key] = (w.ownN[key] | 0) + 1; gdFlags(w); for (const [bk, x] of w.blocks) if (x.o !== 6 && g.mem.some(m => m.k === x.own) && Math.abs(bk % BK - tx) <= ZR && Math.abs(Math.floor(bk / BK) - ty) <= ZR) x.gid = g.id; w.dirty = true; f.pdirty = true;
      return '🚩 ¡Bandera puesta! Territorio de ' + g.name + ': ' + (2 * ZR + 1) + '×' + (2 * ZR + 1) + ' casillas, solo para tu gremio';
    }
    else if (kind === 'fogata' || kind === 'cofre') { if (nb.w || nb.o) return '!Ya hay algo ahí'; if (kind === 'cofre') { let n = 0; for (const x of w.blocks.values()) if (x.o === 1 && x.own === key) n++; if (n >= MAX_CHESTS) return '!Máximo ' + MAX_CHESTS + ' cofres'; nb.o = 1; nb.ch = { mats: {}, items: [] }; } else { nb.o = 2; w.fires.push({ id: w.fid++, x: cx, y: cy, t1: Infinity, own: 0, blk: k }); } }
    else if (kind === 'candado') { nb.lk = 1; add = 0; }
    if (b && b.own !== key) add = 0; if (mem && !nb.gid) nb.gid = f.gid; takeMats(f, PIECES[kind]); if (!b) w.blocks.set(k, nb); if (add) w.ownN[key] = (w.ownN[key] | 0) + 1; w.bver++; w.dirty = true; f.pdirty = true;
    return kind === 'candado' ? '🔒 Candado puesto: solo tú podrás pasar o abrir' : '🔨 Colocas ' + kind;
  }
  // ---- construcción cómoda y casa útil (v3.39.1)
  const REACH_AREA = 190, AREA_MAX = 15, FARM_MS = 240000, FARM_CAP = 3, SLEEP_CD = 60;
  function areaTiles(kind, x0, y0, x1, y1) { // casillas de un rectángulo: relleno (suelo, techo, recoger) o solo el borde (pared)
    if (!['suelo', 'techo', 'pared', 'recoger'].includes(kind)) return []; [x0, x1] = [Math.min(x0 | 0, x1 | 0), Math.max(x0 | 0, x1 | 0)]; [y0, y1] = [Math.min(y0 | 0, y1 | 0), Math.max(y0 | 0, y1 | 0)];
    if (x1 - x0 >= AREA_MAX || y1 - y0 >= AREA_MAX) return null; const out = [];
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (kind !== 'pared' || x === x0 || x === x1 || y === y0 || y === y1) out.push([x, y]); return out;
  }
  function buildArea(w, f, kind, x0, y0, x1, y1) {
    const ts = areaTiles(kind, x0, y0, x1, y1); if (ts === null) return '!El área es demasiado grande (máx. ' + AREA_MAX + '×' + AREA_MAX + ')'; if (!ts.length) return '!Esa pieza no se coloca por área';
    let ok = 0, fail = 0, why = ''; for (const [tx, ty] of ts) { const r = build(w, f, kind === 'recoger' ? 'remove' : 'place', kind === 'recoger' ? '' : kind, tx, ty, REACH_AREA); if (r[0] !== '!') ok++; else if (!/No hay nada/.test(r)) { fail++; why = why || r.slice(1); if (/Faltan materiales|límite|ya no admite/.test(r)) break; } }
    if (!ok) return '!' + (why || 'No hay nada que hacer ahí'); return (kind === 'recoger' ? '♻️ Recoges ' : '🔨 Colocas ') + ok + (kind === 'recoger' ? ' piezas' : ' de ' + kind) + (fail ? ' (' + fail + ' no se pudieron: ' + why + ')' : '');
  }
  function nearBlk(w, f, o, range) { // tu bloque de ese tipo más cercano (cama, forja, huerto)
    const px = Math.floor(f.x / TS), py = Math.floor(f.y / TS); let best = null, bd = range || 40;
    for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const k = (py + dy) * BK + px + dx, b = w.blocks.get(k); if (!b || b.o !== o || b.own !== f.key) continue; const d = Math.hypot((px + dx) * TS + TS / 2 - f.x, (py + dy) * TS + TS / 2 - f.y); if (d < bd) { bd = d; best = { k, b, tx: px + dx, ty: py + dy }; } }
    return best;
  }
  function sleepBed(w, f) {
    const n = nearBlk(w, f, 3); if (!n) return '!Acércate a tu cama'; const s = w.s; if (f.slpT != null && s.t - f.slpT < SLEEP_CD) return '!Aún no tienes sueño (' + Math.ceil(SLEEP_CD - (s.t - f.slpT)) + ' s)';
    if (s.F.some(e => e.team !== f.team && !e.dead && e.kind === 'e' && Math.hypot(e.x - f.x, e.y - f.y) < 160)) return '!Hay criaturas cerca: no puedes dormir';
    f.slpT = s.t; f.hp = f.maxHp; f.stam = f.maxSt; f.sv.h = Math.max(0, f.sv.h - 8); f.sv.s = Math.max(0, f.sv.s - 8); f.trp = f.trp || cleanTrp(); f.trp.bed = { tx: n.tx, ty: n.ty }; f.trpDirty = true; f.pdirty = true; w.owners[f.key] = Date.now();
    return '🛏️ Duermes un rato: salud completa. Esta cama es ahora donde apareces al entrar';
  }
  const farmReady = b => Math.min(FARM_CAP, Math.max(0, Math.floor((Date.now() - (b.g || 0)) / FARM_MS)));
  function farmHarvest(w, f) {
    const n = nearBlk(w, f, 5); if (!n) return '!Acércate a tu huerto'; const r = farmReady(n.b); if (!r) return '!Aún crecen las bayas (faltan ' + Math.ceil((FARM_MS - (Date.now() - n.b.g) % FARM_MS) / 1000) + ' s)';
    const room = MAT_CAP - (f.mats.bayas | 0); if (room < 1) return '!No puedes llevar más bayas'; const take = Math.min(r, room); addMat(f, 'bayas', take); n.b.g = r >= FARM_CAP ? Date.now() - (r - take) * FARM_MS : n.b.g + take * FARM_MS; w.dirty = true; w.bver++; f.pdirty = true; w.owners[f.key] = Date.now();
    return '🥬 Cosechas ' + take + ' bayas' + ofGain(f, 'r', take);
  }
  function spawnAtBed(w, f) { // el héroe aparece en tu cama si todavía existe
    const bd = f.trp && f.trp.bed; if (!bd) return; const b = w.blocks.get(bd.ty * BK + bd.tx); if (!b || b.o !== 3 || b.own !== f.key) return; f.x = bd.tx * TS + TS / 2; f.y = bd.ty * TS + TS / 2;
  }
  function chestOp(w, f, tx, ty, o, k, n, i) { // abrir, guardar y sacar cosas de tu cofre
    const b = bTile(w, tx | 0, ty | 0); if (!b || b.o !== 1 || !b.ch) return { err: 'No hay cofre ahí' }; if (b.own !== f.key && !(f.gid && b.gid === f.gid)) return { err: 'Ese cofre es de otro jugador' };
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
    const ap = f.ap = f.ap || { k: 0, b: 0, l: 0, q: 0 }; ap.q++; f.q = f.q.filter(x => x !== q); f.qd = cleanQd(f.qd.concat([q.id])); C.refresh(f); f.pdirty = true; return '🏅 Misión cumplida: +' + q.g + ' de oro, experiencia' + extra;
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
    for (const f of act) if (f.kind === 'p' || f.kind === 'm') pushOut(f, { b: w.blocks, gid: f.gid, key: f.key || (f.kind === 'm' ? (w.keyOf && w.keyOf[f.own]) : '') }); else if (w.blocks.size && f.kind === 'e') pushOut(f, { b: w.blocks, key: '', nt: true });
    siege(w, act, dt);
    for (const f of act) if (f.team === 1 && f.kind === 'e' && !f.siege) { const tw = townAt(f.x, f.y, TOWN_R + f.r + 4); if (tw) { const dx = f.x - tw.x, dy = f.y - tw.y, d = Math.hypot(dx, dy) || 1, lim = TOWN_R + f.r + 4; f.x = tw.x + dx / d * lim; f.y = tw.y + dy / d * lim; } } // las criaturas no entran al pueblo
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
      const sv = f.sv; const bo = biomeOf(f.x, f.y), sup = 1 - Math.min(.5, C.accVal(f.b, 'sup')); sv.h = Math.max(0, sv.h - 100 / HUNGER_S * dt * sup * (bo === 'nevado' ? 1.6 : 1)); sv.s = Math.max(0, sv.s - (wevOn(w, 'lluvia') ? 0 : 100 / THIRST_S * dt * sup * (bo === 'desierto' ? 1.6 : 1)));
      const bad = (sv.h <= 0 ? 1 : 0) + (sv.s <= 0 ? 1 : 0), fire = w.fires.some(fr => Math.hypot(fr.x - f.x, fr.y - f.y) < FIRE_R), home = w.bases.some(b => Math.hypot(b.x - f.x, b.y - f.y) < BASE_R);
      let r = inTown(f.x, f.y) ? .12 : home ? .07 : fire ? .04 : s.t - f.hurtT > 8 ? .012 : 0; if (bad) r = 0;
      if (r) f.hp = Math.min(f.maxHp, f.hp + f.maxHp * r * dt);
      if (bad) { f.hp -= f.maxHp * .01 * bad * dt; f.pdirty = true; if (f.hp <= 0) { f.hp = 0; f.dead = true; f.dtime = s.t; f.by = { kind: 'env', name: sv.h <= 0 && sv.s <= 0 ? 'el hambre y la sed' : sv.h <= 0 ? 'el hambre' : 'la sed' }; continue; } }
      if (inTown(f.x, f.y)) f.stam = Math.min(f.maxSt, f.stam + 40 * dt);
    }
    // aparición de criaturas, jefes y limpieza
    for (const f of pls) { w.spawnT[f.pid] = (w.spawnT[f.pid] || 0) - dt; if (w.spawnT[f.pid] <= 0) { w.spawnT[f.pid] = .6; spawnNear(w, f); } }
    worldEvents(w, pls); for (const f of pls) petTick(w, f, dt);
    for (const b of w.bossSpots) if (!b.fid) { b.rt -= dt; if (b.rt <= 0) spawnBoss(w, b); }
    w.fires = w.fires.filter(fr => s.t < fr.t1);
    townTick(w, dt);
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
  return { TOWNS, townAt, claimStart, townOwner, SG_COST, MAP, MCS, MN_, terr, isWater, landNear, PIECES, ZR, wallMax, wallHp, siege, UP_COST, zoneAt, gdFlags, BK, build, chestOp, lineBlocked, blockSolid, MAX_OWN, MAX_WORLD, REACH, CHEST_MATS, CHEST_ITEMS, TOWN: { TS, TN, X0: TX0, Y0: TY0, g: TOWNG, B: BLD, K, DECO, TREES }, solidTile, blockedAt, pushOut, insideB, BASE_COST, BASE_R, BASE_SAFE, BASE_CAP, BASE_MAXLV, BASE_IDLE, baseUpCost, baseOf, baseOp, stashTotal, heroScore, LAIRS, LAIR_RESPAWN, MAX_QUESTS, questsFor, cleanQ, cleanQd, qAccept, qTurn, qDrop, MATS, NODE_T, EAT, RATION, DAY_LEN, NIGHT_AT, FIRE_R, MAX_FIRES, FORGE_Q, forgeCost, buildArea, areaTiles, nearBlk, sleepBed, farmHarvest, farmReady, spawnAtBed, AREA_MAX, FARM_MS, FARM_CAP, PETS, PET_R, PET_EGG, MOUNT_COST, cleanTrp, petEgg, petToggle, mountBuy, mountToggle, petTick, petMinion, petName, BIO, biomeOf, gdCreate, gdInvite, gdAccept, gdLeave, gdKick, gdView, gdSync, GD_MAX, GD_COST, mkList, mkBuy, mkCancel, mkCollect, mkView, WEV, startEvent, wevOn, OF, OF_MAX, ofLvl, ofNeed, cleanOf, ofGain, ofInfo, isNight, darkness, cleanMats, cleanSv, harvest, eat, ration, craft, WW, WH, CX, CY, TOWN_R, R1, R2, ZONES, TOMB_TTL, BAG_TTL, VIEW_R, ACTIVE_R, BOSS_SPOTS, zoneOf, inTown, isPvp, lvlAt, dist, create, serialize, join, removeP, step, lootTomb, die, gearOf, players, addBag, spawnNear };
});
