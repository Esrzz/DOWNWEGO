// Lo que se arma en el galpón: ventanillas que venden de a un mineral, almacenes, máquinas, elevadores de carga y las cintas que los unen.
// Adentro, los minerales no son cuerpos físicos: son fichas { t, kg } que pasan de una pieza a otra a paso fijo.
import * as T from 'three'
import { R, GR, PASO } from './fisica.js'
import { OBRA, CELDA as C, MINERALES, VENTAS, ALMACENES, CINTAS, MAQUINAS, RECETAS, ENTRA, MONTA, cargaDe, obraDe, apretado, trato, lavado } from './datos.js'
import { MAT, hecho, geometria } from './modelos.js'
import { Carpintero, limites } from './galpon.js'
import { hash3 } from './ruido.js'
import { Fantasma } from './trazado.js'
import { enPartes } from './recorte.js'
import { formasDe } from './carbon.js'
import { modeloHorno, modeloPrensa, modeloPulidora, modeloBrasa, modeloCabezal, modeloRueda, SITIO } from './maquinas.js'
import { andar, crearJaula, crearPolea, alturas, ABAJO, ARRIBA, SUBE, BAJA, ESCALA } from './montacargas.js'
/** Rumbos: 0 es -z y siguen en el sentido del reloj, vistos desde arriba */
export const DIR = [[0, -1], [1, 0], [0, 1], [-1, 0]]
const LUGAR = 16 /* celdas de un sector */, LISTONES = 4, ALTO = { cinta: 0.3, almacen: 0.74, ventanilla: 0.88, horno: 1.02, prensa: 0.56, pulidora: 0.56, montacargas: 2.3 }, VUELO = 0.3
/** De acá puede sacar una cinta que nazca pegada */
const DA = new Set(['almacen', 'montacargas', ...Object.keys(MAQUINAS)]), MODELO = { horno: modeloHorno, prensa: modeloPrensa, pulidora: modeloPulidora }
/** Formas fijas de la cinta (null: libre, se une sola). Reciben solo por la boca: con rumbo `entra(o)`.
 * En las curvas `r` es por dónde salen; en la bifurcación y la cruz, para dónde viene andando lo que entra. */
export const FORMAS = [null, 'recta', 'izq', 'der', 'y', 'cruz']
export const rumboForma = (f, h) => (f === 'izq' ? (h + 3) % 4 : f === 'der' ? (h + 1) % 4 : h)
const entra = (o) => (o.forma === 'izq' ? (o.r + 1) % 4 : o.forma === 'der' ? (o.r + 3) % 4 : o.r)
const SALE = { y: [3, 1], cruz: [0, 3, 1] }, varias = (o) => o.forma in SALE, salidasDe = (o) => SALE[o.forma].map((d) => (o.r + d) % 4)
/** ¿La cinta n toma algo que le llega andando con rumbo d? */
const toma = (n, d) => (n.forma ? d === entra(n) : d !== (n.r + 2) % 4)
export const esMaquina = (o) => o.tipo in MAQUINAS
const medidas = (tipo, r) => { const { w, h } = OBRA[tipo]; return r % 2 ? [h, w] : [w, h] }

// ---------- Modelos ----------
const modeloCinta = (vuelta) => hecho(['cinta', 'cinta-izquierda', 'cinta-derecha'][vuelta]), modeloAlmacen = (nivel) => hecho(`almacen-${Math.max(1, nivel)}`), modeloVentanilla = () => hecho('ventanilla')
/** Alto del cajón. Entran de a 16 por piso. */
const altoAlmacen = (nivel) => 0.74 + 0.137 * Math.max(0, (ALMACENES[Math.max(1, nivel)].cupo - 80) / 16)
function flecha() { const s = new T.Shape([[-0.12, 0.1], [0, 0.2], [0.12, 0.1], [0.045, 0.1], [0.045, -0.16], [-0.045, -0.16], [-0.045, 0.1]].map((p) => new T.Vector2(...p))), g = new T.ShapeGeometry(s); g.rotateX(-Math.PI / 2); return g }

const V = new T.Vector3(), W = new T.Vector3(), Q = new T.Quaternion(), S = new T.Vector3(), M = new T.Matrix4(), EJE = new T.Vector3(0, 1, 0), LADO = new T.Vector3(1, 0, 0), GIRO = new T.Quaternion()
const facil = (t) => t * t * (3 - 2 * t)

