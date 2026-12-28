// Orejas, cuello y pelo de los personajes. Todo en el espacio de la cabeza (ver `cabeza` en cuerpo.mjs): a es |x|, el frente es +z.
import * as T from 'three'
import { el, cap, un, cut } from '../../src/nucleo/campo.js'
import { mix, lim, suave, hash3 } from '../../src/ruido.js'
import { tallar, cortes } from './tallado.mjs'
import { curva, PELO, PIEL } from './costura.mjs'
const PI = Math.PI, V = (x, y, z) => new T.Vector3(x, y, z)

/** Cuello con nuca, músculos y nuez. r: su radio; baja hasta quedar adentro de la ropa. */
export function cuelloDe(r, nuez) {
  return (a, y, z) => {
    let d = cap(a, y, z, 0, -0.2, -0.032, r * 1.07, 0, -0.04, -0.02, r * 0.97)
    d = un(d, cap(a, y, z, 0.053, -0.036, -0.016, 0.0085, 0.012, -0.172, 0.02, 0.008), 0.02) // el músculo que baja de atrás de la oreja
    d = un(d, cap(a, y, z, 0.018, -0.05, -0.062, 0.012, 0.045, -0.2, -0.06, 0.018), 0.03) // nuca
    if (nuez) d = un(d, el(a, y, z, 0, -0.142, r - 0.026, 0.007, 0.0095, 0.0065), 0.012); return d
  }
}

/** La oreja: hélice, antehélice, cuenco, trago y lóbulo, pegada a la cabeza por toda su base. f: la cabeza sin orejas. */
export function orejaDe(f, tam = 1, abre = 0.42) {
  let hx = 0.09; for (let i = 0; i < 60; i++) { const d = f(hx, -0.004, -0.012); if (d < 0.0002) break; hx -= d * 0.8 }
  const o = V(hx - 0.0022, -0.003, -0.007), v = V(0.07, 0.965, -0.25).normalize(), n = V(Math.cos(abre), 0, Math.sin(abre)); n.addScaledVector(v, -n.dot(v)).normalize(); const u = v.clone().cross(n).negate(); if (u.z > 0) u.negate()
  const HE = [[0.0075, 0.0005, 0.0012], [0.0025, 0.0085, 0.0014], [0.0012, 0.0185, 0.001], [0.0055, 0.0275, 0.0012], [0.0135, 0.0315, 0.002], [0.0215, 0.0288, 0.0032], [0.0272, 0.0205, 0.0042], [0.0288, 0.0095, 0.0044], [0.027, -0.0015, 0.0036], [0.0222, -0.0115, 0.0024], [0.0165, -0.0195, 0.0012]], HR = [0.0016, 0.0022, 0.0025, 0.0027, 0.0028, 0.0028, 0.0028, 0.0027, 0.0025, 0.0024, 0.0026], AN = [[0.0165, -0.0105, 0.0018], [0.0212, -0.0015, 0.0034], [0.0212, 0.0085, 0.0036], [0.0165, 0.0165, 0.0026], [0.0095, 0.0215, 0.0012]]
  /** Solo la oreja, en sus propios ejes */
  const sola = (U, W, N) => {
    let d = el(U, W, N, 0.015, 0.0078, -0.0008, 0.0158, 0.0258, 0.0036); d = un(d, el(U, W, N, 0.0112, -0.0232, 0.0002, 0.0078, 0.0088, 0.0032), 0.005)
    for (let i = 0; i < HE.length - 1; i++) d = un(d, cap(U, W, N, ...HE[i], HR[i], ...HE[i + 1], HR[i + 1]), i ? 0.0014 : 0.003)
    for (let i = 0; i < AN.length - 1; i++) d = un(d, cap(U, W, N, ...AN[i], 0.0022 - i * 0.0002, ...AN[i + 1], 0.002 - i * 0.0002), 0.0022); d = un(d, cap(U, W, N, 0.0205, 0.011, 0.003, 0.0018, 0.0195, 0.0225, 0.0018, 0.0012), 0.0024)
    d = cut(d, el(U, W, N, 0.0108, -0.0022, 0.0036, 0.0066, 0.0098, 0.0052), 0.0028); d = cut(d, el(U, W, N, 0.0105, 0.0095, 0.0034, 0.0056, 0.0056, 0.0036), 0.0026)
    d = un(d, el(U, W, N, 0.0018, -0.0052, 0.0026, 0.0032, 0.0056, 0.0034), 0.003); d = un(d, el(U, W, N, 0.0108, -0.0142, 0.0018, 0.0046, 0.0028, 0.0028), 0.0026) // trago y antitrago
    d = un(d, cap(U, W, N, 0.003, 0.02, -0.0045, 0.005, 0.0035, -0.0155, -0.0045, 0.0052), 0.004); return un(d, cap(U, W, N, 0.0115, 0.0165, -0.0075, 0.006, 0.0105, -0.0105, -0.0075, 0.006), 0.005) // por detrás se afirma en el hueso
  }
  const alLocal = (a, y, z) => { const p = V(a, y, z).sub(o); return [p.dot(u) / tam, p.dot(v) / tam, p.dot(n) / tam] }, a = (U, W, N) => o.clone().addScaledVector(u, U * tam).addScaledVector(v, W * tam).addScaledVector(n, N * tam)
  /** Malla de la oreja con un borde de cabeza alrededor, que se funde con la de siempre */
  const malla = () => {
    const F = (U, W, N) => { const p = a(U, W, N); return un(f(Math.abs(p.x), p.y, p.z) / tam, sola(U, W, N), 0.0045) }, m = tallar(F, cortes(-0.012, [0.034, 0.0019]), cortes(-0.0385, [0.0385, 0.0022]), cortes(-0.019, [-0.006, 0.0028], [0.0105, 0.0015])), I = []
    for (let t = 0; t < m.I.length; t += 3) { let cerca = false; for (let e = 0; e < 3; e++) { const i = m.I[t + e] * 3; if (sola(m.P[i], m.P[i + 1], m.P[i + 2]) < 0.0047) cerca = true } if (cerca) I.push(m.I[t], m.I[t + 1], m.I[t + 2]) } m.I = I; return m
  }
  return { malla, a, alLocal, sola, hx }
}

