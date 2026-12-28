// Piezas tiradas en el piso: un taladro, un container, un atado de rieles o de cintas. Se levantan con E y guardan lo que tenían adentro.
import * as T from 'three'
import { R, GR, PASO, Pose } from './fisica.js'
import { MAT } from './modelos.js'
import { LLENAS } from './datos.js'
/** Cuántos puede haber y qué tan grande se ve el más largo de sus lados (m) */
export const BULTOS = 60
const LADO = { taladro: 0.62, automatico: 0.62, contenedor: 0.62, almacen: 0.5 }, P = new T.Vector3(), Q = new T.Quaternion()

export class Bultos {
  /** geo: la forma de cada pieza, que cambia con las mejoras */
  constructor(f, escena, geo) { Object.assign(this, { f, escena, geo, lista: [], porCol: new Map(), hechas: new Map() }) }
  /** El modelo, achicado y con el centro en el medio */
  forma(t) { const g = this.geo(t); let q = this.hechas.get(t); if (q?.de === g) return q; q?.g.dispose(); g.computeBoundingBox(); const c = g.boundingBox.getCenter(new T.Vector3()), s = g.boundingBox.getSize(new T.Vector3()), k = (LADO[t] || 0.45) / Math.max(s.x, s.y, s.z), n = g.clone().translate(-c.x, -c.y, -c.z).scale(k, k, k); q = { de: g, g: n, m: [s.x, s.y, s.z].map((v) => Math.max(0.05, v * k / 2)) }; this.hechas.set(t, q); return q }
  get lleno() { return this.lista.length >= BULTOS }
  crear(t, n, G, pos, vel, rot) {
    const u = this.forma(t), [a, b, c] = u.m, p = { t, n, G, kg: 8 }
    p.cuerpo = this.f.mundo.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(pos.x, pos.y, pos.z).setRotation(rot || new T.Quaternion()).setLinvel(vel?.x || 0, vel?.y || 0, vel?.z || 0).setLinearDamping(0.3).setAngularDamping(2).setCcdEnabled(true))
    p.col = this.f.mundo.createCollider(R.ColliderDesc.cuboid(a, b, c).setMass(8).setFriction(0.9).setRestitution(0.05).setCollisionGroups(GR.pieza), p.cuerpo); this.porCol.set(p.col.handle, p); p.pose = new Pose(p.cuerpo.translation(), p.cuerpo.rotation())
    p.malla = new T.Mesh(u.g, MAT); p.malla.castShadow = p.malla.receiveShadow = true; this.escena.add(p.malla); this.lista.push(p); return p
  }
  quitar(p) { this.porCol.delete(p.col.handle); this.f.mundo.removeRigidBody(p.cuerpo); this.escena.remove(p.malla); this.lista.splice(this.lista.indexOf(p), 1); p.fuera = true }
  /** Un paso de física. saca: vuelve al aire lo que quedó bajo tierra */
  tras(saca) {
    this.n = (this.n || 0) + 1; for (let i = this.lista.length - 1; i >= 0; i--) {
      const p = this.lista[i], d = p.cuerpo.isSleeping(); if (d && p.dorm) continue; p.dorm = d; p.pose.leer(p.cuerpo); if ((this.n + i) % 6 === 0) saca(p)
      if (!LLENAS.includes(p.t)) { const o = this.lista.find((q) => q !== p && q.t === p.t && q.pose.p.distanceTo(p.pose.p) < 0.55); if (o) { o.n += p.n; o.cuerpo.wakeUp(); this.quitar(p) } } // rieles con rieles: un solo atado
    }
  }
  /** Lo guardado: [pieza, cuántas, lo de adentro, lugar, giro] */
  datos() { return this.lista.map((p) => [p.t, p.n, p.G, p.pose.p.toArray(), p.pose.q.toArray()]) }
  dibujar(a) { for (const p of this.lista) { if (p.quieto && p.dorm) continue; p.quieto = p.dorm; const u = this.forma(p.t); if (p.malla.geometry !== u.g) p.malla.geometry = u.g; p.dorm ? (P.copy(p.pose.p), Q.copy(p.pose.q)) : p.pose.en(a, P, Q); p.malla.position.copy(P); p.malla.quaternion.copy(Q) } }
}