const DE_A_MUCHAS = { recta: 1, izq: 1, der: 1, almacen: 1 }
export class Obra {
  constructor(f, escena) {
    this.f = f; this.escena = escena; this.lista = []; this.celdas = new Map(); this.porCol = new Map(); this.fase = 0; this.n = 0; this.salen = []; this.nivel = { venta: 0, almacen: 1, cinta: 1, horno: 1, prensa: 1, pulidora: 1 }; this.alfa = 0; this.pasa = CINTAS[1].rapidez / C * PASO
    const inst = (c, max) => { const m = new T.InstancedMesh(c.malla().geometry, MAT, max); m.count = 0; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; escena.add(m); return m }
    this.sect = new Map(); this.mod = { recta: inst(modeloCinta(0), 1), izq: inst(modeloCinta(1), 1), der: inst(modeloCinta(2), 1), almacen: inst(modeloAlmacen(1), 1), ventanilla: inst(modeloVentanilla(), 1), horno: inst(modeloHorno(1), 1), prensa: inst(modeloPrensa(1), 1), pulidora: inst(modeloPulidora(1), 1), brasa: inst(modeloBrasa(), 60), cabezal: inst(modeloCabezal(), 60), rueda: inst(modeloRueda(), 60), liston: inst(new Carpintero(9).tabla(0, 0, 0, 0.375, 0.02, 0.092, '#6a4a30', { torcido: 0.3 }), 1200 * LISTONES) }
    this.monta = cargaDe({}); this.jaula = { cajon: geometria('montacargas-cajon-1'), polea: crearPolea(), soga: new T.CylinderGeometry(0.012, 0.012, 1, 5), matSoga: new T.MeshStandardMaterial({ color: '#8d744d', roughness: 1 }) }
    // Vista previa de lo que se va a colocar
    this.fan = new T.Group(); this.matFan = new T.MeshBasicMaterial({ color: '#8fd07a', transparent: true, opacity: 0.42, depthWrite: false, fog: false }); this.fanM = {}
    for (const [t, m] of [['cinta', this.mod.recta], ['almacen', this.mod.almacen], ['ventanilla', this.mod.ventanilla], ['horno', this.mod.horno], ['prensa', this.mod.prensa], ['pulidora', this.mod.pulidora], ['montacargas', { geometry: crearJaula([-0.3]) }]]) { const q = this.fanM[t] = new T.Mesh(m.geometry, this.matFan); this.fan.add(q) }
    this.flecha = new T.Mesh(flecha(), new T.MeshBasicMaterial({ color: '#fff0c8', transparent: true, opacity: 0.9, depthTest: false, fog: false })); this.flecha.renderOrder = 6; this.fan.add(this.flecha); this.fan.visible = false; escena.add(this.fan)
  }

  /** Lleva las mejoras a lo armado: ritmo de venta, cupo y alto de los almacenes, rapidez de las cintas */
  mejorar(e) {
    this.D = obraDe(e); this.gap = 0.5 / apretado(e) // cuánto dejan entre uno y otro en las cintas, en celdas
    const n = this.nivel = { venta: e.venta, almacen: Math.max(1, e.almacen), cinta: Math.max(1, e.cinta), pozo: e.pozo || 0 }, antes = this.maq || {}; this.maq = {}; for (const t in MAQUINAS) { n[t] = Math.max(1, e[t]); this.maq[t] = n[t]; if (antes[t] !== n[t] && (antes[t] || n[t] > 1)) { this.mod[t].geometry.dispose(); this.fanM[t].geometry = this.mod[t].geometry = MODELO[t](n[t]).malla().geometry } } this.pasa = CINTAS[n.cinta].rapidez / C * PASO; const alto = altoAlmacen(n.almacen); if (Math.abs(alto - ALTO.almacen) < 0.001) return this.cajones(e)
    ALTO.almacen = alto; const m = this.mod.almacen; m.geometry.dispose(); this.fanM.almacen.geometry = m.geometry = modeloAlmacen(n.almacen).malla().geometry
    for (const o of this.lista) if (o.tipo === 'almacen') { for (const c of o.cols) { this.porCol.delete(c.handle); this.f.mundo.removeCollider(c, true) } o.cols = []; this.chocar(o) } this.cajones(e)
  }
  /** Cuánto lleva y a qué velocidad anda un elevador de carga. Al agrandar el cajón cambian los que ya están armados. */
  cajones(e) { for (const g of this.sect.values()) g.geometry = this.mod[g.tipo].geometry; const antes = this.monta.cajon; this.monta = cargaDe(e); if (antes === this.monta.cajon) return; this.jaula.cajon = geometria('montacargas-cajon-' + (this.monta.cajon + 1)); for (const o of this.cargas || []) o.cajon.geometry = this.jaula.cajon }

