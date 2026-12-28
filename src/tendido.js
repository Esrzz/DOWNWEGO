// Lo que se arma adentro de la mina: rieles con vagonetas, cintas, taladros y focos con cable.
// Va en una cuadrícula de 0,8 m; cada pieza guarda su altura, así los caminos suben y bajan con el terreno.
// Los minerales de adentro son fichas, como en el galpón (`obra.js`), y los dibuja Carbon.
import * as T from 'three'
import { R, GR, PASO } from './fisica.js'
import { TRAMO as C, MINA, VAGONETAS, CINTAS_MINA, esTaladro, taladroDe, tolvaDe, NIVELES, modeloDe, ESCOMBRO, TIERRA, apretado, FOCOS, CABLE, toca, velVagon, guarda } from './datos.js'
import { altoAlmacen } from './maquinas.js'
import { MAT } from './modelos.js'
import { Carpintero } from './galpon.js'
import { hash3, lim } from './ruido.js'
import { andamio } from './andamio.js'
import { Menas, porMinuto } from './menas.js'
import { kgDe, formasDe } from './carbon.js'
import { volar, monton } from './quietos.js'
import { esMineral, ALTO_TUNEL } from './terreno.js'
import { Fantasma } from './trazado.js'
import { esPiedra } from './zonas.js'
import { hecho } from './modelos.js'
import { nuevoBrazo, datoBrazo } from './brazos.js'
import { placa, atraso, hunde } from './banda.js'
import { ramalDe, salidasDe, abre, pasoRamal, porAca, aparta, porDe, anota } from './ramales.js'
import { flechas, verFlechas } from './obra.js'
import { modeloVagoneta, modeloRamal, ponerRamal, tramoRiel, tramoCinta, cuerpoTaladro, cuerpoAuto, palanca, modeloBroca, modeloFoco, modeloCaja } from './modelos-mina.js'
export const DIR = [[0, -1], [1, 0], [0, 1], [-1, 0]]
/** Cuánto puede subir o bajar un riel respecto del anterior (m) */
export const SUBE = 0.28
const BAJA = new T.Quaternion(), LADO = new T.Vector3(1, 0, 0), M2 = C / 2, LISTONES = 6, VUELO = 0.4, HONDO = 9, TACO = 0.08, SECTOR = 8, LUCES = 6, VER = 17 /* con todo su mineral */, VER_CINTA = 30, VER_MAQ = 48 /* taladros y vagonetas, hasta donde la niebla deja ver; son pocos */, ENCIMA = 24 /* minerales que se ven de lejos: los de arriba */, ALTO_C = 1.25 /* containers */, FILAS = 7, SEP = 0.96 /* de vagoneta a vagoneta, yendo pegadas */, FRENO = 6, ROJO = '#e0604a', LUZ = '#ffd37a'
const V = new T.Vector3(), W = new T.Vector3(), U = new T.Vector3(), Q = new T.Quaternion(), S = new T.Vector3(1, 1, 1), M = new T.Matrix4(), EJE = new T.Vector3(0, 1, 0), FRENTE = new T.Vector3(0, 0, -1), GIRO = new T.Quaternion()
/** A cuántas celdas se corre como mínimo el taladro secuencial (su túnel mide más que una: así no queda pared entre uno y otro), y el pedazo más chico de un mineral (kg) */
const PASOS_T = 1, LEJOS_T = 60 /* celdas que mira, como mucho */, minimo = (t) => (t > 4 && t !== 22 ? 0.8 : 2)
const op = (d) => (d + 2) % 4, facil = (t) => t * t * (3 - 2 * t)
/** Lo que ya está en la placa no hace falta también en la memoria: con vías largas eran cientos de MB */
const SOLTAR = function () { this.array = null }
/** Una curva que entra por el lado a y sale hacia -z, para mostrarla antes de ponerla */
const curva = (tramo, a) => { const c = new Carpintero(3), A = DIR[a]; tramo(c, Array.from({ length: 6 }, (_, i) => { const f = i / 5 * Math.PI / 2, u = 1 - Math.cos(f), w = 1 - Math.sin(f); return new T.Vector3(M2 * A[0] * w, 0, M2 * (A[1] * w - u)) })); return c.malla().geometry }

