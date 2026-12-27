// Máquinas del galpón: qué modelo usa cada nivel y dónde se ven las fichas. Ocupan 1 × 1 m y la salida queda adelante (+z).
import { hecho } from './modelos.js'

/** Lugar de una ficha adentro de cada máquina: u.k es su turno en la espera; u.n, su lugar en la bandeja */
const bandeja = (n, col, dx, dz, dy, y, z) => [((n % col) - (col - 1) / 2) * dx, y + ((n / (col * 2)) | 0) * dy, z + (((n / col) | 0) % 2) * dz]
export const SITIO = {
  horno: (u) => (u.fin ? bandeja(u.n, 3, 0.29, 0.15, 0.078, 0.43, 0.22) : [0.14 + (u.k % 2) * 0.17, 1.12 + (u.k >> 1) * 0.02, -0.3 + (u.k >> 1) * 0.17]),
  prensa: (u) => (u.fin ? bandeja(u.n, 5, 0.18, 0.16, 0.055, 0.6, 0.22) : u.k ? [-0.36, 0.63, -0.42 + u.k * 0.15] : [0, 0.7, -0.14]),
  pulidora: (u) => (u.fin ? bandeja(u.n, 5, 0.18, 0.15, 0.1, 0.64, 0.24) : u.k ? [-0.4, 0.62, -0.4 + u.k * 0.15] : [0, 0.74, 0.07]),
  compactador: (u) => (u.fin ? bandeja(u.n, 4, 0.2, 0.15, 0.09, 0.48, 0.27) : u.k ? [((u.k - 1) % 3 - 1) * 0.13, 0.96 + (((u.k - 1) / 3) | 0) * 0.07, -0.345] : [0, 0.65, -0.06]) // lo que espera, en la tolva; lo que aplasta, en la cámara
}

/** Dónde va el vidrio de la luz de cada máquina, contado desde el centro de su base: adentro del portalámpara del modelo (`faro` en herramientas/taller/forja.mjs) */
export const LUZ = { horno: [-0.4, 1.044, 0.05], prensa: [0.43, 0.683, 0.07], pulidora: [0.43, 0.683, 0.07], compactador: [0.4, 0.694, 0.14] }
/** El pisón del compactador: su cara de abajo va de `arriba` a `abajo` (mientras trabaja), en z. La pieza a medio aplastar mide lo que queda entre `abajo` y 0,6. */
export const PISON = { arriba: 0.92, abajo: 0.7, z: -0.06 }

/** Alto de cada modelo de almacén. Del 7 en más no cambia. */
export const altoAlmacen = (n) => [0.74, 1.014, 1.288, 1.699, 2.11, 2.2, 2.29][Math.min(7, Math.max(1, n)) - 1]

const nivel = (k) => (n = 1) => hecho(`${k}-${Math.min(3, n)}`) // de ahí en más cambia lo rápido que trabaja, no el modelo
export const modeloHorno = nivel('horno'), modeloPrensa = nivel('prensa'), modeloPulidora = nivel('pulidora'), modeloCompactador = nivel('compactador')
/** Fuego en la boca del horno, solo mientras funde; tornillo y plato que bajan; piedra que gira */
export const modeloBrasa = () => hecho('brasa'), modeloCabezal = () => hecho('cabezal'), modeloRueda = () => hecho('rueda'), modeloPison = () => hecho('pison-compactador')
