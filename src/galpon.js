// El galpón: tablas hechas a mano (cada una distinta), el agujero del elevador, lámparas y banco de mejoras.
import * as T from 'three'
import { OFICINA as OF, GALPON as FIJO, GALPONES, SUELOS, PLATAFORMAS, ALTO_PISO, pozoDe, CELDA } from './datos.js'
import { oficina } from './oficina.js'
import { MAT, hecho } from './modelos.js'
import { enPartes, ENTREPISO } from './recorte.js'
import { azar } from './ruido.js'
/** Medidas de ahora: cambian al ampliar el galpón o agrandar la plataforma */
const A = { ...FIJO, ...GALPONES[0] }, E = pozoDe(0), Y = { of: 0, alt: 0 }, MAYOR = pozoDe(PLATAFORMAS.length - 1), BANCO = [-2.6, -2.62]
/** Hasta qué altura del piso puede ir una cinta */
export const TECHO = 1.6
/** La escalera, contra la pared del fondo: sube de x0 a x1. hueco: desde dónde está abierto el piso de arriba. */
const ESC = { x0: -1.2, x1: 2, z0: -3, z1: -2, hueco: -0.5 }
export const LUGAR_ESCALERA = [-2, 2, -3, -2]

const COLOR = new Map(), lineal = (c) => { let q = COLOR.get(c); if (!q) { const k = new T.Color(c); COLOR.set(c, q = [k.r, k.g, k.b]) } return q }, PT = new Float64Array(7 * 8 * 3), LADO = [0, 0, 0], CENTRO = new T.Vector3(), UNO = new T.Vector3(1, 1, 1), GIRO = new T.Quaternion(), EUL = new T.Euler(), MAT4 = new T.Matrix4()
/** Arma geometrías por código. Los puntos van a listas que se agrandan solas: `n` es cuántos números lleva cada una y `m`, hasta dónde están las normales. */
export class Carpintero {
  constructor(s) { this.R = azar(s); this.n = this.m = 0; this.lugar(1536) }
  /** Asegura que entren k números en total */
  lugar(k) { if (this.p && k <= this.p.length) return; const t = Math.max(k, (this.p?.length || 0) * 2); for (const q of ['p', 'c', 'f', 'nor']) { const a = new Float32Array(t); if (this[q]) a.set(this[q].subarray(0, this.n)); this[q] = a } }
  punto(x, y, z, r, g, b, rug, met, bri) { const n = this.n; if (n + 3 > this.p.length) this.lugar(n + 3); const { p, c, f } = this; p[n] = x; p[n + 1] = y; p[n + 2] = z; c[n] = r; c[n + 1] = g; c[n + 2] = b; f[n] = rug; f[n + 1] = met; f[n + 2] = bri; this.n = n + 3 }
  /** Una tabla con cantos rebajados, algo torcida. Se recorre por su lado más largo. */
  tabla(x, y, z, w, h, d, color = '#4d3625', { rot, info = [0.92, 0, 0], torcido = 1, canto } = {}) {
    const R = this.R, t = [w, h, d], e = t.indexOf(Math.max(...t)), u = (e + 1) % 3, v = (e + 2) % 3, L = t[e], a = t[u] / 2, b = t[v] / 2, c = canto ?? Math.min(0.014, Math.min(a, b) * 0.4), N = Math.max(1, Math.min(6, Math.round(L / 0.6)))
    const co = lineal(color), br = 0.8 + R() * 0.4, tr = co[0] * br * (0.97 + R() * 0.06), tg = co[1] * br, tb = co[2] * br * (0.92 + R() * 0.16), E = MAT4.compose(CENTRO.set(x, y, z), rot ? GIRO.setFromEuler(EUL.set(...rot)) : GIRO.identity(), UNO).elements, o = LADO
    const perfil = [a - c, -b, a, -b + c, a, b - c, a - c, b, -a + c, b, -a, b - c, -a, -b + c, -a + c, -b], j = Math.min(0.012, Math.min(a, b) * 0.2) * torcido
    for (let i = 0, q = 0; i <= N; i++) { const du = (R() - 0.5) * j, dv = (R() - 0.5) * j; for (let k = 0; k < 16; k += 2) { o[e] = (i / N - 0.5) * L + (i && i < N ? (R() - 0.5) * 0.08 : (R() - 0.5) * 0.012 * torcido); o[u] = perfil[k] + du + (R() - 0.5) * j * 0.5; o[v] = perfil[k + 1] + dv + (R() - 0.5) * j * 0.5; const [X, Y, Z] = o; PT[q++] = E[0] * X + E[4] * Y + E[8] * Z + E[12]; PT[q++] = E[1] * X + E[5] * Y + E[9] * Z + E[13]; PT[q++] = E[2] * X + E[6] * Y + E[10] * Z + E[14] } }
    this.lugar(this.n + N * 144 + 108); const [rug, met] = info; let bri = info[2]; if (!met && !bri && rug < 0.93) { const g = Math.abs(E[e * 4]), h = Math.abs(E[e * 4 + 1]), k = Math.abs(E[e * 4 + 2]); bri = h >= g && h >= k ? -2 : g >= k ? -1 : -3 } /* hacia dónde corre la veta: ver material.js */ const tri = (a, b, c, t) => { for (const q of [a, b, c]) this.punto(PT[q * 3], PT[q * 3 + 1], PT[q * 3 + 2], tr * t, tg * t, tb * t, rug, met, bri) }
    for (let i = 0; i < N * 8; i += 8) for (let k = 0; k < 8; k++) { const q = (k + 1) % 8, t = k % 2 ? 0.86 + R() * 0.28 : 1.5 + R() * 0.3; tri(i + k, i + q, i + 8 + q, t); tri(i + k, i + 8 + q, i + 8 + k, t) }
    for (let k = 1; k < 7; k++) tri(0, k + 1, k, 1.15); for (let k = 1, i = N * 8; k < 7; k++) tri(i, i + k, i + k + 1, 1.15)
    return this
  }
  clavo(x, y, z) { return this.tabla(x, y, z, 0.016, 0.016, 0.016, '#26221f', { info: [0.5, 0.8, 0] }) }
  /** Las normales de las caras que faltan */
  normales() {
    const { p, nor: N } = this; for (let i = this.m; i < this.n; i += 9) {
      const bx = p[i + 3], by = p[i + 4], bz = p[i + 5], cx = p[i + 6] - bx, cy = p[i + 7] - by, cz = p[i + 8] - bz, ax = p[i] - bx, ay = p[i + 1] - by, az = p[i + 2] - bz, x = Math.fround(cy * az - cz * ay), y = Math.fround(cz * ax - cx * az), z = Math.fround(cx * ay - cy * ax), l = 1 / (Math.sqrt(x * x + y * y + z * z) || 1)
      N[i] = N[i + 3] = N[i + 6] = x * l; N[i + 1] = N[i + 4] = N[i + 7] = y * l; N[i + 2] = N[i + 5] = N[i + 8] = z * l
    } this.m = this.n
  }
  /** Agrega lo que ya armó otro */
  sumar(o) { this.normales(); o.normales(); this.lugar(this.n + o.n); for (const k of ['p', 'c', 'f', 'nor']) this[k].set(o[k].subarray(0, o.n), this.n); this.m = this.n += o.n; return this }
  /** Suelta el lugar que sobra: para lo que se guarda armado */
  cerrar() { this.normales(); for (const k of ['p', 'c', 'f', 'nor']) this[k] = this[k].slice(0, this.n); return this }
  malla() { this.normales(); const g = new T.BufferGeometry(); for (const [k, v] of [['position', this.p], ['color', this.c], ['info', this.f], ['normal', this.nor]]) g.setAttribute(k, new T.BufferAttribute(v.slice(0, this.n), 3)); const m = new T.Mesh(g, MAT); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; return m }
}

