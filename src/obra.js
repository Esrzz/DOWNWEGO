// Lo que se arma en el galpón: ventanillas que venden de a un mineral, almacenes, máquinas, elevadores de carga y las cintas que los unen.
// Adentro, los minerales no son cuerpos físicos: son fichas { t, kg } que pasan de una pieza a otra a paso fijo.
import * as T from 'three'
import { R, GR, PASO } from './fisica.js'
import { OBRA, ALTO_PISO, CELDA as C, MINERALES, VENTAS, ALMACENES, CINTAS, MAQUINAS, RECETAS, PAQUETE, esPaquete, escala, ENTRA, MONTA, cargaDe, obraDe, apretado, trato, lavado, terminado, joyeria, NIVELES, modeloDe } from './datos.js'
import { MAT, hecho, geometria } from './modelos.js'
import { Carpintero, limites, TECHO } from './galpon.js'
import { hash3 } from './ruido.js'
import { placa, atraso, hunde } from './banda.js'
import { Fantasma } from './trazado.js'
import { enPartes, tapado, ENTREPISO } from './recorte.js'
import { formasDe } from './carbon.js'
import { volar, doble } from './quietos.js'
import { altoAlmacen, modeloHorno, modeloPrensa, modeloPulidora, modeloCompactador, modeloBrasa, modeloCabezal, modeloRueda, modeloPison, modeloEmpaquetadora, modeloSello, modeloEntrega, PISON, SELLO, SITIO } from './maquinas.js'
import { ramalDe, salidasDe, abre, pasoRamal, porAca, aparta, porDe, anota } from './ramales.js'
import { modeloRamal } from './modelos-mina.js'
import { nuevoBrazo, datoBrazo } from './brazos.js'
import { andar, crearJaula, crearPolea, alturas, ABAJO, ARRIBA, SUBE, BAJA, ESCALA } from './montacargas.js'
/** Rumbos: 0 es -z y siguen en el sentido del reloj, vistos desde arriba */
export const DIR = [[0, -1], [1, 0], [0, 1], [-1, 0]]
const LUGAR = 16 /* celdas de un sector */, LISTONES = 4, ALTO = { cinta: 0.3, almacen: 0.74, contgalpon: 1.2, ventanilla: 0.88, compactador: 1.12, horno: 1.02, prensa: 0.56, pulidora: 0.56, empaquetadora: 1.1, entrega: 0.02, montacargas: 2.3, grua: 1.05 }, VUELO = 0.42
/** De acá puede sacar una cinta que nazca pegada */
const DA = new Set(['almacen', 'contgalpon', 'montacargas', ...Object.keys(MAQUINAS)]), MODELO = { compactador: modeloCompactador, horno: modeloHorno, prensa: modeloPrensa, pulidora: modeloPulidora, empaquetadora: modeloEmpaquetadora }
export const esMaquina = (o) => o.tipo in MAQUINAS
/** Cintas en alto. SUBE_G: cuánto sube como mucho de una celda a la otra. OCUPA: hasta qué altura no entra otra cosa encima. */
export const SUBE_G = 0.35
const OCUPA = { cinta: 0.5, almacen: 1.3, contgalpon: 1.7, ventanilla: 2.1, compactador: 1.7, horno: 2.3, prensa: 1.5, pulidora: 1.3, empaquetadora: 1.7, entrega: 0.9, grua: 1.7 }, LOSA = ALTO_PISO - 0.2
/** Desde y hasta qué altura ocupa. Una cinta que asoma por el piso de arriba lo ocupa también ahí. */
const tramoY = (tipo, y, sube) => (tipo === 'montacargas' ? [0, (sube ? ALTO_PISO : 0) + 2.4] : [y, tipo === 'cinta' && y + 0.5 > LOSA && y < ALTO_PISO ? ALTO_PISO + 0.1 : y + (tipo === 'almacen' ? Math.max(OCUPA.almacen, ALTO.almacen + 0.05) /* crece con las mejoras */ : OCUPA[tipo])])
const medidas = (tipo, r) => { const { w, h } = OBRA[tipo]; return r % 2 ? [h, w] : [w, h] }

// ---------- Modelos ----------
const modeloCinta = (vuelta) => hecho(['cinta', 'cinta-izquierda', 'cinta-derecha'][vuelta]), contGalpon = (n) => hecho('contenedor-' + n).malla().geometry.clone().scale(0.94, 1, 0.94), modeloAlmacen = (nivel) => hecho(`almacen-${Math.min(7, Math.max(1, nivel))}`), modeloVentanilla = () => hecho('ventanilla')
function flecha() { const s = new T.Shape([[-0.12, 0.1], [0, 0.2], [0.12, 0.1], [0.045, 0.1], [0.045, -0.16], [-0.045, -0.16], [-0.045, 0.1]].map((p) => new T.Vector2(...p))), g = new T.ShapeGeometry(s); g.rotateX(-Math.PI / 2); return g }

/** Hacia dónde sale un ramal, en la vista previa: dorada la principal */
export function flechas(g) { const G = new T.Group(); for (let i = 0; i < 3; i++) { const m = new T.Mesh(g, new T.MeshBasicMaterial({ transparent: true, opacity: 0.95, depthTest: false, fog: false })); m.renderOrder = 7; G.add(m) } return G }
export function verFlechas(G, bif, lado, y) { const L = bif ? salidasDe(bif) : []; G.children.forEach((m, i) => { const l = L[i]; if (!(m.visible = l !== undefined)) return; const d = DIR[l], e = lado * 0.42; m.position.set(d[0] * e, y, d[1] * e); m.rotation.y = -l * Math.PI / 2; m.scale.setScalar(lado * 1.3); m.material.color.set(!i || bif[2] ? '#ffc83d' : '#e9e2d2') }) }
const V = new T.Vector3(), W = new T.Vector3(), Q = new T.Quaternion(), S = new T.Vector3(), M = new T.Matrix4(), EJE = new T.Vector3(0, 1, 0), LADO = new T.Vector3(1, 0, 0), GIRO = new T.Quaternion(), CJ = new T.Box3()
const LADO_Q = (q) => q[1]
const facil = (t) => t * t * (3 - 2 * t)
let OCUPADO = new Uint8Array(1024) // lugares tomados de un cajón, para `puesto`

