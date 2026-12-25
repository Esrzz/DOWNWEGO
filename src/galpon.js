// El galpón: tablas hechas a mano (cada una distinta), escalera, balanza y banco de mejoras.
import * as T from 'three'
import { GALPON as FIJO, GALPONES, ESCALERA, CELDA } from './datos.js'
import { MAT } from './modelos.js'
import { azar } from './ruido.js'
/** Medidas de ahora: cambian al ampliar el galpón o ensanchar la escalera */
const A = { ...FIJO, ...GALPONES[0] }, E = { ...ESCALERA }, BANCO = [-2.6, -2.62]

export class Carpintero {
  constructor(s) { this.R = azar(s); this.p = []; this.c = []; this.f = [] }
  tri(a, b, c, col, inf) { for (const q of [a, b, c]) { this.p.push(q.x, q.y, q.z); this.c.push(col[0], col[1], col[2]); this.f.push(...inf) } }
  /** Una tabla con cantos rebajados, algo torcida. Se recorre por su lado más largo. */
  tabla(x, y, z, w, h, d, color = '#4d3625', { rot, info = [0.92, 0, 0], torcido = 1, canto } = {}) {
    const R = this.R, t = [w, h, d], e = t.indexOf(Math.max(...t)), u = (e + 1) % 3, v = (e + 2) % 3, L = t[e], a = t[u] / 2, b = t[v] / 2, c = canto ?? Math.min(0.014, Math.min(a, b) * 0.4), N = Math.max(1, Math.min(6, Math.round(L / 0.6)))
    const co = new T.Color(color), br = 0.8 + R() * 0.4, tin = [co.r * br * (0.97 + R() * 0.06), co.g * br, co.b * br * (0.92 + R() * 0.16)]
    const M = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(...(rot || [0, 0, 0]))), new T.Vector3(1, 1, 1))
    const perfil = [[a - c, -b], [a, -b + c], [a, b - c], [a - c, b], [-a + c, b], [-a, b - c], [-a, -b + c], [-a + c, -b]], an = []
    for (let i = 0; i <= N; i++) { const j = Math.min(0.012, Math.min(a, b) * 0.2) * torcido, du = (R() - 0.5) * j, dv = (R() - 0.5) * j; an.push(perfil.map(([p, q]) => { const o = [0, 0, 0]; o[e] = (i / N - 0.5) * L + (i && i < N ? (R() - 0.5) * 0.08 : (R() - 0.5) * 0.012 * torcido); o[u] = p + du + (R() - 0.5) * j * 0.5; o[v] = q + dv + (R() - 0.5) * j * 0.5; return new T.Vector3(...o).applyMatrix4(M) })) }
    const tono = (k) => tin.map((q) => q * k)
    for (let i = 0; i < N; i++) for (let k = 0; k < 8; k++) { const q = (k + 1) % 8, col = tono(k % 2 ? 0.86 + R() * 0.28 : 1.5 + R() * 0.3); this.tri(an[i][k], an[i][q], an[i + 1][q], col, info); this.tri(an[i][k], an[i + 1][q], an[i + 1][k], col, info) }
    for (const [i, s] of [[0, 1], [N, 0]]) for (let k = 1; k < 7; k++) { const col = tono(1.15); s ? this.tri(an[i][0], an[i][k + 1], an[i][k], col, info) : this.tri(an[i][0], an[i][k], an[i][k + 1], col, info) }
    return this
  }
  clavo(x, y, z) { return this.tabla(x, y, z, 0.016, 0.016, 0.016, '#26221f', { info: [0.5, 0.8, 0] }) }
  malla() { const g = new T.BufferGeometry(); for (const [k, v] of [['position', this.p], ['color', this.c], ['info', this.f]]) g.setAttribute(k, new T.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); const m = new T.Mesh(g, MAT); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; return m }
}

