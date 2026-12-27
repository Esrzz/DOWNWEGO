// Saca del dibujo lo que no puede verse ni hacer sombra visible. No cambia la imagen: todo lo que descarta es porque no llega a lo que se ve.
import * as T from 'three'
import { MAT } from './modelos.js'
import { crearMaterial } from './material.js'
const LEJOS = new T.Vector3(0, 1e6, 0), S = new T.Sphere(), V = new T.Vector3(), M = new T.Matrix4(), CJ = new T.Box3(), DIRS = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0], [0, -1, 0]] // en el orden de three
/** Lo que se aleja un punto visible del que se consulta en el mapa de sombras (corrimiento por la normal y borde difuso) */
const MARGEN = 0.25
/** Con la luz y los ojos por debajo de esta altura, lo que está entero por encima no puede hacerle sombra a nada de la mina: queda fuera de cualquier línea entre dos puntos de abajo */
export const BAJO = -0.4

/** El segundo piso del galpón: por dónde está abierto [x0, x1, z0, z1]. Lo llena `crearLosa`; sin huecos no hay segundo piso. */
export const ENTREPISO = { huecos: null, y: 0, x0: 0, x1: 0, z0: 0, z1: 0 }
/** ¿Las tablas del segundo piso tapan esta caja entera desde p? Lo del otro lado solo se ve, o hace sombra, a través de un hueco: se mira dónde corta al piso todo lo que va de p a la caja. */
export function tapado(c, p) {
  const { huecos, y, x0, x1, z0, z1 } = ENTREPISO; if (!huecos || (p.y > y ? c.max.y > y : c.min.y < y) || Math.abs(p.y - y) < 0.05 || p.x < x0 || p.x > x1 || p.z < z0 || p.z > z1 || c.min.x < x0 - MARGEN || c.max.x > x1 + MARGEN || c.min.z < z0 - MARGEN || c.max.z > z1 + MARGEN) return false
  const t = (y - p.y) / (c.min.y - p.y), s = (y - p.y) / (c.max.y - p.y), a = c.min.x - p.x, b = c.max.x - p.x, d = c.min.z - p.z, e = c.max.z - p.z, X0 = p.x + Math.min(a * t, a * s) - MARGEN, X1 = p.x + Math.max(b * t, b * s) + MARGEN, Z0 = p.z + Math.min(d * t, d * s) - MARGEN, Z1 = p.z + Math.max(e * t, e * s) + MARGEN
  for (const h of huecos) if (h[1] > X0 && h[0] < X1 && h[3] > Z0 && h[2] < Z1) return false
  return true
}

/** Sombra de una luz de punto que solo dibuja las caras que se ven y, en cada una, lo que está entre la luz y lo que se ve.
    Las cosas dibujadas de a muchas llevan su caja en `caja` (ver `Cajas`); `arriba` es lo que está entero sobre el piso del galpón. */
