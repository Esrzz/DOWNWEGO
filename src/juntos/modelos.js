// Los personajes propios de cada uno, que viajan a los demás por el mismo hilo que el juego. Van en pedazos chicos y espaciados, así una pose o un golpe nunca esperan detrás de un modelo.
// Todo pasa por el anfitrión: le pide el suyo a cada invitado y se lo da a quien lo pida, también al que llega tarde. Lo que se recibe se revisa entero (`abrirPaquete`) antes de mostrarlo; mientras, se ve un personaje del juego.
import { M } from './protocolo.js'
import { Freno } from './paquetes.js'
import { esPropio, tener, buscarPaquete, tengo, TOPES } from '../propio.js'
import { listoPropio, sumarPropio } from '../minero.js'
const PEDAZO = 12000, CADA = 0.045, TARDA = 45000
const cabeza = (id) => { const b = new Uint8Array(8); for (let i = 0; i < 8; i++) b[i] = parseInt(id.slice(7 + i * 2, 9 + i * 2), 16); return b }, idDe = (b) => 'propio:' + Array.from(b.subarray(1, 9), (v) => v.toString(16).padStart(2, '0')).join('')
export class Reparto {
  /** pide(de, id): le pide un modelo a alguien. alLlegar(id): ya se puede vestir. */
  constructor(pide, alLlegar) { Object.assign(this, { pide, alLlegar, van: [], vienen: new Map(), quieren: new Map(), malos: new Set(), t: 0 }) }
  /** Hace falta el modelo `id` y lo tiene `de` */
  falta(id, de) { if (!esPropio(id) || listoPropio(id) || this.malos.has(id)) return; const v = this.vienen.get(id); if (v && performance.now() - v.t < TARDA) return; if (v?.veces > 2) return; if (!v && [...this.vienen.values()].filter((q) => q.de === de && performance.now() - q.t < TARDA).length > 1) return; if (tengo(id)) return void this.abrir(id, tengo(id)); this.vienen.set(id, { de, t: performance.now(), partes: [], hay: 0, veces: (v?.veces || 0) + 1 }); this.pide(de, id) }
  /** Alguien pidió un modelo. lazo: por dónde mandárselo. */
  async dar(id, lazo) { if (!esPropio(id) || lazo.muerto) return; lazo.pedidos ||= new Freno(0.2, 6); if (!lazo.pedidos.pasa()) return; const b = await buscarPaquete(id); if (!b) { const q = this.quieren.get(id) || new Set(); if (this.quieren.size < 8) this.quieren.set(id, q.add(lazo)); return } if (!this.van.some((q) => q.id === id && q.lazo === lazo)) this.van.push({ id, lazo, b, i: 0, n: Math.ceil(b.length / PEDAZO), c: cabeza(id) }) }
  /** Llegó un pedazo: [tipo, 8 de nombre, cuál (u16), cuántos (u16), datos]. Solo se junta lo que se pidió, a quien se le pidió y en orden. */
  llega(de, b) {
    if (b.length < 14 || b.length > PEDAZO + 13) return; const id = idDe(b), v = this.vienen.get(id); if (!v || v.de !== de || v.listo) return; const i = b[9] << 8 | b[10], n = b[11] << 8 | b[12]; if (i !== v.partes.length || !n || n > Math.ceil(TOPES.paquete / PEDAZO) || (v.n && v.n !== n)) return; v.n = n; v.t = performance.now(); v.partes.push(b.slice(13)); v.hay += b.length - 13; if (v.partes.length < n) return
    v.listo = true; const z = new Uint8Array(v.hay); let o = 0; for (const p of v.partes) { z.set(p, o); o += p.length } v.partes = []; this.abrir(id, z)
  }
  async abrir(id, z) { try { await sumarPropio(id, z); tener(id, z); this.vienen.delete(id); this.alLlegar(id); for (const l of this.quieren.get(id) || []) this.dar(id, l) } catch (e) { console.warn('Un personaje que llegó no sirve:', e.message); this.vienen.delete(id); this.malos.add(id) } this.quieren.delete(id) }
  /** Un pedazo por vez, y solo si el hilo está libre */
  cuadro(dt) { if (!this.van.length || (this.t += dt) < CADA) return; this.t = 0; const q = this.van.shift(); if (q.lazo.muerto) return; if (q.lazo.cola.length > 1 || q.lazo.a.bufferedAmount > 60000) return void this.van.push(q); const d = q.b.subarray(q.i * PEDAZO, (q.i + 1) * PEDAZO), b = new Uint8Array(13 + d.length); b[0] = M.MODELO; b.set(q.c, 1); b[9] = q.i >> 8; b[10] = q.i & 255; b[11] = q.n >> 8; b[12] = q.n & 255; b.set(d, 13); q.lazo.seguro(b); if (++q.i < q.n) this.van.push(q) }
}