/** nivel: tamaño del galpón. esc: ancho de la escalera. Devuelve la malla, dónde está el banco y cómo quitarlo. */
export function crearGalpon(f0, nivel = 0, esc = 0) {
  Object.assign(A, GALPONES[nivel]); E.x1 = E.x0 + E.anchos[esc]; const cajas = [], f = { caja: (...q) => { const c = f0.caja(...q); cajas.push(c); return c } }
  const c = new Carpintero(11), R = azar(5), W = A.x1 - A.x0, D = A.z1 - A.z0, cx = (A.x0 + A.x1) / 2, cz = (A.z0 + A.z1) / 2, H = A.alto
  // Piso: tablas a lo largo de x, cortadas en el agujero
  for (let z = A.z0; z < A.z1 - 0.01;) {
    const d = Math.min(0.17 + R() * 0.07, A.z1 - z), m = z + d / 2, hueco = m > E.z0 && m < E.z1, col = ['#4a3423', '#553c28', '#3f2c1e'][Math.floor(R() * 3)]
    const tramo = (a, b) => { c.tabla((a + b) / 2, -0.035 - R() * 0.006, m, b - a, 0.07, d - 0.009, col); for (const x of [a + 0.06, b - 0.06]) c.clavo(x, 0.002, m) }
    if (hueco) { tramo(A.x0, E.x0); if (A.x1 - E.x1 > 0.05) tramo(E.x1, A.x1) } else { const k = -0.6 + R() * 1.1; tramo(A.x0, k); tramo(k + 0.006, A.x1) }
    z += d
  }
  // Marco del agujero
  for (const x of [E.x0 - 0.03, E.x1 + 0.03]) c.tabla(x, -0.09, (E.z0 + E.z1) / 2, 0.09, 0.2, E.z1 - E.z0 + 0.1, '#3a291c')
  for (const z of [E.z0 - 0.04, E.z1 + 0.04]) c.tabla((E.x0 + E.x1) / 2, -0.095, z, E.x1 - E.x0 + 0.14, 0.18, 0.08, '#3a291c')
  // Paredes: tablas verticales, tirantes y postes
  const cumbre = H + 0.02 + D * 0.085, techo = (z) => cumbre - Math.abs(z - cz) * 0.17
  const pared = (eje, fijo, a, b, s) => { for (let q = a; q < b - 0.01;) { const w = Math.min(0.15 + R() * 0.09, b - q), m = q + w / 2, h = eje === 'z' ? techo(m) + 0.02 : techo(fijo) + 0.06, col = ['#46311f', '#513a26', '#3b291b', '#5b4530'][Math.floor(R() * 4)], y = h / 2 - 0.05
      eje === 'z' ? c.tabla(fijo + s * (0.02 + R() * 0.012), y, m, 0.035, h, w - 0.006, col) : c.tabla(m, y, fijo + s * (0.02 + R() * 0.012), w - 0.006, h, 0.035, col)
      for (const k of [0.62, 1.78]) eje === 'z' ? c.clavo(fijo - s * 0.002, k + 0.02, m) : c.clavo(m, k + 0.02, fijo - s * 0.002)
      q += w }
    // Forro exterior: tapa la luz entre tablas
    eje === 'z' ? c.tabla(fijo + s * 0.07, 1.9, cz, 0.03, 4.2, D + 0.3, '#1d1510') : c.tabla(cx, 1.9, fijo + s * 0.07, W + 0.3, 4.2, 0.03, '#1d1510') }
  pared('z', A.x0, A.z0, A.z1, -1); pared('z', A.x1, A.z0, A.z1, 1); pared('x', A.z0, A.x0, A.x1, -1); pared('x', A.z1, A.x0, A.x1, 1)
  for (const x of [A.x0 + 0.05, A.x1 - 0.05]) { for (const z of [A.z0 + 0.06, cz, A.z1 - 0.06]) c.tabla(x, techo(z) / 2, z, 0.11, techo(z), 0.12, '#38271a'); c.tabla(x, 2.2, cz, 0.08, 0.13, D, '#432f1f') }
  for (const z of [A.z0 + 0.05, A.z1 - 0.05]) c.tabla(cx, 2.2, z, W, 0.13, 0.08, '#432f1f')
  // Techo
  for (const s of [-1, 0, 1]) for (let q = s ? 0.95 : 0; q < (s ? D / 2 - 0.3 : 0.1); q += 1.15) c.tabla(cx, techo(cz + s * q) - 0.09, cz + s * q, W, 0.13, 0.1, '#38271a')
  // Tijeras: vigas de pared a pared que atan el techo
  for (let x = A.x1 - 2.6; x > A.x0 + 1; x -= 2.6) { c.tabla(x, 2.36, cz, 0.1, 0.13, D, '#432f1f'); c.tabla(x, (2.4 + cumbre) / 2, cz, 0.09, cumbre - 2.45, 0.1, '#38271a') }
  const inc = Math.atan(0.17); for (const s of [-1, 1]) { let x = A.x0; while (x < A.x1 - 0.01) { const w = Math.min(0.2 + R() * 0.08, A.x1 - x); c.tabla(x + w / 2, cumbre - 0.0425 * D + 0.03, cz + s * D / 4, w - 0.006, 0.035, D / 2 * 1.015 + 0.06, ['#33251a', '#3d2c1e', '#2b1f16'][Math.floor(R() * 3)], { rot: [s * inc, 0, 0] }); x += w } }
  c.tabla(cx, cumbre + 0.08, cz, W + 0.3, 0.05, D + 0.4, '#15100c')
  // Puerta trancada (al fondo, detrás del jugador)
  for (let i = 0; i < 5; i++) c.tabla(-1.0 + i * 0.19, 1.0, A.z1 - 0.04, 0.18, 1.95, 0.04, '#5d4229')
  for (const y of [0.4, 1.6]) c.tabla(-0.62, y, A.z1 - 0.085, 0.98, 0.13, 0.04, '#46301e'); c.tabla(-0.62, 1.0, A.z1 - 0.1, 1.25, 0.1, 0.06, '#352417', { rot: [0, 0, 0.04] })
  for (const x of [-1.2, -0.04]) c.tabla(x, 1.0, A.z1 - 0.1, 0.07, 0.2, 0.09, '#2a2725', { info: [0.5, 0.8, 0] })
  // Escalera: escalones sobre dos largueros
  const largo = E.z1 - E.z0 + (-E.fondo - (E.z1 - E.z0) * E.pend) / E.pend, ang = Math.atan(E.pend), bajada = -E.fondo, hip = Math.hypot(largo, bajada), zm = E.z1 - largo / 2, ym = -bajada / 2, ex = (E.x0 + E.x1) / 2, ew = E.x1 - E.x0
  const pasos = 16; for (let i = 0; i < pasos; i++) { const q = (i + 0.5) / pasos; c.tabla(ex + (R() - 0.5) * 0.03, -bajada * q - 0.015, E.z1 - largo * q, ew - 0.1 - R() * 0.05, 0.045, largo / pasos * 0.93, ['#5b412a', '#4c3522', '#664a31'][i % 3], { rot: [0, (R() - 0.5) * 0.03, 0] }) }
  for (const x of [E.x0 + 0.09, E.x1 - 0.09]) c.tabla(x, ym - 0.13, zm, 0.07, 0.17, hip, '#38271a', { rot: [-ang, 0, 0] })
  // Baranda
  for (const z of [E.z0, -0.45, 0.45, E.z1 - 0.1]) c.tabla(E.x0 - 0.06, 0.45, z, 0.075, 0.92, 0.075, '#4a3322')
  c.tabla(E.x0 - 0.06, 0.92, 0, 0.09, 0.06, 2.95, '#634730'); c.tabla(E.x0 - 0.06, 0.5, 0, 0.04, 0.09, 2.8, '#4a3322')
  c.tabla(ex, 0.92, E.z0 - 0.06, ew + 0.1, 0.06, 0.08, '#634730'); c.tabla(ex, 0.5, E.z0 - 0.06, ew, 0.09, 0.04, '#4a3322')
  // Marco de madera al pie de la escalera
  for (const x of [E.x0 + 0.02, E.x1 - 0.02]) c.tabla(x, -2.4, -3.25, 0.15, 2.2, 0.15, '#4b3423', { torcido: 1.6 }); c.tabla(ex, -1.33, -3.25, ew + 0.5, 0.17, 0.19, '#3f2b1c', { torcido: 1.6 })
  // Banco de mejoras contra la pared del fondo
  const [bx, bz] = BANCO; for (let i = 0; i < 3; i++) c.tabla(bx, 0.86, bz - 0.2 + i * 0.2, 1.3, 0.06, 0.192, ['#664a31', '#5a4029', '#6d5036'][i])
  for (const s of [-1, 1]) for (const t of [-1, 1]) c.tabla(bx + t * 0.55, 0.42, bz + s * 0.23, 0.08, 0.84, 0.08, '#38271a'); c.tabla(bx, 0.25, bz, 1.15, 0.04, 0.5, '#4b3522')
  for (let i = 0; i < 4; i++) c.tabla(bx, 1.2 + i * 0.17, A.z0 + 0.05, 1.25, 0.163, 0.03, i % 2 ? '#4a3423' : '#553c28')
  c.tabla(bx - 0.42, 0.93, bz + 0.05, 0.13, 0.08, 0.2, '#3a3634', { info: [0.45, 0.8, 0], rot: [0, 0.3, 0] }).tabla(bx - 0.42, 0.985, bz + 0.02, 0.1, 0.05, 0.3, '#4a4644', { info: [0.4, 0.8, 0], rot: [0, 0.3, 0] }) // yunque chico
  c.tabla(bx + 0.35, 0.9, bz - 0.02, 0.34, 0.012, 0.26, '#a08a62', { rot: [0, 0.2, 0], info: [0.95, 0, 0] }); c.tabla(bx + 0.02, 0.905, bz + 0.1, 0.03, 0.03, 0.3, '#6b4a2e', { rot: [0, 0.6, 0] }); c.tabla(bx + 0.1, 0.915, bz + 0.22, 0.1, 0.05, 0.05, '#4a4644', { rot: [0, 0.6, 0], info: [0.4, 0.8, 0] })
  for (const [x, h] of [[0.45, 0.34], [0.2, 0.42], [-0.1, 0.3], [-0.38, 0.38]]) { c.tabla(bx + x, 1.62 - h / 2 + 0.1, A.z0 + 0.085, 0.03, h, 0.025, '#6b4a2e'); c.tabla(bx + x, 1.62 - h + 0.1, A.z0 + 0.09, 0.12, 0.05, 0.03, '#5b5652', { info: [0.4, 0.8, 0] }); c.clavo(bx + x, 1.72, A.z0 + 0.075) }

  // Choques
  const g = 0.3
  f.caja((A.x0 + E.x0) / 2, -g / 2, cz, E.x0 - A.x0, g, D); f.caja((E.x1 + A.x1) / 2, -g / 2, cz, A.x1 - E.x1, g, D)
  f.caja(ex, -g / 2, (E.z1 + A.z1) / 2, ew, g, A.z1 - E.z1); f.caja(ex, -0.1, (A.z0 + E.z0) / 2, ew, 0.2, E.z0 - A.z0)
  for (const s of [-1, 1]) { f.caja(cx + s * (W / 2 + 0.25), 1.9, cz, 0.5, 4.4, D + 1); f.caja(cx, 1.9, cz + s * (D / 2 + 0.25), W + 1, 4.4, 0.5) }
  f.caja(cx, cumbre + 0.1, cz, W + 1, 0.5, D + 1)
  const q = new T.Quaternion().setFromEuler(new T.Euler(-ang, 0, 0)), n = new T.Vector3(0, 1, 0).applyQuaternion(q), rampa = hip + 0.3
  f.caja(ex, ym - n.y * 0.15 + 0.03, zm - n.z * 0.15, ew + 0.1, 0.3, rampa, q)
  f.caja(E.x0 - 0.06, 0.47, 0, 0.09, 0.94, 2.9); f.caja(ex, 0.47, E.z0 - 0.06, ew, 0.94, 0.09)
  f.caja(bx, 0.45, bz, 1.32, 0.9, 0.66)
  for (const x of [E.x0 + 0.02, E.x1 - 0.02]) f.caja(x, -2.4, -3.25, 0.15, 2.2, 0.15); f.caja(ex, -1.33, -3.25, ew + 0.4, 0.17, 0.19)
  return { malla: c.malla(), nivel, esc, banco: new T.Vector3(bx, 1.1, bz + 0.05), medidas: { ...A }, quitar() { for (const q of cajas) f0.mundo.removeCollider(q, true); this.malla.geometry.dispose() } }
}
export const enGalpon = (p) => p.x > A.x0 && p.x < A.x1 && p.z > A.z0 && p.z < A.z1 && p.y > -0.3 && p.y < 3.6
/** Dónde se puede armar: los bordes, y los rincones que quedan libres con su motivo [x0, x1, z0, z1, motivo] */
export const limites = () => ({ x0: A.x0, x1: Math.floor(A.x1 / CELDA) * CELDA, z0: A.z0, z1: A.z1, libres: [[E.x0 - 0.3, A.x1, E.z0 - 0.1, E.z1 + 1.1, 'Dejá libre la escalera'], [BANCO[0] - 0.7, BANCO[0] + 0.6, A.z0, BANCO[1] + 1, 'Dejá libre el banco']] })
