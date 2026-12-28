// La única luz. Se descuelga, se lleva en la mano izquierda o se clava donde uno quiera.
import * as T from 'three'
import { Brazo } from './manos.js'
import { modelo, MAT_MANO } from './modelos.js'
import { RED } from './datos.js'
import { SombraPunto } from './recorte.js'

/** Llama: lenguas facetadas que se retuercen */
export function crearLlama() {
  const g = new T.Group(), lenguas = [['#ff5a12', 0.062, 0.27, 2.2], ['#ff9a22', 0.045, 0.2, 4], ['#ffe08a', 0.026, 0.12, 7]].map(([c, r, h, k]) => { const q = new T.ConeGeometry(r, h, 6, 4); q.translate(0, h / 2 - 0.02, 0); const p = q.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / h, s = y < 0.25 ? 0.7 + y * 1.4 : 1; p.setX(i, p.getX(i) * s); p.setZ(i, p.getZ(i) * s) } const m = new T.Mesh(q, new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), transparent: true, opacity: 0.9, depthWrite: false, blending: T.AdditiveBlending })); m.userData.base = p.array.slice(); g.add(m); return m })
  return { g, encima(si) { for (const m of lenguas) m.material.depthTest = !si }, brillo: (t) => 0.88 + 0.07 * Math.sin(t * 11.3) + 0.05 * Math.sin(t * 23.7 + 1.3) + 0.05 * Math.sin(t * 5.1),
    mover(t, boca) { g.position.copy(boca); lenguas.forEach((m, k) => { const p = m.geometry.attributes.position, b = m.userData.base; for (let i = 0; i < p.count; i++) { const y = Math.max(0, b[i * 3 + 1]) * 8, s = 0.018 * y; p.setXYZ(i, b[i * 3] + Math.sin(t * 9 + y * 2.3 + k * 2) * s, b[i * 3 + 1] * (1 + Math.sin(t * 13 + k * 1.7) * 0.16), b[i * 3 + 2] + Math.cos(t * 7.3 + y * 2.9 + k) * s) } p.needsUpdate = true; m.rotation.y = t * (0.8 + k * 0.5) }) } }
}

