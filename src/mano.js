// Una mano en primera persona con un hueso por falange: se cierra sobre cada mango según su grosor, y se abre, afloja o hace puño.
import * as T from 'three'
import { BASE } from './nucleo/dedos.js'
import { mallaMano } from './minero.js'
import { lim } from './ruido.js'
const G = Math.PI / 180, V = (...p) => new T.Vector3(...p), EJE_Y = V(0, 1, 0), EJE_X = V(1, 0, 0), qy = (a) => new T.Quaternion().setFromAxisAngle(EJE_Y, a), qx = (a) => new T.Quaternion().setFromAxisAngle(EJE_X, a)
/** d: cuánto se dobla cada falange de índice a meñique (grados, desde estirada). abre: separación. p: hacia dónde va cada tramo del pulgar. Para la mano derecha: -z adelante, +y del lado del pulgar, -x la palma. */
export const POSES_MANO = {
  quieta: { d: [[14, 36, 54], [21, 48, 68], [27, 57, 79], [33, 65, 88]], abre: [0.06, 0.015, -0.03, -0.09], p: [[-0.42, 0.52, -0.74], [-0.3, 0.26, -0.92], [-0.34, 0.08, -0.94]] },
  abierta: { d: [[-3, 4, 9], [-1, 7, 12], [1, 10, 16], [3, 13, 20]], abre: [0.15, 0.04, -0.08, -0.22], p: [[-0.3, 0.74, -0.6], [-0.2, 0.62, -0.76], [-0.18, 0.52, -0.84]] },
  puño: { d: [[74, 168, 232], [76, 172, 238], [77, 174, 240], [78, 174, 238]], abre: [0, 0, 0, 0], p: [[-0.72, 0.42, -0.55], [-0.8, -0.18, -0.57], [-0.2, -0.62, -0.76]] },
  /** Sosteniendo algo ancho entre las dos palmas */
  carga: { d: [[22, 42, 58], [22, 43, 60], [24, 46, 64], [27, 50, 69]], abre: [0.13, 0.04, -0.06, -0.17], p: [[-0.5, 0.62, -0.6], [-0.42, 0.42, -0.8], [-0.5, 0.24, -0.83]] },
}
/** Los 15 giros de una pose, cada uno contra el hueso anterior */
export function giros({ d, abre, p }) {
  const L = []; for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) { const g = (d[i][k] - BASE.d[i][k] - (k ? d[i][k - 1] - BASE.d[i][k - 1] : 0)) * G; L.push(qx(k ? BASE.abre[i] : abre[i]).multiply(qy(g)).multiply(qx(-BASE.abre[i]))) }
  let antes = new T.Quaternion(); for (let k = 0; k < 3; k++) { const q = new T.Quaternion().setFromUnitVectors(V(...BASE.p[k]).normalize(), V(...p[k]).normalize()); L.push(antes.clone().invert().multiply(q)); antes = q } return L
}
const hechos = {}; const pose = (n) => (hechos[n] ||= giros(POSES_MANO[n]))
/** Lo que mide un mango a cierta altura: medio ancho y centro, cortando sus caras */
export function mangoEn(obj, y) {
  let a = 9, b = -9, c = 9, d = -9; const A = V(), B = V(); obj.updateMatrixWorld(true); const M = obj.matrixWorld.clone().invert(), W = new T.Matrix4()
  obj.traverse((o) => { if (!o.isMesh) return; const p = o.geometry.attributes.position, I = o.geometry.index, n = I ? I.count : p.count; W.multiplyMatrices(M, o.matrixWorld); for (let t = 0; t < n; t += 3) for (let e = 0; e < 3; e++) { const i = I ? I.getX(t + e) : t + e, j = I ? I.getX(t + ((e + 1) % 3)) : t + ((e + 1) % 3); A.fromBufferAttribute(p, i).applyMatrix4(W); B.fromBufferAttribute(p, j).applyMatrix4(W); const u = A.y - y, v = B.y - y; if (u * v > 0 || u === v) continue; A.lerp(B, u / (u - v)); a = Math.min(a, A.x); b = Math.max(b, A.x); c = Math.min(c, A.z); d = Math.max(d, A.z) } })
  return b < a ? { r: 0.022, x: 0, z: 0 } : { r: lim((b - a + d - c) / 4, 0.012, 0.045), x: (a + b) / 2, z: (c + d) / 2 }
}
/** A qué distancia de la palma queda el eje del mango sin correr la mano */
const PALMA = 0.0212
/** Cierra los dedos sobre un mango redondo de radio r. Devuelve los giros y cuánto se corre la mano para que la palma apoye. */
export function agarre(huesos, r) {
  const H = Object.fromEntries(huesos.map((h) => [h.n, h])), corre = Math.max(0, r - PALMA), d = [], u = V(), a = V(), b = V(), q = V()
  /** Lo que hay entre un tramo y el mango */
  const libre = (a, b, rad) => { let m = 9; for (let i = 1; i <= 6; i++) { q.lerpVectors(a, b, i / 6); m = Math.min(m, Math.hypot(q.x + corre, q.z)) } return m - r - rad * 0.9 }, dedos = []
  for (let i = 0; i < 4; i++) { a.set(...H[`d${i}0`].a); let antes = 4; const D = []; for (let k = 0; k < 3; k++) { const h = H[`d${i}${k}`], largo = V(...h.b).distanceTo(V(...h.a)), tope = antes + [82, 100, 62][k]; let g = antes + [0, 8, 6][k]; for (; g < tope; g += 1) { u.set(-Math.sin((g + 1) * G), 0, -Math.cos((g + 1) * G)); b.copy(a).addScaledVector(u, largo); if (libre(a, b, h.r) < 0) break } u.set(-Math.sin(g * G), 0, -Math.cos(g * G)); b.copy(a).addScaledVector(u, largo); dedos.push([a.clone(), b.clone(), h.r]); a.copy(b); D.push(g); antes = g } d.push(D) }
  // El pulgar cierra del otro lado hasta tocar el mango o los dedos
  const A = [[-0.36, 0.62, -0.7], [-0.4, 0.42, -0.82], [-0.3, 0.24, -0.92]], B = [[-0.86, 0.36, -0.36], [-0.72, -0.16, -0.68], [0.3, -0.3, -0.9]], p = [], choca = (a, b, rad) => { if (libre(a, b, rad) < 0) return true; for (const [c, e, s] of dedos) for (let i = 1; i <= 4; i++) for (let j = 0; j <= 4; j++) if (q.lerpVectors(a, b, i / 4).distanceTo(u.lerpVectors(c, e, j / 4)) < (rad + s) * 0.86) return true; return false }
  a.set(...H.d40.a); for (let k = 0; k < 3; k++) { const h = H[`d4${k}`], largo = V(...h.b).distanceTo(V(...h.a)), dir = (t) => V(...A[k]).lerp(V(...B[k]), t).normalize(); let t = 0; for (; t < 1; t += 0.03) if (choca(a, b.copy(a).addScaledVector(dir(t + 0.03), largo), h.r)) break; const e = dir(t); p.push(e.toArray()); a.addScaledVector(e, largo) }
  return { giros: giros({ d, abre: [0.02, 0.005, -0.01, -0.025], p }), corre }
}
const Q = new T.Quaternion()
export class Mano {
  constructor(id, lado) { const { malla, huesos, datos } = mallaMano(id, lado); this.lado = lado; this.malla = malla; this.huesos = huesos; this.datos = datos; this.poner(pose('quieta')) }
  /** Dedos ya en una pose. L: 15 giros de la mano derecha; la izquierda es su espejo. */
  poner(L, k = 1) { const s = this.lado; for (let i = 0; i < 15; i++) { const q = L[i]; Q.set(q.x, q.y * s, q.z * s, q.w); if (k >= 1) this.huesos[i].quaternion.copy(Q); else this.huesos[i].quaternion.slerp(Q, k) } }
  /** Mezcla de dos poses (con nombre o ya en giros). k: cuánto de la segunda, o una función que lo dice para cada dedo (0 índice a 3 meñique, 4 pulgar) */
  entre(a, b, k, cuanto = 1) { const A = typeof a === 'string' ? pose(a) : a, B = typeof b === 'string' ? pose(b) : b; this.mez ||= A.map(() => new T.Quaternion()); for (let i = 0; i < 15; i++) this.mez[i].slerpQuaternions(A[i], B[i], typeof k === 'number' ? k : k((i / 3) | 0)); this.poner(this.mez, cuanto) }
  pose(n) { return pose(n) }
  quitar() { this.malla.skeleton.dispose(); this.malla.removeFromParent() }
}
