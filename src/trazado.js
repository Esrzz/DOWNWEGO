// Trazar rieles y cintas: se aprieta, se arrastra, se ve el tramo entero y al soltar se construye.
// `Guion` decide por qué celdas pasa, `revisar…` qué tiene cada una y dónde falla, y `Fantasma` lo dibuja. Nada de acá cambia la partida: eso lo hace `construir` en `main.js`.
import { LINEA, ALTO_PISO } from './datos.js'
import * as T from 'three'
/** Celdas que entran en un tramo */
export const LARGO = 40
export const TRAZABLES = ['riel', 'cinta', 'cintamina']
const DIR = [[0, -1], [1, 0], [0, 1], [-1, 0]], op = (d) => (d + 2) % 4
/** En celdas. DOBLA: cuánto hay que irse al costado para que aparezca una esquina (más que lo que tiembla una mano, y justo una celda); DERECHO: hasta dónde volver para que se vaya. FIJA: cuánto hay que avanzar para que quede elegido para dónde arrancó. */
const DOBLA = 1.44, DERECHO = 0.62, FIJA = 2.5, VUELVE = 0.75, PEGA = 0.6
/** Para qué lado queda una celda pegada, o -1 */
export const rumboA = (a, b) => DIR.findIndex(([x, z]) => a[0] + x === b[0] && a[1] + z === b[1])

/** El recorrido de un trazo. Dobla una sola vez, en L: primero para donde arrancó y después al costado. R fija la esquina (`fijar`) y desde ahí empieza otra L. */
export class Guion {
  /** C: lado de la celda. y: altura de la primera; en: ya había una pieza ahí. sube0 y sube: cuánto más arriba arranca y hasta dónde sigue */
  constructor(tipo, C, i, k) { Object.assign(this, { tipo, C, y: 0, r: 0, en: false, anclas: [{ i, k, n: 0, eje: null }], celdas: [[i, k]], sube0: 0, sube: 0, pasado: false }) }
  /** Adónde se apuntaba al apretar */
  desde(x, z) { this.x0 = x; this.z0 = z }
  /** Lo que hace falta para construirlo */
  get datos() { const { tipo, celdas, y, sube0, sube, r } = this; return { tipo, celdas, y, sube0, sube, r } }
  get clave() { return `${this.celdas.join()},${this.sube0},${this.sube},${this.r}` }
  /** Sigue a la mirada. x, z: el punto al que se apunta. */
  mover(x, z) {
    const { C } = this, dobla = Math.max(DOBLA, 0.96 / C) /* las celdas del galpón son más chicas; la mano tiembla igual */; if (!this.movido) { if (Math.hypot(x - this.x0, z - this.z0) < C * 0.3) return; this.movido = true } // un clic con la mano temblando pone una sola pieza
    const A = this.anclas.at(-1), p = [x / C - 0.5 - A.i, z / C - 0.5 - A.k]
    if (A.de !== undefined) { const D = DIR[A.de], f = p[0] * D[0] + p[1] * D[1], l = Math.abs(p[0] * D[1] - p[1] * D[0]); if (f < -VUELVE && l < dobla) { this.anclas.pop(); return this.mover(x, z) } } // volver sobre lo fijado lo suelta
    const m = [Math.abs(p[0]), Math.abs(p[1])]; if (Math.max(...m) < 0.5) { A.fijo = false; if (A.de === undefined) A.eje = null }
    if (A.eje === null) A.eje = m[0] > m[1] ? 0 : 1; else if (!A.fijo && m[1 - A.eje] > m[A.eje] + 0.25 && !(A.de !== undefined && this.contra(A, 1 - A.eje, p))) A.eje = 1 - A.eje; if (A.de !== undefined && this.contra(A, A.eje, p)) A.eje = 1 - A.eje; if (m[A.eje] >= FIJA) A.fijo = true
    const pega = (v, q) => (q !== undefined && Math.abs(v - q) < PEGA ? q : Math.round(v) + 0), e = A.eje, a = A.a = pega(p[e], A.pe === e ? A.a : undefined); A.pe = e; const b = m[1 - e]; A.dobla = b >= dobla || (A.dobla && b >= DERECHO); A.b = A.dobla ? pega(p[1 - e], A.b) : 0
    const L = this.celdas.slice(0, A.n + 1), anda = (eje, n) => { for (let s = Math.sign(n), j = 0; j < Math.abs(n); j++) { const u = [...L.at(-1)]; u[eje] += s; L.push(u) } }; L[A.n] = [A.i, A.k]; anda(e, a); anda(1 - e, A.b); this.pasado = L.length > LARGO; this.celdas = L.slice(0, LARGO)
  }
  /** Por ese eje volvería por encima de lo que ya está fijado */
  contra(A, eje, p) { const D = DIR[A.de]; return D[eje] !== 0 && p[eje] * D[eje] < 0 }
  /** Deja quieto lo trazado hasta acá: lo que sigue puede doblar de nuevo. Devuelve si había algo para fijar. */
  fijar() { const A = this.anclas.at(-1), n = this.celdas.length - 1; if (n <= A.n || n >= LARGO - 1) return false; const [i, k] = this.celdas[n]; this.anclas.push({ i, k, n, eje: null, de: rumboA(this.celdas[n - 1], this.celdas[n]) }); return true }
}

