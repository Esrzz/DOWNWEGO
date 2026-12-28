// Las menas de la roca madre: tres por bioma, pegadas a las paredes del túnel. No se gastan nunca y solo las saca un taladro automático.
// No van en el terreno ni se guardan: salen siempre de la misma cuenta, así también aparecen en las partidas ya empezadas.
import * as T from 'three'
import { R, GR } from './fisica.js'
import { TRAMO as C, POZOS, MUNDO, TUNEL, MINERALES, TALADROS } from './datos.js'
import { bajada } from './zonas.js'

/** Minerales por minuto que da una mena con el primer taladro, sin mejoras */
const POR_MINUTO = { 1: 30, 3: 30, 22: 30, 4: 20, 23: 10, 5: 10, 24: 6, 8: 4, 6: 4, 25: 4, 26: 4, 9: 3, 10: 3, 27: 3 }
/** Lo que saca por minuto un taladro con estas mejoras (D: de `taladroDe`) */
export const porMinuto = (t, D) => POR_MINUTO[t] * TALADROS[1].cada / D.cada
/** De cada piso: [bioma, desde qué z, hasta cuál, sus minerales] */
const DONDE = [
  [['tierra', -2, -7, [1, 1, 3]], ['piedra', -24, -120, [1, 3, 22]], ['arcilla', -145, -268, [3, 4, 22]]],
  [['raices', -12, -78, [4, 3, 4]], ['pizarra', -104, -170, [22, 23, 8]], ['arenisca', -198, -268, [5, 23, 8]]],
  [['geoda', -14, -122, [5, 23, 6]], ['sal', -160, -268, [24, 26, 25]]],
  [['brasa', -14, -122, [24, 9, 24]], ['cristal', -160, -268, [25, 10, 27]]]
]
const FRENTE = 0.55 /* cuánto sobresale de la pared (m) */, ALTO = 0.6 /* a la altura de la broca */
/** Todas: { n, piso, zona, t: mineral, x, y, z: al pie, en la pared; i, k: la celda donde va su taladro; r: hacia dónde mira }. y: la del piso */
export function lasMenas() {
  if (MUNDO.v < 11) return []; const L = []
  DONDE.forEach((P, piso) => P.forEach(([zona, za, zb, M], b) => M.forEach((t, j) => {
    const der = zona === 'tierra' || (j + b + piso) % 2 === 0 /* la tierra llega solo a la pared de la derecha */, corre = zona === 'tierra' ? 0 : ((j * 37 + b * 53 + piso * 71) % 11 - 5) * 0.8, k = Math.floor((za + (zb - za) * j / 2 + (j === 1 ? corre : 0)) / C)
    const x = der ? TUNEL.x1 : TUNEL.x0, i = der ? Math.round(x / C) - 2 : Math.round(x / C) + 1, z = (k + 0.5) * C; L.push({ n: L.length, piso, zona, t, x, z, y: POZOS[piso].y - 0.03 - bajada(x, z), i, k, r: der ? 1 : 3, s: der ? -1 : 1 })
  }))); return L
}
export const MENAS_MAX = DONDE.flat().reduce((n, q) => n + q[3].length, 0)

