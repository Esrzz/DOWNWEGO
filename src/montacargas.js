// Elevador de carga: una jaula con un cajón que sube solo cuando se llena y baja cuando se vacía. Para en todos los pisos que tenga el elevador del jugador.
// Es una pieza del galpón (`obra.js`), pero atraviesa la mina hasta el último piso. Va adonde lo llaman (`llama`) o donde hay carga esperándolo (`pide`: piso → último pedido); si falta lugar en el cajón, sigue juntando en otro piso. El jugador no viaja en él.
import { PASO } from './fisica.js'
import { POZOS, toca } from './datos.js'
import { apilar, geometria } from './modelos.js'
/** Estados: abajo juntando, subiendo, arriba entregando, bajando */
export const ABAJO = 0, SUBE = 1, ARRIBA = 2, BAJA = 3
/** El cajón y lo que lleva entran algo más chicos que en un almacén, por los postes */
export const ESCALA = 0.86

/** Torre de arriba, forro del pozo y una jaula en cada piso, en una sola malla. P: alturas de los pisos, de arriba abajo. techo: hasta dónde sube en el galpón. En los del medio la jaula no tiene tapa abajo, para que pase el cajón. */
export function crearJaula(P, techo = 0) {
  if (techo) P = [0, ...P]; const L = [['montacargas-arriba', techo]]; let y0 = techo - 0.08; P.forEach((f, k) => { const alto = y0 - f - 2.1, n = Math.max(0, Math.ceil(alto / 2.3 - 0.02)); for (let i = 0; i < n; i++) L.push(['montacargas-forro', y0 - alto / n * i, alto / n / 2]); L.push(['montacargas-abajo', f, 1, k < P.length - 1 ? 0.03 : undefined]); y0 = f }); return apilar(L)
}
export const crearPolea = () => geometria('montacargas-polea')

/** Cuánto espera sin que le carguen nada antes de ir a otro piso, y cuánto si lo llamó el jugador (s) */
const QUIETO = 3, LLAMADO = 30
export const alturas = (n) => POZOS.slice(0, n + 1).map((p) => p.y)
/** El piso que sigue, en orden, con carga esperando. -1 si no hay. */
const sigue = (o, n) => { for (let d = 1; d <= o.P.length; d++) { const k = (o.piso + d) % o.P.length; if (n - (o.pide.get(k) ?? -999) < 90) return k } return -1 }
const ir = (o, k) => { o.piso = k; o.para = o.P[k]; o.desde = o.y; o.est = BAJA; o.quieto = 0; o.espera = o.llama === k ? LLAMADO : 0; if (o.llama === k) o.llama = null; return 'sale' }
/** Un paso de 1/60. c: su cupo y su velocidad, con las mejoras (`cargaDe`). Devuelve 'sale' o 'llega' cuando pasa algo que se oye. */
export function andar(o, n, c) {
  if (o.est === ABAJO) { const va = toca(o, c.cupo, PASO); if (o.L.length && (o.manda || va) && o.L.every((u) => u.v >= 1)) { o.est = SUBE; o.manda = false; o.espera = 0; o.desde = o.para; return 'sale' } o.manda &&= o.L.length > 0
    if (o.L.length !== o.habia) { o.habia = o.L.length; o.quieto = 0 } o.quieto = (o.quieto || 0) + PASO; if (o.llama === o.piso) { o.llama = null; o.espera = LLAMADO } if (o.manda || o.L.some((u) => u.v < 1)) return ''
    if (o.llama != null) return ir(o, o.llama); if (o.quieto < Math.max(QUIETO, o.espera || 0)) return ''; const k = sigue(o, n); return k >= 0 && k !== o.piso ? ir(o, k) : '' }
  if (o.est === ARRIBA) { o.vacio = o.L.length ? 0 : (o.vacio || 0) + PASO; if (o.vacio > 1) { o.vacio = 0; const k = o.llama ?? sigue(o, n); return ir(o, k < 0 ? o.piso : k) } return '' }
  if (o.est === BAJA && o.llama != null && o.llama !== o.piso) { o.vel = 0; ir(o, o.llama) } // lo llaman mientras viaja
  const y1 = o.est === SUBE ? o.techo : o.para, falta = Math.abs(y1 - o.y); o.vel = Math.min(c.v - Math.min(o.desde ?? 0, o.para, 0) / 30, (o.vel || 0) + 1.6 * PASO, Math.sqrt(3.2 * falta) + 0.04)
  o.rumbo = Math.sign(y1 - o.y); o.y += o.rumbo * Math.min(falta, o.vel * PASO); if (Math.abs(y1 - o.y) > 1e-4) return ''; o.y = y1; o.vel = 0; o.est = o.est === SUBE ? ARRIBA : ABAJO; return 'llega'
}
/** Lo que se dice al mirarlo, según el estado */
export const COMO = ['Juntando', 'Subiendo', 'Arriba', 'Yendo']
