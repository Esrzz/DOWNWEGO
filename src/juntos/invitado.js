// Quien entra a la sala de otro. Juega sobre una copia de la partida del anfitrión, que se guarda en un lugar aparte para que le quede: las propias no se tocan.
// Camina, mira y arma por su cuenta; todo lo que cambia la partida se lo pide al anfitrión y espera a que él lo cuente. Las cintas y las máquinas se mueven solas entre aviso y aviso, sin vender ni cavar.
import * as T from 'three'
import { partesDe } from '../inventario.js'
import { esTaladro, TRAMO, escala, MINERALES, PIEZAS, esLlena, piezaDe, precioDe, herramienta } from '../datos.js'
import { R, PASO } from '../fisica.js'
import { ALTO } from '../jugador.js'
import { LOGROS } from '../logros.js'
import { esMaquina, soloDe, DIR } from '../obra.js'
import { formasDe } from '../carbon.js'
import { leerAspecto, leerOpciones } from '../opciones.js'
import { revisar } from '../aspecto.js'
import { Reparto } from './modelos.js'
import { Senal, Lazo, PORQUE, PASAJERO, TOPE } from './sala.js'
import { Pluma, Lector, Hora, Rastro, soltar, abrir, limpio, nombreOk } from './paquetes.js'
import { TRAZABLES } from '../trazado.js'
import { esBrazo } from '../brazos.js'
import { pasoRamal, ramalDe, porDe, aparta } from '../ramales.js'
import { M, EN_MANO, ACCIONES, FASE, empacar, desempacar } from './protocolo.js'
import { ponerPose, leerPose, poseDe } from './pose.js'
import { Compa, latir } from './gente.js'
import { marcas } from './puerta.js'
import { Guardado, RANURAS } from '../guardado.js'
import { miCodigo } from './amigos.js'
const nada = () => {}, espera = (ms) => new Promise((ok) => setTimeout(ok, ms)), KIN = R.RigidBodyType.KinematicPositionBased, V = new T.Vector3(), Q = new T.Quaternion(), V3 = (a) => new T.Vector3(...a), Q4 = (a) => new T.Quaternion(...a).normalize()
const SONIDOS = new Set(['pala', 'tierra', 'pica', 'carbon', 'quiebre', 'roca', 'madera', 'pison', 'rasca', 'martillo', 'desarma', 'clavar', 'antorcha', 'agarrar', 'guarda', 'piedra', 'sogaToma', 'sogaSuelta', 'palanca', 'prende', 'compra', 'no', 'boton', 'llena', 'hallazgo', 'tope', 'sogaCorta', 'campana'])
/** Quién es uno para las salas en las que entra: así el anfitrión le guarda la mochila. Es un número al azar. */
const quien = () => { let id; try { id = localStorage.getItem('downwego.yo'); if (!id) localStorage.setItem('downwego.yo', id = crypto.randomUUID()) } catch { id = crypto.randomUUID() } return id }

/** Entra a la sala y trae su partida. m: { codigo, nombre, hasta }; hasta: hasta cuándo insistir, si se cortó */
export async function entrar(juego, m, di) {
  for (let i = 0; ; i++) {
    di(m.hasta ? 'Volviendo a la sala…' : 'Entrando a la sala…')
    try { const q = new Invitado(juego, m); await q.conectar(di); return q } catch (e) { if (!PASAJERO.has(e.por) || performance.timeOrigin + performance.now() > (m.hasta || 0)) throw e; await espera(Math.min(8000, 1000 * 2 ** i)) }
  }
}

export class Invitado {
  constructor(juego, m) { Object.assign(this, { J: juego, codigo: m.codigo, nombre: m.nombre, cola: [], cosas: new Map(), fichas: new Map(), compas: new Map(), hora: new Hora(), t: 0, tP: 0, tM: 0, gesto: 0, apretado: null, invitado: true, enPausa: 'La sala sigue mientras tanto', jugadores: [], elev: new Rastro(), tC: 0 }) }

