// Afina la ropa de un personaje: parte cada cara en cuatro siguiendo la curva y le talla arrugas donde el cuerpo se dobla.
import { ruido, suave } from '../../src/ruido.js'
const campana = (d, a) => Math.exp(-((d / a) ** 2))
/** Pliegues: crestas largas que corren de costado y se juntan en rodillas, codos, cintura y tobillos. De 0 a 1 */
function pliegue(x, y, z, brazo) {
  const w = ruido(x * 5, y * 5, z * 5) * 0.9, s = brazo ? 1 : 0.7, a = ruido(x * 8 + w, y * 34 * s + x * 9 + w * 1.6, z * 8), b = ruido(x * 15 + 9, y * 62 * s - z * 14 + w, z * 15), c = 1 - Math.abs(a), d = 1 - Math.abs(b); return c * c * 0.7 + d * d * 0.3
}
/** Cuánto se arruga la tela en un lugar del cuerpo parado (m) */
function hondo(x, y, z, brazo) {
  if (brazo) return 0.0024 + 0.0042 * campana(y - 1.12, 0.09) + 0.002 * campana(y - 0.93, 0.05)
  return 0.0018 + 0.0036 * campana(y - 0.5, 0.09) + 0.0044 * campana(y - 0.27, 0.09) + 0.0026 * campana(y - 1.05, 0.08) + 0.0022 * campana(y - 0.86, 0.05)
}
/** Una superficie { P, C, HI, HW, inf } con cuatro veces más caras */
function partir(q) {
  const n = q.P.length / 3, M = new Map(), id = new Uint32Array(n), PX = []; for (let i = 0; i < n; i++) { const k = Math.round(q.P[i * 3] * 2e4) + ',' + Math.round(q.P[i * 3 + 1] * 2e4) + ',' + Math.round(q.P[i * 3 + 2] * 2e4); let v = M.get(k); if (v === undefined) { M.set(k, v = PX.length / 3); PX.push(q.P[i * 3], q.P[i * 3 + 1], q.P[i * 3 + 2]) } id[i] = v }
  const nv = PX.length / 3, N = new Float64Array(nv * 3), W = new Array(nv); for (let i = 0; i < n; i++) if (!W[id[i]]) W[id[i]] = [0, 1, 2, 3].map((e) => [q.HI[i * 4 + e], q.HW[i * 4 + e]])
  for (let i = 0; i < n; i += 3) { const [a, b, c] = [id[i] * 3, id[i + 1] * 3, id[i + 2] * 3], ux = PX[b] - PX[a], uy = PX[b + 1] - PX[a + 1], uz = PX[b + 2] - PX[a + 2], vx = PX[c] - PX[a], vy = PX[c + 1] - PX[a + 1], vz = PX[c + 2] - PX[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const o of [a, b, c]) { N[o] += x; N[o + 1] += y; N[o + 2] += z } }
  const norma = (o) => { const l = Math.hypot(N[o], N[o + 1], N[o + 2]) || 1; N[o] /= l; N[o + 1] /= l; N[o + 2] /= l }; for (let i = 0; i < nv; i++) norma(i * 3)
  // Punto medio de cada lado, empujado hacia afuera hasta seguir la curva
  const E = new Map(), QX = PX, NN = Array.from(N), medio = (a, b) => { const k = a < b ? a * nv + b : b * nv + a; let m = E.get(k); if (m !== undefined) return m; const A = a * 3, B = b * 3, p = [0, 1, 2].map((e) => (PX[A + e] + PX[B + e]) / 2), da = (p[0] - PX[A]) * N[A] + (p[1] - PX[A + 1]) * N[A + 1] + (p[2] - PX[A + 2]) * N[A + 2], db = (p[0] - PX[B]) * N[B] + (p[1] - PX[B + 1]) * N[B + 1] + (p[2] - PX[B + 2]) * N[B + 2], largo = Math.hypot(PX[A] - PX[B], PX[A + 1] - PX[B + 1], PX[A + 2] - PX[B + 2]), d = [0, 1, 2].map((e) => -0.375 * (da * N[A + e] + db * N[B + e])), l = Math.hypot(...d), t = Math.min(1, (0.14 * largo) / (l || 1)), llano = N[A] * N[B] + N[A + 1] * N[B + 1] + N[A + 2] * N[B + 2] > 0.2 ? t : 0
    m = QX.length / 3; for (let e = 0; e < 3; e++) { QX.push(p[e] + d[e] * llano); NN.push(N[A + e] + N[B + e]) } const s = new Map(); for (const v of [a, b]) for (const [h, w] of W[v]) if (w > 0) s.set(h, (s.get(h) || 0) + w / 2); const L = [...s].sort((x, y) => y[1] - x[1]).slice(0, 4), S = L.reduce((x, y) => x + y[1], 0) || 1; while (L.length < 4) L.push([0, 0]); W[m] = L.map(([h, w]) => [h, w / S]); E.set(k, m); return m }
  const F = new Uint32Array(n * 4), C = new Float32Array(n * 12); let o = 0; const pone = (v, c0, c1) => { F[o] = v; for (let e = 0; e < 3; e++) C[o * 3 + e] = (q.C[c0 * 3 + e] + q.C[c1 * 3 + e]) / 2; o++ }
  for (let i = 0; i < n; i += 3) { const a = id[i], b = id[i + 1], c = id[i + 2], ab = medio(a, b), bc = medio(b, c), ca = medio(c, a); pone(a, i, i); pone(ab, i, i + 1); pone(ca, i + 2, i); pone(ab, i, i + 1); pone(b, i + 1, i + 1); pone(bc, i + 1, i + 2); pone(ca, i + 2, i); pone(bc, i + 1, i + 2); pone(c, i + 2, i + 2); pone(ab, i, i + 1); pone(bc, i + 1, i + 2); pone(ca, i + 2, i) }
  return { F, C, X: QX, N: NN, W }
}
/** Afina una superficie de `Costura.separar()`, si es tela: el cuero es más liso y cada personaje tiene que quedar abajo de 200 mil triángulos. brazos: qué huesos son de los brazos. */
export function afinar(q, brazos) {
  if (q.inf[0] !== 0.94) return q; const { F, C, X, N, W } = partir(q), P = [], HI = [], HW = []
  for (let i = 0; i < W.length; i++) { const x = X[i * 3], y = X[i * 3 + 1], z = X[i * 3 + 2]; if (y > 1.5) continue; let b = 0; for (const [h, w] of W[i]) if (brazos.has(h)) b += w; const l = Math.hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]) || 1, h = hondo(x, y, z, b > 0.5) * suave(1.5, 1.42, y) * (pliegue(x, y, z, b > 0.5) * 1.5 - 1.05); for (let e = 0; e < 3; e++) X[i * 3 + e] += (N[i * 3 + e] / l) * h }
  for (const v of F) { P.push(X[v * 3], X[v * 3 + 1], X[v * 3 + 2]); for (const [h, w] of W[v]) { HI.push(h); HW.push(w) } } return { ...q, P, C: Array.from(C), HI, HW }
}
