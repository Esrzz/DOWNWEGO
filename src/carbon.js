// Pedazos de carbón y de los otros minerales (tipo: ver MINERALES): cuerpos sueltos que se tiran, se juntan y se apilan en el carro.
import * as T from 'three'
import { R, GR, PASO, Pose } from './fisica.js'
import { MAT, pintar } from './modelos.js'
import { azar, hash3 } from './ruido.js'
import { MINERALES, TIERRA, PAQUETES, escala } from './datos.js'
import { Quietos, doble } from './quietos.js'
const VAR = 4, MAX = 500, DIB = 512 /* para empezar: `crecer` */, VOL_KG = 0.021 / 3 // m³ de veta por kilo
export const kgDe = (vol) => vol / VOL_KG

/** Por mineral: color de la piedra, cuántas caras son de mineral, rugosidad, metal y brillo propio */
const VETEADO = { 3: ['#4a3a33', 0.58, 0.36, 0.62, 0], 4: ['#4a3a33', 0.58, 0.42, 0.62, 0], 5: ['#8d8a84', 0.58, 0.26, 0.62, 0.06], 6: ['#4c3f5e', 0.8, 0.14, 0.1, 0.06], 8: ['#38443c', 0.72, 0.3, 0.08, 0.03], 9: ['#4a3034', 0.72, 0.12, 0.1, 0.08], 10: ['#4d545c', 0.68, 0.06, 0.1, 0.1], 22: ['#4a4038', 0.55, 0.42, 0.5, 0], 23: ['#4b4c52', 0.58, 0.2, 0.8, 0.02], 24: ['#3a3d46', 0.6, 0.22, 0.8, 0.02], 25: ['#30364c', 0.74, 0.1, 0.1, 0.08], 26: ['#36402f', 0.72, 0.1, 0.1, 0.08], 27: ['#4a342c', 0.74, 0.1, 0.1, 0.16] }
/** Lo que sale de las máquinas, a 3 kg: lingote, piedra prensada, joya, bolsa y adoquín */
export const FORMAS = {
  /** Cajón de madera con dos zunchos del color de lo que lleva: los primeros 36 vértices son la madera */
  paquete() { const P = []; for (const [x, y, z] of [[0.24, 0.186, 0.24], [0.05, 0.196, 0.25], [0.25, 0.196, 0.05]]) P.push(...new T.BoxGeometry(x, y, z).toNonIndexed().attributes.position.array); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); return g },
  lingote() { const g = new T.CylinderGeometry(0.075, 0.105, 0.085, 4, 1); g.rotateY(Math.PI / 4); g.scale(1.75, 1, 0.8); return g },
  prensada() { const g = new T.CylinderGeometry(0.105, 0.115, 0.062, 8, 1); return g },
  joya() { const g = new T.LatheGeometry([[0.0001, 0.062], [0.066, 0.058], [0.112, 0.022], [0.108, 0.01], [0.0001, -0.085]].map((p) => new T.Vector2(...p)).reverse(), 10); return g },
  /** Bolsa de abono: panzona y chata, con las orejas atadas en las puntas */
  bolsa() { const N = 8, X = [-0.165, -0.13, -0.112, -0.05, 0.03, 0.1, 0.128, 0.165], RY = [0.02, 0.012, 0.042, 0.056, 0.059, 0.044, 0.012, 0.022], RZ = [0.05, 0.022, 0.074, 0.098, 0.094, 0.078, 0.022, 0.054], P = [], I = []; X.forEach((x, i) => { for (let k = 0; k < N; k++) { const g = (k + 0.5) / N * 6.2832, j = 0.94 + hash3(i, k, 21) * 0.12; P.push(x, Math.sin(g) * RY[i] * j, Math.cos(g) * RZ[i] * j) } }); for (let i = 0; i < 7; i++) for (let k = 0; k < N; k++) { const a = i * N + k, b = i * N + (k + 1) % N; I.push(a, b + N, b, a, a + N, b + N) } for (const [o, d] of [[0, 0], [7 * N, 1]]) for (let k = 1; k < N - 1; k++) I.push(...(d ? [o, o + k + 1, o + k] : [o, o + k, o + k + 1])); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); return g },
  /** Adoquín: bloque con los cantos gastados y la cara de arriba apenas abombada */
  adoquin() { const g = new T.BoxGeometry(0.21, 0.095, 0.135, 3, 2, 2), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i), e = (Math.abs(x) > 0.1) + (Math.abs(y) > 0.045) + (Math.abs(z) > 0.065), k = e > 2 ? 0.87 : e > 1 ? 0.94 : 1.02, j = (n) => (hash3(Math.round(x * 90), Math.round(y * 90) + n, Math.round(z * 90)) - 0.5) * 0.006; a.setXYZ(i, x * k + j(1), y * k + j(2), z * k + j(3)) } return g }
}
export const PULIDO = { lingote: [0.24, 0.85, 0.05], prensada: [0.3, 0.1, 0.05], joya: [0.05, 0.1, 0.3], bolsa: [0.95, 0, 0], adoquin: [0.9, 0, 0], paquete: [0.5, 0.15, 0.04] }
/** Cuántas formas distintas tiene un tipo */
const GEO = {}
/** Un pedazo suelto para mostrar, sin cuerpo: el que se lleva en la mano */
export const piedra = (t, material) => { const m = new T.Mesh(GEO[t], material); m.scale.setScalar(0.85); return m }
export const formasDe = (t) => (MINERALES[t].forma ? 1 : VAR)
/** Piedra oscura con caras del mineral */
function veteada(g, tipo, i) {
  const [base, lleno, rug, met, bri] = VETEADO[tipo], q = pintar(g, new T.Color('#fff'), [0.8, 0, 0], i + 9), a = q.attributes.color, f = q.attributes.info, c = new T.Color(MINERALES[tipo].color), p = new T.Color(base)
  for (let v = 0; v < a.count; v++) { const t = (v / 3) | 0, si = hash3(t, tipo, i + 2) < lleno, w = si ? c : p; a.setXYZ(v, a.getX(v) * w.r, a.getY(v) * w.g, a.getZ(v) * w.b); f.setXYZ(v, si ? rug : 0.8, si ? met : 0, si ? bri : 0) }
  return q
}

