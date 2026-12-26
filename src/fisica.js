// Física (Rapier): grupos de choque, cajas fijas e interpolación entre pasos.
import R from '@dimforge/rapier3d-compat'
import * as T from 'three'
export { R }
export const PASO = 1 / 60
export const G = { FIJO: 1, JUGADOR: 2, CARRO: 4, PIEZA: 8, CARGA: 16 }
export const grupos = (soy, choco) => ((soy << 16) | choco) >>> 0
export const GR = {
  fijo: grupos(G.FIJO, 0xffff), jugador: grupos(G.JUGADOR, G.FIJO | G.CARRO), carro: grupos(G.CARRO, G.FIJO | G.JUGADOR | G.PIEZA),
  carroSuelto: grupos(G.CARRO, G.FIJO | G.PIEZA),
  pieza: grupos(G.PIEZA, G.FIJO | G.CARRO | G.PIEZA | G.CARGA), carga: grupos(G.CARGA, G.PIEZA)
}
export class Fisica {
  static async crear() { await R.init(); return new Fisica() }
  constructor() { this.mundo = new R.World({ x: 0, y: -9.81, z: 0 }); this.mundo.timestep = PASO; this.mundo.numSolverIterations = 6; this.mundo.mapNewSoftBodies = () => {} /* después de cada paso Rapier recorre todos los choques por si nacieron cuerpos blandos: acá no hay */; this.mundo.integrationParameters.contact_natural_frequency = 50 }
  malla(v, i, activa = true) { return this.mundo.createCollider(R.ColliderDesc.trimesh(v, i, R.TriMeshFlags.FIX_INTERNAL_EDGES).setEnabled(activa).setFriction(0.9).setCollisionGroups(GR.fijo)) }
  caja(x, y, z, w, h, d, q) { const c = R.ColliderDesc.cuboid(w / 2, h / 2, d / 2).setTranslation(x, y, z).setFriction(0.7).setCollisionGroups(GR.fijo); if (q) c.setRotation(q); return this.mundo.createCollider(c) }
  /** Rayo contra objetos y paredes. choca: qué grupos ve. */
  rayo(o, d, max, choca) { const r = this.mundo.castRayAndGetNormal(new R.Ray(o, d), max, true, undefined, grupos(0xffff, choca)); return r && { d: r.timeOfImpact, n: r.normal, col: r.collider, p: { x: o.x + d.x * r.timeOfImpact, y: o.y + d.y * r.timeOfImpact, z: o.z + d.z * r.timeOfImpact } } }
}
/** Recuerda la pose anterior y la actual de un cuerpo para dibujarlo fluido a cualquier cantidad de cuadros */
export class Pose {
  constructor(p, q) { this.p = new T.Vector3().copy(p); this.p0 = this.p.clone(); this.q = new T.Quaternion(); if (q) this.q.copy(q); this.q0 = this.q.clone() }
  leer(b) { this.p0.copy(this.p); this.q0.copy(this.q); this.p.copy(b.translation()); this.q.copy(b.rotation()) }
  en(a, p, q) { p.lerpVectors(this.p0, this.p, a); q?.slerpQuaternions(this.q0, this.q, a) }
}