/** Las celdas que ocupa una pieza. El container ocupa cuatro: i, k es la de la esquina. */
const celdasDe = (tipo, i, k) => (tipo === 'contenedor' ? [[i, k], [i + 1, k], [i, k + 1], [i + 1, k + 1]] : [[i, k]])
/** Largo del camino por adentro de un riel */
const largoDe = (a, b) => (b === op(a) ? C : M2 * Math.PI / 2)
/** De lo que pasa todo junto, cuántos se ven volar: los demás ya aparecen en su lugar. METE: lo que un taladro pasa por vez a un container o a un elevador de carga. */
const CHICO = 0.8 /* tamaño de un almacén en la mina: entra en una celda */, VUELAN = 40, METE = 5, SALTO = 1.02 /* cuánto sube un taladro para pasar por encima de otro */
const A_LA_VISTA = 54 // minerales que se ven en la tolva de un taladro
export class Tendido {
  constructor(f, escena, terreno, obra) {
    Object.assign(this, { f, escena, t: terreno, obra }); obra.mina = this /* los containers del galpón llevan la cuenta igual que los de acá */; this.menas = new Menas(f, escena, terreno); this.lista = []; this.celdas = new Map(); this.porCol = new Map(); this.vagones = []; this.focos = []; this.cajas = []; this.bases = new Map(); this.flojos = new Set(); this.sectores = new Map(); this.sucios = new Set(); this.fijos = new T.Group(); this.fijos.matrixAutoUpdate = false; escena.add(this.fijos); this.vezF = 0; this.n = 0; this.ultCorte = -9; this.fase = 0; this.hay = false; this.D = taladroDe({}); this.luces = Array.from({ length: LUCES }, () => { const l = new T.PointLight('#ffdfae', 0, 10, 1.5); l.foco = null; l.k = 0; escena.add(l); return l }); /* siempre todas: ver material.js */ this.nivel = { vagonetas: 1, cintamina: 1, taladro: 1, luzmina: 1, contenedor: 1 }; this.ojo = new T.Vector3()
    const inst = (g, max, mat = MAT) => { const m = new T.InstancedMesh(g, mat, max); m.count = 0; m.visible = false; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; escena.add(m); return m }, geo = (c) => c.malla().geometry
    this.mod = { contenedor: inst(geo(hecho('contenedor-1')), 120), almacenmina: inst(geo(hecho('almacen-1')), 120), relleno: inst(new Carpintero(7).tabla(0, 0, 0, 1.42, 1, 1.42, '#2a2420', { torcido: 0, info: [0.95, 0, 0] }).malla().geometry, 240), vagoneta: inst(geo(modeloVagoneta()), 160), broca: inst(geo(modeloBroca()), 80), varilla: inst(new Carpintero(5).tabla(0, 0, -0.5, 0.07, 0.07, 1, '#7d8086', { info: [0.35, 0.8, 0], torcido: 0 }).malla().geometry, 180), foco: inst(geo(modeloFoco()), 1500), caja: inst(geo(modeloCaja()), 20), corrido: inst(geo(hecho('taladro-1')), 12) /* los que se están corriendo al costado */, liston: inst(placa(0.43, C / LISTONES), 2400) }
    this.vidrio = new T.InstancedMesh(new T.IcosahedronGeometry(0.052, 1), new T.MeshBasicMaterial({ color: '#fff', fog: false }), 1500); this.vidrio.count = 0; this.vidrio.frustumCulled = false; escena.add(this.vidrio)
    this.cable = new T.Mesh(new T.BufferGeometry(), new T.MeshStandardMaterial({ color: '#15110f', roughness: 0.7 })); this.cable.frustumCulled = false; escena.add(this.cable)
    // Vista previa
    this.matFan = new T.MeshBasicMaterial({ color: '#8fd07a', transparent: true, opacity: 0.45, depthWrite: false, fog: false }); this.fan = new T.Group(); this.fanM = {}; const p0 = { x: 0, z: 0, y: 0, r: 0 }
    const de = { riel: (() => { const c = new Carpintero(3); tramoRiel(c, [V.clone().set(0, 0, M2), new T.Vector3(), new T.Vector3(0, 0, -M2)]); return geo(c) })(), cintamina: (() => { const c = new Carpintero(3); tramoCinta(c, [new T.Vector3(0, 0, M2), new T.Vector3(), new T.Vector3(0, 0, -M2)]); return geo(c) })(), vagoneta: this.mod.vagoneta.geometry, taladro: (() => { const c = new Carpintero(3); cuerpoTaladro(c, p0, 0, 0); return geo(c) })(), automatico: (() => { const c = new Carpintero(3); cuerpoAuto(c, p0, 0, 0); return geo(c) })(), foco: this.mod.foco.geometry, contenedor: this.mod.contenedor.geometry, almacenmina: this.mod.almacenmina.geometry }
    for (const t in de) this.fan.add(this.fanM[t] = new T.Mesh(de[t], this.matFan)); this.fanCable = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({ color: '#ffd37a', fog: false, transparent: true, opacity: 0.8 })); this.fanCable.frustumCulled = false; this.poste = new T.Mesh(new T.BoxGeometry(0.72, 1, 0.12).translate(0, -0.5, 0), this.matFan); this.fan.add(this.poste); this.fan.visible = this.fanCable.visible = false; escena.add(this.fan, this.fanCable)
    this.flecha = new T.Mesh(obra.flecha.geometry, obra.flecha.material); this.flecha.renderOrder = 6; this.flecha.scale.setScalar(1.5); this.flecha.visible = false; escena.add(this.flecha); this.salen3 = flechas(obra.flecha.geometry); this.fan.add(this.salen3); this.ramales = [this.fanM.cintamina.geometry, ...[1, 2, 3, 4].map((f) => geo(modeloRamal('cinta-mina', f)))]
    this.sentidos = new T.InstancedMesh(obra.flecha.geometry, new T.MeshBasicMaterial({ color: '#8fe0ff', transparent: true, opacity: 0.9, depthTest: false, fog: false }), 120); this.sentidos.count = 0; this.sentidos.visible = this.sentidos.frustumCulled = false; this.sentidos.renderOrder = 6; escena.add(this.sentidos)
    this.previos = { riel: () => new Fantasma(escena, { recta: this.fanM.riel.geometry, izq: curva(tramoRiel, 3), der: curva(tramoRiel, 1) }, C), cintamina: () => new Fantasma(escena, { recta: this.fanM.cintamina.geometry, izq: curva(tramoCinta, 3), der: curva(tramoCinta, 1) }, C, { flecha: obra.flecha.geometry, dy: 0.34 }) }; this.hechos = {}
    // Con un foco en la mano: aros en las cajas del elevador y en los focos de donde puede salir el cable. Se ven a través de la tierra.
    this.aros = new T.InstancedMesh(new T.RingGeometry(0.2, 0.25, 28), new T.MeshBasicMaterial({ transparent: true, opacity: 0.9, depthTest: false, fog: false, side: T.DoubleSide }), 40); this.aros.count = 0; this.aros.visible = this.aros.frustumCulled = false; this.aros.renderOrder = 7; escena.add(this.aros)
    this.fanCorte = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({ color: ROJO, fog: false, transparent: true, opacity: 0.9, depthTest: false })); this.fanCorte.visible = this.fanCorte.frustumCulled = false; this.fanCorte.renderOrder = 6; escena.add(this.fanCorte)
    // El túnel que va a cavar un taladro: se ve a través de la pared
    const caja = new T.BoxGeometry(1.24, ALTO_TUNEL, 1).translate(0, ALTO_TUNEL / 2, -0.5); this.tunel = new T.Group(); this.tunel.add(new T.Mesh(caja, new T.MeshBasicMaterial({ color: '#8fd07a', transparent: true, opacity: 0.1, depthTest: false, depthWrite: false, fog: false, side: T.DoubleSide })), new T.LineSegments(new T.EdgesGeometry(caja), new T.LineBasicMaterial({ color: '#c9f5b4', transparent: true, opacity: 0.85, depthTest: false, fog: false }))); this.tunel.visible = false; for (const m of this.tunel.children) m.renderOrder = 5; escena.add(this.tunel)
    terreno.base = (x, z) => { const L = this.celdas.get(Math.floor(x / C) + ',' + Math.floor(z / C)); return L && L.some((p) => p.tipo !== 'riel') ? L.filter((p) => p.tipo !== 'riel') : undefined } // debajo de un riel se puede cavar: lo sostiene un andamio
    terreno.ocupa = (x, y, z) => { const L = this.celdas.get(Math.floor(x / C) + ',' + Math.floor(z / C)); return !!L && L.some((p) => y > p.y - 0.03 && y < p.y + 1.05) }
  }
  mejorar(e) {
    const n = this.nivel; for (const k in n) n[k] = Math.max(1, e[k] || 0); this.D = taladroDe(e); this.E = tolvaDe(e); this.vel = velVagon(e); this.gap = 0.25 / apretado(e); this.pasa = CINTAS_MINA[n.cintamina].rapidez / C * PASO
    for (const [t, k, nodo] of [['contenedor', 'contenedor', 'contenedor'], ['vagoneta', 'vagoneta-mina', 'vagonetas']]) { const v = modeloDe(n[nodo], NIVELES[nodo]); if ((this.de ||= {})[t] === v) continue; this.de[t] = v; this.fanM[t].geometry = this.mod[t].geometry = hecho(k + (t === 'vagoneta' && v === 1 ? '' : '-' + v)).malla().geometry }
    const va = modeloDe(Math.max(1, e.almacen || 0), NIVELES.almacen); if (this.de.almacenmina !== va) { this.de.almacenmina = va; this.altoA = altoAlmacen(va) * CHICO; const m = this.mod.almacenmina; m.geometry.dispose(); this.fanM.almacenmina.geometry = m.geometry = hecho('almacen-' + va).malla().geometry.clone().scale(CHICO, CHICO, CHICO); for (const p of this.lista) if (p.tipo === 'almacenmina') { for (const c of p.cols) { this.porCol.delete(c.handle); this.f.mundo.removeCollider(c, true) } p.cols = []; this.chocar(p) } }
    const nt = Math.min(5, n.taladro); if (this.nt !== nt) { this.nt = nt; this.mod.corrido.geometry = hecho('taladro-' + nt).malla().geometry }
    const hay = !!e.luzmina; if (this.hay !== hay) { this.hay = hay; this.recablear() }
    for (const l of this.luces) l.distance = FOCOS[n.luzmina].largo
  }

  // ---------- Lugar ----------
  en(i, k, y, m = 1.1) { return this.celdas.get(i + ',' + k)?.find((p) => Math.abs(p.y - y) < m) || null }
  /** Lo que estorba para poner algo a esa altura: un container es más alto que lo demás */
  estorba(i, k, y, caja) { return this.celdas.get(i + ',' + k)?.find((p) => Math.abs(p.y - y) < (caja || p.G ? 1.55 : 1.1)) || null }
  vecino(p, d, m = 0.5) { const L = this.celdas.get((p.al ||= DIR.map(([a, b]) => p.i + a + ',' + (p.k + b)))[d]); if (L) for (const q of L) if (Math.abs(q.y - p.y) < m) return q; return null } // al: las cuatro celdas de al lado, para no armar los nombres cada vez
  /** Altura del piso en una columna, cerca de y */
  piso(x, z, y) { for (const h of [0.9, 0.45, 0.15]) if (this.t.valor(x, y + h, z) > 0.02) { const r = this.t.rayo({ x, y: y + h, z }, { x: 0, y: -1, z: 0 }, h + 1.6); if (r) return r.p.y } return null }
  /** Altura del piso debajo de un punto de una vía, por hondo que esté */
  suelo(x, z, y) { const r = this.t.rayo({ x, y: y + 0.12, z }, { x: 0, y: -1, z: 0 }, HONDO); return r ? Math.min(y, r.p.y) : y - HONDO }
  /** Mide el piso debajo de un riel y le pone, cambia o saca el andamio */
  apoyar(p) {
    const [a, b] = this.lados(p), A = DIR[a], B = DIR[b], l = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, nx = -(B[1] - A[1]) / l * 0.3, nz = (B[0] - A[0]) / l * 0.3, pies = [this.suelo(p.x, p.z, p.y), this.suelo(p.x + nx, p.z + nz, p.y), this.suelo(p.x - nx, p.z - nz, p.y)], alto = p.y - Math.min(...pies), patas = !this.celdas.get(p.i + ',' + p.k)?.some((q) => q !== p && q.y < p.y - 0.5 && q.y > p.y - alto - 0.3)
    const ya = this.borde(p, a), yb = this.borde(p, b), clave = alto < TACO ? '' : [...pies, +patas, p.y, ya, yb, a, b, p.ag || 0, ...p.con.keys()].map((v) => v.toFixed(2)).join(); if (clave !== p.clave) { if (clave || p.clave) this.flojos.add(this.sectorBase(p)); p.clave = clave } p.pies = pies; p.alto = alto < TACO ? 0 : alto; p.patas = patas
    const piso = alto < 0.15 ? '' : [ya, yb, a, b].map((v) => v.toFixed(3)).join(); if (piso === (p.tabla || '')) return; const nuevo = !p.tabla; p.tabla = piso; for (const q of p.cols) { this.porCol.delete(q.handle); this.f.mundo.removeCollider(q, true) } p.cols = []; if (!piso) return
    const recta = b === op(a), g = recta ? Math.atan((yb - ya) / C) : 0; Q.setFromAxisAngle(V.set(B[1], 0, -B[0]), recta ? -g : 0); const q = this.f.mundo.createCollider(R.ColliderDesc.cuboid(A[0] ? 0.4 / Math.cos(g) : 0.4, 0.05, A[1] ? 0.4 / Math.cos(g) : 0.4).setTranslation(p.x, (ya + yb) / 4 + p.y / 2 - 0.05, p.z).setRotation(Q).setFriction(0.8).setCollisionGroups(GR.fijo)); p.cols.push(q); this.porCol.set(q.handle, p); if (nuevo) this.alAndamio?.(p)
  }
  /** Donde cambió el terreno, revisa qué sostiene a cada riel */
  reapoyar() {
    for (const q of this.t.cambiado()) {
      const va = (p) => { if (p.tipo === 'riel' && p.x > q[0] - 0.6 && p.x < q[1] + 0.6 && p.z > q[4] - 0.6 && p.z < q[5] + 0.6 && p.y > q[2] - 0.6 && p.y < q[3] + HONDO + 0.6) this.apoyar(p) }, i0 = Math.floor((q[0] - 0.6) / C), i1 = Math.floor((q[1] + 0.6) / C), k0 = Math.floor((q[4] - 0.6) / C), k1 = Math.floor((q[5] + 0.6) / C)
      if ((i1 - i0 + 1) * (k1 - k0 + 1) > this.lista.length) this.lista.forEach(va); else for (let i = i0; i <= i1; i++) for (let k = k0; k <= k1; k++) this.celdas.get(i + ',' + k)?.forEach(va)
    }
  }
  /** El elevador de carga que toma lo que se le entrega desde un punto, o null */
  monta(x, z, y, m) { return this.obra.cargas.find((o) => this.obra.pisoEn(o, y, 1) >= 0 && Math.abs((o.i + 1) * 0.5 - x) < m && Math.abs((o.k + 1) * 0.5 - z) < m) || null }
  /** Dónde y a qué altura iría una pieza: { i, k, x, y, z, no }. no: por qué no se puede. antes: la pieza que se viene trazando. */
  lugar(tipo, i, k, y0, antes, ent) {
    if (tipo === 'riel') return this.lugarVia(i, k, y0, antes, ent); if (tipo === 'contenedor') return this.lugarContenedor(i, k, y0, ent); if (tipo === 'almacenmina') return this.lugar('caja', i, k, y0, null, ent); if (tipo === 'automatico') return this.lugarMena(i, k, y0, ent); const { elev, jug, carros = [], nivel = -99 } = ent
    const x = (i + 0.5) * C, z = (k + 0.5) * C, h = this.piso(x, z, y0); if (h === null) return { i, k, x, y: y0, z, no: 'Ahí no hay piso' }
    const L4 = DIR.map((_, d) => this.en(i + DIR[d][0], k + DIR[d][1], h, 0.5)).filter((q) => q && q !== this.salvo), u = antes || L4.find((q) => q.tipo === tipo), t = u ? null : tipo === 'taladro' ? L4[0] : L4.find((q) => esTaladro(q.tipo)), nv = (tipo === 'taladro' || tipo === 'caja') && this.t.nivel(x, z, h), y = nv && Math.abs(h - nv.y) < 0.3 ? nv.y : u ? (Math.abs(h - u.y) < 0.12 ? u.y : u.y + lim(h - u.y, -SUBE, SUBE)) : t && Math.abs(h - t.y) < 0.3 ? t.y : tipo === 'taladro' && Math.abs(h - nivel) < 0.3 ? nivel : h, // un taladro va al nivel de la mina; en las partidas viejas sigue la altura de lo que tiene al lado o, si no, la de los pies: así el túnel queda a nivel
       q = { i, k, x, y, z, no: '' }, P = elev.P, p = jug.pose.p, L = Math.hypot(p.x - x, p.z - z)
    const hay = this.estorba(i, k, y, tipo === 'caja'); if (hay && hay !== this.salvo) q.no = 'Ya hay algo ahí'; else if (y > -1) q.no = 'Esto se arma adentro de la mina'
    else if (x > P.x0 - 0.45 && x < P.x1 + 0.45 && z > P.z0 - 0.95 && z < P.z1 + 0.5) q.no = 'Taparía el elevador'
    else if (this.obra.cargas.some((o) => y > o.fondo - 0.6 && Math.abs((o.i + 1) * 0.5 - x) < 0.92 && Math.abs((o.k + 1) * 0.5 - z) < 0.92)) q.no = 'Está el elevador de carga'
    else if (Math.abs(h - y) > 0.6) q.no = 'Hay mucho desnivel: emparejá antes el piso'
    else if (this.t.valor(x, y + 0.6, z) < 0.02) q.no = 'Falta lugar: cavá un poco más'
    else if (this.t.trabaAsiento(x, y, z)) q.no = 'Asoma una veta o roca: sacala antes'
    else if (Math.abs(p.y - 0.78 - y) < 1.2 && L < (tipo === 'taladro' || tipo === 'caja' ? 0.62 : 0.3) && !(ent.montar && this.t.valor(p.x, y + 2, p.z) > 0.02)) q.no = 'Estás parado ahí'
    else if (tipo !== 'riel' && ent.gente?.some((j) => j !== jug && Math.abs(j.pose.p.y - 0.78 - y) < 1.2 && Math.hypot(j.pose.p.x - x, j.pose.p.z - z) < (tipo === 'taladro' || tipo === 'caja' ? 0.62 : 0.3))) q.no = 'Hay alguien parado ahí'
    else if (tipo !== 'riel' && carros.some((c) => Math.abs(c.pose.p.y - y) < 1 && c.distancia(x, y + 0.2, z) < 0.3)) q.no = 'Está el carro'
    return q
  }

  /** El container va en cuatro celdas a la misma altura */
  lugarContenedor(i, k, y0, ent) {
    const L = celdasDe('contenedor', i, k).map(([a, b]) => this.lugar('caja', a, b, y0, null, ent)), y = Math.max(...L.map((q) => q.y)), mal = L.find((q) => q.no), q = { i, k, x: (i + 1) * C, y, z: (k + 1) * C, no: mal?.no || '' }
    if (!q.no && L.some((u) => y - u.y > 0.3)) q.no = 'Hay mucho desnivel: emparejá antes el piso'; if (!q.no && L.some((u) => this.t.valor(u.x, y + 1.2, u.z) < 0.02)) q.no = 'Falta lugar: el techo está muy bajo'; return q
  }
  /** El automático va en un solo lugar: enfrente de la mena más cercana a donde se apunta, y mirándola */
  lugarMena(i, k, y0, ent) {
    const x = (i + 0.5) * C, z = (k + 0.5) * C, m = this.menas.cerca(x, y0, z, 2.6); if (!m) return { i, k, x, y: this.piso(x, z, y0) ?? y0, z, no: 'Va contra una mena de la roca madre: son las que brillan en las paredes del túnel' }
    const q = this.lugar('caja', m.i, m.k, m.y + 0.1, null, ent); q.r = m.r; q.mena = m; if (!q.no && Math.abs(q.y - m.y) > 0.6) q.no = 'Emparejá antes el piso delante de la mena'; if (!q.no && !this.menas.vista(m)) q.no = 'Falta cavar hasta la mena'; return q
  }
  /** Dónde iría un riel. No sigue al piso: queda a nivel, y lo que falte abajo lo pone el andamio. alza: cuánto más arriba del piso empieza. meta(x, z): altura a la que va la vía que se está trazando; sube y baja de a poco, y acompaña las rampas del piso. */
  lugarVia(i, k, y0, antes, { elev, jug, gente, alza = 0, meta, montar }) {
    const x = (i + 0.5) * C, z = (k + 0.5) * C, h = this.piso(x, z, y0), al = antes || alza ? null : DIR.map((_, d) => this.en(i + DIR[d][0], k + DIR[d][1], y0, 0.5)).find((q) => q && (q.tipo === 'riel' || esTaladro(q.tipo))), P = elev.P, p = jug.pies; if (h === null && !antes) return { i, k, x, y: y0, z, no: 'Ahí no hay piso' }
    const y = antes ? antes.y + lim((meta?.(x, z) ?? antes.y) - antes.y, -SUBE, SUBE) : al && Math.abs(al.y - h) < 0.45 ? al.y : h + alza, q = { i, k, x, y, z, no: '' }, alto = q.alto = y - this.suelo(x, z, y); if (this.estorba(i, k, y)) q.no = 'Ya hay algo ahí'; else if (y > -1) q.no = 'Esto se arma adentro de la mina'
    else if (x > P.x0 - 0.45 && x < P.x1 + 0.45 && z > P.z0 - 0.95 && z < P.z1 + 0.5) q.no = 'Taparía el elevador'
    else if (this.obra.cargas.some((o) => y > o.fondo - 0.6 && Math.abs((o.i + 1) * 0.5 - x) < 0.92 && Math.abs((o.k + 1) * 0.5 - z) < 0.92)) q.no = 'Está el elevador de carga'
    else if (alto > HONDO - 0.5) q.no = 'Está demasiado alto para un andamio'
    else if (this.t.valor(x, y + 0.6, z) < 0.02) q.no = antes ? 'Falta lugar: cavá un poco más o cambiá la altura de la vía' : 'Falta lugar: cavá un poco más'
    else if (this.t.trabaAsiento(x, y, z)) q.no = 'Asoma una veta o roca: sacala antes'
    else if (alto > 0.15 && Math.abs(p.x - x) < 0.66 && Math.abs(p.z - z) < 0.66 && p.y < y - 0.02 && p.y > y - 1.75 && !(montar && this.t.valor(p.x, y + 1.7, p.z) > 0.02)) q.no = 'Estás parado ahí'
    else if (alto > 0.15 && gente?.some((j) => { const u = j.pies; return j !== jug && Math.abs(u.x - x) < 0.66 && Math.abs(u.z - z) < 0.66 && u.y < y - 0.02 && u.y > y - 1.75 })) q.no = 'Hay alguien parado ahí'
    return q
  }

  // ---------- Poner y sacar ----------
  poner(tipo, i, k, y, r, pagado = 0, mas = {}, asienta = true) {
    const m = tipo === 'contenedor' ? 1 : 0.5, p = { tipo, i, k, y, r, x: (i + m) * C, z: (k + m) * C, pagado, L: [], cols: [], con: new Set(mas.con || []), ag: mas.ag || 0, filtro: mas.filtro || null, por: porDe(mas.por, mas.filtro), nom: mas.nom || '', uso: mas.uso || 0, bif: tipo === 'cintamina' ? ramalDe(mas.bif) : null, sen: mas.sen }; this.lista.push(p); for (const [a, b] of celdasDe(tipo, i, k)) { const c = a + ',' + b; this.celdas.has(c) ? this.celdas.get(c).push(p) : this.celdas.set(c, [p]) } if (guarda(tipo)) { p.G = {}; p.n = 0; for (const t in mas.G || {}) this.guardarEn(p, t, mas.G[t][1], mas.G[t][0]) }
    if (esTaladro(tipo)) Object.assign(p, { avance: mas.avance || 0, t: 0, resto: mas.resto || {}, golpes: 0, gira: 0, dice: '', lado: mas.lado ?? null, mueve: null }); if (tipo === 'automatico') { p.avance = 0.14; p.mena = this.menas.de(i, k, y) } if (tipo === 'gruamina') nuevoBrazo(p, mas); for (const u of mas.L || []) { const q = this.ficha(u[0], u[1]); if (tipo === 'cintamina') { q.s = u[2]; q.de = u[3] } p.L.push(q) }
    if (asienta && tipo === 'contenedor') for (const [a, b] of celdasDe(tipo, i, k)) this.t.asentar((a + 0.5) * C, y, (b + 0.5) * C); else if (asienta) this.t.asentar(p.x, y, p.z, tipo === 'riel' && y - this.suelo(p.x, p.z, y) > 0.12); this.chocar(p); this.unir(p); return p
  }
  chocar(p) {
    const caja = (x, y, z, a, b, c) => { Q.setFromAxisAngle(EJE, -p.r * Math.PI / 2); V.set(x, y, z).applyQuaternion(Q); const q = this.f.mundo.createCollider(R.ColliderDesc.cuboid(a / 2, b / 2, c / 2).setTranslation(p.x + V.x, p.y + V.y, p.z + V.z).setRotation(Q).setFriction(0.8).setCollisionGroups(GR.fijo)); p.cols.push(q); this.porCol.set(q.handle, p) }
    if (p.tipo === 'cintamina') caja(0, 0.16, 0, 0.5, 0.32, 0.78); if (esTaladro(p.tipo)) caja(0, 0.42, 0.04, 0.56, 0.84, 0.7); if (p.G) caja(0, 0.6, 0, 1.54, 1.2, 1.54); if (p.tipo === 'almacenmina') caja(0, this.altoA / 2, 0, 0.78, this.altoA, 0.78); if (p.tipo === 'gruamina') caja(0, 0.52, 0, 0.46, 1.04, 0.46)
  }
  quitar(p) {
    if (p.fuera) return; p.fuera = true; if (p.tipo === 'foco') { this.focos.splice(this.focos.indexOf(p), 1); this.recablear(); return } if (p.tipo === 'vagoneta') { this.vagones.splice(this.vagones.indexOf(p), 1); this.porCol.delete(p.cols[0].handle); this.f.mundo.removeRigidBody(p.cuerpo); return }
    this.lista.splice(this.lista.indexOf(p), 1); for (const [a, b] of celdasDe(p.tipo, p.i, p.k)) { const c = a + ',' + b, L = this.celdas.get(c).filter((q) => q !== p); L.length ? this.celdas.set(c, L) : this.celdas.delete(c) } for (const q of p.cols) { this.porCol.delete(q.handle); this.f.mundo.removeCollider(q, true) }
    if (p.clave) this.flojos.add(this.sectorBase(p)); if (p.tipo === 'riel') for (const d of p.con) this.vecino(p, d)?.con.delete(op(d)); this.unir(p); if (p.tipo === 'taladro' && !this.carga) { const nv = this.t.nivel(p.x, p.z, p.y); if (nv && Math.abs(nv.y - p.y) < 0.3) this.t.emparejar(p.x, p.z, 1, nv.f, this.libre?.() || (() => 9)) } // donde estuvo apoyado queda como el resto del piso
  }
  /** Une dos rieles vecinos. Con tres uniones un riel es un desvío, y con cuatro, un cruce. */
  enlazar(a, b) { const d = DIR.findIndex(([x, z]) => a.i + x === b.i && a.k + z === b.k); if (d < 0 || Math.abs(a.y - b.y) > 0.5) return false; if (a.con.has(d) && b.con.has(op(d))) return true; a.con.add(d); b.con.add(op(d)); this.unir(a); this.unir(b); return true }
  /** Pone de una vez un tramo ya revisado (`revisarMina` en `trazado.js`) y lo une. solo: un clic sin arrastrar. Devuelve la última pieza. */
  ponerTramo(tipo, L, r, precio) {
    const solo = L.length === 1, P = []; this.carga = true; try {
      L.forEach((q, n) => { const d = n ? q.d : L[1]?.d ?? r, a = P[n - 1], p = q.en || (q.ya ? P.find((u) => u.i === q.i && u.k === q.k) : this.poner(tipo, q.i, q.k, q.y, d, precio)); P.push(p); if (!a) return; if (tipo === 'riel') this.enlazar(a, p); else if (!(L[n - 1].ya && q.ya && p.r === op(d) && p.va === a)) { const b = L[n - 1].ya && abre(a, d); if (b) { a.bif = b; this.unir(a) } else if (!a.bif) this.girar(a, d) } /* recorrer una cinta a contramano no la da vuelta */ })
    } finally { this.carga = false } this.unir(null, P); if (tipo === 'riel' && !L[0].ya) this.enlazarSolo(P[0], solo); return P.at(-1)
  }
  /** Muestra un tramo antes de construirlo (null: nada) */
  verTramo(tipo, R, r) { for (const k in this.previos) { if (k === tipo && R) (this.hechos[k] ||= this.previos[k]()).ver(R, r); else this.hechos[k]?.ver(null) } }
  /** Un riel puesto con un solo clic se une a las puntas que tenga al lado, primero las que siguen su rumbo. Si con eso una vía llega de punta contra otra, se empalma ahí. */
  enlazarSolo(p, solo = true) { for (const d of [p.r, op(p.r), (p.r + 1) % 4, (p.r + 3) % 4]) { const q = this.vecino(p, d); if (q?.tipo === 'riel' && p.con.size < 2 && q.con.size < 2) this.enlazar(p, q) } if (!solo) return
    for (const q of [p, ...[...p.con].map((d) => this.vecino(p, d))]) if (q?.con.size === 1) { const n = this.vecino(q, op([...q.con][0])); if (n?.tipo === 'riel' && n.con.size > 1 && n.con.size < 4) this.enlazar(q, n) } }
  girar(p, r) { if (p.r === r) return; p.r = r; for (const u of p.L) if (u.de === r) u.de = op(r); this.unir(p) }
  /** Lados por los que pasa un riel: los unidos y, si es una punta, el de enfrente */
  lados(p) { if (p.con.size > 2) return this.rutas(p)[0]; const [a, b] = p.con; return a === undefined ? [op(p.r), p.r] : [a, b ?? op(a)] }
  /** Los pares de lados por los que se puede pasar. En un desvío, el primero es el que está puesto: lo que llega por el tercer lado sale por el primero del par. */
  rutas(p) {
    if (p.con.size < 3) return [this.lados(p)]; if (p.con.size > 3) return [[0, 2], [1, 3]]
    const L = [...p.con], c = L.find((d) => !p.con.has(op(d))), [x, y] = L.filter((d) => d !== c).sort(), R = [[x, y], [x, c], [y, c]], k = p.ag % 3; return [R[k], R[(k + 1) % 3], R[(k + 2) % 3]]
  }
  /** Por dónde sale una vagoneta que entró por el lado a */
  sale(p, a) { if (p.con.size > 3) return op(a); const [x, y] = this.lados(p); return a === x ? y : x }
  /** Mueve la aguja de un desvío a la posición que sigue */
  desviar(p) { p.ag = (p.ag + 1) % 3; if (p.comp) p.comp.ida = null; this.sucios.add(this.sector(p.i, p.k, p.y)); this.apoyar(p) }
  /** Altura del borde de una pieza hacia un lado */
  borde(p, d) { if (!p.bo || p.vb !== this.vezU) { p.vb = this.vezU; p.bo = [] } return (p.bo[d] ??= this.borde0(p, d)) } // se pregunta mucho por cuadro y solo cambia al unir
  borde0(p, d) { const q = p.tipo === 'riel' ? (p.con.has(d) ? this.vecino(p, d) : null) : this.vecino(p, d); return q && q.tipo === p.tipo && (p.tipo === 'riel' || (p.r === d ? q.r !== op(d) : q.r === op(d))) ? (p.y + q.y) / 2 : p.y }
  /** Punto del recorrido de una pieza, del lado a al lado b. s: 0 a 1 */
  traza(p, a, b, s, out) {
    const A = DIR[a], B = DIR[b], ya = this.borde(p, a), yb = this.borde(p, b), y = s < 0.5 ? ya + (p.y - ya) * s * 2 : p.y + (yb - p.y) * (s * 2 - 1); if (b === op(a)) return out.set(p.x + B[0] * M2 * (2 * s - 1), y, p.z + B[1] * M2 * (2 * s - 1))
    const f = s * Math.PI / 2, u = Math.cos(f), w = Math.sin(f); return out.set(p.x + M2 * (A[0] * (1 - w) + B[0] * (1 - u)), y, p.z + M2 * (A[1] * (1 - w) + B[1] * (1 - u)))
  }
  /** Después de un cambio: a dónde entrega cada pieza y qué vías son una sola. L: las piezas que cambiaron, para no medir de nuevo el apoyo de todas las vías; si no se dice, todas. */
  unir(p, L = p ? [p] : this.lista) {
    this.vezU = (this.vezU || 0) + 1
    if (p) for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) this.sucios.add(this.sector(p.i + a, p.k + b, p.y)); if (this.carga) return
    for (const q of this.lista) { q.entra = 0; q.dan = []; q.comp = q.atras = q.dep = q.da = q.recibe = null; q.atrasDe = false; if (q.G) { q.salidas = []; q.rieles = [] } }
    for (const q of this.lista) if (q.tipo === 'cintamina') { const n = this.vecino(q, op(q.r), 0.6); if (n?.G) { q.atras = n; n.salidas.push(q) } } else if (q.G) for (let N = q.tipo === 'contenedor' ? 2 : 1, a = -1; a <= N; a++) for (let b = -1; b <= N; b++) if (a < 0 || b < 0 || a >= N || b >= N) { const n = this.en(q.i + a, q.k + b, q.y, 0.6); if (n?.tipo === 'riel' && !n.dep) { n.dep = q; q.rieles.push(n) } }
    for (const q of this.lista) if (q.tipo === 'cintamina') { const n = this.vecino(q, q.r, 0.6); q.va = n && q.bif?.[0] !== 3 && !esTaladro(n.tipo) && n.tipo !== 'gruamina' && !(n.tipo === 'cintamina' && n.r === op(q.r)) ? n : null; if (q.va) { q.va.entra++; q.va.dan.push(q); if (q.va.r === q.r) q.va.atrasDe = true } q.baja = q.va || q.bif?.[0] === 3 ? null : this.monta(q.x + DIR[q.r][0] * C, q.z + DIR[q.r][1] * C, q.y, 0.95) }
    for (const q of this.lista) if (q.tipo === 'cintamina') { q.lados = []; if (q.bif || (q.filtro && !q.atras)) for (const d of q.bif ? salidasDe(q.bif).filter((l) => l).map((l) => (q.r + l) % 4) : [(q.r + 3) % 4, (q.r + 1) % 4]) { const n = this.vecino(q, d, 0.6); if (n && (n.tipo === 'riel' || n.G || (n.tipo === 'cintamina' && n.r !== op(d)))) { q.lados.push([n, op(d)]); n.entra++; n.dan.push(q); if (n.r === d) n.atrasDe = true } } if (q.bif) q.ex = salidasDe(q.bif).flatMap((l) => { if (!l) return [{ lado: 0 }]; const d = (q.r + l) % 4, u = q.lados.find((u) => u[1] === op(d)); return u ? [{ lado: l, n: u[0], de: u[1] }] : [] }) }
    for (const w of this.vagones) { w.evita = null; this.acomodar(w) } const S = new Set(L); if (L !== this.lista) for (const u of L) for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const q of this.celdas.get(u.i + a + ',' + (u.k + b)) || []) S.add(q); for (const q of S) if (q.tipo === 'riel' && !q.fuera) this.apoyar(q); this.desvios = this.lista.filter((q) => q.tipo === 'riel' && q.con.size === 3); this.cruces = this.lista.some((q) => q.con.size > 3)
    for (const q of this.lista) if (esTaladro(q.tipo)) { q.salidas = this.alcanza(q); for (const [n] of q.salidas) { n.entra++; if (n.tipo === 'riel') n.dan.push(q) } q.baja = this.monta(q.x, q.z, q.y, 1.75) }
    for (const q of this.lista) if (q.tipo === 'riel') q.baja = this.monta(q.x, q.z, q.y, 1.75)
    for (const q of this.lista) if (q.tipo === 'riel' && !q.comp) { const c = { L: [], ciclo: true, bajan: 0, suben: 0 }, pila = [q]; q.comp = c; while (pila.length) { const a = pila.pop(); c.L.push(a); if (a.con.size < 2) c.ciclo = false; if (a.entra) c.suben++; for (const d of a.con) { const n = this.vecino(a, d); if (n && !n.comp) { n.comp = c; pila.push(n) } } } }
    for (const q of this.lista) if (q.tipo === 'riel') { q.suelta = this.sueltaEn(q); if (q.baja || q.suelta.length) q.comp.bajan++ }
    this.usos()
  }
  /** Qué hace una vagoneta al parar al lado de un container: si lo llena una cinta o un taladro, carga ahí. Si no, descarga, salvo que la vía ya tenga dónde y nada se lleve lo del container. `uso`: lo elegido a mano (1: carga, 2: descarga). */
  usos() {
    const S = new Map(); for (const q of this.lista) if (q.tipo === 'riel' && q.dep) { const k = q.comp, f = q.dep.dan.some((o) => o.tipo !== 'riel') || q.dep.entra > 0; if (!S.has(k)) S.set(k, k.bajan > 0); if (q.dep.uso ? q.dep.uso === 1 : f || (S.get(k) && !q.dep.salidas.length)) { q.da = q.dep; k.suben++ } else { q.recibe = q.dep; k.bajan++ } }
  }
  /** Las cintas pegadas a un riel donde puede descargar una vagoneta: [cinta, lado por el que entra]. No cuentan las que apuntan al riel ni las que terminan en esa misma vía. */
  sueltaEn(p) {
    const vuelve = (c) => { const S = new Set(), P = [c]; while (P.length) { const q = P.pop(); if (!q || S.has(q)) continue; if (q.tipo === 'riel') { if (q.comp === p.comp) return true; continue } if (q.G && q.rieles.some((r) => r.comp === p.comp)) return true; S.add(q); if (q.tipo === 'cintamina') P.push(q.va, ...q.lados.map((l) => l[0])) } return false }, L = []
    for (let d = 0; d < 4; d++) { const n = this.vecino(p, d, 0.6); if (n?.tipo === 'cintamina' && n.r !== op(d) && !vuelve(n)) L.push([n, op(d)]) } return L
  }
  /** A dónde entrega un taladro: cintas pegadas atrás o a los costados, y vías hasta en diagonal, menos adelante. Da [pieza, lado por el que entra]. */
  alcanza(q) {
    const L = []; for (const d of [op(q.r), (q.r + 1) % 4, (q.r + 3) % 4]) { const n = this.en(q.i + DIR[d][0], q.k + DIR[d][1], q.y, 0.6); if (n && (n.tipo === 'riel' || n.G || (n.tipo === 'cintamina' && n.r !== op(d)))) L.push([n, op(d)]) }
    for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const n = this.en(q.i + a, q.k + b, q.y, 0.6); if (n?.tipo === 'riel') L.push([n, 0]) } return L
  }
  /** ¿Lo que entrega en este riel tiene algo para dar ahora? */
  hayCarga(p) { return p.da?.n > 0 || p.dan.some((o) => o.L.length && (esTaladro(o.tipo) || o.bif /* con otro camino no se queda esperando en la punta */ || o.L[0].s >= 0.99 || (o.filtro && o.L[0].s >= 0.5 && o.filtro.includes(o.L[0].t)))) }
  /** Al cambiar los elevadores: saca lo que quedó en el medio. Devuelve las piezas para reintegrar. */
  chocan(P) { const ancho = (p) => (p.tipo === 'contenedor' ? 0.4 : 0), L = this.lista.filter((p) => this.obra.cargas.some((o) => p.y > o.fondo - 0.6 && Math.abs((o.i + 1) * 0.5 - p.x) < 0.92 + ancho(p) && Math.abs((o.k + 1) * 0.5 - p.z) < 0.92 + ancho(p)) || (p.x > P.x0 - 0.45 - ancho(p) && p.x < P.x1 + 0.45 + ancho(p) && p.z > P.z0 - 0.95 - ancho(p) && p.z < P.z1 + 0.5 + ancho(p))), v = this.vagones.filter((w) => L.includes(w.riel)); return [...v, ...L] }

  // ---------- Fichas ----------
  ficha(t, kg, desde) { const u = this.obra.ficha(t, kg, desde); u.s = 0; return u }
  tope(p) { return p.tipo === 'vagoneta' ? this.E.vagon : esTaladro(p.tipo) ? this.D.cupo : p.tipo === 'contenedor' || p.tipo === 'contgalpon' ? this.E.dep : p.G ? this.E.alm : 1 }
  /** Cuántos minerales tiene adentro */
  cuantos(p) { return p.G ? p.n : p.L.length }
  /** El vagón parado que junta en un riel, o null */
  junta(p) { return this.vagones.find((w) => w.riel === p && !w.anda && (w.modo === 'llenar' || w.carga) && w.L.length < this.tope(w)) || null }
  // Un container lleva la cuenta de cada mineral ({ tipo: [pedazos, kg] }) en vez de cada pedazo: entran miles. En su `L` está solo lo que todavía va por el aire.
  guardarEn(p, t, kg, n = 1) { const q = (p.G[t] ||= [0, 0]); q[0] += n; q[1] += kg; p.n += n; p.prox = null }
  /** Uno al azar, según cuánto hay de cada uno. va(tipo): cuáles sirven */
  unoDe(p, va) { let s = 0; for (const t in p.G) if (!va || va(+t)) s += p.G[t][0]; if (!s) return null; s *= Math.random(); let u = null; for (const t in p.G) if (!va || va(+t)) { u = t; if ((s -= p.G[t][0]) < 0) break } const q = p.G[u], f = this.ficha(+u, q[0] > 1 ? Math.max(0.1, Math.round(q[1] / q[0] * 10) / 10) : q[1]); return f }
  descontar(p, u) { const q = p.G[u.t]; q[0]--; q[1] -= u.kg; p.n--; if (q[0] < 1) delete p.G[u.t]; p.prox = null }
  deAdentro(p, va) { const u = this.unoDe(p, va); if (!u) return null; this.descontar(p, u); u.o = this.donde(p, u, new T.Vector3()); u.v = 0; return u }
  /** Un container le da a las cintas que nacen de él, a cada una lo que deja pasar su filtro, y a las vagonetas paradas al lado */
  repartir(p) {
    if (!p.n) return; for (const c of p.salidas) if (p.n && this.cabe(c)) { const u = this.deAdentro(p, c.filtro && ((t) => c.filtro.includes(t))); if (u) this.meter(c, u, op(c.r)) }
    for (const q of p.rieles) if (q.da === p) for (let i = 0; p.n && this.cabe(q); i++) { const u = this.deAdentro(p); if (i >= VUELAN) u.v = 1; this.meter(q, u) } // la vagoneta se lleva de una todo lo que le entra
  }
  cabe(p) { if (p.tipo === 'gruamina') return false; if (p.G) return p.n < this.tope(p); if (p.tipo === 'vagoneta') return !w_lleno(this, p) && !p.anda; if (p.tipo === 'cintamina') return !p.L.length || p.L.at(-1).s >= this.gap; if (p.tipo === 'riel') return !!this.junta(p); return false }
  meter(p, u, lado) { if (p.tipo === 'riel') p = this.junta(p); if (!p || !this.cabe(p)) return false; if (p.G) { this.guardarEn(p, u.t, u.kg); if (u.v < 1 && p.L.length < 60) p.L.push(u); this.alEntrar?.(p, u); return true } if (p.tipo === 'cintamina') { anota(p, this.n); u.s = u.d = 0; u.de = lado === undefined || lado === p.r ? op(p.r) : lado; u.mov = true } p.L.push(u); this.alEntrar?.(p, u); return true }
  alElevador(o, u) { if (!this.obra.cabe(o, true)) return false; return this.obra.meter(o, u, 0, true) }
  proximo(p, mano, va) { if (va) { if (p.G) return this.unoDe(p, (t) => va({ t })); if (p.tipo === 'vagoneta' && p.anda) return null; return p.L.findLast(va) || null } if (p.G) return p.n ? (p.prox ||= this.unoDe(p)) : null; return p.tipo === 'vagoneta' && p.anda ? null : (p.tipo === 'cintamina' ? p.L[0] : p.L.at(-1)) || null }
  sacar(p, mano, va) { if (va) { const u = this.proximo(p, mano, va); if (u) p.G ? this.descontar(p, u) : p.L.splice(p.L.indexOf(u), 1); return u } if (p.G) { const u = this.proximo(p); if (u) this.descontar(p, u); return u } return p.tipo === 'cintamina' ? p.L.shift() : p.L.pop() }
  donde(p, u, out, mas = 0, n = p.L.indexOf(u)) {
    if (p.tipo === 'cintamina') { this.traza(p, u.de, p.r, Math.min(1, u.s + (u.mov ? mas : 0)), out); out.y += 0.31 + 0.085 * u.e; return out }
    if (p.G) { if (u.px === undefined) { const a = p.tipo === 'almacenmina' ? 0.4 : 1.1; u.px = (Math.random() - 0.5) * a; u.pz = (Math.random() - 0.5) * a } return out.set(p.x + u.px, p.y + this.alturaDe(p) + 0.1, p.z + u.pz) }
    if (esTaladro(p.tipo) && n >= A_LA_VISTA) n = A_LA_VISTA - 9 + n % 9 // lo demás va adentro de la tolva
    const j = (k) => (hash3(n, k, 5) - 0.5) * 0.05
    if (esTaladro(p.tipo)) return out.set((n % 3 - 1) * 0.15 + j(1), 0.86 + (n / 9 | 0) * 0.1, 0.05 + ((n / 3 | 0) % 3) * 0.13 + j(2)).applyQuaternion(Q.setFromAxisAngle(EJE, -p.r * Math.PI / 2)).add(V2.set(p.x + this.corridoX(p), p.y + this.corridoY(p), p.z + this.corridoZ(p)))
    return this.enVagon(n, out).applyQuaternion(p.q).add(p.p)
  }
  /** Cuánto se ve corrido un taladro que va hacia el costado */
  corridoX(p) { return p.mueve ? DIR[(p.r + (p.mueve.s > 0 ? 1 : 3)) % 4][0] * p.mueve.v : 0 }
  /** Cuánto se levanta para pasar por encima de otro taladro */
  corridoY(p) {
    const m = p.mueve; if (!m) return 0; if (!m.sobre) { const d = DIR[(p.r + (m.s > 0 ? 1 : 3)) % 4]; m.sobre = this.lista.filter((o) => o !== p && esTaladro(o.tipo) && Math.abs(o.y - p.y) < 1.5 && Math.abs((o.x - p.x) * d[1] - (o.z - p.z) * d[0]) < 0.9).map((o) => (o.x - p.x) * d[0] + (o.z - p.z) * d[1]) }
    const L = m.n * C; let h = 0; for (const s of m.sobre) if (s > 0 && s < L) h = Math.max(h, (2.1 - Math.abs(m.v - s)) / 1.25); /* solo por los que pasa: sale y llega apoyado */ return facil(Math.max(0, Math.min(1, h, m.v / 0.4, (L - m.v) / 0.4))) * SALTO + (m.dy || 0) * Math.min(1, m.v / (L || 1))
  }
  /** Las cuatro patas que estira para pasar por arriba: van por delante y por detrás del otro taladro, y las de adelante se encogen para no llevarse por delante la varilla */
  patas(p, x, y, z, m, n) {
    const { sobre, v, s } = p.mueve, d = DIR[p.r], e = DIR[(p.r + 1) % 4]; if (y < 0.06) return
    for (const a of [-0.25, 0.25]) for (const f of [-1, 1]) { let pie = 0; if (f > 0) for (const q of sobre) pie = Math.max(pie, facil(lim((0.42 - Math.abs(v + a * s - q)) / 0.26, 0, 1)) * 0.78); const L = y + 0.14 - pie; V.set(p.x + x + e[0] * a + d[0] * f * 0.45, p.y + y + 0.14, p.z + z + e[1] * a + d[1] * f * 0.45); m.varilla.setMatrixAt(n.varilla++, M.compose(V, BAJA.setFromAxisAngle(LADO, -Math.PI / 2), S.set(1, 1, L))); V.y -= L - 0.05; m.varilla.setMatrixAt(n.varilla++, M.compose(V, BAJA, S.set(2.2, 2.2, 0.05))) }
  }
  corridoZ(p) { return p.mueve ? DIR[(p.r + (p.mueve.s > 0 ? 1 : 3)) % 4][1] * p.mueve.v : 0 }
  /** Lugar del mineral n adentro de una vagoneta */
  enVagon(n, out) { const j = (k) => (hash3(n, k, 5) - 0.5) * 0.05; return out.set((n % 3 - 1) * 0.15 + j(1), 0.36 + (n % 48 / 12 | 0) * 0.125 + j(2) * 0.4, (((n / 3 | 0) % 4) - 1.5) * 0.17 + j(3)) }

  /** Hasta dónde llega lo que hay en un container, desde el piso */
  tapa(p) { return p.tipo === 'almacenmina' ? this.altoA : ALTO_C }
  alturaDe(p) { return 0.12 + (this.tapa(p) - (p.tipo === 'almacenmina' ? 0.24 : 0.3)) * Math.min(1, p.n / this.tope(p)) }
  /** Los minerales que se ven arriba de todo. Se vuelven a acomodar solo cuando cambió bastante lo que hay. */
  capaDe(p) { const chico = p.tipo === 'almacenmina', FILAS = chico ? 4 : 7, paso = chico ? 0.15 : p.tipo === 'contgalpon' ? 0.165 : 0.2
    const c = this.tope(p), pocos = p.n < FILAS * FILAS, h = Math.ceil(p.n / c * 30), T_ = Object.keys(p.G); let k = pocos ? p.n * 1e3 : h; for (const t of T_) k = (k * 31 + t * 7 + Math.round(p.G[t][0] / p.n * 10)) % 1e9; if (p.kc === k && p.capa) return p.capa
    p.kc = k; const y = p.y + this.alturaDe(p), L = p.capa ||= [], N = Math.min(p.n, FILAS * FILAS), pesos = T_.map((t) => [+t, p.G[t][0] / p.n]); L.length = N
    for (let i = 0; i < N; i++) { const r = (n) => hash3(i, n, p.i * 13 + p.k), a = pocos ? Math.floor(r(9) * FILAS * FILAS) : i; let s = r(1), t = pesos[0][0]; for (const [q, w] of pesos) { t = q; if ((s -= w) < 0) break } const e = 0.95 + r(2) * 0.3, o = L[i] ||= { m: new T.Matrix4() }; o.t = t; o.f = Math.floor(r(3) * formasDe(t)); o.m.compose(V.set(p.x + ((a % FILAS) - (FILAS - 1) / 2) * paso + (r(4) - 0.5) * 0.08, y + (r(5) - 0.5) * 0.07, p.z + (((a / FILAS) | 0) - (FILAS - 1) / 2) * paso + (r(6) - 0.5) * 0.08), Q.setFromEuler(EU.set(r(7) * 6, r(8) * 6, r(10) * 6)), S.setScalar(e)) } S.set(1, 1, 1); return L
  }

  // ---------- Vagonetas ----------
  /** Dónde carga y dónde descarga sola una vagoneta puesta en la vía de un riel. Vacío: no tiene. */
  circuito(p) { const c = new Set(), d = new Set(); for (const q of p.comp?.L || []) { for (const o of q.dan) c.add(o.tipo); if (q.da) c.add(q.da.tipo); if (q.recibe) d.add(q.recibe.tipo); if (q.baja) d.add('montacargas'); if (q.suelta?.length) d.add('cintamina') } return { carga: [...c], baja: [...d] } }
  /** Por qué no se puede poner una vagoneta en un riel, o '' */
  trabaVagon(p) { if (!p || p.tipo !== 'riel') return 'Las vagonetas van sobre los rieles'; if (p.comp.L.length < 2) return 'Hacé más larga la vía'; if (!this.salvo && this.vagones.length >= this.E.vagones) return `Ya tenés ${this.E.vagones} vagonetas en la mina: sacá una para ponerla acá`; const V_ = this.vagones.filter((w) => w.riel.comp === p.comp && w !== this.salvo); if (!p.comp.ciclo && V_.length) return 'En una vía con puntas anda una sola vagoneta. En círculo entran más.'; if (V_.length && V_.length + 1 > p.comp.L.length / 3) return 'No entran más vagonetas en esta vía'; return V_.some((w) => Math.hypot(w.p.x - p.x, w.p.z - p.z) < 1.3) ? 'Ya hay una vagoneta ahí' : '' }
  ponerVagon(riel, pagado = 0, mas = {}) {
    const [a, b] = this.lados(riel), w = { tipo: 'vagoneta', riel, a: mas.a ?? a, b: mas.b ?? b, s: mas.s ?? 0.5, v: 0, anda: !!mas.anda, modo: mas.modo || 'llenar', manda: false, sale: mas.sale || 0, junta: mas.junta || 0, t: 0, pagado, L: (mas.L || []).map((u) => this.ficha(u[0], u[1])), p: new T.Vector3(), q: new T.Quaternion(), p0: new T.Vector3(), cols: [], n: 0 }
    this.vagones.push(w); this.situar(w); w.p0.copy(w.p); w.cuerpo = this.f.mundo.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(w.p.x, w.p.y, w.p.z).setRotation(w.q)); const c = this.f.mundo.createCollider(R.ColliderDesc.cuboid(0.27, 0.28, 0.4).setTranslation(0, 0.38, 0).setFriction(0.8).setCollisionGroups(GR.fijo), w.cuerpo); w.cols.push(c); this.porCol.set(c.handle, w); return w
  }
  situar(w) { this.traza(w.riel, w.a, w.b, w.s, w.p); this.traza(w.riel, w.a, w.b, Math.max(0, w.s - 0.25), V); this.traza(w.riel, w.a, w.b, Math.min(1, w.s + 0.25), W); W.sub(V); if (W.lengthSq() > 1e-6) { const g = Math.atan2(-W.x, -W.z), i = Math.asin(lim(W.y / W.length(), -1, 1)); w.q.setFromEuler(EU.set(i, g, 0, 'YXZ')) } }
  vuelta(w) { [w.a, w.b] = [w.b, w.a]; w.s = 1 - w.s }
  /** Dónde se puede descargar desde un riel: el elevador de carga y las cintas pegadas */
  destinos(p) { const L = p.suelta.map((q) => q[0]); if (p.recibe) L.unshift(p.recibe); if (p.baja) L.unshift(p.baja); return L }
  /** ¿Es una parada para lo que está haciendo? Cargando: donde hay mineral esperando y, si ya lleva, también donde se descarga. Descargando: un destino que no acaba de encontrar lleno. */
  parada(w, p = w.riel) { return w.modo === 'vaciar' ? this.destinos(p).some((o) => !w.evita?.has(o)) : this.hayCarga(p) || (w.L.length > 0 && this.destinos(p).length > 0) }
  /** Hace rato que no entra nada: si hay otro destino en la vía, va para allá; si es el único, espera */
  otroDestino(w) { const aca = this.destinos(w.riel), todos = new Set(w.riel.comp.L.flatMap((p) => this.destinos(p))); w.evita = new Set([...(w.evita || []), ...aca]); if ([...todos].every((o) => w.evita.has(o))) w.evita = new Set(aca); return [...todos].some((o) => !w.evita.has(o)) }
  /** Por dónde entra a un riel lo que sale por el lado b */
  viene(p, b) { return [...p.con].find((d) => d !== b && this.sale(p, d) === b) ?? op(b) }
  /** Para qué lado se recorre un circuito cerrado: riel → lados por los que se sale. Lo dice el riel marcado (`sen`); si no hay, la primera vagoneta. null: la vía tiene puntas, y ahí van y vuelven */
  sentido(c) {
    if (!c?.ciclo) return null; if (c.ida) return c.ida; let p = c.L.find((q) => q.sen !== undefined && q.con.has(q.sen)), b = p?.sen, a; if (p) a = this.viene(p, b); else { const g = this.vagones.find((o) => o.riel.comp === c); p = g?.riel || c.L[0]; [a, b] = g ? [g.a, g.b] : this.lados(p); if (p.con.has(b)) p.sen = b }
    c.ida = new Map(); for (let n = 0; n < c.L.length * 4; n++) { const S = c.ida.get(p) || c.ida.set(p, new Set()).get(p); if (S.has(b)) break; S.add(b); const q = this.vecino(p, b); if (!q || !p.con.has(b)) break; a = op(b); p = q; b = this.sale(q, a) } return c.ida
  }
  /** Da vuelta un circuito: todas las vagonetas pasan a ir para el otro lado */
  invertir(p) {
    const c = p.comp, ida = this.sentido(c); if (!ida) return false; const q = ida.has(p) && p.con.size === 2 ? p : [...ida.keys()].find((u) => u.con.size === 2); if (!q) return false
    const b = [...ida.get(q)][0]; for (const u of c.L) u.sen = undefined; q.sen = this.viene(q, b); c.ida = null; for (const w of this.vagones) if (w.riel.comp === c) { w.v = 0; w.evita = null; if (!w.paseo) this.alinear(w) } return true
  }
  /** En círculo todas van para el mismo lado */
  alinear(w) { const ida = this.sentido(w.riel.comp); if (!ida) return; const S = ida.get(w.riel); if (S && !S.has(w.b) && S.has(w.a)) this.vuelta(w) }
  /** Flechas sobre un circuito, para ver hacia dónde se recorre. null: nada */
  verSentido(p) {
    const m = this.sentidos, ida = p && this.sentido(p.comp); if (!ida) { if (m.visible) m.visible = false; return } let n = 0, k = 0
    for (const [q, S_] of ida) { if (k++ % 2 || n >= 120 || Math.abs(q.x - this.ojo.x) > 16 || Math.abs(q.z - this.ojo.z) > 16) continue; const b = [...S_][0], a = this.viene(q, b); this.traza(q, a, b, 0.5, V); this.traza(q, a, b, 0.7, W); this.traza(q, a, b, 0.3, U); W.sub(U); V.y += 0.2; m.setMatrixAt(n++, M.compose(V, Q.setFromAxisAngle(EJE, Math.atan2(-W.x, -W.z)), S.set(1.5, 1.5, 1.5))) } S.set(1, 1, 1); m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = true
  }
  /** A medio cargar y fuera de una parada: si en unos segundos nadie le pone más, vuelve sola a donde se carga */
  dejada(w) { if (w.eran !== w.L.length) { w.eran = w.L.length; w.sola = 0 } return (w.sola = (w.sola || 0) + PASO) > 6 }
  /** Si le cambiaron la vía de abajo, toma los lados que tiene ahora */
  acomodar(w) { const c = w.riel.con; if (!c.size || c.has(w.a) || c.has(w.b)) return; [w.a, w.b] = this.lados(w.riel); w.s = 0.5; w.v = 0; this.situar(w); w.p0.copy(w.p); w.cuerpo.setTranslation(w.p, true); w.cuerpo.setRotation(w.q, true) }
  /** Va a descargar, pero le queda lugar y acá hay algo esperando: para, lo carga y sigue */
  dePaso(w, p = w.riel) { return w.modo === 'vaciar' && !this.parada(w, p) && (p.dan.length > 0 || !!p.da) && !w_lleno(this, w) && this.hayCarga(p) }
  /** Lo que la hace parar en un riel */
  porQue(w, p) { return w.modo === 'vaciar' ? this.destinos(p).find((o) => !w.evita?.has(o)) : (p.da?.n > 0 && p.da) || p.dan.find((o) => o.L.length) || this.destinos(p)[0] }
  /** ¿Conviene seguir hasta el riel que viene? Si queda más de frente a lo mismo y está libre. Así para en el medio y no apenas llega a la punta. */
  mejor(w) {
    const p = w.riel, q = p.con.has(w.b) && this.vecino(p, w.b); if (!q || !this.parada(w, q)) return false; const t = this.porQue(w, p); if (!t || t !== this.porQue(w, q)) return false
    const x = t.tipo === 'montacargas' ? (t.i + 1) * 0.5 : t.x, z = t.tipo === 'montacargas' ? (t.k + 1) * 0.5 : t.z, l = (u) => Math.hypot(u.x - x, u.z - z); return l(q) < l(p) - 0.1 && this.libreHasta(w, C + SEP)
  }
  libreHasta(w, d) { const f = this.delante(w, d); return !f || f[1] >= d - 0.02 }
  /** Con otra esperando atrás, se corre un riel más, si ahí también puede hacer lo suyo: así entran varias a la vez */
  arrimarse(w) { const q = w.riel.con.has(w.b) && this.vecino(w.riel, w.b); if (!q || !this.parada(w, q) || this.porQue(w, q) !== this.porQue(w, w.riel) || !this.libreHasta(w, C + SEP)) return false; w.anda = w.corre = true; w.empuja = false; return true }
  /** La primera vagoneta que hay más adelante por la vía: [cuál, a cuánto de centro a centro, si viene de frente]. hasta: hasta dónde mirar (m) */
  delante(w, hasta) {
    let p = w.riel, { a, b, s } = w, d = 0; for (let n = 0; n < 40; n++) {
      const l = largoDe(a, b); let m = null, k = 9, contra = false; for (const o of this.vagones) { if (o === w || o.riel !== p) continue; const igual = o.b === b || o.a === a; if (!igual && o.a !== b && o.b !== a) continue; const t = igual ? o.s : 1 - o.s; if (!n && (t < s - 1e-6 || (Math.abs(t - s) <= 1e-6 && this.vagones.indexOf(o) > this.vagones.indexOf(w)))) continue; if (t < k) { k = t; m = o; contra = !igual } }
      if (m) return [m, d + (k - s) * l, contra]; d += (1 - s) * l; if (d > hasta || !p.con.has(b)) return null; const q = this.vecino(p, b); if (!q) return null; a = op(b); p = q; b = this.sale(q, a); s = 0
    } return null
  }
  /** A cuánto está el próximo lugar donde va a parar (m) */
  frenaA(w) {
    let p = w.riel, { a, b, s } = w, d = 0; for (let n = 0; n < 6; n++) { const l = largoDe(a, b); if (s < 0.5 && (!p.con.has(b) || (!w.paseo && (this.parada(w, p) || this.dePaso(w, p) || (!n && this.perdida(w)))))) return d + (0.5 - s) * l; d += (1 - s) * l; if (!p.con.has(b)) return 9; const q = this.vecino(p, b); if (!q) return 9; a = op(b); p = q; b = this.sale(q, a); s = 0 } return 9
  }
  hayParada(w) { const c = w.riel.comp; return w.modo === 'vaciar' ? c.bajan > 0 : c.L.some((p) => this.hayCarga(p)) || (w.L.length > 0 && c.bajan > 0) }
  arrancar(w) { const c = w.riel.comp; if (c.L.length < 2 || (c.ciclo && !w.paseo && !w.empuja && !this.hayParada(w))) return false; this.alinear(w); if (!w.riel.con.has(w.b)) this.vuelta(w); w.anda = true; w.t = 0; w.nada = 0; w.sola = 0; w.empuja = false; return true }
  /** En un círculo donde no tiene dónde parar: sin nadie arriba, se queda donde está en vez de dar vueltas para siempre */
  perdida(w) { return !w.paseo && w.riel.comp.ciclo && !this.hayParada(w) }
  /** Pasa por el medio de un riel: ¿para? */
  medio(w) { if (w.paseo) return !w.riel.con.has(w.b); if (this.parada(w)) return !this.mejor(w); if (this.dePaso(w)) return (w.carga = true); if (this.perdida(w)) return true; if (w.riel.con.has(w.b)) return false; if (this.hayParada(w)) { this.vuelta(w); return false } return true }
  /** Si varias se frenan entre sí en ronda (en un cruce), pasa la primera de la lista */
  primera(w) { const de = (a) => { const S = new Set(), P = [...(a.tapan || [])]; while (P.length) { const q = P.pop(); if (!S.has(q)) { S.add(q); P.push(...(q.tapan || [])) } } return S }, S = de(w); return S.has(w) && ![...S].some((q) => this.vagones.indexOf(q) < this.vagones.indexOf(w) && de(q).has(w)) }
  andarVagon(w, jug, carros) {
    w.p0.copy(w.p); w.t += PASO; const d = VAGONETAS[this.nivel.vagonetas]
    if (!w.anda) {
      w.v = 0; w.tapan = null; if (w.paseo) return; if (w.empuja && w.L.every((u) => u.v >= 1) && this.arrimarse(w)) return
      if (w.carga) { if (w_lleno(this, w) || !this.hayCarga(w.riel)) { if ((w.nada = (w.nada || 0) + PASO) > 1.2 || w_lleno(this, w)) { w.carga = false; w.nada = 0; w.va = true } } else w.nada = 0 }
      else if (w.modo === 'vaciar') {
        const P = w.riel
        if (!w.L.length) { w.modo = 'llenar'; w.t = 0; w.nada = 0; w.evita = null; w.va = !this.hayCarga(P) }
        else if (this.destinos(P).length) {
          if (w.t > 0.1) {
            const sube = P.baja && this.obra.recibe(P.baja, P.y), D = !sube && P.recibe && this.cabe(P.recibe) ? P.recibe : null, c = !sube && !D && P.suelta.find((q) => this.cabe(q[0])), antes = w.L.length
            if (sube || c || D) { for (let n = 0; (n < 1 || !c) && w.L.length && (c || (D ? this.cabe(D) : this.obra.cabe(P.baja, true))); n++) { const u = w.L.at(-1); u.o = this.donde(w, u, new T.Vector3()); u.v = n < VUELAN ? 0 : 1; w.L.pop(); sube ? this.alElevador(P.baja, u) : D ? this.meter(D, u) : this.meter(c[0], u, c[1]) } }
            if (w.L.length < antes) { w.t = 0; w.va = false; w.evita = null; this.alPasar?.(w.p) } else if (w.t > 1.5 && !w.va && this.otroDestino(w)) w.va = true // lleno u ocupado: al siguiente
          }
        } else if (this.hayParada(w)) w.va = true
      } else if (toca(w, this.E.vagon, PASO) || w.manda) { if (w.L.length) { w.modo = 'vaciar'; w.t = 0; w.va = !this.destinos(w.riel).length } w.manda = false }
      else if (this.hayCarga(w.riel)) w.nada = 0
      else if ((w.nada = (w.nada || 0) + PASO) > 1.2) { // acá ya no queda nada para cargar
        if (w.L.length && this.destinos(w.riel).length && (w.riel.entra || this.dejada(w))) { w.modo = 'vaciar'; w.t = 0 }
        else if (w.empuja || (this.hayParada(w) && (!w.L.length || w.riel.entra || this.dejada(w)))) w.va = true // empuja: tiene otra atrás y le deja el paso
      }
      if (w.va && w.t > 0.6 && w.L.every((u) => u.v >= 1)) { w.va = false; if (this.arrancar(w)) this.alVagon?.('sale', w) } return
    }
    for (let n = Math.ceil(d.v * this.vel * PASO / 0.2), i = 0; i < n && w.anda; i++) this.rodar(w, jug, carros, PASO / n) // rápida, avanza de a poco: no se saltea paradas ni curvas
    w.cuerpo.setNextKinematicTranslation(w.p); w.cuerpo.setNextKinematicRotation(w.q)
  }
  rodar(w, jug, carros, dt) {
    const d = VAGONETAS[this.nivel.vagonetas]
    this.alinear(w); const largo = largoDe(w.a, w.b); let libre = true; this.traza(w.riel, w.a, w.b, Math.min(1, w.s + 0.1), V).sub(w.p); if (V.lengthSq() < 1e-8) V.copy(FRENTE).applyQuaternion(w.q); V.setY(0).normalize()
    const cerca = (p, r, ancho = 0.3 + r * 0.7, tol = 1.5) => { const x = p.x - w.p.x, z = p.z - w.p.z, a = x * V.x + z * V.z, l = Math.abs(x * V.z - z * V.x); return Math.abs(p.y - w.p.y) < tol && a > -0.45 && a < 0.62 + r && l < ancho }
    if ((!w.jinete && cerca(jug.pose.p, 0.4)) || this.otros?.some((j) => j.vagon !== w && cerca(j.pose.p, 0.4)) || carros.some((c) => cerca(c.pose.p, 0.75))) libre = false; w.abre = Math.max(0, (w.abre || 0) - dt); w.volvio = Math.max(0, (w.volvio || 0) - dt); (w.dir ||= new T.Vector3()).copy(V)
    // La que va adelante por la misma vía: se le pega y van como un tren. Las que solo se cruzan en un desvío se miran aparte.
    const f = this.delante(w, 1.6 + w.v * w.v / FRENO), tapan = f && f[1] < SEP + 0.45 ? [f[0]] : []; let tren = 99
    if (f) { const [o, D, frente] = f, g = D - SEP; tren = g > 0.004 ? Math.sqrt(2 * FRENO * g) * 0.7 + (frente ? 0 : o.v) : 0
      if (frente && o.anda && D < SEP + 0.45 && (!w.volvio === !o.volvio ? this.vagones.indexOf(o) < this.vagones.indexOf(w) : !w.volvio)) { this.vuelta(w); w.volvio = 4; w.tapan = null; w.v = 0; return } // de frente: una da la vuelta. Si acaba de hacerlo, le toca a la otra
      if (g < 0.06 && w.v < 0.1 && !w.paseo && !w.corre) { if (this.parada(w) || this.dePaso(w)) { if (w.modo === 'vaciar' && !this.parada(w)) w.carga = true; w.anda = false; w.v = 0; w.t = w.nada = 0; w.empuja = false; this.alVagon?.('para', w); return } if (!o.anda && !o.jinete) o.empuja = true } }
    if (this.desvios?.length || this.cruces) for (const o of this.vagones) if (o !== w && o !== f?.[0] && (o.riel.con.size > 2 || w.riel.con.size > 2 || this.vecino(w.riel, w.b)?.con.size > 2) && cerca(o.p, 0.75, 0.62, 1) && this.delante(o, 1.6)?.[0] !== w) { tapan.push(o); if (!w.abre) libre = false; if (!o.anda && !o.jinete) o.empuja = true }
    if (!libre && w.traba > 0.5 && !w.abre && this.primera(w)) w.abre = 1.5
    w.tapan = tapan; w.traba = libre && tren > 0.05 ? 0 : (w.traba || 0) + dt; if (w.frena) { libre = false; if (w.v < 0.05) { w.frena = false; w.anda = false; return } }
    // Frena antes de una parada
    const tope = Math.min(d.v * this.vel * (w.L.length ? 0.85 : 1), Math.sqrt(2 * FRENO * 0.6 * this.frenaA(w)) + 0.12, tren); w.v = libre ? Math.min(tope, w.v + 1.4 * this.vel ** 2 * dt) : this.vel > 1 ? 0 : Math.max(0, w.v - 8 * dt) // con motor frena en seco, para no pasar por encima de lo que tiene adelante
    const s0 = w.s; w.corre &&= w.s < 1; w.s += w.v * dt / largo
    if (s0 < 0.5 && w.s >= 0.5) { const s = w.s; w.s = 0.5; if (this.medio(w)) { w.anda = false; w.v = 0; w.t = 0; w.nada = 0; if (!w.paseo && w.modo === 'llenar' && w.L.length && !this.hayCarga(w.riel) && this.destinos(w.riel).length) w.modo = 'vaciar'; this.alVagon?.('para', w) } else w.s = w.s === 0.5 ? s : w.s }
    if (w.s >= 1) { const n = this.vecino(w.riel, w.b); if (!n || !w.riel.con.has(w.b)) { w.s = 1; w.anda = false } else { const a = op(w.b); w.riel = n; w.a = a; w.b = this.sale(n, a); w.s -= 1; w.n++; this.alVagon?.('junta', w) } }
    this.situar(w); this.rumbear(w)
  }
  /** Cuánto lleva girado, para quien va arriba. Al dar la vuelta, la vagoneta no gira. */
  rumbear(w) { const g = 2 * Math.atan2(w.q.y, w.q.w), P = Math.PI; if (w.g !== undefined) w.rumbo = (w.rumbo || 0) + (((g - w.g + P / 2) % P) + P) % P - P / 2; w.g = g }

  // ---------- Taladros ----------
  /** Hasta dónde llegaría el túnel de un taladro antes de dar con roca madre (m) */
  alcance(x, y, z, r) { const D = this.D.largo, d = DIR[r]; for (let a = 0.7; a < D + 0.9; a += 0.2) if (this.t.material(x + d[0] * a, y + 0.9 + this.t.corre(x + d[0] * a, z + d[1] * a, { x, y, z }), z + d[1] * a) === 2) return Math.max(0, a - 0.9); return D }
  /** Altura del piso que deja un taladro: la del piso de la mina, con sus rampas. Si está apoyado más arriba o más abajo, llega a ese nivel en los primeros 2 m. */
  fondoTunel(p) { const nv = this.t.nivel(p.x, p.z, p.y), dif = nv ? p.y - nv.y : 0; return !nv ? () => p.y : Math.abs(dif) > 0.6 ? (X, Z) => p.y + this.t.corre(X, Z, p) : (X, Z) => nv.f(X, Z) + dif * Math.max(0, 1 - Math.max(0, Math.hypot(X - p.x, Z - p.z) - 0.5) / 2) }
  /** Punta de la broca, en el mundo */
  punta(p, mas = 0, out = new T.Vector3()) { const d = DIR[p.r], l = 0.62 + p.avance + mas, x = p.x + d[0] * l, z = p.z + d[1] * l; return out.set(x, p.y + 0.6 + this.t.corre(x, z, p), z) }
  /** El taladro les pasa de una, a las vagonetas paradas a su lado, todo lo que les entre. Toma lo de más arriba que ya terminó de caer. */
  cargarVagones(p) {
    let k = 0; for (const [n, lado] of p.salidas || []) while (n.tipo === 'riel' && this.cabe(n)) { let j = p.L.length - 1; while (j >= 0 && p.L[j].v < 1) j--; if (j < 0) return; const u = p.L[j]; u.o = this.donde(p, u, new T.Vector3()); u.v = k++ < VUELAN ? 0 : 1; p.L.splice(j, 1); this.meter(n, u, lado) }
  }
  /** Pasa lo de la tolva a lo que tenga pegado */
  entregar(p) {
    this.cargarVagones(p); if (this.n % 12 === 0) for (const [n, lado] of p.salidas || []) if (n.tipo !== 'riel') for (let i = METE * (n.G ? 3 : 1); i > 0 && p.L.length && p.L.at(-1).v >= 1 && this.cabe(n); i--) { const u = p.L.at(-1); u.o = this.donde(p, u, new T.Vector3()); u.v = 0; p.L.pop(); this.meter(n, u, lado) } if (p.baja && this.n % 12 === 0) for (let i = METE; i > 0 && p.L.length && p.L.at(-1).v >= 1 && this.obra.recibe(p.baja, p.y); i--) { const u = p.L.at(-1); u.o = this.donde(p, u, new T.Vector3()); u.v = 0; p.L.pop(); this.alElevador(p.baja, u) }
  }
  perforar(p) {
    const { D } = this; p.anda = false; this.entregar(p); if (p.mueve) return this.correrse(p)
    if (p.L.length >= D.cupo) return (p.dice = 'lleno: vacialo o ponele una vía o una cinta al lado'); if (p.tipo === 'automatico') return this.picar(p)
    if (p.avance >= D.largo || p.roca) { // terminó: al costado, si la línea sigue
      const s = this.ladoDe(p); if (!s) { p.trabaL = undefined; return (p.dice = p.roca ? 'roca' : 'llegó a su largo: agarralo y ponelo más adelante') } if (p.trabaL === undefined || p.trabaS !== s || this.n % 120 === 0) { const q = this.seguido(p, s); p.trabaS = s; p.trabaL = q.no; if (!q.no) { p.mueve = { s, i: q.i, k: q.k, y: q.y, n: q.n, q: 0, v: 0, c: 0 }; p.dice = ''; this.sucios.add(this.sector(p.i, p.k, p.y)); return } } return (p.dice = p.trabaL)
    }
    p.trabaL = undefined; p.anda = true; p.dice = ''; p.t = Math.min(p.t + PASO, 4); const cada = Math.ceil(D.cada / PASO - 1e-6) * PASO
    if (p.t < cada - 1e-6 || this.ultCorte === this.n || p.lote?.listo === false) return; this.ultCorte = this.n // de a uno por paso, y recién cuando se ve su corte anterior: lo que esperó lo cava junto, así avanza lo mismo
    let q = null; for (let i = 0; i < 8 && p.t >= cada - 1e-6; i++) { p.t = Math.max(0, p.t - cada); const c = this.corta(p); if (!c) break; q = c; if (p.L.length >= D.cupo || p.avance >= D.largo) break } if (q) this.alCavar?.(p, q[0], q[1])
  }
  /** Un golpe de un taladro. Devuelve [dónde, qué mineral], o null si no cavó. */
  corta(p) {
    const { D } = this, a = this.punta(p, 0.12), d = { x: DIR[p.r][0], y: 0, z: DIR[p.r][1] }
    const m = this.t.material(a.x, a.y, a.z), fondo = this.fondoTunel(p), y0 = fondo(a.x, a.z), libre = [0.3, 0.9, 1.6].every((h) => this.t.valor(a.x, y0 + h, a.z) > 0.15), a1 = 1.04 + p.avance, { s, queda, roca } = this.t.tunel(p.x, p.y, p.z, d.x, d.z, a1 - 0.75, a1, 1.3, 0.05 * D.fuerza, this.libre?.() || (() => 9), fondo), punta = a.clone()
    if (roca) { p.roca = true; p.anda = false; return null } if (!queda || ++p.golpes > 30) { p.golpes = 0; p.avance = Math.min(D.largo, p.avance + 0.3); if (!libre && p.L.length < D.cupo && p.L.filter((u) => TIERRA.de.includes(u.t)).length < D.cupo / 2) p.L.push(this.ficha(esPiedra(a.x, a.y, a.z) ? 37 : 7, ESCOMBRO, punta)); if (libre) { p.t += D.cada * 0.7; return [punta, m] } }
    this.sumar(p, s, punta); return [punta, m]
  }
  /** Lo cavado va a la tolva, en pedazos */
  sumar(p, s, punta) { const { D } = this; for (const t in s) { const min = minimo(+t); p.resto[t] = (p.resto[t] || 0) + kgDe(s[t]) * D.rinde; while (p.resto[t] >= min && p.L.length < D.cupo) { const kg = Math.round(Math.min(p.resto[t], min * (1 + Math.random())) * 10) / 10; p.resto[t] = Math.max(0, p.resto[t] - kg); const u = this.ficha(+t, kg, punta); p.L.push(u); this.alSacar?.(+t) } } }
  /** El automático: su mena no se gasta */
  picar(p) {
    const { D } = this, m = p.mena; if (!m) return (p.dice = 'no tiene una mena adelante'); p.anda = true; p.dice = ''; const cada = 60 / porMinuto(m.t, D)
    for (p.t += PASO; p.t >= cada && p.L.length < D.cupo; p.t -= cada) { p.L.push(this.ficha(m.t, Math.round(minimo(m.t) * (1 + Math.random()) * D.rinde * 10) / 10, this.punta(p))); this.alSacar?.(m.t) } p.t = Math.min(p.t, cada)
  }

  // ---------- El secuencial se corre al costado ----------
  /** ¿Está al lado de una vía o una cinta? */
  enLinea(p, L = p.salidas) { return !!L?.some(([n]) => n.tipo === 'riel' || n.tipo === 'cintamina') }
  /** Para qué lado se va a correr: 1 derecha, -1 izquierda, 0 queda fijo. Lo elegido a mano manda; si no, para donde siga la línea. */
  ladoDe(p) {
    if (p.tipo !== 'taladro' || !this.enLinea(p)) return 0; if (p.lado !== null) return p.lado; if (p.vezL !== this.vezU) { p.vezL = this.vezU; p.ladoA = [1, -1].find((s) => !this.seguido(p, s).no) || 0 } return p.ladoA
  }
  /** El primer lugar sin cavar hacia un costado, siguiendo la línea: { i, k, y, n: a cuántas celdas, no }. Pasa por encima de otros taladros y saltea lo que ya se cavó. */
  seguido(p, s) {
    const d = DIR[(p.r + (s > 0 ? 1 : 3)) % 4], a = this.t.nivel(p.x, p.z, p.y), nivel = a && Math.abs(a.y - p.y) < 0.3, P = this.P?.(), T_ = []; let no = '', n = 1
    // A qué distancia hay otros taladros de la misma fila, y adónde están yendo
    for (const o of this.lista) if (o !== p && esTaladro(o.tipo) && Math.abs(o.y - p.y) < 1.5) for (const u of o.mueve?.k !== undefined ? [o, o.mueve] : [o]) { const x = u.i - p.i, z = u.k - p.k; if (Math.abs(x * d[1] - z * d[0]) < 2) T_.push(x * d[0] + z * d[1]) }
    for (; n <= LEJOS_T; n++) {
      const i = p.i + d[0] * n, k = p.k + d[1] * n, x = (i + 0.5) * C, z = (k + 0.5) * C, y = nivel ? this.t.nivel(x, z, p.y).y : p.y, h = this.estorba(i, k, y, true)
      if (!this.enLinea(p, this.alcanza({ i, k, y, r: p.r }))) { no = 'la vía o la cinta no sigue para ese costado'; break } if (h && h !== p && !esTaladro(h.tipo)) { no = 'hay algo en el camino hacia el costado'; break } if (this.t.bajoRoca(x, z)) { no = 'al costado hay roca madre'; break }
      if ((P && x > P.x0 - 0.45 && x < P.x1 + 0.45 && z > P.z0 - 0.95 && z < P.z1 + 0.5) || this.obra.cargas.some((o) => y > o.fondo - 0.6 && Math.abs((o.i + 1) * 0.5 - x) < 0.92 && Math.abs((o.k + 1) * 0.5 - z) < 0.92)) { no = 'al costado hay un elevador'; break }
      if (n < PASOS_T || T_.some((t) => Math.abs(t - n) < PASOS_T) || !this.quedaPor(p, x, y, z)) continue; return { i, k, x, y, z, n, no: '' }
    }
    return { i: p.i, k: p.k, x: p.x, y: p.y, z: p.z, n: 0, no: n > PASOS_T ? 'no queda lugar sin cavar para ese costado' : no }
  }
  /** ¿Queda para cavar en el túnel que saldría de ese lugar? */
  quedaPor(p, x, y, z) {
    const d = DIR[p.r]; let si = 0, n = 0; for (let a = 1.8; a < this.D.largo + 0.5; a += 0.8) { const X = x + d[0] * a, Z = z + d[1] * a; if (this.t.bajoRoca(X, Z)) break; n++; if (this.t.valor(X, y + 0.9 + this.t.corre(X, Z, { x, z }), Z) < 0) si++ } return si > 1 && si >= n * 0.15
  }
  /** Guarda la broca, se abre paso y va hasta el lugar nuevo */
  correrse(p) {
    const m = p.mueve, d = DIR[(p.r + (m.s > 0 ? 1 : 3)) % 4], L = m.n * C, libre = this.libre?.() || (() => 9); p.anda = true; p.dice = ''; if (p.avance > 0) { p.avance = Math.max(0, p.avance - PASO * 6); return }
    if (m.c < L + 0.6 && m.c < m.q + 1.1) { // cava de a poco, y espera a que se vea lo anterior
      if (this.ultCorte === this.n || p.lote?.listo === false) return; this.ultCorte = this.n; const f = this.fondoTunel(p), a = p.x + d[0] * (m.c + 0.6), b = p.z + d[1] * (m.c + 0.6), punta = new T.Vector3(a, f(a, b) + 0.8, b), t = this.t.material(a, punta.y, b), { s } = this.t.tunel(p.x, p.y, p.z, d[0], d[1], Math.max(0, m.c - 0.3), m.c + 0.75, 0, 9, libre, f); this.sumar(p, s, punta); m.c += 0.55; this.alCavar?.(p, punta, t); return
    }
    const x = p.x + d[0] * (m.q + 0.45), z = p.z + d[1] * (m.q + 0.45); if (libre(x, p.y + 0.8, z) < 0.35) { p.anda = false; p.dice = 'hay algo o alguien en el camino hacia el costado'; return }
    m.w = Math.min(1, (m.w || 0.1) + PASO * 1.5); m.q = Math.min(L, m.q + PASO * 0.7 * Math.max(1, Math.min(3, m.n / 3)) /* si va lejos, más rápido */ * Math.min(m.w, 0.15 + (L - m.q) / 0.6) /* arranca y frena de a poco */); if (m.q >= L && (m.fin = (m.fin || 0) + PASO) > 0.5 /* a que se lo vea llegar */) (this.llegan ||= []).push(p)
  }
  /** Los que terminaron de correrse quedan apoyados en su lugar nuevo, con todo adentro */
  apoyarCorridos() {
    for (const p of this.llegan.splice(0)) { if (p.fuera || !p.mueve) continue; const m = p.mueve, dato = this.dato(p); if (this.estorba(m.i, m.k, m.y, true)) { p.mueve = null; this.sucios.add(this.sector(p.i, p.k, p.y)); p.trabaL = undefined; continue } p.mueve = null; this.quitar(p); const n = this.poner('taladro', m.i, m.k, m.y, p.r, p.pagado, { L: dato.L, resto: dato.resto, lado: m.s, nom: p.nom }); this.alCorrer?.(p, n) }
  }

  // ---------- Luz ----------
  /** Cajas de donde sale la corriente: una por piso del elevador */
  fuentes(L, P) { this.cajas = L.filter((y) => y < -1).map((y) => ({ p: new T.Vector3(P.x1 + 0.2, y + 1.55, P.z0 - 0.17), o: new T.Vector3(P.x1 + 0.2, y + 1.6, P.z0 - 0.4), caja: true })); this.recablear() }
  ve(a, b) { const d = U.copy(b).sub(a), L = d.length(); if (L < 0.4) return true; d.divideScalar(L); const o = { x: a.x + d.x * 0.18, y: a.y + d.y * 0.18, z: a.z + d.z * 0.18 }, r = this.t.rayo(o, { x: d.x, y: d.y, z: d.z }, L - 0.36); return !r }
  /** De dónde se engancharía un foco puesto en p: lo más cerca que tenga corriente y se vea. Primero los que ya andan. */
  enganche(p, o, salvo) { let m = null, d = CABLE; for (const q of [...this.cajas, ...this.focos]) { if (q === salvo || (!q.caja && !q.luz)) continue; const L = q.p.distanceTo(p); if (L < d && this.ve(q.o, o)) { d = L; m = q } } return m }
  /** Por qué no llega el cable a un punto: la fuente más cercana (`q`), a cuánto está (`L`) y hasta qué parte del camino llega (`k`) */
  corte(p, o) { let m = null, L = 1e9; for (const q of [...this.cajas, ...this.focos]) if (q.caja || q.luz) { const l = q.p.distanceTo(p); if (l < L) { L = l; m = q } } if (!m) return null; const d = U.copy(o).sub(m.o), D = d.length() || 1, r = D > 0.4 && this.t.rayo(m.o, { x: d.x / D, y: d.y / D, z: d.z / D }, D); return { q: m, L, k: Math.min(1, CABLE / L, r ? r.d / D : 1), lejos: L > CABLE } }
  /** Marca de dónde puede salir el cable en el piso de esa altura. cam: los aros miran a la cámara. de: de dónde saldría ahora. null: nada */
  senalar(y, cam, de) {
    const m = this.aros; if (y === null) { if (m.visible) m.visible = false; return } let n = 0; for (const q of [...this.cajas, ...this.focos]) { if (n >= 40 || (!q.caja && !q.luz) || Math.abs(q.p.y - y) > 4) continue; const e = (q.caja ? 1.25 : 0.8) * (q === de ? 1.35 : 1); m.setMatrixAt(n, M.compose(q.p, cam.quaternion, S.set(e, e, e))); m.setColorAt(n++, K.set(q === de ? '#b8f59c' : LUZ)) } S.set(1, 1, 1)
    m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true
  }
  ponerFoco(p, n, pagado = 0, de = null) { const f = { tipo: 'foco', p: p.clone(), o: new T.Vector3(n.x, n.y, n.z).multiplyScalar(0.22).add(p), n: [n.x, n.y, n.z], pagado, de, luz: false, L: [], q: new T.Quaternion().setFromUnitVectors(EJE, V.set(n.x, n.y, n.z).normalize()) }; this.focos.push(f); if (!this.carga) this.recablear(); return f }
  recablear() {
    for (const f of this.focos) { f.luz = false; if (f.de && !f.de.caja && !this.focos.includes(f.de)) f.de = null; if (f.de?.caja) f.de = this.cajas.find((c) => Math.abs(c.p.y - f.de.p.y) < 0.1) || null }
    let cambia = true; while (cambia) { cambia = false; for (const f of this.focos) if (!f.luz && f.de && (f.de.caja || f.de.luz)) f.luz = cambia = true; if (cambia) continue; for (const f of this.focos) if (!f.luz) { const q = this.enganche(f.p, f.o, f); if (q) { f.de = q; f.luz = cambia = true; break } } }
    for (const f of this.focos) if (!f.luz) f.de = null; this.cable.geometry.dispose(); this.cable.geometry = hilos(this.focos.filter((f) => f.de).map((f) => [f.de.caja ? f.de.p : V2.copy(f.de.p).lerp(f.de.o, 0.25).clone(), f.p.clone().lerp(f.o, 0.25)]))
    const pon = (m, L, q) => { L.forEach((f, i) => m.setMatrixAt(i, M.compose(f.p, q(f), S.set(1, 1, 1)))); m.count = L.length; m.visible = L.length > 0; m.instanceMatrix.needsUpdate = true }; pon(this.mod.foco, this.focos, (f) => f.q); pon(this.mod.caja, this.hay ? this.cajas : [], () => Q.identity()); const c = new T.Color(); this.focos.forEach((f, i) => { this.vidrio.setMatrixAt(i, M.compose(V.set(...f.n).multiplyScalar(0.13).add(f.p), f.q, S.set(1, 1, 1))); this.vidrio.setColorAt(i, c.set(f.luz ? '#ffd9a0' : '#2a2420').multiplyScalar(f.luz ? 3.2 : 1)) }); this.vidrio.count = this.focos.length; this.vidrio.instanceMatrix.needsUpdate = true; if (this.vidrio.instanceColor) this.vidrio.instanceColor.needsUpdate = true
  }
  /** Los focos que perdieron la pared donde estaban */
  sueltos() { return this.focos.filter((f) => this.t.valor(f.p.x - f.n[0] * 0.14, f.p.y - f.n[1] * 0.14, f.p.z - f.n[2] * 0.14) > 0.13) }
  /** Los focos prendidos más cercanos, sin armar listas nuevas en cada cuadro */
  cercanos(p) { const L = this.focoL ||= [], N = this.luces.length; L.length = 0; for (const f of this.focos) { if (!f.luz) continue; const d = f.p.distanceTo(p); if (d >= 30 || (L.length === N && d >= L[N - 1].dl)) continue; f.dl = d; let i = Math.min(L.length, N - 1); for (; i > 0 && L[i - 1].dl > d; i--) L[i] = L[i - 1]; L[i] = f } return L }
  /** Hay seis luces de verdad: van a los focos más cercanos y pasan de uno a otro sin saltos */
  alumbrar(dt, p) {
    if (!this.hay) { for (const l of this.luces) l.intensity = 0; return } const L = this.cercanos(p), D = FOCOS[this.nivel.luzmina], faltan = L.filter((f) => !this.luces.some((l) => l.foco === f))
    for (const l of this.luces) { const si = l.foco && L.includes(l.foco); l.k = lim(l.k + (si ? dt * 4 : -dt * 6)); if (!si && l.k <= 0) { l.foco = faltan.shift() || null; if (l.foco) l.position.set(...l.foco.n).multiplyScalar(0.3).add(l.foco.p) } l.intensity = l.k * D.luz }
  }

  // Lo que pregunta un ramal (ver `ramales.js`)
  hueco(n) { return this.cabe(n) ? 'si' : n.tipo === 'cintamina' && n.L.at(-1).mov ? 'espera' : 'no' }
  derecho(p) { return p.va ? this.hueco(p.va) : p.baja ? (this.obra.recibe(p.baja, p.y) ? 'si' : 'no') : this.carroEn(p, this.autos || []) ? 'si' : 'no' }
  sigue(p) { return p.va?.tipo === 'cintamina' && !!p.va.L.at(-1)?.mov }
  sirve() { return true }
  porLado(p, u, x) { u.o = this.donde(p, u, new T.Vector3()); u.v = 0; this.meter(x.n, u, x.de) }
  /** El carro parado en la punta de una cinta */
  carroEn(p, carros) { return carros.find((c) => !c.lleno && Math.abs(c.pose.p.y - p.y) < 0.6 && c.distancia(p.x + DIR[p.r][0] * 0.75, p.y + 0.3, p.z + DIR[p.r][1] * 0.75) < 0.12) }

  // ---------- Marcha ----------
  paso(jug, carros) {
    if (this.llegan?.length) this.apoyarCorridos(); this.n++; this.fase = (this.fase + this.pasa) % 1; const al = this.n % 2, N = this.lista.length
    for (let i = 0; i < N; i++) {
      const p = this.lista[al ? i : N - 1 - i]; if (esTaladro(p.tipo)) { if (p !== this.salvo) this.perforar(p); continue } if (p.G) { this.repartir(p); continue } if (p.tipo !== 'cintamina') continue; const F = p.L; if (!F.length) continue
      if (p.bif) { this.autos = carros; pasoRamal(p, this); if (!F.length) continue }
      const va = !p.bif && p.filtro && aparta(p, F[0].t, LADO_Q) // se aparta por el costado
      if (!p.bif) for (let j = 0; j < F.length; j++) { const u = F[j], m = j ? F[j - 1].s - this.gap : va ? Math.max(0.5, u.s) : 1, s = Math.min(u.s + this.pasa, m); u.mov = s > u.s + 1e-6; if (s > u.s) u.s = s }
      const u = F[0], punta = () => { u.o = this.donde(p, u, new T.Vector3()); u.v = 0; F.shift() }; if (va) { const q = u.s >= 0.5 && p.lados.find((q) => porAca(p, op(q[1]), u.t) && this.cabe(q[0])); if (q) { punta(); this.meter(q[0], u, q[1]) } continue } if (u.s < 1) continue
      if (p.va) { if (!this.cabe(p.va)) continue; if (p.va.tipo === 'cintamina') F.shift(); else punta(); this.meter(p.va, u, op(p.r)) } else if (p.baja) { if (this.obra.recibe(p.baja, p.y)) { punta(); this.alElevador(p.baja, u); this.alPasar?.(u.o) } }
      else { const c = this.carroEn(p, carros); if (c) { punta(); this.alCarro?.(u, c) } }
    }
    for (const w of this.vagones) this.andarVagon(w, jug, carros)
  }
  /** Lo que se tira sobre una cinta o una vagoneta parada entra solo */
  recoger(carbon, enMano) {
    if (this.n % 5 || !(this.lista.length || this.vagones.length)) return; const B = carbon.lista
    for (let i = B.length - 1; i >= 0; i--) {
      const p = B[i]; if (!p.cuerpo || p.pose.p.y > -1 || p.dorm === undefined || enMano.includes(p)) continue; const q = p.pose.p; let o = this.en(Math.floor(q.x / C), Math.floor(q.z / C), q.y - 0.3, 0.5); if (o?.G || (o = o || this.en(Math.floor(q.x / C), Math.floor(q.z / C), q.y - ALTO_C, 0.4))?.G) { if (q.y < o.y + this.tapa(o) - 0.3) continue } else if (o?.tipo !== 'cintamina' || Math.abs(q.y - o.y - 0.4) > 0.2) o = this.vagones.find((w) => !w.anda && w.p.distanceTo(q) < 0.9 && Math.hypot(w.p.x - q.x, w.p.z - q.z) < 0.4 && q.y > w.p.y + 0.4)
      if (!o || !this.cabe(o)) continue; const v = p.cuerpo.linvel(); if (Math.hypot(v.x, v.y, v.z) > 3) continue; const u = this.ficha(p.tipo, p.kg, q); u.f = p.forma; u.q.copy(p.pose.q); this.meter(o, u); if (o.tipo === 'cintamina') u.s = Math.min(o.L.length > 1 ? o.L.at(-2).s - this.gap : 0.6, 0.5); carbon.quitar(p); this.alCaer?.(q)
    }
  }

  // ---------- Dibujo ----------
  sector(i, k, y) { return `${Math.floor(i / SECTOR)},${Math.floor(k / SECTOR)},${Math.floor(y / 6)}` }
  /** Los andamios van aparte y en partes más chicas: al cavar debajo de una vía solo se rehace lo que la sostiene */
  sectorBase(p) { return `${Math.floor(p.i / 4)},${Math.floor(p.k / 4)},${Math.floor(p.y / 6)}` }
  rehacerBases() {
    if (!this.flojos.size) return; const por = new Map([...this.flojos].map((s) => [s, []])); for (const s of this.flojos) { const m = this.bases.get(s); if (m) { this.vezF++; m.geometry.dispose(); this.bases.delete(s) } } for (const p of this.lista) if (p.tipo === 'riel' && p.alto) por.get(this.sectorBase(p))?.push(p); this.flojos.clear()
    for (const [s, L] of por) if (L.length) { const c = new Carpintero(1); for (const p of L) { if (p.hecho?.k !== p.clave) { const h = p.hecho = new Carpintero(p.i * 31 + p.k * 17 + 9); h.k = p.clave; for (const [a, b] of this.rutas(p).slice(0, p.con.size > 2 ? 2 : 1)) { const N = b === op(a) ? 2 : 5; andamio(h, Array.from({ length: N + 1 }, (_, i) => this.traza(p, a, b, i / N, new T.Vector3())), p.pies, p.patas) } h.cerrar() } c.sumar(p.hecho) } const m = c.malla(); this.entra(m, L); this.bases.set(s, m) }
  }
  /** La placa perdió todo (se reinició el controlador de video): los dibujos fijos se arman de nuevo, porque no queda copia */
  redibujar() { for (const p of this.lista) { this.sucios.add(this.sector(p.i, p.k, p.y)); if (p.alto) this.flojos.add(this.sectorBase(p)) } this.abierta = false }
  /** Un dibujo fijo nuevo: anota dónde está, para mostrarlo solo cuando se puede ver */
  entra(m, L) { m.geometry.computeBoundingSphere(); for (const a of Object.values(m.geometry.attributes)) a.onUpload(SOLTAR); m.parent = this.fijos; m.matrixAutoUpdate = false; m.pisos = [...new Set(L.map((p) => this.t.cual(p.x, p.z, p.y)))]; this.vezF++ }
  /** Deja solo lo que se puede ver (ver `Vista`) */
  mirar(vista) {
    if (vista.vez === this.vezV && this.vezF === this.antesF) return; this.vista = vista; this.vezV = vista.vez; this.antesF = this.vezF; const G = []
    for (const Z of [this.sectores, this.bases]) for (const m of Z.values()) { const { center: c, radius: r } = m.geometry.boundingSphere; if (m.pisos.some((n) => vista.de(c.x, c.y, c.z, r, n) === 2)) G.push(m) } this.fijos.children = G
  }
  /** Rehace los dibujos fijos (vías, armazones) de las partes que cambiaron */
  rehacer() {
    if (this.sucios.size || this.flojos.size) this.quieto = 0; else if (++this.quieto === 900) for (const p of this.lista) p.arm = p.hecho = null // hace rato que no se arma nada: las piezas sueltas ya están en los dibujos y ocupan mucha memoria
    this.rehacerBases()
    const abierta = this.abierta; this.abierta = true; if (!this.sucios.size) return; const sacar = (s) => { const m = this.sectores.get(s); if (m) { this.vezF++; m.geometry.dispose(); this.sectores.delete(s) } }, por = new Map(); for (const p of this.lista) { if (p.G) continue; const s = this.sector(p.i, p.k, p.y); if (this.sucios.has(s)) por.has(s) ? por.get(s).push(p) : por.set(s, [p]) } for (const s of this.sucios) if (!por.has(s)) sacar(s); this.sucios.clear()
    // Lo recién puesto se arma de a poco (un tramo largo son muchas piezas); hasta que un sector está completo sigue el dibujo de antes. Al abrir la partida, todo junto.
    const hasta = abierta ? performance.now() + 3 : Infinity
    for (const [s, L] of por) {
      if (L.some((p) => { if (p.mueve || (p === this.salvo && p.tipo === 'taladro')) return false; const h = p.arm; return this.armada(p) !== h && performance.now() > hasta /* se corta solo después de armar una: así siempre avanza */ })) { this.sucios.add(s); continue }
      sacar(s); const c = new Carpintero(700), H = L.filter((p) => !p.mueve && (p !== this.salvo || p.tipo !== 'taladro')).map((p) => this.armada(p)); if (!H.length) continue; c.lugar(H.reduce((n, h) => n + h.n, 0)); for (const h of H) c.sumar(h)
      const m = c.malla(); m.castShadow = true; this.entra(m, L); this.sectores.set(s, m)
    }
  }
  /** La geometría de una pieza. Queda guardada en ella (`arm`), y se arma de nuevo solo si cambió algo de lo que la define (`k`): así, tocar una no rehace las de al lado. */
  armada(p) {
    let k, arma; const camino = (a, b) => { const N = b === op(a) ? 2 : 5; return Array.from({ length: N + 1 }, (_, i) => this.traza(p, a, b, i / N, new T.Vector3())) }, dice = (P) => P.map((v) => `${v.x},${v.y},${v.z}`).join()
    if (esTaladro(p.tipo)) { k = [p.tipo, p.y, p.r, this.nivel.taladro].join(); arma = (c) => (p.tipo === 'automatico' ? cuerpoAuto : cuerpoTaladro)(c, p, p.r, this.nivel.taladro) }
    else if (p.con.size > 2) { const R = this.rutas(p), Ps = R.map((q) => camino(...q)); k = [p.y, ...R, ...Ps.map(dice)].join(); arma = (c) => { Ps.forEach((P, n) => tramoRiel(c, P, p.y, 2, n && R.length > 2 ? 'fuera' : n ? 'cruza' : '')); if (R.length > 2) palanca(c, p, [0, 1, 2, 3].find((d) => !p.con.has(d)), R[0]) } }
    else if (p.bif) { p.curva = op(p.r); const y = [this.borde(p, op(p.r)), p.y, this.borde(p, p.r)]; k = ['ramal', p.bif[0], p.r, ...y].join(); arma = (c) => ponerRamal(c, 'cinta-mina', p.bif[0], p.x, y, p.z, -p.r * Math.PI / 2) }
    else { const [a, b] = p.tipo === 'riel' ? this.lados(p) : [p.entra === 1 && !p.atrasDe ? this.ladoEntra(p) : op(p.r), p.r], P = camino(a, b), punta = p.tipo === 'riel' && p.con.size < 2 ? (p.con.has(a) ? 1 : p.con.has(b) ? -1 : 0) : 2; p.curva = a; k = [punta, dice(P)].join(); arma = (c) => (p.tipo === 'riel' ? tramoRiel : tramoCinta)(c, P, p.y, punta) }
    if (p.arm?.k !== k) { const c = p.arm = new Carpintero(0); c.R = semilla(p.i * 31 + p.k * 17 + 9); arma(c); c.cerrar(); c.k = k } return p.arm
  }
  ladoEntra(p) { for (let d = 0; d < 4; d++) { const q = this.vecino(p, d, 0.6); if (q && d !== p.r && ((q.tipo === 'cintamina' && q.va === p) || (esTaladro(q.tipo) && q.salidas?.some((s) => s[0] === p)))) return d } return op(p.r) }
  dibujar(a, dt, pon, cam) {
    this.rehacer(); this.menas.latir(dt); if (this.vista) this.mirar(this.vista); this.ojo.copy(cam); this.verSentido(this.marcada || null); const mas = this.pasa * a, lejos = (p, r = VER) => Math.abs(p.x - cam.x) > r || Math.abs(p.z - cam.z) > r || Math.abs(p.y - cam.y) > 9, m = this.mod, n = { corrido: 0, vagoneta: 0, broca: 0, varilla: 0, liston: 0, contenedor: 0, almacenmina: 0, relleno: 0 }
    const poner = (o, desde) => { if (o.tipo !== 'cintamina') return monton(this, o, pon, (u, n) => una(o, u, n), desde); for (const u of o.L) una(o, u, 0) }, vuela = (o) => volar(o, dt / VUELO), una = (o, u, n) => { this.donde(o, u, V, mas, n); if (u.v < 1) { u.v = Math.min(1, u.v + dt / VUELO); const k = facil(u.v); V.lerpVectors(u.o, W.copy(V), k); V.y += Math.sin(u.v * Math.PI) * 0.16 } pon(u.t, u.f, M.compose(V, u.q, S.setScalar(u.e))) }
    const fase = this.fase + mas + 1, corre = this.pasa * dt * 60; let f = 0
    for (const p of this.lista) {
      if (p.tipo === 'riel' || p.tipo === 'gruamina' || (p.tipo === 'taladro' && p === this.salvo)) continue; const lj = lejos(p)
      if (p.G) {
        if (lj && lejos(p, VER_MAQ)) { p.L.length = 0; continue } if (n[p.tipo] >= 120) continue; const chico = p.tipo === 'almacenmina'; Q.identity(); m[p.tipo].setMatrixAt(n[p.tipo]++, M.compose(V.set(p.x, p.y, p.z), Q, S.set(1, 1, 1))); if (p.n > (chico ? 16 : FILAS * FILAS)) { const h = this.alturaDe(p) - 0.06, e = chico ? 0.44 : 1; m.relleno.setMatrixAt(n.relleno++, M.compose(V.set(p.x, p.y + h / 2, p.z), Q, S.set(e, h, e))) } S.set(1, 1, 1)
        if (lj) { p.L.length = 0; continue } if (p.n) for (const o of this.capaDe(p)) pon(o.t, o.f, o.m); for (const u of p.L) una(p, u, 0); if (p.L.some((u) => u.v >= 1)) p.L = p.L.filter((u) => u.v < 1); S.set(1, 1, 1); continue
      }
       if (lj && lejos(p, esTaladro(p.tipo) ? VER_MAQ : VER_CINTA)) { vuela(p); continue } if (p.mueve) { p.mueve.v += (p.mueve.q - p.mueve.v) * Math.min(1, dt * 8); for (let j = 0; j < Math.min(p.L.length, A_LA_VISTA); j++) una(p, p.L[j], j) } else poner(p, lj && esTaladro(p.tipo) ? Math.min(p.L.length, A_LA_VISTA) - ENCIMA : 0); S.set(1, 1, 1)
      if (p.tipo === 'cintamina') { f = (fase - atraso(p, corre, LISTONES)) * LISTONES % 1; const ini = !p.entra, fin = p.va?.tipo !== 'cintamina', a0 = p.curva ?? op(p.r), gira = W2.set(1, 1, a0 === op(p.r) ? 1 : 1.45); for (let j = 0; j < LISTONES && n.liston < 2400; j++) { const s = (j + f) / LISTONES; if (s > 0.68 && p.bif?.[0] === 3) continue; const ya = this.borde(p, a0); this.traza(p, a0, p.r, s, V); V.y -= hunde(s, ini, fin); if (ya === p.y && this.borde(p, p.r) === ya && a0 === op(p.r)) { V.y += 0.292; m.liston.setMatrixAt(n.liston++, M.compose(V, Q.setFromAxisAngle(EJE, -p.r * Math.PI / 2), S)); continue }
        this.traza(p, a0, p.r, Math.min(1, s + 0.05), W).sub(this.traza(p, a0, p.r, Math.min(0.95, s), U)); Q.setFromEuler(EU.set(Math.asin(lim(W.y / (W.length() || 1), -1, 1)), Math.atan2(-W.x, -W.z), 0, 'YXZ')); V.y += 0.292; m.liston.setMatrixAt(n.liston++, M.compose(V, Q, gira)) } }
      else { const ox = this.corridoX(p), oz = this.corridoZ(p), oy = this.corridoY(p), gorda = p.tipo === 'automatico' ? 3.1 : 2.4; if (p.anda) p.gira += dt * 9; if (p.anda && p.mena && !lj && (p.suena = (p.suena || 0) + dt) > 0.6) { p.suena = 0; this.alPicar?.(p) } if (p.mueve && n.corrido < 12) m.corrido.setMatrixAt(n.corrido++, M.compose(V.set(p.x + ox, p.y + oy, p.z + oz), Q.setFromAxisAngle(EJE, -p.r * Math.PI / 2).multiply(BAJA.setFromAxisAngle(FRENTE, p.mueve.s * lim((p.mueve.q - p.mueve.v) * 0.35, 0, 0.07)) /* se inclina para donde va */), S.set(1, 1, 1))); if (p.mueve) this.patas(p, ox, oy, oz, m, n); Q.setFromAxisAngle(EJE, -p.r * Math.PI / 2); const tiembla = p.anda ? Math.sin(this.n * 1.7) * 0.004 : 0; this.punta(p, -0.42 + (p.anda ? 0.06 * Math.sin(p.gira * 1.3) : 0), V); V.y += tiembla; const largo = Math.max(0.05, p.avance + 0.1); Q.multiply(BAJA.setFromAxisAngle(LADO, Math.atan2(V.y - tiembla - p.y - 0.6, p.avance + 0.4))); V.x += ox; V.y += oy; V.z += oz; m.broca.setMatrixAt(n.broca++, M.compose(V, GIRO.setFromAxisAngle(FRENTE, p.gira).premultiply(Q), S.set(gorda, gorda, 1.3))); V.set(p.x + ox + DIR[p.r][0] * 0.2, p.y + oy + 0.6 + tiembla, p.z + oz + DIR[p.r][1] * 0.2); m.varilla.setMatrixAt(n.varilla++, M.compose(V, Q, S.set(1, 1, largo))); S.set(1, 1, 1) }
    }
    for (const w of this.vagones) { const lj = lejos(w.p); if (lj && lejos(w.p, VER_MAQ)) { vuela(w); continue } const p = w.p; w.ver ||= new T.Vector3(); w.ver.lerpVectors(w.p0, p, a); const b = w.p; w.p = w.ver; poner(w, lj ? w.L.length - ENCIMA : 0); S.set(1, 1, 1); m.vagoneta.setMatrixAt(n.vagoneta++, M.compose(w.ver, w.q, S)); w.p = b }
    for (const k in n) { m[k].count = n[k]; m[k].visible = n[k] > 0; if (n[k]) { m[k].instanceMatrix.clearUpdateRanges(); m[k].instanceMatrix.addUpdateRange(0, n[k] * 16); m[k].instanceMatrix.needsUpdate = true } } this.alumbrar(dt, cam)
  }
  /** Hacia dónde lleva una cinta: la que se está por poner o una que ya está. null: nada */
  rumbo(p, r) { this.flecha.visible = !!p; if (p) { this.flecha.position.set(p.x, p.y + 0.42, p.z); this.flecha.rotation.y = -r * Math.PI / 2 } }
  /** Muestra lo que se está por poner. null: nada. de: de dónde sale el cable de un foco. corte: si no llega, desde dónde y hasta qué parte (lo que falta va en rojo). */
  previa(tipo, p, r = 0, bien = true, n = null, de = null, corte = null, bif = null) {
    this.rumbo((tipo === 'cintamina' && !bif) || tipo === 'gruamina' ? p : null, r); if (tipo === 'gruamina') this.flecha.position.y += 0.75; this.fanM.cintamina.geometry = this.ramales[bif ? bif[0] : 0]; verFlechas(this.salen3, bif, C, 0.42)
    this.fan.visible = !!tipo; this.fanCable.visible = !!de || !!corte; this.fanCorte.visible = !!corte; this.tunel.visible = tipo === 'taladro'; this.poste.visible = tipo === 'riel' && p.alto > TACO; if (!tipo) return; if (this.poste.visible) this.poste.scale.y = p.alto; if (tipo === 'taladro') { const d = DIR[r]; this.tunel.position.set(p.x + d[0] * 0.6, p.y + 0.02, p.z + d[1] * 0.6); this.tunel.rotation.y = -r * Math.PI / 2; this.tunel.scale.z = Math.max(0.05, this.alcance(p.x, p.y, p.z, r)) } this.fan.position.set(p.x, p.y + 0.01, p.z); n ? this.fan.quaternion.setFromUnitVectors(EJE, V.set(n.x, n.y, n.z).normalize()) : this.fan.quaternion.setFromAxisAngle(EJE, -r * Math.PI / 2); for (const t in this.fanM) this.fanM[t].visible = t === tipo
    this.matFan.color.set(bien ? '#8fd07a' : '#e0604a'); if (de) { this.fanCable.geometry.dispose(); this.fanCable.geometry = hilos([[de.p, new T.Vector3().copy(p)]]) }
    if (corte) { const a = corte.q.p, b = new T.Vector3().copy(p), c = a.clone().lerp(b, corte.k); for (const [m, x, y] of [[this.fanCable, a, c], [this.fanCorte, c, b]]) { m.geometry.dispose(); m.geometry = hilos([[x, y]], 0.02) } }
  }

  // ---------- Guardado ----------
  datos() { const d = (n) => Math.round(n * 1000) / 1000, id = new Map(this.lista.map((p, i) => [p, i])), fi = new Map(this.focos.map((p, i) => [p, i])); return { P: this.lista.map((p) => [p.tipo, p.i, p.k, d(p.y), p.r, p.pagado, this.dato(p)]), V: this.vagones.map((w) => [id.get(w.riel), w.pagado, this.dato(w)]), F: this.focos.map((f) => [f.p.toArray().map(d), f.n.map(d), f.pagado, f.de ? (f.de.caja ? -1 - this.cajas.indexOf(f.de) : fi.get(f.de)) : null]) } }
  /** Lo que lleva adentro y cómo está una pieza: para guardarla o cambiarla de lugar */
  dato(p) { const d = (n) => Math.round(n * 1000) / 1000, L = p.L.map((u) => (p.tipo === 'cintamina' ? [u.t, u.kg, d(u.s), u.de] : [u.t, u.kg])); return p.tipo === 'vagoneta' ? { a: p.a, b: p.b, s: d(p.s), anda: p.anda, modo: p.modo, sale: p.sale, junta: d(p.junta || 0) || undefined, L } : { ...(p.tipo === 'gruamina' && datoBrazo(p)), con: [...p.con], ag: p.ag || undefined, filtro: p.filtro || undefined, por: p.por || undefined, nom: p.nom || undefined, uso: p.uso || undefined, bif: p.bif || undefined, sen: p.sen, G: p.G, L: p.G ? [] : L, avance: p.avance && d(p.avance), resto: p.resto, lado: p.lado ?? undefined } }
  cargar(D) { if (!D) return; this.carga = true; for (const [t, i, k, y, r, p, mas] of D.P) if (MINA[t]) this.poner(t, i, k, y, r, p, mas, false); this.carga = false; this.unir(); for (const [i, p, mas] of D.V) if (this.lista[i]) this.ponerVagon(this.lista[i], p, mas); this.carga = true; for (const [p, n, pag] of D.F) this.ponerFoco(new T.Vector3(...p), { x: n[0], y: n[1], z: n[2] }, pag); D.F.forEach((q, i) => { if (q[3] !== null) this.focos[i].de = q[3] < 0 ? this.cajas[-1 - q[3]] || null : this.focos[q[3]] }); this.carga = false; this.recablear() }
}
const LADO_Q = (q) => op(q[1])
const K = new T.Color(), W2 = new T.Vector3(), V2 = new T.Vector3(), EU = new T.Euler(), w_lleno = (t, w) => w.L.length >= t.tope(w)
const semilla = (s) => () => { s = (s * 16807 + 11) % 2147483647; return s / 2147483647 }
/** Cables que cuelgan entre pares de puntos, en una sola malla */
function hilos(L, r = 0.011) {
  const P = [], N = 10; for (const [a, b] of L) { const D = a.distanceTo(b), cae = 0.05 + D * 0.055, pts = []; for (let i = 0; i <= N; i++) { const s = i / N; pts.push(new T.Vector3().lerpVectors(a, b, s)); pts[i].y -= Math.sin(s * Math.PI) * cae } const t = b.clone().sub(a).normalize(), u = Math.abs(t.y) > 0.95 ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 1, 0).cross(t).normalize(), w = t.clone().cross(u), an = [0, 1, 2].map((k) => u.clone().multiplyScalar(Math.cos(k * 2.094) * r).addScaledVector(w, Math.sin(k * 2.094) * r)); for (let i = 0; i < N; i++) for (let k = 0; k < 3; k++) { const q = (k + 1) % 3, A = pts[i], B = pts[i + 1], p = (o, e) => P.push(o.x + e.x, o.y + e.y, o.z + e.z); p(A, an[k]); p(A, an[q]); p(B, an[q]); p(A, an[k]); p(B, an[q]); p(B, an[k]) } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); if (P.length) g.computeVertexNormals(); return g
}
