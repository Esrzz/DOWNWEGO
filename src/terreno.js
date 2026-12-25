/* Terreno: un campo de valores en una grilla. v > 0 es aire, v < 0 es sólido y v = 0 es la superficie.
   Cavar, partir carbón, rellenar y alisar son cambios chicos en esos valores: por eso no se ven bloques. */
import { ruido, azar, lim, suave } from './ruido.js'
import { ESCALERA as E } from './datos.js'

export const H = 0.2, TR = 16
export const NX = 192, NY = 96, NZ = 192
export const CX = NX / TR, CY = NY / TR, CZ = NZ / TR
export const OX = -19.2, OY = -19, OZ = -30
export const TIERRA = 0, CARBON = 1, ROCA = 2
const TOPE = 0.4, NXY = NX * NY, VISTO = new Uint8Array(29 ** 3), PILA = new Int32Array(29 ** 3)
const volumen = (v) => lim(0.5 - v / H) * H * H * H

const pisoEscalera = (z) => Math.max(E.fondo, -(E.z1 - z) * E.pend)
/** Zona de la escalera: no se puede rellenar */
const enEscalera = (x, y, z) => x > E.x0 - 0.15 && x < E.x1 + 0.15 && z > -3.6 && z < E.z1 + 0.15 && y > pisoEscalera(z) - 0.05 && y < pisoEscalera(z) + 2.2

