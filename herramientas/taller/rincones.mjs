// Oscurece los rincones: a cada punto se le mide cuánto lo tapa lo que tiene cerca y eso queda pintado en su color.
/** L: partes con P (triángulos sueltos) y C. alcance: hasta dónde mira (m). fuerza: cuánto oscurece, 0 a 1. fuera(parte): partes que no tapan. */
export function sombrear(L, alcance, fuerza, { rayos = 28, piso = 0.3 } = {}) {
  const tapan = L.filter((p) => !p.noTapa), n = tapan.reduce((a, p) => a + p.P.length / 9, 0), P = new Float32Array(n * 9); let o = 0; for (const p of tapan) { P.set(p.P, o); o += p.P.length }
  // Árbol de cajas
  const id = Uint32Array.from({ length: n }, (_, i) => i), ce = new Float32Array(n * 3); for (let t = 0; t < n; t++) for (let e = 0; e < 3; e++) ce[t * 3 + e] = (P[t * 9 + e] + P[t * 9 + 3 + e] + P[t * 9 + 6 + e]) / 3
  const nodos = [], armar = (a, b) => { const lo = [9e9, 9e9, 9e9], hi = [-9e9, -9e9, -9e9]; for (let i = a; i < b; i++) for (let v = 0; v < 9; v++) { const x = P[id[i] * 9 + v], e = v % 3; if (x < lo[e]) lo[e] = x; if (x > hi[e]) hi[e] = x } const k = nodos.length, N = { lo, hi, a, b, i: -1, d: -1 }; nodos.push(N); if (b - a > 6) { const t = hi.map((v, e) => v - lo[e]), e = t.indexOf(Math.max(...t)), S = id.subarray(a, b); S.sort((p, q) => ce[p * 3 + e] - ce[q * 3 + e]); const m = (a + b) >> 1; N.i = armar(a, m); N.d = armar(m, b) } return k }
  armar(0, n); const pila = new Int32Array(128)
  /** Lo más cercano que toca un rayo: [distancia, si lo toca de atrás] */
  const toca = (x, y, z, dx, dy, dz) => {
    let mejor = alcance, atras = false, s = 0; pila[s++] = 0; const ix = 1 / (dx || 1e-9), iy = 1 / (dy || 1e-9), iz = 1 / (dz || 1e-9)
    while (s) { const N = nodos[pila[--s]], a0 = (N.lo[0] - x) * ix, a1 = (N.hi[0] - x) * ix, b0 = (N.lo[1] - y) * iy, b1 = (N.hi[1] - y) * iy, c0 = (N.lo[2] - z) * iz, c1 = (N.hi[2] - z) * iz, t0 = Math.max(Math.min(a0, a1), Math.min(b0, b1), Math.min(c0, c1), 0), t1 = Math.min(Math.max(a0, a1), Math.max(b0, b1), Math.max(c0, c1), mejor); if (t0 > t1) continue; if (N.i >= 0) { pila[s++] = N.i; pila[s++] = N.d; continue }
      for (let i = N.a; i < N.b; i++) { const t = id[i] * 9, e1x = P[t + 3] - P[t], e1y = P[t + 4] - P[t + 1], e1z = P[t + 5] - P[t + 2], e2x = P[t + 6] - P[t], e2y = P[t + 7] - P[t + 1], e2z = P[t + 8] - P[t + 2], px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz; if (Math.abs(det) < 1e-14) continue; const f = 1 / det, tx = x - P[t], ty = y - P[t + 1], tz = z - P[t + 2], u = (tx * px + ty * py + tz * pz) * f; if (u < -1e-5 || u > 1.00001) continue; const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, v = (dx * qx + dy * qy + dz * qz) * f; if (v < -1e-5 || u + v > 1.00001) continue; const w = (e2x * qx + e2y * qy + e2z * qz) * f; if (w > 1e-5 && w < mejor) { mejor = w; atras = det < 0 } } }
    return [mejor, atras]
  }
  const D = Array.from({ length: rayos }, (_, i) => { const u = (i + 0.5) / rayos, g = i * 2.39996, r = Math.sqrt(u); return [Math.cos(g) * r, Math.sin(g) * r, Math.sqrt(1 - u)] }), memo = new Map()
  for (const p of L) for (let t = 0; t < p.P.length; t += 9) {
    const Q = p.P, ax = Q[t + 3] - Q[t], ay = Q[t + 4] - Q[t + 1], az = Q[t + 5] - Q[t + 2], bx = Q[t + 6] - Q[t], by = Q[t + 7] - Q[t + 1], bz = Q[t + 8] - Q[t + 2]; let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const l = Math.hypot(nx, ny, nz); if (l < 1e-14) continue; nx /= l; ny /= l; nz /= l
    const mx = (Q[t] + Q[t + 3] + Q[t + 6]) / 3, my = (Q[t + 1] + Q[t + 4] + Q[t + 7]) / 3, mz = (Q[t + 2] + Q[t + 5] + Q[t + 8]) / 3, K = [-1, -1, -1]
    for (let v = 0; v < 3; v++) {
      const x = Q[t + v * 3], y = Q[t + v * 3 + 1], z = Q[t + v * 3 + 2], c = [x, y, z].map((q) => Math.round(q * 4000)).join() + '|' + Math.round(nx * 5) + ',' + Math.round(ny * 5) + ',' + Math.round(nz * 5); let k = memo.get(c)
      if (k === undefined) { // un poco hacia el medio de la cara, para no salir justo del canto
        const px = x + (mx - x) * 0.04 + nx * 0.0008, py = y + (my - y) * 0.04 + ny * 0.0008, pz = z + (mz - z) * 0.04 + nz * 0.0008, s = nz >= 0 ? 1 : -1, a = -1 / (s + nz), b = nx * ny * a, X = [1 + s * nx * nx * a, s * b, -s * nx], Y = [b, s + ny * ny * a, -ny]; let tapa = 0, dentro = 0
        for (const [q, r, w] of D) { const [d, at] = toca(px, py, pz, X[0] * q + Y[0] * r + nx * w, X[1] * q + Y[1] * r + ny * w, X[2] * q + Y[2] * r + nz * w); if (at) dentro++; tapa += 1 - d / alcance }
        k = dentro > rayos * 0.45 ? -1 : tapa / rayos; memo.set(c, k) }
      K[v] = k
    }
    const bien = K.filter((k) => k >= 0), si = bien.length ? bien.reduce((a, k) => a + k, 0) / bien.length : 0.5
    for (let v = 0; v < 3; v++) { const k = Math.max(piso, 1 - fuerza * 1.35 * Math.min(1, K[v] < 0 ? si : K[v]) ** 0.85); for (let e = 0; e < 3; e++) p.C[t + v * 3 + e] *= k }
  }
}
