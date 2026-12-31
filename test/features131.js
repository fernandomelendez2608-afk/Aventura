// v3.39.0: seis clases nuevas, cinco armas nuevas, más accesorios (talismanes) y efectos de combate en vivo (ignorar defensa, veneno, fuego, hielo, aura)
'use strict';
const assert = require('assert'), C = require('../public/coliseo.js'), T = require('../public/tierras.js'), SH = require('../shared.js'), E = require('../engine.js');
const NC = ['gladiador', 'druida', 'ninja', 'brujo', 'caballero', 'cazamonstruos'], NW = ['cimitarra', 'garras', 'pico', 'mangual', 'shuriken'];
// ---- clases ----
for (const k of NC) {
  assert(C.CLS.includes(k) && SH.CLASSES[k], k); const c = SH.CLASSES[k]; assert(c.n && c.e && c.d && c.mods && Object.keys(c.sub).length === 2, 'clase completa ' + k);
  for (const sk of Object.keys(c.sub)) assert(c.sub[sk].n && c.sub[sk].e && c.sub[sk].d && c.sub[sk].mods, 'subclase ' + sk);
  const nb = C.newBuild(k, 'espada'); assert(C.summary(nb, 1).st.hp > 0); nb.lvl = 10; assert.strictEqual(C.chooseSub(nb, Object.keys(c.sub)[0]), null);
  const lb = C.loadBuild(JSON.parse(JSON.stringify(C.saveBuild(nb)))); assert.strictEqual(lb.cls, k); assert.strictEqual(lb.sub, nb.sub);
}
assert(new Set(Object.values(SH.CLASSES).map(c => c.e)).size >= Object.keys(SH.CLASSES).length - 3, 'emojis casi todos distintos');
// ---- armas ----
for (const k of NW) {
  assert(SH.WEAPON_KINDS.includes(k) && SH.KINDS[k].w && SH.KINDS[k].n && SH.KINDS[k].e && SH.KINDS[k].d, 'arma ' + k); assert(C.WP[k] && C.WEAPON_KINDS.includes(k), 'arma en vivo ' + k);
  for (const t of [1, 2, 3, 4, 5]) assert(Object.keys(SH.recipe(k, t)).length >= 1, 'receta ' + k + t);
  const nb = C.newBuild('guardian', k); assert.strictEqual(nb.w.k, k); assert(C.summary(nb, 1).st.dmg > 0);
}
for (const k of C.WEAPON_KINDS) assert(SH.KINDS[k] && SH.KINDS[k].n, 'toda arma en vivo tiene nombre: ' + k);
assert(C.WP.cimitarra.exe > 0 && C.WP.pico.cert >= .3 && C.WP.garras.cd < C.WP.espada.cd && C.WP.shuriken.rng > 0 && C.WP.mangual.t === 'cont');
const fs = require('fs'), spr = fs.readFileSync(__dirname + '/../public/sprites.js', 'utf8'); for (const k of NW) assert(spr.includes('SPR.w_' + k + ' = ['), 'sprite ' + k);
// ---- accesorios: tres espacios ----
assert.deepStrictEqual(C.ACC_SLOTS, ['anillo', 'amuleto', 'talisman']); assert(Object.keys(C.ACC).length >= 24);
for (const k in C.ACC) { const a = C.ACC[k]; assert(C.ACC_SLOTS.includes(a.s) && a.n && a.e && a.d && (a.m || a.x), 'accesorio ' + k); }
for (const sl of C.ACC_SLOTS) assert(Object.values(C.ACC).filter(a => a.s === sl).length >= 5, 'al menos 5 de ' + sl);
const b = C.newBuild('guardian', 'espada'); assert.deepStrictEqual(b.ac, { anillo: null, amuleto: null, talisman: null });
b.inv.push({ t: 'a', k: 'gigante', q: 3 }); assert.strictEqual(C.equipItem(b, b.inv.length - 1), null); assert.strictEqual(b.ac.talisman.k, 'gigante'); assert.strictEqual(b.ac.anillo, null);
const lb = C.loadBuild(JSON.parse(JSON.stringify(C.saveBuild(b)))); assert.deepStrictEqual(lb.ac.talisman, { k: 'gigante', q: 3 });
const bad = JSON.parse(JSON.stringify(C.saveBuild(b))); bad.ac = { anillo: { k: 'sombra', q: 1 }, amuleto: null, talisman: { k: 'vigor', q: 1 } }; assert.deepStrictEqual(C.loadBuild(bad).ac, { anillo: null, amuleto: null, talisman: null }, 'un accesorio en la ranura equivocada se descarta');
// ---- combate en vivo ----
const duel = (A, aTune, secs) => { // A ataca a un maniquí con mucha vida y armadura; devuelve el daño total y el estado del maniquí
  const bB = C.newBuild('guardian', 'espada'); bB.lvl = 8; for (const k of C.GEAR_SLOTS) bB.g[k] = 3; bB.sh = 3; const bA = A(); bA.lvl = 8;
  const s = C.create(11, { mode: 'ffa', players: [{ name: 'A', build: bA }, { name: 'B', build: bB }] }); s.phase = 'fight'; s.mt = 0; const [a, d] = s.F; if (aTune) aTune(s, a, d);
  d.maxHp = d.hp = 1e9; d.x = 150; d.y = 100; a.x = 150 - (a.d.reach ? a.d.reach * .7 : 60); a.y = 100; d.vx = d.vy = 0; let slowSeen = false, dotSeen = false;
  for (let i = 0; i < secs * 30; i++) { a.face = 0; d.face = Math.PI; d.x = 150; d.y = 100; a.hp = a.maxHp; s.over = null; C.step(s, { 0: { atk: 1, aim: 0 }, 1: {} }, 1 / 30); d.hp = Math.min(d.hp, 1e9); if (d.slow > 0) slowSeen = true; if (d.dot) dotSeen = true; }
  return { dealt: a.dealt, slow: slowSeen, dot: dotSeen, f: a };
};
const sw = () => C.newBuild('duelista', 'espada'), HI = (s, a, d) => { d.prot = .5; };
const base = duel(sw, HI, 12);
assert(base.dealt > 0, 'el maniquí recibe golpes (' + base.dealt + ')');
const pun = duel(() => { const x = sw(); x.ac.anillo = { k: 'punteria', q: 9 }; return x; }, HI, 12);
assert(pun.dealt > base.dealt * 1.08, 'ignorar defensa hace más daño: ' + base.dealt.toFixed(0) + ' → ' + pun.dealt.toFixed(0));
const pico = duel(() => C.newBuild('duelista', 'pico'), null, 12), mazaB = duel(() => C.newBuild('duelista', 'maza'), null, 12); assert(pico.f.d.cert >= .3 && mazaB.f.d.cert === 0);
const vib = duel(() => { const x = sw(); x.ac.amuleto = { k: 'vibora', q: 9 }; return x; }, HI, 12); assert(vib.dot, 'el veneno se aplica'); assert(vib.dealt > base.dealt * 1.02, 'el veneno suma daño: ' + base.dealt.toFixed(0) + ' → ' + vib.dealt.toFixed(0));
const cen = duel(() => { const x = sw(); x.ac.anillo = { k: 'ceniza', q: 9 }; return x; }, HI, 12); assert(cen.dot && cen.dealt > base.dealt * 1.02, 'la quemadura suma daño');
const nin = duel(() => { const x = C.newBuild('ninja', 'espada'); x.lvl = 12; x.sub = 'ninjutsu'; return x; }, HI, 12); assert(nin.dot, 'el maestro del ninjutsu quema');
const esc = duel(() => { const x = sw(); x.ac.amuleto = { k: 'escarcha', q: 9 }; return x; }, HI, 12); assert(esc.slow, 'el hielo ralentiza al objetivo');
assert(!base.dot && !base.slow, 'sin efectos no hay estados');
// la quemadura mata y da el mérito al que la puso (y no mata a quien no debe)
{ const s = C.create(5, { mode: 'ffa', players: [{ name: 'A', build: C.newBuild('duelista', 'espada') }, { name: 'B', build: C.newBuild('duelista', 'espada') }] }); s.phase = 'fight'; const [a, d] = s.F; d.hp = 3; d.dot = { dps: 50, t: 3, by: a, fire: true, acc: 0 }; for (let i = 0; i < 10; i++) C.step(s, {}, 1 / 30); assert(d.dead && a.kills >= 1, 'muere por la quemadura y suma la baja'); assert(!d.dot); }
// aura: un aliado cerca con aura hace pegar más fuerte
const aur = (withAura) => { const bA = sw(), bG = C.newBuild('caballero', 'espada'); bG.lvl = 12; bG.sub = 'guardia_real'; const bB = C.newBuild('guardian', 'espada'); bB.lvl = 8; bA.lvl = 8;
  const s = C.create(21, { mode: 'ffa', players: [{ name: 'A', build: bA }, { name: 'G', build: bG }, { name: 'B', build: bB }] }); s.phase = 'fight'; s.mt = 0; const [a, g, d] = s.F; g.team = a.team; if (!withAura) g.d.aura = 0;
  d.maxHp = d.hp = 1e9; d.x = 150; d.y = 100; a.x = 150 - a.d.reach * .7; a.y = 100; g.x = a.x - 10; g.y = a.y + 6; g.hp = g.maxHp = 1e9; g.dmg = 0;
  for (let i = 0; i < 12 * 30; i++) { a.face = 0; d.face = Math.PI; d.x = 150; d.y = 100; g.face = 0; g.vx = g.vy = 0; a.hp = a.maxHp; s.over = null; C.step(s, { 0: { atk: 1, aim: 0 }, 1: {}, 2: {} }, 1 / 30); d.hp = Math.min(d.hp, 1e9); g.x = a.x - 10; g.y = a.y + 6; }
  return a.dealt; };
