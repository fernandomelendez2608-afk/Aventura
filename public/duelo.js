/* Aventura de almas — Duelo en tiempo real (prototipo v1.84).
   Lógica pura (sin DOM): un héroe controlado en vivo contra oleadas de enemigos PvE en una arena.
   Se usa en el navegador (duelo.html) y en Node (test/features61.js). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(); else root.Duelo = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const W = 20, H = 12; // arena en casillas
  const FOES = { // hp, dmg, spd (casillas/s), r (radio), range, cd (s entre golpes), xp, e (emoji), ranged
    rata:      { n: 'Rata gigante', hp: 14, dmg: 4, spd: 3.4, r: .32, range: .75, cd: .9, e: '🐀' },
    lobo:      { n: 'Lobo', hp: 26, dmg: 7, spd: 3.0, r: .38, range: .85, cd: 1.0, e: '🐺' },
    esqueleto: { n: 'Esqueleto', hp: 34, dmg: 9, spd: 2.0, r: .4, range: .9, cd: 1.2, e: '💀' },
    arquero:   { n: 'Arquero goblin', hp: 20, dmg: 8, spd: 1.8, r: .38, range: 6, cd: 2.0, e: '🏹', ranged: true },
    ogro:      { n: 'Ogro', hp: 110, dmg: 16, spd: 1.4, r: .6, range: 1.1, cd: 1.6, e: '👹' },
    mago:      { n: 'Mago oscuro', hp: 30, dmg: 12, spd: 1.6, r: .4, range: 7, cd: 2.4, e: '🧙', ranged: true },
    jefe:      { n: 'Jefe', hp: 420, dmg: 22, spd: 1.7, r: .85, range: 1.4, cd: 1.5, e: '🐉', boss: true },
  };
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

  function create(seed, portrait) {
    const AW = portrait ? 12 : W, AH = portrait ? 18 : H; // en el móvil en vertical la arena es más alta que ancha
    const s = {
      W: AW, H: AH, seed: seed === undefined ? (Math.random() * 1e9) | 0 : seed, t: 0, phase: 'wave', wave: 0, kills: 0, over: false, eid: 1,
      pl: { x: AW / 2, y: AH / 2, hp: 100, mhp: 100, dmg: 12, spd: 4.4, acd: 0.42, cd: 0, reach: 1.7, fx: 1, fy: 0, dashT: 0, dashCd: 0, dashCdMax: 1.6, inv: 0, spinCd: 0, spinCdMax: 7, spinDmg: 2.2, leech: 0, hurt: 0, dx: 0, dy: 0 },
      foes: [], shots: [], tele: [], fx: [], pend: 0, opts: null, next: 1.2, picked: [],
    };
    s.rnd = mulberry(s.seed);
    return s;
  }
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function plan(n) { // composición de la oleada n (1…)
    const l = [];
    const pool = n < 2 ? ['rata'] : n < 3 ? ['rata', 'lobo'] : n < 5 ? ['lobo', 'esqueleto', 'rata'] : n < 7 ? ['lobo', 'esqueleto', 'arquero'] : ['lobo', 'esqueleto', 'arquero', 'ogro', 'mago'];
    const cnt = 3 + Math.floor(n * 1.6);
    for (let i = 0; i < cnt; i++) l.push(pool[i % pool.length]);
    if (n % 5 === 0) l.push('jefe');
    else if (n >= 4 && n % 2 === 0) l.push('ogro');
    return l;
  }
  function spawn(s, k, n) {
    const d = FOES[k], m = 1 + (n - 1) * 0.16, e = s.rnd();
    const side = Math.floor(s.rnd() * 4); let x, y;
    if (side === 0) { x = e * s.W; y = -0.3; } else if (side === 1) { x = e * s.W; y = s.H + 0.3; } else if (side === 2) { x = -0.3; y = e * s.H; } else { x = s.W + 0.3; y = e * s.H; }
    s.foes.push({ id: s.eid++, k, x, y, hp: Math.round(d.hp * m * (d.boss ? 1 + n * 0.05 : 1)), mhp: Math.round(d.hp * m * (d.boss ? 1 + n * 0.05 : 1)), dmg: d.dmg * (1 + (n - 1) * 0.08), spd: d.spd * (1 + Math.min(0.4, (n - 1) * 0.02)), r: d.r, range: d.range, cd: 0.5 + s.rnd() * d.cd, acd: d.cd, boss: !!d.boss, ranged: !!d.ranged, kb: 0, kx: 0, ky: 0, flash: 0, slam: 3 + s.rnd() * 2 });
  }
  function hurtFoe(s, f, dmg, kx, ky, kb) {
    const p = s.pl;
    f.hp -= dmg; f.flash = 0.12; if (kb) { f.kb = 0.12; f.kx = kx * kb; f.ky = ky * kb; }
    if (p.leech) p.hp = Math.min(p.mhp, p.hp + dmg * p.leech);
    s.fx.push({ k: 'num', x: f.x, y: f.y - f.r, v: Math.round(dmg), t: 0.7 });
    if (f.hp <= 0 && !f.dead) { f.dead = true; s.kills++; s.fx.push({ k: 'boom', x: f.x, y: f.y, t: 0.35 }); }
  }
  function hurtPlayer(s, dmg) {
    const p = s.pl; if (p.inv > 0 || s.over) return false;
    p.hp -= dmg; p.hurt = 0.2; p.inv = 0.35; s.fx.push({ k: 'num', x: p.x, y: p.y - 0.5, v: Math.round(dmg), t: 0.7, red: 1 });
    if (p.hp <= 0) { p.hp = 0; s.over = true; s.phase = 'over'; }
    return true;
  }
  function pick(s, i) { // elegir una mejora entre oleadas
    if (s.phase !== 'upgrade' || !s.opts || !s.opts[i]) return false;
    s.opts[i].f(s.pl); s.picked.push(s.opts[i].id); s.opts = null; s.phase = 'wave'; s.next = 1.2; return true;
  }
  function step(s, inp, dt) {
    if (s.over) return s;
    inp = inp || {}; dt = Math.min(dt, 0.05); s.t += dt;
    const p = s.pl;
    for (const k of ['cd', 'dashCd', 'inv', 'spinCd', 'hurt']) if (p[k] > 0) p[k] = Math.max(0, p[k] - dt);
    s.fx = s.fx.filter(e => (e.t -= dt) > 0);
    // fases
    if (s.phase === 'upgrade') return s;
    if (s.phase === 'wave' && !s.pend && !s.foes.length) {
      if (s.wave > 0 && s.cleared !== s.wave) { // oleada superada: curación parcial y elegir mejora
        p.hp = Math.min(p.mhp, p.hp + p.mhp * 0.3);
        const pool = UPS.slice(); s.opts = [];
        for (let i = 0; i < 3; i++) s.opts.push(pool.splice(Math.floor(s.rnd() * pool.length), 1)[0]);
        s.cleared = s.wave; s.phase = 'upgrade'; return s;
      }
      if ((s.next -= dt) <= 0) { s.wave++; s.queue = plan(s.wave); s.pend = s.queue.length; s.spawnT = 0; s.next = 0; }
    }
    if (s.pend) { // los enemigos entran poco a poco
      if ((s.spawnT -= dt) <= 0) { spawn(s, s.queue.shift(), s.wave); s.pend--; s.spawnT = 0.45; }
    }
    // movimiento del héroe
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
      p.cd = p.acd; s.fx.push({ k: 'slash', x: p.x, y: p.y, a: Math.atan2(p.fy, p.fx), t: 0.14 });
      for (const f of s.foes) {
        const dx = f.x - p.x, dy = f.y - p.y, d = Math.hypot(dx, dy); if (d > p.reach + f.r) continue;
        const dot = (dx * p.fx + dy * p.fy) / (d || 1); if (dot < 0.2) continue; // arco de ~140°
        const crit = s.rnd() < 0.12; hurtFoe(s, f, p.dmg * (crit ? 1.8 : 1) * (0.9 + s.rnd() * 0.2), dx / (d || 1), dy / (d || 1), f.boss ? 1.5 : 5);
      }
    }
    if (inp.spin && p.spinCd <= 0) { // torbellino
      p.spinCd = p.spinCdMax; s.fx.push({ k: 'spin', x: p.x, y: p.y, t: 0.3 });
      for (const f of s.foes) { const dx = f.x - p.x, dy = f.y - p.y, d = Math.hypot(dx, dy); if (d <= 2.4 + f.r) hurtFoe(s, f, p.dmg * p.spinDmg, dx / (d || 1), dy / (d || 1), f.boss ? 3 : 9); }
    }
    // enemigos
    for (const f of s.foes) {
      if (f.flash > 0) f.flash -= dt;
      if (f.kb > 0) { f.kb -= dt; f.x += f.kx * dt * 6; f.y += f.ky * dt * 6; }
      else {
        const dx = p.x - f.x, dy = p.y - f.y, d = Math.hypot(dx, dy) || 1;
        const want = f.ranged ? f.range * 0.7 : f.range * 0.85;
        if (d > want) { f.x += dx / d * f.spd * dt; f.y += dy / d * f.spd * dt; } else if (f.ranged && d < want * 0.6) { f.x -= dx / d * f.spd * dt; f.y -= dy / d * f.spd * dt; }
        f.cd -= dt;
        if (f.cd <= 0 && d <= f.range + p.hurt * 0 + 0.15) {
          f.cd = f.acd;
          if (f.ranged) s.shots.push({ x: f.x, y: f.y, vx: dx / d * 6, vy: dy / d * 6, dmg: f.dmg, life: 2 });
          else hurtPlayer(s, f.dmg);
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
    for (const q of s.shots) { q.x += q.vx * dt; q.y += q.vy * dt; q.life -= dt; if (dist(q, p) < 0.45 && hurtPlayer(s, q.dmg)) q.life = 0; }
    s.shots = s.shots.filter(q => q.life > 0 && q.x > -1 && q.x < s.W + 1 && q.y > -1 && q.y < s.H + 1);
    for (const t of s.tele) { t.t -= dt; if (t.t <= 0 && !t.done) { t.done = true; if (Math.hypot(p.x - t.x, p.y - t.y) <= t.r) hurtPlayer(s, t.dmg); s.fx.push({ k: 'boom', x: t.x, y: t.y, t: 0.3, big: 1 }); } }
    s.tele = s.tele.filter(t => !t.done);
    return s;
  }
  return { W, H, FOES, UPS, create, step, pick, plan, dist };
});
