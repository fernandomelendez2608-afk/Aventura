// v1.82.0: Ciudadela — 6 mazmorras, niveles 6–8 y variedad del bestiario
require('./seed.js');
const E = require('../engine.js'), S = require('../shared.js');
let bad = 0; const ok = (c, m) => { if (!c) { console.log('FALLA', m); bad++; } };
const g = E.createGame('M1', 'H', 't'); g.cfg.mode = 'ciudadela'; g.cfg.sim = true; E.addBot(g, 'azar'); ok(!E.startGame(g), 'start');
const ds = g.dungeons; ok(ds.length === 6, 'seis mazmorras: ' + ds.length);
ok(ds.every(d => d.x >= 0 && 'gfhd'.includes(g.map.t.charAt(d.y * g.map.w + d.x))), 'entradas en tierra firme');
ok(ds.every((d, i) => ds.every((o, j) => i === j || Math.max(Math.abs(d.x - o.x), Math.abs(d.y - o.y)) >= 5)), 'entradas separadas');
ok(JSON.stringify(ds.map(d => d.tier)) === '[1,2,3,4,6,7]', 'niveles iniciales ' + ds.map(d => d.tier));
ok(S.DUNGEON.tiers.length === 8 && S.DUNGEON.tiers[7].hm > S.DUNGEON.tiers[5].hm, 'ocho niveles');
for (const d of ds) { const cs = g.creatures.filter(c => c.dg === d.id); ok(cs.length >= 6, 'mazmorra poblada ' + d.tier);
  if (d.tier >= 6) ok(cs.every(c => c.hm === S.DUNGEON.tiers[d.tier - 1].hm && c.hp === E.cstats(c, g).mhp), 'multiplicador en nivel ' + d.tier); }
const fam = new Set(); for (const d of ds) for (const c of g.creatures.filter(c => c.dg === d.id)) if (S.CREATURES[c.t].cit) fam.add(S.CREATURES[c.t].fam);
ok(fam.size >= 5, 'variedad del bestiario en mazmorras: ' + fam.size + ' familias');
// con el avance de oleadas llegan al nivel 8 y se rellenan sin errores; el tesoro y el jefe de nivel 8 no fallan
g.cw.n = 40; for (const d of ds) { d.tier = Math.min(8, d.base + 6); }
for (const d of ds) { E.fillDungeon(g, d); }
ok(ds.every(d => d.tier >= 7), 'niveles altos'); const d8 = ds.find(d => d.tier === 8) || ds[5]; d8.tier = 8; E.fillDungeon(g, d8);
const u = g.units.find(x => x.o === 0 && !x.gr); const t = g.sites.find(q => q.dg === d8.id && q.k === 'tesoro'); ok(!!t, 'hay tesoro nivel 8');
let err = null; try { u.dg = d8.id; E.cmd(g, 0, { a: 'noop' }); const boss = g.creatures.find(c => c.id === d8.bossId); E.killCreature(g, boss, u); E.snapshot(g, 0); JSON.stringify(E.snapshot(g, 0)); } catch (e) { err = e.stack.split('\n').slice(0, 3).join(' | '); }
ok(!err, 'jefe nivel 8: ' + err);
{ const dd = ds[5]; const uu = g.units.find(x => x.o === 0 && !x.gr); let e2 = null; try { for (const q of g.sites.filter(q => q.dg === dd.id)) { if (q.k === 'tesoro') E.collectSite(g, uu, q); else if (q.k === 'trampa') E.springTrap(g, uu, q); } } catch (e) { e2 = e.message; } ok(!e2, 'tesoros y trampas nivel 8: ' + e2); }
for (let i = 0; i < 40 && g.status === 'playing'; i++) E.advanceTurn(g);
const g2 = E.createGame('M2', 'H', 't'); g2.cfg.mode = 'normal'; g2.cfg.sim = true; E.addBot(g2, 'azar'); E.startGame(g2); ok(g2.dungeons.every(d => d.tier <= 5), 'otros modos siguen en niveles 1–5');
if (bad) process.exit(1); console.log('features54 OK');
