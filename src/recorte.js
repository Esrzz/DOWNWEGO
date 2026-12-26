// Saca del dibujo lo que no puede verse ni hacer sombra visible. No cambia la imagen: todo lo que descarta es porque no llega a lo que se ve.
import * as T from 'three'
const S = new T.Sphere(), V = new T.Vector3(), M = new T.Matrix4(), DIRS = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0], [0, -1, 0]] // en el orden de three
/** Lo que se aleja un punto visible del que se consulta en el mapa de sombras (corrimiento por la normal y borde difuso) */
const MARGEN = 0.25
/** Con la luz y los ojos por debajo de esta altura, lo que está entero por encima no puede hacerle sombra a nada de la mina: queda fuera de cualquier línea entre dos puntos de abajo */
export const BAJO = -0.4

/** Sombra de una luz de punto que solo dibuja las caras que se ven y, en cada una, lo que está entre la luz y lo que se ve.
    Las cosas dibujadas de a muchas llevan su caja en `caja` (ver `Cajas`); `arriba` es lo que está entero sobre el piso del galpón. */
export class SombraPunto extends new T.PointLight().shadow.constructor {
  constructor(cam) { super(); this.cam = cam; this.caras = []; this.vista = new T.Frustum(); this.esq = Array.from({ length: 8 }, () => new T.Vector3()); this.o = new T.Vector3(); const F = this._frustum, toca = F.intersectsObject; F.intersectsObject = (o) => this.sirve(o) && toca.call(F, o) }
  /** three lo pide una vez por cuadro, antes de dibujar las caras: acá se elige cuáles */
  getViewportCount() {
    const c = this.cam, l = this.luz, far = l.distance, L = this.caras; L.length = 0; this.o.setFromMatrixPosition(l.matrixWorld); this.vista.setFromProjectionMatrix(M.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)); this.bajo = this.o.y < BAJO && c.matrixWorld.elements[13] < BAJO
    // Hasta donde llega la luz: más lejos no hay sombra que ver
    const hasta = V.setFromMatrixPosition(c.matrixWorld).distanceTo(this.o) + far, z = Math.min(c.far, hasta), h = Math.tan(c.fov * Math.PI / 360) / c.zoom * z, w = h * c.aspect; this.esq.forEach((e, i) => (i < 4 ? e.set(i & 1 ? w : -w, i & 2 ? h : -h, -z) : e.set(0, 0, 0)).applyMatrix4(c.matrixWorld).sub(this.o))
    for (const p of this.vista.planes) { const d = p.distanceToPoint(this.o); p.constant += MARGEN + Math.max(0, -d) } // entre la luz y lo que se ve: el plano se corre hasta incluir la luz
    DIRS.forEach((d, i) => { for (let e = 0; e < 3; e++) { if (d[e]) { if (this.esq.every((q) => q.getComponent(e) * d[e] < -MARGEN)) return; continue } for (const s of [1, -1]) if (this.esq.every((q) => q.getComponent(e) * s > (q.x * d[0] + q.y * d[1] + q.z * d[2]) * 1.06 + MARGEN)) return } L.push(i) }); return L.length
  }
  getViewport(n) { return this._viewports[this.caras[n]] }
  updateMatrices(l, n) { super.updateMatrices(l, this.caras[n]) }
  sirve(o) {
    if (this.bajo && o.arriba) return false; const c = o.caja; if (c) { if (c.distanceToPoint(this.o) > this.luz.distance) return false; return this.vista.intersectsBox(c) && this._frustum.intersectsBox(c) }
    const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); S.copy(g.boundingSphere).applyMatrix4(o.matrixWorld); return S.distanceToPoint(this.o) < this.luz.distance && this.vista.intersectsSphere(S)
  }
}
/** Dónde están, todas juntas, las cosas que se dibujan de a muchas: así se saltean cuando no hay ninguna a la vista */
export class Cajas {
  constructor(escena) { this.L = []; escena.traverse((o) => { if (o.isInstancedMesh && o.castShadow) { o.caja = new T.Box3(); o.boundingSphere = new T.Sphere(); this.L.push(o) } }) }
  medir() {
    for (const o of this.L) {
      const n = o.count, at = o.instanceMatrix, g = o.geometry; if (!n || !o.visible || (o.v0 === at.version && o.n0 === n && o.g0 === g)) continue; o.v0 = at.version; o.n0 = n; o.g0 = g; if (!g.boundingSphere) g.computeBoundingSphere()
      const a = at.array, r = g.boundingSphere.radius + g.boundingSphere.center.length(); let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9, s = 0
      for (let i = 0, e = n * 16; i < e; i += 16) { const x = a[i + 12], y = a[i + 13], z = a[i + 14]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; for (let k = 0; k < 12; k += 4) { const q = a[i + k] ** 2 + a[i + k + 1] ** 2 + a[i + k + 2] ** 2; if (q > s) s = q } }
      const m = r * Math.sqrt(s) * 1.01; o.caja.min.set(x0 - m, y0 - m, z0 - m); o.caja.max.set(x1 + m, y1 + m, z1 + m); o.caja.getBoundingSphere(o.boundingSphere); o.arriba = o.caja.min.y > BAJO; o.frustumCulled = true
    }
  }
}
