// v3.13.0 — Tierras Rotas: sistema de construcción (suelo, paredes, techo, puerta, ventana, fogata, cofre, candado)
require('./seed.js');
const fs = require('fs');
const C = require('../public/coliseo.js'), T = require('../public/tierras.js'), TR = require('../tierras-rooms.js');
let bad = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) bad++; };
const I = C._i, sleep = ms => new Promise(r => setTimeout(r, ms));
const run = (w, secs, inp) => { for (let i = 0; i < secs * 30; i++) T.step(w, inp || {}, 1 / 30); };
const MAT = { madera: 99, piedra: 99, hierro: 40 };
const mk = (w, pid, name, key, x, y, mats) => { const f = T.join(w, pid, name, C.newBuild('guardian', 'espada'), { x, y }, { key, mats: Object.assign({}, mats || MAT) }); f.inv = 999; f.hp = f.maxHp = 1e9; return f; };
const BX = Math.floor((T.CX + 500) / 16), BY = Math.floor(T.CY / 16), ctr = t => t * 16 + 8, bld = (w, f, k, x, y) => T.build(w, f, 'place', k, BX + x, BY + y);
const w = T.create(61), A = mk(w, 1, 'Ana', 'ka', ctr(BX), ctr(BY) + 20), B = mk(w, 2, 'Beto', 'kb', ctr(BX) + 30, ctr(BY) + 20);
// orden de construcción
ok(/^!Primero el suelo/.test(bld(w, A, 'pared', 0, 0)), 'no se pueden poner paredes sin suelo');
ok(/^!El techo va sobre tu suelo/.test(bld(w, A, 'techo', 0, 0)), 'no se puede poner techo sin suelo');
ok(/^!Se coloca sobre una pared/.test(bld(w, A, 'puerta', 0, 0)) && /^!Se coloca sobre una pared/.test(bld(w, A, 'ventana', 0, 0)), 'puertas y ventanas solo van sobre una pared');
for (let y = 0; y < 3; y++) for (let x = 0; x < 4; x++) ok(/Colocas suelo/.test(bld(w, A, 'suelo', x, y)) || (console.log('   fallo suelo', x, y), false), 'suelo ' + x + ',' + y + (x + y === 0 ? '' : '')) ;
bad += 0;
ok(/^!Ya hay suelo/.test(bld(w, A, 'suelo', 0, 0)), 'no se duplica el suelo');
// paredes en el perímetro (junto al suelo), dejando la puerta abajo
A.x = ctr(BX + 1); A.y = ctr(BY + 1); let wl = 0; for (let x = -1; x <= 4; x++) for (const y of [-1, 3]) { if (x === 1 && y === 3) continue; { const r = bld(w, A, 'pared', x, y); if (/Colocas pared/.test(r)) wl++; else console.log('   pared', x, y, r); } }
for (const y of [0, 1, 2]) for (const x of [-1, 4]) if (/Colocas pared/.test(bld(w, A, 'pared', x, y))) wl++;
ok(wl >= 17, 'las paredes rodean el suelo (' + wl + ' piezas)');
ok(/Colocas puerta/.test(bld(w, A, 'puerta', 1, 3)) === false, 'sin pared en esa casilla la puerta no va (la puerta reemplaza una pared)');
ok(/Colocas pared/.test(bld(w, A, 'pared', 1, 3)) && /Colocas puerta/.test(bld(w, A, 'puerta', 1, 3)) && /Colocas ventana/.test(bld(w, A, 'ventana', 0, -1)), 'pared → puerta y ventana encima');
for (let y = 0; y < 3; y++) for (let x = 0; x < 4; x++) bld(w, A, 'techo', x, y); ok(w.blocks.get((BY + 1) * T.BK + BX + 1).r === 1, 'el techo cubre el suelo');
ok(/^!Faltan materiales/.test(T.build(w, mk(w, 9, 'Pobre', 'kp', ctr(BX), ctr(BY) + 80, { madera: 1 }), 'place', 'pared', BX, BY + 5)), 'sin materiales no se construye');
ok(/^!Está muy lejos/.test(T.build(w, A, 'place', 'suelo', BX + 20, BY)), 'hay que estar cerca de la casilla');
ok(/^!No se puede construir dentro de la zona del pueblo/.test(T.build(w, mk(w, 8, 'X', 'kx', T.CX + 100, T.CY + 100), 'place', 'suelo', Math.floor((T.CX + 100) / 16), Math.floor((T.CY + 100) / 16))), 'no se construye dentro de la zona del pueblo');
ok(/^!Ese terreno es de otro jugador/.test(T.build(w, B, 'place', 'suelo', BX, BY)) && /^!Ese terreno es de otro jugador/.test(T.build(w, B, 'remove', '', BX, BY)), 'nadie construye ni recoge en tu terreno');
// colisiones
A.x = ctr(BX + 1); A.y = ctr(BY + 1); B.x = ctr(BX + 1); B.y = ctr(BY + 6); const ctxA = { b: w.blocks, key: 'ka' }, ctxB = { b: w.blocks, key: 'kb' };
ok(T.blockedAt(ctr(BX - 1), ctr(BY), 5, ctxA) && !T.blockedAt(ctr(BX + 1), ctr(BY + 1), 5, ctxA), 'las paredes bloquean y el interior está libre');
ok(!T.blockedAt(ctr(BX + 1), ctr(BY + 3), 5, ctxA) && !T.blockedAt(ctr(BX + 1), ctr(BY + 3), 5, ctxB), 'una puerta sin candado deja pasar a todos');
ok(/Candado puesto/.test(bld(w, A, 'candado', 1, 3)) && !T.blockedAt(ctr(BX + 1), ctr(BY + 3), 5, ctxA) && T.blockedAt(ctr(BX + 1), ctr(BY + 3), 5, ctxB), 'con candado, solo el dueño pasa por la puerta');
{ const f = { x: ctr(BX + 1), y: ctr(BY + 3) + 4, r: 5 }; T.pushOut(f, ctxB); ok(Math.abs(f.y - ctr(BY + 3)) > 8, 'otro jugador es empujado fuera de la puerta con candado'); }
// recorrido real: el dueño entra y el otro no
A.x = ctr(BX + 1); A.y = ctr(BY + 6); B.x = ctr(BX + 1); B.y = ctr(BY + 6) + 14; for (let i = 0; i < 100; i++) { T.step(w, { 1: { mx: 0, my: -1 }, 2: { mx: 0, my: -1 } }, 1 / 30); }
ok(A.y < ctr(BY + 3) && B.y > ctr(BY + 3), 'caminando: Ana entra por su puerta con candado y Beto se queda fuera (' + Math.round(A.y - BY * 16) + ' / ' + Math.round(B.y - BY * 16) + ')');
// los muros frenan golpes
{ const e = I.mkEnemy(w.s, 'lobo', 3, ctr(BX - 3), ctr(BY + 1)); ok(w.s.nohit(e, A) === true, 'un enemigo no puede golpearte a través de una pared'); const e2 = I.mkEnemy(w.s, 'lobo', 3, ctr(BX + 2), ctr(BY + 1)); ok(w.s.nohit(e2, A) === false, 'sin pared de por medio sí te golpea'); }
// recoger
{ const f2 = mk(w, 3, 'Rec', 'kr', ctr(BX + 20), ctr(BY) + 10); bld(w, f2, 'suelo', 20, 0); T.build(w, f2, 'place', 'techo', BX + 20, BY); const m0 = f2.mats.madera; ok(/Recoges techo/.test(T.build(w, f2, 'remove', '', BX + 20, BY)) && f2.mats.madera === m0 + 1 && w.blocks.get(BY * T.BK + BX + 20).f === 1, 'recoger quita primero el techo y devuelve parte de los materiales');
  ok(/Recoges suelo/.test(T.build(w, f2, 'remove', '', BX + 20, BY)) && !w.blocks.has(BY * T.BK + BX + 20), 'después el suelo, y la casilla queda libre'); }
