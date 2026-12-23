// Enlace Coliseo ↔ mundo vivo (v3.7.0): lee y escribe en las partidas del mundo de una cuenta.
function make({ games, playerOf, E, broadcast }) {
function worldOf(e) { const g = games.get(e.c), p = g && playerOf(g, e.k); return g && p && g.cfg && g.cfg.mode === 'mundo' && Array.isArray(g.states) ? { g, p } : null; }
function worldsOf(d) { // partidas del mundo vivo de la cuenta, con la reputación de cada reino
  const out = []; for (const e of (d && d.games) || []) { const w = worldOf(e); if (w) out.push({ code: e.c, name: w.p.name, ks: w.g.states.map(s => ({ i: s.i, n: s.n, rep: (w.p.rep || {})[s.i] || 0 })) }); } return out;
}
function worldRep(d, code, kid, n) { // devuelve la reputación nueva, o null si la partida o el reino no existen
  const e = d && (d.games || []).find(x => x.c === code), w = e && worldOf(e); if (!w || !w.g.states.some(s => s.i === kid)) return null;
  w.p.rep = w.p.rep || {}; w.p.rep[kid] = Math.max(-20, Math.min(20, (w.p.rep[kid] || 0) + n)); w.g._v = (w.g._v || 0) + 1;
  try { E.ev(w.g, `🏟️ Tu fama en el Coliseo te da ${n > 0 ? '+' : ''}${n} de reputación con ${w.g.states.find(s => s.i === kid).n}.`, [w.p.id], 'sys'); } catch (e2) { /* el aviso es opcional */ }
  broadcast(w.g); return w.p.rep[kid];
}
function worldFame(d) { // el rango y los territorios del Coliseo se anotan en cada partida del mundo de la cuenta
  const c = d && d.gl && d.gl.camp; if (!c) return; for (const e of d.games || []) { const w = worldOf(e); if (!w) continue; w.p.fame = { rk: Math.max(0, Math.min(5, c.rk | 0)), conq: Array.isArray(c.conq) ? Math.min(5, c.conq.length) : 0 }; w.g._v = (w.g._v || 0) + 1; }
}
  return { worldOf, worldsOf, worldRep, worldFame };
}
module.exports = { make };