  // ---------- Armar ----------
  en(i, k) { return this.celdas.get(i + ',' + k) }
  centro(o, out = new T.Vector3()) { return out.set((o.i + o.w / 2) * C, 0, (o.k + o.h / 2) * C) }
  /** Celda de la esquina para que la pieza quede centrada en el punto */
  lugar(tipo, r, x, z) { const [w, h] = medidas(tipo, r); return [Math.round(x / C - w / 2), Math.round(z / C - h / 2)] }
  /** Por qué no entra una pieza ahí. '' si entra. ocupa(x0, x1, z0, z1): si hay algo suelto que estorba. */
  traba(tipo, i, k, r, ocupa) {
    const [w, h] = medidas(tipo, r), L = limites(), e = 0.01, x0 = i * C, x1 = (i + w) * C, z0 = k * C, z1 = (k + h) * C
    if (x0 < L.x0 - e || x1 > L.x1 + e || z0 < L.z0 - e || z1 > L.z1 + e) return 'No entra en el galpón'
    for (const q of L.libres) if (x1 > q[0] + e && x0 < q[1] - e && z1 > q[2] + e && z0 < q[3] - e) return q[4]
    for (let a = 0; a < w; a++) for (let b = 0; b < h; b++) { const q = this.en(i + a, k + b); if (q && q !== this.salvo) return 'Ya hay algo ahí' }
    return ocupa?.(x0, x1, z0, z1) || ''
  }
  /** mas: en un elevador de carga, a qué piso va y cómo estaba; en una máquina, cuánto lleva hecho */
  poner(tipo, i, k, r, pagado = 0, fichas = [], mas = {}) {
    const [w, h] = medidas(tipo, r), o = { tipo, i, k, r, w, h, pagado, L: [], t: 0, turno: 0, cols: [], P: alturas(this.nivel.pozo), filtro: mas.filtro || null, sale: mas.sale || 0, forma: (tipo === 'cinta' && mas.forma) || null }; o.fondo = o.P.at(-1); this.lista.push(o); for (let a = 0; a < w; a++) for (let b = 0; b < h; b++) this.celdas.set(i + a + ',' + (k + b), o)
    this.chocar(o)
    for (const q of fichas) { const u = this.ficha(q[0], q[1]); if (tipo === 'cinta') { u.s = q[2]; u.de = q[3]; u.al = q[4] } if (tipo === 'almacen' || tipo === 'montacargas') u.n = this.hueco(o); if (tipo in MAQUINAS && q[2]) { u.fin = true; u.n = this.hueco(o) } o.L.push(u) }
    if (tipo in MAQUINAS) o.t = mas.t || 0; if (tipo === 'montacargas') { o.piso = Math.min(mas.piso || 0, o.P.length - 1); o.para = o.P[o.piso]; o.pide = new Map(); o.llama = null; o.hechos = mas.hechos || 0; o.est = mas.est ?? ARRIBA; o.y = mas.y ?? 0; o.manda = !!mas.manda; o.junta = mas.junta || 0; this.jaulaDe(o) }
    this.unir(); return o
  }
  /** Lo que se ve de un elevador de carga */
  jaulaDe(o) {
    const J = this.jaula, g = o.g = new T.Group(), m = (geo, mat = MAT) => { const q = new T.Mesh(geo, mat); q.castShadow = q.receiveShadow = true; g.add(q); return q }; this.centro(o, g.position); this.torreDe(o); o.cajon = m(J.cajon); o.cajon.scale.set(ESCALA, 0.95, ESCALA); o.polea = m(J.polea); o.polea.position.y = 2.18; o.soga = m(J.soga, J.matSoga); this.escena.add(g)
  }
  /** Al comprar pisos: el pozo y la jaula llegan hasta el último */
  /** La torre llega hasta el fondo: va en partes, para dibujar solo las que se ven */
  torreDe(o) { if (o.torre) { o.g.remove(o.torre); o.torre.soltar() } o.torre = enPartes(new T.Mesh(crearJaula(o.P), MAT), 5); for (const m of o.torre.children) m.matrixAutoUpdate = true; o.g.add(o.torre) }
  alargar(o) { o.P = alturas(this.nivel.pozo); o.fondo = o.P.at(-1); o.piso = Math.min(o.piso, o.P.length - 1); o.para = o.P[o.piso]; o.llama = null; if (o.est === ABAJO) o.y = o.para; this.torreDe(o); for (const c of o.cols) { this.porCol.delete(c.handle); this.f.mundo.removeCollider(c, true) } o.cols = []; this.chocar(o) }
  /** En qué piso de la mina queda una altura. -1: en ninguno */
  pisoEn(o, y, m = 1.6) { return o.P.findIndex((f) => Math.abs(y - f) < m) }
  /** Desde dónde se lo mira: 'arriba', 'abajo' (cualquier piso) o '' si es desde el medio del pozo */
  boca(o, y) { return y > -1 ? 'arriba' : this.pisoEn(o, y) >= 0 ? 'abajo' : '' }
  /** Si el cajón está juntando en el piso de esa altura */
  aca(o, y) { return o.est === ABAJO && this.pisoEn(o, y) === o.piso }
  /** Lo que quiere descargar algo de la mina: si el cajón no está en ese piso, queda pedido */
  recibe(o, y) { if (this.aca(o, y) && this.cabe(o, true)) return true; const k = this.pisoEn(o, y); if (k >= 0) o.pide.set(k, this.n); return false }
  get cargas() { return this.lista.filter((o) => o.tipo === 'montacargas') }
  chocar(o) {
    const { tipo, r } = o, c = this.centro(o), A = ALTO[tipo], caja = (x, y, z, sx, sy, sz) => { Q.setFromAxisAngle(EJE, -r * Math.PI / 2); V.set(x, y, z).applyQuaternion(Q); const q = this.f.mundo.createCollider(R.ColliderDesc.cuboid(sx / 2, sy / 2, sz / 2).setTranslation(c.x + V.x, V.y, c.z + V.z).setRotation(Q).setFriction(0.8).setCollisionGroups(GR.fijo)); o.cols.push(q); this.porCol.set(q.handle, o) }
    if (tipo === 'montacargas') return caja(0, (A + o.fondo) / 2, 0, 1.04, A - o.fondo, 1.04); if (tipo === 'prensa') caja(0, 0.95, -0.14, 0.94, 0.8, 0.3); if (tipo === 'pulidora') caja(0, 0.75, -0.2, 0.7, 0.5, 0.42); if (tipo === 'horno') caja(0, 1.6, -0.24, 0.5, 1.3, 0.44)
    caja(0, A / 2, 0, OBRA[tipo].w * C, A, OBRA[tipo].h * C - (tipo === 'ventanilla' ? 0.03 : 0)); if (tipo === 'ventanilla') caja(0, 1.5, -0.2, 1.5, 1.3, 0.1)
  }
  quitar(o) { this.lista.splice(this.lista.indexOf(o), 1); if (o.g) { this.escena.remove(o.g); o.torre.soltar() } for (const [k, q] of this.celdas) if (q === o) this.celdas.delete(k); for (const c of o.cols) { this.porCol.delete(c.handle); this.f.mundo.removeCollider(c, true) } this.unir() }
  girar(o, r) { if (o.r === r) return; o.r = r; for (const u of o.L) if ((u.de + 2) % 4 === r) u.de = r; this.unir() }
  /** A dónde entrega una cinta */
  destino(o) { const d = DIR[o.r], n = this.en(o.i + d[0], o.k + d[1]); return n && n.tipo !== 'montacargas' && !(n.tipo === 'cinta' && !toma(n, o.r)) ? n : null }
  /** Rehace las uniones y los dibujos fijos después de cada cambio */
  /** Lo que no se mueve se dibuja por sectores de 8 m (las máquinas y ventanillas, que son pocas, todas juntas), así ni la vista ni la sombra cargan con el galpón entero */
  sector(tipo) { const m = new T.InstancedMesh(this.mod[tipo].geometry, MAT, LUGAR * LUGAR); m.count = m.van = 0; m.tipo = tipo; m.castShadow = m.receiveShadow = true; m.frustumCulled = m.matrixAutoUpdate = false; this.escena.add(m); this.alSector?.(m); return m }
  unir() {
    for (const o of this.lista) { o.salidas = []; o.entra = [] }
    for (const o of this.lista) if (o.tipo === 'cinta') { o.va = varias(o) ? null : this.destino(o); o.va?.entra.push(o); const d = DIR[entra(o)], a = this.en(o.i - d[0], o.k - d[1]); if (a && DA.has(a.tipo)) { a.salidas.push(o); o.atras = a } else o.atras = null }
    for (const o of this.lista) if (o.tipo === 'cinta') { o.lados = []; o.sal = null; if (varias(o)) { o.sal = {}; for (const d of salidasDe(o)) { const n = this.en(o.i + DIR[d][0], o.k + DIR[d][1]); if (n && n.tipo !== 'montacargas' && (n.tipo !== 'cinta' || toma(n, d))) { o.sal[d] = n; n.entra.push(o); if (d !== o.r) o.lados.push([n, d]) } } } else if (o.filtro) for (const d of [(o.r + 3) % 4, (o.r + 1) % 4]) { const n = this.en(o.i + DIR[d][0], o.k + DIR[d][1]); if (!n || n.tipo === 'montacargas' || (n.tipo === 'cinta' && !toma(n, d))) continue; o.lados.push([n, d]); n.entra.push({ r: d }) } }
    for (const o of this.lista) {
      let q = o.tipo; if (q === 'montacargas') continue; if (q === 'cinta' && o.forma) { q = o.forma === 'izq' || o.forma === 'der' ? o.forma : 'recta'; o.curva = q === 'recta' ? null : entra(o) } else if (q === 'cinta') { const e = o.entra.map((u) => ({ r: u.sal ? salidasDe(u).find((d) => u.sal[d] === o) : u.r })).filter((u) => u.r !== o.r) /* una bifurcación ya dobla: a la vecina le entrega derecho */; q = !o.atras && o.entra.length === 1 && e.length ? ((e[0].r - o.r + 4) % 4 === 1 ? 'izq' : 'der') : 'recta'; o.curva = q === 'recta' ? null : e[0].r }
      const partes = varias(o) ? [...(o.forma === 'cruz' ? [['recta', o.r]] : []), ['izq', (o.r + 3) % 4], ['der', (o.r + 1) % 4]] : [[q, o.r]]
      partes.forEach(([q, r], n) => {
        M.compose(this.centro(o, V).setY(n * 0.0015), Q.setFromAxisAngle(EJE, -r * Math.PI / 2), S.set(1, 1, 1)); const s = q in DE_A_MUCHAS ? q + ':' + Math.floor(o.i / LUGAR) + ',' + Math.floor(o.k / LUGAR) : q; let g = this.sect.get(s); if (!g) this.sect.set(s, g = this.sector(q)); g.setMatrixAt(g.van++, M)
      })
    }
    for (const g of this.sect.values()) { if (g.van || g.count) g.instanceMatrix.needsUpdate = true; g.count = g.van; g.visible = g.van > 0; g.van = 0 }
    this.cintas = this.lista.filter((o) => o.tipo === 'cinta')
  }

