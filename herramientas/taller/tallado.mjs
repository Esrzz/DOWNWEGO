// Talla una malla lisa a partir de un campo de distancia (negativo adentro). Para lo orgánico: cabeza y manos.
/** Cortes de una grilla despareja: tramos [hasta, paso] desde un inicio. Pasos chicos donde hace falta detalle. */
let grosor = 1
/** Agranda todos los pasos: el cuerpo entero se ve de más lejos que las manos en primera persona, y tiene que entrar en lo que se le acepta a un personaje cargado (TOPES en propio.js). */
export const engrosar = (k) => { grosor = k }
export function cortes(desde, ...tramos) { const L = [desde]; for (const [hasta, paso] of tramos) { const a = L.at(-1), n = Math.max(1, Math.round((hasta - a) / (paso * grosor))); for (let i = 1; i <= n; i++) L.push(a + (hasta - a) * i / n) } return L }
/** Devuelve { P, N, I }: posiciones, normales suaves del propio campo y triángulos */
export function tallar(f, X, Y, Z) {
  const nx = X.length, ny = Y.length, nz = Z.length, nxy = nx * ny, D = new Float32Array(nxy * nz), id = new Int32Array(nxy * nz).fill(-1), P = [], N = [], I = []
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0, n = nxy * k + nx * j; i < nx;) { const d = f(X[i], Y[j], Z[k]), hasta = X[i] + Math.abs(d) * 0.55; D[n + i++] = d; while (i < nx && X[i] < hasta) D[n + i++] = d } // lejos de la piel no hace falta medir
  const E = [0, 1, nx, nx + 1, nxy, nxy + 1, nxy + nx, nxy + nx + 1], A = [0, 1, 2, 3, 4, 5, 6, 7, 0, 2, 1, 3, 4, 6, 5, 7, 0, 4, 1, 5, 2, 6, 3, 7], w = new Float32Array(8), e = 0.0006
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const n = i + nx * j + nxy * k; let s = 0; for (let q = 0; q < 8; q++) { w[q] = D[n + E[q]]; if (w[q] < 0) s++ } if (!s || s === 8) continue
    let x = 0, y = 0, z = 0, c = 0; for (let q = 0; q < 24; q += 2) { const a = A[q], b = A[q + 1]; if (w[a] < 0 === w[b] < 0) continue; const t = w[a] / (w[a] - w[b]), g = 1 - t; x += (a & 1) * g + (b & 1) * t; y += ((a >> 1) & 1) * g + ((b >> 1) & 1) * t; z += (a >> 2) * g + (b >> 2) * t; c++ }
    x = X[i] + (X[i + 1] - X[i]) * x / c; y = Y[j] + (Y[j + 1] - Y[j]) * y / c; z = Z[k] + (Z[k + 1] - Z[k]) * z / c
    let d, gx, gy, gz; for (let v = 0; v < 2; v++) { d = f(x, y, z); gx = f(x + e, y, z) - d; gy = f(x, y + e, z) - d; gz = f(x, y, z + e) - d; const l = Math.hypot(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l; if (!v) { d = Math.max(-0.002, Math.min(0.002, d)); x -= gx * d; y -= gy * d; z -= gz * d } } // se apoya justo sobre la piel
    id[n] = P.length / 3; P.push(x, y, z); N.push(gx, gy, gz)
  }
  const S = [1, nx, nxy]
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const n = i + nx * j + nxy * k, a = D[n] < 0
    for (let q = 0; q < 3; q++) { if (a === D[n + S[q]] < 0) continue; const u = S[(q + 1) % 3], v = S[(q + 2) % 3], c = [id[n - u - v], id[n - v], id[n], id[n - u]]; if (Math.min(...c) < 0) continue; if (!a) c.reverse(); I.push(c[0], c[1], c[2], c[0], c[2], c[3]) } }
  return { P, N, I }
}
