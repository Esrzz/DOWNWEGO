// Zonas de la mina: cómo se ve la tierra en cada lugar. Cambian con la profundidad y, cerca de la superficie, hacia los costados.
import { ruido, lim, mix, suave } from './ruido.js'
import { POZOS, MUNDO, SUELO } from './datos.js'
// capas: colores de los estratos. raro: [desde qué azar de la cara, r, g, b, rugosidad, metal, brillo propio]
export const ZONAS = {
  tierra: { nombre: 'Tierra', polvo: '#6b452a', suelo: 'tierra', capas: [[0.135, 0.088, 0.056], [0.108, 0.069, 0.047], [0.16, 0.112, 0.076], [0.088, 0.062, 0.049], [0.125, 0.077, 0.047], [0.082, 0.064, 0.056]] },
  piedra: { nombre: 'Piedra', polvo: '#6b635b', suelo: 'piedra', capas: [[0.1, 0.103, 0.104], [0.078, 0.082, 0.086], [0.122, 0.123, 0.12], [0.066, 0.07, 0.076], [0.094, 0.092, 0.09], [0.077, 0.083, 0.088]] },
  pizarra: { nombre: 'Pizarra', polvo: '#3d373b', suelo: 'piedra', capas: [[0.078, 0.07, 0.074], [0.06, 0.056, 0.064], [0.092, 0.078, 0.078], [0.052, 0.052, 0.062], [0.082, 0.066, 0.068], [0.064, 0.063, 0.072]] },
  arcilla: { nombre: 'Roca roja', polvo: '#8a4128', suelo: 'piedra', capas: [[0.25, 0.082, 0.042], [0.19, 0.06, 0.036], [0.3, 0.115, 0.06], [0.155, 0.055, 0.04], [0.23, 0.07, 0.035], [0.27, 0.13, 0.08]] },
  arenisca: { nombre: 'Arenisca', polvo: '#a08455', suelo: 'piedra', capas: [[0.3, 0.215, 0.115], [0.25, 0.17, 0.085], [0.37, 0.28, 0.165], [0.21, 0.145, 0.082], [0.33, 0.225, 0.11], [0.27, 0.205, 0.13]] },
  raices: { nombre: 'Roca con musgo', polvo: '#4a4a26', suelo: 'piedra', capas: [[0.085, 0.082, 0.04], [0.062, 0.066, 0.034], [0.105, 0.095, 0.05], [0.055, 0.052, 0.032], [0.075, 0.085, 0.038], [0.068, 0.056, 0.036]], raro: [0.86, 0.07, 0.17, 0.035, 0.95, 0, 0] },
  cristal: { nombre: 'Cristal azul', polvo: '#3f5266', suelo: 'piedra', capas: [[0.042, 0.07, 0.098], [0.034, 0.055, 0.082], [0.056, 0.088, 0.115], [0.03, 0.046, 0.075], [0.048, 0.066, 0.1], [0.04, 0.074, 0.09]], raro: [0.93, 0.16, 0.42, 0.56, 0.1, 0.1, 0.05] },
  sal: { nombre: 'Salina', polvo: '#a7a196', suelo: 'piedra', capas: [[0.36, 0.34, 0.31], [0.29, 0.275, 0.26], [0.44, 0.42, 0.385], [0.24, 0.225, 0.22], [0.38, 0.335, 0.3], [0.32, 0.315, 0.31]], raro: [0.93, 0.62, 0.6, 0.57, 0.22, 0, 0.02] },
  geoda: { nombre: 'Geoda', polvo: '#4c3a5c', suelo: 'piedra', capas: [[0.082, 0.052, 0.104], [0.062, 0.042, 0.084], [0.108, 0.066, 0.13], [0.05, 0.036, 0.072], [0.092, 0.05, 0.098], [0.07, 0.054, 0.1]], raro: [0.92, 0.36, 0.15, 0.55, 0.12, 0.1, 0.05] },
  brasa: { nombre: 'Roca de fuego', polvo: '#5a2a1e', suelo: 'piedra', capas: [[0.06, 0.034, 0.032], [0.044, 0.026, 0.028], [0.082, 0.04, 0.034], [0.036, 0.024, 0.028], [0.068, 0.032, 0.028], [0.05, 0.034, 0.036]], raro: [0.945, 0.95, 0.26, 0.05, 0.6, 0, 0.55] }
}
/** La tierra es solo lo del principio: hasta unos 5 m de hondo y a unos 9 m del elevador. Lo demás es piedra, que la pala no saca. */
const HONDO = 5.6, LEJOS = 9, X0 = 1.6, Z0 = -4.5
/** Cuánto bajó el piso en un lugar, por las rampas: en el túnel, solo hacia adelante. Todo lo que queda debajo del galpón está a nivel: ahí van los elevadores de carga. */
export const bajada = (x, z) => { if (MUNDO.v < 5) return 0; const d = MUNDO.v > 5 ? -4.3 - z : Math.hypot(Math.max(0, x - 1.6, -17 - x), Math.max(0, -4.3 - z, z - 14)); const cada = MUNDO.v > 6 ? SUELO.seguido : SUELO.cada; let b = 0; for (let k = cada; k < d; k += cada) b += SUELO.baja * suave(0, SUELO.largo, d - k); return b }
/** Qué zona es un punto. s: azar chico (m) para que el cambio no sea una línea */
export function zonaEn(x, y, z, s = 0) {
  const n = ruido(x * 0.13, y * 0.13, z * 0.13), w = n * 2.2 + s, h = -y + w
  if (MUNDO.v > 4) { let i = 0; const Y = y - n * 0.5 - s + (MUNDO.v > 5 ? bajada(x, z) : 0) /* en el fondo del túnel el piso ya bajó más de 2 m */; while (i < POZOS.length - 1 && Y < POZOS[i].y - 1.7) i++; let q = POZOS[i].zona; for (const [t, d] of POZOS[i].tramos || []) if (z + w * 1.6 < d) q = t; return q === 'tierra' && Math.hypot(x - X0, z - Z0) > LEJOS + w ? 'piedra' : q }
  // La mina de las partidas viejas: zonas a los costados y en lo hondo
  if (h > 57.5) return 'brasa'; if (h > 39) return 'cristal'
  if (x < -20.8 + w) return 'arcilla'; if (x > 20.8 + w) return 'arenisca'; if (z < -31.4 + w) return 'raices'; if (h > 16.5) return 'pizarra'; return h > HONDO || Math.hypot(x - X0, z - Z0) > LEJOS + w ? 'piedra' : 'tierra'
}
export const esPiedra = (x, y, z) => zonaEn(x, y, z) !== 'tierra'
const T = ZONAS.tierra.capas, G = ZONAS.piedra.capas, P = ZONAS.pizarra.capas, S = [0, 0, 0, 0.95, 0, 0]
/** Color, rugosidad, metal y brillo de una cara de tierra. h: azar de la cara */
export function pintaTierra(x, y, z, h) {
  const e = (y + ruido(x * 0.35, 3, z * 0.35) * 0.9) * 1.25, q = Math.floor(e), a = ((q % 6) + 6) % 6, k = (0.82 + h * 0.36) * (h > 0.965 ? 1.5 : 1), zo = zonaEn(x, y, z, (h - 0.5) * 0.7), d = ZONAS[zo]
  S[3] = 0.95; S[4] = S[5] = 0; if (d.raro && ((h * 7.77) % 1) > d.raro[0]) { const j = 0.75 + h * 0.5; for (let i = 0; i < 3; i++) S[i] = d.raro[i + 1] * j; S[3] = d.raro[4]; S[4] = d.raro[5]; S[5] = d.raro[6]; return S }
  if (zo !== 'tierra' && zo !== 'piedra' && zo !== 'pizarra') { const c = d.capas[a]; for (let i = 0; i < 3; i++) S[i] = c[i] * k; return S }
  if (zo === 'tierra') { const s2 = T[(a + 1) % 6], u = lim((e - q) * 3 - 2); for (let i = 0; i < 3; i++) S[i] = mix(T[a][i], s2[i], u) * k; return S }
  const p = MUNDO.v > 10 ? (zo === 'pizarra' ? 1 : 0) : lim((-y - 14.5) / 4 + ruido(x * 0.3, y * 0.3, z * 0.3) * 0.25); for (let i = 0; i < 3; i++) S[i] = mix(G[a][i], P[a][i], p) * k * (0.9 + 0.2 * ((h * 13.1) % 1)); return S
}
