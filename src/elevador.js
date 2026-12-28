// El elevador: una plataforma de tablas colgada de una soga que une el galpón con los pisos de la mina.
// El cuerpo es cinemático: empuja lo que tiene encima (carro, minerales) y el jugador suma su movimiento en `jugador.js`.
import * as T from 'three'
import { R, G as GRUPO, grupos, PASO, Pose } from './fisica.js'
import { PLATAFORMAS, MOTORES, POZOS, pozoDe } from './datos.js'
import { Carpintero } from './galpon.js'
import { lim } from './ruido.js'
const HIERRO = [0.5, 0.75, 0], PASO_ALTO = 2.1, SUBE = 1.72, TAMBOR = 2.5, ARCO = 2.06, /** Con la plataforma más abajo que esto, las tapas del galpón se cierran */ TAPA = -ARCO - 0.3, V = new T.Vector3()

export class Elevador {
  constructor(f, escena) {
    this.f = f; this.escena = escena; this.y = 0; this.v = 0; this.dy = 0; this.hacia = 0; this.anda = false; this.destino = 1; this.mete = null; this.cajas = []; this.giro = 0; this.metros = 0
    this.g = new T.Group(); escena.add(this.g); this.soga = new T.Mesh(new T.CylinderGeometry(0.018, 0.018, 1, 6), new T.MeshStandardMaterial({ color: '#8d744d', roughness: 1, flatShading: true })); this.soga.castShadow = true
  }
  /** Alturas donde para: el galpón y cada piso de la mina */
  get paradas() { return this.L }
  /** Contrapeso y freno: ver `elevDe` */
  D = { aguanta: 1, arranca: 1 }
  /** Arma todo según las mejoras. Lo que ya estaba en una parada sigue en la misma. */
  armar(plat, motor, pozo) {
    if (this.plat === plat && this.motor === motor && this.pozo === pozo) return false; const antes = this.L; this.quitar(); Object.assign(this, { plat, motor, pozo }); this.d = PLATAFORMAS[plat]; const P = this.P = pozoDe(plat), L = this.L = [0, ...POZOS.slice(0, pozo + 1).map((p) => p.y + 0.02)]
    this.cx = (P.x0 + P.x1) / 2; if (this.hacia >= L.length || (antes && antes.length > L.length && this.y < L.at(-1))) { this.hacia = L.length - 1; this.y = L[this.hacia]; this.v = 0; this.anda = false } this.destino = this.hacia ? 0 : Math.min(this.destino, L.length - 1)
    this.fijo(); this.forro(); this.mesa(); this.puertas(); return true
  }
  quitar() { for (const c of this.cajas) this.f.mundo.removeCollider(c, true); this.cajas = []; if (this.cuerpo) this.f.mundo.removeRigidBody(this.cuerpo); this.cuerpo = null; for (const m of [...this.g.children]) { this.g.remove(m); if (m !== this.soga) m.traverse((q) => q.geometry?.dispose()) } }
  caja(...q) { const c = this.f.caja(...q); this.cajas.push(c); return c }
  sumar(c, mueve) { const m = c.malla(); if (mueve) m.matrixAutoUpdate = true; this.g.add(m); return m }
  /** Arriba: torre y tambor. Sin baranda: se entra y se sale por los cuatro lados. */
  fijo() {
    const { P, cx } = this, c = new Carpintero(21), O = '#3a291c', M = '#4b3423', w = P.x1 - P.x0, l = P.z1 - P.z0
    for (const x of [P.x0 - 0.05, P.x1 + 0.05]) c.tabla(x, -0.1, 0, 0.09, 0.2, l + 0.18, O); for (const z of [P.z0 - 0.05, P.z1 + 0.05]) c.tabla(cx, -0.105, z, w, 0.19, 0.08, O)
    for (const x of [P.x0 - 0.06, P.x1 + 0.055]) { for (const z of [P.z0 - 0.05, P.z1 + 0.05]) c.tabla(x, 1.33, z, 0.1, 2.68, 0.1, M, { torcido: 1.4 }); c.tabla(x, 2.62, 0, 0.1, 0.12, l + 0.3, O); for (const s of [-1, 1]) c.tabla(x, 2.4, s * (l / 2 - 0.2), 0.05, 0.07, 0.62, M, { rot: [s * 0.8, 0, 0] }) }
    for (const z of [-0.3, 0.3]) c.tabla(cx, 2.56, z, w + 0.2, 0.1, 0.09, O)
    if (this.motor) { c.tabla(P.x0 + 0.17, 2.62, 0, 0.2, 0.2, 0.26, ['#5b5652', '#5b5652', '#54463a', '#7a4a2c', '#3f5a66', '#3c6b45', '#8a3a26'][this.motor], { info: [0.45, 0.75, 0] }); if (this.motor === 2 || this.motor === 3) c.tabla(P.x0 + 0.17, 2.82, 0.06, 0.07, 0.24, 0.07, '#2f2c2a', { info: HIERRO }) }
    this.arriba = [this.sumar(c)]; for (const x of [P.x0 - 0.06, P.x1 + 0.055]) for (const z of [P.z0 - 0.05, P.z1 + 0.05]) this.caja(x, 1.3, z, 0.11, 2.6, 0.11); this.tapas()
    // Tambor donde se enrolla la soga
    const t = new Carpintero(22), r = 0.13, met = this.motor > 0; for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; t.tabla(0, Math.cos(a) * r, Math.sin(a) * r, w * 0.5, 0.035, 0.105, met ? '#6b6560' : '#5a4029', { rot: [a, 0, 0], torcido: 0.4, info: met ? HIERRO : [0.92, 0, 0] }) } for (const s of [-1, 1]) for (let i = 0; i < 3; i++) t.tabla(s * w * 0.26, 0, 0, 0.035, 0.42, 0.1, met ? '#4a4644' : '#4a3322', { rot: [i / 3 * 3.14, 0, 0], info: met ? HIERRO : [0.92, 0, 0] })
    t.tabla(0, 0, 0, w + 0.1, 0.05, 0.05, '#3a3634', { info: HIERRO }); this.tambor = this.sumar(t, true); this.tambor.position.set(cx, TAMBOR, 0)
  }
  /** Dos hojas que tapan el pozo en el galpón cuando la plataforma no está: salen de abajo del piso y quedan a su altura */
  tapas() {
    const { P, cx } = this, w = (P.x1 - P.x0) / 2, l = P.z1 - P.z0, cerrada = this.tapado(); this.hojas = [-1, 1].map((s) => { const c = new Carpintero(30 + s), R = c.R; for (let z = -l / 2; z < l / 2 - 0.01;) { const k = Math.min(0.17 + R() * 0.07, l / 2 - z); c.tabla(0, -0.025, z + k / 2, w - 0.025, 0.05, k - 0.008, ['#5d4229', '#6b4d33', '#54391f'][Math.floor(R() * 3)]); z += k } for (const x of [-0.33, 0.33]) c.tabla(x * w * 1.2, -0.004, 0, 0.05, 0.012, l - 0.05, '#3a3634', { info: HIERRO }); const m = this.sumar(c, true); m.userData.s = s; return m })
    this.tapa = this.caja(cx, -0.1, 0, w * 2, 0.2, l); this.tapa.setEnabled(cerrada); this.cubre = cerrada ? 1 : 0; this.ponerTapas()
  }
  tapado() { return this.y < TAPA }
  /** 0: guardadas debajo del piso. 1: cerradas. El último tramo es para subir a la altura del piso. */
  ponerTapas() { const w = (this.P.x1 - this.P.x0) / 2, k = lim(this.cubre / 0.8), sube = lim((this.cubre - 0.8) / 0.2); for (const m of this.hojas) { m.visible = this.cubre > 0.01; m.position.set(this.cx + m.userData.s * (w / 2 + 0.004 + (1 - k) * (w + 0.06)), -0.13 * (1 - sube), 0) } }
  /** Las tapas chocan solo cerradas; al abrirse, lo que tenían encima cae sobre la plataforma que llega */
  cerrar() { const t = this.tapado(); if (this.tapa.isEnabled() !== t) this.tapa.setEnabled(t); for (const p of this.P_) { p.cerrada = !this.esta(p.n); if (p.col && p.col.isEnabled() !== p.cerrada) p.col.setEnabled(p.cerrada) } return t }
  /** El pozo: tablas en los cuatro lados, con una boca en cada piso de la mina */
  forro() {
    const { P, cx, L } = this, w = P.x1 - P.x0, l = P.z1 - P.z0, G = 0.5, fondo = L.at(-1); let y1 = -0.2
    for (const [n, y] of L.entries()) {
      if (!n) continue; const c = new Carpintero(40 + n), R = c.R, bajo = n === L.length - 1 ? y - 0.3 : y - 0.12, h = y1 - bajo, m = (y1 + bajo) / 2, col = () => ['#46311f', '#3b291b', '#513a26'][Math.floor(R() * 3)]
      const lado = (a, b, pon) => { for (let q = a; q < b - 0.01;) { const k = Math.min(0.2 + R() * 0.1, b - q); pon(q + k / 2, k - 0.008, col()); q += k } }
      for (const x of [P.x0 - 0.03, P.x1 + 0.03]) lado(P.z0 - 0.03, P.z1 + 0.03, (z, k, q) => c.tabla(x, m, z, 0.035, h, k, q))
      lado(P.x0, P.x1, (x, k, q) => c.tabla(x, m, P.z1 + 0.03, k, h, 0.035, q)); const boca = y + PASO_ALTO; if (y1 > boca + 0.1) lado(P.x0, P.x1, (x, k, q) => c.tabla(x, (y1 + boca) / 2, P.z0 - 0.03, k, y1 - boca, 0.035, q))
      for (let a = y1 - 1.1; a > bajo + 0.6; a -= 1.5) { for (const x of [P.x0 - 0.002, P.x1 + 0.002]) c.tabla(x, a, 0, 0.022, 0.1, l, '#38271a'); c.tabla(cx, a, P.z1 + 0.002, w, 0.1, 0.022, '#38271a') }
      // Boca: marco, umbral y poste de la campana
      for (const x of [P.x0 - 0.04, P.x1 + 0.04]) c.tabla(x, y + PASO_ALTO / 2, P.z0 - 0.09, 0.13, PASO_ALTO + 0.1, 0.13, '#4b3423', { torcido: 1.6 }); c.tabla(cx, boca + 0.02, P.z0 - 0.09, w + 0.4, 0.16, 0.15, '#3f2b1c', { torcido: 1.6 })
      for (let i = 0; i < 3; i++) c.tabla(cx, y - 0.03, P.z0 - 0.11 - i * 0.19, w + 0.1, 0.06, 0.182, ['#5b412a', '#4c3522', '#664a31'][i]); this.sumar(c)
      for (const x of [P.x0 - 0.02 - G / 2, P.x1 + 0.02 + G / 2]) this.caja(x, m, 0, G, h, l + 0.1); this.caja(cx, m, P.z1 + 0.02 + G / 2, w, h, G); if (y1 > boca) this.caja(cx, (y1 + boca) / 2, P.z0 - 0.02 - G / 2, w, y1 - boca, G); this.caja(cx, y - 0.15, P.z0 - 0.3, w + 0.1, 0.3, 0.58); for (const x of [P.x0 - 0.04, P.x1 + 0.04]) this.caja(x, y + 1.05, P.z0 - 0.09, 0.13, 2.1, 0.13); y1 = bajo
    }
    this.caja(cx, fondo - 0.4, 0, w, 0.2, l)
  }
  /** La plataforma y lo que cuelga con ella */
  mesa() {
    const { P, cx, plat } = this, w = P.x1 - P.x0 - 0.04, l = P.z1 - P.z0 - 0.04, c = new Carpintero(60 + plat), az = c.R, col = [['#5a4029', '#6d5036', '#4b3522'], ['#6b4d33', '#7a5836', '#5a4029'], ['#5f6164', '#54575a', '#686a6d']][plat], met = plat === 2, inf = met ? [0.55, 0.6, 0] : [0.92, 0, 0], poste = plat ? '#4a4644' : '#4b3423', pi = plat ? HIERRO : [0.92, 0, 0]
    for (let z = -l / 2; z < l / 2 - 0.01;) { const k = Math.min(0.16 + az() * 0.06, l / 2 - z); c.tabla((plat ? 0 : (az() - 0.5) * 0.03), -0.03, z + k / 2, w - (plat ? 0 : az() * 0.05), 0.06, k - 0.01, col[Math.floor(az() * 3)], { info: inf }); z += k }
    for (const x of [-1, 0, 1]) c.tabla(x * (w / 2 - 0.12), -0.1, 0, 0.1, 0.08, l, '#38271a')
    // Cuatro postes en las esquinas y el marco del que cuelga: los lados quedan libres
    for (const a of [-1, 1]) { for (const b of [-1, 1]) { c.tabla(a * (w / 2 - 0.04), ARCO / 2, b * (l / 2 - 0.04), 0.07, ARCO, 0.07, poste, { info: pi }); c.tabla(a * (w / 2 - 0.04), ARCO - 0.2, b * (l / 2 - 0.2), 0.035, 0.42, 0.045, poste, { rot: [b * 0.8, 0, 0], info: pi }) } c.tabla(a * (w / 2 - 0.04), ARCO, 0, 0.08, 0.09, l, poste, { info: pi }) }
    c.tabla(0, ARCO, 0, w, 0.11, 0.11, poste, { info: pi }); c.tabla(0, ARCO + 0.08, 0, 0.12, 0.09, 0.12, '#3a3634', { info: HIERRO })
    // Palanca, en el poste del fondo
    const zp = l / 2 - 0.14; c.tabla(w / 2 - 0.06, 1.1, zp, 0.07, 0.24, 0.16, '#3a3634', { info: HIERRO }); c.tabla(w / 2 - 0.13, 1.2, zp - 0.03, 0.03, 0.3, 0.03, '#8a3a26', { rot: [0.25, 0, 0.25], info: [0.6, 0.3, 0] })
    this.obj = this.sumar(c, true); this.obj.position.x = cx; this.cuerpo = this.f.mundo.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(cx, this.y, 0)); this.pose = new Pose(this.cuerpo.translation())
    const s = (x, y, z, a, b, d) => this.f.mundo.createCollider(R.ColliderDesc.cuboid(a / 2, b / 2, d / 2).setTranslation(x, y, z).setFriction(0.9).setCollisionGroups(grupos(GRUPO.FIJO, 0xffff & ~GRUPO.JUGADOR)), this.cuerpo); s(0, -0.15, 0, w + 0.02, 0.3, l + 0.03)
    // El jugador pisa otra losa igual, sin cuerpo: sobre un cuerpo cinemático, el control de Rapier se queda trabado
    this.losa = this.caja(cx, this.y - 0.15, 0, w + 0.02, 0.3, l + 0.03); this.losa.setCollisionGroups(grupos(GRUPO.FIJO, GRUPO.JUGADOR))
    this.g.add(this.soga)
  }
  /** Una tranquera por piso de la mina: baja cuando la plataforma no está. En el galpón no hay: ahí están las tapas. */
  puertas() {
    const { P, cx } = this, w = P.x1 - P.x0; this.P_ = this.L.map((y, n) => {
      if (!n) return { y, z: 0, frente: P.z1 + 0.05, cerrada: !this.esta(0), n, lejos: 2.7 }
      const c = new Carpintero(80 + n); for (const k of [0.16, 0.46, 0.76]) c.tabla(0, k, 0, w - 0.03, 0.09, 0.035, k > 0.7 ? '#7a5836' : '#5d4229'); for (const s of [-1, 1]) c.tabla(s * w * 0.3, 0.46, 0.028, 0.08, 0.76, 0.025, '#4a3322'); c.tabla(0, 0.46, 0.028, 0.08, Math.hypot(w * 0.6, 0.6), 0.025, '#4a3322', { rot: [0, 0, 1.2] })
      const m = this.sumar(c, true), z = P.z0 - 0.05, abre = this.esta(n) ? 1 : 0; m.position.set(cx, y, z); const col = this.caja(cx, y + 0.6, z, w, 1.2, 0.07); col.setEnabled(!abre); return { m, y, z, col, abre, cerrada: !abre, n, lejos: 2.2 }
    })
    // Campana para llamarlo, al lado de cada boca
    for (const p of this.P_) { const c = new Carpintero(90 + p.n), s = p.n ? -1 : 1, x = P.x0 - 0.05, z = (p.frente ?? p.z) + s * 0.1; c.tabla(x, 1.42, z, 0.05, 0.05, 0.16, '#3a3634', { info: HIERRO }); c.tabla(x, 1.34, z + s * 0.06, 0.1, 0.1, 0.1, '#c9a045', { info: [0.3, 0.8, 0.03], torcido: 0.3 }); c.tabla(x, 1.2, z + s * 0.06, 0.014, 0.2, 0.014, '#8d744d'); const m = this.sumar(c, true); m.position.y = p.y; p.campana = new T.Vector3(x, p.y + 1.3, z) }
  }
  esta(n) { return !this.anda && !this.mete && Math.abs(this.y - this.L[n]) < 0.01 }
  /** En qué parada está, o -1 */
  get parada() { return this.L.findIndex((_, n) => this.esta(n)) }
  dentro(x, z, m = 0) { const P = this.P; return x > P.x0 + m && x < P.x1 - m && z > P.z0 + m && z < P.z1 - m }
  /** ¿El jugador va parado (o saltando) sobre la plataforma? p: centro de su cuerpo */
  lleva(p) { const h = p.y - 0.78 - this.y; return h > -0.4 && h < 1.4 && this.dentro(p.x, p.z) }
  /** Con la tranquera cerrada, nadie queda metido en ella: cuánto correrlo en z */
  aparta(q) { const P = this.P; if (q.x < P.x0 - 0.2 || q.x > P.x1 + 0.2) return 0; for (const p of this.P_) if (p.n && p.cerrada && Math.abs(q.y - 0.78 - p.y) < 1) { const d = q.z - p.z; if (Math.abs(d) < 0.33) return -0.03 } return 0 }
  /** La parada que un jugador tiene al lado, o nada. p: centro de su cuerpo; m: cuánto más lejos se acepta */
  frente(p, m = 0) { return this.P_.find((q) => Math.abs(p.y - 0.78 - q.y) < 1 + m / 2 && Math.hypot(this.cx - p.x, q.z - p.z) < q.lejos + m) }
  /** La parada más cercana a una altura */
  cerca(y) { let m = 0; this.L.forEach((v, i) => { if (Math.abs(v - y) < Math.abs(this.L[m] - y)) m = i }); return m }
  /** Elige a dónde va: d, 1 o -1 */
  elegir(d) { const n = this.L.length; do this.destino = (this.destino + d + n) % n; while (this.esta(this.destino)) }
  /** Se eligió una parada en el tablero. Devuelve si se puede ir. */
  poner(n) { if (this.L[n] === undefined || this.esta(n)) return false; this.destino = n; return true }
  nombre(n) { return n ? `a ${Math.round(-this.L[n])} m` : 'al galpón' }
  /** Cómo está el carro: 'dentro', 'fuera' o 'medio' */
  carroEn(c) { if (!c || Math.abs(c.pose.p.y - this.y) > 1) return 'fuera'; let n = 0; const w = c.d.ancho / 2 + 0.03, l = c.d.largo / 2 + 0.03; for (const x of [-w, w]) for (const z of [-l, l]) { c.mundo(V.set(x, 0.1, z), V); if (this.dentro(V.x, V.z, -0.01)) n++ } return n === 4 ? 'dentro' : n || (Math.abs(c.pose.p.x - this.cx) < 1 && this.dentro(c.pose.p.x, c.pose.p.z, -0.2)) ? 'medio' : 'fuera' }
  /** Sale hacia una parada. Devuelve por qué no puede, o ''. */
  ir(n, carro, abordo) {
    if (this.anda || this.mete || this.esta(n)) return 'ya'; const est = this.carroEn(carro), trae = abordo && carro?.tirando
    if (est === 'medio' || (trae && est === 'fuera')) { if (trae && est === 'fuera' && Math.hypot(carro.pose.p.x - this.cx, carro.pose.p.z) > 4.2) return 'El carro quedó lejos. Acercalo a la plataforma.'; const p = this.parada, l = carro.d.largo / 2 + 0.07; this.mete = { t: 0, n, z: p ? this.P.z0 + l : this.P.z1 - l }; carro.guiado = true; carro.chocar(false); return '' }
    this.salir(n); return ''
  }
  /** Los otros carros que están arriba, jugando con más de uno */
  conOtros() { return this.otros?.length ? this.otros.filter((c) => this.carroEn(c) === 'dentro') : [] }
  salir(n) { this.hacia = n; this.anda = true; this.sale = true }
  /** Acomoda el carro sobre la plataforma antes de salir */
  meter(c) {
    const m = this.mete; if (!c) { this.mete = null; return } m.t += PASO; const p = c.cuerpo.translation(), q = new T.Quaternion().copy(c.cuerpo.rotation()), f = new T.Vector3(0, 0, 1).applyQuaternion(q), g = Math.atan2(f.x, f.z), e = Math.atan2(Math.sin(2 * g), Math.cos(2 * g)) / 2, dx = this.cx - p.x, dz = m.z - p.z, d = Math.hypot(dx, dz), v = c.cuerpo.linvel()
    if ((d < 0.03 && Math.abs(e) < 0.05) || m.t > 2) { if (m.t > 2) { c.cuerpo.setTranslation({ x: this.cx, y: this.y + 0.04, z: m.z }, true); c.cuerpo.setRotation(new T.Quaternion().setFromAxisAngle(V.set(0, 1, 0), g - e), true) } c.cuerpo.setLinvel({ x: 0, y: 0, z: 0 }, true); c.cuerpo.setAngvel({ x: 0, y: 0, z: 0 }, true); c.guiado = false; this.mete = null; this.salir(m.n); return }
    const k = Math.min(8, 2.4 / Math.max(d, 0.01)); c.cuerpo.setLinvel({ x: dx * k, y: Math.min(v.y, 0.4), z: dz * k }, true); c.cuerpo.setAngvel({ x: 0, y: lim(-e * 8, -4, 4), z: 0 }, true)
  }
  /** Un paso de física. Va antes que el jugador. */
  paso(jug, carro, carbon) {
    this.dy = 0; if (this.mete) this.meter(carro); if (carro) carro.sube = 0; for (const c of this.otros || []) c.sube = 0
    const t = this.tapa.isEnabled(); if (t && !this.cerrar()) this.despertar(carbon, carro); else if (!t) this.cerrar()
    if (this.anda) {
      const y1 = this.L[this.hacia], falta = Math.abs(y1 - this.y), s = Math.sign(y1 - this.y), cw = this.carroEn(carro) === 'dentro'; if (this.sale) { this.sale = false; this.kg = (cw ? carro.d.masa + carro.kg : 0) + this.conOtros().reduce((n, c) => n + c.d.masa + c.kg, 0); for (const p of carbon.lista) if (p.cuerpo && this.dentro(p.pose.p.x, p.pose.p.z, -0.1) && Math.abs(p.pose.p.y - this.y) < 2) { p.cuerpo.wakeUp(); this.kg += p.kg } this.alSalir?.() }
      const { aguanta, arranca } = this.D, tope = MOTORES[this.motor].v / (1 + this.kg / (this.d.kg * aguanta)), a = Math.max(1, tope * 0.9) * arranca; this.v = Math.min(tope, this.v + a * PASO, Math.sqrt(2 * a * falta) + 0.03); this.dy = s * Math.min(falta, this.v * PASO); if (falta < 0.002) { this.dy = y1 - this.y; this.anda = false; this.v = 0; this.destino = this.hacia ? 0 : Math.min(this.hondo || 1, this.L.length - 1); if (this.hacia) this.hondo = this.hacia; this.alLlegar?.() }
      this.cuerpo.setNextKinematicTranslation({ x: this.cx, y: this.y + this.dy, z: 0 }); this.metros += Math.abs(this.dy); this.giro += this.dy / 0.15; if (cw) { carro.sube = this.dy / PASO; carro.cuerpo.wakeUp() } for (const c of this.conOtros()) { c.sube = this.dy / PASO; c.cuerpo.wakeUp() }
      if (s < 0) this.rescatar(jug, carro, carbon)
    }
  }
  /** Se abrieron las tapas: lo que dormía encima tiene que caer */
  despertar(carbon, carro) { for (const p of carbon.lista) if (p.cuerpo && p.pose.p.y > -0.5 && p.pose.p.y < 2 && this.dentro(p.pose.p.x, p.pose.p.z, -0.3)) p.cuerpo.wakeUp(); for (const c of [carro, ...(this.otros || [])]) if (c && c.pose.p.y > -0.5 && this.dentro(c.pose.p.x, c.pose.p.z, -0.8)) c.cuerpo.wakeUp() }
  /** Lo que haya quedado debajo pasa arriba, así nada se aplasta */
  rescatar(jug, carro, carbon) {
    const bajo = (p, h) => this.dentro(p.x, p.z) && p.y < this.y - 0.2 && p.y > this.y - 0.4 - h, p = jug.pose.p
    if (bajo(p, 1.2)) jug.mover({ x: p.x, y: this.y + 0.85, z: p.z }); for (const c of [carro, ...(this.otros || [])]) if (c && bajo(c.pose.p, 1)) c.cuerpo.setTranslation({ x: this.cx, y: this.y + 0.1, z: 0 }, true); for (const q of carbon.lista) if (q.cuerpo && bajo(q.pose.p, 0.3)) q.cuerpo.setTranslation({ x: q.pose.p.x, y: this.y + 0.3, z: q.pose.p.z }, true)
  }
  /** ¿Este choque es de la plataforma? */
  esMesa(c) { return c.handle === this.losa.handle || c.parent()?.handle === this.cuerpo.handle }
  tras(carro) { this.y += this.dy; this.pose.leer(this.cuerpo); if (this.dy) this.losa.setTranslation({ x: this.cx, y: this.y - 0.15, z: 0 }); if (this.dy) for (const c of [carro, ...(this.otros || [])]) if (c?.sube && c.pose.p.y < this.y - 0.12) c.cuerpo.setTranslation({ x: c.pose.p.x, y: this.y + 0.05, z: c.pose.p.z }, true) }
  dibujar(a, dt) {
    this.pose.en(a, V); const y = V.y; this.obj.position.y = y; this.soga.visible = true; const y0 = y + ARCO + 0.1, h = Math.max(0.05, TAMBOR - y0); this.soga.scale.y = h; this.soga.position.set(this.cx, y0 + h / 2, 0); this.tambor.rotation.x = this.giro
    const t = this.tapado() ? 1 : 0; if (this.cubre !== t) { this.cubre = t ? Math.min(1, this.cubre + dt * 1.6) : Math.max(0, this.cubre - dt * 5); this.ponerTapas() }
    for (const p of this.P_) { if (!p.m) continue; const q = p.cerrada ? 0 : 1; if (Math.abs(p.abre - q) < 0.001) continue; p.abre += (q - p.abre) * (1 - Math.exp(-dt * 7)); if (Math.abs(p.abre - q) < 0.004) p.abre = q; p.m.position.y = p.y + p.abre * SUBE }
  }
  /** Lo que se ve desde el galpón, para la portada */
  vista() { return [...this.arriba, this.tambor, ...this.hojas] }
  datos() { return { y: this.y, hacia: this.hacia, hondo: this.hondo || 1 } }
  cargar(s) { if (!s) return; this.hacia = s.hacia; this.y = s.y; this.hondo = s.hondo }
  /** Tras cargar una partida a mitad de camino, sigue viaje */
  seguir() { if (Math.abs(this.y - this.L[this.hacia]) > 0.01) { this.anda = this.sale = true } this.destino = this.hacia ? 0 : Math.min(this.hondo || 1, this.L.length - 1) }
}
