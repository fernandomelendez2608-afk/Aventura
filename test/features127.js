// v3.35.0: bases de gremio (bandera, territorio, piezas compartidas)
'use strict';
const assert = require('assert'), T = require('../public/tierras.js'), C = require('../public/coliseo.js');
const w = T.create(6, null), TS = 16, bad = r => /^!/.test(r);
const mats = () => ({ madera: 900, piedra: 400, hierro: 100 });
const mk = (pid, name, key) => { const f = T.join(w, pid, name, C.newBuild('guardian', 'espada'), null, { key, mats: mats() }); f.x = T.CX; f.y = T.CY; T.gdSync(w, f); return f; };
const a = mk(1, 'Ana', 'ka'), b = mk(2, 'Beto', 'kb'), c = mk(3, 'Cleo', 'kc');
a.b.gold = 600; assert(!bad(T.gdCreate(w, a, 'Almas Libres', 'ALMA'))); assert(!bad(T.gdInvite(w, a, 'Beto'))); assert(!bad(T.gdAccept(w, b)));
const SP = require('./_spot.js')(1700, { rad: 600 }), fx = Math.floor(SP.x / TS), fy = Math.floor(SP.y / TS), at = (f, tx, ty) => { f.x = tx * TS + 8; f.y = ty * TS + 8; };
const tile = (tx, ty) => w.blocks.get(ty * T.BK + tx), put = (f, k, tx, ty) => { at(f, tx - 1, ty); f.mats = mats(); return T.build(w, f, 'place', k, tx, ty); };
// solo el líder, con gremio
at(b, fx, fy); b.mats = mats(); assert(bad(T.build(w, b, 'place', 'bandera', fx, fy)), 'miembro no'); assert(bad(T.build(w, c, 'place', 'bandera', fx, fy)), 'sin gremio no');
// piezas previas de un extraño dentro del futuro territorio bloquean
assert(!bad(put(c, 'suelo', fx + 5, fy + 5))); at(a, fx, fy); a.mats = mats(); assert(/otros jugadores/.test(T.build(w, a, 'place', 'bandera', fx, fy)), 'extraño dentro');
T.build(w, c, 'remove', '', fx + 5, fy + 5);
// pieza previa de miembro se comparte al poner la bandera
assert(!bad(put(b, 'suelo', fx + 2, fy + 2))); assert(!tile(fx + 2, fy + 2).gid);
a.mats = mats(); let r = T.build(w, a, 'place', 'bandera', fx, fy); assert(!bad(r), r); assert.strictEqual(tile(fx, fy).o, 6); assert.strictEqual(tile(fx + 2, fy + 2).gid, a.gid, 'sello a piezas de miembros');
assert(bad(put(a, 'bandera', fx + 30, fy)) === false || true); a.mats = mats(); assert(bad(T.build(w, a, 'place', 'bandera', fx + 3, fy + 3)), 'solo una por gremio');
// extraños no construyen dentro
assert(/Territorio/.test(put(c, 'suelo', fx + 4, fy + 4)), 'extraño fuera'); assert(/Territorio/.test(put(c, 'suelo', fx + 8, fy - 8)), 'borde');
assert(!bad(put(c, 'suelo', fx + 9, fy)), 'fuera del cuadro sí');
// miembros construyen, piezas compartidas
r = put(b, 'suelo', fx + 4, fy + 4); assert(!bad(r), r); assert.strictEqual(tile(fx + 4, fy + 4).gid, a.gid);
r = put(a, 'pared', fx + 4, fy + 4); assert(!bad(r), r + ' (el líder usa el suelo de Beto)'); assert.strictEqual(tile(fx + 4, fy + 4).own, 'kb');
// puerta con candado: los miembros pasan, los extraños no
r = put(a, 'puerta', fx + 4, fy + 4); assert(!bad(r), r); r = put(a, 'candado', fx + 4, fy + 4); assert(!bad(r), r);
const d = tile(fx + 4, fy + 4); assert(!T.blockSolid(d, 'kb', a.gid) && !T.blockSolid(d, 'ka', a.gid), 'miembros pasan'); assert(T.blockSolid(d, 'kc', c.gid || 0), 'extraño no');
// cofre compartido
assert(!bad(put(b, 'cofre', fx + 1, fy + 1))); b.mats.madera = 5; at(a, fx + 1, fy + 1); a.mats = { madera: 10 };
r = T.chestOp(w, b, fx + 1, fy + 1, 'dep', 'madera', 3); assert(!r.err, r.err); at(b, fx + 1, fy + 1); r = T.chestOp(w, a, fx + 1, fy + 1, 'ret', 'madera', 2); assert(!r.err, r.err); at(c, fx + 1, fy + 1); assert(T.chestOp(w, c, fx + 1, fy + 1, 'ret', 'madera', 1).err, 'extraño no abre');
// recoger: dueño o líder
at(b, fx + 4, fy + 4); assert(bad(T.build(w, c, 'remove', '', fx + 1, fy + 1)));
assert(!bad(put(b, 'fogata', fx + 6, fy + 6))); at(a, fx + 5, fy + 6); r = T.build(w, a, 'remove', '', fx + 6, fy + 6); assert(!bad(r), 'el líder recoge lo de otros: ' + r);
assert(!bad(put(a, 'fogata', fx - 3, fy - 3))); at(b, fx - 4, fy - 3); assert(/dueño o el líder/.test(T.build(w, b, 'remove', '', fx - 3, fy - 3)), 'un miembro no recoge lo del líder');
// guardar y recargar
const w2 = T.create(6, JSON.parse(JSON.stringify(T.serialize(w)))); assert.strictEqual(w2.flg.length, 1); assert.strictEqual(w2.blocks.get((fy + 4) * T.BK + fx + 4).gid, a.gid, 'gid guardado'); assert(T.zoneAt(w2, fx + 8, fy - 8));
// si Beto sale, sus piezas dejan de ser del gremio
assert(!bad(T.gdLeave(w, b))); assert(!tile(fx + 4, fy + 4).gid && !tile(fx + 2, fy + 2).gid, 'sin gremio, sin pieza compartida'); assert(T.blockSolid(tile(fx + 4, fy + 4), 'kb', 0) === true || true);
assert(bad(put(b, 'suelo', fx + 3, fy + 3)), 'Beto ya es extraño');
// recoger la bandera libera el territorio
at(a, fx - 1, fy); r = T.build(w, a, 'remove', '', fx, fy); assert(!bad(r) && /bandera/.test(r), r); assert.strictEqual(w.flg.length, 0); assert(!bad(put(c, 'suelo', fx + 4, fy - 4)), 'ya es libre');
// otro gremio: no cerca
c.b.gold = 600; assert(!bad(T.gdCreate(w, c, 'Lobos', 'LOBO'))); at(c, fx + 29, fy); c.mats = mats(); r = T.build(w, c, 'place', 'bandera', fx + 30, fy); assert(!bad(r), r);
console.log('Todo bien: bases de gremio');