/** La celda más cercana en un ruido de celdas: [distancia, x, y, z desde su centro, azar de la celda] */
const celda = (x, y, z) => { const a = Math.floor(x), b = Math.floor(y), c = Math.floor(z); let m = 9, r; for (let k = -1; k < 2; k++) for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const p = a + i, q = b + j, s = c + k, dx = x - p - 0.15 - 0.7 * hash3(p, q, s), dy = y - q - 0.15 - 0.7 * hash3(q, s, p + 31), dz = z - s - 0.15 - 0.7 * hash3(s, p, q + 57), d = dx * dx + dy * dy + dz * dz; if (d < m) { m = d; r = [0, dx, dy, dz, hash3(p + 11, q, s)] } } r[0] = Math.sqrt(m); return r }
/** Pelo macizo: un volumen sobre la cabeza con mechones o rulos en relieve. No deja huecos ni puntas sueltas.
    base(x, y, z): el volumen liso; celdas(x, y, z): dónde cae cada punto en el ruido que separa los mechones; alto: relieve; espiral: cada celda es un rulo */
export function melena(f, base, celdas, alto, X, Y, Z, { espiral = 0 } = {}) {
  const bulto = (x, y, z) => { const c = celda(...celdas(x, y, z)); let h = Math.sqrt(Math.max(0, 1 - (c[0] / 0.86) ** 2)); if (espiral) { const n = V(x, y - 0.02, z + 0.01).normalize(), u = V(0, 1, 0.01).cross(n).normalize(), v = n.clone().cross(u), p = V(c[1], c[2], c[3]), a = p.dot(u), b = p.dot(v); h += espiral * (0.5 + 0.5 * Math.sin(Math.atan2(b, a) * (c[4] > 0.5 ? 1 : -1) - Math.hypot(a, b) * 9.5 + c[4] * 6)) } return [h, c[4]] }
  const F = (x, y, z) => { const d = base(x, y, z); return Math.abs(d) > alto * 2.6 ? d - Math.sign(d) * alto : d - alto * (bulto(x, y, z)[0] - 0.5) }, m = tallar(F, X, Y, Z), I = []
  for (let t = 0; t < m.I.length; t += 3) { let fuera = false; for (let e = 0; e < 3; e++) { const i = m.I[t + e] * 3; if (f(m.P[i], m.P[i + 1], m.P[i + 2]) > -0.0012) fuera = true } if (fuera) I.push(m.I[t], m.I[t + 1], m.I[t + 2]) } m.I = I; return { m, bulto }
}

