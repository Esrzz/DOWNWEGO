// El carro: un cajón físico que se tira con una soga. Lo que se le echa adentro viaja y pesa.
import * as T from 'three'
import { R, G, GR, grupos, PASO, Pose } from './fisica.js'
import { CARROS } from './datos.js'
import { modelo } from './modelos.js'
import { lim } from './ruido.js'
const SOGA = 1.05, g = 0.035

export class Carro {
  constructor(f, escena, nivel, pos, giro) {
    const c = this.d = CARROS[nivel]; this.f = f; this.escena = escena; this.nivel = nivel; this.carga = new Set(); this.tirando = false; this.tension = 0; this.rodado = 0; this.cajas = []; this.choca = true; this.rapidez = 0
    const q = giro?.w !== undefined ? giro : new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), giro || 0)
    this.cuerpo = f.mundo.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(pos.x, pos.y, pos.z).setRotation(q).setLinearDamping(0.35).setAngularDamping(3.5).setCcdEnabled(true))
    const v = (2 * (c.ancho + c.largo) * c.alto + c.ancho * c.largo) * g, dens = c.masa / v / 1.6, w = c.ancho / 2, l = c.largo / 2, h = c.alto
    const pieza = (d, x, y, z, roce = 0.7, regla) => { d.setTranslation(x, y, z).setDensity(dens).setFriction(roce).setCollisionGroups(GR.carro); if (regla) d.setFrictionCombineRule(regla); const q = f.mundo.createCollider(d, this.cuerpo); this.cajas.push(q); return q }
    // La panza es redondeada para que no se trabe en las irregularidades. Resbala según el roce del carro.
    const b = c.base, r = Math.min(0.055, b / 2.2); pieza(R.ColliderDesc.roundCuboid(w + g - r, b / 2 - r, l + g - r, r), 0, b / 2, 0, c.roce, R.CoefficientCombineRule.Min)
    for (const s of [-1, 1]) { pieza(R.ColliderDesc.cuboid(g / 2, h / 2, l + g), s * (w + g / 2), b + h / 2, 0, 0.15, R.CoefficientCombineRule.Min); pieza(R.ColliderDesc.cuboid(w, h / 2, g / 2), 0, b + h / 2, s * (l + g / 2), 0.15, R.CoefficientCombineRule.Min) }
    this.obj = modelo(c.modelo); escena.add(this.obj); this.pose = new Pose(this.cuerpo.translation(), this.cuerpo.rotation()); this.verP = this.pose.p.clone(); this.verQ = this.pose.q.clone()
    this.gancho = new T.Vector3(0, b + 0.04, l + g + 0.04)
    this.soga = new T.Mesh(new T.BufferGeometry(), new T.MeshStandardMaterial({ color: '#8d744d', roughness: 1, flatShading: true })); this.soga.frustumCulled = false; this.soga.castShadow = true; this.soga.visible = false; escena.add(this.soga); this.armarSoga()
  }
  get kg() { let s = 0; for (const p of this.carga) s += p.kg; return s }
  get lentitud() { return 1 - lim(this.d.freno * (0.45 + this.kg / 110), 0, 0.62) }
  quitar() { this.f.mundo.removeRigidBody(this.cuerpo); this.escena.remove(this.obj, this.soga); this.soga.geometry.dispose() }
  mundo(v, out = new T.Vector3()) { return out.copy(v).applyQuaternion(this.pose.q).add(this.pose.p) }
  local(p, out = new T.Vector3()) { return out.copy(p).sub(this.pose.p).applyQuaternion(Carro.q.copy(this.pose.q).invert()) }
  adentro(p) { const q = this.local(p, Carro.v), d = this.d; return Math.abs(q.x) < d.ancho / 2 && Math.abs(q.z) < d.largo / 2 && q.y > d.base && q.y < d.base + d.alto + 0.1 }
  distancia(x, y, z) { const q = this.local({ x, y, z }, Carro.v), d = this.d, a = Math.abs(q.x) - d.ancho / 2 - g, b = Math.abs(q.y - (d.base + d.alto) / 2) - (d.base + d.alto) / 2, c = Math.abs(q.z) - d.largo / 2 - g; return Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(c, 0)) + Math.min(0, Math.max(a, b, c)) }
  velEn(p) { const v = this.cuerpo.linvel(), w = this.cuerpo.angvel(), x = p.x - this.pose.p.x, y = p.y - this.pose.p.y, z = p.z - this.pose.p.z; return { x: v.x + w.y * z - w.z * y, y: v.y + w.z * x - w.x * z, z: v.z + w.x * y - w.y * x } }
  agarrar() {
    if (new T.Vector3(0, 1, 0).applyQuaternion(this.pose.q).y < 0.5) { const e = new T.Euler().setFromQuaternion(this.pose.q, 'YXZ'); this.cuerpo.setRotation(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), e.y), true); this.cuerpo.setTranslation({ x: this.pose.p.x, y: this.pose.p.y + 0.3, z: this.pose.p.z }, true); this.cuerpo.setAngvel({ x: 0, y: 0, z: 0 }, true) }
    this.tirando = true; this.chocar(false); this.cuerpo.wakeUp()
  }
  /** Mientras se tira, el jugador puede pasar por encima del carro: en un túnel angosto quedaría encerrado */
  chocar(si) { if (this.choca === si) return; this.choca = si; for (const c of this.cajas) c.setCollisionGroups(si ? GR.carro : GR.carroSuelto) }
  /** La soga se ata a la punta que quede más cerca del jugador, así nunca hay que dar vuelta el carro */
  atar(j) { const z = this.local(j.pose.p, Carro.v).z, m = this.d.largo / 2 + 0.25; if (Math.abs(z) > m) this.gancho.z = Math.sign(z) * (this.d.largo / 2 + g + 0.04) }
  soltar() { this.tirando = false; this.tension = 0 }
  mano(j) { const p = j.pose.p, s = Math.sin(j.giro), c = Math.cos(j.giro); return new T.Vector3(p.x + c * 0.2 + s * 0.12, p.y + 0.08, p.z - s * 0.2 + c * 0.12) }
  /** La soga tensa no deja alejarse al jugador */
  frenar(j) { const m = this.mano(j), a = this.mundo(this.gancho), d = m.sub(a); d.y = 0; const L = d.length(); if (L < SOGA + 0.35) return; d.divideScalar(L); const v = j.vel.x * d.x + j.vel.z * d.z; if (v > 0) { const k = lim((L - SOGA - 0.35) / 0.7); j.vel.x -= d.x * v * k; j.vel.z -= d.z * v * k } }
  paso(j) {
    const M = this.d.masa + this.kg, arriba = new T.Vector3(0, 1, 0).applyQuaternion(this.pose.q)
    if (!this.cuerpo.isSleeping()) { const e = arriba.cross(new T.Vector3(0, 1, 0)), k = M * 7 * PASO * this.d.largo; this.cuerpo.applyTorqueImpulse({ x: e.x * k, y: 0, z: e.z * k }, false) }
    if (!this.tirando) { if (!this.choca && this.distancia(j.pose.p.x, j.pose.p.y - 0.4, j.pose.p.z) > 0.34) this.chocar(true); return }
    this.atar(j); const a = this.mundo(this.gancho), d = this.mano(j).sub(a), L = d.length(); if (L > 4.2) return this.soltar(), this.alCortar?.()
    const e = L - SOGA; this.tension = lim(e / 0.6); if (e <= 0) return
    d.divideScalar(L); const v = this.velEn(a), va = v.x * d.x + v.y * d.y + v.z * d.z, w = j.vel, vj = Math.max(0, w.x * d.x + w.z * d.z)
    const f = lim(70 * e + 9 * (vj - va), 0, 26) * M * PASO; if (f <= 0) return
    this.cuerpo.applyImpulseAtPoint({ x: d.x * f, y: d.y * f, z: d.z * f }, a, true)
    // Si está trabado contra un escalón de tierra, la soga también lo levanta
    if (e > 0.35 && va < 0.25) this.cuerpo.applyImpulseAtPoint({ x: 0, y: M * 9 * PASO, z: 0 }, a, true)
  }
  tras(t) {
    this.pose.leer(this.cuerpo); const p = this.pose.p, v = this.cuerpo.linvel(); this.rapidez = Math.hypot(v.x, v.y, v.z)
    if (p.y < -0.9 && t.valor(p.x, p.y + this.d.base + 0.1, p.z) < -0.15) { const n = t.normal(p.x, p.y + 0.3, p.z); this.cuerpo.setTranslation({ x: p.x + n[0] * 0.06, y: p.y + 0.09, z: p.z + n[2] * 0.06 }, true); this.cuerpo.setLinvel({ x: 0, y: 0, z: 0 }, true) }
    const fr = Carro.v.set(0, 0, 1).applyQuaternion(this.pose.q); this.rodado += (v.x * fr.x + v.y * fr.y + v.z * fr.z) * PASO
    return new T.Vector3(0, 1, 0).applyQuaternion(this.pose.q).y < 0.25 && this.carga.size > 0 // volcó
  }
  armarSoga() { const n = 13, l = 5, i = []; for (let a = 0; a < n - 1; a++) for (let b = 0; b < l; b++) { const c = (b + 1) % l; i.push(a * l + b, a * l + c, (a + 1) * l + c, a * l + b, (a + 1) * l + c, (a + 1) * l + b) } this.soga.geometry.setIndex(i); this.soga.geometry.setAttribute('position', new T.BufferAttribute(new Float32Array(n * l * 3), 3)); this.soga.geometry.setAttribute('normal', new T.BufferAttribute(new Float32Array(n * l * 3).fill(0.577), 3)) }
  dibujar(a, camara) {
    this.pose.en(a, this.verP, this.verQ); this.obj.position.copy(this.verP); this.obj.quaternion.copy(this.verQ); for (const r of this.obj.userData.ruedas) r.rotation.x = this.rodado / (this.d.base * 0.62)
    this.soga.visible = this.tirando; if (!this.tirando) return
    const A = new T.Vector3().copy(this.gancho).applyQuaternion(this.verQ).add(this.verP), B = new T.Vector3(0.3, -0.42, -0.32).applyMatrix4(camara.matrixWorld), flojo = lim(SOGA + 0.25 - A.distanceTo(B), 0, 1) * 0.55 + 0.03, P = this.soga.geometry.attributes.position, eje = B.clone().sub(A).normalize(), u = new T.Vector3(0, 1, 0).cross(eje).normalize(), w = eje.clone().cross(u)
    for (let i = 0; i < 13; i++) { const t = i / 12, x = A.clone().lerp(B, t); x.y -= Math.sin(t * Math.PI) * flojo; for (let k = 0; k < 5; k++) { const q = k / 5 * 6.283 + i * 0.7, r = 0.011; P.setXYZ(i * 5 + k, x.x + (u.x * Math.cos(q) + w.x * Math.sin(q)) * r, x.y + (u.y * Math.cos(q) + w.y * Math.sin(q)) * r, x.z + (u.z * Math.cos(q) + w.z * Math.sin(q)) * r) } }
    P.needsUpdate = true
  }
}
Carro.v = new T.Vector3(); Carro.q = new T.Quaternion()
