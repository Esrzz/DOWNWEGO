// Lo que se arma adentro de la mina: rieles con vagonetas, cintas, taladros fijos y focos con cable.
// Va en una cuadrícula de 0,8 m; cada pieza guarda su altura, así los caminos suben y bajan con el terreno.
// Los minerales de adentro son fichas, como en el galpón (`obra.js`), y los dibuja Carbon.
import * as T from 'three'
import { R, GR, PASO } from './fisica.js'
import { TRAMO as C, MINA, VAGONETAS, CINTAS_MINA, TALADROS, FOCOS, CABLE } from './datos.js'
import { MAT } from './modelos.js'
import { Carpintero } from './galpon.js'
import { hash3, lim } from './ruido.js'
import { kgDe } from './carbon.js'
import { esMineral } from './terreno.js'
import { modeloVagoneta, tramoRiel, tramoCinta, cuerpoTaladro, modeloBroca, modeloFoco, modeloCaja } from './modelos-mina.js'
export const DIR = [[0, -1], [1, 0], [0, 1], [-1, 0]]
const M2 = C / 2, GAP = 0.25, LISTONES = 6, VUELO = 0.25, SUBE = 0.28, SECTOR = 8, LUCES = 6, VER = 17
const V = new T.Vector3(), W = new T.Vector3(), U = new T.Vector3(), Q = new T.Quaternion(), S = new T.Vector3(1, 1, 1), M = new T.Matrix4(), EJE = new T.Vector3(0, 1, 0), FRENTE = new T.Vector3(0, 0, -1), GIRO = new T.Quaternion()
const op = (d) => (d + 2) % 4, facil = (t) => t * t * (3 - 2 * t)

