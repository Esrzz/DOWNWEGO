// Quien crea la sala. Su partida es la de todos: acá pasa todo de verdad y a los demás se les cuenta.
// Lo que pide un invitado corre con los mismos métodos del juego: `como` pone por un momento sus manos, su mochila y su mirada en lugar de las propias.
import * as T from 'three'
import { esTaladro, MINERALES, OBRA, MINA, RED, PIEZAS, esParte, nivelDe, precioDe, herramienta } from '../datos.js'
import { Inventario, partesDe } from '../inventario.js'
import { Pose, PASO } from '../fisica.js'
import { ALTO } from '../jugador.js'
import { enGalpon } from '../galpon.js'
import { valorDe, esMaquina, soloDe } from '../obra.js'
import { TECLAS } from '../opciones.js'
import { revisar } from '../aspecto.js'
import { Reparto } from './modelos.js'
import { Senal, Lazo, crearSala, PORQUE, PASAJERO, TOPE } from './sala.js'
import { Pluma, Lector, Hora, Freno, apretar, comprimir, num, ent, punto, nombreOk } from './paquetes.js'
import { LARGO, TRAZABLES, rumboA } from '../trazado.js'
import { ramalDe, porDe } from '../ramales.js'
import { esBrazo } from '../brazos.js'
import { M, F, EN_MANO, ACCIONES, FASE, empacar, desempacar } from './protocolo.js'
import { ponerPose, leerPose, poseDe } from './pose.js'
import { Compa, latir } from './gente.js'
import { marcas, abrirSala } from './puerta.js'
import { miCodigo, CODIGO } from './amigos.js'
/** Lo que es de cada jugador y no de la partida */
const PROPIO = ['jug', 'cam', 'manos', 'inv', 'mochila', 'partes', 'conParte', 'fijo', 'llevo', 'mira', 'armando', 'parte', 'rumbo', 'guion', 'tramo', 'trazo', 'cuenta', 'mueve', 'borra', 'saca', 'salidas', 'tE', 'apuntada', 'antesParte', 'fijoP', 'tVende', 'via', 'falta', 'puede', 'dondeV', 'dondeC', 'dondeT', 'largoT', 'viaja', 'rumboW', 'plano', 'ultPlano', 'cava', 'modos', 'gacho', 'apreta', 'apreta2', 'avisoMochila', 'avisoRoca', 'tLleno', 'tTope', 'tPiedra', 'verModo', 'repetir', 'ui', 'op', 'enBanco', 'jugando', 'sinCaptura', 'tecla', 'hist']
/** Ruidos de una acción que también oyen los que están cerca, y los que son solo para quien la hizo */
const RUIDOS = ['pala', 'tierra', 'pica', 'carbon', 'quiebre', 'roca', 'madera', 'pison', 'rasca', 'martillo', 'desarma', 'clavar', 'antorcha', 'agarrar', 'guarda', 'piedra', 'sogaToma', 'sogaSuelta', 'palanca', 'prende'], SUYOS = ['compra', 'no', 'boton', 'llena', 'hallazgo', 'tope', 'sogaCorta'], OYE = 18, VE = 26, GUARDADOS = 12
const r3 = (n) => Math.round(n * 1000) / 1000, v3 = (p) => [r3(p.x), r3(p.y), r3(p.z)], q4 = (q) => [r3(q.x), r3(q.y), r3(q.z), r3(q.w)], corto = (a) => a.map((v) => (typeof v === 'number' ? r3(v) : v && typeof v === 'object' ? { x: r3(v.x), y: r3(v.y), z: r3(v.z) } : v)), nada = () => {}

/** Si una pieza de la mina sigue como cuando se hizo su firma. Son miles y se miran diez veces por segundo: así casi nunca hay que armar el texto. */
const igual = (o) => { let c = 0; for (const d of o.con) c = c * 5 + d + 1; const q = o.fA ||= []; if (o.firma !== undefined && o.tipo !== 'gruamina' /* lo que se le elige no está acá */ && !o.filtro && !o.bif && !o.nom && !o.uso && !q[5] && q[0] === o.r && q[1] === o.pagado && q[2] === c && q[3] === o.ag && q[4] === o.y && q[6] === o.sen && q[7] === o.lado) return true; q[0] = o.r; q[1] = o.pagado; q[2] = c; q[3] = o.ag; q[4] = o.y; q[5] = !!(o.filtro || o.bif || o.nom || o.uso); q[6] = o.sen; q[7] = o.lado; return false }
let nf = 0 // número de cada mineral de adentro de las máquinas

export class Anfitrion {
  constructor(juego, sala, nombre) {
    Object.assign(this, { J: juego, codigo: sala.codigo, llave: sala.llave, nombre, gente: new Map(), n: 0, cosas: new Map(), copias: new Map(), llevados: juego.llevo, actor: null, dentro: 0, nuevos: [], tP: 0, tC: 0, tD: 0, tN: 0, tick: 0, estado: 'abriendo' }); this.enPausa = ''
  }
  get jugadores() { return [{ n: 0, nombre: this.nombre, yo: true, jefe: true, jug: this.J.jug, am: miCodigo() }, ...[...this.gente.values()].filter((g) => g.listo).map((g) => ({ n: g.n, nombre: g.nombre, via: g.via, ms: g.ms, jug: g.jug, am: g.am }))] }
  /** Cada 2 segundos se mide a todos y se le cuenta a todos */
  async pings() { const L = [...this.gente.values()].filter((g) => g.listo); await Promise.all(L.map(async (g) => { g.ms = await g.lazo.ping() })); this.todos({ k: 'ping', L: L.map((g) => [g.n, g.ms]) }) }

