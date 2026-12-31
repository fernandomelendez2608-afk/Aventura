// v3.31.0: biomas de Tierras Rotas
'use strict';
const assert = require('assert'), T = require('../public/tierras.js'), C = require('../public/coliseo.js');
const at = (deg, r) => [T.CX + Math.cos(deg * Math.PI / 180) * r, T.CY + Math.sin(deg * Math.PI / 180) * r];
// el bioma sale del mapa: cada código de terreno da su bioma, y cerca del pueblo no hay
assert.strictEqual(T.biomeOf(...at(0, 100)), null, 'el pueblo no tiene bioma'); assert.strictEqual(T.biomeOf(...at(0, 400)), null);
const BIOM = { 3: 'desierto', 4: 'nevado', 5: 'pantano', 6: 'cenizas' }, spot = {}; for (let y = 0; y < T.MN_; y++) for (let x = 0; x < T.MN_; x++) { const c = T.terr(x * T.MCS + 16, y * T.MCS + 16), X = x * T.MCS + 16, Y = y * T.MCS + 16; if (BIOM[c] && T.dist(X, Y) > T.R1 + 200) { assert.strictEqual(T.biomeOf(X, Y), BIOM[c]); (spot[BIOM[c]] = spot[BIOM[c]] || []).push([X, Y]); } else if (!BIOM[c] && T.dist(X, Y) > T.R1) assert.strictEqual(T.biomeOf(X, Y), null); }
for (const k of ['desierto', 'nevado', 'pantano', 'cenizas']) assert(spot[k] && spot[k].length > 50, 'el mapa tiene ' + k);
const inner = (X, Y, c) => { const R = c === 6 ? 1 : 3; for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) if (T.terr(X + dx * T.MCS, Y + dy * T.MCS) !== c) return false; return true; };
const code = { desierto: 3, nevado: 4, pantano: 5, cenizas: 6 }, at2 = bo => { const l = spot[bo].filter(([X, Y]) => T.dist(X, Y) > T.R2 + 200 && !T.townAt(X, Y, T.TOWN_R + 120) && inner(X, Y, code[bo])); assert(l.length, 'hay una zona amplia de ' + bo); return l[Math.floor(l.length / 2)]; };
const w = T.create(11, null); const f = T.join(w, 1, 'Ana', C.newBuild('guardian', 'espada'), null, { key: 'k' });
// los sectores tienen criaturas y nodos propios
const cnt = (bo) => w.nodes.filter(n => T.biomeOf(n.x, n.y) === bo);
assert(cnt('desierto').every(n => n.k !== 'arbol') && cnt('desierto').some(n => n.k === 'cactus'), 'cactus en el desierto');
assert(cnt('pantano').some(n => n.k === 'hongo'), 'hongos en el pantano'); assert(!w.nodes.some(n => !T.biomeOf(n.x, n.y) && (n.k === 'cactus' || n.k === 'hongo')), 'solo en su bioma');
// las criaturas que aparecen en un bioma son de ese bioma
const none = {}; for (const bo of ['desierto', 'cenizas', 'pantano', 'nevado']) {
  const w2 = T.create(5, null), p = T.join(w2, 1, 'P', C.newBuild('guardian', 'espada'), null, { key: 'k' }); [p.x, p.y] = at2(bo); p.hp = p.maxHp = 1e9;
  for (let i = 0; i < 30 * 40; i++) T.step(w2, none, 1 / 30);
  const foes = w2.s.F.filter(e => e.team === 1 && !e.boss && !e.lair && !e.dead); assert(foes.length > 0, bo + ' tiene criaturas'); assert(foes.some(e => T.BIO[bo].foes.includes(e.eid)), bo + ': ' + foes.map(e => e.eid).join(','));
}
// clima: más sed en el desierto, más hambre en la nieve
const m = (bo) => { const w3 = T.create(5, null), p = T.join(w3, 1, 'P', C.newBuild('guardian', 'espada'), null, { key: 'k' }); [p.x, p.y] = at2(bo); p.hp = p.maxHp = 1e9; p.sv = { h: 100, s: 100 }; for (let i = 0; i < 300; i++) { for (const e of w3.s.F) if (e.team === 1) e.dead = true; T.step(w3, none, 1 / 30); } return p.sv; };
const d = m('desierto'), n = m('nevado'), c = m('cenizas'); assert(d.s < c.s - .1, 'desierto: más sed'); assert(n.h < c.h - .1, 'nieve: más hambre');
// cactus
const cn = w.nodes.find(x => x.k === 'cactus'); f.x = cn.x; f.y = cn.y; f.sv.s = 40; cn.rt = 0; f.gcd = 0; assert(/cactus/.test(T.harvest(w, f, cn.id))); assert.strictEqual(f.sv.s, 65);
console.log('Todo bien');