  // ---------- Conexión ----------
  /** Termina cuando el anfitrión contesta: con la lista de la sala, si todavía no arrancó, o con la partida */
  conectar(di) {
    this.arranque = new Promise((ok) => { this.alArrancar = ok })
    return new Promise((ok, mal) => {
      let listo = false; const ya = () => { if (listo) return; listo = true; clearTimeout(reloj); this.lazo.alCorte = () => this.corte(); marcas.pon('otra', { codigo: this.codigo, nombre: this.nombre }); this.J.sala = this; ok() }; const fin = (por) => { if (listo) return; listo = true; clearTimeout(reloj); this.cerrar(); mal(Object.assign(new Error(PORQUE[por] || PORQUE.red), { por })) }; let reloj = setTimeout(() => fin('red'), 15000)
      this.senal = new Senal(this.codigo, { id: quien(), nombre: this.nombre }, (m) => {
        if (m.k === 'va') return this.lazo?.oye(m.d); if (m.k !== 'sala') return; this.n = m.n; di('Buscando a quien creó la sala…'); clearTimeout(reloj); reloj = setTimeout(() => fin('p2p'), 25000)
        const l = this.lazo = new Lazo(m.ice, (d) => this.senal.di({ k: 'va', d }), true, 1 << 26); l.alAbrir = () => { clearTimeout(reloj); reloj = setTimeout(() => fin('p2p'), 60000); di('Trayendo la mina…'); this.di({ a: 'hola', am: miCodigo(), aspecto: leerAspecto(), teclas: leerOpciones().teclas }); l.via().then((v) => { this.via = v }) }
        l.alParte = (n) => { const t = `Trayendo la mina… ${(n / 1048576).toFixed(1)} MB`; if (listo) return this.J.ui.cargando(t); clearTimeout(reloj); reloj = setTimeout(() => fin('p2p'), 60000); di(t) }; l.alCorte = () => fin('p2p'); l.alRapido = (b) => this.poses(b)
        l.alMensaje = (b) => {
          if (b[0] === M.JSON && !this.partida && !this.trae) { const m = limpio(desempacar(b)); if (m.k === 'chau') return this.afuera('cerrada'); if (m.k !== 'sala') return this.cola.push(b); this.enSala = true; this.alSala(m); return ya() }
          if (b[0] !== M.FOTO || this.partida || this.trae) return this.cola.push(b); this.trae = true; this.foto(b).then(() => { l.alParte = null; ya(); this.enSala = false; this.J.entrarEn(this) }, (e) => { console.warn(e); if (listo) this.corte(); else fin('p2p') })
        }
      }, (por) => { if (!listo) fin(por); else if (por === 'cerrada' || por === 'otro') this.afuera(por) })
    })
  }
  /** Cómo viene cada uno. Cuando arranca, tapa la portada hasta que estén todos adentro. */
  alSala({ L }) {
    const G = L.map(([n, nombre, f, am]) => ({ n, am, nombre: nombreOk(nombre) || 'Minero', yo: n === this.n, jefe: !n, f, via: n ? '' : this.via })), J = this.J; if (!this.montada) this.jugadores = G
    if (L[0][2] > 1 && !this.corre) { if (!J.abriendo) { J.ui.sobre(null); J.ui.cargando('Arranca la partida. Esperando la mina…', 'Salir de la sala', () => this.salir()) } J.ui.espera(G.map((q) => [q.nombre, FASE[q.f] || '', q.f === 3])) } this.alCambiar?.()
  }
  /** Listo, o todavía no */
  poner(si) { this.pronto = si; this.di({ a: 'listo', v: si, aspecto: leerAspecto() }); this.alCambiar?.() }
  cerrar() { if (this.lazo) { this.lazo.alCorte = null; this.lazo.cortar() } this.senal?.cerrar() }
  async foto(b) {
    const q = await abrir(b.subarray(1)), r = new Lector(q), n = r.u32(), d = limpio(JSON.parse(new TextDecoder().decode(q.subarray(4, 4 + n)))), trozos = []; r.i = 4 + n; while (r.queda >= 8194) { const c = r.u16(); trozos.push([c, q.subarray(r.i, r.i += 8192)]) } for (const o of d.estado.obra) o[6] ||= undefined /* JSON lo pasa a null */; this.ids = d.ids; this.reloj0 = d.reloj; this.partida = { estado: d.estado, trozos }
    this.guardado = { db: null, abrir: async () => {}, leer: async () => this.partida, guardar: async () => true, copias: async () => [], copiar: async () => false, traer: async () => false, borrar: async () => {} } // hasta que haya un lugar para la copia (`guardarCopia`) no se guarda nada
  }
  /** Se cortó: vuelve a entrar sola */
  corte() { if (this.yendo) return; marcas.pon('otra', { codigo: this.codigo, nombre: this.nombre, hasta: Date.now() + 120000 }); this.recargar() }
  /** Se terminó: a la partida propia */
  afuera(por) { if (this.yendo) return; marcas.pon('otra', null); if (por) marcas.pon('dice', PORQUE[por] || por); this.recargar() }
    /** Le deja a cada uno la partida: en el lugar de la copia anterior de esta misma, o en uno vacío. Las otras no se pisan. Después se guarda sola, como cualquiera. */
  async guardarCopia() {
    const J = this.J, P = Object.getPrototypeOf(J), id = J.idMundo, L = await Guardado.todas().catch(() => []); if (!L.length || !id || this.yendo) return; const q = L.find((x) => x.estado?.copiaDe?.id === id) || L.find((x) => !x.estado)
    if (!q) return J.ui.aviso(`Tus ${RANURAS} partidas están ocupadas: no hay lugar para que te quede una copia de esta. Borrá una y volvé a entrar.`, true)
    const g = new Guardado(q.n), de = this.jugadores.find((x) => x.jefe)?.nombre || 'otro'; await g.abrir(); if (!g.db || this.yendo) return
    J.foto = () => { const e = P.foto.call(J), a = J.ant; delete e.gente; e.ant.enMano = !a.vendida && !!a.lleva; e.copiaDe = { id, de }; return e } /* si la antorcha la lleva otro, en la copia la lleva uno */; J.guardado = g; J.convertir = true /* la primera vez va entera */; for (const c of J.modificados) J.terreno.tocados.add(c); J.guardar = P.guardar; this.copia = q.n; if (await J.guardar()) J.ui.aviso(`Te queda una copia de esta partida en tu lugar ${q.n}`)
  }
  salir() { this.lazo.alCorte = null /* que al cortar el otro lado no quiera volver */; this.di({ a: 'chau' }); setTimeout(() => this.afuera(), 150) }
  async recargar() {
    this.yendo = true; const J = this.J; if (this.copia && J.terreno) { J.ui.cargando('Guardando tu copia…'); try { await Promise.race([(async () => { await J.guardando?.fin; await J.guardar(true) })(), espera(5000)]) } catch (e) { console.warn(e) } }
    J.borrando = true; this.parar?.(); location.reload()
  }
  di(m) { this.lazo.seguro(empacar(m)) }

