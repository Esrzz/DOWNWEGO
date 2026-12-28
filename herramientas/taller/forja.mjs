// Forja: arma modelos por código con tablas, barras, piezas de torno y chapas, y los deja en partes del Taller 3D.
// Cada parte junta lo que tiene el mismo nombre. El color va por punto; el sombreado de los rincones queda pintado.
import * as T from 'three'
import { azar, mix, lim, suave, ruido } from '../../src/ruido.js'
import { guardarMalla } from '../../src/nucleo/malla.js'
import { sombrear } from './rincones.mjs'
import { gastar } from './gastar.mjs'
export const PI = Math.PI, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
// Materiales: rugosidad, metal, emisión
export const MADERA = [0.92, 0, 0], HIERRO = [0.5, 0.75, 0], FUNDIDO = [0.66, 0.6, 0], ACERO = [0.3, 0.85, 0], BRONCE = [0.3, 0.8, 0.03], CUERO = [0.62, 0, 0], TELA = [0.96, 0, 0], PIEDRA = [0.95, 0, 0], PINTURA = [0.48, 0.3, 0], GOMA = [0.8, 0, 0], VIDRIO = [0.12, 0, 0.05]
// Colores que se repiten
export const C = { mad: ['#6b4a2e', '#5a3d27', '#7a5836'], osc: '#38271a', viejo: '#4b3423', hie: '#5b5652', negro: '#2c2826', gris: '#7d8086', acero: '#a3adb8', bronce: '#c9a045', oxido: '#7a4a2c', rojo: '#8a3a26', soga: '#9a8058', cuero: '#6a4630' }
const lin = (c) => (Array.isArray(c) ? c : new T.Color(c).toArray())
export const tono = (c, k) => lin(c).map((v) => v * k), mezcla = (a, b, t) => { const p = lin(a), q = lin(b); return p.map((v, i) => v + (q[i] - v) * t) }

/** Lados de una pieza redonda según su radio: con 10 o más el juego la suaviza sin que se vean caras. Si trae `gira` o `exacto`, las caras son a propósito (tuercas, octógonos) o no se ven de cerca. */
const lados = (n, r) => Math.max(n, r >= 0.15 ? 22 : r >= 0.07 ? 16 : r >= 0.03 ? 12 : r >= 0.012 ? 10 : n)
/** Tinte que cambia por vuelta y no por cara: en lo redondo, una cara más clara que la otra se lee como un canto */
const vetas = (R, K, vario, cara = 0) => { let v = -1, k = 1; return (j, i, a, b) => { if (j !== v) { v = j; k = 1 - vario / 2 + R() * vario } return tono(K(a, b), k * (1 + (R() - 0.5) * vario * cara)) } }

