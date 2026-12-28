// Pone los modelos de lo que se arma en la mina: dobla los tramos por su camino y gira lo que va suelto. El frente es -z.
import { piezas, hecho } from './modelos.js'
import { Carpintero } from './galpon.js'
const LARGO = 0.8
/** Dónde va el vidrio de la luz de estado: en el portalámpara que trae cada modelo, contado desde su origen */
export const LUZ_VAGON = [0, 0.09, 0.17, 0.25].map((y) => [0.262, 0.645 + y, 0.375]), LUZ_TALADRO = [0.243, 0.99, 0.372]
/** Suma un punto a un Carpintero */
const punto = (c, x, y, z, q, i, k, inf) => c.punto(x, y, z, q.C[i] * k, q.C[i + 1] * k, q.C[i + 2] * k, inf[0], inf[1], inf[2])
/** La veta de la madera, girada como la pieza: lo que se une queda en el lugar del mundo, y ahí mira el grano el material */
const girada = (inf, g) => (inf[2] === -1 || inf[2] === -3) && Math.abs(Math.sin(g)) > 0.7 ? [inf[0], inf[1], -4 - inf[2]] : inf
/** Pone un modelo parado en un lugar. g: giro; si(nombre): qué partes */
function poner(c, n, x, y, z, g, si) { const co = Math.cos(g), se = Math.sin(g); for (const q of piezas(n, si)) for (let i = 0, f = girada(q.inf, g); i < q.P.length; i += 3) punto(c, x + q.P[i] * co + q.P[i + 2] * se, y + q.P[i + 1], z - q.P[i] * se + q.P[i + 2] * co, q, i, 1, f) }
/** Dobla un tramo derecho (de z = 0,4 a z = -0,4) por un camino de puntos. En las puntas queda a escuadra, así empalma con el siguiente. */
function doblar(c, n, P, { si, baja = 0, k = () => 1, inf } = {}) {
  const N = P.length - 1, D = [], L = []; for (let i = 0; i < N; i++) { const x = P[i + 1].x - P[i].x, z = P[i + 1].z - P[i].z, l = Math.hypot(x, z) || 1; D.push([x / l, z / l]) }
  const espejo = (a, b) => { const d = 2 * (a[0] * b[0] + a[1] * b[1]); return [a[0] * d - b[0], a[1] * d - b[1]] }
  for (let i = 0; i <= N; i++) { let [x, z] = i === 0 ? espejo(D[0], D[1] || D[0]) : i === N ? espejo(D[N - 1], D[N - 2] || D[N - 1]) : [D[i - 1][0] + D[i][0], D[i - 1][1] + D[i][1]]; const l = Math.hypot(x, z) || 1; L.push([-z / l, x / l]) }
  for (const q of piezas(n, si)) { c.lugar(c.n + q.P.length); const t = k(q.nombre), I = [0, 1].map((g) => girada(inf || q.inf, g * Math.PI / 2)); for (let j = 0; j < q.P.length; j += 3) { const s = (LARGO / 2 - q.P[j + 2]) / LARGO * N, i = Math.min(N - 1, Math.max(0, Math.floor(s))), f = s - i, a = P[i], b = P[i + 1], o = q.P[j]; let u = L[i][0] + (L[i + 1][0] - L[i][0]) * f, w = L[i][1] + (L[i + 1][1] - L[i][1]) * f; const l = Math.sqrt(u * u + w * w) || 1; punto(c, a.x + (b.x - a.x) * f + u / l * o, a.y + (b.y - a.y) * f + q.P[j + 1] - baja, a.z + (b.z - a.z) * f + w / l * o, q, j, t, I[+(Math.abs(D[i][0]) > 0.7)]) } }
}
/** Riel sobre un recorrido de puntos. como: '' normal, 'cruza' sin durmientes, 'fuera' el camino de un desvío que no está puesto. punta: 1 si termina en el final, -1 si termina al principio, 0 las dos, 2 ninguna */
export function tramoRiel(c, P, y, punta = 2, como = '') {
  const N = P.length - 1, v = 0.82 + c.R() * 0.36, madera = (n) => n.startsWith('durmiente'); if (como === 'fuera') doblar(c, 'riel', P, { si: (n) => !madera(n), baja: 0.02, k: () => 0.42, inf: [0.8, 0.4, 0] }); else doblar(c, 'riel', P, { si: como ? (n) => !madera(n) : undefined, k: (n) => (madera(n) ? v : 1) })
  for (const [e, a, b] of [[1, P[N - 1], P[N]], [-1, P[1], P[0]]]) if (punta === e || punta === 0) poner(c, 'riel-tope', b.x, b.y, b.z, Math.atan2(a.x - b.x, a.z - b.z))
}
/** Palanca de un desvío, en el lado sin vía. La flecha roja marca hacia dónde se dobla; verde, si se sigue derecho. */
export function palanca(c, p, lado, [a, b]) { const D = [[0, -1], [1, 0], [0, 1], [-1, 0]], [dx, dz] = D[lado], [fx, fz] = D[b], no = b === (a + 2) % 4 ? 'flecha roja' : 'flecha verde'; poner(c, 'palanca', p.x + dx * 0.36, p.y, p.z + dz * 0.36, Math.atan2(-fx, -fz), (n) => n !== no) }
export const tramoCinta = (c, P) => doblar(c, 'cinta-mina', P)
/** Cinta con ramales, hecha con la común: del lado que sale se abre la baranda y va un tramo corto hasta el borde. LADOS: por qué lados sale cada forma (1 derecha, -1 izquierda). */
const LADOS = [[], [-1], [1], [-1, 1], [-1, 1]], ARMADAS = new Map(), MEDIDA = { cinta: { H: 0.25, R: 0.2, y: 0.254, alto: 0.3, madera: '#6b4c2f', hierro: '#4a4744' }, 'cinta-mina': { H: 0.4, R: 0.232, y: 0.263, alto: 0.318, madera: '#5a4632', hierro: '#4d4a48' } }
function ramal(n, f) {
  const k = n + f; if (ARMADAS.has(k)) return ARMADAS.get(k); const { H, R, y, alto, madera, hierro } = MEDIDA[n], c = new Carpintero(5 + f), tapa = (s, q, i) => { let x = 0, z = 0, h = -9; for (let j = 0; j < 9; j += 3) { x += q.P[i + j] * s / 3; z += Math.abs(q.P[i + j + 2]) / 3; h = Math.max(h, q.P[i + j + 1]) } return x > R - 0.012 && h > 0.2 } // baranda y larguero de ese lado
  for (const q of piezas(n)) for (let i = 0; i < q.P.length; i += 9) { if (LADOS[f].some((s) => tapa(s, q, i))) continue; for (let j = 0; j < 9; j += 3) punto(c, q.P[i + j], q.P[i + j + 1], q.P[i + j + 2], q, i + j, 1, q.inf) }
  const t = (x, yy, z, w, h, d, col, met) => c.tabla(x, yy, z, w, h, d, col, { torcido: 0.2, info: met ? [0.5, 0.75, 0] : [0.9, 0, 0] }), goma = { torcido: 0, info: [0.85, 0, 0] }
  for (const s of LADOS[f]) {
    const a = R - 0.07, L = H - a, m = s * (a + L / 2), v = H - 0.045 /* postes de las esquinas */, r = Math.min(R, H - 0.05); c.tabla(m, y - 0.006, 0, L, 0.018, r * 2 - 0.03, '#241d19', goma) // banda
    t(s * (R + 0.012), 0.2, 0, 0.03, 0.045, H * 2 - 0.02, madera); for (const z of [-1, 1]) { t(s * (R + 0.018), (alto + 0.2) / 2, z * v, 0.036, alto - 0.18, 0.036, hierro, true); if (H - R > 0.08) t(s * (R + H) / 2, (alto + 0.21) / 2, z * (r + 0.012), H - R, alto - 0.215, 0.03, madera) } // chapa del borde y largueros
    for (const e of [0.35, 0.72]) t(s * (a + L * e), y + 0.004, 0, 0.022, 0.01, r * 2 - 0.06, '#6a5138') // listones
  }
  if (f === 3) { t(0, (alto + 0.21) / 2 + 0.006, -H + 0.022, R * 2 + 0.04, alto - 0.2, 0.034, madera); t(0, alto + 0.008, -H + 0.022, R * 2 + 0.04, 0.012, 0.042, hierro, true) } // tope de adelante
  ARMADAS.set(k, c.cerrar()); return c
}
export const modeloRamal = (n, f) => ({ malla: () => new Carpintero(1).sumar(ramal(n, f)).malla() })
/** Pone una ya armada. y: altura del borde de atrás, del medio y del de adelante: en subida acompaña a las de al lado */
export function ponerRamal(c, n, f, x, [y0, y1, y2], z, g) {
  const o = ramal(n, f), { H } = MEDIDA[n], co = Math.cos(g), se = Math.sin(g); c.lugar(c.n + o.n); for (let i = 0; i < o.n; i += 3) { const a = o.p[i], b = o.p[i + 2], s = Math.min(1, Math.max(0, (H - b) / (2 * H))), F = girada([o.f[i], o.f[i + 1], o.f[i + 2]], g); c.punto(x + a * co + b * se, o.p[i + 1] + (s < 0.5 ? y0 + (y1 - y0) * s * 2 : y1 + (y2 - y1) * (s * 2 - 1)), z - a * se + b * co, o.c[i], o.c[i + 1], o.c[i + 2], ...F) }
}
/** Cuerpo del taladro: caballete, motor y tolva */
export const cuerpoTaladro = (c, p, r, nivel) => poner(c, `taladro-${Math.max(1, nivel)}`, p.x, p.y, p.z, -r * Math.PI / 2)
/** El automático: el mismo taladro, colgado de un marco grande abulonado a la pared. Los tirantes van del cuerpo a las esquinas del marco. */
let ANCLA = null
export function cuerpoAuto(c, p, r, nivel) {
  cuerpoTaladro(c, p, r, nivel); if (!ANCLA) {
    const a = ANCLA = new Carpintero(31), h = { torcido: 0, info: [0.4, 0.75, 0] }, am = { torcido: 0, info: [0.6, 0.2, 0] }, W = 0.78, B = 0.06, A = 1.66, Z = -0.62
    const barra = (P, Q, g, col, o) => { const d = [0, 1, 2].map((i) => Q[i] - P[i]), L = Math.hypot(...d), m = [0, 1, 2].map((i) => (P[i] + Q[i]) / 2); a.tabla(...m, g, g, L, col, { ...o, rot: [Math.asin(-d[1] / L), Math.atan2(d[0], d[2]), 0, 'YXZ'] }) }
    for (const s of [-1, 1]) {
      a.tabla(s * W, (A + B) / 2, Z, 0.17, A - B, 0.12, '#f0b428', am); for (let i = 0; i < 4; i++) a.tabla(s * W, 0.42 + i * 0.3, Z, 0.176, 0.13, 0.126, '#1d1c1b', am) // parantes del marco, rayados
      for (const y of [0.13, A - 0.07]) { a.tabla(s * W, y, Z + 0.03, 0.32, 0.32, 0.07, '#3c4046', h); for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { a.tabla(s * W + u * 0.105, y + v * 0.105, Z + 0.08, 0.065, 0.065, 0.05, '#c3c9d0', h); a.tabla(s * W + u * 0.105, y + v * 0.105, Z - 0.3, 0.035, 0.035, 0.6, '#8d949c', h) } } // chapas y bulones que entran en la roca
      barra([s * W, A - 0.1, Z + 0.06], [s * 0.3, 0.95, 0.24], 0.06, '#8d949c', h); barra([s * W, 0.2, Z + 0.06], [s * 0.3, 0.3, 0.24], 0.06, '#8d949c', h); a.tabla(s * 0.325, 0.62, 0.24, 0.07, 0.8, 0.09, '#3c4046', h) // tirantes
      for (const y of [0.34, 0.92]) a.tabla(s * 0.33, y, -0.2, 0.07, 0.07, 0.86, '#d0902a', am)
    }
    a.tabla(0, A - 0.07, Z, W * 2, 0.17, 0.12, '#f0b428', am); a.tabla(0, 0.92, Z, W * 2, 0.08, 0.09, '#3c4046', h); a.tabla(0, 0.34, Z, W * 2, 0.08, 0.09, '#3c4046', h); a.cerrar()
  }
  const g = -r * Math.PI / 2, co = Math.cos(g), se = Math.sin(g); c.lugar(c.n + ANCLA.n); for (let i = 0; i < ANCLA.n; i += 3) { const x = ANCLA.p[i], z = ANCLA.p[i + 2]; c.punto(p.x + x * co + z * se, p.y + ANCLA.p[i + 1], p.z - x * se + z * co, ANCLA.c[i], ANCLA.c[i + 1], ANCLA.c[i + 2], ANCLA.f[i], ANCLA.f[i + 1], ANCLA.f[i + 2]) }
}
export const modeloVagoneta = (n = 1) => hecho(n > 1 ? `vagoneta-mina-${Math.min(4, n)}` : 'vagoneta-mina'), modeloBroca = () => hecho('broca'), modeloFoco = () => hecho('foco'), modeloCaja = () => hecho('caja-corriente')
