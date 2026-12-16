// v2.2.2 — formato corto del mapa en los snapshots
require('./seed.js');
const fs = require('fs'), E = require('../engine.js'), S = require('../shared.js');
let bad = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) bad++; };
const turn = g => { g.players[0].auto = false; g.players[0].idle = 0; for (const p of g.players) p.ready = true; E.advanceTurn(g); };
const rnd = n => { let s = '', a = 'gfhmwd?'; for (let i = 0; i < n; i++) s += a[Math.floor(Math.random() * 7)]; return s; };
ok(S.rleDec(S.rleEnc('gggfffffwwd?????')) === 'gggfffffwwd?????' && S.rleDec(S.rleEnc('')) === '' && S.rleDec(S.rleEnc(rnd(5000))).length === 5000, 'codec de terreno: ida y vuelta');
{ const v = '000011111100010101111'; ok(S.visDec(S.visEnc(v)) === v && S.visDec(S.visEnc('')) === '', 'codec de visión: ida y vuelta'); }
const check = (g, name) => {
  const a = E.snapshot(g, 0), b = E.snapshot(g, 0, undefined, true);
  ok(b.pk === 1 && S.rleDec(b.terr) === a.terr && S.visDec(b.vis) === a.vis, name + ': el snapshot corto se descomprime igual que el largo');
  const A = JSON.stringify(a).length, B = JSON.stringify(b).length; ok(B < A, name + ': ' + Math.round(A / 1024) + ' KB → ' + Math.round(B / 1024) + ' KB (' + Math.round(100 * B / A) + '%)'); return [A, B];
};
{ const g = E.createGame('M1', 'Ana', 'tok'); g.cfg.mode = 'civ'; for (let i = 0; i < 40; i++) E.addBot(g, ''); E.startGame(g); g.cfg.sim = true; for (let i = 0; i < 5; i++) turn(g); const [A, B] = check(g, 'Civilización 41 jugadores'); ok(B < A * 0.6, 'pesa menos de 60 %'); }
{ const g = E.createGame('M2', 'Ana', 'tok'); g.cfg.mode = 'mundo'; g.cfg.worldMap = 'azar'; g.cfg.worldSize = 'gigante'; E.startGame(g); for (let i = 0; i < 2; i++) turn(g); const [A, B] = check(g, 'Mundo abierto gigante'); ok(B < A * 0.5, 'pesa menos de la mitad'); }
{ const g = E.createGame('M3', 'Ana', 'tok'); E.addBot(g, ''); E.startGame(g); check(g, 'Partida normal'); }
const h = fs.readFileSync(__dirname + '/../public/index.html', 'utf8'), sv = fs.readFileSync(__dirname + '/../server.js', 'utf8'), lc = fs.readFileSync(__dirname + '/../public/local.js', 'utf8');
ok(/SH\.rleDec\(S\.terr\)/.test(h) && /undefined, true\)/.test(sv) && (lc.match(/undefined, true\)/g) || []).length === 3, 'servidor, modo sin conexión y cliente usan el formato corto');
if (bad) { console.log(bad + ' pruebas fallaron'); process.exit(1); } console.log('\nTodo bien');
