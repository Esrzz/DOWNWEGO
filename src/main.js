import * as T from 'three'
import { Fisica, G, GR, R, PASO } from './fisica.js'
import { Terreno, ROCA, esMineral, trozoViejo } from './terreno.js'
import { MallaTerreno } from './malla-terreno.js'
import { crearMaterial, GRIETAS } from './material.js'
import { cargarModelos } from './modelos.js'
import { crearGalpon, enGalpon, limites } from './galpon.js'
import { Jugador, ALTO } from './jugador.js'
import { Mapa } from './mapa.js'
import { Carbon } from './carbon.js'
import { Carro } from './carro.js'
import { Antorcha, Paredes } from './antorcha.js'
import { Elevador } from './elevador.js'
import { Manos } from './manos.js'
import { Particulas } from './particulas.js'
import { Sonido } from './sonido.js'
import { Obra, valorDe } from './obra.js'
import { Interfaz } from './interfaz.js'
import { Guardado } from './guardado.js'
import { crearPost } from './post.js'
import { MINERALES, CARROS, OBRA, VENTAS, PALAS, TIERRA, CASCOS, porVez, LUGAR_CARRO, PENDIENTE, RED, topeDe, nivelDe, precioDe, abierto, capacidad, andar, alumbra, engrase, aliviado, agarre, cupoCarro, vision, herramienta } from './datos.js'
import { lim, suave } from './ruido.js'
import { Vestidor } from './vestidor.js'
import { Sombra } from './sombra.js'
import { leerOpciones, guardarOpciones, leerAspecto, guardarAspecto, canon, nombreTecla } from './opciones.js'
const ALCANCE = 2.5, COL = { tierra: '#6b452a', hondo: '#3d373b' }, TIPOS = ['pala', 'pico', 'pison', 'rastra']
/** Cómo trabaja cada herramienta: [nombre, sentido de la pendiente; null: sin guía]. La pala y el pico comparten el modo. */
const CAVAR = [['a nivel', 0], ['rampa que baja', -1], ['rampa que sube', 1], ['libre', null]], NIVELAR = [['piso plano', 0], ['rampa que sube', 1], ['rampa que baja', -1]], MODOS = { pala: CAVAR, pico: CAVAR, rastra: NIVELAR }
/** Cómo se acomodan los minerales que van en las manos: derecha, arriba, adelante (m) */
const PUÑADO = [[0, 0, 0], [0.19, 0.01, 0.04], [-0.19, 0.01, 0.04], [0.09, 0.17, 0.02], [-0.1, 0.17, 0.03], [0, 0.02, 0.2]]
const PARTES = Object.keys(OBRA)
/** Teclas que en pantalla completa no llegan al navegador: cerrar, abrir o cambiar pestañas. Alt+Tab y la tecla Windows siguen andando. */
const TRABADAS = ['Escape', 'KeyW', 'KeyT', 'KeyN', 'KeyQ', 'KeyR', 'KeyS', 'KeyD', 'KeyA', 'KeyE', 'KeyF', 'KeyP', 'KeyH', 'KeyJ', 'KeyL', 'KeyO', 'KeyU', 'F1', 'F5', 'F6', 'F11', ...Array.from({ length: 10 }, (_, i) => 'Digit' + i)]
/** Pruebas: con `npm run dev`, o agregando ?dev a la dirección de la versión publicada */
const DEV = import.meta.env.DEV || new URLSearchParams(location.search).has('dev')