const a1 = aur(true), a0 = aur(false); assert(a1 > a0 * 1.03, 'el aura de un aliado cercano aumenta el daño: ' + a0.toFixed(0) + ' → ' + a1.toFixed(0));
// esquiva del talismán y ejecución de la cimitarra
{ const x = sw(); x.ac.talisman = { k: 'sombra', q: 9 }; const s = C.create(3, { mode: 'ffa', players: [{ name: 'A', build: x }, { name: 'B', build: sw() }] }); assert(s.F[0].d.esq > .1 && s.F[0].d.esq <= .6, 'esquiva ' + s.F[0].d.esq); }
{ const x = C.newBuild('duelista', 'cimitarra'), y = C.newBuild('duelista', 'espada'); const s = C.create(3, { mode: 'ffa', players: [{ name: 'A', build: x }, { name: 'B', build: y }] }); assert(s.F[0].d.exe > s.F[1].d.exe + .15, 'la cimitarra suma ejecución'); }
// ---- Tierras Rotas: botín con los accesorios nuevos y clases nuevas ----
const w = T.create(2, null), f = T.join(w, 1, 'A', C.newBuild('cazamonstruos', 'pico'), null, { key: 'k' }); assert(f && f.b.cls === 'cazamonstruos');
const seen = new Set(); for (let i = 0; i < 1200; i++) { w.s.F.length = 0; const dead = C._i.mkEnemy(w.s, 'lobo', 5, 100, 100, true, false); dead.dead = true; w.s.F.push(dead); w.s.F.push(f); w.s.onKill(w.s, dead, f); } for (const t of w.tombs) for (const it of t.items) if (it.t === 'a') seen.add(C.ACC[it.k].s); assert(seen.has('talisman') && seen.has('anillo') && seen.has('amuleto'), 'caen anillos, amuletos y talismanes: ' + [...seen]);
f.b.ac.talisman = { k: 'bestia', q: 2 }; assert(T.gearOf(f.b).some(x => x.t === 'a' && x.k === 'bestia'), 'la tumba guarda el talismán');
// ---- el motor por turnos entiende las clases y armas nuevas ----
{ const g = E.createGame('T131', 'Humano', 'tok'); E.addBot(g, 'granjero'); const er = E.startGame(g); assert(!er, er); g.creatures = [];
  const u = g.units.find(x => x.o === g.players[0].id); u.cls = null; u.sub = null; u.eq = {}; const base0 = E.eff(g, u);
  for (const k of NC) { u.cls = k; u.sub = null; const e0 = E.eff(g, u); assert(e0.dmg > 0 && e0.maxHp > 0, 'turnos: ' + k); for (const sk of Object.keys(SH.CLASSES[k].sub)) { u.sub = sk; assert(E.eff(g, u).dmg > 0, 'turnos sub ' + sk); } }
  u.cls = 'ninja'; u.sub = null; const en = E.eff(g, u); assert(en.mov > base0.mov && en.pierce > 0, 'el ninja se mueve más e ignora defensa');
  u.cls = 'cazamonstruos'; assert(E.eff(g, u).mods.vsCre > 0, 'el cazamonstruos pega más a criaturas');
  const wk = k => { u.cls = null; u.sub = null; u.eq = { arma: { id: 900, k, t: 2 } }; return E.eff(g, u); };
  assert.strictEqual(wk('garras').attacks, 2); assert(wk('pico').pierce >= .3); assert.strictEqual(wk('shuriken').range, 3); assert.strictEqual(wk('shuriken').attacks, 2); assert(wk('cimitarra').dmg > 0 && wk('mangual').dmg > 0); }
console.log('Todo bien');
