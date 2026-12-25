// Herramienta en mano y su golpe: preparar, pegar (acá pasa todo) y volver.
import * as T from 'three'
import { modelo, MAT_MANO } from './modelos.js'
import { PALAS, PICOS, PISONES } from './datos.js'
const v = (a, b, c) => new T.Vector3(a, b, c), pose = (p, r) => ({ p: v(...p), q: new T.Quaternion().setFromEuler(new T.Euler(...r, 'YXZ')) })
export const LISTA = { pala: PALAS, pico: PICOS, pison: PISONES }
const POSES = {
  pico: { agarre: 0.14, quieto: pose([0.36, -0.5, -0.62], [-0.32, 0.18, -0.12]), arriba: pose([0.4, -0.3, -0.42], [0.75, 0.1, -0.22]), golpe: pose([0.2, -0.3, -0.72], [-1.32, 0.06, 0.1]) },
  pala: { agarre: 0.3, quieto: pose([0.5, -0.5, -0.42], [-0.92, 0.3, 0.06]), arriba: pose([0.42, -0.42, -0.12], [-1.2, 0.2, 0]), golpe: pose([0.2, -0.32, -0.78], [-1.5, 0.12, 0]), saca: pose([0.3, -0.36, -0.5], [-0.75, 0.3, 0.3]) },
  pison: { agarre: 0.2, quieto: pose([0.36, -0.58, -0.6], [-0.5, 0.15, -0.1]), arriba: pose([0.34, -0.42, -0.25], [-1.1, 0.1, 0]), golpe: pose([0.16, -0.32, -0.74], [-1.52, 0.05, 0]) }
}
/** Antebrazo que siempre viene desde el codo, sin importar cómo gire la herramienta */
export class Brazo {
  constructor(camara, codo) { this.o = modelo('manga', { material: MAT_MANO, sombra: false }); this.codo = codo; camara.add(this.o) }
  seguir(grupo, agarre) { this.o.visible = grupo.visible; this.o.position.set(0.01, agarre, 0.085).applyQuaternion(grupo.quaternion).add(grupo.position); const d = this.codo.clone(); d.y += grupo.position.y * 0.35; this.o.quaternion.setFromUnitVectors(v(0, 0, 1), d.sub(this.o.position).normalize()) }
}
const sal = (t) => 1 - (1 - t) ** 3, ent = (t) => t * t * t, IMPACTO = 0.46
export class Manos {
  constructor(camara) { this.g = new T.Group(); camara.add(this.g); this.brazo = new Brazo(camara, v(0.5, -0.75, 0.15)); this.tipo = null; this.t = 1; this.saca = 1; this.p = v(0, 0, 0); this.q = new T.Quaternion(); this.mec = new T.Vector2() }
  poner(tipo, nivel) {
    this.tipo = tipo; this.nivel = nivel; this.d = LISTA[tipo][nivel]; this.g.clear(); this.t = 1; this.saca = 0
    this.g.add(modelo(tipo, { metal: this.d.metal, material: MAT_MANO, sombra: false })); const m = modelo('mano', { material: MAT_MANO, sombra: false }); m.position.y = POSES[tipo].agarre; this.g.add(m)
  }
  get ocupada() { return this.t < 1 }
  golpear(alPegar) { if (this.ocupada || this.saca < 0.7) return false; this.t = 0; this.pego = false; this.alPegar = alPegar; this.freno = 0; return true }
  actualizar(dt, escondida, dx, dy, balanceo, andado) {
    this.saca += ((escondida ? 0 : 1) - this.saca) * (1 - Math.exp(-dt * 11)); this.g.visible = this.saca > 0.03 && !!this.tipo; this.brazo.o.visible = this.g.visible; if (!this.tipo) return
    if (this.t < 1) {
      if (this.freno > 0) this.freno -= dt; else this.t = Math.min(1, this.t + dt / this.d.tiempo)
      if (!this.pego && this.t >= IMPACTO) { this.pego = true; this.t = IMPACTO; const duro = this.alPegar(); this.freno = duro || 0 }
    }
    const P = POSES[this.tipo], t = this.t, A = 0.3; let a, b, k
    if (t < A) { a = P.quieto; b = P.arriba; k = sal(t / A) } else if (t < IMPACTO) { a = P.arriba; b = P.golpe; k = ent((t - A) / (IMPACTO - A)) } else if (P.saca && t < 0.72) { a = P.golpe; b = P.saca; k = sal((t - IMPACTO) / (0.72 - IMPACTO)) } else { a = P.saca || P.golpe; const i = P.saca ? 0.72 : IMPACTO; b = P.quieto; k = (t - i) / (1 - i); k = k * k * (3 - 2 * k) }
    this.p.lerpVectors(a.p, b.p, k); this.q.slerpQuaternions(a.q, b.q, k)
    this.mec.x += (Math.max(-0.05, Math.min(0.05, dx * 0.6)) - this.mec.x) * (1 - Math.exp(-dt * 9)); this.mec.y += (Math.max(-0.05, Math.min(0.05, dy * 0.6)) - this.mec.y) * (1 - Math.exp(-dt * 9))
    const f = (andado / 1.05) * Math.PI; this.g.position.copy(this.p); this.g.position.x += this.mec.x + Math.cos(f) * 0.012 * balanceo; this.g.position.y += -this.mec.y - (1 - this.saca) * 0.75 + Math.abs(Math.sin(f)) * 0.014 * balanceo; this.g.quaternion.copy(this.q); this.brazo.seguir(this.g, P.agarre)
  }
}