export const conNombre = (o) => ({ vagoneta: 'una vagoneta', taladro: 'un taladro', riel: 'un riel', cintamina: 'una cinta', cinta: 'una cinta', almacen: 'un contenedor', contenedor: 'un container', compactador: 'un compactador', montacargas: 'un elevador de carga', ventanilla: 'una ventanilla', horno: 'un horno', prensa: 'una prensa', pulidora: 'una pulidora' }[o.tipo] || 'algo')
/** Revisa un tramo de la mina celda por celda. t: { tipo, celdas, y (altura de la primera), sube0, sube }. Devuelve { L, falla (desde qué celda no se puede, o -1), no (por qué), llega (a qué queda conectado), n, plata }. */
export function revisarMina(M, t, ent, precio, dinero) {
  const { tipo, celdas } = t, L = [], hechas = new Map(), R = { L, falla: -1, no: '', llega: '', n: 0, plata: 0 }, via = tipo === 'riel', corta = (no) => { R.falla = L.length; R.no = no }; let antes = null, y0 = t.y; const S = new Set(), larga = () => tipo === 'cintamina' && R.n > 0 && S.size + R.n > LINEA, LARGA = `Una línea de cintas llega a ${Math.round(LINEA * 0.8)} m: seguí con rieles y una vagoneta`
  const meta = (x, z) => y0 + t.sube + M.t.corre(x, z, L[0])
  for (const [n, [i, k]] of celdas.entries()) {
    const d = n ? rumboA(celdas[n - 1], [i, k]) : -1, ya = antes && hechas.get(i + ',' + k), en = ya || (antes ? M.en(i, k, antes.y, 0.55) : M.en(i, k, t.y, 0.5))
    if (en && en.tipo !== tipo) { if (antes) R.llega = via ? alCargar(en, d) : en.tipo === 'riel' ? 'La cinta quedó conectada: carga las vagonetas que paren en ese riel' : en.tipo === 'contenedor' ? 'La cinta quedó conectada: descarga en el container' : ''; if (R.llega) break; corta(`Ahí hay ${conNombre(en)}`); break }
    if (en) { if (antes && via && Math.abs(en.y - antes.y) > 0.5) { corta('Hay mucho desnivel entre esos rieles'); break } if (!via && !ya) { M.linea(en, S); if (larga()) { corta(LARGA); break } } antes = { ...pieza(en), ya: true, en: ya ? null : en, d }; L.push(antes); if (!n) y0 = en.y; continue }
    const q = M.lugar(tipo, i, k, antes ? antes.y : t.y, antes, { ...ent, alza: antes ? 0 : t.sube0, meta: antes ? meta : undefined, montar: true })
    if (q.no) { if (antes && q.no === 'Está el elevador de carga' && (via ? M.monta(antes.x, antes.z, antes.y, 1.75) : M.monta(q.x, q.z, antes.y, 0.95))) { R.llega = via ? 'La vía quedó conectada: acá la vagoneta descarga en el elevador de carga' : 'La cinta quedó conectada: descarga en el elevador de carga'; break } corta(q.no); break }
    if (!via) { R.n++; for (let r = 0; r < 4; r++) { const v = M.vecino({ i, k, y: q.y }, r, 0.6); if (v?.tipo === 'cintamina' && v.r === op(r)) M.linea(v, S) } const no = larga(); R.n--; if (no) { corta(LARGA); break } }
    antes = { tipo, i, k, x: q.x, y: q.y, z: q.z, alto: q.alto || 0, d }; L.push(antes); hechas.set(i + ',' + k, antes); if (!n) y0 = q.y; R.n++
  }
  if (!via && R.falla < 0 && antes && !antes.ya) { const r = antes.d >= 0 ? antes.d : t.r, v = M.vecino(antes, r, 0.6); if (v?.tipo === 'cintamina' && v.r !== op(r)) { M.linea(v, S); if (larga()) { R.falla = L.length - 1; R.no = LARGA; R.llega = '' } } } // la punta entrega en una línea que ya estaba
  return cobrar(R, celdas, precio, dinero, (c) => { const u = L.at(-1); return { i: c[0], k: c[1], x: (c[0] + 0.5) * 0.8, y: u ? u.y : t.y + (t.sube0 || 0), z: (c[1] + 0.5) * 0.8, alto: 0 } })
}
const pieza = (q) => ({ i: q.i, k: q.k, x: q.x, y: q.y, z: q.z, alto: 0, tipo: q.tipo, con: q.con, r: q.r })
/** Qué pasa donde una vía se topa con otra cosa, viniendo con rumbo d */
const alCargar = (o, d) => (o.tipo === 'contenedor' ? 'La vía quedó conectada: las vagonetas paran al lado del container' : o.tipo === 'cintamina' ? (o.r === op(d) ? 'La vía quedó conectada: esa cinta carga acá la vagoneta' : 'La vía quedó conectada: acá la vagoneta descarga en la cinta') : o.tipo === 'taladro' && o.r !== op(d) ? 'La vía quedó conectada: ese taladro carga acá la vagoneta' : '')
/** Lo mismo para la cinta del galpón */
export function revisarGalpon(O, t, estorba, precio, dinero, SUBE, pisoG) {
  const L = [], R = { L, falla: -1, no: '', llega: '', n: 0, plata: 0 }, hay = new Map(), centro = ([i, k], y = L.at(-1)?.y ?? t.y + (t.sube0 || 0)) => ({ i, k, x: (i + 0.5) * 0.5, y, z: (k + 0.5) * 0.5, alto: Math.max(0, y - (y > ALTO_PISO - 0.05 ? pisoG(y) : 0)) }), dobla = (n) => n > 0 && n < t.celdas.length - 1 && rumboA(t.celdas[n - 1], t.celdas[n]) !== rumboA(t.celdas[n], t.celdas[n + 1]); let y = t.y + (t.sube0 || 0), y0 = y
  for (const [n, c] of t.celdas.entries()) {
    const d = n ? rumboA(t.celdas[n - 1], c) : -1, meta = y0 + (t.sube || 0); if (n && !(dobla(n) && dobla(n - 1))) y += Math.max(-SUBE, Math.min(SUBE, meta - y)); if (Math.abs(y - ALTO_PISO) < 0.02) y = ALTO_PISO; y = Math.round(y * 1000) / 1000
    const prop = hay.get(c.join()), en = O.en(...c, y, n || t.sube0 ? 0.4 : 0.45), no = en ? (en.tipo === 'cinta' ? '' : n ? 'x' : `Ahí hay ${conNombre(en)}`) : prop?.some((q) => Math.abs(q - y) < 0.5) ? 'La cinta se cruza con ella misma. Con la rueda la subís para que pase por arriba' : O.traba('cinta', ...c, 0, estorba, y)
    if (no === 'x' && (en.tipo !== 'montacargas')) { R.llega = `La cinta quedó conectada: entrega en ${conNombre(en).replace(/^un /, 'el ').replace(/^una /, 'la ')}`; break }
    if (no) { R.falla = L.length; R.no = no === 'x' ? 'Al elevador de carga se lo llena abajo, en la mina: acá las cintas solo sacan' : no === 'Ya hay algo ahí' ? 'Ya hay algo ahí. Con la rueda subís la cinta para que pase por arriba' : no; break } if (en) { y = en.alt; if (!n) y0 = y } L.push({ ...centro(c, y), d, ya: !!en, en }); prop ? prop.push(y) : hay.set(c.join(), [y]); if (!en) R.n++
  }
  return cobrar(R, t.celdas, precio, dinero, (c) => centro(c))
}
/** Lo que cuesta, hasta dónde alcanza la plata, y las celdas que quedan en rojo */
function cobrar(R, celdas, precio, dinero, centro) {
  R.plata = R.n * precio; if (R.plata > dinero + 1e-6) { let g = 0; const f = R.L.findIndex((q) => !q.ya && (g += precio) > dinero + 1e-6); R.no = `Te faltan $ ${Math.ceil(R.plata - dinero - 1e-6)}`; R.falla = f; R.llega = '' }
  R.total = R.n; if (R.falla >= 0) { const L = R.L.slice(0, R.falla); R.mal = [...R.L.slice(R.falla), ...celdas.slice(R.L.length).map(centro)]; R.L = L; R.n = L.filter((q) => !q.ya).length; R.paga = R.n * precio } else { R.mal = []; R.paga = R.plata } return R
}