export class SombraPunto extends new T.PointLight().shadow.constructor {
  constructor(cam) { super(); this.cam = cam; this.caras = []; this.vista = new T.Frustum(); this.esq = Array.from({ length: 8 }, () => new T.Vector3()); this.o = new T.Vector3(); this.bolsa = []; this.raiz = null; const F = this._frustum, toca = F.intersectsObject; F.intersectsObject = (o) => (o.caja ? F.intersectsBox(o.caja) : toca.call(F, o)) }
  /** three lo pide una vez por cuadro, antes de dibujar las caras: acá se elige cuáles */
  getViewportCount() {
    const c = this.cam, l = this.luz, far = l.distance, L = this.caras; L.length = 0; this.o.setFromMatrixPosition(l.matrixWorld); this.vista.setFromProjectionMatrix(M.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)); this.bajo = this.o.y < BAJO && c.matrixWorld.elements[13] < BAJO
    // Hasta donde llega la luz: más lejos no hay sombra que ver
    const hasta = V.setFromMatrixPosition(c.matrixWorld).distanceTo(this.o) + far, z = Math.min(c.far, hasta), h = Math.tan(c.fov * Math.PI / 360) / c.zoom * z, w = h * c.aspect; this.esq.forEach((e, i) => (i < 4 ? e.set(i & 1 ? w : -w, i & 2 ? h : -h, -z) : e.set(0, 0, 0)).applyMatrix4(c.matrixWorld).sub(this.o))
    for (const p of this.vista.planes) { const d = p.distanceToPoint(this.o); p.constant += MARGEN + Math.max(0, -d) } // entre la luz y lo que se ve: el plano se corre hasta incluir la luz
    DIRS.forEach((d, i) => { for (let e = 0; e < 3; e++) { if (d[e]) { if (this.esq.every((q) => q.getComponent(e) * d[e] < -MARGEN)) return; continue } for (const s of [1, -1]) if (this.esq.every((q) => q.getComponent(e) * s > (q.x * d[0] + q.y * d[1] + q.z * d[2]) * 1.06 + MARGEN)) return } L.push(i) }); if (L.length) this.reunir(); return L.length
  }
  /** three recorre la escena entera por cada cara. Para cuando dibuja las sombras ya eligió lo que se ve, así que mientras tanto se le deja a mano solo lo que está al alcance de la luz. */
  reunir() { this.devolver(); let r = this.luz; while (r.parent) r = r.parent; const B = this.bolsa; B.length = 0; for (const o of r.children) this.junta(o); this.raiz = r; this.hijos = r.children; r.children = B }
  junta(o) { if (!o.visible) return; const h = o.children; if (!o.isMesh || (h.length && !o.castShadow)) { for (const q of h) this.junta(q); return } if (h.length || (o.castShadow && (!o.frustumCulled || this.sirve(o)))) this.bolsa.push(o) }
  /** Después de cada cuadro, la escena vuelve a estar completa */
  devolver() { if (this.raiz) { this.raiz.children = this.hijos; this.raiz = null } }
  getViewport(n) { return this._viewports[this.caras[n]] }
  updateMatrices(l, n) { super.updateMatrices(l, this.caras[n]) }
  sirve(o) {
    if (this.bajo && o.arriba) return false; const c = o.caja; if (c) { if (c.distanceToPoint(this.o) > this.luz.distance || (o.justa && tapado(c, this.o))) return false; return this.vista.intersectsBox(c) }
    const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); S.copy(g.boundingSphere).applyMatrix4(o.matrixWorld); return S.distanceToPoint(this.o) < this.luz.distance && this.vista.intersectsSphere(S)
  }
}
/** Parte una malla que no se mueve en pedazos de unos `lado` metros, cada uno con su bola: así cada cara de la sombra y cada vista dibujan solo lo que les toca. quieta: está en el origen, así que su caja vale tal cual. Los pedazos comparten los datos: se ordenan los triángulos una vez y cada uno usa un tramo. corre: para que una torre angosta parada en el origen no quede cortada en cuatro a lo largo. */
export function enPartes(malla, lado, quieta, corre = 0) {
  const g = malla.geometry, P = g.attributes.position.array, n = P.length / 9, por = new Map(), G = new T.Group(); for (let t = 0; t < n; t++) { const o = t * 9, c = (e) => Math.floor((P[o + e] + P[o + e + 3] + P[o + e + 6]) / 3 / lado + corre) + 512, k = (c(0) * 1024 + c(1)) * 1024 + c(2); let L = por.get(k); if (!L) por.set(k, L = []); L.push(t) }
  const orden = [...por.values()], A = {}; for (const [k, a] of Object.entries(g.attributes)) { const v = new a.array.constructor(a.array.length), w = a.itemSize * 3, S0 = a.array; let q = 0; for (const L of orden) for (const t of L) for (let i = t * w, n = i + w; i < n; i++) v[q++] = S0[i]; A[k] = new T.BufferAttribute(v, a.itemSize, a.normalized); g.setAttribute(k, A[k]) }
  let i = 0; const B = new T.Box3(), p = A.position.array; for (const L of orden) {
    const h = new T.BufferGeometry(), fin = i + L.length * 3; for (const k in A) h.setAttribute(k, A[k]); h.setDrawRange(i, L.length * 3); B.makeEmpty(); for (let v = i * 3; v < fin * 3; v += 3) B.expandByPoint(V.set(p[v], p[v + 1], p[v + 2])); h.boundingBox = B.clone(); h.boundingSphere = B.getBoundingSphere(new T.Sphere()); i = fin
    const m = new T.Mesh(h, malla.material); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; m.alto0 = B.min.y; if (quieta) m.caja = h.boundingBox; G.add(m)
  }
  G.geometry = g; G.soltar = () => { g.dispose(); for (const m of G.children) m.geometry.dispose() }; return G
}
/** Si un material pasa de una malla común a una dibujada de a muchas, three rearma los datos de su programa en cada cambio (medio milisegundo por cuadro). Por eso las de a muchas llevan el suyo, igual al de las demás: el programa de la placa es el mismo. */
const APARTE = {}, separar = (o) => { const k = o.isSkinnedMesh ? 'huesos' : o.instanceColor ? 'color' : 'muchas'; if (o.material === MAT) o.material = APARTE[k] ||= crearMaterial(); if (o.castShadow) o.customDistanceMaterial = APARTE['sombra' + (k === 'huesos')] ||= new T.MeshDistanceMaterial() }
/** Dónde están, todas juntas, las cosas que se dibujan de a muchas: así se saltean cuando no hay ninguna a la vista */
export class Cajas {
  constructor(escena) { this.L = []; escena.traverse((o) => { if (o.isInstancedMesh && o.castShadow) this.sumar(o); else if (o.isInstancedMesh || o.isSkinnedMesh) separar(o) }) }
  sumar(o) { separar(o); o.n0 = -1; o.caja = new T.Box3(); o.boundingSphere = new T.Sphere(); this.L.push(o) }
  /** ojo: desde dónde se mira */
  medir(ojo) {
    for (const o of this.L) {
      const n = o.count, at = o.instanceMatrix, g = o.geometry; if (!n) { if (o.n0) { o.n0 = 0; o.caja.min.copy(o.caja.max.copy(LEJOS)); o.boundingSphere.set(LEJOS, 0); o.arriba = o.frustumCulled = true } continue } /* vacía: que three no la prepare para nada */ if (!o.visible || (o.v0 === at.version && o.a0 === at && o.n0 === n && o.g0 === g)) continue; o.v0 = at.version; o.a0 = at; o.n0 = n; o.g0 = g; if (o.justa) { this.justa(o); continue } if (!g.boundingSphere) g.computeBoundingSphere()
      const a = at.array, r = g.boundingSphere.radius + g.boundingSphere.center.length(); let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9, s = 0
      const fijos = o.van && at === o.todas ? o.van.length : 0; for (let i = fijos * 16, e = n * 16; i < e; i += 16) { const x = a[i + 12], y = a[i + 13], z = a[i + 14]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; for (let k = 0; k < 12; k += 4) { const q = a[i + k] ** 2 + a[i + k + 1] ** 2 + a[i + k + 2] ** 2; if (q > s) s = q } }
      const m = r * Math.sqrt(s) * 1.01; o.caja.min.set(x0 - m, y0 - m, z0 - m); o.caja.max.set(x1 + m, y1 + m, z1 + m); if (fijos) o.caja.union(o.fijos.caja) /* los que no se mueven ya están medidos: ver quietos.js */; o.caja.getBoundingSphere(o.boundingSphere); o.arriba = o.caja.min.y > BAJO; o.frustumCulled = true
    }
    for (const o of this.L) if (o.justa && o.n0 > 0) { const no = tapado(o.caja, ojo); if (no !== o.tapada) { o.tapada = no; no ? o.boundingSphere.set(LEJOS, 0) : o.caja.getBoundingSphere(o.boundingSphere) } }
  }
  /** Las que son pocas y no se mueven (`justa`), con su caja exacta: así se sabe de qué lado del segundo piso están */
  justa(o) { const g = o.geometry; if (!g.boundingBox) g.computeBoundingBox(); o.caja.makeEmpty(); for (let i = 0; i < o.count; i++) o.caja.union(CJ.copy(g.boundingBox).applyMatrix4(M.fromArray(o.instanceMatrix.array, i * 16))); o.tapada = null; o.arriba = o.caja.min.y > BAJO; o.frustumCulled = true }
}