  // ---------- Fichas ----------
  ficha(t, kg, desde) { return { t, kg, f: Math.floor(Math.random() * formasDe(t)), e: Math.cbrt(kg / 3), q: MINERALES[t].forma ? new T.Quaternion().setFromAxisAngle(EJE, Math.random() * 6.283) : new T.Quaternion().random(), o: desde ? new T.Vector3().copy(desde) : null, v: desde ? 0 : 1, s: 0, de: 0 } }
  tope(o) { return o.tipo === 'almacen' ? this.D.almacen : o.tipo === 'montacargas' ? this.monta.cupo : esMaquina(o) ? this.D.sale : o.tipo === 'ventanilla' ? this.D.mostrador : OBRA[o.tipo].cupo }
  /** En el mostrador: de a diez, y lo demás encima */
  enFila(u, n) { const x = -0.44 + ((n % 10 / 2) | 0) * 0.2, z = n % 2 ? 0.12 : -0.05, h = ((n / 10) | 0) * 0.12; if (u.x === undefined) { u.x = x; u.z = z; u.h = h } u.h += (h - u.h) * 0.12; u.x += (x - u.x) * 0.12; u.z += (z - u.z) * 0.12 }
  /** Segundos por pieza de una máquina */
  tarda(tipo) { return MAQUINAS[tipo][this.nivel[tipo]].cada / this.D.apuro }
  /** ¿Quedó en el fondo falso de un almacén, donde no se ve? */
  tapada(o, u) { return o.tipo === 'almacen' && u.n >= ALMACENES[this.nivel.almacen].cupo }
  /** Lo que espera su turno en una máquina */
  esperan(o) { let n = 0; for (const u of o.L) if (!u.fin) n++; return n }
  /** Lo que se cuenta al mirar una pieza: en las máquinas, lo terminado */
  hechos(o) { return esMaquina(o) ? o.L.length - this.esperan(o) : o.L.length }
  /** ¿Sirve este mineral para esta pieza? */
  acepta(o, t) { return !esMaquina(o) || t in RECETAS[o.tipo] }
  hueco(o) { const m = esMaquina(o), u = new Set(o.L.map((q) => (m && !q.fin ? -1 : q.n))); let n = 0; while (u.has(n)) n++; return n }
  /** ¿Hay lugar para uno más? El elevador de carga solo recibe a mano, y abajo. */
  cabe(o, mano = false) { if (o.tipo === 'montacargas') return mano && o.est === ABAJO && !o.manda && o.L.length < this.monta.cupo; if (esMaquina(o)) return this.esperan(o) < ENTRA; return o.tipo === 'cinta' ? !o.L.length || o.L.at(-1).s >= this.gap : o.L.length < this.tope(o) }
  /** Mete una ficha. de: rumbo con el que llega a una cinta. */
  meter(o, u, de = o.r, mano = false) { if (!this.cabe(o, mano)) return false; u.fin = false; u.nm = -1; if (o.tipo === 'cinta') { u.s = 0; u.de = o.forma ? entra(o) : de; u.al = undefined; u.mov = true } if (o.tipo === 'almacen' || o.tipo === 'montacargas') u.n = this.hueco(o); if (esMaquina(o)) u.k = this.esperan(o); if (o.tipo === 'ventanilla') { u.x = undefined; u.lav = !mano && !!u.cin } u.cin = o.tipo === 'cinta'; o.L.push(u); this.alEntrar?.(o, u); return true }
  /** Lo próximo que se puede sacar: de un cajón, lo de más arriba; de una máquina, lo terminado. O null. */
  proximo(o, mano = false) { if (o.tipo === 'montacargas' && o.est !== ARRIBA && !(mano && o.est === ABAJO && !o.manda)) return null; const m = esMaquina(o); let a = null; for (const q of o.L) if ((!m || q.fin) && (!a || q.n > a.n)) a = q; return a }
  sacar(o, mano) { const u = this.proximo(o, mano); if (u) o.L.splice(o.L.indexOf(u), 1); return u }
  /** Dónde está una ficha adentro de su pieza */
  donde(o, u, out, mas = 0) {
    const c = this.centro(o, out)
    if (o.tipo === 'cinta') {
      const s = Math.min(1, u.s + (u.mov ? mas : 0)), al = varias(o) ? (s < 0.5 ? u.de : u.al ?? u.de) : o.r, d = DIR[al], g = DIR[u.de]
      if (varias(o) && al !== u.de) return out.set(c.x + d[0] * (s - 0.5) * C, 0.3 + 0.085 * u.e, c.z + d[1] * (s - 0.5) * C)
      if (u.de === al) return out.set(c.x + d[0] * (s - 0.5) * C, 0.3 + 0.085 * u.e, c.z + d[1] * (s - 0.5) * C)
      const f = s * Math.PI / 2, a = C / 2, p = Math.cos(f), q = Math.sin(f); return out.set(c.x + a * (-g[0] + d[0] - d[0] * p + g[0] * q), 0.3 + 0.085 * u.e, c.z + a * (-g[1] + d[1] - d[1] * p + g[1] * q))
    }
    if (esMaquina(o)) { const [x, y, z] = SITIO[o.tipo](u); return out.copy(W.set(x, y, z).applyQuaternion(Q.setFromAxisAngle(EJE, -o.r * Math.PI / 2)).add(c)) }
    if (o.tipo === 'montacargas') { const n = u.n, j = (k) => (hash3(n, k, o.i * 7 + o.k) - 0.5) * 0.05; return out.set(c.x + (-0.305 + (n % 4) * 0.203 + j(1)) * ESCALA, this.altura(o) + 0.16 + ((n / 16) | 0) * 0.13 + j(2), c.z + (-0.305 + (((n / 4) | 0) % 4) * 0.203 + j(3)) * ESCALA) }
    if (o.tipo === 'almacen') { const ve = ALMACENES[this.nivel.almacen].cupo, n = u.n < ve ? u.n : ve - 16 + u.n % 16 /* del fondo falso sale por arriba */, j = (k) => (hash3(n, k, o.i * 7 + o.k) - 0.5) * 0.05; return out.set(c.x - 0.305 + (n % 4) * 0.203 + j(1), 0.15 + ((n / 16) | 0) * 0.137 + j(2), c.z - 0.305 + (((n / 4) | 0) % 4) * 0.203 + j(3)) }
    return out.copy(W.set(u.x, 0.875 + 0.08 * u.e + (u.h || 0), u.z).applyQuaternion(Q.setFromAxisAngle(EJE, -o.r * Math.PI / 2)).add(c))
  }

