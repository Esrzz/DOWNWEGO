// Elevador de carga: una jaula con un cajón que sube solo cuando se llena y baja cuando se vacía.
// Es una pieza del galpón (`obra.js`), pero atraviesa la mina hasta uno de los pisos. El jugador no viaja en él.
import { PASO } from './fisica.js'
import { MONTA, POZOS, toca } from './datos.js'
import { apilar, geometria } from './modelos.js'
/** Estados: abajo juntando, subiendo, arriba entregando, bajando */
export const ABAJO = 0, SUBE = 1, ARRIBA = 2, BAJA = 3
/** El cajón y lo que lleva entran algo más chicos que en un almacén, por los postes */
export const ESCALA = 0.86

/** Torre de arriba, forro del pozo y jaula de abajo, en una sola malla. f: altura del piso de la mina. */
export function crearJaula(f) {
  const L = [['montacargas-arriba', 0], ['montacargas-abajo', f]], y0 = -0.08, alto = y0 - f - 2.1, n = Math.ceil(alto / 2.3 - 0.02); for (let i = 0; i < n; i++) L.push(['montacargas-forro', y0 - alto / n * i, alto / n / 2]); return apilar(L)
}
export const crearPolea = () => geometria('montacargas-polea')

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