  // ---------- Montar ----------
  /** El juego ya está armado con la partida del anfitrión: le pone números a cada cosa y cambia lo que acá no se decide */
  montar() {
    const J = this.J, P = Object.getPrototypeOf(J), I = this.ids, O = J.obra, Mi = J.tendido, C = J.carbon, E = J.elev; document.body.classList.add('invitado')
    const nums = (L, ids, k) => L.forEach((o, i) => { if (ids[i]) this.anota(ids[i], o, k) }); nums(O.lista, I.obra, 'obra'); nums(Mi.lista, I.P, 'mina'); nums(Mi.vagones, I.V, 'vagon'); nums(Mi.focos, I.F, 'foco'); nums(J.pared.lista, I.pared, 'pared'); nums(C.lista, I.piezas, 'pieza'); nums(J.bultos.lista, I.bultos, 'bulto'); for (const b of J.bultos.lista) this.quietoB(b)
    C.lista.forEach((p, i) => { const d = this.partida.estado.piezas[i]; if (p.carro) this.alLugar(p, d.g ?? p.lugar, d.q); else { p.cuerpo.setBodyType(KIN, true); p.rastro = new Rastro(); p.dorm = true } }); this.partida = this.ids = null; J.dev = false; J.gente = [J.jug]; this.carro()
    // Lo que se pide
    const pide = (k) => (...v) => { this.pedir(k, v) }; for (const k in ACCIONES) J[k] = pide(k); J.recoger = (o) => { this.toma = piezaDe(o.tipo); this.pedir('recoger', [o]) }; J.despachar = () => (J.via ? this.pedir('invertir', [J.via]) : this.pedir('despachar', []))
    J.usar = () => { const m = J.mira, o = m?.o, c = J.carro; if (!J.viaja && (['antorcha', 'banco', 'oficina'].includes(m?.tipo) || (esLlena(o?.tipo) && !J.enMano && !c?.tirando))) return P.usar.call(J); if (m?.tipo === 'bulto') this.toma = m.b.t; if (m || J.viaja || J.enMano || c?.tirando) this.pedir('usar', []) }
    J.poner = (sigue) => { if (!sigue) J.fijoP = J.enMano ? null : J.inv.pieza; if (J.fijoP && !(J.receptor() && J.fuente(J.receptor()))) return J.partes[J.fijoP] > 0 && this.pedir('poner', [!!sigue]); if (sigue && !J.enMano && !J.mochila.length && !(J.receptor() && J.fuente(J.receptor()))) return; if (J.mira || J.enMano || J.mochila.length) this.pedir('poner', [!!sigue]) }
    J.volver = () => { this.pedir('volver', []); return '' }; J.llevarPiezas = () => { const f = J.tirar; J.tirar = nada; try { P.llevarPiezas.call(J) } finally { J.tirar = f } }
    J.comprar = (k) => { const p = precioDe(J.e, k); if (p === null || J.traba(k)) return false; if (J.e.dinero + 1e-6 < p) { J.son.no(); return false } this.di({ a: 'comprar', v: k }); return false }
    J.filtrar = (o, L, por) => { this.di({ a: 'filtrar', i: o.nid, v: L || [], p: por || 0 }); P.filtrar.call(J, o, L, por) }
    J.nombrar = (o, t) => { this.di({ a: 'nombre', i: o.nid, v: String(t) }); P.nombrar.call(J, o, t) }; const uso = J.usoDe; J.usoDe = (o, n) => { P.usoDe.call(J, o, n); uso(o, n) }
    J.brazo = (o, s, d) => { this.di({ a: 'brazo', i: o.nid, s, d }); P.brazo.call(J, o, s, d) }
    J.ramal = (o, b) => { this.di({ a: 'ramal', i: o.nid, v: b || 0 }); P.ramal.call(J, o, b) }
    J.empaca = (o, L) => { this.di({ a: 'empaca', i: o.nid, v: L || [] }); P.empaca.call(J, o, L) }
    let tS = -1e9; J.senalar = () => { const p = P.senalar.call(J); if (p && performance.now() - tS > 400) { tS = performance.now(); this.di({ a: 'senal', p }) } }
    J.pegar = () => { const n = J.plano !== this.plano; this.plano = J.plano; this.di({ a: 'golpe', h: EN_MANO.indexOf(J.manos.tipo), r: J.modos.rellenar, n: n ? 1 : 0, ...this.donde() }); return 0.03 }
    // Armar: se ve acá y se pone allá
    J.colocar = J.colocarMina = (nuevo) => { if (nuevo) this.clic(0) }; J.clicArmar = (b) => { if (J.guion) P.clicArmar.call(J, b); else if (b === 0) { if (J.armando && !J.mueve && TRAZABLES.includes(J.parte)) (J.armando === 'mina' ? P.colocarMina : P.colocar).call(J, true); else this.clic(0) } else if (b === 2) { if (J.mueve) return J.dejarMover(); J.saca = null; J.mantener(); this.clic(2) } }
    J.construir = (t) => { const f = (v) => Math.round(v * 1000) / 1000; this.di({ a: 'trazar', t: J.armando, k: t.tipo, l: t.celdas, y: f(t.y), s: t.sube0, u: t.sube, r: J.rumbo, fo: t.forma || 0, ca: t.calco, ...this.donde() }) } // el recorrido entero, de una vez: allá se revisa de nuevo
    J.terminarSacar = nada; const salida = J.cambiarSalida; J.cambiarSalida = (o, n) => { o.sale = n; salida(o, n) }; J.soltarArmar = (b) => { if (this.apretado === b) { this.di({ a: 'armarFin', x: this.gesto, v: b }); this.apretado = null } P.soltarArmar.call(J, b) }
    J.armar = (si, t) => { if (this.apretado !== null) J.soltarArmar(this.apretado); return P.armar.call(J, si, t) }; J.seguirSacando = nada; J.anotar = nada; J.sacarMina = (o) => { if (o) this.quitar(o) }; J.sacarParte = (o) => { if (o) this.quitar(o) }; J.limpiarMina = () => Mi.unir()
    // Lo que decide el anfitrión
    J.guardar = async () => true; J.copiar = J.traerCopia = async () => false; J.mirarLogros = nada; J.cuidarAntorcha = () => J.caerAntorcha(); J.vestir = (A) => { P.vestir.call(J, A); this.di({ a: 'aspecto', v: A }) }
    J.llevar = () => { if (Mi.vagones.includes(J.viaja)) P.llevar.call(J); else J.viaja = null }; const cc = J.cambiarCarro, ct = J.contarCarros; J.contarCarros = () => { ct.call(J); this.carro() }; J.cambiarCarro = (n) => { cc.call(J, n); this.carro(); for (const p of C.lista) if (p.cuerpo && !p.rastro) this.quieta(p) }
    O.paso = () => this.pasoObra(); Mi.paso = () => this.pasoMina(); O.recoger = Mi.recoger = nada; C.tras = () => this.pasoPiezas(); J.bultos.tras = nada; E.paso = (j) => this.pasoElev(j); const tras = E.tras; E.tras = () => tras.call(E, null); const cu = J.caja.cuentas; J.caja.cuentas = (t) => cu.call(J.caja, t + (this.desfase || 0)); const pt = J.caja.porTipo; J.caja.porTipo = (t) => pt.call(J.caja, t + (this.desfase || 0))
    this.desfase = this.reloj0 - J.reloj; this.parar = latir(J); addEventListener('pagehide', () => { if (!this.yendo) this.di({ a: 'chau' }) }); this.eAntes = { ...J.e }
  }
  anota(id, o, k) { o.nid = id; this.cosas.set(id, { o, k }) }
  cosa(id, ...k) { const q = this.cosas.get(id); return q && k.includes(q.k) ? q.o : null }
  /** El carro y los pedazos van a donde dice el anfitrión: acá la física no los mueve */
  carro() { for (const c of this.J.carros) { if (c.rr) continue; c.cuerpo.setBodyType(KIN, true); c.yo = this.J.jug; c.tiro = 1.5; c.rr = new Rastro(); c.paso = (j) => { if (!c.quien) Object.getPrototypeOf(c).paso.call(c, j); else c.chocar(false) }; c.tras = () => this.pasoCarro(c); c.agarrar = c.soltar = nada } }
  quietoB(b) { b.cuerpo.setBodyType(KIN, true); b.rastro = new Rastro(); b.dorm = true }
  quieta(p) { p.cuerpo.setBodyType(KIN, true); p.rastro = new Rastro() }
  alLugar(p, l, q) { p.lugar = l; p.local.copy(p.carro.lugares[l] || p.local); if (Array.isArray(q)) p.localQ.copy(Q4(q)); p.col.setTranslationWrtParent(p.local); p.col.setRotationWrtParent(p.localQ) }

  // ---------- Pedir ----------
  donde() { const J = this.J, j = J.jug, p = j.pose.p, e = !J.viaja && J.elev.lleva(p); return { p: [p.x, e ? p.y - J.elev.y : p.y, p.z], g: j.giro, c: j.cabeceo, b: j.baja, q: j.agachado ? 1 : 0, e: e ? 1 : 0 } }
  mira() { const m = this.J.mira; return m ? { t: m.tipo, i: m.c ? this.J.carros.indexOf(m.c) : (m.p || m.q || m.o || m.b)?.nid, d: m.dentro ? 1 : 0, n: m.piso } : undefined }
  /** Lo que uno elige solo: el inventario. Va cuando cambia, y siempre antes de un pedido, así el anfitrión sabe qué hay en la mano. */
  mio() { const m = { a: 'mio', inv: this.J.inv.datos() }, s = JSON.stringify(m); if (s !== this.dicho) { this.dicho = s; this.di(m) } }
  pedir(a, v) { this.mio(); const A = ACCIONES[a].map((t, i) => (t === 'o' ? v[i]?.nid || 0 : t === 'si' ? !!v[i] : Number(v[i]) || 0)); this.di({ a, v: A, m: this.mira(), d: this.J.elev.destino, ...this.donde() }) }
  clic(b) { const J = this.J; if (!J.armando) return; this.apretado = b; J.trazo = J.borra = J.cuenta = null; this.di({ a: 'armar', t: J.armando, k: J.parte, r: J.rumbo, w: J.mueve?.nid || 0, v: b, x: ++this.gesto, m: this.mira(), ...this.donde() }) }