/** Cristales que salen de la pared hacia +z. Vienen con la luz pintada: brillan igual a oscuras. */
function cristales() {
  const P = [], K = [], L = new T.Vector3(0.35, 0.8, 0.5).normalize(), a = new T.Vector3(), b = new T.Vector3(), n = new T.Vector3(), q = new T.Quaternion(), E = new T.Vector3(0, 1, 0), d = new T.Vector3()
  for (const [x, y, ax, ay, r, l] of [[0, 0, 0, 0.05, 0.13, 0.52], [0.2, 0.1, 0.45, 0.2, 0.1, 0.42], [-0.21, 0.07, -0.5, 0.15, 0.105, 0.44], [0.07, 0.25, 0.1, 0.6, 0.09, 0.4], [-0.09, -0.21, -0.15, -0.5, 0.1, 0.38], [0.24, -0.16, 0.6, -0.4, 0.08, 0.32], [-0.28, -0.13, -0.7, -0.3, 0.075, 0.3], [-0.19, 0.29, -0.4, 0.65, 0.07, 0.3], [0.33, 0.27, 0.7, 0.5, 0.06, 0.24], [0.4, 0.02, 0.9, 0, 0.055, 0.22], [-0.42, 0.1, -0.9, 0.2, 0.055, 0.22], [0.02, 0.44, 0, 0.9, 0.055, 0.22]]) {
    q.setFromUnitVectors(E, d.set(ax, ay, 1).normalize()); for (const [h0, h1, r0, r1] of [[-0.12, l * 0.7, r * 0.85, r], [l * 0.7, l, r, 0]]) {
      const g = new T.CylinderGeometry(r1, r0, h1 - h0, 6, 1, true).translate(0, (h0 + h1) / 2, 0).applyQuaternion(q).translate(x, y, 0.06).toNonIndexed(), p = g.attributes.position
      for (let i = 0; i < p.count; i += 3) { d.fromBufferAttribute(p, i); a.fromBufferAttribute(p, i + 1).sub(d); b.fromBufferAttribute(p, i + 2).sub(d); n.crossVectors(a, b); if (n.lengthSq() < 1e-12) continue; const luz = 0.5 + 0.65 * Math.max(0, n.normalize().dot(L)) + (h0 > 0 ? 0.25 : 0); for (let j = 0; j < 3; j++) { P.push(p.getX(i + j), p.getY(i + j), p.getZ(i + j)); K.push(luz, luz, luz) } } g.dispose()
    }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(K, 3)); return g
}
/** El resplandor sobre la pared: un disco que se apaga hacia el borde */
function halo() {
  const P = [], K = [], N = 28; for (let i = 0; i < N; i++) { const a = i / N * 6.2832, b = (i + 1) / N * 6.2832; P.push(0, 0, 0, Math.cos(a) * 1.15, Math.sin(a) * 1.15, 0, Math.cos(b) * 1.15, Math.sin(b) * 1.15, 0); K.push(0.5, 0.5, 0.5, 0, 0, 0, 0, 0, 0) }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(K, 3)); return g
}
export class Menas {
  constructor(f, escena, terreno) {
    this.t = terreno; this.L = lasMenas(); this.reloj = 0; if (!this.L.length) return
    const n = this.L.length, M = new T.Matrix4(), Q = new T.Quaternion(), EJE = new T.Vector3(0, 1, 0), V = new T.Vector3(), U = new T.Vector3(1, 1, 1), K = new T.Color(), BLANCO = new T.Color('#fff')
    this.mat = new T.MeshBasicMaterial({ vertexColors: true }); this.matH = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }); this.cri = new T.InstancedMesh(cristales(), this.mat, n); this.hal = new T.InstancedMesh(halo(), this.matH, n)
    this.L.forEach((m, i) => {
      Q.setFromAxisAngle(EJE, -m.r * Math.PI / 2); K.set(m.t === 1 ? '#7d8fc4' /* el carbón es negro: no brillaría */ : MINERALES[m.t].color).lerp(BLANCO, 0.12); const lum = Math.max(K.r, K.g, K.b); K.multiplyScalar(1.35 / Math.max(0.3, lum))
      this.cri.setMatrixAt(i, M.compose(V.set(m.x + m.s * 0.06, m.y + ALTO, m.z), Q, U)); this.cri.setColorAt(i, K); this.hal.setMatrixAt(i, M.compose(V.set(m.x + m.s * 0.24, m.y + ALTO, m.z), Q, U)); this.hal.setColorAt(i, K)
      f.mundo.createCollider(R.ColliderDesc.cuboid(0.16, 0.3, 0.3).setTranslation(m.x + m.s * 0.2, m.y + ALTO, m.z).setCollisionGroups(GR.fijo))
    }); this.hal.renderOrder = 2; for (const q of [this.cri, this.hal]) { q.frustumCulled = false; escena.add(q) }
  }
  /** La mena que está cerca de un punto, o null */
  cerca(x, y, z, r = 2) { let c = null; for (const m of this.L) { const d = Math.hypot(m.x - x, m.z - z); if (d < r && Math.abs(m.y + ALTO - y) < 2) { c = m; r = d } } return c }
  /** La de un taladro automático puesto en esa celda */
  de(i, k, y) { return this.L.find((m) => m.i === i && m.k === k && Math.abs(m.y - y) < 1) || null }
  /** ¿Ya se cavó hasta ella? */
  vista(m) { return this.t.valor(m.x + m.s * (FRENTE + 0.1), m.y + ALTO, m.z) > 0.02 }
  /** Laten despacio */
  latir(dt) { if (!this.L.length) return; this.reloj += dt; const k = 0.88 + 0.16 * Math.sin(this.reloj * 1.9); this.mat.color.setScalar(k); this.matH.color.setScalar(k) }
}