class Juego {
  async iniciar() {
    this.guardado = new Guardado(); await this.guardado.abrir()
    const [f, partida] = await Promise.all([Fisica.crear(), this.guardado.leer().catch(() => null), cargarModelos(['pico', 'pala', 'pison', 'rastra', 'antorcha', ...CARROS.map((c) => c.modelo)])]); this.f = f; const s = partida?.estado
    this.op = leerOpciones(); this.aspecto = leerAspecto(); this.pantalla = 'menu'
    this.dev = DEV; this.e = { dinero: 0, ...Object.fromEntries(Object.keys(RED).map((k) => [k, 0])), ...s?.e }; this.llevo = []; const antes3 = s && s.version < 3; if (antes3) { const e = this.e; delete e.escalera; e.pico++; e.almacen ||= 1; e.cinta ||= 1; e.venta ||= 1 } // antes todos tenían pico, y las cintas y almacenes estaban abiertos
    const r = this.r = new T.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }); r.toneMapping = T.NoToneMapping; r.outputColorSpace = T.LinearSRGBColorSpace; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.info.autoReset = false; document.body.prepend(r.domElement)
    const es = this.escena = new T.Scene(); es.background = new T.Color('#020202'); es.fog = new T.FogExp2('#060403', 0.05); this.cam = new T.PerspectiveCamera(74, 1, 0.03, 60); es.add(this.cam)
    this.cielo = new T.HemisphereLight('#6a7ea6', '#4a3a2c', 0.62); es.add(this.cielo); const v = this.ojos = new T.PointLight('#929aa6', 0.32, 5, 1.6); v.position.set(0, 0.1, 0.1); this.cam.add(v) // vista acostumbrada a la oscuridad
    this.terreno = new Terreno(7); const vieja = s && s.version < 2, pasados = []; if (partida) for (const [c, q] of partida.trozos) { const d = vieja ? trozoViejo(c) : c; this.terreno.ponerTrozo(d, q, vieja && ((c / 12) | 0) % 6 === 0 ? 4 : 0); if (vieja) pasados.push(d) }
    const rampa = (p) => antes3 && p && p[1] < -0.1 && p[1] > -3.6 && p[0] > 0.1 && p[0] < 3.5 && p[2] > -3.8 && p[2] < 2.1; if (antes3) this.terreno.sinEscalera(new Terreno(7)); this.terreno.abrirPozo(this.e.plataforma, this.e.pozo, false); const cambiados = [...this.terreno.tocados]
    if (antes3) { if (rampa(s.jug.p)) s.jug.p = undefined; if (rampa(s.ant.p)) { s.ant.p = [0, 1, 0]; s.ant.enMano = true } if (rampa(s.carro?.p)) { s.carro.p = LUGAR_CARRO; s.carro.q = [0, 0, 0, 1] } if (s.mano === 'pico' && !this.e.pico) s.mano = 'pala' }
    this.mallas = new MallaTerreno(this.terreno, f, crearMaterial({ terreno: true })); this.mallas.todo(); es.add(this.mallas.grupo)
    this.galpon = this.hacerGalpon(); es.add(this.galpon.malla); this.elev = new Elevador(f, es); this.elev.cargar(s?.elev); this.elev.armar(this.e.plataforma, this.e.motor, this.e.pozo); this.elev.seguir()
    this.jug = new Jugador(f, this.terreno, this.cam, s?.jug?.p); this.jug.elev = this.elev; if (s?.jug) { this.jug.giro = s.jug.giro; this.jug.cabeceo = s.jug.cabeceo; if (s.jug.agachado) { this.jug.agachar(true); this.jug.baja = 0.62 } } this.manos = new Manos(this.cam); this.manos.poner(s?.mano || 'pala', herramienta(this.e, s?.mano || 'pala'))
    this.carbon = new Carbon(f, this.terreno, es); this.part = new Particulas(es, this.terreno); this.son = new Sonido(); this.ant = new Antorcha(es, this.cam, this.terreno); this.pared = new Paredes(es, this.terreno); this.pared.cupo(this.e.antorchas); for (const q of s?.pared || []) this.pared.poner(new T.Vector3(...q.p), { x: q.n[0], y: q.n[1], z: q.n[2] })
    this.casco = new T.SpotLight('#fff', 0, 10, 0.6, 0.65, 1.3); this.casco.position.set(0, 0.16, 0.05); this.casco.target.position.set(0, -0.12, -2); this.cam.add(this.casco, this.casco.target); this.lampara = new T.PointLight('#ffcf9a', 0, 14, 1.4); es.add(this.lampara)
    if (s?.ant) { this.ant.enMano = s.ant.enMano; this.ant.clavar(new T.Vector3(...s.ant.p), new T.Vector3(...s.ant.n)); this.ant.enMano = s.ant.enMano; this.antN = s.ant.n } else { this.antN = [0, 0, 1]; this.ant.clavar(new T.Vector3(0.45, 1.25, -2.92), new T.Vector3(0, 0, 1)) }
    if (s && !s.obra) this.correrAntorcha({ x0: -2.4, x1: 2.4, z0: -2.7, z1: 3.1 }) // el galpón de antes era más chico
    if (s?.carro) this.ponerCarro(s.carro.nivel, new T.Vector3(...s.carro.p), new T.Quaternion(...s.carro.q))
    this.mochila = (s?.mochila || []).map((q) => (typeof q === 'number' ? { kg: q, t: 1 } : q)); for (const p of s?.piezas || []) { const q = this.carbon.crear(p.kg, new T.Vector3(...p.p), null, new T.Quaternion(...p.q), p.t || 1); if (p.l && this.carro) { this.carbon.meter(q, this.carro); q.vuelo = 0 } }
    this.obra = new Obra(f, es); this.obra.mejorar(this.e); this.efectos(); this.obra.alCaer = (p) => this.son.aca(p, () => this.son.guarda(0.8)); if (s?.obra) this.obra.cargar(s.obra); else this.obra.poner('ventanilla', -3, -6, 0); const el = this.elev; el.alSalir = () => this.son.tope(this.lugarElev(), 0.6); el.alLlegar = () => { this.son.tope(this.lugarElev()); this.sucio = true } // la primera viene con el galpón
    this.carbon.demas = (pon) => this.obra.dibujar(this.acum / PASO, this.dt, pon); this.rumbo = 0; this.parte = 0
    this.golpes = []; this.ent = { x: 0, z: 0 }; this.tecla = new Set(); this.jugando = false; this.acum = 0; this.reloj = 0; this.mdx = this.mdy = 0; this.sigue = !!s; this.dt = 0; this.sugerido = { ...s?.sugerido }
    this.vLleva = new T.Vector3(); this.qLleva = new T.Quaternion(); this.vLocal = new T.Vector3(); this.modos = { cavar: 0, nivelar: 0, ...s?.modos }; this.guia = this.crearGuia(); es.add(this.guia)
    const son = this.son; this.jug.alPisar = (k) => son.paso(k, this.suelo()); this.jug.alCaer = (k) => son.aterriza(k, this.suelo()); this.jug.alSaltar = () => son.salto()
    this.carbon.alMeter = (p) => son.caida(this.carro.pose.p, 0.45, true); this.carbon.alRebalsar = () => this.avisoLleno(); this.carbon.alChocar = (p, k) => son.caida(p.pose.p, k, p.pose.p.y > -0.3)
    this.post = crearPost(r, es, this.cam); this.escala = 1; addEventListener('resize', () => this.medir())
    this.vest = new Vestidor(this.galpon.malla, this.elev.vista())
    // Silueta del jugador: no se ve, pero hace sombra cuando la antorcha queda clavada
    this.sombra = new Sombra(es); this.vestir(this.aspecto)
    this.mapa = new Mapa(this, document.querySelector('#plano'), document.querySelector('#brujula')); this.ui = new Interfaz(this); this.controles(); this.aplicar(); this.f.mundo.step(); this.avanzar(1 / 60); this.dibujar('juego'); this.vest.actualizar(9)
    const de0 = sessionStorage.getItem('nueva'); sessionStorage.removeItem('nueva'); de0 ? this.ui.vestidor(true) : this.ui.pantalla('menu'); this.dibujar(); document.querySelector('#cargando').hidden = true
    if (!this.guardado.db) this.ui.aviso('Este navegador no permite guardar: la partida se pierde al cerrar'); this.ultimo = performance.now(); r.setAnimationLoop((t) => this.cuadro(t)); this.terreno.tocados.clear(); for (const c of cambiados) this.terreno.tocados.add(c); if (vieja) { this.convertir = true; for (const c of pasados) this.terreno.tocados.add(c) } // partida de antes: se vuelve a guardar entera en los lugares nuevos
  }
  /** Cambia el aspecto en todos lados: portada, manos y sombra */
  vestir(A) { this.aspecto = A; guardarAspecto(A); this.vest.vestir(A); this.manosViejas = true }
  vestirManos() { if (!this.manosViejas) return; this.manosViejas = false; const A = this.aspecto; this.manos.vestir(A); this.ant.brazo.vestir(A); this.sombra.vestir(A) }
  /** Aplica las opciones */
  aplicar() {
    const o = this.op, u = this.post.final.uniforms; guardarOpciones(o); this.cam.fov = o.fov; this.son.volumen(o.vol, o.volE, o.volA, o.volM); document.documentElement.style.setProperty('--hud', o.hud); this.jug.vaiven = o.vaiven ? 1 : 0; this.escala = 1; this.verFps = o.fps
    u.exp.value = 1.25 * o.brillo; u.con.value = o.contraste; u.sat.value = o.color; u.gra.value = +o.grano; u.vin.value = +o.vineta
    this.post.muestras({ no: 0, x2: 2, x4: 4 }[o.suavizado]); this.post.brillo.enabled = o.resplandor !== 'no'; this.post.brillo.strength = o.resplandor === 'suave' ? 0.2 : 0.42; this.part.cantidad({ pocas: 0.45, normales: 1, muchas: 1.55 }[o.particulas])
    const s = { no: 0, bajas: 512, medias: 1024, altas: 2048 }[o.sombras]; for (const l of [this.ant.luz, this.vest.luz]) { l.castShadow = s > 0; if (s && l.shadow.mapSize.x !== s) { l.shadow.mapSize.set(s, s); l.shadow.map?.dispose(); l.shadow.map = null } }
    this.medir()
  }
  /** Entra o sale de pantalla completa. Solo ahí el navegador deja trabar Ctrl+W y similares. */
  completa(si) { const d = document; if (!d.fullscreenEnabled || si === !!d.fullscreenElement) return; this.tCompleta = performance.now(); try { (si ? d.documentElement.requestFullscreen({ navigationUI: 'hide' }) : d.exitFullscreen())?.catch(() => {}) } catch { /* sigue en ventana */ } }
  medir() { const w = innerWidth, h = innerHeight, d = Math.min(devicePixelRatio, 1.5) * this.op.res * this.escala; this.vest.medir(w, h); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.r.setPixelRatio(d); this.r.setSize(w, h, false); this.post.c.setPixelRatio(d); this.post.c.setSize(w, h); this.alto = h * d }
  ponerCarro(n, p, q) { this.carro = new Carro(this.f, this.escena, n, p || new T.Vector3(...LUGAR_CARRO), q || 0.35); this.carro.chocar(false); this.e.carro = n + 1; this.ajustarCarro(); this.carro.alCortar = () => { this.son.sogaCorta(); this.ui.aviso('Se te escapó la soga', true) }; this.carro.alGolpe = (k) => this.son.carroGolpe(this.carro.pose.p, k, this.carro.nivel === 2) }
  get enCasa() { return enGalpon(this.jug.pose.p) }
  get enMano() { return this.llevo[0] || null }
  ajustarCarro() { const c = this.carro, e = this.e; if (c) { c.liviano = engrase(e); c.alivio = aliviado(e); c.agarre = agarre(e); c.cupo = cupoCarro(e) } }
  hacerGalpon() { const e = this.e; this.galpon = crearGalpon(this.f, e.galpon, e.plataforma, e.suelo, e.luces); return this.galpon }
  lugarElev() { const e = this.elev; return { x: e.cx, y: e.y + 0.4, z: 0 } }
  /** ¿Se tiene la herramienta? La pala siempre */
  tiene(t) { return t === 'pala' || this.e[t] > 0 }
  pisoMadera() { const p = this.jug.pies; return p.y > -0.2 || this.elev.lleva(this.jug.pose.p) || (p.z > this.elev.P.z0 - 0.6 && p.z < this.elev.P.z1 && p.x > this.elev.P.x0 && p.x < this.elev.P.x1) }

  /** Qué se pisa, para el sonido. A partir de los 16 m la tierra es pizarra. */
  suelo() { return this.pisoMadera() ? 'madera' : this.jug.pies.y < -16 ? 'piedra' : 'tierra' }

  // ---------- Entrada ----------
  controles() {
    const d = document, el = this.r.domElement; this.atajos(); for (const n of ['pointerdown', 'keydown']) d.addEventListener(n, () => this.son.iniciar(), { once: true, capture: true }) // la música de la portada: el navegador pide un toque antes
    for (const n of ['keydown', 'keyup']) d.addEventListener(n, (e) => { if (e.code === 'Escape') this.esc = n === 'keydown' ? performance.now() : 0 }, true)
    d.addEventListener('pointerlockchange', () => { this.ui.ver('#captura', false); if (d.pointerLockElement !== el && this.jugando && !this.enBanco) { if ((performance.now() - (this.tCompleta || -9e9) < 1500 && this.op.completa) || this.recien()) this.capturar(); else this.pausar() } else if (d.pointerLockElement === el && (!this.jugando || this.enBanco)) d.exitPointerLock() })
    d.addEventListener('mousemove', (e) => { if (!this.activo()) return; if (Math.abs(e.movementX) > 400 || Math.abs(e.movementY) > 400) return; const k = 0.0021 * this.op.sens; this.jug.mirar(e.movementX * k, e.movementY * k * (this.op.invertir ? -1 : 1)); this.mdx += e.movementX * k; this.mdy += e.movementY * k })
    d.addEventListener('mousedown', (e) => { if (!this.activo()) { if (this.jugando && !this.enBanco) this.capturar(); return } if (this.armando) { if (e.button === 0) this.colocar(true); if (e.button === 2) this.sacarParte(); return } if (e.button === 0) { this.apreta = true; this.plano = null } if (e.button === 2) { this.apreta2 = true; if (!this.enMano) this.cambiarModo() } if (e.button === 0 && this.enMano) { this.tirar(4.5); this.apreta = false } })
    d.addEventListener('mouseup', (e) => { if (e.button === 0) { this.apreta = false; this.trazo = null } if (e.button === 2) this.apreta2 = false }); d.addEventListener('contextmenu', (e) => e.preventDefault())
    d.addEventListener('wheel', (e) => { if (!this.activo()) return; if (this.armando) { this.parte = (this.parte + (e.deltaY > 0 ? 1 : 2)) % 3; this.trazo = null; return } if (this.mira?.tipo === 'elevador' && this.mira.dentro && this.elev.L.length > 2) { this.elev.elegir(e.deltaY > 0 ? 1 : -1); return this.son.boton() } const L = TIPOS.filter((t) => this.tiene(t)); if (L.length < 2) return; this.elegir(L[(L.indexOf(this.quiere || this.manos.tipo) + (e.deltaY > 0 ? 1 : L.length - 1)) % L.length]) }, { passive: true })
    d.addEventListener('keydown', (e) => { if (e.code === 'F3') { e.preventDefault(); this.verFps = this.op.fps = !this.verFps; guardarOpciones(this.op); return } if (e.repeat) return; if (this.enBanco) { if (e.code === 'Escape' || e.code === 'F2' || (canon(this.op, e.code) === 'KeyE' && e.target.tagName !== 'INPUT') || (this.ui.actual === 'mapa' && canon(this.op, e.code) === 'KeyM')) this.cerrarBanco(); return } if (!this.jugando) { if (e.code === 'Escape' && !this.ui.atras() && this.pantalla === 'pausa' && performance.now() - this.tPausa > 250) this.jugar(); return } if (e.code === 'Escape') return this.armando ? this.armar(false) : this.pausar(); if (e.code === 'F2' && this.dev) return this.abrirBanco('dev'); const c = canon(this.op, e.code); if (!c || !this.activo()) return; this.tecla.add(c); this.pulsar(c) })
    d.addEventListener('keyup', (e) => this.tecla.delete(canon(this.op, e.code))); addEventListener('blur', () => { this.tecla.clear(); this.apreta = this.apreta2 = false }); d.addEventListener('visibilitychange', () => { if (d.hidden) { if (this.jugando && !this.enBanco) this.pausar(); else this.guardar() } }); addEventListener('pagehide', () => { if (this.sigue) this.guardar() })
  }
  /** Atajos del navegador que cortan la partida: cerrar, recargar, buscar, guardar la página, zoom, volver atrás */
  atajos() {
    const d = document, no = (e) => e.preventDefault(), dentro = () => this.pantalla !== 'menu'
    addEventListener('keydown', (e) => {
      if (e.code === 'F11') { no(e); if (!e.repeat) { const v = !d.fullscreenElement; this.op.completa = v; guardarOpciones(this.op); this.completa(v) } return }
      if (e.altKey && e.code !== 'F4' && e.code !== 'Tab') return no(e); if (e.ctrlKey || e.metaKey) { if (dentro() || !['KeyR', 'KeyC', 'KeyW', 'KeyT', 'KeyN'].includes(e.code)) no(e); return }
      if (['F1', 'F2', 'F6', 'F7', 'F10', 'ContextMenu', 'AltLeft', 'AltRight'].includes(e.code) || (dentro() && e.code === 'F5') || (this.jugando && ['Tab', 'Space', 'Backspace', 'Slash', 'Quote', 'PageUp', 'PageDown', 'Home', 'End'].includes(e.code))) no(e)
    }, true)
    addEventListener('wheel', (e) => { if (e.ctrlKey) no(e) }, { passive: false }); for (const n of ['mousedown', 'mouseup', 'auxclick']) addEventListener(n, (e) => { if (e.button === 1 || e.button > 2) no(e) }, true); addEventListener('dragstart', no)
    d.addEventListener('fullscreenchange', () => { const si = !!d.fullscreenElement; si ? navigator.keyboard?.lock?.(TRABADAS).catch(() => {}) : navigator.keyboard?.unlock?.(); if (!si && this.jugando && !this.enBanco && !this.recien()) this.pausar() })
    // En ventana, Ctrl+W no se puede trabar: guarda y pide confirmar antes de cerrar
    addEventListener('beforeunload', (e) => { if (!this.jugando || this.borrando) return; this.guardar(); no(e); e.returnValue = '' })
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
  jugar() { this.son.iniciar(); this.jugando = true; this.pantalla = 'juego'; this.sigue = true; this.ui.pantalla(null); document.activeElement?.blur?.(); this.capturar(); if (this.op.completa && !this.sinCaptura) this.completa(true) /* primero el mouse: la pantalla completa gasta el permiso del clic */; this.vestirManos() }
  pausar() { if (!this.jugando) return; this.jugando = false; document.exitPointerLock?.(); this.son.panel(false); this.pantalla = 'pausa'; this.tPausa = performance.now(); this.tecla.clear(); this.apreta = this.apreta2 = false; this.ui.ver('#captura', false); this.ui.pantalla('pausa'); this.son.callar(); this.ui.txt('#guardado', 'Guardando…'); this.guardar().then((si) => this.ui.txt('#guardado', si ? 'Partida guardada' : 'No se pudo guardar la partida')) }
  alMenu() { this.pantalla = 'menu'; this.son.tema(0); this.ui.pantalla('menu') }
  pulsar(c) {
    if (c === 'KeyM') return this.abrirBanco('mapa'); if (c === 'KeyC') this.gacho = !this.gacho
    if (c === 'KeyB') return this.armar(!this.armando)
    if (this.armando) { const i = ['Digit1', 'Digit2', 'Digit3'].indexOf(c); if (i >= 0) { this.parte = i; this.trazo = null; this.son.boton() } if (c === 'KeyR') { this.rumbo = (this.rumbo + 1) % 4; this.trazo = null; this.son.boton() } if (c !== 'KeyF') return }
    if (c === 'KeyR' && this.mira?.tipo === 'obra' && this.mira.o.tipo === 'almacen') { this.retirar(this.mira.o); this.repetir = 0.3 }
    const n = TIPOS[['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(c)]; if (n && this.tiene(n)) this.elegir(n)
    if (c === 'KeyF') this.usarAntorcha(); if (c === 'KeyG') this.usarPared(); if (c === 'KeyE') { this.usar(); this.repetir = 0.3 }
  }
  /** Si está en medio de un golpe, cambia apenas termina */
  elegir(t) { this.quiere = null; if (this.manos.tipo === t) return; if (this.manos.ocupada) { this.quiere = t; return } this.manos.poner(t, herramienta(this.e, t)); this.son.empunar(t) }

  // ---------- Mirar y usar ----------
  get mochilaKg() { return this.mochila.reduce((a, b) => a + b.kg, 0) }
  ojo() { return { o: this.cam.getWorldPosition(new T.Vector3()), d: this.cam.getWorldDirection(new T.Vector3()) } }
  mirarA() {
    const { o, d } = this.ojo(), obj = this.f.rayo(o, d, ALCANCE, G.FIJO | G.CARRO | (this.enMano ? 0 : G.PIEZA) | G.CARGA), tope = obj ? obj.d : ALCANCE; let mejor = null, ang = 0.16
    if (!this.enMano) for (const p of this.carbon.lista) { if (p.carro) continue; const x = p.pose.p.x - o.x, y = p.pose.p.y - o.y, z = p.pose.p.z - o.z, L = Math.hypot(x, y, z); if (L > ALCANCE || L > tope + 0.45) continue; const a = Math.acos(lim((x * d.x + y * d.y + z * d.z) / L, -1, 1)) - 0.09 / L; if (a < ang) { ang = a; mejor = p } }
    const hacia = (q, max, abre) => { const v = q.clone().sub(o), L = v.length(); return L < max && v.angleTo(d) < abre && L < tope + 0.9 }
    if (!this.ant.enMano && hacia(this.ant.boca, 2.7, 0.2)) return { tipo: 'antorcha' }
    const par = this.pared.lista.find((q) => hacia(q.boca, 2.7, 0.2)); if (par) return { tipo: 'pared', q: par }
    const directa = obj && !this.enMano && this.carbon.porCol.get(obj.col.handle); if (directa && !directa.carro) return { tipo: 'pieza', p: directa }
    const parte = obj && this.obra.porCol.get(obj.col.handle); if (parte) return { tipo: 'obra', o: parte }
    if (obj?.col.parent() && this.carro && obj.col.parent().handle === this.carro.cuerpo.handle) return { tipo: 'carro' }
    if (mejor) return { tipo: 'pieza', p: mejor }
    if (hacia(this.galpon.banco, 2.3, 0.5)) return { tipo: 'banco' }
    return this.miraElev(o, d)
  }
  /** Sobre la plataforma, o frente a una tranquera cerrada */
  miraElev(o, d) {
    const e = this.elev, p = this.jug.pose.p; if (e.anda || e.mete) return null; if (e.lleva(p)) return { tipo: 'elevador', dentro: true }
    for (const q of e.P_) if (q.cerrada && Math.abs(p.y - 0.78 - q.y) < 1 && Math.hypot(e.cx - p.x, q.z - p.z) < 2.2) { const x = e.cx - o.x, z = q.z - o.z, l = Math.hypot(x, z); if ((x * d.x + z * d.z) / (l * (Math.hypot(d.x, d.z) || 1)) > 0.6) return { tipo: 'elevador', piso: q.n } } return null
  }
  viajar(m) {
    const e = this.elev; if (!m.dentro) { this.son.campana(e.P_[m.piso].campana); const no = e.ir(m.piso, this.carro, false); if (no && no !== 'ya') this.ui.aviso(no, true); return }
    const no = e.ir(e.destino, this.carro, true); if (no && no !== 'ya') { this.son.no(); this.ui.aviso(no, true) } else if (!no) { this.son.boton(); if (e.destino) this.sugerido.bajar = true }
  }
  usar() {
    const m = this.mira, o = m?.tipo === 'obra' && m.o; if (o && this.fuente(o)) return this.depositar(o); if (m?.tipo === 'elevador') return this.viajar(m)
    if (m?.tipo === 'carro' && (this.enMano || (this.mochila.length && !this.carro.lleno && !this.carro.tirando))) return this.cargar()
    if (this.enMano && m?.tipo !== 'banco') return this.tirar(0)
    if (this.carro?.tirando && m?.tipo !== 'banco') { this.carro.soltar(); return this.son.sogaSuelta() }
    if (!m) return
    if (m.tipo === 'pieza') this.juntar(m.p); if (m.tipo === 'carro') { this.carro.agarrar(this.jug); this.son.sogaToma() } if (m.tipo === 'antorcha') this.usarAntorcha(); if (m.tipo === 'pared') this.usarPared(); if (m.tipo === 'banco') this.abrirBanco()
    if (o && o.tipo !== 'cinta') { this.son.no(); this.ui.aviso('Traé mineral en la mano, en la mochila o en el carro.', true) }
  }
  /** Junta el mineral apuntado y los de al lado, hasta lo que se puede por vez */
  juntar(p) {
    const cap = capacidad(this.e), n = porVez(this.e), a = p.pose.p, L = [p]; if (n > 1) L.push(...this.carbon.lista.filter((q) => q !== p && q.cuerpo && q.pose.p.distanceTo(a) < 0.95).sort((u, v) => u.pose.p.distanceTo(a) - v.pose.p.distanceTo(a)).slice(0, n - 1))
    let g = 0; for (const q of L) if (this.mochilaKg + q.kg <= cap + 1e-6) { this.mochila.push({ kg: q.kg, t: q.tipo }); this.carbon.quitar(q); g++ }
    if (g) return this.son.agarrar(); cap ? this.son.llena() : this.son.agarrar()
    for (const q of L) { this.llevo.push(q); q.cuerpo.wakeUp(); q.cuerpo.setAngularDamping(8) } if (cap && !this.avisoMochila) { this.avisoMochila = true; this.ui.aviso('No entra más. Vaciala en el carro o en un almacén.') }
  }
  /** Acomoda en el carro lo que se lleva en la mano o, si no hay, en la mochila */
  cargar() {
    const c = this.carro; if (c.lleno) { this.son.no(); return this.avisoLleno() } let g = 0
    for (let n = porVez(this.e); n > 0 && !c.lleno; n--) {
      let p; if (this.llevo.length) { p = this.llevo.pop(); if (p.fuera || !p.cuerpo) continue } else if (this.mochila.length) { const u = this.mochila.at(-1), [a, b] = PUÑADO[n - 1]; p = this.carbon.crear(u.kg, this.cam.localToWorld(new T.Vector3(0.1 + a, -0.4 + b, -0.5)), null, null, u.t); if (!p) break; this.mochila.pop() } else break
      this.carbon.meter(p, c, 0.28 + g++ * 0.05)
    }
    if (g) { this.son.agarrar(); this.sucio = true }
  }
  avisoLleno() { if (this.reloj - (this.tLleno ?? -9) < 4) return; this.tLleno = this.reloj; this.ui.aviso(`El carro está lleno: entran ${this.carro.cupo} minerales`, true) }
  tirar(v) {
    const L = this.llevo, { d } = this.ojo(), w = this.jug.vel, k = v ? 1 : 0.3; this.llevo = []
    for (const p of L) { if (p.fuera || !p.cuerpo) continue; p.cuerpo.setAngularDamping(1.6); p.cuerpo.setLinvel({ x: d.x * v + w.x * k, y: d.y * v + (v ? 0.6 : 0), z: d.z * v + w.z * k }, true) }
  }
  vaciar(dt) {
    this.pausaQ = (this.pausaQ || 0) - dt; if (!this.tecla.has('KeyQ') || !this.mochila.length || this.pausaQ > 0) return; this.pausaQ = 0.11; if (this.mira?.tipo === 'carro') { if (this.carro.lleno) this.avisoLleno(); else if (!this.enMano) this.cargar(); return }
    const { o, d } = this.ojo(), r = this.f.rayo(o, d, 1.2, G.FIJO | G.CARRO), L = Math.max(0.35, (r ? r.d : 1.1) - 0.2), w = this.jug.vel, c = this.cam.matrixWorld.elements
    for (let i = 0, n = porVez(this.e); i < n && this.mochila.length; i++) { const [a, b, e] = PUÑADO[i], p = { x: o.x + d.x * (L + e * 0.5) + c[0] * a + c[4] * b, y: o.y + d.y * (L + e * 0.5) + c[1] * a + c[5] * b, z: o.z + d.z * (L + e * 0.5) + c[2] * a + c[6] * b }, u = this.mochila.at(-1); if (!this.carbon.crear(u.kg, p, { x: d.x * 0.8 + w.x, y: d.y * 0.8, z: d.z * 0.8 + w.z }, null, u.t)) break; this.mochila.pop(); if (!i) this.son.piedra(0.5) }
  }
  usarAntorcha() {
    const a = this.ant; if (!a.enMano) { const L = a.pos.distanceTo(this.jug.pose.p); if (this.mira?.tipo === 'antorcha' || L < 1.6) { a.enMano = true; this.son.antorcha(); this.sugerido.antorcha = true } else { this.son.no(); this.ui.aviso(L < 4 ? 'Acercate a la antorcha para tomarla' : `La antorcha está a ${Math.round(L)} m. Acercate para tomarla`, true) } return }
    const q = this.apoyo(); if (!q) return; a.clavar(q.p, q.n); this.antN = [q.n.x, q.n.y, q.n.z]; this.son.clavar()
  }
  /** Dónde queda clavada una antorcha si se la pone adonde se mira, o null */
  apoyo() {
    const { o, d } = this.ojo(); let r = this.f.rayo(o, d, 2.3, G.FIJO); if (!r) { const q = o.clone().addScaledVector(d, 0.9); r = this.f.rayo(q, { x: 0, y: -1, z: 0 }, 4, G.FIJO) } if (!r) return this.ui.aviso('No hay dónde clavarla', true), null; if (this.elev.esMesa(r.col)) return this.ui.aviso('En la plataforma no queda firme', true), null
    const n = r.n, s = Math.sign(-(n.x * d.x + n.y * d.y + n.z * d.z)) || 1, N = Math.abs(n.y) > 0.98 ? { x: n.x, y: Math.abs(n.y), z: n.z } : { x: n.x * s, y: n.y * s, z: n.z * s }, techo = N.y < -0.5
    return { p: new T.Vector3(r.p.x + N.x * 0.03, r.p.y + N.y * 0.03 - (techo ? 0.5 : N.y > 0.7 ? 0.09 : 0.12), r.p.z + N.z * 0.03), n: techo ? { x: 0, y: 1, z: 0 } : N }
  }
  /** Clava una antorcha de pared, o recupera la que se mira */
  usarPared() {
    const m = this.mira, L = this.pared, n = this.e.antorchas; if (m?.tipo === 'pared') { L.sacar(m.q); this.sucio = true; return this.son.antorcha() }
    if (L.lista.length >= n) { this.son.no(); return this.ui.aviso(n ? 'Ya clavaste todas. Con la misma tecla podés sacar una y moverla.' : 'Las antorchas de pared se compran en el árbol de mejoras', true) }
    const q = this.apoyo(); if (!q) return; L.poner(q.p, q.n); this.son.clavar(); this.sucio = true
  }
  cuidarAntorcha() { // si le cavaron el apoyo, cae hasta el próximo suelo
    for (const q of [...this.pared.lista]) if (q.p.y < -0.3 && this.terreno.valor(q.p.x - q.n[0] * 0.12, q.p.y - q.n[1] * 0.12, q.p.z - q.n[2] * 0.12) > 0.15) { this.pared.sacar(q); this.ui.aviso('Una antorcha de pared perdió el apoyo: la tenés de nuevo') }
    const a = this.ant; if (a.enMano || a.pos.y > -0.3) return; const n = this.antN, q = a.pos; if (this.terreno.valor(q.x - n[0] * 0.12, q.y - n[1] * 0.12, q.z - n[2] * 0.12) < 0.1 && this.terreno.valor(q.x, q.y + 0.3, q.z) > 0) return
    const r = this.f.rayo({ x: q.x + n[0] * 0.15, y: q.y + 0.25, z: q.z + n[2] * 0.15 }, { x: 0, y: -1, z: 0 }, 15, G.FIJO); if (r) { a.clavar(new T.Vector3(r.p.x, r.p.y - 0.06, r.p.z), { x: 0, y: 1, z: 0 }); this.antN = [0, 1, 0] } else a.enMano = true
  }
  libre() { return (x, y, z) => Math.min(this.jug.distancia(x, y, z), this.carro ? this.carro.distancia(x, y, z) : 9) }

  // ---------- Rescate ----------
  /** ¿Está libre el piso del galpón para algo de medio ancho a y medio largo b? */
  libreEn(x, z, a, b, giro = 0) { const m = this.galpon.medidas; if (x - a < m.x0 || x + a > m.x1 || z - b < m.z0 || z + b > m.z1) return false; const P = this.elev.P; if (x + a > P.x0 - 0.2 && z - b < P.z1 + 0.2 && z + b > P.z0 - 0.2) return false; return !this.f.mundo.intersectionWithShape({ x, y: 0.75, z }, { x: 0, y: Math.sin(giro / 2), z: 0, w: Math.cos(giro / 2) }, new R.Cuboid(a, 0.6, b), undefined, GR.jugador, this.jug.col) }
  /** El lugar libre más cercano a (x, z), o la entrada del elevador, que nunca se tapa */
  sitio(x, z, a, b) { const m = this.galpon.medidas; let mejor = null, d = 1e9; for (let u = m.x0 + a; u <= m.x1 - a; u += 0.25) for (let w = m.z0 + b; w <= m.z1 - b; w += 0.25) { const L = Math.hypot(u - x, w - z); if (L < d && this.libreEn(u, w, a, b)) { d = L; mejor = [u, w] } } return mejor || [1.6, 2] }
  get puedeVolver() { return this.jug.pies.y < -0.6 }
  get puedeTraer() { return !!this.carro && !this.carroEnGalpon() }
  /** Sube al galpón con la antorcha y las manos vacías: lo juntado queda en el lugar. Devuelve por qué no se pudo, o ''. */
  volver() {
    if (this.carbon.lista.length + this.mochila.length > 490) return 'Hay demasiado mineral suelto en la mina para dejar el tuyo'; if (this.carro?.tirando) this.carro.soltar(); this.tirar(0); const p = this.jug.pose.p
    this.mochila.forEach((u, n) => this.carbon.crear(u.kg, { x: p.x + ((n % 3) - 1) * 0.12, y: p.y - 0.35 + (n / 9 | 0) * 0.12, z: p.z + (((n / 3) | 0) % 3 - 1) * 0.12 }, null, null, u.t)); this.mochila = []
    const [x, z] = this.sitio(0.2, 2, 0.3, 0.3); this.jug.agachar(false); this.jug.mover({ x, y: ALTO / 2 + 0.05, z }); this.jug.agachar(false); this.gacho = false; this.jug.ojoY = undefined; this.ant.enMano = true; this.jug.giro = 0; this.jug.cabeceo = -0.05; this.ultPlano = this.plano = null; this.son.panel(true); this.sucio = true; return ''
  }
  /** Trae el carro vacío al galpón. La carga queda donde estaba. */
  traerCarro() {
    const c = this.carro; c.soltar(); for (const q of [...c.carga]) this.carbon.sacarDelCarro(q); const [x, z] = this.sitio(LUGAR_CARRO[0], LUGAR_CARRO[2], c.d.ancho / 2 + 0.06, c.d.largo / 2 + 0.06), b = c.cuerpo
    b.setTranslation({ x, y: 0.08, z }, true); b.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true); b.setLinvel({ x: 0, y: 0, z: 0 }, true); b.setAngvel({ x: 0, y: 0, z: 0 }, true); c.pose.leer(b); c.pose.leer(b); c.rapidez = 0; c.chocar(false); this.sucio = true
  }

  // ---------- Pisos y rampas ----------
  /** Clase de modo de la herramienta en mano, o null */
  get claseModo() { const t = this.manos.tipo; return t === 'rastra' ? 'nivelar' : t === 'pala' || t === 'pico' ? 'cavar' : null }
  get modo() { const c = this.claseModo; return c ? MODOS[this.manos.tipo][this.modos[c]] : null }
  cambiarModo() { const c = this.claseModo; if (!c) return; this.modos[c] = (this.modos[c] + 1) % MODOS[this.manos.tipo].length; this.plano = this.ultPlano = null; this.verModo = 2.6; this.sugerido['modo' + c] = true; this.son.boton() }
  /** Altura del piso bajo los pies: la segunda más baja de cinco, así un pozo o el borde de una pared no la corren */
  pisoAca() { const p = this.jug.pies, L = []; for (const [x, z] of [[0, 0], [0.2, 0], [-0.2, 0], [0, 0.2], [0, -0.2]]) { const r = this.terreno.rayo({ x: p.x + x, y: p.y + 0.7, z: p.z + z }, { x: 0, y: -1, z: 0 }, 1.6); if (r) L.push(r.p.y) } return L.length ? L.sort((a, b) => a - b)[Math.min(1, L.length - 1)] : p.y - 0.02 }
  /** Plano que siguen las herramientas: nace en el piso bajo los pies, al apretar, y no cambia hasta soltar.
      Si uno sigue parado sobre el plano anterior, lo continúa: así un camino hecho por partes queda parejo. */
  anclar(s = this.modo?.[1] ?? 0) {
    const p = this.jug.pies, y = this.pisoAca(), g = this.jug.giro, dx = -Math.sin(g), dz = -Math.cos(g), u = this.ultPlano; s *= PENDIENTE
    if (u && u.s === s && (!s || u.dx * dx + u.dz * dz > 0.93)) { const h = this.altoDe(u)(p.x, p.z); if (h !== null && Math.abs(h - y) < 0.24) return u }
    return { x: p.x, y, z: p.z, dx, dz, s }
  }
  altoDe(q) { return (x, z) => { if (!q.s) return q.y; const a = (x - q.x) * q.dx + (z - q.z) * q.dz; return a < -0.05 ? null : q.y + a * q.s } }
  /** Piso que respeta la pala: nada por debajo del plano. Para bajar a pique hay que mirar bien al suelo o usar el modo libre. */
  pisoCava(t, q) { const m = this.modo; if (!m || m[1] === null || !q || t.p.y > -0.3) return null; const f = this.altoDe(q), piso = (x, z) => f(x, z) ?? q.y; if (!m[1] && this.jug.cabeceo < -0.95 && t.p.y < q.y + 0.15) return null; return piso }
  /** Hacia dónde va la palada ancha: contra una pared va derecha, así el corte llega parejo del piso para arriba. null: palada redonda */
  caraDe(t, d) { if (!this.modo || this.modo[1] === null) return null; const l = Math.hypot(d.x, d.z); return Math.abs(t.n.y) > 0.8 || l < 0.35 ? d : { x: d.x / l, y: 0, z: d.z / l } }
  /** El relleno tapa pozos hasta quedar a la altura de los pies. En paredes y pisos parejos suma sin tope. */
  techoRelleno(t, q) { if (t.p.y > q.y - 0.05 && !q.tapa) return null; q.tapa = true; return () => q.y }
  /** Aro que muestra dónde trabaja la herramienta y a qué altura queda el piso */
  crearGuia() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(49 * 3 + 9), 3)); const i = []; for (let k = 0; k < 48; k++) i.push(k, k + 1); i.push(49, 50, 50, 51); g.setIndex(i); const m = new T.LineSegments(g, new T.LineBasicMaterial({ color: '#ffc873', transparent: true, opacity: 0.55, depthTest: false, fog: false })); m.frustumCulled = m.visible = false; m.renderOrder = 5; return m }
  verGuia() {
    const g = this.guia, tipo = this.manos.tipo; g.visible = false; if (!this.op.guia || this.enMano || this.armando || !this.activo()) return; const { o, d } = this.ojo(), t = this.terreno.rayo(o, d, ALCANCE); if (!t || t.p.y > -0.3 || t.material === ROCA || (tipo !== 'rastra' && this.mira?.tipo)) return
    const q = ((this.apreta || this.apreta2) && this.plano) || this.anclar(), D = this.manos.d, a = g.geometry.attributes.position
    if (tipo !== 'rastra') {
      if (esMineral(t.material) && tipo !== 'pison') return; const piso = tipo === 'pison' ? null : this.pisoCava(t, q), techo = tipo === 'pison' ? this.techoRelleno(t, { ...q }) : null, n = t.n, R = D.radio * (tipo === 'pison' ? 0.92 : this.modo[1] === null ? 0.95 : 1.32), ux = Math.abs(n.y) > 0.9 ? 1 : n.z, uz = Math.abs(n.y) > 0.9 ? 0 : -n.x, l = Math.hypot(ux, uz) || 1, u = [ux / l, 0, uz / l], w = [n.y * u[2], n.z * u[0] - n.x * u[2], -n.y * u[0]]
      for (let i = 0; i <= 48; i++) { const c = Math.cos(i / 48 * 6.2832) * R, s = Math.sin(i / 48 * 6.2832) * R, x = t.p.x + u[0] * c + w[0] * s + n.x * 0.03, z = t.p.z + u[2] * c + w[2] * s + n.z * 0.03; let y = t.p.y + w[1] * s + n.y * 0.03; if (piso) y = Math.max(y, piso(x, z) + 0.01); if (techo) y = q.y + 0.01; a.setXYZ(i, x, y, z) }
      for (let i = 49; i < 52; i++) a.setXYZ(i, a.getX(0), a.getY(0), a.getZ(0)); g.material.opacity = 0.34
    } else {
      const f = this.altoDe(q), R = D.radio * 0.86, pon = (i, x, z) => { let y = f(x, z); if (y === null) { const k = (x - q.x) * q.dx + (z - q.z) * q.dz; x -= q.dx * k; z -= q.dz * k; y = q.y } a.setXYZ(i, x, y + 0.02, z) }
      for (let i = 0; i <= 48; i++) pon(i, t.p.x + Math.cos(i / 48 * 6.2832) * R, t.p.z + Math.sin(i / 48 * 6.2832) * R)
      const L = R * 0.55, px = q.dz * L * 0.35, pz = -q.dx * L * 0.35; pon(49, t.p.x + px, t.p.z + pz); pon(50, t.p.x + q.dx * L * 0.5, t.p.z + q.dz * L * 0.5); pon(51, t.p.x - px, t.p.z - pz); g.material.opacity = 0.55
    }
    a.needsUpdate = true; g.visible = true
  }

  // ---------- Golpes ----------
  golpear(secundario) { if (!this.manos.ocupada && !this.plano) this.plano = this.ultPlano = this.anclar(); if (this.manos.golpear(() => this.pegar(secundario))) this.son.aire() }
  pegar(secundario) {
    const { o, d } = this.ojo(), t = this.terreno.rayo(o, d, ALCANCE), obj = this.f.rayo(o, d, ALCANCE, G.FIJO | G.CARRO), cam = this.jug.golpeCam, D = this.manos.d, tipo = this.manos.tipo
    if (obj && (!t || obj.d < t.d - 0.12)) { if (this.mallasTiene(obj.col)) { /* terreno recién cambiado */ } else { cam.x -= 0.012; if (this.carro?.nivel === 2 && obj.col.parent()) this.son.roca(); else this.son.madera(); this.part.astilla(obj.p, { x: -d.x, y: -d.y, z: -d.z }, '#6b4a2e', 5, 0.8, 0.012); return 0.05 } }
    if (!t) return 0
    const p = t.p, n = t.n, hacia = { x: n.x * 0.6 - d.x * 0.4, y: n.y * 0.6 - d.y * 0.4, z: n.z * 0.6 - d.z * 0.4 }
    const tierra = p.y < -16.5 ? COL.hondo : COL.tierra
    if (tipo === 'rastra') {
      if (p.y > -0.3) { this.son.madera(); return 0.03 } const q = this.terreno.nivelar(p.x, p.z, D.radio, this.altoDe(this.plano), this.libre()); if (q.veta && !this.sugerido.veta) { this.sugerido.veta = true; this.ui.aviso('Asoma una veta. Sacala con el pico para dejar el piso parejo.') }
      if (q.cambio < 0.0015) { this.son.ruido(700, 0.1, 0.12, { hasta: 300 }); return 0 } this.golpes = this.golpes.filter((g) => Math.hypot(g.x - p.x, g.z - p.z) > D.radio); this.son.rastra(); cam.x -= 0.012; this.part.nube(p, n, 9, 0.3); this.part.astilla(p, { x: -d.x * 0.6, y: 0.4, z: -d.z * 0.6 }, tierra, 10, 1.1, 0.022); this.cambio(p, D.radio + 0.5); return 0.03
    }
    if (tipo === 'pison') {
      if (secundario) this.terreno.alisar(p.x, p.y, p.z, D.radio * 1.35, 0.85, this.libre()); else { const techo = this.techoRelleno(t, this.plano), q = this.terreno.rellenar(p.x + n.x * 0.02, p.y + n.y * 0.02, p.z + n.z * 0.02, D.radio, this.libre(), techo); if (q < 0.0004) { this.son.rasca(); return 0 } if (!techo) this.terreno.alisar(p.x, p.y, p.z, D.radio * 1.2, 0.35, this.libre()) }
      this.golpes = this.golpes.filter((g) => Math.hypot(g.x - p.x, g.y - p.y, g.z - p.z) > D.radio); this.son.pison(); cam.x -= 0.02; this.part.nube(p, n, 7, 0.26); this.part.astilla(p, n, tierra, 7, 1, 0.022); this.cambio(p, D.radio); return 0.04
    }
    if (t.material === ROCA) { this.son.roca(); this.part.chispas(p, n, 7); cam.x += 0.02; if (!this.avisoRoca) { this.avisoRoca = true; this.ui.aviso('Roca madre: no se puede romper') } return 0.07 }
    const c = (k) => ({ x: p.x + d.x * k, y: p.y + d.y * k, z: p.z + d.z * k })
    const min = esMineral(t.material) && MINERALES[t.material], saca = (s) => { if (!Object.keys(s).length) return; this.carbon.sacar(s, p, hacia); for (const k in s) if (k > 1 && !this.sugerido['m' + k] && s[k] > 0.001) { this.sugerido['m' + k] = true; this.son.hallazgo(); this.ui.aviso(`Encontraste ${MINERALES[k].nombre}: se vende a $ ${MINERALES[k].precio} el kilo`) } }
    if (tipo === 'pala') {
      if (min) { const q = c(0); this.terreno.cavar(q.x, q.y, q.z, 0.24, 0.05, 0.006); this.son.roca(); this.part.chispas(p, n, 5); this.part.astilla(p, n, min.color, 3, 1, 0.012); cam.x += 0.016; if (!this.sugerido.pico) { this.sugerido.pico = true; this.ui.aviso(this.e.pico ? 'La pala no puede con las vetas. Usá el pico (2).' : 'La pala no puede con las vetas: hace falta un pico. Se compra en el banco del galpón.') } this.cambio(p, 0.3); return 0.06 }
      const cara = this.caraDe(t, d), q = c(D.radio * (cara ? 0.3 : 0.42)), piso = this.pisoCava(t, this.plano), s = this.terreno.cavar(q.x, q.y, q.z, D.radio, 9, 0, piso, cara); if (this.alPiso(piso)) return 0.02; const saco = this.terreno.quitado; this.terreno.limar(q.x, q.y, q.z, D.radio * 1.45, piso); this.abrirPaso(t, d, piso); this.son.pala(); cam.x -= 0.018; cam.y += (Math.random() - 0.5) * 0.012
      this.part.astilla(p, hacia, tierra, 20, 1.9, 0.034); this.part.astilla(p, { x: hacia.x, y: 0.3, z: hacia.z }, tierra, 5, 1.1, 0.075); this.part.nube(p, hacia, 9, 0.34); saca(s); this.juntarTierra(saco, p, hacia, D.radio); this.cambio(p, D.radio); return 0.03
    }
    // Pico
    if (!min) { const cara = this.caraDe(t, d), q = c(D.radio * (cara ? 0.3 : 0.4)), piso = this.pisoCava(t, this.plano), s = this.terreno.cavar(q.x, q.y, q.z, D.radio, 9, 0, piso, cara); if (this.alPiso(piso)) return 0.02; const saco = this.terreno.quitado; this.terreno.limar(q.x, q.y, q.z, D.radio * 1.4, piso); this.abrirPaso(t, d, piso); this.son.tierra(); cam.x -= 0.016; this.part.astilla(p, hacia, tierra, 11, 1.7, 0.026); this.part.nube(p, hacia, 5, 0.24); saca(s); this.juntarTierra(saco, p, hacia, D.radio); this.cambio(p, D.radio); return 0.03 }
    let g = this.golpes.find((g) => Math.hypot(g.x - p.x, g.y - p.y, g.z - p.z) < 0.46); if (!g) { g = { ...p, d: 0 }; this.golpes.push(g); if (this.golpes.length > 24) this.golpes.shift() } else { g.x += (p.x - g.x) * 0.4; g.y += (p.y - g.y) * 0.4; g.z += (p.z - g.z) * 0.4 }
    g.max = min.dureza; g.d += D.golpe; const k = g.d / g.max; this.ui.avance(k)
    if (k >= 0.999) {
      this.golpes.splice(this.golpes.indexOf(g), 1); const q = c(D.quiebre * 0.4), s = this.terreno.cavar(q.x, q.y, q.z, D.quiebre, D.quiebre * 0.5, 9); saca(s); this.son.quiebre(); cam.x -= 0.045; cam.y += (Math.random() - 0.5) * 0.04
      this.part.astilla(p, hacia, min.color, 46, 2.6, 0.034); this.part.nube(p, hacia, 18, 0.5, 0.35); this.part.chispas(p, n, 10); this.cambio(p, D.quiebre); return 0.1
    }
    const s = this.terreno.cavar(p.x, p.y, p.z, 0.27, 0.06, D.muesca); saca(s); this.son.carbon(k); cam.x += 0.012; cam.y += (Math.random() - 0.5) * 0.014
    this.part.astilla(p, hacia, min.color, 7 + Math.round(k * 9), 1.7, 0.016 + k * 0.01); this.part.chispas(p, n, 4); this.part.nube(p, hacia, 3, 0.2, 0.3); this.cambio(p, 0.3); return 0.055
  }
  /** De cada 5 paladas sale un montón de tierra. Las que apenas rozan cuentan menos. */
  juntarTierra(saco, p, hacia, r) { this.cava = (this.cava || 0) + lim(saco / (0.7 * r * r * r)); if (this.cava < TIERRA.cada - 0.01) return; this.cava = 0; this.carbon.terron(Math.min(TIERRA.max, TIERRA.kg * (r / TIERRA.radio) ** 2), p, hacia); this.sugerido.tierra = true }
  /** Lo que queda entre uno y la pared que se cava no tiene que trabar el paso */
  abrirPaso(t, d, piso) { const l = Math.hypot(d.x, d.z); if (piso && l > 0.35) this.terreno.despejar(this.jug.pies, d.x / l, d.z / l, t.d * l, piso, 0.42, this.jug.agachado ? 1.15 : 1.8) }
  /** El golpe dio en el piso que se está respetando y no sacó nada */
  alPiso(piso) { if (!piso || this.terreno.quitado > 0.0006) return false; this.son.rasca(); if (!this.sugerido.bajarPiso) { this.sugerido.bajarPiso = true; this.ui.aviso('El piso queda a la altura de tus pies. Para cavar hacia abajo, mirá más al suelo o cambiá el modo con clic derecho.') } return true }
  mallasTiene(col) { for (const q of this.mallas.trozos.values()) if (q.col.handle === col.handle) return true; return false }
  cambio(p, r) { this.mallas.actualizar(); this.carbon.despertar(p.x, p.y, p.z, r + 1); if (this.carro && this.carro.distancia(p.x, p.y, p.z) < r + 0.8) this.carro.cuerpo.wakeUp(); this.revisar = 2; this.sucio = true; this.pintarGrietas() }
  pintarGrietas() { const L = [...this.golpes].sort((a, b) => b.d / b.max - a.d / a.max); GRIETAS.value.forEach((v, i) => { const g = L[i]; g ? v.set(g.x, g.y, g.z, lim(g.d / g.max)) : v.set(0, 0, 0, 0) }) }

  // ---------- Venta y mejoras ----------
  carroEnGalpon() { return !!this.carro && enGalpon(this.carro.pose.p) }
  /** De dónde sale lo que se deposita: la mano, la mochila o el carro, si está cerca */
  fuente(o) { if (this.enMano) return 'mano'; if (this.mochila.length) return 'mochila'; const c = this.carro; return c?.carga.size && this.carroEnGalpon() && this.obra.centro(o).distanceTo(c.pose.p) < 2.8 && o.tipo !== 'cinta' ? 'carro' : null }
  depositar(o) {
    let n = 0; for (const de0 = this.fuente(o), N = porVez(this.e); n < N && this.obra.cabe(o) && this.fuente(o) === de0; n++) {
      let u; if (de0 === 'mochila') { const q = this.mochila.pop(); u = this.obra.ficha(q.t, q.kg, this.cam.localToWorld(new T.Vector3(0.1, -0.45, -0.45))) } else { const p = de0 === 'mano' ? this.llevo.pop() : [...this.carro.carga].at(-1), q = p.cuerpo ? p.pose.p : p.col.translation(); u = this.obra.ficha(p.tipo, p.kg, q); u.f = p.forma; this.carbon.quitar(p) }
      this.obra.meter(o, u)
    }
    if (n) { this.son.guarda(); this.sucio = true } else { this.son.no(); this.ui.aviso(o.tipo === 'almacen' ? 'El almacén está lleno' : o.tipo === 'cinta' ? 'La cinta está ocupada' : 'El mostrador está lleno: esperá a que venda', true) }
  }
  /** Saca minerales de un almacén a la mochila o a las manos */
  retirar(o) {
    const cap = capacidad(this.e); let n = 0; for (const N = porVez(this.e); n < N && o.L.length; n++) {
      const u = o.L.reduce((a, b) => (b.n > a.n ? b : a)); if (this.mochilaKg + u.kg <= cap + 1e-6) { if (this.enMano) break; this.mochila.push({ kg: u.kg, t: u.t }); this.obra.sacar(o); continue }
      if (this.llevo.length >= N) break; const p = this.carbon.crear(u.kg, this.obra.centro(o).setY(1.0 + n * 0.1), null, null, u.t); if (!p) break; p.cuerpo.setAngularDamping(8); this.llevo.push(p); this.obra.sacar(o)
    }
    n ? this.son.agarrar() : this.son.no()
  }
  /** Una ventanilla vendió un mineral */
  vendido(u, o) {
    const v = valorDe(u); this.e.dinero += v; this.sucio = this.sugerido.venta = true; if (this.reloj - (this.tVenta || -9) > 4) this.suma = 0; this.tVenta = this.reloj; this.suma += v; if (this.enBanco) this.ui.cobro()
    if (this.jugando) { const p = this.obra.centro(o).setY(1), d = p.distanceTo(this.jug.pose.p); if (d < 13) { this.son.aca(p, () => this.son.moneda((this.nVenta = ((this.nVenta || 0) + 1) % 4) * 2)); this.ui.ganancia(this.suma) } }
  }

  // ---------- Armar en el galpón ----------
  armar(si) {
    if (si && !enGalpon(this.jug.pose.p)) { this.son.no(); return this.ui.aviso('Los almacenes y las cintas se arman en el galpón', true) }
    if (si && this.enMano) this.tirar(0); this.armando = si; this.trazo = null; this.apreta = this.apreta2 = false; if (!si) this.obra.previa(null); else this.sugerido.armar = true; this.son.boton()
  }
  /** Punto del piso al que se apunta */
  apunta() { const { o, d } = this.ojo(); if (d.y > -0.05) return null; const t = (0.15 - o.y) / d.y; return t < 0 || t > 4.2 ? null : { x: o.x + d.x * t, z: o.z + d.z * t } }
  /** Hacia dónde mira el jugador, más lo que se giró con R */
  rumboDe() { return (((Math.round(-this.jug.giro / (Math.PI / 2)) + this.rumbo) % 4) + 4) % 4 }
  /** Por qué todavía no se puede armar una pieza, o '' */
  sinAbrir(t) { return (t === 'ventanilla' ? this.e.venta > 0 || this.e.regalo > 0 : this.e[t] > 0) ? '' : t === 'ventanilla' ? 'Para tener otra, mejorá la ventanilla de venta en el banco' : `Falta la mejora ${RED[t].nombre}, en el banco` }
  precioParte(t) { return t === 'ventanilla' && this.e.regalo > 0 ? 0 : OBRA[t].precio }
  estorba(tipo) {
    return (x0, x1, z0, z1) => { const p = this.jug.pose.p, r = 0.3, c = this.carro; if (p.y < 1.5 && p.x > x0 - r && p.x < x1 + r && p.z > z0 - r && p.z < z1 + r && (tipo !== 'cinta' || (p.x > x0 && p.x < x1 && p.z > z0 && p.z < z1))) return 'Estás parado ahí'
      if (c && c.pose.p.y > -0.3) for (let a = 0; a <= 4; a++) for (let b = 0; b <= 4; b++) if (c.distancia(x0 + (x1 - x0) * a / 4, 0.2, z0 + (z1 - z0) * b / 4) < 0.03) return 'Está el carro'
      return '' }
  }
  intentar(tipo, i, k, r) {
    const t = this.sinAbrir(tipo) || this.obra.traba(tipo, i, k, r, this.estorba(tipo)), p = this.precioParte(tipo); if (t) return t; if (this.e.dinero + 1e-6 < p) return `Te faltan $ ${Math.ceil(p - this.e.dinero - 1e-6)}`
    this.e.dinero -= p; if (tipo === 'ventanilla' && !p) this.e.regalo--; const o = this.obra.poner(tipo, i, k, r, p); this.sucio = true; this.son.martillo(); return o
  }
  /** Clic: coloca una pieza. Con la cinta, mantener y mover va trazando el recorrido. */
  colocar(nuevo) {
    const p = this.apunta(), tipo = PARTES[this.parte]; if (!p) return; const r = this.rumboDe(), O = this.obra
    if (tipo !== 'cinta') { if (!nuevo) return; const [i, k] = O.lugar(tipo, r, p.x, p.z), o = this.intentar(tipo, i, k, r); if (typeof o === 'string') { this.son.no(); this.ui.aviso(o, true) } return }
    const i = Math.floor(p.x * 2), k = Math.floor(p.z * 2)
    if (nuevo) { this.trazo = { i, k }; const q = O.en(i, k); if (q) return; const o = this.intentar(tipo, i, k, r); if (typeof o === 'string') { this.trazo = null; this.son.no(); this.ui.aviso(o, true) } return }
    const z = this.trazo; for (let n = 0; z && n < 12 && (z.i !== i || z.k !== k); n++) {
      const di = i - z.i, dk = k - z.k, d = Math.abs(di) > Math.abs(dk) ? (di > 0 ? 1 : 3) : dk > 0 ? 2 : 0, a = z.i + (d === 1) - (d === 3), b = z.k + (d === 2) - (d === 0), aca = O.en(z.i, z.k), sig = O.en(a, b)
      if (aca?.tipo === 'cinta') { if (sig?.tipo === 'cinta' && sig.r === (d + 2) % 4 && O.destino(sig) === aca) { z.i = a; z.k = b; continue } O.girar(aca, d) } // volver sobre lo trazado no lo da vuelta
      if (!sig) { const o = this.intentar('cinta', a, b, d); if (typeof o === 'string') { this.trazo = null; this.son.no(); this.ui.aviso(o, true); return } } else if (sig.tipo !== 'cinta' && aca?.tipo === 'cinta') { this.trazo = null; return }
      z.i = a; z.k = b
    }
  }
  /** Clic derecho: saca la pieza apuntada, devuelve lo pagado y deja en el piso lo que tenía */
  sacarParte(o = null) {
    if (!o) { const p = this.apunta(); o = p && this.obra.en(Math.floor(p.x * 2), Math.floor(p.z * 2)); if (!o && this.mira?.tipo === 'obra') o = this.mira.o } if (!o) return this.son.no()
    if (this.carbon.lista.length + o.L.length > 480) return this.ui.aviso('Hay demasiado mineral suelto. Vaciá antes el almacén.')
    const c = this.obra.centro(o); this.obra.quitar(o); o.L.forEach((u, n) => this.carbon.crear(u.kg, { x: c.x + ((n % 4) - 1.5) * 0.2, y: 0.2 + ((n / 16) | 0) * 0.2, z: c.z + (((n / 4) | 0) % 4 - 1.5) * 0.2 * (o.tipo === 'almacen' ? 1 : 0.3) }, null, null, u.t))
    this.e.dinero += o.pagado; if (o.tipo === 'ventanilla' && !o.pagado) this.e.regalo = (this.e.regalo || 0) + 1; this.trazo = null; this.son.desarma(); this.sucio = true
  }
  pasoArmar() {
    if (!this.armando) return; if (!enGalpon(this.jug.pose.p)) return this.armar(false); if (this.trazo) this.colocar(false)
    const p = this.apunta(), t = PARTES[this.parte]; this.puede = ''; if (!p) return this.obra.previa(null); const r = this.rumboDe(), [i, k] = this.obra.lugar(t, r, p.x, p.z), en = this.obra.en(Math.floor(p.x * 2), Math.floor(p.z * 2))
    this.apuntada = en; if (this.trazo) return this.obra.previa(null); this.puede = en ? '' : this.sinAbrir(t) || this.obra.traba(t, i, k, r, this.estorba(t)); this.obra.previa(en && t === 'cinta' ? null : t, i, k, r, !this.puede && !en && this.e.dinero + 1e-6 >= this.precioParte(t))
  }

  abrirBanco(cual = 'banco') { this.son.panel(true); this.enBanco = true; this.tecla.clear(); this.apreta = this.apreta2 = false; this.ui[cual](); this.ui.pantalla(cual); document.exitPointerLock?.() }
  cerrarBanco() { if (!this.enBanco) return; this.tCierre = performance.now(); this.son.panel(false); this.enBanco = false; this.ui.pantalla(null); this.capturar() }
  pagar(n) { if (this.e.dinero + 1e-6 < n) { this.son.no(); return false } this.e.dinero -= n; this.son.compra(); this.sucio = true; return true }
  /** Por qué no se puede comprar el próximo nivel, aparte de la plata */
  traba(k) { if (!abierto(this.e, k)) { const { de, req = 1 } = RED[k]; return `Se abre con ${RED[de].nombre}${req > 1 || RED[de].pronto ? ` en nivel ${req}` : ''}` } return k === 'carro' && this.carro && !this.carroEnGalpon() ? 'Traé el carro al galpón para cambiarlo' : '' }
  comprar(k) {
    const p = precioDe(this.e, k); if (RED[k].pronto || p === null || this.traba(k) || !this.pagar(p)) return false; this.sugerido.compra = true; this.nivel(k, nivelDe(this.e, k) + 1)
    if ((k === 'pison' || k === 'rastra' || k === 'pico') && this.manos.tipo !== k) this.manos.poner(k, herramienta(this.e, k))
    if (k === 'antorchas' && this.e.antorchas === 1) this.ui.aviso(`Con ${nombreTecla(this.op, 'KeyG')} clavás la antorcha de pared donde mires`)
    if (k === 'pison' && this.e.pison === 1) this.ui.aviso('Pisón: clic rellena, clic derecho alisa'); if (k === 'rastra' && this.e.rastra === 1) this.ui.aviso('Rastra: mantené el clic y caminá. Clic derecho cambia entre piso y rampa.'); this.guardar(); return true
  }
  /** Pone un nodo en el nivel n (como se ve en la red) */
  nivel(k, n) {
    n = lim(n, RED[k].piso || 0, topeDe(k)); if (n === nivelDe(this.e, k)) return
    if (k === 'carro') this.cambiarCarro(n); else this.e[k] = n - (RED[k].piso || 0)
    if (this.manos.tipo === k) this.manos.poner(k, herramienta(this.e, k)); this.efectos(); this.sucio = true
  }
  /** Si cambió el galpón o el elevador, los vuelve a construir */
  rehacerGalpon() {
    const g = this.galpon, e = this.e, E = this.elev, cava = E.plat !== e.plataforma || E.pozo !== e.pozo; if (cava) { this.terreno.abrirPozo(e.plataforma, e.pozo, true); this.mallas?.actualizar() } const otro = E.armar(e.plataforma, e.motor, e.pozo); if (cava) this.alBorde()
    if (g.nivel === e.galpon && g.plat === e.plataforma && g.suelo === e.suelo && g.luces === e.luces) { if (otro) this.vest?.elevador(E.vista()); return } const antes = g.medidas; g.quitar(); this.escena.remove(g.malla)
    const n = this.hacerGalpon(); this.escena.add(n.malla); if (this.vest) { this.vest.galpon.geometry = n.malla.geometry; this.vest.elevador(E.vista()) } if (!this.ant.enMano) this.correrAntorcha(antes)
    // Solo pasa al achicarlo desde el menú de desarrollador
    for (const o of [...this.obra.lista]) { const q = limites(); if (o.i * 0.5 < q.x0 - 0.01 || (o.k + o.h) * 0.5 > q.z1 + 0.01) this.sacarParte(o) }
    const m = n.medidas, bien = (p) => ({ x: lim(p.x, m.x0 + 0.7, 9), y: p.y, z: lim(p.z, -30, m.z1 - 0.7) }), afuera = (p) => p.y > -0.3 && (p.x < m.x0 + 0.3 || p.z > m.z1 - 0.3)
    if (afuera(this.jug.pose.p)) this.jug.mover(bien(this.jug.pose.p)); if (this.carro && afuera(this.carro.pose.p)) this.carro.cuerpo.setTranslation(bien(this.carro.pose.p), true); for (const p of this.carbon.lista) if (p.cuerpo && afuera(p.pose.p)) p.cuerpo.setTranslation(bien(p.pose.p), true)
  }
  /** Al agrandar la plataforma, nada queda en el borde del pozo */
  alBorde() { const E = this.elev, c = this.carro; if (c && c.pose.p.y > -0.3 && E.carroEn(c) === 'medio') { const [x, z] = this.sitio(c.pose.p.x, c.pose.p.z, 0.75, 0.75); c.cuerpo.setTranslation({ x, y: 0.1, z }, true) } if (c && c.pose.p.y < -0.3) c.cuerpo.wakeUp(); for (const p of this.carbon.lista) p.cuerpo?.wakeUp() }
  /** La antorcha clavada en una pared que se corrió va con ella. a: medidas de antes */
  correrAntorcha(a) { const p = this.ant.pos, m = this.galpon.medidas; if (this.ant.enMano || p.y < -0.2) return; for (const [e, k] of [['x', 'x0'], ['x', 'x1'], ['z', 'z0'], ['z', 'z1']]) if (Math.abs(p[e] - a[k]) < 0.22) p[e] += m[k] - a[k]; this.ant.clavar(p.clone(), { x: this.antN[0], y: this.antN[1], z: this.antN[2] }) }
  /** Lleva las mejoras a lo que las usa */
  efectos() {
    this.rehacerGalpon()
    const e = this.e, m = this.manos; this.ant.potencia(alumbra(e)); this.ajustarCarro(); this.obra?.mejorar(e); this.pared.cupo(e.antorchas); this.cielo.intensity = 0.62 * vision(e); this.ojos.intensity = 0.32 * vision(e)
    const c = CASCOS[e.casco], u = this.casco, g = this.galpon.medidas; u.visible = !!c.luz; if (c.luz) { u.intensity = c.luz; u.distance = c.largo; u.angle = c.abre; u.color.set(c.color) } this.lampara.visible = e.luces > 0; this.lampara.position.set(Math.max(-3, (g.x0 + g.x1) / 2), 2.05, (g.z0 + g.z1) / 2); this.lampara.distance = 12 + e.galpon * 2.5; this.lampara.color.set(e.luces > 2 ? '#fff0d8' : '#ffc78c')
    if (!this.tiene(m.tipo)) m.poner('pala', herramienta(e, 'pala')); else m.d = herramienta(e, m.tipo)
  }
  /** Cambia el carro por el del nivel n (0: ninguno). La carga pasa al nuevo; si no hay, queda en el piso. */
  cambiarCarro(n) {
    const c = this.carro, L = c ? [...c.carga] : []; let p, q; if (c) { p = c.pose.p.clone(); q = c.pose.q.clone(); c.soltar() }
    if (!n) { for (const u of L) this.carbon.sacarDelCarro(u); c?.quitar(); this.carro = null; this.e.carro = 0; return }
    if (!c) for (const u of this.carbon.lista) if (u.cuerpo && Math.hypot(u.pose.p.x - LUGAR_CARRO[0], u.pose.p.z - LUGAR_CARRO[2]) < 1 && u.pose.p.y > -0.2) u.cuerpo.setTranslation({ x: u.pose.p.x, y: 1, z: u.pose.p.z }, true)
    for (const u of L) this.carbon.porCol.delete(u.col.handle)
    c?.quitar(); if (p) p.y += 0.06; this.ponerCarro(n - 1, p, q); for (const u of L) this.carbon.meter(u, this.carro)
  }

  /** Menú de desarrollador: pedazos de un mineral delante del jugador */
  soltarMineral(t, kg) { const { d } = this.ojo(), p = this.jug.pose.p, l = Math.hypot(d.x, d.z) || 1; for (; kg > 0.05; kg -= 2.5) this.carbon.crear(Math.min(2.5, kg), { x: p.x + (d.x / l) * 0.5 + (Math.random() - 0.5) * 0.3, y: p.y + 0.3 + kg * 0.03, z: p.z + (d.z / l) * 0.5 + (Math.random() - 0.5) * 0.3 }, null, null, t) }

  // ---------- Tiempo ----------
  paso() {
    const T_ = this.tecla, a = this.activo(), e = this.ent; e.x = a ? T_.has('KeyD') - T_.has('KeyA') : 0; e.z = a ? T_.has('KeyS') - T_.has('KeyW') : 0; e.correr = T_.has('ShiftLeft') !== this.op.correr; e.saltar = a && T_.has('Space'); if (e.saltar) this.gacho = false; e.agachar = this.op.agacha ? !!this.gacho : a ? T_.has('KeyC') : this.jug.agachado
    const casa = this.enCasa ? this.e.suelo : 0; this.jug.andar = andar(this.e) * (1 + 0.06 * casa); if (this.carro) this.carro.suelo = this.carroEnGalpon() ? 1 - 0.25 * this.e.suelo : 1
    this.elev.paso(this.jug, this.carro, this.carbon); this.jug.paso(e, this.carro); this.carro?.paso(this.jug)
    if (this.enMano) {
      const { o, d } = this.ojo(), c = this.cam.matrixWorld.elements; this.llevo = this.llevo.filter((p) => !p.fuera && p.cuerpo)
      for (const [i, p] of this.llevo.entries()) { const [u, v, w] = PUÑADO[i], t = p.cuerpo.translation(), x = o.x + d.x * (0.85 + w) + c[0] * u + c[4] * v - t.x, y = o.y + d.y * (0.85 + w) - 0.12 + c[1] * u + c[5] * v - t.y, z = o.z + d.z * (0.85 + w) + c[2] * u + c[6] * v - t.z, L = Math.hypot(x, y, z); if (L > 1.9) { this.tirar(0); break } const k = Math.min(14, 9 / Math.max(L, 0.01)); p.cuerpo.setLinvel({ x: x * k, y: y * k + (this.jug.sube || 0), z: z * k }, true) }
    }
    this.obra.paso((u, o) => this.vendido(u, o)); this.obra.recoger(this.carbon, this.llevo)
    this.f.mundo.step(); this.jug.tras(); this.elev.tras(this.carro)
    if (this.carro) { const volco = this.carro.tras(this.terreno, this.jug); this.carbon.tras(this.carro, this.llevo); if (volco) for (const q of [...this.carro.carga]) this.carbon.sacarDelCarro(q) } else this.carbon.tras(null, this.llevo)
    if (this.revisar && !--this.revisar) this.cuidarAntorcha()
  }
  avanzar(dt) {
    this.dt = dt; this.reloj += dt; if (this.quiere && !this.manos.ocupada) this.elegir(this.quiere); this.acum = Math.min(this.acum + dt, PASO * 5); while (this.acum >= PASO) { this.acum -= PASO; this.paso() }
    const a = this.acum / PASO, j = this.jug; j.camara(a, dt); this.cam.updateMatrixWorld()
    const act = this.activo(); this.mira = act ? this.mirarA() : null; if (act) this.pasoArmar()
    if (act && !this.armando) { if ((this.apreta || (this.apreta2 && this.manos.tipo === 'pison')) && !this.enMano) this.golpear(!this.apreta); this.vaciar(dt)
      if (this.tecla.has('KeyE') && capacidad(this.e) && this.mira?.tipo === 'pieza' && (this.repetir -= dt) < 0 && this.mochilaKg + this.mira.p.kg <= capacidad(this.e)) { this.repetir = 0.13; this.juntar(this.mira.p) }
      if (this.tecla.has('KeyE') && this.mira?.tipo === 'carro' && this.mochila.length && !this.carro.lleno && !this.carro.tirando && !this.enMano && (this.repetir -= dt) < 0) { this.repetir = 0.13; this.cargar() }
      const o = this.mira?.tipo === 'obra' && this.mira.o; if (o && this.tecla.has('KeyE') && this.fuente(o) && (this.repetir -= dt) < 0) { this.repetir = 0.13; if (this.obra.cabe(o)) this.depositar(o) } if (o?.tipo === 'almacen' && this.tecla.has('KeyR') && o.L.length && (this.repetir -= dt) < 0 && (this.mochilaKg + 0.8 < capacidad(this.e))) { this.repetir = 0.13; this.retirar(o) } }
    this.manos.actualizar(dt, !!this.enMano || !!this.armando, this.mdx, this.mdy, j.balanceo, j.andado, !this.ant.enMano); this.mdx = this.mdy = 0;
    if (this.verModo > 0) this.verModo -= dt; this.verGuia(); const lleva = this.enMano?.pose.en(a, this.vLleva, this.qLleva) || (this.enMano && this.vLleva); this.manos.llevar(lleva ? this.cam.worldToLocal(this.vLocal.copy(lleva)) : null, !this.ant.enMano, 0.075 + 0.075 * (this.enMano?.esc || 0) + (this.llevo.length > 1 ? 0.17 : 0), dt)
    this.sombra.actualizar({ ver: !this.ant.enMano, jug: j, cam: this.cam, manos: this.manos, carga: lleva, soga: this.carro?.tirando ? this.carro.mano(j) : null })
    this.carro?.dibujar(a, j.ojoY - j.ojo.y, this.cam); this.carbon.dibujar(a); this.ant.actualizar(dt, lim(j.rapidez / 5 || 0)); this.pared.actualizar(dt, alumbra(this.e)); this.elev.dibujar(a, dt); if (this.lampara.visible) this.lampara.intensity = [0, 4.5, 7.5, 13][this.e.luces] * suave(-2.4, -0.3, this.cam.position.y); this.part.actualizar(dt, this.cam.position, this.ant.luz.position, this.alto)
    const c = this.carro, dist = this.ant.boca.distanceTo(this.cam.position); this.son.cuadro(dt, this.oir(c, dist))
    if (this.jugando) { this.ui.hud(); if (this.op.brujula) this.mapa.brujula(); this.indicaciones(); this.consejos(dt) }
    if ((this.tGuardar = (this.tGuardar || 0) + dt) > 20) { this.tGuardar = 0; if (this.jugando) { const cambio = this.sucio; this.sucio = false; this.guardar().then((si) => { if (cambio || !si) this.ui.guardo(si) }) } }
  }
  /** La llama que más se oye: la antorcha o una de pared */
  fuegoCerca(o, dist, p) { let d = dist, q = this.ant.enMano ? p : this.ant.boca; for (const u of this.pared.lista) { const L = u.boca.distanceTo(p); if (L < d) { d = L; q = u.boca } } o.k = lim(1.3 - d / 6); o.p = q; return o }
  /** Lo que se escucha alrededor */
  oir(c, dist) {
    const o = this.oye ||= { oido: {}, carro: {}, fuego: {}, cinta: {} }, m = this.cam.matrixWorld.elements, p = this.cam.position, casa = p.y > -1; Object.assign(o.oido, { x: p.x, y: p.y, z: p.z, dx: m[0], dz: m[2] }); let cinta = null, d = 9
    if (casa) for (const q of this.obra.cintas || []) { const x = (q.i + 0.5) * 0.5, z = (q.k + 0.5) * 0.5, L = Math.hypot(x - p.x, z - p.z, 1.2); if (L < d) { d = L; cinta = o.cinta; cinta.p = { x, y: 0.3, z } } } if (cinta) { cinta.k = lim(1 - d / 9); cinta.fase = this.obra.fase }
    const u = c && this.jugando && Object.assign(o.carro, { v: c.rapidez, p: c.pose.p, nivel: c.nivel, tirando: c.tirando }), e = this.elev, w = o.elev ||= {}; Object.assign(w, { v: this.jugando ? e.v : 0, m: e.metros, motor: e.motor, p: { x: e.cx, y: Math.max(e.y, Math.min(p.y, 2.4)), z: 0 } })
    return { oido: o.oido, carro: u || null, fuego: this.fuegoCerca(o.fuego, dist, p), cinta, elev: w, hondo: suave(0, 6, -p.y), mina: suave(0.2, 2, -p.y) }
  }
  /** Una línea por vez, hasta la primera compra */
  consejos(dt) {
    if ((this.tCon = (this.tCon || 0) - dt) > 0) return; this.tCon = 0.3; const s = this.sugerido, y = this.jug.pies.y; if (this.ant.enMano) s.antorcha = true; if (y < -2.6) s.bajar = true; if (this.carbon.lista.some((p) => p.tipo !== 7)) s.picar = true; if (this.enMano || this.mochila.length || this.carro?.carga.size) s.juntar = true
    if (this.e.pico) s.pico1 = true; const N = (k) => nombreTecla(this.op, k), oro = this.e.dinero, L = [['antorcha', `Acercate a la antorcha de la pared y tomala con ${N('KeyF')}`], ['bajar', `Subite al elevador y bajá con ${N('KeyE')}`], ['tierra', 'Cavá con la pala: cada cinco paladas sale un montón de tierra'], ['juntar', `Juntá la tierra con ${N('KeyE')}`], ['venta', 'Subila en el elevador y ponela en la ventanilla de venta'], ['pico1', oro >= 5 ? 'Ya podés comprar el pico en el banco del galpón' : 'Juntá $ 5 vendiendo tierra para comprar un pico'], ['picar', 'Buscá una veta negra y partila con el pico (2)'], ['armar', (this.e.almacen || this.e.cinta) && enGalpon(this.jug.pose.p) ? `Con ${N('KeyB')} armás almacenes y cintas que llevan el mineral a la ventanilla de venta` : '']]
    let i = L.length - 1; while (i >= 0 && !s[L[i][0]]) i--; this.ui.consejo(this.op.consejos && !this.enBanco ? L[i + 1]?.[1] || '' : '')
  }
  indicaciones() {
    const L = [], m = this.mira, c = this.carro, o = m?.tipo === 'obra' && m.o; this.ui.obra(this.armando && { parte: this.parte, precios: PARTES.map((t) => (this.sinAbrir(t) ? null : this.precioParte(t))) })
    if (this.armando) { const q = this.apuntada; if (q) L.push(['Clic der.', `Sacar ${OBRA[q.tipo].nombre.toLowerCase()} (${q.pagado ? 'te devuelve $ ' + q.pagado : 'vuelve a ser gratis'})`]); else if (this.puede) L.push(['!', this.puede]); else if (this.parte === 0) L.push(['Clic', 'Mantené y arrastrá para trazar']); return this.ui.indicar(L) }
    if (o) {
      const f = this.fuente(o), q = OBRA[o.tipo]; if (f) L.push(['E', { cinta: 'Poner en la cinta', almacen: 'Guardar', ventanilla: 'Poner a la venta' }[o.tipo] + (f === 'carro' ? ' lo del carro' : '')]); if (o.tipo === 'almacen' && o.L.length) L.push(['R', 'Sacar']); if (o.tipo !== 'cinta') L.push([`${o.L.length} / ${this.obra.tope(o)}`, q.nombre + (o.tipo === 'ventanilla' ? `: vende ${(1 / VENTAS[this.e.venta].cada).toLocaleString('es-AR', { maximumFractionDigits: 1 })} por segundo` : '')]); if (f === 'mano') L.push(['Clic', 'Tirar']); if (c?.tirando && !f) L.push(['E', 'Soltar la soga']); return this.ui.indicar(L)
    }
    if (m?.tipo === 'elevador') { const e = this.elev, n = e.destino; L.push(['E', m.dentro ? (n ? `${e.L[n] < e.y ? 'Bajar' : 'Subir'} ${e.nombre(n)}` : 'Subir al galpón') : 'Llamar el elevador']); if (m.dentro && e.L.length > 2) L.push(['Rueda', 'Elegir otro piso']); if (this.enMano) L.push(['Clic', 'Tirar']); return this.ui.indicar(L) }
    if (this.enMano) L.push(['E', m?.tipo === 'carro' ? (c.lleno ? 'El carro está lleno' : 'Acomodar en el carro') : 'Soltar'], ['Clic', 'Tirar'])
    if (c?.tirando && m?.tipo !== 'banco') L.push(['E', 'Soltar la soga'])
    else if (m?.tipo === 'pieza') L.push(['E', `${this.mochilaKg + m.p.kg <= capacidad(this.e) ? 'Guardar' : 'Agarrar'} ${MINERALES[m.p.tipo].nombre} (${m.p.kg.toLocaleString('es-AR')} kg, $ ${Math.max(1, Math.round(m.p.kg * MINERALES[m.p.tipo].precio))})`])
    else if (m?.tipo === 'carro' && !this.enMano) L.push(['E', this.mochila.length && !c.lleno ? 'Acomodar en el carro' : 'Tirar del carro'], [`${c.carga.size} / ${c.cupo}`, c.lleno ? 'Carro lleno' : 'Minerales'])
    else if (m?.tipo === 'antorcha') L.push(['F', 'Tomar la antorcha']); else if (m?.tipo === 'pared') L.push(['G', 'Sacar la antorcha de pared'])
    if (m?.tipo === 'banco') L.push(['E', 'Mejoras'])
    const cl = this.claseModo; if (!m && !this.enMano && !c?.tirando && cl && this.jug.pies.y < -0.5 && (this.verModo > 0 || !this.sugerido['modo' + cl])) L.push(['Clic', (cl === 'cavar' ? 'Cavar ' : 'Nivelar: ') + this.modo[0]], ['Clic der.', 'Cambiar de modo'])
    this.ui.indicar(L)
  }
  cuadro(t) {
    if (this.manual) return; const lt = +this.op.limite; if (lt) { if (t < (this.prox || 0) - 1) return; this.prox = Math.max((this.prox || t) + 1000 / lt, t) } const dt = Math.min(0.1, (t - this.ultimo) / 1000); this.ultimo = t; const a = performance.now(); if (this.pantalla === 'menu') this.vest.actualizar(dt); else if (this.jugando) this.avanzar(dt); const b = performance.now(); this.dibujar(); const c = performance.now(); this.contar(dt, b - a, c - b)
  }
  dibujar(cual = this.pantalla) { const p = this.post.c.passes[0], m = cual === 'menu'; p.scene = m ? this.vest.escena : this.escena; p.camera = m ? this.vest.cam : this.cam; this.r.info.reset(); this.post.final.uniforms.t.value = this.reloj % 7; this.post.c.render() }
  contar(dt, logica, dibujo) {
    const q = this.q ||= { n: 0, t: 0, l: 0, d: 0, peor: 0, lento: 0 }; q.n++; q.t += dt; q.l += logica; q.d += dibujo; q.peor = Math.max(q.peor, dt); if (q.t < 0.5) return
    const f = q.n / q.t; this.medida = { fps: f, peor: q.peor * 1000, logica: q.l / q.n, dibujo: q.d / q.n, llamadas: this.r.info.render.calls, tri: this.r.info.render.triangles, escala: this.escala }
    // Si la placa no llega a 55 cuadros, baja la resolución de a poco
    if (this.jugando && document.hasFocus()) { q.lento = this.op.auto && f < Math.min(55, (+this.op.limite || 999) * 0.85) ? q.lento + 1 : 0; if (q.lento >= 4 && this.escala > 0.6) { this.escala = Math.max(0.6, this.escala - 0.12); this.medir(); q.lento = 0 } }
    const m = this.medida; this.ui.fps(this.verFps ? `${f.toFixed(0)} FPS  peor cuadro ${m.peor.toFixed(1)} ms\nlógica ${m.logica.toFixed(2)} ms  dibujo ${m.dibujo.toFixed(2)} ms\n${m.llamadas} llamadas  ${(m.tri / 1000).toFixed(0)} mil triángulos  escala ${m.escala.toFixed(2)}` : ''); Object.assign(q, { n: 0, t: 0, l: 0, d: 0, peor: 0 })
  }

  // ---------- Guardado ----------
  async guardar() {
    if (this.borrando || !this.jug) return false; const v = (q) => [q.x, q.y, q.z], w = (q) => [q.x, q.y, q.z, q.w], p = this.jug.pies, L = [...this.terreno.tocados]; this.terreno.tocados.clear()
    const lim_ = this.convertir, e = { version: 3, elev: this.elev.datos(), pared: this.pared.lista.map((q) => ({ p: v(q.p), n: q.n })), e: { ...this.e }, mano: this.manos.tipo, sugerido: this.sugerido, modos: this.modos, obra: this.obra.datos(), mochila: [...this.mochila], jug: { p: [p.x, p.y + 0.02, p.z], giro: this.jug.giro, cabeceo: this.jug.cabeceo, agachado: this.jug.agachado }, ant: { enMano: this.ant.enMano, p: v(this.ant.pos), n: this.antN }, carro: this.carro && { nivel: this.carro.nivel, p: v(this.carro.pose.p), q: w(this.carro.pose.q) }, piezas: this.carbon.lista.map((p) => (p.carro ? { kg: p.kg, t: p.tipo, l: 1, p: v(p.local), q: w(p.localQ) } : { kg: p.kg, t: p.tipo, p: v(p.pose.p), q: w(p.pose.q) })) }
    try { const ok = await this.guardado.guardar(e, L.map((c) => [c, this.terreno.leerTrozo(c)]), lim_); if (ok && lim_) this.convertir = false; return ok } catch (x) { for (const c of L) this.terreno.tocados.add(c); console.warn('No se pudo guardar', x); return false }
  }
  async nueva() { this.borrando = true; await this.guardado.borrar(); try { sessionStorage.setItem('nueva', '1') } catch { /* sigue igual */ } location.reload() }
}
const juego = new Juego(); if (import.meta.env.DEV) window.juego = juego
juego.iniciar().catch((e) => { console.error(e); document.querySelector('#carga-ini').textContent = 'No se pudo abrir el juego: ' + (e.message || e) })
