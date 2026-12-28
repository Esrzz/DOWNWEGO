// Brazos de carga: pasan mineral de un contenedor a otro, o cargan y vacían un elevador de carga. Los del galpón son piezas de `obra.js` ('grua') y los de la mina, de `tendido.js` ('gruamina'); acá está lo que hacen y cómo se ven.
// Cada viaje lleva hasta `brazoDe(e).lleva` minerales, y sale aunque haya menos.
import * as T from 'three'
import { PASO } from './fisica.js'
import { CELDA, TRAMO, BRAZO, brazoDe } from './datos.js'
import { ARRIBA } from './montacargas.js'
import { MAT } from './modelos.js'
import { Carpintero } from './galpon.js'

/** Estados: espera arriba de donde saca, baja a agarrar, lleva, espera para dejar, vuelve */
export const QUIETO = 0, AGARRA = 1, LLEVA = 2, DEJA = 3, VUELVE = 4
const HOMBRO = 0.98, LARGO = 1.56, TOPE = 90, A_LA_VISTA = 12, DIR = [[0, -1], [1, 0], [0, 1], [-1, 0]]
const EJE = new T.Vector3(0, 1, 0), LADO = new T.Vector3(1, 0, 0), UNO = new T.Vector3(1, 1, 1), V = new T.Vector3(), W = new T.Vector3(), S = new T.Vector3(), Q = new T.Quaternion(), G = new T.Quaternion(), M = new T.Matrix4()
const suave = (k) => k * k * (3 - 2 * k), lim = (v, a, b) => Math.min(b, Math.max(a, v)), entre = (a, b, k) => a + (b - a) * k
export const esBrazo = (o) => o?.tipo === 'grua' || o?.tipo === 'gruamina'
export const claveDe = (o) => `${o.tipo},${o.i},${o.k}`
const clave = (v) => (typeof v === 'string' && /^(almacen|contenedor|montacargas),-?\d{1,4},-?\d{1,4}$/.test(v) ? v : null)
/** Lo propio de un brazo, sobre una pieza recién puesta. saca y deja: lo elegido a mano (null: lo que tenga atrás y adelante) */
export function nuevoBrazo(o, { saca, deja, carga } = {}) {
  o.saca = clave(saca); o.deja = clave(deja); o.carga = []; for (const t in carga || {}) { const [n, kg] = carga[t]; for (let i = 0; i < n; i++) o.carga.push({ t: +t, kg: kg / n }) } o.est = o.carga.length ? DEJA : QUIETO; o.t = 0; o.n = o.carga.length; o.mira = 0; o.S = o.D = null
}
export const datoBrazo = (o) => { const G = {}; for (const u of o.carga) { const q = G[u.t] ||= [0, 0]; q[0]++; q[1] = Math.round((q[1] + u.kg) * 100) / 100 } return { saca: o.saca || undefined, deja: o.deja || undefined, carga: o.carga.length ? G : undefined } }

