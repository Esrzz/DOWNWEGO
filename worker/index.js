// Las salas para jugar con otros, y los amigos. El Worker solo presenta a los jugadores: la partida va directo entre los navegadores (WebRTC) y nunca pasa por acá.
// Una sala es un objeto durable con el código como nombre. Duerme entre mensajes, así que esperar no gasta.
import { DurableObject } from 'cloudflare:workers'
const LETRAS = 'ABCDEFGHJKMNPQRSTUVWXYZ', CODIGO = /^[A-HJKMNP-Z]{5}$/, TOPE = 4, GRACIA = 60e3, LARGO = 16000, STUN = [{ urls: 'stun:stun.cloudflare.com:3478' }]
const json = (d, status = 200) => new Response(JSON.stringify(d), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } })
const azar = (n) => [...crypto.getRandomValues(new Uint8Array(n))]
/** Solo letras de verdad: 23 entran 11 veces en 253, lo que sobra se descarta */
const codigo = (largo = 5) => { let s = ''; while (s.length < largo) for (const b of azar(8)) if (b < 253 && s.length < largo) s += LETRAS[b % 23]; return s }
const local = (h) => /^(localhost|127\.0\.0\.1|\[::1\])$/.test(h)
/** Desde otra página no se puede usar: ni gastar el cupo ni entrar a una sala */
function propio(req) { const o = req.headers.get('origin'); if (!o) return false; try { const a = new URL(o), b = new URL(req.url); return a.host === b.host || (local(a.hostname) && local(b.hostname)) } catch { return false } }

const hexa = () => azar(24).map((b) => b.toString(16).padStart(2, '0')).join('')
/** Lo de los amigos. Cada uno tiene su código, que se puede pasar, y su llave, que solo sabe su navegador. */
async function amigos(req, env, ip) {
  if (!(await env.FRENO_AMIGOS.limit({ key: ip })).success) return json({ error: 'muchas' }, 429); const t = await req.text(); let m; try { m = t.length < 2000 && JSON.parse(t) } catch { /* mal escrito */ } if (!m || typeof m !== 'object') return json({ error: 'red' }, 400)
  if (m.hace === 'nuevo') { if (!(await env.FRENO_CREAR.limit({ key: ip })).success) return json({ error: 'muchas' }, 429); for (let i = 0; i < 6; i++) { const c = codigo(8), llave = await persona(env, c).crear(c, nombre(m.nombre)); if (llave) return json({ codigo: c, llave }) } return json({ error: 'red' }, 503) }
  return PERSONA.test(m.codigo) && typeof m.llave === 'string' ? json(await persona(env, m.codigo).pide(m)) : json({ error: 'llave' })
}
const PERSONA = /^[A-HJKMNP-Z]{8}$/, persona = (env, c) => env.PERSONAS.get(env.PERSONAS.idFromName(c))

export default {
  async fetch(req, env) {
    const u = new URL(req.url); if (!u.pathname.startsWith('/api/')) return env.ASSETS.fetch(req)
    if (!propio(req)) return json({ error: 'origen' }, 403)
    const ip = req.headers.get('cf-connecting-ip') || 'local'
    if (u.pathname === '/api/salas' && req.method === 'POST') {
      if (!(await env.FRENO_CREAR.limit({ key: ip })).success) return json({ error: 'muchas' }, 429)
      for (let i = 0; i < 6; i++) { const c = codigo(), llave = await env.SALAS.get(env.SALAS.idFromName(c)).crear(); if (llave) return json({ codigo: c, llave }) }
      return json({ error: 'ocupado' }, 503)
    }
    if (u.pathname === '/api/amigos' && req.method === 'POST') return amigos(req, env, ip)
    const m = /^\/api\/salas\/([A-Za-z]{5})\/ws$/.exec(u.pathname), c = m?.[1].toUpperCase()
    if (c && CODIGO.test(c) && req.headers.get('upgrade') === 'websocket') {
      if (!(await env.FRENO_ENTRAR.limit({ key: ip })).success) return json({ error: 'muchas' }, 429)
      return env.SALAS.get(env.SALAS.idFromName(c)).fetch(req)
    }
    return json({ error: 'nada' }, 404)
  }
}

