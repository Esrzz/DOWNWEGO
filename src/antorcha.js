// La única luz. Se descuelga, se lleva en la mano izquierda o se clava donde uno quiera.
import * as T from 'three'
import { Brazo } from './manos.js'
import { modelo, MAT_MANO } from './modelos.js'

export class Antorcha {
  constructor(escena, camara, terreno) {
    this.terreno = terreno
    this.escena = escena; this.cam = camara; this.enMano = false; this.t = 0; this.pega = 0
    this.clavada = modelo('antorcha', { sombra: false }); escena.add(this.clavada)
    this.mano = new T.Group(); const a = modelo('antorcha', { material: MAT_MANO, sombra: false }), m = modelo('mano', { material: MAT_MANO, sombra: false }); m.scale.x = 1; m.position.y = 0.1; m.rotation.set(0, 0, 0); this.mano.add(a, m); this.mano.position.set(-0.34, -0.43, -0.6); this.mano.rotation.set(-0.12, 0.12, 0.16); camara.add(this.mano); this.brazo = new Brazo(camara, new T.Vector3(-0.5, -0.8, 0.1))
    this.luz = new T.PointLight('#ffc18c', 9, 15, 1.6); this.luz.castShadow = true; this.luz.shadow.mapSize.set(1024, 1024); this.luz.shadow.bias = -0.004; this.luz.shadow.normalBias = 0.03; this.luz.shadow.radius = 3; this.luz.shadow.camera.near = 0.08; this.luz.shadow.camera.far = 15; escena.add(this.luz)
    // Llama: lenguas facetadas que se retuercen
    this.llama = new T.Group(); const C = [['#ff5a12', 0.062, 0.27, 2.2], ['#ff9a22', 0.045, 0.2, 4], ['#ffe08a', 0.026, 0.12, 7]]; this.lenguas = C.map(([c, r, h, k]) => { const g = new T.ConeGeometry(r, h, 6, 4); g.translate(0, h / 2 - 0.02, 0); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / h; const s = y < 0.25 ? 0.7 + y * 1.4 : 1; p.setX(i, p.getX(i) * s); p.setZ(i, p.getZ(i) * s) } const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), transparent: true, opacity: 0.9, depthWrite: false, blending: T.AdditiveBlending })); m.userData.base = p.array.slice(); this.llama.add(m); return m }); escena.add(this.llama)
    this.pos = new T.Vector3(); this.boca = new T.Vector3()
  }
  clavar(p, n) { this.enMano = false; this.pos.copy(p); this.clavada.position.copy(p); this.clavada.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), this.inclinar(p, n)) }
  /** Se inclina hacia afuera hasta que la llama quede en el aire (las paredes de la mina se cierran arriba) */
  inclinar(p, n) { const u = new T.Vector3(), q = new T.Vector3(); let mejor = null, m = -9; for (const k of [0.55, 0.8, 1.1, 1.6, 2.4, 4]) { u.set(n.x * k, n.y * k + 0.9, n.z * k).normalize(); q.copy(p).addScaledVector(u, 0.6); const v = this.terreno.valor(q.x, q.y, q.z); if (v > m + 0.03) { m = v; mejor = u.clone() } if (v > 0.24) break } return mejor }
  actualizar(dt, viento = 0) {
    this.t += dt; const t = this.t; this.clavada.visible = !this.enMano; this.mano.visible = this.enMano; this.brazo.seguir(this.mano, 0.1)
    if (this.enMano) { this.mano.updateWorldMatrix(true, false); this.boca.set(0, 0.52, 0).applyMatrix4(this.mano.matrixWorld); this.llama.quaternion.identity() } else { this.clavada.updateMatrixWorld(); this.boca.set(0, 0.52, 0).applyMatrix4(this.clavada.matrixWorld) }
    this.llama.position.copy(this.boca); for (const m of this.lenguas) m.material.depthTest = !this.enMano
    this.lenguas.forEach((m, k) => { const p = m.geometry.attributes.position, b = m.userData.base; for (let i = 0; i < p.count; i++) { const y = Math.max(0, b[i * 3 + 1]) * 8, s = 0.018 * y; p.setXYZ(i, b[i * 3] + Math.sin(t * 9 + y * 2.3 + k * 2) * s, b[i * 3 + 1] * (1 + Math.sin(t * 13 + k * 1.7) * 0.16), b[i * 3 + 2] + Math.cos(t * 7.3 + y * 2.9 + k) * s) } p.needsUpdate = true; m.rotation.y = t * (0.8 + k * 0.5) })
    const f = 0.88 + 0.07 * Math.sin(t * 11.3) + 0.05 * Math.sin(t * 23.7 + 1.3) + 0.05 * Math.sin(t * 5.1); this.luz.intensity = (this.enMano ? 6.6 : 9.5) * f * (1 - viento * 0.12)
    // En mano, la luz va más adelante y arriba para no quemar las manos
    if (this.enMano) { const l = this.luz.position.set(-0.3, 0.16, -0.3).applyMatrix4(this.cam.matrixWorld), pega = this.terreno.valor(l.x, l.y, l.z) < 0.12 ? 0.85 : 0; this.pega += (pega - this.pega) * Math.min(1, dt * 14); l.lerp(this.cam.position, this.pega) } else this.luz.position.copy(this.boca).y += 0.12
    this.luz.position.x += Math.sin(t * 8.1) * 0.01; this.luz.position.y += Math.sin(t * 9.7) * 0.012
  }
}