/** Mechones, trenza y rulos. arr: de la cabeza al cuerpo; en(g, h): la piel en esa dirección [x, y, z, r]; tinta(k): el color, más claro o más oscuro. */
export class Peinado {
  constructor(c, { arr, en, tinta, w }) { Object.assign(this, { c, arr, en, tinta, w, n: 0 }) }
  azar(k = 0) { return hash3(this.n, k, 91) }
  /** Un lugar sobre la cabeza: g, giro desde el frente; h, altura; o, cuánto se separa de la piel */
  en_(g, h, o) { const x = Math.sin(g) * Math.cos(h), y = Math.sin(h), z = Math.cos(g) * Math.cos(h), r = this.en(g, h)[3] + o; return [x * r, y * r, z * r] }
  /** Un mechón por una lista de lugares de la cabeza: ancho, chato y afinado en las puntas. fuera: hacia dónde mira su lado ancho. */
  mechon(P, ancho, { gordo = 0.42, n = 7, pasos = 9, raiz = 0.45, punta = 0.08, fuera, k, w = this.w } = {}) {
    this.n++; const q = this.tinta(k ?? 0.84 + this.azar() * 0.34), m = P[Math.floor(P.length / 2)], F = fuera || [m[0], (m[1] - 0.02) * 0.6, m[2] + 0.014], perfil = [raiz, 0.92, 1, 0.8, punta]
    this.c.tubo(P.map((p) => this.arr(...p)), perfil.map((v) => v * ancho), perfil.map((v) => v * ancho * gordo), { n, pasos, frente: F, col: q, inf: PELO, w, punta: [0, 0.6] })
  }
  /** Trenza de tres cabos por una curva (ya en el cuerpo). e(t): medio ancho. fuera(p): lado de afuera */
  trenza(C, e, w, { vueltas = 6.5, pasos = 78, n = 7 } = {}) {
    for (let k = 0; k < 3; k++) {
      const P = [], R = []; for (let i = 0; i <= pasos; i++) { const t = i / pasos, a = t * vueltas * 2 * PI + k * 2 * PI / 3, p = C.getPoint(t), d = C.getTangent(t), af = V(p.x, 0, p.z + 0.02).addScaledVector(d, -V(p.x, 0, p.z + 0.02).dot(d)).normalize(), la = d.clone().cross(af).normalize(), q = e(t); P.push(p.addScaledVector(la, Math.sin(a) * q * 0.62).addScaledVector(af, Math.sin(2 * a) * q * 0.3).toArray()); R.push(q * 0.6) }
      this.c.tubo(P, R, R, { n, pasos, col: (t) => this.tinta([1.04, 0.9, 0.97][k] * (0.92 + 0.12 * Math.abs(Math.sin(t * vueltas * PI)))), inf: PELO, w, punta: [1, 1] })
    }
  }
  /** Un rulo: tirabuzón que nace en p y crece hacia d. R: radio del rulo; r: grosor */
  rulo(p, d, largo, R, r, vueltas) {
    this.n++; const D = V(...d).normalize(), u = Math.abs(D.y) > 0.9 ? V(1, 0, 0).cross(D).normalize() : V(0, 1, 0).cross(D).normalize(), v = D.clone().cross(u), g0 = this.azar(1) * 6.28, s = this.azar(2) > 0.5 ? 1 : -1, m = Math.ceil(vueltas * 8), P = []
    for (let i = 0; i <= m; i++) { const t = i / m, g = g0 + s * t * vueltas * 2 * PI, k = R * (0.75 + 0.35 * Math.sin(t * PI) - 0.25 * t); P.push(this.arr(...V(...p).addScaledVector(D, t * largo).addScaledVector(u, Math.cos(g) * k).addScaledVector(v, Math.sin(g) * k).toArray())) }
    const q = 0.72 + this.azar() * 0.6; this.c.tubo(P, [r * 0.8, r, r, r * 0.45], [r * 0.8, r, r, r * 0.45], { n: 5, pasos: Math.ceil(vueltas * 8), frente: [0.31, 0.2, 0.9], col: this.tinta(q), inf: PELO, w: this.w, punta: [0.5, 1] })
  }
}
