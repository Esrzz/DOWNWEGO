// Herramienta en mano y su golpe: preparar, pegar (acá pasa todo) y volver.
import * as T from 'three'
import { modelo, MAT_MANO } from './modelos.js'
import { manoPropia, mangaPropia, munecaDe } from './minero.js'
import { lim } from './ruido.js'
import { PALAS, PICOS, PISONES, RASTRAS } from './datos.js'
const v = (a, b, c) => new T.Vector3(a, b, c), pose = (p, r) => ({ p: v(...p), q: new T.Quaternion().setFromEuler(new T.Euler(...r, 'YXZ')) })
export const LISTA = { pala: PALAS, pico: PICOS, pison: PISONES, rastra: RASTRAS }
const POSES = {
  pico: { agarre: 0.14, otra: 0.42, quieto: pose([0.36, -0.5, -0.62], [-0.32, 0.18, -0.12]), arriba: pose([0.4, -0.3, -0.42], [0.75, 0.1, -0.22]), golpe: pose([0.2, -0.3, -0.72], [-1.32, 0.06, 0.1]) },
  pala: { agarre: 0.24, otra: 0.55, quieto: pose([0.5, -0.5, -0.42], [-0.92, 0.3, 0.06]), arriba: pose([0.42, -0.42, -0.12], [-1.2, 0.2, 0]), golpe: pose([0.2, -0.32, -0.78], [-1.5, 0.12, 0]), saca: pose([0.3, -0.36, -0.5], [-0.75, 0.3, 0.3]) },
  pison: { agarre: 0.2, otra: 0.5, quieto: pose([0.36, -0.58, -0.6], [-0.5, 0.15, -0.1]), arriba: pose([0.34, -0.42, -0.25], [-1.1, 0.1, 0]), golpe: pose([0.16, -0.32, -0.74], [-1.52, 0.05, 0]) },
  rastra: { agarre: 0.22, otra: 0.6, quieto: pose([0.4, -0.5, -0.45], [-0.75, 0.22, 0.02]), arriba: pose([0.24, -0.34, -0.62], [-1.3, 0.12, 0]), golpe: pose([0.2, -0.44, -0.6], [-1.72, 0.1, 0]), saca: pose([0.26, -0.48, -0.2], [-1.62, 0.14, 0]) }
}
/** Una mano que agarra un mango y su antebrazo, que siempre viene desde el codo por más que gire la herramienta */
export class Brazo {
  constructor(camara, lado, codo) { this.lado = lado; this.codo = codo; this.cam = camara; this.o = new T.Group(); camara.add(this.o); this.mano = new T.Group(); this.a = v(0, 0, 0); this.d = v(0, 0, 0); this.i = new T.Quaternion(); this.x = v(0, 0, 0); this.y = v(0, 0, 0); this.M = new T.Matrix4() }
  vestir(A) { for (const g of [this.o, this.mano]) { for (const m of g.children) m.geometry.dispose(); g.clear() } this.o.add(mangaPropia(A, this.lado)); this.mano.add(manoPropia(A, this.lado)) }
  /** agarre: a qué altura del mango. La muñeca gira sobre el mango para mirar al codo. */
  seguir(grupo, agarre, ver = grupo.visible) {
    this.o.visible = this.mano.visible = ver; if (!ver) return; if (this.mano.parent !== grupo) grupo.add(this.mano); this.mano.position.set(0, agarre, 0); const codo = this.d.copy(this.codo); codo.y += grupo.position.y * 0.35
    const L = this.a.copy(codo).sub(grupo.position).applyQuaternion(this.i.copy(grupo.quaternion).invert()); this.mano.rotation.set(-lim(Math.atan2(L.y, Math.hypot(L.x, L.z)) * 0.75, -0.42, 0.42), lim(Math.atan2(L.x, L.z), -1.3, 1.3), 0, 'YXZ'); this.mano.updateMatrix() // la palma también se inclina sobre el mango
    this.a.set(...munecaDe(this.lado)).applyMatrix4(this.mano.matrix).applyQuaternion(grupo.quaternion).add(grupo.position); this.o.position.copy(this.a); const z = codo.sub(this.a).normalize(), y = this.y.set(0, 1, 0).applyQuaternion(this.mano.quaternion).applyQuaternion(grupo.quaternion); y.addScaledVector(z, -y.dot(z)).normalize(); this.o.quaternion.setFromRotationMatrix(this.M.makeBasis(this.x.crossVectors(y, z), y, z)) // el antebrazo gira con la mano
  }
}
const sal = (t) => 1 - (1 - t) ** 3, ent = (t) => t * t * t, IMPACTO = 0.46
export class Manos {
  constructor(camara) { this.g = new T.Group(); camara.add(this.g); this.brazo = new Brazo(camara, 1, v(0.5, -0.75, 0.15)); this.izq = new Brazo(camara, -1, v(-0.46, -0.8, 0.12)); this.dos = 0; this.tipo = null; this.t = 1; this.saca = 1; this.p = v(0, 0, 0); this.q = new T.Quaternion(); this.mec = new T.Vector2() }
  poner(tipo, nivel) {
    this.tipo = tipo; this.nivel = nivel; this.d = LISTA[tipo][nivel]; if (this.obj) this.g.remove(this.obj); this.t = 1; this.saca = 0
    this.g.add(this.obj = modelo(tipo, { metal: this.d.metal, material: MAT_MANO, sombra: false }))
  }
  vestir(A) { this.brazo.vestir(A); this.izq.vestir(A) }
  get ocupada() { return this.t < 1 }
  golpear(alPegar) { if (this.ocupada || this.saca < 0.7) return false; this.t = 0; this.pego = false; this.alPegar = alPegar; this.freno = 0; return true }
  actualizar(dt, escondida, dx, dy, balanceo, andado, dos) {
    this.saca += ((escondida ? 0 : 1) - this.saca) * (1 - Math.exp(-dt * 11)); this.g.visible = this.saca > 0.03 && !!this.tipo; if (!this.tipo) return
    if (this.t < 1) {
      if (this.freno > 0) this.freno -= dt; else this.t = Math.min(1, this.t + dt / this.d.tiempo)
      if (!this.pego && this.t >= IMPACTO) { this.pego = true; this.t = IMPACTO; const duro = this.alPegar(); this.freno = duro || 0 }
    }
    const P = POSES[this.tipo], t = this.t, A = 0.3; let a, b, k
    if (t < A) { a = P.quieto; b = P.arriba; k = sal(t / A) } else if (t < IMPACTO) { a = P.arriba; b = P.golpe; k = ent((t - A) / (IMPACTO - A)) } else if (P.saca && t < 0.72) { a = P.golpe; b = P.saca; k = sal((t - IMPACTO) / (0.72 - IMPACTO)) } else { a = P.saca || P.golpe; const i = P.saca ? 0.72 : IMPACTO; b = P.quieto; k = (t - i) / (1 - i); k = k * k * (3 - 2 * k) }
    this.p.lerpVectors(a.p, b.p, k); this.q.slerpQuaternions(a.q, b.q, k)
    this.mec.x += (Math.max(-0.05, Math.min(0.05, dx * 0.6)) - this.mec.x) * (1 - Math.exp(-dt * 9)); this.mec.y += (Math.max(-0.05, Math.min(0.05, dy * 0.6)) - this.mec.y) * (1 - Math.exp(-dt * 9))
    const f = (andado / 1.05) * Math.PI; this.g.position.copy(this.p); this.g.position.x += this.mec.x + Math.cos(f) * 0.012 * balanceo; this.g.position.y += -this.mec.y - (1 - this.saca) * 0.75 + Math.abs(Math.sin(f)) * 0.014 * balanceo; this.g.quaternion.copy(this.q); this.brazo.seguir(this.g, P.agarre)
    // Con la antorcha clavada, la otra mano también agarra la herramienta
    this.dos += ((dos ? 1 : 0) - this.dos) * (1 - Math.exp(-dt * 9)); this.izq.seguir(this.g, P.otra - (1 - this.dos) * 0.5, this.g.visible && dos && this.dos > 0.35)
  }
}