export class Tendido {
  constructor(f, escena, terreno, obra) {
    Object.assign(this, { f, escena, t: terreno, obra }); this.lista = []; this.celdas = new Map(); this.porCol = new Map(); this.vagones = []; this.focos = []; this.cajas = []; this.sectores = new Map(); this.sucios = new Set(); this.n = 0; this.fase = 0; this.luces = []; this.nivel = { vagonetas: 1, cintamina: 1, taladro: 1, luzmina: 1 }; this.ojo = new T.Vector3()
    const inst = (g, max, mat = MAT) => { const m = new T.InstancedMesh(g, mat, max); m.count = 0; m.visible = false; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; escena.add(m); return m }, geo = (c) => c.malla().geometry
    this.mod = { vagoneta: inst(geo(modeloVagoneta()), 80), broca: inst(geo(modeloBroca()), 80), varilla: inst(new Carpintero(5).tabla(0, 0, -0.5, 0.07, 0.07, 1, '#7d8086', { info: [0.35, 0.8, 0], torcido: 0 }).malla().geometry, 80), foco: inst(geo(modeloFoco()), 300), caja: inst(geo(modeloCaja()), 20), liston: inst(new Carpintero(9).tabla(0, 0, 0, 0.42, 0.018, 0.1, '#3a302a', { torcido: 0.3, info: [0.8, 0.1, 0] }).malla().geometry, 1200) }
    this.vidrio = new T.InstancedMesh(new T.IcosahedronGeometry(0.052, 1), new T.MeshBasicMaterial({ color: '#fff', fog: false }), 300); this.vidrio.count = 0; this.vidrio.frustumCulled = false; escena.add(this.vidrio)
    this.cable = new T.Mesh(new T.BufferGeometry(), new T.MeshStandardMaterial({ color: '#15110f', roughness: 0.7 })); this.cable.frustumCulled = false; escena.add(this.cable)
    // Vista previa
    this.matFan = new T.MeshBasicMaterial({ color: '#8fd07a', transparent: true, opacity: 0.45, depthWrite: false, fog: false }); this.fan = new T.Group(); this.fanM = {}; const p0 = { x: 0, z: 0, y: 0, r: 0 }
    const de = { riel: (() => { const c = new Carpintero(3); tramoRiel(c, [V.clone().set(0, 0, M2), new T.Vector3(), new T.Vector3(0, 0, -M2)]); return geo(c) })(), cintamina: (() => { const c = new Carpintero(3); tramoCinta(c, [new T.Vector3(0, 0, M2), new T.Vector3(), new T.Vector3(0, 0, -M2)]); return geo(c) })(), vagoneta: this.mod.vagoneta.geometry, taladro: (() => { const c = new Carpintero(3); cuerpoTaladro(c, p0, 0, 0); return geo(c) })(), foco: this.mod.foco.geometry }
    for (const t in de) this.fan.add(this.fanM[t] = new T.Mesh(de[t], this.matFan)); this.fanCable = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({ color: '#ffd37a', fog: false, transparent: true, opacity: 0.8 })); this.fanCable.frustumCulled = false; this.fan.visible = this.fanCable.visible = false; escena.add(this.fan, this.fanCable)
    terreno.ocupa = (x, y, z) => { const L = this.celdas.get(Math.floor(x / C) + ',' + Math.floor(z / C)); return !!L && L.some((p) => y > p.y - 0.03 && y < p.y + 1.05) }
  }
  mejorar(e) {
    const n = this.nivel; for (const k in n) n[k] = Math.max(1, e[k] || 0); this.pasa = CINTAS_MINA[n.cintamina].rapidez / C * PASO
    const N = e.luzmina ? LUCES : 0; while (this.luces.length < N) { const l = new T.PointLight('#ffdfae', 0, 10, 1.5); l.foco = null; l.k = 0; this.escena.add(l); this.luces.push(l) } while (this.luces.length > N) this.escena.remove(this.luces.pop()); if (this.hay !== N) { this.hay = N; this.recablear() }
    for (const l of this.luces) l.distance = FOCOS[n.luzmina].largo
  }

  // ---------- Lugar ----------
  en(i, k, y, m = 1.1) { return this.celdas.get(i + ',' + k)?.find((p) => Math.abs(p.y - y) < m) || null }
  vecino(p, d, m = 0.5) { return this.en(p.i + DIR[d][0], p.k + DIR[d][1], p.y, m) }
  /** Altura del piso en una columna, cerca de y */
  piso(x, z, y) { for (const h of [0.9, 0.45, 0.15]) if (this.t.valor(x, y + h, z) > 0.02) { const r = this.t.rayo({ x, y: y + h, z }, { x: 0, y: -1, z: 0 }, h + 1.6); if (r) return r.p.y } return null }
  /** El elevador de carga que toma lo que se le entrega desde un punto, o null */
  monta(x, z, y, m) { return this.obra.cargas.find((o) => Math.abs(o.fondo - y) < 1 && Math.abs((o.i + 1) * 0.5 - x) < m && Math.abs((o.k + 1) * 0.5 - z) < m) || null }
  /** Dónde y a qué altura iría una pieza: { i, k, x, y, z, no }. no: por qué no se puede. antes: la pieza que se viene trazando. */
  lugar(tipo, i, k, y0, antes, { elev, jug, carro }) {
    const x = (i + 0.5) * C, z = (k + 0.5) * C, h = this.piso(x, z, y0); if (h === null) return { i, k, x, y: y0, z, no: 'Ahí no hay piso' }
    const u = antes || DIR.map((_, d) => this.en(i + DIR[d][0], k + DIR[d][1], h, 0.5)).find((q) => q?.tipo === tipo), y = u ? (Math.abs(h - u.y) < 0.12 ? u.y : u.y + lim(h - u.y, -SUBE, SUBE)) : h, q = { i, k, x, y, z, no: '' }, P = elev.P, p = jug.pose.p, L = Math.hypot(p.x - x, p.z - z)
    if (this.en(i, k, y)) q.no = 'Ya hay algo ahí'; else if (y > -1) q.no = 'Esto se arma adentro de la mina'
    else if (x > P.x0 - 0.45 && x < P.x1 + 0.45 && z > P.z0 - 0.95 && z < P.z1 + 0.5) q.no = 'Taparía el elevador'
    else if (this.obra.cargas.some((o) => y > o.fondo - 0.6 && Math.abs((o.i + 1) * 0.5 - x) < 0.92 && Math.abs((o.k + 1) * 0.5 - z) < 0.92)) q.no = 'Está el elevador de carga'
    else if (Math.abs(h - y) > 0.6) q.no = 'Hay mucho desnivel: emparejá antes el piso con la rastra'
    else if (this.t.valor(x, y + 0.6, z) < 0.02) q.no = 'Falta lugar: cavá un poco más'
    else if (this.t.trabaAsiento(x, y, z)) q.no = 'Asoma una veta o roca: sacala antes'
    else if (tipo !== 'riel' && Math.abs(p.y - 0.78 - y) < 1.2 && L < (tipo === 'taladro' ? 0.62 : 0.3)) q.no = 'Estás parado ahí'
    else if (tipo !== 'riel' && carro && Math.abs(carro.pose.p.y - y) < 1 && carro.distancia(x, y + 0.2, z) < 0.3) q.no = 'Está el carro'
    return q
  }

  // ---------- Poner y sacar ----------
  poner(tipo, i, k, y, r, pagado = 0, mas = {}, asienta = true) {
    const p = { tipo, i, k, y, r, x: (i + 0.5) * C, z: (k + 0.5) * C, pagado, L: [], cols: [], con: new Set(mas.con || []) }; this.lista.push(p); const c = i + ',' + k; this.celdas.has(c) ? this.celdas.get(c).push(p) : this.celdas.set(c, [p])
    if (tipo === 'taladro') Object.assign(p, { avance: mas.avance || 0, t: 0, resto: mas.resto || {}, golpes: 0, gira: 0, dice: '' }); for (const u of mas.L || []) { const q = this.ficha(u[0], u[1]); if (tipo === 'cintamina') { q.s = u[2]; q.de = u[3] } p.L.push(q) }
    if (asienta) this.t.asentar(p.x, y, p.z); this.chocar(p); this.unir(p); return p
  }
  chocar(p) {
    const caja = (x, y, z, a, b, c) => { Q.setFromAxisAngle(EJE, -p.r * Math.PI / 2); V.set(x, y, z).applyQuaternion(Q); const q = this.f.mundo.createCollider(R.ColliderDesc.cuboid(a / 2, b / 2, c / 2).setTranslation(p.x + V.x, p.y + V.y, p.z + V.z).setRotation(Q).setFriction(0.8).setCollisionGroups(GR.fijo)); p.cols.push(q); this.porCol.set(q.handle, p) }
    if (p.tipo === 'cintamina') caja(0, 0.16, 0, 0.5, 0.32, 0.78); if (p.tipo === 'taladro') caja(0, 0.42, 0.04, 0.56, 0.84, 0.7)
  }
  quitar(p) {
    if (p.tipo === 'foco') { this.focos.splice(this.focos.indexOf(p), 1); this.recablear(); return } if (p.tipo === 'vagoneta') { this.vagones.splice(this.vagones.indexOf(p), 1); this.porCol.delete(p.cols[0].handle); this.f.mundo.removeRigidBody(p.cuerpo); return }
    this.lista.splice(this.lista.indexOf(p), 1); const c = p.i + ',' + p.k, L = this.celdas.get(c).filter((q) => q !== p); L.length ? this.celdas.set(c, L) : this.celdas.delete(c); for (const q of p.cols) { this.porCol.delete(q.handle); this.f.mundo.removeCollider(q, true) }
    if (p.tipo === 'riel') for (const d of p.con) this.vecino(p, d)?.con.delete(op(d)); this.unir(p)
  }
  /** Une dos rieles vecinos. Cada riel tiene a lo sumo dos uniones: las vías son líneas o círculos. */
  enlazar(a, b) { const d = DIR.findIndex(([x, z]) => a.i + x === b.i && a.k + z === b.k); if (d < 0 || Math.abs(a.y - b.y) > 0.5) return false; if (a.con.has(d) && b.con.has(op(d))) return true; if (a.con.size > 1 || b.con.size > 1) return false; a.con.add(d); b.con.add(op(d)); this.unir(a); this.unir(b); return true }
  /** Un riel puesto con un solo clic se une a las puntas que tenga al lado, primero las que siguen su rumbo */
  enlazarSolo(p) { for (const d of [p.r, op(p.r), (p.r + 1) % 4, (p.r + 3) % 4]) { const q = this.vecino(p, d); if (q?.tipo === 'riel' && p.con.size < 2 && q.con.size < 2) this.enlazar(p, q) } }
  girar(p, r) { if (p.r === r) return; p.r = r; for (const u of p.L) if (u.de === r) u.de = op(r); this.unir(p) }
  /** Lados por los que pasa un riel: los unidos y, si es una punta, el de enfrente */
  lados(p) { const [a, b] = p.con; return a === undefined ? [op(p.r), p.r] : [a, b ?? op(a)] }
  /** Altura del borde de una pieza hacia un lado */
  borde(p, d) { const q = p.tipo === 'riel' ? (p.con.has(d) ? this.vecino(p, d) : null) : this.vecino(p, d); return q && q.tipo === p.tipo && (p.tipo === 'riel' || (p.r === d ? q.r !== op(d) : q.r === op(d))) ? (p.y + q.y) / 2 : p.y }
  /** Punto del recorrido de una pieza, del lado a al lado b. s: 0 a 1 */
  traza(p, a, b, s, out) {
    const A = DIR[a], B = DIR[b], ya = this.borde(p, a), yb = this.borde(p, b), y = s < 0.5 ? ya + (p.y - ya) * s * 2 : p.y + (yb - p.y) * (s * 2 - 1); if (b === op(a)) return out.set(p.x + B[0] * M2 * (2 * s - 1), y, p.z + B[1] * M2 * (2 * s - 1))
    const f = s * Math.PI / 2, u = Math.cos(f), w = Math.sin(f); return out.set(p.x + M2 * (A[0] * (1 - w) + B[0] * (1 - u)), y, p.z + M2 * (A[1] * (1 - w) + B[1] * (1 - u)))
  }
  /** Después de un cambio: a dónde entrega cada pieza y qué vías son una sola */
  unir(p) {
    if (p) for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) this.sucios.add(this.sector(p.i + a, p.k + b, p.y)); if (this.carga) return
    for (const q of this.lista) { q.entra = 0; q.comp = null; q.atrasDe = false } for (const q of this.lista) if (q.tipo === 'cintamina') { const n = this.vecino(q, q.r, 0.6); q.va = n && n.tipo !== 'taladro' && !(n.tipo === 'cintamina' && n.r === op(q.r)) ? n : null; if (q.va) { q.va.entra++; if (q.va.r === q.r) q.va.atrasDe = true } q.baja = q.va ? null : this.monta(q.x + DIR[q.r][0] * C, q.z + DIR[q.r][1] * C, q.y, 0.95) }
    for (const q of this.lista) if (q.tipo === 'taladro') { q.salidas = []; for (const d of [op(q.r), (q.r + 1) % 4, (q.r + 3) % 4]) { const n = this.vecino(q, d, 0.6); if (n && (n.tipo === 'riel' || (n.tipo === 'cintamina' && n.r !== op(d)))) { q.salidas.push([n, op(d)]); n.entra++ } } q.baja = this.monta(q.x, q.z, q.y, 1.75) }
    for (const q of this.lista) if (q.tipo === 'riel') q.baja = this.monta(q.x, q.z, q.y, 1.75)
    for (const q of this.lista) if (q.tipo === 'riel' && !q.comp) { const c = { L: [], ciclo: true, bajan: 0, suben: 0 }, pila = [q]; q.comp = c; while (pila.length) { const a = pila.pop(); c.L.push(a); if (a.con.size < 2) c.ciclo = false; if (a.baja) c.bajan++; if (a.entra) c.suben++; for (const d of a.con) { const n = this.vecino(a, d); if (n && !n.comp) { n.comp = c; pila.push(n) } } } }
  }
  /** Al cambiar los elevadores: saca lo que quedó en el medio. Devuelve las piezas para reintegrar. */
  chocan(P) { const L = this.lista.filter((p) => this.obra.cargas.some((o) => p.y > o.fondo - 0.6 && Math.abs((o.i + 1) * 0.5 - p.x) < 0.92 && Math.abs((o.k + 1) * 0.5 - p.z) < 0.92) || (p.x > P.x0 - 0.45 && p.x < P.x1 + 0.45 && p.z > P.z0 - 0.95 && p.z < P.z1 + 0.5)), v = this.vagones.filter((w) => L.includes(w.riel)); return [...v, ...L] }

  // ---------- Fichas ----------
  ficha(t, kg, desde) { const u = this.obra.ficha(t, kg, desde); u.s = 0; return u }
  tope(p) { return p.tipo === 'vagoneta' ? VAGONETAS[this.nivel.vagonetas].cupo : p.tipo === 'taladro' ? TALADROS[this.nivel.taladro].cupo : 1 }
  /** El vagón parado que junta en un riel, o null */
  junta(p) { return this.vagones.find((w) => w.riel === p && !w.anda && w.modo === 'llenar' && w.L.length < this.tope(w)) || null }
  cabe(p) { if (p.tipo === 'vagoneta') return !w_lleno(this, p) && !p.anda; if (p.tipo === 'cintamina') return !p.L.length || p.L.at(-1).s >= GAP; if (p.tipo === 'riel') return !!this.junta(p); return false }
  meter(p, u, lado) { if (p.tipo === 'riel') p = this.junta(p); if (!p || !this.cabe(p)) return false; if (p.tipo === 'cintamina') { u.s = 0; u.de = lado === undefined || lado === p.r ? op(p.r) : lado; u.mov = true } p.L.push(u); return true }
  alElevador(o, u) { if (!this.obra.cabe(o, true)) return false; return this.obra.meter(o, u, 0, true) }
  proximo(p) { return p.tipo === 'cintamina' || (p.tipo === 'vagoneta' && p.anda) ? null : p.L.at(-1) || null }
  sacar(p) { return p.L.pop() }
  donde(p, u, out, mas = 0) {
    if (p.tipo === 'cintamina') { this.traza(p, u.de, p.r, Math.min(1, u.s + (u.mov ? mas : 0)), out); out.y += 0.31 + 0.085 * u.e; return out }
    const n = p.L.indexOf(u), j = (k) => (hash3(n, k, 5) - 0.5) * 0.05
    if (p.tipo === 'taladro') return out.set((n % 3 - 1) * 0.15 + j(1), 0.86 + (n / 9 | 0) * 0.1, 0.05 + ((n / 3 | 0) % 3) * 0.13 + j(2)).applyQuaternion(Q.setFromAxisAngle(EJE, -p.r * Math.PI / 2)).add(V2.set(p.x, p.y, p.z))
    return out.set((n % 3 - 1) * 0.15 + j(1), 0.36 + (n / 12 | 0) * 0.125 + j(2) * 0.4, (((n / 3 | 0) % 4) - 1.5) * 0.17 + j(3)).applyQuaternion(p.q).add(p.p)
  }

  // ---------- Vagonetas ----------
  /** Por qué no se puede poner una vagoneta en un riel, o '' */
  trabaVagon(p) { if (!p || p.tipo !== 'riel') return 'Las vagonetas van sobre los rieles'; if (p.comp.L.length < 2) return 'Hacé más larga la vía'; const V_ = this.vagones.filter((w) => w.riel.comp === p.comp); if (!p.comp.ciclo && V_.length) return 'En una vía con puntas anda una sola vagoneta. En círculo entran más.'; if (V_.length && V_.length + 1 > p.comp.L.length / 3) return 'No entran más vagonetas en esta vía'; return V_.some((w) => Math.hypot(w.p.x - p.x, w.p.z - p.z) < 1.3) ? 'Ya hay una vagoneta ahí' : '' }
  ponerVagon(riel, pagado = 0, mas = {}) {
    const [a, b] = this.lados(riel), w = { tipo: 'vagoneta', riel, a: mas.a ?? a, b: mas.b ?? b, s: mas.s ?? 0.5, v: 0, anda: !!mas.anda, modo: mas.modo || 'llenar', manda: false, t: 0, pagado, L: (mas.L || []).map((u) => this.ficha(u[0], u[1])), p: new T.Vector3(), q: new T.Quaternion(), p0: new T.Vector3(), cols: [], n: 0 }
    this.vagones.push(w); this.situar(w); w.p0.copy(w.p); w.cuerpo = this.f.mundo.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(w.p.x, w.p.y, w.p.z).setRotation(w.q)); const c = this.f.mundo.createCollider(R.ColliderDesc.cuboid(0.27, 0.28, 0.4).setTranslation(0, 0.38, 0).setFriction(0.8).setCollisionGroups(GR.fijo), w.cuerpo); w.cols.push(c); this.porCol.set(c.handle, w); return w
  }
  situar(w) { this.traza(w.riel, w.a, w.b, w.s, w.p); this.traza(w.riel, w.a, w.b, Math.max(0, w.s - 0.25), V); this.traza(w.riel, w.a, w.b, Math.min(1, w.s + 0.25), W); W.sub(V); if (W.lengthSq() > 1e-6) { const g = Math.atan2(-W.x, -W.z), i = Math.asin(lim(W.y / W.length(), -1, 1)); w.q.setFromEuler(EU.set(i, g, 0, 'YXZ')) } }
  vuelta(w) { [w.a, w.b] = [w.b, w.a]; w.s = 1 - w.s }
  /** ¿Es una parada para lo que está haciendo? */
  parada(w, p = w.riel) { return w.modo === 'vaciar' ? !!p.baja : p.entra > 0 }
  hayParada(w) { const c = w.riel.comp; return w.modo === 'vaciar' ? c.bajan > 0 : c.suben > 0 }
  arrancar(w) { const c = w.riel.comp; if (c.L.length < 2 || (c.ciclo && !this.hayParada(w))) return false; if (!w.riel.con.has(w.b)) this.vuelta(w); w.anda = true; w.t = 0; return true }
  /** Pasa por el medio de un riel: ¿para? */
  medio(w) { if (this.parada(w)) return true; if (w.riel.con.has(w.b)) return false; if (this.hayParada(w)) { this.vuelta(w); return false } return true }
  andarVagon(w, jug, carro) {
    w.p0.copy(w.p); w.t += PASO; const d = VAGONETAS[this.nivel.vagonetas]
    if (!w.anda) {
      w.v = 0; if (w.modo === 'vaciar') { if (!w.L.length) { w.modo = 'llenar'; w.t = 0; w.va = true } else if (w.riel.baja) { if (w.t > 0.1 && this.obra.cabe(w.riel.baja, true)) { w.t = 0; const u = w.L.at(-1); u.o = this.donde(w, u, new T.Vector3()); u.v = 0; w.L.pop(); this.alElevador(w.riel.baja, u); this.alPasar?.(w.p) } } else if (this.hayParada(w)) w.va = true }
      else if (w.manda || w.L.length >= d.cupo) { if (w.L.length) { w.modo = 'vaciar'; w.t = 0; w.va = true } w.manda = false } else if (!this.parada(w) && this.hayParada(w) && !w.L.length) w.va = true
      if (w.va && w.t > 0.6 && w.L.every((u) => u.v >= 1)) { w.va = false; if (this.arrancar(w)) this.alVagon?.('sale', w) } return
    }
    const largo = w.b === op(w.a) ? C : M2 * Math.PI / 2; let libre = true; this.traza(w.riel, w.a, w.b, Math.min(1, w.s + 0.1), V).sub(w.p); if (V.lengthSq() < 1e-8) V.copy(FRENTE).applyQuaternion(w.q); V.setY(0).normalize()
    const cerca = (p, r) => { const x = p.x - w.p.x, z = p.z - w.p.z, a = x * V.x + z * V.z, l = Math.abs(x * V.z - z * V.x); return Math.abs(p.y - w.p.y) < 1.5 && a > -0.45 && a < 0.62 + r && l < 0.3 + r * 0.7 }
    if (cerca(jug.pose.p, 0.4) || (carro && cerca(carro.pose.p, 0.75))) libre = false; for (const o of this.vagones) if (o !== w && cerca(o.p, 0.75)) libre = false; w.traba = !libre
    // Frena antes de una parada
    let tope = d.v * (w.L.length ? 0.85 : 1); const aMedio = w.s < 0.5 ? (0.5 - w.s) * largo : 9; if (aMedio < 0.5 && (this.parada(w) || !w.riel.con.has(w.b))) tope = Math.min(tope, Math.sqrt(2 * 2.2 * aMedio) + 0.12); w.v = libre ? Math.min(tope, w.v + 1.4 * PASO) : Math.max(0, w.v - 8 * PASO)
    const s0 = w.s; w.s += w.v * PASO / largo
    if (s0 < 0.5 && w.s >= 0.5) { const s = w.s; w.s = 0.5; if (this.medio(w)) { w.anda = false; w.v = 0; w.t = 0; this.alVagon?.('para', w) } else w.s = w.s === 0.5 ? s : w.s }
    if (w.s >= 1) { const n = this.vecino(w.riel, w.b); if (!n || !w.riel.con.has(w.b)) { w.s = 1; w.anda = false } else { const a = op(w.b), [p, q] = this.lados(n); w.riel = n; w.a = a; w.b = p === a ? q : p; w.s -= 1; w.n++; this.alVagon?.('junta', w) } }
    this.situar(w); w.cuerpo.setNextKinematicTranslation(w.p); w.cuerpo.setNextKinematicRotation(w.q)
  }

  // ---------- Taladros ----------
  /** Punta de la broca, en el mundo */
  punta(p, mas = 0, out = new T.Vector3()) { const d = DIR[p.r]; return out.set(p.x + d[0] * (0.62 + p.avance + mas), p.y + 0.6, p.z + d[1] * (0.62 + p.avance + mas)) }
  perforar(p) {
    const D = TALADROS[this.nivel.taladro]; p.anda = false; for (const [n, lado] of p.salidas || []) if (p.L.length && p.L.at(-1).v >= 1 && this.n % 12 === 0 && this.cabe(n)) { const u = p.L.at(-1); u.o = this.donde(p, u, new T.Vector3()); u.v = 0; p.L.pop(); this.meter(n, u, lado) } if (p.baja && p.L.length && p.L.at(-1).v >= 1 && this.n % 12 === 0 && this.obra.cabe(p.baja, true)) { const u = p.L.at(-1); u.o = this.donde(p, u, new T.Vector3()); u.v = 0; p.L.pop(); this.alElevador(p.baja, u) }
    if (p.L.length >= D.cupo) return (p.dice = 'lleno: vacialo o ponele una cinta al lado'); if (p.avance >= D.largo) return (p.dice = 'llegó a su largo: armalo más adelante'); if (p.dice === 'roca') return
    p.anda = true; p.dice = ''; p.t += PASO; if (p.t < D.cada) return; p.t = 0; const a = this.punta(p, 0.12), d = { x: DIR[p.r][0], y: 0, z: DIR[p.r][1] }
    if (this.t.valor(a.x, a.y, a.z) > 0.05) { p.avance = Math.min(D.largo, p.avance + 0.3); p.t = D.cada * 0.7; return } const m = this.t.material(a.x, a.y, a.z); if (m === 2) { p.dice = 'roca'; return }
    const mina = esMineral(m), s = this.t.cavar(a.x, a.y, a.z, 0.46, 0.4, mina ? Math.min(0.4, 0.05 * D.fuerza) : 0.12, () => p.y + 0.02, d), punta = a.clone(); if (this.t.valor(a.x, a.y, a.z) > 0.02 || ++p.golpes > 30) { p.golpes = 0; p.avance = Math.min(D.largo, p.avance + (mina ? 0.1 : 0.16)) }
    for (const t in s) { const min = +t > 4 && +t !== 22 ? 0.8 : 2; p.resto[t] = (p.resto[t] || 0) + kgDe(s[t]); while (p.resto[t] >= min && p.L.length < D.cupo) { const kg = Math.round(Math.min(p.resto[t], min * (1 + Math.random())) * 10) / 10; p.resto[t] = Math.max(0, p.resto[t] - kg); const u = this.ficha(+t, kg, punta); p.L.push(u); this.alSacar?.(+t) } }
    this.alCavar?.(p, punta, m)
  }

  // ---------- Luz ----------
  /** Cajas de donde sale la corriente: una por piso del elevador */
  fuentes(L, P) { this.cajas = L.filter((y) => y < -1).map((y) => ({ p: new T.Vector3(P.x1 + 0.2, y + 1.55, P.z0 - 0.17), o: new T.Vector3(P.x1 + 0.2, y + 1.6, P.z0 - 0.4), caja: true })); this.recablear() }
  ve(a, b) { const d = U.copy(b).sub(a), L = d.length(); if (L < 0.4) return true; d.divideScalar(L); const o = { x: a.x + d.x * 0.18, y: a.y + d.y * 0.18, z: a.z + d.z * 0.18 }, r = this.t.rayo(o, { x: d.x, y: d.y, z: d.z }, L - 0.36); return !r }
  /** De dónde se engancharía un foco puesto en p: lo más cerca que tenga corriente y se vea. Primero los que ya andan. */
  enganche(p, o, salvo) { let m = null, d = CABLE; for (const q of [...this.cajas, ...this.focos]) { if (q === salvo || (!q.caja && !q.luz)) continue; const L = q.p.distanceTo(p); if (L < d && this.ve(q.o, o)) { d = L; m = q } } return m }
  ponerFoco(p, n, pagado = 0, de = null) { const f = { tipo: 'foco', p: p.clone(), o: new T.Vector3(n.x, n.y, n.z).multiplyScalar(0.22).add(p), n: [n.x, n.y, n.z], pagado, de, luz: false, L: [], q: new T.Quaternion().setFromUnitVectors(EJE, V.set(n.x, n.y, n.z).normalize()) }; this.focos.push(f); if (!this.carga) this.recablear(); return f }
  recablear() {
    for (const f of this.focos) { f.luz = false; if (f.de && !f.de.caja && !this.focos.includes(f.de)) f.de = null; if (f.de?.caja) f.de = this.cajas.find((c) => Math.abs(c.p.y - f.de.p.y) < 0.1) || null }
    let cambia = true; while (cambia) { cambia = false; for (const f of this.focos) if (!f.luz && f.de && (f.de.caja || f.de.luz)) f.luz = cambia = true; if (cambia) continue; for (const f of this.focos) if (!f.luz) { const q = this.enganche(f.p, f.o, f); if (q) { f.de = q; f.luz = cambia = true; break } } }
    for (const f of this.focos) if (!f.luz) f.de = null; this.cable.geometry.dispose(); this.cable.geometry = hilos(this.focos.filter((f) => f.de).map((f) => [f.de.caja ? f.de.p : V2.copy(f.de.p).lerp(f.de.o, 0.25).clone(), f.p.clone().lerp(f.o, 0.25)]))
    const pon = (m, L, q) => { L.forEach((f, i) => m.setMatrixAt(i, M.compose(f.p, q(f), S.set(1, 1, 1)))); m.count = L.length; m.visible = L.length > 0; m.instanceMatrix.needsUpdate = true }; pon(this.mod.foco, this.focos, (f) => f.q); pon(this.mod.caja, this.luces.length ? this.cajas : [], () => Q.identity()); const c = new T.Color(); this.focos.forEach((f, i) => { this.vidrio.setMatrixAt(i, M.compose(V.set(...f.n).multiplyScalar(0.13).add(f.p), f.q, S.set(1, 1, 1))); this.vidrio.setColorAt(i, c.set(f.luz ? '#ffd9a0' : '#2a2420').multiplyScalar(f.luz ? 3.2 : 1)) }); this.vidrio.count = this.focos.length; this.vidrio.instanceMatrix.needsUpdate = true; if (this.vidrio.instanceColor) this.vidrio.instanceColor.needsUpdate = true
  }
  /** Los focos que perdieron la pared donde estaban */
  sueltos() { return this.focos.filter((f) => this.t.valor(f.p.x - f.n[0] * 0.14, f.p.y - f.n[1] * 0.14, f.p.z - f.n[2] * 0.14) > 0.13) }
  /** Hay seis luces de verdad: van a los focos más cercanos y pasan de uno a otro sin saltos */
  alumbrar(dt, p) {
    if (!this.luces.length) return; const L = this.focos.filter((f) => f.luz).map((f) => [f.p.distanceTo(p), f]).filter((q) => q[0] < 30).sort((a, b) => a[0] - b[0]).slice(0, this.luces.length).map((q) => q[1]), D = FOCOS[this.nivel.luzmina], faltan = L.filter((f) => !this.luces.some((l) => l.foco === f))
    for (const l of this.luces) { const si = l.foco && L.includes(l.foco); l.k = lim(l.k + (si ? dt * 4 : -dt * 6)); if (!si && l.k <= 0) { l.foco = faltan.shift() || null; if (l.foco) l.position.set(...l.foco.n).multiplyScalar(0.3).add(l.foco.p) } l.intensity = l.k * D.luz }
  }

  // ---------- Marcha ----------
  paso(jug, carro) {
    this.n++; this.fase = (this.fase + this.pasa) % 1; const al = this.n % 2, N = this.lista.length
    for (let i = 0; i < N; i++) {
      const p = this.lista[al ? i : N - 1 - i]; if (p.tipo === 'taladro') { this.perforar(p); continue } if (p.tipo !== 'cintamina') continue; const F = p.L; if (!F.length) continue
      for (let j = 0; j < F.length; j++) { const u = F[j], m = j ? F[j - 1].s - GAP : 1, s = Math.min(u.s + this.pasa, m); u.mov = s > u.s + 1e-6; if (u.mov) u.s = s }
      const u = F[0]; if (u.s < 1) continue; const punta = () => { u.o = this.donde(p, u, new T.Vector3()); u.v = 0; F.shift() }
      if (p.va) { if (!this.cabe(p.va)) continue; if (p.va.tipo === 'cintamina') F.shift(); else punta(); this.meter(p.va, u, op(p.r)) } else if (p.baja) { if (this.obra.cabe(p.baja, true)) { punta(); this.alElevador(p.baja, u); this.alPasar?.(u.o) } }
      else if (carro && !carro.lleno && Math.abs(carro.pose.p.y - p.y) < 0.6 && carro.distancia(p.x + DIR[p.r][0] * 0.75, p.y + 0.3, p.z + DIR[p.r][1] * 0.75) < 0.12) { punta(); this.alCarro?.(u) }
    }
    for (const w of this.vagones) this.andarVagon(w, jug, carro)
  }
  /** Lo que se tira sobre una cinta o una vagoneta parada entra solo */
  recoger(carbon, enMano) {
    if (this.n % 5 || !(this.lista.length || this.vagones.length)) return; const B = carbon.lista
    for (let i = B.length - 1; i >= 0; i--) {
      const p = B[i]; if (!p.cuerpo || p.pose.p.y > -1 || p.dorm === undefined || enMano.includes(p)) continue; const q = p.pose.p; let o = this.en(Math.floor(q.x / C), Math.floor(q.z / C), q.y - 0.3, 0.5); if (o?.tipo !== 'cintamina' || Math.abs(q.y - o.y - 0.4) > 0.2) o = this.vagones.find((w) => !w.anda && w.p.distanceTo(q) < 0.9 && Math.hypot(w.p.x - q.x, w.p.z - q.z) < 0.4 && q.y > w.p.y + 0.4)
      if (!o || !this.cabe(o)) continue; const v = p.cuerpo.linvel(); if (Math.hypot(v.x, v.y, v.z) > 3) continue; const u = this.ficha(p.tipo, p.kg, q); u.f = p.forma; u.q.copy(p.pose.q); this.meter(o, u); if (o.tipo === 'cintamina') u.s = Math.min(o.L.length > 1 ? o.L.at(-2).s - GAP : 0.6, 0.5); carbon.quitar(p); this.alCaer?.(q)
    }
  }

  // ---------- Dibujo ----------
  sector(i, k, y) { return `${Math.floor(i / SECTOR)},${Math.floor(k / SECTOR)},${Math.floor(y / 6)}` }
  /** Rehace los dibujos fijos (vías, armazones) de las partes que cambiaron */
  rehacer() {
    if (!this.sucios.size) return; for (const s of this.sucios) { const m = this.sectores.get(s); if (m) { this.escena.remove(m); m.geometry.dispose(); this.sectores.delete(s) } } const por = new Map(); for (const p of this.lista) { const s = this.sector(p.i, p.k, p.y); if (this.sucios.has(s)) por.has(s) ? por.get(s).push(p) : por.set(s, [p]) } this.sucios.clear()
    for (const [s, L] of por) {
      const c = new Carpintero(700); for (const p of L) { c.R = semilla(p.i * 31 + p.k * 17 + 9); if (p.tipo === 'taladro') { cuerpoTaladro(c, p, p.r, this.nivel.taladro); continue } const [a, b] = p.tipo === 'riel' ? this.lados(p) : [p.entra === 1 && !p.atrasDe ? this.ladoEntra(p) : op(p.r), p.r], N = b === op(a) ? 2 : 5, P = []; for (let i = 0; i <= N; i++) P.push(this.traza(p, a, b, i / N, new T.Vector3())); p.curva = a; (p.tipo === 'riel' ? tramoRiel : tramoCinta)(c, P, p.y, p.tipo === 'riel' && p.con.size < 2 ? (p.con.has(a) ? 1 : p.con.has(b) ? -1 : 0) : 2) }
      const m = c.malla(); m.castShadow = true; m.geometry.computeBoundingSphere(); this.escena.add(m); this.sectores.set(s, m)
    }
  }
  ladoEntra(p) { for (let d = 0; d < 4; d++) { const q = this.vecino(p, d, 0.6); if (q && d !== p.r && ((q.tipo === 'cintamina' && q.va === p) || (q.tipo === 'taladro' && q.salidas?.some((s) => s[0] === p)))) return d } return op(p.r) }
  dibujar(a, dt, pon, cam) {
    this.rehacer(); this.ojo.copy(cam); const mas = this.pasa * a, lejos = (p) => Math.abs(p.x - cam.x) > VER || Math.abs(p.z - cam.z) > VER || Math.abs(p.y - cam.y) > 9, m = this.mod, n = { vagoneta: 0, broca: 0, varilla: 0, liston: 0 }
    const poner = (o) => { for (const u of o.L) { this.donde(o, u, V, mas); if (u.v < 1) { u.v = Math.min(1, u.v + dt / VUELO); const k = facil(u.v); V.lerpVectors(u.o, W.copy(V), k); V.y += Math.sin(u.v * Math.PI) * 0.16 } pon(u.t, u.f, M.compose(V, u.q, S.setScalar(u.e))) } }, vuela = (o) => { for (const u of o.L) if (u.v < 1) u.v = Math.min(1, u.v + dt / VUELO) }
    const f = (this.fase + mas) * LISTONES % 1
    for (const p of this.lista) {
      if (p.tipo === 'riel') continue; if (lejos(p)) { vuela(p); continue } poner(p); S.set(1, 1, 1)
      if (p.tipo === 'cintamina') for (let j = 0; j < LISTONES && n.liston < 1200; j++) { const s = (j + f) / LISTONES, a0 = p.curva ?? op(p.r); this.traza(p, a0, p.r, s, V); this.traza(p, a0, p.r, Math.min(1, s + 0.05), W).sub(this.traza(p, a0, p.r, Math.min(0.95, s), U)); Q.setFromEuler(EU.set(Math.asin(lim(W.y / (W.length() || 1), -1, 1)), Math.atan2(-W.x, -W.z), 0, 'YXZ')); V.y += 0.292; m.liston.setMatrixAt(n.liston++, M.compose(V, Q, S)) }
      else { if (p.anda) p.gira += dt * 9; Q.setFromAxisAngle(EJE, -p.r * Math.PI / 2); const tiembla = p.anda ? Math.sin(this.n * 1.7) * 0.004 : 0; this.punta(p, -0.42 + (p.anda ? 0.06 * Math.sin(p.gira * 1.3) : 0), V); V.y += tiembla; const largo = Math.max(0.05, p.avance + 0.1); m.broca.setMatrixAt(n.broca++, M.compose(V, GIRO.setFromAxisAngle(FRENTE, p.gira).premultiply(Q), S)); V.set(p.x + DIR[p.r][0] * 0.2, p.y + 0.6 + tiembla, p.z + DIR[p.r][1] * 0.2); m.varilla.setMatrixAt(n.varilla++, M.compose(V, Q, S.set(1, 1, largo))); S.set(1, 1, 1) }
    }
    for (const w of this.vagones) { if (lejos(w.p)) { vuela(w); continue } const p = w.p; w.ver ||= new T.Vector3(); w.ver.lerpVectors(w.p0, p, a); const b = w.p; w.p = w.ver; poner(w); S.set(1, 1, 1); m.vagoneta.setMatrixAt(n.vagoneta++, M.compose(w.ver, w.q, S)); w.p = b }
    for (const k in n) { m[k].count = n[k]; m[k].visible = n[k] > 0; if (n[k]) { m[k].instanceMatrix.clearUpdateRanges(); m[k].instanceMatrix.addUpdateRange(0, n[k] * 16); m[k].instanceMatrix.needsUpdate = true } } this.alumbrar(dt, cam)
  }
  /** Muestra lo que se está por poner. null: nada. de: de dónde sale el cable de un foco. */
  previa(tipo, p, r = 0, bien = true, n = null, de = null) {
    this.fan.visible = !!tipo; this.fanCable.visible = !!de; if (!tipo) return; this.fan.position.set(p.x, p.y + 0.01, p.z); n ? this.fan.quaternion.setFromUnitVectors(EJE, V.set(n.x, n.y, n.z).normalize()) : this.fan.quaternion.setFromAxisAngle(EJE, -r * Math.PI / 2); for (const t in this.fanM) this.fanM[t].visible = t === tipo
    this.matFan.color.set(bien ? '#8fd07a' : '#e0604a'); if (de) { this.fanCable.geometry.dispose(); this.fanCable.geometry = hilos([[de.p, new T.Vector3().copy(p)]]) }
  }

  // ---------- Guardado ----------
  datos() { const d = (n) => Math.round(n * 1000) / 1000, id = new Map(this.lista.map((p, i) => [p, i])), fi = new Map(this.focos.map((p, i) => [p, i])); return { P: this.lista.map((p) => [p.tipo, p.i, p.k, d(p.y), p.r, p.pagado, { con: [...p.con], L: p.L.map((u) => (p.tipo === 'cintamina' ? [u.t, u.kg, d(u.s), u.de] : [u.t, u.kg])), avance: p.avance && d(p.avance), resto: p.resto }]), V: this.vagones.map((w) => [id.get(w.riel), w.pagado, { a: w.a, b: w.b, s: d(w.s), anda: w.anda, modo: w.modo, L: w.L.map((u) => [u.t, u.kg]) }]), F: this.focos.map((f) => [f.p.toArray().map(d), f.n.map(d), f.pagado, f.de ? (f.de.caja ? -1 - this.cajas.indexOf(f.de) : fi.get(f.de)) : null]) } }
  cargar(D) { if (!D) return; this.carga = true; for (const [t, i, k, y, r, p, mas] of D.P) if (MINA[t]) this.poner(t, i, k, y, r, p, mas, false); this.carga = false; this.unir(); for (const [i, p, mas] of D.V) if (this.lista[i]) this.ponerVagon(this.lista[i], p, mas); this.carga = true; for (const [p, n, pag] of D.F) this.ponerFoco(new T.Vector3(...p), { x: n[0], y: n[1], z: n[2] }, pag); D.F.forEach((q, i) => { if (q[3] !== null) this.focos[i].de = q[3] < 0 ? this.cajas[-1 - q[3]] || null : this.focos[q[3]] }); this.carga = false; this.recablear() }
}
const V2 = new T.Vector3(), EU = new T.Euler(), w_lleno = (t, w) => w.L.length >= t.tope(w)
const semilla = (s) => () => { s = (s * 16807 + 11) % 2147483647; return s / 2147483647 }
/** Cables que cuelgan entre pares de puntos, en una sola malla */
function hilos(L) {
  const P = [], N = 10, r = 0.011; for (const [a, b] of L) { const D = a.distanceTo(b), cae = 0.05 + D * 0.055, pts = []; for (let i = 0; i <= N; i++) { const s = i / N; pts.push(new T.Vector3().lerpVectors(a, b, s)); pts[i].y -= Math.sin(s * Math.PI) * cae } const t = b.clone().sub(a).normalize(), u = Math.abs(t.y) > 0.95 ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 1, 0).cross(t).normalize(), w = t.clone().cross(u), an = [0, 1, 2].map((k) => u.clone().multiplyScalar(Math.cos(k * 2.094) * r).addScaledVector(w, Math.sin(k * 2.094) * r)); for (let i = 0; i < N; i++) for (let k = 0; k < 3; k++) { const q = (k + 1) % 3, A = pts[i], B = pts[i + 1], p = (o, e) => P.push(o.x + e.x, o.y + e.y, o.z + e.z); p(A, an[k]); p(A, an[q]); p(B, an[q]); p(A, an[k]); p(B, an[q]); p(B, an[k]) } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); if (P.length) g.computeVertexNormals(); return g
}