// ---------- Modelo ----------
const AMARILLO = '#b9801f', OSCURO = '#34302d', ACERO = '#77736c', fierro = [0.42, 0.8, 0], pintura = [0.55, 0.35, 0]
const modelos = () => {
  const c = (n, f) => { const q = new Carpintero(n), t = (x, y, z, w, h, d, col, rot, info = col === AMARILLO ? pintura : fierro) => q.tabla(x, y, z, w, h, d, col, { torcido: 0, info, ...(rot && { rot }) }); f(t); return q.malla().geometry }
  const viga = (t, ancho) => { for (const s of [-1, 1]) t(s * ancho, 0, -LARGO / 2, 0.028, 0.13, LARGO - 0.06, AMARILLO); for (let i = 0; i < 5; i++) { const z = -0.2 - i * (LARGO - 0.4) / 4; t(0, 0.045, z, ancho * 2, 0.02, 0.05, OSCURO); t(0, -0.045, z - 0.06, ancho * 2, 0.02, 0.05, OSCURO) } for (const z of [0, -LARGO]) { t(0, 0, z, ancho * 2 + 0.08, 0.07, 0.07, ACERO); t(0, 0, z, ancho * 2 + 0.05, 0.12, 0.12, OSCURO) } }
  return {
    base: c(3, (t) => { t(0, 0.025, 0, 0.47, 0.05, 0.47, OSCURO); for (const x of [-1, 1]) for (const z of [-1, 1]) { t(x * 0.19, 0.06, z * 0.19, 0.05, 0.03, 0.05, ACERO); t(x * 0.13, 0.17, z * 0.13, 0.04, 0.24, 0.04, OSCURO) } t(0, 0.31, 0, 0.27, 0.54, 0.27, AMARILLO); for (const y of [0.14, 0.42]) t(0, y, 0, 0.29, 0.035, 0.29, OSCURO); for (let i = 0; i < 3; i++) for (const s of [-1, 1]) t(-0.07 + i * 0.07, 0.28, s * 0.137, 0.03, 0.18, 0.006, OSCURO); t(0, 0.6, 0, 0.36, 0.05, 0.36, ACERO) }),
    torre: c(4, (t) => { t(0, 0.66, 0, 0.3, 0.07, 0.3, OSCURO); for (const s of [-1, 1]) { t(s * 0.125, 0.86, 0, 0.035, 0.36, 0.2, AMARILLO); t(s * 0.15, HOMBRO, 0, 0.03, 0.1, 0.1, ACERO) } t(0, 0.8, 0.17, 0.24, 0.24, 0.18, OSCURO); for (let i = 0; i < 4; i++) t(0, 0.73 + i * 0.045, 0.264, 0.2, 0.014, 0.012, ACERO); t(0.075, 0.94, 0.17, 0.035, 0.06, 0.035, ACERO) }),
    brazo: c(5, (t) => { viga(t, 0.075); t(0, 0.1, -LARGO * 0.32, 0.05, 0.05, LARGO * 0.5, ACERO); t(0, 0.1, -LARGO * 0.62, 0.032, 0.032, LARGO * 0.3, '#a5a199') }),
    ante: c(6, (t) => { viga(t, 0.05); t(0, 0.085, -LARGO * 0.5, 0.03, 0.03, LARGO * 0.8, OSCURO) }),
    muñeca: c(7, (t) => { t(0, -0.05, 0, 0.05, 0.16, 0.05, ACERO); t(0, -0.15, 0, 0.17, 0.07, 0.17, OSCURO); t(0, -0.19, 0, 0.11, 0.03, 0.26, AMARILLO) }),
    pala: c(8, (t) => { const L = [[0.05, -0.05, 0.55], [0.105, -0.15, 0.12], [0.085, -0.26, -0.5]]; for (const [z, y, r] of L) t(0, y, z, 0.3, 0.125, 0.02, OSCURO, [-r, 0, 0]); for (const s of [-1, 1]) t(s * 0.15, -0.15, 0.045, 0.016, 0.2, 0.11, AMARILLO); for (const x of [-0.11, -0.037, 0.037, 0.11]) t(x, -0.315, 0.045, 0.03, 0.05, 0.02, ACERO, [0.6, 0, 0]) })
  }
}