  // ---------- Abrir y cerrar ----------
  /** Abre la sala. Desde la portada, todavía sin mina: `montar` la une a la partida. */
  abrir() {
    const J = this.J; J.sala = this; this.marcar(); if (J.terreno) { this.montar(); this.corre = true }
    return new Promise((ok, mal) => { this.alListo = ok; this.alMal = mal; this.llamar() })
  }
  marcar() { marcas.pon('mia', { codigo: this.codigo, llave: this.llave, nombre: this.nombre, ranura: this.montada ? this.J.ranura : undefined }) }
  /** La mina ya está: les manda la partida a los que esperaban en la sala */
  montar() {
    if (this.montada) return; const J = this.J; this.montada = true; J.juntos = this; J.obra.alEntrar = J.tendido.alEntrar = (o, u) => { if (!u.id && u.v < 1 && this.gente.size) this.nuevos.push([o, u]) }; this.marcar(); J.terreno.avisa = new Set(); this.enganchar(); this.parar = latir(J); this.ordenar(); this.enPausa = 'La sala sigue abierta: los demás juegan mientras tanto'
    for (const g of this.gente.values()) if (g.hola) { g.antes = true; this.oye(g, empacar(g.hola)) } this.verSala()
  }
  // ---------- La sala, antes de jugar ----------
  get quienes() { return [...this.gente.values()].filter((g) => g.hola) }
  /** Los que todavía no pusieron Listo */
  get faltan() { return this.quienes.filter((g) => !g.pronto).map((g) => g.nombre) }
  /** [número, nombre, cómo viene (`FASE`)] */
  get fases() { return [[0, this.nombre, this.montada ? 3 : this.carga ? 2 : 1, miCodigo()], ...this.quienes.map((g) => [g.n, g.nombre, g.listo ? 3 : this.carga ? 2 : g.pronto ? 1 : 0, g.am])] }
  verSala() { const m = { k: 'sala', L: this.fases }; if (!this.corre) for (const g of this.quienes) this.dile(g, m); if (this.carga && this.montada && !this.corre) this.J.ui.espera(this.fases.map(([, n, f]) => [n, FASE[f], f === 3]), () => this.arrancar()); this.alCambiar?.() }
  /** El anfitrión eligió la partida: empiezan a cargar todos */
  empezar() { this.carga = true; this.verSala() }
  /** Espera a que hayan cargado los que estaban en la sala */
  adentro() { this.J.ui.cargando('Esperando a que carguen todos…'); return new Promise((ok) => { this.alEstar = ok; this.verSala(); this.revisar() }) }
  revisar() { if (this.alEstar && !this.quienes.some((g) => g.antes && !g.listo)) this.arrancar() }
  arrancar() { const f = this.alEstar; if (!f) return; this.alEstar = null; this.corre = true; this.J.ui.espera(null); this.todos({ k: 'arranca' }); f() }
  llamar(vez = 0) {
    this.senal = new Senal(this.codigo, { llave: this.llave }, (m) => { if (m.k === 'sala') { vez = 0; this.estado = 'abierta'; this.siguen(); this.alListo?.(); this.alListo = this.alMal = null; this.alCambiar?.() } else if (m.k === 'entra') this.entra(m); else if (m.k === 'va') this.gente.get(m.de)?.lazo.oye(m.d); else if (m.k === 'sale') { const g = this.gente.get(m.n); if (g && !g.lazo.abierto) this.sacar(g); else this.siguen() } }, (por) => {
      if (this.cerrada) return; if (this.alMal && !PASAJERO.has(por)) { const f = this.alMal; this.alMal = null; this.cerrar(); return f(new Error(PORQUE[por] || PORQUE.red)) }
      if (!PASAJERO.has(por) && por !== 'mucho') { this.estado = 'sin puerta'; this.alCambiar?.(); if (!this.gente.size) { this.cerrar(); this.J.ui.aviso(PORQUE[por] || 'Se cerró la sala') } else this.J.ui.aviso('La sala quedó cerrada para los que quieran entrar: los que están siguen jugando'); return }
      this.estado = 'reconectando'; this.alCambiar?.(); this.tLlama = setTimeout(() => this.llamar(vez + 1), Math.min(8000, 1000 * 2 ** vez)) // los que ya están siguen jugando: la conexión con ellos es aparte
    })
  }
  /** Qué lugares están ocupados aunque el Worker ya no los vea: que no se los dé a otro */
  siguen() { this.senal?.di({ k: 'sigue', L: [...this.gente.values()].filter((g) => g.lazo.abierto).map((g) => g.n) }) }
  async cerrar() {
    if (this.cerrada) return; this.cerrada = true; clearTimeout(this.tLlama); marcas.pon('mia', null); this.senal?.di({ k: 'cierra' }); for (const g of [...this.gente.values()]) { this.dile(g, { k: 'chau' }); this.sacar(g, true) }
    const J = this.J; J.sala = null; if (!this.montada) { this.alCambiar?.(); await new Promise((ok) => setTimeout(ok, 300)); return this.senal?.cerrar() } this.parar?.(); this.soltar(); J.juntos = J.gente = null; J.tendido.otros = null; J.terreno.avisa = null; for (const c of J.carros) c.yo = null; if (J.ant.ajena) J.ant.lleva = null; J.guardar(); this.alCambiar?.(); await new Promise((ok) => setTimeout(ok, 300)); this.senal?.cerrar()
  }
  /** Escucha lo que pasa en el juego para contárselo a los demás */
  enganchar() {
    const J = this.J, S = J.son, P = J.part, sueltos = this.sueltos = [], cubre = (o, k, f) => { const antes = o[k]?.bind(o) || nada, tenia = Object.hasOwn(o, k), v = o[k]; o[k] = f(antes); sueltos.push(() => (tenia ? (o[k] = v) : delete o[k])) }
    cubre(S, 'aca', (f) => (...a) => { this.dentro++; try { return f(...a) } finally { this.dentro-- } }); const acaDe = (g, f) => S.aca({ ...g.jug.pose.p }, f)
    for (const k of [...RUIDOS, ...SUYOS]) cubre(S, k, (f) => (...a) => {
      if (this.dentro || this.mudo) return f(...a); const g = this.actor, para = RUIDOS.includes(k), L = ['s', k, corto(a)]; if (!g) f(...a); else { g.fx.push(L); if (para) acaDe(g, () => f(...a)) }
      if (para) { const p = (g?.jug || J.jug).pose.p; for (const o of this.gente.values()) if (o !== g && o.jug?.pose.p.distanceTo(p) < OYE) o.fx.push([...L, v3(p)]) }
    })
    cubre(S, 'campana', (f) => (p) => { f(p); if (!this.mudo) for (const o of this.gente.values()) o.fx.push(['s', 'campana', [{ x: p.x, y: p.y, z: p.z }]]) })
    for (const k of ['astilla', 'chispas', 'nube']) cubre(P, k, (f) => (...a) => { f(...a); if (!this.mudo) for (const o of this.gente.values()) if (o.jug?.pose.p.distanceTo(a[0]) < VE) o.fx.push(['p', k, corto(a)]) })
    cubre(J.tendido, 'alCavar', (f) => (o, p, m) => { this.mudo = true; try { f(o, p, m) } finally { this.mudo = false } for (const g of this.gente.values()) if (g.jug?.pose.p.distanceTo(p) < OYE) g.fx.push(['t', o.nid || 0, v3(p), m]) })
    cubre(J.carbon, 'alChocar', (f) => (p, k) => { f(p, k); if (k > 0.15) for (const g of this.gente.values()) if (g.jug?.pose.p.distanceTo(p.pose.p) < 12 && g.fx.length < 20) g.fx.push(['c', v3(p.pose.p), r3(k)]) })
    cubre(J, 'vendido', (f) => (u, o) => { f(u, o); const c = v3(J.obra.centro(o).setY(1)); for (const g of this.gente.values()) g.fx.push(['m', r3(valorDe(u, J.e)), c]) })
    cubre(J, 'alComprar', (f) => (k) => { f(k); for (const g of this.gente.values()) g.fx.push(['a', `${this.nombre} compró: ${RED[k].nombre}`, false]) }); cubre(J, 'traerCopia', (f) => async (n) => { await this.cerrar(); return f(n) }); cubre(J, 'vestir', (f) => (A) => { f(A); this.lista() })
  }
  soltar() { for (const f of this.sueltos.reverse()) f() }

