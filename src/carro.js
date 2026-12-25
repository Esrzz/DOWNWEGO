// El carro: un cajón físico que se tira con una soga. Lo que se le echa adentro viaja y pesa.
import * as T from 'three'
import { R, G, GR, grupos, PASO, Pose } from './fisica.js'
import { CARROS } from './datos.js'
import { modelo } from './modelos.js'
import { hash3, lim } from './ruido.js'
/** Distancia a la que la soga tira, largo dibujado y puntos (m) */
const SOGA = 1.05, LARGO = 1.42, N = 15, g = 0.035

export class Carro {
  constructor(f, escena, nivel, pos, giro) {
    const c = this.d = CARROS[nivel]; this.f = f; this.escena = escena; this.nivel = nivel; this.carga = new Set(); this.quien = null; this.yo = null; this.tension = 0; this.rodado = 0; this.cajas = []; this.choca = true; this.rapidez = 0
    const q = giro?.w !== undefined ? giro : new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), giro || 0)
    this.cuerpo = f.mundo.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(pos.x, pos.y, pos.z).setRotation(q).setLinearDamping(0.35).setAngularDamping(3.5).setCcdEnabled(true))
    const v = (2 * (c.ancho + c.largo) * c.alto + c.ancho * c.largo) * g, dens = c.masa / v / 1.6, w = c.ancho / 2, l = c.largo / 2, h = c.alto
    const pieza = (d, x, y, z, roce = 0.7, regla) => { d.setTranslation(x, y, z).setDensity(dens).setFriction(roce).setCollisionGroups(GR.carro).setSolverGroups(grupos(0xffff, 0xffff & ~G.JUGADOR)); if (regla) d.setFrictionCombineRule(regla); const q = f.mundo.createCollider(d, this.cuerpo); this.cajas.push(q); return q }
    // La panza es redondeada para que no se trabe en las irregularidades. Resbala según el roce del carro.
    const b = c.base, r = Math.min(0.055, b / 2.2); pieza(R.ColliderDesc.roundCuboid(w + g - r, b / 2 - r, l + g - r, r), 0, b / 2, 0, c.roce, R.CoefficientCombineRule.Min)
    for (const s of [-1, 1]) { pieza(R.ColliderDesc.cuboid(g / 2, h / 2, l + g), s * (w + g / 2), b + h / 2, 0, 0.15, R.CoefficientCombineRule.Min); pieza(R.ColliderDesc.cuboid(w, h / 2, g / 2), 0, b + h / 2, s * (l + g / 2), 0.15, R.CoefficientCombineRule.Min) }
    this.obj = modelo(c.modelo); escena.add(this.obj); this.pose = new Pose(this.cuerpo.translation(), this.cuerpo.rotation()); this.verP = this.pose.p.clone(); this.verQ = this.pose.q.clone()
    this.gancho = new T.Vector3(0, b + 0.04, l + g + 0.04); this.ata = this.gancho.clone(); this.giro = 0; this.liviano = 1; this.alivio = 1; this.agarre = 1; this.suelo = 1; this.guiado = false; this.sube = 0; this.cupo = c.cupo
    // Lugares para los minerales, piso por piso. Lo que pasa del borde se va juntando hacia el medio.
    const nx = Math.floor(c.ancho / 0.185), nz = Math.floor(c.largo / 0.185); this.lugares = []; for (let k = 0; k < 9; k++) { const L = [], y = b + 0.09 + k * 0.145, m = 1 - 0.16 * Math.max(0, (y - b - h) / 0.145 + 0.4); if (m < 0.3) break; for (let i = 0; i < nx * nz; i++) { const u = (i % nx + 0.5) / nx - 0.5 + (hash3(i, k, 3) - 0.5) * 0.05, v = ((i / nx | 0) + 0.5) / nz - 0.5 + (hash3(i, k, 7) - 0.5) * 0.05; L.push({ p: new T.Vector3(u * c.ancho * m * 0.94, y + (hash3(i, k, 5) - 0.5) * 0.03, v * c.largo * m * 0.96), o: hash3(i, k, 11) }) } this.lugares.push(...L.sort((p, q) => p.o - q.o).map((q) => q.p)) }
    this.soga = new T.Mesh(new T.BufferGeometry(), new T.MeshStandardMaterial({ color: '#8d744d', roughness: 1, flatShading: true })); this.soga.frustumCulled = false; this.soga.castShadow = true; this.soga.visible = false; escena.add(this.soga); this.armarSoga()
  }
  /** `quien` es el jugador que lleva la soga y `yo` el que pregunta: jugando con otros, para cada uno `tirando` es si la lleva él. */
  get tirando() { return !!this.quien && (!this.yo || this.quien === this.yo) }
  get kg() { let s = 0; for (const p of this.carga) s += p.kg; return s }
  get lleno() { return this.carga.size >= this.cupo }
  /** El primer lugar vacío para un mineral */
  libre() { const u = new Set(); for (const p of this.carga) u.add(p.lugar); let i = 0; while (u.has(i)) i++; return Math.min(i, this.lugares.length - 1) }
  get lentitud() { return 1 - lim(this.d.freno * this.liviano * this.suelo * (0.45 + this.kg * this.alivio / 110), 0, 0.62) }
  quitar() { this.f.mundo.removeRigidBody(this.cuerpo); this.escena.remove(this.obj, this.soga); this.soga.geometry.dispose() }
  mundo(v, out = new T.Vector3()) { return out.copy(v).applyQuaternion(this.pose.q).add(this.pose.p) }
  local(p, out = new T.Vector3()) { return out.copy(p).sub(this.pose.p).applyQuaternion(Carro.q.copy(this.pose.q).invert()) }
  adentro(p) { const q = this.local(p, Carro.v), d = this.d; return Math.abs(q.x) < d.ancho / 2 && Math.abs(q.z) < d.largo / 2 && q.y > d.base && q.y < d.base + d.alto + 0.45 }
  distancia(x, y, z) { const q = this.local({ x, y, z }, Carro.v), d = this.d, a = Math.abs(q.x) - d.ancho / 2 - g, b = Math.abs(q.y - (d.base + d.alto) / 2) - (d.base + d.alto) / 2, c = Math.abs(q.z) - d.largo / 2 - g; return Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(c, 0)) + Math.min(0, Math.max(a, b, c)) }
  velEn(p) { const v = this.cuerpo.linvel(), w = this.cuerpo.angvel(), x = p.x - this.pose.p.x, y = p.y - this.pose.p.y, z = p.z - this.pose.p.z; return { x: v.x + w.y * z - w.z * y, y: v.y + w.z * x - w.x * z, z: v.z + w.x * y - w.y * x } }
  agarrar(j) {
    if (this.quien && this.quien !== j) return false
    if (new T.Vector3(0, 1, 0).applyQuaternion(this.pose.q).y < 0.5) { const e = new T.Euler().setFromQuaternion(this.pose.q, 'YXZ'); this.cuerpo.setRotation(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), e.y), true); this.cuerpo.setTranslation({ x: this.pose.p.x, y: this.pose.p.y + 0.3, z: this.pose.p.z }, true); this.cuerpo.setAngvel({ x: 0, y: 0, z: 0 }, true) }
    this.quien = j; this.puntos = null; this.giro = j.giro; this.pose.leer(this.cuerpo); this.atar(j); this.tiro = Math.max(SOGA, this.mano(j).distanceTo(this.mundo(this.gancho))); /* de lejos, la soga se va recogiendo */ this.chocar(false); this.cuerpo.wakeUp()
  }
  /** Al jugador lo frena, pero él no lo empuja (setSolverGroups). Mientras se tira, el jugador puede pasar por encima del carro: en un túnel angosto quedaría encerrado */
  chocar(si) { if (this.choca === si) return; this.choca = si; for (const c of this.cajas) c.setCollisionGroups(si ? GR.carro : GR.carroSuelto) }
  /** La soga se ata a la punta que quede más cerca del jugador, así nunca hay que dar vuelta el carro */
  atar(j) { const z = this.local(j.pose.p, Carro.v).z, m = this.d.largo / 2 + 0.25; if (Math.abs(z) > m) this.gancho.z = Math.sign(z) * (this.d.largo / 2 + g + 0.04) }
  soltar() { this.quien = null; this.tension = 0 }
  /** Mano que lleva la soga: a la altura de la cadera. Sigue el giro del cuerpo con un poco de demora y no depende de hacia dónde se mira en vertical. */
  mano(j) { const p = j.pose.p, s = Math.sin(this.giro), c = Math.cos(this.giro); return new T.Vector3(p.x + c * 0.2 + s * 0.05, p.y + 0.06 - j.baja * 0.7, p.z - s * 0.2 + c * 0.05) }
  /** La soga tensa no deja alejarse al jugador */
  frenar(j) { const m = this.mano(j), a = this.mundo(this.gancho), d = m.sub(a); d.y = 0; const L = d.length(); if (L < this.tiro + 0.35) return; d.divideScalar(L); const v = j.vel.x * d.x + j.vel.z * d.z; if (v > 0) { const k = lim((L - this.tiro - 0.35) / 0.7); j.vel.x -= d.x * v * k; j.vel.z -= d.z * v * k } }
  paso(j) {
    const M = this.d.masa + this.kg, arriba = new T.Vector3(0, 1, 0).applyQuaternion(this.pose.q), recto = lim((arriba.y - 0.62) / 0.25) // 1: apoyado; 0: por volcar
    if (!this.cuerpo.isSleeping()) { const e = arriba.cross(new T.Vector3(0, 1, 0)), k = M * 7 * PASO * this.d.largo * this.agarre * (this.quien ? 1 + 2.5 * (1 - recto) : 1); this.cuerpo.applyTorqueImpulse({ x: e.x * k, y: 0, z: e.z * k }, false) }
    if (!this.quien) { if (this.choca && this.distancia(j.pose.p.x, j.pose.p.y - 0.4, j.pose.p.z) < 0.12) this.chocar(false) /* se le vino encima: que no lo encierre */; if (!this.choca && this.distancia(j.pose.p.x, j.pose.p.y - 0.4, j.pose.p.z) > 0.34) this.chocar(true); return }
    if (this.guiado) return; j = this.quien; this.atar(j); const a = this.mundo(this.gancho), d = this.mano(j).sub(a), L = d.length(); if (L > 4.2) return this.soltar(), this.alCortar?.(j)
    this.tiro = Math.max(SOGA, this.tiro - 0.9 * PASO); const e = L - this.tiro; this.tension = lim(e / 0.6); d.divideScalar(L)
    const v = this.velEn(a), va = v.x * d.x + v.y * d.y + v.z * d.z, P = j.pose, vj = Math.max(0, ((P.p.x - P.p0.x) * d.x + (P.p.z - P.p0.z) * d.z) / PASO)
    if (e <= 0) {
      // Floja: el carro acompaña el paso y frena antes de alcanzar al jugador, en vez de pasarlo de largo
      const h = Math.hypot(d.x, d.z) || 1, w = this.cuerpo.linvel(), V = Math.hypot(w.x, w.z); if (V < 0.02) return
      const hx = d.x / h, hz = d.z / h, sobra = w.x * hx + w.z * hz - vj, de_mas = V - Math.hypot(P.p.x - P.p0.x, P.p.z - P.p0.z) / PASO, tope = 14 * PASO
      const f = sobra > 0 ? Math.min(sobra, (9 * sobra + 26 * Math.max(0, 0.95 - L)) * PASO, tope) * M : 0, k = de_mas > 0.1 ? Math.min(de_mas, 6 * de_mas * PASO, tope) / V * M : 0
      this.cuerpo.applyImpulse({ x: -hx * f - w.x * k, y: 0, z: -hz * f - w.z * k }, true); return
    }
    // Trabado, cuenta la fuerza que hace el jugador aunque no avance
    const quiere = Math.max(vj, 0.7 * (j.vel.x * d.x + j.vel.z * d.z)), f = lim(62 * e + 15 * (quiere - va), 0, 25) * M * PASO; if (f > 0) this.cuerpo.applyImpulseAtPoint({ x: d.x * f, y: d.y * f * recto, z: d.z * f }, a, true)
    // Si está trabado contra un escalón de tierra, la soga también lo levanta, mientras no lo ponga de punta
    if (e > 0.22 && va < 0.25) this.cuerpo.applyImpulseAtPoint({ x: 0, y: M * 10 * PASO * this.agarre * recto, z: 0 }, a, true)
  }
  tras(t, j) {
    this.pose.leer(this.cuerpo); if (this.quien) this.colgar(t, this.quien); const p = this.pose.p, v = this.cuerpo.linvel(); const va = this.rapidez; this.rapidez = Math.hypot(v.x, v.y - this.sube, v.z); if (va - this.rapidez > 0.7) this.alGolpe?.(lim((va - this.rapidez) / 3, 0.2, 1))
    if (p.y < -0.9 && t.valor(p.x, p.y + this.d.base + 0.1, p.z) < -0.15) { const n = t.normal(p.x, p.y + 0.3, p.z); this.cuerpo.setTranslation({ x: p.x + n[0] * 0.06, y: p.y + 0.09, z: p.z + n[2] * 0.06 }, true); this.cuerpo.setLinvel({ x: 0, y: 0, z: 0 }, true) }
    const fr = Carro.v.set(0, 0, 1).applyQuaternion(this.pose.q); this.rodado += (v.x * fr.x + v.y * fr.y + v.z * fr.z) * PASO
    return new T.Vector3(0, 1, 0).applyQuaternion(this.pose.q).y < 0.25 && this.carga.size > 0 // volcó
  }
  /** La soga cuelga, se apoya en el piso y se tensa: puntos unidos por tramos de largo fijo, a paso de física */
  colgar(t, j) {
    let dg = j.giro - this.giro; dg = Math.atan2(Math.sin(dg), Math.cos(dg)); this.giro += dg * 0.16
    // Al cambiar de punta, el nudo corre por el borde del carro
    const G = this.gancho, A = this.ata, dz = G.z - A.z, m = 0.09; A.z += lim(dz, -m, m); A.y += ((Math.abs(dz) > 0.2 ? this.d.base + this.d.alto + 0.05 : G.y) - A.y) * 0.3; A.x = 0
    const a = this.mundo(A), b = this.mano(j); let P = this.puntos
    if (!P) { P = this.puntos = Array.from({ length: N }, (_, i) => { const p = a.clone().lerp(b, i / (N - 1)); return { p, q: p.clone(), v: p.clone() } }) }
    const largo = Math.max(this.tiro + LARGO - SOGA, a.distanceTo(b) * 1.004) / (N - 1), y0 = this.pose.p.y
    for (let i = 0; i < N; i++) { const n = P[i], x = n.p.x, y = n.p.y, z = n.p.z; n.q.copy(n.p); n.p.x += (x - n.v.x) * 0.94; n.p.y += (y - n.v.y) * 0.94 - 9.8 * PASO * PASO; n.p.z += (z - n.v.z) * 0.94; n.v.set(x, y, z) }
    for (let k = 0; k < 14; k++) {
      P[0].p.copy(a); P[N - 1].p.copy(b)
      for (let i = 0; i < N - 1; i++) { const u = P[i].p, w = P[i + 1].p, x = w.x - u.x, y = w.y - u.y, z = w.z - u.z, L = Math.hypot(x, y, z) || 1e-6, wa = i ? 1 : 0, wb = i < N - 2 ? 1 : 0, c = (L - largo) / L / (wa + wb); if (wa) { u.x += x * c; u.y += y * c; u.z += z * c } if (wb) { w.x -= x * c; w.y -= y * c; w.z -= z * c } }
      if (k % 5 === 3) for (let i = 1; i < N - 1; i++) { const n = P[i].p; if (n.y > -0.3) { const s = Math.min(y0, j.pose.p.y - 0.78) + 0.02; if (n.y < s && s > -0.3) n.y = s } else { const q = t.valor(n.x, n.y, n.z); if (q < 0.02) { const h = t.normal(n.x, n.y, n.z), e = Math.min(0.06, 0.02 - q); n.x += h[0] * e; n.y += h[1] * e; n.z += h[2] * e } } }
    }
    P[0].p.copy(a); P[N - 1].p.copy(b)
  }
  armarSoga() { const n = N, l = 6, i = []; for (let a = 0; a < n - 1; a++) for (let b = 0; b < l; b++) { const c = (b + 1) % l; i.push(a * l + b, a * l + c, (a + 1) * l + c, a * l + b, (a + 1) * l + c, (a + 1) * l + b) } this.soga.geometry.setIndex(i); this.soga.geometry.setAttribute('position', new T.BufferAttribute(new Float32Array(n * l * 3), 3)); this.soga.geometry.setAttribute('normal', new T.BufferAttribute(new Float32Array(n * l * 3).fill(0.577), 3)) }
  /** subida: diferencia de altura entre los ojos dibujados y el cuerpo (los escalones se suavizan) */
  dibujar(a, subida, cam) {
    this.pose.en(a, this.verP, this.verQ); this.obj.position.copy(this.verP); this.obj.quaternion.copy(this.verQ); for (const r of this.obj.userData.ruedas) r.rotation.x = this.rodado / (this.d.base * 0.62)
    const S = this.puntos; this.soga.visible = !!this.quien && !!S; if (!this.tirando) subida = 0; if (!this.soga.visible) return
    const V = Carro.pts ||= Array.from({ length: N }, () => new T.Vector3()), P = this.soga.geometry.attributes.position, eje = Carro.e1, u = Carro.e2, w = Carro.e3
    for (let i = 0; i < N; i++) { V[i].lerpVectors(S[i].q, S[i].p, a); V[i].y += subida * (i / (N - 1)) ** 2 }
    // La punta que tiene el jugador nunca queda a la vista: si se mira para abajo, sale por el borde de la pantalla
    const mia = this.tirando, F = cam.worldToLocal(eje.copy(V[N - 1])), alto = Math.tan(cam.fov * 0.00873) * Math.max(0, -F.z) + 0.05, baja = mia && F.z < 0 && Math.abs(F.x) < alto * cam.aspect && F.y > -alto ? F.y + alto : 0
    if (baja) { u.setFromMatrixColumn(cam.matrixWorld, 1); for (let i = 1; i < N; i++) V[i].addScaledVector(u, -baja * (i / (N - 1)) ** 3) }
    for (let i = 0; i < N; i++) { eje.copy(V[Math.min(N - 1, i + 1)]).sub(V[Math.max(0, i - 1)]).normalize(); u.set(-eje.z, 0.001, eje.x).normalize(); w.crossVectors(eje, u); for (let k = 0; k < 6; k++) { const q = k / 6 * 6.283 + i * 0.7, r = 0.012, c = Math.cos(q) * r, s = Math.sin(q) * r; P.setXYZ(i * 6 + k, V[i].x + u.x * c + w.x * s, V[i].y + u.y * c + w.y * s, V[i].z + u.z * c + w.z * s) } }
    P.needsUpdate = true
  }
}
Carro.v = new T.Vector3(); Carro.q = new T.Quaternion(); Carro.e1 = new T.Vector3(); Carro.e2 = new T.Vector3(); Carro.e3 = new T.Vector3()
