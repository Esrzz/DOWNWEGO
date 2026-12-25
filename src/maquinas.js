// Modelos de las máquinas del galpón. Ocupan 1 × 1 m y la salida queda adelante (+z). El nivel les cambia los materiales.
import { Carpintero } from './galpon.js'
const H = [0.5, 0.75, 0], BRONCE = [0.3, 0.8, 0.03], P = '#38271a', T = ['#5a4029', '#4b3522', '#634730']
/** Tono de la fila n, para que ladrillos y tablas no queden iguales */
const de = (L, n) => L[((n % L.length) + L.length) % L.length]

/** Lugar de una ficha adentro de cada máquina: u.k es su turno en la espera; u.n, su lugar en la bandeja */
const bandeja = (n, col, dx, dz, dy, y, z) => [((n % col) - (col - 1) / 2) * dx, y + ((n / (col * 2)) | 0) * dy, z + (((n / col) | 0) % 2) * dz]
export const SITIO = {
  horno: (u) => (u.fin ? bandeja(u.n, 3, 0.29, 0.15, 0.078, 0.43, 0.22) : [0.14 + (u.k % 2) * 0.17, 1.12 + (u.k >> 1) * 0.02, -0.3 + (u.k >> 1) * 0.17]),
  prensa: (u) => (u.fin ? bandeja(u.n, 5, 0.18, 0.16, 0.055, 0.6, 0.22) : u.k ? [-0.36, 0.63, -0.42 + u.k * 0.15] : [0, 0.7, -0.14]),
  pulidora: (u) => (u.fin ? bandeja(u.n, 5, 0.18, 0.15, 0.1, 0.64, 0.24) : u.k ? [-0.4, 0.62, -0.4 + u.k * 0.15] : [0, 0.74, 0.07])
}

export function modeloHorno(nivel = 1) {
  const c = new Carpintero(400 + nivel), L = [['#7a4a33', '#6b3f2b', '#855339'], ['#7d3b2a', '#8f4631', '#6d3325'], ['#56575b', '#626469', '#4a4b4f']][nivel - 1], inf = nivel > 2 ? { info: [0.55, 0.6, 0] } : { info: [0.95, 0, 0] }, op = (o) => ({ ...inf, torcido: 1.2, canto: 0.012, ...o }); let n = 0
  c.tabla(0, 0.05, 0, 0.98, 0.1, 0.98, '#3d3835', op()) // zócalo
  for (let i = 0; i < 6; i++) { const y = 0.17 + i * 0.145, k = i % 2 ? 0.11 : 0; for (const x of [-1, 1]) for (let a = 0; a < 3; a++) c.tabla(x * 0.41, y, -0.4 + a * 0.215 + k * 0.4, 0.13, 0.138, 0.21, de(L, n += 2), op()); for (let a = 0; a < 4; a++) c.tabla(-0.33 + a * 0.22, y, -0.42, 0.212, 0.138, 0.12, de(L, n++), op()); for (let a = 0; a < 4; a++) { const x = -0.345 + a * 0.23; if (y > 0.4 && y < 0.72 && Math.abs(x) < 0.2) continue; c.tabla(x, y, 0.07, 0.222, 0.138, 0.12, de(L, n++), op()) } }
  c.tabla(0, 0.7, 0.08, 0.5, 0.1, 0.15, '#3a3634', { info: H }); c.tabla(0, 0.415, 0.09, 0.44, 0.04, 0.16, '#3a3634', { info: H }); c.tabla(0, 0.55, -0.12, 0.6, 0.4, 0.16, '#0c0807', { info: [1, 0, 0] })
  for (let i = 0; i < 3; i++) c.tabla(0, 0.98 + i * 0.0, -0.36 + i * 0.2, 0.96, 0.07, 0.195, de(L, n++), op()) // losa de arriba
  // Tolva de carga
  for (const s of [-1, 1]) { c.tabla(0.225 + s * 0.2, 1.07, -0.2, 0.03, 0.16, 0.42, '#4a4644', { info: H, rot: [0, 0, -s * 0.12] }); c.tabla(0.225, 1.07, -0.2 + s * 0.2, 0.4, 0.16, 0.03, '#4a4644', { info: H }) }
  // Chimenea
  for (let i = 0; i < 9; i++) { const y = 1.09 + i * 0.155, w = 0.27 - i * 0.006; c.tabla(-0.24, y, -0.24, w, 0.15, w, de(L, n += 1 + (i % 2)), op()) } c.tabla(-0.24, 2.46, -0.24, 0.3, 0.05, 0.3, '#3a3634', { info: H }); c.tabla(-0.24, 1.5, -0.24, 0.29, 0.035, 0.29, '#3a3634', { info: H })
  // Bandeja de salida
  for (const x of [-0.42, 0.42]) c.tabla(x, 0.2, 0.4, 0.1, 0.3, 0.12, de(L, n++), op()); for (let i = 0; i < 2; i++) c.tabla(0, 0.36, 0.215 + i * 0.18, 0.98, 0.05, 0.176, '#4a4644', { info: H }); c.tabla(0, 0.4, 0.488, 0.98, 0.06, 0.025, '#5b5652', { info: H })
  if (nivel > 1) for (const y of [0.3, 0.86]) for (const x of [-1, 1]) c.tabla(x * 0.482, y, -0.16, 0.014, 0.05, 0.6, '#2f2c2a', { info: H })
  if (nivel > 2) { c.tabla(0.42, 0.62, 0.15, 0.09, 0.09, 0.03, '#c9a045', { info: BRONCE }); c.tabla(0.42, 0.62, 0.17, 0.012, 0.06, 0.006, '#201a14', { rot: [0, 0, 0.6] }) }
  return c
}
/** Fuego en la boca del horno, solo mientras funde */
export function modeloBrasa() { const c = new Carpintero(410); c.tabla(0, 0.47, 0.0, 0.4, 0.06, 0.12, '#ff7a1e', { info: [1, 0, 3.4], torcido: 2 }); for (let i = 0; i < 5; i++) c.tabla(-0.15 + i * 0.075, 0.55 + (i % 2) * 0.03, -0.015, 0.05, 0.15 + (i % 2) * 0.07, 0.03, i % 2 ? '#ffc04a' : '#ff8a28', { info: [1, 0, 3], rot: [0, 0, (i - 2) * 0.08], torcido: 2 }); return c }

