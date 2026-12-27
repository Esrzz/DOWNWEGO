// Pone los modelos de lo que se arma en la mina: dobla los tramos por su camino y gira lo que va suelto. El frente es -z.
import { piezas, hecho } from './modelos.js'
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
/** Cuerpo del taladro: caballete, motor y tolva */
export const cuerpoTaladro = (c, p, r, nivel) => poner(c, `taladro-${Math.max(1, nivel)}`, p.x, p.y, p.z, -r * Math.PI / 2)
export const modeloVagoneta = (n = 1) => hecho(n > 1 ? `vagoneta-mina-${Math.min(4, n)}` : 'vagoneta-mina'), modeloBroca = () => hecho('broca'), modeloFoco = () => hecho('foco'), modeloCaja = () => hecho('caja-corriente')
