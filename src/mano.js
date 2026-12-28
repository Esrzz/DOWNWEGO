// Una mano en primera persona con un hueso por falange: se cierra sobre lo que haya según su forma de verdad, y se abre, afloja, hace puño o un gesto.
import * as T from 'three'
import { BASE } from './nucleo/dedos.js'
import { mallaMano } from './minero.js'
import { lim } from './ruido.js'
const G = Math.PI / 180, V = (...p) => new T.Vector3(...p), gq = (e, a) => new T.Quaternion().setFromAxisAngle(e, a), X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1)
/** Ejes de los tres tramos del pulgar como está tallado: u a lo largo, l el de doblar (igual que en herramientas/taller/mano.mjs) */
const PUL = BASE.p.map((p, k) => { const u = V(...p).normalize(), o = V(-0.45, 0.9, 0).addScaledVector(u, -V(-0.45, 0.9, 0).dot(u)).normalize().applyAxisAngle(u, BASE.tuerce * [0.5, 0.8, 1][k]); return { u, o, l: o.clone().cross(u) } })
/** d: cuánto se dobla cada falange de índice a meñique (grados, desde estirada). abre: separación. p: el pulgar, en grados desde como está tallado: cuánto se cruza sobre la palma, se separa, se tuerce y dobla sus dos falanges. Para la mano derecha: -z adelante, +y del lado del pulgar, -x la palma. */
export const POSES_MANO = {
  quieta: { d: [[12, 32, 46], [18, 43, 60], [24, 52, 72], [30, 60, 82]], abre: [0.06, 0.015, -0.03, -0.09], p: [4, -3, 6, 4, 6] },
  abierta: { d: [[-3, 3, 7], [-1, 6, 11], [1, 9, 15], [3, 12, 19]], abre: [0.15, 0.04, -0.08, -0.22], p: [-6, 20, -8, -8, -8] },
  puño: { d: [[76, 178, 238], [80, 182, 240], [83, 184, 242], [85, 183, 240]], abre: [0.025, 0.004, -0.012, -0.035], p: [55, 7, 41, 6, 36] },
  /** Sosteniendo algo ancho entre las dos palmas */
  carga: { d: [[14, 26, 36], [14, 28, 38], [15, 30, 42], [18, 34, 48]], abre: [0.13, 0.04, -0.06, -0.17], p: [16, 14, 0, -2, 4] },
  // Gestos
  ok: { d: [[46, 104, 138], [16, 32, 42], [6, 16, 24], [-2, 4, 12]], abre: [0.02, 0.0, -0.09, -0.24], p: [9, 0, 30, 10, 32] },
  senala: { d: [[-2, 4, 9], [80, 182, 240], [83, 184, 242], [85, 183, 240]], abre: [0.02, 0, -0.012, -0.035], p: [47, 9, 24, 14, 10] },
  saluda: { d: [[-5, 0, 5], [-3, 3, 8], [-1, 5, 11], [1, 9, 16]], abre: [0.17, 0.045, -0.085, -0.25], p: [-8, 24, -10, -10, -8] },
  pistola: { d: [[-3, 2, 6], [74, 170, 236], [78, 174, 240], [82, 176, 240]], abre: [0.02, 0, -0.012, -0.04], p: [-14, 42, -8, -16, -16] },
  /** Esperando que caiga algo en la mano */
  espera: { d: [[8, 20, 30], [11, 25, 37], [15, 31, 45], [20, 38, 54]], abre: [0.13, 0.035, -0.07, -0.19], p: [-5, 21, -4, 2, 4] },
  /** Dedos estirados y sueltos, para rodear algo antes de cerrar */
  floja: { d: [[30, 62, 84], [32, 65, 88], [34, 68, 92], [38, 72, 96]], abre: [0.09, 0.025, -0.045, -0.13], p: [14, 6, 14, 8, 10] },
}
const giroDedo = (i, k, dobla, abre) => gq(X, k ? BASE.abre[i] : abre).multiply(gq(Y, (dobla - (BASE.d[i][k] - (k ? BASE.d[i][k - 1] : 0))) * G)).multiply(gq(X, -BASE.abre[i]))
const giroPulgar = (k, p) => (k ? gq(PUL[k].l, p[2 + k] * G) : gq(Z, p[0] * G).multiply(gq(X, p[1] * G)).multiply(gq(PUL[0].u, p[2] * G)))
/** Los 15 giros de una pose, cada uno contra el hueso anterior */
export function giros({ d, abre, p }) { const L = []; for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) L.push(giroDedo(i, k, d[i][k] - (k ? d[i][k - 1] : 0), abre[i])); for (let k = 0; k < 3; k++) L.push(giroPulgar(k, p)); return L }
const hechos = {}; const pose = (n) => (hechos[n] ||= giros(POSES_MANO[n]))