const DE_A_MUCHAS = { recta: 1, izq: 1, der: 1, almacen: 1, ramal1: 1, ramal2: 1, ramal3: 1, ramal4: 1 }
/** Los minerales que se le eligieron a una empaquetadora. null: todos */
export const soloDe = (L) => { const S = Array.isArray(L) ? [...new Set(L.filter((t) => Object.hasOwn(MINERALES, t) && t < 100))] : []; return S.length ? S : null }
export class Obra {
  constructor(f, escena) {
    this.f = f; this.escena = escena; this.lista = []; this.celdas = new Map(); this.porCol = new Map(); this.fase = 0; this.n = 0; this.salen = []; this.nivel = { venta: 0, almacen: 1, cinta: 1, compactador: 1, horno: 1, prensa: 1, pulidora: 1, empaquetadora: 1 }; this.alfa = 0; this.pasa = CINTAS[1].rapidez / C * PASO
    const inst = (c, max) => { const m = new T.InstancedMesh(c.malla().geometry, MAT, max); m.count = 0; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; escena.add(m); return m }
    this.sect = new Map(); this.mod = { recta: inst(modeloCinta(0), 1), izq: inst(modeloCinta(1), 1), der: inst(modeloCinta(2), 1), ramal1: inst(modeloRamal('cinta', 1), 1), ramal2: inst(modeloRamal('cinta', 2), 1), ramal3: inst(modeloRamal('cinta', 3), 1), ramal4: inst(modeloRamal('cinta', 4), 1), almacen: inst(modeloAlmacen(1), 1), contgalpon: inst({ malla: () => ({ geometry: contGalpon(1) }) }, 1), relleno: inst(new Carpintero(7).tabla(0, 0, 0, 1.33, 1, 1.33, '#2a2420', { torcido: 0, info: [0.95, 0, 0] }), 400), ventanilla: inst(modeloVentanilla(), 1), compactador: inst(modeloCompactador(1), 1), pison: inst(modeloPison(), 60), horno: inst(modeloHorno(1), 1), prensa: inst(modeloPrensa(1), 1), pulidora: inst(modeloPulidora(1), 1), empaquetadora: inst(modeloEmpaquetadora(1), 1), entrega: inst(modeloEntrega(), 1), sello: inst(modeloSello(), 60), brasa: inst(modeloBrasa(), 60), cabezal: inst(modeloCabezal(), 60), rueda: inst(modeloRueda(), 60), pata: inst(hecho('cinta-pata'), 600), liston: inst({ malla: () => ({ geometry: placa(0.378, C / LISTONES) }) }, 1200 * LISTONES) }
    this.monta = cargaDe({}); this.jaula = { cajon: geometria('montacargas-cajon-1'), polea: crearPolea(), soga: new T.CylinderGeometry(0.012, 0.012, 1, 5), matSoga: new T.MeshStandardMaterial({ color: '#8d744d', roughness: 1 }) }
    // Vista previa de lo que se va a colocar
    this.fan = new T.Group(); this.matFan = new T.MeshBasicMaterial({ color: '#8fd07a', transparent: true, opacity: 0.42, depthWrite: false, fog: false }); this.fanM = {}
    for (const [t, m] of [['cinta', this.mod.recta], ['almacen', this.mod.almacen], ['contgalpon', this.mod.contgalpon], ['ventanilla', this.mod.ventanilla], ['compactador', this.mod.compactador], ['horno', this.mod.horno], ['prensa', this.mod.prensa], ['pulidora', this.mod.pulidora], ['empaquetadora', this.mod.empaquetadora], ['entrega', this.mod.entrega], ['montacargas', { geometry: crearJaula([-0.3]) }]]) { const q = this.fanM[t] = new T.Mesh(m.geometry, this.matFan); this.fan.add(q) }
    this.flecha = new T.Mesh(flecha(), new T.MeshBasicMaterial({ color: '#fff0c8', transparent: true, opacity: 0.9, depthTest: false, fog: false })); this.flecha.renderOrder = 6; this.fan.add(this.flecha); this.salen3 = flechas(this.flecha.geometry); this.fan.add(this.salen3); this.fan.visible = false; escena.add(this.fan)
  }

  /** Lleva las mejoras a lo armado: ritmo de venta, cupo y alto de los almacenes, rapidez de las cintas */
  mejorar(e) {
    this.D = obraDe(e); const mc = modeloDe(Math.max(1, e.contenedor || 0), NIVELES.contenedor); if (this.mc !== mc) { this.mc = mc; const m = this.mod.contgalpon; m.geometry.dispose(); this.fanM.contgalpon.geometry = m.geometry = contGalpon(mc) } this.gap = 0.5 / apretado(e) // cuánto dejan entre uno y otro en las cintas, en celdas
    const n = this.nivel = { venta: e.venta, almacen: Math.max(1, e.almacen), cinta: Math.max(1, e.cinta), pozo: e.pozo || 0 }, antes = this.maq || {}; this.maq = {}; for (const t in MAQUINAS) { n[t] = Math.max(1, e[t]); this.maq[t] = n[t]; if (antes[t] !== n[t] && (antes[t] || n[t] > 1)) { this.mod[t].geometry.dispose(); this.fanM[t].geometry = this.mod[t].geometry = MODELO[t](n[t]).malla().geometry } } this.pasa = CINTAS[n.cinta].rapidez / C * PASO; const mo = modeloDe(n.almacen, NIVELES.almacen), alto = altoAlmacen(mo); if (Math.abs(alto - ALTO.almacen) < 0.001) return this.cajones(e)
    ALTO.almacen = alto; const m = this.mod.almacen; m.geometry.dispose(); this.fanM.almacen.geometry = m.geometry = modeloAlmacen(mo).malla().geometry
    for (const o of this.lista) if (o.tipo === 'almacen') { for (const c of o.cols) { this.porCol.delete(c.handle); this.f.mundo.removeCollider(c, true) } o.cols = []; this.chocar(o) } this.cajones(e)
  }
  /** Cuánto lleva y a qué velocidad anda un elevador de carga. Al agrandar el cajón cambian los que ya están armados. */
  cajones(e) { for (const g of this.sect.values()) g.geometry = this.mod[g.tipo].geometry; const antes = this.monta.cajon; this.monta = cargaDe(e); if (antes === this.monta.cajon) return; this.jaula.cajon = geometria('montacargas-cajon-' + (this.monta.cajon + 1)); for (const o of this.cargas || []) o.cajon.geometry = this.jaula.cajon }