export class Terreno {
  constructor(semilla = 7) {
    this.v = new Float32Array(NX * NY * NZ); this.m = new Uint8Array(NX * NY * NZ)
    this.sucios = new Set()   // trozos para volver a mallar
    this.tocados = new Set()  // trozos para guardar
    this.generar(semilla)
  }
  generar(semilla) {
    const { v, m } = this; v.fill(-TOPE); m.fill(TIERRA)
    const R = azar(semilla)
    // Vetas: cadenas de manchones. Más abajo hay más y son más gordas.
    const manchon = (x, y, z, r) => {
      const n = r * 1.35
      this.zona(x, y, z, n, (i, X, Y, Z) => { const d = Math.hypot(X - x, (Y - y) * 1.35, Z - z) + ruido(X * 2.6, Y * 2.6, Z * 2.6) * r * 0.42; if (d < r) m[i] = CARBON })
    }
    const veta = (x, y, z, r, pasos) => { let a = R() * 6.28, b = (R() - 0.5) * 0.7; for (let q = 0; q < pasos; q++) { manchon(x, y, z, r * (0.75 + R() * 0.5)); a += (R() - 0.5) * 1.1; b = b * 0.7 + (R() - 0.5) * 0.5; const s = r * 1.15; x += Math.cos(a) * s; z += Math.sin(a) * s; y += Math.sin(b) * s } }
    veta(3.35, -2.5, -5.1, 0.55, 3); veta(-0.35, -2.9, -5.7, 0.45, 3); veta(1.7, -2.2, -7.2, 0.55, 4)
    for (let i = 0; i < 230; i++) { const p = Math.sqrt(R()), y = -1.6 - p * 16.4; veta(OX + 1.5 + R() * (NX * H - 3), y, OZ + 1.5 + R() * (NZ * H - 3), 0.32 + p * 0.45 * (0.5 + R()), 2 + Math.floor(R() * (2 + p * 5))) }
    // Hueco inicial: la escalera y una mina diminuta
    for (let k = 0; k < NZ; k++) { const z = OZ + k * H; if (z < -9 || z > 3) continue
      for (let j = 0; j < NY; j++) { const y = OY + j * H; if (y < -5) continue
        for (let i = 0; i < NX; i++) { const x = OX + i * H; if (x < -3 || x > 6) continue
          const f = pisoEscalera(z), techo = z > E.z0 - 0.1 ? 1 : Math.min(f + 2.3, -0.25)
          const a = Math.min(x - E.x0 + 0.12, E.x1 + 0.12 - x, (y - f + 0.12) * 0.8, techo - y, E.z1 + 0.05 - z, z + 3.6)
          const q = 1 - Math.hypot((x - 1.5) / 2, (y + 2.75) / 1.75, (z + 5) / 2.15), b = Math.min(q * 1.75, y - E.fondo)
          const n = i + NX * j + NXY * k
          let d = Math.max(a, b) + (ruido(x * 1.9, y * 1.9, z * 1.9) * 0.1 + ruido(x * 4.3 + 9, y * 4.3, z * 4.3) * 0.05) * (z > E.z0 ? 0.35 : 1)
          if (m[n] === CARBON && z < -3) d -= 0.13
          v[n] = lim(d, -TOPE, TOPE)
        } } }
    // Borde de roca madre: es el límite del mapa y sostiene el galpón
    for (let k = 0; k < NZ; k++) for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
      const b = Math.min(i, j, k, NX - 1 - i, NZ - 1 - k), t = NY - 1 - j
      if (b < 4 || t < 3) { const n = i + NX * j + NXY * k; if (b < 4 || v[n] < TOPE) m[n] = ROCA; if (b < 4) v[n] = -TOPE }
    }
  }
  /** Recorre las muestras dentro de una caja de lado 2r */
  zona(x, y, z, r, f) {
    const a = (p, o, n) => [Math.max(0, Math.ceil((p - r - o) / H)), Math.min(n - 1, Math.floor((p + r - o) / H))]
    const [i0, i1] = a(x, OX, NX), [j0, j1] = a(y, OY, NY), [k0, k1] = a(z, OZ, NZ)
    for (let k = k0; k <= k1; k++) for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) f(i + NX * j + NXY * k, OX + i * H, OY + j * H, OZ + k * H, i, j, k)
  }
  /** Una muestra cambió: hay que rehacer los trozos que la usan */
  tocar(n) {
    const i = n % NX, j = ((n / NX) | 0) % NY, k = (n / NXY) | 0, x0 = Math.max(0, (i - 1) >> 4), x1 = Math.min(CX - 1, (i + 1) >> 4), y0 = Math.max(0, (j - 1) >> 4), y1 = Math.min(CY - 1, (j + 1) >> 4), z0 = Math.max(0, (k - 1) >> 4), z1 = Math.min(CZ - 1, (k + 1) >> 4)
    this.tocados.add((i >> 4) + CX * ((j >> 4) + CY * (k >> 4)))
    for (let z = z0; z <= z1; z++) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) this.sucios.add(x + CX * (y + CY * z))
  }
  /** Valor interpolado en un punto */
  valor(x, y, z) {
    if (y > 0) return TOPE
    let i = (x - OX) / H, j = (y - OY) / H, k = (z - OZ) / H
    if (i < 0 || j < 0 || k < 0 || i >= NX - 1 || j >= NY || k >= NZ - 1) return -TOPE
    const I = i | 0, J = Math.min(j | 0, NY - 2), K = k | 0; i -= I; j -= J; k -= K
    const v = this.v, n = I + NX * J + NXY * K, l = (o) => { const a = v[o] + (v[o + 1] - v[o]) * i, b = v[o + NX] + (v[o + NX + 1] - v[o + NX]) * i; return a + (b - a) * j }
    const a = l(n), b = l(n + NXY); return a + (b - a) * k
  }
  normal(x, y, z) { const e = 0.12, a = this.valor(x + e, y, z) - this.valor(x - e, y, z), b = this.valor(x, y + e, z) - this.valor(x, y - e, z), c = this.valor(x, y, z + e) - this.valor(x, y, z - e), l = Math.hypot(a, b, c) || 1; return [a / l, b / l, c / l] }
  /** Material sólido más cercano a un punto */
  material(x, y, z) { let mejor = 9, r = TIERRA; this.zona(x, y, z, H * 1.01, (n, X, Y, Z) => { if (this.v[n] >= 0) return; const d = Math.hypot(X - x, Y - y, Z - z); if (d < mejor) { mejor = d; r = this.m[n] } }); return r }
  /** Rayo contra el terreno: { d, p, n, material } o null */
  rayo(o, d, max) {
    let a = 0
    for (let t = 0; t <= max; t += 0.06) {
      if (this.valor(o.x + d.x * t, o.y + d.y * t, o.z + d.z * t) < 0) {
        let b = t; for (let i = 0; i < 7; i++) { const c = (a + b) / 2; this.valor(o.x + d.x * c, o.y + d.y * c, o.z + d.z * c) < 0 ? (b = c) : (a = c) }
        const p = { x: o.x + d.x * b, y: o.y + d.y * b, z: o.z + d.z * b }, n = this.normal(p.x, p.y, p.z)
        return { d: b, p, n: { x: n[0], y: n[1], z: n[2] }, material: this.material(p.x + d.x * 0.04, p.y + d.y * 0.04, p.z + d.z * 0.04) }
      }
      a = t
    }
    return null
  }
  /** Saca material. tierra y carbon: cuánto se hunde cada uno como máximo (m). Devuelve los volúmenes sacados (m³). */
  cavar(x, y, z, r, tierra, carbon) {
    const { v, m } = this, s = { tierra: 0, carbon: 0 }
    this.zona(x, y, z, r * 1.25, (n, X, Y, Z) => {
      if (m[n] === ROCA) return
      const q = Math.hypot(X - x, Y - y, Z - z) * (1 + ruido(X * 3.7, Y * 3.7, Z * 3.7) * 0.2), e = r - q; if (e <= -TOPE) return
      const max = m[n] === CARBON ? carbon * lim(e / r * 2.4) : tierra
      if (max <= 0) return
      const a = v[n], b = Math.min(TOPE, Math.max(a, Math.min(e, a + max))); if (b === a) return
      v[n] = b; this.tocar(n); const d = volumen(a) - volumen(b); m[n] === CARBON ? (s.carbon += d) : (s.tierra += d)
    })
    const sueltos = this.quitarSueltos(x, y, z, r); s.carbon += sueltos.carbon; s.tierra += sueltos.tierra
    return s
  }
  /** Los pedacitos que quedaron flotando se desprenden: lo sólido que no llega al borde de la zona */
  quitarSueltos(x, y, z, r) {
    const { v, m } = this, L = Math.ceil(r / H) + 4, s = { tierra: 0, carbon: 0 }, i0 = Math.max(0, Math.round((x - OX) / H) - L), j0 = Math.max(0, Math.round((y - OY) / H) - L), k0 = Math.max(0, Math.round((z - OZ) / H) - L)
    const w = Math.min(NX, i0 + 2 * L + 1) - i0, h = Math.min(NY, j0 + 2 * L + 1) - j0, p = Math.min(NZ, k0 + 2 * L + 1) - k0, wh = w * h, n = wh * p; if (w < 3 || h < 3 || p < 3 || n > VISTO.length) return s
    let c = 0, solidos = 0, q = 0 // VISTO: 0 aire o ya visto, 1 sólido sin visitar
    for (let k = 0; k < p; k++) for (let j = 0; j < h; j++) { let g = i0 + NX * (j0 + j) + NXY * (k0 + k); const b = !k || !j || k === p - 1 || j === h - 1; for (let i = 0; i < w; i++, g++, q++) { if (v[g] >= 0) { VISTO[q] = 0; continue } if (b || !i || i === w - 1) { VISTO[q] = 0; PILA[c++] = q } else { VISTO[q] = 1; solidos++ } } }
    while (c && solidos) { const a = PILA[--c]; for (let e = 0; e < 6; e++) { const b = a + (e === 0 ? 1 : e === 1 ? -1 : e === 2 ? w : e === 3 ? -w : e === 4 ? wh : -wh); if (b >= 0 && b < n && VISTO[b]) { VISTO[b] = 0; solidos--; PILA[c++] = b } } }
    if (!solidos) return s
    for (q = 0; q < n; q++) if (VISTO[q]) { const g = i0 + (q % w) + NX * (j0 + (((q / w) | 0) % h)) + NXY * (k0 + ((q / wh) | 0)); if (m[g] === ROCA) continue; const d = volumen(v[g]); m[g] === CARBON ? (s.carbon += d) : (s.tierra += d); v[g] = 0.15; this.tocar(g) }
    return s
  }
  /** Agrega tierra. libre(x, y, z): distancia a lo que no se puede tapar (jugador, carro). */
  rellenar(x, y, z, r, libre) {
    const { v, m } = this; let puesto = 0
    this.zona(x, y, z, r + TOPE, (n, X, Y, Z, i, j) => {
      if (m[n] === ROCA && v[n] < 0) return
      if (enEscalera(X, Y, Z)) return
      const q = Math.hypot(X - x, Y - y, Z - z) * (1 + ruido(X * 3.1, Y * 3.1, Z * 3.1) * 0.1) - r, b = Math.max(-TOPE, Math.max(q, 0.12 - libre(X, Y, Z))), a = v[n]
      if (b >= a) return
      if (a >= 0 && b < 0) m[n] = j > NY - 4 ? ROCA : TIERRA
      puesto += volumen(b) - volumen(a); v[n] = b; this.tocar(n)
    })
    return puesto
  }
  /** Empareja lomas y pozos. No gasta carbón. */
  alisar(x, y, z, r, fuerza, libre) {
    const { v, m } = this, nuevos = []
    this.zona(x, y, z, r, (n, X, Y, Z, i, j, k) => {
      if (m[n] === ROCA || i < 2 || j < 2 || k < 2 || i > NX - 3 || j > NY - 3 || k > NZ - 3 || enEscalera(X, Y, Z)) return
      const e = 1 - Math.hypot(X - x, Y - y, Z - z) / r; if (e <= 0) return
      let s = 0; for (const o of [1, NX, NXY]) s += v[n + o] + v[n - o] + 0.6 * (v[n + 2 * o] + v[n - 2 * o]); s /= 9.6
      let b = v[n] + (s - v[n]) * fuerza * suave(0, 0.5, e)
      if (b > v[n] && m[n] === CARBON) return
      if (b < v[n] && libre(X, Y, Z) < 0.12) return
      nuevos.push(n, b)
    })
    for (let i = 0; i < nuevos.length; i += 2) { const n = nuevos[i]; if (v[n] >= 0 && nuevos[i + 1] < 0) m[n] = TIERRA; v[n] = nuevos[i + 1]; this.tocar(n) }
  }
  /** Un trozo comprimido a 8 bits por muestra, para guardar */
  leerTrozo(c) { const q = new Uint8Array(TR ** 3 * 2); this.porTrozo(c, (n, a) => { q[a] = Math.round((this.v[n] / TOPE) * 127) + 128; q[a + TR ** 3] = this.m[n] }); return q }
  ponerTrozo(c, q) { this.porTrozo(c, (n, a) => { this.v[n] = ((q[a] - 128) / 127) * TOPE; this.m[n] = q[a + TR ** 3] }) }
  porTrozo(c, f) { const x = (c % CX) * TR, y = (((c / CX) | 0) % CY) * TR, z = ((c / (CX * CY)) | 0) * TR; let a = 0; for (let k = 0; k < TR; k++) for (let j = 0; j < TR; j++) for (let i = 0; i < TR; i++) f(x + i + NX * (y + j) + NXY * (z + k), a++) }
}