export class Brazos {
  constructor(escena, obra, mina) {
    Object.assign(this, { O: obra, Mi: mina, escena, lista: [], v: brazoDe({}) }); const g = modelos(); this.m = {}; for (const k in g) { const q = new T.InstancedMesh(g[k], MAT, k === 'pala' ? TOPE * 2 : TOPE); q.count = 0; q.castShadow = q.receiveShadow = true; q.frustumCulled = false; q.visible = false; escena.add(q); this.m[k] = q }
    // De dónde saca (naranja, hacia arriba) y dónde deja (verde, hacia abajo)
    this.marcas = ['#ffab3d', '#7fe06a'].map((color, i) => { const q = new T.Mesh(new T.ConeGeometry(0.13, 0.28, 4), new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.95, depthTest: false, fog: false })); q.rotation.x = i ? Math.PI : 0; q.renderOrder = 7; q.visible = false; escena.add(q); return q })
    // La vista previa, plegada
    const c = new Carpintero(1), F = [], une = (geo, m) => { const q = geo.clone().applyMatrix4(m); F.push(q.index ? q.toNonIndexed() : q) }; void c; une(g.base, M.identity()); une(g.torre, M); une(g.brazo, M.compose(V.set(0, HOMBRO, 0), Q.setFromAxisAngle(LADO, 1.05), UNO)); const e = LARGO * Math.cos(1.05), y = HOMBRO + LARGO * Math.sin(1.05); une(g.ante, M.compose(V.set(0, y, -e), Q.setFromAxisAngle(LADO, -0.55), UNO)); une(g.muñeca, M.compose(V.set(0, y - LARGO * Math.sin(0.55), -e - LARGO * Math.cos(0.55)), Q.identity(), UNO))
    const P = new Float32Array(F.reduce((n, q) => n + q.attributes.position.array.length, 0)); let i = 0; for (const q of F) { P.set(q.attributes.position.array, i); i += q.attributes.position.array.length } const f = this.fan = new T.BufferGeometry(); f.setAttribute('position', new T.BufferAttribute(P, 3))
    for (const s of [obra, mina]) { const q = new T.Mesh(f, s.matFan); q.visible = false; s.fanM[s === obra ? 'grua' : 'gruamina'] = q; s.fan.add(q) }
  }
  mejorar(e) { this.v = brazoDe(e) }

  // ---------- De dónde y a dónde ----------
  /** Dónde está parado: { x, y, z } */
  pie(o) { return o.tipo === 'grua' ? { x: (o.i + 0.5) * CELDA, y: o.alt || 0, z: (o.k + 0.5) * CELDA } : o }
  /** Lo que alcanza: [pieza, x, z, distancia]. Arriba el elevador de carga solo se vacía; abajo solo se llena. */
  alcanza(o) {
    const p = this.pie(o), L = [], ve = (q, x, z) => { const d = Math.hypot(x - p.x, z - p.z); if (d <= BRAZO.alcance && d > 0.3) L.push([q, x, z, d]) }, a = o.tipo === 'grua'
    if (a) { for (const q of this.O.lista) if (q.tipo === 'almacen' ? Math.abs(q.alt - p.y) < 0.6 : q.tipo === 'montacargas' && Math.abs(q.techo - p.y) < 0.6) ve(q, (q.i + 1) * CELDA, (q.k + 1) * CELDA) } else { for (const q of this.Mi.lista) if (q.tipo === 'contenedor' && Math.abs(q.y - p.y) < 1) ve(q, q.x, q.z); for (const q of this.O.cargas) if (this.O.pisoEn(q, p.y, 1) >= 0) ve(q, (q.i + 1) * CELDA, (q.k + 1) * CELDA) }
    return L
  }
  da(o, q) { return q.tipo !== 'montacargas' || o.tipo === 'grua' }
  toma(o, q) { return q.tipo !== 'montacargas' || o.tipo === 'gruamina' }
  /** Las dos puntas: lo elegido, si sigue ahí; si no, lo que quede más de frente para dejar y más atrás para sacar */
  puntas(o) {
    const L = this.alcanza(o), p = this.pie(o), d = DIR[o.r], frente = (q) => ((q[1] - p.x) * d[0] + (q[2] - p.z) * d[1]) / q[3] - q[3] * 0.04, mejor = (F, s) => F.reduce((a, q) => (!a || frente(q) * s > frente(a) * s ? q : a), null), es = (k, f) => (k && L.find((q) => claveDe(q[0]) === k && f(q[0]))) || null
    const da = (q) => this.da(o, q), toma = (q) => this.toma(o, q); let D = es(o.deja, toma), A = es(o.saca, da); if (A && A === D) A = null
    if (!D) D = mejor(L.filter((q) => toma(q[0]) && q !== A && (A || L.some((u) => u !== q && da(u[0])))), 1); if (!A) A = mejor(L.filter((q) => da(q[0]) && q !== D), -1); return [A, D]
  }
  ver(o) { const [A, D] = this.puntas(o); o.pS = A; o.pD = D; o.S = A?.[0] || null; o.D = D?.[0] || null }
  /** Cuánto hay para agarrar */
  hay(o) { const q = o.S; if (!q) return 0; return q.tipo === 'contenedor' ? q.n : q.tipo === 'almacen' || q.est === ARRIBA ? q.L.length : 0 }
  /** Cuánto entra donde deja. El elevador de carga va y viene: se espera al lado del pozo con la carga lista */
  lugar(o) { const q = o.D; return !q ? 0 : q.tipo === 'montacargas' ? Infinity : q.tipo === 'contenedor' ? this.Mi.tope(q) - q.n : this.O.tope(q) - q.L.length }

  // ---------- Marcha ----------
  /** visita: en la partida de otro solo se mueve; qué agarra y cuándo lo dice el anfitrión */
  paso(visita = false) {
    this.n = (this.n || 0) + 1; if (this.n % 30 === 1 || this.nO !== this.O.lista.length || this.nM !== this.Mi.lista.length) { this.nO = this.O.lista.length; this.nM = this.Mi.lista.length; this.lista = [...this.O.lista.filter(esBrazo), ...this.Mi.lista.filter(esBrazo)]; for (const o of this.lista) this.ver(o) }
    for (const o of this.lista) this.andar(o, visita)
  }
  andar(o, visita) {
    const { lleva, vel } = this.v, T1 = 1.1 / vel, T2 = 3 / vel; o.t += PASO; const lleno = o.D && this.lugar(o) <= 0; o.traba = lleno && (o.est === DEJA ? o.n > 0 : o.est === QUIETO && this.hay(o) > 0); if (o.est === QUIETO) {
      if (visita) return; const n = o.S && o.D ? this.hay(o) : 0; if (!n || lleno) return void (o.t = 0); if (n < lleva && o.t < 1.2) return; o.est = AGARRA; o.t = 0; return // junta un ratito antes de ir a buscar poco
    }
    if (o.est === AGARRA) { if (o.t < T1) return; if (visita) return void (o.t = T1); const k = Math.min(lleva, this.hay(o), this.lugar(o)); if (!(k > 0)) { o.est = QUIETO; o.t = 0; return } this.agarrar(o, k); o.est = LLEVA; o.t = 0; return }
    if (o.est === LLEVA) { if (o.t < T2) return; if (visita) return void (o.t = T2); o.est = DEJA; o.t = 0; return }
    if (o.est === DEJA) { if (visita) return; if (o.carga.length) { if (this.dejar(o)) o.t = 0; return } if (o.t > 0.3 / vel) { o.est = VUELVE; o.t = 0 } return }
    if (o.t >= T2) { if (visita) return void (o.t = T2); o.est = QUIETO; o.t = 0 }
  }
  agarrar(o, k) {
    const q = o.S, s = q.tipo === 'contenedor' ? this.Mi : this.O; for (; k > 0; k--) { const u = s.sacar(q); if (!u) break; o.carga.push({ t: u.t, kg: u.kg }) } if (q.tipo === 'montacargas') q.saco = this.O.n; o.n = o.carga.length; o.vis = null; this.alSonar?.(this.garra(o), 'agarra')
  }
  dejar(o) {
    const q = o.D; if (!q) return false; const p = this.garra(o), y = this.pie(o).y; let n = 0; while (o.carga.length) {
      if (q.tipo === 'montacargas' ? !this.O.recibe(q, y) : !(q.tipo === 'contenedor' ? this.Mi : this.O).cabe(q)) break; const c = o.carga.pop(), u = this.O.ficha(c.t, c.kg, n < 24 ? V.set(p.x + (Math.random() - 0.5) * 0.2, p.y - 0.25, p.z + (Math.random() - 0.5) * 0.2) : undefined) // vuelan los primeros: todos juntos no se distinguen
      if (q.tipo === 'contenedor') this.Mi.meter(q, u); else this.O.meter(q, u, 0, true); n++
    } if (n) { o.n = o.carga.length; o.vis = null; this.alSonar?.(p, 'deja') } return n > 0
  }
  /** Al sacarlo: lo que llevaba vuelve a donde estaba. Devuelve lo que no entró. */
  soltar(o) { for (const q of [o.S, o.D]) if (q && q.tipo !== 'montacargas') { const s = q.tipo === 'contenedor' ? this.Mi : this.O; while (o.carga.length && s.cabe(q)) { const c = o.carga.pop(); s.meter(q, this.O.ficha(c.t, c.kg)) } } return o.carga.splice(0) }

  // ---------- Dibujo ----------
  /** Hacia dónde y a qué altura queda la muñeca sobre una punta: [ángulo, distancia, altura] */
  sobre(o, P, atras) {
    const p = this.pie(o); if (!P) { const d = DIR[o.r], s = atras ? -1 : 1; return [Math.atan2(-d[0] * s, -d[1] * s), 1.3, p.y + 1.9] } const [q, x, z, d] = P
    return [Math.atan2(p.x - x, p.z - z), d, p.y + (q.tipo === 'montacargas' ? 1.62 : q.tipo === 'almacen' ? 1.5 + this.O.altoDe(q) : 1.98)]
  }
  /** La postura de ahora: { g, d, y, abre } */
  pose(o) {
    const { vel } = this.v, T1 = 1.1 / vel, T2 = 3 / vel, A = this.sobre(o, o.pS, true), B = this.sobre(o, o.pD), t = o.t, j = lim(t / T2, 0, 1), k = o.est === LLEVA ? suave(lim((j - 0.1) / 0.8, 0, 1)) : o.est === DEJA ? 1 : o.est === VUELVE ? 1 - suave(lim((j - 0.1) / 0.85, 0, 1)) : 0
    const baja = o.est === AGARRA ? suave(lim(t / T1, 0, 1)) : o.est === LLEVA ? (j < 0.2 ? 1 - suave(j / 0.2) : j > 0.85 ? 0.6 * suave((j - 0.85) / 0.15) : 0) : o.est === DEJA ? 0.6 : o.est === VUELVE ? 0.6 * (1 - suave(lim(j / 0.15, 0, 1))) : 0; let g = (B[0] - A[0]) % (2 * Math.PI); if (g > Math.PI) g -= 2 * Math.PI; if (g < -Math.PI) g += 2 * Math.PI
    const m = Math.sin(k * Math.PI); return { g: A[0] + g * k, d: entre(A[1], B[1], k) - m * 0.3, y: entre(A[2], B[2], k) + m * 0.12 - baja * 0.34, abre: o.n ? 0.12 : 0.75 }
  }
  /** Donde está la garra */
  garra(o) { const P = this.pose(o), p = this.pie(o); return new T.Vector3(p.x - Math.sin(P.g) * P.d, P.y - 0.3, p.z - Math.cos(P.g) * P.d) }
  /** arriba: si el galpón se ve. pon: agrega un mineral a los que dibuja Carbon. */
  dibujar(dt, a, pon, cam, arriba) {
    const m = this.m, f = 1 - Math.exp(-dt * 14); let n = 0; for (const o of this.lista) {
      if (o.tipo === 'grua' ? !arriba : Math.abs(o.y - cam.y) > 9 || Math.hypot(o.x - cam.x, o.z - cam.z) > 70) { o.ps = null; continue } if (n >= TOPE) break
      const p = this.pie(o), P = this.pose(o), s = o.ps ||= P; let g = (P.g - s.g) % (2 * Math.PI); if (g > Math.PI) g -= 2 * Math.PI; if (g < -Math.PI) g += 2 * Math.PI; s.g += g * f; s.d += (P.d - s.d) * f; s.y += (P.y - s.y) * f; s.abre += (P.abre - s.abre) * f * 0.6
      const h = s.y - p.y - HOMBRO, D = Math.min(Math.hypot(s.d, h), LARGO * 2 - 0.02), al = Math.atan2(h, s.d), be = Math.acos(D / (2 * LARGO)), a1 = al + be, a2 = al - be, sg = Math.sin(s.g), cg = Math.cos(s.g), e = Math.cos(a1) * LARGO, x = p.x, y = p.y, z = p.z, w = e + Math.cos(a2) * LARGO, yw = y + HOMBRO + (Math.sin(a1) + Math.sin(a2)) * LARGO
      const pone = (k, i, px, py, pz, c = 0) => { Q.setFromAxisAngle(EJE, s.g); if (c) Q.multiply(G.setFromAxisAngle(LADO, c)); m[k].setMatrixAt(i, M.compose(V.set(px, py, pz), Q, UNO)) }
      m.base.setMatrixAt(n, M.makeTranslation(x, y, z)); pone('torre', n, x, y, z); pone('brazo', n, x, y + HOMBRO, z, a1); pone('ante', n, x - sg * e, y + HOMBRO + Math.sin(a1) * LARGO, z - cg * e, a2); const wx = x - sg * w, wz = z - cg * w; pone('muñeca', n, wx, yw, wz); pone('pala', n * 2, wx, yw - 0.17, wz, -s.abre); Q.setFromAxisAngle(EJE, s.g + Math.PI).multiply(G.setFromAxisAngle(LADO, -s.abre)); m.pala.setMatrixAt(n * 2 + 1, M.compose(V.set(wx, yw - 0.17, wz), Q, UNO)); n++
      if (!o.n) continue; if (!o.vis || o.vis.de !== o.n) { const C = o.carga, N = C.length ? Math.min(A_LA_VISTA, o.n) : 0; o.vis = Array.from({ length: N }, (_, i) => { const c = C[Math.floor(i * C.length / N)], u = this.O.ficha(c.t, c.kg), r = i * 2.4; u.x = Math.cos(r) * (0.05 + (i % 3) * 0.035); u.z = Math.sin(r) * (0.05 + (i % 3) * 0.035); u.y = -0.36 + (i / N) * 0.22; return u }); o.vis.de = o.n }
      for (const u of o.vis) pon(u.t, u.f, M.compose(V.set(wx + u.x, yw + u.y, wz + u.z), u.q, S.setScalar(u.e * 0.72)))
    } for (const k in m) { const c = k === 'pala' ? n * 2 : n; m[k].count = c; m[k].visible = c > 0; if (c) m[k].instanceMatrix.needsUpdate = true }
  }
  /** Marca de dónde saca y dónde deja el que se mira o se está por poner. null: nada */
  senalar(o, reloj = 0) { const P = o ? this.puntas(o) : [null, null]; this.marcas.forEach((m, i) => { const q = P[i]; if (!(m.visible = !!q)) return; m.position.set(q[1], this.sobre(o, q)[2] - 0.25 + Math.sin(reloj * 4) * 0.05, q[2]) }); return P }
}