  // ---------- Armar ----------
  /** Lo que hay en una celda a esa altura (la más parecida, con m de margen) */
  en(i, k, y = 0, m = 0.45) { let q = null, d = m; for (const o of this.celdas.get(i + ',' + k) || []) { const l = o.tipo === 'montacargas' ? (y < o.techo + 0.5 ? 0 : 9) : Math.abs(o.alt - y); if (l < d) { d = l; q = o } } return q }
  centro(o, out = new T.Vector3()) { return out.set((o.i + o.w / 2) * C, o.alt, (o.k + o.h / 2) * C) }
  /** Celda de la esquina para que la pieza quede centrada en el punto */
  lugar(tipo, r, x, z) { const [w, h] = medidas(tipo, r); return [Math.round(x / C - w / 2), Math.round(z / C - h / 2)] }
  /** Por qué no entra una pieza ahí. '' si entra. ocupa(x0, x1, z0, z1): si hay algo suelto que estorba. */
  traba(tipo, i, k, r, ocupa, y = 0, sube = this.salvo?.tipo === tipo && this.salvo.sube) {
    const [w, h] = medidas(tipo, r), L = limites(y), [y0, y1] = tramoY(tipo, y, sube), alt = L.alt, e = 0.01, x0 = i * C, x1 = (i + w) * C, z0 = k * C, z1 = (k + h) * C
    if (x0 < L.x0 - e || x1 > L.x1 + e || z0 < L.z0 - e || z1 > L.z1 + e) return 'No entra en el galpón'
    if (tipo === 'cinta' && y > (alt ? ALTO_PISO : 0) + TECHO) return alt ? 'Más arriba está el techo' : 'Más arriba está el techo: hace falta el segundo piso'
    for (const q of L.libres) if (x1 > q[0] + e && x0 < q[1] - e && z1 > q[2] + e && z0 < q[3] - e) return q[4]
    for (let a = 0; a < w; a++) for (let b = 0; b < h; b++) for (const q of this.celdas.get((i + a) + ',' + (k + b)) || []) { if (q === this.salvo || this.salvos?.has(q)) continue; const [a0, a1] = tramoY(q.tipo, q.alt, q.sube); if (y0 < a1 - e && y1 > a0 + e) return 'Ya hay algo ahí' }
    return ocupa?.(x0, x1, z0, z1, y0, Math.min(y1, y0 + 1)) || ''
  }
  /** mas: en un elevador de carga, a qué piso va y cómo estaba; en una máquina, cuánto lleva hecho */
  poner(tipo, i, k, r, pagado = 0, fichas = [], mas = {}) {
    const [w, h] = medidas(tipo, r), o = { tipo, i, k, r, w, h, pagado, L: [], t: 0, turno: 0, cols: [], P: alturas(this.nivel.pozo), filtro: mas.filtro || null, por: porDe(mas.por, mas.filtro), nom: mas.nom || '', bif: tipo === 'cinta' ? ramalDe(mas.bif) : null, sale: mas.sale || 0, alt: mas.alt || 0, sube: mas.sube ? 1 : 0 }; o.ya = o.yb = o.alt; o.techo = o.sube ? ALTO_PISO : 0; o.fondo = o.P.at(-1); this.lista.push(o); this.cargasL = null; for (let a = 0; a < w; a++) for (let b = 0; b < h; b++) { const c = i + a + ',' + (k + b), L = this.celdas.get(c); L ? L.push(o) : this.celdas.set(c, [o]) }
    if (tipo === 'contgalpon') { this.centro(o, V); o.G = {}; o.n = 0; o.x = V.x; o.y = V.y; o.z = V.z; for (const t in mas.G || {}) if (MINERALES[t]) this.mina.guardarEn(o, t, mas.G[t][1], mas.G[t][0]) }
    this.chocar(o)
    for (const q of fichas) { const u = this.ficha(q[0], q[1]); if (tipo === 'cinta') { u.s = q[2]; u.de = q[3] } if (tipo === 'almacen' || tipo === 'montacargas' || tipo === 'entrega') u.n = this.puesto(o); if (tipo in MAQUINAS && q[2]) { u.fin = true; u.n = this.puesto(o) } o.L.push(u) }
    if (tipo in MAQUINAS) o.t = mas.t || 0; if (tipo === 'empaquetadora') { o.solo = soloDe(mas.solo); o.pila = {}; for (const [t, q] of Object.entries(mas.pila || {})) if (MINERALES[t] && q[0] > 0) o.pila[t] = [q[0], q[1]] } if (tipo === 'montacargas') { o.piso = Math.min(mas.piso || 0, o.P.length - 1); o.para = o.P[o.piso]; o.pide = new Map(); o.llama = null; o.hechos = mas.hechos || 0; o.est = mas.est ?? ARRIBA; o.y = o.est === ARRIBA ? o.techo : mas.y ?? 0; o.manda = !!mas.manda; o.junta = mas.junta || 0; this.jaulaDe(o) } if (tipo === 'grua') nuevoBrazo(o, mas)
    this.unir(); return o
  }
  /** Lo que se ve de un elevador de carga */
  jaulaDe(o) {
    const J = this.jaula, g = o.g = new T.Group(), m = (geo, mat = MAT) => { const q = new T.Mesh(geo, mat); q.castShadow = q.receiveShadow = true; g.add(q); return q }; this.centro(o, g.position); g.updateMatrix(); g.matrixAutoUpdate = false; this.torreDe(o); o.cajon = m(J.cajon); o.cajon.scale.set(ESCALA, 0.95, ESCALA); o.polea = m(J.polea); o.polea.position.y = o.techo + 2.18; o.soga = m(J.soga, J.matSoga); this.escena.add(g)
  }
  /** La torre llega hasta el fondo: va en partes, para dibujar solo las que se ven. Todos los elevadores paran en los mismos pisos, así que comparten la misma (o dos: los que suben al segundo piso). */
  torreDe(o) {
    if (o.torre) o.g.remove(o.torre); const k = o.P.join(), T_ = this.torres ||= new Map(); if (this.torreK !== k) { for (const q of T_.values()) q.soltar(); T_.clear(); this.torreK = k } let q = T_.get(o.techo); if (!q) T_.set(o.techo, q = enPartes(new T.Mesh(crearJaula(o.P, o.techo), MAT), 5, false, 0.5))
    o.torre = q.clone(); o.torre.matrixAutoUpdate = false; o.g.add(o.torre); o.g.matrixWorldNeedsUpdate = true // no se mueve: el lugar se calcula una vez
  }
  /** Hasta qué piso del galpón sube: 0 o 1. Rehace la torre y los choques; el cajón va solo hasta la parada nueva. */
  alPiso(o, n) { o.sube = n; o.techo = n ? ALTO_PISO : 0; o.polea.position.y = o.techo + 2.18; this.torreDe(o); this.rechocar(o); if (o.est === ARRIBA) { o.est = SUBE; o.desde = o.para } this.unir() }
  rechocar(o) { for (const c of o.cols) { this.porCol.delete(c.handle); this.f.mundo.removeCollider(c, true) } o.cols = []; this.chocar(o) }
  /** Al comprar pisos: el pozo y la jaula llegan hasta el último */
  alargar(o) { o.P = alturas(this.nivel.pozo); o.fondo = o.P.at(-1); o.piso = Math.min(o.piso, o.P.length - 1); o.para = o.P[o.piso]; o.llama = null; if (o.est === ABAJO) o.y = o.para; this.torreDe(o); for (const c of o.cols) { this.porCol.delete(c.handle); this.f.mundo.removeCollider(c, true) } o.cols = []; this.chocar(o) }
  /** En qué piso de la mina queda una altura. -1: en ninguno */
  pisoEn(o, y, m = 1.6) { return o.P.findIndex((f) => Math.abs(y - f) < m) }
  /** Desde dónde se lo mira: 'arriba' (donde entrega), 'paso' (el otro piso del galpón), 'abajo' (cualquier piso) o '' si es desde el medio del pozo */
  boca(o, y) { return y > -1 ? (Math.abs(y - o.techo) < 1.6 ? 'arriba' : 'paso') : this.pisoEn(o, y) >= 0 ? 'abajo' : '' }
  /** Si el cajón está juntando en el piso de esa altura */
  aca(o, y) { return o.est === ABAJO && this.pisoEn(o, y) === o.piso }
  /** Lo que quiere descargar algo de la mina: si el cajón no está en ese piso, queda pedido */
  recibe(o, y) { if (this.aca(o, y) && this.cabe(o, true)) return true; const k = this.pisoEn(o, y); if (k >= 0) o.pide.set(k, this.n); return false }
  /** Se pregunta por cada pieza de la mina: la lista se guarda, y se rehace cuando cambia cuántas piezas hay (`poner` y `quitar` la olvidan) */
  get cargas() { return (this.cargasL ||= this.lista.filter((o) => o.tipo === 'montacargas')) }
  chocar(o) {
    const { tipo, r } = o, c = this.centro(o), A = ALTO[tipo], caja = (x, y, z, sx, sy, sz) => { Q.setFromAxisAngle(EJE, -r * Math.PI / 2); V.set(x, y, z).applyQuaternion(Q); const q = this.f.mundo.createCollider(R.ColliderDesc.cuboid(sx / 2, sy / 2, sz / 2).setTranslation(c.x + V.x, c.y + V.y, c.z + V.z).setRotation(Q).setFriction(0.8).setCollisionGroups(GR.fijo)); o.cols.push(q); this.porCol.set(q.handle, o) }
    if (tipo === 'montacargas') return caja(0, (A + o.techo + o.fondo) / 2, 0, 1.04, A + o.techo - o.fondo, 1.04); if (tipo === 'prensa') caja(0, 0.95, -0.14, 0.94, 0.8, 0.3); if (tipo === 'pulidora') caja(0, 0.75, -0.2, 0.7, 0.5, 0.42); if (tipo === 'horno') caja(0, 1.6, -0.24, 0.5, 1.3, 0.44)
    caja(0, A / 2, 0, OBRA[tipo].w * C, A, OBRA[tipo].h * C - (tipo === 'ventanilla' ? 0.03 : 0)); if (tipo === 'ventanilla') caja(0, 1.5, -0.2, 1.5, 1.3, 0.1)
  }
  quitar(o) { if (o.fuera) return; o.fuera = true /* si otro ya la sacó, no se lleva la última de la lista */; this.quietos?.soltar(o); this.cargasL = null; this.lista.splice(this.lista.indexOf(o), 1); if (o.g) this.escena.remove(o.g); for (const [k, L] of this.celdas) { const n = L.indexOf(o); if (n >= 0) L.length > 1 ? L.splice(n, 1) : this.celdas.delete(k) } for (const c of o.cols) { this.porCol.delete(c.handle); this.f.mundo.removeCollider(c, true) } this.unir() }
  girar(o, r) { if (o.r === r) return; o.r = r; for (const u of o.L) if ((u.de + 2) % 4 === r) u.de = r; this.unir() }
  /** Lo que recibe de una cinta por el lado d: otra cinta casi a la misma altura, o algo un poco más bajo */
  alLado(o, d, atras) { let q = null, m = 9; for (const n of this.celdas.get(o.i + DIR[d][0] + ',' + (o.k + DIR[d][1])) || []) { if (n.tipo === 'grua') continue; const l = o.alt - (n.tipo === 'montacargas' ? n.techo : n.alt); if (n.tipo === 'cinta' || atras ? Math.abs(l) > SUBE_G + 0.06 : l < -0.06 || l > 0.8) continue; if (Math.abs(l) < m) { m = Math.abs(l); q = n } } return q }
  /** A dónde entrega una cinta */
  destino(o) { const n = this.alLado(o, o.r); return n && n.tipo !== 'montacargas' && !(n.tipo === 'cinta' && (n.r + 2) % 4 === o.r) ? n : null }
  /** Lo que no se mueve se dibuja por sectores de 8 m (las máquinas y ventanillas, que son pocas, todas juntas), así ni la vista ni la sombra cargan con el galpón entero */
  sector(tipo) { const m = new T.InstancedMesh(this.mod[tipo].geometry, MAT, LUGAR * LUGAR); m.count = m.van = 0; m.tipo = tipo; m.justa = true; m.castShadow = m.receiveShadow = true; m.frustumCulled = m.matrixAutoUpdate = false; this.escena.add(m); this.alSector?.(m); return m }
  /** Rehace las uniones y los dibujos fijos después de cada cambio */
  unir() {
    if (this.junta) return // se está moviendo una zona entera: se une todo al final
    for (const o of this.lista) { o.salidas = []; o.entra = [] }
    for (const o of this.lista) if (o.tipo === 'cinta') { o.va = o.bif?.[0] === 3 ? null : this.destino(o); o.va?.entra.push(o); const a = this.alLado(o, (o.r + 2) % 4, true); if (a && DA.has(a.tipo)) { a.salidas.push(o); o.atras = a } else o.atras = null }
    for (const o of this.lista) if (o.tipo === 'cinta') { o.lados = []; if (o.bif || (o.filtro && !o.atras)) for (const d of o.bif ? salidasDe(o.bif).filter((l) => l).map((l) => (o.r + l) % 4) : [(o.r + 3) % 4, (o.r + 1) % 4]) { const n = this.alLado(o, d); if (!n || n.tipo === 'montacargas' || (n.tipo === 'cinta' && n.r === (d + 2) % 4)) continue; o.lados.push([n, d]); n.entra.push({ r: d, de: o }) } if (o.bif) o.ex = salidasDe(o.bif).flatMap((l) => { if (!l) return [{ lado: 0 }]; const q = o.lados.find((q) => q[1] === (o.r + l) % 4); return q ? [{ lado: l, n: q[0], de: q[1] }] : [] }) }
    for (const o of this.lista) if (o.tipo === 'cinta') { const e = o.entra.filter((u) => u.r !== o.r); o.forma = o.bif ? 'ramal' + o.bif[0] : !o.atras && o.entra.length === 1 && e.length ? ((e[0].r - o.r + 4) % 4 === 1 ? 'izq' : 'der') : 'recta'; o.curva = o.bif || o.forma === 'recta' ? null : e[0].r; o.ya = o.yb = o.alt }
    // La altura de cada borde: a medio camino entre una y otra. Las que doblan van planas, y las de al lado llegan hasta ellas.
    for (const o of this.lista) if (o.tipo === 'cinta' && o.va?.tipo === 'cinta') { const n = o.va, y = o.curva !== null ? o.alt : n.curva !== null || n.r !== o.r ? n.alt : (o.alt + n.alt) / 2; if (o.curva === null) o.yb = y; if (n.curva === null && n.r === o.r) n.ya = y }
    let patas = 0; const abre = new Set(), pata = this.mod.pata, alt = limites().alt
    for (const o of this.lista) {
      if (alt && o.tipo === 'montacargas' && o.sube) for (const a of [0, 1]) for (const b of [0, 1]) abre.add(o.i + a + ',' + (o.k + b)); if (alt && o.tipo === 'cinta' && o.alt < ALTO_PISO - 0.03 && Math.max(o.alt, o.ya, o.yb) + 0.5 > LOSA) abre.add(o.i + ',' + o.k)
      let q = o.tipo; if (q === 'montacargas' || q === 'grua') continue; const piso = !alt || abre.has(o.i + ',' + o.k) ? '' : o.alt > ALTO_PISO - 0.03 ? ':a' : ':b' /* cada piso por su lado: uno tapa al otro */; this.centro(o, V); Q.setFromAxisAngle(EJE, -o.r * Math.PI / 2); S.set(1, 1, 1)
      if (q === 'cinta') { q = o.forma; const piso = alt && o.alt > ALTO_PISO - 0.03 ? ALTO_PISO : 0, l = o.alt - piso; if (l > 0.08 && (o.i + o.k) % 2 === 0 && patas < 600 && !this.celdas.get(o.i + ',' + o.k).some((n) => n !== o && n.alt < o.alt && n.alt >= piso - 0.1)) pata.setMatrixAt(patas++, M.compose(W.set(V.x, o.alt + 0.02, V.z), Q, S.set(1, l + 0.02, 1))); S.set(1, 1, 1); const s = o.yb - o.ya; if (Math.abs(s) > 1e-3) { V.y = (o.ya + o.yb) / 2; o.tilt = Math.atan2(s, C); Q.multiply(GIRO.setFromAxisAngle(LADO, o.tilt)); S.z = 1 / Math.cos(o.tilt) } else o.tilt = 0 }
      M.compose(V, Q, S); if (q in DE_A_MUCHAS && o.tilt) { const e = M.elements; e[4] = e[6] = 0; e[5] = 1 } /* en subida se corre en vez de girar: la cama queda siempre a la altura de los listones y las barandas empalman */ const s = q in DE_A_MUCHAS ? q + ':' + Math.floor(o.i / LUGAR) + ',' + Math.floor(o.k / LUGAR) + piso : q + piso; let g = this.sect.get(s); if (!g) this.sect.set(s, g = this.sector(q)); if (g.van >= g.instanceMatrix.count) { g.dispose(); g.instanceMatrix = doble(g.instanceMatrix) } g.setMatrixAt(g.van++, M); o.dib = g; o.lis = null
    }
    pata.count = patas; pata.visible = patas > 0; pata.instanceMatrix.needsUpdate = true; this.abre = [...abre].sort().join(' ')
    for (const g of this.sect.values()) { if (g.van || g.count) g.instanceMatrix.needsUpdate = true; g.count = g.van; g.visible = g.van > 0; g.van = 0 }
    this.cintas = this.lista.filter((o) => o.tipo === 'cinta')
  }