// cofre
{ ok(/Colocas cofre/.test(bld(w, A, 'cofre', 2, 1)), 'cofre dentro de la casa'); const ch = w.blocks.get((BY + 1) * T.BK + BX + 2); A.x = ctr(BX + 1); A.y = ctr(BY + 1); A.mats.madera = 50; A.b.inv.push({ t: 'g', k: 'casco', q: 1 });
  let r = T.chestOp(w, A, BX + 2, BY + 1, 'dep', 'madera', 30); ok(r.mats.madera === 30 && A.mats.madera === 20, 'guardar materiales en el cofre');
  const n0 = A.b.inv.length; r = T.chestOp(w, A, BX + 2, BY + 1, 'depi', '', 0, n0 - 1); ok(r.items.length === 1 && A.b.inv.length === n0 - 1, 'guardar un objeto de la mochila');
  ok(T.chestOp(w, B, BX + 2, BY + 1, 'open').err, 'otro jugador no abre tu cofre'); B.x = ctr(BX + 2); B.y = ctr(BY + 1) + 8; ok(/otro jugador/.test(T.chestOp(w, B, BX + 2, BY + 1, 'open').err), 'ni siquiera estando junto a él');
  A.x = ctr(BX + 50); ok(/Acércate/.test(T.chestOp(w, A, BX + 2, BY + 1, 'open').err), 'hay que estar junto al cofre'); A.x = ctr(BX + 1);
  r = T.chestOp(w, A, BX + 2, BY + 1, 'reti', '', 0, 0); ok(r.items.length === 0 && A.b.inv.length === n0, 'sacar el objeto'); r = T.chestOp(w, A, BX + 2, BY + 1, 'ret', 'madera', 10); ok(r.mats.madera === 20 && A.mats.madera === 30, 'sacar materiales');
  ok(T.chestOp(w, A, BX + 2, BY + 1, 'dep', '__proto__', 5).err === 'No válido', 'órdenes inventadas se rechazan');
  ok(/Candado puesto/.test(bld(w, A, 'candado', 2, 1)), 'candado también en el cofre'); }
