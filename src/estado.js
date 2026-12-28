// Cómo está cada máquina: el color de su luz, lo que se lee al mirarla y las cuentas del tablero de la oficina.
import * as T from 'three'
import { esTaladro, OBRA, MINA, MINERALES, NIVELES, modeloDe } from './datos.js'
import { esMaquina } from './obra.js'
import { ABAJO, ARRIBA } from './montacargas.js'
import { MAT } from './modelos.js'
import { LUZ } from './maquinas.js'
import { LUZ_VAGON, LUZ_TALADRO } from './modelos-mina.js'
import { Carpintero } from './galpon.js'
import { salidasDe, porAca } from './ramales.js'
import { esBrazo, QUIETO, DEJA } from './brazos.js'
export const ANDA = 0, ESPERA = 1, FRENADA = 2
const COLOR = ['#5fd64a', '#f2b632', '#ff4326'], TOPE = 300, V = new T.Vector3(), W = new T.Vector3(), Q = new T.Quaternion(), S = new T.Vector3(1, 1, 1), M = new T.Matrix4(), EJE = new T.Vector3(0, 1, 0), K = new T.Color()
const nada = [ANDA, '']

const esCinta = (o) => o?.tipo === 'cinta' || o?.tipo === 'cintamina'
export const nombreEn = (o) => (o.nom ? `«${o.nom}»` : { vagoneta: 'la vagoneta', riel: 'el riel', cinta: 'la cinta', cintamina: 'la cinta', taladro: 'el taladro', automatico: 'el taladro automático', contenedor: 'el container', contgalpon: 'el container', almacenmina: 'el almacén', grua: 'el brazo', gruamina: 'el brazo', montacargas: 'el elevador de carga', almacen: 'el almacén', compactador: 'el compactador', ventanilla: 'la ventanilla', horno: 'el horno' }[o.tipo] || 'la ' + o.tipo)
/** En la punta de la cinta hay algo que ahí adelante no se vende. '' si no pasa */
export function noVa(o, O) { const n = o.va, u = o.L[0]; return !o.bif && u?.s >= 1 && (n?.tipo === 'ventanilla' || n?.tipo === 'entrega') && !O.acepta(n, u.t) ? n.tipo === 'entrega' ? 'la entrega solo recibe paquetes' : 'los paquetes no se venden en la ventanilla: van a la entrega' : '' }
/** Qué está esperando una cinta con el primero parado en la punta o en el costado. '' si corre */
function espera(o, O, Mi) {
  const u = o.L[0], S = o.tipo === 'cinta' ? O : Mi; if (!u || u.mov) return ''; if (o.bif) return u.s >= 0.49 && o.ex.every((x) => (x.lado ? !S.cabe(x.n) : !o.va || !S.cabe(o.va))) ? 'espera lugar en todos sus caminos' : ''
  if (o.filtro && u.s >= 0.5 && u.s < 1 && o.filtro.includes(u.t)) { const q = o.lados.find((q) => porAca(o, o.tipo === 'cinta' ? q[1] : (q[1] + 2) % 4, u.t)); return q ? `espera lugar por el costado, en ${nombreEn(q[0])}` : '' }
  if (u.s < 1) return ''; const no = noVa(o, O); if (no) return no; if (o.baja) return 'espera el elevador de carga'; let n = o.va; if (!n || S.cabe(n)) return ''; for (let i = 0; esCinta(n) && i < 200; i++) { if (n.bif) return 'espera: el ramal de adelante está lleno'; if (!n.va && !n.baja) return 'está llena: la línea termina en el piso, más adelante'; n = n.va || n.baja } return n.tipo === 'riel' ? 'espera una vagoneta' : `espera lugar en ${nombreEn(n)}`
}
/** [luz, por qué]. Solo lo rojo necesita que uno haga algo. */
export function estadoDe(o, O, Mi) {
  if (o.tipo === 'almacen') return o.L.length < O.tope(o) ? nada : [FRENADA, 'lleno']
  if (o.G) return Mi.cabe(o) ? nada : [FRENADA, 'lleno']
  if (esMaquina(o)) return O.hechos(o) >= O.tope(o) ? [FRENADA, 'con la bandeja llena'] : o.anda ? nada : [ESPERA, 'sin trabajo']
  if (o.tipo === 'montacargas') { o.saco ??= O.n; return o.est === ARRIBA && o.L.length && O.n - o.saco > 480 ? [FRENADA, 'arriba y nadie lo vacía'] : o.est === ABAJO && !o.L.length ? [ESPERA, 'esperando carga'] : nada }
  if (esBrazo(o)) return !o.S || !o.D ? [FRENADA, !o.S && !o.D ? 'no llega a ningún contenedor' : !o.S ? 'no tiene de dónde sacar' : 'no tiene dónde dejar'] : o.traba ? [FRENADA, 'está lleno donde deja'] : o.est === QUIETO ? [ESPERA, 'espera que haya para sacar'] : o.est === DEJA && o.t > 1 ? [ESPERA, 'espera el elevador de carga'] : nada
  if (esTaladro(o.tipo)) return o.dice ? [FRENADA, { roca: 'dio con roca madre' }[o.dice] || o.dice.split(':')[0]] : o.salidas && !o.salidas.length && !o.baja ? [ESPERA, 'sin salida: cuando se llene, para'] : nada
  if (o.tipo === 'vagoneta') {
    if (o.carga) return nada; if (o.anda) return o.traba > 4 ? (o.tapan?.length && o.traba < 60 ? [ESPERA, 'hace fila'] : [FRENADA, 'algo le corta el paso']) : nada; if (o.paseo) return nada
    if (o.modo === 'vaciar') return !o.riel.comp?.bajan ? [FRENADA, 'con carga, y su vía no llega a un elevador de carga, un container ni una cinta'] : o.riel.recibe && !o.riel.baja && o.t > 2 ? [FRENADA, 'el container está lleno'] : o.riel.suelta?.length && !o.riel.baja && o.t > 2 ? [ESPERA, 'espera lugar en la cinta'] : o.riel.baja && o.t > 2 ? [estadoDe(o.riel.baja, O, Mi)[0] === FRENADA ? FRENADA : ESPERA, 'espera lugar en el elevador de carga'] : nada
    return o.L.length ? nada : [ESPERA, 'esperando carga']
  }
  if (o.bif) return o.L[0]?.s >= 0.49 && !o.lados.length && !o.va && !o.baja ? [FRENADA, 'no lleva a ningún lado'] : cola(o, O, Mi)
  if (o.tipo === 'cinta') return noVa(o, O) ? [FRENADA, noVa(o, O)] : o.L[0]?.s >= 1 && !o.va ? [FRENADA, 'termina en el piso: no entrega en nada'] : cola(o, O, Mi)
  if (o.tipo === 'cintamina') return o.L[0]?.s >= 1 && !o.va && !o.baja ? [FRENADA, 'termina en el piso: no entrega en nada'] : o.L[0]?.s >= 1 && o.va?.tipo === 'riel' && !Mi.vagones.some((w) => w.riel.comp === o.va.comp) ? [FRENADA, 'necesita una vagoneta en esa vía'] : cola(o, O, Mi)
  return nada
}
/** Trabada por lo que tiene adelante: es para avisar recién cuando lleva un rato (`tq`), porque hacer cola un momento es normal */
function cola(o, O, Mi) { const t = espera(o, O, Mi), n = O.n; if (!t) { o.tq = 0; return nada } o.tq ||= n; return [ESPERA, t] }
/** Hace cuánto que está trabada una cinta (s) */
export const trabada = (o, O) => (o.tq ? (O.n - o.tq) / 60 : 0)
const ALTO_CONT = [1.15, 1.21, 1.28, 1.48] // el foco del container, según su modelo
export const nombreDe = (o) => o.nom || (OBRA[o.tipo] || MINA[o.tipo]).nombre

