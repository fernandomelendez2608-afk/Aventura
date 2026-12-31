// v3.24.0 — botón de Discord en el menú (solo si hay enlace de invitación)
const { spawn } = require('child_process'), fs = require('fs');
let bad = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) bad++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const run = async (port, inv) => { const dir = '/tmp/ada-dcb' + port; fs.rmSync(dir, { recursive: true, force: true });
  const env = { ...process.env, DATA_DIR: dir, PORT: String(port) }; delete env.DISCORD_INVITE; if (inv !== undefined) env.DISCORD_INVITE = inv;
  const srv = spawn('node', ['server.js'], { cwd: __dirname + '/..', env, stdio: 'ignore' }); await sleep(2500);
  let j = null; try { j = await (await fetch('http://127.0.0.1:' + port + '/api/discord')).json(); } catch (e) { /* nada */ } srv.kill(); return j; };
(async () => {
  let j = await run(3981); ok(j && j.invite === null, 'sin enlace configurado no hay botón');
  j = await run(3982, 'https://discord.gg/abcDEF123'); ok(j && j.invite === 'https://discord.gg/abcDEF123', 'con un enlace discord.gg se ofrece');
  j = await run(3983, 'https://discord.com/invite/abc-1'); ok(j && j.invite === 'https://discord.com/invite/abc-1', 'también el formato discord.com/invite');
  j = await run(3984, 'https://evil.com/x'); ok(j && j.invite === null, 'un enlace que no es de Discord se ignora');
  j = await run(3985, 'javascript:alert(1)'); ok(j && j.invite === null, 'ni esquemas raros');
  const h = fs.readFileSync(__dirname + '/../public/index.html', 'utf8');
  ok(/id="hDc" hidden/.test(h) && /\/api\/discord/.test(h) && /noopener/.test(h), 'el menú tiene el botón oculto hasta que haya enlace');
  console.log(bad ? 'FALLÓ ' + bad : 'Todo bien'); process.exit(bad ? 1 : 0);
})();