// fogata
{ ok(/Colocas fogata/.test(bld(w, A, 'fogata', 3, 1)) && w.fires.some(f => f.t1 === Infinity), 'la fogata construida es permanente'); A.hp = 10; A.maxHp = 1000; A.hurtT = -99; A.x = ctr(BX + 3); A.y = ctr(BY + 1) + 20; run(w, 3, {}); ok(A.hp > 60, 'cura a quien está cerca (' + Math.round(A.hp) + ')'); A.maxHp = A.hp = 1e9; }
// herencia y persistencia
{ const sv = JSON.parse(JSON.stringify(T.serialize(w))); const w2 = T.create(62, sv); ok(w2.blocks.size === w.blocks.size && w2.fires.some(f => f.t1 === Infinity), 'las construcciones y la fogata se guardan con el mundo (' + w2.blocks.size + ' piezas)');
  const ch2 = w2.blocks.get((BY + 1) * T.BK + BX + 2); ok(ch2 && ch2.ch.mats.madera === 20 && ch2.lk === 1 && ch2.own === 'ka', 'el cofre conserva su contenido, su candado y su dueño');
  const heir = mk(w2, 7, 'Heredero', 'ka', ctr(BX + 1), ctr(BY + 1)); ok(T.chestOp(w2, heir, BX + 2, BY + 1, 'open').mats.madera === 20 && !T.blockedAt(ctr(BX + 1), ctr(BY + 3), 5, { b: w2.blocks, key: 'ka' }), 'el siguiente héroe de la misma cuenta hereda la casa, el cofre y la puerta');
  sv.owners.ka = Date.now() - 31 * 864e5; ok(T.create(63, sv).blocks.size === 0, 'las construcciones de una cuenta inactiva más de 30 días desaparecen'); }