/** Servidores para encontrarse. Con las claves de TURN cargadas, agrega el de respaldo con un permiso que vence; sin ellas o si falla, queda STUN. */
async function hielo(env) {
  if (!env.TURN_KEY_ID || !env.TURN_KEY_API_TOKEN) return STUN
  try {
    const r = await fetch(`https://rtc.live.cloudflare.com/v1/turn/keys/${env.TURN_KEY_ID}/credentials/generate-ice-servers`, { method: 'POST', headers: { authorization: `Bearer ${env.TURN_KEY_API_TOKEN}`, 'content-type': 'application/json' }, body: JSON.stringify({ ttl: 43200 }), signal: AbortSignal.timeout(3000) })
    if (!r.ok) throw new Error('respondió ' + r.status); const L = [].concat((await r.json()).iceServers || [])
    // Los navegadores no dejan usar el puerto 53 y se demoran probándolo
    const S = L.map((s) => ({ ...s, urls: [].concat(s.urls).filter((q) => !/:53(\?|$)/.test(q)) })).filter((s) => s.urls.length); return S.length ? S : STUN
  } catch (e) { console.warn('TURN no disponible:', e.message); return STUN }
}
const nombre = (s) => String(s ?? '').normalize('NFC').replace(/[^\p{L}\p{N} ._-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16) || 'Minero'

export class Sala extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.freno = new Map(); ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong')) }
  async crear() {
    if (await this.ctx.storage.get('llave')) return null; const llave = hexa()
    await this.ctx.storage.put('llave', llave); await this.ctx.storage.setAlarm(Date.now() + GRACIA); return llave
  }
  async fetch() {
    const { 0: a, 1: b } = new WebSocketPair(); for (const ws of this.ctx.getWebSockets()) { const q = ws.deserializeAttachment(); if (q?.n < 0 && !q.fuera && Date.now() - (q.t || 0) > 15e3) this.echar(ws, 'red') } /* los que no se presentan no ocupan lugar */
    if (this.ctx.getWebSockets().length > 12) return json({ error: 'muchas' }, 429)
    this.ctx.acceptWebSocket(b); b.serializeAttachment({ n: -1, t: Date.now() }); return new Response(null, { status: 101, webSocket: a })
  }
  /** Los que ya se presentaron. n: 0 es el anfitrión */
  gente() { return this.ctx.getWebSockets().map((ws) => ({ ws, ...ws.deserializeAttachment() })).filter((q) => q.n >= 0) }
  di(ws, d) { try { ws.send(JSON.stringify(d)) } catch { /* ya se fue */ } }
  echar(ws, por) { this.di(ws, { k: 'no', por }); ws.serializeAttachment({ n: -1, fuera: true }); try { ws.close(4000, por) } catch { /* ya cerrado */ } }
  /** 40 mensajes por segundo sostenidos: de sobra para presentarse */
  pasa(ws) { const t = Date.now(), f = this.freno.get(ws) || { q: 240, t }; f.q = Math.min(240, f.q + (t - f.t) * 0.04) - 1; f.t = t; this.freno.set(ws, f); return f.q > 0 }
  async webSocketMessage(ws, d) {
    const yo = ws.deserializeAttachment() || {}; if (yo.fuera) return; if (typeof d !== 'string' || d.length > LARGO || !this.pasa(ws)) return this.echar(ws, 'mucho')
    let m; try { m = JSON.parse(d) } catch { return } if (!m || typeof m !== 'object') return
    if (yo.n < 0) return m.k === 'hola' ? this.hola(ws, m) : undefined
    if (m.k === 'cierra' && yo.n === 0) return this.cerrar('cerrada')
    if (m.k === 'echa' && yo.n === 0) { const q = this.gente().find((x) => x.n === m.a && x.n > 0); if (q) this.echar(q.ws, m.por === 'llena' ? 'llena' : 'cerrada'); return }
    if (m.k === 'sigue' && yo.n === 0) return void (await this.ctx.storage.put('sigue', [].concat(m.L).filter((n) => Number.isInteger(n) && n > 0 && n < TOPE)))
    // Un invitado solo le habla al anfitrión; el anfitrión, a cualquiera
    if (m.k === 'va') { const a = yo.n ? 0 : m.a, q = this.gente().find((x) => x.n === a && x.n !== yo.n); if (q) this.di(q.ws, { k: 'va', de: yo.n, d: m.d }) }
  }
  async hola(ws, m) {
    const llave = await this.ctx.storage.get('llave'); if (!llave) return this.echar(ws, 'nada')
    const v = String(m.v || '').slice(0, 40), id = String(m.id || ''), G = this.gente()
    if (m.llave !== undefined) {
      if (m.llave !== llave) return this.echar(ws, 'llave'); for (const q of G) if (q.n === 0) this.echar(q.ws, 'otro')
      await this.ctx.storage.put('v', v); await this.ctx.storage.deleteAlarm(); ws.serializeAttachment({ n: 0 }); return this.di(ws, { k: 'sala', n: 0, ice: await hielo(this.env) })
    }
    if (!/^[\w-]{16,64}$/.test(id)) return this.echar(ws, 'nada'); const v0 = await this.ctx.storage.get('v'); if (v0 !== undefined && v !== v0) return this.echar(ws, 'version')
    const jefe = G.find((q) => q.n === 0); if (!jefe) return this.echar(ws, 'espera')
    for (const q of G) if (q.id === id) this.echar(q.ws, 'otro') // volvió a entrar: el lugar es suyo
    const usados = new Set([...this.gente().map((q) => q.n), ...((await this.ctx.storage.get('sigue')) || [])]) /* también los que perdieron este hilo y siguen jugando directo */; let n = 1; while (usados.has(n)) n++; if (n >= TOPE) return this.echar(ws, 'llena')
    const no = nombre(m.nombre); ws.serializeAttachment({ n, id }); const ice = await hielo(this.env); this.di(jefe.ws, { k: 'entra', n, id, nombre: no, ice }); this.di(ws, { k: 'sala', n, ice })
  }
  async cerrar(por) { for (const q of this.ctx.getWebSockets()) this.echar(q, por); await this.ctx.storage.deleteAlarm(); await this.ctx.storage.deleteAll() }
  async webSocketClose(ws) { await this.fue(ws) }
  async webSocketError(ws) { await this.fue(ws) }
  async fue(ws) {
    const { n, fuera } = ws.deserializeAttachment() || {}; this.freno.delete(ws); try { ws.close() } catch { /* ya cerrado */ } if (fuera || !(n >= 0)) return; ws.serializeAttachment({ n: -1, fuera: true })
    if (n === 0) await this.ctx.storage.setAlarm(Date.now() + GRACIA) // se le cortó: tiene un minuto para volver
    else { const j = this.gente().find((q) => q.n === 0); if (j) this.di(j.ws, { k: 'sale', n }) }
  }
  async alarm() { if (!this.gente().some((q) => q.n === 0)) await this.cerrar('anfitrion') }
}