  // ---------- Entrar y salir ----------
  entra({ n, id, nombre, ice }) {
    if (typeof id !== 'string' || !Number.isInteger(n) || n < 1 || n >= TOPE) return; for (const g of [...this.gente.values()]) if (g.id === id || g.n === n) this.sacar(g, true)
    const lazo = new Lazo(ice, (d) => this.senal.di({ k: 'va', a: n, d }), false, 65536), g = { n, id, nombre: nombreOk(nombre) || 'Minero', lazo, fx: [], hora: new Hora(), freno: new Freno(40, 90), golpes: new Freno(4, 6), gesto: 0 }; this.gente.set(n, g)
    lazo.alMensaje = (b) => { try { this.oye(g, b) } catch (e) { console.warn(`Un pedido de ${g.nombre} no se pudo hacer:`, e) } }; lazo.alRapido = (b) => { try { this.pose(g, b) } catch { /* paquete roto */ } }; lazo.alCorte = () => this.sacar(g)
    setTimeout(() => { if (!g.hola) this.sacar(g) }, 60000)
  }
  /** Lo suyo queda en la partida para cuando vuelva; lo que llevaba en las manos, en el piso */
  sacar(g, calla) {
    if (g.fuera) return; g.fuera = true; if (this.gente.get(g.n) === g) this.gente.delete(g.n)
    if (g.s) { this.como(g, (J) => { if (J.viaja) { const w = J.viaja; J.viaja = null; w.jinete = w.paseo = w.frena = false; if (!w.anda) w.t = 0 } if (J.llevo.length) J.tirar(0); J.trazo = J.borra = J.mueve = null }); for (const c of this.J.carros) if (c.quien === g.jug) c.soltar(); this.dejarAntorcha(g); this.anotarA(g); g.compa.quitar(); this.ordenar(); if (g.listo) { if (!calla) this.J.ui.aviso(`${g.nombre} se fue`); this.lista() } }
    g.lazo.alCorte = null; setTimeout(() => g.lazo.cortar(), calla ? 250 : 0); this.J.sucio = true; this.siguen(); this.verSala(); this.revisar()
  }
  /** Si se va con la antorcha, queda clavada donde estaba parado */
  dejarAntorcha(g) { const J = this.J, a = J.ant, p = g.jug.pies; if (a.lleva !== g.jug) return; J.antN = [0, 1, 0]; const E = J.elev, q = new T.Vector3(p.x, p.y + 0.02, p.z); if (E.lleva(g.jug.pose.p)) { const y = E.L.reduce((m, v) => (Math.abs(v - p.y) < Math.abs(m - p.y) ? v : m)); q.set((E.P.x0 + E.P.x1) / 2, y + (y < -1 ? 0.3 : 0.02), y < -1 ? E.P.z0 - 0.7 : E.P.z1 + 0.6) /* en la plataforma quedaría flotando: va afuera, en la parada más cercana */ } a.clavar(q, { x: 0, y: 1, z: 0 }); J.caerAntorcha() }
  /** Ya hay conexión y dijo quién es: se le arma lo suyo y se le manda la partida entera */
  async recibir(g, m) {
    if (g.s) return; setTimeout(() => { if (!g.listo) this.sacar(g) }, 120000); const J = this.J, d = J.invitados[g.id], j0 = d?.jug, compa = g.compa = new Compa(J, g.n, g.nombre, revisar(m.aspecto), (p) => { g.irA = v3(p) }), jug = g.jug = compa.jug
    let p = j0 && punto(j0.p); if (!p) { let x, z; for (const [u, w] of [[-0.3, 1.7], [-1.4, 1.7], [0.7, 2.6], [-1, 0.6], [-0.3, 1.7]]) { [x, z] = J.sitio(u, w, 0.3, 0.3); if (J.gente.every((q) => q.pose.p.y < -1 || Math.hypot(q.pose.p.x - x, q.pose.p.z - z) > 0.9)) break } p = new T.Vector3(x, 0.05, z) } jug.pose = new Pose({ x: p.x, y: p.y + ALTO / 2, z: p.z }); const partes = partesDe(d?.partes), inv = new Inventario(d?.inv); inv.ordenar((t) => J.tiene(t, partes));
    const di = (t, ya) => g.fx.push(['a', String(t), !!ya]); g.s = { jug, cam: compa.cam, manos: { tipo: null, d: null, ocupada: false, poner: nada, golpear: nada }, inv, mochila: (d?.mochila || []).map((u) => ({ kg: u.kg, t: u.t })), partes, conParte: false, llevo: [], armando: false, parte: 'cinta', rumbo: 0, alza: 0, modos: { cavar: 0, rellenar: 0 }, ui: new Proxy({}, { get: (_, k) => (k === 'aviso' ? di : k === 'avance' ? (v) => g.fx.push(['v', r3(v)]) : nada) }), op: { teclas: {} }, enBanco: false, jugando: true, sinCaptura: true, tecla: new Set() }; this.teclas(g, m.teclas)
    this.cambios(true); const foto = J.foto(), ids = { obra: J.obra.lista.map((o) => o.nid), P: J.tendido.lista.map((o) => o.nid), V: J.tendido.vagones.map((o) => o.nid), F: J.tendido.focos.map((o) => o.nid), pared: J.pared.lista.map((o) => o.nid), bultos: J.bultos.lista.map((o) => o.nid), piezas: J.carbon.lista.map((o) => o.nid) }; delete foto.gente; foto.piezas = foto.piezas.map((q, i) => { const u = J.carbon.lista[i]; return { ...q, f: u.forma, g: u.carro ? u.lugar : undefined } })
    Object.assign(foto, { mochila: g.s.mochila, partes, inv: inv.datos(), sugerido: {}, modos: g.s.modos, jug: { p: v3(p), giro: j0?.giro || 0, cabeceo: j0?.cabeceo || -0.05, agachado: !!j0?.agachado } }); foto.ant.enMano = false; foto.bultos = foto.bultos.map(([t, n, , q, r]) => [t, n, null, q, r])
    const w = new Pluma(1 << 20), json = new TextEncoder().encode(JSON.stringify({ estado: foto, ids, n: g.n, reloj: J.reloj })); w.u32(json.length); w.bytes(json); for (const c of new Set([...J.modificados, ...J.terreno.tocados])) { w.u16(c); w.bytes(J.terreno.leerTrozo(c)) }
    g.cola = []; g.hasta = performance.now() + 60000; const z = await comprimir(w.fin), b = new Uint8Array(z.length + 1); b[0] = M.FOTO; b.set(z, 1); if (g.fuera) return; g.lazo.seguro(b); for (const q of g.cola) g.lazo.seguro(q); g.cola = null; g.mandada = true
  }
  /** Terminó de abrir la partida y ya se mueve */
  llego(g) { if (g.listo || !g.mandada) return; g.listo = true; this.modelos.falta(g.compa.aspecto, g); this.ordenar(); this.lista(); if (this.corre) this.di(g, { k: 'arranca' }); if (!g.antes) this.J.ui.aviso(`${g.nombre} entró a la mina`); this.J.sucio = true; g.lazo.via().then((v) => { g.via = v; this.alCambiar?.() }); this.verSala(); this.revisar() }
  ordenar() { const L = [...this.gente.values()].filter((g) => g.listo); this.J.gente = [this.J.jug, ...L.map((g) => g.jug)]; this.J.tendido.otros = this.J.gente }
  /** Quiénes están, con su personaje y su antorcha */
  lista() { this.todos({ k: 'gente', L: [[0, this.nombre, this.J.aspecto, miCodigo()], ...[...this.gente.values()].filter((g) => g.listo).map((g) => [g.n, g.nombre, g.compa.aspecto, g.am])], a: this.antorcha }) }
  /** Quién lleva la antorcha (-1: nadie) o dónde quedó clavada */
  get antorcha() { const J = this.J, a = J.ant, q = a.lleva; return [!q ? -1 : q === J.jug ? 0 : [...this.gente.values()].find((g) => g.jug === q)?.n ?? -1, v3(a.pos), J.antN.map(r3)] }
  teclas(g, t) { const o = {}; if (t && typeof t === 'object') for (const k in TECLAS) if (Object.hasOwn(t, k) && typeof t[k] === 'string' && /^[A-Za-z0-9]{1,16}$/.test(t[k])) o[k] = t[k]; g.s.op.teclas = o }
  /** Lo de cada invitado, para guardarlo con la partida */
  anotar() { for (const g of this.gente.values()) if (g.listo) this.anotarA(g) }
  anotarA(g) {
    if (!g.mandada) return; const J = this.J, j = g.jug, p = j.pies; J.invitados[g.id] = { nombre: g.nombre, mochila: g.s.mochila.map((u) => ({ kg: u.kg, t: u.t })), inv: g.s.inv.datos(), partes: { ...g.s.partes }, jug: { p: [p.x, p.y + 0.02, p.z], giro: j.giro, cabeceo: j.cabeceo, agachado: j.agachado }, visto: Date.now() }
    const L = Object.entries(J.invitados); if (L.length > GUARDADOS) for (const [id] of L.sort((x, y) => y[1].visto - x[1].visto).slice(GUARDADOS)) delete J.invitados[id]
  }