export class Forja {
  constructor(semilla = 1) { this.semilla = semilla; this.R = azar(semilla); this.partes = []; this.M = new T.Matrix4(); this.en('madera', MADERA) }
  /** Lo que sigue va a la parte `nombre`. pos: su centro (para lo que gira). junto: no lo sombrea lo de afuera */
  en(nombre, mat = this.mat, o = {}) { this.mat = mat; this.p = this.partes.find((q) => q.nombre === nombre); if (!this.p) this.partes.push(this.p = { nombre, mat, P: [], C: [], pos: [0, 0, 0], ...o }); return this }
  /** Lo que se dibuje de madera va a la parte de su veta: `… (veta x)`. El juego estira el grano para ese lado. d: hacia dónde corre, sin contar `con`. */
  veta(d, f) {
    const p = this.p; if (this.mat[1] || this.mat[0] < 0.9 || this.mat[0] >= 0.94) return f(); const v = d.clone().transformDirection(this.M), L = [v.x, v.y, v.z].map(Math.abs), e = 'xyz'[L.indexOf(Math.max(...L))]
    const nombre = `${p.nombre} (veta ${e})`; let q = this.partes.find((o) => o.nombre === nombre); if (!q) this.partes.push(q = { ...p, nombre, P: [], C: [] }); this.p = q; f(); this.p = p; return this
  }
  /** Dibuja con un lugar y un giro propios. rot: ángulos XYZ */
  con(pos, rot, f, esc = 1) { const antes = this.M; this.M = antes.clone().multiply(new T.Matrix4().compose(V(...pos), new T.Quaternion().setFromEuler(new T.Euler(...(rot || [0, 0, 0]))), typeof esc === 'number' ? V(esc, esc, esc) : V(...esc))); f(this); this.M = antes; return this }
  azar(a, b) { return a + this.R() * (b - a) }
  de(L) { return L[Math.floor(this.R() * L.length)] }
  tri(a, b, c, ca, cb = ca, cc = ca) { const dado = this.M.determinant() < 0; for (const [q, k] of dado ? [[a, ca], [c, cc], [b, cb]] : [[a, ca], [b, cb], [c, cc]]) { const v = q.clone().applyMatrix4(this.M); this.p.P.push(v.x, v.y, v.z); this.p.C.push(...k) } }
  cuadro(a, b, c, d, ca, cb = ca, cc = ca, cd = ca) { this.tri(a, b, c, ca, cb, cc); this.tri(a, c, d, ca, cc, cd) }
  /** Une anillos de puntos (todos con la misma cantidad). col(j, i): color de cada cara. tapas: [abajo, arriba] */
  anillos(L, col, { tapas = [1, 1], cierra = true, tapaCol } = {}) {
    const n = L[0].length, m = cierra ? n : n - 1, K = typeof col === 'function' ? (j, i) => lin(col(j, i)) : () => lin(col)
    for (let j = 0; j < L.length - 1; j++) for (let i = 0; i < m; i++) { const k = (i + 1) % n; this.cuadro(L[j][i], L[j][k], L[j + 1][k], L[j + 1][i], K(j, i)) }
    for (const [s, A] of [[0, L[0]], [1, L.at(-1)]]) if (tapas[s]) { const o = A.reduce((a, q) => a.add(q), V()).divideScalar(n), c = lin(tapaCol ?? K(s ? L.length - 2 : 0, 0)); for (let i = 0; i < n; i++) { const k = (i + 1) % n; s ? this.tri(o, A[i], A[k], c) : this.tri(o, A[k], A[i], c) } }
    return this
  }
  /** Tabla con cantos rebajados y gastados, algo torcida. Se recorre por su lado más largo. mella: puntas comidas */
  tabla(...a) { const t = [a[3], a[4], a[5]], e = t.indexOf(Math.max(...t)), v = V(+(e === 0), +(e === 1), +(e === 2)); if (a[7]?.rot) v.applyEuler(new T.Euler(...a[7].rot)); this.veta(v, () => this.tabla_(...a)); return this }
  tabla_(x, y, z, w, h, d, color = C.mad[0], { rot, torcido = 1, canto, paso = 0.42, borde = 1.5, sucio = 0.16, vario = 0.22 } = {}) {
    const R = this.R, t = [w, h, d], e = t.indexOf(Math.max(...t)), u = (e + 1) % 3, v = (e + 2) % 3, L = t[e], a = t[u] / 2, b = t[v] / 2, c = canto ?? Math.min(0.013, Math.min(a, b) * 0.4), N = Math.max(1, Math.min(6, Math.round(L / paso))), br = 1 - vario / 2 + R() * vario, tin = lin(color).map((q, i) => q * br * [0.97 + R() * 0.06, 1, 0.92 + R() * 0.16][i])
    const M = new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(...(rot || [0, 0, 0]))), V(1, 1, 1)), perfil = [[a - c, -b], [a, -b + c], [a, b - c], [a - c, b], [-a + c, b], [-a, b - c], [-a, -b + c], [-a + c, -b]], j = Math.min(0.012, Math.min(a, b) * 0.2) * torcido
    const an = [], S = []; const cortes = []; for (let i = 0; i <= N; i++) cortes.push(i / N)
    for (const f of cortes) { const du = (R() - 0.5) * j, dv = (R() - 0.5) * j, en = f > 0 && f < 1; S.push(1 - sucio * (en ? R() * 0.6 : 1)); an.push(perfil.map(([p, q]) => { const o = [0, 0, 0]; o[e] = (f - 0.5) * L + (R() - 0.5) * (en ? Math.min(0.06, L * 0.1) : 0.012) * torcido; o[u] = p + du + (R() - 0.5) * j * 0.5; o[v] = q + dv + (R() - 0.5) * j * 0.5; return V(...o).applyMatrix4(M) })) }
    for (let i = 0; i < an.length - 1; i++) for (let k = 0; k < 8; k++) { const q = (k + 1) % 8, f = k % 2 ? 0.88 + R() * 0.24 : borde * (0.85 + R() * 0.35), c0 = tin.map((g) => g * f * S[i]), c1 = tin.map((g) => g * f * S[i + 1]); this.cuadro(an[i][k], an[i][q], an[i + 1][q], an[i + 1][k], c0, c0, c1, c1) }
    for (const [A, s] of [[an[0], 1], [an.at(-1), 0]]) for (let k = 1; k < 7; k++) { const col = tin.map((g) => g * 1.12); s ? this.tri(A[0], A[k + 1], A[k], col) : this.tri(A[0], A[k], A[k + 1], col) }
    return this
  }
  /** Caja metálica: recta, con el canto pulido */
  caja(x, y, z, w, h, d, color, o = {}) { return this.tabla(x, y, z, w, h, d, color, { torcido: 0.08, borde: 1.35, sucio: 0.05, vario: 0.1, paso: 2, ...o }) }
  /** Barra por una lista de puntos. r: radio, lista de radios o (t, ángulo) => radio. plano: aplasta un eje. col(t, i) */
  barra(P, ...o) { const v = (p) => (p.isVector3 ? p : V(...p)); this.veta(v(P.at(-1)).clone().sub(v(P[0])).normalize(), () => this.barra_(P, ...o)); return this }
  barra_(P, r, color, { n = 7, pasos, plano = 1, frente = [0, 0, 1], tapas = [1, 1], nudo = 0, tapaCol, vario = 0.12, gira = 0, exacto } = {}) {
    if (n > 4 && !gira && !exacto) n = lados(n, typeof r === 'function' ? r(0.5, 0) : Array.isArray(r) ? Math.max(...r) : r)
    const q = P.map((p) => (p.isVector3 ? p : V(...p))), cv = q.length > 2 ? new T.CatmullRomCurve3(q, false, 'catmullrom', 0.5) : new T.LineCurve3(q[0], q[1]), m = pasos ?? Math.max(1, (q.length - 1) * (q.length > 2 ? 3 : 1)), F = V(...frente), R = this.R, L = []
    const ra = (t, g) => { if (typeof r === 'function') return r(t, g); if (!Array.isArray(r)) return r; const x = t * (r.length - 1), i = Math.min(r.length - 2, x | 0); return mix(r[i], r[i + 1], x - i) }
    for (let j = 0; j <= m; j++) { const t = j / m, p = cv.getPoint(t), d = cv.getTangent(t), v = F.clone().addScaledVector(d, -F.dot(d)).normalize(), u = v.clone().cross(d); L.push(Array.from({ length: n }, (_, i) => { const g = i / n * 2 * PI + gira, k = ra(t, g) * (1 + (nudo ? (R() - 0.5) * nudo : 0)); return p.clone().addScaledVector(u, Math.cos(g) * k).addScaledVector(v, Math.sin(g) * k * plano) })) }
    const K = typeof color === 'function' ? color : () => color; const tinte = vetas(R, K, vario, this.mat[1] ? 0 : 0.6); return this.anillos(L, (j, i) => tinte(j, i, (j + 0.5) / m, i / n), { tapas, tapaCol })
  }
  /** Torno: perfil [[radio, alto], ...] alrededor de un eje ('x', 'y' o 'z'), desde un centro */
  torno([x, y, z], perfil, color, { eje = 'y', n = 10, tapas = [1, 1], vario = 0.1, gira = 0, radio, exacto } = {}) {
    if (!gira && !exacto) n = lados(n, Math.max(...perfil.map((q) => q[0])))
    if (perfil.at(-1)[1] < perfil[0][1]) { perfil = [...perfil].reverse(); tapas = [tapas[1], tapas[0]]; if (typeof color === 'function') { const f = color, n = perfil.length - 2; color = (j, i) => f(n - j, i) } }
    const R = this.R, pt = (r, h, g) => { const k = radio ? radio(g, h) : 1, a = Math.cos(g) * r * k, b = Math.sin(g) * r * k; return eje === 'y' ? V(x + b, y + h, z + a) : eje === 'x' ? V(x + h, y + a, z + b) : V(x + a, y + b, z + h) }
    const L = perfil.map(([r, h]) => Array.from({ length: n }, (_, i) => pt(Math.max(r, 1e-4), h, i / n * 2 * PI + gira))), K = typeof color === 'function' ? color : () => color
    const tinte = vetas(R, K, vario); return this.anillos(L, (j, i) => tinte(j, i, j, i), { tapas: tapas.map((t, s) => t && perfil[s ? perfil.length - 1 : 0][0] > 2e-4) })
  }
  /** Remache o tuerca que asoma hacia `hacia` */
  perno([x, y, z], hacia = [0, 1, 0], r = 0.009, color = C.gris, { n = 6, alto = 0.6, exacto } = {}) { if (!exacto) n = Math.max(6, n) /* hexagonal */; const q = new T.Quaternion().setFromUnitVectors(V(0, 1, 0), V(...hacia).normalize()), e = new T.Euler().setFromQuaternion(q); return this.con([x, y, z], [e.x, e.y, e.z], () => this.torno([0, 0, 0], [[r, -r * 0.3], [r, r * alto * 0.55], [r * 0.6, r * alto]], color, { n, tapas: [0, 1], gira: this.R() })) }
  /** Aro cerrado de sección redonda o rectangular: zuncho, llanta, manija */
  aro([x, y, z], R, a, b, color, { eje = 'y', n = 12, k = 4, vuelta = 1, desde = 0, vario = 0.12, forma, exacto } = {}) {
    if (vuelta === 1 && !desde && !exacto) n = lados(n, R)
    const L = [], m = vuelta === 1 ? n : n + 1; for (let j = 0; j < m; j++) { const g = desde + j / n * 2 * PI * vuelta, f = forma ? forma(g) : 1; L.push(Array.from({ length: k }, (_, i) => { const w = -(i + 0.5) / k * 2 * PI, s = k === 4 ? Math.SQRT2 : 1, r = R * f + Math.cos(w) * a * s, h = Math.sin(w) * b * s, p = Math.cos(g) * r, q = Math.sin(g) * r; return eje === 'y' ? V(x + q, y + h, z + p) : eje === 'x' ? V(x + h, y + p, z + q) : V(x + p, y + q, z + h) })) }
    if (vuelta === 1) L.push(L[0]); const R_ = this.R, K = typeof color === 'function' ? color : () => color; return this.anillos(L, (j, i) => tono(K(j, i), 1 + (R_() - 0.5) * vario * 0.4), { tapas: vuelta === 1 ? [0, 0] : [1, 1] })
  }
  /** Vueltas de soga o cuero alrededor de un mango vertical */
  vendaje([x, y0, z], y1, R, r, color, { vueltas = 6, n = 9, suelta = 0.35 } = {}) { const N = Math.round(vueltas * n), P = []; for (let i = 0; i <= N; i++) { const t = i / N, g = t * vueltas * 2 * PI, k = (typeof R === 'function' ? R(t) : R) + r * 0.55 + (this.R() - 0.5) * r * suelta; P.push(V(x + Math.sin(g) * k, mix(y0, y1, t), z + Math.cos(g) * k)) } const L = P.map((p, i) => { const g = i / N * vueltas * 2 * PI, o = V(Math.sin(g), 0, Math.cos(g)); return [[1, 0], [0, -1], [-0.7, 0], [0, 1]].map(([a, b]) => p.clone().addScaledVector(o, a * r).add(V(0, b * r * 1.15, 0))) }); return this.anillos(L, (j, i) => tono(color, (i === 0 || i === 3 ? 1.12 : 0.8) * (0.9 + this.R() * 0.2))) }
  /** Contorno de puntos [a, b] con espesor. eje: hacia dónde es el espesor */
  chapa(P, esp, color, { pos = [0, 0, 0], rot, bisel = 0, canto = 1.3 } = {}) {
    const s = T.ShapeUtils.area(P.map((q) => new T.Vector2(...q))) < 0 ? [...P].reverse() : P, tr = T.ShapeUtils.triangulateShape(s.map((q) => new T.Vector2(...q)), []), c = lin(color), cx = s.reduce((a, q) => a + q[0], 0) / s.length, cy = s.reduce((a, q) => a + q[1], 0) / s.length, ch = (q, z, k) => V(q[0] + (cx - q[0]) * k, q[1] + (cy - q[1]) * k, z), h = esp / 2, bi = Math.min(bisel, h), k = bisel ? 0.08 : 0
    return this.con(pos, rot, () => { for (const [i, j, l] of tr) { this.tri(ch(s[i], h, k), ch(s[j], h, k), ch(s[l], h, k), tono(c, 0.95 + this.R() * 0.1)); this.tri(ch(s[i], -h, k), ch(s[l], -h, k), ch(s[j], -h, k), tono(c, 0.9)) } for (let i = 0; i < s.length; i++) { const a = s[i], b = s[(i + 1) % s.length], e = tono(c, canto * (0.9 + this.R() * 0.2)); this.cuadro(ch(a, -h + bi, 0), ch(b, -h + bi, 0), ch(b, h - bi, 0), ch(a, h - bi, 0), e); if (bi) { this.cuadro(ch(a, h - bi, 0), ch(b, h - bi, 0), ch(b, h, k), ch(a, h, k), e); this.cuadro(ch(a, -h, k), ch(b, -h, k), ch(b, -h + bi, 0), ch(a, -h + bi, 0), e) } } })
  }
  /** Engranaje plano */
  engranaje([x, y, z], R, dientes, esp, color, { eje = 'z', alto = 0.16, gira = 0 } = {}) { const P = []; for (let i = 0; i < dientes; i++) for (const [a, r] of [[0.0, 1 - alto], [0.28, 1 - alto], [0.38, 1], [0.7, 1], [0.8, 1 - alto]]) { const g = (i + a) / dientes * 2 * PI + gira; P.push([Math.cos(g) * R * r, Math.sin(g) * R * r]) } return this.chapa(P, esp, color, { pos: [x, y, z], rot: eje === 'x' ? [0, PI / 2, 0] : eje === 'y' ? [PI / 2, 0, 0] : null }) }
  /** Superficie de dos caras con espesor: f(u, v, lado) da el punto (lado 0 o 1). col(u, v): color por punto */
  lamina(f, nu, nv, col, { cu, cv } = {}) {
    const U = cu || Array.from({ length: nu + 1 }, (_, i) => i / nu), W = cv || Array.from({ length: nv + 1 }, (_, i) => i / nv), a = U.length, P = [0, 1].map((s) => W.map((v) => U.map((u) => f(u, v, s)))), K = W.map((v) => U.map((u) => lin(col(u, v)))), c1 = K.map((L) => L.map((q) => tono(q, 0.92)))
    for (let j = 0; j < W.length - 1; j++) for (let i = 0; i < a - 1; i++) { const [A, B] = P; this.cuadro(A[j][i], A[j][i + 1], A[j + 1][i + 1], A[j + 1][i], K[j][i], K[j][i + 1], K[j + 1][i + 1], K[j + 1][i]); this.cuadro(B[j][i], B[j + 1][i], B[j + 1][i + 1], B[j][i + 1], c1[j][i], c1[j + 1][i], c1[j + 1][i + 1], c1[j][i + 1]) }
    const lado = (L) => { for (let i = 0; i < L.length - 1; i++) { const [j, k] = L[i], [m, n] = L[i + 1], e = tono(K[j][k], 1.25); this.cuadro(P[0][m][n], P[0][j][k], P[1][j][k], P[1][m][n], e) } }, b = W.length - 1
    lado(U.map((_, i) => [0, i])); lado(W.map((_, j) => [j, a - 1])); lado(U.map((_, i) => [b, a - 1 - i])); lado(W.map((_, j) => [b - j, 0])); return this
  }
  /** Portalámpara de hierro con su reja: el vidrio encendido lo pone el juego, a `alto` + 3 cm de `y` (ver LUZ en maquinas.js y modelos-mina.js) */
  faro([x, y, z], alto = 0) { const N = '#3a3634'; this.en('faro', HIERRO); if (alto) this.torno([x, y, z], [[0.034, -0.004], [0.034, 0.008], [0.015, 0.014], [0.015, alto]], N, { n: 7, tapas: [0, 0] }); this.torno([x, y + alto, z], [[0.03, -0.006], [0.047, 0], [0.047, 0.016], [0.04, 0.024], [0.04, 0.032]], N, { n: 9 }); for (const g of [0.5, 0.5 + PI / 2]) { const c = Math.cos(g) * 0.046, s = Math.sin(g) * 0.046, h = y + alto; this.barra([[x - c, h + 0.018, z - s], [x - c * 0.86, h + 0.062, z - s * 0.86], [x, h + 0.083, z], [x + c * 0.86, h + 0.062, z + s * 0.86], [x + c, h + 0.018, z + s]], 0.0034, N, { n: 3, pasos: 6, tapas: [0, 0] }) } return this }
  get triangulos() { return this.partes.reduce((n, p) => n + p.P.length / 9, 0) }
  /** Las partes como las guarda el Taller. rincon: hasta dónde llega la sombra pintada (m); 0, sin sombra */
  salida({ rincon = 0.12, fuerza = 0.75, sombreado = 'facetado', uso = 1, apoya = true } = {}) {
    const L = this.partes.filter((p) => p.P.length); for (const p of L) p.C0 = p.C.slice(); if (rincon) sombrear(L, rincon, fuerza); if (uso) gastar(L, { semilla: this.semilla, uso, apoya })
    return L.map((p, i) => { const M = soldar(p.P.map((v, k) => v - p.pos[k % 3]), p.C); return { id: 'p' + (i + 1), nombre: p.nombre, tipo: 'malla', params: { malla: guardarMalla(M), sombreado: p.sombreado || sombreado }, pos: p.pos, rot: [0, 0, 0], esc: [1, 1, 1], material: { color: '#ffffff', rugosidad: p.mat[0], metal: p.mat[1], emision: p.mat[2] }, ...(p.oculta ? { oculta: true } : {}) } })
  }
}
/** Junta los puntos iguales (lugar, color y lo que venga en `mas`: listas de a 4 por punto) */
export function soldar(P, Co, mas) {
  const m = new Map(), Q = [], K = [], I = [], X = mas ? mas.map(() => []) : null; for (let i = 0; i < P.length / 3; i++) { let k = ''; for (let e = 0; e < 3; e++) k += Math.round(P[i * 3 + e] * 5e4) + ',' + Math.round(Math.sqrt(lim(Co[i * 3 + e])) * 255) + ','; if (mas) for (const L of mas) for (let e = 0; e < 4; e++) k += Math.round(L[i * 4 + e] * 100) + ','; let j = m.get(k); if (j === undefined) { m.set(k, j = Q.length / 3); for (let e = 0; e < 3; e++) { Q.push(P[i * 3 + e]); K.push(Co[i * 3 + e]) } if (mas) mas.forEach((L, q) => { for (let e = 0; e < 4; e++) X[q].push(L[i * 4 + e]) }) } I.push(j) }
  const J = []; for (let t = 0; t < I.length; t += 3) if (I[t] !== I[t + 1] && I[t + 1] !== I[t + 2] && I[t] !== I[t + 2]) J.push(I[t], I[t + 1], I[t + 2]); return { P: new Float32Array(Q), C: new Float32Array(K), I: new Uint32Array(J), ...(mas ? { HI: new Uint16Array(X[0]), HW: new Float32Array(X[1]) } : {}) }
}
export { mix, lim, suave, ruido, T }
