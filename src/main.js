import * as T from 'three'
import { Fisica, G, GR, R, PASO } from './fisica.js'
import { Terreno, ROCA, esMineral, trozoViejo, trozo3 } from './terreno.js'
import { MallaTerreno } from './malla-terreno.js'
import { GRIETAS } from './material.js'
import { completar, preparar, TERRENO } from './luces.js'
import { BAJO, Cajas } from './recorte.js'
import { cargarModelos } from './modelos.js'
import { crearGalpon, crearLosa, enGalpon, enOficina, limites, pisoG, LUGAR_ESCALERA, TECHO, Carpintero } from './galpon.js'
import { ESTANTE, copa } from './oficina.js'
import { MAT } from './modelos.js'
import { LOGROS, cumplido } from './logros.js'
import { revisar as revisarPedidos, anotarVenta, cambiar as cambiarPedido, nombrePed } from './pedidos.js'
import { COMO, ARRIBA } from './montacargas.js'
import { Jugador, ALTO } from './jugador.js'
import { Mapa } from './mapa.js'
import { Carbon } from './carbon.js'
import { Carro } from './carro.js'
import { Antorcha, Paredes } from './antorcha.js'
import { Elevador } from './elevador.js'
import { Manos } from './manos.js'
import { RuedaGestos } from './gestos.js'
import { CuerpoPropio } from './cuerpo-propio.js'
import { Inventario, BARRA, partesDe, juntas, sueltas } from './inventario.js'
import { Bultos } from './bultos.js'
import { Particulas } from './particulas.js'
import { Sonido } from './sonido.js'
import { Obra, valorDe, esMaquina, SUBE_G } from './obra.js'
import { Tendido, SUBE } from './tendido.js'
import { Luces, Caja, FRENADA, ESPERA, nombreEn, lugarDe, trabada } from './estado.js'
import { Cuellos } from './cuellos.js'
import { Lineas, esCinta, deEl, aEl } from './lineas.js'
import { Guias } from './guias.js'
import { PASOS } from './pasos.js'
import { Brazos, esBrazo } from './brazos.js'
import { FORMAS, LADO, ramalDe, salidasDe, porDe } from './ramales.js'
import { Guion, LARGO, revisarMina, revisarGalpon, conNombre } from './trazado.js'
import { Interfaz, CHICA, DATO, ELIGE } from './interfaz.js'
import { Guardado } from './guardado.js'
import { crearPost } from './post.js'
import { esTaladro, MINERALES, BRAZO, RECETAS, PAQUETE, esPaquete, SACADAS, CINTAS_MAX, CARROS, OBRA, MINA, TRAMO, VENTAS, PALAS, TIERRA, CASCOS, CABLE, porVez, LUGAR_CARRO, RED, SUELO, MUNDO, mundoViejo, topeDe, nivelDe, precioDe, abierto, capacidad, andar, corrida, aguante, MAQUINAS, POZOS, SALIDAS, VARIOS, FOCOS, alumbra, engrase, aliviado, agarre, cupoCarro, vision, herramienta, PIEZAS, esParte, esLlena, piezaDe, puestaEn, guarda, CONTENEDORES_MAX, ABIERTO, ANTORCHA, ALTO_PISO, TALADROS_MAX, empaquetadorasDe, ENTREGAS_MAX, GRUPOS, precioMina, FRENO_SUELO, trato, elevDe } from './datos.js'
import { lim, suave, ruido } from './ruido.js'
import { porMinuto, MENAS_MAX, dejarMenas, conTaladro } from './menas.js'
import { ZONAS, zonaEn, esPiedra, bajada } from './zonas.js'
import { Vestidor } from './vestidor.js'
import { cargarPersonaje } from './minero.js'
import { Sombra } from './sombra.js'
import { cuantoCorre } from './andar.js'
import { marcas, alArrancar } from './juntos/puerta.js'
import { MIRAS, leerOpciones, guardarOpciones, leerAspecto, guardarAspecto, canon, nombreTecla } from './opciones.js'
const ALCANCE = 2.5
/** Cuánto hay que mantener el clic derecho para sacar algo con mineral adentro (s) */
const MANTENER = 1
const CERO = new T.Vector3()
/** Cómo trabaja cada herramienta: [nombre, sentido de la pendiente; null: sin guía]. La pala y el pico comparten el modo. */
const CAVAR = [['a nivel', 0]], RELLENAR = [['a nivel', 0], ['libre', null], ['alisar', null]], MODOS = { pala: CAVAR, pico: CAVAR, pison: RELLENAR }
/** Cómo se acomodan los minerales que van en las manos: derecha, arriba, adelante (m) */
const PUÑADO = [[0, 0, 0], [0.19, 0.01, 0.04], [-0.19, 0.01, 0.04], [0.09, 0.17, 0.02], [-0.1, 0.17, 0.03], [0, 0.02, 0.2], [0.19, 0.03, 0.23], [-0.19, 0.03, 0.23]] // uno por cada mineral que se puede llevar en la mano: tantos como `porVez` con «Manos grandes» al máximo
/** Lo que se puede cambiar de lugar con todo adentro, y lo que tiene sentido girar antes de ponerlo */
const MUEVE = ['almacen', 'contgalpon', 'ventanilla', 'compactador', 'horno', 'prensa', 'pulidora', 'empaquetadora', 'entrega', 'montacargas', 'vagoneta', 'grua', 'gruamina'], GIRA = ['grua', 'gruamina', 'cinta', 'ventanilla', 'compactador', 'horno', 'prensa', 'pulidora', 'empaquetadora', 'riel', 'cintamina', 'taladro']
const m1 = (n) => n.toLocaleString('es-AR', { maximumFractionDigits: 1 }), enOrden = (d) => GRUPOS[d].flatMap((g) => g[1]), PARTES = enOrden('galpon'), PARTES_MINA = enOrden('mina')
/** Las piezas se eligen con la fila de los números: 1 a 9, 0 y las dos teclas que siguen */
const numeroDe = (c) => (/^Digit\d$/.test(c) ? (+c[5] + 9) % 10 : c === 'Minus' ? 10 : c === 'Equal' ? 11 : -1)
/** Teclas que en pantalla completa no llegan al navegador: cerrar, abrir o cambiar pestañas. Alt+Tab y la tecla Windows siguen andando. */
const TRABADAS = ['Escape', 'KeyW', 'KeyT', 'KeyN', 'KeyQ', 'KeyR', 'KeyS', 'KeyD', 'KeyA', 'KeyE', 'KeyF', 'KeyP', 'KeyH', 'KeyJ', 'KeyL', 'KeyO', 'KeyU', 'F1', 'F5', 'F6', 'F11', ...Array.from({ length: 10 }, (_, i) => 'Digit' + i)]
/** Pruebas: con `npm run dev`, o agregando ?dev a la dirección de la versión publicada */
const DEV = import.meta.env.DEV || new URLSearchParams(location.search).has('dev')

/** Mejoras y dinero al empezar */
const nueva = () => ({ dinero: 0, ...Object.fromEntries(Object.keys(RED).map((k) => [k, 0])) })