  // ---------- Lo que piden ----------
  /** Corre algo con lo de un invitado puesto en lugar de lo propio */
  como(g, f) {
    const J = this.J, A = {}, O = J.obra, M_ = J.tendido, so = O.salvo, sm = M_.salvo, antes = this.actor; for (const k of PROPIO) { A[k] = J[k]; J[k] = g.s[k] } if (!antes) this.delAnfitrion = A.partes; O.salvo = M_.salvo = J.mueve || null; O.previa = M_.previa = M_.senalar = J.guardar = J.abrirBanco = nada; for (const c of J.carros) c.yo = g.jug; this.actor = g
    try { return f(J) } finally { for (const k of PROPIO) { g.s[k] = J[k]; J[k] = A[k] } O.salvo = so; M_.salvo = sm; delete O.previa; delete M_.previa; delete M_.senalar; delete J.guardar; delete J.abrirBanco; for (const c of J.carros) c.yo = J.jug; this.actor = antes; this.prisa = true }
  }
  /** Igual, pero parado donde dijo estar al pedirlo */
  desde(g, m, f) {
    const p = punto(m.p), j = g.jug; if (!p) return; const giro = num(m.g, -1e4, 1e4), cab = num(m.c, -1.6, 1.6), baja = num(m.b, 0, 0.7); if (m.e === 1) p.y += this.J.elev.y; const P = j.pose, G = [j.giro, j.cabeceo, j.baja, j.agachado], q = g.s.viaja ? P : new Pose(p); j.pose = q; j.giro = giro; j.cabeceo = cab; j.baja = baja; j.agachado = !!m.q; g.compa.mirar(q.p, giro, cab, baja)
    try { this.como(g, f) } finally { if (j.pose === q) j.pose = P;[j.giro, j.cabeceo, j.baja, j.agachado] = G }
  }
  donde(o, k, p) { if (k === 'bulto') return o.pose.p; if (o.tipo === 'contenedor') { const q = new T.Vector3(o.x, o.y, o.z); return q.set(q.x + Math.max(-0.75, Math.min(0.75, p.x - q.x)), q.y, q.z + Math.max(-0.75, Math.min(0.75, p.z - q.z))) /* es grande: cuenta el borde */ } return k === 'obra' ? this.J.obra.centro(o, new T.Vector3()).setY(o.tipo === 'montacargas' ? p.y : 0.6) : k === 'pieza' ? (o.cuerpo ? o.pose.p : new T.Vector3().copy(o.col.translation())) : k === 'pared' ? o.boca : new T.Vector3().copy(o.p || o) }
  /** Una pieza por su número, si existe, es de esa clase y está a mano */
  cosa(g, id, clases, lejos = 4.6) { const q = this.cosas.get(id); if (!q || q.o.fuera || !clases.includes(q.k)) return null; const p = g.jug.pose.p; return this.donde(q.o, q.k, p).distanceTo(p) < lejos ? q.o : null }
  mira(g, m) {
    if (!m || typeof m !== 'object') return null; const J = this.J, p = g.jug.pose.p, E = J.elev, o = (k) => this.cosa(g, m.i, k)
    switch (m.t) {
      case 'elevador': if (m.d) { if (!E.lleva(p) || E.anda || E.mete) return null; return { tipo: 'elevador', dentro: true } } { const q = E.P_[ent(m.n, 0, 20, -1)]; return q && Math.abs(p.y - 0.78 - q.y) < 1.4 && Math.hypot(E.cx - p.x, q.z - p.z) < 3 && !E.anda && !E.mete ? { tipo: 'elevador', piso: q.n } : null }
      case 'pieza': { const q = o(['pieza']); return q ? { tipo: 'pieza', p: q } : null }
      case 'bulto': { const b = o(['bulto']); return b ? { tipo: 'bulto', b } : null }
      case 'antorcha': return !J.ant.lleva && !J.ant.vendida && J.ant.pos.distanceTo(p) < 3.6 ? { tipo: 'antorcha' } : null
      case 'carro': { const c = J.carros[ent(m.i, 0, 9, 0)]; return c && c.pose.p.distanceTo(p) < 5 ? { tipo: 'carro', c } : null }
      case 'pared': { const q = o(['pared']); return q ? { tipo: 'pared', q } : null }
      case 'desvio': { const q = o(['mina']); return q?.tipo === 'riel' && q.con.size === 3 ? { tipo: 'desvio', o: q } : null }
      case 'obra': { const q = o(['obra']); return q ? { tipo: 'obra', o: q } : null }
      case 'mina': { const q = o(['mina', 'vagon']); return q && q.tipo !== 'riel' ? { tipo: 'mina', o: q } : null }
    } return null
  }
  /** Se cortó la soga: el aviso es para quien la llevaba */
  seLeEscapo(j) { const g = [...this.gente.values()].find((q) => q.jug === j); if (!g) return false; g.fx.push(['s', 'sogaCorta', []], ['a', 'Se te escapó la soga', true]); return true }
  /** Lo que alguien lleva en las manos no lo puede agarrar otro */
  ajena(p) { const g = this.actor, J = this.J; if (g) { if (this.mio?.includes(p)) return true } else if (J.llevo.includes(p)) return false; for (const o of this.gente.values()) if (o !== g && o.s?.llevo.includes(p)) return true; return false }
  /** Los personajes cargados por la gente: al anfitrión se los da cada uno, y él se los da al resto */
  get modelos() { return this.modelos_ ||= new Reparto((g, id) => this.di(g, { k: 'dame', v: id }), (id) => { for (const g of this.gente.values()) if (g.compa?.aspecto === id) g.compa.vestir(id) }) }
  oye(g, b) {
    if (b[0] === M.MODELO) return this.modelos.llega(g, b); if (b[0] !== M.JSON) return; const m = desempacar(b); if (!m || typeof m !== 'object') return; if (!g.freno.pasa()) return; if (m.a === 'hola') { g.hola = m; g.am = CODIGO.test(m.am) ? m.am : ''; if (!this.montada) return this.verSala() } if (m.a === 'listo' && !this.montada) { g.pronto = !!m.v; if (g.hola) g.hola.aspecto = m.aspecto; return this.verSala() } if (m.a === 'hola') return void this.recibir(g, m).catch((e) => { console.warn('No se pudo mandar la partida', e); this.sacar(g) }); if (!g.s || !g.mandada) return; if (m.a === 'llegue') return this.llego(g); if (!g.listo) return
    const J = this.J; this.mio = J.llevo // lo que el anfitrión tiene en las manos
    if (Object.hasOwn(ACCIONES, m.a)) return this.desde(g, m, (J) => {
      const V = ACCIONES[m.a].map((t, i) => { const v = Array.isArray(m.v) ? m.v[i] : undefined; return t === 'si' ? !!v : t === 'o' ? this.cosa(g, v, m.a === 'juntar' ? ['pieza'] : ['obra', 'mina', 'vagon']) : num(v, ...t, t[0]) }); if (V.includes(null) || (m.a === 'juntar' && !V[0].cuerpo) || (m.a === 'cambiarSalida' && !['vagoneta', 'montacargas'].includes(V[0].tipo)) || (m.a === 'manejar' && !J.viaja) || (m.a === 'bajarse' && !J.viaja) || (m.a === 'traerCarro' && !J.puedeTraer) || (m.a === 'recoger' && !esParte(V[0].tipo)) || (m.a === 'invertir' && V[0].tipo !== 'riel') || (m.a === 'cargar' && !J.carro)) return
      J.mira = this.mira(g, m.m); if (J.mira?.tipo === 'pieza' && !J.mira.p.cuerpo) J.mira = null; const E = J.elev, d = E.destino; if (J.mira?.dentro && E.L[m.d] !== undefined && !E.esta(m.d)) E.destino = m.d; const no = J[m.a](...V); if (!E.anda && !E.mete) E.destino = d; if (m.a === 'volver') no ? J.ui.aviso(no, true) : (g.volvio = true)
    })
    switch (m.a) {
      case 'golpe': { const t = EN_MANO[ent(m.h, 1, 3, 0)]; if (!t || !J.tiene(t)) return; const d = herramienta(J.e, t); g.golpes.por = 1.6 / d.tiempo; if (!g.golpes.pasa()) return; return this.desde(g, m, (J) => { J.manos.tipo = t; J.manos.d = d; J.modos.rellenar = ent(m.r, 0, 2, 0); if (m.n) J.plano = null; J.pegar() }) }
      case 'armar': return this.armar(g, m)
      case 'armarFin': return this.como(g, (J) => { if (ent(m.x, 0, 1e9) === g.gesto) J.soltarArmar(m.v === 2 ? 2 : 0) })
      case 'trazar': return this.trazar(g, m)
      case 'filtrar': { const o = this.cosa(g, m.i, ['obra', 'mina'], 6), L = Array.isArray(m.v) ? [...new Set(m.v.filter((t) => Number.isInteger(t) && Object.hasOwn(MINERALES, t)))] : []; if (o && ['cinta', 'cintamina'].includes(o.tipo)) J.filtrar(o, L.length ? L : null, porDe(m.p, L)); this.prisa = true; return }
      case 'nombre': { const o = this.cosa(g, m.i, ['obra', 'mina'], 6); if (o && typeof m.v === 'string') J.nombrar(o, m.v); this.prisa = true; return }
      case 'ramal': { const o = this.cosa(g, m.i, ['obra', 'mina'], 6); if (o && ['cinta', 'cintamina'].includes(o.tipo)) J.ramal(o, ramalDe(m.v)); this.prisa = true; return }
      case 'brazo': { const o = this.cosa(g, m.i, ['obra', 'mina'], 6), v = (k) => (typeof k === 'string' && J.brazos.alcanza(o).some(([q]) => `${q.tipo},${q.i},${q.k}` === k) ? k : null); if (esBrazo(o)) J.brazo(o, v(m.s), v(m.d)); this.prisa = true; return }
      case 'empaca': { const o = this.cosa(g, m.i, ['obra'], 6); if (o?.tipo === 'empaquetadora') J.empaca(o, soloDe(m.v)); this.prisa = true; return }
      case 'senal': { const p = Array.isArray(m.p) ? m.p.slice(0, 3).map((v) => num(v, -500, 500, null)) : [], q = g.jug.pose.p; if (p.length < 3 || p.includes(null) || Math.hypot(p[0] - q.x, p[1] - q.y, p[2] - q.z) > 90 || performance.now() - (g.tSenal || -1e9) < 300) return; g.tSenal = performance.now(); this.senalo(g.n, p); return J.verSenal(g.n, g.nombre, p) }
      case 'comprar': return this.comprar(g, String(m.v))
      case 'mio': { if (m.inv && typeof m.inv === 'object') { const v = new Inventario({ barra: [].concat(m.inv.barra), bolso: [].concat(m.inv.bolso), sel: ent(m.inv.sel, 0, 5, 0) }); v.ordenar((t) => J.tiene(t, g.s.partes)); g.s.inv = v } return }
      case 'teclas': return this.teclas(g, m.v)
      case 'aspecto': g.compa.vestir(revisar(m.v)); this.modelos.falta(g.compa.aspecto, g); return this.lista()
      case 'dame': return void this.modelos.dar(String(m.v), g.lazo)
      case 'chau': return this.sacar(g)
    }
  }
  armar(g, m) {
    const T_ = m.t === 'mina' ? MINA : m.t === 'galpon' ? OBRA : null, tipo = String(m.k); if (!T_ || !Object.hasOwn(T_, tipo)) return; const q = this.cosas.get(m.w), mueve = m.w && q && ['obra', 'mina', 'vagon'].includes(q.k) && !q.o.fuera && q.o.tipo === tipo ? q.o : null; if (m.w && !mueve) return this.di(g, { k: 'dejo' })
    this.desde(g, m, (J) => {
      if (J.viaja || (m.t === 'galpon' ? !enGalpon(J.jug.pose.p) : !J.enMina) || (!mueve && J.sinAbrir(tipo) && m.v !== 2)) { if (!mueve && J.sinAbrir(tipo)) J.ui.aviso(J.sinAbrir(tipo), true); return }
      g.gesto = ent(m.x, 0, 1e9); J.mira = this.mira(g, m.m); J.armando = m.t; J.parte = J.antesParte = tipo; J.rumbo = (((ent(m.r, -1e6, 1e6, 0) % 4) + 4) % 4); J.trazo = J.borra = J.cuenta = null; J.mueve = J.obra.salvo = J.tendido.salvo = mueve; if (m.v === 2 && mueve) return; if (m.v !== 2 && !mueve && TRAZABLES.includes(tipo)) return; J.clicArmar(m.v === 2 ? 2 : 0); if (mueve && !J.mueve) this.di(g, { k: 'dejo' }); J.mueve = null
    })
  }
  /** Un tramo entero de rieles o de cinta. Del recorrido se mira que sea posible (largo, celdas pegadas, a mano); plata, lugar y alturas los revisa `construir`, igual que para el anfitrión. */
  trazar(g, m) {
    const tipo = String(m.k), c = m.l, mina = m.t === 'mina', T_ = mina ? MINA : m.t === 'galpon' ? OBRA : null, lado = mina ? 0.8 : 0.5; if (!T_ || !TRAZABLES.includes(tipo) || !Object.hasOwn(T_, tipo) || !Array.isArray(c) || !c.length || c.length > LARGO) return
    if (!c.every((q, n) => Array.isArray(q) && q.length === 2 && q.every((v) => Number.isInteger(v) && Math.abs(v) < 450) && (!n || rumboA(c[n - 1], q) >= 0))) return; const y = num(m.y, -90, 6, null), un = (v, a) => Math.round(num(v, a, 6) * 100) / 100; if (y === null) return
    this.desde(g, m, (J) => {
      const p = J.jug.pies, no = J.sinAbrir(tipo); if (J.viaja || (mina ? !J.enMina : !enGalpon(J.jug.pose.p)) || !c.some(([i, k]) => Math.hypot((i + 0.5) * lado - p.x, (k + 0.5) * lado - p.z) < 7) || Math.abs(y - p.y) > 14) return; if (no) return J.ui.aviso(no, true)
      J.armando = m.t; J.parte = J.antesParte = tipo; J.mueve = J.trazo = J.borra = J.saca = null; J.construir({ tipo, celdas: c, y, sube0: un(m.s, 0), sube: un(m.u, -6), r: ((ent(m.r, -1e6, 1e6, 0) % 4) + 4) % 4, forma: ent(m.fo, 0, 4, 0), calco: this.calco(m.ca) })
    })
  }
  /** Lo que tenía la cinta copiada, si es algo posible */
  calco(c) { if (!c || typeof c !== 'object') return undefined; const F = Array.isArray(c.filtro) ? [...new Set(c.filtro.filter((t) => Number.isInteger(t) && Object.hasOwn(MINERALES, t)))] : []; return { filtro: F.length ? F : null, por: porDe(c.por, F), bif: ramalDe(c.bif) } }
  /** Comprar es de a uno: el segundo ya encuentra la plata gastada */
  comprar(g, k) {
    const J = this.J; if (!Object.hasOwn(RED, k) || RED[k].pronto) return; const p = precioDe(J.e, k), t = p !== null && J.traba(k); if (p === null || t) return g.fx.push(['a', t || 'Alguien ya lo mejoró al máximo', true]); if (J.e.dinero + 1e-6 < p) return g.fx.push(['a', `Te faltan $ ${Math.ceil(p - J.e.dinero - 1e-6)}`, true], ['s', 'no', []])
    J.e.dinero -= p; J.sugerido.compra = J.sucio = true; J.nivel(k, nivelDe(J.e, k) + 1); J.guardar(); if (J.enBanco) J.ui.cobro(); J.ui.aviso(`${g.nombre} compró: ${RED[k].nombre}`); for (const o of this.gente.values()) if (o !== g) o.fx.push(['a', `${g.nombre} compró: ${RED[k].nombre}`, false]); this.prisa = true; this.cambios(); this.di(g, { k: 'compro', v: k })
  }
  /** Dónde está y qué hace un invitado */
  pose(g, b) { const r = new Lector(b); if (!g.listo || r.u8() !== M.POSE) return; const m = leerPose(r); g.hora.llega(m.t); g.compa.rastro.pon(m) }