  // ---------- Fichas ----------
  ficha(t, kg, desde) { return { t, kg, f: Math.floor(Math.random() * formasDe(t)), e: escala(t, kg), q: MINERALES[t].forma ? new T.Quaternion().setFromAxisAngle(EJE, Math.random() * 6.283) : new T.Quaternion().random(), o: desde ? new T.Vector3().copy(desde) : null, v: desde ? 0 : 1, s: 0, de: 0 } }
  tope(o) { return o.G ? this.mina.E.dep : o.tipo === 'almacen' ? this.D.almacen : o.tipo === 'montacargas' ? this.monta.cupo : o.tipo === 'empaquetadora' ? this.D.sale / 2 | 0 /* los paquetes ocupan más */ : esMaquina(o) ? this.D.sale : o.tipo === 'ventanilla' ? this.D.mostrador : OBRA[o.tipo].cupo }
  /** En el mostrador: de a diez, y lo demás encima */
  enFila(u, n) { const x = -0.44 + ((n % 10 / 2) | 0) * 0.2, z = n % 2 ? 0.12 : -0.05, h = ((n / 10) | 0) * 0.12; if (u.x === undefined) { u.x = x; u.z = z; u.h = h } u.h += (h - u.h) * 0.12; u.x += (x - u.x) * 0.12; u.z += (z - u.z) * 0.12 }
  /** Segundos por pieza de una máquina */
  tarda(tipo) { return MAQUINAS[tipo][this.nivel[tipo]].cada / this.D.apuro }
  /** ¿Quedó en el fondo falso de un almacén, donde no se ve? */
  tapada(o, u) { return o.tipo === 'almacen' && u.n >= ALMACENES[this.nivel.almacen].ve }
  /** Lo que espera su turno en una máquina */
  esperan(o) { let n = 0; for (const u of o.L) if (!u.fin) n++; return n }
  /** Lo que se cuenta al mirar una pieza: en las máquinas, lo terminado */
  hechos(o) { return o.G ? o.n : esMaquina(o) ? o.L.length - this.esperan(o) : o.L.length }
  /** ¿Sirve este mineral para esta pieza? */
  acepta(o, t) { return o.tipo === 'ventanilla' ? !esPaquete(t) : o.tipo === 'entrega' ? esPaquete(t) : !esMaquina(o) || !!this.trabaja(o, t) }
  /** En qué convierte una máquina ese mineral. La empaquetadora puede tener elegidos los suyos (`solo`): lo demás lo deja pasar. */
  trabaja(o, t) { return o.solo && !o.solo.includes(t) ? undefined : RECETAS[o.tipo][t] }
  /** ¿Entra una ficha que llega por una cinta? Las máquinas dejan pasar lo que no trabajan; los lugares de venta, no. */
  entra(o, u) { return this.cabe(o) && (esMaquina(o) || this.acepta(o, u.t)) }
  /** El primer lugar libre */
  puesto(o) { const m = esMaquina(o), L = o.L, k = L.length; if (OCUPADO.length <= k) OCUPADO = new Uint8Array(k * 2); else OCUPADO.fill(0, 0, k + 1); for (const q of L) if (q.n <= k && !(m && !q.fin)) OCUPADO[q.n] = 1; let n = 0; while (OCUPADO[n]) n++; return n }
  /** ¿Hay lugar para uno más? El elevador de carga solo recibe a mano, y abajo. */
  cabe(o, mano = false) { if (o.G) return o.n < this.tope(o); if (o.tipo === 'grua') return false; if (o.tipo === 'montacargas') return mano && o.est === ABAJO && !o.manda && o.L.length < this.monta.cupo; if (esMaquina(o)) return this.esperan(o) < ENTRA; return o.tipo === 'cinta' ? !o.L.length || o.L.at(-1).s >= this.gap : o.L.length < this.tope(o) }
  /** Mete una ficha. de: rumbo con el que llega a una cinta. */
  meter(o, u, de = o.r, mano = false) { if (!this.cabe(o, mano)) return false; if (o.G) return this.mina.meter(o, u); u.fin = false; u.nm = -1; if (o.tipo === 'cinta') { anota(o, this.n); u.s = u.d = 0; u.de = de; u.mov = true } if (o.tipo === 'almacen' || o.tipo === 'montacargas' || o.tipo === 'entrega') u.n = this.puesto(o); if (esMaquina(o)) u.k = this.esperan(o); if (o.tipo === 'ventanilla') { u.x = undefined; u.lav = !mano && !!u.cin } u.cin = o.tipo === 'cinta'; o.L.push(u); this.alEntrar?.(o, u); return true }
  /** Lo próximo que se puede sacar: de un cajón, lo de más arriba; de una máquina, lo terminado. O null. */
  proximo(o, mano = false, va = null) { if (o.G) return this.mina.proximo(o, mano, va); if (o.tipo === 'montacargas' && o.est !== ARRIBA && !(mano && o.est === ABAJO && !o.manda)) return null; const m = esMaquina(o); let a = null; for (const q of o.L) if ((!m || q.fin) && (!a || q.n > a.n) && (!va || va(q))) a = q; return a }
  sacar(o, mano, va) { if (o.G) return this.mina.sacar(o, mano, va); const u = this.proximo(o, mano, va); if (u) o.L.splice(o.L.indexOf(u), 1); return u }
  /** Dónde está una ficha adentro de su pieza */
  donde(o, u, out, mas = 0) {
    if (o.G) return this.mina.donde(o, u, out); const c = this.centro(o, out)
    if (o.tipo === 'cinta') {
      const d = DIR[o.r], g = DIR[u.de], s = Math.min(1, u.s + (u.mov ? mas : 0)), y = o.ya + (o.yb - o.ya) * s; if (u.de === o.r) return out.set(c.x + d[0] * (s - 0.5) * C, y + 0.3 + 0.085 * u.e, c.z + d[1] * (s - 0.5) * C)
      const f = s * Math.PI / 2, a = C / 2, p = Math.cos(f), q = Math.sin(f); return out.set(c.x + a * (-g[0] + d[0] - d[0] * p + g[0] * q), y + 0.3 + 0.085 * u.e, c.z + a * (-g[1] + d[1] - d[1] * p + g[1] * q))
    }
    if (esMaquina(o)) { const [x, y, z] = SITIO[o.tipo](u); return out.copy(W.set(x, y, z).applyQuaternion(Q.setFromAxisAngle(EJE, -o.r * Math.PI / 2)).add(c)) }
    if (o.tipo === 'entrega') { const n = u.n % 9; return out.copy(W.set((n % 3 - 1) * 0.42, 0.115 + ((u.n / 9) | 0) * 0.196, (((n / 3) | 0) - 1) * 0.42).applyQuaternion(Q.setFromAxisAngle(EJE, -o.r * Math.PI / 2)).add(c)) }
    if (o.tipo === 'montacargas') { const n = u.n, j = (k) => (hash3(n, k, o.i * 7 + o.k) - 0.5) * 0.05; return out.set(c.x + (-0.305 + (n % 4) * 0.203 + j(1)) * ESCALA, this.altura(o) + 0.16 + ((n / 16) | 0) * 0.13 + j(2), c.z + (-0.305 + (((n / 4) | 0) % 4) * 0.203 + j(3)) * ESCALA) }
    if (o.tipo === 'almacen') { const ve = ALMACENES[this.nivel.almacen].ve, n = u.n < ve ? u.n : ve - 16 + u.n % 16 /* del fondo falso sale por arriba */, j = (k) => (hash3(n, k, o.i * 7 + o.k) - 0.5) * 0.05; return out.set(c.x - 0.305 + (n % 4) * 0.203 + j(1), o.alt + 0.15 + ((n / 16) | 0) * 0.137 + j(2), c.z - 0.305 + (((n / 4) | 0) % 4) * 0.203 + j(3)) }
    return out.copy(W.set(u.x, 0.875 + 0.08 * u.e + (u.h || 0), u.z).applyQuaternion(Q.setFromAxisAngle(EJE, -o.r * Math.PI / 2)).add(c))
  }

