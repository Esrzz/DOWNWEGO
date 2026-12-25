// La oficina del jefe: un cuarto detrás de la pared del elevador, con el escritorio donde se guardan copias y se ven logros y cuentas.
import * as T from 'three'
import { OFICINA as O } from './datos.js'
const H = [0.5, 0.75, 0], B = [0.3, 0.8, 0.03]
export const ESTANTE = { x: O.x1 - 0.17, y: [1.22, 1.58, 1.94], z: [0.95, 3.15], por: 7 }

/** Agrega el cuarto al Carpintero del galpón y sus choques. xp: la pared del galpón. Devuelve adónde mirar para usar el escritorio. */
export function oficina(c, f, xp) {
  const { x0, x1, z0, z1, alto, puerta: [p, q] } = O, R = c.R, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, W = x1 - x0, D = z1 - z0, V = ['#5d4630', '#664e36', '#54402b'], de = (L) => L[Math.floor(R() * L.length)]
  for (let z = z0; z < z1 - 0.01;) { const d = Math.min(0.15 + R() * 0.05, z1 - z); c.tabla((xp + x1) / 2, -0.035, z + d / 2, x1 - xp, 0.07, d - 0.006, de(['#6b4a30', '#5f412a', '#74523a']), { info: [0.6, 0, 0] }); z += d }
  // Zócalo de madera y arriba pared clara
  const lado = (eje, fijo, a, b, s, corta) => { for (let u = a; u < b - 0.01;) { const w = Math.min(0.17 + R() * 0.05, b - u), m = u + w / 2; if (!corta || m < p || m > q) eje === 'z' ? c.tabla(fijo, 0.5, m, 0.03, 1, w - 0.005, de(V)) : c.tabla(m, 0.5, fijo, w - 0.005, 1, 0.03, de(V)); u += w }
    const alta = (y, h, A, E) => (eje === 'z' ? c.tabla(fijo + s * 0.012, y, (A + E) / 2, 0.03, h, E - A, '#8b7c60', { info: [0.97, 0, 0] }) : c.tabla((A + E) / 2, y, fijo + s * 0.012, E - A, h, 0.03, '#8b7c60', { info: [0.97, 0, 0] })), riel = (A, E) => (eje === 'z' ? c.tabla(fijo - s * 0.02, 1.02, (A + E) / 2, 0.05, 0.07, E - A, '#3f2b1c') : c.tabla((A + E) / 2, 1.02, fijo - s * 0.02, E - A, 0.07, 0.05, '#3f2b1c'))
    if (corta) { alta(1.7, 1.36, a, p); alta(1.7, 1.36, q, b); alta(2.2, 0.34, p, q); riel(a, p); riel(q, b) } else { alta(1.7, 1.36, a, b); riel(a, b) } }
  lado('z', x0, z0, z1, -1, true); lado('z', x1, z0, z1, 1); lado('x', z0, x0, x1, -1); lado('x', z1, x0, x1, 1)
  for (const z of [p - 0.05, q + 0.05]) c.tabla(xp + 0.07, 1.03, z, 0.26, 2.1, 0.09, '#38271a'); c.tabla(xp + 0.07, 2.09, (p + q) / 2, 0.26, 0.1, q - p + 0.2, '#38271a'); c.tabla(xp - 0.075, 2.09, (p + q) / 2, 0.02, 0.13, 0.62, '#a08a62'); c.tabla(xp - 0.09, 2.09, (p + q) / 2, 0.006, 0.03, 0.42, '#2a1c12')
  for (let x = x0; x < x1 - 0.01;) { const w = Math.min(0.24, x1 - x); c.tabla(x + w / 2, alto + 0.02, cz, w - 0.006, 0.04, D, de(['#3d2c1e', '#33251a', '#453323'])); x += w } for (const z of [z0 + 0.7, z1 - 0.7]) c.tabla(cx, alto - 0.05, z, W, 0.1, 0.1, '#38271a')
  c.tabla(cx, alto + 0.12, cz, W + 0.3, 0.05, D + 0.3, '#15100c')
  // Alfombra y escritorio
  c.tabla(4.55, 0.006, 2.02, 1.5, 0.012, 1.9, '#5a2320', { info: [1, 0, 0], torcido: 0.3 }); c.tabla(4.55, 0.01, 2.02, 1.3, 0.012, 1.7, '#7c3329', { info: [1, 0, 0], torcido: 0.3 })
  const ex = 4.95, ez = 2.02; for (let i = 0; i < 4; i++) c.tabla(ex - 0.27 + i * 0.18, 0.77, ez, 0.176, 0.05, 1.5, de(['#5b3320', '#633923', '#522d1c']), { info: [0.4, 0, 0] })
  for (const s of [-1, 1]) { c.tabla(ex, 0.39, ez + s * 0.55, 0.62, 0.72, 0.34, '#4a2918', { info: [0.5, 0, 0] }); for (let i = 0; i < 3; i++) { c.tabla(ex + 0.315, 0.17 + i * 0.22, ez + s * 0.55, 0.02, 0.19, 0.29, '#5b3320', { info: [0.45, 0, 0] }); c.tabla(ex + 0.335, 0.17 + i * 0.22, ez + s * 0.55, 0.02, 0.025, 0.09, '#c9a045', { info: B }) } } c.tabla(ex - 0.29, 0.42, ez, 0.03, 0.66, 0.8, '#53301e', { info: [0.5, 0, 0] })
  c.tabla(ex - 0.02, 0.805, ez, 0.4, 0.016, 0.56, '#33231a', { info: [0.8, 0, 0] }); c.tabla(ex, 0.825, ez - 0.13, 0.27, 0.024, 0.22, '#d8c9a4', { info: [0.95, 0, 0], rot: [0, 0, 0.03] }); c.tabla(ex, 0.825, ez + 0.1, 0.27, 0.024, 0.22, '#e0d2ae', { info: [0.95, 0, 0], rot: [0, 0, 0.03] }); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) c.tabla(ex - 0.09 + i * 0.045, 0.84, ez - 0.015 + s * 0.115, 0.007, 0.004, 0.15, '#57462f') // libro de cuentas
  c.tabla(ex - 0.12, 0.83, ez + 0.5, 0.09, 0.07, 0.09, '#1a2430', { info: [0.2, 0.1, 0] }); c.tabla(ex - 0.12, 0.93, ez + 0.51, 0.012, 0.19, 0.03, '#d9d2c0', { rot: [0.35, 0, 0.2] }) // tintero y pluma
  for (let i = 0; i < 3; i++) for (let k = 0; k < 4 - i; k++) c.tabla(ex + 0.12 - i * 0.07, 0.807 + k * 0.014, ez - 0.5 - (i % 2) * 0.05, 0.05, 0.013, 0.05, '#d8a93e', { info: [0.25, 0.85, 0.05], torcido: 0.2, rot: [0, k * 0.5, 0] })
  c.tabla(ex - 0.05, 0.83, ez - 0.62, 0.12, 0.05, 0.12, '#8a6a2c', { info: B }); c.tabla(ex - 0.05, 0.93, ez - 0.62, 0.028, 0.18, 0.028, '#c9a045', { info: B }); c.tabla(ex - 0.05, 1.04, ez - 0.62, 0.14, 0.09, 0.26, '#2f6a4a', { info: [0.25, 0.1, 0.5] }) // lámpara de escritorio
  // Silla
  const sx = 5.52; c.tabla(sx, 0.46, ez, 0.46, 0.07, 0.48, '#5a2320', { info: [0.6, 0, 0] }); c.tabla(sx + 0.22, 0.83, ez, 0.06, 0.64, 0.46, '#5a2320', { info: [0.6, 0, 0], rot: [0, 0, -0.1] }); for (const a of [-1, 1]) { for (const b of [-1, 1]) c.tabla(sx + a * 0.18, 0.21, ez + b * 0.19, 0.05, 0.43, 0.05, '#3a2114'); c.tabla(sx, 0.66, ez + a * 0.24, 0.4, 0.04, 0.05, '#3a2114') }
  // Estantes de los trofeos
  for (const y of ESTANTE.y) { c.tabla(x1 - 0.17, y - 0.025, (ESTANTE.z[0] + ESTANTE.z[1]) / 2, 0.27, 0.04, 2.5, '#4a2918', { info: [0.5, 0, 0] }); for (const z of [0.9, 2.02, 3.14]) c.tabla(x1 - 0.1, y - 0.09, z, 0.12, 0.1, 0.03, '#38271a') }
  // Caja fuerte, plano de la mina y perchero
  c.tabla(5.68, 0.36, 3.2, 0.6, 0.7, 0.5, '#3b4245', { info: [0.4, 0.75, 0], canto: 0.03 }); c.tabla(5.36, 0.37, 3.2, 0.03, 0.58, 0.4, '#4b5357', { info: [0.35, 0.75, 0] }); c.tabla(5.335, 0.42, 3.17, 0.03, 0.12, 0.12, '#c9a045', { info: B, rot: [0.78, 0, 0] }); c.tabla(5.335, 0.3, 3.3, 0.04, 0.12, 0.025, '#c9a045', { info: B })
  c.tabla(4.3, 1.62, z0 + 0.04, 1.15, 0.8, 0.02, '#cdb98c', { info: [0.96, 0, 0] }); for (const [x, y, w, h] of [[4.3, 1.86, 0.8, 0.02], [3.98, 1.65, 0.02, 0.42], [4.17, 1.74, 0.4, 0.02], [4.36, 1.55, 0.36, 0.02], [4.52, 1.62, 0.02, 0.3], [4.62, 1.46, 0.3, 0.02], [4.2, 1.45, 0.45, 0.02]]) c.tabla(x, y, z0 + 0.055, w, h, 0.006, '#5a3a22', { torcido: 2 }); for (const s of [-1, 1]) { c.tabla(4.3 + s * 0.58, 1.62, z0 + 0.045, 0.04, 0.88, 0.035, '#3a2114'); c.tabla(4.3, 1.62 + s * 0.42, z0 + 0.045, 1.2, 0.04, 0.035, '#3a2114') } c.tabla(4.62, 1.47, z0 + 0.062, 0.05, 0.05, 0.006, '#a8332a')
  c.tabla(3.55, 0.85, 3.25, 0.05, 1.7, 0.05, '#3a2114'); for (const s of [-1, 1]) { c.tabla(3.55, 0.04, 3.25, s > 0 ? 0.42 : 0.05, 0.05, s > 0 ? 0.05 : 0.42, '#3a2114'); c.tabla(3.55 + s * 0.1, 1.62, 3.25, 0.18, 0.03, 0.03, '#3a2114', { rot: [0, 0, s * 0.5] }) } c.tabla(3.46, 1.75, 3.25, 0.24, 0.11, 0.24, '#b8862e', { info: [0.45, 0.3, 0] }); c.tabla(3.46, 1.7, 3.25, 0.34, 0.02, 0.34, '#a07326', { info: [0.45, 0.3, 0] })
  // Lámpara del techo
  c.tabla(4.6, 2.24, ez, 0.012, 0.2, 0.012, '#2f2c2a'); c.tabla(4.6, 2.12, ez, 0.26, 0.05, 0.26, '#3a3634', { info: H }); c.tabla(4.6, 2.07, ez, 0.1, 0.08, 0.1, '#ffd89a', { info: [0.4, 0, 3], torcido: 0.2 })
  f.caja((xp + x1) / 2, -0.15, cz, x1 - xp, 0.3, D); f.caja(x1 + 0.1, 1.3, cz, 0.2, 2.9, D); for (const [z, s] of [[z0, -1], [z1, 1]]) f.caja((xp + x1) / 2, 1.3, z + s * 0.1, x1 - xp, 2.9, 0.2); f.caja((xp + x1) / 2, alto + 0.1, cz, x1 - xp, 0.2, D); f.caja(ex, 0.4, ez, 0.74, 0.8, 1.5); f.caja(sx + 0.05, 0.5, ez, 0.5, 1.0, 0.5); f.caja(5.68, 0.36, 3.2, 0.64, 0.72, 0.52)
  return new T.Vector3(ex - 0.05, 0.85, ez)
}
/** Copa de los estantes: una por logro */
export function copa(C) { const c = new C(460), o = { info: [0.22, 0.85, 0.08], torcido: 0.3 }, D = '#e2ae3c'; c.tabla(0, 0.02, 0, 0.1, 0.04, 0.1, '#3a2114'); c.tabla(0, 0.05, 0, 0.065, 0.02, 0.065, D, o); c.tabla(0, 0.085, 0, 0.022, 0.06, 0.022, D, o); c.tabla(0, 0.13, 0, 0.07, 0.04, 0.07, D, o); c.tabla(0, 0.17, 0, 0.095, 0.05, 0.095, D, o); for (const s of [-1, 1]) { c.tabla(0, 0.17, s * 0.065, 0.014, 0.07, 0.014, D, o); c.tabla(0, 0.2, s * 0.055, 0.014, 0.014, 0.03, D, o) } return c.malla().geometry }
