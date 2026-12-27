'use strict';
/* Avisos a Discord por webhook (v3.23.0). No necesita ningún bot: solo la dirección del webhook de cada canal.
 * Variables de entorno (todas opcionales; sin ellas no se envía nada):
 *   DISCORD_WEBHOOK_ANUNCIOS         webhook del canal #anuncios (novedades de cada versión)
 *   DISCORD_WEBHOOK_CLASIFICATORIA   webhook del canal #clasificatoria (sala diaria y resultados)
 *   DISCORD_WEBHOOK_URL              si solo pones uno, se usa para los dos canales
 *   DISCORD_ROLE_CLASIF              (opcional) id del rol a avisar cuando se abre la sala del día
 *   DISCORD_ANNOUNCE_VERSION=0       desactiva el aviso de versión nueva
 *   DISCORD_TEST=1                   envía un mensaje de prueba al arrancar (quítalo después)
 * Nunca lanza errores hacia el juego: si Discord falla, solo escribe una línea en el registro (sin mostrar la dirección). */
const URL_OK = /^https:\/\/(?:ptb\.|canary\.)?(?:discord|discordapp)\.com\/api\/(?:v\d+\/)?webhooks\/\d+\/[\w-]+(?:\?.*)?$/;
const GOLD = 0xe0b24a, GREEN = 0x4caf6e, BLUE = 0x5b7fd6, RED = 0xc4524d;

