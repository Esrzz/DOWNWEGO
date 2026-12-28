/* Terreno: un campo de valores en una grilla. v > 0 es aire, v < 0 es sólido y v = 0 es la superficie.
   Cavar, partir carbón, rellenar y alisar son cambios chicos en esos valores: por eso no se ven bloques. */
import { ruido, azar, lim, suave } from './ruido.js'
import { MINERALES, NUEVAS, POZOS, MUNDO, TUNEL, FORMA_VETA, pozoDe } from './datos.js'
import { esPiedra, zonaEn, bajada } from './zonas.js'

export const H = 0.2, TR = 16
/** Medidas de la grilla. Dependen de la mina con que se juega: las pone `medir` al armar el terreno, así que nadie puede guardarse una cuenta hecha con ellas al cargar la página. */
export let NX, NY, NZ, CX, CY, CZ, OX, OY, OZ
let NXY
function medir() { if (MUNDO.v > 5) { const n = MUNDO.v > 9 ? 3 : MUNDO.v > 8 ? 2 : MUNDO.v > 7 ? 1 : 0; NX = 160; NZ = [768, 1168, 1792, 1504][n]; OX = -20; OZ = [-138.2, -218.2, -342.2, -284.2][n] } else { NX = NZ = 320; OX = -32; OZ = -42.8 } [NY, OY] = MUNDO.v > 10 ? [288, -57.4] : MUNDO.v > 8 ? [448, -89.4] : MUNDO.v > 7 ? [416, -83] : MUNDO.v > 6 ? [400, -79.8] : [384, -76.6] /* cuanto más baja el piso, más abajo queda el fondo del piso 10 */; CX = NX / TR; CY = NY / TR; CZ = NZ / TR; NXY = NX * NY }
medir()
/** Cuánto falta para la pared de roca madre en la mina de ahora (m). Negativo: ya es roca. */
export const adentro = (x, z) => { const { x0, x1, fondo, xc, zc, za, zb } = TUNEL, k = lim((z - zb) / (za - zb)); return Math.min(x - (x0 + (xc - x0) * k), x1 - x, z - fondo, zc - z) }
/** Las vetas de POZOS están contadas para la mina cuadrada, de 60,8 m de lado. Acá van las que le tocan a esta por superficie, así sigue habiendo las mismas por metro. */
const PARTE = ({ x0, x1, fondo, xc, zc, za, zb }) => ((x1 - x0) * (zb - fondo) + (x1 - xc) * (zc - za) + (x1 - (x0 + xc) / 2) * (za - zb)) / 60.8 ** 2
/** La mina de antes de la versión 4: 38,4 m de lado. Sigue en el mismo lugar y con las mismas vetas. */
const X3 = -19.2, Z3 = -30, L3 = 38.4
export const TIERRA = 0, CARBON = 1, ROCA = 2
/** Todo lo que sale con el pico: carbón y los minerales de más abajo */
export const esMineral = (m) => m === CARBON || m > ROCA
/** Partidas de la versión 1: la mina terminaba a los 19 m. Sus trozos quedan en el mismo lugar, 6 pisos más arriba, en la grilla de 12 de lado. */
export const trozoViejo = (c) => { const x = c % 12, y = ((c / 12) | 0) % 6, z = (c / 72) | 0; return x + 12 * (y + 6 + 12 * z) }
/** De esa grilla de 12 (versiones 2 y 3) a la de ahora */
export const trozo3 = (c) => c % 12 + 4 + CX * (((c / 12) | 0) % 12 + 12 + CY * (((c / 144) | 0) + 4))
/** El túnel de un taladro: a qué altura empieza el arco del techo (m), que sube 0,72 más. Tiene que entrar alguien parado arriba de una cinta. */
const ARCO = 1.75
export const ALTO_TUNEL = ARCO + 0.72
const TOPE = 0.4, VISTO = new Uint8Array(29 ** 3), PILA = new Int32Array(29 ** 3)
const KCOL = new Uint8Array(512), ACOL = new Float64Array(512) // para `tunel`: en cada columna de una fila, si ya se sabe (1), si queda afuera (2) y la altura del piso
/** De qué muestra a qué muestra va un tramo de lado 2r, en un eje */
const tramo = (p, r, o, n) => [Math.max(0, Math.ceil((p - r - o) / H)), Math.min(n - 1, Math.floor((p + r - o) / H))]
const volumen = (v) => lim(0.5 - v / H) * H * H * H

/** Lo que ocupa el elevador ahora: rectángulo y alturas de los pisos. Ahí no se puede rellenar. */
let OCUPA = null, BASE = null // lo que se armó en la mina, y las alturas de las piezas de una columna: ver tendido.js
const CAPA = 0.5 // grosor de la capa que queda siempre debajo de una pieza (m)
let POZO = pozoDe(0), PISOS = [POZOS[0].y], CARGAS = [] // elevadores de carga: { x, z, f: altura del piso }
/** Qué tan adentro del aire queda un punto del pozo o de sus galerías (m) */
const hueco = (x, y, z, P, L, fondo = Math.min(...L), arriba = L[0]) => {
  const lados = Math.min(x - P.x0 + 0.17, P.x1 + 0.17 - x); let d = Math.min(lados, z - P.z0 + 0.17, P.z1 + 0.17 - z, y - fondo + 0.3)
  L.forEach((f) => { d = Math.max(d, Math.min(lados + 0.05, (y - f + 0.03) * 0.9, f + 2.35 - y, P.z1 - z, z + 3.6)); if (f !== arriba) d = Math.max(d, Math.min((1 - Math.hypot((x - 1.6) / 2, (y - f - 0.65) / 1.75, (z + 4.3) / 2.1)) * 1.75, y - f)) })
  return d
}
const enPozo = (x, y, z) => { if (OCUPA?.(x, y, z)) return true; for (const q of CARGAS) if (y > q.f - 0.4 && Math.abs(x - q.x) < 0.75 && Math.abs(z - q.z) < 0.75) return true; if (x < POZO.x0 - 0.2 || x > POZO.x1 + 0.2 || z > POZO.z1 + 0.2 || z < POZO.z0 - 1.1) return false; return z > POZO.z0 - 0.2 ? y > Math.min(...PISOS) - 0.4 : PISOS.some((f) => y > f - 0.03 && y < f + 2.2) }