export class Antorcha {
  constructor(escena, camara, terreno) {
    this.terreno = terreno
    this.escena = escena; this.cam = camara; this.lleva = null; this.yo = null; this.vendida = false; this.t = 0; this.pega = 0; this.fuerza = 1
    this.clavada = modelo('antorcha', { sombra: false }); escena.add(this.clavada)
    this.mano = new T.Group(); const a = modelo('antorcha', { material: MAT_MANO, sombra: false }); this.mano.add(a); this.mano.position.set(-0.34, -0.43, -0.6); this.mano.rotation.set(-0.12, 0.12, 0.16); camara.add(this.mano); this.brazo = new Brazo(camara, -1, new T.Vector3(-0.5, -0.8, 0.1)); this.brazo.empunar(a, 0.1, 'antorcha', { p: this.mano.position, q: this.mano.quaternion })
    this.luz = new T.PointLight('#ffc18c', 9, 15, 1.6); this.luz.castShadow = true; this.luz.shadow = new SombraPunto(camara); this.luz.shadow.luz = this.luz; this.luz.shadow.mapSize.set(1024, 1024); this.luz.shadow.bias = -0.004; this.luz.shadow.normalBias = 0.03; this.luz.shadow.radius = 3; this.luz.shadow.camera.near = 0.08; this.luz.shadow.camera.far = 15; escena.add(this.luz)
    this.fuego = crearLlama(); this.llama = this.fuego.g; escena.add(this.llama)
    this.pos = new T.Vector3(); this.boca = new T.Vector3(); this.q = new T.Quaternion()
  }
  /** Hay una sola en toda la mina. `lleva`: el jugador que la tiene (null: clavada); `yo`: el de esta pantalla */
  get enMano() { return !!this.lleva && this.lleva === this.yo }
  set enMano(si) { if (si) this.lleva = this.yo; else if (this.enMano) this.lleva = null }
  /** La tiene otro, o ya no está */
  get ajena() { return this.vendida || (!!this.lleva && this.lleva !== this.yo) }
  /** Mejora: alumbra más y llega más lejos */
  potencia(k) { this.fuerza = k; this.luz.distance = 15 * k; this.luz.shadow.camera.far = 15 * k; this.luz.shadow.camera.updateProjectionMatrix() }
  clavar(p, n) { this.lleva = null; this.pos.copy(p); this.clavada.position.copy(p); this.clavada.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), this.inclinar(p, n)) }
  /** Se inclina hacia afuera hasta que la llama quede en el aire (las paredes de la mina se cierran arriba) */
  inclinar(p, n) { const u = new T.Vector3(), q = new T.Vector3(); let mejor = null, m = -9; for (const k of [0.55, 0.8, 1.1, 1.6, 2.4, 4]) { u.set(n.x * k, n.y * k + 0.9, n.z * k).normalize(); q.copy(p).addScaledVector(u, 0.6); const v = this.terreno.valor(q.x, q.y, q.z); if (v > m + 0.03) { m = v; mejor = u.clone() } if (v > 0.24) break } return mejor }
  actualizar(dt, viento = 0) {
    this.t += dt; const t = this.t, no = this.ajena; this.clavada.visible = !this.enMano && !no; this.mano.visible = this.enMano; this.llama.visible = !no; if (no) { this.luz.intensity = 0; this.boca.set(0, -999, 0); this.brazo.seguir(this.mano, 0.1); return } this.brazo.seguir(this.mano, 0.1)
    if (this.enMano) { this.mano.updateWorldMatrix(true, false); this.boca.set(0, 0.52, 0).applyMatrix4(this.mano.matrixWorld); this.llama.quaternion.identity().slerp(this.mano.getWorldQuaternion(this.q), 0.75) } else { this.clavada.updateMatrixWorld(); this.boca.set(0, 0.52, 0).applyMatrix4(this.clavada.matrixWorld) }
    this.fuego.mover(t, this.boca); this.fuego.encima(this.enMano)
    const f = this.fuego.brillo(t); this.luz.intensity = (this.enMano ? 6.6 : 9.5) * this.fuerza * f * (1 - viento * 0.12)
    // En mano, la luz va más adelante y arriba para no quemar las manos
    if (this.enMano) { const l = this.luz.position.set(-0.3, 0.16, -0.3).applyMatrix4(this.cam.matrixWorld), pega = this.terreno.valor(l.x, l.y, l.z) < 0.12 ? 0.85 : 0; this.pega += (pega - this.pega) * Math.min(1, dt * 14); l.lerp(this.cam.position, this.pega) } else this.luz.position.copy(this.boca).y += 0.12
    this.luz.position.x += Math.sin(t * 8.1) * 0.01; this.luz.position.y += Math.sin(t * 9.7) * 0.012
  }
}

/** Las que quedan clavadas para siempre en la mina: alumbran menos y no hacen sombra */
export class Paredes {
  constructor(escena, terreno) { this.escena = escena; this.terreno = terreno; this.lista = []; this.t = 0; this.luces = RED.antorchas.precios.map(() => { const l = new T.PointLight('#ffb27a', 0, 9, 1.7); escena.add(l); return l }) }
  /** Cuántas se pueden clavar. Las luces ya están todas desde el principio: ver material.js */
  cupo(n) { while (this.lista.length > n) this.sacar(this.lista.at(-1)) }
  poner(p, n) { const m = modelo('antorcha', { sombra: false }), f = crearLlama(), u = Antorcha.prototype.inclinar.call(this, p, n), q = { p: p.clone(), n: [n.x, n.y, n.z], m, f, boca: new T.Vector3() }; m.position.copy(p); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), u); q.boca.copy(p).addScaledVector(u, 0.52); this.escena.add(m, f.g); this.lista.push(q); return q }
  /** Corre una clavada: es otra, así en una sala se enteran todos */
  correr(q, p) { const n = q.n; this.sacar(q); return this.poner(p, new T.Vector3(...n)) }
  sacar(q) { this.lista.splice(this.lista.indexOf(q), 1); this.escena.remove(q.m, q.f.g); q.m.traverse((x) => x.geometry?.dispose()); q.f.g.traverse((x) => x.geometry?.dispose()) }
  actualizar(dt, fuerza) { this.t += dt; this.luces.forEach((l, i) => { const q = this.lista[i]; l.intensity = q ? 4.6 * fuerza * q.f.brillo(this.t + i * 7) : 0; if (q) { l.position.copy(q.boca); l.position.y += 0.1; q.f.mover(this.t + i * 7, q.boca) } }) }
}