// límites
{ const w3 = T.create(64), big = mk(w3, 1, 'Big', 'kbig', ctr(BX), ctr(BY)); let n = 0, last = ''; for (let i = 0; i < 300; i++) { big.mats = { madera: 99 }; big.x = ctr(BX + (i % 30)); big.y = ctr(BY + Math.floor(i / 30)) + 12; last = T.build(w3, big, 'place', 'suelo', BX + (i % 30), BY + Math.floor(i / 30)); if (/Colocas/.test(last)) n++; } ok(n === T.MAX_OWN && /límite/.test(last), 'tope de ' + T.MAX_OWN + ' piezas por cuenta'); }
// servidor
(async () => {
  const mem = new Map(), store = { get: async k => mem.get(k) || null, set: async (k, v) => { mem.set(k, v); } }; await TR.init(store);
  const mkc = () => { const qq = []; return { q: qq, send: m => qq.push(JSON.parse(m)) }; }; const acc = { key: 'us1' }, ctx = { d: () => acc, save: () => Promise.resolve() }, c = mkc();
  TR.handle(c, { t: 'tr', a: 'enter', name: 'Ana', cls: 'guardian', weapon: 'espada' }, ctx); await sleep(150); const p = [...TR._pls.values()][0]; p.f.mats = { madera: 60, piedra: 20, hierro: 10 }; p.f.x = ctr(BX); p.f.y = ctr(BY) + 14; p.f.inv = 999; p.f.hp = p.f.maxHp = 1e9;
  TR.handle(c, { t: 'tr', a: 'build', o: 'place', k: 'suelo', tx: BX, ty: BY }, ctx); TR.handle(c, { t: 'tr', a: 'build', o: 'place', k: 'cofre', tx: BX, ty: BY }, ctx); await sleep(250);
  const sn = c.q.filter(m => m.a === 's' && m.bl).pop() || {}; ok(sn.bl && sn.bl.some(b => b[0] === BX && b[1] === BY && b[2] === 1 && b[5] === 1 && b[7] === 1) && sn.br, 'el servidor envía las construcciones cercanas (con tus piezas marcadas como tuyas)');
  TR.handle(c, { t: 'tr', a: 'chest', o: 'dep', tx: BX, ty: BY, k: 'madera', n: 20 }, ctx); await sleep(100); const cm = c.q.filter(m => m.a === 'chest').pop(); ok(cm && cm.mats.madera === 20 && cm.tot === 20, 'guardar en el cofre desde el celular');
  TR.handle(c, { t: 'tr', a: 'build', o: 'place', k: 'rara', tx: BX + 1, ty: BY }, ctx); ok(c.q.some(m => m.a === 'msg' && /No válido/.test(m.m)), 'una pieza inventada se rechaza');
  const n1 = c.q.length; await sleep(300); ok(!c.q.slice(n1).some(m => m.a === 's' && m.bl), 'las construcciones no se reenvían en cada paso si nada cambia');
  TR.handle(c, { t: 'tr', a: 'build', o: 'place', k: 'suelo', tx: BX + 1, ty: BY }, ctx); await sleep(200); ok(c.q.slice(n1).some(m => m.a === 's' && m.bl), 'pero sí cuando algo cambia');
  TR.handle(c, { t: 'tr', a: 'leave' }, ctx); TR.saveWorld(true); await sleep(100); ok(/"blocks":\[\[/.test(mem.get('tierras') || ''), 'el mundo guardado incluye las construcciones');
  const hm = fs.readFileSync(__dirname + '/../public/tierras.html', 'utf8'); ok(['id="bB"', 'id="bPal"', 'data-tool', 'drawBlocks', 'drawRoofsB', 'ovChest', "a: 'chest'", "a: 'build'", 'TR.pushOut(mp, { b: blk })'].every(k => hm.includes(k)), 'la página tiene el menú de construcción, el cofre y los techos que se ven por dentro'); TR.stop();
  console.log(bad ? '\n' + bad + ' fallos' : '\nTodo bien'); process.exit(bad ? 1 : 0);
})();