export class Terreno {
  constructor(semilla = 7) {
    medir(); this.v = new Float32Array(NX * NY * NZ); this.m = new Uint8Array(NX * NY * NZ); this.cajas = []
    this.nuevos = new Set()   // trozos que cambiaron desde que se miró el mapa. Los que nunca pasaron por acá son macizos.
    this.sucios = new Set()   // trozos para volver a mallar
    this.tocados = new Set()  // trozos para guardar
    this.generar(semilla)
  }
  /** Número del piso más cercano a una altura, contando lo que bajó por las rampas */
  cual(x, z, y) { const b = bajada(x, z) + 0.03; let m = 0; POZOS.forEach((p, i) => { if (Math.abs(p.y - b - y) < Math.abs(POZOS[m].y - b - y)) m = i }); return m }
  /** ¿El pozo de un elevador de carga en ese lugar se metería en la pared de la mina? */
  bajoRoca(x, z) { return MUNDO.v > 5 ? adentro(x, z) < 0.9 : x < OX + 3 || z > OZ + NZ * H - 3 }
  /** Qué parte de un piso está abierta, de 0 a 1: de cada 40 cm de su superficie, si hay lugar a un metro del suelo */
  cavado(n) {
    const { v } = this, viejo = MUNDO.v < 6, Y = POZOS[n].y + 1; let si = 0, no = 0
    for (let k = 5; k < NZ - 5; k += 2) { const z = OZ + k * H; for (let i = 5; i < NX - 5; i += 2) { const x = OX + i * H; if (!viejo && adentro(x, z) < 0) continue; v[i + NX * Math.round((Y - bajada(x, z) - OY) / H) + NXY * k] > 0 ? si++ : no++ } }
    return si / (si + no)
  }
  /** El piso de la mina en un lugar: el del nivel más cercano a esa altura. y: su altura ahí; f(x, z): en cualquier otro. null en las partidas viejas, donde vale la altura de los pies. */
  nivel(x, z, y) { if (MUNDO.v < 5) return null; const m = this.cual(x, z, y), Y = POZOS[m].y - 0.03; return { n: m, y: Y - bajada(x, z), f: (X, Z) => Y - bajada(X, Z) } }
  /** Cuánto sube (o baja) el piso desde q hasta otro lugar */
  corre(x, z, q) { return bajada(q.x, q.z) - bajada(x, z) }
  /** Las vetas de cada piso, a la altura en que se cava: una de cada cuatro queda en el suelo */
  vetasPorPiso(semilla) {
    const { m } = this, Q = azar(semilla + 505); for (const p of POZOS) { const T = Object.entries(p.vetas), peso = (n, k) => (typeof n === 'number' ? n : n[0] + (n[1] - n[0]) * k); const largo_ = MUNDO.v > 5, cuantas = largo_ ? Math.round(p.cuantas * PARTE(TUNEL)) : p.cuantas; for (let i = 0; i < cuantas; i++) {
      const cual = Q(), gordo = 0.78 + Q() * 0.5; let x = OX + 1.6 + Q() * (NX * H - 3.2), z = OZ + 1.6 + Q() * (NZ * H - 3.2); while (largo_ && adentro(x, z) < 0.8) { x = OX + 1.6 + Q() * (NX * H - 3.2); z = OZ + 1.6 + Q() * (NZ * H - 3.2) } const f = lim((-z - 6) / (-TUNEL.fondo - 20)) /* qué tan al fondo del túnel */; let u = cual * T.reduce((s, q) => s + peso(q[1], f), 0), id = 1; for (const [k, n] of T) if ((u -= peso(n, f)) < 0) { id = +k; break } const [grosor, largo] = FORMA_VETA[id], r = grosor * gordo; let y = p.y - bajada(x, z) + (Q() < 0.25 ? -0.1 - Q() * 0.3 : 0.35 + Q() * 2.4), a = Q() * 6.28
      for (let q = 1 + Math.ceil(Q() * largo); q > 0; q--) { const g = r * (0.7 + Q() * 0.6); this.manchar(x, y, z, g, r, id); a += (Q() - 0.5) * 1.3; x += Math.cos(a) * r * 1.15; z += Math.sin(a) * r * 1.15; y += (Q() - 0.5) * r * 0.9 }
    } }
  }
  /** Un manchón de mineral de radio g y borde irregular. Da lo mismo que preguntar punto por punto con `zona`, pero el ruido, que es lo caro, se pide solo en el borde. */
  manchar(x, y, z, g, r, id) {
    const m = this.m, R = g * 1.35, lejos = Math.min(g * 1.4, g + r * 0.4), l2 = lejos * lejos * 1.0001, cerca = g - r * 0.4 - 1e-6, a = (p, o, n) => [Math.max(0, Math.ceil((p - R - o) / H)), Math.min(n - 1, Math.floor((p + R - o) / H))], [i0, i1] = a(x, OX, NX), [j0, j1] = a(y, OY, NY), [k0, k1] = a(z, OZ, NZ)
    for (let k = k0; k <= k1; k++) for (let j = j0; j <= j1; j++) { const Y = OY + j * H, Z = OZ + k * H, dy = (Y - y) * 1.2, dz = Z - z, q = dy * dy + dz * dz; if (q > l2) continue
      for (let i = i0, e = i0 + NX * j + NXY * k; i <= i1; i++, e++) { const X = OX + i * H, dx = X - x; if (q + dx * dx > l2 || m[e] !== TIERRA) continue; const d = Math.hypot(dx, dy, dz); if (d < g * 1.4 && (d < cerca || d + ruido(X * 3.1 + id * 9, Y * 3.1, Z * 3.1) * r * 0.4 < g)) m[e] = id } }
  }
  generar(semilla) {
    const { v, m } = this; v.fill(-TOPE); m.fill(TIERRA)
    const R = azar(semilla), F0 = POZOS[0].y
    // Vetas: cadenas de manchones. Más abajo hay más y son más gordas.
    const manchon = (x, y, z, r) => {
      const n = r * 1.35
      this.zona(x, y, z, n, (i, X, Y, Z) => { const d = Math.hypot(X - x, (Y - y) * 1.35, Z - z) + ruido(X * 2.6, Y * 2.6, Z * 2.6) * r * 0.42; if (d < r) m[i] = CARBON })
    }
    const veta = (x, y, z, r, pasos) => { let a = R() * 6.28, b = (R() - 0.5) * 0.7; for (let q = 0; q < pasos; q++) { manchon(x, y, z, r * (0.75 + R() * 0.5)); a += (R() - 0.5) * 1.1; b = b * 0.7 + (R() - 0.5) * 0.5; const s = r * 1.15; x += Math.cos(a) * s; z += Math.sin(a) * s; y += Math.sin(b) * s } }
    veta(3.35, F0 + 0.9, -5.1, 0.55, 3); veta(-0.35, F0 + 0.5, -5.7, 0.45, 3); veta(1.7, F0 + 1.2, -7.2, 0.55, 4)
    if (MUNDO.v > 4) this.vetasPorPiso(semilla); else {
    for (let i = 0; i < 230; i++) { const p = Math.sqrt(R()), y = -1.6 - p * 16.4; veta(X3 + 1.5 + R() * (L3 - 3), y, Z3 + 1.5 + R() * (L3 - 3), 0.32 + p * 0.45 * (0.5 + R()), 2 + Math.floor(R() * (2 + p * 5))) }
    // Más abajo de los 18 m: carbón más grueso y los minerales. Con su propio azar, para que lo de arriba no cambie.
    const Q = azar(semilla + 101), cadena = (x, y, z, r, pasos, id) => { let a = Q() * 6.28; for (let q = 0; q < pasos; q++) { const R_ = r * (0.7 + Q() * 0.6); this.zona(x, y, z, R_ * 1.35, (i, X, Y, Z) => { if (m[i] === TIERRA && Math.hypot(X - x, (Y - y) * 1.2, Z - z) + ruido(X * 3.1 + id * 9, Y * 3.1, Z * 3.1) * r * 0.4 < R_) m[i] = id }); a += (Q() - 0.5) * 1.3; x += Math.cos(a) * r * 1.15; z += Math.sin(a) * r * 1.15; y += (Q() - 0.5) * r * 1.3 } }
    const lugar = () => [X3 + 1.5 + Q() * (L3 - 3), Z3 + 1.5 + Q() * (L3 - 3)]
    for (let i = 0; i < 230; i++) { const [x, z] = lugar(); cadena(x, -18.5 - Q() * 18, z, 0.5 + Q() * 0.35, 3 + Math.floor(Q() * 5), CARBON) }
    for (const [id, d] of Object.entries(MINERALES)) if (d.vetas) for (let i = 0; i < d.vetas; i++) { const [x, z] = lugar(); cadena(x, d.arriba + (d.abajo - d.arriba) * Math.pow(Q(), 0.8), z, d.grosor * (0.8 + Q() * 0.45), 1 + Math.ceil(Q() * d.largo), +id) }
    // Lo que se agregó con la versión 4: los costados y lo hondo, con otro azar
    const N = azar(semilla + 202), W = NX * H - 3, D = NZ * H - 3
    for (const [id, n, arriba, abajo, grosor, largo, donde] of NUEVAS) for (let i = 0; i < n; i++) {
      let x, z, y, q = 0; do { x = OX + 1.5 + N() * W; z = OZ + 1.5 + N() * D; y = arriba + (abajo - arriba) * N() } while (q++ < 60 && donde !== 'hondo' && (donde === 'costados' ? x > X3 && x < X3 + L3 && z > Z3 && z < Z3 + L3 : zonaEn(x, y, z) !== donde))
      const r = grosor * (0.75 + N() * 0.5); let a = N() * 6.28
      for (let p = 1 + Math.ceil(N() * largo); p > 0; p--) {
        const g = r * (0.7 + N() * 0.6); this.zona(x, y, z, g * 1.35, (e, X, Y, Z) => { if (m[e] !== TIERRA) return; const d = Math.hypot(X - x, (Y - y) * 1.2, Z - z); if (d < g * 1.4 && d + ruido(X * 3.1 + id * 9, Y * 3.1, Z * 3.1) * r * 0.4 < g) m[e] = id })
        a += (N() - 0.5) * 1.3; x += Math.cos(a) * r * 1.15; z += Math.sin(a) * r * 1.15; y += (N() - 0.5) * r * 1.3
      }
    }
    }
    // Hueco inicial: el pozo del elevador y una mina diminuta
    const P0 = pozoDe(0), L0 = [POZOS[0].y], aire = new Set(); for (let k = 0; k < NZ; k++) { const z = OZ + k * H; if (z < -9 || z > 3) continue
      for (let j = 0; j < NY; j++) { const y = OY + j * H; if (y < F0 - 1.6) continue
        for (let i = 0; i < NX; i++) { const x = OX + i * H; if (x < -3 || x > 6) continue
          const a = hueco(x, y, z, P0, L0), q = 1 - Math.hypot((x - 1.5) / 2, (y - F0 - 0.65) / 1.75, (z + 5) / 2.15), b = Math.min(q * 1.75, y - L0[0])
          const n = i + NX * j + NXY * k
          let d = Math.max(a, b) + (ruido(x * 1.9, y * 1.9, z * 1.9) * 0.1 + ruido(x * 4.3 + 9, y * 4.3, z * 4.3) * 0.05) * (z > P0.z0 - 0.9 ? 0.2 : 1)
          if (m[n] === CARBON && z < -3) d -= 0.13
          v[n] = lim(d, -TOPE, TOPE); if (d >= 0) aire.add((i >> 4) + CX * ((j >> 4) + CY * (k >> 4)))
        } } } for (const c of aire) this.ensuciar(c) // lo demás es macizo: al abrir el juego se dibujan solo los trozos con aire
    // Borde de roca madre: es el límite del mapa y sostiene el galpón
    for (let k = 0; k < NZ; k++) for (let j = 0; j < NY; j++) { const t = NY - 1 - j, c = Math.min(j, k, NZ - 1 - k), n0 = NX * j + NXY * k, entera = c < 4 || t < 3
      for (let i = 0; i < NX; i++) { if (!entera && i === 4) i = NX - 4; const n = n0 + i, b = Math.min(c, i, NX - 1 - i); if (b < 4) { m[n] = ROCA; v[n] = -TOPE } else if (t < 3 && v[n] < TOPE) m[n] = ROCA } }
    if (MUNDO.v > 5) for (let k = 0; k < NZ; k++) for (let i = 0; i < NX; i++) if (adentro(OX + i * H, OZ + k * H) < 0) for (let n = i + NXY * k, e = n + NXY; n < e; n += NX) { m[n] = ROCA; v[n] = -TOPE }
  }
  /** Abre el pozo del elevador. plat y pisos: niveles de esas mejoras. cavar: saca la tierra que ahora estorba. */
  abrirPozo(plat, pisos, cavar) {
    const P = POZO = pozoDe(plat), L = PISOS = POZOS.slice(0, pisos + 1).map((p) => p.y), fondo = Math.min(...L); if (!cavar) return; const { v } = this
    const i0 = Math.floor((-1 - OX) / H), i1 = Math.ceil((4.2 - OX) / H), k0 = Math.floor((-7 - OZ) / H), k1 = Math.ceil((2 - OZ) / H), j0 = Math.floor((fondo - 0.8 - OY) / H)
    for (let j = j0; j < NY; j++) { const y = OY + j * H, Lj = L.filter((f) => y - f > -1 && y - f < 3.4) // a los demás pisos no les toca nada de esta altura
      for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) {
        const x = OX + i * H, z = OZ + k * H, n = i + NX * j + NXY * k, antes = v[n]; if (antes >= TOPE) continue; const a = hueco(x, y, z, P, Lj, fondo, L[0]), c = z > P.z0 - 0.9 ? 0.02 : 0.1, mas = a + c; if (mas <= antes || (mas <= 0 && antes <= -TOPE)) continue
        const d = lim(a + ruido(x * 1.9, y * 1.9, z * 1.9) * c, -TOPE, TOPE); if (d > antes && (d > 0 || antes > -TOPE)) { v[n] = d; this.tocar(n) }
      } }
  }
  set ocupa(f) { OCUPA = f }
  set base(f) { BASE = f }
  /** ¿Es la capa que sostiene una pieza? */
  sosten(x, y, z) { const L = BASE?.(x, z); return !!L && L.some((p) => y < p.y + 0.02 && y > p.y - CAPA) }
  /** Lo que un golpe no puede sacar: esa capa y, con la pala (`blanda`), la piedra. `topo` avisa que fue por la piedra. */
  firme(n, x, y, z) { if (this.blanda && this.m[n] === TIERRA && esPiedra(x, y, z)) return (this.topo = true); return this.sosten(x, y, z) }
  /** ¿Hay una veta o roca donde se quiere asentar una pieza? */
  trabaAsiento(x, y, z) { let si = false; this.zona(x, y + 0.45, z, 0.5, (n, X, Y, Z) => { if (!si && this.v[n] < -0.03 && Y > y + 0.06 && Y < y + 0.85 && Math.max(Math.abs(X - x), Math.abs(Z - z)) < 0.36 && this.m[n] !== TIERRA) si = true }); return si }
  /** Deja un piso plano a la altura y, con lugar libre arriba, para armar una pieza. aire: solo hace lugar, porque la sostiene un andamio. */
  asentar(x, y, z, aire = false) {
    const { v, m } = this; this.zona(x, y + 0.1, z, 1.1, (n, X, Y, Z) => {
      const l = 0.52 - Math.max(Math.abs(X - x), Math.abs(Z - z)); if (l < 0) return; const h = Y - y; let b = v[n]
      if (!aire && h < 0.2 && h > -0.62) { if (b > h) { b = Math.max(-TOPE, h); if (m[n] !== ROCA && v[n] >= 0 && b < 0) m[n] = TIERRA } } if (h > -0.2 && h < 1.05 && m[n] === TIERRA) b = Math.max(b, Math.min(h, l - 0.06, 1.1 - h, TOPE)); if (b !== v[n]) { v[n] = b; this.tocar(n) }
    })
  }
  /** Los elevadores de carga que hay: ahí no se puede rellenar */
  cargas(L) { CARGAS = L }
  /** Saca todo lo que haya en una caja, con paredes algo irregulares */
  vaciar(x0, x1, y0, y1, z0, z1) {
    const { v } = this, a = (p, o) => Math.floor((p - o) / H) - 2, b = (p, o, n) => Math.min(n - 1, Math.ceil((p - o) / H) + 2)
    for (let k = a(z0, OZ); k <= b(z1, OZ, NZ); k++) for (let j = Math.max(0, a(y0, OY)); j <= b(y1, OY, NY); j++) for (let i = a(x0, OX); i <= b(x1, OX, NX); i++) {
      const x = OX + i * H, y = OY + j * H, z = OZ + k * H, l = Math.min(x - x0, x1 - x, z - z0, z1 - z, y1 - y), n = i + NX * j + NXY * k, antes = v[n], mas = Math.min(l + 0.091, (y - y0) * 0.9, TOPE); if (mas <= antes || (mas <= 0 && antes <= -TOPE)) continue // ni con el ruido a favor saca algo: no hace falta pedirlo
      const d = lim(Math.min(l + ruido(x * 1.9, y * 1.9, z * 1.9) * 0.09, (y - y0) * 0.9), -TOPE, TOPE); if (d > v[n] && (d > 0 || v[n] > -TOPE)) { v[n] = d; this.tocar(n) }
    }
  }
  /** Cava el pozo de un elevador de carga, un claro alrededor abajo y una galería hasta la del elevador principal que esquiva a los demás */
  abrirCarga({ x, z, P, desde = 0 }) {
    this.vaciar(x - 0.62, x + 0.62, P.at(-1) - 0.03, desde ? P[desde - 1] + 1 : 0.6, z - 0.62, z + 0.62); for (const f of P.slice(desde)) this.galeria(x, z, f)
  }
  /** Al sacarlo: tapa el pozo entre piso y piso, para que no quede un agujero en cada uno */
  taparCarga({ x, z, P }) {
    for (let k = 0; k < P.length - 1; k++) { const a = P[k] - 0.03, b = P[k + 1] + 2.25, m = (a + b) / 2; this.zona(x, m, z, Math.max(1, (a - b) / 2 + 0.4), (n, X, Y, Z) => { if (Math.abs(X - x) > 0.95 || Math.abs(Z - z) > 0.95 || Y > a + 0.2 || Y < b - 0.2) return; const d = lim(Math.max(Y - a, b - Y) * 0.9, -TOPE, TOPE); if (d < this.v[n]) { this.v[n] = d; this.m[n] = 0; this.tocar(n) } }) }
  }
  /** El lugar para cargar en un piso y el paso hasta el elevador del jugador */
  galeria(x, z, f) {
    this.vaciar(x - 1.35, x + 1.35, f - 0.03, f + 2.2, z - 1.35, z + 1.35)
    const S = 0.5, W = 60, ni = Math.round(x / S), nk = Math.round(z / S), fin = [3, -9], id = (i, k) => i + 40 + W * (k + 24), de = new Map([[id(ni, nk), null]]), cola = [[ni, nk]]
    const no = (i, k) => { const a = i * S, b = k * S; return i < -37 || i > 9 || k < -12 || k > 29 || (a > POZO.x0 - 0.6 && a < POZO.x1 + 0.6 && b > POZO.z0 - 1 && b < POZO.z1 + 0.6) || CARGAS.some((q) => (q.x !== x || q.z !== z) && Math.abs(q.x - a) < 0.98 && Math.abs(q.z - b) < 0.98) }
    while (cola.length) { const [i, k] = cola.shift(); if (i === fin[0] && k === fin[1]) break; for (const [a, b] of [[0, -1], [1, 0], [-1, 0], [0, 1]]) { const q = id(i + a, k + b); if (de.has(q) || no(i + a, k + b)) continue; de.set(q, [i, k]); cola.push([i + a, k + b]) } }
    let p = de.has(id(...fin)) ? fin : null; while (p) { const a = p[0] * S, b = p[1] * S; this.vaciar(a - 0.65, a + 0.65, f - 0.03, f + 2.1, b - 0.65, b + 0.65); p = de.get(id(...p)) }
  }
  /** Partidas de cuando había una escalera: tapa su rampa con la forma que tiene ahora la mina nueva */
  sinEscalera(nueva) { this.zona(1.6, -1.6, -0.9, 3, (n, x, y, z) => { if (x < 0.2 || x > 3.4 || y < -3.5 || z < -3.7 || z > 2) return; if (this.v[n] !== nueva.v[n] || this.m[n] !== nueva.m[n]) { this.v[n] = nueva.v[n]; this.m[n] = nueva.m[n]; this.tocar(n) } }) }
  /** Recorre las muestras dentro de una caja de lado 2r */
  zona(x, y, z, r, f) {
    const a = (p, o, n) => [Math.max(0, Math.ceil((p - r - o) / H)), Math.min(n - 1, Math.floor((p + r - o) / H))]
    const [i0, i1] = a(x, OX, NX), [j0, j1] = a(y, OY, NY), [k0, k1] = a(z, OZ, NZ)
    for (let k = k0; k <= k1; k++) for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) f(i + NX * j + NXY * k, OX + i * H, OY + j * H, OZ + k * H, i, j, k)
  }
  /** Una muestra cambió: hay que rehacer los trozos que la usan */
  tocar(n) {
    this.vez = (this.vez || 0) + 1 /* para saber si algo cambió */; let q = this.zonaTocada; const i = n % NX, j = ((n / NX) | 0) % NY, k = (n / NXY) | 0, x0 = Math.max(0, (i - 1) >> 4), x1 = Math.min(CX - 1, (i + 1) >> 4), y0 = Math.max(0, (j - 1) >> 4), y1 = Math.min(CY - 1, (j + 1) >> 4), z0 = Math.max(0, (k - 1) >> 4), z1 = Math.min(CZ - 1, (k + 1) >> 4)
    if (q && (i < q[0] - 24 || i > q[1] + 24 || j < q[2] - 24 || j > q[3] + 24 || k < q[4] - 24 || k > q[5] + 24)) { this.cajas.push(q); q = null } // cambió otro lugar: va aparte
    if (q) { if (i < q[0]) q[0] = i; if (i > q[1]) q[1] = i; if (j < q[2]) q[2] = j; if (j > q[3]) q[3] = j; if (k < q[4]) q[4] = k; if (k > q[5]) q[5] = k } else this.zonaTocada = [i, i, j, j, k, k]
    const c = (i >> 4) + CX * ((j >> 4) + CY * (k >> 4)); if (this.leyendo?.has(c)) this.leer1(c); this.tocados.add(c); this.nuevos.add(c); this.avisa?.add(c) // avisa: los que faltan mandar, jugando con otros
    for (let z = z0; z <= z1; z++) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) this.sucios.add(x + CX * (y + CY * z))
  }
  /** Las cajas [x0, x1, y0, y1, z0, z1] que cambiaron desde la última vez que se preguntó */
  cambiado() { const L = this.cajas; if (this.zonaTocada) L.push(this.zonaTocada); this.zonaTocada = null; this.cajas = []; return L.map((q) => [OX + q[0] * H, OX + q[1] * H, OY + q[2] * H, OY + q[3] * H, OZ + q[4] * H, OZ + q[5] * H]) }
  /** Valor interpolado en un punto */
  valor(x, y, z) {
    if (y > 0) return TOPE
    let i = (x - OX) / H, j = (y - OY) / H, k = (z - OZ) / H
    if (i < 0 || j < 0 || k < 0 || i >= NX - 1 || j >= NY || k >= NZ - 1) return -TOPE
    const I = i | 0, J = Math.min(j | 0, NY - 2), K = k | 0; i -= I; j -= J; k -= K
    const v = this.v, n = I + NX * J + NXY * K, q = n + NXY, a0 = v[n] + (v[n + 1] - v[n]) * i, a1 = v[n + NX] + (v[n + NX + 1] - v[n + NX]) * i, b0 = v[q] + (v[q + 1] - v[q]) * i, b1 = v[q + NX] + (v[q + NX + 1] - v[q + NX]) * i
    const a = a0 + (a1 - a0) * j, b = b0 + (b1 - b0) * j; return a + (b - a) * k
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
  /** `guarda` ({ piso, techo } de (x, z), o null): entre qué alturas puede sacar tierra o piedra un golpe. Las vetas se sacan enteras, aunque se metan en el suelo o en el techo.
      Saca material. tierra y mineral: cuánto se hunde cada uno como máximo (m). piso(x, z): altura de la que no se pasa para abajo, o null.
      cara: dirección del golpe. Con ella la palada es ancha y poco honda (el mismo volumen que la redonda), así la pared avanza pareja, sin pilares.
      Devuelve el volumen (m³) sacado de cada mineral, por número. En `quitado` queda el total. */
  cavar(x, y, z, r, tierra, mineral, piso = null, cara = null) {
    const { v, m, guarda: G } = this, s = {}, an = 1 / 1.42, ho = 1.98, baja = piso && cara && !cara.y && y - piso(x, z) < r * 2; this.quitado = 0 // cerca del piso, el corte baja derecho hasta él
    this.zona(x, y, z, r * (cara ? 1.42 : 1) + 0.25 * r + 0.06, (n, X, Y, Z) => {
      if (m[n] === ROCA) return
      const dy = baja && Y < y ? 0 : Y - y; let q = Math.hypot(X - x, dy, Z - z), g = 1
      if (cara) { const a = (X - x) * cara.x + dy * cara.y + (Z - z) * cara.z, b = Math.sqrt(Math.max(0, q * q - a * a)); q = Math.hypot(a * ho, b * an); g = q > 1e-4 ? Math.hypot(a * ho * ho, b * an * an) / q : 1 }
      let e = (r - q * (1 + ruido(X * 3.7, Y * 3.7, Z * 3.7) * 0.1)) / g; if (piso) e = Math.min(e, Y - piso(X, Z)); if (G && m[n] === TIERRA) e = Math.min(e, Y - G.piso(X, Z), G.techo(X, Z) - Y); if (e <= -TOPE) return
      const max = esMineral(m[n]) ? mineral * lim(e / r * 2.4) : tierra
      if (max <= 0) return
      const a = v[n], b = Math.min(TOPE, Math.max(a, Math.min(e, a + max))); if (b === a || (a < 0 && this.firme(n, X, Y, Z))) return
      v[n] = b; this.tocar(n); this.quitado += volumen(a) - volumen(b); if (esMineral(m[n])) s[m[n]] = (s[m[n]] || 0) + volumen(a) - volumen(b)
    })
    this.quitarSueltos(x, y, z, r, s); return s
  }
  /** Deja el piso exactamente en alto(x, z), por columnas: tapa pozos de hasta `sube` m y rebaja resaltos de hasta `baja`. Solo donde ya hay lugar arriba: no socava paredes.
      dentro(x, z): qué columnas. puente: donde falta el piso, pone uno de medio metro de grueso. No saca vetas ni lo que sostiene una pieza. Devuelve los m³ movidos. */
  emparejar(x, z, r, alto, libre, sube = 0.3, baja = 0.3, dentro = null, puente = false) {
    const { v, m } = this, a = (p, o, n) => [Math.max(4, Math.ceil((p - r - o) / H)), Math.min(n - 5, Math.floor((p + r - o) / H))], [i0, i1] = a(x, OX, NX), [k0, k1] = a(z, OZ, NZ); let cambio = 0
    for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) {
      const X = OX + i * H, Z = OZ + k * H; if (dentro ? !dentro(X, Z) : Math.hypot(X - x, Z - z) > r) continue; const h = alto(X, Z), b = i + NXY * k; if (h === null || h > -0.9 || enPozo(X, h + 0.1, Z)) continue
      let j = Math.ceil((h + Math.max(0.25, baja) - OY) / H); const jm = Math.max(4, Math.floor((h - sube - OY) / H)); if (j > NY - 5 || v[b + NX * j] < 0) continue
      while (j > jm && v[b + NX * j] >= 0) j--; const hay = v[b + NX * j] < 0; if (!hay && !puente) continue
      const lo = Math.max(4, hay ? Math.min(j, Math.floor((h - TOPE - OY) / H)) : Math.ceil((h - 0.5 - OY) / H)), hi = Math.min(NY - 5, Math.max(j, Math.floor((h + 0.25 - OY) / H)))
      for (let e = lo; e <= hi; e++) {
        const n = b + NX * e, Y = OY + e * H, antes = v[n], w = lim(Y - h, -TOPE, TOPE); if (Math.abs(w - antes) < 0.002 || m[n] === ROCA) continue
        if (w > antes) { if (antes < 0 && (esMineral(m[n]) || this.firme(n, X, Y, Z))) continue } else { if (w < 0 && antes >= 0 && (libre(X, Y, Z) < 0 || enPozo(X, Y, Z))) continue; if (w >= 0 && w < antes && Y > h + H) continue }
        if (antes >= 0 && w < 0) m[n] = TIERRA; v[n] = w; cambio += Math.abs(volumen(w) - volumen(antes)); this.tocar(n)
      }
    }
    return cambio
  }
  /** Llena de una vez, hasta alto(x, z), los pozos de hasta `hondo` m que haya en un círculo. Devuelve los m³ puestos. */
  colmar(x, z, r, alto, libre, hondo = 1.4) {
    const { v, m } = this, a = (p, o, n) => [Math.max(4, Math.ceil((p - r - o) / H)), Math.min(n - 5, Math.floor((p + r - o) / H))], [i0, i1] = a(x, OX, NX), [k0, k1] = a(z, OZ, NZ); let puesto = 0
    for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) {
      const X = OX + i * H, Z = OZ + k * H; if (Math.hypot(X - x, Z - z) > r) continue; const h = alto(X, Z), b = i + NXY * k; if (h === null || h > -0.9) continue
      const jt = Math.floor((h + 0.05 - OY) / H), jm = Math.max(4, jt - Math.ceil(hondo / H)); let j = jt; if (jt > NY - 5 || v[b + NX * (jt + 1)] < 0) continue; while (j >= jm && v[b + NX * j] >= 0) j--; if (j < jm) continue
      for (let e = Math.max(4, j - 1); e <= jt; e++) { const n = b + NX * e, Y = OY + e * H, antes = v[n], w = Math.max(-TOPE, Y - h, 0.12 - libre(X, Y, Z)); if (w >= antes || m[n] === ROCA && antes < 0 || enPozo(X, Y, Z)) continue; if (antes >= 0 && w < 0) m[n] = TIERRA; v[n] = w; puesto += volumen(w) - volumen(antes); this.tocar(n) }
    }
    return puesto
  }
  /** Lima los filos que quedan entre palada y palada. Solo saca, nunca agrega, y no toca vetas ni baja del piso. */
  limar(x, y, z, r, piso = null) {
    const { v, m, guarda: G } = this, L = []; this.zona(x, y, z, r, (n, X, Y, Z, i, j, k) => {
      if (m[n] !== TIERRA || i < 2 || j < 2 || k < 2 || i > NX - 3 || j > NY - 3 || k > NZ - 3) return; const e = 1 - Math.hypot(X - x, Y - y, Z - z) / r; if (e <= 0) return
      let s = 0; for (const o of [1, NX, NXY]) s += v[n + o] + v[n - o] + 0.6 * (v[n + 2 * o] + v[n - 2 * o]); s /= 9.6
      let b = v[n] + (s - v[n]) * 0.75 * suave(0, 0.45, e); if (piso) b = Math.min(b, Y - piso(X, Z)); if (G) b = Math.min(b, G.techo(X, Z) - Y); if (b > v[n] + 0.002 && !this.firme(n, X, Y, Z)) L.push(n, b)
    })
    for (let i = 0; i < L.length; i += 2) { v[L[i]] = Math.min(TOPE, L[i + 1]); this.tocar(L[i]) }
  }
  /** Quita los bordes finos (17 cm) y los resaltos bajos de tierra que traban al caminar, desde p hasta `largo` metros en la dirección (dx, dz). Deja un paso del ancho y alto de una persona sobre el piso. */
  despejar(p, dx, dz, largo, piso, ancho = 0.42, alto = 1.8) {
    const { v, m } = this, R = Math.max(largo, alto) * 0.5 + 0.7; this.zona(p.x + dx * largo / 2, p.y + alto / 2, p.z + dz * largo / 2, R, (n, X, Y, Z) => {
      if (v[n] >= 0.12 || v[n] < -0.36 || m[n] !== TIERRA) return; const x = X - p.x, z = Z - p.z, a = x * dx + z * dz; if (a < -0.3 || a > largo) return
      const h = Y - piso(X, Z); if (v[n] < (h < 0.5 ? -0.36 : -0.17)) return; const b = Math.min(ancho - Math.abs(x * dz - z * dx), alto - h, h, TOPE); if (b > v[n] && !this.firme(n, X, Y, Z)) { v[n] = b; this.tocar(n) }
    })
  }
  /** Abre un tramo de túnel de 1,2 m de ancho y `ALTO_TUNEL` de alto, con el techo curvo: se pasa caminando, también arriba de una cinta. (x, y, z): de dónde sale, al nivel del piso. (dx, dz): rumbo. a0 y a1: desde y hasta dónde. boca: hasta ahí es más ancho. mineral: cuánto se hunde una veta. El piso sale liso, a la altura y (o alto(x, z)): rebaja lo que sobra y tapa los pozos que cruza.
      Devuelve { s: lo sacado de cada mineral, queda: muestras sin terminar, roca }. */
  tunel(x, y, z, dx, dz, a0, a1, boca, mineral, libre, alto = () => y) {
    const { v, m } = this, s = {}, r = { s, queda: 0, roca: false }, c = (a0 + a1) / 2, piso = alto(x + dx * c, z + dz * c) /* en un túnel largo el piso ya no está a la altura del taladro */
    const [i0, i1] = tramo(x + dx * c, 1.7, OX, NX), [j0, j1] = tramo(piso + 1.15, 1.7, OY, NY), [k0, k1] = tramo(z + dz * c, 1.7, OZ, NZ) // recorre lo mismo que `zona`, sin llamar a una función por muestra
    for (let k = k0; k <= k1; k++) { KCOL.fill(0, i0, i1 + 1); const Z = OZ + k * H; for (let j = j0; j <= j1; j++) for (let i = i0, n = i0 + NX * j + NXY * k; i <= i1; i++, n++) {
      const antes = v[n]; if (antes >= TOPE || KCOL[i] === 2) continue; const X = OX + i * H, Y = OY + j * H // lo que ya está abierto no cambia
      const a = (X - x) * dx + (Z - z) * dz, l = Math.abs((X - x) * dz - (Z - z) * dx), W = a < boca ? 1.05 : 0.62; if (a < a0 - 0.2 || a > a1 + 0.3 || l > W + 0.5) { KCOL[i] = 2; continue } // toda la columna queda afuera
      if (!KCOL[i]) { KCOL[i] = 1; ACOL[i] = alto(X, Z) } const h = Y - ACOL[i]; if (h < -0.6) continue // el piso de cada columna se calcula una vez
      const e = Math.min(h > ARCO ? W - Math.hypot(l, (h - ARCO) * W / 0.72) : W - l, h * 0.95, a1 - a, TOPE) + (h > 0.3 ? ruido(X * 2.3, Y * 2.3, Z * 2.3) * 0.05 : 0)
      if (m[n] === ROCA) { if (antes < 0 && e > 0.05 && l < 0.4 && h > 0.2) r.roca = true; continue } const b = Math.min(TOPE, Math.max(antes, Math.min(e, antes + (esMineral(m[n]) ? mineral : 9))))
      if (b !== antes) { if (antes < 0 && this.sosten(X, Y, Z)) continue; v[n] = b; this.tocar(n); if (esMineral(m[n])) s[m[n]] = (s[m[n]] || 0) + volumen(antes) - volumen(b) } if (e > 0.02 && b < 0) r.queda++
    } }
    this.quitarSueltos(x + dx * a1, piso + 1, z + dz * a1, 1, s)
    this.emparejar(x + dx * c, z + dz * c, 1.5, alto, libre, 0.8, 0.5, (X, Z) => { const a = (X - x) * dx + (Z - z) * dz; return a > a0 - 0.4 && a < a1 + 0.1 && Math.abs((X - x) * dz - (Z - z) * dx) < (a < boca ? 1.05 : 0.72) }, true); return r
  }
  /** Los pedacitos que quedaron flotando se desprenden: lo sólido que no llega al borde de la zona */
  quitarSueltos(x, y, z, r, s = {}) {
    const { v, m } = this, L = Math.ceil(r / H) + 4, i0 = Math.max(0, Math.round((x - OX) / H) - L), j0 = Math.max(0, Math.round((y - OY) / H) - L), k0 = Math.max(0, Math.round((z - OZ) / H) - L)
    const w = Math.min(NX, i0 + 2 * L + 1) - i0, h = Math.min(NY, j0 + 2 * L + 1) - j0, p = Math.min(NZ, k0 + 2 * L + 1) - k0, wh = w * h, n = wh * p; if (w < 3 || h < 3 || p < 3 || n > VISTO.length) return s
    const col = BASE && []; let hay = false; if (col) for (let k = 0; k < p; k++) for (let i = 0; i < w; i++) hay = !!(col[i + w * k] = BASE(OX + (i0 + i) * H, OZ + (k0 + k) * H)) || hay
    const queda = (i, j, k) => { const L = col[i + w * k], y = OY + (j0 + j) * H; return L && L.some((a) => y < a.y + 0.02 && y > a.y - CAPA) } // la capa que sostiene una pieza no se cae
    let c = 0, solidos = 0, q = 0 // VISTO: 0 aire o ya visto, 1 sólido sin visitar
    for (let k = 0; k < p; k++) for (let j = 0; j < h; j++) { let g = i0 + NX * (j0 + j) + NXY * (k0 + k); const b = !k || !j || k === p - 1 || j === h - 1; for (let i = 0; i < w; i++, g++, q++) { if (v[g] >= 0) { VISTO[q] = 0; continue } if (b || !i || i === w - 1 || (hay && queda(i, j, k))) { VISTO[q] = 0; PILA[c++] = q } else { VISTO[q] = 1; solidos++ } } }
    while (c && solidos) { const a = PILA[--c]; for (let e = 0; e < 6; e++) { const b = a + (e === 0 ? 1 : e === 1 ? -1 : e === 2 ? w : e === 3 ? -w : e === 4 ? wh : -wh); if (b >= 0 && b < n && VISTO[b]) { VISTO[b] = 0; solidos--; PILA[c++] = b } } }
    if (!solidos) return s
    for (q = 0; q < n; q++) if (VISTO[q]) { const g = i0 + (q % w) + NX * (j0 + (((q / w) | 0) % h)) + NXY * (k0 + ((q / wh) | 0)); if (m[g] === ROCA) continue; if (esMineral(m[g])) s[m[g]] = (s[m[g]] || 0) + volumen(v[g]); v[g] = 0.15; this.tocar(g) }
    return s
  }
  /** Agrega tierra. libre(x, y, z): distancia a lo que no se puede tapar (jugador, carro). techo(x, z): altura hasta la que llega, o null. */
  rellenar(x, y, z, r, libre, techo = null) {
    const { v, m } = this; let puesto = 0
    this.zona(x, y, z, r + TOPE, (n, X, Y, Z, i, j) => {
      if (m[n] === ROCA && v[n] < 0) return
      if (enPozo(X, Y, Z)) return
      const q = Math.hypot(X - x, Y - y, Z - z) * (1 + ruido(X * 3.1, Y * 3.1, Z * 3.1) * 0.1) - r, b = Math.max(-TOPE, q, 0.12 - libre(X, Y, Z), techo ? Y - techo(X, Z) : -9), a = v[n]
      if (b >= a) return
      if (a >= 0 && b < 0) m[n] = j > NY - 4 ? ROCA : TIERRA
      puesto += volumen(b) - volumen(a); v[n] = b; this.tocar(n)
    })
    return puesto
  }
  /** Empareja lomas y pozos. No gasta carbón. */
  alisar(x, y, z, r, fuerza, libre) {
    const { v, m, guarda: G } = this, nuevos = []
    this.zona(x, y, z, r, (n, X, Y, Z, i, j, k) => {
      if (m[n] === ROCA || i < 2 || j < 2 || k < 2 || i > NX - 3 || j > NY - 3 || k > NZ - 3 || enPozo(X, Y, Z)) return
      const e = 1 - Math.hypot(X - x, Y - y, Z - z) / r; if (e <= 0) return
      let s = 0; for (const o of [1, NX, NXY]) s += v[n + o] + v[n - o] + 0.6 * (v[n + 2 * o] + v[n - 2 * o]); s /= 9.6
      let b = v[n] + (s - v[n]) * fuerza * suave(0, 0.5, e)
      if (b > v[n] && (esMineral(m[n]) || this.firme(n, X, Y, Z) || (G && (Y < G.piso(X, Z) + 0.1 || Y > G.techo(X, Z))))) return
      if (b < v[n] && libre(X, Y, Z) < 0.12) return
      nuevos.push(n, b)
    })
    for (let i = 0; i < nuevos.length; i += 2) { const n = nuevos[i]; if (v[n] >= 0 && nuevos[i + 1] < 0) m[n] = TIERRA; v[n] = nuevos[i + 1]; this.tocar(n) }
  }
  /** Lee muchos trozos de a poco, para guardarlos sin que se trabe el juego. Lo que esté por cambiar antes de que le toque se lee en ese momento: así todos son de cuando empezó. */
  async leerTrozos(L) {
    const S = this.leyendo = new Set(L), R = this.leidos = []; let t = performance.now(); for (const c of S) { this.leer1(c); if (performance.now() - t > 1.5) { await new Promise((ok) => setTimeout(ok, 8)); t = performance.now() } } if (this.leyendo === S) this.leyendo = null; return R
  }
  leer1(c) { this.leyendo.delete(c); this.leidos.push([c, this.leerTrozo(c)]) }
  /** Un trozo comprimido a 8 bits por muestra, para guardar */
  leerTrozo(c) { const q = new Uint8Array(TR ** 3 * 2), { v, m } = this, n0 = (c % CX) * TR + NX * ((((c / CX) | 0) % CY) * TR) + NXY * (((c / (CX * CY)) | 0) * TR); let a = 0; for (let k = 0; k < TR; k++) for (let j = 0; j < TR; j++) for (let n = n0 + NX * j + NXY * k, e = n + TR; n < e; n++, a++) { q[a] = Math.round((v[n] / TOPE) * 127) + 128; q[a + TR ** 3] = m[n] } return q }
  /** desde: filas de abajo que no se pisan (las partidas viejas tenían ahí el fondo de roca). viejo: donde había borde de roca y ahora la mina sigue, queda lo nuevo. */
  ponerTrozo(c, q, desde = 0, viejo = false) { this.porTrozo(c, (n, a) => { if (((a >> 4) & 15) < desde || (viejo && q[a + TR ** 3] === ROCA && this.m[n] !== ROCA)) return; this.v[n] = ((q[a] - 128) / 127) * TOPE; this.m[n] = q[a + TR ** 3] }) }
  /** Rehacer un trozo entero y los de al lado, que comparten el borde */
  ensuciar(c) { this.nuevos.add(c); const x = c % CX, y = ((c / CX) | 0) % CY, z = (c / (CX * CY)) | 0; for (let k = Math.max(0, z - 1); k <= Math.min(CZ - 1, z + 1); k++) for (let j = Math.max(0, y - 1); j <= Math.min(CY - 1, y + 1); j++) for (let i = Math.max(0, x - 1); i <= Math.min(CX - 1, x + 1); i++) this.sucios.add(i + CX * (j + CY * k)) }
  /** ¿Está un punto a menos de d metros de un trozo? */
  junto(c, p, d) { const x = OX + (c % CX) * TR * H, y = OY + (((c / CX) | 0) % CY) * TR * H, z = OZ + ((c / (CX * CY)) | 0) * TR * H, L = TR * H; return p.x > x - d && p.x < x + L + d && p.y > y - d && p.y < y + L + d && p.z > z - d && p.z < z + L + d }
  porTrozo(c, f) { const x = (c % CX) * TR, y = (((c / CX) | 0) % CY) * TR, z = ((c / (CX * CY)) | 0) * TR; let a = 0; for (let k = 0; k < TR; k++) for (let j = 0; j < TR; j++) for (let i = 0; i < TR; i++) f(x + i + NX * (y + j) + NXY * (z + k), a++) }
}