// ---------- La forma de lo que se agarra ----------
/** Recorre los triángulos de un modelo, en sus propias medidas */
function caras(obj, f) { const A = V(), B = V(), C = V(), W = new T.Matrix4(); obj.updateMatrixWorld(true); const M = obj.matrixWorld.clone().invert(); obj.traverse((o) => { if (!o.isMesh) return; const p = o.geometry.attributes.position, I = o.geometry.index, n = I ? I.count : p.count, en = (t) => (I ? I.getX(t) : t); W.multiplyMatrices(M, o.matrixWorld); for (let t = 0; t < n; t += 3) f(A.fromBufferAttribute(p, en(t)).applyMatrix4(W), B.fromBufferAttribute(p, en(t + 1)).applyMatrix4(W), C.fromBufferAttribute(p, en(t + 2)).applyMatrix4(W)) }) }
const VU = 72, FILAS = 61, ALTO = 0.12
/** Un mango cerca de una altura: hasta dónde llega hacia cada lado, corte por corte. Sirve para cualquier perfil: torcido, con nudos, vendas o caras planas. en(x, y, z): a cuánto queda un punto de su superficie (negativo: adentro). */
export function mangoEn(obj, alto) {
  const S = [], y0 = alto - ALTO, dy = 2 * ALTO / (FILAS - 1), R = new Float32Array(FILAS * VU); caras(obj, (a, b, c) => { const m = Math.min(a.y, b.y, c.y), M = Math.max(a.y, b.y, c.y); if (M < y0 - 0.01 || m > alto + ALTO + 0.01) return; const T_ = [a.clone(), b.clone(), c.clone()]; T_.m = m; T_.M = M; S.push(T_) })
  const corte = (y, f) => { for (const t of S) { if (t.m > y || t.M < y) continue; const L = []; for (let e = 0; e < 3; e++) { const a = t[e], b = t[(e + 1) % 3], u = a.y - y, v = b.y - y; if (u * v > 0 || u === v) continue; const k = u / (u - v); L.push(a.x + (b.x - a.x) * k, a.z + (b.z - a.z) * k) } if (L.length >= 4) f(L[0], L[1], L[2], L[3]) } }
  let a = 9, b = -9, c = 9, d = -9; corte(alto, (x, z, u, w) => { a = Math.min(a, x, u); b = Math.max(b, x, u); c = Math.min(c, z, w); d = Math.max(d, z, w) }); if (b < a) { a = c = -0.022; b = d = 0.022 } const x = (a + b) / 2, z = (c + d) / 2
  for (let j = 0; j < FILAS; j++) corte(y0 + j * dy + 1e-5, (x0, z0, x1, z1) => { x0 -= x; x1 -= x; z0 -= z; z1 -= z; let g0 = Math.atan2(z0, x0), dg = Math.atan2(z1, x1) - g0; if (dg > Math.PI) dg -= 2 * Math.PI; if (dg < -Math.PI) dg += 2 * Math.PI; if (dg < 0) { g0 += dg; dg = -dg } const paso = 2 * Math.PI / VU; for (let i = Math.ceil(g0 / paso); i * paso <= g0 + dg + 1e-9; i++) { const co = Math.cos(i * paso), si = Math.sin(i * paso), dx = x1 - x0, dz = z1 - z0, den = co * dz - si * dx; if (Math.abs(den) < 1e-9) continue; const r = (x0 * dz - z0 * dx) / den, q = j * VU + ((i % VU) + VU) % VU; if (r > R[q]) R[q] = r } })
  return { r: lim((b - a + d - c) / 4, 0.012, 0.045), x, z, en(px, py, pz) { const f = lim((py - y0) / dy, 0, FILAS - 1.001), j = f | 0, t = f - j, g = (Math.atan2(pz, px) / (2 * Math.PI) + 1) * VU, i = Math.floor(g), s = g - i, A = j * VU + i % VU, B = j * VU + (i + 1) % VU; return Math.hypot(px, pz) - ((R[A] * (1 - s) + R[B] * s) * (1 - t) + (R[A + VU] * (1 - s) + R[B + VU] * s) * t) } }
}
const NP = 48, NQ = 25
/** Una piedra o cualquier cosa maciza: hasta dónde llega desde su centro en cada dirección */
export function bultoEn(geo) {
  const p = geo.attributes.position, I = geo.index, n = I ? I.count : p.count, en = (t) => (I ? I.getX(t) : t), A = V(), B = V(), C = V(), rayo = new T.Ray(), Q = V(); let mayor = 0;
  // Casi todas son de pocas caras y sin huecos: ahí la distancia a sus planos es la justa, y las aristas no quedan redondeadas
  const F = [], N = V(), pu = []; for (let i = 0; i < p.count; i++) { const q = V().fromBufferAttribute(p, i); pu.push(q); mayor = Math.max(mayor, q.length()) } let hueco = 0; for (let t = 0; t < n && F.length < 200; t += 3) { A.copy(pu[en(t)]); N.copy(pu[en(t + 1)]).sub(A).cross(B.copy(pu[en(t + 2)]).sub(A)); if (N.length() < 1e-9) continue; N.normalize(); const e = N.dot(A); if (F.some(([x, y, z, q]) => x * N.x + y * N.y + z * N.z > 0.9999 && Math.abs(q - e) < 1e-5)) continue; F.push([N.x, N.y, N.z, e]); for (const q of pu) hueco = Math.max(hueco, N.dot(q) - e) }
  if (F.length < 60 && hueco < mayor * 0.03) { const L = Float32Array.from(F.flat()); return { mayor, en(x, y, z) { let m = -9; for (let i = 0; i < L.length; i += 4) { const d = L[i] * x + L[i + 1] * y + L[i + 2] * z - L[i + 3]; if (d > m) m = d } return m } } }
  const R = new Float32Array(NP * NQ); mayor = 0; for (let j = 0; j < NQ; j++) for (let i = 0; i < NP; i++) { const f = j / (NQ - 1) * Math.PI, g = i / NP * 2 * Math.PI; rayo.direction.set(Math.sin(f) * Math.cos(g), Math.cos(f), Math.sin(f) * Math.sin(g)); let r = 0; for (let t = 0; t < n; t += 3) { A.fromBufferAttribute(p, en(t)); B.fromBufferAttribute(p, en(t + 1)); C.fromBufferAttribute(p, en(t + 2)); if (rayo.intersectTriangle(A, B, C, false, Q)) r = Math.max(r, Q.length()) } R[j * NP + i] = r; mayor = Math.max(mayor, r) }
  return { mayor, en(x, y, z) { const d = Math.hypot(x, y, z) || 1e-6, f = Math.acos(lim(y / d, -1, 1)) / Math.PI * (NQ - 1), j = Math.min(NQ - 2, f | 0), t = f - j, g = (Math.atan2(z, x) / (2 * Math.PI) + 1) * NP, i = Math.floor(g), s = g - i, a = j * NP + i % NP, b = j * NP + (i + 1) % NP; return (d - ((R[a] * (1 - s) + R[b] * s) * (1 - t) + (R[a + NP] * (1 - s) + R[b + NP] * s) * t)) * 0.93 } }
}

