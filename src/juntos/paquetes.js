// Cómo viajan los datos: números en binario, poses que llegan salteadas y lo que se revisa antes de creerle a la red.
import * as T from 'three'
/** Posiciones: 1/380 m alcanza y sobra, y entran en 16 bits hasta 86 m. A lo largo (z) van a 1/140 (hasta 234 m), porque el túnel tiene más de 210 m. */
const E = 380, EZ = 140
export class Pluma {
  constructor(n = 1024) { this.b = new Uint8Array(n); this.v = new DataView(this.b.buffer); this.i = 0 }
  hay(n) { if (this.i + n <= this.b.length) return; const b = new Uint8Array(Math.max(this.b.length * 2, this.i + n)); b.set(this.b); this.b = b; this.v = new DataView(b.buffer) }
  u8(n) { this.hay(1); this.b[this.i++] = n } u16(n) { this.hay(2); this.v.setUint16(this.i, Math.max(0, Math.min(65535, n))); this.i += 2 } i16(n) { this.hay(2); this.v.setInt16(this.i, Math.max(-32768, Math.min(32767, Math.round(n)))); this.i += 2 } u32(n) { this.hay(4); this.v.setUint32(this.i, n); this.i += 4 }
  pos(p) { this.i16(p.x * E); this.i16(p.y * E); this.i16(p.z * EZ) } giro(q) { this.i16(q.x * 32000); this.i16(q.y * 32000); this.i16(q.z * 32000); this.i16(q.w * 32000) }
  bytes(a) { this.hay(a.length); this.b.set(a, this.i); this.i += a.length } texto(s) { const a = new TextEncoder().encode(s).slice(0, 255); this.u8(a.length); this.bytes(a) }
  get fin() { return this.b.slice(0, this.i) }
}
export class Lector {
  constructor(b) { this.b = b; this.v = new DataView(b.buffer, b.byteOffset, b.byteLength); this.i = 0 }
  get queda() { return this.b.length - this.i }
  u8() { return this.v.getUint8(this.i++) } u16() { this.i += 2; return this.v.getUint16(this.i - 2) } i16() { this.i += 2; return this.v.getInt16(this.i - 2) } u32() { this.i += 4; return this.v.getUint32(this.i - 4) }
  pos() { return new T.Vector3(this.i16() / E, this.i16() / E, this.i16() / EZ) } giro() { return new T.Quaternion(this.i16(), this.i16(), this.i16(), this.i16()).normalize() }
  texto() { const n = this.u8(); this.i += n; return limpio(new TextDecoder().decode(this.b.subarray(this.i - n, this.i))) }
}

/** Largos de corrida: los trozos de mina son casi todo aire entero o tierra entera */
export function apretar(q, w) { for (let i = 0; i < q.length;) { let n = 1; while (n < 255 && i + n < q.length && q[i + n] === q[i]) n++; w.u8(n); w.u8(q[i]); i += n } }
export function soltar(r, largo) { const q = new Uint8Array(largo); for (let i = 0; i < largo;) { const n = r.u8(), v = r.u8(); if (!n) throw new Error('trozo roto'); q.fill(v, i, i + n); i += n } return q }

/** El reloj del otro lado, con la demora que tenga la red. Todo se muestra un poquito tarde (`TARDE`) para que nunca falte la muestra que sigue. */
export const TARDE = 100
export class Hora {
  llega(t) { const d = performance.now() - t; this.d = this.d === undefined || d < this.d ? d : this.d + (d - this.d) * 0.004 }
  /** Avanza parejo, un paso de física por vez, y se arrima a la hora real */
  paso(ms) { if (this.d === undefined) return 0; const meta = performance.now() - this.d - TARDE; this.t = this.t === undefined || Math.abs(meta - this.t) > 250 ? meta : this.t + ms + (meta - this.t - ms) * 0.06; return this.t }
}
/** Las últimas poses de algo que se mueve, para pasar de una a otra sin saltos */
export class Rastro {
  constructor() { this.L = [] }
  pon(m) { const L = this.L; if (L.length && m.t <= L.at(-1).t) return false; L.push(m); if (L.length > 12) L.shift(); return true }
  /** Entre qué dos muestras cae la hora t: [a, b, k] */
  en(t) { const L = this.L; if (!L.length) return null; let i = L.length - 1; while (i > 0 && L[i].t > t) i--; const a = L[i], b = L[i + 1]; if (!b || a.t > t) return [a, a, 0]; return [a, b, (t - a.t) / (b.t - a.t)] }
}

// ---------- Desconfiar ----------
export const num = (v, a, b, def = 0) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : def), ent = (v, a, b, def = a) => (Number.isInteger(v) && v >= a && v <= b ? v : def)
export const punto = (p) => (Array.isArray(p) && p.length === 3 && p.every(Number.isFinite) ? new T.Vector3(num(p[0], -80, 80), num(p[1], -84, 6), num(p[2], -220, 80)) : null)
export const nombreOk = (s) => String(s ?? '').normalize('NFC').replace(/[^\p{L}\p{N} ._-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16)
/** Lo que manda el anfitrión puede terminar en la interfaz: sin nada que se lea como HTML */
export const limpio = (v) => (typeof v === 'string' ? v.replace(/[<>&"'`]/g, '') : Array.isArray(v) ? v.map(limpio) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).filter(([k]) => k !== '__proto__' && !/[<>&"'`]/.test(k)).map(([k, q]) => [k, limpio(q)])) : v)
/** Cuánto se le aguanta por segundo a alguien. por: lo que se recupera; tope: de golpe */
export class Freno { constructor(por, tope) { Object.assign(this, { por, tope, q: tope, t: performance.now() }) } pasa(n = 1) { const t = performance.now(); this.q = Math.min(this.tope, this.q + (t - this.t) / 1000 * this.por); this.t = t; if (this.q < n) return false; this.q -= n; return true } }

// ---------- Comprimir ----------
const pasar = async (b, C) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(C)).arrayBuffer())
export const comprimir = (b) => pasar(b, new CompressionStream('deflate-raw')), abrir = (b) => pasar(b, new DecompressionStream('deflate-raw'))