  altoDe(o) { return ALTO[o.tipo] - (o.tipo === 'almacen' ? 0.74 : 0) }
  altura(o) { return o.y + (o.est === SUBE || o.est === BAJA ? o.rumbo || 0 : 0) * (o.vel || 0) * PASO * this.alfa }

  // ---------- Marcha ----------
  /** Un paso de 1/60. alVender(ficha, ventanilla) */
  paso(alVender) {
    this.n++; this.fase = (this.fase + this.pasa) % 1; const L = this.cintas, PASA = this.pasa, N = L.length, al = this.n % 2
    for (let i = 0; i < N; i++) {
      const o = L[al ? i : N - 1 - i], F = o.L
      const va = F.length && o.filtro && o.lados.length && o.filtro.includes(F[0].t) // se aparta por el costado
      if (o.sal) { this.repartir(o, PASA, alVender); continue }
      for (let j = 0; j < F.length; j++) { const u = F[j], m = j ? F[j - 1].s - this.gap : va ? Math.max(0.5, u.s) : 1, s = Math.min(u.s + PASA, m); u.mov = s > u.s + 1e-6; if (s > u.s) u.s = s }
      const u = F[0]; if (va) { const q = u.s >= 0.5 && o.lados.find((q) => this.cabe(q[0]) && this.acepta(q[0], u.t)); if (q) { u.o = this.donde(o, u, new T.Vector3()); u.v = 0; F.shift(); this.meter(q[0], u, q[1]) } continue }
      if (u && u.s >= 1 && o.va) this.pasar(o, o.va, u, o.r)
    }
    for (const o of this.lista) {
      if (o.salidas.length && this.proximo(o)) for (let i = 0; i < o.salidas.length; i++) { const c = o.salidas[(o.turno + i) % o.salidas.length]; if (!this.cabe(c)) continue; const u = this.sacar(o); o.saco = this.n; u.o = this.donde(o, u, new T.Vector3()); u.v = 0; this.meter(c, u); o.turno = (o.turno + i + 1) % o.salidas.length; break }
      if (o.tipo === 'montacargas') { const q = andar(o, this.n, this.monta); if (q) o.saco = this.n; if (q) this.alMontar?.(q, o) }
      if (esMaquina(o)) this.elaborar(o)
      if (o.tipo === 'ventanilla') {
        o.t += PASO; o.L.forEach((u, n) => this.enFila(u, n))
        if (o.t >= VENTAS[this.nivel.venta].cada && o.L.length && o.L[0].v >= 1) { o.t = 0; const u = o.L.shift(); u.a = this.donde(o, u, new T.Vector3()); u.b = this.centro(o); const d = DIR[o.r]; u.b.x += d[0] * 0.2; u.b.z += d[1] * 0.2; u.b.y = 1.05; u.sale = 0; this.salen.push(u); alVender(u, o) }
      }
    }
  }
  /** Entrega la primera de una cinta. Donde se juntan varias pasan de a una: la que acaba de entregar espera si hay otra esperando. */
  pasar(o, a, u, d) {
    if (!this.cabe(a) || (a.ultimo === o && a.entra.some((q) => q !== o && this.quiere(q, a)))) return
    a.ultimo = o; o.L.shift(); if (a.tipo !== 'cinta') { u.o = this.punta(o, d); u.v = 0 } this.meter(a, u, d)
  }
  quiere(q, a) { const u = q.L?.[0]; return !!u && u.s >= 1 && (q.sal ? q.sal[u.al] === a : q.va === a && !(q.lados.length && q.filtro?.includes(u.t))) }
  /** Bifurcación y cruz: en el medio se elige la salida. Con filtro, lo marcado va a los costados; lo demás sigue derecho en la cruz y en la bifurcación sale por la derecha. */
  repartir(o, pasa) {
    const F = o.L
    for (let j = 0; j < F.length; j++) { const u = F[j], m = j ? F[j - 1].s - this.gap : u.al === undefined ? 0.5 : 1, s = Math.min(u.s + pasa, m); u.mov = s > u.s + 1e-6; if (s > u.s) u.s = s }
    const u = F[0]; if (!u) return
    if (u.al !== undefined && !o.sal[u.al]) u.al = undefined // sacaron lo que había en esa salida
    if (u.al === undefined && u.s >= 0.5) {
      let L = salidasDe(o)
      if (o.filtro) { const izq = (o.r + 3) % 4, der = (o.r + 1) % 4, si = o.filtro.includes(u.t); L = o.forma === 'y' ? [si ? izq : der] : si ? [izq, der] : [o.r] }
      for (let j = 0; j < L.length; j++) { const d = L[(o.turno + j) % L.length], a = o.sal[d]; if (a && this.cabe(a) && this.acepta(a, u.t)) { u.al = d; o.turno++; break } }
    }
    if (u.al !== undefined && u.s >= 1) this.pasar(o, o.sal[u.al], u, u.al)
  }
  /** Una máquina trabaja de a una pieza. Lo que no sabe hacer pasa a la salida como vino, así una cinta con mezcla no se traba. */
  elaborar(o) {
    let k = 0, u = null; for (const q of o.L) if (!q.fin) { u ||= q; q.k = k++ } const lleno = o.L.length - k >= this.D.sale, sale = u && RECETAS[o.tipo][u.t]; o.anda = !!(u && u.v >= 1 && !lleno && sale); if (!u || u.v < 1 || lleno) return
    o.t += PASO; const tarda = sale ? this.tarda(o.tipo) : 0.3; if (o.anda && this.n % 20 === 0) this.alTrabajar?.(o, o.t / tarda); if (o.t < tarda) return; o.t = 0; u.o = this.donde(o, u, new T.Vector3()); u.v = 0; u.n = this.hueco(o); u.fin = true
    if (sale) { u.t = sale; u.f = 0; u.q.setFromAxisAngle(EJE, -o.r * Math.PI / 2); this.alHacer?.(u, o) }
  }
  punta(o, r = o.r) { const d = DIR[r]; return this.centro(o).add(V.set(d[0] * C / 2, 0.385, d[1] * C / 2)) }
  /** Lo que se tira sobre una pieza entra solo */
  recoger(carbon, enMano) {
    if (this.n % 5) return; const B = carbon.lista
    for (let i = B.length - 1; i >= 0; i--) { const p = B[i]; if (!p.cuerpo || enMano.includes(p)) continue; const q = p.pose.p; if (q.y < 0.2 || q.y > ALTO.almacen + 0.6) continue; const o = this.en(Math.floor(q.x / C), Math.floor(q.z / C)); if (!o || q.y > ALTO[o.tipo] + 0.3 || q.y < ALTO[o.tipo] - 0.1 || !this.cabe(o) || !this.acepta(o, p.tipo)) continue; const v = p.cuerpo.linvel(); if (Math.hypot(v.x, v.y, v.z) > 3) continue; const u = this.ficha(p.tipo, p.kg, q); u.f = p.forma; u.q.copy(p.pose.q); this.meter(o, u); carbon.quitar(p); this.alCaer?.(q) }
  }