const ACA = 200e3 /* el juego avisa cada 90 s: sin noticias, se da por ido */, DIA = 864e5, OLVIDO = 400 * DIA, AMIGOS = 50
/** Un jugador: su nombre, dónde está y sus amigos. De cada uno, `e`: 'si', son amigos; 'espera', se lo pidió y falta que acepte; 'pide', se lo pidieron. Dónde está se lo dice solo a los de 'si'. */
export class Persona extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.S = ctx.storage }
  async crear(c, nombre) { if (await this.S.get('yo')) return null; const llave = hexa(); await this.S.put('yo', { c, llave, nombre, visto: Date.now(), sala: null }); await this.S.setAlarm(Date.now() + OLVIDO); return llave }
  async lista() { return [...(await this.S.list({ prefix: 'a:' }))].map(([k, a]) => ({ c: k.slice(2), ...a })) }
  /** Lo que pide su dueño */
  async pide(m) {
    const yo = await this.S.get('yo'); if (!yo || yo.llave !== m.llave) return { error: 'llave' }; if (m.hace === 'chau') { await this.S.put('yo', { ...yo, fuera: true, sala: null }); return {} }
    if (m.nombre) yo.nombre = nombre(m.nombre); const s = m.sala; yo.sala = s && CODIGO.test(s.c) ? { c: s.c, n: Math.min(TOPE, Math.max(1, s.n | 0)) } : null; if (Date.now() - yo.visto > DIA) await this.S.setAlarm(Date.now() + OLVIDO); yo.visto = Date.now(); yo.fuera = false; await this.S.put('yo', yo)
    const q = m.quien, k = 'a:' + q, r = {}; if (['agregar', 'aceptar', 'sacar'].includes(m.hace)) {
      if (!PERSONA.test(q)) return { error: 'nadie' }; if (q === yo.c) return { error: 'yo' }; const el = persona(this.env, q), a = await this.S.get(k)
      if (m.hace === 'sacar') { await this.S.delete(k); await el.olvida(yo.c) }
      else if (m.hace === 'agregar' && a?.e !== 'pide') { if (!a && (await this.lista()).filter((x) => x.e !== 'pide').length >= AMIGOS) return { error: 'llena' }; const d = await el.recibe(yo.c, yo.nombre); if (d.error) return d; await this.S.put(k, { n: d.n, e: d.e }); r.e = d.e }
      else if (a?.e === 'pide') { const d = await el.acepta(yo.c, yo.nombre); if (d) await this.S.put(k, { n: d.n, e: 'si' }); else await this.S.delete(k); if (!d) return { error: 'nadie' }; r.e = 'si' }
    }
    const L = await this.lista(); r.piden = L.filter((a) => a.e === 'pide').length; if (m.hace !== 'ver') return r
    r.L = await Promise.all(L.map(async (a) => { if (a.e !== 'si') return a; const d = await persona(this.env, a.c).como(yo.c).catch(() => null); if (d && d.n !== a.n) await this.S.put('a:' + a.c, { n: d.n, e: 'si' }); return { ...a, ...d } })); return r
  }
  // Lo que le llega de otro. Solo lo llama la `Persona` del otro, que ya mostró su llave.
  async recibe(c, n) { const yo = await this.S.get('yo'); if (!yo) return { error: 'nadie' }; const k = 'a:' + c, a = await this.S.get(k); if (a?.e === 'si' || a?.e === 'espera') { await this.S.put(k, { n, e: 'si' }); return { n: yo.nombre, e: 'si' } } if (!a && (await this.lista()).filter((x) => x.e === 'pide').length >= 20) return { error: 'llena' }; await this.S.put(k, { n, e: 'pide' }); return { n: yo.nombre, e: 'espera' } }
  async acepta(c, n) { const yo = await this.S.get('yo'), k = 'a:' + c; if (!yo || !(await this.S.get(k))) return null; await this.S.put(k, { n, e: 'si' }); return { n: yo.nombre } }
  async olvida(c) { await this.S.delete('a:' + c) }
  /** Cómo está. v: si está jugando; s: su sala */
  async como(c) { const yo = await this.S.get('yo'); if (!yo || (await this.S.get('a:' + c))?.e !== 'si') return null; const v = !yo.fuera && Date.now() - yo.visto < ACA; return { n: yo.nombre, v, s: v ? yo.sala : null } }
  /** Más de un año sin jugar: se borra */
  async alarm() { const yo = await this.S.get('yo'); if (yo && Date.now() - yo.visto < OLVIDO - DIA) return this.S.setAlarm(yo.visto + OLVIDO); await this.S.deleteAll() }
}
