// v1.88.1 — detectar archivos viejos: versión de cada archivo del cliente, comprobación contra el servidor y actualización de la copia guardada
const fs = require('fs'), http = require('http'), { spawn } = require('child_process');
let bad = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) bad++; };
const V = require('../package.json').version, rd = f => fs.readFileSync(__dirname + '/../' + f, 'utf8');
const mark = f => (/ADA_BUILD:(\d+\.\d+\.\d+)/.exec(rd(f)) || [])[1];
ok(mark('public/index.html') === V && mark('public/duelo.html') === V && mark('public/duelo.js') === V, 'index.html, duelo.html y duelo.js llevan la misma versión que package.json (' + V + ')');
ok(new RegExp("CLIENT_VER = '" + V.replace(/\./g, '\\.') + "'").test(rd('public/index.html')) && new RegExp("DUELO_VER = '" + V.replace(/\./g, '\\.') + "'").test(rd('public/duelo.html')), 'las constantes que compara el cliente también');
ok(/adaPurge/.test(rd('public/index.html')) && /hStale/.test(rd('public/index.html')) && /ada-purged/.test(rd('public/duelo.html')), 'el cliente compara con el servidor, se actualiza solo una vez y avisa si el servidor tiene archivos viejos');
ok(/ada-app-v[2-9]/.test(rd('public/sw.js')), 'la copia guardada del service worker se renovó');
const port = 3980 + (process.pid % 15), dir = '/tmp/ada-f66';
fs.rmSync(dir, { recursive: true, force: true });
const srv = spawn('node', ['server.js'], { cwd: __dirname + '/..', env: { ...process.env, DATA_DIR: dir, PORT: String(port) }, stdio: 'ignore' });
setTimeout(() => {
  http.get({ port, path: '/api/version' }, r => { let b = ''; r.on('data', d => b += d); r.on('end', () => {
    let j = {}; try { j = JSON.parse(b); } catch (e) {}
    ok(j.version === V && j.files && j.files['index.html'] === V && j.files['duelo.html'] === V && j.files['duelo.js'] === V, '/api/version dice la versión de cada archivo servido: ' + JSON.stringify(j.files));
    srv.kill(); fs.rmSync(dir, { recursive: true, force: true }); process.exit(bad ? 1 : 0);
  }); }).on('error', e => { ok(false, 'el servidor no respondió: ' + e.message); srv.kill(); process.exit(1); });
}, 1500);
