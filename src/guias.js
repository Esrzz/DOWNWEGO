// Lo que se dibuja sobre el galpón y la mina para entender cómo está conectado: flechas, recorridos de colores, cuadrícula y carteles. No cambia nada del juego.
import * as T from 'three'
import { TRAMO, CELDA, CABLE, PAQUETE, OBRA } from './datos.js'
import { SENAL } from './pasos.js'

import { dibujoMineral } from './iconos.js'
import { pisoG } from './galpon.js'

const EJE = new T.Vector3(0, 1, 0), V = new T.Vector3(), W = new T.Vector3(), S = new T.Vector3(), Q = new T.Quaternion(), M = new T.Matrix4(), K = new T.Color(), TOPE = 600, RADIO = 7

/** Texto en un cartel. Se dibuja en una imagen: nunca pasa por HTML. */
function letrero(t, color) {
  const c = document.createElement('canvas'), x = c.getContext('2d'), f = '600 40px Georgia, serif'; x.font = f; const w = Math.ceil(x.measureText(t).width) + 44; c.width = w; c.height = 64; x.font = f; x.fillStyle = '#140d08e6'; x.beginPath(); x.roundRect(2, 2, w - 4, 60, 12); x.fill(); x.lineWidth = 3; x.strokeStyle = color; x.stroke(); x.fillStyle = color; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, w / 2, 34)
  const m = new T.CanvasTexture(c); m.colorSpace = T.SRGBColorSpace; return { m, w: w / 64 }
}
export class Guias {
  constructor(j, es) {
    this.j = j; this.es = es; this.t = 0; this.caras = new Map(); this.cart = []; this.colores = new Map(); this.pul = null
    const inst = (g, m, n = TOPE) => { const q = new T.InstancedMesh(g, m, n); q.count = 0; q.visible = false; q.frustumCulled = false; q.setColorAt(0, K.set('#fff')); es.add(q); return q }, plano = (o) => new T.MeshBasicMaterial({ color: '#fff', ...o })
    this.fle = inst(j.obra.flecha.geometry, plano({ fog: false })); this.luz = inst(j.obra.flecha.geometry, plano({ fog: false }), 12); this.rec = inst(new T.BoxGeometry(1, 0.02, 1), plano({ transparent: true, opacity: 0.6, depthTest: false, depthWrite: false, fog: false }), 1500); this.rec.renderOrder = 4; this.caj = inst(new T.BoxGeometry(1, 1, 1), plano({ transparent: true, opacity: 0.35, depthWrite: false }), 200)
    // Hasta dónde llega el cable de un foco, pintado en el piso
    this.alc = inst(new T.BoxGeometry(1, 0.02, 0.14), plano({ transparent: true, opacity: 0.85, depthTest: false, depthWrite: false, fog: false }), 180); this.alc.renderOrder = 6
    // Lo que señala cada jugador: se ve a través de todo
    this.pun = inst(new T.ConeGeometry(0.13, 0.34, 12).rotateX(Math.PI).translate(0, 0.3, 0), plano({ transparent: true, opacity: 0.95, depthTest: false, depthWrite: false, fog: false }), 8); this.pun.renderOrder = 8; this.quien = []
    this.rej = new T.LineSegments(new T.BufferGeometry(), new T.LineBasicMaterial({ color: '#f2c873', transparent: true, opacity: 0.13, depthWrite: false })); this.rej.frustumCulled = false; this.rej.visible = false; es.add(this.rej)
  }
  poner(m, L) { const n = Math.min(L.length, m.instanceMatrix.count); for (let i = 0; i < n; i++) { const [x, y, z, r, col, a = 1, b = a, c = a] = L[i]; m.setMatrixAt(i, M.compose(V.set(x, y, z), Q.setFromAxisAngle(EJE, -r * Math.PI / 2), S.set(a, b, c))); m.setColorAt(i, K.set(col)) } m.count = n; m.visible = n > 0; if (n) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true } }
  /** Dónde va algo arriba de una cinta */
  sobre(o) { if (o.tipo === 'cinta') { const c = this.j.obra.centro(o, W); return [c.x, (o.ya + o.yb) / 2 + 0.31, c.z] } return [o.x, o.y + 0.34, o.z] }
  cuadro(dt) {
    if (this.pul) this.correPulso(dt); if ((this.t -= dt) < 0) { this.t = 0.2; this.rehacer() } this.rejilla(); this.zona(); this.senales()
  }
  rehacer() {
    const J = this.j, O = J.obra, Mi = J.tendido, ojo = J.cam.position, F = [], C = [], arma = !!J.armando, casa = ojo.y > -1, cerca = (x, y, z, d) => Math.abs(y - ojo.y) < 4 && Math.hypot(x - ojo.x, z - ojo.z) < d, cintas = casa ? O.cintas || [] : Mi.lista.filter((o) => o.tipo === 'cintamina')
    for (const o of cintas) {
      const [x, y, z] = this.sobre(o), d = Math.hypot(x - ojo.x, z - ojo.z); if (d > 11 || Math.abs(y - ojo.y) > 4) continue
      if (arma && !o.bif) F.push([x, y, z, o.r, '#ffd98a', casa ? 0.5 : 0.75]); if (o.filtro && (!o.bif || o.atras) && d < 9) C.push([d, 'm' + o.filtro[0], x, y + 0.3, z, 0.24])
    }
    for (const o of casa ? O.lista : Mi.lista) if (o.nom) { const c = casa ? O.centro(o, W) : o; if (cerca(c.x, c.y ?? 0, c.z, 14)) C.push([0, 't' + o.nom, c.x, (casa ? o.alt : o.y) + 1.75, c.z, 0.2]) }
    if (casa) for (const o of O.lista) if (o.pila) { const c = O.centro(o, W), [t, q] = Object.entries(o.pila).sort((a, b) => b[1][0] - a[1][0])[0] || []; if (t && cerca(c.x, c.y, c.z, 8)) C.push([0, 'm' + t, c.x, o.alt + 1.62, c.z, 0.22], [0, `t${q[0]} de ${PAQUETE.n}`, c.x, o.alt + 1.4, c.z, 0.16]) } /* cuánto lleva del próximo paquete */
    if (arma && !J.conParte) for (const [o, por] of J.cuellos.L) { if ((o.tipo in OBRA) !== casa && o.tipo !== 'montacargas') continue; const c = o.tipo in OBRA ? O.centro(o, W) : o, y = casa ? o.alt || 0 : o.y ?? ojo.y - 1.4; if (cerca(c.x, y, c.z, 18)) C.push([0, 'cCuello de botella', c.x, y + 2.05, c.z, 0.24], [0, 'c' + por, c.x, y + 1.8, c.z, 0.17]) }
    this.alcance(C)
    if (!casa) {
      for (const q of Mi.desvios || []) if (cerca(q.x, q.y, q.z, 12)) { const [a, b] = Mi.lados(q); for (const [s, r] of [[0.88, b], [0.12, a]]) { Mi.traza(q, a, b, s, V); F.push([V.x, V.y + 0.2, V.z, r, '#8fe6ff', 0.9]) } }
      const via = J.armando === 'mina' || J.mira?.o?.tipo === 'vagoneta' || J.viaja, ya = new Set(); if (via) for (const q of Mi.lista) if (q.tipo === 'riel' && cerca(q.x, q.y, q.z, 14)) {
        const dan = q.da || q.dan[0], toma = q.recibe || q.baja || q.suelta?.[0]?.[0]; for (const [n, et] of [[dan, 'Carga'], [toma, 'Descarga']]) if (n && !ya.has(n)) { ya.add(n); C.push([1, (et === 'Carga' ? 'v' : 'n') + et, q.x, q.y + (et === 'Carga' ? 1.15 : 1.45), q.z, 0.17]) }
      }
      const t = J.armando === 'mina' && ['taladro', 'automatico'].includes(J.parte) && J.salT; if (t) for (const q of t) F.push(q); const m = J.mira?.o; for (const q of Mi.lista) if (q.tipo === 'taladro' && cerca(q.x, q.y, q.z, 16)) { const s = Mi.ladoDe(q); if (s) { const r = (q.r + (s > 0 ? 1 : 3)) % 4, D = [[0, -1], [1, 0], [0, 1], [-1, 0]][r]; F.push([q.x + Mi.corridoX(q) + D[0] * 0.62, q.y + 1.15 + Mi.corridoY(q), q.z + Mi.corridoZ(q) + D[1] * 0.62, r, '#3fe06a', 1.5]) } } /* para dónde se va a correr */ if (m?.tipo === 'taladro' || m?.tipo === 'automatico') for (const [n] of m.salidas || []) F.push([n.x, n.y + 0.45, n.z, Math.abs(n.x - m.x) > Math.abs(n.z - m.z) ? (n.x > m.x ? 1 : 3) : n.z > m.z ? 2 : 0, '#ffd98a', 0.9])
    }
    this.poner(this.fle, F); this.carteles(C); this.rutas(cintas, casa)
  }
  /** Con un foco que no llega: el borde de hasta dónde alcanza el cable desde la caja o el foco más cercano, a la altura del piso y sin cruzar paredes */
  alcance(C) {
    const J = this.j, c = J.corteF, q = c?.q, m = this.alc; if (!q) { if (m.visible) m.visible = false; this.cA = null; return }
    if (this.cA !== q || J.reloj - this.tA > 1) {
      this.cA = q; this.tA = J.reloj; const L = this.arco = [], N = 180, Te = J.terreno; for (let i = 0; i < N; i++) {
        const a = i / N * Math.PI * 2, d = { x: Math.sin(a), y: 0, z: -Math.cos(a) }; if (Te.rayo(q.o, d, CABLE - 0.2)) continue; let r = CABLE * 0.97, y = 0; for (let k = 0; k < 2; k++) { y = J.tendido.suelo(q.o.x + d.x * r, q.o.z + d.z * r, q.o.y); r = Math.sqrt(Math.max(0, CABLE * CABLE - (q.p.y - y) ** 2)) } if (r < 1 || q.o.y - y > 4) continue
        L.push([q.p.x + d.x * r, y + 0.05, q.p.z + d.z * r, a / Math.PI * 2, '#ffb84d', r * Math.PI * 2 / N * 1.04, 1, 1])
      } this.poner(m, L)
    }
    const p = J.jug.pies, u = this.arco.reduce((a, b) => (!a || Math.hypot(b[0] - p.x, b[2] - p.z) < Math.hypot(a[0] - p.x, a[2] - p.z) ? b : a), null); if (u) C.push([0, 'cEl cable llega hasta acá', u[0], u[1] + 0.35, u[2], 0.17])
  }
  /** Lo que se señaló, con el nombre de quien lo hizo y a cuánto está. El cartel crece con la distancia, para leerse igual de lejos. */
  senales() {
    const J = this.j, S_ = J.senales, F = [], ojo = J.cam.position; let n = 0
    if (S_?.size) for (const [k, q] of S_) {
      const t = J.reloj - q.t, l = q.p.distanceTo(ojo), e = Math.max(0.8, l * 0.13); if (t > SENAL || t < 0) { S_.delete(k); continue } F.push([q.p.x, q.p.y + (0.08 + Math.abs(Math.sin(t * 3.4)) * 0.18) * e, q.p.z, 0, q.nombre ? '#7fe3ff' : '#ffd98a', e])
      let s = this.quien[n]; if (!s) { this.quien.push(s = new T.Sprite(new T.SpriteMaterial({ transparent: true, depthTest: false, depthWrite: false, fog: false }))); s.renderOrder = 9; this.es.add(s) } const c = this.cara(`s${q.nombre || 'Vos'} · ${Math.round(l)} m`); if (s.material.map !== c.m) { const de0 = !s.material.map; s.material.map = c.m; if (de0) s.material.needsUpdate = true }
      s.position.set(q.p.x, q.p.y + 0.86 * e, q.p.z); s.scale.set(0.2 * e * c.w, 0.2 * e, 1); s.visible = true; s.updateMatrix(); s.matrixWorldNeedsUpdate = true; n++
    }
    for (let i = n; i < this.quien.length; i++) this.quien[i].visible = false; if (F.length || this.pun.visible) this.poner(this.pun, F)
  }
  /** Cada línea de un color, a través de las cosas */
  rutas(cintas, casa) {
    const J = this.j, L = []; if (!J.verRutas || !J.armando || J.conParte /* solo al construir, no por llevar una pieza en la mano */) { if (this.rec.visible) this.rec.visible = false; return } const ojo = J.cam.position, Z = new Map(); let n = 0
    for (const o of cintas) if (!Z.has(o)) { const { C } = J.lineas.recorre(o, 'viene', 'sigue'), c = '#' + K.setHSL((0.09 + n++ * 0.618) % 1, 0.85, 0.55).getHexString(); for (const q of C) Z.set(q, c) }
    for (const [o, c] of Z) { const [x, y, z] = this.sobre(o); if (Math.abs(y - ojo.y) < 6 && Math.hypot(x - ojo.x, z - ojo.z) < 40) L.push([x, y - 0.13, z, o.r, c, casa ? 0.2 : 0.26, 1, casa ? 0.48 : 0.78]) }
    if (!casa) { const V_ = new Map(); for (const q of J.tendido.lista) if (q.tipo === 'riel' && Math.abs(q.y - ojo.y) < 6 && Math.hypot(q.x - ojo.x, q.z - ojo.z) < 40) { let c = V_.get(q.comp); if (!c) V_.set(q.comp, c = '#' + K.setHSL((0.55 + n++ * 0.618) % 1, 0.7, 0.65).getHexString()); L.push([q.x, q.y + 0.12, q.z, 0, c, 0.3]) } }
    this.poner(this.rec, L)
  }
  cara(k) { let q = this.caras.get(k); if (q) return q; if (k[0] === 'm') { const m = new T.TextureLoader().load(dibujoMineral(+k.slice(1))); m.colorSpace = T.SRGBColorSpace; q = { m, w: 1 } } else q = letrero(k.slice(1), { t: '#f6e3bf', v: '#8fd07a', n: '#8fc7ff', c: '#ffb84d', s: '#7fe3ff' }[k[0]]); this.caras.set(k, q); return q }
  carteles(C) {
    C.sort((a, b) => a[0] - b[0]); const N = Math.min(C.length, 24); for (let i = 0; i < Math.max(N, this.cart.length); i++) {
      let s = this.cart[i]; if (i >= N) { s.visible = false; continue } if (!s) { this.cart.push(s = new T.Sprite(new T.SpriteMaterial({ transparent: true, depthWrite: false }))); this.es.add(s) }
      const [, k, x, y, z, a] = C[i], c = this.cara(k); if (s.material.map !== c.m) { const de0 = !s.material.map; s.material.map = c.m; if (de0) s.material.needsUpdate = true } s.position.set(x, y, z); s.scale.set(a * c.w, a, 1); s.visible = true; s.updateMatrix(); s.matrixWorldNeedsUpdate = true
    }
    if (this.caras.size > 80) { for (const [k, q] of this.caras) if (![...this.cart, ...this.quien].some((s) => s.visible && s.material.map === q.m)) { q.m.dispose(); this.caras.delete(k) } }
  }
  /** Una luz que recorre lo recién armado. L: [x, y, z, rumbo] */
  pulso(L) { if (L.length > 1) this.pul = { L, t: 0, dura: Math.min(1.6, 0.35 + L.length * 0.05) } }
  correPulso(dt) { const p = this.pul, k = (p.t += dt) / p.dura * (p.L.length + 6), F = []; if (p.t > p.dura) { this.pul = null; this.luz.visible = false; return } for (let i = 0; i < 6; i++) { const n = Math.floor(k) - i, q = p.L[n]; if (q) F.push([q[0], q[1] + 0.05, q[2], q[3], i ? (i < 3 ? '#ffd46a' : '#b9802f') : '#fffbe6', 1.1 - i * 0.12]) } this.poner(this.luz, F) }
  /** Las celdas del piso, alrededor de donde se apunta */
  rejilla() {
    const J = this.j, m = this.rej, ver = J.armando && J.op.rejilla && !(J.conParte && !J.guion); if (!ver) { m.visible = false; return } const mina = J.armando === 'mina', C = mina ? TRAMO : CELDA, p = J.jug.pies, d = 1.6, g = J.jug.giro, i = Math.floor((p.x - Math.sin(g) * d) / C), k = Math.floor((p.z - Math.cos(g) * d) / C), y = mina ? Math.round(p.y * 2) / 2 : pisoG(p.y), clave = `${mina}${i},${k},${y}`; m.visible = true; if (clave === this.cR) return; this.cR = clave
    const P = [], R = mina ? 4 : RADIO, H = []; for (let a = 0; a <= 2 * R; a++) for (let b = 0; b <= 2 * R; b++) { const x = (i - R + a) * C, z = (k - R + b) * C; let h = y; if (mina) { h = J.tendido.suelo(x, z, p.y); if (!(Math.abs(h - p.y) < 1.2)) h = NaN } H.push(h) } const q = (a, b) => H[a * (2 * R + 1) + b], pon = (a, b, c, e) => { const u = q(a, b), v = q(c, e); if (u === u && v === v && u !== null && v !== null) P.push((i - R + a) * C, u + 0.02, (k - R + b) * C, (i - R + c) * C, v + 0.02, (k - R + e) * C) }
    for (let a = 0; a <= 2 * R; a++) for (let b = 0; b <= 2 * R; b++) { if (a < 2 * R) pon(a, b, a + 1, b); if (b < 2 * R) pon(a, b, a, b + 1) } m.geometry.dispose(); m.geometry = new T.BufferGeometry(); m.geometry.setAttribute('position', new T.Float32BufferAttribute(P, 3))
  }
  /** Lo que se está por mover con una zona */
  zona() {
    const z = this.j.zona_; if (!z) { if (this.caj.visible) this.caj.visible = false; return } const c = z.c || z.a, L = []; if (!z.L) { const i0 = Math.min(z.a[0], c[0]), i1 = Math.max(z.a[0], c[0]) + 1, k0 = Math.min(z.a[1], c[1]), k1 = Math.max(z.a[1], c[1]) + 1; L.push([(i0 + i1) / 2 * CELDA, z.y + 0.06, (k0 + k1) / 2 * CELDA, 0, '#f2c873', (i1 - i0) * CELDA, 0.1, (k1 - k0) * CELDA]) }
    else { const [di, dk] = this.j.corre(z); for (const o of z.L) L.push([(o.i + di + o.w / 2) * CELDA, o.alt + 0.2, (o.k + dk + o.h / 2) * CELDA, 0, z.no ? '#e0604a' : '#8fd07a', o.w * CELDA * 0.94, o.tipo === 'cinta' ? 0.32 : 1, o.h * CELDA * 0.94]) } this.poner(this.caj, L)
  }
}
