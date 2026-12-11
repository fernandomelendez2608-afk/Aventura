/* ADA_BUILD:1.88.1 */
/* Aventura de almas — Duelo en tiempo real (prototipo v1.84; cooperativo de 1 a 4 jugadores desde v1.87).
   Lógica pura (sin DOM): héroes controlados en vivo contra oleadas de enemigos PvE en una arena.
   Se usa en el navegador (duelo.html), en el servidor (duelo-rooms.js, cooperativo) y en Node (pruebas).
   Con un solo jugador funciona exactamente como siempre: s.pl es el héroe y step(s, inp, dt) recibe un solo control;
   con varios, s.pls es la lista de héroes y step(s, [inp0, inp1, …], dt) recibe un control por héroe. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(); else root.Duelo = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const W = 20, H = 12; // arena en casillas
  const FOES = { // hp, dmg, spd (casillas/s), r (radio), range, cd (s entre golpes), xp, e (emoji), ranged
    rata:      { n: 'Murciélago', sp: 'murcielago', hp: 14, dmg: 4, spd: 3.4, r: .32, range: .75, cd: .9, e: '🐀' },
    lobo:      { n: 'Lobo', sp: 'lobo', hp: 26, dmg: 7, spd: 3.0, r: .38, range: .85, cd: 1.0, e: '🐺' },
    esqueleto: { n: 'Esqueleto', sp: 'esqueleto', hp: 34, dmg: 9, spd: 2.0, r: .4, range: .9, cd: 1.2, e: '💀' },
    arquero:   { n: 'Arquero goblin', sp: 'goblin', w: 'w_arco', hp: 20, dmg: 8, spd: 1.8, r: .38, range: 6, cd: 2.0, e: '🏹', ranged: true },
    ogro:      { n: 'Troll', sp: 'troll', hp: 110, dmg: 16, spd: 1.4, r: .6, range: 1.1, cd: 1.6, e: '👹' },
    mago:      { n: 'Mago oscuro', sp: 'unit', w: 'w_baston', tun: '#7a3fb0', hp: 30, dmg: 12, spd: 1.6, r: .4, range: 7, cd: 2.4, e: '🧙', ranged: true },
    jefe:      { n: 'Jefe', sp: 'dragon', hp: 420, dmg: 22, spd: 1.7, r: .85, range: 1.4, cd: 1.5, e: '🐉', boss: true },
  };
  const BOSSES = [['minotauro', 'Minotauro'], ['hidra', 'Hidra'], ['coloso', 'Coloso'], ['conde', 'Conde Vampiro'], ['liche', 'Liche'], ['dragon', 'Dragón de Ceniza']]; // un jefe distinto cada 5 oleadas
  const UPS = [
    { id: 'dmg', e: '⚔️', n: 'Filo afilado', d: 'Daño +20 %', f: p => { p.dmg *= 1.2; } },
    { id: 'hp', e: '❤️', n: 'Piel de hierro', d: 'Vida máx. +25 % y te curas 25 %', f: p => { p.mhp = Math.round(p.mhp * 1.25); p.hp = Math.min(p.mhp, p.hp + p.mhp * 0.25); } },
    { id: 'spd', e: '👟', n: 'Pies ligeros', d: 'Velocidad +12 %', f: p => { p.spd *= 1.12; } },
    { id: 'rate', e: '⚡', n: 'Golpe veloz', d: 'Ataca un 20 % más rápido', f: p => { p.acd *= 0.8; } },
    { id: 'dash', e: '💨', n: 'Esquiva ágil', d: 'La esquiva se recarga un 30 % antes', f: p => { p.dashCdMax *= 0.7; } },
    { id: 'spin', e: '🌀', n: 'Torbellino', d: 'El torbellino hace +40 % y se recarga antes', f: p => { p.spinDmg *= 1.4; p.spinCdMax *= 0.8; } },
    { id: 'life', e: '🩸', n: 'Sed de sangre', d: 'Robas vida: 6 % del daño que haces', f: p => { p.leech += 0.06; } },
    { id: 'reach', e: '🗡️', n: 'Mayor alcance', d: 'Alcance del ataque +25 %', f: p => { p.reach *= 1.25; } },
  ];
  const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  const REV = 3, UPTIME = 25; // segundos para reanimar a un aliado y para elegir mejora en cooperativo
  const mkPl = (id, x, y) => ({ id, x, y, hp: 100, mhp: 100, dmg: 12, spd: 4.4, acd: 0.42, cd: 0, reach: 1.7, fx: 1, fy: 0, dashT: 0, dashCd: 0, dashCdMax: 1.6, inv: 0, spinCd: 0, spinCdMax: 7, spinDmg: 2.2, leech: 0, hurt: 0, dx: 0, dy: 0, down: false, rev: 0, kills: 0, dealt: 0, opts: null, picked: [] });
  /* ajuste por número de jugadores: más enemigos y algo más de vida, para que el equipo no arrase ni se quede corto */
  const teamMul = n => ({ cnt: 1 + 0.6 * (n - 1), hp: 1 + 0.35 * (n - 1) });
  function create(seed, portrait, diff, players) {
    const AW = portrait ? 12 : W, AH = portrait ? 18 : H; // en el móvil en vertical la arena es más alta que ancha
    const n = clamp(players | 0 || 1, 1, 4), pls = [];
    for (let i = 0; i < n; i++) pls.push(mkPl(i, AW / 2 + (i - (n - 1) / 2) * 1.5, AH / 2));
    const s = {
      W: AW, H: AH, n, tm: teamMul(n), diff: DIFFS[diff] ? diff : 'normal', dm: DIFFS[diff] || DIFFS.normal, seed: seed === undefined ? (Math.random() * 1e9) | 0 : seed, t: 0, phase: 'wave', wave: 0, kills: 0, over: false, eid: 1,
      pls, pl: pls[0],
      foes: [], shots: [], tele: [], fx: [], pend: 0, opts: null, next: 1.2, picked: [], upT: 0,
    };
    s.rnd = mulberry(s.seed);
    return s;
  }
  const fxp = (s, e) => { s.fx.push(e); if (s.ev) s.ev.push(Object.assign({}, e)); }; // s.ev: eventos nuevos desde el último envío (lo usa el servidor)
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  const DIFFS = { facil: { n: 'Fácil', hp: 0.75, dmg: 0.7, cnt: 0.85 }, normal: { n: 'Normal', hp: 1, dmg: 1, cnt: 1 }, dificil: { n: 'Difícil', hp: 1.4, dmg: 1.3, cnt: 1.2 }, pesadilla: { n: 'Pesadilla', hp: 2, dmg: 1.7, cnt: 1.4 } };
  function plan(n, cm) { // composición de la oleada n (1…)
    const l = [];
    const pool = n < 2 ? ['rata'] : n < 3 ? ['rata', 'lobo'] : n < 5 ? ['lobo', 'esqueleto', 'rata'] : n < 7 ? ['lobo', 'esqueleto', 'arquero'] : ['lobo', 'esqueleto', 'arquero', 'ogro', 'mago'];
    const cnt = Math.max(2, Math.round((3 + Math.floor(n * 1.6)) * (cm || 1)));
    for (let i = 0; i < cnt; i++) l.push(pool[i % pool.length]);
    if (n % 5 === 0) l.push('jefe');
    else if (n >= 4 && n % 2 === 0) l.push('ogro');
    return l;
  }
  function spawn(s, k, n) {
    const d = FOES[k], late = Math.max(0, n - 12), m = (1 + (n - 1) * 0.16) * Math.pow(1.07, late) * s.dm.hp * s.tm.hp, dm = (1 + (n - 1) * 0.08) * Math.pow(1.045, late) * s.dm.dmg, e = s.rnd(); /* desde la oleada 12 los enemigos crecen en compuesto, para que las mejoras no los dejen siempre atrás */
    const side = Math.floor(s.rnd() * 4); let x, y;
    if (side === 0) { x = e * s.W; y = -0.3; } else if (side === 1) { x = e * s.W; y = s.H + 0.3; } else if (side === 2) { x = -0.3; y = e * s.H; } else { x = s.W + 0.3; y = e * s.H; }
    const bs = d.boss ? BOSSES[(Math.floor(n / 5) - 1 + BOSSES.length * 100) % BOSSES.length] : null;
    s.foes.push({ id: s.eid++, k, x, y, sp: bs ? bs[0] : d.sp, nm: bs ? bs[1] : d.n, w: d.w || null, tun: d.tun || null, hp: Math.round(d.hp * m * (d.boss ? 1 + n * 0.05 : 1)), mhp: Math.round(d.hp * m * (d.boss ? 1 + n * 0.05 : 1)), dmg: d.dmg * dm, spd: d.spd * (1 + Math.min(0.4, (n - 1) * 0.02)), r: d.r, range: d.range, cd: 0.5 + s.rnd() * d.cd, acd: d.cd, boss: !!d.boss, ranged: !!d.ranged, kb: 0, kx: 0, ky: 0, flash: 0, slam: 3 + s.rnd() * 2 });
  }
  function hurtFoe(s, f, dmg, kx, ky, kb, p) {
    p = p || s.pl;
    f.hp -= dmg; f.flash = 0.12; if (kb) { f.kb = 0.12; f.kx = kx * kb; f.ky = ky * kb; }
    if (p.leech) p.hp = Math.min(p.mhp, p.hp + dmg * p.leech);
    p.dealt += dmg;
    fxp(s, { k: 'num', x: f.x, y: f.y - f.r, v: Math.round(dmg), t: 0.7 });
    if (f.hp <= 0 && !f.dead) { f.dead = true; s.kills++; p.kills++; fxp(s, { k: 'boom', x: f.x, y: f.y, t: 0.35 }); }
  }
  function hurtPlayer(s, p, dmg) {
    if (p.down || p.inv > 0 || s.over) return false;
    p.hp -= dmg; p.hurt = 0.2; p.inv = 0.35; fxp(s, { k: 'num', x: p.x, y: p.y - 0.5, v: Math.round(dmg), t: 0.7, red: 1 });
    if (p.hp <= 0) {
      p.hp = 0; p.down = true; p.rev = 0; p.cd = 0; p.dashT = 0;
      if (s.pls.every(q => q.down)) { s.over = true; s.phase = 'over'; }
    }
    return true;
  }
  function pick(s, i, pi) { // elegir una mejora entre oleadas (pi: qué héroe; por defecto el primero)
    const p = s.pls[pi || 0];
    if (s.phase !== 'upgrade' || !p || !p.opts || !p.opts[i]) return false;
    p.opts[i].f(p); p.picked.push(p.opts[i].id); if (!pi) s.picked.push(p.opts[i].id); p.opts = null; s.opts = s.pls[0].opts;
    if (s.pls.every(q => !q.opts)) { s.phase = 'wave'; s.next = 1.2; }
    return true;
  }
  function stepPl(s, p, inp, dt) { // movimiento, ataque y torbellino de un héroe
    inp = inp || {};
    let mx = clamp(inp.mx || 0, -1, 1), my = clamp(inp.my || 0, -1, 1); const ml = Math.hypot(mx, my); if (ml > 1) { mx /= ml; my /= ml; }
    if (ml > 0.15) { p.fx = mx / (ml || 1); p.fy = my / (ml || 1); }
    if (inp.dash && p.dashCd <= 0 && p.dashT <= 0) { p.dashT = 0.18; p.dashCd = p.dashCdMax; p.inv = Math.max(p.inv, 0.22); p.dx = ml > 0.15 ? mx / ml : p.fx; p.dy = ml > 0.15 ? my / ml : p.fy; }
    if (p.dashT > 0) { p.dashT -= dt; p.x += p.dx * 14 * dt; p.y += p.dy * 14 * dt; }
    else { p.x += mx * p.spd * dt; p.y += my * p.spd * dt; }
    p.x = clamp(p.x, 0.4, s.W - 0.4); p.y = clamp(p.y, 0.4, s.H - 0.4);
    // ataque: golpea en arco frontal; apunta solo al más cercano
    if (inp.atk && p.cd <= 0 && p.dashT <= 0) {
      let t = null, td = 1e9; for (const f of s.foes) { const d = dist(p, f); if (d < td && d <= p.reach + 1.2) { td = d; t = f; } }
      if (t) { const d = dist(p, t) || 1; p.fx = (t.x - p.x) / d; p.fy = (t.y - p.y) / d; }
      p.cd = p.acd; fxp(s, { k: 'slash', x: p.x, y: p.y, a: Math.atan2(p.fy, p.fx), r: p.reach, t: 0.14 });
      for (const f of s.foes) {
        const dx = f.x - p.x, dy = f.y - p.y, d = Math.hypot(dx, dy); if (d > p.reach + f.r) continue;
        const dot = (dx * p.fx + dy * p.fy) / (d || 1); if (dot < 0.2) continue; // arco de ~140°
        const crit = s.rnd() < 0.12; hurtFoe(s, f, p.dmg * (crit ? 1.8 : 1) * (0.9 + s.rnd() * 0.2), dx / (d || 1), dy / (d || 1), f.boss ? 1.5 : 5, p);
      }
    }
    if (inp.spin && p.spinCd <= 0) { // torbellino
      p.spinCd = p.spinCdMax; fxp(s, { k: 'spin', x: p.x, y: p.y, t: 0.3 });
      for (const f of s.foes) { const dx = f.x - p.x, dy = f.y - p.y, d = Math.hypot(dx, dy); if (d <= 2.4 + f.r) hurtFoe(s, f, p.dmg * p.spinDmg, dx / (d || 1), dy / (d || 1), f.boss ? 3 : 9, p); }
    }
  }
  function nearestAlive(s, f) { let b = null, bd = 1e9; for (const q of s.pls) { if (q.down) continue; const d = dist(q, f); if (d < bd) { bd = d; b = q; } } return b; }
  function step(s, inp, dt) {
    if (s.over) return s;
    const inps = Array.isArray(inp) ? inp : [inp || {}]; dt = Math.min(dt, 0.05); s.t += dt;
    for (const p of s.pls) for (const k of ['cd', 'dashCd', 'inv', 'spinCd', 'hurt']) if (p[k] > 0) p[k] = Math.max(0, p[k] - dt);
    s.fx = s.fx.filter(e => (e.t -= dt) > 0);
    // fases
    if (s.phase === 'upgrade') {
      if (s.n > 1) { // en cooperativo, quien no elige a tiempo recibe una mejora al azar
        if ((s.upT -= dt) <= 0) for (let i = 0; i < s.pls.length; i++) if (s.pls[i].opts) pick(s, Math.floor(s.rnd() * s.pls[i].opts.length), i);
      }
      return s;
    }
    if (s.phase === 'wave' && !s.pend && !s.foes.length) {
      if (s.wave > 0 && s.cleared !== s.wave) { // oleada superada: curación parcial, reanimar a los caídos y elegir mejora
        for (const p of s.pls) {
          if (p.down) { p.down = false; p.rev = 0; p.hp = p.mhp * 0.5; }
          p.hp = Math.min(p.mhp, p.hp + p.mhp * 0.3);
          const pool = UPS.slice(); p.opts = [];
          for (let i = 0; i < 3; i++) p.opts.push(pool.splice(Math.floor(s.rnd() * pool.length), 1)[0]);
        }
        s.opts = s.pls[0].opts; s.upT = UPTIME;
        s.cleared = s.wave; s.phase = 'upgrade'; return s;
      }
      if ((s.next -= dt) <= 0) { s.wave++; s.queue = plan(s.wave, s.dm.cnt * s.tm.cnt); s.pend = s.queue.length; s.spawnT = 0; s.next = 0; }
    }
    if (s.pend) { // los enemigos entran poco a poco
      if ((s.spawnT -= dt) <= 0) { spawn(s, s.queue.shift(), s.wave); s.pend--; s.spawnT = 0.45; }
    }
    // héroes: los caídos se reaniman si un aliado se queda junto a ellos
    s.pls.forEach((p, i) => {
      if (p.down) {
        const near = s.pls.some(q => q !== p && !q.down && dist(p, q) <= 1.4);
        p.rev = near ? p.rev + dt : Math.max(0, p.rev - dt * 0.5);
        if (p.rev >= REV) { p.down = false; p.rev = 0; p.hp = p.mhp * 0.4; p.inv = 1.5; fxp(s, { k: 'boom', x: p.x, y: p.y, t: 0.35 }); }
        return;
      }
      stepPl(s, p, inps[i], dt);
    });
    // enemigos: cada uno persigue al héroe vivo más cercano
    for (const f of s.foes) {
      if (f.flash > 0) f.flash -= dt;
      if (f.kb > 0) { f.kb -= dt; f.x += f.kx * dt * 6; f.y += f.ky * dt * 6; }
      else {
        const p = nearestAlive(s, f); if (!p) continue;
        const dx = p.x - f.x, dy = p.y - f.y, d = Math.hypot(dx, dy) || 1;
        const want = f.ranged ? f.range * 0.7 : f.range * 0.85;
        if (d > want) { f.x += dx / d * f.spd * dt; f.y += dy / d * f.spd * dt; } else if (f.ranged && d < want * 0.6) { f.x -= dx / d * f.spd * dt; f.y -= dy / d * f.spd * dt; }
        f.cd -= dt;
        if (f.cd <= 0 && d <= f.range + 0.15) {
          f.cd = f.acd;
          if (f.ranged) s.shots.push({ x: f.x, y: f.y, vx: dx / d * 6, vy: dy / d * 6, dmg: f.dmg, life: 2 });
          else hurtPlayer(s, p, f.dmg);
        }
        if (f.boss) { // el jefe marca una zona y golpea el suelo
          f.slam -= dt;
          if (f.slam <= 0) { f.slam = 5; s.tele.push({ x: p.x, y: p.y, r: 2.3, t: 0.9, dmg: f.dmg * 1.4 }); }
        }
      }
      f.x = clamp(f.x, -0.5, s.W + 0.5); f.y = clamp(f.y, -0.5, s.H + 0.5);
    }
    for (let i = 0; i < s.foes.length; i++) for (let j = i + 1; j < s.foes.length; j++) { // no se apilan
      const a = s.foes[i], b = s.foes[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), m = a.r + b.r;
      if (d < m && d > 1e-4) { const o = (m - d) / 2; a.x -= dx / d * o; a.y -= dy / d * o; b.x += dx / d * o; b.y += dy / d * o; }
    }
    s.foes = s.foes.filter(f => !f.dead);
    for (const q of s.shots) { q.x += q.vx * dt; q.y += q.vy * dt; q.life -= dt; for (const p of s.pls) if (!p.down && dist(q, p) < 0.45 && hurtPlayer(s, p, q.dmg)) { q.life = 0; break; } }
    s.shots = s.shots.filter(q => q.life > 0 && q.x > -1 && q.x < s.W + 1 && q.y > -1 && q.y < s.H + 1);
    for (const t of s.tele) { t.t -= dt; if (t.t <= 0 && !t.done) { t.done = true; for (const p of s.pls) if (!p.down && Math.hypot(p.x - t.x, p.y - t.y) <= t.r) hurtPlayer(s, p, t.dmg); fxp(s, { k: 'boom', x: t.x, y: t.y, t: 0.3, big: 1 }); } }
    s.tele = s.tele.filter(t => !t.done);
    return s;
  }
  return { W, H, FOES, UPS, DIFFS, BOSSES, REV, UPTIME, create, step, pick, plan, dist };
});