  // ---------- Lo que llega ----------
  /** Los personajes cargados por los demás: se los da el anfitrión */
  get modelos() { return this.modelos_ ||= new Reparto((_, id) => this.di({ a: 'dame', v: id }), (id) => { for (const c of this.compas.values()) if (c.aspecto === id) c.vestir(id) }) }
  oye(b) {
    if (b[0] === M.MODELO) return this.modelos.llega(0, b)
    if (b[0] === M.TERRENO) return this.terreno(new Lector(b)); if (b[0] === M.DENTRO) return this.dentro(new Lector(b)); if (b[0] !== M.JSON) return; const J = this.J, m = limpio(desempacar(b))
    switch (m.k) {
      case 'e': return this.mejoras(m.e)
      case 'mundo': return this.mundo(m)
      case 'piezas': return this.piezas(m)
      case 'senal': if (m.n !== this.n) J.verSenal(m.n, this.jugadores.find((q) => q.n === m.n)?.nombre || 'Alguien', m.p); return
      case 'golpes': J.golpes = m.L.map(([x, y, z, d]) => ({ x, y, z, d, max: 1 })); return J.pintarGrietas()
      case 'sala': return this.alSala(m)
      case 'entran': return this.entran(m.L)
      case 'arranca': this.corre = true; J.ui.espera(null); return this.alArrancar()
      case 'gente': return this.gente(m.L, m.a)
      case 'dame': if (m.v === this.J.aspecto || m.v === leerAspecto()) this.modelos.dar(m.v, this.lazo); return // el propio, y ningún otro
      case 'yo': return this.yo(m)
      case 'mover': J.viaja = null; J.jug.mover(V3(m.p)); J.jug.ojoY = undefined; J.gacho = false; if (m.v) { J.jug.giro = 0; J.jug.cabeceo = -0.05; J.ultPlano = J.plano = null; J.son.panel(true) } return
      case 'dejo': if (J.mueve) J.dejarMover(); return
      case 'compro': J.sugerido.compra = true; J.son.compra(); J.alComprar(m.v); if (J.enBanco) J.ui.cobro(); return
      case 'cu': return this.cuentas(m)
      case 'ping': this.ms = new Map(m.L); for (const q of this.jugadores) q.ms = this.ms.get(q.n); return
      case 'fx': for (const f of m.L) try { this.efecto(f) } catch (e) { console.warn('Efecto', f[0], e.message) } return
      case 'chau': return this.afuera('cerrada')
    }
  }
  efecto([k, a, b, c]) {
    const J = this.J, S = J.son, vec = (v) => (Array.isArray(v) ? V3(v) : new T.Vector3(v.x, v.y, v.z))
    if (k === 'a') J.ui.aviso(String(a), b); else if (k === 'v') J.ui.avance(+a)
    else if (k === 's' && SONIDOS.has(a)) c ? S.aca(vec(c), () => S[a](...b)) : S[a](...b); else if (k === 'p' && ['astilla', 'chispas', 'nube'].includes(a)) J.part[a](...b)
    else if (k === 't') { const o = this.cosa(a, 'mina'); if (esTaladro(o?.tipo)) J.tendido.alCavar(o, V3(b), c) } else if (k === 'c') S.caida(V3(a), +b, a[1] > -0.3)
    else if (k === 'm') { J.sugerido.venta = true; if (J.reloj - (J.tVenta || -9) > 4) J.suma = 0; J.tVenta = J.reloj; J.suma += +a; const p = V3(b); if (J.jugando && p.distanceTo(J.jug.pose.p) < 13) { S.aca(p, () => S.moneda((J.nVenta = ((J.nVenta || 0) + 1) % 4) * 2)); J.ui.ganancia(J.suma) } }
  }
  mejoras(e) {
    const J = this.J, A = this.eAntes; this.eAntes = { ...e }; for (const k in J.e) if (!(k in e)) delete J.e[k]; Object.assign(J.e, e); const cambio = Object.keys({ ...A, ...e }).filter((k) => k !== 'dinero' && k !== 'regalo' && A[k] !== e[k])
    if (cambio.length) { if (cambio.includes('carro') && (J.carro ? J.carro.nivel + 1 : 0) !== e.carro) J.cambiarCarro(e.carro); if (cambio.includes('otrocarro')) J.contarCarros(); const t = J.manos.tipo; if (t && cambio.includes(t) && J.tiene(t)) J.manos.poner(t, herramienta(J.e, t)); J.efectos(); for (const c of this.compas.values()) c.tomar(c.tipo) } if (J.enBanco) J.ui.cobro()
  }
  terreno(r) {
    const t = this.J.terreno, N = 4096, M = this.J.mallas, yo = this.J.jug.pose.p; r.u8(); let hubo = false, cerca = false
    while (r.queda) {
      const c = r.u16(), a = t.leerTrozo(c), q = a.slice(); if (!r.u8()) q.set(soltar(r, N * 2)); else for (let n = r.u16(); n > 0; n--) { const i = r.u16(), l = r.u8(); q.set(r.b.subarray(r.i, r.i += l), i); q.set(r.b.subarray(r.i, r.i += l), i + N) }
      t.ponerTrozo(c, q); t.porTrozo(c, (n, i) => { if (q[i] !== a[i] || q[i + N] !== a[i + N]) { t.tocar(n); hubo = true; cerca ||= t.junto(c, yo, 3) } })
    }
    if (!hubo) return; cerca ? M.actualizar() : M.empezar() /* lo que cavó a mano se ve ya; lo de lejos, de a poco */; this.J.revisar = 2
  }
  quitar(o) {
    const J = this.J, M_ = J.tendido, k = this.cosas.get(o.nid)?.k; if (!k) return; this.cosas.delete(o.nid); if (J.viaja === o) J.viaja = null
    if (k === 'obra') { if (J.obra.lista.includes(o)) J.obra.quitar(o); return o.tipo === 'montacargas' } if (k === 'pared') return void J.pared.sacar(o); if (k === 'bulto') return void J.bultos.quitar(o); if (k === 'mina') { M_.carga = true; try { M_.quitar(o) } finally { M_.carga = false } M_.unir(o) } else M_.quitar(o)
  }
  mundo({ q, p }) {
    const J = this.J, O = J.obra, M_ = J.tendido, unir = [], focos = []; let pozos = false; for (const id of q) { const c = this.cosas.get(id); if (c && c.k !== 'pieza' && this.quitar(c.o)) pozos = true }
    for (const [k, id, d] of p) {
      let o = this.cosa(id, k)
      if (k === 'obra') {
        const [tipo, i, c, r, pag, mas = {}] = d; if (o && (o.i !== i || o.k !== c || o.tipo !== tipo || o.alt !== (mas.alt || 0))) { this.quitar(o); o = null }
        if (!o) { o = O.poner(tipo, i, c, r, pag, [], mas); if (tipo === 'montacargas') { o.hechos = o.P.length; pozos = true } this.anota(id, o, k) } else { o.pagado = pag; if (o.pila) o.solo = soloDe(mas.solo); o.filtro = mas.filtro || null; o.por = porDe(mas.por, o.filtro); o.nom = mas.nom || ''; o.bif = ramalDe(mas.bif); if (tipo === 'grua') { o.saca = mas.saca || null; o.deja = mas.deja || null; J.brazos.ver(o) } o.sale = mas.sale || 0; if (tipo === 'montacargas' && o.sube !== (mas.sube || 0)) O.alPiso(o, mas.sube || 0); o.r === r ? O.unir() : O.girar(o, r) }
      } else if (k === 'mina') {
        const [tipo, i, c, y, r, pag, con, ag, filtro, sen, bif, saca, deja, por, nom, uso, lado] = d; if (o && (o.i !== i || o.k !== c || o.y !== y || o.tipo !== tipo)) { this.quitar(o); o = null }
        if (!o) { M_.carga = true; try { o = M_.poner(tipo, i, c, y, r, pag, { con, ag, filtro, sen, bif, saca, deja, por, nom, uso, lado }, false) } finally { M_.carga = false } this.anota(id, o, k) } else { if (o.comp) { o.comp.ida = null; if (sen >= 0 && sen !== null) for (const u of o.comp.L) u.sen = undefined } /* el sentido lo dice un solo riel: el del anfitrión */ Object.assign(o, { r, pagado: pag, con: new Set(con), ag, filtro: filtro || null, por: porDe(por, filtro), nom: nom || '', uso: uso || 0, ...(tipo === 'taladro' && { lado: lado ?? null }), bif: ramalDe(bif), sen, saca, deja }); if (tipo === 'gruamina') J.brazos.ver(o) } unir.push(o)
      } else if (k === 'vagon') { const [riel, pag, a, b, s, modo, sale] = d; if (o) { o.pagado = pag; continue } for (const u of unir.splice(0)) M_.unir(u); const x = this.cosa(riel, 'mina'); if (x) this.anota(id, M_.ponerVagon(x, pag, { a, b, s, modo, sale }), k) }
      else if (k === 'foco') { if (!o) { M_.carga = true; try { o = M_.ponerFoco(V3(d[0]), new T.Vector3(...d[1]), d[2]) } finally { M_.carga = false } this.anota(id, o, k) } focos.push([o, d[3]]) }
      else if (k === 'bulto') { const [t, n, p, q] = d; if (!o) { if (!PIEZAS.includes(t)) continue; o = J.bultos.crear(t, n, null, V3(p), null, Q4(q)); this.anota(id, o, k); this.quietoB(o) } else o.n = n; o.rastro.pon({ t: this.t, p: V3(p), q: Q4(q), fin: true }); o.dorm = false }
      else if (k === 'pared' && !o) this.anota(id, J.pared.poner(V3(d[0]), new T.Vector3(...d[1])), k)
    }
    for (const u of unir) M_.unir(u); if (focos.length) { for (const [f, de] of focos) f.de = de < 0 ? M_.cajas[-1 - de] || null : this.cosa(de, 'foco'); M_.recablear() } if (pozos) { J.ponerCargas(); J.rehacerGalpon() }
  }
  piezas({ t, n, q, c, v }) {
    const J = this.J, C = J.carbon; for (const id of q) { const p = this.cosa(id, 'pieza'); this.cosas.delete(id); if (p && !p.fuera) C.quitar(p) } if (J.llevo.some((p) => p.fuera)) J.llevo = J.llevo.filter((p) => !p.fuera)
    const alCarro = (p, l, lq, tarda) => { const k = J.carros[Math.floor(l / 1000)]; if (!k) return; l %= 1000; if (p.carro) C.sacarDelCarro(p); k.libre = () => l; try { C.meter(p, k, tarda) } finally { delete k.libre } this.alLugar(p, l, lq); p.rastro = null }
    for (const [id, tipo, kg, forma, p, g, l, lq, vuelo] of n) { if (this.cosas.has(id) || !MINERALES[tipo]) continue; const o = C.crear(kg, V3(p), null, Q4(g), tipo, forma); if (!o) continue; this.anota(id, o, 'pieza'); this.quieta(o); if (l >= 0) alCarro(o, l, lq, vuelo || 0.01); else o.rastro.pon({ t, p: V3(p), q: Q4(g) }) }
    for (const [id, l, a, b, tarda] of c) { const p = this.cosa(id, 'pieza'); if (!p) continue; if (l >= 0) alCarro(p, l, b, tarda); else { if (p.carro) { C.sacarDelCarro(p); this.quieta(p) } p.dorm = false; const m = { t, p: V3(a), q: Q4(b), fin: l === -2 }; if (!p.rastro.pon(m)) p.rastro.L[p.rastro.L.length - 1] = m } }
  }
  gente(L, a) {
    const J = this.J, hay = new Set(), antes = this.jugadores; this.jugadores = L.map(([n, nombre, , am]) => ({ n, am, nombre: nombreOk(nombre) || 'Minero', yo: n === this.n, jefe: !n, ms: this.ms?.get(n), via: n === 0 ? this.via : '' }))
    for (const [n, , aspecto] of L) { if (n === this.n || n >= TOPE) continue; hay.add(n); const no = this.jugadores.find((q) => q.n === n).nombre; let c = this.compas.get(n); if (c && c.nombre !== no) { c.quitar(); this.compas.delete(n); c = null } if (!c) { c = new Compa(J, n, no, revisar(aspecto)); this.compas.set(n, c); if (antes.length) J.ui.aviso(`${no} entró a la mina`) } if (c.aspecto !== revisar(aspecto)) c.vestir(revisar(aspecto)); }
    for (const c of this.compas.values()) this.modelos.falta(c.aspecto, 0)
    for (const q of this.jugadores) q.jug = q.yo ? J.jug : this.compas.get(q.n)?.jug
    for (const [n, c] of this.compas) if (!hay.has(n)) { J.ui.aviso(`${c.nombre} se fue`); c.quitar(); this.compas.delete(n) } J.gente = [J.jug, ...[...this.compas.values()].map((c) => c.jug)]; if (Array.isArray(a)) this.antorcha(a); this.alCambiar?.()
  }
  /** Hay una sola, y dónde está lo dice el anfitrión */
  antorcha([n, p, u]) { const J = this.J, A = J.ant; J.antN = u.map(Number); if (n < 0) A.clavar(V3(p), new T.Vector3(...J.antN)); else A.lleva = n === this.n ? J.jug : this.compas.get(n)?.jug || null }
  yo(m) {
    const J = this.J, antes = J.partes; J.mochila = m.m.map(([kg, t]) => ({ kg, t })); J.partes = partesDe(m.p); J.acomodar(true); if (this.toma && J.partes[this.toma] > antes[this.toma]) { J.empunar(this.toma); this.toma = null } if (J.enBanco && J.ui.actual === 'inventario' && !J.ui.inv.lleva) J.ui.inv.pintar()
    const L = m.l.map((id) => this.cosa(id, 'pieza')).filter((p) => p?.cuerpo); for (const p of J.llevo) if (!L.includes(p) && !p.fuera && p.cuerpo) { p.cuerpo.setBodyType(KIN, true); p.rastro = new Rastro(); p.dorm = false } for (const p of L) if (!J.llevo.includes(p)) { p.cuerpo.setBodyType(R.RigidBodyType.Dynamic, true); p.cuerpo.setAngularDamping(8); p.dorm = false } J.llevo = L
    const w = m.v ? this.cosa(m.v, 'vagon') : null; if (w !== J.viaja) { if (w) { if (J.armando) J.armar(false); J.rumboW = undefined; J.sugerido.viaje = true } J.viaja = w }
    if (m.x !== this.gesto || this.apretado === null) return; const z = Array.isArray(m.t) ? { i: m.t[0], k: m.t[1] } : m.t ? this.cosa(m.t, 'mina', 'foco') : null; J.trazo = z; J.cuenta = m.c && m.c.tipo ? m.c : null; J.borra = m.b || null; J.falta = m.f
  }
  cuentas({ cu, caja, reloj }) { const J = this.J, A = J.cu.logros; if (cu.hechosPed > (J.cu.hechosPed || 0) && cu.ultPed) J.pedidoListo(+cu.ultPed[0], +cu.ultPed[1]); J.cu = { sacos: {}, ...cu, logros: cu.logros || {} }; for (const l of LOGROS) if (J.cu.logros[l.k] && !A[l.k]) { J.son.hallazgo(); J.ui.aviso(`Logro: ${l.nombre}`) } J.caja.L = caja.map((q) => ({ m: +q.m, v: +q.v, d: q.d || {} })); this.desfase = reloj - J.reloj; J.verTrofeos() }
  /** Qué hay adentro de cada cosa. Lo que ya se movía acá se corrige de a poco; lo que cambió de lugar, vuela hasta el nuevo. */
  dentro(r) {
    const J = this.J, O = J.obra, M_ = J.tendido, vistos = []; r.u8()
    while (r.u8()) {
      const id = r.u32(), q = this.cosas.get(id), o = q?.o, tipo = o?.tipo; if (!o) return /* algo que todavía no llegó: en el próximo aviso viene entero */; const cinta = tipo === 'cinta' || tipo === 'cintamina', sis = q.k === 'obra' ? O : M_; if (cinta) o.turno = r.u8()
      if (esBrazo(o)) { const est = r.u8(), t = r.u16() / 1000, n = r.u16(), a = r.u8(), b = r.u8(); if (est !== o.est || Math.abs(o.t - t) > 0.6) { o.est = est; o.t = t } if (o.n !== n) { o.n = n; o.vis = null; o.carga = [a, b].filter((t) => n && MINERALES[t]).map((t) => ({ t, kg: 2 })) } r.u16(); continue }
      if (tipo === 'montacargas') { const est = r.u8(), y = r.i16() / 400, piso = r.u8(), manda = r.u8(), llama = r.u8(); r.u16(); if (est !== o.est) { O.alMontar?.(est % 2 ? 'sale' : 'llega', o); o.saco = O.n; if (est % 2) { o.desde = est === 1 ? o.para : o.y; o.vel = 0 } } o.est = est; o.piso = Math.min(piso, o.P.length - 1); o.para = o.P[o.piso]; o.manda = !!manda; o.llama = llama === 255 ? null : llama; if (!(est % 2)) o.y = est ? o.techo : o.para; else o.atras = y - o.y /* se enteró tarde: lo alcanza de a poco */ }
      else if (q.k === 'obra' && (esMaquina(o) || tipo === 'ventanilla')) { const t = r.u16() / 1000; if (Math.abs(o.t - t) > 0.4) o.t = t; if (o.pila) { o.pila = {}; for (let k = r.u8(); k > 0; k--) { const t = r.u8(), n = r.u8(); if (MINERALES[t]) o.pila[t] = [n, n] } } }
      else if (o.G) { o.G = {}; o.n = 0; for (let k = r.u8(); k > 0; k--) { const t = r.u8(), n = r.u32(), kg = r.u32() / 10; if (MINERALES[t]) { o.G[t] = [n, kg]; o.n += n } } }
      else if (esTaladro(tipo)) { o.avance = r.u16() / 1000; const f = r.u8(), q = r.u16() / 1000, n = r.u8(), dy = r.i16() / 1000, s = f & 2 ? 1 : f & 4 ? -1 : 0; o.anda = !!(f & 1); const m = o.mueve, t = J.reloj; if (!!s !== !!m || (s && m.n !== n)) { o.mueve = s ? { s, q, v: q, n, dy, q0: q, t0: t, va: 0 } : null; M_.sucios.add(M_.sector(o.i, o.k, o.y)) } else if (s) { m.dy = dy; m.va = Math.max(0, q - m.q0) / Math.max(0.3, t - m.t0); m.q = m.va ? Math.max(q, m.q) : q; m.q0 = q; m.t0 = t } /* entre aviso y aviso sigue a esa velocidad */ o.dice = r.texto() }
      else if (tipo === 'vagoneta') {
        const x = this.cosa(r.u32(), 'mina'), ab = r.u8(), s = r.u8() / 200, f = r.u8(), sale = r.u8(), t = r.u16() / 100, traba = r.u8(); if (x) Object.assign(o, { riel: x, a: ab >> 2, b: ab & 3, s }); const anda = !!(f & 1); if (anda !== o.anda) M_.alVagon?.(anda ? 'sale' : 'para', o)
        Object.assign(o, { anda, manda: !!(f & 2), jinete: !!(f & 4), modo: f & 8 ? 'vaciar' : 'llenar', carga: !!(f & 16), tapan: f & 32 ? [o] : null, sale, t, traba }); if (!anda && x && !(o.rastro?.L.length && this.t - o.rastro.L.at(-1).t < 1000)) { M_.situar(o); o.p0.copy(o.p); o.cuerpo.setTranslation(o.p, true); o.cuerpo.setRotation(o.q, true) }
      }
      const n = r.u16(), L = []; for (let i = 0; i < n; i++) L.push([r.u32(), r.u8(), r.u16() / 100, r.u16(), r.u8()]); vistos.push([o, sis, cinta, L])
    }
    const va = new Map(vistos.map((q) => [q[0], []])), ahora = J.reloj
    for (const [o, sis, cinta, L] of vistos) L.forEach(([id, t, kg, a, b], i) => {
      if (!MINERALES[t]) return; let u = this.fichas.get(id); if (!u) { u = o.L[i] && !o.L[i].id && o.L[i].t === t ? o.L[i] : O.ficha(t, kg); u.id = id; this.fichas.set(id, u) } u.visto = ahora; const antes = u.en || (o.L.includes(u) ? o : null), s = a / 200, mueve = antes && antes !== o && !antes.fuera
      if (mueve && cinta && antes.tipo === o.tipo) { if (antes.bif && antes.lados.some((q) => q[0] === o)) { u.o = this.lugar(antes, u); u.v = 0 } if (o.va === antes && 1 + u.s - s < 0.45) { (va.get(antes) || va.set(antes, [...antes.L.filter((q) => q !== u)]).get(antes)).push(u); return } } else if (mueve && antes.L.includes(u)) { u.o = this.lugar(antes, u); u.v = 0 }
      if (t !== u.t) { u.o = this.lugar(o, u); u.v = 0; u.t = t; u.f = 0; Q.setFromAxisAngle(V.set(0, 1, 0), -o.r * Math.PI / 2); u.q.copy(Q); O.alHacer?.(u, o) } u.kg = kg; u.e = escala(t, kg)
      if (cinta) { if (antes === o && Math.abs(s - u.s) < 0.3) u.s += (s - u.s) * 0.35; else u.s = s; u.de = b & 3 } else { u.n = a; u.fin = !!b; if (o.tipo === 'ventanilla' && antes !== o) u.x = undefined } u.en = o; va.get(o).push(u)
    })
    for (const [o, L] of va) { if (o.tipo === 'cinta' || o.tipo === 'cintamina') L.sort((a, b) => b.s - a.s); else if (o.tipo === 'ventanilla' || o.tipo === 'entrega') { for (const u of o.L) if (!L.includes(u) && (u.x !== undefined || o.tipo === 'entrega')) O.salir(u, o) } else if (o.pila) for (const u of L) if (u.fin && !o.L.includes(u) && MINERALES[u.t].de && o.L.length) O.alHacer?.(u, o); for (const u of o.L) if (!L.includes(u) && u.en === o) u.en = null; o.L = L; for (const [q] of vistos) if (q !== o && q.L.some((u) => L.includes(u))) q.L = q.L.filter((u) => !L.includes(u)) }
    if (this.fichas.size > 400) for (const [id, u] of this.fichas) if (!u.en && ahora - u.visto > 10) this.fichas.delete(id)
  }
  /** Alguien puso un mineral en una cinta, un almacén o una máquina: vuela desde donde estaba */
  entran(L) {
    for (const [nid, id, t, kg, f, p, s, de, n] of L) { const o = this.cosas.get(nid)?.o; if (!o?.L || !MINERALES[t] || this.fichas.has(id)) continue; const u = this.J.obra.ficha(t, kg, V3(p)); Object.assign(u, { id, s, de, n, en: o, visto: this.J.reloj }); if (f < formasDe(t)) u.f = f; this.fichas.set(id, u); o.L.push(u) }
  }
  lugar(o, u) { return (o.riel || o.con ? this.J.tendido : this.J.obra).donde(o, u, new T.Vector3()) }
  /** 20 veces por segundo: dónde está lo que se mueve */
  poses(b) {
    if (!this.montada) return; const r = new Lector(b); if (r.u8() !== M.POSES) return; const t = r.u32(); this.hora.llega(t)
    while (r.queda) switch (r.u8()) {
      case 1: { const c = this.compas.get(r.u8()), m = leerPose(r); m.t = t; c?.rastro.pon(m); break }
      case 2: { const y = r.i16() / 400, f = r.u8(), h = r.u8(), v = r.u16() / 1000; this.elev.pon({ t, y, anda: !!(f & 1), mete: !!(f & 2), h, v }); break }
      case 3: { const i = r.u8(), n = r.u8(), p = r.pos(), q = r.giro(); this.J.carros[i]?.rr?.pon({ t, p, q, n }); break }
      case 4: { const w = this.cosa(r.u32(), 'vagon'), p = r.pos(), q = r.giro(); if (w) (w.rastro ||= new Rastro()).pon({ t, p, q }); break }
      case 5: { const o = this.cosa(r.u32(), 'pieza'), p = r.pos(), q = r.giro(); if (o?.rastro) { o.rastro.pon({ t, p, q }); o.dorm = false } break }
      case 6: { const o = this.cosa(r.u32(), 'bulto'), p = r.pos(), q = r.giro(); if (o) { o.rastro.pon({ t, p, q }); o.dorm = false } break }
      default: return
    }
  }

