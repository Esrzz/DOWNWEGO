// La banda de las cintas: placas que cubren todo el largo, así se ve una goma continua que corre con el mineral. Si lo que lleva está parado, la banda también para.
import { Carpintero } from './galpon.js'
/** Una placa: la goma y un nervio finito. ancho; paso: de placa a placa (m); y: cuánto más alto que el centro */
export const placa = (ancho, paso) => { const c = new Carpintero(9); c.tabla(0, 0, 0, ancho, 0.014, paso + 0.002, '#3a322c', { torcido: 0, info: [0.86, 0, 0] }); c.tabla(0, 0.009, 0, ancho - 0.05, 0.007, 0.018, '#4b4139', { torcido: 0, info: [0.7, 0, 0] }); return c.malla().geometry }
/** Cuánto se atrasó la banda de una cinta respecto de las demás (en tramos, de 0 a 1). paso: lo que corren en este cuadro; N: placas por tramo. Al volver a andar se pone de nuevo a la par, así entre tramo y tramo no quedan saltos. */
export function atraso(o, paso, N) {
  const L = o.L; let anda = !L.length; for (let i = 0; !anda && i < L.length; i++) anda = L[i].mov || L[i].v < 1; const k = o.bv = (o.bv ?? 1) + ((anda ? 1 : 0) - (o.bv ?? 1)) * 0.18
  let a = (o.ba || 0) + paso * (1 - k); if (k > 0.9 && a) { a %= 1 / N; const m = Math.min(a, paso * 0.35); a = a > 0.5 / N ? a + Math.min(1 / N - a, paso * 0.35) : a - m; if (a >= 1 / N - 1e-6) a = 0 } return (o.ba = a % 1)
}
/** En las puntas de una línea la placa baja y se mete abajo del armazón, en vez de aparecer de golpe. s: lugar en el tramo; ini, fin: si ahí empieza o termina */
export const hunde = (s, ini, fin) => (ini && s < 0.16 ? (0.16 - s) ** 2 * 1.6 : 0) + (fin && s > 0.84 ? (s - 0.84) ** 2 * 1.6 : 0)