/** alt: si tiene segundo piso (el piso de arriba es `crearLosa`). of: si está la oficina. huecos: los de los elevadores de carga, [x0, x1, z0, z1]. nivel: tamaño del galpón. plat: tamaño de la plataforma del elevador. suelo y luces: niveles de esas mejoras. Devuelve la malla, dónde está el banco y cómo quitarlo. */
export function crearGalpon(f0, nivel = 0, plat = 0, suelo = 0, luces = 0, of = 0, huecos = [], alt = 0) {
  Y.of = of; Y.alt = alt; if (!alt) ENTREPISO.huecos = null; const PA = alt ? ALTO_PISO : 0
  Object.assign(A, GALPONES[nivel]); Object.assign(E, pozoDe(plat)); const cajas = [], f = { caja: (...q) => { const c = f0.caja(...q); cajas.push(c); return c } }
  const c = new Carpintero(11), R = azar(5), W = A.x1 - A.x0, D = A.z1 - A.z0, cx = (A.x0 + A.x1) / 2, cz = (A.z0 + A.z1) / 2, H = A.alto + PA
  const piso = SUELOS[suelo], brillo = { info: [piso.brillo || 0.92, piso.metal || 0, 0] }
  // Piso: tablas a lo largo de x, cortadas en el agujero
  for (let z = A.z0; z < A.z1 - 0.01;) {
    const d = Math.min(0.17 + R() * 0.07, A.z1 - z), m = z + d / 2, hueco = m > E.z0 && m < E.z1, col = piso.col[Math.floor(R() * 3)]
    const tramo = (a, b) => { c.tabla((a + b) / 2, -0.035 - R() * 0.006, m, b - a, 0.07, d - 0.009, col, brillo); for (const x of [a + 0.06, b - 0.06]) c.clavo(x, 0.002, m) }
    const cortes = huecos.filter((q) => m > q[2] && m < q[3]).map((q) => [q[0], q[1]]); if (cortes.length) { if (hueco) cortes.push([E.x0, E.x1]); cortes.sort((a, b) => a[0] - b[0]); let x = A.x0; for (const [a, b] of [...cortes, [A.x1, A.x1]]) { if (a - x > 0.05) tramo(x, a); x = Math.max(x, b) } } else if (hueco) { tramo(A.x0, E.x0); if (A.x1 - E.x1 > 0.05) tramo(E.x1, A.x1) } else { const k = -0.6 + R() * 1.1; tramo(A.x0, k); tramo(k + 0.006, A.x1) }
    z += d
  }
  // Paredes: tablas verticales, tirantes y postes
  const cumbre = H + 0.02 + D * 0.085, alto = Math.max(4.2, cumbre + 0.3), medio = alto / 2 - 0.2 /* del forro: hasta arriba del techo */, techo = (z) => cumbre - Math.abs(z - cz) * 0.17
  const pared = (eje, fijo, a, b, s) => { for (let q = a; q < b - 0.01;) { const w = Math.min(0.15 + R() * 0.09, b - q), m = q + w / 2, h = eje === 'z' ? techo(m) + 0.02 : techo(fijo) + 0.06, col = ['#46311f', '#513a26', '#3b291b', '#5b4530'][Math.floor(R() * 4)], paso = of && eje === 'z' && s > 0 && m > OF.puerta[0] && m < OF.puerta[1] ? 2.05 : 0, y = (h + paso) / 2 - 0.05
      eje === 'z' ? c.tabla(fijo + s * (0.02 + R() * 0.012), y, m, 0.035, h - paso, w - 0.006, col) : c.tabla(m, y, fijo + s * (0.02 + R() * 0.012), w - 0.006, h, 0.035, col)
      if (!paso) for (const k of [0.62, 1.78]) eje === 'z' ? c.clavo(fijo - s * 0.002, k + 0.02, m) : c.clavo(m, k + 0.02, fijo - s * 0.002)
      q += w }
    // Forro exterior: tapa la luz entre tablas
    if (of && eje === 'z' && s > 0) { const [p, q] = OF.puerta, z0 = A.z0 - 0.15, z1 = A.z1 + 0.15; c.tabla(fijo + 0.07, medio, (z0 + p) / 2, 0.03, alto, p - z0, '#1d1510'); c.tabla(fijo + 0.07, medio, (z1 + q) / 2, 0.03, alto, z1 - q, '#1d1510'); c.tabla(fijo + 0.07, (alto + 1.85) / 2, (p + q) / 2, 0.03, alto - 2.24, q - p, '#1d1510'); return }
    eje === 'z' ? c.tabla(fijo + s * 0.07, medio, cz, 0.03, alto, D + 0.3, '#1d1510') : c.tabla(cx, medio, fijo + s * 0.07, W + 0.3, alto, 0.03, '#1d1510') }
  pared('z', A.x0, A.z0, A.z1, -1); pared('z', A.x1, A.z0, A.z1, 1); pared('x', A.z0, A.x0, A.x1, -1); pared('x', A.z1, A.x0, A.x1, 1)
  for (const x of [A.x0 + 0.05, A.x1 - 0.05]) { for (const z of [A.z0 + 0.06, cz, A.z1 - 0.06]) c.tabla(x, techo(z) / 2, z, 0.11, techo(z), 0.12, '#38271a'); for (const y of alt ? [2.2, 2.2 + PA] : [2.2]) c.tabla(x, y, cz, 0.08, 0.13, D, '#432f1f') }
  for (const z of [A.z0 + 0.05, A.z1 - 0.05]) for (const y of alt ? [2.2, 2.2 + PA] : [2.2]) c.tabla(cx, y, z, W, 0.13, 0.08, '#432f1f')
  // Techo
  for (const s of [-1, 0, 1]) for (let q = s ? 0.95 : 0; q < (s ? D / 2 - 0.3 : 0.1); q += 1.15) c.tabla(cx, techo(cz + s * q) - 0.09, cz + s * q, W, 0.13, 0.1, '#38271a')
  // Tijeras: vigas de pared a pared que atan el techo
  for (let x = A.x1 - 2.6; x > A.x0 + 1; x -= 2.6) { c.tabla(x, 2.36 + PA, cz, 0.1, 0.13, D, '#432f1f'); c.tabla(x, (2.4 + PA + cumbre) / 2, cz, 0.09, cumbre - 2.45 - PA, 0.1, '#38271a') }
  const inc = Math.atan(0.17); for (const s of [-1, 1]) { let x = A.x0; while (x < A.x1 - 0.01) { const w = Math.min(0.2 + R() * 0.08, A.x1 - x); c.tabla(x + w / 2, cumbre - 0.0425 * D + 0.03, cz + s * D / 4, w - 0.006, 0.035, D / 2 * 1.015 + 0.06, ['#33251a', '#3d2c1e', '#2b1f16'][Math.floor(R() * 3)], { rot: [s * inc, 0, 0] }); x += w } }
  c.tabla(cx, cumbre + 0.08, cz, W + 0.3, 0.05, D + 0.4, '#15100c')
  // Puerta trancada (al fondo, detrás del jugador)
  for (let i = 0; i < 5; i++) c.tabla(-1.0 + i * 0.19, 1.0, A.z1 - 0.04, 0.18, 1.95, 0.04, '#5d4229')
  for (const y of [0.4, 1.6]) c.tabla(-0.62, y, A.z1 - 0.085, 0.98, 0.13, 0.04, '#46301e'); c.tabla(-0.62, 1.0, A.z1 - 0.1, 1.25, 0.1, 0.06, '#352417', { rot: [0, 0, 0.04] })
  for (const x of [-1.2, -0.04]) c.tabla(x, 1.0, A.z1 - 0.1, 0.07, 0.2, 0.09, '#2a2725', { info: [0.5, 0.8, 0] })
  // Lámparas colgadas de las tijeras
  const lamparas = [[-0.9, 0.2], [A.x0 + 1.1, cz], [1.2, A.z1 - 1]].slice(0, luces); for (const [x, z, b = 0] of [...lamparas, ...(alt ? lamparas.map(([x, z]) => [x, z, PA]) : [])]) { const e = luces > 2, y = 1.98 + b; c.tabla(x, 2.32 + b + (alt && !b ? 0.1 : 0), z, 0.012, alt && !b ? 0.7 : 0.5, 0.012, '#2f2c2a'); c.tabla(x, y + 0.1, z, 0.2, 0.03, 0.2, '#3a3634', { info: [0.5, 0.8, 0] }); c.tabla(x, y, z, 0.1, 0.15, 0.1, e ? '#fff2d0' : '#ffb866', { info: [0.4, 0, e ? 3.2 : 2.2], torcido: 0.2 }); for (const [u, w] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) c.tabla(x + u * 0.07, y, z + w * 0.07, 0.014, 0.19, 0.014, '#3a3634', { info: [0.5, 0.8, 0] }); c.tabla(x, y - 0.1, z, 0.17, 0.025, 0.17, '#3a3634', { info: [0.5, 0.8, 0] }) }
  // Banco de mejoras contra la pared del fondo
  const [bx, bz] = BANCO; for (let i = 0; i < 3; i++) c.tabla(bx, 0.86, bz - 0.2 + i * 0.2, 1.3, 0.06, 0.192, ['#664a31', '#5a4029', '#6d5036'][i])
  for (const s of [-1, 1]) for (const t of [-1, 1]) c.tabla(bx + t * 0.55, 0.42, bz + s * 0.23, 0.08, 0.84, 0.08, '#38271a'); c.tabla(bx, 0.25, bz, 1.15, 0.04, 0.5, '#4b3522')
  for (let i = 0; i < 4; i++) c.tabla(bx, 1.2 + i * 0.17, A.z0 + 0.05, 1.25, 0.163, 0.03, i % 2 ? '#4a3423' : '#553c28')
  c.tabla(bx - 0.42, 0.93, bz + 0.05, 0.13, 0.08, 0.2, '#3a3634', { info: [0.45, 0.8, 0], rot: [0, 0.3, 0] }).tabla(bx - 0.42, 0.985, bz + 0.02, 0.1, 0.05, 0.3, '#4a4644', { info: [0.4, 0.8, 0], rot: [0, 0.3, 0] }) // yunque chico
  c.tabla(bx + 0.35, 0.9, bz - 0.02, 0.34, 0.012, 0.26, '#a08a62', { rot: [0, 0.2, 0], info: [0.95, 0, 0] }); c.tabla(bx + 0.02, 0.905, bz + 0.1, 0.03, 0.03, 0.3, '#6b4a2e', { rot: [0, 0.6, 0] }); c.tabla(bx + 0.1, 0.915, bz + 0.22, 0.1, 0.05, 0.05, '#4a4644', { rot: [0, 0.6, 0], info: [0.4, 0.8, 0] })
  for (const [x, h] of [[0.45, 0.34], [0.2, 0.42], [-0.1, 0.3], [-0.38, 0.38]]) { c.tabla(bx + x, 1.62 - h / 2 + 0.1, A.z0 + 0.085, 0.03, h, 0.025, '#6b4a2e'); c.tabla(bx + x, 1.62 - h + 0.1, A.z0 + 0.09, 0.12, 0.05, 0.03, '#5b5652', { info: [0.4, 0.8, 0] }); c.clavo(bx + x, 1.72, A.z0 + 0.075) }

  if (alt) { // la escalera, y su rampa para caminar
    const g = hecho('escalera-galpon').malla().geometry.clone().rotateY(-Math.PI / 2).translate((ESC.x0 + ESC.x1) / 2, 0, (ESC.z0 + ESC.z1) / 2), at = g.attributes, n = at.position.count * 3; c.normales(); c.lugar(c.n + n); c.p.set(at.position.array, c.n); c.c.set(at.color.array, c.n); c.f.set(at.info.array, c.n); c.nor.set(at.normal.array, c.n); c.m = c.n += n
    const l = ESC.x1 - ESC.x0, a = Math.atan2(PA, l); f.caja((ESC.x0 + ESC.x1) / 2 + Math.sin(a) * 0.05, PA / 2 - Math.cos(a) * 0.05, (ESC.z0 + ESC.z1) / 2, Math.hypot(l, PA), 0.1, 1, { x: 0, y: 0, z: Math.sin(a / 2), w: Math.cos(a / 2) })
  }

  // Choques
  const g = 0.3, ex = (E.x0 + E.x1) / 2, ew = E.x1 - E.x0
  f.caja((A.x0 + E.x0) / 2, -g / 2, cz, E.x0 - A.x0, g, D); f.caja((E.x1 + A.x1) / 2, -g / 2, cz, A.x1 - E.x1, g, D)
  f.caja(ex, -g / 2, (E.z1 + A.z1) / 2, ew, g, A.z1 - E.z1); f.caja(ex, -g / 2, (A.z0 + E.z0) / 2, ew, g, E.z0 - A.z0)
  if (of) { const [p, q] = OF.puerta, x = A.x1 + 0.06; f.caja(x, 1.9 + PA / 2, (A.z0 - 0.5 + p) / 2, 0.12, 4.4 + PA, p - A.z0 + 0.5); f.caja(x, 1.9 + PA / 2, (A.z1 + 0.5 + q) / 2, 0.12, 4.4 + PA, A.z1 + 0.5 - q); f.caja(x, 3.1 + PA / 2, (p + q) / 2, 0.12, 2 + PA, q - p) }
  const escritorio = of ? oficina(c, f, A.x1) : null
  for (const s of [-1, 1]) { if (s < 0 || !of) f.caja(cx + s * (W / 2 + 0.25), 1.9 + PA / 2, cz, 0.5, 4.4 + PA, D + 1); f.caja(cx, 1.9 + PA / 2, cz + s * (D / 2 + 0.25), W + 1, 4.4 + PA, 0.5) }
  f.caja(cx, cumbre + 0.1, cz, W + 1, 0.5, D + 1)
  f.caja(bx, 0.45, bz, 1.32, 0.9, 0.66)
  return { malla: enPartes(c.malla(), 9, true), nivel, plat, suelo, luces, of, alt, huecos: huecos.join(), escritorio, banco: new T.Vector3(bx, 1.1, bz + 0.05), medidas: { ...A }, quitar() { for (const q of cajas) f0.mundo.removeCollider(q, true); this.malla.soltar() } }
}
/** El piso de arriba: tablas sobre tirantes, abierto donde está la escalera y donde pasan cintas o elevadores de carga. abre: 'i,k i,k …', de `Obra.unir`. */
export function crearLosa(f, abre, suelo = 0) {
  const c = new Carpintero(17), R = azar(9), cajas = [], caja = (...q) => cajas.push(f.caja(...q)), P = ALTO_PISO, no = new Set(abre ? abre.split(' ') : []), i0 = Math.round(A.x0 / CELDA), i1 = Math.ceil(A.x1 / CELDA), k0 = Math.round(A.z0 / CELDA), k1 = Math.round(A.z1 / CELDA), piso = SUELOS[suelo], brillo = { info: [piso.brillo || 0.92, piso.metal || 0, 0] }
  for (let x = ESC.hueco; x < ESC.x1 - 0.01; x += CELDA) for (let z = ESC.z0; z < ESC.z1 - 0.01; z += CELDA) no.add(Math.round(x / CELDA) + ',' + Math.round(z / CELDA))
  const antes = new Map(), X = (i) => Math.min(A.x1, i * CELDA) // tramos seguidos de cada fila; los iguales de filas pegadas chocan como una sola caja
  const cierra = ([a, b, k], k2) => caja((X(a) + X(b)) / 2, P - 0.1, (k + k2) / 2 * CELDA, X(b) - X(a), 0.2, (k2 - k) * CELDA)
  for (let k = k0; k <= k1; k++) {
    const T_ = new Set(); if (k < k1) for (let i = i0; i < i1; i++) { if (no.has(i + ',' + k)) continue; let j = i; while (j < i1 && !no.has(j + ',' + k)) j++; T_.add(i + ',' + j); for (const h of [0.25, 0.75]) { const z = (k + h) * CELDA, m = X(i) + (X(j) - X(i)) * (0.3 + R() * 0.4), L = X(j) - X(i) > 3 ? [[X(i), m], [m + 0.006, X(j)]] : [[X(i), X(j)]]; for (const [a, b] of L) c.tabla((a + b) / 2, P - 0.035 - R() * 0.004, z, b - a, 0.07, CELDA / 2 - 0.008, piso.col[Math.floor(R() * 3)], brillo) } i = j }
    for (const [q, a] of antes) if (!T_.has(q)) { cierra(a, k); antes.delete(q) } for (const q of T_) if (!antes.has(q)) antes.set(q, [...q.split(',').map(Number), k])
  }
  for (let i = i0 + 1; i < i1; i += 3) { const x = i * CELDA; for (let k = k0; k < k1; k++) { const libre = (q) => q < k1 && !no.has(i + ',' + q) && !no.has(i - 1 + ',' + q); if (!libre(k)) continue; let j = k; while (libre(j)) j++; c.tabla(x, P - 0.135, (k + j) / 2 * CELDA, 0.09, 0.13, (j - k) * CELDA, '#38271a'); k = j } } // tirantes
  // Baranda de la escalera
  const zb = ESC.z1 + 0.04, xb = ESC.hueco - 0.04; for (const h of [0.5, 0.95]) { c.tabla((xb + ESC.x1) / 2, P + h, zb, ESC.x1 - xb, 0.07, 0.05, '#5d4229'); c.tabla(xb, P + h, (ESC.z0 + zb) / 2, 0.05, 0.07, zb - ESC.z0, '#5d4229') }
  for (const x of [xb, (xb + ESC.x1) / 2, ESC.x1 - 0.04]) c.tabla(x, P + 0.49, zb, 0.07, 1, 0.07, '#46301e'); c.tabla(xb, P + 0.49, (ESC.z0 + zb) / 2, 0.07, 1, 0.07, '#46301e'); caja((xb + ESC.x1) / 2, P + 0.5, zb, ESC.x1 - xb, 1, 0.06); caja(xb, P + 0.5, (ESC.z0 + zb) / 2, 0.06, 1, zb - ESC.z0)
  Object.assign(ENTREPISO, { y: P - 0.035, x0: A.x0, x1: A.x1, z0: A.z0, z1: A.z1, huecos: [...no].map((q) => { const [i, k] = q.split(',').map(Number); return [i * CELDA, (i + 1) * CELDA, k * CELDA, (k + 1) * CELDA] }) })
  return { malla: enPartes(c.malla(), 9, true), clave: abre, suelo, quitar() { ENTREPISO.huecos = null; for (const q of cajas) f.mundo.removeCollider(q, true); this.malla.soltar() } }
}
/** En qué piso del galpón se está, por la altura de los pies */
export const pisoG = (y) => (Y.alt && y > ALTO_PISO * 0.6 ? ALTO_PISO : 0)
export const enOficina = (p) => !!Y.of && p.x > A.x1 && p.x < OF.x1 && p.z > OF.z0 && p.z < OF.z1 && p.y > -0.3 && p.y < 3.6
export const enGalpon = (p) => (p.x > A.x0 && p.x < A.x1 && p.z > A.z0 && p.z < A.z1 && p.y > -0.3 && p.y < 3.6 + Y.alt * ALTO_PISO) || enOficina(p)
/** Dónde se puede armar: los bordes, y los rincones que quedan libres con su motivo [x0, x1, z0, z1, motivo] */
export const limites = (y = 0) => ({ alt: Y.alt, x0: A.x0, x1: Math.floor(A.x1 / CELDA) * CELDA, z0: A.z0, z1: A.z1, libres: y > ALTO_PISO - 0.05 ? [[ESC.hueco, ESC.x1, ESC.z0, ESC.z1, 'Ahí sube la escalera'], [ESC.x1, A.x1, ESC.z0, ESC.z1 + 0.5, 'Dejá libre la llegada de la escalera']]
  : [[MAYOR.x0 - 0.3, A.x1, MAYOR.z0 - 0.1, MAYOR.z1 + 1.1, 'Dejá libre el elevador'], [BANCO[0] - 0.7, BANCO[0] + 0.6, A.z0, BANCO[1] + 1, 'Dejá libre el banco'], ...(Y.alt ? [[...LUGAR_ESCALERA, 'Dejá libre la escalera']] : [])] })