/** Mesa de trabajo que comparten la prensa y la pulidora: espera a la izquierda, bandeja adelante */
function mesa(c, col, inf) {
  for (const x of [-1, 1]) for (const z of [-1, 1]) c.tabla(x * 0.43, 0.25, z * 0.43, 0.1, 0.5, 0.1, P); for (const s of [-1, 1]) { c.tabla(0, 0.16, s * 0.43, 0.8, 0.07, 0.05, T[1]); c.tabla(s * 0.43, 0.16, 0, 0.05, 0.07, 0.8, T[1]) }
  for (let i = 0; i < 5; i++) c.tabla(0, 0.525, -0.4 + i * 0.2, 0.99, 0.06, 0.194, de(col, i), { info: inf })
  c.tabla(0, 0.566, 0.31, 0.94, 0.014, 0.33, '#3b2520', { info: [1, 0, 0] }); for (const x of [-1, 1]) c.tabla(x * 0.475, 0.59, 0.31, 0.025, 0.06, 0.35, P); c.tabla(0, 0.59, 0.483, 0.97, 0.06, 0.025, P); c.tabla(-0.29, 0.59, -0.19, 0.02, 0.06, 0.5, P)
}
export function modeloPrensa(nivel = 1) {
  const c = new Carpintero(420 + nivel), met = nivel > 1, inf = met ? { info: H } : {}, poste = ['#4b3423', '#4a4644', '#6d7075'][nivel - 1]; mesa(c, met ? ['#4a4644', '#56514e'] : T, met ? H : [0.92, 0, 0])
  for (const s of [-1, 1]) { c.tabla(s * 0.25, 1.0, -0.14, 0.1, 0.92, 0.14, poste, inf); c.tabla(s * 0.25, 0.6, -0.14, 0.15, 0.09, 0.2, '#3a3634', { info: H }) }
  c.tabla(0, 1.42, -0.14, 0.66, 0.16, 0.18, poste, inf); c.tabla(0, 1.42, -0.14, 0.17, 0.2, 0.22, '#3a3634', { info: H }); for (const s of [-1, 1]) c.tabla(s * 0.25, 1.42, -0.042, 0.05, 0.05, 0.02, '#c9a045', { info: BRONCE })
  c.tabla(0, 0.6, -0.14, 0.32, 0.09, 0.3, '#5b5652', { info: [0.4, 0.8, 0] }); c.tabla(0, 0.65, -0.14, 0.25, 0.03, 0.24, '#7d8086', { info: [0.3, 0.8, 0] }) // yunque
  if (nivel === 3) { c.tabla(0.4, 0.75, -0.2, 0.13, 0.42, 0.13, '#8a3a26', { info: [0.45, 0.4, 0] }); c.tabla(0.4, 0.98, -0.2, 0.05, 0.06, 0.05, '#c9a045', { info: BRONCE }); c.tabla(0.33, 1.2, -0.18, 0.035, 0.5, 0.035, '#2f2c2a', { rot: [0, 0, 0.3] }) }
  return c
}
/** Tornillo y plato que bajan */
export function modeloCabezal() { const c = new Carpintero(430); c.tabla(0, -0.03, 0, 0.27, 0.07, 0.26, '#6d7075', { info: [0.35, 0.8, 0] }); c.tabla(0, 0.03, 0, 0.16, 0.06, 0.16, '#4a4644', { info: H }); for (let i = 0; i < 9; i++) c.tabla(0, 0.09 + i * 0.075, 0, 0.085, 0.045, 0.085, i % 2 ? '#8a8d92' : '#6b6e73', { info: [0.35, 0.8, 0], rot: [0, i * 0.4, 0] }); c.tabla(0, 0.4, 0, 0.05, 0.75, 0.05, '#55585c', { info: H }); c.tabla(0, 0.76, 0, 0.62, 0.045, 0.045, '#5a4029'); for (const s of [-1, 1]) c.tabla(s * 0.31, 0.76, 0, 0.07, 0.07, 0.07, '#3a3634', { info: H }); return c }
export function modeloPulidora(nivel = 1) {
  const c = new Carpintero(440 + nivel), met = nivel > 1, poste = ['#4b3423', '#4a4644', '#6d7075'][nivel - 1], inf = met ? { info: H } : {}; mesa(c, met ? ['#4a4644', '#56514e'] : T, met ? H : [0.92, 0, 0])
  for (const s of [-1, 1]) { c.tabla(s * 0.17, 0.68, -0.2, 0.05, 0.27, 0.15, poste, inf); c.tabla(s * 0.17, 0.79, -0.2, 0.075, 0.09, 0.1, '#3a3634', { info: H }) }
  c.tabla(0.29, 0.78, -0.2, 0.2, 0.05, 0.05, '#7d8086', { info: H }); c.tabla(0, 0.6, 0.06, 0.24, 0.07, 0.1, '#5b5652', { info: H }); c.tabla(0, 0.66, 0.07, 0.18, 0.04, 0.09, '#8a6a4a')
  if (nivel === 1) { c.tabla(0.4, 0.78, -0.2, 0.03, 0.26, 0.03, '#3a3634', { info: H }); c.tabla(0.44, 0.9, -0.2, 0.1, 0.035, 0.035, T[2]) } else { c.tabla(0.36, 0.67, -0.32, 0.2, 0.2, 0.26, nivel > 2 ? '#3f5a66' : '#7a4a2c', { info: [0.45, 0.6, 0] }); c.tabla(0.42, 0.75, -0.2, 0.03, 0.14, 0.14, '#201a14') }
  if (nivel === 3) c.tabla(0, 1.03, -0.26, 0.2, 0.06, 0.34, '#6d7075', { info: H, rot: [0.3, 0, 0] })
  c.tabla(0.3, 0.6, 0.02, 0.1, 0.1, 0.1, '#7a5a3a', { torcido: 0.4 }); c.tabla(0.3, 0.652, 0.02, 0.08, 0.01, 0.08, '#3d6f86', { info: [0.1, 0.1, 0.02] }) // tarro con agua
  return c
}
export function modeloRueda() { const c = new Carpintero(450), N = 10; for (let i = 0; i < N; i++) { const a = i / N * 6.283; c.tabla(0, Math.cos(a) * 0.115, Math.sin(a) * 0.115, 0.11, 0.2, 0.078, i % 2 ? '#8b8478' : '#9a9386', { rot: [a, 0, 0], torcido: 0.3, info: [0.85, 0, 0] }) } c.tabla(0, 0, 0, 0.36, 0.05, 0.05, '#3a3634', { info: H }); return c }