class Juego {
  async iniciar() {
    const r = this.r = new T.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }); r.toneMapping = T.NoToneMapping; r.outputColorSpace = T.LinearSRGBColorSpace; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.info.autoReset = false; r.domElement.addEventListener('webglcontextrestored', () => this.tendido?.redibujar()); document.body.prepend(r.domElement); const calentar = preparar(r)
    const baja = Promise.all([Fisica.crear(), cargarModelos(), cargarPersonaje(leerAspecto())]); baja.catch(() => {}) // mientras, se entra a la sala y se arma la mina
    this.op = leerOpciones(); this.aspecto = leerAspecto(); this.pantalla = 'menu'; this.dev = DEV; this.dt = this.acum = this.reloj = 0; this.tecla = new Set(); this.jugando = this.sigue = false; this.e = nueva()
    this.escena = new T.Scene(); this.cam = new T.PerspectiveCamera(74, 1, 0.03, 60); this.son = new Sonido(); this.post = crearPost(r, this.escena, this.cam); this.escala = 1; addEventListener('resize', () => this.medir())
    // De fondo en la portada, el galpón de la última partida
    const e = { ...this.e, ...(await Guardado.ultima().catch(() => null))?.e }; await baja; const f = await Fisica.crear(), el = new Elevador(f, new T.Scene()); el.armar(e.plataforma, e.motor, e.pozo); el.seguir(); this.vest = new Vestidor(crearGalpon(f, e.galpon, e.plataforma, e.suelo, e.luces, e.oficina, [], e.altillo || 0).malla, el.vista()); f.mundo.free()
    this.ui = new Interfaz(this); this.gestos = new RuedaGestos(this); this.controles(); this.vestir(this.aspecto); this.aplicar(); calentar(); this.vest.actualizar(9); this.ui.pantalla('menu'); this.dibujar(); this.ui.ver('#cargando', false); this.ultimo = performance.now(); r.setAnimationLoop((t) => this.cuadro(t)); this.baja = baja; alArrancar(this)
  }
  /** Empieza a jugar la partida n. En una sala, los demás cargan al mismo tiempo y se arranca con todos adentro. */
  async entrar(n) {
    if (this.abriendo) return; const S = this.sala; S?.empezar(); await this.abrir(n); if (S && !S.cerrada) { S.montar(); await S.adentro() } this.jugar()
  }
  /** Lo mismo, en la partida de otro */
  async entrarEn(q) { if (this.abriendo) return; await this.abrir(0, q); await q.arranque; this.jugar() }
  /** Arma la mina: recién acá se lee la partida. Se hace una sola vez por página; para abrir otra, se recarga. */
  async abrir(n, otra) {
    this.abriendo = true; this.pantalla = 'carga'; this.ui.cargando('Cavando la mina…'); await new Promise((r) => setTimeout(r, 40)) // que se vea el cartel antes de ponerse a trabajar
    try { await this.armarTodo(n, otra) } catch (e) { console.error(e); this.borrando = true; otra?.senal?.cerrar(); this.ui.cargando('No se pudo abrir la partida: ' + (e.message || e), 'Volver al menú'); await new Promise(() => {}) }
  }
  async armarTodo(n, otra) {
    const r = this.r, baja = this.baja; this.ranura = n; this.guardado = otra ? otra.guardado : new Guardado(n); await this.guardado.abrir(); const partida = await this.guardado.leer(), s = partida?.estado
    this.dev = DEV && !otra; this.ui.desarrollo(); this.e = { ...nueva(), ...s?.e }; this.llevo = []; const antes3 = s && s.version < 3; if (antes3) { const e = this.e; delete e.escalera; e.pico++; e.almacen ||= 1; e.cinta ||= 1; e.venta ||= 1 } // antes todos tenían pico, y las cintas y almacenes estaban abiertos
    const es = this.escena; es.background = new T.Color('#060403') /* el color de la niebla: así no se nota dónde se deja de dibujar */; es.fog = new T.FogExp2('#060403', 0.05); es.add(this.cam)
    this.cielo = new T.HemisphereLight('#6a7ea6', '#4a3a2c', 0.62); es.add(this.cielo); const v = this.ojos = new T.PointLight('#929aa6', 0.32, 5, 1.6); v.position.set(0, 0.1, 0.1); this.cam.add(v) // vista acostumbrada a la oscuridad
    if (s && !s.mudada) mundoViejo(s.version < 5 ? 4 : s.mundo); this.devuelve = 0; for (const k in SACADAS) if (this.e[k] !== undefined) { this.devuelve += SACADAS[k].slice(0, this.e[k]).reduce((a, b) => a + b, 0); delete this.e[k] } this.e.dinero += this.devuelve // las mejoras que ya no existen: se devuelve lo pagado
    dejarMenas(this.menasFijas = !s || s.mudada ? [] : s.version < 8 ? conTaladro(s.tendido?.P || []) : s.menas || []) /* hasta la 7 las menas iban en otro lado */; this.terreno = new Terreno(7); const mudada = !!s?.mudada /* pasó recién a la mina de ahora: está sin cavar */, vieja = s && s.version < 2, chica = s && s.version < 4, pasados = []; if (partida) for (const [c, q] of partida.trozos) { const d = chica ? trozo3(vieja ? trozoViejo(c) : c) : c; this.terreno.ponerTrozo(d, q, vieja && ((c / 12) | 0) % 6 === 0 ? 4 : 0, chica); this.terreno.ensuciar(d); if (chica) pasados.push(d) }
    const rampa = (p) => antes3 && p && p[1] < -0.1 && p[1] > -3.6 && p[0] > 0.1 && p[0] < 3.5 && p[2] > -3.8 && p[2] < 2.1; if (antes3 && !mudada) this.terreno.sinEscalera(new Terreno(7)); this.terreno.abrirPozo(this.e.plataforma, this.e.pozo, mudada); const cambiados = [...this.terreno.tocados]
    if (antes3 && !mudada) { if (rampa(s.jug.p)) s.jug.p = undefined; if (rampa(s.ant.p)) { s.ant.p = [0, 1, 0]; s.ant.enMano = true } if (rampa(s.carro?.p)) { s.carro.p = LUGAR_CARRO; s.carro.q = [0, 0, 0, 1] } if (s.mano === 'pico' && !this.e.pico) s.mano = 'pala' }
    const [f] = await baja; this.f = f; this.mallas = new MallaTerreno(this.terreno, f, TERRENO); this.mallas.empezar() /* todavía no hay nadie: queda todo anotado y se arma lo que se vea */; es.add(this.mallas.grupo)
    this.losa = null; this.galpon = this.hacerGalpon(); es.add(this.galpon.malla); this.elev = new Elevador(f, es); this.elev.cargar(s?.elev); this.elev.armar(this.e.plataforma, this.e.motor, this.e.pozo); this.elev.seguir()
    this.jug = new Jugador(f, this.terreno, this.cam, s?.jug?.p); this.jug.elev = this.elev; if (s?.jug) { this.jug.giro = s.jug.giro; this.jug.cabeceo = s.jug.cabeceo; if (s.jug.agachado) { this.jug.agachar(true); this.jug.baja = 0.62 } } this.manos = new Manos(this.cam); this.partes = partesDe(s?.partes); this.inv = new Inventario(s?.inv, s?.mano); this.inv.ordenar((t) => this.tiene(t)); this.tomar()
    this.carbon = new Carbon(f, this.terreno, es); this.part = new Particulas(es, this.terreno); this.ant = new Antorcha(es, this.cam, this.terreno); this.pared = new Paredes(es, this.terreno); this.pared.cupo(this.e.antorchas); for (const q of s?.pared || []) this.pared.poner(new T.Vector3(...q.p), { x: q.n[0], y: q.n[1], z: q.n[2] })
    this.casco = new T.SpotLight('#fff', 0, 10, 0.6, 0.65, 1.3); this.casco.position.set(0, 0.16, 0.05); this.casco.target.position.set(0, -0.12, -2); this.cam.add(this.casco, this.casco.target); this.lampara = new T.PointLight('#ffcf9a', 0, 14, 1.4); es.add(this.lampara); this.luzGente = new T.PointLight('#ffc18c', 0, 15, 1.6); es.add(this.luzGente) // para la antorcha, si la lleva otro de la sala
    this.ant.yo = this.jug; if (s?.ant) { this.ant.clavar(new T.Vector3(...s.ant.p), new T.Vector3(...s.ant.n)); this.ant.enMano = s.ant.enMano; this.antN = s.ant.n } else { this.antN = [0, 0, 1]; this.ant.clavar(new T.Vector3(0.45, 1.25, -2.92), new T.Vector3(0, 0, 1)) }
    if (s && !s.obra) this.correrAntorcha({ x0: -2.4, x1: 2.4, z0: -2.7, z1: 3.1 }) // el galpón de antes era más chico
    this.carros = []; for (const c of [s?.carro, ...(s?.carros || [])]) if (c) this.ponerCarro(c.nivel, new T.Vector3(...c.p), new T.Quaternion(...c.q))
    this.mochila = (s?.mochila || []).map((q) => (typeof q === 'number' ? { kg: q, t: 1 } : q)); for (const p of s?.piezas || []) { const q = this.carbon.crear(p.kg, new T.Vector3(...p.p), null, new T.Quaternion(...p.q), p.t || 1, p.f); if (p.l && this.carros.length) { this.carbon.meter(q, this.carros[p.l - 1] || this.carros[0]); q.vuelo = 0 } }
    this.obra = new Obra(f, es); this.obra.mejorar(this.e); this.efectos(); this.obra.alCaer = (p) => this.son.aca(p, () => this.son.guarda(0.8)); this.tendido = new Tendido(f, es, this.terreno, this.obra); this.tendido.libre = () => this.libre(); this.tendido.P = () => this.elev.P; this.tendido.alAndamio = (p) => { const q = this.jug?.pies; if (q && Math.abs(q.x - p.x) < 0.64 && Math.abs(q.z - p.z) < 0.64 && q.y > p.y - 1.3 && q.y < p.y) this.jug.mover({ x: q.x, y: p.y + ALTO / 2 + 0.04, z: q.z }) }; this.tendido.fuentes(this.elev.L, this.elev.P); this.brazos = new Brazos(es, this.obra, this.tendido); this.brazos.alSonar = (p, q) => this.son.aca(p, () => (q === 'deja' ? this.son.guarda(1) : this.son.palanca())); this.estados = new Luces(es, this.obra, this.tendido); this.lineas = new Lineas(this.obra, this.tendido); this.cuellos = new Cuellos(this.obra, this.tendido, this.lineas); this.guias = new Guias(this, es); this.meta = (!otra?.invitado && s?.meta) || null; this.marca = (!otra?.invitado && s?.marca) || null; this.usados = s?.usados || []; this.hist = []; this.elegidos = new WeakMap(); this.vistos = null; this.caja = new Caja(); if (s?.obra) { this.obra.cargar(s.obra); this.obra.unir() /* con el galpón vacío nadie lo llamó, y sin eso no arranca */; this.ponerCargas(); this.tendido.cargar(s.tendido) } else this.obra.poner('ventanilla', -3, -6, 0); this.cu = { sacos: {}, logros: {}, vend: {}, ...s?.cu }; this.trofeos = new T.InstancedMesh(copa(Carpintero), MAT, LOGROS.length); this.trofeos.frustumCulled = false; es.add(this.trofeos); this.luzOf = new T.PointLight('#ffd3a0', 0, 6, 1.4); this.luzOf.position.set(4.6, 1.95, 2.02); es.add(this.luzOf); this.conectar(); this.efectos(); this.bultos = this.carbon.mas = new Bultos(f, es, (t) => (t in MINA ? this.tendido : this.obra).fanM[t].geometry); for (const [t, n, G_, p, q] of s?.bultos || []) if (esParte(t) && n > 0) this.bultos.crear(piezaDe(t), n, G_, new T.Vector3(...p), null, new T.Quaternion(...q)); const el = this.elev; el.alSalir = () => this.son.tope(this.lugarElev(), 0.6); el.alLlegar = () => { this.son.tope(this.lugarElev()); this.sucio = true } // la primera viene con el galpón
    this.carbon.demas = (pon) => { const a = this.acum / PASO; this.obra.dibujar(a, this.dt, pon, this.lejosDelGalpon() ? this.cam.position : null); this.tendido.dibujar(a, this.dt, pon, this.cam.position); this.brazos.dibujar(this.dt, a, pon, this.cam.position, !this.lejosDelGalpon()); const q = this.brazoVisto; this.brazos.senalar(q, this.reloj) }; this.obra.quietos = this.carbon.quietos; this.carbon.antes = () => this.obra.guardados(!this.lejosDelGalpon(), this.cam.position, this.ant.luz.position); this.rumbo = 0; this.parte = 'cinta'; this.aire = 1
    this.modificados = new Set(partida?.trozos.map((q) => q[0])); this.invitados = { ...s?.gente }; this.idMundo = (otra?.invitado || !s?.copiaDe) && s?.idMundo || crypto.randomUUID() /* cuál es esta partida: así la copia de cada invitado se renueva en su lugar. Una copia que se juega aparte ya es otra. */; this.golpes = []; this.ent = { x: 0, z: 0 }; this.tecla.clear(); this.acum = 0; this.reloj = 0; this.mdx = this.mdy = 0; this.dt = 0; this.sugerido = { ...s?.sugerido }
    this.vLleva = new T.Vector3(); this.qLleva = new T.Quaternion(); this.vLocal = new T.Vector3(); this.modos = { cavar: 0, rellenar: s?.version > 4 ? s.modos?.rellenar || 0 : 0, sinCasco: !!s?.modos?.sinCasco }; this.luzCasco(); this.guia = this.crearGuia(); es.add(this.guia)
    const son = this.son; this.jug.alPisar = (k) => son.paso(k, this.suelo()); this.jug.alCaer = (k) => son.aterriza(k, this.suelo()); this.jug.alSaltar = () => son.salto()
    this.carbon.alMeter = (p) => son.caida(p.carro.pose.p, 0.45, true); this.carbon.alRebalsar = () => this.avisoLleno(); this.carbon.alChocar = (p, k) => son.caida(p.pose.p, k, p.pose.p.y > -0.3)
    // Silueta del jugador: no se ve, pero hace sombra cuando la antorcha queda clavada
    this.sombra = new Sombra(es); this.cuerpo = new CuerpoPropio(es); this.vestir(this.aspecto)
    this.mapa = new Mapa(this, document.querySelector('#plano'), document.querySelector('#brujula')); this.mirarLogros(!s?.cu); this.aplicar(); if (otra) { this.juntos = otra; otra.montar() } const yo = [this.jug], suelto = [], M_ = this.mallas; M_.caminan = () => this.gente || yo; M_.sueltos = () => { const L = this.juntos?.invitado ? suelto : this.carbon.lista; return this.carros.length || this.bultos.lista.length ? [...this.carros, ...L, ...this.bultos.lista] : L }; M_.cercar(); this.f.mundo.step(); if (mudada) this.recienMudada(s); this.avanzar(1 / 60); this.verMina(true); this.fijar(es); completar(es); this.cajas = new Cajas(es); this.obra.alSector = (m) => this.cajas.sumar(m); r.compile(es, this.cam); this.dibujar('juego')
    if (!this.guardado.db && !otra) this.ui.aviso('Este navegador no permite guardar: la partida se pierde al cerrar'); this.terreno.tocados.clear(); for (const c of cambiados) this.terreno.tocados.add(c); if (mudada) this.convertir = this.sucio = true; if (chica) { this.convertir = true; for (const c of pasados) this.terreno.tocados.add(c) } this.alargarCargas(); /* partida de antes: se vuelve a guardar entera en los lugares nuevos */ this.ultimo = performance.now(); this.pantalla = 'espera'
  }
  /** Lo que pasa en las máquinas y los elevadores de carga: sonido, polvo y cuentas */
  conectar() {
    const O = this.obra, son = this.son, donde = (o) => ({ ...O.centro(o), y: this.cam.position.y > -1 ? 0.9 : o.y ?? 0.9 }), oye = (p) => this.jugando && this.cam.position.distanceTo(p) < 12
    O.alTrabajar = (o) => { const p = O.centro(o).setY(0.75); if (!oye(p)) return; if (o.tipo === 'horno') son.aca(p, () => son.fragua()); else if (o.tipo === 'pulidora') { son.aca(p, () => son.pule()); this.part.chispas(p.setY(0.8), { x: 0, y: 0.6, z: 0 }, 2) } }
    O.alHacer = (u, o) => { const c = this.cu; o.tipo === 'horno' ? (c.lingotes = (c.lingotes || 0) + 1) : o.tipo === 'pulidora' && (c.joyas = (c.joyas || 0) + 1); this.sucio = true; const p = O.centro(o).setY(0.8); if (oye(p)) son.aca(p, () => son.hecho(o.tipo)) }
    O.alMontar = (q, o) => { const p = donde(o); if (q === 'llega' && o.L.length && o.y === 0) this.cu.cargas = (this.cu.cargas || 0) + 1; if (oye(p)) son.tope(p, q === 'sale' ? 0.45 : 0.8); this.sucio = true }
    const M = this.tendido; M.alSacar = (t) => { this.cu.sacos[t] = (this.cu.sacos[t] || 0) + 1; this.cu.taladrado = (this.cu.taladrado || 0) + 1; this.sucio = true; if (!this.sugerido['m' + t] && t > 2) { this.sugerido['m' + t] = true; this.son.hallazgo(); this.ui.aviso(`Un taladro encontró ${MINERALES[t].nombre}: se vende a $ ${MINERALES[t].precio} el kilo`) } }
    M.alCavar = (o, p, m) => { const { x, y, z } = p; o.lote = this.mallas.empezar(() => this.carbon.despertar(x, y, z, 1.4)); this.revisar = 2; this.sucio = true; if (!oye(p)) return; son.aca(p, () => son.taladra(esMineral(m))); const d = (o.mueve ? new T.Vector3(o.x, p.y, o.z) : this.tendido.punta(o, -0.5)).sub(p).normalize(), c = esMineral(m) ? MINERALES[m].color : ZONAS[zonaEn(p.x, p.y, p.z)].polvo; this.part.astilla(p, d, c, 7, 1.3, 0.024); this.part.nube(p, d, 4, 0.25) }
    M.alPicar = (o) => { const p = this.tendido.punta(o); if (!oye(p)) return; son.aca(p, () => son.taladra(true)); this.part.astilla(p, new T.Vector3(o.mena.s, 0.35, 0), MINERALES[o.mena.t].color, 5, 1.2, 0.022) }; M.alCorrer = (p, n) => { if (oye(n)) { son.tope(n, 0.5); const a = new T.Vector3(0, 1, 0); for (const s of [-1, 1]) this.part.nube(new T.Vector3(n.x + s * 0.3, n.y + 0.08, n.z), a, 5, 0.28) } this.mallas.actualizar(); this.revisar = 2; this.sucio = true }
    M.alVagon = (q, w) => { if (q !== 'junta') this.sucio = true; if (!oye(w.p)) return; q === 'junta' ? this.reloj - (w.sono || 0) > 0.12 && (w.sono = this.reloj, son.aca(w.p, () => son.via())) : son.tope(w.p, 0.25) }; M.alPasar = (p) => { if (oye(p)) son.aca(p, () => son.piedra(0.4)); this.sucio = true }; M.alCaer = (p) => son.aca(p, () => son.guarda(0.8))
    M.alCarro = (u, c) => { const p = this.carbon.crear(u.kg, u.o, null, null, u.t); if (p) this.carbon.meter(p, c); this.sucio = true }
    this.carbon.alSacar = (t) => { this.cu.sacos[t] = (this.cu.sacos[t] || 0) + 1 }
  }
  /** Revisa los logros cada tanto. calla: al abrir la partida, sin avisos. */
  mirarLogros(calla) {
    const c = this.cu, e = this.e, y = -this.jug.pies.y; revisarPedidos(c, e); if (y > (c.hondo || 0)) c.hondo = y; c.pozos = this.obra.cargas.length; c.rieles = this.tendido.lista.filter((o) => o.tipo === 'riel').length;
    for (const l of LOGROS) if (!c.logros[l.k] && cumplido(l, c, e)) { c.logros[l.k] = Date.now(); this.sucio = true; if (!calla) { this.son.hallazgo(); this.ui.aviso(`Logro: ${l.nombre}`) } } this.verTrofeos()
  }
  verTrofeos() {
    const c = this.cu, n = LOGROS.filter((l) => c.logros[l.k]).length, m = this.trofeos; m.visible = !!this.e.oficina && n > 0; if (m.count === n && this.nCopas === n) return; this.nCopas = m.count = n; const M = new T.Matrix4(); for (let i = 0; i < n; i++) m.setMatrixAt(i, M.makeTranslation(ESTANTE.x, ESTANTE.y[2 - ((i / ESTANTE.por) | 0)], ESTANTE.z[0] + 0.14 + (i % ESTANTE.por) * 0.24)); m.instanceMatrix.needsUpdate = true
  }
  /** Copias de la partida, desde el escritorio */
  async copiar(n) { if (!(await this.guardar())) return false; return this.guardado.copiar(n, `$ ${Math.floor(this.e.dinero).toLocaleString('es-AR')} · ${LOGROS.filter((l) => this.cu.logros[l.k]).length} logros`) }
  async traerCopia(n) { this.borrando = true; try { if (await this.guardado.traer(n)) { marcas.pon('entra', this.ranura); return location.reload() } } catch (x) { console.warn(x) } this.borrando = false; this.ui.aviso('No se pudo abrir esa copia', true) }
  /** Cambia el aspecto en todos lados: portada, manos y sombra */
  vestir(A) { this.aspecto = A; guardarAspecto(A); this.vest.vestir(A); this.manosViejas = true }
  vestirManos() { if (!this.manosViejas || !this.manos) return; this.manosViejas = false; const A = this.aspecto; this.manos.vestir(A); this.manos.calentar(['pala', 'pico', 'pison'].filter((t) => this.tiene(t)).map((t) => [t, herramienta(this.e, t)])); this.ant.brazo.vestir(A); this.sombra.vestir(A); this.cuerpo.vestir(A) }
  /** Aplica las opciones */
  aplicar() {
    const o = this.op, u = this.post.final.uniforms; guardarOpciones(o); this.cam.fov = o.fov; this.son.volumen(o.vol, o.volE, o.volA, o.volM); document.documentElement.style.setProperty('--hud', o.hud); const M_ = document.documentElement.style; M_.setProperty('--mira', o.miraT); M_.setProperty('--mira-c', MIRAS[o.miraC] || MIRAS.crema); M_.setProperty('--mira-algo', o.miraC === 'crema' ? 'var(--luz)' : 'var(--mira-c)'); M_.setProperty('--mira-b', o.miraB === 'fuerte' ? '0 0 0 2px #000' : '0 0 0 1px #0007'); this.escala = 1; this.verFps = o.fps
    u.exp.value = 1.25 * o.brillo; u.con.value = o.contraste; u.sat.value = o.color; u.gra.value = +o.grano; u.vin.value = +o.vineta
    this.post.muestras({ no: 0, x2: 2, x4: 4 }[o.suavizado]); this.fuego = { no: 0, suave: 0.2 }[o.resplandor] ?? 0.42; this.post.resplandor(this.fuego, 0, 0); if (this.jug) { this.jug.vaiven = o.vaiven ? 1 : 0; this.part.cantidad({ pocas: 0.45, normales: 1, muchas: 1.55 }[o.particulas]) }
    const s = { no: 0, bajas: 512, medias: 1024, altas: 2048 }[o.sombras]; for (const l of [this.ant?.luz, this.vest.luz]) { if (!l) continue; l.castShadow = s > 0; if (s && l.shadow.mapSize.x !== s) { l.shadow.mapSize.set(s, s); l.shadow.map?.dispose(); l.shadow.map = null } }
    this.medir()
  }
  /** Entra o sale de pantalla completa. Solo ahí el navegador deja trabar Ctrl+W y similares. */
  completa(si) { const d = document; if (!d.fullscreenEnabled || si === !!d.fullscreenElement) return; this.tCompleta = performance.now(); try { (si ? d.documentElement.requestFullscreen({ navigationUI: 'hide' }) : d.exitFullscreen())?.catch(() => {}) } catch { /* sigue en ventana */ } }
  medir() { const w = innerWidth, h = innerHeight, d = Math.min(devicePixelRatio, 1.5) * this.op.res * this.escala; this.vest?.medir(w, h); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.r.setPixelRatio(d); this.r.setSize(w, h, false); this.post.c.setPixelRatio(d); this.post.c.setSize(w, h); this.alto = h * d }
  /** El que se tira; si no, el que se mira; si no, el más cercano. Hay más de uno solo jugando con otros. */
  get carro() {
    const L = this.carros, j = this.jug; if (!(L?.length > 1)) return L?.[0] || null; let c = L.find((c) => c.quien === j); if (c) return c; if (this.mira?.tipo === 'carro' && L.includes(this.mira.c)) return this.mira.c
    let d = 1e9; for (const q of L) { const l = q.pose.p.distanceToSquared(j.pose.p); if (l < d) { d = l; c = q } } return c
  }
  /** i: en lugar de cuál va; si no, es uno más */
  ponerCarro(n, p, q, i = this.carros.length) { const c = this.carros[i] = new Carro(this.f, this.escena, n, p || new T.Vector3(...LUGAR_CARRO), q || 0.35); c.chocar(false); this.e.carro = n + 1; this.ajustarCarro(); c.alCortar = (j) => { if (this.juntos?.seLeEscapo(j)) return; this.son.sogaCorta(); this.ui.aviso('Se te escapó la soga', true) }; c.alGolpe = (k) => this.son.carroGolpe(c.pose.p, k, c.nivel === 2); return c }
  /** Tantos como se compraron. Los de más van a un lugar libre del galpón. */
  contarCarros() { const n = this.e.carro ? 1 + (this.e.otrocarro || 0) : 0, L = this.carros; if (!L.length) return; while (L.length > n) { const c = L.pop(); for (const u of [...c.carga]) this.carbon.sacarDelCarro(u); c.quitar() } while (L.length < n) { this.f.mundo.step(); const c = this.ponerCarro(this.e.carro - 1); this.carroAlGalpon(c); this.sucio = true } }
  get enCasa() { return enGalpon(this.jug.pose.p) }
  /** Abajo, y no arriba del elevador */
  get enMina() { return this.jug.pies.y < -1 && !this.elev.lleva(this.jug.pose.p) }
  /** Le avisa al terreno y a lo de la mina dónde están los elevadores de carga */
  ponerCargas() { this.terreno.cargas(this.obra.cargas.map((o) => ({ ...this.obra.centro(o), f: o.fondo }))); this.tendido?.unir(null, []) }
  get enMano() { return this.llevo[0] || null }
  ajustarCarro() { const e = this.e; for (const c of this.carros) { c.liviano = engrase(e); c.alivio = aliviado(e); c.agarre = agarre(e); c.cupo = cupoCarro(e) } }
  /** Deja en la escena solo lo de la mina que se puede ver. todo: al abrir, arma ya lo que falte. */
  verMina(todo) {
    const E = this.elev, L = this.pozos_ ||= []; L.length = 0; L.push({ x: E.cx, z: (E.P.z0 + E.P.z1) / 2, r: 14 }); if (this.obra) for (const o of this.obra.lista) if (o.tipo === 'montacargas') L.push({ x: (o.i + 1) * 0.5, z: (o.k + 1) * 0.5, r: 8 }); this.mallas.mirar(this.cam.position, L, todo); this.tendido?.mirar(this.mallas.vista)
  }
  /** En la mina y sin un pozo al lado por donde asomarse, el galpón no se ve */
  lejosDelGalpon() { const p = this.cam.position; return p.y < -1.2 && !this.mallas.vista.hoyos.some((q) => q.cerca) }
  /** Lo que nunca se mueve entero no recalcula su lugar en cada cuadro */
  fijar(es) { es.traverse((o) => { if (o.isInstancedMesh) { o.updateMatrix(); o.matrixAutoUpdate = false } }) }
  hacerGalpon() { const e = this.e; this.galpon = crearGalpon(this.f, e.galpon, e.plataforma, e.suelo, e.luces, e.oficina, this.huecos(), e.altillo || 0); for (const m of this.galpon.malla.children) m.arriba = m.alto0 > BAJO; return this.galpon }
  /** El piso de arriba se rehace solo cuando cambia por dónde está abierto */
  verLosa() {
    const e = this.e, L = this.losa, abre = this.obra?.abre || ''; if (e.altillo ? L && L.clave === abre && L.suelo === e.suelo && L.de === this.galpon.nivel : !L) return; if (L) { L.quitar(); this.escena.remove(L.malla); this.losa = null }
    if (e.altillo) { const n = this.losa = crearLosa(this.f, abre, e.suelo); n.de = this.galpon.nivel; for (const m of n.malla.children) m.arriba = m.alto0 > BAJO; this.escena.add(n.malla) }
  }
  /** Agujeros del piso para los elevadores de carga */
  huecos() { return (this.obra?.cargas || []).map((o) => { const x = (o.i + 1) * 0.5, z = (o.k + 1) * 0.5; return [x - 0.45, x + 0.45, z - 0.45, z + 0.45] }) }
  lugarElev() { const e = this.elev; return { x: e.cx, y: e.y + 0.4, z: 0 } }
  /** ¿Se tiene la herramienta o la pieza? La pala siempre. partes: las de quien pregunta */
  tiene(t, partes = this.partes) { return PIEZAS.includes(t) ? partes[t] > 0 : t === 'pala' || this.e[t] > 0 }
  pisoMadera() { const p = this.jug.pies; return p.y > -0.2 || this.elev.lleva(this.jug.pose.p) || (p.z > this.elev.P.z0 - 0.6 && p.z < this.elev.P.z1 && p.x > this.elev.P.x0 && p.x < this.elev.P.x1) }

  /** El piso de la mina en el que está el jugador, desde 0 */
  pisoDe() { const p = this.jug.pies; return this.terreno.cual(p.x, p.z, p.y) }
  /** Cuánto del piso ya está abierto, en texto. La cuenta recorre todo el piso, así que se rehace cada 3 s y solo si cambió la mina. */
  cavado() {
    const n = this.pisoDe(), q = this.hecho ||= { n: -1 }, t = this.terreno; if (q.n !== n || (q.v !== t.vez && Math.abs(this.reloj - q.t) > 3)) Object.assign(q, { n, v: t.vez, t: this.reloj, dice: (t.cavado(n) * 100).toLocaleString('es-AR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' %' })
    return q.dice
  }
  /** Qué se pisa, para el sonido. Depende de la zona. */
  suelo() { return this.pisoMadera() ? 'madera' : ZONAS[this.zona].suelo }
  get zona() { const p = this.jug.pies; return zonaEn(p.x, p.y, p.z) }

  // ---------- Entrada ----------
  controles() {
    const d = document, el = this.r.domElement; this.atajos(); for (const n of ['pointerdown', 'keydown']) d.addEventListener(n, () => this.son.iniciar(), { once: true, capture: true }) // la música de la portada: el navegador pide un toque antes
    for (const n of ['keydown', 'keyup']) d.addEventListener(n, (e) => { if (e.code === 'Escape') this.esc = n === 'keydown' ? performance.now() : 0 }, true)
    d.addEventListener('pointerlockchange', () => { this.ui.ver('#captura', false); if (d.pointerLockElement !== el && this.jugando && !this.enBanco) { if ((performance.now() - (this.tCompleta || -9e9) < 1500 && this.op.completa) || this.recien()) this.capturar(); else this.pausar() } else if (d.pointerLockElement === el && (!this.jugando || this.enBanco)) d.exitPointerLock() })
    d.addEventListener('mousemove', (e) => { if (!this.activo()) return; if (Math.abs(e.movementX) > 400 || Math.abs(e.movementY) > 400) return; if (this.gestos.abierta) return this.gestos.mover(e.movementX, e.movementY); const k = 0.0021 * this.op.sens; this.jug.mirar(e.movementX * k, e.movementY * k * (this.op.invertir ? -1 : 1)); this.mdx += e.movementX * k; this.mdy += e.movementY * k })
    d.addEventListener('mousedown', (e) => { const c = canon(this.op, 'Mouse' + e.button); if (!this.activo()) { if (this.jugando && !this.enBanco) this.capturar(); else if (this.enBanco && e.button && this.cierraCon(c)) this.cerrarBanco(); return } if (c) this.baja_(c) })
    d.addEventListener('mouseup', (e) => this.sube_(canon(this.op, 'Mouse' + e.button))); d.addEventListener('contextmenu', (e) => e.preventDefault())
    d.addEventListener('wheel', (e) => { if (!this.activo() || this.gestos.abierta) return; if (this.guion) return this.subirVia(e.deltaY); if (this.armando && !this.conParte) { if (this.zona_) return; if (this.mueve) return this.dejarMover(); const L = this.abiertas; this.parte = L[(L.indexOf(this.parte) + (e.deltaY > 0 ? 1 : L.length - 1)) % L.length]; this.trazo = null; return } if (this.pisos) { this.elev.elegir(e.deltaY > 0 ? 1 : -1); return this.son.boton() } const I = this.inv; for (let n = 1; n < BARRA; n++) { const i = (I.sel + (e.deltaY > 0 ? n : BARRA - n)) % BARRA; if (I.barra[i] !== null) return this.elegir(i) } }, { passive: true })
    d.addEventListener('keydown', (e) => { if (e.code === 'F3') { e.preventDefault(); this.verFps = this.op.fps = !this.verFps; guardarOpciones(this.op); return } if (e.repeat) return; if (this.enBanco) { if (e.code === 'Escape' || e.code === 'F2' || (e.target.tagName !== 'INPUT' && this.cierraCon(canon(this.op, e.code)))) this.cerrarBanco(); else if (this.ui.actual === 'inventario' && e.code.startsWith('Digit')) this.ui.inv.numero(+e.code.slice(5) - 1); return } if (!this.jugando) { if (e.code === 'Escape' && !this.ui.atras() && this.pantalla === 'pausa' && performance.now() - this.tPausa > 250) this.jugar(); return } if (e.code === 'Escape') return this.zona_ ? this.dejarZona() : this.guion ? this.soltarGuion(true) : this.mueve ? this.dejarMover() : this.armando && !this.conParte ? this.armar(false) : this.pausar(); if (e.code === 'F2' && this.dev) return this.abrirBanco('dev'); const c = canon(this.op, e.code); if (!c || !this.activo()) return; this.baja_(c) })
    d.addEventListener('keyup', (e) => this.sube_(canon(this.op, e.code))); addEventListener('blur', () => { this.gestos.cerrar(); this.tecla.clear(); this.apreta = this.apreta2 = false }); d.addEventListener('visibilitychange', () => { if (d.hidden) { if (this.jugando && !this.enBanco) this.pausar(); else this.guardar() } }); addEventListener('pagehide', () => { if (this.sigue) this.guardar() })
  }
  /** Se apretó algo, del teclado o del mouse. c: cómo se llama de fábrica; las que empiezan con Mouse hacen lo de ese botón, se aprieten con lo que se aprieten */
  baja_(c) { if (c.startsWith('Mouse')) return this.boton(+c[5]); this.tecla.add(c); this.pulsar(c) }
  sube_(c) { if (!c) return; if (c.startsWith('Mouse')) this.sueltaBoton(+c[5]); else this.tecla.delete(c) }
  /** Con qué se cierra la ventana abierta, además de Escape */
  cierraCon(c) { const a = this.ui.actual; return c === 'KeyE' || (a === 'mapa' && c === 'KeyM') || (['manual', 'banco'].includes(a) && c === 'KeyH') || (a === 'inventario' && c === 'KeyI') }
  /** b: 0 golpear y colocar, 1 gestos, 2 cambiar y sacar */
  boton(b) {
    if (b > 2) return; if (this.pisos) return void (b === 0 ? this.irPiso() : b === 2 && this.cerrarPisos()) /* con el tablero abierto, los botones son de él y la rueda no abre gestos */; if (b === 1) return this.gestos.abrir(); this.gestos.cerrar(); if (this.zona_) return this.clicZona(b); if (this.guion && this.op.dosclics && b === 0) return this.soltarGuion(); if (this.armando && !(this.conParte && b === 2 && !this.guion && !esParte(this.aSacar()?.tipo))) return this.clicArmar(b); if (b === 0) { this.apreta = true; this.plano = null } if (b === 2) { const o = this.mira?.o; if (o && ['vagoneta', 'montacargas'].includes(o.tipo)) return this.verSalidas(o); if (o && ['cinta', 'cintamina'].includes(o.tipo)) { this.filtra = o; return this.abrirBanco('filtro') } if (o?.tipo === 'taladro') return this.ladoTaladro(o, { 1: -1, [-1]: 0, 0: 1 }[this.tendido.ladoDe(o)]); if (o && (esBrazo(o) || guarda(o.tipo) || o.tipo === 'empaquetadora') && !this.enMano) return this.abrirDe(o); this.apreta2 = true; if (!this.enMano) this.cambiarModo() } if (b === 0 && this.enMano) { this.tirar(4.5); this.apreta = false }
  }
  sueltaBoton(b) { if (b === 1) return this.gestos.soltar(); if (b === 0) this.apreta = false; if (b === 2) this.apreta2 = false; if (b === 0 && this.guion && !this.guion.forma && this.op.dosclics) return; this.soltarArmar(b) }
  /** El mouse mientras se arma: el izquierdo pone o empieza a trazar; el derecho saca */
  clicArmar(b) {
    const m = this.armando === 'mina'; if (b === 0) { this.saca = null; return m ? this.colocarMina(true) : this.colocar(true) } if (b !== 2) return; if (this.guion) return this.soltarGuion(true); if (this.mueve) return this.dejarMover()
    if (!this.mantener()) this.sacarUna(m)
  }
  /** Empieza a contar si lo apuntado tiene mineral adentro */
  mantener() { const q = this.aSacar(); if (q?.L.length && !VARIOS[q.tipo] && !esLlena(q.tipo) && this.carbon.sueltos + q.L.length <= 480) this.saca = { o: q, t: this.reloj, visto: this.reloj }; return this.saca }
  sacarUna(m) { const o = m ? this.sacarMina() : this.sacarParte(); this.borra = o && VARIOS[o.tipo] ? o.tipo : null; this.cuenta = o && { tipo: o.tipo, n: 1, plata: this.vuelve(o), saca: true } }
  /** Lo que sacaría el clic derecho */
  aSacar() { if (this.armando === 'mina') { const o = this.apuntaMina()?.en; return (o?.tipo === 'riel' && this.tendido.vagones.find((w) => w.riel === o)) || o } const p = this.apunta(); return p?.en || (this.mira?.tipo === 'obra' && this.mira.o) || null }
  /** Lo que tiene mineral adentro pide mantener el clic derecho: si no, de un toque queda todo en el piso. Corre también para cada invitado, en la compu del anfitrión. */
  pasoSacar() {
    const s = this.saca, k = s && (this.reloj - s.t) / MANTENER; if (!s) return; if (this.aSacar() === s.o) s.visto = this.reloj; if (this.reloj - s.visto > 0.25) this.saca = null; else if (k >= 1) { this.saca = null; this.terminarSacar(s.o) } this.ui.sacando(this.saca ? k : null)
  }
  terminarSacar(o) { if ((o.tipo in MINA ? this.tendido.lista.includes(o) || this.tendido.vagones.includes(o) : this.obra.lista.includes(o))) o.tipo in MINA ? this.sacarMina(o) : this.sacarParte(o, true) }
  soltarArmar(b) { if (b === 0) { if (this.guion) this.soltarGuion(); this.trazo = null; this.cuenta = null } if (b === 2) { this.borra = this.cuenta = null; if (this.saca) { this.saca = null; this.ui.sacando(null) } } }
  /** Al soltar se construye lo que se ve; cancela: queda en nada */
  soltarGuion(cancela) { const g = this.guion, R = this.tramo; if (!g) return; this.guion = this.tramo = null; this.tendido.verTramo(null); this.obra.verTramo(null); if (cancela) return this.son.boton(); const t = g.datos, c = this.calco; if (c?.t === g.tipo && g.celdas.length === 1) Object.assign(t, { calco: { filtro: c.filtro, por: c.por, bif: c.bif } }); if (R) this.guias.pulso(R.L.slice(0, R.falla >= 0 ? R.falla : undefined).map((q, n, L) => [q.x, q.y + 0.34, q.z, L[n + 1]?.d ?? q.d ?? t.r])); this.construir(t); if (!c) this.forma = 0 }
  /** Atajos del navegador que cortan la partida: cerrar, recargar, buscar, guardar la página, zoom, volver atrás */
  atajos() {
    const d = document, no = (e) => e.preventDefault(), dentro = () => this.pantalla !== 'menu'
    addEventListener('keydown', (e) => {
      if (e.code === 'F11') { no(e); if (!e.repeat) { const v = !d.fullscreenElement; this.op.completa = v; guardarOpciones(this.op); this.completa(v) } return }
      if ((e.ctrlKey || e.metaKey) && e.target.type === 'text' && ['KeyA', 'KeyC', 'KeyV', 'KeyX', 'KeyZ'].includes(e.code)) return // pegar el código de una sala
      if (e.altKey && e.code !== 'F4' && e.code !== 'Tab') return no(e); if (e.ctrlKey || e.metaKey) { if (dentro() || !['KeyR', 'KeyC', 'KeyW', 'KeyT', 'KeyN'].includes(e.code)) no(e); return }
      if (['F1', 'F2', 'F6', 'F7', 'F10', 'ContextMenu', 'AltLeft', 'AltRight'].includes(e.code) || (dentro() && e.code === 'F5') || (this.jugando && ['Tab', 'Space', 'Backspace', 'Slash', 'Quote', 'PageUp', 'PageDown', 'Home', 'End'].includes(e.code))) no(e)
    }, true)
    addEventListener('wheel', (e) => { if (e.ctrlKey) no(e) }, { passive: false }); for (const n of ['mousedown', 'mouseup', 'auxclick']) addEventListener(n, (e) => { if (e.button === 1 || e.button > 2) no(e) }, true); addEventListener('dragstart', no)
    d.addEventListener('fullscreenchange', () => { const si = !!d.fullscreenElement; si ? navigator.keyboard?.lock?.(TRABADAS).catch(() => {}) : navigator.keyboard?.unlock?.(); if (!si && this.jugando && !this.enBanco && !this.recien()) this.pausar() })
    // En ventana, Ctrl+W no se puede trabar: guarda y pide confirmar antes de cerrar
    addEventListener('beforeunload', (e) => { if (!this.jugando || this.borrando) return; this.guardar(true); no(e); e.returnValue = '' })
  }
  activo() { return this.jugando && !this.enBanco && (this.sinCaptura || document.pointerLockElement === this.r.domElement) }
  /** Pide el mouse. Después de Escape el navegador lo niega por un segundo: reintenta y, si no hay caso, pide un clic. */
  async capturar() {
    if (this.sinCaptura) return; for (let i = 0; i < 40 && this.esc && performance.now() - this.esc < 1500; i++) await new Promise((r) => setTimeout(r, 25)) // con Escape todavía apretado, el navegador soltaría el mouse enseguida
    const el = this.r.domElement, n = this.nCap = (this.nCap || 0) + 1, listo = () => document.pointerLockElement === el || !this.jugando || this.enBanco || n !== this.nCap
    for (let i = 0; i < 6; i++) { for (const o of [{ unadjustedMovement: true }, undefined]) { if (listo()) return; try { await el.requestPointerLock(o) } catch { /* se reintenta */ } } await new Promise((r) => setTimeout(r, i ? 300 : 60)); if (listo()) return; if (i === 1) this.ui.ver('#captura', true) }
  }
  /** Escape acaba de cerrar una ventana: lo que el navegador haga por esa misma tecla no abre la pausa */
  recien() { return performance.now() - (this.tCierre ?? -9e9) < 500 }
  jugar() { if (this.devuelve) { this.ui.aviso(`Las vagonetas ahora cargan y descargan todo de una. Te devolvimos $ ${this.devuelve.toLocaleString('es-AR')} de las mejoras que ya no hacen falta`); this.devuelve = 0 } this.son.iniciar(); this.jugando = true; this.pantalla = 'juego'; this.sigue = true; this.ui.espera(null); this.ui.ver('#cargando', false); this.ui.pantalla(null); document.activeElement?.blur?.(); this.capturar(); if (this.op.completa && !this.sinCaptura) this.completa(true) /* primero el mouse: la pantalla completa gasta el permiso del clic */; this.vestirManos() }
  pausar() { if (!this.jugando) return; this.jugando = false; document.exitPointerLock?.(); this.son.panel(false); this.pantalla = 'pausa'; this.tPausa = performance.now(); this.tecla.clear(); this.apreta = this.apreta2 = false; this.soltarGuion(true); this.ui.ver('#captura', false); this.ui.pantalla('pausa'); this.son.callar(); this.ui.txt('#guardado', 'Guardando…'); this.guardar().then((si) => this.ui.txt('#guardado', this.juntos?.enPausa || (si ? 'Partida guardada' : 'No se pudo guardar la partida'))) }
  /** Vuelve a la portada: guarda y suelta la mina. En una sala, primero sale o la cierra. Devuelve por qué no, si no se guardó. */
  async alMenu(igual) { const S = this.juntos; if (S?.invitado) return S.salir(); if (S) await S.cerrar(); if (!(await this.guardar()) && !igual) return 'No se pudo guardar la partida'; this.borrando = true; location.reload() }
  pulsar(c) {
    if (this.pisos) { if (c === 'KeyE') return this.irPiso(); if (c.startsWith('Digit')) return this.irPiso(+c.slice(5) - 1) } else if (c === 'KeyE' && !this.armando && !this.viaja && this.mira?.dentro && this.elev.L.length > 2) { this.pisos = true; this.verPisos(); return this.son.boton() }
    if (this.guion && ['KeyR', 'KeyE'].includes(c)) { if (c === 'KeyE') return; if (this.guion.fijar()) return this.son.boton(); if (this.guion.celdas.length > 1) return this.son.no() }
    if (c === 'KeyM') return this.abrirBanco('mapa'); if (c === 'KeyH') return this.abrirBanco('manual'); if (c === 'Tab') return /* mientras se la tiene apretada, `Interfaz.jugadores` */; if (c === 'KeyI') { this.sugerido.inv = true; return this.abrirBanco('inventario') } if (c === 'ShiftLeft' && this.op.correToque) this.corre = !this.corre; if (c === 'KeyC') this.gacho = !this.gacho
    if (c === 'KeyV') return this.rutas(); if (c === 'KeyP') return this.marcar(); if (c === 'KeyJ') return void this.senalar(); if (c === 'KeyK') return this.copiar(); if (c === 'KeyO') return this.abrirDe(this.armando ? this.apuntada || this.mira?.o : this.mira?.o); if (c === 'KeyZ') { if (!this.armando) return; this.trazo = null; return this.deshacer() }
    if (['KeyY', 'KeyN', 'KeyU'].includes(c)) { if (!this.armando || this.conParte || this.mueve) return; if (c === 'KeyY') return this.marcarZona(); return c === 'KeyN' ? this.girarLinea(this.apuntada) : this.pedirLinea(this.apuntada) }
    if (c === 'KeyB') return this.armar(!this.armando || this.conParte); if (c === 'KeyL') return this.usarLinterna(); if (c === 'Backquote') return void this.manos.mirar()
    if (this.conParte) { if (c === 'KeyR') { this.rumbo = (this.rumbo + 1) % 4; return this.son.boton() } if (c === 'KeyX' && this.conForma && !this.via && !['vagoneta', 'montacargas'].includes(this.mira?.o?.tipo)) return this.otraForma() } else if (this.armando) { if (c === 'KeyX' && this.conForma) return this.otraForma(); if (c === 'KeyE') return this.mover(); const n = numeroDe(c); if (this.mueve && n >= 0) return this.dejarMover(); const i = this.abiertas[n]; if (i) { this.parte = i; this.calco = null; this.dejarZona(); this.trazo = null; this.son.boton() } if (c === 'KeyR') { if (this.parte === 'montacargas') return; if (this.mueve ? !GIRA.includes(this.parte) : ['vagoneta', 'foco'].includes(this.parte)) return; this.rumbo = (this.rumbo + 1) % 4; this.trazo = null; this.son.boton() } if (c !== 'KeyF') return }
    if (this.viaja) { if (c === 'KeyW' || c === 'KeyS') return this.manejar(c === 'KeyW'); if (c === 'KeyR') return }
    if (c === 'KeyR' && this.mira?.o && this.mira.o.tipo !== 'ventanilla' && this.mira.o.tipo !== 'entrega' && this.mira.tipo !== 'desvio') { this.retirar(this.mira.o, this.sacaDe(this.mira.o) || 0); this.repetir = 0.3 }
    const n = c.startsWith('Digit') ? +c.slice(5) : 0; if (n && n <= BARRA) this.elegir(n - 1)
    if (c === 'KeyF') this.usarAntorcha(); if (c === 'KeyE') { this.usar(); this.repetir = 0.3 }
    if (c === 'KeyQ') { this.poner(); this.pausaQ = 0.3 } if (c === 'KeyT') { this.alCarro(); this.pausaT = 0.3 } if (c === 'KeyX') this.mira?.o?.bif && !this.via ? this.otraSalida(this.mira.o) : this.despachar()
  }
  /** Lo que se está por poner es una cinta: con X se elige recta, en F, en T o en + */
  get conForma() { return ['cinta', 'cintamina'].includes(this.parte) && !this.mueve && !this.guion }
  otraForma() { this.forma = ((this.forma || 0) + 1) % FORMAS.length; this.sugerido.forma = true; this.son.boton() }
  /** Cambia el camino principal de una cinta con ramales */
  otraSalida(o) { const L = [0, 3, 1].filter((l) => salidasDe(o.bif).includes(l)); this.ramal(o, [o.bif[0], L[(L.indexOf(o.bif[1]) + (o.bif[2] ? 0 : 1)) % L.length], 0]); this.son.palanca() }
  /** Elige un lugar de la barra, del 0 al 5 */
  elegir(i) { if (i === this.inv.sel) return; this.inv.sel = i; this.verModo = 1.6; this.tomar() }
  /** Lleva a la mano lo que hay en el lugar elegido. Si está en medio de un golpe, cambia apenas termina. */
  tomar() { const t = this.inv.tipo, m = this.manos; this.quiere = false; if (m.tipo === t) return; if (m.ocupada) { this.quiere = true; return } m.poner(t, t && herramienta(this.e, t)); if (t) this.son?.empunar(t) }
  /** Cada mineral de la mochila tiene su lugar en el inventario: se mira cuando cambió lo que se lleva */
  acomodar(ya) { const L = this.mochila, u = L.at(-1); if (!ya && L === this.mAntes && L.length === this.nAntes && u === this.uAntes) return; this.mAntes = L; this.nAntes = L.length; this.uAntes = u; this.inv.ordenar((t) => this.tiene(t), new Set(L.map((q) => q.t))) }
  /** El mineral elegido en la barra, o null */
  get tengo() { const t = this.inv.mineral; return t !== null && this.mochila.some((u) => u.t === t) ? t : null }
  /** Qué se deja de la mochila: solo lo que se tiene en la mano o, si no es mineral (o ahí no sirve), lo último que se juntó. `fijo`: lo que se venía dejando con la tecla apretada, para no seguir con otra cosa cuando se acaba. */
  propio(va = () => true) { const t = this.fijo || this.tengo; return this.mochila.findLast(t && va(t) ? (u) => u.t === t : (u) => va(u.t)) }
  saco(u) { this.mochila.splice(this.mochila.indexOf(u), 1) }
  /** Tira adelante todo lo que hay de un mineral en la mochila */
  tirarPila(t) {
    const { o, d } = this.ojo(), L = this.mochila.filter((u) => u.t === t), l = Math.hypot(d.x, d.z) || 1, r = this.f.rayo(o, { x: d.x / l, y: -0.3, z: d.z / l }, 1, G.FIJO | G.CARRO), k = Math.max(0.3, (r ? r.d : 0.95) - 0.25)
    L.forEach((u, n) => { if (this.carbon.crear(u.kg, { x: o.x + d.x / l * k + ((n % 3) - 1) * 0.13, y: o.y - 0.35 + ((n / 6) | 0) * 0.13, z: o.z + d.z / l * k + (((n / 3) | 0) % 2) * 0.13 }, { x: d.x, y: 0, z: d.z }, null, u.t)) this.mochila.splice(this.mochila.indexOf(u), 1) }); if (L.length) { this.son.piedra(0.7); this.sucio = true }
  }

  // ---------- Mirar y usar ----------
  /** En qué parte está alguien, en palabras. p: el centro de su cuerpo */
  lugarDe(p, vagon) { const y = p.y - 0.78, E = this.elev, n = E.cerca(y + bajada(p.x, p.z)); return E.lleva(p) ? 'En el elevador' : y > -1 ? (enGalpon(p) ? 'En el galpón' : 'Arriba') : `Piso de ${Math.round(-E.L[n])} m · ${ZONAS[zonaEn(p.x, y, p.z)].nombre}${vagon ? ', en vagoneta' : ''}` }
  get mochilaKg() { return this.mochila.reduce((a, b) => a + b.kg, 0) }
  ojo() { return { o: this.cam.getWorldPosition(new T.Vector3()), d: this.cam.getWorldDirection(new T.Vector3()) } }
  mirarA() {
    const { o, d } = this.ojo(), obj = this.f.rayo(o, d, ALCANCE, G.FIJO | G.CARRO | (this.enMano ? 0 : G.PIEZA) | G.CARGA), tope = obj ? obj.d : ALCANCE; let mejor = null, ang = 0.16
    if (!this.enMano) for (const p of this.carbon.lista) { if (p.carro) continue; const x = p.pose.p.x - o.x, y = p.pose.p.y - o.y, z = p.pose.p.z - o.z, L = Math.hypot(x, y, z); if (L > ALCANCE || L > tope + 0.45) continue; const a = Math.acos(lim((x * d.x + y * d.y + z * d.z) / L, -1, 1)) - 0.09 / L; if (a < ang) { ang = a; mejor = p } }
    if (this.viaja && this.enMina) for (const q of this.tendido.desvios || []) if (Math.abs(q.x - o.x) < 2.4 && Math.abs(q.z - o.z) < 2.4) { const v = new T.Vector3(q.x, q.y + 0.45, q.z).sub(o), L = v.length(); if (L < 2.4 && v.angleTo(d) < 0.24 && !this.terreno.rayo(o, d, L - 0.3)) return { tipo: 'desvio', o: q } } // el borde de la vagoneta no lo tapa
    const hacia = (q, max, abre) => { const v = q.clone().sub(o), L = v.length(); return L < max && v.angleTo(d) < abre && L < tope + 0.9 }
    if (!this.ant.lleva && !this.ant.vendida && hacia(this.ant.boca, 2.7, 0.2)) return { tipo: 'antorcha' }
    const par = this.pared.lista.find((q) => hacia(q.boca, 2.7, 0.2)); if (par) return { tipo: 'pared', q: par }
    const directa = obj && !this.enMano && this.carbon.porCol.get(obj.col.handle); if (directa && !directa.carro) return { tipo: 'pieza', p: directa }; const tirado = obj && !this.enMano && this.bultos.porCol.get(obj.col.handle); if (tirado) return { tipo: 'bulto', b: tirado }
    const parte = obj && this.obra.porCol.get(obj.col.handle); if (parte?.tipo === 'montacargas' && !this.obra.boca(parte, this.jug.pies.y)) return null; if (parte) return { tipo: 'obra', o: parte }
    const deMina = obj && this.tendido.porCol.get(obj.col.handle); if (deMina && deMina.tipo !== 'riel') return { tipo: 'mina', o: deMina }
    const cuerpo = obj?.col.parent(), delCarro = cuerpo && this.carros.find((c) => c.cuerpo.handle === cuerpo.handle); if (delCarro) return { tipo: 'carro', c: delCarro }
    if (mejor) return { tipo: 'pieza', p: mejor }
    if (this.galpon.escritorio && enOficina(this.jug.pose.p) && hacia(this.galpon.escritorio, 2.5, 0.55)) return { tipo: 'oficina' }
    if (this.enMina) for (const q of this.tendido.desvios || []) if (Math.abs(q.x - o.x) < 2.4 && Math.abs(q.z - o.z) < 2.4 && hacia(new T.Vector3(q.x, q.y + 0.45, q.z), 2.4, 0.24)) return { tipo: 'desvio', o: q }
    if (hacia(this.galpon.banco, 2.3, 0.5)) return { tipo: 'banco' }
    return this.miraElev(o, d)
  }
  /** La vía que se mira, si es un circuito cerrado: se le ven las flechas del sentido, y X lo cambia */
  verVia(act) {
    const M = this.tendido, m = this.mira; let p = null
    if (act && this.enMina && !this.viaja && !this.guion) { if (m?.o?.tipo === 'vagoneta') p = m.o.riel; else if (this.armando === 'mina' && ['riel', 'vagoneta'].includes(this.parte) && this.apuntada?.tipo === 'riel') p = this.apuntada; else if (!m && (!this.armando || this.conParte)) { const { o, d } = this.ojo(), t = this.terreno.rayo(o, d, 4), f = this.f.rayo(o, d, 4, G.FIJO), u = f && M.porCol.get(f.col.handle); p = u?.tipo === 'riel' ? u : t && M.en(Math.floor(t.p.x / TRAMO), Math.floor(t.p.z / TRAMO), t.p.y, 0.5) } }
    M.marcada = p?.tipo === 'riel' && p.comp?.ciclo ? p : null; this.via = !m && (!this.armando || this.conParte) ? M.marcada : null
  }
  /** Da vuelta el circuito: todas las vagonetas pasan a ir para el otro lado */
  invertir(p) { if (!this.tendido.invertir(p)) return this.son.no(); this.son.palanca(); this.sucio = true; this.ui.aviso('Las vagonetas de este circuito ahora van para el otro lado', true) }
  /** Sobre la plataforma, o frente a una tranquera cerrada */
  miraElev(o, d) {
    const e = this.elev, p = this.jug.pose.p; if (e.anda || e.mete) return null; if (e.lleva(p)) return { tipo: 'elevador', dentro: true }
    const q = e.frente(p); if (q?.cerrada) { const x = e.cx - o.x, z = q.z - o.z, l = Math.hypot(x, z); if (l < 0.9 || (x * d.x + z * d.z) / (l * (Math.hypot(d.x, d.z) || 1)) > 0.6) return { tipo: 'elevador', piso: q.n } } return null
  }
  viajar(m) {
    const e = this.elev; if (!m.dentro) { this.son.campana(e.P_[m.piso].campana); const no = this.irElev(m.piso, false); if (no && no !== 'ya') this.ui.aviso(no, true); return }
    const no = this.irElev(e.destino, true); if (no && no !== 'ya') { this.son.no(); this.ui.aviso(no, true) } else if (!no) { this.son.boton(); if (e.destino) this.sugerido.bajar = true }
  }
  /** El tablero del elevador: con más de un piso para elegir, la E lo abre estando arriba. Lo elegido es `elev.destino`. */
  irPiso(n = this.elev.destino) { if (!this.elev.L[n] && n) return; if (this.elev.esta(n)) return this.son.no(); if (!this.mira?.dentro) return this.cerrarPisos(); this.elev.poner(n); this.cerrarPisos(); this.usar() }
  cerrarPisos() { this.pisos = false; this.verPisos() }
  /** Mientras viaja, el tablero queda a la vista y marca por dónde va */
  verPisos() { const E = this.elev; if (this.pisos && !this.mira?.dentro) this.pisos = false; const va = E.anda && this.jugando && !this.enBanco && E.L.length > 2 && E.lleva(this.jug.pose.p); this.ui.pisos(this.pisos || va ? { L: E.L, y: E.y, va, a: va ? E.hacia : E.destino, en: va ? -1 : E.parada } : null) }
  /** Manda el elevador con el carro que se lleva o, si no, con el que esté arriba. Los demás viajan si ya están bien adentro. */
  irElev(n, abordo) {
    const E = this.elev, L = this.carros, c = this.carro; if (L.length < 2) { this.cElev = c; return E.ir(n, c, abordo) } const mio = abordo && c.tirando ? c : L.find((q) => E.carroEn(q) === 'medio') || c
    if (E.anda || E.mete) return 'ya'; if (L.some((q) => q !== mio && E.carroEn(q) === 'medio')) return 'Hay otro carro a medio subir'; this.cElev = mio; E.otros = L.filter((q) => q !== mio); return E.ir(n, mio, abordo)
  }
  /** E: usa lo que se mira. Nunca deja la carga: eso es Q. Así no se cae nada por apretarla de más en el elevador. */
  usar() {
    const m = this.mira, o = m?.o, c = this.carro, antes = this.tE ?? -9, suelta = () => { this.tE = antes; if (this.reloj - antes < 0.5) return /* un toque de más: venía de juntar mineral o de otra cosa */; c.soltar(); this.son.sogaSuelta() }; this.tE = this.reloj; if (this.viaja && m?.tipo !== 'desvio') return this.bajarse()
    switch (m?.tipo) {
      case 'elevador': return this.viajar(m)
      case 'pieza': return this.juntar(m.p)
      case 'bulto': return this.levantarBulto(m.b)
      case 'desvio': this.tendido.desviar(o); this.son.palanca(); this.sucio = true; return
      case 'carro': if (c.tirando) return suelta(); if (c.agarrar(this.jug) === false) { this.son.no(); return this.ui.aviso('El carro ya lo está llevando alguien', true) } return this.son.sogaToma()
      case 'antorcha': return this.usarAntorcha()
      case 'pared': return this.sacarPared(m.q)
      case 'banco': return this.abrirBanco()
      case 'oficina': return this.abrirBanco('oficina')
    }
    if (o?.tipo === 'vagoneta') return this.subirse(o); if (this.llamable(o)) return this.llamarCarga(o); if (esLlena(o?.tipo) && !this.enMano && !c?.tirando) return this.recoger(o)
    if (c?.tirando) { if (!this.junto()) suelta(); return }
    const N = (k) => nombreTecla(this.op, k); if (this.enMano) { this.son.no(); return this.ui.aviso(`Con ${N('KeyQ')} dejás lo que llevás`, true) }
    if (o) { this.son.no(); this.ui.aviso(`Con ${N('KeyQ')} ponés mineral${this.sale(o) ? ` y con ${N('KeyR')} lo sacás` : ''}`, true) }
  }
  /** El cajón de un elevador de carga está en otro piso y se lo puede traer */
  llamable(o) { return o?.tipo === 'montacargas' && this.obra.boca(o, this.jug.pies.y) === 'abajo' && !this.obra.aca(o, this.jug.pies.y) }
  /** Arriba del elevador o esperándolo: ahí E no suelta la soga, salvo mirando el carro */
  junto() { const e = this.elev, p = this.jug.pose.p; return e.lleva(p) || !!e.frente(p) }
  /** Lista para mandarla ya, sin esperar a que se llene */
  lista(o) { return !!o?.L?.length && !o.manda && (o.tipo === 'vagoneta' ? !o.anda && o.modo === 'llenar' : o.tipo === 'montacargas' && this.obra.boca(o, this.jug.pies.y) === 'abajo' && this.obra.aca(o, this.jug.pies.y)) }
  /** X, arriba: hasta qué piso del galpón sube un elevador de carga */
  alPiso(o) {
    const O = this.obra, n = o.sube ? 0 : 1; if (n) { O.salvo = o; const no = O.traba(o.tipo, o.i, o.k, o.r, null, 0, 1); O.salvo = null; if (no) { this.son.no(); return this.ui.aviso(`${no}, en el segundo piso`, true) } }
    O.alPiso(o, n); this.son.martillo(); this.sucio = true; this.ui.aviso(n ? 'Ahora descarga en el segundo piso' : 'Ahora descarga en la planta baja', true)
  }
  cambiaPiso(o) { return o?.tipo === 'montacargas' && this.e.altillo > 0 && this.jug.pies.y > -1 }
  /** X: manda la vagoneta o el elevador de carga con lo que tenga */
  despachar() { if (this.mira?.o?.tipo === 'taladro' && !this.via) return this.adelantar(this.mira.o); if (this.via) return this.invertir(this.via); const o = this.mira?.o; if (this.cambiaPiso(o)) return this.alPiso(o); if (!this.lista(o)) { if (['vagoneta', 'montacargas'].includes(o?.tipo)) this.son.no(); return } if (o.tipo === 'montacargas') return this.mandar(o); o.manda = true; o.t = 0; this.son.boton() }
  /** Lo que se mira y recibe mineral */
  receptor() { const m = this.mira, o = m?.o; return !this.viaja && o && m.tipo !== 'desvio' && !esTaladro(o.tipo) && !esBrazo(o) ? o : null }
  /** Q: deja lo que se lleva en lo que se mira o, si ahí no va nada, en el piso. `sigue`: con la tecla apretada, sin avisos. */
  poner(sigue) {
    if (!sigue) { this.fijo = this.enMano ? null : this.tengo; this.fijoP = this.enMano ? null : this.inv.pieza }
    const o = this.receptor(), lleva = this.enMano || this.mochila.length
    if (o) { if (!this.fuente(o)) { if (!sigue) { this.son.no(); this.ui.aviso(this.pide(o), true) } return } if (!sigue || this.sis(o).cabe(o, true)) this.depositar(o); return }
    if (this.fijoP) return this.tirarParte(PIEZAS.indexOf(this.fijoP), 1); if (!lleva || (!this.enMano && !this.propio())) return; if (this.mira?.tipo === 'carro' && !this.viaja) return this.cargar(); if (this.enMano) return this.tirar(0); this.volcar()
  }
  /** T: carga el carro que se lleva atado (o el que se mira) con lo que hay guardado en lo que se mira o, si no hay, con lo que se lleva */
  alCarro(sigue) {
    if (!sigue) this.fijo = this.enMano ? null : this.tengo
    const c = this.carro; if (!c || this.viaja || !(c.tirando || this.mira?.tipo === 'carro')) { if (!sigue && c) this.ui.aviso(`Primero atá el carro: miralo y apretá ${nombreTecla(this.op, 'KeyE')}`, true); return }
    if (c.lleno) { if (!sigue) this.son.no(); return this.avisoLleno() } const o = this.receptor() || (this.mira?.tipo === 'mina' ? this.mira.o : null)
    if (!o || !this.sale(o)) { if (this.enMano || this.mochila.length) return this.cargar(); if (!sigue) { this.son.no(); this.ui.aviso(o ? 'Acá no hay nada para cargar' : 'No llevás nada para cargar en el carro', true) } return }
    const O = this.sis(o); let g = 0; for (let n = porVez(this.e); n > 0 && !c.lleno; n--) {
      const u = this.sale(o); if (!u) break; const p = this.carbon.crear(u.kg, (O === this.obra ? O.centro(o).setY((o.tipo === 'montacargas' ? this.jug.pies.y : 0) + 0.9) : O.donde(o, u, new T.Vector3())), null, null, u.t); if (!p) break; O.sacar(o, true); this.carbon.meter(p, c, 0.32 + g++ * 0.05)
    }
    if (g) { this.son.agarrar(); this.sucio = true }
  }
  /** Junta el mineral apuntado y los de al lado, hasta lo que se puede por vez */
  juntar(p) {
    this.tE = this.reloj
    const cap = capacidad(this.e), n = porVez(this.e), a = p.pose.p, L = [p]; if (n > 1) L.push(...this.carbon.lista.filter((q) => q !== p && q.cuerpo && q.pose.p.distanceTo(a) < 0.95).sort((u, v) => u.pose.p.distanceTo(a) - v.pose.p.distanceTo(a)).slice(0, n - 1)); if (this.juntos?.ajena(p)) { this.son.no(); return this.ui.aviso('Eso lo está llevando alguien', true) } if (this.juntos) for (let i = L.length; i--;) if (this.juntos.ajena(L[i])) L.splice(i, 1)
    let g = 0; for (const q of L) if (this.mochilaKg + q.kg <= cap + 1e-6) { this.mochila.push({ kg: q.kg, t: q.tipo }); this.carbon.quitar(q); g++ }
    if (g) return this.son.agarrar(); cap ? this.son.llena() : this.son.agarrar()
    for (const q of L) { this.llevo.push(q); q.cuerpo.wakeUp(); q.cuerpo.setAngularDamping(8) } if (cap && !this.avisoMochila) { this.avisoMochila = true; this.ui.aviso('No entra más. Vaciala en el carro o en un contenedor con ' + nombreTecla(this.op, 'KeyQ')) }
  }
  /** Acomoda en el carro lo que se lleva en la mano o, si no hay, en la mochila */
  cargar() {
    const c = this.carro; if (c.lleno) { this.son.no(); return this.avisoLleno() } let g = 0
    for (let n = porVez(this.e); n > 0 && !c.lleno; n--) {
      let p; if (this.llevo.length) { p = this.llevo.pop(); if (p.fuera || !p.cuerpo) continue } else if (this.propio()) { const u = this.propio(), [a, b] = PUÑADO[n - 1]; p = this.carbon.crear(u.kg, this.deLaMano(a, b), null, null, u.t); if (!p) break; this.saco(u) } else break
      this.carbon.meter(p, c, 0.28 + g++ * 0.05)
    }
    if (g) { this.son.agarrar(); this.sucio = true }
  }
  avisoLleno() { if (this.reloj - (this.tLleno ?? -9) < 4) return; this.tLleno = this.reloj; this.ui.aviso(`El carro está lleno: entran ${this.carro.cupo} minerales`, true) }
  tirar(v) {
    const L = this.llevo, { d } = this.ojo(), w = this.jug.vel, k = v ? 1 : 0.3; this.llevo = []
    for (const p of L) { if (p.fuera || !p.cuerpo) continue; p.cuerpo.setAngularDamping(1.6); p.cuerpo.setLinvel({ x: d.x * v + w.x * k, y: d.y * v + (v ? 0.6 : 0), z: d.z * v + w.z * k }, true) }
  }
  /** Tira al piso n piezas de las que se llevan. i: cuál, por su lugar en PIEZAS. Lo que tienen adentro va con ellas. */
  tirarParte(i, n) {
    const t = PIEZAS[Math.round(i)], hay = Math.min(Math.round(n), this.partes[t] || 0), B = this.bultos; if (!hay || this.viaja) return; const llena = esLlena(t), { o, d } = this.ojo(), w = this.jug.vel; let g = 0
    for (let k = llena ? hay : 1; k > 0; k--) {
      if (B.lleno) { this.son.no(); this.ui.aviso('Hay demasiadas cosas tiradas. Levantá alguna.', true); break } const r = this.f.rayo(o, d, 1.1, G.FIJO | G.CARRO), a = Math.max(0.25, (r ? r.d : 1) - 0.4)
      B.crear(t, llena ? 1 : hay, llena ? this.partes.cargas[t].pop() : undefined, { x: o.x + d.x * a, y: o.y + d.y * a - 0.15 + g * 0.2, z: o.z + d.z * a }, { x: d.x * 2.2 + w.x, y: d.y * 2.2 + 0.8, z: d.z * 2.2 + w.z }, new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), this.jug.giro)); g += llena ? 1 : hay
    }
    if (!g) return; this.partes[t] -= g; this.acomodar(true); this.son.guarda(0.7); this.sucio = true
  }
  levantarBulto(b) { const { t, n } = b; if (b.fuera) return; this.bultos.quitar(b); this.partes[t] += n; if (esLlena(t)) this.partes.cargas[t].push(b.G || {}); this.acomodar(true); this.son.agarrar(); this.sucio = true; this.empunar(t) }
  /** El recolector: cada medio segundo el carro se lleva un puñado de lo que tenga al lado */
  recolectar(llevan) {
    if (!this.e.recolector || (this.tRec = (this.tRec || 0) + PASO) < 0.5) return; this.tRec = 0
    for (const c of this.carros) { if (c.lleno) continue; const L = []; for (const p of this.carbon.lista) if (p.cuerpo && !llevan.includes(p) && Math.abs(p.pose.p.y - c.pose.p.y) < 1.1) { const d = c.distancia(p.pose.p.x, p.pose.p.y, p.pose.p.z); if (d < 1.3) L.push([d, p]) } if (!L.length) continue; L.sort((a, b) => a[0] - b[0]); for (const [, p] of L.slice(0, porVez(this.e))) if (!c.lleno) this.carbon.meter(p, c, 0.35); this.sucio = true }
  }
  /** Q y T apretadas: siguen de a un puñado */
  vaciar(dt) {
    if (!this.tecla.has('KeyQ') && !this.tecla.has('KeyT')) this.fijo = this.fijoP = null
    this.pausaQ = (this.pausaQ || 0) - dt; if (this.tecla.has('KeyQ') && this.pausaQ <= 0) { this.pausaQ = 0.12; this.poner(true) }
    this.pausaT = (this.pausaT || 0) - dt; if (this.tecla.has('KeyT') && this.pausaT <= 0) { this.pausaT = 0.12; this.alCarro(true) }
  }
  /** De dónde sale lo que se deja de la mochila: de la mano, si se lo ve ahí, o de abajo de la pantalla */
  deLaMano(a = 0, b = 0) { return this.cam.localToWorld(this.tengo ? new T.Vector3(0.25 + a, -0.27 + b, -0.62) : new T.Vector3(0.1 + a, -0.43 + b, -0.48)) }
  /** Tira al piso un puñado de la mochila: sale de la mano y cae adelante */
  volcar() {
    const { o, d } = this.ojo(), w = this.jug.vel
    for (let i = 0, n = porVez(this.e); i < n && this.propio(); i++) {
      const [a, b, e] = PUÑADO[i], p = this.deLaMano(a * 0.7, b * 0.7).addScaledVector(d, e * 0.5), v = p.clone().sub(o), L = v.length(), r = this.f.rayo(o, v.divideScalar(L), L + 0.12, G.FIJO | G.CARRO); if (r) p.copy(o).addScaledVector(v, Math.max(0.2, r.d - 0.14)) // contra una pared, de este lado
      const u = this.propio(); if (!this.carbon.crear(u.kg, p, { x: d.x * 1.9 + w.x, y: d.y * 1.9 + 0.7, z: d.z * 1.9 + w.z }, null, u.t)) break; this.saco(u); if (!i) this.son.piedra(0.5)
    }
  }
  /** Prende o apaga la luz del casco. Es de cada jugador: en una sala no pasa por el anfitrión. */
  usarLinterna() { if (!this.e.casco) { this.son.no(); return this.ui.aviso('Todavía no tenés luz en el casco: se compra en el banco', true) } this.modos.sinCasco = !this.modos.sinCasco; this.luzCasco(); this.son.boton(); this.sucio = true }
  luzCasco() { this.casco.intensity = this.modos?.sinCasco ? 0 : CASCOS[this.e.casco].luz || 0 }
  /** El mineral que está justo en la mira, en la pared o suelto, aunque quede lejos para agarrarlo. null: nada, o ya lo dice el cartel de abajo */
  mineralMirado() {
    const m = this.mira; if (this.guion || (m && m.tipo !== 'elevador') || this.cam.position.y > -0.6) return null; const { o, d } = this.ojo(), r = this.f.rayo(o, d, 7, G.FIJO | G.CARRO | (this.enMano ? 0 : G.PIEZA)); if (!r) return null
    const h = r.col.handle, p = this.carbon.porCol.get(h); if (p) return p.tipo; if (r.col.parent() || this.tendido.porCol.has(h) || this.obra.porCol.has(h)) return null; const q = this.terreno.material(r.p.x + d.x * 0.04, r.p.y + d.y * 0.04, r.p.z + d.z * 0.04); return esMineral(q) ? q : null
  }
  /** Las antorchas de pared que se sacaron y todavía no se volvieron a clavar */
  get sacadas() { return this.e.antorchas - this.pared.lista.length }
  /** F: toma la antorcha que se mira o clava la que se tiene. Primero van las que se sacaron de la pared. */
  usarAntorcha() {
    const a = this.ant, j = this.jug, m = this.mira; if (m?.tipo === 'pared') return this.sacarPared(m.q); if (this.sacadas > 0 && m?.tipo !== 'antorcha' && !(a.lleva === j && m?.o?.tipo === 'ventanilla')) return this.clavarPared()
    if (a.vendida) { this.son.no(); return this.ui.aviso('La antorcha ya la vendiste', true) } if (a.lleva && a.lleva !== j) { this.son.no(); return this.ui.aviso('La antorcha la lleva otro: hay una sola', true) }
    if (!a.lleva) { const L = a.pos.distanceTo(j.pose.p); if (this.mira?.tipo === 'antorcha' || L < 1.6) { a.lleva = j; this.son.antorcha(); this.sugerido.antorcha = true; this.sucio = true } else { this.son.no(); this.ui.aviso(L < 4 ? 'Acercate a la antorcha para tomarla' : `La antorcha está a ${Math.round(L)} m. Acercate para tomarla`, true) } return }
    if (this.mira?.o?.tipo === 'ventanilla') { // con dos toques, porque no vuelve
      if (this.reloj - (this.tVende ?? -9) > 4) { this.tVende = this.reloj; this.son.boton(); return this.ui.aviso(`Es la única que hay y no vuelve. Apretá ${nombreTecla(this.op, 'KeyF')} otra vez para venderla`, true) } this.e.dinero += ANTORCHA; this.e.sinAntorcha = 1; a.lleva = null; a.vendida = this.sucio = true; this.son.moneda(2); return this.ui.aviso(`Vendiste la antorcha por $ ${ANTORCHA}`)
    }
    const q = this.apoyo(); if (!q) return; a.clavar(q.p, q.n); this.antN = [q.n.x, q.n.y, q.n.z]; this.son.clavar(); this.sucio = true
  }
  /** Dónde queda clavada una antorcha si se la pone adonde se mira, o null */
  apoyo() {
    const { o, d } = this.ojo(); let r = this.f.rayo(o, d, 2.3, G.FIJO); if (!r) { const q = o.clone().addScaledVector(d, 0.9); r = this.f.rayo(q, { x: 0, y: -1, z: 0 }, 4, G.FIJO) } if (!r) return this.ui.aviso('No hay dónde clavarla', true), null; if (this.elev.esMesa(r.col)) return this.ui.aviso('En la plataforma no queda firme', true), null
    const n = r.n, s = Math.sign(-(n.x * d.x + n.y * d.y + n.z * d.z)) || 1, N = Math.abs(n.y) > 0.98 ? { x: n.x, y: Math.abs(n.y), z: n.z } : { x: n.x * s, y: n.y * s, z: n.z * s }, techo = N.y < -0.5
    return { p: new T.Vector3(r.p.x + N.x * 0.03, r.p.y + N.y * 0.03 - (techo ? 0.5 : N.y > 0.7 ? 0.09 : 0.12), r.p.z + N.z * 0.03), n: techo ? { x: 0, y: 1, z: 0 } : N }
  }
  sacarPared(q) { this.pared.sacar(q); this.sucio = true; this.son.antorcha(); if (!this.sugerido.pared) { this.sugerido.pared = true; this.ui.aviso(`Con ${nombreTecla(this.op, 'KeyF')} la clavás donde mires`, true) } }
  clavarPared() { const q = this.apoyo(); if (!q) return; this.pared.poner(q.p, q.n); this.son.clavar(); this.sucio = true }
  /** Las recién compradas aparecen clavadas en el galpón, cerca del banco: donde la pared está libre y se llega caminando. Si no hay lugar, quedan para clavar con F. Devuelve cuántas colgó. */
  colgar(n) {
    const m = this.galpon.medidas, b = this.galpon.banco, y = 1.25, L = []
    for (let x = m.x0 + 0.45; x < m.x1 - 0.4; x += 0.35) { if (x < b.x - 0.75 || (x > b.x + 0.75 && x < -1.5) || x > 2.2) L.push([x, m.z0, 0, 1]); if (x < -1.5 || x > 0.3) L.push([x, m.z1, 0, -1]) } // sin tapar el banco, el lugar de la escalera ni la puerta
    for (let z = m.z0 + 0.45; z < m.z1 - 0.4; z += 0.35) L.push([m.x0, z, 1, 0], [m.x1, z, -1, 0])
    L.sort((p, q) => Math.hypot(p[0] - b.x, p[1] - b.z) - Math.hypot(q[0] - b.x, q[1] - b.z)); let van = 0
    for (const [x, z, nx, nz] of L) {
      if (van >= n) break; const px = x + nx * 0.08, pz = z + nz * 0.08, otra = (q) => Math.hypot(q.x - px, q.y - y, q.z - pz) < 0.75; if (this.pared.lista.some((q) => otra(q.p)) || (!this.ant.lleva && !this.ant.vendida && otra(this.ant.pos))) continue
      const libre = (h) => { const r = this.f.rayo({ x: x + nx * 0.9, y: h, z: z + nz * 0.9 }, { x: -nx, y: 0, z: -nz }, 1.2, G.FIJO); return r && Math.abs(r.d - 0.9) < 0.12 }, pie = this.f.rayo({ x: x + nx * 0.7, y: 1, z: z + nz * 0.7 }, { x: 0, y: -1, z: 0 }, 1.5, G.FIJO)
      if (!libre(0.6) || !libre(1.25) || !libre(1.75) || !pie || Math.abs(pie.d - 1) > 0.12) continue; this.pared.poner(new T.Vector3(px, y, pz), { x: nx, y: 0, z: nz }); van++
    } return van
  }
  cuidarAntorcha() { // si le cavaron el apoyo, cae hasta el próximo suelo
    for (const q of this.tendido.sueltos()) { this.tendido.quitar(q); this.e.dinero += q.pagado; this.ui.aviso(`Un foco perdió el apoyo: te devolvieron $ ${q.pagado}`) }
    for (const q of [...this.pared.lista]) if (q.p.y < -0.3 && this.terreno.valor(q.p.x - q.n[0] * 0.12, q.p.y - q.n[1] * 0.12, q.p.z - q.n[2] * 0.12) > 0.15) { this.pared.sacar(q); this.ui.aviso(`Una antorcha de pared perdió el apoyo: la tenés de nuevo. Con ${nombreTecla(this.op, 'KeyF')} la clavás`) }
    this.caerAntorcha()
  }
  caerAntorcha() {
    const a = this.ant; if (a.lleva || a.vendida || a.pos.y > -0.3) return; const n = this.antN, q = a.pos; if (this.terreno.valor(q.x - n[0] * 0.12, q.y - n[1] * 0.12, q.z - n[2] * 0.12) < 0.1 && this.terreno.valor(q.x, q.y + 0.3, q.z) > 0) return
    const o = { x: q.x + n[0] * 0.15, y: q.y + 0.25, z: q.z + n[2] * 0.15 }, d = { x: 0, y: -1, z: 0 }, t = this.terreno.rayo(o, d, 15) /* lejos del jugador el terreno no tiene choque */, f = this.f.rayo(o, d, t ? t.d : 15, G.FIJO), r = f || t; if (r) { a.clavar(new T.Vector3(r.p.x, r.p.y - 0.06, r.p.z), { x: 0, y: 1, z: 0 }); this.antN = [0, 1, 0] } else a.clavar(new T.Vector3(q.x, q.y - 1, q.z), { x: 0, y: 1, z: 0 })
  }
  libre() { return (x, y, z) => { let d = Math.min(9, this.jug.distancia(x, y, z)); for (const c of this.carros) d = Math.min(d, c.distancia(x, y, z)); if (this.gente) for (const j of this.gente) d = Math.min(d, j.distancia(x, y, z)); return d } }

  // ---------- Rescate ----------
  /** ¿Está libre el piso del galpón para algo de medio ancho a y medio largo b? */
  libreEn(x, z, a, b, giro = 0) { const m = this.galpon.medidas; if (x - a < m.x0 || x + a > m.x1 || z - b < m.z0 || z + b > m.z1) return false; const P = this.elev.P; if (x + a > P.x0 - 0.2 && z - b < P.z1 + 0.2 && z + b > P.z0 - 0.2) return false; if (this.carros.some((c) => c !== this.cPone && !c.choca && c.pose.p.y > -0.3 && c.distancia(x, 0.3, z) < Math.max(a, b))) return false /* un carro que deja pasar no se ve abajo */; return !this.f.mundo.intersectionWithShape({ x, y: 0.75, z }, { x: 0, y: Math.sin(giro / 2), z: 0, w: Math.cos(giro / 2) }, new R.Cuboid(a, 0.6, b), undefined, GR.jugador, this.jug.col) }
  /** El lugar libre más cercano a (x, z), o la entrada del elevador, que nunca se tapa */
  sitio(x, z, a, b) { const m = this.galpon.medidas; let mejor = null, d = 1e9; for (let u = m.x0 + a; u <= m.x1 - a; u += 0.25) for (let w = m.z0 + b; w <= m.z1 - b; w += 0.25) { const L = Math.hypot(u - x, w - z); if (L < d && this.libreEn(u, w, a, b)) { d = L; mejor = [u, w] } } return mejor || [1.6, 2] }
  get puedeVolver() { return this.jug.pies.y < -0.6 }
  get puedeTraer() { return !!this.carroAfuera }
  /** El que se lleva, o el más cercano de los que no están en el galpón */
  get carroAfuera() { const c = this.carro; return !c || !this.carroEnGalpon(c) ? c : this.carros.find((q) => !this.carroEnGalpon(q)) || null }
  /** Sube al galpón con la antorcha y las manos vacías: lo juntado queda en el lugar. Devuelve por qué no se pudo, o ''. */
  volver() {
    if (this.viaja) this.bajarse(this.bajada(this.viaja) || { x: this.viaja.p.x, y: this.viaja.p.y + ALTO / 2 + 0.1, z: this.viaja.p.z })
    if (this.carbon.sueltos + this.mochila.length > 490) return 'Hay demasiado mineral suelto en la mina para dejar el tuyo'; if (this.carro?.tirando) this.carro.soltar(); this.tirar(0); const p = this.jug.pose.p
    this.mochila.forEach((u, n) => this.carbon.crear(u.kg, { x: p.x + ((n % 3) - 1) * 0.12, y: p.y - 0.35 + (n / 9 | 0) * 0.12, z: p.z + (((n / 3) | 0) % 3 - 1) * 0.12 }, null, null, u.t)); this.mochila = []
    const [x, z] = this.sitio(0.2, 2, 0.3, 0.3); this.jug.agachar(false); this.jug.mover({ x, y: ALTO / 2 + 0.05, z }); this.jug.agachar(false); this.gacho = false; this.jug.ojoY = undefined; if (!this.juntos && !this.ant.vendida) this.ant.lleva = this.jug; this.jug.giro = 0; this.jug.cabeceo = -0.05; this.ultPlano = this.plano = null; this.son.panel(true); this.sucio = true; return ''
  }
  /** Al pasar a la mina nueva: el jugador y el carro, en un lugar libre del galpón */
  recienMudada(s) { if (s.carroAbajo) for (const c of this.carros) { this.carroAlGalpon(c); this.f.mundo.step() } const [x, z] = this.sitio(-0.3, 1.7, 0.3, 0.3); this.jug.mover({ x, y: ALTO / 2 + 0.05, z }) }
  /** Trae el carro vacío al galpón. La carga queda donde estaba. */
  traerCarro() { const c = this.carroAfuera; if (!c) return; c.soltar(); for (const q of [...c.carga]) this.carbon.sacarDelCarro(q); this.carroAlGalpon(c) }
  carroAlGalpon(c) {
    this.cPone = c; const [x, z] = this.sitio(LUGAR_CARRO[0], LUGAR_CARRO[2], c.d.ancho / 2 + 0.06, c.d.largo / 2 + 0.06), b = c.cuerpo; this.cPone = null
    b.setTranslation({ x, y: 0.08, z }, true); b.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true); b.setLinvel({ x: 0, y: 0, z: 0 }, true); b.setAngvel({ x: 0, y: 0, z: 0 }, true); c.pose.leer(b); c.pose.leer(b); c.rapidez = 0; c.chocar(false); this.sucio = true
  }

  // ---------- Pisos y rampas ----------
  /** Clase de modo de la herramienta en mano, o null */
  get claseModo() { const t = this.manos.tipo; return t === 'pison' ? 'rellenar' : t === 'pala' || t === 'pico' ? 'cavar' : null }
  get modo() { const c = this.claseModo; return c ? MODOS[this.manos.tipo][this.modos[c]] : null }
  cambiarModo() { const c = this.claseModo; if (!c || MODOS[this.manos.tipo].length < 2) return; this.modos[c] = (this.modos[c] + 1) % MODOS[this.manos.tipo].length; this.plano = this.ultPlano = null; this.verModo = 2.6; this.sugerido['modo' + c] = true; this.son.boton() }
  /** Altura del piso bajo los pies: la segunda más baja de cinco, así un pozo o el borde de una pared no la corren */
  pisoAca() { const p = this.jug.pies, L = []; for (const [x, z] of [[0, 0], [0.2, 0], [-0.2, 0], [0, 0.2], [0, -0.2]]) { const r = this.terreno.rayo({ x: p.x + x, y: p.y + 0.7, z: p.z + z }, { x: 0, y: -1, z: 0 }, 1.6); if (r) L.push(r.p.y) } const y = L.length ? L.sort((a, b) => a - b)[Math.min(1, L.length - 1)] : p.y - 0.02; return this.sobreAndamio() ? p.y - 0.02 : y }
  /** Parado en un andamio, el nivel es el de las tablas y no el del piso de abajo */
  sobreAndamio() { const p = this.jug.pies, q = this.tendido?.en(Math.floor(p.x / TRAMO), Math.floor(p.z / TRAMO), p.y, 0.35); return q?.tipo === 'riel' && q.alto > 0.15 }
  /** El piso que respetan las herramientas (`f`) y hasta dónde rellena el pisón (`lleno`). Es el de cada piso del elevador, así que da igual desde dónde se cave: todo coincide.
      Metido en un pozo, sube en rampa hasta ese nivel, para poder salir; parado más arriba, baja hasta él. En las partidas viejas es la altura de los pies al apretar, que no cambia hasta soltar. */
  anclar() {
    const p = this.jug.pies, y = this.pisoAca(), nv = this.terreno.nivel(p.x, p.z, y), u = this.ultPlano; if (!nv) { if (u && Math.abs(u.y - y) < 0.14) return u; const f = () => y; return { y, f, lleno: f } }
    const dif = y - nv.y, n = nv.f, x0 = p.x, z0 = p.z, a = (x, z) => Math.hypot(x - x0, z - z0); return { y, lleno: n, f: Math.abs(dif) <= 0.5 ? n : dif < 0 ? (x, z) => Math.min(n(x, z), y + 0.12 + a(x, z) * 0.5) : (x, z) => Math.max(n(x, z), y - a(x, z) * 0.3) }
  }
  /** Entre qué alturas puede cavar un golpe: el piso y un poco más que el techo de las galerías */
  alturas(q) { return { piso: q.f, techo: (x, z) => q.f(x, z) + SUELO.techo + ruido(x * 0.9, 5, z * 0.9) * 0.12 } }
  /** Piso que respetan la pala y el pico: nada por debajo */
  pisoCava(t, q) { return this.claseModo !== 'cavar' || !q || t.p.y > -0.3 ? null : q.f }
  /** Lo que se va cavando queda liso y a la altura del plano. Devuelve los m³ que movió. */
  dejarPiso(p, r) { const f = this.plano.f; return p.y > f(p.x, p.z) + r * 2.4 ? 0 : this.terreno.emparejar(p.x, p.z, r, f, this.libre()) }
  /** Hacia dónde va la palada ancha: contra una pared va derecha, así el corte llega parejo del piso para arriba */
  caraDe(t, d) { const l = Math.hypot(d.x, d.z); return Math.abs(t.n.y) > 0.8 || l < 0.35 ? d : { x: d.x / l, y: 0, z: d.z / l } }
  /** Hasta dónde llega el relleno: el nivel del piso. null: sin tope */
  techoRelleno(q) { return this.modo[1] === null ? null : q.lleno }
  /** Lo que alcanza la herramienta en mano. Un pozo se puede tapar aunque el fondo quede lejos: alcanza con llegar al borde de arriba. */
  alcanza(o, d, q) {
    const techo = this.manos.tipo === 'pison' && this.techoRelleno(q), t = this.terreno.rayo(o, d, ALCANCE + (techo ? 1.8 : 0)); if (!t || t.d <= ALCANCE) return t
    const c = this.alRas(t, d, techo); return Math.hypot(c.x - o.x, c.y - o.y, c.z - o.z) <= ALCANCE ? t : null
  }
  /** Dónde la mirada cruza la altura a la que se rellena: sobre un pozo es el borde de arriba, no el fondo */
  alRas(t, d, techo) { const p = { ...t.p }; for (let a = 0; a < t.d - 0.3 && p.y < techo(p.x, p.z) - 0.02; a += 0.05) { p.x -= d.x * 0.05; p.y -= d.y * 0.05; p.z -= d.z * 0.05 } return p }
  /** Aro que muestra dónde trabaja la herramienta y a qué altura queda el piso */
  crearGuia() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(49 * 3 + 9), 3)); const i = []; for (let k = 0; k < 48; k++) i.push(k, k + 1); i.push(49, 50, 50, 51); g.setIndex(i); const m = new T.LineSegments(g, new T.LineBasicMaterial({ color: '#ffc873', transparent: true, opacity: 0.55, depthTest: false, fog: false })); m.frustumCulled = m.visible = false; m.renderOrder = 5; return m }
  verGuia() {
    const g = this.guia, tipo = this.manos.tipo; g.visible = false; if (!tipo || !this.op.guia || this.enMano || this.armando || !this.activo()) return; const { o, d } = this.ojo(), q = (this.apreta && this.plano) || this.anclar(), t = this.alcanza(o, d, q); if (!t || t.p.y > -0.3 || t.material === ROCA || this.mira?.tipo || (tipo === 'pala' && this.dura(t, d))) return
    const D = this.manos.d, a = g.geometry.attributes.position
    if (esMineral(t.material) && tipo !== 'pison') return; const piso = tipo === 'pison' ? null : this.pisoCava(t, q), techo = tipo === 'pison' ? this.techoRelleno(q) : null, n = techo ? { x: 0, y: 1, z: 0 } : t.n, P = techo ? this.alRas(t, d, techo) : t.p, R = D.radio * (tipo === 'pison' ? (techo ? 1.4 : 0.92) : 1.32), ux = Math.abs(n.y) > 0.9 ? 1 : n.z, uz = Math.abs(n.y) > 0.9 ? 0 : -n.x, l = Math.hypot(ux, uz) || 1, u = [ux / l, 0, uz / l], w = [n.y * u[2], n.z * u[0] - n.x * u[2], -n.y * u[0]]
    for (let i = 0; i <= 48; i++) { const c = Math.cos(i / 48 * 6.2832) * R, s = Math.sin(i / 48 * 6.2832) * R, x = P.x + u[0] * c + w[0] * s + n.x * 0.03, z = P.z + u[2] * c + w[2] * s + n.z * 0.03; let y = P.y + w[1] * s + n.y * 0.03; if (piso) y = Math.max(y, piso(x, z) + 0.01); if (techo) { y = techo(x, z) + 0.01; } a.setXYZ(i, x, y, z) }
    for (let i = 49; i < 52; i++) a.setXYZ(i, a.getX(0), a.getY(0), a.getZ(0)); g.material.opacity = 0.34
    a.needsUpdate = true; g.visible = true
  }

  // ---------- Golpes ----------
  /** ¿Lo apuntado es piedra? La pala no la saca. */
  dura(t, d) { return !esMineral(t.material) && t.material !== ROCA && esPiedra(t.p.x + d.x * 0.06, t.p.y + d.y * 0.06, t.p.z + d.z * 0.06) }
  /** La pala pega contra la piedra */
  rebota(p, n) { this.son.roca(); this.part.chispas(p, n, 5); this.jug.golpeCam.x += 0.016; if (this.reloj - (this.tPiedra ?? -99) > 25) { this.tPiedra = this.reloj; this.ui.aviso(this.e.pico ? 'Esto es piedra: la pala no la saca. Usá el pico.' : 'Esto es piedra: la pala no la saca. Hace falta un pico, que se compra en el banco del galpón.', true) } return 0.06 }
  /** Un gesto con la mano libre. En una sala lo ven todos: va en la pose. */
  hacerGesto(n) { return this.manos.gestear(n, !this.ant.enMano, !!this.carro?.tirando) }
  golpear() { if (!this.manos.tipo) return; if (!this.manos.ocupada && !this.plano) this.plano = this.ultPlano = this.anclar(); if (this.manos.golpear(() => this.pegar())) this.son.aire() }
  pegar() { this.plano ||= this.anclar(); this.terreno.guarda = this.alturas(this.plano); const c = this.carro; this.carbon.soga = c?.tirando ? c : null /* lo que se pica va derecho al carro */; try { return this.golpe() } finally { this.terreno.guarda = this.carbon.soga = null } }
  golpe() {
    const { o, d } = this.ojo(), t = this.alcanza(o, d, this.plano), obj = this.f.rayo(o, d, ALCANCE, G.FIJO | G.CARRO), cam = this.jug.golpeCam, D = this.manos.d, tipo = this.manos.tipo
    if (obj && (!t || obj.d < t.d - 0.12)) { if (this.mallasTiene(obj.col)) { /* terreno recién cambiado */ } else { cam.x -= 0.012; if (this.carro?.nivel === 2 && obj.col.parent()) this.son.roca(); else this.son.madera(); this.part.astilla(obj.p, { x: -d.x, y: -d.y, z: -d.z }, '#6b4a2e', 5, 0.8, 0.012); return 0.05 } }
    if (!t) return 0
    this.cu.paladas = (this.cu.paladas || 0) + 1; const p = t.p, n = t.n, hacia = { x: n.x * 0.6 - d.x * 0.4, y: n.y * 0.6 - d.y * 0.4, z: n.z * 0.6 - d.z * 0.4 }
    const tierra = ZONAS[zonaEn(p.x, p.y, p.z)].polvo
    if (tipo === 'pison') {
const T_ = this.terreno, libre = this.libre(), techo = this.techoRelleno(this.plano); if (this.modo[0] === 'alisar') T_.alisar(p.x, p.y, p.z, D.radio * 1.35, 0.85, libre)
      else if (techo) {
        const c = this.alRas(t, d, techo); let q = T_.colmar(c.x, c.z, D.radio * 1.4, techo, libre); if (q < 0.0004 && p.y < techo(p.x, p.z) - 0.05) q += T_.rellenar(p.x + n.x * 0.1, p.y + n.y * 0.1, p.z + n.z * 0.1, D.radio * 1.15, libre, techo); q += T_.emparejar(c.x, c.z, D.radio * 1.4, this.plano.lleno, libre, 0.4, 0.12)
        if (q < 0.0004) { this.son.rasca(); if (this.reloj - (this.tTope ?? -99) > 25) { this.tTope = this.reloj; this.ui.aviso(`El piso ya está a nivel. Para levantar paredes, pasá a libre con ${nombreTecla(this.op, 'Mouse2')}`, true) } return 0 }
      } else { if (T_.rellenar(p.x + n.x * 0.02, p.y + n.y * 0.02, p.z + n.z * 0.02, D.radio, libre) < 0.0004) { this.son.rasca(); return 0 } T_.alisar(p.x, p.y, p.z, D.radio * 1.2, 0.35, libre) }
      this.golpes = this.golpes.filter((g) => Math.hypot(g.x - p.x, g.y - p.y, g.z - p.z) > D.radio); this.son.pison(); cam.x -= 0.02; this.part.nube(p, n, 7, 0.26); this.part.astilla(p, n, tierra, 7, 1, 0.022); this.cambio(p, D.radio); return 0.04
    }
    if (t.material === ROCA) { this.son.roca(); this.part.chispas(p, n, 7); cam.x += 0.02; if (!this.avisoRoca) { this.avisoRoca = true; this.ui.aviso('Roca madre: no se puede romper') } return 0.07 }
    const c = (k) => ({ x: p.x + d.x * k, y: p.y + d.y * k, z: p.z + d.z * k })
    const min = esMineral(t.material) && MINERALES[t.material], saca = (s) => { if (!Object.keys(s).length) return; if (tipo === 'pico') for (const k in s) s[k] *= D.rinde; this.carbon.sacar(s, p, hacia); for (const k in s) if (k > 1 && !this.sugerido['m' + k] && s[k] > 0.001) { this.sugerido['m' + k] = true; this.son.hallazgo(); this.ui.aviso(`Encontraste ${MINERALES[k].nombre}: se vende a $ ${MINERALES[k].precio} el kilo`) } }
    if (tipo === 'pala') {
      if (min) { const q = c(0); this.terreno.cavar(q.x, q.y, q.z, 0.24, 0.05, 0.006); this.son.roca(); this.part.chispas(p, n, 5); this.part.astilla(p, n, min.color, 3, 1, 0.012); cam.x += 0.016; if (!this.sugerido.pico) { this.sugerido.pico = true; this.ui.aviso(this.e.pico ? 'La pala no puede con las vetas. Usá el pico (2).' : 'La pala no puede con las vetas: hace falta un pico. Se compra en el banco del galpón.') } this.cambio(p, 0.3); return 0.06 }
      if (this.dura(t, d)) return this.rebota(p, n)
      const T_ = this.terreno, cara = this.caraDe(t, d), q = c(D.radio * (cara ? 0.3 : 0.42)), piso = this.pisoCava(t, this.plano); T_.blanda = true; T_.topo = false; const s = T_.cavar(q.x, q.y, q.z, D.radio, 9, 0, piso, cara), saco = T_.quitado; if (saco > 0.0006) { T_.limar(q.x, q.y, q.z, D.radio * 1.45, piso); this.abrirPaso(t, d, piso) } const movio = piso ? this.dejarPiso(p, D.radio * 1.7) : 0; T_.blanda = false; if (saco <= 0.0006 && movio < 0.002 && T_.topo) return this.rebota(p, n); T_.quitado = saco; if (movio < 0.002 && this.alTope(piso, p)) return 0.02; this.son.pala(); cam.x -= 0.018; cam.y += (Math.random() - 0.5) * 0.012
      this.part.astilla(p, hacia, tierra, 20, 1.9, 0.034); this.part.astilla(p, { x: hacia.x, y: 0.3, z: hacia.z }, tierra, 5, 1.1, 0.075); this.part.nube(p, hacia, 9, 0.34); saca(s); this.juntarTierra(saco, p, hacia, D.radio); this.cambio(p, D.radio); return 0.03
    }
    // Pico
    if (!min) { const cara = this.caraDe(t, d), q = c(D.radio * (cara ? 0.3 : 0.4)), piso = this.pisoCava(t, this.plano), s = this.terreno.cavar(q.x, q.y, q.z, D.radio, 9, 0, piso, cara), saco = this.terreno.quitado; if (saco > 0.0006) { this.terreno.limar(q.x, q.y, q.z, D.radio * 1.4, piso); this.abrirPaso(t, d, piso) } const movio = piso ? this.dejarPiso(p, D.radio * 1.7) : 0; this.terreno.quitado = saco; if (movio < 0.002 && this.alTope(piso, p)) return 0.02; const dura = this.dura(t, d); dura ? this.son.pica() : this.son.tierra(); cam.x -= 0.016; if (dura) { cam.y += (Math.random() - 0.5) * 0.012; this.part.chispas(p, n, 3) } this.part.astilla(p, hacia, tierra, dura ? 18 : 11, 1.7, dura ? 0.032 : 0.026); this.part.nube(p, hacia, 5, 0.24); saca(s); this.juntarTierra(saco, p, hacia, D.radio, dura ? 37 : 7); this.cambio(p, D.radio); return dura ? 0.045 : 0.03 }
    let g = this.golpes.find((g) => Math.hypot(g.x - p.x, g.y - p.y, g.z - p.z) < 0.46); if (!g) { g = { ...p, d: 0 }; this.golpes.push(g); if (this.golpes.length > 24) this.golpes.shift() } else { g.x += (p.x - g.x) * 0.4; g.y += (p.y - g.y) * 0.4; g.z += (p.z - g.z) * 0.4 }
    const cert = Math.random() < D.certero; if (cert) { this.part.chispas(p, n, 16); cam.x -= 0.02 } g.max = min.dureza; g.d += D.golpe * (cert ? 3 : 1); const k = g.d / g.max; this.ui.avance(k)
    if (k >= 0.999) {
      this.golpes.splice(this.golpes.indexOf(g), 1); const q = c(D.quiebre * 0.4), s = this.terreno.cavar(q.x, q.y, q.z, D.quiebre, D.quiebre * 0.5, 9); saca(s); this.son.quiebre(); cam.x -= 0.045; cam.y += (Math.random() - 0.5) * 0.04
      this.part.astilla(p, hacia, min.color, 46, 2.6, 0.034); this.part.nube(p, hacia, 18, 0.5, 0.35); this.part.chispas(p, n, 10); this.cambio(p, D.quiebre); return 0.1
    }
    const s = this.terreno.cavar(p.x, p.y, p.z, 0.27, 0.06, D.muesca); saca(s); this.son.carbon(k); cam.x += 0.012; cam.y += (Math.random() - 0.5) * 0.014
    this.part.astilla(p, hacia, min.color, 7 + Math.round(k * 9), 1.7, 0.016 + k * 0.01); this.part.chispas(p, n, 4); this.part.nube(p, hacia, 3, 0.2, 0.3); this.cambio(p, 0.3); return 0.055
  }
  /** De cada 5 golpes sale un montón de tierra o de piedra. Las que apenas rozan cuentan menos. */
  juntarTierra(saco, p, hacia, r, tipo = 7) { this.cava = (this.cava || 0) + lim(saco / (0.7 * r * r * r)); if (this.cava < TIERRA.cada - 0.01) return; this.cava = 0; this.carbon.terron(Math.min(TIERRA.max, TIERRA.kg * (r / TIERRA.radio) ** 2), p, hacia, tipo); this.sugerido.tierra = true }
  /** Lo que queda entre uno y la pared que se cava no tiene que trabar el paso */
  abrirPaso(t, d, piso) { const l = Math.hypot(d.x, d.z); if (piso && l > 0.35) this.terreno.despejar(this.jug.pies, d.x / l, d.z / l, t.d * l, piso, 0.42, this.jug.agachado ? 1.15 : 1.8) }
  /** El golpe dio en el piso o en el tope del techo y no sacó nada */
  alTope(piso, p) {
    if (!piso || this.terreno.quitado > 0.0006) return false; this.son.rasca(); const arriba = p.y > piso(p.x, p.z) + 1.5, k = arriba ? 'techoTope' : 'bajarPiso'
    if (!this.sugerido[k]) { this.sugerido[k] = true; this.ui.aviso(arriba ? 'Hasta acá llega el techo de este piso. Más arriba solo salen las vetas.' : 'El piso no se cava: siempre queda liso. Para ir más hondo, comprá otro piso del elevador.') } return true
  }
  mallasTiene(col) { for (const q of this.mallas.trozos.values()) if (q.col?.handle === col.handle) return true; return false }
  cambio(p, r) { this.mallas.actualizar(); this.carbon.despertar(p.x, p.y, p.z, r + 1); for (const c of this.carros) if (c.distancia(p.x, p.y, p.z) < r + 0.8) c.cuerpo.wakeUp(); this.revisar = 2; this.sucio = true; this.pintarGrietas() }
  pintarGrietas() { const L = [...this.golpes].sort((a, b) => b.d / b.max - a.d / a.max); GRIETAS.value.forEach((v, i) => { const g = L[i]; g ? v.set(g.x, g.y, g.z, lim(g.d / g.max)) : v.set(0, 0, 0, 0) }) }

  // ---------- Venta y mejoras ----------
  carroEnRiel(c = this.carro) { const p = c.pose.p; return p.y < -1 && this.tendido.en(Math.floor(p.x / TRAMO), Math.floor(p.z / TRAMO), p.y, 0.5)?.tipo === 'riel' }
  carroEnGalpon(c = this.carro) { return !!c && enGalpon(c.pose.p) }
  /** Qué falta para poder poner algo en una pieza */
  pide(o) {
    if (o.tipo === 'vagoneta') return o.anda ? 'Esperá a que pare' : o.modo !== 'llenar' ? 'Está descargando' : o.L.length >= this.tendido.tope(o) ? 'La vagoneta está llena' : 'Traé mineral en la mano, en la mochila o en el carro.'
    if (o.tipo === 'montacargas' && this.obra.boca(o, this.jug.pies.y) === 'paso') return `Descarga en ${o.sube ? 'el segundo piso' : 'la planta baja'}`; if (o.tipo === 'montacargas') return this.obra.boca(o, this.jug.pies.y) === 'arriba' ? 'Se carga desde abajo, en la mina. Acá se vacía a mano o con una cinta.' : !this.obra.aca(o, this.jug.pies.y) ? 'Esperá a que llegue el cajón' : o.manda ? 'Está por subir' : 'Traé mineral en la mano, en la mochila o en el carro.'
    return { compactador: 'El compactador trabaja con tierra y con piedra', horno: 'El horno funde cobre, hierro, oro y los otros metales', prensa: 'La prensa trabaja con piedras preciosas, como la amatista o el rubí', pulidora: 'La pulidora trabaja con piedras que ya pasaron por la prensa', empaquetadora: this.enMano && esPaquete(this.enMano.tipo) ? 'Eso ya es un paquete: llevalo a la entrega' : o.solo ? 'Está puesta para empaquetar solo algunos minerales: con clic derecho los cambiás' : 'Traé cualquier mineral: junta de a 20 iguales', entrega: 'Acá se entregan solo los paquetes de la empaquetadora', ventanilla: this.enMano && 'Los paquetes no se venden acá: llevalos a la entrega' }[o.tipo] || 'Traé mineral en la mano, en la mochila o en el carro.'
  }
  /** Lo que se depositaría en una pieza: [de dónde, cuál], de la mano, la mochila o el carro si está cerca. Las máquinas toman solo lo que les sirve. */
  aPoner(o) {
    if (esTaladro(o.tipo) || o.tipo === 'riel' || esBrazo(o) || (o.tipo === 'vagoneta' && (o.anda || o.modo !== 'llenar'))) return null; if (o.tipo in MINA) { if (this.enMano) return ['mano', this.llevo.at(-1)]; if (this.propio()) return ['mochila', this.propio()]; const c = this.carro; return c?.carga.size && c.pose.p.distanceTo(o.p || o) < (o.tipo === 'contenedor' ? 3.1 : 2.6) ? ['carro', [...c.carga].at(-1)] : null }
    const O = this.obra, abajo = o.tipo === 'montacargas'; if (abajo && (o.est || o.manda || !O.aca(o, this.jug.pies.y))) return null; const va = (t) => O.acepta(o, t)
    if (this.enMano) { const p = this.llevo.findLast((q) => va(q.tipo)); return p ? ['mano', p] : null } const m = this.propio(va); if (m) return ['mochila', m]
    const c = this.carro; if (!c?.carga.size || (abajo ? Math.abs(c.pose.p.y - o.para) > 1.5 : !this.carroEnGalpon()) || O.centro(o).setY(abajo ? o.para : 0).distanceTo(c.pose.p) > 2.8) return null
    const p = [...c.carga].findLast((q) => va(q.tipo)); return p ? ['carro', p] : null
  }
  fuente(o) { return this.aPoner(o)?.[0] || null }
  /** Quién maneja una pieza: el galpón o la mina */
  sis(o) { return o.tipo in MINA ? this.tendido : this.obra }
  depositar(o) {
    const O = this.sis(o); let n = 0; for (const de0 = this.fuente(o), N = porVez(this.e); n < N && O.cabe(o, true); n++) {
      const q = this.aPoner(o); if (!q || q[0] !== de0) break; const p = q[1]; let u
      if (de0 === 'mochila') { this.saco(p); u = this.obra.ficha(p.t, p.kg, this.deLaMano()) } else { if (de0 === 'mano') this.llevo.splice(this.llevo.indexOf(p), 1); u = this.obra.ficha(p.tipo, p.kg, p.cuerpo ? p.pose.p : p.col.translation()); u.f = p.forma; this.carbon.quitar(p) }
      O === this.obra ? O.meter(o, u, o.r, true) : O.meter(o, u)
    }
    if (n) { this.son.guarda(); this.sucio = true } else { this.son.no(); this.ui.aviso({ almacen: 'El almacén está lleno', almacenmina: 'El almacén está lleno', contenedor: 'El container está lleno', contgalpon: 'El container está lleno', cinta: 'La cinta está ocupada', cintamina: 'La cinta está ocupada', vagoneta: 'La vagoneta está llena', ventanilla: 'El mostrador está lleno: esperá a que venda', entrega: 'No entran más paquetes: esperá a que se los lleven', montacargas: 'El cajón está lleno' }[o.tipo] || 'La máquina está ocupada: esperá a que termine', true) }
  }
  /** Lo que se podría sacar ahora, o null */
  sale(o, t = 0) { return o.tipo === 'ventanilla' || o.tipo === 'entrega' || o.tipo === 'riel' || (o.tipo === 'montacargas' && !(o.est ? this.obra.boca(o, this.jug.pies.y) === 'arriba' : this.obra.aca(o, this.jug.pies.y))) ? null : this.sis(o).proximo(o, true, t ? (u) => u.t === t : null) }
  /** Saca minerales de un almacén, una máquina o un elevador de carga a la mochila o a las manos */
  retirar(o, t = 0) {
    const cap = capacidad(this.e), O = this.sis(o), saca = () => O.sacar(o, true, t ? (u) => u.t === t : null); let n = 0; for (const N = porVez(this.e); n < N; n++) {
      const u = this.sale(o, t); if (!u) break; if (this.mochilaKg + u.kg <= cap + 1e-6) { if (this.enMano) break; this.mochila.push({ kg: u.kg, t: u.t }); saca(); continue }
      if (this.llevo.length >= N) break; const p = this.carbon.crear(u.kg, (O === this.obra ? O.centro(o).setY((o.tipo === 'montacargas' ? this.jug.pies.y : o.alt) + 1 + n * 0.1) : O.donde(o, u, new T.Vector3())).lerp(this.cam.position, 0.55), null, null, u.t); if (!p) break; p.cuerpo.setAngularDamping(8); this.llevo.push(p); saca()
    }
    n ? this.son.agarrar() : this.son.no(); if (n) this.sucio = true
  }
  /** Trae el cajón al piso del jugador */
  llamarCarga(o) { const k = this.obra.pisoEn(o, this.jug.pies.y); if (k < 0) return this.son.no(); const ya = o.llama === k || (o.est === 3 && o.piso === k && o.llama == null); if (!ya) { o.llama = k; this.son.campana({ ...this.obra.centro(o), y: this.cam.position.y }) } this.ui.aviso(o.est === ARRIBA && o.L.length ? 'Baja en cuanto se vacíe arriba' : o.est === 1 ? 'Está subiendo: baja cuando se vacíe' : 'El cajón viene en camino', true); this.sucio = true }
  /** Hace subir un elevador de carga con lo que tenga */
  mandar(o) { if (o.est || o.manda || !o.L.length) return this.son.no(); o.manda = true; this.son.campana({ ...this.obra.centro(o), y: this.cam.position.y }) }
  /** Clic derecho en una vagoneta o un elevador de carga: el primero muestra cuándo puede salir; los otros, mientras se ve, lo cambian */
  verSalidas(o) { const v = this.salidas, sigue = v?.o === o && this.reloj < v.hasta; this.salidas = { o, hasta: this.reloj + 4 }; sigue ? this.cambiarSalida(o, ((o.sale || 0) + 1) % SALIDAS.length) : this.son.boton() }
  cambiarSalida(o, n) { o.sale = Math.round(n); o.junta = 0; this.sugerido.salida = true; this.son.boton(); this.sucio = true }

  /** Qué separa una cinta por el costado. null: nada */
  filtrar(o, L, por = null) { o.filtro = L; o.por = porDe(por, L); o.nadaU = null /* que vuelva a buscar */; this.sis(o).unir(o.tipo === 'cintamina' ? o : undefined); this.sucio = true }

  /** El brazo que se mira o que se está por poner: se marca de dónde saca y dónde deja */
  get brazoVisto() { if (this.armando) return this.fantasmaB || (esBrazo(this.apuntada) ? this.apuntada : null); if (this.enBanco) return this.ui.actual === 'brazo' ? this.filtra : null; const o = this.mira?.o; return esBrazo(o) ? o : null }
  /** De dónde saca y dónde deja un brazo. null: lo que tenga atrás y adelante */
  brazo(o, saca, deja) { o.saca = saca; o.deja = deja; this.brazos.ver(o); this.sucio = true }
  /** Qué forma tiene una cinta y por dónde sale primero (ver `ramales.js`). null: recta */
  ramal(o, b) { o.bif = ramalDe(b); if (o.bif?.[0] === 3) for (const u of o.L) u.s = Math.min(u.s, 0.5); this.sis(o).unir(o.tipo === 'cintamina' ? o : undefined); this.sucio = true }

  // ---------- Viajar en vagoneta ----------
  subirse(w) {
    if (w.jinete) { this.son.no(); return this.ui.aviso('Ya hay alguien arriba', true) }
    if (this.enMano) this.tirar(0); if (this.carro?.tirando) this.carro.soltar(); const T_ = this.terreno, p = w.p; if (T_.valor(p.x, p.y + 1.2, p.z) < 0.1) { this.son.no(); return this.ui.aviso('No entrás: el techo está muy bajo', true) }
    this.viaja = w; w.jinete = w.paseo = true; w.va = false; this.rumboW = undefined; this.sugerido.viaje = true; this.son.tope(p, 0.4)
  }
  /** W va hacia donde se mira; S frena y, parada, va para atrás */
  manejar(adelante) {
    const w = this.viaja, M = this.tendido; if (w.anda) { w.frena = !adelante; return this.son.boton() }
    const a = M.traza(w.riel, w.a, w.b, Math.max(0, w.s - 0.1), new T.Vector3()).clone(), b = M.traza(w.riel, w.a, w.b, Math.min(1, w.s + 0.1), new T.Vector3()), { d } = this.ojo(), va = (b.x - a.x) * d.x + (b.z - a.z) * d.z > 0; w.frena = false
    if (va !== adelante) M.vuelta(w); if (!w.riel.con.has(w.b) && w.riel.comp.L.length > 1) { this.son.no(); return this.ui.aviso('Para ese lado se termina la vía', true) } this.marchar(w); if (w.anda) this.son.boton()
  }
  marchar(w) { if (!this.tendido.arrancar(w)) { this.son.no(); this.ui.aviso('La vía es muy corta', true) } }
  /** Dónde bajarse: al costado, o adelante y atrás si no hay lugar. null si no entra. */
  bajada(w) { return this.bajadaA(w, 0.7) || this.bajadaA(w, 3) }
  bajadaA(w, hasta) {
    const T_ = this.terreno, d = new T.Vector3(0, 0, -1).applyQuaternion(w.q).setY(0).normalize(), p = w.p
    for (const [a, l] of [[0, 0.85], [0, -0.85], [0.6, 0.8], [0.6, -0.8], [-0.6, 0.8], [-0.6, -0.8], [1.2, 0], [-1.2, 0]]) { const x = p.x + d.x * a - d.z * l, z = p.z + d.z * a + d.x * l, v = this.tendido.en(Math.floor(x / TRAMO), Math.floor(z / TRAMO), p.y, 0.5), y = v?.alto ? v.y : this.tendido.piso(x, z, p.y); if (y === null || Math.abs(y - p.y) > hasta) continue; if ([[0, 0], [0.22, 0], [-0.22, 0], [0, 0.22], [0, -0.22]].every(([u, v]) => [0.4, 0.8, 1.2].every((h) => T_.valor(x + u, y + h, z + v) > 0.05)) && !this.f.mundo.intersectionWithShape({ x, y: y + 0.75, z }, { x: 0, y: 0, z: 0, w: 1 }, new R.Cuboid(0.2, 0.5, 0.2), undefined, GR.jugador, this.jug.col)) return { x, y: y + ALTO / 2 + 0.05, z } } return null
  }
  bajarse(q = this.bajada(this.viaja)) { const w = this.viaja; if (!q) { this.son.no(); return this.ui.aviso('Acá no hay lugar para bajarse', true) } this.viaja = null; w.jinete = w.paseo = w.frena = false; if (!w.anda) { w.t = 0; w.va = this.tendido.hayParada(w) && !this.tendido.parada(w) } this.jug.mover(q); this.gacho = false; this.sucio = true }
  /** El jugador va sentado: lo lleva la vagoneta y gira con ella en las curvas */
  llevar() {
    const w = this.viaja; if (!this.tendido.vagones.includes(w)) return this.bajarse(this.bajada(w) || { x: w.p.x, y: w.p.y + ALTO / 2 + 0.1, z: w.p.z })
    this.jug.sentado({ x: w.p.x, y: w.p.y + 0.24 + ALTO / 2, z: w.p.z }); const g = w.rumbo || 0; if (this.rumboW !== undefined) this.jug.giro += g - this.rumboW; this.rumboW = g
  }
  /** Una ventanilla vendió un mineral */
  vendido(u, o) {
    const v = valorDe(u, this.e), cu = this.cu, { de } = MINERALES[u.t], t = de || u.t, n = de ? PAQUETE.n : 1; this.e.dinero += v; this.caja.suma(this.reloj, v, t); const P_ = cu.plata ||= {}; P_[t] = (P_[t] || 0) + v; cu.ventas = (cu.ventas || 0) + n; cu.vend[t] = (cu.vend[t] || 0) + n; cu.ganado = (cu.ganado || 0) + v; this.sucio = this.sugerido.venta = true; if (this.reloj - (this.tVenta || -9) > 4) this.suma = 0; this.tVenta = this.reloj; this.suma += v; if (this.enBanco) this.ui.cobro()
    if (this.jugando) { const p = this.obra.centro(o), d = p.distanceTo(this.jug.pose.p); if (d < 13) { this.son.aca(p, () => this.son.moneda((this.nVenta = ((this.nVenta || 0) + 1) % 4) * 2)); this.ui.ganancia(this.suma) } }
    for (const p of anotarVenta(cu, this.e, t, n)) { this.e.dinero += p.paga; this.caja.suma(this.reloj, p.paga); cu.plata[0] = (cu.plata[0] || 0) + p.paga; cu.ganado += p.paga; this.pedidoListo(p.para, p.paga) }
  }
  pedidoListo(para, paga) { this.son.hallazgo(); this.ui.aviso(`${nombrePed(para)} completo: + $ ${paga.toLocaleString('es-AR')}`) }
  /** Cambia uno de los tres pedidos del pueblo por otro */
  cambiarPedido(i) { if (!cambiarPedido(this.cu, this.e, i)) return; this.sucio = true; this.son.boton(); this.sala?.cuentas?.() }

  // ---------- Armar en el galpón ----------
  /** parte: entra (o sale) solo para colocar esa pieza, que está elegida en la barra; ver `llevarParte` */
  armar(si, parte = '') {
    if (si && this.viaja) { this.son.no(); return this.ui.aviso('Bajate de la vagoneta para armar', true) } this.conParte = false; this.dejarZona(); this.calco = null; this.mueve = this.obra.salvo = this.tendido.salvo = this.borra = this.cuenta = null; this.saca = null; this.ui.sacando(null); this.soltarGuion(true)
    const donde = enGalpon(this.jug.pose.p) ? 'galpon' : this.enMina ? 'mina' : ''; if (si && !donde) { this.son.no(); return this.ui.aviso('Se arma en el galpón o adentro de la mina', true) } if (si) si = this.armando = donde
    if (si) { const L = this.abiertas; if (!L.length) { this.armando = false; this.son.no(); return this.ui.aviso(donde === 'mina' ? 'Todavía no hay nada para armar en la mina. Los rieles, las cintas, los taladros y los focos se abren en el árbol de mejoras.' : 'Todavía no hay nada para armar. Las piezas se abren en el árbol de mejoras.', true) } if (!L.includes(this.parte)) this.parte = L[0]; if (parte) { this.parte = parte; this.conParte = true } } if (si && this.enMano) this.tirar(0); this.armando = si; this.trazo = null; this.forma = 0; this.apreta = this.apreta2 = false; if (!si) { this.obra.previa(null); this.tendido.previa(null); this.tendido.senalar(null) } else if (!parte) this.sugerido.armar = true; if (!parte) this.son.boton()
  }
  /** Con una pieza elegida en la barra se la coloca sin abrir el modo de armar. Elegir otra cosa, o salir de donde va, lo termina. */
  llevarParte() {
    const pz = this.inv.pieza, t = pz && puestaEn(pz, this.enMina) /* la misma cinta sirve arriba y abajo */, va = !!t && this.partes[pz] > 0 && !this.viaja && !this.enMano && (t in MINA ? this.enMina : enGalpon(this.jug.pose.p)) && !this.sinAbrir(t)
    if (this.conParte && !this.guion && (!va || t !== this.parte)) this.armar(false, t || this.parte); if (va && !this.armando) this.armar(true, t)
  }
  /** Punto del piso al que se apunta */
  apunta() {
    const { o, d } = this.ojo(), y = pisoG(this.jug.pies.y), r = this.f.rayo(o, d, 4.2, G.FIJO), q = r && this.obra.porCol.get(r.col.handle); if (q?.tipo === 'cinta' && q.alt - y > 0.05) return { x: r.p.x - r.n.x * 0.05, z: r.p.z - r.n.z * 0.05, y, en: q } // una en alto se apunta directo
    if (d.y > -0.05) return null; const t = (y + 0.15 - o.y) / d.y; if (t < 0 || t > 4.2) return null; const p = { x: o.x + d.x * t, z: o.z + d.z * t, y }; p.en = this.obra.en(Math.floor(p.x * 2), Math.floor(p.z * 2), y); return p
  }
  /** Correr con un toque: dura hasta otro toque o hasta quedarse quieto */
  sigueCorriendo(e) { if (e.x || e.z) { this.quieto = 0; this.yaIba = true } else if (this.yaIba && (this.quieto = (this.quieto || 0) + PASO) > 0.25) this.corre = this.yaIba = false; return !!this.corre }
  /** Hacia dónde mira el jugador, más lo que se giró con R */
  rumboDe() { return (((Math.round(-this.jug.giro / (Math.PI / 2)) + this.rumbo) % 4) + 4) % 4 }
  abiertasEn(d) { return (d === 'mina' ? PARTES_MINA : PARTES).filter((t) => !this.sinAbrir(t)) }
  get abiertas() { return this.abiertasEn(this.armando || (this.enMina ? 'mina' : 'galpon')) }
  /** Por qué todavía no se puede armar una pieza, o '' */
  sinAbrir(t) { const nodo = (MINA[t] || OBRA[t]).nodo; if (nodo) return this.e[nodo] > 0 ? '' : `Falta la mejora ${RED[nodo].nombre}, en el banco`; if (t === 'grua') return this.e.grua > 0 ? '' : `Falta la mejora ${RED.grua.nombre}, en el banco`; if (t === 'montacargas') return this.obra.cargas.length < this.e.montacargas ? '' : 'Para armar otro, mejorá los elevadores de carga en el banco'; if (t === 'entrega') return this.e.empaquetadora > 0 ? '' : `Falta la mejora ${RED.empaquetadora.nombre}, en el banco`; return (t === 'ventanilla' ? this.e.venta > 0 || this.e.regalo > 0 : this.e[t] > 0) ? '' : t === 'ventanilla' ? 'Para tener otra, mejorá la ventanilla de venta en el banco' : `Falta la mejora ${RED[t].nombre}, en el banco` }
  faltaPlata(t) { const f = this.mueve ? 0 : this.precioParte(t) - this.e.dinero; return f > 1e-6 ? `Te faltan $ ${Math.ceil(f)}` : '' }
  precio(t) { return precioMina(t, t === 'vagoneta' ? this.tendido.vagones.length : esLlena(t) ? this.tantos(t) : 0) }
  /** Taladros o contenedores de la partida: los puestos y los que lleva guardados cada jugador, esté o no conectado */
  tantos(t) {
    const S = this.sala?.gente instanceof Map ? this.sala : null, L = [this.partes], aca = new Set()
    if (S) { if (S.actor) L.push(S.delAnfitrion); for (const g of S.gente.values()) if (g.s) { aca.add(g.id); if (g !== S.actor) L.push(g.s.partes) } }
    for (const [id, d] of Object.entries(this.invitados || {})) if (!aca.has(id)) L.push(d.partes)
    t = piezaDe(t); const hay = (S) => S.lista.reduce((n, p) => n + (piezaDe(p.tipo) === t), 0); return hay(this.tendido) + hay(this.obra) + L.reduce((n, p) => n + (p?.[t] || 0), 0) + (this.bultos?.lista || []).reduce((n, b) => n + (b.t === t ? b.n : 0), 0)
  }
  /** Lo que sale la próxima: las que se llevan ya están pagadas */
  precioParte(t) { return (t === 'ventanilla' && this.e.regalo > 0) || this.partes[piezaDe(t)] > 0 ? 0 : this.precio(t) }
  /** Saca del inventario hasta n piezas. Devuelve cuántas había. */
  gastar(t, n = 1) { t = piezaDe(t); const hay = Math.min(n, this.partes[t] || 0); if (hay) { this.partes[t] -= hay; this.acomodar(true) } return hay }
  /** Lo que se cobra al sacar algo. Las PIEZAS no devuelven plata: van al inventario. */
  vuelve(o) { return esParte(o.tipo) ? 0 : o.pagado }
  devolver(o) { if (!esParte(o.tipo)) return void (this.e.dinero += o.pagado); const pz = piezaDe(o.tipo); this.partes[pz]++; if (esLlena(pz)) { this.partes.cargas[pz].push(o.G || juntas(o.L.map((u) => [u.t, u.kg]))); o.L = [] } this.acomodar(true) }
  /** El mineral de adentro de una pieza que se levanta va a la mochila; lo que no entra, al piso */
  alBolso(o) { if (!esParte(o.tipo) || esLlena(o.tipo)) return; const cap = capacidad(this.e); o.L = o.L.filter((u) => { if (this.mochilaKg + u.kg > cap + 1e-6) return true; this.mochila.push({ kg: u.kg, t: u.t }); return false }) }
  /** Lo que llevaba un brazo vuelve al contenedor; lo que no entra se paga */
  vaciarBrazo(o) { if (esBrazo(o)) for (const u of this.brazos.soltar(o)) this.e.dinero += Math.round(valorDe(u, this.e)) }
  /** Levanta una pieza y la deja en la mano, si hay lugar en la barra */
  recoger(o) { if (!esParte(o?.tipo)) return; const mina = o.tipo in MINA; if (!(mina ? this.sacarMina(o) : this.sacarParte(o, true))) return; this.empunar(piezaDe(o.tipo)) }
  empunar(t) { if (this.armando && !this.conParte) return; const i = this.inv.barra.indexOf(t); if (i >= 0) this.elegir(i); else this.ui.aviso(`Quedó en la mochila: con ${nombreTecla(this.op, 'KeyI')} lo pasás a la barra`, true) }
  /** Por qué no entra otro de estos, o ''. Taladros: los que ya se llevan se pueden volver a poner. Contenedores: tantos por piso. q: dónde iría */
  tantas(t) { return this.obra.lista.filter((o) => o.tipo === t).length }
  trabaTope(t, q) {
    if (t === 'taladro') return !(this.partes.taladro > 0) && this.tantos(t) >= TALADROS_MAX ? `Ya tenés ${TALADROS_MAX} taladros secuenciales, que es el máximo` : ''
    if (t === 'automatico') return !(this.partes[t] > 0) && this.tantos(t) >= MENAS_MAX ? `Ya tenés ${MENAS_MAX}: uno por cada mena de la mina` : ''
    if (t === 'empaquetadora') { const n = empaquetadorasDe(this.e), mas = n < empaquetadorasDe({ masempaque: topeDe('masempaque') }); return this.mueve?.tipo !== t && this.tantas(t) >= n ? `Ya armaste ${n} empaquetadoras${mas ? `. Para otra, comprá «${RED.masempaque.nombre}» en el banco` : ', que es el máximo'}` : '' }
    if (t === 'entrega') return this.mueve?.tipo !== t && this.tantas(t) >= ENTREGAS_MAX ? `En el galpón entran ${ENTREGAS_MAX} entregas de paquetes` : ''
    if ((t === 'contenedor' || t === 'almacenmina') && q) { const T_ = this.terreno, n = T_.cual(q.x, q.z, q.y); return this.tendido.lista.filter((p) => p.tipo === t && T_.cual(p.x, p.z, p.y) === n).length >= CONTENEDORES_MAX ? `En cada piso de la mina entran ${CONTENEDORES_MAX} ${t === 'contenedor' ? 'containers' : 'almacenes'}` : '' }
    if (t === 'gruamina' && q && this.mueve?.tipo !== t) { const T_ = this.terreno, n = T_.cual(q.x, q.z, q.y); return this.tendido.lista.filter((p) => p.tipo === t && T_.cual(p.x, p.z, p.y) === n).length >= BRAZO.max ? `En cada piso entran ${BRAZO.max} brazos de carga` : '' }
    if (t === 'grua' && this.mueve?.tipo !== t) return this.obra.lista.filter((p) => p.tipo === t && p.alt === pisoG(this.jug.pies.y)).length >= BRAZO.max ? `En cada piso del galpón entran ${BRAZO.max} brazos de carga` : ''
    return ''
  }
  estorba(tipo, montar) {
    return (x0, x1, z0, z1, y0 = 0, y1 = 1) => { const p = this.jug.pose.p, r = 0.3, alto = (q) => q.y - 0.76 < y1 && q.y + 0.78 > y0; if (!montar && alto(p) && p.x > x0 - r && p.x < x1 + r && p.z > z0 - r && p.z < z1 + r && (tipo !== 'cinta' || (p.x > x0 && p.x < x1 && p.z > z0 && p.z < z1))) return 'Estás parado ahí'; if (this.gente) for (const j of this.gente) { const q = j.pose.p; if (j !== this.jug && alto(q) && q.x > x0 - r && q.x < x1 + r && q.z > z0 - r && q.z < z1 + r) return 'Hay alguien parado ahí' }
      for (const c of this.carros) if (c.pose.p.y > -0.3 && y0 < 0.9) for (let a = 0; a <= 4; a++) for (let b = 0; b <= 4; b++) if (c.distancia(x0 + (x1 - x0) * a / 4, 0.2, z0 + (z1 - z0) * b / 4) < 0.03) return 'Está el carro'
      return '' }
  }
  /** Un elevador de carga no puede bajar adelante de la boca del principal */
  trabaPozo(tipo, i, k, y) { const x = (i + 1) * 0.5, z = (k + 1) * 0.5; if (tipo !== 'montacargas') return ''; if (y) return 'El elevador de carga se pone abajo. Después, con X, lo hacés llegar hasta acá'; if (x > 0 && z < -1.2) return 'Abajo taparía la salida del elevador'; return this.terreno.bajoRoca(x, z) ? 'Abajo es roca viva: el elevador de carga va más hacia el centro' : '' }
  taparCarga(o) { const c = this.obra.centro(o); this.terreno.taparCarga({ x: c.x, z: c.z, P: o.P }); this.revisar = 2 }
  /** Abre el pozo, corre lo que haya quedado en el medio y rehace el piso del galpón */
  cavarCarga(...L) {
    this.ponerCargas(); for (const o of L) { const c = this.obra.centro(o); this.terreno.abrirCarga({ x: c.x, z: c.z, P: o.P, desde: o.hechos }); o.hechos = o.P.length } this.mallas.actualizar(); this.limpiarMina(); this.rehacerGalpon(); this.revisar = 2
    for (const o of L) this.correrDe(o)
  }
  correrDe(o) {
    const c = this.obra.centro(o), corre = (p, b) => { if (p.y < -0.3 && p.y > o.fondo - 0.5 && Math.abs(p.x - c.x) < 0.8 && Math.abs(p.z - c.z) < 0.8) b.setTranslation({ x: c.x - 1, y: (o.P.findLast((f) => p.y < f + 2.3) ?? o.fondo) + 0.3, z: c.z }, true) }; for (const p of this.carbon.lista) if (p.cuerpo) { p.cuerpo.wakeUp(); corre(p.pose.p, p.cuerpo) } for (const b of this.bultos?.lista || []) { b.cuerpo.wakeUp(); corre(b.pose.p, b.cuerpo) } for (const c of this.carros) { c.cuerpo.wakeUp(); corre(c.pose.p, c.cuerpo) }
  }
  /** Con pisos nuevos (o en una partida de cuando iban a uno solo), los elevadores de carga llegan a todos */
  alargarCargas() { const L = []; for (const o of this.obra?.cargas || []) if (o.hechos < this.e.pozo + 1 || o.P.length !== this.e.pozo + 1) { this.obra.alargar(o); o.hechos = Math.min(o.hechos, o.P.length); L.push(o); this.sucio = true } if (L.length) this.cavarCarga(...L) }
  /** E al armar: levanta la máquina apuntada y, con una levantada, la deja. Sigue en su lugar hasta que se elige el nuevo. Las PIEZAS van al inventario. */
  mover() {
    if (this.mueve) return this.armando === 'mina' ? this.colocarMina(true) : this.colocar(true); const o = this.apuntada; if (esParte(o?.tipo) && !MUEVE.includes(o.tipo) && !this.tendido.vagones.some((w) => w.riel === o)) return this.recoger(o); if (!o || !MUEVE.includes(o.tipo)) { this.son.no(); return this.ui.aviso(o ? 'Eso no se mueve: sacalo con clic derecho y ponelo en otro lado, vale lo mismo' : 'Apuntá a la máquina que querés mover', true) }
    if (o.tipo === 'montacargas' && o.est % 2) { this.son.no(); return this.ui.aviso('Esperá a que pare el cajón', true) } this.levantar(o)
  }
  levantar(o) { this.mueve = this.obra.salvo = this.tendido.salvo = o; this.antesParte = this.parte; this.parte = o.tipo; this.rumbo += (o.r ?? 0) - this.rumboDe(); this.trazo = null; this.son.agarrar() }
  dejarMover() { this.mueve = this.obra.salvo = this.tendido.salvo = null; this.parte = this.antesParte; this.son.boton() }
  /** Rehace la pieza en el lugar nuevo, con lo que tenía adentro. No cuesta nada. */
  mudar(q, r, y = 0) {
    const o = this.mueve, O = this.obra, M = this.tendido, era = { q: [o.i, o.k], r: o.r, y: o.y ?? o.alt }; let n
    if (o.tipo === 'vagoneta') { const d = M.dato(o); M.quitar(o); M.ponerVagon(q, o.pagado, { modo: d.modo, sale: d.sale, junta: d.junta, L: d.L }) }
    else if (o.tipo === 'gruamina') { const d = M.dato(o); M.quitar(o); n = M.poner(o.tipo, q.i, q.k, q.y, r, o.pagado, d); this.mallas.actualizar(); this.revisar = 2 }
    else { const d = O.dato(o), va = `${o.tipo},${o.i},${o.k}`; if (o.tipo === 'montacargas') { this.taparCarga(o); d[6].hechos = 0 } else d[6] = { ...d[6], alt: y || undefined }; O.quitar(o); n = O.poner(o.tipo, q[0], q[1], r, o.pagado, d[5], d[6]); n.turno = o.turno; for (const b of this.brazos.lista) for (const c of ['saca', 'deja']) if (b[c] === va) b[c] = `${n.tipo},${n.i},${n.k}` /* los brazos lo siguen */; if (o.tipo === 'montacargas') this.cavarCarga(n) } if (n && o.tipo !== 'montacargas') this.anotar({ mueve: { o: n, ...era } }); this.dejarMover(); this.son.martillo(); this.sucio = true
  }
  intentar(tipo, i, k, r, y = 0) {
    const t = this.sinAbrir(tipo) || this.trabaTope(tipo) || this.obra.traba(tipo, i, k, r, this.estorba(tipo), y) || this.trabaPozo(tipo, i, k, y), p = this.precioParte(tipo); if (t) return t; if (this.e.dinero + 1e-6 < p) return `Te faltan $ ${Math.ceil(p - this.e.dinero - 1e-6)}`
    const llevada = this.gastar(tipo); llevada || (this.e.dinero -= p); if (tipo === 'ventanilla' && !p) this.e.regalo--; const G_ = llevada && this.partes.cargas[piezaDe(tipo)]?.pop(), junto = tipo === 'contgalpon' /* este lleva la cuenta, no cada pedazo */, o = this.obra.poner(tipo, i, k, r, p, G_ && !junto ? sueltas(G_) : [], y || (junto && G_) ? { alt: y || undefined, G: junto ? G_ : undefined } : undefined); if (tipo === 'montacargas') this.cavarCarga(o); this.anotar({ pon: [o], compra: [tipo, llevada ? 0 : 1, p] }); this.sucio = true; this.son.martillo(); this.cobrada(tipo, p); return o
  }
  /** Lleva la cuenta de lo que se va trazando */
  cobrada(tipo, p) { if (VARIOS[tipo]) { const c = this.cuenta ||= { tipo, n: 0, plata: 0 }; c.n++; c.plata += p } }
  /** Clic: coloca una pieza. Con la cinta empieza un tramo, que se construye al soltar. */
  colocar(nuevo) {
    const p = this.apunta(), tipo = this.parte; if (!p) return; const r = this.rumboDe(), O = this.obra; if (nuevo) this.cuenta = null
    if (this.mueve) { if (!nuevo) return; const q = O.lugar(tipo, r, p.x, p.z), no = O.traba(tipo, ...q, r, this.estorba(tipo), p.y) || this.trabaPozo(tipo, ...q, p.y); if (no) { this.son.no(); return this.ui.aviso(no, true) } return this.mudar(q, r, p.y) }
    if (tipo !== 'cinta') { if (!nuevo) return; const [i, k] = O.lugar(tipo, r, p.x, p.z), o = this.intentar(tipo, i, k, r, p.y); if (typeof o === 'string') { this.son.no(); this.ui.aviso(o, true) } return }
    if (!nuevo) return; const { en } = p, i = en?.tipo === tipo ? en.i : Math.floor(p.x * 2), k = en?.tipo === tipo ? en.k : Math.floor(p.z * 2); if (en && en.tipo !== tipo) { this.son.no(); return this.ui.aviso(`Ahí hay ${conNombre(en)}`, true) } const g = new Guion(tipo, 0.5, i, k); g.y = en ? en.alt : p.y; g.en = !!en; this.empezarGuion(g, p.x, p.z)
  }
  /** Clic derecho: saca la pieza apuntada, devuelve lo pagado (las cintas van al inventario) y deja en el piso lo que tenía */
  sacarParte(o = null, piso = !o) {
    if (!o) { const p = this.apunta(); o = p?.en; if (!o && this.mira?.tipo === 'obra') o = this.mira.o } if (!o) return void this.son.no()
    const lleno = esLlena(o.tipo); this.obra.desempacar(o); if (!lleno && this.carbon.sueltos + o.L.length > 480) return void this.ui.aviso('Hay demasiado mineral suelto. Juntá antes lo que quedó tirado.'); this.alBolso(o); this.vaciarBrazo(o)
    const c = this.obra.centro(o), abajo = o.tipo === 'montacargas' && o.est !== ARRIBA; const nota = !this.sinNota && this.fichaDe(o); this.obra.quitar(o); if (nota) this.anotar({ saca: [nota] }); if (o.tipo === 'montacargas') { this.ponerCargas(); this.taparCarga(o); this.mallas.actualizar(); if (piso) this.rehacerGalpon() } if (!lleno) o.L.forEach((u, n) => this.carbon.crear(u.kg, { x: c.x + ((n % 4) - 1.5) * 0.2, y: (abajo ? o.para : o.tipo === 'montacargas' ? o.techo : o.alt) + 0.2 + ((n / 16) | 0) * 0.2, z: c.z + (((n / 4) | 0) % 4 - 1.5) * 0.2 * (o.tipo === 'cinta' || o.tipo === 'ventanilla' ? 0.3 : 1) }, null, null, u.t))
    this.devolver(o); if (o.tipo === 'ventanilla' && !o.pagado) this.e.regalo = (this.e.regalo || 0) + 1; this.trazo = null; this.son.desarma(); this.sucio = true; return o
  }
  // ---------- Armar en la mina ----------
  /** Adónde se apunta: celda, punto y rumbo de la pared, y la pieza que haya */
  apuntaMina() {
    const { o, d } = this.ojo(), M = this.tendido, t = this.terreno.rayo(o, d, 4.6), f = this.f.rayo(o, d, 4.6, G.FIJO), u = f && M.porCol.get(f.col.handle); let foco = null, m = 0.22; const v = new T.Vector3()
    for (const q of M.focos) { v.copy(q.p).sub(o); const a = v.dot(d); if (a < 0 || a > (t ? t.d : 4.6) + 0.3) continue; const L = v.addScaledVector(d, -a).length(); if (L < m) { m = L; foco = q } } if (foco) return { en: foco, ...(t && { t }) }
    if (u && (!t || f.d < t.d + 0.05)) return { en: u, i: u.i ?? u.riel.i, k: u.k ?? u.riel.k, y: u.y ?? u.riel.y }; if (!t) return null; const l = Math.abs(t.n.y) < 0.5 ? 0.3 : 0, x = t.p.x + t.n.x * l, z = t.p.z + t.n.z * l, i = Math.floor(x / TRAMO), k = Math.floor(z / TRAMO); return { t, i, k, y: t.p.y, en: M.en(i, k, t.p.y - 0.1, 0.7) }
  }
  /** Un container se pone del otro lado de donde se apunta, no encima de uno */
  lugarMina(t, a) { let { i, k } = a; if (t === 'contenedor') { const { d } = this.ojo(); if (d.x < 0) i--; if (d.z < 0) k-- } return this.tendido.lugar(t, i, k, a.y, null, this.entorno) }
  get entorno() { return { elev: this.elev, jug: this.jug, gente: this.gente, carros: this.carros, nivel: this.pisoAca() } }
  /** Paga y coloca. q: de `lugar`. Devuelve la pieza o por qué no. */
  intentarMina(tipo, q, r) {
    const p = this.precioParte(tipo), no = this.sinAbrir(tipo) || q.no || this.trabaTope(tipo, q); if (no) return no; if (this.e.dinero + 1e-6 < p) return `Te faltan $ ${Math.ceil(p - this.e.dinero - 1e-6)}`
    const llevada = this.gastar(tipo); llevada || (this.e.dinero -= p); const G_ = llevada && this.partes.cargas[piezaDe(tipo)]?.pop(), mas = !G_ ? {} : esTaladro(tipo) ? { L: sueltas(G_) } : { G: G_ } /* vuelve con lo que tenía */; const o = this.tendido.poner(tipo, q.i, q.k, q.y, r, p, mas); this.mallas.actualizar(); this.carbon.despertar(q.x, q.y, q.z, 1.4); this.revisar = 2; this.anotar({ pon: [o], compra: [tipo, llevada ? 0 : 1, p] }); this.sucio = true; this.son.martillo(); this.cobrada(tipo, p); return o
  }
  colocarMina(nuevo) {
    const a = this.apuntaMina(), t = this.parte, M = this.tendido, r = this.rumboDe(), mal = (x) => { this.trazo = null; this.son.no(); this.ui.aviso(x, true) }; if (nuevo) this.cuenta = null; if (!a) return
    if (this.mueve) { if (!nuevo) return; if (t === 'vagoneta') { const riel = a.en === this.mueve ? null : a.en, no = M.trabaVagon(riel); return no ? mal(no) : this.mudar(riel) } if (a.i === undefined) return; const q = a.en && a.en !== this.mueve ? { no: 'Ya hay algo ahí' } : M.lugar(t, a.i, a.k, a.y, null, this.entorno); return q.no ? mal(q.no) : this.mudar(q, r) }
    if (t === 'foco' && !nuevo) { const u = this.trazo.p; if (!a.t || a.en) return; const L = u.distanceTo(new T.Vector3(a.t.p.x, a.t.p.y, a.t.p.z)); this.falta = FOCOS[M.nivel.luzmina].cada - L; if (this.falta > 0) return }
    if (t === 'foco') { const q = this.lugarFoco(a), p = this.precioParte(t); if (q.no) { if (nuevo || this.e.dinero + 1e-6 < p) mal(q.no); return } this.e.dinero -= p; this.trazo = M.ponerFoco(q.p, q.n, p, q.de); this.anotar({ pon: [this.trazo] }); this.cobrada(t, p); this.falta = FOCOS[M.nivel.luzmina].cada; this.son.prende(); this.sucio = true; return }
    if (t === 'vagoneta') { if (!nuevo) return; const riel = a.en?.tipo === 'riel' ? a.en : null, no = M.trabaVagon(riel), p = this.precioParte(t); if (no) return mal(no); if (this.e.dinero + 1e-6 < p) return mal(`Te faltan $ ${Math.ceil(p - this.e.dinero)}`); this.e.dinero -= p; M.ponerVagon(riel, p); this.anotar({ pon: [M.vagones.at(-1)] }); this.son.tope(M.vagones.at(-1).p, 0.6); this.sucio = true; return }
    if (a.i === undefined || !nuevo) return; if (esTaladro(t) || guarda(t)) { if (a.en) return mal(`Ahí hay ${conNombre(a.en)}`); const l = this.lugarMina(t, a), o = this.intentarMina(t, l, l.r ?? r); if (typeof o === 'string') mal(o); return }
    const en = a.en?.tipo === 'vagoneta' ? a.en.riel : a.en; if (en && en.tipo !== t) return mal(`Ahí hay ${conNombre(en)}`); const g = new Guion(t, TRAMO, en ? en.i : a.i, en ? en.k : a.k); g.en = !!en; g.y = en ? en.y : a.y; this.empezarGuion(g, (a.i + 0.5) * TRAMO, (a.k + 0.5) * TRAMO)
  }

  // ---------- Trazar rieles y cintas ----------
  empezarGuion(g, x, z) { g.forma = this.forma || 0; this.guion = g; const p = this.puntoGuion(g); g.desde(p ? p.x : x, p ? p.z : z); this.tRevisa = -9; this.pasoGuion() }
  /** Cada cuadro, con el clic apretado: por dónde va el tramo y cómo queda. Se vuelve a revisar solo si cambió, o cada tanto por si cambió la mina. */
  pasoGuion() {
    const g = this.guion, p = this.puntoGuion(g); if (p && !g.forma) g.mover(p.x, p.z); g.r = this.rumboDe(); const c = g.clave; if (c === this.claveG && this.reloj - this.tRevisa < 0.25) return; this.claveG = c; this.tRevisa = this.reloj
    const R = this.tramo = this.revisarTramo(g.datos), q = R.L.at(-1); if (q) R.falta = R.L[0].y + g.sube + this.terreno.corre(q.x, q.z, R.L[0]) - q.y; if (q && g.tipo === 'cinta') R.falta = R.L[0].y + g.sube - q.y; if (!g.forma) (g.tipo === 'cinta' ? this.obra : this.tendido).verTramo(g.tipo, R, g.r) // una sola pieza con su forma: sigue la vista previa
  }
  /** t: { tipo, celdas, y, sube0, sube, r }, de `Guion.datos` */
  revisarTramo(t) { const p = this.precio(t.tipo), d = this.e.dinero + this.partes[piezaDe(t.tipo)] * p /* las que se llevan valen como plata */; return t.tipo === 'cinta' ? revisarGalpon(this.obra, t, this.estorba('cinta', true), p, d, SUBE_G, pisoG) : revisarMina(this.tendido, t, this.entorno, p, d) }
  /** Adónde se apunta mientras se traza. Una vía en alto se sigue sobre su altura, con su rampa, y no sobre el piso que tenga abajo: así subirla no corre la punta. */
  puntoGuion(g) {
    if (g.tipo === 'cinta' && !g.sube && !g.sube0 && Math.abs(g.y - pisoG(this.jug.pies.y)) < 0.05) return this.apunta(); const { o, d } = this.ojo(), t = this.terreno.rayo(o, d, 6.5), pared = t && { x: t.p.x + t.n.x * 0.3 * (Math.abs(t.n.y) < 0.5), z: t.p.z + t.n.z * 0.3 * (Math.abs(t.n.y) < 0.5) }; if (g.tipo === 'cintamina') return pared; const cin = g.tipo === 'cinta', TR = cin ? 0.5 : TRAMO, SU = cin ? SUBE_G : SUBE, corre = (x, z, y0) => (cin ? 0 : this.terreno.corre(x, z, y0))
    const L = this.tramo?.L, A = g.anclas.at(-1), a = (g.anclas.length > 1 && L?.[A.n]) || { x: (A.i + 0.5) * TR, z: (A.k + 0.5) * TR, y: g.y + g.sube0 }, y0 = L?.[0] || a, alto = (s) => { const x = o.x + d.x * s, z = o.z + d.z * s, m = (Math.abs(x - a.x) + Math.abs(z - a.z)) / TR * SU; return o.y + d.y * s - a.y - lim(y0.y + g.sube + corre(x, z, y0) - a.y, -m, m) }
    let s = 0.3, h = alto(s); while (s < 6.5) { const h1 = alto(s + 0.15); if (h * h1 <= 0) { s += 0.15 * (h / (h - h1 || 1)); return t && t.d < s - 0.4 ? pared : { x: o.x + d.x * s, z: o.z + d.z * s } } h = h1; s += 0.15 } return cin || g.sube || g.sube0 || g.en ? null : pared
  }
  /** La rueda con el clic apretado: en la primera celda, a qué altura arranca la vía; ya trazando, cuánto sube o baja hasta la punta */
  subirVia(dy) {
    const g = this.guion, cin = g.tipo === 'cinta'; if (g.tipo === 'cintamina') return; this.giroR = (this.giroR || 0) * dy < 0 ? dy : (this.giroR || 0) + dy; if (Math.abs(this.giroR) < 40) return; const k = g.celdas.length === 1 && !g.en ? 'sube0' : 'sube', s = -Math.sign(this.giroR), y0 = g.y + (k === 'sube' ? g.sube0 : 0); let n = Math.round((g[k] + s * 0.2) * 10) / 10; this.giroR = 0
    if (cin) { n = (Math.round(g[k] / 0.25) + s) * 0.25; for (const p of [0, ALTO_PISO]) if (Math.abs(y0 + n - p) < 0.13) n = p - y0; n = Math.round(n * 100) / 100; if (y0 + n < 0 || y0 + n > (this.e.altillo ? ALTO_PISO : 0) + TECHO) { this.son.no(); return void (y0 + n > 0 && this.ui.aviso(this.e.altillo ? 'Más arriba está el techo' : 'Más arriba está el techo: hace falta el segundo piso', true)) } }
    if (Math.abs(n) > 6 || (k === 'sube0' && n < 0)) return this.son.no(); g[k] = n; this.son.boton()
  }
  /** Construye de una vez lo que sea válido de un tramo. En una sala, el invitado lo pide y corre en la compu del anfitrión, que lo revisa de nuevo. */
  construir(t) {
    const R = this.revisarTramo(t), L = R.L, p = this.precio(t.tipo), mina = t.tipo !== 'cinta', b = L.length === 1 && R.falla < 0 && ramalDe(t.forma); if (R.n || L.length > 1 || b) {
      const S_ = mina ? this.tendido : this.obra, eran = L.filter((q) => q.en && t.tipo !== 'riel').map(({ en: o }) => [o, o.r, o.bif, o.filtro, o.por]), u = R.n || L.length > 1 ? (mina ? this.tendido : this.obra).ponerTramo(t.tipo, L, t.r, p) : L[0].en; if (b) { this.ramal(u, b); if (!this.sugerido.ramal) { this.sugerido.ramal = true; this.ui.aviso(`${nombreTecla(this.op, 'KeyX')}, mirándola, cambia el camino principal. Con clic derecho elegís todo`) } } if (t.calco && R.n === 1 && !b) this.calcar(u, t.calco); else if (b && t.calco) this.calcar(u, t.calco); const dobla = L.length > 1 && R.falla < 0 && t.tipo !== 'riel' && this.doblarSola(u, L); const usa = this.gastar(t.tipo, R.n); this.anotar({ pon: L.filter((q) => !q.ya && !q.en).map((q) => S_.en(q.i, q.k, q.y)).filter(Boolean), compra: [t.tipo, R.n - usa, p], eran }); if (dobla) R.llega = `La última dobló sola ${dobla.tipo in MINA ? '' : ''}hacia ${nombreEn(dobla)}`; this.e.dinero -= R.paga - usa * p; if (mina) { this.mallas.actualizar(); for (const q of L) if (!q.ya) this.carbon.despertar(q.x, q.y, q.z, 1.4); this.revisar = 2 } this.sucio = true; this.son.martillo(); this.subirAlTramo(t.tipo, L)
      if (R.llega && mina && !dobla && !(t.tipo === 'riel' ? u.baja || u.dep || u.suelta.length || u.dan.length : u.va || u.baja)) { this.son.no(); return this.ui.aviso('Esa cinta vuelve a esta misma vía: ahí no descarga la vagoneta', true) }
    }
    if (R.falla >= 0) { this.son.no(); return this.ui.aviso(R.n || L.length > 1 ? `Quedó armado hasta donde se podía. ${R.no}` : R.no, true) } if (R.llega) { this.son.hallazgo(); this.ui.aviso(R.llega, true) }
  }
  /** Si la punta de un tramo quedó en el aire y tiene una sola máquina (o contenedor) pegada al costado, dobla hacia ella */
  doblarSola(u, L) {
    if (L.at(-1).ya || !u || u.va || u.baja || u.bif || u.atras) return null; const mina = u.tipo === 'cintamina', S = this.sis(u), V_ = [1, 3].map((l) => (u.r + l) % 4).map((d) => [d, mina ? S.vecino(u, d, 0.6) : S.alLado(u, d)]).filter(([, n]) => n && (mina ? !!n.G : n.tipo !== 'cinta' && n.tipo !== 'montacargas')); if (V_.length !== 1) return null
    const r = u.r, [d, n] = V_[0]; S.girar(u, d); if (u.va === n) return n; S.girar(u, r); return null
  }
  /** A quien quedó parado donde ahora hay una cinta o una vía en alto, lo sube arriba */
  subirAlTramo(tipo, L) { if (this.viaja) return; const p = this.jug.pies, via = tipo === 'riel', m = (tipo === 'cinta' ? 0.25 : TRAMO / 2) + 0.26, h = via ? 0.1 : 0.34; let y = -99; for (const q of L) if (!q.ya && (!via || q.alto > 0.15) && Math.abs(q.x - p.x) < m && Math.abs(q.z - p.z) < m && p.y < q.y + h && p.y > q.y - (via ? 1.75 : 0.5)) y = Math.max(y, q.y + h); if (y > -99) this.jug.mover({ x: p.x, y: y + ALTO / 2 + 0.02, z: p.z }) }
  /** Dónde quedaría un foco y de dónde sale su cable */
  lugarFoco(a) {
    const t = a.t; if (!t || a.en?.tipo === 'foco') return { no: a.en ? 'Ya hay un foco ahí' : 'Los focos van en la tierra: paredes, techo o piso' }; const p = new T.Vector3(t.p.x, t.p.y, t.p.z), n = t.n, o = new T.Vector3(n.x, n.y, n.z).multiplyScalar(0.22).add(p), precio = this.precioParte('foco'), de = p.y < -1 && this.tendido.enganche(p, o), c = p.y < -1 && !de ? this.tendido.corte(p, o) : null, cual = c?.q.caja ? 'la caja del elevador' : 'el foco más cercano'
    return { p, n, de, c, no: p.y > -1 ? 'Esto se arma adentro de la mina' : !de ? (!c ? 'No hay de dónde sacar corriente' : c.lejos ? `El cable llega a ${CABLE} m y ${cual} está a ${m1(c.L)} m` : `Hay tierra entre este lugar y ${cual}: el cable va derecho`) : this.e.dinero + 1e-6 < precio ? `Te faltan $ ${Math.ceil(precio - this.e.dinero)}` : '' }
  }
  /** Saca algo de la mina: devuelve lo pagado (las PIEZAS van al inventario) y deja lo que llevaba en el piso. fuerza: sí o sí; el mineral que no entre se paga. */
  sacarMina(o = this.apuntaMina()?.en, fuerza = false) {
    const M = this.tendido; if (!o) return void this.son.no(); if (o.tipo === 'riel') { const w = M.vagones.find((q) => q.riel === o || (!o.con.size && q.riel === o)); if (w) o = w } const lleno = esLlena(o.tipo) /* se lleva lo que tiene */; if (!fuerza && !lleno && this.carbon.sueltos + o.L.length > 480) return void this.ui.aviso('Hay demasiado mineral suelto. Juntá antes lo que quedó tirado.')
    if (!fuerza) this.alBolso(o); this.vaciarBrazo(o)
    if (o.tipo === 'vagoneta') { const w = M.vagones.reduce((a, b) => (b.pagado > a.pagado ? b : a), o); [o.pagado, w.pagado] = [w.pagado, o.pagado] } // los precios suben con cada una: sacando cualquiera vuelve el más caro
    const c = o.p || new T.Vector3(o.x, o.y, o.z), nota = !fuerza && !this.sinNota && this.fichaDe(o); M.quitar(o); if (nota) this.anotar({ saca: [nota] }); this.mallas.actualizar(); this.revisar = 2; if (!lleno) o.L.forEach((u, n) => { if (this.carbon.sueltos > 494) this.e.dinero += Math.round(valorDe(u, this.e)); else this.carbon.crear(u.kg, { x: c.x + ((n % 3) - 1) * 0.16, y: c.y + 0.25 + ((n / 9) | 0) * 0.18, z: c.z + (((n / 3) | 0) % 3 - 1) * 0.16 }, null, null, u.t) }); this.devolver(o); this.trazo = null; this.son.desarma(); this.sucio = true; return o
  }
  /** Clic derecho apretado: sigue sacando lo que sea igual a lo primero */
  seguirSacando(q) { if (q?.tipo !== this.borra || this.tendido.vagones.some((w) => w.riel === q)) return; const o = this.armando === 'mina' ? this.sacarMina(q) : this.sacarParte(q); if (o && this.cuenta) { this.cuenta.n++; this.cuenta.plata += this.vuelve(o) } }
  /** Al abrir un pozo o agrandar la plataforma, lo que quedó en el medio vuelve al inventario, o se devuelve su plata */
  limpiarMina() { const M = this.tendido; if (!M) return; M.unir(null, []); const L = M.chocan(this.elev.P); for (const o of L) this.sacarMina(o, true); if (L.length) this.ui?.aviso('Lo que estaba en el lugar del elevador se desarmó: lo tenés en el inventario') }
  pasoArmarMina() {
    if (!this.enMina) return this.armar(false); if (this.trazo) this.colocarMina(false); const M = this.tendido, L = this.abiertas; this.pasoSacar(); if (this.mueve) { if (!M.lista.includes(this.mueve) && !M.vagones.includes(this.mueve)) this.dejarMover() } else { if (!L.length) return this.armar(false); if (!L.includes(this.parte)) this.parte = L[0] }
    if (this.parte !== 'foco') M.senalar(null); if (this.guion) { this.apuntada = null; this.puede = ''; if (!this.guion.forma) M.previa(null); return this.pasoGuion() }
    const a = this.apuntaMina(), t = this.parte, r = this.rumboDe(); this.puede = ''; this.apuntada = a?.en || null; if (this.borra) this.seguirSacando(a?.en); if (this.mueve && this.apuntada === this.mueve) this.apuntada = null; if (!a || this.borra || (this.trazo && t !== 'foco')) return M.previa(null); const plata = !!this.mueve || this.e.dinero + 1e-6 >= this.precioParte(t)
    if (t === 'foco') { if (a.en) return M.previa(null); const q = this.lugarFoco(a); this.corteF = q.c; M.senalar(this.jug.pies.y + 1.5, this.cam, q.de); this.puede = this.trazo && this.falta > 0.05 ? '' : q.no; return M.previa(q.p ? t : null, q.p, 0, !q.no && !(this.trazo && this.falta > 0.05), q.n, q.de, q.c) }
    if (t === 'vagoneta') { if (a.en && a.en.tipo !== 'riel') return M.previa(null); if (a.i === undefined) return M.previa(null); const no = M.trabaVagon(a.en); this.puede = no || this.faltaPlata(t); this.apuntada = no ? a.en : null; this.dondeC = a.en ? M.circuito(a.en) : null; const p = a.en || { x: (a.i + 0.5) * TRAMO, y: a.y, z: (a.k + 0.5) * TRAMO }; return M.previa(t, p, a.en ? M.lados(a.en)[1] : r, !this.puede && plata) }
    if (a.en || a.i === undefined) { const b = t === 'cintamina' && a.en?.tipo === t && ramalDe(this.forma); if (b) return M.previa(t, a.en, a.en.r, true, null, null, null, b); M.previa(null); if (a.en?.tipo === 'cintamina') M.rumbo(a.en, a.en.r); return } const q = this.lugarMina(t, a); if (t === 'gruamina' && !q.no) this.fantasmaB = { ...q, tipo: t, r }; this.puede = q.no || this.trabaTope(t, q) || this.faltaPlata(t); M.previa(t, q, q.r ?? r, !this.puede && plata, null, null, null, t === 'cintamina' ? ramalDe(this.forma) : null); this.menaT = q.mena || null; if (t === 'riel') this.dondeV = q.alto > 0.08 ? `A ${m1(q.alto)} m del piso, con andamio` : ''; if (t === 'taladro' || q.mena) { const r_ = q.r ?? r; if (!q.mena) this.largoT = M.alcance(q.x, q.y, q.z, r); const A_ = M.alcanza({ i: q.i, k: q.k, y: q.y, r: r_ }), s = A_.map((u) => u[0].tipo), D_ = [[0, -1], [1, 0], [0, 1], [-1, 0]]; this.dondeT = s.includes('riel') ? 'Va a cargar las vagonetas de esa vía' : s.includes('contenedor') ? 'Va a cargar en ese container' : s.includes('almacenmina') ? 'Va a cargar en ese almacén' : s.length ? 'Va a cargar en esa cinta' : ''; this.salT = A_.length ? A_.map(([n]) => [n.x, n.y + 0.5, n.z, Math.abs(n.x - q.x) > Math.abs(n.z - q.z) ? (n.x > q.x ? 1 : 3) : n.z > q.z ? 2 : 0, '#8fd07a', 1]) : [1, 2, 3].map((l) => (r_ + l) % 4).map((d) => [q.x + D_[d][0] * TRAMO, q.y + 0.35, q.z + D_[d][1] * TRAMO, d, '#e0604a', 0.8]) }
  }
  pasoArmar() {
    this.fantasmaB = this.salT = this.corteF = null; if (!this.armando) return; if (this.zona_) { this.pasoZona(); if (this.zona_) { this.apuntada = null; this.puede = ''; return this.obra.previa(null) } } if (this.armando === 'mina') return this.pasoArmarMina(); if (!enGalpon(this.jug.pose.p)) return this.armar(false); this.pasoSacar(); if (this.guion) { this.apuntada = null; this.puede = ''; if (!this.guion.forma) this.obra.previa(null); return this.pasoGuion() }
    if (this.mueve && !this.obra.lista.includes(this.mueve)) this.dejarMover(); if (!this.mueve && this.sinAbrir(this.parte)) { const L = this.abiertas; if (!L.length) return this.armar(false); this.parte = L[0] } const p = this.apunta(), t = this.parte; this.puede = ''; if (!p) return this.obra.previa(null); const r = this.rumboDe(), [i, k] = this.obra.lugar(t, r, p.x, p.z), e0 = p.en, en = e0 === this.mueve ? null : e0
    this.apuntada = en; if (this.borra) this.seguirSacando(en); if (this.borra) return this.obra.previa(null); this.puede = en ? '' : (!this.mueve && this.sinAbrir(t)) || this.trabaTope(t) || this.obra.traba(t, i, k, r, this.estorba(t), p.y) || this.trabaPozo(t, i, k, p.y) || this.faltaPlata(t); const b = t === 'cinta' && ramalDe(this.forma); if (t === 'grua' && !en) this.fantasmaB = { tipo: t, i, k, r, alt: p.y }; if (b && en?.tipo === t) return this.obra.previa(t, en.i, en.k, en.r, true, en.alt, b); this.obra.previa(en && t === 'cinta' ? null : t, i, k, r, !this.puede && !en && (!!this.mueve || this.e.dinero + 1e-6 >= this.precioParte(t)), p.y, b)
  }

  abrirBanco(cual = 'banco') { const tablet = cual === 'manual' && this.e.tablet > 0 && this.ui.hoja === 'banco'; if (tablet) cual = 'banco'; this.son.panel(true); this.enBanco = true; this.tecla.clear(); this.apreta = this.apreta2 = false; this.ui[cual](tablet); this.ui.pantalla(cual); document.exitPointerLock?.() }
  cerrarBanco() { if (!this.enBanco) return; if (this.ui.actual === 'filtro') this.usado(this.filtra); this.tCierre = performance.now(); this.son.panel(false); this.enBanco = false; this.ui.pantalla(null); this.capturar() }
  /** Guarda los últimos filtros que se eligieron, para repetirlos */
  usado(o) { if (!o?.filtro) return; const k = JSON.stringify(o.filtro); this.usados = [o.filtro, ...this.usados.filter((q) => JSON.stringify(q) !== k)].slice(0, 4) }
  /** Cuántos hay de una pieza y cuántos entran, donde tiene tope. null: no tiene */
  topeDe_(t) {
    const T_ = this.terreno, y = this.jug.pies.y, piso = () => { const p = this.jug.pies, n = T_.cual(p.x, p.z, p.y); return this.tendido.lista.filter((q) => q.tipo === t && T_.cual(q.x, q.z, q.y) === n).length }, casa = () => this.obra.lista.filter((q) => q.tipo === t && q.alt === pisoG(y)).length
    return t === 'taladro' ? [this.tantos(t), TALADROS_MAX] : t === 'automatico' ? [this.tantos(t), MENAS_MAX] : t === 'vagoneta' ? [this.tendido.vagones.length, this.tendido.E.vagones] : t === 'contenedor' || t === 'almacenmina' ? [piso(), CONTENEDORES_MAX] : t === 'gruamina' ? [piso(), BRAZO.max] : t === 'cintamina' ? [piso(), CINTAS_MAX] : t === 'grua' ? [casa(), BRAZO.max] : t === 'montacargas' ? [this.obra.cargas.length, this.e.montacargas] : t === 'empaquetadora' ? [this.tantas(t), empaquetadorasDe(this.e)] : t === 'entrega' ? [this.tantas(t), ENTREGAS_MAX] : null
  }
  topes(L) { if (!(Math.abs(this.reloj - this.tTopes) < 0.5) || this.topesL?.k !== L.join()) { this.tTopes = this.reloj; this.topesL = { k: L.join(), d: L.map((t) => this.topeDe_(t)) } } return this.topesL.d }
  pagar(n) { if (this.e.dinero + 1e-6 < n) { this.son.no(); return false } this.e.dinero -= n; this.son.compra(); this.sucio = true; return true }
  /** Por qué no se puede comprar el próximo nivel, aparte de la plata */
  traba(k) { if (!abierto(this.e, k)) { const { de, req = 1 } = RED[k]; return `Se abre con ${RED[de].nombre}${req > 1 || RED[de].pronto ? ` en nivel ${req}` : ''}` } for (const [t, n] of Object.entries(RED[k].pide || {})) { const v = this.cu?.vend?.[t] || 0; if (v < n && nivelDe(this.e, k) < 1) return `Hay un pedido: vendé ${n.toLocaleString('es-AR')} de ${MINERALES[t].nombre}. Llevás ${v.toLocaleString('es-AR')}` } if (k === 'pozo' && this.terreno) { const n = this.e.pozo, v = this.terreno.vez, q = this.abre ||= {}; if (q.n !== n || q.v !== v) Object.assign(q, { n, v, k: this.terreno.cavado(n) }); if (q.k < ABIERTO) return `Cavá el ${Math.round(ABIERTO * 100)} % del piso ${n + 1} para abrir el que sigue: vas ${m1(q.k * 100)} %` } if (k === 'altillo' && this.obra) { const [x0, x1, z0, z1] = LUGAR_ESCALERA; if (this.obra.lista.some((o) => o.i * 0.5 < x1 - 0.01 && (o.i + o.w) * 0.5 > x0 + 0.01 && o.k * 0.5 < z1 - 0.01 && (o.k + o.h) * 0.5 > z0 + 0.01)) return 'Sacá lo que hay contra la pared del fondo, al lado de la mesa: ahí va la escalera'; if (this.carros.some((c) => c.pose.p.y > -0.3 && c.distancia(lim(c.pose.p.x, x0, x1), 0.3, lim(c.pose.p.z, z0, z1)) < 0.1)) return 'Corré el carro de la pared del fondo: ahí va la escalera' } if (k === 'otrocarro' && !this.juntos) return 'Es para jugar con otros: se compra en una sala'; return k === 'carro' && this.carros?.some((c) => !this.carroEnGalpon(c)) ? (this.carros.length > 1 ? 'Traé todos los carros al galpón para cambiarlos' : 'Traé el carro al galpón para cambiarlo') : '' }
  comprar(k) {
    const p = precioDe(this.e, k); if (RED[k].pronto || p === null || this.traba(k) || !this.pagar(p)) return false; this.sugerido.compra = true; this.nivel(k, nivelDe(this.e, k) + 1); this.alComprar(k); this.guardar(); return true
  }
  /** Lo que se le dice a quien compró */
  alComprar(k) {
    const lugar = this.inv.barra.indexOf(k); if (lugar >= 0) this.elegir(lugar); if (k === 'pico' && this.e.pico === 1) this.ui.aviso(`Abajo todo es piedra: se saca con el pico (${lugar + 1}). Con ${nombreTecla(this.op, 'KeyI')} abrís el inventario y elegís qué va en cada número.`)
    if (k === 'antorchas') this.ui.aviso(this.sacadas > 0 ? `Con ${nombreTecla(this.op, 'KeyF')} la clavás donde mires` : `Quedó clavada en una pared del galpón. Sacala con ${nombreTecla(this.op, 'KeyE')} y clavala donde quieras con ${nombreTecla(this.op, 'KeyF')}`)
    if (nivelDe(this.e, k) === 1 && ['rieles', 'cintamina', 'taladro', 'luzmina', 'contenedor'].includes(k)) this.ui.aviso(`Adentro de la mina, con ${nombreTecla(this.op, 'KeyB')} lo armás donde mires`); if (k === 'vagonetas' && this.e.vagonetas === 1) this.ui.aviso('Poné la vagoneta sobre una vía que termine al lado de un elevador de carga: descarga sola')
    if (k === 'pison' && this.e.pison === 1) this.ui.aviso(`Pisón: ${nombreTecla(this.op, 'Mouse0')} tapa los pozos hasta el nivel del piso. ${nombreTecla(this.op, 'Mouse2')}, para paredes o alisar.`)
  }
  /** Pone un nodo en el nivel n (como se ve en la red) */
  nivel(k, n) {
    n = lim(n, RED[k].piso || 0, topeDe(k)); const antes = nivelDe(this.e, k); if (n === antes) return
    if (k === 'carro') this.cambiarCarro(n); else this.e[k] = n - (RED[k].piso || 0); if (k === 'otrocarro') this.contarCarros()
    if (this.manos.tipo === k && this.tiene(k)) this.manos.poner(k, herramienta(this.e, k)); this.efectos(); if (k === 'antorchas' && n > antes && !this.juntos?.invitado) this.colgar(n - antes); this.sucio = true
  }
  /** Si cambió el galpón o el elevador, los vuelve a construir */
  rehacerGalpon() {
    if (this.obra) while (this.obra.cargas.length > this.e.montacargas) this.sacarParte(this.obra.cargas.at(-1)) // solo desde el menú de desarrollador
    const g = this.galpon, e = this.e, E = this.elev, cava = E.plat !== e.plataforma || E.pozo !== e.pozo; if (cava) { this.terreno.abrirPozo(e.plataforma, e.pozo, true); this.mallas?.actualizar(); this.revisar = 2 } const otro = E.armar(e.plataforma, e.motor, e.pozo); if (cava) this.alBorde(); if (otro && this.tendido) { this.limpiarMina(); this.tendido.fuentes(E.L, E.P) } if (cava && this.obra) { this.obra.mejorar(e); this.alargarCargas() }
    if (g.nivel === e.galpon && g.plat === e.plataforma && g.suelo === e.suelo && g.luces === e.luces && g.of === e.oficina && g.alt === (e.altillo || 0) && g.huecos === this.huecos().join()) { if (otro) this.vest?.elevador(E.vista()); return this.verLosa() } const antes = g.medidas; g.quitar(); this.escena.remove(g.malla)
    const n = this.hacerGalpon(); this.escena.add(n.malla); if (this.vest) { this.vest.galpon.geometry = n.malla.geometry; this.vest.elevador(E.vista()) } this.correrAntorcha(antes); this.obra?.unir(); this.verLosa()
    // Solo pasa al achicarlo desde el menú de desarrollador
    for (const o of [...this.obra.lista]) { const q = limites(); if (o.i * 0.5 < q.x0 - 0.01 || (o.k + o.h) * 0.5 > q.z1 + 0.01 || (!q.alt && o.alt > TECHO)) this.sacarParte(o); else if (!q.alt && o.sube) this.obra.alPiso(o, 0) } if (!e.altillo && this.jug.pies.y > 1.8 && this.jug.pies.y < 9) { const [x, z] = this.sitio(1.6, 2, 0.3, 0.3); this.jug.mover({ x, y: 0.85, z }) }
    const m = n.medidas, bien = (p) => ({ x: lim(p.x, m.x0 + 0.7, 9), y: p.y, z: lim(p.z, -30, m.z1 - 0.7) }), afuera = (p) => p.y > -0.3 && (p.x < m.x0 + 0.3 || p.z > m.z1 - 0.3)
    if (!e.oficina && this.jug.pose.p.y > 0 && this.jug.pose.p.x > m.x1) this.jug.mover({ x: 1.6, y: 0.85, z: 2 }); if (afuera(this.jug.pose.p)) this.jug.mover(bien(this.jug.pose.p)); for (const c of this.carros) if (afuera(c.pose.p)) c.cuerpo.setTranslation(bien(c.pose.p), true); for (const b of this.bultos?.lista || []) if (afuera(b.pose.p)) b.cuerpo.setTranslation(bien(b.pose.p), true); for (const p of this.carbon.lista) if (p.cuerpo && afuera(p.pose.p)) p.cuerpo.setTranslation(bien(p.pose.p), true)
  }
  /** Al agrandar la plataforma, nada queda en el borde del pozo */
  alBorde() { const E = this.elev; for (const c of this.carros) { if (c.pose.p.y > -0.3 && E.carroEn(c) === 'medio') { const [x, z] = this.sitio(c.pose.p.x, c.pose.p.z, 0.75, 0.75); c.cuerpo.setTranslation({ x, y: 0.1, z }, true) } if (c.pose.p.y < -0.3) c.cuerpo.wakeUp() } for (const b of this.bultos?.lista || []) b.cuerpo.wakeUp(); for (const p of this.carbon.lista) p.cuerpo?.wakeUp() }
  /** La antorcha clavada en una pared que se corrió va con ella. a: medidas de antes */
  correrAntorcha(a) {
    const m = this.galpon.medidas, corre = (p) => { let va = false; if (p.y > -0.2) for (const [e, k] of [['x', 'x0'], ['x', 'x1'], ['z', 'z0'], ['z', 'z1']]) if (m[k] !== a[k] && Math.abs(p[e] - a[k]) < 0.22) { p[e] += m[k] - a[k]; va = true } return va }
    if (!this.ant.lleva && !this.ant.vendida && corre(this.ant.pos)) this.ant.clavar(this.ant.pos.clone(), { x: this.antN[0], y: this.antN[1], z: this.antN[2] })
    if (!this.juntos?.invitado) for (const q of [...this.pared.lista]) { const p = q.p.clone(); if (corre(p)) this.pared.correr(q, p) }
  }
  /** Lleva las mejoras a lo que las usa */
  efectos() {
    this.rehacerGalpon()
    const e = this.e, m = this.manos; this.ant.potencia(alumbra(e)); this.ant.vendida = !!e.sinAntorcha; this.ajustarCarro(); this.obra?.mejorar(e); this.elev.D = elevDe(e); this.tendido?.mejorar(e); this.brazos?.mejorar(e); this.pared.cupo(e.antorchas); this.cielo.intensity = 0.62 * vision(e); this.ojos.intensity = 0.32 * vision(e)
    const c = CASCOS[e.casco], u = this.casco, g = this.galpon.medidas; this.luzCasco(); if (c.luz) { u.distance = c.largo; u.angle = c.abre; u.color.set(c.color) } this.lampara.position.set(Math.max(-3, (g.x0 + g.x1) / 2), 2.05, (g.z0 + g.z1) / 2); this.lampara.distance = 12 + e.galpon * 2.5; this.lampara.color.set(e.luces > 2 ? '#fff0d8' : '#ffc78c')
    this.inv.ordenar((t) => this.tiene(t)); const t = this.inv.tipo; if (m.tipo !== t) { if (!m.ocupada || !this.tiene(m.tipo)) m.poner(t, t && herramienta(e, t)) } else if (t) m.d = herramienta(e, t)
  }
  /** Cambia el carro por el del nivel n (0: ninguno). La carga pasa al nuevo; si no hay, queda en el piso. */
  cambiarCarro(n) {
    const C = this.carros; if (!n) { for (const c of C) { for (const u of [...c.carga]) this.carbon.sacarDelCarro(u); c.soltar(); c.quitar() } C.length = 0; this.e.carro = 0; return }
    if (!C.length) { for (const u of this.carbon.lista) if (u.cuerpo && Math.hypot(u.pose.p.x - LUGAR_CARRO[0], u.pose.p.z - LUGAR_CARRO[2]) < 1 && u.pose.p.y > -0.2) u.cuerpo.setTranslation({ x: u.pose.p.x, y: 1, z: u.pose.p.z }, true); this.ponerCarro(n - 1); return this.contarCarros() }
    for (let i = 0; i < C.length; i++) { const c = C[i], L = [...c.carga], p = c.pose.p.clone(), q = c.pose.q.clone(); c.soltar(); for (const u of L) this.carbon.porCol.delete(u.col.handle); c.quitar(); p.y += 0.06; const nuevo = this.ponerCarro(n - 1, p, q, i); for (const u of L) this.carbon.meter(u, nuevo) }
  }

  /** Menú de desarrollador: pedazos de un mineral delante del jugador */
  soltarMineral(t, kg) { const { d } = this.ojo(), p = this.jug.pose.p, l = Math.hypot(d.x, d.z) || 1; for (; kg > 0.05; kg -= 2.5) this.carbon.crear(Math.min(2.5, kg), { x: p.x + (d.x / l) * 0.5 + (Math.random() - 0.5) * 0.3, y: p.y + 0.3 + kg * 0.03, z: p.z + (d.z / l) * 0.5 + (Math.random() - 0.5) * 0.3 }, null, null, t) }

  // ---------- Tiempo ----------
  paso() {
    this.mallas.cercar(); const T_ = this.tecla, a = this.activo(), e = this.ent; e.x = a ? T_.has('KeyD') - T_.has('KeyA') : 0; e.z = a ? T_.has('KeyS') - T_.has('KeyW') : 0; e.correr = (this.op.correToque ? this.sigueCorriendo(e) : T_.has('ShiftLeft')) !== this.op.correr && !this.agotado; e.corrida = corrida(this.e); e.saltar = a && T_.has('Space'); if (e.saltar) this.gacho = false; e.agachar = this.op.agacha ? !!this.gacho : a ? T_.has('KeyC') : this.jug.agachado
    const casa = this.enCasa ? this.e.suelo : 0; this.jug.andar = andar(this.e) * (1 + 0.015 * casa); for (const c of this.carros) c.suelo = this.carroEnGalpon(c) ? FRENO_SUELO[this.e.suelo] : this.carroEnRiel(c) ? 0.35 : 1
    const C = this.carros, E = this.elev, B = this.bultos; if (C.length > 1) { if (!C.includes(this.cElev)) this.cElev = C[0]; E.otros = C.filter((c) => c !== this.cElev) } else { this.cElev = C[0] || null; E.otros = null }
    E.paso(this.jug, this.cElev, B.lista.length ? { lista: [...this.carbon.lista, ...B.lista] } : this.carbon); if (!this.viaja) this.jug.paso(e, this.carro); this.respirar(this.viaja ? { x: 0, z: 0 } : e); for (const c of C) c.paso(this.jug)
    if (this.enMano) this.llevarPiezas(); this.juntos?.paso(); const llevan = this.juntos ? this.juntos.llevados : this.llevo
    this.verLosa(); this.obra.paso((u, o) => this.vendido(u, o)); this.obra.recoger(this.carbon, llevan); this.tendido.paso(this.jug, C); this.brazos.paso(!!this.juntos?.invitado); if (this.viaja) this.llevar(); this.tendido.recoger(this.carbon, llevan)
    this.mallas.avanzar(); this.mapa?.contar(8)
    this.f.mundo.step(); this.jug.tras(); E.tras(this.cElev)
    const volcados = C.filter((c) => c.tras(this.terreno, this.jug)); this.carbon.tras(C, llevan); for (const c of volcados) for (const q of [...c.carga]) this.carbon.sacarDelCarro(q); if (B.lista.length) B.tras((p) => this.carbon.desenterrar(p)); if (!this.juntos?.invitado) this.recolectar(llevan)
    if (this.revisar && !--this.revisar) { this.tendido.reapoyar(); this.cuidarAntorcha() }
  }
  /** Los pedazos que se llevan en las manos van adelante de los ojos */
  llevarPiezas() {
    const { o, d } = this.ojo(), c = this.cam.matrixWorld.elements; this.llevo = this.llevo.filter((p) => !p.fuera && p.cuerpo)
    for (const [i, p] of this.llevo.entries()) { const [u, v, w] = PUÑADO[i], t = p.cuerpo.translation(), x = o.x + d.x * (0.85 + w) + c[0] * u + c[4] * v - t.x, y = o.y + d.y * (0.85 + w) - 0.12 + c[1] * u + c[5] * v - t.y, z = o.z + d.z * (0.85 + w) + c[2] * u + c[6] * v - t.z, L = Math.hypot(x, y, z); if (L > 1.9) { this.tirar(0); break } const k = Math.min(14, 9 / Math.max(L, 0.01)); p.cuerpo.setLinvel({ x: x * k, y: y * k + (this.jug.sube || 0), z: z * k }, true); this.girarCon(p) }
  }
  /** Lo que se lleva gira con uno, como lo tenía al agarrarlo: así las manos no patinan sobre la piedra */
  girarCon(p) {
    const Q = this.qGira ||= new T.Quaternion(), Y = this.qYaw ||= new T.Quaternion(), r = p.cuerpo.rotation(), g = this.jug.giro; Y.set(0, Math.sin(g / 2), 0, Math.cos(g / 2)); if (p.toma?.quien !== this.jug || this.reloj - p.toma.t > 0.3) p.toma = { quien: this.jug, q: Y.clone().invert().multiply(Q.set(r.x, r.y, r.z, r.w)) }; p.toma.t = this.reloj
    Q.set(-r.x, -r.y, -r.z, r.w).premultiply(Y.multiply(p.toma.q)); if (Q.w < 0) Q.set(-Q.x, -Q.y, -Q.z, -Q.w); const k = 2 * 14; p.cuerpo.setAngvel({ x: Q.x * k, y: Q.y * k, z: Q.z * k }, true)
  }
  /** Lo que sostienen las manos, para que se cierren sobre su forma: las piedras, vistas desde la cámara y contando desde la primera, y cuáles son */
  queLleva(a, muestra) {
    if (muestra) { const g = this.manos.gema; return [{ geo: g.geometry, p: CERO, q: g.quaternion, s: g.scale.x }] } const M = this.cam.matrixWorldInverse, P = this.vPza ||= new T.Vector3(), Q = this.qPza ||= new T.Quaternion(), C = (this.qCam ||= new T.Quaternion()).copy(this.cam.quaternion).invert()
    return this.llevo.map((p) => { p.pose.en(a, P, Q); return { geo: this.carbon.mallas[p.tipo][p.forma].geometry, p: P.clone().applyMatrix4(M).sub(this.vLocal), q: Q.clone().premultiply(C), s: p.esc } })
  }
  /** Correr gasta el aire; sin aire se camina hasta recuperar un tercio */
  respirar(e) {
    const corre = e.correr && (e.x || e.z) && !this.jug.agachado && !this.carro?.tirando && this.jug.rapidez > 2, a = aguante(this.e); this.aire = lim(this.aire + (corre ? -PASO / a : PASO * Math.max(1, a / 6) ** 0.5 / 7))
    if (this.aire <= 0 && !this.agotado) { this.agotado = true; this.son.jadeo() } else if (this.agotado) { if (this.aire > 0.33) this.agotado = false; else if ((this.tJadeo = (this.tJadeo || 0) + PASO) > 0.95) { this.tJadeo = 0; this.son.jadeo() } }
    const c = this.cu; c.tiempo = (c.tiempo || 0) + PASO; if (this.carro?.tirando) c.tirado = (c.tirado || 0) + this.jug.rapidez * PASO; if ((this.tLogro = (this.tLogro || 0) + PASO) > 1) { this.tLogro = 0; this.mirarLogros() }
  }
  avanzar(dt) {
    this.dt = dt; this.reloj += dt; if (this.quiere && !this.manos.ocupada) this.tomar(); this.acum = Math.min(this.acum + dt, PASO * 5); while (this.acum >= PASO) { this.acum -= PASO; this.paso() }
    const a = this.acum / PASO, j = this.jug; j.camara(a, dt); this.cam.updateMatrixWorld(); this.verMina(); this.acomodar()
    const act = this.activo(); this.mira = act ? this.mirarA() : null; this.verPisos(); this.verVia(act); if (act) { this.llevarParte(); this.pasoArmar() }
    if (act && (!this.armando || this.conParte)) { if (this.apreta && !this.enMano && !this.armando) this.golpear(); this.vaciar(dt)
      if (this.tecla.has('KeyE') && capacidad(this.e) && this.mira?.tipo === 'pieza' && (this.repetir -= dt) < 0 && this.mochilaKg + this.mira.p.kg <= capacidad(this.e)) { this.repetir = 0.13; this.juntar(this.mira.p) }
      const o = this.mira?.o; if (o && !this.viaja && !this.armando && this.tecla.has('KeyR') && this.sale(o) && (this.repetir -= dt) < 0 && (this.mochilaKg + 0.8 < capacidad(this.e))) { this.repetir = 0.13; this.retirar(o, this.sacaDe(o) || 0) } }
    this.gestos.cuadro(); if (this.manos.gesto && (this.armando || this.viaja || this.enMano)) this.manos.dejarGesto()
    this.manos.corre = cuantoCorre(j) * j.balanceo; this.manos.actualizar(dt, !!this.enMano || !!this.armando, this.mdx, this.mdy, j.balanceo, j.andado, !this.ant.enMano, !this.tengo && !this.viaja); this.mdx = this.mdy = 0; this.cuerpo.actualizar(j, this.cam, !this.viaja); this.post.resplandor(this.fuego, this.op.bloom, suave(-1.5, -4, this.cam.position.y));
    if (this.verModo > 0) this.verModo -= dt; this.verGuia(); let lleva = this.enMano?.pose.en(a, this.vLleva, this.qLleva) || (this.enMano && this.vLleva); const muestra = this.manos.tener(!lleva && !this.armando && !this.viaja && !(this.manos.gesto?.mano === 0 && this.manos.gesto.t < 0.78) ? this.tengo : null, dt, j.balanceo, j.andado); if (muestra) lleva = this.cam.localToWorld(this.vLleva.copy(muestra)); this.manos.llevar(lleva ? this.cam.worldToLocal(this.vLocal.copy(lleva)) : null, !this.ant.enMano && !muestra, this.queLleva(a, muestra), dt)
    this.sombra.actualizar({ ver: !this.ant.enMano, jug: j, cam: this.cam, manos: this.manos, carga: lleva, una: !!muestra, soga: this.carro?.tirando ? this.carro.mano(j) : null, gesto: this.manos.gesto })
    for (const c of this.carros) c.dibujar(a, j.ojoY - j.ojo.y, this.cam); this.carbon.dibujar(a); this.bultos.dibujar(a); this.ant.actualizar(dt, lim(j.rapidez / 5 || 0)); if (!this.ant.ajena || this.ant.vendida) this.luzGente.intensity = 0; this.pared.actualizar(dt, alumbra(this.e)); this.estados.cuadro(dt, this.reloj, this.cam.position); this.cuellos.cuadro(dt); this.guias.cuadro(dt); this.vigilar(); this.elev.dibujar(a, dt); this.lampara.position.y = 2.05 + pisoG(this.cam.position.y - 1.4); this.lampara.intensity = [0, 4.5, 7.5, 13][this.e.luces] * suave(-2.4, -0.3, this.cam.position.y); this.luzOf.intensity = (this.e.oficina ? 5 : 0) * suave(-2, -0.3, this.cam.position.y) * suave(9, 6, this.cam.position.distanceTo(this.luzOf.position)); this.part.actualizar(dt, this.cam.position, this.ant.luz.position, this.alto)
    const c = this.carro, dist = this.ant.boca.distanceTo(this.cam.position); this.son.cuadro(dt, this.oir(c, dist))
    this.juntos?.cuadro(dt, a)
    if (this.jugando) { this.ui.hud(); if (this.op.brujula) this.mapa.brujula(); this.indicaciones(); this.ui.veta(act ? this.mineralMirado() : null); this.consejos(dt) }
    if ((this.tGuardar = (this.tGuardar || 0) + dt) > 20) { this.tGuardar = 0; if (this.jugando || this.juntos) { const cambio = this.sucio; this.sucio = false; this.guardar().then((si) => { if (cambio || !si) this.ui.guardo(si) }) } }
  }
  /** Avisa cuando algo se frena: con un ruido si está cerca y, si es un taladro, con un cartel. También cuenta lo frenado. */
  vigilar() {
    const E = this.estados; if (E.vez === this.vezE) return; this.vezE = E.vez; const de0 = !this.vistos, V_ = this.vistos ||= new WeakMap(); let n = 0
    for (const [o, [luz, dice]] of E.L) {
      const cin = esCinta(o), mal = luz === FRENADA || (cin && trabada(o, this.obra) > 8), antes = V_.get(o); if (luz === FRENADA && !cin) n++; if (cin && luz === FRENADA) n++; if (mal === !!antes) continue; V_.set(o, mal ? dice : ''); if (!mal || de0 || antes === undefined && this.reloj < 3 || !this.jugando) continue
      const p = o.p || (o.x !== undefined ? o : this.obra.centro(o)); if (Math.hypot(p.x - this.cam.position.x, p.y - this.cam.position.y, p.z - this.cam.position.z) < 14 && (!cin || luz === FRENADA)) this.son.aca(p, () => this.son.frena())
      if (esTaladro(o.tipo)) this.ui.aviso(`Un taladro paró, ${lugarDe(o, this.obra, this.elev)}: ${dice}`)
    } this.frenadas = n
  }
  /** La cinta de la mina más cercana, para oírla. Se busca cada tanto: son muchas. */
  cintaCerca(p) { if (!(Math.abs(this.reloj - this.tCin) < 0.3)) { this.tCin = this.reloj; let d = 9, u = null; for (const q of this.tendido.lista) if (q.tipo === 'cintamina') { const L = Math.hypot(q.x - p.x, q.y - p.y + 1.2, q.z - p.z); if (L < d) { d = L; u = q } } this.cinC = u } return this.cinC }
  /** La llama que más se oye: la antorcha o una de pared */
  fuegoCerca(o, dist, p) { let d = dist, q = this.ant.enMano ? p : this.ant.boca; for (const u of this.pared.lista) { const L = u.boca.distanceTo(p); if (L < d) { d = L; q = u.boca } } o.k = lim(1.3 - d / 6); o.p = q; return o }
  /** Lo que se escucha alrededor */
  oir(c, dist) {
    const o = this.oye ||= { oido: {}, carro: {}, fuego: {}, cinta: {} }, m = this.cam.matrixWorld.elements, p = this.cam.position, casa = p.y > -1; Object.assign(o.oido, { x: p.x, y: p.y, z: p.z, dx: m[0], dz: m[2] }); let cinta = null, d = 9
    if (casa) for (const q of this.obra.cintas || []) { const x = (q.i + 0.5) * 0.5, z = (q.k + 0.5) * 0.5, L = Math.hypot(x - p.x, z - p.z, 1.2); if (L < d) { d = L; cinta = o.cinta; cinta.p = { x, y: q.alt + 0.3, z } } } if (cinta) { cinta.k = lim(1 - d / 9); cinta.fase = this.obra.fase } else if (!casa) { const q = this.cintaCerca(p); if (q) { cinta = o.cinta; cinta.p = { x: q.x, y: q.y + 0.3, z: q.z }; cinta.k = lim(1 - Math.hypot(q.x - p.x, q.y - p.y + 1.2, q.z - p.z) / 9) * 0.8; cinta.fase = this.tendido.fase } }
    const u = c && this.jugando && Object.assign(o.carro, { v: c.rapidez, p: c.pose.p, nivel: c.nivel, tirando: c.tirando }), e = this.elev, w = o.elev ||= {}; Object.assign(w, { v: this.jugando ? e.v : 0, m: e.metros, motor: e.motor, p: { x: e.cx, y: Math.max(e.y, Math.min(p.y, 2.4)), z: 0 } })
    return { oido: o.oido, carro: u || null, fuego: this.fuegoCerca(o.fuego, dist, p), cinta, elev: w, hondo: suave(0, 6, -p.y), mina: suave(0.2, 2, -p.y) }
  }
  /** Una línea por vez, hasta la primera compra */
  consejos(dt) {
    if ((this.tCon = (this.tCon || 0) - dt) > 0) return; this.tCon = 0.3; const s = this.sugerido, y = this.jug.pies.y; if (this.ant.lleva || this.ant.vendida) s.antorcha = true; if (y < -2.6) s.bajar = true; if (this.carbon.lista.some((p) => !TIERRA.de.includes(p.tipo))) s.picar = true; if (this.enMano || this.mochila.length || this.carro?.carga.size) s.juntar = true
    if (this.e.pico) s.pico1 = true; const N = (k) => nombreTecla(this.op, k), oro = this.e.dinero, L = [['antorcha', `Acercate a la antorcha de la pared y tomala con ${N('KeyF')}`], ['bajar', `Subite al elevador y bajá con ${N('KeyE')}`], ['tierra', 'Cavá con la pala: cada cinco paladas sale un montón de tierra'], ['juntar', `Juntá la tierra con ${N('KeyE')}`], ['venta', `Subila en el elevador y ponela en la ventanilla de venta con ${N('KeyQ')}`], ['pico1', oro >= 5 ? 'Ya podés comprar el pico en el banco del galpón' : 'Juntá $ 5 vendiendo tierra para comprar un pico'], ['picar', 'Buscá una veta negra y partila con el pico'], ['armar', (this.e.montacargas || this.e.almacen || this.e.cinta) && enGalpon(this.jug.pose.p) ? `Con ${N('KeyB')} armás almacenes y cintas que llevan el mineral a la ventanilla de venta` : '']]
    let i = L.length - 1; while (i >= 0 && !s[L[i][0]]) i--; this.ui.consejo(this.op.consejos && !this.enBanco ? L[i + 1]?.[1] || '' : '')
  }
  alturaVia(R) { const z = R.L.at(-1), f = Math.round((R.falta || 0) * 10) / 10, a = z.alto > 0.08 ? `a ${m1(z.alto)} m del piso` : 'sobre el piso'; return `Vía ${a}${f ? `, ${f > 0 ? 'sube' : 'baja'} ${m1(Math.abs(f))} m más` : ''}` }
  /** Con una vagoneta en la mano: qué tiene la vía apuntada, o qué le falta para andar sola */
  circuitoDe({ carga, baja }) {
    const n = { taladro: 'un taladro', cintamina: 'una cinta', contenedor: 'un container', almacenmina: 'un almacén', montacargas: 'un elevador de carga' }, une = (L) => L.map((t) => n[t]).join(' y ')
    return [carga.length ? ['i', `Carga: la llena ${une(carga)}`] : ['!', 'Carga: solo a mano. Falta un taladro, una cinta o un container al lado de la vía'], baja.length ? ['i', `Descarga: en ${une(baja)}`] : ['!', 'Descarga: no tiene dónde. Falta llegar a un elevador de carga, a un container o a una cinta']]
  }
  /** Lo que hace cada tecla con la pieza elegida: solo las que sirven */
  ayudaArmar() {
    if (!this.armando) return null; const t = this.parte, v = VARIOS[t], L = [], z = this.zona_; if (z) return z.L ? [['Clic', 'Dejar todo acá'], ['Clic der.', 'Cancelar']] : [['Clic', 'Marcar la otra esquina'], ['Clic der.', 'Cancelar']]; if (this.mueve) { if (GIRA.includes(t)) L.push(['KeyR', 'Girar']); return [['KeyE', 'Dejar acá'], ...L, ['Clic der.', 'Cancelar']] }
    const g = this.guion; if (g?.forma) return [['Soltar', 'Colocar'], ['Clic der.', 'Cancelar']]; if (g) { const uno = g.celdas.length < 2; L.push([this.op.dosclics ? 'Clic' : 'Soltar', 'Construir'], ['Clic der.', 'Cancelar']); if (t !== 'cintamina') L.push(['Rueda', uno && !g.en ? 'A qué altura arranca' : 'Subir o bajar la punta']); L.push(['KeyR', uno ? 'Girar' : 'Fijar la esquina y doblar de nuevo']); return L }
    L.push(['Clic', t === 'foco' ? 'Colocar. Apretado y caminando, en fila' : v ? this.op.dosclics ? 'Un clic empieza y otro termina' : `Colocar. Apretado, trazar hasta ${LARGO}` : 'Colocar']); if (GIRA.includes(t)) L.push(['KeyR', 'Girar']); if (this.conForma) L.push(['KeyX', 'Forma']); L.push(['Clic der.', v ? 'Sacar. Apretado, varios' : 'Sacar'], ['KeyE', esParte(t) && !MUEVE.includes(t) ? 'Levantar' : 'Mover'], ['KeyZ', 'Deshacer'], ['KeyK', 'Copiar']); if (this.armando === 'galpon') L.push(['KeyY', 'Mover una zona']); L.push(['KeyB', 'Listo']); return L
  }
  haciaDesvio(q) { const [a, b] = this.tendido.lados(q); return b === (a + 2) % 4 ? 'Sigue derecho' : 'Dobla' }
  /** Lo que más hay en un container, en palabras */
  queTiene(G) { const L = Object.entries(G).sort((a, b) => b[1][0] - a[1][0]); return L.slice(0, 3).map(([t, q]) => `${q[0].toLocaleString('es-AR')} de ${MINERALES[t].nombre}`).join(', ') + (L.length > 3 ? ` y ${L.length - 3} más` : '') }
  verBrazo(o, L, dice) { L.push(['Clic der.', 'Elegir de dónde saca y dónde deja']); if (o.S && o.D) L.push(['i', `Saca ${deEl(o.S)} y lleva ${aEl(o.D)}`]); L.push([`${o.n} / ${this.brazos.v.lleva}`, `Brazo: ${dice || 'trabajando'}`, DATO]) }
  /** Qué frena la línea de lo que se mira */
  verCuello(o, L) { const q = this.cuellos.de(o); if (!q) return; const [c, por] = q, m = this.cuellos.mejora(c, por); L.push(['!', `${c === o ? 'Es el cuello de botella' : `La frena ${nombreEn(c)}`}: ${por}${m ? `. Se acelera con ${m}` : ''}`]) }
  verFiltro(o, L, frena) { if (o.bif && o.ex) { const [a, ...R] = salidasDe(o.bif).map((l) => { const n = o.ex.find((x) => x.lado === l)?.n || (!l && (o.va || o.baja)); return `${LADO[l].toLowerCase()}${n ? `, ${nombreEn(n)}` : ' (no hay nada)'}` }); L.push(['X', o.bif[2] ? 'Elegir un camino principal. Ahora va uno a cada uno' : 'Cambiar el camino principal'], ['i', o.bif[2] ? `Por turno: ${[a, ...R].join('; ')}` : `Principal: ${a}. Si no hay lugar: ${R.join('; ')}`]) } L.push(['Clic der.', o.bif && !o.atras ? 'Elegir los caminos' : o.atras && !o.filtro ? 'Elegir qué saca' : o.filtro?.length > Object.keys(MINERALES).length / 2 ? `${o.atras ? 'Saca' : 'Separa'} todo menos ${Object.keys(MINERALES).filter((t) => !o.filtro.includes(+t)).slice(0, 3).map((t) => MINERALES[t].nombre).join(', ')}` : o.filtro ? `${o.atras ? 'Saca solo' : 'Separa'} ${o.filtro.slice(0, 3).map((t) => MINERALES[t].nombre).join(', ')}${o.filtro.length > 3 ? ` y ${o.filtro.length - 3} más` : ''}${o.atras || o.lados?.length ? '' : '. Falta algo al costado'}` : 'Separar minerales']); const q = this.lineas.texto(o, this.reloj), dura = trabada(o, this.obra), [va, puede] = this.lineas.ritmo(o); if (q.no) L.push(['!', q.no]); else if (frena || dura > 2) L.push(['!', `La cinta ${frena || this.estados.de(o)[1]}`]); if (q.d) L.push(['i', q.d]); L.push(['i', va ? `Pasan ${va} por minuto, puede con ${puede}` : `Puede con ${puede} por minuto`]); this.verCuello(o, L) }
  /** Por qué no arranca una vagoneta parada, y cuándo va a salir */
  salidaDe(w) {
    if (w.anda || w.paseo) return ''; const c = w.riel.comp, s = SALIDAS[w.sale || 0], n = w.L.length, tope = this.tendido.tope(w); if (!c?.bajan) return 'Su vía no tiene dónde descargar: falta llegar a un elevador de carga, un container o una cinta'; if (!n && !c.suben) return 'Nada la carga: poné un taladro, una cinta o un container al lado de la vía'
    if (w.modo !== 'llenar') return ''; if (!n) return 'Espera que llegue mineral'; return s.seg ? `Sale en ${Math.max(1, Math.ceil(s.seg - (w.junta || 0)))} s, o cuando se llene` : `Sale con ${Math.ceil(tope * s.parte)}: le faltan ${Math.max(0, Math.ceil(tope * s.parte) - n)}`
  }
  /** Los pisos donde algo espera un elevador de carga */
  esperanCarga(o) { const P = [...o.pide].filter(([, v]) => this.obra.n - v < 120).map(([k]) => k + 1).sort(); return P.length ? `Lo esperan en ${P.length > 1 ? 'los pisos' : 'el piso'} ${P.join(', ').replace(/, (\d+)$/, ' y $1')}` : '' }
  /** Lo que hace una máquina con lo que tiene, o con lo más caro que se conoce */
  haceDe(o) { if (o.pila) { const P = Object.entries(o.pila).sort((a, b) => b[1][0] - a[1][0]); return P.length ? `Para el próximo paquete ${PAQUETE.n - P[0][1][0] > 1 ? 'faltan' : 'falta'} ${P.slice(0, 3).map(([t, [n]]) => `${PAQUETE.n - n} de ${MINERALES[t].nombre}`).join(', ')}${P.length > 3 ? `. Junta ${P.length - 3} más` : ''}` : `Junta ${PAQUETE.n} minerales iguales en un paquete, que en la entrega se paga un 25 % más` } const R = RECETAS[o.tipo], u = o.L.find((q) => !q.fin && R[q.t]), t = u ? u.t : Object.keys(R).map(Number).filter((k) => this.cu.sacos[k] > 0).sort((a, b) => MINERALES[b].precio - MINERALES[a].precio)[0]; return t ? this.receta(t, R[t], (q) => valorDe(q, this.e)) : '' }
  indicaciones() {
    const L = [], m = this.mira, c = this.carro, o = m?.tipo === 'obra' && m.o; this.ui.formas(this.armando && this.conForma ? this.forma || 0 : -1); this.ui.obra(this.armando && !this.conParte && { parte: this.parte, L: this.mueve || this.zona_ ? [] : this.abiertas.map((t, i, A) => [t, this.precioParte(t), this.partes[piezaDe(t)], this.topes(A)[i]]), ayuda: this.ayudaArmar() })
    if (this.armando && !(this.conParte && m && !this.guion && !this.cuenta && !this.saca && !esParte(m.o?.tipo))) { // con una pieza en la mano se sigue pudiendo usar lo demás
      const q = this.apuntada, n = this.cuenta, t = this.parte, g = this.guion, R = this.tramo, mia = this.conParte; if (this.saca) { L.push(['Clic der.', `Seguí apretando: se saca ${nombreEn(this.saca.o)} y ${esParte(this.saca.o.tipo) ? 'lo que no te entra' : 'lo de adentro'} queda en el piso`]); return this.ui.indicar(L) }
      if (g?.forma) { L.push(['Soltar', `Colocar una cinta en ${FORMAS[g.forma]}`]); if (R?.falla >= 0) L.push(['!', R.no]); return this.ui.indicar(L) }
      if (g && R) {
        const usa = Math.min(R.total, this.partes[piezaDe(g.tipo)]); const c1 = this.precio(g.tipo), sale = (R.total - usa) * c1, resta = this.e.dinero - sale; L.push([sale ? `Total $ ${m1(sale)}` : R.total ? 'Gratis' : '$ 0', `${R.total} ${VARIOS[g.tipo][R.total === 1 ? 0 : 1]}${usa ? `, ${usa === R.total ? 'del' : usa + ' del'} inventario` : ''}${sale ? ` · $ ${m1(c1)} cada ${g.tipo === 'riel' ? 'uno' : 'una'}` : ''}`]); if (sale && resta >= -1e-6) L.push(['i', `Te quedan $ ${m1(Math.max(0, resta))}`]); if (R.falla >= 0) L.push(['!', R.no + (R.n ? '. Al soltar se arma hasta ahí' : '')]); else if (R.llega) L.push(['i', R.llega]); else if (g.pasado) L.push(['!', `Hasta ${LARGO} por tramo: soltá y seguí desde la punta`]); else { const u = R.L.at(-1); if (g.tipo === 'riel' && u?.ya && R.L.length > 1 && R.total) L.push(['i', 'Se empalma con esa vía']) }
        if (g.tipo === 'riel' && R.L.length) L.push(['i', this.alturaVia(R)]); return this.ui.indicar(L)
      }
      if (this.zona_) { const z = this.zona_; L.push(z.L ? ['Clic', `Mover acá ${z.L.length} ${z.L.length > 1 ? 'piezas' : 'pieza'}`] : ['Clic', 'Marcar la otra esquina de la zona']); if (z.no) L.push(['!', z.no]); return this.ui.indicar(L) }
      if (n) { const guarda = n.saca && esParte(n.tipo); L.push([guarda ? '+ ' + n.n : n.saca ? '+ $ ' + n.plata : '$ ' + n.plata, `${guarda ? '' : n.n + ' '}${VARIOS[n.tipo]?.[n.n > 1 ? 1 : 0] || (OBRA[n.tipo] || MINA[n.tipo]).nombre.toLowerCase()}${guarda ? ' al inventario' : n.saca ? ' menos' : ''}`]); if (t === 'foco' && this.trazo) L.push(['Clic', this.falta > 0.05 ? `Seguí con ${nombreTecla(this.op, 'Mouse0')} apretado: el próximo foco va en ${this.falta.toLocaleString('es-AR', { maximumFractionDigits: 1 })} m` : this.puede || 'Apuntá a la pared o al techo']); return this.ui.indicar(L) }
      if (this.forma && this.conForma && q?.tipo === t) L.push(['Clic', `Hacerla en ${FORMAS[this.forma]}`]); if (this.puede && q && !this.mueve) L.push(['!', this.puede]); if (q && !this.mueve) L.push(['Clic der.', `${q.L.length && !VARIOS[q.tipo] && !esLlena(q.tipo) ? `Mantener: sacar ${nombreEn(q)} y dejar ${esParte(q.tipo) ? 'lo que no te entre' : q.L.length > 1 ? `sus ${q.L.length} minerales` : 'su mineral'} en el piso` : `Sacar ${(OBRA[q.tipo] || MINA[q.tipo]).nombre.toLowerCase()}`} (${esParte(q.tipo) ? 'va al inventario' : q.pagado ? 'te devuelve $ ' + q.pagado : 'lo volvés a poner gratis'})`]), esLlena(q.tipo) && !MUEVE.includes(q.tipo) ? L.push(['E', 'Levantarlo']) : MUEVE.includes(q.tipo) && L.push(['E', 'Moverlo de lugar, gratis y con lo que tiene']); else if (this.puede) L.push(['!', this.puede]); else if (this.mueve) L.push(['E', `Dejar acá ${nombreEn(this.mueve)}`]); else if (mia) L.push(['Clic', `Colocar ${nombreEn({ tipo: t })}${VARIOS[t] ? '. Apretado, trazar' : ''}`], ['R', 'Girar'], ...(this.conForma ? [['X', `Forma: ${FORMAS[this.forma || 0].toLowerCase()}`]] : []))
      if (q && !this.mueve && !mia) { if (esCinta(q)) { this.verFiltro(q, L, ''); const i = L.findIndex((l) => l[0] === 'Clic der.' && !/^Sacar|^Mantener/.test(l[1])); if (i >= 0) L[i] = ['O', L[i][1], CHICA]; const x = L.findIndex((l) => l[0] === 'X' && /camino/.test(l[1])); if (x >= 0) L.splice(x, 1) } if (esCinta(q) || q.tipo === 'riel') L.push(...(esCinta(q) && !q.bif ? [['N', 'Dar vuelta la línea', CHICA]] : []), ['U', 'Sacar la línea', CHICA]) }
      if (t === 'automatico' && !q && this.menaT) L.push(['i', this.deMena(this.menaT)])
      if (esTaladro(t) && !q && !this.puede && !this.dondeT) L.push(['!', 'Sin salida: en lo marcado en rojo falta una vía, una cinta o un container'])
      if (t === 'vagoneta' && !this.puede && this.dondeC && (!q || q.tipo === 'riel')) for (const l of this.circuitoDe(this.dondeC)) L.push(l)
      const fb = this.fantasmaB; if (fb && !q) { const [A, D] = this.brazos.puntas(fb); L.push(A || D ? ['i', `Saca ${A ? deEl(A[0]) : 'de ningún lado'} y deja ${D ? 'en ' + nombreEn(D[0]) : 'en ningún lado'}. Después, con ${nombreTecla(this.op, 'Mouse2')}, lo cambiás`] : ['!', `No llega a ningún contenedor: alcanza hasta ${m1(BRAZO.alcance)} m`]) }
      if (t === 'foco' && !q && !this.puede && !this.trazo) L.push(['i', `El cable llega a ${CABLE} m, derecho. Los aros marcan de dónde puede salir`])
      if (t === 'montacargas' && !q && !this.mueve) L.push(['i', this.e.pozo ? `Para en los ${this.e.pozo + 1} pisos` : 'Baja a la mina. Si comprás más pisos, también para ahí']); if (t === 'riel' && !q && !this.puede && this.dondeV) L.push(['i', this.dondeV]); if (esTaladro(t) && !q && !this.puede && this.dondeT) L.push(['i', this.dondeT]); if (t === 'taladro' && !q && !this.puede) L.push(['i', `Túnel de ${this.largoT?.toLocaleString('es-AR', { maximumFractionDigits: 1 })} m${this.largoT < this.tendido.D.largo - 0.05 ? ': hay roca madre en el medio' : ''}`]); return this.ui.indicar(L)
    }
    if (this.viaja) { const w = this.viaja; if (m?.tipo === 'desvio') L.push(['E', 'Mover el desvío'], ['i', this.haciaDesvio(m.o)]); w.anda ? L.push(['S', 'Frenar']) : L.push(['W', 'Ir hacia donde mirás'], ['S', 'Ir para atrás']); if (m?.tipo !== 'desvio') L.push(['E', 'Bajarse']); return this.ui.indicar(L) }
    const lleva = this.enMano || this.mochila.length, soga = () => { if (!c || !(c.tirando || m?.tipo === 'carro') || c.lleno) return; const q = m?.o && m.tipo !== 'desvio' && this.sale(m.o); if (q || lleva) L.push(['T', q ? 'Pasarlo al carro' : 'Cargar el carro']) }, suelta = () => { if (c?.tirando && !this.junto()) L.push(['E', 'Soltar la soga', m ? CHICA : 0]) }, sale = (q) => L.push(this.salidas?.o === q && this.reloj < this.salidas.hasta ? ['Clic der.', SALIDAS.map((s) => s.dice), ELIGE, q.sale || 0] : ['Clic der.', `Sale ${SALIDAS[q.sale || 0].dice}`])
    if (m?.tipo === 'desvio') { L.push(['E', 'Mover el desvío'], ['i', this.haciaDesvio(m.o)]); return this.ui.indicar(L) }
    if (m?.tipo === 'mina') {
      const q = m.o, f = this.fuente(q), M = this.tendido, n = `${M.cuantos(q).toLocaleString('es-AR')} / ${M.tope(q).toLocaleString('es-AR')}`, [luz, dice] = this.estados.de(q); if (f) L.push(['Q', { cintamina: 'Poner en la cinta', vagoneta: 'Cargar', contenedor: 'Guardar', almacenmina: 'Guardar' }[q.tipo] + (f === 'carro' ? ' lo del carro' : '')]); if (f === 'mano') L.push(['Clic', 'Tirar'])
      if (q.tipo === 'vagoneta') { L.push(['E', 'Subirse']); if (this.sale(q)) L.push(['R', 'Sacar']); soga(); if (this.lista(q)) L.push(['X', 'Mandarla ahora']); sale(q); L.push([n, 'Vagoneta: ' + (dice || (q.anda ? (q.modo === 'vaciar' ? 'va a descargar' : 'vuelve a cargar') : q.modo === 'vaciar' ? 'descargando' : 'juntando')), DATO]); const p_ = this.salidaDe(q); if (p_) L.push([/^(Su|Nada)/.test(p_) ? '!' : 'i', p_]) }
      if (q.G) { if (!this.enMano && !c?.tirando) L.push(['E', 'Levantarlo']); if (q.n) L.push(['R', this.sacaDe(q) ? `Sacar ${MINERALES[this.sacaDe(q)].nombre}` : 'Sacar']); soga(); suelta(); L.push(['Clic der.', 'Nombre y qué sacar', CHICA]); L.push([n, `${q.nom || MINA[q.tipo].nombre}: ${this.queTiene(q.G) || 'vacío'}`, DATO]); if (q.rieles?.length) L.push(['i', q.rieles.some((r) => r.da === q) ? 'Las vagonetas cargan acá' : 'Las vagonetas descargan acá']) }
      if (esBrazo(q)) { this.verBrazo(q, L, dice); suelta() }
      if (q.tipo === 'cintamina') { if (this.sale(q)) L.push(['R', 'Sacar']); soga(); suelta(); this.verFiltro(q, L, luz === FRENADA && dice) }
      if (q.tipo === 'taladro') { if (!this.enMano && !c?.tirando) L.push(['E', 'Levantarlo']); if (q.L.length) L.push(['R', 'Sacar']); if (q.avance >= TRAMO && (q.dice || !q.anda)) L.push(['X', 'Correrlo hasta el fondo del túnel']); const ld = M.ladoDe(q); if (M.enLinea(q)) L.push(['Clic der.', `Al terminar: ${ld ? `se corre a la ${ld > 0 ? 'derecha' : 'izquierda'}` : 'queda fijo'}`]); soga(); suelta(); L.push([n, `Taladro secuencial: ${dice || (q.mueve ? 'se corre al costado' : 'cavando')}`, DATO], ['i', `${m1(q.avance)} de ${m1(M.D.largo)} m${q.L.length ? `. Tiene ${this.queTiene(this.adentro(q))}` : ''}`]); if (!q.salidas?.length && !q.baja) L.push(['!', 'No tiene salida: poné una vía, una cinta o un container atrás o al costado']) }
      if (q.tipo === 'automatico') { if (!this.enMano && !c?.tirando) L.push(['E', 'Levantarlo']); if (q.L.length) L.push(['R', 'Sacar']); soga(); suelta(); L.push([n, `Taladro automático: ${dice || 'sacando'}`, DATO]); if (q.mena) L.push(['i', this.deMena(q.mena)]); if (q.L.length) L.push(['i', `Tiene ${this.queTiene(this.adentro(q))}`]); if (!q.salidas?.length && !q.baja) L.push(['!', 'No tiene salida: poné una vía, una cinta o un container atrás o al costado']) } return this.ui.indicar(compactar(L))
    }
    if (o && esBrazo(o)) { this.verBrazo(o, L, this.estados.de(o)[1]); suelta(); return this.ui.indicar(compactar(L)) }
    if (o) {
      const f = this.fuente(o), q = OBRA[o.tipo], O = this.obra, maq = esMaquina(o), monta = o.tipo === 'montacargas'; if (f) L.push(['Q', { cinta: 'Poner en la cinta', almacen: 'Guardar', contgalpon: 'Guardar', ventanilla: 'Poner a la venta', compactador: 'Compactar', horno: 'Fundir', prensa: 'Prensar', pulidora: 'Pulir', empaquetadora: 'Empaquetar', entrega: 'Entregar', montacargas: 'Cargar' }[o.tipo] + (f === 'carro' ? ' lo del carro' : '')]); if (this.llamable(o)) L.push(['E', o.llama === O.pisoEn(o, this.jug.pies.y) ? 'Ya lo llamaste' : 'Llamarlo a este piso']); else suelta(); if (guarda(o.tipo) && !this.enMano && !c?.tirando) L.push(['E', 'Levantarlo']); if (guarda(o.tipo)) L.push(['Clic der.', 'Nombre y qué sacar', CHICA]); if (this.sale(o)) L.push(['R', guarda(o.tipo) && this.sacaDe(o) ? `Sacar ${MINERALES[this.sacaDe(o)].nombre}` : 'Sacar']); soga(); if (monta && this.lista(o)) L.push(['X', 'Mandarlo arriba ahora']); if (this.cambiaPiso(o)) L.push(['X', o.sube ? 'Que descargue en la planta baja' : 'Que suba hasta el segundo piso']); if (monta) sale(o); if (o.tipo === 'cinta') { const [luz, dice] = this.estados.de(o); this.verFiltro(o, L, luz === FRENADA && dice) } if (maq) { const n = O.esperan(o); L.push([`${O.hechos(o)} / ${O.tope(o)}`, q.nombre + (O.hechos(o) >= O.tope(o) ? ': vaciá la bandeja' : o.anda ? `: ${Math.round(o.t / MAQUINAS[o.tipo][O.nivel[o.tipo]].cada * 100)} %${n > 1 ? `, ${n - 1} en espera` : ''}` : ': sin trabajo'), DATO]); if (o.pila) L.push(['Clic der.', o.solo ? `Empaqueta solo ${o.solo.slice(0, 3).map((t) => MINERALES[t].nombre).join(', ')}${o.solo.length > 3 ? ` y ${o.solo.length - 3} más` : ''}` : 'Elegir qué empaqueta', CHICA]); const h_ = this.haceDe(o); if (h_) L.push(['i', h_]); this.verCuello(o, L) } else if (monta) { const w_ = this.esperanCarga(o); if (w_) L.push(['i', w_]); L.push([`${o.L.length} / ${O.tope(o)}`, `${COMO[o.est]}${o.est === 0 || o.est === 3 ? ` ${o.est ? 'al piso de' : 'a'} ${Math.round(-o.para)} m` : o.est === 2 && !o.L.length ? ', vacío' : ''}`, DATO]) } else if (o.tipo !== 'cinta') L.push([`${(o.G ? o.n : o.L.length).toLocaleString('es-AR')} / ${this.obra.tope(o).toLocaleString('es-AR')}`, (o.nom || q.nombre) + (guarda(o.tipo) ? `: ${this.queTiene(this.adentro(o)) || 'vacío'}` : o.tipo === 'ventanilla' ? `: vende ${(this.obra.D.vende / VENTAS[this.e.venta].cada).toLocaleString('es-AR', { maximumFractionDigits: 1 })} por segundo` : o.tipo === 'entrega' ? `: un paquete cada ${m1(this.obra.entregaCada)} s` : ''), DATO]); if (f === 'mano') L.push(['Clic', 'Tirar']); if (o.tipo === 'ventanilla' && this.ant.enMano) L.push(['F', `Vender la antorcha a $ ${ANTORCHA}`, CHICA]); return this.ui.indicar(compactar(L))
    }
    if (m?.tipo === 'elevador') { const e = this.elev, n = e.destino; if (this.pisos) return this.ui.indicar(L); L.push(['E', m.dentro ? (e.L.length > 2 ? 'Elegir piso' : n ? `${e.L[n] < e.y ? 'Bajar' : 'Subir'} ${e.nombre(n)}` : 'Subir al galpón') : 'Llamar el elevador']); if (this.enMano) L.push(['Q', 'Dejarlo'], ['Clic', 'Tirar']); return this.ui.indicar(L) }
    if (m?.tipo === 'carro') L.push(['E', c.tirando ? 'Soltar la soga' : 'Tirar del carro']); else if (!m) suelta()
    if (this.enMano) L.push(['Q', m?.tipo === 'carro' ? (c.lleno ? 'El carro está lleno' : 'Acomodar en el carro') : 'Dejarlo'], ['Clic', 'Tirar']); else if (m?.tipo === 'carro' && !c.lleno && lleva) L.push(['Q', 'Acomodar en el carro']); if (m?.tipo !== 'carro' && m?.tipo !== 'banco' && m?.tipo !== 'oficina') soga()
    if (m?.tipo === 'pieza') L.push(['E', `${this.mochilaKg + m.p.kg <= capacidad(this.e) ? 'Guardar' : 'Agarrar'} ${MINERALES[m.p.tipo].nombre} (${m.p.kg.toLocaleString('es-AR')} kg, $ ${Math.max(1, Math.round(m.p.kg * MINERALES[m.p.tipo].precio * trato(this.e)))})`])
    else if (m?.tipo === 'carro') L.push([`${c.carga.size} / ${c.cupo}`, c.lleno ? 'Carro lleno' : 'Minerales', DATO])
    else if (m?.tipo === 'antorcha') L.push(['F', 'Tomar la antorcha']); else if (m?.tipo === 'pared') L.push(['E', 'Sacar la antorcha de la pared'])
    if (m?.tipo === 'bulto') { const n = m.b.n; L.push(['E', n > 1 ? `Levantar ${n} ${VARIOS[m.b.t]?.[1] || ''}` : `Levantar ${nombreEn({ tipo: m.b.t })}`]); if (m.b.G) { const q = this.queTiene(m.b.G); if (q) L.push(['i', `Adentro: ${q}`]) } }
    if (m?.tipo === 'banco') L.push(['E', 'Mejoras']); if (m?.tipo === 'oficina') L.push(['E', 'Sentarse al escritorio'])
    if (this.via) L.push(['X', 'Que el circuito vaya para el otro lado'])
    const mn = !m && this.enMina && this.menaMirada(); if (mn) L.push(['i', this.deMena(mn)], [this.sinAbrir('automatico') ? '!' : 'i', 'Solo la saca un taladro automático'])
    const cl = this.claseModo; if (!m && !this.enMano && !c?.tirando && cl === 'rellenar' && this.jug.pies.y < -0.5 && (this.verModo > 0 || !this.sugerido.modorellenar)) L.push(['Clic', this.modo[0] === 'alisar' ? 'Alisar' : 'Rellenar ' + this.modo[0]], ['Clic der.', 'Cambiar de modo'])
    this.ui.indicar(L)
  }
  cuadro(t) {
    if (this.manual) return; const lt = +this.op.limite; if (lt) { if (t < (this.prox || 0) - 1) return; this.prox = Math.max((this.prox || t) + 1000 / lt, t) } const dt = Math.max(0, Math.min(0.1, (t - this.ultimo) / 1000)) /* tras una carga larga, el primer cuadro puede venir con hora vieja */; this.ultimo = t; if (this.pantalla === 'carga') return; const a = performance.now(); if (this.pantalla === 'menu') this.vest.actualizar(dt); if (this.jugando || this.juntos) this.sinCortar(() => this.avanzar(dt)) /* en una sala, la pausa de uno no frena a los demás */; const b = performance.now(); this.sinCortar(() => this.dibujar()); const c = performance.now(); this.contar(dt, b - a, c - b)
  }
  /** Three pide el cuadro siguiente recién al terminar este: un error suelto dejaría la imagen congelada hasta recargar */
  sinCortar(f) { try { f() } catch (e) { if ((this.fallos = (this.fallos || 0) + 1) <= 20) console.error(e) } }
  dibujar(cual = this.pantalla) { const p = this.post.c.passes[0], m = cual === 'menu'; if (!m) this.cajas.medir(this.cam.position); p.scene = m ? this.vest.escena : this.escena; p.camera = m ? this.vest.cam : this.cam; this.r.info.reset(); this.post.final.uniforms.t.value = this.reloj % 7; try { this.post.c.render() } finally { this.ant?.luz.shadow.devolver() } }
  contar(dt, logica, dibujo) {
    const q = this.q ||= { n: 0, t: 0, l: 0, d: 0, peor: 0, lento: 0 }; q.n++; q.t += dt; q.l += logica; q.d += dibujo; q.peor = Math.max(q.peor, dt); if (q.t < 0.5) return
    const f = q.n / q.t; this.medida = { fps: f, peor: q.peor * 1000, logica: q.l / q.n, dibujo: q.d / q.n, llamadas: this.r.info.render.calls, tri: this.r.info.render.triangles, escala: this.escala }
    // Si la placa no llega a 55 cuadros, baja la resolución de a poco
    if (this.jugando && document.hasFocus()) { q.lento = this.op.auto && f < Math.min(55, (+this.op.limite || 999) * 0.85) ? q.lento + 1 : 0; if (q.lento >= 4 && this.escala > 0.6) { this.escala = Math.max(0.6, this.escala - 0.12); this.medir(); q.lento = 0 } }
    const m = this.medida; this.ui.fps(this.verFps ? `${f.toFixed(0)} FPS  peor cuadro ${m.peor.toFixed(1)} ms\nlógica ${m.logica.toFixed(2)} ms  dibujo ${m.dibujo.toFixed(2)} ms\n${m.llamadas} llamadas  ${(m.tri / 1000).toFixed(0)} mil triángulos  escala ${m.escala.toFixed(2)}` : ''); Object.assign(q, { n: 0, t: 0, l: 0, d: 0, peor: 0 })
  }

  // ---------- Guardado ----------
  /** Si la lleva otro, queda a sus pies */
  dondeAnt() { const a = this.ant, j = a.lleva; return j && j !== a.yo ? { p: [j.pies.x, j.pies.y + 0.02, j.pies.z], n: [0, 1, 0] } : { p: a.pos.toArray(), n: this.antN } }
  fotoCarros() { const [carro = null, ...carros] = this.carros.map((c) => ({ nivel: c.nivel, p: c.pose.p.toArray(), q: c.pose.q.toArray() })); return { carro, ...(carros.length && { carros }) } }
  /** Todo lo que se guarda, menos la mina */
  foto() {
    this.juntos?.anotar?.(); const v = (q) => [q.x, q.y, q.z], w = (q) => [q.x, q.y, q.z, q.w], b = this.viaja && this.bajada(this.viaja), p = b ? { x: b.x, y: b.y - ALTO / 2, z: b.z } : this.jug.pies
    return { version: 8, menas: this.menasFijas, idMundo: this.idMundo, mundo: MUNDO.v, fecha: Date.now(), elev: this.elev.datos(), pared: this.pared.lista.map((q) => ({ p: v(q.p), n: q.n })), e: { ...this.e }, cu: this.cu, inv: this.inv.datos(), partes: { ...this.partes }, sugerido: this.sugerido, modos: this.modos, obra: this.obra.datos(), tendido: this.tendido.datos(), mochila: [...this.mochila], jug: { p: [p.x, p.y + 0.02, p.z], giro: this.jug.giro, cabeceo: this.jug.cabeceo, agachado: this.jug.agachado }, ant: { enMano: this.ant.enMano, ...this.dondeAnt() }, ...this.fotoCarros(), bultos: this.bultos.datos(), ...(this.meta && { meta: this.meta }), ...(this.marca && { marca: this.marca }), ...(this.usados.length && { usados: this.usados }), piezas: this.carbon.lista.map((p) => (p.carro ? { kg: p.kg, t: p.tipo, l: 1 + this.carros.indexOf(p.carro), p: v(p.local), q: w(p.localQ) } : { kg: p.kg, t: p.tipo, p: v(p.pose.p), q: w(p.pose.q) })), ...(Object.keys(this.invitados).length && { gente: this.invitados }) }
  }
  /** ya: sin esperar nada, porque se está por cerrar la página. Si no, los trozos de la mina se leen de a poco. */
  async guardar(ya = document.hidden) {
    if (this.borrando || !this.jug || this.pantalla === 'carga') return false; if (!ya) while (this.guardando) { await this.guardando.fin; if (this.borrando) return false }
    const t = this.terreno, L = [...new Set([...t.tocados, ...(this.guardando?.L || [])])], lim_ = this.convertir, e = this.foto(); t.tocados.clear(); for (const c of L) this.modificados.add(c); let fin; const G_ = ya ? null : this.guardando = { L, fin: new Promise((ok) => (fin = ok)) }
    try { const Z = ya ? L.map((c) => [c, t.leerTrozo(c)]) : await t.leerTrozos(L), ok = await this.guardado.guardar(e, Z, lim_); if (ok && lim_) this.convertir = false; return ok } catch (x) { for (const c of L) this.terreno.tocados.add(c); console.warn('No se pudo guardar', x); return false } finally { if (G_) { this.guardando = null; fin() } }
  }
}
/** De los carteles de una máquina quedan grandes las dos acciones que más se usan ahí; las otras van juntas en un renglón chico */
function compactar(L) { const A = L.filter((q) => /^([A-Z]|Clic|Clic der\.)$/.test(q[0]) && q[2] !== ELIGE); if (A.length > 3) { const o = ['Q', 'T', 'E', 'X', 'R', 'Clic', 'Clic der.']; A.sort((a, b) => (a[2] === CHICA) - (b[2] === CHICA) || o.indexOf(a[0]) - o.indexOf(b[0])).forEach((q, i) => { if (i > 1) q[2] = CHICA }); return [...A, ...L.filter((q) => !A.includes(q))] } return L }
Object.defineProperties(Juego.prototype, Object.getOwnPropertyDescriptors(PASOS))
const juego = new Juego(); if (import.meta.env.DEV) window.juego = juego
juego.iniciar().catch((e) => { console.error(e); document.querySelector('#carga-ini').textContent = 'No se pudo abrir el juego: ' + (e.message || e) })