  // ---------- Dibujo ----------
  /** pon(tipo, forma, matriz): agrega un mineral a los que dibuja Carbon. lejos: desde dónde se mira, si es en la mina y el galpón no se ve. */
  dibujar(a, dt, pon, lejos = null) {
    const mas = this.pasa * a; this.alfa = a; this.partes(dt); const fijo = this.nivel.almacen * 1e4, ve = ALMACENES[this.nivel.almacen].cupo
    for (const o of this.lista) for (const u of o.L) {
      if (lejos && (o.tipo !== 'montacargas' || Math.abs(o.y - lejos.y) > 12)) { if (u.v < 1) u.v = Math.min(1, u.v + dt / VUELO); continue }
      if (u.v >= 1 && o.tipo === 'almacen') { if (u.n >= ve) continue; if (u.nm !== fijo + u.n) { u.nm = fijo + u.n; (u.m ||= new T.Matrix4()).compose(this.donde(o, u, V), u.q, S.setScalar(u.e)) } pon(u.t, u.f, u.m); continue } // en un almacén no se mueven: la cuenta se hace una vez
      if (u.v >= 1 && o.tipo === 'montacargas' && u.n >= MONTA.cajones[this.monta.cajon]) continue // lo de la tolva de acopio va adentro
      u.nm = -1; this.donde(o, u, V, mas); if (u.v < 1) { u.v = Math.min(1, u.v + dt / VUELO); const k = facil(u.v), y = V.y; V.lerpVectors(u.o, V, k); V.y += Math.sin(u.v * Math.PI) * (0.12 + Math.abs(y - u.o.y) * 0.35) } pon(u.t, u.f, M.compose(V, u.q, S.setScalar(u.e)))
    }
    for (let i = this.salen.length - 1; i >= 0; i--) { const u = this.salen[i]; u.sale += dt / 0.4; if (u.sale >= 1) { this.salen.splice(i, 1); continue } if (lejos) continue; V.lerpVectors(u.a, u.b, facil(u.sale)); V.y += Math.sin(u.sale * Math.PI) * 0.1; pon(u.t, u.f, M.compose(V, u.q, S.setScalar(u.e * (1 - u.sale * u.sale * 0.8)))) }
    const m = this.mod.liston, f = (this.fase + mas) * LISTONES % 1, u = { e: 0, mov: false, al: 0 }; let n = 0; S.set(1, 1, 1)
    if (!lejos) for (const o of this.cintas) { for (const al of o.sal ? salidasDe(o) : [o.r]) { const cu = o.curva; u.de = cu ?? o.r; u.al = al; for (let j = 0; j < LISTONES; j++) { u.s = (j + f) / LISTONES; this.donde(o, u, V); V.y = 0.278; let g = -(o.sal && u.s >= 0.5 ? al : o.r) * Math.PI / 2; if (cu !== null) { const s = (o.r - cu + 4) % 4 === 1 ? 1 : -1; g = -cu * Math.PI / 2 - s * u.s * Math.PI / 2 } m.setMatrixAt(n++, M.compose(V, Q.setFromAxisAngle(EJE, g), S)) } } }
    m.count = n; m.visible = n > 0; if (n) { m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, n * 16); m.instanceMatrix.needsUpdate = true }
  }
  /** Lo que se mueve en las máquinas y en los elevadores de carga */
  partes(dt) {
    const m = this.mod, n = { brasa: 0, cabezal: 0, rueda: 0 }, pon = (k, o, y, z, giro = 0) => { Q.setFromAxisAngle(EJE, -o.r * Math.PI / 2); const c = this.centro(o, V); W.set(0, y, z).applyQuaternion(Q); if (giro) Q.multiply(GIRO.setFromAxisAngle(LADO, giro)); m[k].setMatrixAt(n[k]++, M.compose(c.add(W), Q, S.set(1, 1, 1))) }
    for (const o of this.lista) {
      if (o.tipo === 'horno' && o.anda) pon('brasa', o, 0, 0)
      if (o.tipo === 'prensa') { const p = o.anda ? (o.t / this.tarda('prensa')) * 3 % 1 : 0; o.baja = (o.baja || 0) + ((p > 0.15 && p < 0.7 ? 1 : 0) - (o.baja || 0)) * (1 - Math.exp(-dt * 9)); pon('cabezal', o, 1.02 - 0.29 * o.baja, -0.14) }
      if (o.tipo === 'pulidora') { o.vr = (o.vr || 0) + ((o.anda ? 11 : 0) - (o.vr || 0)) * (1 - Math.exp(-dt * 2)); o.gr = ((o.gr || 0) + o.vr * dt) % 6.283; pon('rueda', o, 0.78, -0.2, o.gr + 0.001) }
      if (o.tipo === 'montacargas') { const y = this.altura(o); o.cajon.position.y = y + 0.02; o.polea.rotation.x = y / 0.08; const h = Math.max(0.05, 2.1 - (y + 0.72)); o.soga.scale.y = h; o.soga.position.y = 2.1 - h / 2 }
    }
    for (const k in n) { m[k].count = n[k]; m[k].visible = n[k] > 0; m[k].instanceMatrix.needsUpdate = n[k] > 0 }
  }
  /** Pone de una vez un tramo de cinta ya revisado (`revisarGalpon` en `trazado.js`). Devuelve la última. */
  ponerTramo(tipo, L, r, precio) { let a = null; L.forEach((q, n) => { const d = n ? q.d : L[1]?.d ?? r, p = q.en || this.poner(tipo, q.i, q.k, d, precio); if (a && !(L[n - 1].ya && q.ya && p.r === (d + 2) % 4 && p.va === a)) a.forma || this.girar(a, d) /* recorrer una cinta a contramano no la da vuelta */; a = p }); return a }
  /** Muestra un tramo antes de construirlo (null: nada) */
  verTramo(tipo, R, r) { if (R) this.previo ||= new Fantasma(this.escena, { recta: this.mod.recta.geometry, izq: this.mod.izq.geometry, der: this.mod.der.geometry }, C, { flecha: this.flecha.geometry, dy: 0.32 }); this.previo?.ver(R, r) }
  /** Muestra dónde quedaría una pieza. null: nada */
  previa(tipo, i, k, r, bien, forma = null) {
    this.verForma(tipo === 'cinta' ? forma : null, r); this.fan.visible = !!tipo && !(forma && tipo === 'cinta'); if (!tipo) return; const [w, h] = medidas(tipo, r); if (forma && tipo === 'cinta') { this.fanF.position.set((i + 0.5) * C, 0.006, (k + 0.5) * C); this.matFan.color.set(bien ? '#8fd07a' : '#e0604a'); return } this.fan.position.set((i + w / 2) * C, 0.004, (k + h / 2) * C); this.fan.rotation.y = -r * Math.PI / 2; for (const t in this.fanM) this.fanM[t].visible = t === tipo
    this.matFan.color.set(bien ? '#8fd07a' : '#e0604a'); this.flecha.visible = tipo === 'cinta' || tipo in MAQUINAS; this.flecha.position.y = tipo === 'cinta' ? 0.34 : ALTO[tipo] + 0.1; this.flecha.rotation.y = tipo === 'cinta' ? 0 : Math.PI
  }

  /** La vista previa de una forma fija, con una flecha en cada salida. h: para dónde viene andando lo que entra */
  verForma(forma, h) {
    if (!this.fanF) { if (!forma) return; this.fanF = new T.Group(); this.escena.add(this.fanF) }
    this.fanF.visible = !!forma; if (!forma) return; this.fanF.rotation.y = -h * Math.PI / 2
    if (this.fanF.name === forma) return; this.fanF.name = forma; this.fanF.clear()
    for (const d of ({ recta: [0], izq: [3], der: [1] }[forma] || SALE[forma])) {
      const c = new T.Mesh(this.mod[d === 3 ? 'izq' : d === 1 ? 'der' : 'recta'].geometry, this.matFan), f = new T.Mesh(this.flecha.geometry, this.flecha.material)
      c.rotation.y = -d * Math.PI / 2; f.rotation.y = c.rotation.y; f.position.set(DIR[d][0] * 0.22, 0.36, DIR[d][1] * 0.22); f.renderOrder = 6; this.fanF.add(c, f)
    }
  }

  // ---------- Guardado ----------
  datos() { return this.lista.map((o) => this.dato(o)) }
  dato(o) { const d = (n) => Math.round(n * 1000) / 1000; return [o.tipo, o.i, o.k, o.r, o.pagado, o.L.map((u) => (o.tipo === 'cinta' ? (u.al === undefined ? [u.t, u.kg, d(u.s), u.de] : [u.t, u.kg, d(u.s), u.de, u.al]) : u.fin ? [u.t, u.kg, 1] : [u.t, u.kg])), o.tipo === 'montacargas' ? { piso: o.piso, hechos: o.hechos, est: o.est, y: d(o.y), manda: o.manda, sale: o.sale, junta: d(o.junta || 0) || undefined } : esMaquina(o) ? { t: d(o.t) } : o.filtro || o.forma ? { filtro: o.filtro || undefined, forma: o.forma || undefined } : undefined] }
  cargar(D) { for (const [t, i, k, r, p, L, mas] of D) if (OBRA[t]) this.poner(t, i, k, r, p, L, mas) }
}
/** e: las mejoras de la partida */
export const valorDe = (u, e) => u.kg * MINERALES[u.t].precio * trato(e) * (u.lav ? lavado(e) : 1)
