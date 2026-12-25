// Herramienta en mano y su golpe: preparar, pegar (acá pasa todo) y volver.
import * as T from 'three'
import { modelo, MAT_MANO } from './modelos.js'
import { piedra } from './carbon.js'
import { manoPropia, mangaPropia, munecaDe } from './minero.js'
import { HERRAMIENTAS } from './datos.js'
import { lim } from './ruido.js'
const v = (a, b, c) => new T.Vector3(a, b, c), pose = (p, r) => ({ p: v(...p), q: new T.Quaternion().setFromEuler(new T.Euler(...r, 'YXZ')) })
/** Archivo del modelo de una herramienta según su nivel: pala-1, pala-2... */
const archivoDe = (tipo, d) => { const L = HERRAMIENTAS[tipo].L, n = L.findIndex((q) => q.nombre === d.nombre); return `${tipo}-${Math.max(1, n + (L[0].metal ? 1 : 0))}` }
const POSES = {
  pico: { agarre: 0.14, otra: 0.42, quieto: pose([0.36, -0.5, -0.62], [-0.32, 0.18, -0.12]), arriba: pose([0.4, -0.3, -0.42], [0.75, 0.1, -0.22]), golpe: pose([0.2, -0.3, -0.72], [-1.32, 0.06, 0.1]) },
  pala: { agarre: 0.24, otra: 0.55, quieto: pose([0.5, -0.5, -0.42], [-0.92, 0.3, 0.06]), arriba: pose([0.42, -0.42, -0.12], [-1.2, 0.2, 0]), golpe: pose([0.2, -0.32, -0.78], [-1.5, 0.12, 0]), saca: pose([0.3, -0.36, -0.5], [-0.75, 0.3, 0.3]) },
  pison: { agarre: 0.2, otra: 0.5, quieto: pose([0.36, -0.58, -0.6], [-0.5, 0.15, -0.1]), arriba: pose([0.34, -0.42, -0.25], [-1.1, 0.1, 0]), golpe: pose([0.16, -0.32, -0.74], [-1.52, 0.05, 0]) },
}
/** Una mano que agarra un mango y su antebrazo, que siempre viene desde el codo por más que gire la herramienta */
export class Brazo {
  constructor(camara, lado, codo, pose = 'puño') { this.pose = pose; this.lado = lado; this.codo = codo; this.cam = camara; this.o = new T.Group(); camara.add(this.o); this.mano = new T.Group(); this.a = v(0, 0, 0); this.d = v(0, 0, 0); this.i = new T.Quaternion(); this.x = v(0, 0, 0); this.y = v(0, 0, 0); this.M = new T.Matrix4() }
  vestir(A) { this.o.clear(); this.mano.clear(); this.o.add(mangaPropia(A, this.lado)); this.mano.add(manoPropia(A, this.lado, this.pose)) }
  /** agarre: a qué altura del mango. La muñeca gira sobre el mango para mirar al codo. */
  seguir(grupo, agarre, ver = grupo.visible) {
    this.o.visible = this.mano.visible = ver; if (!ver) return; if (this.mano.parent !== grupo) grupo.add(this.mano); this.mano.position.set(0, agarre, 0); const codo = this.d.copy(this.codo); codo.y += grupo.position.y * 0.35
    const L = this.a.copy(codo).sub(grupo.position).applyQuaternion(this.i.copy(grupo.quaternion).invert()); this.mano.rotation.set(-lim(Math.atan2(L.y, Math.hypot(L.x, L.z)) * 0.75, -0.42, 0.42), lim(Math.atan2(L.x, L.z), -1.3, 1.3), 0, 'YXZ'); this.mano.updateMatrix() // la palma también se inclina sobre el mango
    this.a.set(...munecaDe(this.lado)).applyMatrix4(this.mano.matrix).applyQuaternion(grupo.quaternion).add(grupo.position); this.o.position.copy(this.a); const z = codo.sub(this.a).normalize(), y = this.y.set(0, 1, 0).applyQuaternion(this.mano.quaternion).applyQuaternion(grupo.quaternion); y.addScaledVector(z, -y.dot(z)).normalize(); this.o.quaternion.setFromRotationMatrix(this.M.makeBasis(this.x.crossVectors(y, z), y, z)) // el antebrazo gira con la mano
  }
}
const sal = (t) => 1 - (1 - t) ** 3, ent = (t) => t * t * t, IMPACTO = 0.46
export class Manos {
  constructor(camara) { this.cam = camara; this.mineral = null; this.g = new T.Group(); camara.add(this.g); this.brazo = new Brazo(camara, 1, v(0.5, -0.75, 0.15)); this.izq = new Brazo(camara, -1, v(-0.46, -0.8, 0.12)); this.dos = 0; this.carga = [1, -1].map((s) => ({ b: new Brazo(camara, s, v(0.44 * s, -0.78, 0.12), 'suelta'), g: new T.Group(), k: 0 })); for (const c of this.carga) camara.add(c.g); this.tipo = null; this.t = 1; this.saca = 1; this.p = v(0, 0, 0); this.q = new T.Quaternion(); this.mec = new T.Vector2() }
  /** tipo: null, manos vacías. d: datos de la herramienta con sus mejoras */
  poner(tipo, d) {
    this.tipo = tipo; this.d = d; if (this.obj) this.g.remove(this.obj); this.t = 1; this.saca = 0; if (!tipo) { this.obj = null; return }
    this.g.add(this.obj = modelo(this.archivo = archivoDe(tipo, d), { material: MAT_MANO, sombra: false }))
  }
  /** El mineral elegido en la barra, en la palma derecha. Devuelve dónde está, visto desde la cámara, o null. */
  tener(t, dt, balanceo, andado) {
    if (t !== this.mineral) { this.mineral = t; if (this.gema) this.cam.remove(this.gema); this.gema = t ? piedra(t, MAT_MANO) : null; this.sube = 0; if (t) this.cam.add(this.gema) } if (!t) return null
    this.sube += (1 - this.sube) * (1 - Math.exp(-dt * 11)); const f = (andado / 1.05) * Math.PI; return this.gema.position.set(0.25 + Math.cos(f) * 0.01 * balanceo, -0.27 - (1 - this.sube) * 0.4 + Math.abs(Math.sin(f)) * 0.012 * balanceo, -0.62)
  }
  vestir(A) { this.brazo.vestir(A); this.izq.vestir(A); for (const c of this.carga) c.b.vestir(A) }
  /** Por dónde se agarra la herramienta: derecha e izquierda */
  get agarres() { const P = POSES[this.tipo]; return [P.agarre, P.otra] }
  /** Manos abiertas a los costados de lo que se lleva. p: centro, visto desde la cámara, o null. dos: si la izquierda está libre. ancho: medio ancho de lo que lleva. */
  llevar(p, dos, ancho, dt) { this.carga.forEach(({ b, g, k }, i) => { const ver = !!p && (!i || dos), c = this.carga[i]; c.k = ver ? Math.min(1, k + dt * 7) : 0; if (ver) g.position.set(p.x + (i ? -1 : 1) * (ancho + (1 - c.k) * 0.12), p.y - 0.035 - (1 - c.k) * 0.3, p.z + 0.03); g.visible = ver; b.seguir(g, 0) }) }
  get ocupada() { return this.t < 1 }
  golpear(alPegar) { if (this.ocupada || this.saca < 0.7) return false; this.t = 0; this.pego = false; this.alPegar = alPegar; this.freno = 0; return true }
  actualizar(dt, escondida, dx, dy, balanceo, andado, dos) {
    this.saca += ((escondida ? 0 : 1) - this.saca) * (1 - Math.exp(-dt * 11)); this.g.visible = this.saca > 0.03 && !!this.tipo; if (!this.tipo) { this.brazo.seguir(this.g, 0, false); this.izq.seguir(this.g, 0, false); return }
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
