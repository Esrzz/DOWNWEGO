// Modelos de lo que se arma en la mina, hechos con tablas y hierros. El frente es -z.
import * as T from 'three'
import { Carpintero } from './galpon.js'
const H = [0.45, 0.8, 0], BRONCE = [0.3, 0.8, 0.03], V = new T.Vector3()
/** Rotación de una tabla puesta a lo largo de z para que siga un tramo */
const sigue = (a, b) => { const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, l = Math.hypot(x, y, z), g = Math.atan2(-x, -z), i = Math.asin(y / l), e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromEuler(new T.Euler(i, g, 0, 'YXZ'))); return { l, rot: [e.x, e.y, e.z], g, nx: Math.cos(g), nz: -Math.sin(g) } }
/** El recorrido corrido o metros hacia un costado: así las curvas no quedan cortadas */
const costado = (P, o) => { const N = P.length - 1, D = []; for (let i = 0; i < N; i++) { const x = P[i + 1].x - P[i].x, z = P[i + 1].z - P[i].z, l = Math.hypot(x, z) || 1; D.push([x / l, z / l]) } const punta = (a, b) => { const d = 2 * (a[0] * b[0] + a[1] * b[1]); return [a[0] * d - b[0], a[1] * d - b[1]] }; return P.map((p, i) => { let [x, z] = i === 0 ? punta(D[0], D[1] || D[0]) : i === N ? punta(D[N - 1], D[N - 2] || D[N - 1]) : [D[i - 1][0] + D[i][0], D[i - 1][1] + D[i][1]]; const l = Math.hypot(x, z) || 1; return new T.Vector3(p.x - z / l * o, p.y, p.z + x / l * o) }) }
/** Riel sobre un recorrido de puntos. como: '' normal, 'cruza' sin durmientes, 'fuera' el camino de un desvío que no está puesto. punta: 1 si termina en el final, -1 si termina al principio, 0 las dos, 2 ninguna */
export function tramoRiel(c, P, y, punta = 2, como = '') {
  const fuera = como === 'fuera', baja = fuera ? 0.02 : 0
  const R = c.R, N = P.length - 1, D = ['#4b3423', '#5a3f29', '#3f2b1c'], lados = [costado(P, -0.2), costado(P, 0.2)]
  for (let i = 0; i < N; i++) { const a = P[i], b = P[i + 1], s = sigue(a, b), m = V.addVectors(a, b).multiplyScalar(0.5); for (const K of lados) { const s = sigue(K[i], K[i + 1]), l = s.l + 0.012; m.addVectors(K[i], K[i + 1]).multiplyScalar(0.5); c.tabla(m.x, m.y + 0.085 - baja, m.z, 0.032, 0.05, l, fuera ? '#4d4039' : '#8b8f95', { rot: s.rot, info: fuera ? [0.8, 0.4, 0] : [0.3, 0.85, 0], torcido: 0.1 }); if (!fuera) c.tabla(m.x, m.y + 0.056, m.z, 0.075, 0.016, l, '#5c5550', { rot: s.rot, info: H, torcido: 0.1 }) }
    const n = como ? 0 : N > 2 ? 1 : 2; for (let q = 0; q < n; q++) { const u = (q + 0.5) / n, e = V.lerpVectors(a, b, u); c.tabla(e.x, e.y + 0.022, e.z, 0.56 + R() * 0.06, 0.055, 0.105, D[(R() * 3) | 0], { rot: [s.rot[0], s.rot[1] + (R() - 0.5) * 0.08, s.rot[2]], torcido: 1.6 }) } }
  // Tope con parachoques en cada punta
  for (const [e, a, b] of [[1, P[N - 1], P[N]], [-1, P[1], P[0]]]) if (punta === e || punta === 0) { const s = sigue(a, b), x = b.x - s.nz * 0, z = b.z; for (const k of [-1, 1]) c.tabla(x + s.nx * k * 0.2, b.y + 0.2, z + s.nz * k * 0.2, 0.08, 0.4, 0.08, '#4b3423'); c.tabla(x, b.y + 0.36, z, 0.56, 0.11, 0.09, '#8a3a26', { rot: [0, s.g, 0] }) }
}
/** Palanca de un desvío, en el lado sin vía. La flecha roja marca hacia dónde se dobla; verde, si se sigue derecho. */
export function palanca(c, p, lado, [a, b]) {
  const D = [[0, -1], [1, 0], [0, 1], [-1, 0]], [dx, dz] = D[lado], x = p.x + dx * 0.36, z = p.z + dz * 0.36, recto = b === (a + 2) % 4, [fx, fz] = D[b], g = Math.atan2(-fx, -fz), col = recto ? '#6fae4e' : '#c0452f', o = { info: [0.5, 0.1, 0.7], torcido: 0.1 }
  c.tabla(x, p.y + 0.05, z, 0.16, 0.1, 0.16, '#3a3634', { info: H }); c.tabla(x, p.y + 0.36, z, 0.035, 0.6, 0.035, '#5c5550', { info: H }); c.tabla(x + fx * 0.02, p.y + 0.68, z + fz * 0.02, 0.05, 0.05, 0.3, col, { ...o, rot: [0, g, 0] })
  for (const s of [-1, 1]) c.tabla(x + fx * 0.13 + fz * s * 0.045, p.y + 0.68, z + fz * 0.13 - fx * s * 0.045, 0.045, 0.05, 0.15, col, { ...o, rot: [0, g + s * 0.75, 0] })
}
export function tramoCinta(c, P, y) {
  const N = P.length - 1, M = ['#6b645e', '#77706a'], lados = [costado(P, -0.25), costado(P, 0.25)]
  for (let i = 0; i < N; i++) { const a = P[i], b = P[i + 1], s = sigue(a, b), m = V.addVectors(a, b).multiplyScalar(0.5); c.tabla(m.x, m.y + 0.252, m.z, 0.47, 0.022, s.l + (N > 2 ? 0.09 : 0.03), '#241c18', { rot: s.rot, torcido: 0.2 }); for (const K of lados) { const q = sigue(K[i], K[i + 1]); m.addVectors(K[i], K[i + 1]).multiplyScalar(0.5); c.tabla(m.x, m.y + 0.27, m.z, 0.04, 0.11, q.l + 0.01, M[i % 2], { rot: q.rot, info: H, torcido: 0.3 }) } }
  for (const q of [0.22, 0.78]) { const e = q * N, i = Math.min(N - 1, e | 0), a = P[i], b = P[i + 1], s = sigue(a, b), p = V.lerpVectors(a, b, e - i); for (const k of [-1, 1]) c.tabla(p.x + s.nx * k * 0.24, p.y + 0.08, p.z + s.nz * k * 0.24, 0.045, 0.32, 0.045, '#3a3634', { info: H, torcido: 0.3 }); c.tabla(p.x, p.y + 0.12, p.z, 0.48, 0.035, 0.035, '#3a3634', { rot: [0, s.g, 0], info: H, torcido: 0.3 }) }
}
export function modeloVagoneta() {
  const c = new Carpintero(610), A = '#6d5a4c', B = '#5c4d44', O = '#38322f'
  for (const s of [-1, 1]) { c.tabla(s * 0.2, 0.2, 0, 0.06, 0.07, 0.76, O, { info: H }); c.tabla(s * 0.265, 0.42, 0, 0.03, 0.34, 0.74, A, { rot: [0, 0, -s * 0.14], info: H, torcido: 0.5 }); c.tabla(0, 0.42, s * 0.375, 0.52, 0.34, 0.03, B, { rot: [s * 0.1, 0, 0], info: H, torcido: 0.5 }); c.tabla(s * 0.29, 0.59, 0, 0.05, 0.035, 0.84, '#7d8086', { info: H }); c.tabla(0, 0.59, s * 0.4, 0.6, 0.035, 0.05, '#7d8086', { info: H })
    for (const z of [-0.24, 0, 0.24]) c.tabla(s * 0.29, 0.42, z, 0.02, 0.3, 0.05, O, { rot: [0, 0, -s * 0.14], info: H }); c.tabla(0, 0.21, s * 0.43, 0.12, 0.08, 0.1, '#8a3a26', { info: [0.6, 0.4, 0] }) }
  c.tabla(0, 0.25, 0, 0.5, 0.04, 0.74, '#3a3230', { info: H })
  for (const x of [-1, 1]) for (const z of [-0.22, 0.22]) { for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; c.tabla(x * 0.2, 0.19 + Math.cos(a) * 0.066, z + Math.sin(a) * 0.066, 0.05, 0.03, 0.082, '#7d8086', { rot: [a, 0, 0], info: H, torcido: 0.2 }) } c.tabla(x * 0.2, 0.19, z, 0.035, 0.1, 0.1, '#3a3634', { rot: [0.4, 0, 0], info: H }); c.tabla(x * 0.235, 0.19, z, 0.03, 0.045, 0.045, '#c9a045', { info: BRONCE }) }
  return c
}
/** Cuerpo del taladro: caballete, motor y tolva. nivel: color */
export function cuerpoTaladro(c, p, r, nivel) {
  const g = -r * Math.PI / 2, co = Math.cos(g), se = Math.sin(g), q = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), g), pon = (x, y, z, w, h, d, col, o = {}) => { const e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromEuler(new T.Euler(...(o.rot || [0, 0, 0]))).premultiply(q)); c.tabla(p.x + x * co + z * se, p.y + y, p.z - x * se + z * co, w, h, d, col, { ...o, rot: [e.x, e.y, e.z] }) }
  const M = ['#8a6a2a', '#8a6a2a', '#3f5a66', '#8a3a26'][nivel] || '#8a6a2a', O = '#38322f'
  for (const s of [-1, 1]) { pon(s * 0.22, 0.26, -0.2, 0.06, 0.6, 0.06, O, { rot: [-0.32, 0, s * 0.2], info: H }); pon(s * 0.22, 0.26, 0.24, 0.06, 0.6, 0.06, O, { rot: [0.3, 0, s * 0.2], info: H }); pon(s * 0.27, 0.03, 0, 0.09, 0.06, 0.74, '#4b3423') }
  pon(0, 0.6, 0.06, 0.36, 0.3, 0.46, M, { info: [0.45, 0.55, 0], canto: 0.03 }); pon(0, 0.6, -0.22, 0.24, 0.24, 0.12, '#5c5550', { info: H }); pon(0, 0.6, -0.31, 0.15, 0.15, 0.1, '#7d8086', { info: H }); for (let i = 0; i < 4; i++) pon(0, 0.6, -0.06 + i * 0.08, 0.385, 0.32, 0.018, O, { info: H })
  for (const s of [-1, 1]) { pon(s * 0.24, 0.86, 0.17, 0.025, 0.18, 0.44, '#6d5a4c', { rot: [0, 0, -s * 0.18], info: H }); pon(0, 0.86, 0.17 + s * 0.22, 0.48, 0.18, 0.025, '#5c4d44', { info: H }) } pon(0, 0.785, 0.17, 0.44, 0.02, 0.42, '#2a2422', { info: H })
  pon(0.21, 0.55, 0.02, 0.05, 0.12, 0.12, '#c9a045', { info: BRONCE }); pon(-0.23, 0.66, 0.16, 0.03, 0.2, 0.03, '#8a3a26', { rot: [0.5, 0, 0] })
}
/** Broca: un cono de escalones con filos en espiral. La base está en el origen y la punta, a 0,42 m hacia -z. */
export function modeloBroca() {
  const c = new Carpintero(640); for (let i = 0; i < 7; i++) { const z = -0.03 - i * 0.056, w = 0.3 * (1 - i / 7.6); c.tabla(0, 0, z, w, w, 0.06, i % 2 ? '#6d7075' : '#8b8f95', { rot: [0, 0, i * 0.5], info: [0.28, 0.85, 0], canto: w * 0.22 }); for (const s of [0, Math.PI]) c.tabla(Math.cos(i * 0.62 + s) * w * 0.62, Math.sin(i * 0.62 + s) * w * 0.62, z, w * 0.42, 0.045, 0.05, '#a9adb3', { rot: [0, 0, i * 0.62 + s], info: [0.22, 0.9, 0], torcido: 0.3 }) } return c
}
/** Foco con jaula de alambre. Sale de la pared hacia +y. */
export function modeloFoco() { const c = new Carpintero(650); c.tabla(0, 0.012, 0, 0.13, 0.03, 0.13, '#4b3423'); c.tabla(0, 0.05, 0, 0.07, 0.06, 0.07, '#2f2c2a', { info: H }); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; c.tabla(Math.cos(a) * 0.066, 0.135, Math.sin(a) * 0.066, 0.008, 0.15, 0.008, '#3a3634', { info: H, torcido: 0 }) } c.tabla(0, 0.212, 0, 0.14, 0.008, 0.02, '#3a3634', { info: H }); c.tabla(0, 0.212, 0, 0.02, 0.008, 0.14, '#3a3634', { info: H }); for (let i = 0; i < 6; i++) { const a = (i + 0.5) / 6 * 6.283; c.tabla(Math.cos(a) * 0.06, 0.14, Math.sin(a) * 0.06, 0.008, 0.01, 0.07, '#3a3634', { rot: [0, -a, 0], info: H, torcido: 0 }) } return c }
/** Caja de corriente, al lado de la boca del elevador */
export function modeloCaja() { const c = new Carpintero(660); c.tabla(0, 0, 0, 0.2, 0.28, 0.09, '#5c5550', { info: H, canto: 0.02 }); c.tabla(0, 0, -0.05, 0.16, 0.24, 0.015, '#6d7075', { info: H }); c.tabla(0.03, 0.02, -0.065, 0.025, 0.09, 0.03, '#c0392b', { rot: [0.3, 0, 0], info: [0.5, 0.2, 0.05] }); c.tabla(-0.045, 0.07, -0.062, 0.025, 0.025, 0.01, '#8fd07a', { info: [0.4, 0, 2.5], torcido: 0 }); c.tabla(0, 0.17, 0, 0.04, 0.08, 0.04, '#2f2c2a', { info: H }); return c }
