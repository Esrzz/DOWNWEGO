// Máquinas del galpón: qué modelo usa cada nivel y dónde se ven las fichas. Ocupan 1 × 1 m y la salida queda adelante (+z).
import { hecho } from './modelos.js'
import { Carpintero } from './galpon.js'

/** Lugar de una ficha adentro de cada máquina: u.k es su turno en la espera; u.n, su lugar en la bandeja */
const bandeja = (n, col, dx, dz, dy, y, z) => [((n % col) - (col - 1) / 2) * dx, y + ((n / (col * 2)) | 0) * dy, z + (((n / col) | 0) % 2) * dz]
export const SITIO = {
  empaquetadora: (u) => (u.fin ? [((u.n % 3) - 1) * 0.29, 0.59 + Math.min(4, (u.n / 3) | 0) * 0.2, 0.32] : u.k ? [((u.k - 1) % 3 - 1) * 0.14, 1.19, -0.3] : [0, 0.62, -0.17]), // lo que espera, en la tolva; lo que está entrando, en el cajón abierto
  horno: (u) => (u.fin ? bandeja(u.n, 3, 0.29, 0.15, 0.078, 0.43, 0.22) : [0.14 + (u.k % 2) * 0.17, 1.12 + (u.k >> 1) * 0.02, -0.3 + (u.k >> 1) * 0.17]),
  prensa: (u) => (u.fin ? bandeja(u.n, 5, 0.18, 0.16, 0.055, 0.6, 0.22) : u.k ? [-0.36, 0.63, -0.42 + u.k * 0.15] : [0, 0.7, -0.14]),
  pulidora: (u) => (u.fin ? bandeja(u.n, 5, 0.18, 0.15, 0.1, 0.64, 0.24) : u.k ? [-0.4, 0.62, -0.4 + u.k * 0.15] : [0, 0.74, 0.07]),
  compactador: (u) => (u.fin ? bandeja(u.n, 4, 0.2, 0.15, 0.09, 0.48, 0.27) : u.k ? [((u.k - 1) % 3 - 1) * 0.13, 0.96 + (((u.k - 1) / 3) | 0) * 0.07, -0.345] : [0, 0.65, -0.06]) // lo que espera, en la tolva; lo que aplasta, en la cámara
}

/** Dónde va el vidrio de la luz de cada máquina, contado desde el centro de su base: adentro del portalámpara del modelo (`faro` en herramientas/taller/forja.mjs) */
export const LUZ = { horno: [-0.4, 1.044, 0.05], prensa: [0.43, 0.683, 0.07], pulidora: [0.43, 0.683, 0.07], compactador: [0.4, 0.694, 0.14], empaquetadora: [0.4, 1.12, 0.02] }
/** El sello de la empaquetadora: baja sobre el cajón con cada mineral que entra */
export const SELLO = { arriba: 0.93, abajo: 0.76, z: -0.17 }
/** El pisón del compactador: su cara de abajo va de `arriba` a `abajo` (mientras trabaja), en z. La pieza a medio aplastar mide lo que queda entre `abajo` y 0,6. */
export const PISON = { arriba: 0.92, abajo: 0.7, z: -0.06 }

/** Alto de cada modelo de almacén. Del 7 en más no cambia. */
export const altoAlmacen = (n) => [0.74, 1.014, 1.288, 1.699, 2.11, 2.2, 2.29][Math.min(7, Math.max(1, n)) - 1]

const nivel = (k) => (n = 1) => hecho(`${k}-${Math.min(3, n)}`) // de ahí en más cambia lo rápido que trabaja, no el modelo
export const modeloHorno = nivel('horno'), modeloPrensa = nivel('prensa'), modeloPulidora = nivel('pulidora'), modeloCompactador = nivel('compactador')
/** Fuego en la boca del horno, solo mientras funde; tornillo y plato que bajan; piedra que gira */
export const modeloBrasa = () => hecho('brasa'), modeloCabezal = () => hecho('cabezal'), modeloRueda = () => hecho('rueda'), modeloPison = () => hecho('pison-compactador')