const V = new T.Vector3(), Q = new T.Quaternion(), P = new T.Quaternion(), S = new T.Vector3(1, 1, 1), X = new T.Matrix4(), ARRIBA = new T.Vector3(0, 1, 0), LADO = new T.Vector3(1, 0, 0), BIEN = new T.Color('#8fd07a'), MAL = new T.Color('#e0604a'), YA = new T.Color('#f2c873')
/** El tramo que se está por construir. geo: { recta, izq, der } con la salida hacia -z; izq y der doblan. poste: si puede ir en alto. */
export class Fantasma {
  constructor(escena, geo, C, { flecha = null, dy = 0, ancho = 0.72 } = {}) {
    const mat = new T.MeshBasicMaterial({ transparent: true, opacity: 0.5, depthWrite: false, fog: false }), inst = (g, m = mat) => { const q = new T.InstancedMesh(g, m, LARGO + 2); q.count = 0; q.frustumCulled = false; this.g.add(q); return q }
    this.g = new T.Group(); this.g.visible = false; this.C = C; this.dy = dy; this.m = { recta: inst(geo.recta), izq: inst(geo.izq), der: inst(geo.der), poste: inst(new T.BoxGeometry(ancho, 1, 0.1).translate(0, -0.5, 0)) }; if (flecha) { this.m.flecha = inst(flecha, new T.MeshBasicMaterial({ transparent: true, opacity: 0.85, depthTest: false, fog: false })); this.m.flecha.renderOrder = 6 } escena.add(this.g)
  }
  /** R: de `revisar…`. r: rumbo si es una sola pieza. null: nada */
  ver(R, r = 0) {
    this.g.visible = !!R; if (!R) return; const m = this.m, n = {}, T_ = [...R.L, ...R.mal], pon = (k, M, c) => { const i = (n[k] = (n[k] || 0) + 1) - 1; m[k].setMatrixAt(i, M); m[k].setColorAt(i, c) }
    T_.forEach((q, i) => {
      const sig = T_[i + 1], sale = sig ? rumboA([q.i, q.k], [sig.i, sig.k]) : q.d >= 0 ? q.d : r, viene = q.d >= 0 ? q.d : sale, gira = (viene - sale + 4) % 4, c = i >= R.L.length ? MAL : q.ya ? YA : BIEN, ant = T_[i - 1], sube = gira ? 0 : Math.atan2(((sig || q).y - (ant || q).y) / ((sig ? 1 : 0) + (ant ? 1 : 0) || 1), this.C)
      Q.setFromAxisAngle(ARRIBA, -sale * Math.PI / 2); if (m.flecha) pon('flecha', X.compose(V.set(q.x, q.y + this.dy + 0.06, q.z), Q, S.set(1, 1, 1)), c); if (q.alto > 0.08) pon('poste', X.compose(V.set(q.x, q.y, q.z), Q, S.set(1, q.alto, 1)), c); pon(gira === 1 ? 'izq' : gira === 3 ? 'der' : 'recta', X.compose(V.set(q.x, q.y + 0.012, q.z), Q.multiply(P.setFromAxisAngle(LADO, sube)), S.set(1, 1, 1)), c)
    })
    for (const k in m) { m[k].count = n[k] || 0; m[k].visible = m[k].count > 0; m[k].instanceMatrix.needsUpdate = true; if (m[k].instanceColor) m[k].instanceColor.needsUpdate = true }
  }
}