  // ---------- Marcha ----------
  paso() {
    const J = this.J; for (const c of J.carros) c.yo = J.jug; const todos = [...J.llevo]; this.tick++
    for (const g of this.gente.values()) {
      if (!g.listo) continue; const s = g.s, j = g.jug; g.compa.paso(g.hora.paso(PASO * 1000), () => s.viaja); j.vagon = s.viaja; if (s.viaja) this.como(g, (J) => J.llevar())
      if (s.llevo.length || s.trazo || s.borra || s.saca) { g.compa.mirar(j.pose.p, j.giro, j.cabeceo, j.baja); if (s.llevo.length) this.como(g, (J) => J.llevarPiezas()); if ((s.trazo || s.borra || s.saca) && this.tick % 3 === 0) this.como(g, (J) => J.pasoArmar()); todos.push(...g.s.llevo) }
      const c = J.cu, y = -j.pies.y; if (y > (c.hondo || 0) && y < 90) c.hondo = y; if (J.carros.some((q) => q.quien === j)) c.tirado = (c.tirado || 0) + j.rapidez * PASO
    }
    this.llevados = todos
  }
  cuadro(dt, a) {
    this.modelos_?.cuadro(dt); let hay = false; for (const g of this.gente.values()) { if (g.listo) { hay = true; g.compa.dibujar(a, dt); if (performance.now() - g.lazo.visto > 12000) this.sacar(g) } else if (g.cola !== undefined) hay = true; } if (!hay) return
    if ((this.tP += dt) >= 0.05) { this.tP %= 0.05; this.poses() } this.tC += dt; if (this.tC >= 0.1 || (this.prisa && this.tC >= 0.03)) { this.tC = 0; this.prisa = false; this.cambios() } if ((this.tD += dt) >= 0.5 && this.tC /* no en el mismo cuadro que los cambios */) { this.tD = 0; this.dentroDe() } if ((this.tN += dt) >= 2) { this.tN = 0; this.cuentas(); this.pings() }
  }
  di(g, m) { this.manda(g, empacar(m)) }
  /** Lo mismo, también a quien todavía no recibió la partida */
  dile(g, m) { if (g.cola || g.mandada) this.di(g, m); else if (!g.fuera) g.lazo.seguro(empacar(m)) }
  manda(g, b) { if (g.fuera || (!g.cola && !g.mandada)) return; if (g.cola) g.cola.push(b); else g.lazo.seguro(b) }
  todos(m) { const b = m instanceof Uint8Array ? m : empacar(m); for (const g of this.gente.values()) this.manda(g, b) }
  /** 20 veces por segundo: lo que se mueve */
  poses() {
    const J = this.J, t = performance.now(), L = [...this.gente.values()].filter((g) => g.listo); if (!L.length) return; let w; const abre = () => { w = new Pluma(1300); w.u8(M.POSES); w.u32(t) }, cierra = () => { const b = w.fin; for (const g of L) g.lazo.rapido(b) }, cabe = () => { if (w.i > 1080) { cierra(); abre() } }; abre()
    const j = J.jug, e = J.elev, sub = !J.viaja && e.lleva(j.pose.p); w.u8(1); w.u8(0); ponerPose(w, poseDe(J, sub), t)
    for (const g of L) { const q = g.compa.rastro.L.at(-1); if (!q) continue; w.u8(1); w.u8(g.n); ponerPose(w, { ...q, f: g.s.viaja ? q.f | F.VAGON : q.f & ~F.VAGON, w: g.s.viaja?.nid || 0 }, t) }
    w.u8(2); w.i16(e.y * 400); w.u8((e.anda ? 1 : 0) | (e.mete ? 2 : 0)); w.u8(e.hacia); w.u16(e.v * 1000)
    J.carros.forEach((c, i) => { cabe(); w.u8(3); w.u8(i); w.u8(!c.quien ? 255 : c.quien === j ? 0 : L.find((g) => g.jug === c.quien)?.n ?? 255); w.pos(c.pose.p); w.giro(c.pose.q) })
    for (const b of J.bultos.lista) { if (!b.nid || b.dorm) continue; cabe(); w.u8(6); w.u32(b.nid); w.pos(b.pose.p); w.giro(b.pose.q) }
    for (const v of J.tendido.vagones) if (v.nid && (v.anda || (v.fin = (v.fin || 0) - 1) > 0)) { if (v.anda) v.fin = 10; cabe(); w.u8(4); w.u32(v.nid); w.pos(v.p); w.giro(v.q) }
    for (const p of J.carbon.lista) { if (!p.cuerpo || !p.nid || p.dorm) continue; const q = p.pose.p, u = p.red ||= new T.Vector3(999, 0, 0); if (Math.abs(u.x - q.x) + Math.abs(u.y - q.y) + Math.abs(u.z - q.z) < 0.004) continue; u.copy(q); p.fija = false; cabe(); w.u8(5); w.u32(p.nid); w.pos(q); w.giro(p.pose.q) }
    cierra()
  }
  /** Lo que cambió desde la última vez, siempre en orden. calla: solo toma nota. */
  cambios() {
    const J = this.J; this.vuelta = (this.vuelta || 0) + 1; this.terreno(); const quita = [], pon = []
    // Las mejoras van antes que lo armado: de ellas depende cuántos pisos tiene un elevador de carga
    const e = JSON.stringify(J.e); if (e !== this.eAntes) { this.eAntes = e; this.todos({ k: 'e', e: J.e }); const n = JSON.stringify([J.e.pala, J.e.pico, J.e.pison]); if (n !== this.nAntes) { this.nAntes = n; for (const g of this.gente.values()) g.compa?.tomar(g.compa.tipo) } }
    const ver = (k, L, firma, dato) => { const R = (this.reg ||= {})[k] ||= new Map(); for (const o of L) { if (this.cosas.get(o.nid)?.o !== o) { o.nid = ++this.n; this.cosas.set(o.nid, { o, k }); R.set(o.nid, o); o.firma = undefined } o.vuelta = this.vuelta; const f = firma(o); if (f !== o.firma) { o.firma = f; pon.push([k, o]) } } for (const [id, o] of R) if (o.vuelta !== this.vuelta) { R.delete(id); this.cosas.delete(id); quita.push(id) } return dato }
    const M_ = J.tendido, de = (f) => (f.de ? (f.de.caja ? -1 - M_.cajas.indexOf(f.de) : f.de.nid || 0) : 0), D = {
      obra: ver('obra', J.obra.lista, (o) => `${o.tipo},${o.i},${o.k},${o.r},${o.pagado},${o.filtro || ''},${o.bif || ''},${o.saca || ''},${o.deja || ''},${o.sale || 0},${o.P.length},${o.sube},${o.por ? JSON.stringify(o.por) : ''},${o.nom},${o.solo || ''}`, (o) => { const d = J.obra.dato(o); return [o.tipo, o.i, o.k, o.r, o.pagado, { ...d[6], carga: undefined, filtro: o.filtro || undefined, por: o.por || undefined, nom: o.nom || undefined, bif: o.bif || undefined, sale: o.sale || undefined, sube: o.sube || undefined, alt: o.alt || undefined }] }),
      mina: ver('mina', M_.lista, (o) => igual(o) ? o.firma : `${o.tipo},${o.i},${o.k},${o.y},${o.r},${o.pagado},${[...o.con]},${o.ag},${o.filtro || ''},${o.sen ?? ''},${o.bif || ''},${o.saca || ''},${o.deja || ''},${o.por ? JSON.stringify(o.por) : ''},${o.nom},${o.uso},${o.lado ?? ''}`, (o) => [o.tipo, o.i, o.k, o.y, o.r, o.pagado, [...o.con], o.ag, o.filtro, o.sen, o.bif, o.saca, o.deja, o.por, o.nom, o.uso, o.lado ?? null]),
      vagon: ver('vagon', M_.vagones, (o) => `${o.pagado}`, (o) => [o.riel.nid, o.pagado, o.a, o.b, r3(o.s), o.modo, o.sale]), foco: ver('foco', M_.focos, (o) => `${de(o)}`, (o) => [v3(o.p), o.n.map(r3), o.pagado, de(o)]), pared: ver('pared', J.pared.lista, () => '1', (o) => [v3(o.p), o.n.map(r3)]),
      bulto: ver('bulto', J.bultos.lista, (o) => `${o.n},${!!o.dorm}`, (o) => [o.t, o.n, v3(o.pose.p), q4(o.pose.q)]) }
    if (quita.length || pon.length) this.todos({ k: 'mundo', q: quita, p: pon.map(([k, o]) => [k, o.nid, D[k](o)]) })
    this.piezas(); this.entran()
    const gr = JSON.stringify(J.golpes.map((q) => [r3(q.x), r3(q.y), r3(q.z), r3(q.d / q.max)])); if (gr !== this.gAntes) { this.gAntes = gr; this.todos({ k: 'golpes', L: JSON.parse(gr) }) }
    const an = JSON.stringify(this.antorcha); if (an !== this.aAntes) { this.aAntes = an; this.lista() }
    for (const g of this.gente.values()) { if (!g.listo) { g.fx.length = 0; continue } if (g.fx.length) this.di(g, { k: 'fx', L: g.fx.splice(0) }); this.suyo(g) }
  }
  /** Lo que solo le importa a él: mochila, manos, lo que está trazando */
  suyo(g) {
    const s = g.s, d = { k: 'yo', x: g.gesto, m: s.mochila.map((u) => [u.kg, u.t]), p: s.partes, l: s.llevo.map((p) => p.nid || 0), v: s.viaja?.nid || 0, t: s.trazo?.nid || (s.trazo && s.trazo.i !== undefined ? [s.trazo.i, s.trazo.k] : 0), c: s.cuenta || null, b: s.borra || null, f: s.falta === undefined ? 0 : r3(s.falta) }, j = JSON.stringify(d)
    if (j !== g.antes) { g.antes = j; this.di(g, d) } if (g.irA) { this.di(g, { k: 'mover', p: g.irA, v: !!g.volvio }); g.irA = null; g.volvio = false }
  }
  terreno() {
    const T_ = this.J.terreno, S = T_.avisa; if (!S.size) return; const w = new Pluma(4096); w.u8(M.TERRENO)
    for (const c of S) {
      const q = T_.leerTrozo(c), a = this.copias.get(c), N = q.length / 2; this.copias.delete(c); this.copias.set(c, q); w.u16(c); if (!a) { w.u8(0); apretar(q, w); continue }
      const R = []; for (let i = 0; i < N; i++) if (q[i] !== a[i] || q[i + N] !== a[i + N]) { const u = R.at(-1); u && i - u[1] < 4 && i - u[0] < 250 ? (u[1] = i) : R.push([i, i]) } w.u8(1); w.u16(R.length); for (const [x, y] of R) { w.u16(x); w.u8(y - x + 1); w.bytes(q.subarray(x, y + 1)); w.bytes(q.subarray(x + N, y + N + 1)) }
    }
    S.clear(); for (const c of this.copias.keys()) { if (this.copias.size <= 500) break; this.copias.delete(c) } this.todos(w.fin)
  }
  piezas() {
    const J = this.J, R = this.regP ||= new Map(), n = [], q = [], c = []; for (const [id, p] of R) if (p.fuera) { R.delete(id); this.cosas.delete(id); q.push(id) }
    for (const p of J.carbon.lista) {
      const l = p.carro ? p.lugar + 1000 * J.carros.indexOf(p.carro) : -1; if (R.get(p.nid) !== p) { p.nid = ++this.n; R.set(p.nid, p); this.cosas.set(p.nid, { o: p, k: 'pieza' }); p.enC = l; p.fija = false; n.push([p.nid, p.tipo, p.kg, p.forma, v3(p.cuerpo ? p.pose.p : p.v0 || p.pose.p), q4(p.cuerpo ? p.pose.q : p.q0 || p.pose.q), l, l < 0 ? 0 : q4(p.localQ), r3(p.vuelo || 0)]); continue }
      if (p.enC !== l) { p.enC = l; c.push([p.nid, l, l < 0 ? v3(p.pose.p) : 0, l < 0 ? q4(p.pose.q) : q4(p.localQ), r3(p.tarda || 0.3)]); p.fija = false } else if (l < 0 && p.dorm && !p.fija) { p.fija = true; c.push([p.nid, -2, v3(p.pose.p), q4(p.pose.q)]) }
    }
    if (n.length || q.length || c.length) this.todos({ k: 'piezas', t: performance.now(), n, q, c, v: J.carro?.nivel ?? -1 })
  }
  /** Lo que recién entró a una cinta, un almacén o una máquina, y desde dónde: así los demás lo ven volar hasta ahí en vez de aparecer */
  entran() {
    const L = []; for (const [o, u] of this.nuevos.splice(0)) if (!u.id && o.nid && !o.fuera && o.L.includes(u)) L.push([o.nid, u.id = ++nf, u.t, r3(u.kg), u.f, v3(u.o), r3(u.s), u.de, u.n || 0]); if (L.length) this.todos({ k: 'entran', L })
  }
  /** Dos veces por segundo: qué hay adentro de cada cosa. El invitado mueve las cintas solo; esto lo corrige. Lo que no son cintas va cuando cambia y, por las dudas, cada tanto. */
  dentroDe() {
    this.entran(); const J = this.J, w = new Pluma(8192); w.u8(M.DENTRO); let n = 0; this.ronda = (this.ronda || 0) + 1; const ficha = (u, a, b) => { w.u32((u.id ||= ++nf)); w.u8(u.t); w.u16(Math.round(u.kg * 100)); w.u16(a); w.u8(b) }
    const pon = (o, i, extra) => { const cinta = o.tipo === 'cinta' || o.tipo === 'cintamina'; if (!o.nid) return; if (!cinta) { const f = `${o.L.length},${o.L[0]?.id},${o.L.at(-1)?.id},${o.L.filter((u) => u.fin).length},${o.est},${o.anda},${o.modo},${o.dice},${o.sale},${o.manda},${o.llama},${o.piso},${o.paseo},${o.n || 0},${o.mueve?.q || 0},${o.pila ? JSON.stringify(o.pila) : ''}`; if (f === o.firmaD && (i + this.ronda) % 6) return; o.firmaD = f } else if (!o.L.length && !o.habiaD) return; if (cinta) o.habiaD = o.L.length > 0; w.u8(1); w.u32(o.nid); if (cinta) w.u8(o.turno || 0); extra?.(); w.u16(o.L.length) /* un almacén pasa de 255 */; for (const u of o.L) cinta ? ficha(u, u.s * 200, u.de) : ficha(u, u.n || 0, u.fin ? 1 : 0); n++ }
    const cuenta = (o) => () => { const G = Object.entries(o.G); w.u8(G.length); for (const [t, [n, kg]] of G) { w.u8(+t); w.u32(n); w.u32(Math.round(kg * 10)) } }
    const brazo = (o) => () => { w.u8(o.est); w.u16(Math.min(60, o.t) * 1000); w.u16(o.n); w.u8(o.carga[0]?.t || 0); w.u8(o.carga.at(-1)?.t || 0) }
    J.obra.lista.forEach((o, i) => pon(o, i, o.tipo === 'montacargas' ? () => { w.u8(o.est); w.i16(o.y * 400); w.u8(o.piso); w.u8(o.manda ? 1 : 0); w.u8(o.llama ?? 255); w.u16((o.vel || 0) * 1000) } : esBrazo(o) ? brazo(o) : o.G ? cuenta(o) : esMaquina(o) || o.tipo === 'ventanilla' ? () => { w.u16(o.t * 1000); if (o.pila) { const P = Object.entries(o.pila); w.u8(P.length); for (const [t, [n]] of P) { w.u8(+t); w.u8(n) } } } : null)); J.tendido.lista.forEach((o, i) => { if (o.tipo !== 'riel') pon(o, i, esBrazo(o) ? brazo(o) : esTaladro(o.tipo) ? () => { w.u16(o.avance * 1000); w.u8((o.anda ? 1 : 0) | (o.mueve ? (o.mueve.s > 0 ? 2 : 4) : 0)); w.u16((o.mueve?.q || 0) * 1000); w.u8(o.mueve?.n || 0); w.i16((o.mueve ? o.mueve.y - o.y : 0) * 1000); w.texto(o.dice || '') } : o.G ? cuenta(o) : null) })
    J.tendido.vagones.forEach((o, i) => pon(o, i, () => { w.u32(o.riel.nid || 0); w.u8(o.a * 4 + o.b); w.u8(o.s * 200); w.u8((o.anda ? 1 : 0) | (o.manda ? 2 : 0) | (o.jinete ? 4 : 0) | (o.modo === 'vaciar' ? 8 : 0) | (o.carga ? 16 : 0) | (o.tapan?.length ? 32 : 0)); w.u8(o.sale || 0); w.u16(o.t * 100); w.u8(Math.min(250, o.traba || 0)) })); w.u8(0); if (n) this.todos(w.fin)
  }
  /** Alguien señaló un lugar: les llega a todos, y a quien lo hizo no le cambia nada */
  senalo(n, p) { this.todos({ k: 'senal', n, p: p.map(r3) }) }
  cuentas() { const J = this.J; this.todos({ k: 'cu', cu: J.cu, caja: J.caja.L, reloj: J.reloj }) }
}
/** Crea una sala con la partida que está abierta */
export async function crear(juego, nombre) { const a = new Anfitrion(juego, await crearSala(), nombre); await a.abrir(); return a }
/** Se recargó la página con la sala abierta: la retoma antes de que se dé por perdida */
export async function reabrir(juego) { const m = marcas.lee('mia'); if (!m || juego.sala) return; if (m.ranura) await juego.abrir(m.ranura)
  try { await new Anfitrion(juego, m, nombreOk(m.nombre) || 'Minero').abrir(); m.ranura ? juego.ui.aviso(`La sala ${m.codigo} sigue abierta`) : abrirSala(juego) } catch (e) { marcas.pon('mia', null); juego.sala = null; if (m.ranura) juego.ui.aviso(e.message); else abrirSala(juego, '', e.message) } if (m.ranura) juego.jugar()
}
