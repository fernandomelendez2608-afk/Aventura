// v3.15.0 — menú principal en 3 pestañas con tipografía pixel art
require('./seed.js');
const fs = require('fs');
let bad = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) bad++; };
const h = fs.readFileSync(__dirname + '/../public/index.html', 'utf8');
const part = id => { const i = h.indexOf('id="' + id + '"'), nx = ['tp1', 'tp2', 'tp3'].map(x => h.indexOf('id="' + x + '"', i + 5)).filter(x => x > i), end = nx.length ? Math.min(...nx) : h.indexOf('<p class="sub" style="margin:18px 0">', i); return h.slice(i, end > i ? end : h.length); };
const t1 = part('tp1'), t2 = part('tp2'), t3 = part('tp3');
ok(['hAcc', 'hName', 'hPf', 'hGc', 'hPfPrev'].every(k => t1.includes('id="' + k + '"')), 'pestaña 1 (Perfil): cuenta, nombre, protagonista y chat global');
ok(['hCreate', 'hCode', 'hJoin', 'hSaved', 'hList', 'hSlots', 'hErr'].every(k => t2.includes('id="' + k + '"')) && t2.indexOf('hCreate') < t2.indexOf('hSaved'), 'pestaña 2 (Partidas): crear, unirse y tus partidas, en ese orden');
ok(['hLocal', '/coliseo', '/tierras', '/duelo'].every(k => t3.includes(k)), 'pestaña 3 (Modos): sin conexión, Coliseo, Tierras Rotas y Duelo');
ok(!t1.includes('hCreate') && !t2.includes('hLocal') && !t3.includes('hSaved'), 'cada cosa está en una sola pestaña');
ok(h.includes('id="hStale"') && h.indexOf('id="hStale"') < h.indexOf('id="tp1"'), 'el aviso de actualización queda arriba, visible en todas las pestañas');
const nav = h.slice(h.indexOf('id="tabs"'), h.indexOf('id="tabs"') + 700); ok(['id="tbL"', 'data-tab="1"', 'data-tab="2"', 'data-tab="3"', 'id="tbR"'].every(k => nav.includes(k)) && nav.indexOf('tbL') < nav.indexOf('data-tab="1"') && nav.indexOf('data-tab="3"') < nav.indexOf('tbR'), 'barra inferior «‹ 1 2 3 ›» de izquierda a derecha');
ok(/localStorage\.setItem\('ada_tab'/.test(h) && /adaTab/.test(h) && /Math\.abs\(dx\) > 70/.test(h), 'recuerda la última pestaña y se puede deslizar el dedo');
ok(/new MutationObserver[\s\S]*hSlots[\s\S]*set\(2\)/.test(h), 'si hay que elegir un bot para entrar a una partida empezada, salta a la pestaña 2');
ok((h.match(/@font-face/g) || []).length === 3 && /data:font\/woff2;base64,/.test(h) && !/fonts\.googleapis|fonts\.gstatic/.test(h), 'las 3 tipografías pixel van incrustadas (sin descargar nada, funcionan sin conexión)');
ok(/font-variant-ligatures:none/.test(h), 'sin ligaduras (la «fi» de Perfil se veía rota)');
const ids = [...h.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]); ok(ids.filter((x, i) => ids.indexOf(x) !== i).length === 0, 'ningún id repetido en la página');
console.log(bad ? '\n' + bad + ' fallos' : '\nTodo bien'); process.exit(bad ? 1 : 0);