export class Carbon {
  constructor(f, terreno, escena) {
    this.f = f; this.t = terreno; this.lista = []; this.resto = {}; this.formas = []; this.hechas = {}; this.mallas = []; this.porCol = new Map()
    const A = azar(3), c = new T.Color('#2b2d35')
    for (let i = 0; i < VAR; i++) {
      const g = new T.IcosahedronGeometry(0.1, 0), a = g.attributes.position, pts = new Map(); for (let j = 0; j < a.count; j++) { const k = [a.getX(j), a.getY(j), a.getZ(j)].map((q) => q.toFixed(3)).join(); if (!pts.has(k)) pts.set(k, [0.75 + A() * 0.5, 0.7 + A() * 0.45, 0.8 + A() * 0.45]); const q = pts.get(k); a.setXYZ(j, a.getX(j) * q[0], a.getY(j) * q[1], a.getZ(j) * q[2]) }
      this.formas.push(new Float32Array(a.array)); for (const t of Object.keys(MINERALES)) { if (MINERALES[t].forma) continue; const m = new T.InstancedMesh(+t === 1 ? pintar(g, c, [0.26, 0.12, 0], i + 1) : TIERRA.de.includes(+t) ? pintar(g, new T.Color(MINERALES[t].color), [0.96, 0, 0], i + 5) : veteada(g, +t, i), MAT, DIB); this.sumar(t, m, escena) }
    }
    for (const t of Object.keys(MINERALES)) { const q = MINERALES[t].forma; if (!q) continue; const g = pintar(FORMAS[q](), new T.Color(MINERALES[t].color), PULIDO[q], +t); this.sumar(t, new T.InstancedMesh(g, MAT, DIB), escena); this.hechas[t] = new Float32Array(g.attributes.position.array) }
    for (const t of PAQUETES) { const g = pintar(FORMAS.paquete(), new T.Color(MINERALES[t].color), PULIDO.paquete, t), a = g.attributes.color, f = g.attributes.info, w = new T.Color('#a8743e'); for (let i = 0; i < 36; i++) { const k = 0.8 + hash3((i / 6) | 0, 3, 7) * 0.4; a.setXYZ(i, w.r * k, w.g * k, w.b * k); f.setXYZ(i, 0.85, 0, 0) } this.sumar(t, new T.InstancedMesh(g, MAT, 64), escena); this.hechas[t] = new Float32Array(g.attributes.position.array) }
    this.quietos = new Quietos(this.mallas)
  }
  sumar(t, m, escena) { GEO[t] ||= m.geometry; m.count = 0; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; (this.mallas[t] ||= []).push(m); escena.add(m) }
  desc(p) { const v = this.hechas[p.tipo] || this.formas[p.forma], s = p.esc; return R.ColliderDesc.convexHull(v.map((q) => q * s)).setMass(p.kg).setFriction(0.85).setRestitution(0.05) }
  /** Un montón de tierra o de piedra que sale de los golpes. Para que no se llene la mina, si hay demasiados sueltos se deshace el más viejo que quede lejos. */
  terron(kg, pos, hacia, tipo = 7) {
    const L = this.lista.filter((p) => TIERRA.de.includes(p.tipo) && p.cuerpo && p.pose.p.y < -0.5); if (L.length >= TIERRA.sueltos) this.quitar(L.find((p) => p.pose.p.distanceTo(pos) > 6) || L[0])
    const r = () => Math.random() - 0.5; return this.alCarro(this.crear(Math.round(kg * 10) / 10, { x: pos.x + hacia.x * 0.2, y: pos.y + hacia.y * 0.2, z: pos.z + hacia.z * 0.2 }, { x: hacia.x * 1.4 + r(), y: hacia.y + 1.2, z: hacia.z * 1.4 + r() }, null, tipo))
  }
  /** Los que andan por el piso: los del carro no cuentan */
  get sueltos() { let n = 0; for (const p of this.lista) if (p.cuerpo) n++; return n }
  /** forma: cuál de sus piedras es; si no se dice, al azar */
  crear(kg, pos, vel, rot, tipo = 1, forma) {
    if (this.sueltos >= MAX) return null
    const p = { kg, tipo, forma: forma ?? Math.floor(Math.random() * formasDe(tipo)), esc: escala(tipo, kg), quieto: 0, carro: null }
    this.soltarCuerpo(p, pos, rot || new T.Quaternion().random(), vel); p.pose = new Pose(p.cuerpo.translation(), p.cuerpo.rotation()); this.lista.push(p); return p
  }
  soltarCuerpo(p, pos, rot, vel) {
    p.cuerpo = this.f.mundo.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(pos.x, pos.y, pos.z).setRotation(rot).setLinvel(vel?.x || 0, vel?.y || 0, vel?.z || 0).setLinearDamping(0.25).setAngularDamping(1.6).setCcdEnabled(true))
    p.col = this.f.mundo.createCollider(this.desc(p).setCollisionGroups(GR.pieza), p.cuerpo); this.porCol.set(p.col.handle, p); p.quieto = 0
  }
  quitar(p) { this.porCol.delete(p.col.handle); p.cuerpo ? this.f.mundo.removeRigidBody(p.cuerpo) : this.f.mundo.removeCollider(p.col, true); if (p.carro) p.carro.carga.delete(p); this.lista.splice(this.lista.indexOf(p), 1); p.fuera = true }
  /** Junta lo que se va sacando de cada mineral y lo suelta en pedazos de 2 a 4 kg. Los más raros, de a menos. */
  sacar(vols, pos, hacia) {
    let n = 0; for (const [t, vol] of Object.entries(vols)) { const min = t > 4 && +t !== 22 ? 0.8 : 2; this.resto[t] = (this.resto[t] || 0) + kgDe(vol)
      while (this.resto[t] > min && this.sueltos < MAX) { const kg = Math.min(this.resto[t], min * (1 + Math.random())), r = () => (Math.random() - 0.5); this.resto[t] -= kg; this.alCarro(this.crear(Math.round(kg * 10) / 10, { x: pos.x + hacia.x * 0.16 + r() * 0.2, y: pos.y + hacia.y * 0.16 + r() * 0.2, z: pos.z + hacia.z * 0.16 + r() * 0.2 }, { x: hacia.x * 1.6 + r() * 1.4, y: hacia.y * 1.2 + 1 + Math.random(), z: hacia.z * 1.6 + r() * 1.4 }, null, +t)); this.alSacar?.(+t); n++ } }
    return n
  }
  /** Quien pica con la soga del carro en la mano (`soga`) lo va cargando */
  alCarro(p) { const c = this.soga; if (p && c && !c.lleno) this.meter(p, c, 0.4); return p }
  /** mas: otras cosas tiradas, que también se caen si les sacan el piso */
  despertar(x, y, z, r) { for (const p of this.mas ? [...this.lista, ...this.mas.lista] : this.lista) if (p.cuerpo) { const q = p.pose.p; if (Math.hypot(q.x - x, q.y - y, q.z - z) < r) p.cuerpo.wakeUp() } }
  /** Lo acomoda en el primer lugar libre del carro, volando desde donde esté. Ahí viaja pegado y pesa. */
  meter(p, carro, tarda = 0.3) {
    if (p.cuerpo) { p.v0 = new T.Vector3().copy(p.cuerpo.translation()); p.q0 = new T.Quaternion().copy(p.cuerpo.rotation()); p.vuelo = p.tarda = tarda; this.porCol.delete(p.col.handle); this.f.mundo.removeRigidBody(p.cuerpo); p.cuerpo = null }
    p.lugar = carro.libre(); p.local = carro.lugares[p.lugar].clone(); p.localQ = new T.Quaternion().random(); this.pegar(p, carro)
  }
  pegar(p, carro) { p.col = this.f.mundo.createCollider(this.desc(p).setTranslation(p.local.x, p.local.y, p.local.z).setRotation(p.localQ).setCollisionGroups(GR.carga), carro.cuerpo); p.carro = carro; this.porCol.set(p.col.handle, p); carro.carga.add(p); carro.cuerpo.wakeUp() }
  sacarDelCarro(p) { const c = p.carro, v = c.cuerpo.linvel(), pos = p.col.translation(), rot = p.col.rotation(); this.porCol.delete(p.col.handle); this.f.mundo.removeCollider(p.col, true); c.carga.delete(p); p.carro = null; p.vuelo = 0; this.soltarCuerpo(p, pos, rot, v); p.pose = new Pose(pos, rot) }
  /** Quedó bajo tierra: vuelve al aire */
  desenterrar(p) {
    const q = p.pose.p; if (q.y > -0.35 || this.t.valor(q.x, q.y, q.z) > -0.09) return
    const s = { x: q.x, y: q.y, z: q.z }; for (let k = 0; k < 40 && this.t.valor(s.x, s.y, s.z) < 0.06; k++) { const n = this.t.normal(s.x, s.y, s.z), plano = Math.hypot(...n) < 0.5; s.x += n[0] * 0.08; s.y += plano ? 0.1 : n[1] * 0.08; s.z += n[2] * 0.08 }
    p.cuerpo.setTranslation(s, true); p.cuerpo.setLinvel({ x: 0, y: 0, z: 0 }, true)
  }
  tras(carros, enMano) {
    this.n = (this.n || 0) + 1
    for (let i = this.lista.length - 1; i >= 0; i--) {
      const p = this.lista[i]; if (!p.cuerpo) { if (p.vuelo > 0 && (p.vuelo -= PASO) <= 0) this.alMeter?.(p); continue }
      const dormido = p.cuerpo.isSleeping(); if (dormido && p.dorm) continue; p.dorm = dormido
      p.pose.leer(p.cuerpo); const q = p.pose.p, w0 = p.cuerpo.linvel(), v0 = Math.hypot(w0.x, w0.y, w0.z); if (p.va - v0 > 1.1 && !enMano.includes(p)) this.alChocar?.(p, Math.min(1, (p.va - v0) / 5)); p.va = v0
      const carro = carros.length && !enMano.includes(p) && carros.find((c) => c.adentro(q)); if (carro) { const v = p.cuerpo.linvel(), w = carro.velEn(q); if (Math.hypot(v.x - w.x, v.y - w.y, v.z - w.z) < 0.35) p.quieto += PASO; else p.quieto = 0; if (p.quieto > 0.15) { if (!carro.lleno) { this.meter(p, carro, 0.16); continue } p.quieto = 0; this.rebalsa(p, carro) } }
      if ((this.n + i) % 6 === 0) this.desenterrar(p)
    }
  }
  /** No entra más: lo que cayó encima se va para el costado */
  rebalsa(p, carro) { const s = carro.local(p.pose.p).x < 0 ? -1 : 1, d = new T.Vector3(s, 0, 0).applyQuaternion(carro.pose.q); p.cuerpo.setLinvel({ x: d.x * 1.7, y: 2.3, z: d.z * 1.7 }, true); this.alRebalsar?.() }
  /** Más lugar para dibujar un mineral: no hay tope de cuántos se ven */
  crecer(m) { const a = m.instanceMatrix, b = doble(a); m.dispose(); if (a === m.todas) { m.todas = b; m.entera = true } else if (m.van) m.sueltas = b; m.instanceMatrix = b; return m }
  dibujar(a) {
    const F = this.quietos, n = Carbon.N ||= {}, P = Carbon.P ||= new T.Vector3(), Q = Carbon.Q ||= new T.Quaternion(), S = Carbon.S ||= new T.Vector3(), M = Carbon.M ||= new T.Matrix4()
    this.antes?.() // lo que está quieto se acomoda primero: va adelante
    for (const t in this.mallas) { const k = n[t] ||= [0, 0, 0, 0], L = this.mallas[t]; for (let i = 0; i < L.length; i++) k[i] = F.cuantos(L[i]) }
    for (const p of this.lista) { if (p.carro) { P.copy(p.local).applyQuaternion(p.carro.verQ).add(p.carro.verP); Q.copy(p.carro.verQ).multiply(p.localQ); if (p.vuelo > 0) { const k = Math.min(1, 1 - (p.vuelo - a * PASO) / p.tarda), s = k * k * (3 - 2 * k), y = P.y; P.lerpVectors(p.v0, P, s); P.y = p.v0.y + (y - p.v0.y) * s + Math.sin(k * Math.PI) * (0.12 + p.tarda * 0.7); Q.slerpQuaternions(p.q0, Q, s) } } else if (p.dorm) { P.copy(p.pose.p); Q.copy(p.pose.q) } else p.pose.en(a, P, Q); this.mallas[p.tipo][p.forma].setMatrixAt(n[p.tipo][p.forma]++, M.compose(P, Q, S.setScalar(p.esc))) }
    this.demas?.((t, f, m) => { let q = this.mallas[t][f]; if (n[t][f] >= q.instanceMatrix.count) q = this.crecer(q); q.setMatrixAt(n[t][f]++, m) }) // lo que está en almacenes y cintas
    for (const t in this.mallas) this.mallas[t].forEach((m, i) => { const q = n[t][i]; m.visible = q > 0; m.count = q; if (F.subir(m, q)) m.instanceMatrix.needsUpdate = true })
  }
}