/** Dónde queda, contado desde el elevador: «a 18 m de hondo, 12 m al norte del elevador» */
export function lugarDe(o, O, E) {
  if (o.tipo in OBRA && o.tipo !== 'montacargas') return 'en el galpón'; if (o.tipo === 'montacargas') return `en el galpón, ${o.est === ARRIBA ? 'arriba' : `en el piso de ${Math.round(-o.para)} m`}`
  const p = o.p || o, x = p.x - E.cx, z = p.z - (E.P.z0 + E.P.z1) / 2, L = Math.hypot(x, z), d = ['norte', 'noreste', 'este', 'sudeste', 'sur', 'sudoeste', 'oeste', 'noroeste'][(Math.round(Math.atan2(x, -z) / (Math.PI / 4)) + 8) % 8]
  return `a ${Math.round(-p.y)} m de hondo, ${L < 2 ? 'al lado' : `${Math.round(L)} m al ${d}`} del elevador`
}

/** Lo que lleva un rato sin andar por algo que está adelante también cuenta como frenado, pero solo en el tablero */
export const frenado = (o, e, O) => e[0] === FRENADA || (esCinta(o) && trabada(o, O) > 8)
/** Las luces de las máquinas y la marca de color de las cintas que separan */
export class Luces {
  constructor(escena, obra, mina) {
    Object.assign(this, { O: obra, Mi: mina, t: 0, L: [] }); const inst = (g, m) => { const q = new T.InstancedMesh(g, m, TOPE); q.count = 0; q.frustumCulled = false; escena.add(q); return q }
    this.palo = inst(new Carpintero(4).tabla(0, 0.06, 0, 0.028, 0.12, 0.028, '#3a3634', { info: [0.5, 0.75, 0], torcido: 0 }).tabla(0, 0.125, 0, 0.075, 0.02, 0.075, '#3a3634', { info: [0.5, 0.75, 0], torcido: 0 }).malla().geometry, MAT); this.foco = inst(new T.IcosahedronGeometry(0.042, 1), new T.MeshBasicMaterial({ color: '#fff', fog: false })); this.marca = inst(new T.BoxGeometry(1, 0.05, 0.16), new T.MeshBasicMaterial({ color: '#fff' })); this.ram = inst(obra.flecha.geometry, new T.MeshBasicMaterial({ color: '#fff' }))
  }
  de(o) { return estadoDe(o, this.O, this.Mi) }
  /** Todo lo que tiene estado, con el suyo */
  todas() { const L = []; for (const o of this.O.lista) if (o.tipo !== 'ventanilla' && o.tipo !== 'entrega') L.push([o, this.de(o)]); for (const o of this.Mi.lista) if (o.tipo !== 'riel') L.push([o, this.de(o)]); for (const o of this.Mi.vagones) L.push([o, this.de(o)]); return L }
  cuadro(dt, reloj, ojo) {
    if ((this.t -= dt) < 0) { this.t = 0.25; this.L = this.todas(); this.vez = (this.vez || 0) + 1 } let n = 0, m = 0, h = 0, r = 0; const mv = modeloDe(this.Mi.nivel.vagonetas, NIVELES.vagonetas) - 1, late = Math.sin(reloj * 7) > -0.2
    // solo(): el vidrio, en el portalámpara que ya trae el modelo. pon(): con su soporte, para lo que no lo trae.
    const solo = (x, y, z, e) => { if (n >= TOPE || Math.abs(y - ojo.y) > 14 || Math.abs(x - ojo.x) > 60 || Math.abs(z - ojo.z) > 60) return false; this.foco.setMatrixAt(n, M.makeTranslation(x, y, z)); K.set(COLOR[e]).multiplyScalar(e === FRENADA ? (late ? 3.4 : 0.25) : 1.7); this.foco.setColorAt(n++, K); return true }
    const pon = (x, y, z, e) => { if (solo(x, y + 0.17, z, e)) this.palo.setMatrixAt(h++, M.makeTranslation(x, y, z)) }
    for (const [o, [e]] of this.L) {
      if (o.tipo === 'cinta' || o.tipo === 'cintamina') {
        if (o.bif && Math.abs((o.y || o.alt || 0) - ojo.y) < 14) { // pintadas en la cinta: por dónde sale, y en dorado el principal
          const a = o.tipo === 'cinta', c = a ? this.O.centro(o, V) : V.set(o.x, o.y, o.z), e = a ? 0.17 : 0.28; salidasDe(o.bif).forEach((l, i) => { if (r >= TOPE) return; const d = (o.r + l) % 4; Q.setFromAxisAngle(EJE, -d * Math.PI / 2); W.set(0, a ? 0.298 : 0.31, -e).applyQuaternion(Q).add(c); this.ram.setMatrixAt(r, M.compose(W, Q, S.setScalar(a ? 0.55 : 0.8))); this.ram.setColorAt(r++, K.set(!i || o.bif[2] ? '#ffc42e' : '#b9ad98')) }); S.set(1, 1, 1)
        }
        if (!o.filtro || (o.bif && !o.atras) || m >= TOPE || Math.abs((o.y || 0) - ojo.y) > 14) continue; const a = o.tipo === 'cinta', c = a ? this.O.centro(o, V) : V.set(o.x, o.y, o.z), w = a ? 0.215 : 0.265, y = a ? 0.2 : 0.2; Q.setFromAxisAngle(EJE, -o.r * Math.PI / 2 + Math.PI / 2); K.set(MINERALES[o.filtro[0]].color).multiplyScalar(1.5)
        for (const s of [-1, 1]) { W.set(s * w, y, 0).applyAxisAngle(EJE, -o.r * Math.PI / 2).add(c); if (m < TOPE) { this.marca.setMatrixAt(m, M.compose(W, Q, S.set(0.2, 1, 0.12))); this.marca.setColorAt(m++, K) } } S.set(1, 1, 1); continue
      }
      if (o.tipo === 'contgalpon') { if (e === FRENADA) pon(o.x + 0.65, o.y + ALTO_CONT[this.O.mc - 1], o.z + 0.65, e); continue }
      if (o.tipo === 'almacen') { if (e === FRENADA) { const c = this.O.centro(o, V); pon(c.x + 0.44, c.y + 0.72 + this.O.altoDe(o), c.z + 0.44, e) } continue }
      if (o.tipo === 'almacenmina') { if (e === FRENADA) pon(o.x + 0.35, o.y + this.Mi.altoA, o.z + 0.35, e); continue }
      if (o.tipo === 'contenedor') { if (e === FRENADA) pon(o.x + 0.7, o.y + ALTO_CONT[modeloDe(this.Mi.nivel.contenedor, NIVELES.contenedor) - 1], o.z + 0.7, e); continue }
      if (o.tipo === 'montacargas') { const c = this.O.centro(o, V), x = c.x, z = c.z; pon(x + 0.465, o.techo + 2.35, z + 0.465, e); for (const f of o.P) pon(x + 0.465, f + 2.02, z + 0.465, e); continue }
      if (esBrazo(o)) { const a = o.tipo === 'grua', c = a ? this.O.centro(o, V) : V.set(o.x, o.y, o.z); pon(c.x + 0.19, c.y + 0.6, c.z + 0.19, e); continue }
      if (o.tipo === 'vagoneta') { W.set(...LUZ_VAGON[mv]).applyQuaternion(o.q).add(o.ver || o.p); solo(W.x, W.y, W.z, e); continue }
      if (esTaladro(o.tipo)) { if (o === this.Mi.salvo || o.mueve) continue; W.set(...LUZ_TALADRO).applyAxisAngle(EJE, -o.r * Math.PI / 2); solo(o.x + W.x, o.y + W.y, o.z + W.z, e); continue }
      W.set(...LUZ[o.tipo]).applyAxisAngle(EJE, -o.r * Math.PI / 2).add(this.O.centro(o, V)); solo(W.x, W.y, W.z, e)
    }
    for (const [q, k] of [[this.palo, h], [this.foco, n], [this.marca, m], [this.ram, r]]) { q.count = k; q.visible = k > 0; if (k) { q.instanceMatrix.needsUpdate = true; if (q.instanceColor) q.instanceColor.needsUpdate = true } }
  }
}

/** Lo que entra por minuto, de los últimos diez minutos de juego */
export class Caja {
  constructor() { this.L = [] }
  /** de: de qué mineral es, o 0 si es el premio de un pedido */
  suma(t, v, de = 0) { const m = Math.floor(t / 10); let u = this.L.at(-1); if (u?.m === m) u.v += v; else this.L.push(u = { m, v, d: {} }); u.d[de] = (u.d[de] || 0) + v; while (this.L.length > 61) this.L.shift() }
  /** Lo ganado con cada mineral en los últimos diez minutos */
  porTipo(t) { const m = Math.floor(t / 10), D = {}; for (const u of this.L) if (m - u.m < 60) for (const k in u.d || {}) D[k] = (D[k] || 0) + u.d[k]; return D }
  /** barras: lo ganado en cada uno de los últimos diez minutos, el más nuevo al final */
  cuentas(t) { const m = Math.floor(t / 10), barras = Array(10).fill(0); for (const u of this.L) { const k = 9 - Math.floor((m - u.m) / 6); if (k >= 0 && k < 10) barras[k] += u.v } const min = Math.max(1, Math.min(10, t / 60)); return { barras, ultimo: barras[9], medio: barras.reduce((a, b) => a + b, 0) / min } }
}