  altoDe(o) { return ALTO[o.tipo] - (o.tipo === 'almacen' ? 0.74 : 0) }
  altura(o) { return o.y + (o.est === SUBE || o.est === BAJA ? o.rumbo || 0 : 0) * (o.vel || 0) * PASO * this.alfa }

  // Lo que pregunta un ramal (ver `ramales.js`)
  hueco(n) { return this.cabe(n) ? 'si' : n.tipo === 'cinta' && n.L.at(-1).mov ? 'espera' : 'no' }
  derecho(o, u) { return o.va && (!u || esMaquina(o.va) || this.acepta(o.va, u.t)) ? this.hueco(o.va) : 'no' }
  sigue(o) { return o.va?.tipo === 'cinta' && !!o.va.L.at(-1)?.mov }
  sirve(x, u) { return !x.n || this.acepta(x.n, u.t) }
  porLado(o, u, x) { u.o = this.donde(o, u, new T.Vector3()); u.v = 0; this.meter(x.n, u, x.de) }

  // ---------- Marcha ----------
  /** Un paso de 1/60. alVender(ficha, ventanilla) */
  paso(alVender) {
    this.n++; this.fase = (this.fase + this.pasa) % 1; const L = this.cintas, PASA = this.pasa, N = L.length, al = this.n % 2
    for (let i = 0; i < N; i++) {
      const o = L[al ? i : N - 1 - i], F = o.L
      if (o.bif) pasoRamal(o, this)
      const va = !o.bif && F.length && o.filtro && aparta(o, F[0].t, LADO_Q) // se aparta por el costado
      if (!o.bif) for (let j = 0; j < F.length; j++) { const u = F[j], m = j ? F[j - 1].s - this.gap : va ? Math.max(0.5, u.s) : 1, s = Math.min(u.s + PASA, m); u.mov = s > u.s + 1e-6; if (s > u.s) u.s = s }
      const u = F[0]; if (va) { const q = u.s >= 0.5 && o.lados.find((q) => porAca(o, q[1], u.t) && this.cabe(q[0]) && this.acepta(q[0], u.t)); if (q) { u.o = this.donde(o, u, new T.Vector3()); u.v = 0; F.shift(); this.meter(q[0], u, q[1]) } continue }
      if (u && u.s >= 1 && o.va && this.entra(o.va, u)) { F.shift(); if (o.va.tipo !== 'cinta') { u.o = this.punta(o); u.v = 0 } this.meter(o.va, u, o.r) }
    }
    for (const o of this.lista) {
      // Una cinta con filtro que nace acá se lleva solo lo que deja pasar. Si no había nada, no vuelve a buscar hasta que entre o salga algo.
      const hay = o.G ? o.n : o.L.length; if (o.salidas.length && hay) for (let i = 0; i < o.salidas.length; i++) { const c = o.salidas[(o.turno + i) % o.salidas.length], ult = o.G || o.L.at(-1); if (!this.cabe(c) || (c.filtro && c.nadaU === ult && c.nadaN === hay && !esMaquina(o))) continue; const u = this.sacar(o, false, c.filtro && ((q) => c.filtro.includes(q.t))); if (!u) { if (o.tipo === 'montacargas' && o.est !== ARRIBA) break; c.nadaU = ult; c.nadaN = hay; continue } c.nadaU = null; o.saco = this.n; u.o = this.donde(o, u, new T.Vector3()); u.v = 0; this.meter(c, u); o.turno = (o.turno + i + 1) % o.salidas.length; break }
      if (o.tipo === 'montacargas') { const q = andar(o, this.n, this.monta); if (q) o.saco = this.n; if (q) this.alMontar?.(q, o) }
      if (esMaquina(o)) this.elaborar(o)
      if (o.tipo === 'entrega') { // de a un paquete, del que quedó más arriba: tarda más que un mineral suelto, pero son veinte
        o.t = Math.min(o.t + PASO, this.entregaCada); const u = o.t >= this.entregaCada && this.proximo(o); if (u && u.v >= 1) { o.t = 0; o.L.splice(o.L.indexOf(u), 1); this.salir(u, o); alVender(u, o) }
      }
      if (o.tipo === 'ventanilla') {
        o.t += PASO; o.L.forEach((u, n) => this.enFila(u, n))
        if (o.t >= VENTAS[this.nivel.venta].cada / this.D.vende && o.L.length && o.L[0].v >= 1) { o.t = 0; const u = o.L.shift(); this.salir(u, o); alVender(u, o) }
      }
    }
  }
  /** Segundos por paquete en la entrega */
  get entregaCada() { return VENTAS[this.nivel.venta].cada * 6 / this.D.vende }
  /** Lo vendido se va: de la ventanilla para atrás del mostrador, y de la entrega para arriba */
  salir(u, o, a = this.donde(o, u, new T.Vector3())) { u.a = a; if (o.tipo === 'entrega') u.b = a.clone().setY(a.y + 0.9); else { u.b = this.centro(o); const d = DIR[o.r]; u.b.x += d[0] * 0.2; u.b.z += d[1] * 0.2; u.b.y = o.alt + 1.05 } u.sale = 0; this.salen.push(u) }
  /** Una máquina trabaja de a una pieza. Lo que no sabe hacer pasa a la salida como vino, así una cinta con mezcla no se traba. */
  elaborar(o) {
    let k = 0, u = null; for (const q of o.L) if (!q.fin) { u ||= q; q.k = k++ } const lleno = o.L.length - k >= this.tope(o), sale = u && this.trabaja(o, u.t); if (o.solo && !lleno && this.n % 20 === 0) this.sobra(o); o.anda = !!(u && u.v >= 1 && !lleno && sale); if (!u || u.v < 1 || lleno) return
    o.t += PASO; const tarda = sale ? this.tarda(o.tipo) : 0.3; if (o.anda && this.n % 20 === 0) this.alTrabajar?.(o, o.t / tarda); if (o.t < tarda) return; o.t = 0; u.o = this.donde(o, u, new T.Vector3()); u.v = 0; if (sale && o.pila) return this.empacar(o, u, sale); u.n = this.puesto(o); u.fin = true
    if (sale) { u.t = sale; u.f = 0; u.q.setFromAxisAngle(EJE, -o.r * Math.PI / 2); this.alHacer?.(u, o) }
  }
  /** Un mineral más en la caja; con el último, sale el paquete */
  empacar(o, u, sale) {
    o.L.splice(o.L.indexOf(u), 1); const q = o.pila[u.t] ||= [0, 0]; q[0]++; q[1] += u.kg; if (q[0] < PAQUETE.n) return
    delete o.pila[u.t]; const p = this.ficha(sale, Math.round(q[1] * 10) / 10, u.o); p.q.setFromAxisAngle(EJE, -o.r * Math.PI / 2); p.fin = true; p.n = this.puesto(o); o.L.push(p); this.alHacer?.(p, o)
  }
  /** Lo que juntó de un mineral que ya no empaqueta sale a la bandeja, de a uno */
  sobra(o) { for (const t in o.pila) if (!o.solo.includes(+t)) { const q = o.pila[t], kg = Math.max(0.1, Math.round(q[1] / q[0] * 10) / 10), u = this.ficha(+t, kg); q[0]--; q[1] -= kg; if (q[0] < 1) delete o.pila[t]; u.fin = true; u.n = this.puesto(o); o.L.push(u); return } }
  /** Al desarmarla, lo que juntó y no llegó a paquete vuelve a ser mineral suelto */
  desempacar(o) { for (const [t, [n, kg]] of Object.entries(o.pila || {})) for (let i = 0; i < n; i++) o.L.push(this.ficha(+t, Math.max(0.1, Math.round(kg / n * 10) / 10))); if (o.pila) o.pila = {} }
  punta(o) { const d = DIR[o.r]; return this.centro(o).add(V.set(d[0] * C / 2, 0.385 + o.yb - o.alt, d[1] * C / 2)) }
  /** Lo que se tira sobre una pieza entra solo */
  recoger(carbon, enMano) {
    if (this.n % 5) return; const B = carbon.lista
    for (let i = B.length - 1; i >= 0; i--) { const p = B[i]; if (!p.cuerpo || enMano.includes(p)) continue; const q = p.pose.p; if (q.y < 0.2 && !esPaquete(p.tipo)) continue; const o = this.celdas.get(Math.floor(q.x / C) + ',' + Math.floor(q.z / C))?.find((o) => q.y - o.alt < ALTO[o.tipo] + 0.3 && q.y - o.alt > ALTO[o.tipo] - 0.1); if (!o || !this.cabe(o) || !this.acepta(o, p.tipo)) continue; const v = p.cuerpo.linvel(); if (Math.hypot(v.x, v.y, v.z) > 3) continue; const u = this.ficha(p.tipo, p.kg, q); u.f = p.forma; u.q.copy(p.pose.q); this.meter(o, u); carbon.quitar(p); this.alCaer?.(q) }
  }