// ---------- Cerrar la mano ----------
const tocan = new WeakMap()
/** Puntos de la piel que pueden tocar algo: los que siguen casi solo a un hueso, uno cada 4 mm. Con los lugares de la mano derecha. */
function puntosDe(malla, lado, H) {
  const g = malla.geometry; if (tocan.has(g)) return tocan.get(g); const P = g.attributes.position, I = g.attributes.skinIndex, W = g.attributes.skinWeight, L = Array.from({ length: 16 }, () => []), M = Array.from({ length: 16 }, () => new Set())
  for (let v = 0; v < P.count; v++) { const h = I.getX(v), w = W.getX(v); if (h > 15 || w < (h ? 0.8 : 0.6)) continue; const x = P.getX(v) * lado, y = P.getY(v), z = P.getZ(v); if (!h && (x > 0.036 || z > 0.1)) continue; if (h) { const b = H[h - 1], u = PUL[h - 13], ux = b.b[0] - b.a[0], uz = b.b[2] - b.a[2], l = Math.hypot(ux, uz) || 1, o = u ? (x - b.a[0]) * u.o.x + (y - b.a[1]) * u.o.y + (z - b.a[2]) * u.o.z : ((x - b.a[0]) * -uz + (z - b.a[2]) * ux) / l; if (o > b.r * 0.35) continue } /* el dorso no toca nada */ const c = 0.0045, k = `${Math.round(x / c)},${Math.round(y / c)},${Math.round(z / c)}`; if (M[h].has(k)) continue; M[h].add(k); L[h].push(x, y, z) } const R = L.map((q) => Float32Array.from(q))
  // La tela entre el pulgar y la palma sigue a los dos: lugar, y cuánto a la palma y a cada tramo del pulgar
  const T_ = [], ya = new Set(); for (let v = 0; v < P.count; v++) { const w = [0, 0, 0, 0]; for (let e = 0; e < 4; e++) { const h = I.getComponent(v, e), k = W.getComponent(v, e); if (!h) w[0] += k; else if (h > 12 && h < 16) w[h - 12] += k } const t = w[1] + w[2] + w[3]; if (t < 0.08 || w[0] < 0.08 || w[0] + t < 0.9) continue; const x = P.getX(v) * lado, y = P.getY(v), z = P.getZ(v), c = 0.005, k = `${Math.round(x / c)},${Math.round(y / c)},${Math.round(z / c)}`; if (ya.has(k)) continue; ya.add(k); T_.push(x, y, z, ...w.map((q) => q / (w[0] + t))) } R.tela = Float32Array.from(T_)
  tocan.set(g, R); return R
}
const QA = new T.Quaternion(), P1 = V(), P2 = V(), P3 = V()
/** Baja por la cuesta de a un número por vez, con pasos cada vez más chicos */
function* buscar(f, x, paso, min, max, vueltas) { let c = f(x); const s = paso.slice(); for (let n = 0; n < vueltas; n++) { let mejora = false; for (let i = 0; i < x.length; i++) for (const g of [1, -1]) { const a = x[i]; x[i] = lim(a + g * s[i], min[i], max[i]); if (x[i] === a) continue; const e = f(x); if (e < c - 1e-9) { c = e; mejora = true; s[i] *= 1.3; break } x[i] = a } if (!mejora) { for (let i = 0; i < s.length; i++) s[i] *= 0.5; if (s[0] < 0.35) break } yield } return c }
/** Los huesos de un dedo con unos giros: dónde nace y cómo está girado cada tramo */
function cadena(H, e, Q3, S) { let q = null; for (let k = 0; k < 3; k++) { const s = S[k], h = H[e + k]; if (k) { P1.set(h.a[0] - H[e + k - 1].a[0], h.a[1] - H[e + k - 1].a[1], h.a[2] - H[e + k - 1].a[2]).applyQuaternion(S[k - 1].q); s.p.copy(S[k - 1].p).add(P1); s.q.copy(q).multiply(Q3[k]) } else { s.p.set(...h.a); s.q.copy(Q3[k]) } q = s.q; s.b.set(h.b[0] - h.a[0], h.b[1] - h.a[1], h.b[2] - h.a[2]).applyQuaternion(q).add(s.p) } }
const eslabones = () => [0, 1, 2].map(() => ({ p: V(), q: new T.Quaternion(), b: V() }))
/** Entre dos tramos (redondos): cuánto aire hay */
function entreTramos(a, b, ra, c, d, rb) { const u = P1.subVectors(b, a), v = P2.subVectors(d, c), w = P3.subVectors(a, c), A = u.dot(u), B = u.dot(v), C = v.dot(v), D = u.dot(w), E = v.dot(w), den = A * C - B * B; let s = den > 1e-12 ? lim((B * E - C * D) / den) : 0, t = lim((B * s + E) / C); s = lim((B * t - D) / A); return Math.hypot(w.x + u.x * s - v.x * t, w.y + u.y * s - v.y * t, w.z + u.z * s - v.z * t) - ra - rb }
/** Cuánto aprieta la piel (m): apoyada justo se ve flotar por el borde */
const HUNDE = 0.0006, METIDO = 90, /** La palma es blanda: se aplasta más */ BLANDA = 0.0014
/** Cierra la mano sobre una forma. en(x, y, z): distancia a su superficie, visto desde la mano derecha. La mano se arrima hasta apoyar la palma. bulto: no es un mango, el pulgar va donde caiga. desde: un cierre parecido, para llegar más rápido. Devuelve los giros y cuánto se corre la mano hacia el dorso y hacia la muñeca. */
/** Hace todo de una vez lo que `cerrarSobre` hace de a pasos */
export const deUna = (g) => { let q; while (!(q = g.next()).done); return q.value }
export function* cerrarSobre(malla, datos, lado, en, { tope = 0.06, atras = [0.002, 0.01, 0.018], bulto = false, desde } = {}) {
  let mejor = null; const va = function* (z, salto, desde) { const c = yield* cerrarEn(malla, datos, lado, (x, y, q) => en(x, y, q + z), bulto, tope, salto, desde); c.atras = z; return c }
  if (desde) { let c = yield* va(desde.atras, 2, desde.x); if (bulto) for (let aire = 0, n = 0; n < 2 && c.hondo < -0.003; n++) { aire = Math.min(0.016, aire - c.hondo * 0.8); const z = c.atras, o = yield* cerrarEn(malla, datos, lado, (x, y, q) => en(x, y, q + z), bulto, tope, 2, c.x, aire); o.atras = z; if (o.costo < c.costo) c = o; else break } return c } /* la piedra abulta donde nacen los dedos: la mano se separa un poco y vuelve a cerrar */ if (bulto) return yield* va(0, 5) /* a grandes rasgos y en un solo cuadro: el que sigue lo afina */
  for (const z of atras) { if (mejor?.costo < 125 && z > 0.01) break; const c = yield* va(z, 5); c.costo += 20 * (z / 0.01) ** 2 /* mejor contra la palma que colgado de los dedos */; if (!mejor || c.costo < mejor.costo) mejor = c } mejor = yield* va(mejor.atras, 1, mejor.x); if (mejor.costo > 250) for (const z of atras) { const c = yield* va(z, 2); if (c.costo < mejor.costo) mejor = c } /* quedó trabado: prueba de nuevo, mirando más puntos */ return mejor // primero a grandes rasgos, después fino
}
/** Cómo se acuesta la palma sobre un mango: cuánto se inclina hacia un costado y cuánto lo cruza, para que apoye la base de los cuatro dedos y no una sola. Devuelve el giro y cuánto se corre hacia el dorso. */
function* apoyar(L, en, desde, salto) {
  if (salto > 2) { const C = []; for (let i = 0; i < L.length; i += 12) C.push(L[i], L[i + 1], L[i + 2]); L = C }
  const Q_ = new T.Quaternion(), zona = L.length / 3, Z_ = new Int8Array(zona), m = [9, 9, 9, 9]; for (let i = 0; i < zona; i++) { const y = L[i * 3 + 1], z = L[i * 3 + 2]; Z_[i] = z > 0.03 ? -1 : y > 0.0215 ? 0 : y > 0 ? 1 : y > -0.021 ? 2 : 3 } let corre = 0
  const mide = (c) => { let t = 9; m.fill(9); for (let i = 0; i < zona; i++) { P1.set(L[i * 3], L[i * 3 + 1], L[i * 3 + 2]).applyQuaternion(Q_); const d = en(P1.x + c, P1.y, P1.z), k = Z_[i]; if (d < t) t = d; if (k >= 0 && d < m[k]) m[k] = d } return t }
  const f = ([g, h]) => { Q_.setFromAxisAngle(Z, g * G).multiply(QA.setFromAxisAngle(X, h * G)); for (let i = 0; i < 5; i++) corre -= (mide(corre) + BLANDA) * 1.05; mide(corre); let c = 0; for (const d of m) c += Math.min(14, (d + BLANDA) * 1000) ** 2; return c + (g / 14) ** 2 + (h / 9) ** 2 }
  const x = desde ? desde.slice() : [6, 0]; const costo = yield* buscar(f, x, [5, 4], [-14, -16], [24, 16], 14); f(x); return { x, q: Q_, corre, costo }
}
function* cerrarEn(malla, datos, lado, en, bulto, tope, salto, desde, aire = 0) {
  let costo = 0, metido = 9; const xs = [], hondos = []; const H = datos.slice(1, 16), N = puntosDe(malla, lado, H); let corre = 0, palma = null
  if (!bulto) { palma = yield* apoyar(N[0], en, desde?.palma, salto); corre = palma.corre; costo += palma.costo } else { let a = -0.03, b = tope; const L = N[0], cae = (c) => { let m = 9; for (let i = 0; i < L.length; i += 3) m = Math.min(m, en(L[i] + c, L[i + 1], L[i + 2])); return m }; for (let i = 0; i < 14; i++) { const c = (a + b) / 2; if (cae(c) < -HUNDE) a = c; else b = c } corre = (a + b) / 2 + aire }
  const G_ = V(), E = palma ? (x, y, z) => { G_.set(x, y, z).applyQuaternion(palma.q); return en(G_.x + corre, G_.y, G_.z) } : (x, y, z) => en(x + corre, y, z)
  const toca = (s, h, n) => { let m = 9; const L = N[n]; for (let i = 0; i < L.length; i += 3 * salto) { P1.set(L[i] - h.a[0], L[i + 1] - h.a[1], L[i + 2] - h.a[2]).applyQuaternion(s.q).add(s.p); const d = E(P1.x, P1.y, P1.z); if (d < m) m = d } metido = Math.min(metido, m); return m }, malo = (m, w) => { const e = (m + HUNDE) * 1000; return e < 0 ? e * e * 12 : w * Math.min(e, 14) ** 2 }
  const S = [], sale = [], sep = Math.max(0, (H[0].r + H[3].r - Math.hypot(H[0].a[1] - H[3].a[1], H[0].a[2] - H[3].a[2])) / 0.055)
  for (let i = 0; i < 4; i++) {
    const e = i * 3, s = eslabones(), Q3 = [], ab = [0.03, 0.008, -0.012, -0.035][i] + sep * [0.75, 0.25, -0.25, -0.75][i], f = ([g0, g1, g2, a]) => { metido = 9; Q3[0] = giroDedo(i, 0, g0, a * 0.01); Q3[1] = giroDedo(i, 1, g1, 0); Q3[2] = giroDedo(i, 2, g2, 0); cadena(H, e, Q3, s); return malo(toca(s[0], H[e], 1 + e), bulto ? 0.12 : 0.4) + malo(toca(s[1], H[e + 1], 2 + e), 0.8) + malo(toca(s[2], H[e + 2], 3 + e), 1.3) + ((g2 - 0.62 * g1) / 26) ** 2 + ((g0 - 38) / 60) ** 2 + ((a * 0.01 - ab) / 0.05) ** 2 }
    let mejor = null, c = 1e9; for (const x of [...(desde ? [desde[i]] : []), [20, 35, 22, ab * 100], [48, 62, 40, ab * 100], [30, 90, 50, ab * 100], ...(bulto ? [[0, 8, 5, ab * 100]] : [])]) { const ya = desde && x === desde[i]; if (desde && !ya && c < METIDO) break /* si quedó metido en lo que agarra, prueba desde otras poses */; const q = yield* buscar(f, x, ya ? [3, 3, 3, 1.5] : [12, 14, 10, 3], [bulto ? -14 : -6, 0, 0, ab * 100 - 7], [92, 108, 74, ab * 100 + 7], desde ? 30 : 14); if (q < c) { c = q; mejor = x } yield } costo += c; f(mejor); hondos.push(metido); xs.push(mejor); S.push(s); sale.push(...Q3)
  }
  // El pulgar cierra del otro lado, con la yema hacia lo que agarra, hasta tocarlo o apoyarse sobre los dedos
  const s = eslabones(), Q3 = [], yema = V(), palmas = [0, 1, 2, 3].map((i) => { const a = V(...H[i * 3].a); return [a, V(a.x * 0.5 + 0.012, a.y * 0.62, 0.075)] }), dedos = (k) => { let m = 9; for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) m = Math.min(m, entreTramos(s[k].p, s[k].b, H[12 + k].r, S[i][j].p, S[i][j].b, H[i * 3 + j].r)); if (k) for (const [a, b] of palmas) m = Math.min(m, entreTramos(s[k].p, s[k].b, H[12 + k].r, a, b, 0.0145)); return m }
  const TE = N.tela, tela = () => { let m = 0; for (let i = 0; i < TE.length; i += 7 * salto) { P2.set(TE[i], TE[i + 1], TE[i + 2]).multiplyScalar(TE[i + 3]); for (let k = 0; k < 3; k++) { const w = TE[i + 4 + k]; if (w < 0.01) continue; const h = H[12 + k]; P1.set(TE[i] - h.a[0], TE[i + 1] - h.a[1], TE[i + 2] - h.a[2]).applyQuaternion(s[k].q).add(s[k].p); P2.addScaledVector(P1, w) } m = Math.min(m, E(P2.x, P2.y, P2.z)) } return 6 * Math.min(0, (m + 0.002) * 1000) ** 2 }
  const f = (p) => { metido = 9; for (let k = 0; k < 3; k++) Q3[k] = giroPulgar(k, p); cadena(H, 12, Q3, s); let c = 0; for (let k = 0; k < 3; k++) { const m = toca(s[k], H[12 + k], 13 + k), d = dedos(k) - 0.0008; c += malo(Math.min(m, d), [0, 0.5, 1.3][k]) } hondos[4] = metido; const u = s[2]; if (!bulto) c += tela() + 60 * Math.max(0, Math.abs(P1.subVectors(u.b, u.p).normalize().y) - 0.55) ** 2 /* cruza el mango, no lo acompaña */; yema.copy(PUL[2].o).applyQuaternion(u.q); P1.addVectors(u.p, u.b).multiplyScalar(0.5); const e = 0.004, x = P1.x, d0 = E(x, P1.y, P1.z), nx = E(x + e, P1.y, P1.z) - d0, ny = E(x, P1.y + e, P1.z) - d0, nz = E(x, P1.y, P1.z + e) - d0, l = Math.hypot(nx, ny, nz) || 1; c += 7 * (1 - (yema.x * nx + yema.y * ny + yema.z * nz) / l) + (bulto ? 0 : 30 * Math.max(0, nz / l + 0.1) ** 2); return c + ((p[0] - 38) / 40) ** 2 + ((p[1] - 10) / (bulto ? 25 : 12)) ** 2 + ((p[2] - 26) / 40) ** 2 + (bulto ? ((p[3] - 16) / 34) ** 2 + ((p[4] - 22) / 34) ** 2 : ((p[3] - 32) / 7) ** 2 + ((p[4] - 32) / 7) ** 2 + (Math.max(0, 20 - p[3]) / 4) ** 2 + (Math.max(0, 20 - p[4]) / 4) ** 2) }
  let mejor = null, c = 1e9; for (const x of [...(desde ? [desde[4]] : []), [12, 4, 20, 8, 10], [40, -8, 35, 20, 25], [52, 15, 46, 24, 8], [-4, 26, 2, 0, 0], [24, 26, 6, 4, 0], [58, 24, 50, 20, 20]]) { if (!bulto && !(desde && x === desde[4])) { x[3] = x[4] = 30 } const ya = desde && x === desde[4]; if (desde && !ya && c < METIDO) break; if (!desde && c < 90 && x[1] === 26) continue /* solo si con las otras quedó metido en algo muy grueso */; const q = yield* buscar(f, x, ya ? [4, 4, 4, 4, 4] : [12, 9, 12, 12, 12], [-8, -10, 0, -4, -7], [66, 28, 52, 48, 52], desde ? 36 : 20); if (q < c) { c = q; mejor = x } yield } f(mejor); sale.push(...Q3); return { giros: sale.map((q) => q.clone()), corre, hondo: Math.min(...hondos), costo: costo + c, x: Object.assign([...xs, mejor], { palma: palma?.x }), q: palma?.q }
}
/** Agarra un mango. rueda: la mano girada alrededor de él; ladea: cuánto lo cruza en diagonal por la palma. */
export function agarre(malla, datos, lado, w, alto, rueda = 0, ladea = 0, desde) { const cr = Math.cos(rueda), sr = Math.sin(rueda), cl = Math.cos(ladea), sl = Math.sin(ladea); return deUna(cerrarSobre(malla, datos, lado, (x, y, z) => { x *= lado; const y1 = y * cl - z * sl, z1 = y * sl + z * cl; return w.en(x * cr + z1 * sr, y1 + alto, z1 * cr - x * sr) }, { desde })) }
const medidos = new WeakMap(), K = V()
/** Sostiene una o varias piedras, de a pasos (ver `deUna`): uno por vez son un par de milisegundos. L: [{ geo, p, q, s }], desde el centro de la mano; Q: el giro de la mano. propia: cierra solo sobre la primera, y con las demás apenas no se encima. */
export function sostener(malla, datos, lado, L, Q, desde, propia = false) { const B = L.map(({ geo, p, q, s }) => { let b = medidos.get(geo); if (!b) medidos.set(geo, b = bultoEn(geo)); const M = new T.Matrix4().compose(p, q, K.setScalar(s)).invert().multiply(new T.Matrix4().makeRotationFromQuaternion(Q)); return { b, e: M.elements, s, r: b.mayor } }); return cerrarSobre(malla, datos, lado, (x, y, z) => { let m = 9, sola = 0; x *= lado; for (const { b, e, s, r } of B) { const u = e[0] * x + e[4] * y + e[8] * z + e[12], v = e[1] * x + e[5] * y + e[9] * z + e[13], w = e[2] * x + e[6] * y + e[10] * z + e[14]; const otra = propia && sola++, lejos = B.length > 1 && (Math.sqrt(u * u + v * v + w * w) - r) * s * 0.93; if (lejos !== false && lejos >= (otra ? 0 : m)) continue; const d = b.en(u, v, w) * s; if (!otra || d < 0) m = Math.min(m, d) } return m }, { bulto: true, tope: 0.34, desde }) }
const Q = new T.Quaternion()
export class Mano {
  constructor(id, lado) { const { malla, huesos, ante, datos } = mallaMano(id, lado); this.lado = lado; this.malla = malla; this.huesos = huesos; this.ante = ante; this.datos = datos; this.poner(pose('quieta')) }
  /** Dedos ya en una pose. L: 15 giros de la mano derecha; la izquierda es su espejo. */
  poner(L, k = 1) { const s = this.lado; for (let i = 0; i < 15; i++) { const q = L[i]; Q.set(q.x, q.y * s, q.z * s, q.w); if (k >= 1) this.huesos[i].quaternion.copy(Q); else this.huesos[i].quaternion.slerp(Q, k) } }
  /** Mezcla de dos poses (con nombre o ya en giros). k: cuánto de la segunda, o una función que lo dice para cada dedo (0 índice a 3 meñique, 4 pulgar) */
  entre(a, b, k, cuanto = 1) { const A = typeof a === 'string' ? pose(a) : a, B = typeof b === 'string' ? pose(b) : b; this.mez ||= A.map(() => new T.Quaternion()); for (let i = 0; i < 15; i++) this.mez[i].slerpQuaternions(A[i], B[i], typeof k === 'number' ? k : k((i / 3) | 0)); this.poner(this.mez, cuanto) }
  pose(n) { return pose(n) }
  quitar() { this.malla.skeleton.dispose(); this.malla.removeFromParent() }
}
