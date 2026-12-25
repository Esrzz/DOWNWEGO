// Elevador de carga: una jaula con un cajón que sube solo cuando se llena y baja cuando se vacía.
// Es una pieza del galpón (`obra.js`), pero atraviesa la mina hasta uno de los pisos. El jugador no viaja en él.
import * as T from 'three'
import { PASO } from './fisica.js'
import { MONTA, POZOS, toca } from './datos.js'
import { Carpintero } from './galpon.js'
const HIERRO = [0.5, 0.75, 0], ALTO = 2.3
/** Estados: abajo juntando, subiendo, arriba entregando, bajando */
export const ABAJO = 0, SUBE = 1, ARRIBA = 2, BAJA = 3
/** El cajón y lo que lleva entran algo más chicos que en un almacén, por los postes */
export const ESCALA = 0.86

/** Torre de arriba, forro del pozo y jaula de abajo. f: altura del piso de la mina. */
export function crearJaula(f, semilla) {
  const c = new Carpintero(300 + semilla), R = c.R, O = '#3a291c', M = '#4b3423', b = f + 2.1
  for (const s of [-1, 1]) { c.tabla(s * 0.47, 0.03, 0, 0.09, 0.09, 1.02, O); c.tabla(0, 0.03, s * 0.47, 0.86, 0.09, 0.09, O) } // borde del hueco
  for (const y of [0, f]) { // las dos bocas: postes y barandas
    const h = y ? 2.14 : ALTO; for (const x of [-1, 1]) for (const z of [-1, 1]) c.tabla(x * 0.465, y + h / 2, z * 0.465, 0.065, h, 0.065, M, { torcido: 1.3 })
    for (const k of [0.98, 1.5]) for (const s of [-1, 1]) { c.tabla(s * 0.475, y + k, 0, 0.03, 0.06, 0.88, '#634730'); c.tabla(0, y + k, s * 0.475, 0.88, 0.06, 0.03, '#634730') }
    for (const s of [-1, 1]) c.tabla(s * 0.488, y + 1.24, 0, 0.018, 0.045, 1.0, '#4a3322', { rot: [s * 0.55, 0, 0] })
  }
  for (const s of [-1, 1]) { c.tabla(s * 0.465, ALTO, 0, 0.08, 0.1, 1.0, O); c.tabla(0, ALTO - 0.02, s * 0.465, 0.9, 0.09, 0.08, O) } c.tabla(0, ALTO + 0.02, 0, 0.94, 0.1, 0.12, O)
  c.tabla(0.27, ALTO - 0.17, 0, 0.2, 0.2, 0.24, '#5b5652', { info: [0.45, 0.75, 0] }); c.tabla(0.27, ALTO - 0.17, 0.13, 0.1, 0.1, 0.02, '#c9a045', { info: [0.3, 0.8, 0.03] }) // motor
  c.tabla(0, 1.86, 0.492, 0.44, 0.17, 0.02, '#a08a62'); for (const [x, y, w, h, g] of [[0, 1.86, 0.03, 0.11, 0], [-0.028, 1.895, 0.03, 0.07, -0.8], [0.028, 1.895, 0.03, 0.07, 0.8]]) c.tabla(x, y, 0.505, w, h, 0.006, '#2a1c12', { rot: [0, 0, g] }) // cartel con flecha
  // Forro del pozo, por tramos: así las tablas no quedan estiradas
  for (let y1 = -0.08; y1 > b + 0.05;) { const h = Math.min(2.6, y1 - b), m = y1 - h / 2; for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const q = -0.375 + i * 0.25, k = ['#46311f', '#3b291b', '#513a26'][Math.floor(R() * 3)]; c.tabla(s * 0.51, m, q, 0.03, h - 0.01, 0.242, k); c.tabla(q, m, s * 0.51, 0.242, h - 0.01, 0.03, k) } for (const s of [-1, 1]) { c.tabla(s * 0.49, y1 - 0.06, 0, 0.02, 0.09, 1, '#38271a'); c.tabla(0, y1 - 0.06, s * 0.49, 1, 0.09, 0.02, '#38271a') } y1 -= h }
  for (const s of [-1, 1]) { c.tabla(s * 0.53, b + 0.02, 0, 0.1, 0.14, 1.14, '#3f2b1c'); c.tabla(0, b + 0.02, s * 0.53, 1.0, 0.14, 0.1, '#3f2b1c') } c.tabla(0, f - 0.01, 0, 1.05, 0.05, 1.05, '#33241a')
  return c.malla().geometry
}
export function crearPolea() { const c = new Carpintero(77); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; c.tabla(0, Math.cos(a) * 0.075, Math.sin(a) * 0.075, 0.24, 0.03, 0.08, '#6b6560', { rot: [a, 0, 0], torcido: 0.4, info: HIERRO }) } for (const s of [-1, 1]) for (let i = 0; i < 2; i++) c.tabla(s * 0.13, 0, 0, 0.02, 0.24, 0.24, '#4a4644', { rot: [i * 0.785, 0, 0], info: HIERRO }); return c.malla().geometry }

/** Un paso de 1/60. Devuelve 'sale' o 'llega' cuando pasa algo que se oye. */
export function andar(o) {
  if (o.est === ABAJO) { const va = toca(o, MONTA.cupo, PASO); if (o.L.length && (o.manda || va) && o.L.every((u) => u.v >= 1)) { o.est = SUBE; o.manda = false; return 'sale' } o.manda &&= o.L.length > 0; return '' }
  if (o.est === ARRIBA) { o.vacio = o.L.length ? 0 : (o.vacio || 0) + PASO; if (o.vacio > 1) { o.vacio = 0; o.est = BAJA; return 'sale' } return '' }
  const y1 = o.est === SUBE ? 0 : o.fondo, falta = Math.abs(y1 - o.y); o.vel = Math.min(MONTA.v - o.fondo / 30, (o.vel || 0) + 1.6 * PASO, Math.sqrt(3.2 * falta) + 0.04)
  o.y += Math.sign(y1 - o.y) * Math.min(falta, o.vel * PASO); if (Math.abs(y1 - o.y) > 1e-4) return ''; o.y = y1; o.vel = 0; o.est = o.est === SUBE ? ARRIBA : ABAJO; return 'llega'
}
export const fondoDe = (n) => POZOS[Math.min(n, POZOS.length - 1)].y
/** Lo que se dice al mirarlo, según el estado */
export const COMO = ['Juntando', 'Subiendo', 'Arriba', 'Bajando']