const HIERRO = { torcido: 0, info: [0.45, 0.7, 0] }, PINTADO = { torcido: 0, info: [0.55, 0.25, 0] }, MADERA = { torcido: 0.6 }
/** Mesa de madera, dos columnas con la tolva arriba y el cajón que se está llenando abajo del sello. Adelante salen los paquetes. */
export function modeloEmpaquetadora(n = 1) {
  const c = new Carpintero(61), col = ['#284a63', '#2a5647', '#6b2c25'][Math.min(3, n) - 1], borde = n > 2 ? '#9a7428' : '#565c63'
  for (const x of [-0.42, 0.42]) for (const z of [-0.42, 0.42]) c.tabla(x, 0.2, z, 0.09, 0.4, 0.09, '#5a3f28', MADERA)
  for (let i = 0; i < 5; i++) c.tabla(-0.39 + i * 0.195, 0.43, 0, 0.185, 0.05, 0.98, '#8a6238', MADERA)
  for (const z of [-0.47, 0.47]) c.tabla(0, 0.36, z, 0.92, 0.09, 0.04, '#6b4a2c', MADERA)
  for (let i = 0; i < 6; i++) c.tabla(0, 0.468, 0.1 + i * 0.075, 0.86, 0.03, 0.035, '#5f656b', HIERRO) // rodillos de la salida
  for (const s of [-1, 1]) { c.tabla(s * 0.4, 0.76, -0.17, 0.1, 0.62, 0.3, col, PINTADO); c.tabla(s * 0.4, 0.5, -0.17, 0.13, 0.05, 0.34, borde, HIERRO); c.tabla(s * 0.455, 0.8, -0.17, 0.02, 0.34, 0.16, borde, HIERRO) }
  c.tabla(0, 1.06, -0.17, 0.94, 0.07, 0.34, col, PINTADO); c.tabla(0, 1.055, 0.008, 0.6, 0.045, 0.02, borde, HIERRO)
  for (const [x, z, w, d] of [[0, -0.45, 0.62, 0.03], [0, -0.15, 0.62, 0.03], [-0.3, -0.3, 0.03, 0.3], [0.3, -0.3, 0.03, 0.3]]) c.tabla(x, 1.18, z, w, 0.17, d, '#3f444a', HIERRO) // tolva
  for (const [x, z, w, d] of [[0, -0.285, 0.26, 0.02], [0, -0.055, 0.26, 0.02], [-0.12, -0.17, 0.02, 0.22], [0.12, -0.17, 0.02, 0.22]]) c.tabla(x, 0.54, z, w, 0.17, d, '#a8743e', MADERA) // el cajón abierto
  c.tabla(0.4, 1.105, 0.02, 0.07, 0.025, 0.07, '#33363a', HIERRO)
  if (n > 1) { c.tabla(-0.42, 1.0, 0.02, 0.09, 0.16, 0.07, '#33363a', HIERRO); c.tabla(-0.42, 1.03, 0.06, 0.05, 0.05, 0.02, '#e8d9a8', { torcido: 0, info: [0.3, 0.1, 0.1] }) }
  if (n > 2) for (const s of [-1, 1]) c.tabla(s * 0.4, 0.98, -0.17, 0.115, 0.03, 0.32, borde, HIERRO)
  return c
}
export const modeloSello = () => { const c = new Carpintero(62); c.tabla(0, 0, 0, 0.24, 0.035, 0.21, '#c9a24a', HIERRO); c.tabla(0, 0.15, 0, 0.07, 0.28, 0.07, '#aab0b6', HIERRO); return c }
/** Entrega de paquetes: un lugar pintado en el piso, de 1,5 × 1,5 m, con el borde rayado y una flecha para adentro */
export function modeloEntrega() {
  const c = new Carpintero(63), F = { torcido: 0, info: [0.8, 0.05, 0], canto: 0.002 }, pon = (x, z, w, d, col, y = 0.006, rot) => c.tabla(x, y, z, w, 0.012, d, col, { ...F, rot })
  pon(0, 0, 1.44, 1.44, '#3d5a46', 0.004)
  for (let i = 0; i < 12; i++) { const p = -0.66 + i * 0.12, col = i % 2 ? '#1f1d1a' : '#e8b42c'; for (const s of [-1, 1]) { pon(p, s * 0.705, 0.12, 0.09, col, 0.008); if (i > 0 && i < 11) pon(s * 0.705, p, 0.09, 0.12, col, 0.008) } }
  for (const i of [-1, 0, 1]) for (const k of [-1, 0, 1]) for (const [x, z, w, d] of [[-0.14, -0.14, 0.09, 0.018], [0.14, -0.14, 0.09, 0.018], [-0.14, 0.14, 0.09, 0.018], [0.14, 0.14, 0.09, 0.018], [-0.176, -0.104, 0.018, 0.09], [0.176, -0.104, 0.018, 0.09], [-0.176, 0.104, 0.018, 0.09], [0.176, 0.104, 0.018, 0.09]]) pon(i * 0.42 + x, k * 0.42 + z, w, d, '#f0e6cf', 0.008) // las esquinas de cada lugar
  return c
}