  // ---------- Marcha ----------
  paso() { this.t = this.hora.paso(PASO * 1000); for (const c of this.compas.values()) c.paso(this.t, (id) => this.cosa(id, 'vagon')); this.J.elev.dy ||= 0 }
  /** La plataforma: sigue a la del anfitrión. Quien va arriba se mueve con ella. */
  pasoElev(jug) {
    const E = this.J.elev, r = this.elev.en(this.t); E.dy = 0; if (r) {
      const [a, b, k] = r, m = k < 0.5 ? a : b, iba = E.anda; let y = a.y + (b.y - a.y) * k; E.mete = m.mete ? (E.mete || { t: 0 }) : null; E.hacia = Math.min(m.h, E.L.length - 1); E.anda = m.anda; E.v = m.v; if (!m.anda) y = E.L[E.hacia]; E.dy = y - E.y; if (Math.abs(E.dy) > 1.5) { E.y = y; E.dy = 0 } else if (!m.anda && Math.abs(E.dy) > 0.05) { E.dy = Math.sign(E.dy) * 0.05; E.anda = true }
      if (iba && !E.anda) { E.v = 0; E.destino = E.hacia ? 0 : Math.min(E.hondo || 1, E.L.length - 1); if (E.hacia) E.hondo = E.hacia; E.alLlegar?.() } else if (!iba && E.anda) E.alSalir?.()
    }
    for (const p of E.P_) { p.cerrada = !E.esta(p.n); if (p.col.isEnabled() !== p.cerrada) p.col.setEnabled(p.cerrada) } if (!E.dy) return
    E.cuerpo.setNextKinematicTranslation({ x: E.cx, y: E.y + E.dy, z: 0 }); E.metros += Math.abs(E.dy); E.giro += E.dy / 0.15; if (E.dy < 0) E.rescatar(jug, null, { lista: [] })
  }
  pasoCarro(c) {
    const J = this.J, r = c.rr.en(this.t), P = c.pose; P.p0.copy(P.p); P.q0.copy(P.q); c.rapidez = 0; if (r) {
      const [a, b, k] = r, n = (k < 0.5 ? a : b).n; P.p.lerpVectors(a.p, b.p, k); P.q.slerpQuaternions(a.q, b.q, k); if (P.p.distanceTo(P.p0) > 2) { P.p0.copy(P.p); P.q0.copy(P.q) } c.cuerpo.setTranslation(P.p, false); c.cuerpo.setRotation(P.q, false); const d = V.copy(P.p).sub(P.p0); c.rapidez = Math.hypot(d.x, d.y - J.elev.dy, d.z) / PASO; c.rodado += d.dot(new T.Vector3(0, 0, 1).applyQuaternion(P.q))
      const j = n === 255 ? null : n === this.n ? J.jug : this.compas.get(n)?.jug || null; if (j !== c.quien) { c.quien = j; c.puntos = null; c.tiro = 1.5; if (j) c.giro = j.giro }
    }
    if (c.quien) { c.atar(c.quien); c.colgar(J.terreno, c.quien) } return false
  }
  pasoPiezas() {
    const J = this.J, C = J.carbon; for (const b of J.bultos.lista) { if (b.dorm) continue; const r = b.rastro.en(this.t); if (!r) continue; const [x, y, k] = r, P = b.pose; P.p0.copy(P.p); P.q0.copy(P.q); P.p.lerpVectors(x.p, y.p, k); P.q.slerpQuaternions(x.q, y.q, k); b.cuerpo.setTranslation(P.p, false); b.cuerpo.setRotation(P.q, false); if (x.fin && x === y && this.t > x.t) { b.dorm = true; b.quieto = false } }
    for (const p of C.lista) {
      if (!p.cuerpo) { if (p.vuelo > 0 && (p.vuelo -= PASO) <= 0) C.alMeter?.(p); continue } if (J.llevo.includes(p)) { p.pose.leer(p.cuerpo); continue } if (p.dorm) continue; const r = p.rastro?.en(this.t); if (!r) continue
      const [a, b, k] = r, P = p.pose; P.p0.copy(P.p); P.q0.copy(P.q); P.p.lerpVectors(a.p, b.p, k); P.q.slerpQuaternions(a.q, b.q, k); if (P.p.distanceTo(P.p0) > 2) P.p0.copy(P.p); p.cuerpo.setTranslation(P.p, false); p.cuerpo.setRotation(P.q, false); if (a.fin && a === b && this.t > a.t) p.dorm = true
    }
  }
  /** Los ramales, acá: de cinta a cinta se decide igual; hacia lo demás espera a lo que diga el anfitrión */
  D(sis) { const M = (this.Ds ||= new Map()); let d = M.get(sis); if (!d) M.set(sis, d = { get gap() { return sis.gap }, get pasa() { return sis.pasa }, hueco: (n) => (['cinta', 'cintamina'].includes(n.tipo) ? sis.hueco(n) : 'duda'), derecho: (o) => (o.va ? d.hueco(o.va) : o.baja ? 'duda' : 'no'), sigue: (o) => sis.sigue(o), sirve: (x, u) => sis.sirve(x, u), porLado: (o, u, x) => { sis.porLado(o, u, x); u.en = x.n } }); return d }
  /** Las cintas siguen solas; lo que llega a la punta pasa a la que sigue si es otra cinta, y si no, espera */
  correr(o, sis, pasa) {
    if (o.bif) pasoRamal(o, this.D(sis))
    const L = o.L, G = sis.gap, va = !o.bif && L.length && o.filtro && o.lados?.length && aparta(o, L[0].t, sis === this.J.obra ? (q) => q[1] : (q) => (q[1] + 2) % 4); if (!o.bif) for (let j = 0; j < L.length; j++) { const u = L[j], m = j ? L[j - 1].s - G : va ? Math.max(0.5, u.s) : 1, s = Math.min(u.s + pasa, m); u.mov = s > u.s + 1e-6; if (s > u.s) u.s = s }
    const u = L[0]; if (!u || va || u.s < 1 || o.va?.tipo !== o.tipo || !sis.cabe(o.va)) return; L.shift(); sis === this.J.obra ? sis.meter(o.va, u, o.r) : sis.meter(o.va, u, (o.r + 2) % 4); u.en = o.va
  }
  pasoObra() {
    const O = this.J.obra; O.n++; O.fase = (O.fase + O.pasa) % 1; for (const o of O.cintas) this.correr(o, O, O.pasa)
    for (const o of O.lista) {
      if (esMaquina(o)) { let k = 0, u = null; for (const q of o.L) if (!q.fin) { u ||= q; q.k = k++ } o.anda = !!(u && u.v >= 1 && o.L.length - k < O.tope(o) && O.trabaja(o, u.t)); if (!o.anda) continue; const tarda = O.tarda(o.tipo); o.t = Math.min(tarda, o.t + PASO); if (O.n % 20 === 0) O.alTrabajar?.(o, o.t / tarda) }
      else if (o.tipo === 'ventanilla') o.L.forEach((u, n) => { O.enFila(u, n) })
      else if (o.tipo === 'montacargas' && o.est % 2) { if (o.atras) { const d = o.atras * 0.06; o.y += d; o.atras = Math.abs(o.atras) < 0.01 ? 0 : o.atras - d } const y1 = o.est === 1 ? 0 : o.para, falta = Math.abs(y1 - o.y); o.vel = Math.min(O.monta.v - Math.min(o.desde ?? 0, o.para) / 30, (o.vel || 0) + 1.6 * PASO, Math.sqrt(3.2 * falta) + 0.04); o.rumbo = Math.sign(y1 - o.y); o.y += o.rumbo * Math.min(falta, o.vel * PASO); if (falta < 1e-3) o.vel = 0 }
    }
  }
  pasoMina() {
    const M_ = this.J.tendido; M_.n++; M_.fase = (M_.fase + M_.pasa) % 1; for (const p of M_.lista) if (p.tipo === 'cintamina') this.correr(p, M_, M_.pasa); else if (p.mueve && p.avance > 0) p.avance = Math.max(0, p.avance - PASO * 6) /* guarda la broca */; else if (p.mueve?.va) p.mueve.q = Math.min(p.mueve.n * TRAMO, p.mueve.q0 + p.mueve.va * 0.8, p.mueve.q + p.mueve.va * PASO)
    for (const w of M_.vagones) { w.p0.copy(w.p); const r = w.rastro?.en(this.t); if (!r) continue; const [a, b, k] = r; if (this.t - b.t > 1000) continue; w.p.lerpVectors(a.p, b.p, k); w.q.slerpQuaternions(a.q, b.q, k); M_.rumbear(w); const d = w.p.distanceTo(w.p0); if (d > 2) w.p0.copy(w.p); if (!d) continue; w.cuerpo.setNextKinematicTranslation(w.p); w.cuerpo.setNextKinematicRotation(w.q); if ((w.junto = (w.junto || 0) + d) > 0.8) { w.junto = 0; M_.alVagon?.('junta', w) } }
  }
  cuadro(dt, a) {
    this.modelos_?.cuadro(dt)
    const J = this.J; if (J.pantalla === 'menu' || J.pantalla === 'carga' || this.yendo) return; if (!this.montada) { this.montada = true; this.di({ a: 'llegue' }); J.ui.cargando('Esperando a que carguen todos…', 'Salir de la sala', () => this.salir()); this.lazo.visto = performance.now(); this.guardarCopia().catch((e) => console.warn('Sin copia:', e)) }
    for (const b of this.cola.splice(0)) try { this.oye(b) } catch (e) { console.warn('No se entendió un aviso del anfitrión', e) } this.lazo.alMensaje = this.alLlegar ||= (b) => this.cola.push(b)
    if (performance.now() - this.lazo.visto > 12000) return this.lazo.cortar(); for (const c of this.compas.values()) c.dibujar(a, dt)
    if ((this.tP += dt) >= 0.05) { this.tP %= 0.05; const w = new Pluma(64), t = performance.now(); w.u8(M.POSE); ponerPose(w, poseDe(J, !J.viaja && J.elev.lleva(J.jug.pose.p)), t); this.lazo.rapido(w.fin) }
    if ((this.tM += dt) < 0.3) return; this.tM = 0; this.mio(); const k = JSON.stringify(J.op.teclas || {}); if (k !== this.teclas) { this.teclas = k; this.di({ a: 'teclas', v: J.op.teclas || {} }) }
  }
  get llevados() { return this.J.llevo } ajena() { return false } seLeEscapo() { return true } anotar() {}
}