function clean(s, n) { // texto de jugadores: sin menciones ni formato que rompa el mensaje
  return String(s == null ? '' : s).replace(/[@`*_~|>\\]/g, c => c === '@' ? '＠' : '\\' + c).replace(/[\r\n]+/g, ' ').trim().slice(0, n || 40);
}

class Discord {
  constructor(env, store, opt) {
    env = env || {}; opt = opt || {};
    const one = env.DISCORD_WEBHOOK_URL;
    this.hooks = { anuncios: env.DISCORD_WEBHOOK_ANUNCIOS || one || '', clasificatoria: env.DISCORD_WEBHOOK_CLASIFICATORIA || one || '' };
    this.test = !!opt.insecureTest; // solo para las pruebas automáticas: acepta http://127.0.0.1
    for (const k of Object.keys(this.hooks)) if (this.hooks[k] && !this.valid(this.hooks[k])) { console.error('Discord: la dirección del webhook de «' + k + '» no es válida; se ignora.'); this.hooks[k] = ''; }
    this.role = /^\d{5,25}$/.test(env.DISCORD_ROLE_CLASIF || '') ? env.DISCORD_ROLE_CLASIF : '';
    this.url = String(opt.publicUrl || env.PUBLIC_URL || env.RENDER_EXTERNAL_URL || 'https://aventura-de-almas.onrender.com').replace(/\/+$/, '');
    this.announceVersion = env.DISCORD_ANNOUNCE_VERSION !== '0';
    this.store = store || null; this.sentKeys = null; this.q = []; this.busy = false; this.gap = opt.gap === undefined ? 1200 : opt.gap; this.sent = 0; this.failed = 0;
  }
  valid(u) { return URL_OK.test(u) || (this.test && /^http:\/\/127\.0\.0\.1:\d+\/api\/webhooks\/\d+\/[\w-]+$/.test(u)); }
  get enabled() { return !!(this.hooks.anuncios || this.hooks.clasificatoria); }
  describe() { return Object.keys(this.hooks).filter(k => this.hooks[k]).join(' + ') || 'ninguno'; }
  post(kind, payload) { // encola; devuelve una promesa que nunca falla
    const url = this.hooks[kind]; if (!url) return Promise.resolve(false);
    return new Promise(res => { this.q.push({ url, payload, res, tries: 0 }); this.pump(); });
  }
  async pump() {
    if (this.busy) return; this.busy = true;
    while (this.q.length) {
      const it = this.q.shift(); let ok = false, wait = 0;
      try {
        const ac = new AbortController(), t = setTimeout(() => ac.abort(), 8000);
        const r = await fetch(it.url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(it.payload), signal: ac.signal }).finally(() => clearTimeout(t));
        if (r.status === 429 && it.tries < 2) { let ra = 2; try { ra = Number((await r.json()).retry_after) || 2; } catch (e) { /* nada */ } wait = Math.min(30, ra) * 1000; it.tries++; this.q.unshift(it); }
        else if (r.ok) ok = true;
        else console.error('Discord: respondió ' + r.status);
      } catch (e) { console.error('Discord: no se pudo enviar (' + (e && e.name === 'AbortError' ? 'tiempo agotado' : e && e.message) + ')'); }
      if (!wait) { if (ok) this.sent++; else this.failed++; it.res(ok); }
      await new Promise(r => setTimeout(r, wait || this.gap));
    }
    this.busy = false;
  }
  async once(key, kind, payload) { // no repite el mismo aviso (aunque el servidor se reinicie, si hay guardado en la nube)
    if (!this.hooks[kind]) return false;
    try {
      if (this.store && !this.sentKeys) { try { this.sentKeys = JSON.parse(await this.store.get('discord-sent') || '[]'); } catch (e) { this.sentKeys = []; } }
      this.sentKeys = this.sentKeys || [];
      if (this.sentKeys.includes(key)) return 'dup';
      this.sentKeys.push(key); if (this.sentKeys.length > 60) this.sentKeys.shift();
      if (this.store) await this.store.set('discord-sent', JSON.stringify(this.sentKeys)).catch(() => {});
    } catch (e) { /* si falla el guardado, se envía igualmente */ }
    return this.post(kind, payload);
  }
  /* ---- mensajes ---- */
  rankedOpen(info, ping) { // info: { n, e, d, score, startAt } ; room: { n, max }
    const ts = Math.floor(info.startAt / 1000);
    const emb = { title: `🏆 Clasificatoria de hoy: ${info.e || ''} ${clean(info.n, 40)}`, description: clean(info.d, 220) + (info.score ? '\nGana el primero en llegar a la meta de puntos.' : ''), color: GOLD,
      fields: [{ name: 'Empieza', value: `<t:${ts}:t> · <t:${ts}:R>`, inline: true }, { name: 'Turnos', value: '6 horas, sin límite', inline: true }, { name: 'Cómo entrar', value: `Con tu cuenta, en ${this.url}\nPestaña **2 · Partidas** → clasificatoria` }], footer: { text: 'Doble experiencia por jugar la clasificatoria' } };
    const p = { username: 'Aventura de almas', embeds: [emb], allowed_mentions: { parse: [] } };
    if (ping && this.role) { p.content = `<@&${this.role}> ¡Ya está la sala de hoy!`; p.allowed_mentions = { parse: [], roles: [this.role] }; }
    return p;
  }
  rankedStart(info, g) { return { username: 'Aventura de almas', allowed_mentions: { parse: [] }, embeds: [{ title: '⚔️ ¡Empezó la clasificatoria!', description: `${info.e || ''} **${clean(info.n, 40)}** · ${g.humans} ${g.humans === 1 ? 'jugador' : 'jugadores'} con cuenta y ${g.bots} bots.\nLos turnos duran 6 horas: entra con tu cuenta y juega a tu ritmo.`, color: BLUE }] }; }
  rankedResult(info, g) { // g: { rows:[{name,bot,score,win}], lost, turn }
    const med = ['🥇', '🥈', '🥉'];
    const body = g.lost ? '💀 La partida terminó en derrota para todos.' : g.rows.slice(0, 3).map((r, i) => `${med[i]} **${clean(r.name, 24)}**${r.bot ? ' (bot)' : ''} · ${r.score} pts`).join('\n');
    return { username: 'Aventura de almas', allowed_mentions: { parse: [] }, embeds: [{ title: `🏁 Terminó la clasificatoria: ${info.e || ''} ${clean(info.n, 40)}`, description: body + `\n\nTurnos jugados: ${g.turn}`, color: g.lost ? RED : GREEN }] };
  }
  version(v, title, bullets) {
    return { username: 'Aventura de almas', allowed_mentions: { parse: [] }, embeds: [{ title: `🆕 Versión ${clean(v, 12)}${title ? ' — ' + clean(title, 80) : ''}`, description: (bullets && bullets.length ? bullets.map(b => '• ' + clean(b, 300)).join('\n') + '\n\n' : '') + `Se actualiza sola al abrir el juego: ${this.url}`, color: GOLD }] };
  }
  testMsg(kind) { return { username: 'Aventura de almas', allowed_mentions: { parse: [] }, embeds: [{ title: '✅ Conexión con el juego lista', description: `Este canal recibirá los avisos de **${kind}**.`, color: GREEN }] }; }
}

function changelog(readme, version) { // saca el título y las viñetas de la sección de esa versión del README (sin detalles técnicos)
  const m = new RegExp('^## v' + version.replace(/\./g, '\\.') + ' — (.*)$([\\s\\S]*?)(?=^## v|\\s*$(?![\\s\\S]))', 'm').exec(readme || ''); if (!m) return null;
  const bullets = m[2].split('\n').filter(l => /^- /.test(l)).map(l => l.slice(2).split(/(?<=[.!?])\s+/).filter(s => !/`|^Solo cambia|^Archivos? /i.test(s)).join(' ').replace(/\*\*/g, '').trim()).filter(Boolean).slice(0, 4);
  return { title: m[1].trim(), bullets };
}
module.exports = { Discord, changelog, clean };
