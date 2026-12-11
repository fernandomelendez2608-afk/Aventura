// v1.88.0 — «Crear protagonista» en el menú (diseño guardado) y chat global con invitaciones a partidas
const fs = require('fs');
const G = require('../globalchat.js');
let bad = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) bad++; };
const conn = () => ({ sent: [], send(t) { this.sent.push(JSON.parse(t)); }, last(a) { return this.sent.filter(m => m.a === a).pop(); }, all(a) { return this.sent.filter(m => m.a === a); } });
const say = (c, m, ctx) => G.handle(c, Object.assign({ t: 'gc', a: 'say' }, m), ctx || { ip: c.ip || '1.1.1.1' });
const realNow = Date.now; let clock = realNow(); Date.now = () => clock; const tick = ms => { clock += ms; };
const A = conn(), B = conn(); A.ip = '1.1.1.1'; B.ip = '2.2.2.2';
const ctx = ip => ({ ip, game: (code, tok) => code === 'ABCDE' && tok === 'tk' ? { n: 2, max: 10 } : null });
// --- servidor del chat
say(A, { name: 'Ana', text: 'hola' }, ctx('1.1.1.1')); ok(A.last('err') && /primero/.test(A.last('err').m), 'sin abrir el chat no se puede escribir');
G.handle(A, { t: 'gc', a: 'join' }, ctx('1.1.1.1')); G.handle(B, { t: 'gc', a: 'join' }, ctx('2.2.2.2'));
ok(A.last('hist') && A.last('hist').h.length === 0 && B.last('hist').n === 2, 'al entrar se recibe el historial y cuántos hay');
say(A, { name: '  ', text: 'hola' }, ctx('1.1.1.1')); ok(A.last('err') && /nombre/.test(A.last('err').m), 'sin nombre da error');
say(A, { name: 'Ana<b>', text: 'Hola <script>alert(1)</script> mira www.malo.com y https://x.io/a y malo.gg' }, ctx('1.1.1.1'));
const m1 = B.last('msg').m; ok(m1.n === 'Ana b' && !/[<>]/.test(m1.x) && !/malo|x\.io/.test(m1.x) && (m1.x.match(/\[enlace\]/g) || []).length >= 3, 'el texto se limpia y los enlaces se tapan: «' + m1.x + '»');
ok(A.last('msg') && A.last('msg').m.id === m1.id, 'el mensaje les llega a todos, también a quien lo escribió');
tick(100); say(A, { name: 'Ana', text: 'otra' }, ctx('1.1.1.1')); ok(A.last('err') && /despacio/.test(A.last('err').m), 'escribir muy seguido se frena');
tick(1500); say(A, { name: 'Ana', text: 'x'.repeat(500) }, ctx('1.1.1.1')); ok(B.last('msg').m.x.length === 200, 'los mensajes largos se cortan a 200 caracteres');
// invitaciones
tick(1500); say(A, { name: 'Ana', text: '', inv: { code: 'ABCDE', tok: 'falsa' } }, ctx('1.1.1.1')); ok(A.last('err') && /ya no est/.test(A.last('err').m), 'no se puede invitar a una partida que no es tuya');
tick(1500); say(A, { name: 'Ana', text: '', inv: { code: 'abcde', tok: 'tk' } }, ctx('1.1.1.1')); const mi = B.last('msg').m; ok(mi.inv && mi.inv.code === 'ABCDE' && mi.inv.n === 2 && mi.inv.max === 10 && mi.x, 'una invitación válida lleva código y plazas');
tick(1500); say(A, { name: 'Ana', text: '', inv: { code: 'ABCDE', tok: 'tk' } }, ctx('1.1.1.1')); ok(A.last('err') && /Espera/.test(A.last('err').m), 'no se puede repetir la invitación enseguida');
// historial y límites
G.reset(); const C = conn(); C.ip = '3.3.3.3'; G.handle(C, { t: 'gc', a: 'join' }, ctx('3.3.3.3'));
for (let i = 0; i < 100; i++) { tick(1300); say(C, { name: 'Cata', text: 'm' + i }, ctx('3.3.3.3')); if (i % 10 === 9) tick(60000); }
ok(G.hist.length === 80 && G.hist[79].x === 'm99', 'el historial guarda los últimos 80 mensajes');
const D = conn(); D.ip = '4.4.4.4'; G.handle(D, { t: 'gc', a: 'join' }, ctx('4.4.4.4')); let sent = 0; for (let i = 0; i < 40; i++) { tick(1250); say(D, { name: 'Dani', text: 'spam' + i }, ctx('4.4.4.4')); } sent = D.all('msg').length; ok(sent <= 14, 'más de 14 mensajes por minuto se bloquean (' + sent + ' pasaron en ~50 s)');
for (let i = 0; i < 6; i++) { tick(10); say(D, { name: 'Dani', text: 'a' + i }, ctx('4.4.4.4')); } tick(1300); say(D, { name: 'Dani', text: 'otro' }, ctx('4.4.4.4')); ok(D.last('err') && /rápido|despacio/.test(D.last('err').m), 'quien insiste queda silenciado un rato');
G.close(C); G.close(D); ok(!G.subs.has(C), 'al cerrarse la conexión sale del chat');
G.reset(); Date.now = realNow;
// --- cliente
const html = fs.readFileSync(__dirname + '/../public/index.html', 'utf8'), srv = fs.readFileSync(__dirname + '/../server.js', 'utf8');
ok(/id="hPf"[^>]*>🎨 Crear protagonista/.test(html) && /id="hGc"[^>]*>💬 Chat global/.test(html), 'bajo «Tu nombre» están los botones Crear protagonista y Chat global');
ok(html.indexOf('id="hName"') < html.indexOf('id="hPf"') && html.indexOf('id="hPf"') < html.indexOf('id="hCreate"'), 'van entre el nombre y «Crear partida»');
ok(/function applyProfile/.test(html) && /applyProfile\(\)/.test(html.split('function onState')[1] || ''), 'el diseño guardado se aplica al elegir protagonista');
ok(/ada-hero-design/.test(html) && /ptRawOf/.test(html) && /localStorage\.setItem\('ada-hero-look'/.test(html), 'se guarda el diseño y su retrato para el Duelo');
ok(/id="lGc"/.test(html) && /data-gcj/.test(html), 'la sala de espera invita al chat y el chat tiene el botón «Unirme»');
ok(/GC\.handle\(c, m,/.test(srv) && /GC\.close\(c\)/.test(srv), 'el servidor enruta el chat global');
ok(/esc\(m\.x\)/.test(html) && /esc\(m\.n\)/.test(html), 'el cliente escapa nombres y textos del chat');
process.exit(bad ? 1 : 0);