  // ---------- Dibujo ----------
  /** ¿Se ve, o hace sombra que se vea, lo de este contenedor desde el piso en que se está? Se saca recién cuando pasó un rato tapado; cerca del borde del piso vuelven de a pocos, para no traerlos todos juntos al subir. */
  escondido(o, ojo, luz) {
    if (!ENTREPISO.huecos) return false; CJ.min.set(o.i * C, o.alt, o.k * C); CJ.max.set((o.i + 2) * C, o.alt + 2.6, (o.k + 2) * C); if (!tapado(CJ, ojo) || !tapado(CJ, luz)) { o.tap = 0; return false }
    if (Math.abs(ojo.y - ENTREPISO.y) < 0.95) { if (o.tap >= 60 && this.traer-- > 0) o.tap = 0; return o.tap >= 60 } if ((o.tap = (o.tap || 0) + 1) < 60) return false; if (o.tap === 60 && this.traer-- <= 0) o.tap = 59; return o.tap >= 60
  }
  /** Lo guardado en los almacenes no se mueve: queda fijo en la placa (ver quietos.js). Va antes que `dibujar`. ve: si el galpón se ve */
  /** ojo, luz: desde dónde se mira y dónde está la que hace sombra */
  guardados(ve, ojo, luz) { const F = this.quietos; F.mostrar(ve); if (!ve) return; this.traer = 4; for (const g of this.sect.values()) g.nada = !!(g.tapada && g.count && tapado(g.caja, luz)); // ni se ve ni da sombra: lo que llevan esas cintas tampoco
    const clave = this.nivel.almacen, hasta = ALMACENES[clave].ve, lugar = this.fijo ||= (o, u) => M.compose(this.donde(o, u, V), u.q, S.setScalar(u.e)); for (const o of this.lista) if (o.tipo === 'almacen') { if ((o.oculto = this.escondido(o, ojo, luz))) { if (o.qd) F.soltar(o) } else F.almacen(o, clave, hasta, lugar) } }
  /** pon(tipo, forma, matriz): agrega un mineral a los que dibuja Carbon. lejos: desde dónde se mira, si es en la mina y el galpón no se ve. */
  dibujar(a, dt, pon, lejos = null) {
    const mas = this.pasa * a; this.alfa = a; this.partes(dt); let nr = 0; const tope = MONTA.cajones[this.monta.cajon]
    for (const o of this.lista) { if (lejos && (o.tipo !== 'montacargas' || Math.abs(o.y - lejos.y) > 12)) { volar(o, dt / VUELO); continue } if (o.tipo === 'almacen' ? o.oculto : o.tipo === 'cinta' && o.dib?.nada) { volar(o, dt / VUELO); continue } if (o.G) { if (o.dib?.nada) { o.L.length = 0; continue } for (const q of this.mina.capaDe(o)) pon(q.t, q.f, q.m); if (o.n > 49 && nr < 400) { const h = this.mina.alturaDe(o) - 0.06; this.mod.relleno.setMatrixAt(nr++, M.compose(V.set(o.x, o.y + h / 2, o.z), Q.identity(), S.set(1, h, 1))) } if (o.L.some((u) => u.v >= 1)) o.L = o.L.filter((u) => u.v < 1) } const guarda = o.tipo === 'almacen', monta = o.tipo === 'montacargas'; if (guarda && !o.qv) continue; const alto = monta && this.altura(o); for (const u of o.L) {
      if (u.v >= 1 && guarda) continue
      if (u.v >= 1 && monta) { if (u.n >= tope) continue /* lo de la tolva de acopio va adentro */; if (u.nm !== u.n) { u.nm = u.n; (u.m ||= new T.Matrix4()).compose(this.donde(o, u, V), u.q, S.setScalar(u.e)); u.my = V.y - alto } u.m.elements[13] = u.my + alto; pon(u.t, u.f, u.m); continue } // adentro del cajón no se mueven: la cuenta se hace una vez
      u.nm = -1; this.donde(o, u, V, mas); if (u.v < 1) { u.v = Math.min(1, u.v + dt / VUELO); const k = facil(u.v), y = V.y; V.lerpVectors(u.o, V, k); V.y += Math.sin(u.v * Math.PI) * (0.12 + Math.abs(y - u.o.y) * 0.35) } pon(u.t, u.f, M.compose(V, u.q, S.setScalar(u.e)))
    } }
    { const r = this.mod.relleno; r.count = nr; r.visible = nr > 0; if (nr) r.instanceMatrix.needsUpdate = true }
    for (let i = this.salen.length - 1; i >= 0; i--) { const u = this.salen[i]; u.sale += dt / 0.4; if (u.sale >= 1) { this.salen.splice(i, 1); continue } if (lejos) continue; V.lerpVectors(u.a, u.b, facil(u.sale)); V.y += Math.sin(u.sale * Math.PI) * 0.1; pon(u.t, u.f, M.compose(V, u.q, S.setScalar(u.e * (1 - u.sale * u.sale * 0.8)))) }
    const m = this.mod.liston, fase = this.fase + mas + 1, corre = this.pasa * dt * 60, u = { e: 0, mov: false }; let n = 0; S.set(1, 1, 1)
    const A = m.instanceMatrix.array, van = m.instanceMatrix.count - LISTONES; if (!lejos) for (const o of this.cintas) { if (o.dib?.nada) continue; if (n > van) break; const cu = o.curva, f = (fase - atraso(o, corre, LISTONES)) * LISTONES % 1, ini = !o.entra.length, fin = o.va?.tipo !== 'cinta'
      if (cu === null) { // en las derechas solo cambia el lugar (en una lista común, que mezcla enteros y decimales, el navegador deja de acelerar toda la función)
        const d = DIR[o.r]; if (!o.lis) { Q.setFromAxisAngle(EJE, -o.r * Math.PI / 2); if (o.tilt) Q.multiply(GIRO.setFromAxisAngle(LADO, o.tilt)); o.lis = new Float32Array(16); M.compose(this.centro(o, V), Q, S).toArray(o.lis) }
        for (let j = 0; j < LISTONES; j++) { const s = (j + f) / LISTONES; if (s > 0.72 && o.bif?.[0] === 3) continue; const q = n++ * 16; for (let e = 0; e < 16; e++) A[q + e] = o.lis[e]; A[q + 12] += d[0] * (s - 0.5) * C; A[q + 13] = o.ya + (o.yb - o.ya) * s + 0.281 - hunde(s, ini, fin); A[q + 14] += d[1] * (s - 0.5) * C } continue
      }
      u.de = cu ?? o.r; for (let j = 0; j < LISTONES; j++) { u.s = (j + f) / LISTONES; this.donde(o, u, V); V.y -= 0.019 + hunde(u.s, ini, fin); let g = -o.r * Math.PI / 2; if (cu !== null) { const s = (o.r - cu + 4) % 4 === 1 ? 1 : -1; g = -cu * Math.PI / 2 - s * u.s * Math.PI / 2 } Q.setFromAxisAngle(EJE, g); if (o.tilt) Q.multiply(GIRO.setFromAxisAngle(LADO, o.tilt)); m.setMatrixAt(n++, M.compose(V, Q, W.set(1, 1, cu !== null && cu !== o.r ? 1.45 : 1))) } }
    m.count = n; m.visible = n > 0; if (n) { m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, n * 16); m.instanceMatrix.needsUpdate = true }
  }
  /** Lo que se mueve en las máquinas y en los elevadores de carga */
  partes(dt) {
    const m = this.mod, n = { brasa: 0, cabezal: 0, rueda: 0, pison: 0, sello: 0 }, pon = (k, o, y, z, giro = 0) => { Q.setFromAxisAngle(EJE, -o.r * Math.PI / 2); const c = this.centro(o, V); W.set(0, y, z).applyQuaternion(Q); if (giro) Q.multiply(GIRO.setFromAxisAngle(LADO, giro)); m[k].setMatrixAt(n[k]++, M.compose(c.add(W), Q, S.set(1, 1, 1))) }
    for (const o of this.lista) {
      if (o.tipo === 'horno' && o.anda) pon('brasa', o, 0, 0)
      if (o.tipo === 'compactador') { const p = o.anda ? (o.t / this.tarda('compactador')) * 2 % 1 : 0; o.baja = (o.baja || 0) + ((p > 0.3 && p < 0.75 ? 1 : 0) - (o.baja || 0)) * (1 - Math.exp(-dt * 11)); pon('pison', o, PISON.arriba + (PISON.abajo - PISON.arriba) * o.baja, PISON.z) }
      if (o.tipo === 'prensa') { const p = o.anda ? (o.t / this.tarda('prensa')) * 3 % 1 : 0; o.baja = (o.baja || 0) + ((p > 0.15 && p < 0.7 ? 1 : 0) - (o.baja || 0)) * (1 - Math.exp(-dt * 9)); pon('cabezal', o, 1.02 - 0.29 * o.baja, -0.14) }
      if (o.tipo === 'empaquetadora') { const p = o.anda ? o.t / this.tarda('empaquetadora') : 0; o.baja = (o.baja || 0) + ((p > 0.45 ? 1 : 0) - (o.baja || 0)) * (1 - Math.exp(-dt * 16)); pon('sello', o, SELLO.arriba + (SELLO.abajo - SELLO.arriba) * o.baja, SELLO.z) }
      if (o.tipo === 'pulidora') { o.vr = (o.vr || 0) + ((o.anda ? 11 : 0) - (o.vr || 0)) * (1 - Math.exp(-dt * 2)); o.gr = ((o.gr || 0) + o.vr * dt) % 6.283; pon('rueda', o, 0.78, -0.2, o.gr + 0.001) }
      if (o.tipo === 'montacargas') { const y = this.altura(o); o.cajon.position.y = y + 0.02; o.polea.rotation.x = y / 0.08; const t = o.techo + 2.1, h = Math.max(0.05, t - (y + 0.72)); o.soga.scale.y = h; o.soga.position.y = t - h / 2 }
    }
    for (const k in n) { m[k].count = n[k]; m[k].visible = n[k] > 0; m[k].instanceMatrix.needsUpdate = n[k] > 0 }
  }
  /** Pone de una vez un tramo de cinta ya revisado (`revisarGalpon` en `trazado.js`). Devuelve la última. */
  ponerTramo(tipo, L, r, precio) { let a = null; L.forEach((q, n) => { const d = n ? q.d : L[1]?.d ?? r, p = q.en || this.poner(tipo, q.i, q.k, d, precio, [], q.y ? { alt: q.y } : undefined); if (a && !(L[n - 1].ya && q.ya && p.r === (d + 2) % 4 && p.va === a)) { const b = L[n - 1].ya && abre(a, d); if (b) { a.bif = b; this.unir() } else if (!a.bif) this.girar(a, d) } /* recorrer una cinta a contramano no la da vuelta */; a = p }); return a }
  /** Muestra un tramo antes de construirlo (null: nada) */
  verTramo(tipo, R, r) { if (R) this.previo ||= new Fantasma(this.escena, { recta: this.mod.recta.geometry, izq: this.mod.izq.geometry, der: this.mod.der.geometry }, C, { flecha: this.flecha.geometry, dy: 0.32, ancho: 0.4 }); this.previo?.ver(R, r) }
  /** Muestra dónde quedaría una pieza. null: nada */
  previa(tipo, i, k, r, bien, y = 0, bif = null) {
    this.fan.visible = !!tipo; if (!tipo) return; const [w, h] = medidas(tipo, r); this.fan.position.set((i + w / 2) * C, y + 0.004, (k + h / 2) * C); this.fan.rotation.y = -r * Math.PI / 2; for (const t in this.fanM) this.fanM[t].visible = t === tipo
    if (tipo === 'cinta') this.fanM.cinta.geometry = this.mod[bif ? 'ramal' + bif[0] : 'recta'].geometry; verFlechas(this.salen3, bif, C, 0.34)
    this.matFan.color.set(bien ? '#8fd07a' : '#e0604a'); this.flecha.visible = (tipo === 'cinta' && !bif) || tipo in MAQUINAS || tipo === 'grua'; this.flecha.position.y = tipo === 'cinta' ? 0.34 : ALTO[tipo] + 0.1; this.flecha.rotation.y = tipo === 'cinta' || tipo === 'grua' ? 0 : Math.PI
  }

  // ---------- Guardado ----------
  datos() { return this.lista.map((o) => this.dato(o)) }
  dato(o) { const d = (n) => Math.round(n * 1000) / 1000; return [o.tipo, o.i, o.k, o.r, o.pagado, (o.G ? [] : o.L).map((u) => (o.tipo === 'cinta' ? [u.t, u.kg, d(u.s), u.de] : u.fin ? [u.t, u.kg, 1] : [u.t, u.kg])), o.tipo === 'montacargas' ? { piso: o.piso, hechos: o.hechos, est: o.est, y: d(o.y), manda: o.manda, sale: o.sale, junta: d(o.junta || 0) || undefined, sube: o.sube || undefined } : o.tipo === 'grua' ? { ...datoBrazo(o), alt: o.alt || undefined } : esMaquina(o) ? { t: d(o.t), alt: o.alt || undefined, pila: o.pila && { ...o.pila }, solo: o.solo || undefined } : o.G ? { G: structuredClone(o.G), nom: o.nom || undefined, alt: o.alt || undefined } : o.filtro || o.alt || o.bif || o.nom ? { filtro: o.filtro || undefined, por: o.por || undefined, bif: o.bif || undefined, alt: o.alt || undefined, nom: o.nom || undefined } : undefined] }
  cargar(D) { for (const [t, i, k, r, p, L, mas] of D) if (OBRA[t]) this.poner(t, i, k, r, p, L, mas) }
}
/** e: las mejoras de la partida */
export const valorDe = (u, e) => { const m = MINERALES[u.t], { forma } = m.de ? MINERALES[m.de] : m; return u.kg * m.precio * trato(e) * (u.lav ? lavado(e) : 1) * (forma ? terminado(e) : 1) * (forma === 'joya' ? joyeria(e) : 1) }
