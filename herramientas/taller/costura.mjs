// Arma mallas a mano: tubos con anillos y paños sobre una superficie. Sirve para el minero y sus manos.
import * as T from 'three'
import { hash3 } from '../../src/ruido.js'
export const TELA = [0.94, 0, 0], CUERO = [0.62, 0, 0], PIEL = [0.62, 0.05, 0], METAL = [0.36, 0.8, 0], PELO = [0.7, 0, 0], VIDRIO = [0.12, 0, 0]
const V = (p) => new T.Vector3(...p), cat = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t)
/** Valor suave a lo largo de una lista, t de 0 a 1 */
export const curva = (L, t) => { const x = Math.min(Math.max(t, 0), 1) * (L.length - 1), i = Math.min(L.length - 2, Math.floor(x)), f = x - i, q = (k) => L[Math.min(L.length - 1, Math.max(0, k))]; return Array.isArray(L[0]) ? L[0].map((_, e) => cat(q(i - 1)[e], q(i)[e], q(i + 1)[e], q(i + 2)[e], f)) : cat(q(i - 1), q(i), q(i + 1), q(i + 2), f) }

/** Un triángulo sin área no se ve, pero su normal da cero y ensucia la imagen */
const conArea = (p, i) => { const a = p[i + 3] - p[i], b = p[i + 4] - p[i + 1], c = p[i + 5] - p[i + 2], d = p[i + 6] - p[i], e = p[i + 7] - p[i + 1], f = p[i + 8] - p[i + 2]; return Math.hypot(b * f - c * e, c * d - a * f, a * e - b * d) > 2e-10 }
export class Costura {
  constructor(huesos) { this.h = huesos; this.p = []; this.c = []; this.f = []; this.i = []; this.w = []; this.n = 0; this.lisa = { p: [], n: [], c: [], f: [], i: [], w: [] }; this.tinta = new Map() }
  color(c) { if (typeof c !== 'string') return c; if (!this.tinta.has(c)) { const k = new T.Color(c); this.tinta.set(c, [k.r, k.g, k.b]) } return this.tinta.get(c) }
  tri(a, b, c, col, inf, w) {
    if (a.distanceToSquared(b) < 1e-11 || b.distanceToSquared(c) < 1e-11 || a.distanceToSquared(c) < 1e-11) return
    const k = inf === PIEL ? 1 : 0.95 + hash3(this.n++, 3, 7) * 0.1; col = this.color(col)
    for (const q of [a, b, c]) { this.p.push(q.x, q.y, q.z); this.c.push(col[0] * k, col[1] * k, col[2] * k); this.f.push(...inf); if (this.h) { const L = typeof w === 'function' ? w(q) : w, s = [0, 0, 0, 0], v = [1, 0, 0, 0]; L.forEach(([n, x], j) => { s[j] = this.h[n]; v[j] = x }); this.i.push(...s); this.w.push(...v) } }
  }
  cuadro(a, b, c, d, ...r) { a.distanceToSquared(c) <= b.distanceToSquared(d) ? (this.tri(a, b, c, ...r), this.tri(a, c, d, ...r)) : (this.tri(a, b, d, ...r), this.tri(b, c, d, ...r)) }
  /** Paño: punto(u, v, o) da un lugar de la superficie corrido o metros hacia afuera. solo(u, v): qué cuadritos van. */
  pano(punto, [u0, u1, nu], [v0, v1, nv], { grosor = 0, col, inf = TELA, w, solo, abierto = grosor === 0, base = -0.003, fondo = false }) {
    const G = typeof grosor === 'function' ? grosor : () => grosor, U = (i) => u0 + (u1 - u0) * i / nu, Z = (j) => v0 + (v1 - v0) * j / nv, A = [], B = [], C = (i, j) => (typeof col === 'function' ? col(U(i + 0.5), Z(j + 0.5)) : col)
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = U(i), v = Z(j); A.push(punto(u, v, G(u, v))); if (!abierto) B.push(punto(u, v, base)) }
    const id = (i, j) => i + (nu + 1) * j, si = (i, j) => i >= 0 && j >= 0 && i < nu && j < nv && (!solo || solo(U(i + 0.5), Z(j + 0.5)))
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { if (!si(i, j)) continue; const a = id(i, j), b = id(i + 1, j), c = id(i + 1, j + 1), d = id(i, j + 1), r = [C(i, j), inf, w]
      this.cuadro(A[a], A[b], A[c], A[d], ...r); if (abierto) continue; if (fondo) this.cuadro(B[d], B[c], B[b], B[a], ...r)
      if (!si(i, j - 1)) this.cuadro(B[a], B[b], A[b], A[a], ...r); if (!si(i, j + 1)) this.cuadro(A[d], A[c], B[c], B[d], ...r); if (!si(i - 1, j)) this.cuadro(B[d], B[a], A[a], A[d], ...r); if (!si(i + 1, j)) this.cuadro(A[b], B[b], B[c], A[c], ...r) }
    return this
  }
  /** Como el paño, pero cortado justo donde reg(u, v) vale 0: bordes limpios para pelo, barba y pintura */
  recorte(punto, [u0, u1, nu], [v0, v1, nv], reg, { grosor, col, inf = TELA, w, base = -0.002 }) {
    const N = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = u0 + (u1 - u0) * i / nu, v = v0 + (v1 - v0) * j / nv; N.push({ u, v, r: reg(u, v) }) }
    const P = (q) => (q.p ||= punto(q.u, q.v, grosor(q.u, q.v))), id = (i, j) => N[i + (nu + 1) * j]
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = id(i, j), b = id(i + 1, j), c = id(i + 1, j + 1), d = id(i, j + 1), cc = col(u0 + (u1 - u0) * (i + 0.5) / nu, v0 + (v1 - v0) * (j + 0.5) / nv)
      for (const t of [[a, b, c], [a, c, d]]) { const L = [], X = []; for (let k = 0; k < 3; k++) { const p = t[k], q = t[(k + 1) % 3]; if (p.r > 0) L.push(p); if (p.r > 0 !== q.r > 0) { const f = p.r / (p.r - q.r), m = { u: p.u + (q.u - p.u) * f, v: p.v + (q.v - p.v) * f, r: 0 }; L.push(m); X.push(p.r > 0 ? [0, m] : [1, m]) } }
        for (let k = 1; k + 1 < L.length; k++) this.tri(P(L[0]), P(L[k]), P(L[k + 1]), cc, inf, w)
        if (X.length === 2 && base !== null) { const s = X.find((x) => !x[0])[1], e = X.find((x) => x[0])[1], S = punto(s.u, s.v, base), E = punto(e.u, e.v, base); this.cuadro(P(e), P(s), S, E, cc, inf, w) } } }
    return this
  }
  /** porLugar: w recibe el lugar de cada punto, y no t. */
  /** Tubo por una lista de puntos. a y b: radios (o listas). bulto(ang, t): cuánto se infla. w(t): huesos. */
  tubo(P, a, b, { n = 8, pasos, frente = [0, 0, 1], col, inf = TELA, w, porLugar, bulto, punta = [1, 1], cuadrado = 2 }) {
    const m = pasos ?? P.length - 1, R = (r, t) => (Array.isArray(r) ? curva(r, t) : r), an = [], F = V(frente), cs = []; let t0 = 0, t1 = 1
    const anillo = (t, k, corre = 0) => {
      const p = V(curva(P, t)), q = V(curva(P, Math.min(1, t + 0.02))).sub(V(curva(P, Math.max(0, t - 0.02)))).normalize(), v = F.clone().addScaledVector(q, -F.dot(q)).normalize(), u = v.clone().cross(q); p.addScaledVector(q, corre); cs.push(p)
      an.push({ t, p, r: Array.from({ length: n }, (_, i) => { const g = (i / n) * 2 * Math.PI, c = Math.cos(g), s = Math.sin(g), z = cuadrado === 2 ? 1 : (Math.abs(c) ** cuadrado + Math.abs(s) ** cuadrado) ** (-1 / cuadrado), B = (bulto ? bulto(g, t) : 1) * k * z; return p.clone().addScaledVector(u, c * R(a, t) * B).addScaledVector(v, s * R(b, t) * B) }) })
    }
    const ra = Math.min(R(a, 0), R(b, 0)), rb = Math.min(R(a, 1), R(b, 1)); if (punta[0]) { anillo(0, 0.62, -ra * 0.55 * punta[0]) } for (let i = 0; i <= m; i++) anillo(t0 + (t1 - t0) * i / m, 1); if (punta[1]) anillo(1, 0.62, rb * 0.55 * punta[1])
    if (porLugar && typeof w !== 'function') porLugar = false; const W = (t) => (porLugar ? null : typeof w === 'function' ? w(t) : w), C = (t, g) => (typeof col === 'function' ? col(t, g) : col)
    for (let j = 0; j < an.length - 1; j++) for (let i = 0; i < n; i++) { const A = an[j], B = an[j + 1], k = (i + 1) % n, cc = C((A.t + B.t) / 2, (i + 0.5) / n * 6.2832), wa = this.h && W(A.t), wb = this.h && W(B.t), pesos = this.h && (porLugar ? w : (q) => (q === A.r[i] || q === A.r[k] ? wa : wb)); this.cuadro(A.r[i], A.r[k], B.r[k], B.r[i], cc, inf, pesos) }
    const X = an[0], Y = an.at(-1); for (let i = 0; i < n; i++) { const k = (i + 1) % n; this.tri(X.p.clone(), X.r[k], X.r[i], C(0, 0), inf, this.h && (porLugar ? w : W(0))); this.tri(Y.p.clone(), Y.r[i], Y.r[k], C(1, 0), inf, this.h && (porLugar ? w : W(1))) }
    return this
  }
  bola([x, y, z], [a, b, c], { nu = 10, nv = 7, ...o }) { return this.pano((u, v) => new T.Vector3(x + Math.sin(u) * Math.cos(v) * a, y + Math.sin(v) * b, z + Math.cos(u) * Math.cos(v) * c), [-Math.PI, Math.PI, nu], [-Math.PI / 2, Math.PI / 2, nv], o) }
  /** Suma algo tallado (ver tallado.js). lugar(x, y, z): dónde va cada punto. pinta(x, y, z, n): color. inf(x, y, z). w: huesos, una función del lugar o { porPunto }. */
  tallada({ P, N, I }, { lugar, pinta, inf, w }) {
    const L = this.lisa, n = P.length / 3, Q = [], C = [], F = []; for (let v = 0; v < n; v++) { const a = P[v * 3], b = P[v * 3 + 1], c = P[v * 3 + 2]; Q.push(lugar ? lugar(a, b, c) : [a, b, c]); C.push(pinta(a, b, c, N[v * 3], N[v * 3 + 1], N[v * 3 + 2])); F.push(typeof inf === 'function' ? inf(a, b, c) : inf) }
    const de = (L) => { const s = [0, 0, 0, 0], x = [0, 0, 0, 0]; if (this.h) L.forEach(([h, k], j) => { s[j] = this.h[h]; x[j] = k }); return [s, x] }, fijo = typeof w === 'function' || w?.porPunto ? null : de(w), W = fijo ? null : w.porPunto ? w.porPunto.map(de) : Q.map(([a, b, c]) => de(w(new T.Vector3(a, b, c))))
    for (const v of I) { L.p.push(...Q[v]); L.n.push(N[v * 3], N[v * 3 + 1], N[v * 3 + 2]); L.c.push(...C[v]); L.f.push(...F[v]); if (this.h) { const [s, x] = fijo || W[v]; L.i.push(...s); L.w.push(...x) } } return this
  }
  /** Dónde va la costura, para mover después solo lo que se sume */
  marca() { return [this.p.length, this.lisa.p.length] }
  /** Corre todo lo cosido desde una marca */
  mover([desde, liso], M) { const L = this.lisa, q = new T.Vector3(), R3 = new T.Matrix3().setFromMatrix4(M); for (let i = liso; i < L.p.length; i += 3) { q.fromArray(L.p, i).applyMatrix4(M).toArray(L.p, i); q.fromArray(L.n, i).applyMatrix3(R3).normalize().toArray(L.n, i) }
    if (M.determinant() < 0) for (let t = liso; t < L.p.length; t += 9) { for (const k of ['p', 'n', 'c', 'f']) for (let e = 0; e < 3; e++) { const a = t + 3 + e, b = a + 3; [L[k][a], L[k][b]] = [L[k][b], L[k][a]] } if (L.i.length) for (const k of ['i', 'w']) for (let e = 0; e < 4; e++) { const a = t / 3 * 4 + 4 + e, b = a + 4; [L[k][a], L[k][b]] = [L[k][b], L[k][a]] } } // los huesos también, o la piel se abre al doblar
     const v = new T.Vector3(); for (let i = desde; i < this.p.length; i += 3) { v.fromArray(this.p, i).applyMatrix4(M); this.p[i] = v.x; this.p[i + 1] = v.y; this.p[i + 2] = v.z }
    if (M.determinant() < 0) for (let t = desde / 9; t < this.p.length / 9; t++) for (const [L, k] of [[this.p, 3], [this.i, 4], [this.w, 4]]) if (L.length) for (let e = 0; e < k; e++) { const a = (t * 3 + 1) * k + e, b = a + k; [L[a], L[b]] = [L[b], L[a]] }
    return this }
  /** Lo cosido, separado por material: [{ inf, P, C, HI, HW }] con triángulos sueltos */
  separar() {
    const M = new Map(), L = this.lisa; for (const [p, c, f, h, w] of [[this.p, this.c, this.f, this.i, this.w], [L.p, L.c, L.f, L.i, L.w]]) for (let t = 0; t < p.length / 9; t++) { if (!conArea(p, t * 9)) continue; const inf = f.slice(t * 9, t * 9 + 3), k = inf.join(); let q = M.get(k); if (!q) M.set(k, q = { inf, P: [], C: [], HI: [], HW: [] }); for (let e = 0; e < 9; e++) { q.P.push(p[t * 9 + e]); q.C.push(c[t * 9 + e]) } if (this.h) for (let e = 0; e < 12; e++) { q.HI.push(h[t * 12 + e]); q.HW.push(w[t * 12 + e]) } }
    return [...M.values()]
  }
}
