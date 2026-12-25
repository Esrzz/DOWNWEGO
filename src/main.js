import * as T from 'three'
import { Fisica, G, PASO } from './fisica.js'
import { Terreno, ROCA, esMineral, trozoViejo } from './terreno.js'
import { MallaTerreno } from './malla-terreno.js'
import { crearMaterial, GRIETAS } from './material.js'
import { cargarModelos } from './modelos.js'
import { crearGalpon, enGalpon } from './galpon.js'
import { Jugador, ALTO } from './jugador.js'
import { Carbon } from './carbon.js'
import { Carro } from './carro.js'
import { Antorcha } from './antorcha.js'
import { Manos } from './manos.js'
import { Particulas } from './particulas.js'
import { Sonido } from './sonido.js'
import { Interfaz } from './interfaz.js'
import { Guardado } from './guardado.js'
import { crearPost } from './post.js'
import { MINERALES, CARROS, LUGAR_CARRO, PENDIENTE, RED, topeDe, nivelDe, precioDe, abierto, vecinos, capacidad, andar, alumbra, engrase, herramienta } from './datos.js'
import { lim, suave } from './ruido.js'
import { Vestidor } from './vestidor.js'
import { crearMinero, poseAndar } from './minero.js'
import { leerOpciones, guardarOpciones, leerAspecto, guardarAspecto } from './opciones.js'
const ALCANCE = 2.5, COL = { tierra: '#6b452a', hondo: '#3d373b' }, TIPOS = ['pala', 'pico', 'pison', 'rastra']
/** Rastra: [nombre, sentido de la pendiente] */
const MODOS = [['piso plano', 0], ['rampa que sube', 1], ['rampa que baja', -1]], valorDe = (p) => p.kg * MINERALES[p.t].precio
/** Teclas que en pantalla completa no llegan al navegador: cerrar, abrir o cambiar pestañas. Alt+Tab y la tecla Windows siguen andando. */
const TRABADAS = ['Escape', 'KeyW', 'KeyT', 'KeyN', 'KeyQ', 'KeyR', 'KeyS', 'KeyD', 'KeyA', 'KeyE', 'KeyF', 'KeyP', 'KeyH', 'KeyJ', 'KeyL', 'KeyO', 'KeyU', 'F1', 'F5', 'F6', 'F11', ...Array.from({ length: 10 }, (_, i) => 'Digit' + i)]
/** Pruebas: con `npm run dev`, o agregando ?dev a la dirección de la versión publicada */
const DEV = import.meta.env.DEV || new URLSearchParams(location.search).has('dev')

class Juego {
  async iniciar() {
    this.guardado = new Guardado(); await this.guardado.abrir()
    const [f, partida] = await Promise.all([Fisica.crear(), this.guardado.leer().catch(() => null), cargarModelos(['pico', 'pala', 'pison', 'rastra', 'antorcha', ...CARROS.map((c) => c.modelo)])]); this.f = f; const s = partida?.estado
    this.op = leerOpciones(); this.aspecto = leerAspecto(); this.pantalla = 'menu'
    this.dev = DEV; this.e = { dinero: 0, ...Object.fromEntries(Object.keys(RED).map((k) => [k, 0])), ...s?.e }
    const r = this.r = new T.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }); r.toneMapping = T.NoToneMapping; r.outputColorSpace = T.LinearSRGBColorSpace; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.info.autoReset = false; document.body.prepend(r.domElement)
    const es = this.escena = new T.Scene(); es.background = new T.Color('#020202'); es.fog = new T.FogExp2('#060403', 0.05); this.cam = new T.PerspectiveCamera(74, 1, 0.03, 60); es.add(this.cam)
    es.add(new T.HemisphereLight('#6a7ea6', '#4a3a2c', 0.62)); const v = new T.PointLight('#929aa6', 0.32, 5, 1.6); v.position.set(0, 0.1, 0.1); this.cam.add(v) // vista acostumbrada a la oscuridad
    this.terreno = new Terreno(7); const vieja = s && s.version < 2, pasados = []; if (partida) for (const [c, q] of partida.trozos) { const d = vieja ? trozoViejo(c) : c; this.terreno.ponerTrozo(d, q, vieja && ((c / 12) | 0) % 6 === 0 ? 4 : 0); if (vieja) pasados.push(d) }
    this.mallas = new MallaTerreno(this.terreno, f, crearMaterial({ terreno: true })); this.mallas.todo(); es.add(this.mallas.grupo)
    this.galpon = crearGalpon(f); es.add(this.galpon.malla)
    this.jug = new Jugador(f, this.terreno, this.cam, s?.jug?.p); if (s?.jug) { this.jug.giro = s.jug.giro; this.jug.cabeceo = s.jug.cabeceo } this.manos = new Manos(this.cam); this.manos.poner(s?.mano || 'pala', herramienta(this.e, s?.mano || 'pala'))
    this.carbon = new Carbon(f, this.terreno, es); this.part = new Particulas(es, this.terreno); this.son = new Sonido(); this.ant = new Antorcha(es, this.cam, this.terreno)
    if (s?.ant) { this.ant.enMano = s.ant.enMano; this.ant.clavar(new T.Vector3(...s.ant.p), new T.Vector3(...s.ant.n)); this.ant.enMano = s.ant.enMano; this.antN = s.ant.n } else { this.antN = [0, 0, 1]; this.ant.clavar(new T.Vector3(-0.55, 1.25, -2.62), new T.Vector3(0, 0, 1)) }
    if (!s) this.ponerCarro(0); else if (s.carro) this.ponerCarro(s.carro.nivel, new T.Vector3(...s.carro.p), new T.Quaternion(...s.carro.q))
    this.mochila = (s?.mochila || []).map((q) => (typeof q === 'number' ? { kg: q, t: 1 } : q)); for (const p of s?.piezas || []) { const q = this.carbon.crear(p.kg, new T.Vector3(...p.p), null, new T.Quaternion(...p.q), p.t || 1); if (p.l && this.carro) { q.local = new T.Vector3(...p.p); q.localQ = new T.Quaternion(...p.q); this.carbon.porCol.delete(q.col.handle); f.mundo.removeRigidBody(q.cuerpo); q.cuerpo = null; this.carbon.pegar(q, this.carro) } }
    this.efectos()
    this.golpes = []; this.venta = null; this.enMano = null; this.ent = { x: 0, z: 0 }; this.tecla = new Set(); this.jugando = false; this.acum = 0; this.reloj = 0; this.mdx = this.mdy = 0; this.sigue = !!s; this.sugerido = { ...s?.sugerido }
    this.modo = 0; this.guia = this.crearGuia(); es.add(this.guia)
    this.jug.alPisar = (k) => this.son.paso(k, this.pisoMadera()); this.carbon.alMeter = () => this.son.piedra(0.6)
    this.post = crearPost(r, es, this.cam); this.escala = 1; addEventListener('resize', () => this.medir())
    this.vest = new Vestidor(this.galpon.malla)
    // Silueta del jugador: no se ve, pero hace sombra cuando la antorcha queda clavada
    this.sinColor = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false }); this.cuerpo = new T.Group(); es.add(this.cuerpo); this.vestir(this.aspecto)
    this.ui = new Interfaz(this); this.controles(); this.aplicar(); this.f.mundo.step(); this.avanzar(1 / 60); this.dibujar('juego'); this.vest.actualizar(9)
    const de0 = sessionStorage.getItem('nueva'); sessionStorage.removeItem('nueva'); de0 ? this.ui.vestidor(true) : this.ui.pantalla('menu'); this.dibujar(); document.querySelector('#cargando').hidden = true
    if (!this.guardado.db) this.ui.aviso('Este navegador no permite guardar: la partida se pierde al cerrar'); this.ultimo = performance.now(); r.setAnimationLoop((t) => this.cuadro(t)); this.terreno.tocados.clear(); if (vieja) { this.convertir = true; for (const c of pasados) this.terreno.tocados.add(c) } // partida de antes: se vuelve a guardar entera en los lugares nuevos
  }
  /** Cambia el aspecto en todos lados: portada, manos y sombra */
  vestir(A) { this.aspecto = A; guardarAspecto(A); this.vest.vestir(A); this.manosViejas = true }
  vestirManos() { if (!this.manosViejas) return; this.manosViejas = false; const A = this.aspecto; this.manos.vestir(A); this.ant.brazo.vestir(A); this.silueta?.quitar(); this.silueta = crearMinero({ ...A, puño: false }); this.silueta.malla.material = this.sinColor; this.silueta.malla.receiveShadow = false; this.cuerpo.add(this.silueta.grupo) }
  /** Aplica las opciones */
  aplicar() {
    const o = this.op, u = this.post.final.uniforms; guardarOpciones(o); this.cam.fov = o.fov; this.son.volumen(o.vol); this.jug.vaiven = o.vaiven ? 1 : 0; this.escala = 1; this.verFps = o.fps
    u.exp.value = 1.25 * o.brillo; u.con.value = o.contraste; u.sat.value = o.color; u.gra.value = +o.grano; u.vin.value = +o.vineta
    this.post.muestras({ no: 0, x2: 2, x4: 4 }[o.suavizado]); this.post.brillo.enabled = o.resplandor !== 'no'; this.post.brillo.strength = o.resplandor === 'suave' ? 0.2 : 0.42; this.part.cantidad({ pocas: 0.45, normales: 1, muchas: 1.55 }[o.particulas])
    const s = { no: 0, bajas: 512, medias: 1024, altas: 2048 }[o.sombras]; for (const l of [this.ant.luz, this.vest.luz]) { l.castShadow = s > 0; if (s && l.shadow.mapSize.x !== s) { l.shadow.mapSize.set(s, s); l.shadow.map?.dispose(); l.shadow.map = null } }
    this.medir()
  }
  /** Entra o sale de pantalla completa. Solo ahí el navegador deja trabar Ctrl+W y similares. */
  completa(si) { const d = document; if (!d.fullscreenEnabled || si === !!d.fullscreenElement) return; this.tCompleta = performance.now(); try { (si ? d.documentElement.requestFullscreen({ navigationUI: 'hide' }) : d.exitFullscreen())?.catch(() => {}) } catch { /* sigue en ventana */ } }
  medir() { const w = innerWidth, h = innerHeight, d = Math.min(devicePixelRatio, 1.5) * this.op.res * this.escala; this.vest.medir(w, h); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.r.setPixelRatio(d); this.r.setSize(w, h, false); this.post.c.setPixelRatio(d); this.post.c.setSize(w, h); this.alto = h * d }
  ponerCarro(n, p, q) { this.carro = new Carro(this.f, this.escena, n, p || new T.Vector3(...LUGAR_CARRO), q || 0.35); this.carro.chocar(false); this.e.carro = n + 1; this.carro.liviano = engrase(this.e); this.carro.alCortar = () => this.ui.aviso('Se te escapó la soga') }
  pisoMadera() { const p = this.jug.pies; return p.y > -0.2 || (p.x > 0.7 && p.x < 2.4 && p.z > -3.2 && p.z < 1.5 && p.y > -3.3 + 0.1) }

  // ---------- Entrada ----------
  controles() {
    const d = document, el = this.r.domElement; this.atajos()
    d.addEventListener('pointerlockchange', () => { this.ui.ver('#captura', false); if (d.pointerLockElement !== el && this.jugando && !this.enBanco) { if (performance.now() - (this.tCompleta || -9e9) < 1500 && this.op.completa) this.capturar(); else this.pausar() } else if (d.pointerLockElement === el && (!this.jugando || this.enBanco)) d.exitPointerLock() })
    d.addEventListener('mousemove', (e) => { if (!this.activo()) return; if (Math.abs(e.movementX) > 400 || Math.abs(e.movementY) > 400) return; const k = 0.0021 * this.op.sens; this.jug.mirar(e.movementX * k, e.movementY * k * (this.op.invertir ? -1 : 1)); this.mdx += e.movementX * k; this.mdy += e.movementY * k })
    d.addEventListener('mousedown', (e) => { if (!this.activo()) { if (this.jugando && !this.enBanco) this.capturar(); return } if (e.button === 0) { this.apreta = true; this.plano = null } if (e.button === 2) { this.apreta2 = true; if (this.manos.tipo === 'rastra' && !this.enMano) { this.modo = (this.modo + 1) % 3; this.plano = null; this.son.boton() } } if (e.button === 0 && this.enMano) { this.tirar(4.5); this.apreta = false } })
    d.addEventListener('mouseup', (e) => { if (e.button === 0) this.apreta = false; if (e.button === 2) this.apreta2 = false }); d.addEventListener('contextmenu', (e) => e.preventDefault())
    d.addEventListener('wheel', (e) => { if (!this.activo()) return; const L = TIPOS.filter((t, i) => i < 2 || this.e[t]); this.elegir(L[(L.indexOf(this.manos.tipo) + (e.deltaY > 0 ? 1 : L.length - 1)) % L.length]) }, { passive: true })
    d.addEventListener('keydown', (e) => { if (e.code === 'F3') { e.preventDefault(); this.verFps = this.op.fps = !this.verFps; guardarOpciones(this.op); return } if (e.repeat) return; if (this.enBanco) { if (e.code === 'Escape' || e.code === 'F2' || (e.code === 'KeyE' && e.target.tagName !== 'INPUT')) this.cerrarBanco(); return } if (!this.jugando) { if (e.code === 'Escape' && !this.ui.atras() && this.pantalla === 'pausa' && performance.now() - this.tPausa > 250) this.jugar(); return } if (e.code === 'Escape') return this.pausar(); if (e.code === 'F2' && this.dev) return this.abrirBanco('dev'); if (!this.activo()) return; this.tecla.add(e.code); this.pulsar(e.code) })
    d.addEventListener('keyup', (e) => this.tecla.delete(e.code)); addEventListener('blur', () => { this.tecla.clear(); this.apreta = this.apreta2 = false }); d.addEventListener('visibilitychange', () => { if (d.hidden) { if (this.jugando && !this.enBanco) this.pausar(); else this.guardar() } }); addEventListener('pagehide', () => { if (this.sigue) this.guardar() })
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
    d.addEventListener('fullscreenchange', () => { const si = !!d.fullscreenElement; si ? navigator.keyboard?.lock?.(TRABADAS).catch(() => {}) : navigator.keyboard?.unlock?.(); if (!si && this.jugando && !this.enBanco) this.pausar() })
    // En ventana, Ctrl+W no se puede trabar: guarda y pide confirmar antes de cerrar
    addEventListener('beforeunload', (e) => { if (!this.jugando || this.borrando) return; this.guardar(); no(e); e.returnValue = '' })
  }
  activo() { return this.jugando && !this.enBanco && (this.sinCaptura || document.pointerLockElement === this.r.domElement) }
  /** Pide el mouse. Después de Escape el navegador lo niega por un segundo: reintenta y, si no hay caso, pide un clic. */
  async capturar() {
    if (this.sinCaptura) return; const el = this.r.domElement, n = this.nCap = (this.nCap || 0) + 1, listo = () => document.pointerLockElement === el || !this.jugando || this.enBanco || n !== this.nCap
    for (let i = 0; i < 6; i++) { for (const o of [{ unadjustedMovement: true }, undefined]) { if (listo()) return; try { await el.requestPointerLock(o) } catch { /* se reintenta */ } } await new Promise((r) => setTimeout(r, i ? 300 : 60)); if (listo()) return; if (i === 1) this.ui.ver('#captura', true) }
  }
  jugar() { this.son.iniciar(); this.jugando = true; this.pantalla = 'juego'; this.sigue = true; this.ui.pantalla(null); document.activeElement?.blur?.(); this.capturar(); if (this.op.completa && !this.sinCaptura) this.completa(true) /* primero el mouse: la pantalla completa gasta el permiso del clic */; this.vestirManos() }
  pausar() { if (!this.jugando) return; this.jugando = false; document.exitPointerLock?.(); this.pantalla = 'pausa'; this.tPausa = performance.now(); this.tecla.clear(); this.apreta = this.apreta2 = false; this.ui.ver('#captura', false); this.ui.pantalla('pausa'); this.son.callar(); this.ui.txt('#guardado', 'Guardando…'); this.guardar().then((si) => this.ui.txt('#guardado', si ? 'Partida guardada' : 'No se pudo guardar la partida')) }
  alMenu() { this.pantalla = 'menu'; this.ui.pantalla('menu') }
  pulsar(c) {
    const n = TIPOS[['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(c)]; if (n && (n === 'pala' || n === 'pico' || this.e[n])) this.elegir(n)
    if (c === 'KeyF') this.usarAntorcha(); if (c === 'KeyE') { this.usar(); this.repetir = 0.3 }
  }
  elegir(t) { if (this.manos.tipo === t || this.manos.ocupada) return; this.manos.poner(t, herramienta(this.e, t)); this.son.ruido(900, 0.08, 0.1, { tipo: 'bandpass' }) }

  // ---------- Mirar y usar ----------
  get mochilaKg() { return this.mochila.reduce((a, b) => a + b.kg, 0) }
  ojo() { return { o: this.cam.getWorldPosition(new T.Vector3()), d: this.cam.getWorldDirection(new T.Vector3()) } }
  mirarA() {
    const { o, d } = this.ojo(), obj = this.f.rayo(o, d, ALCANCE, G.FIJO | G.CARRO | (this.enMano ? 0 : G.PIEZA) | G.CARGA), tope = obj ? obj.d : ALCANCE; let mejor = null, ang = 0.16
    if (!this.enMano) for (const p of this.carbon.lista) { if (p.carro) continue; const x = p.pose.p.x - o.x, y = p.pose.p.y - o.y, z = p.pose.p.z - o.z, L = Math.hypot(x, y, z); if (L > ALCANCE || L > tope + 0.45) continue; const a = Math.acos(lim((x * d.x + y * d.y + z * d.z) / L, -1, 1)) - 0.09 / L; if (a < ang) { ang = a; mejor = p } }
    const hacia = (q, max, abre) => { const v = q.clone().sub(o), L = v.length(); return L < max && v.angleTo(d) < abre && L < tope + 0.9 }
    if (!this.ant.enMano && hacia(this.ant.boca, 2.7, 0.2)) return { tipo: 'antorcha' }
    const directa = obj && !this.enMano && this.carbon.porCol.get(obj.col.handle); if (directa && !directa.carro) return { tipo: 'pieza', p: directa }
    if (obj?.col.parent() && this.carro && obj.col.parent().handle === this.carro.cuerpo.handle) return { tipo: 'carro' }
    if (mejor) return { tipo: 'pieza', p: mejor }
    if (hacia(this.galpon.venta, 2.3, 0.5)) return { tipo: 'venta' }
    if (hacia(this.galpon.banco, 2.3, 0.5)) return { tipo: 'banco' }
    return null
  }
  usar() {
    if (this.enMano && !['venta', 'banco'].includes(this.mira?.tipo)) return this.tirar(0)
    const m = this.mira; if (this.carro?.tirando && !['venta', 'banco'].includes(m?.tipo)) { this.carro.soltar(); return this.son.agarrar() }
    if (!m) return
    if (m.tipo === 'pieza') this.juntar(m.p); if (m.tipo === 'carro') { this.carro.agarrar(this.jug); this.son.agarrar() } if (m.tipo === 'antorcha') this.usarAntorcha(); if (m.tipo === 'venta') this.vender(); if (m.tipo === 'banco') this.abrirBanco()
  }
  juntar(p) {
    const cap = capacidad(this.e)
    if (this.mochilaKg + p.kg <= cap) { this.mochila.push({ kg: p.kg, t: p.tipo }); this.carbon.quitar(p); this.son.agarrar(); return }
    this.enMano = p; p.cuerpo.wakeUp(); p.cuerpo.setAngularDamping(8); this.son.agarrar(); if (cap && !this.avisoMochila) { this.avisoMochila = true; this.ui.aviso('No entra más. Vaciala en el carro con Q o vendé.') }
  }
  /** Velocidad para que algo caiga adentro del carro */
  alCarro(o) { const d = this.carro.d, r = () => (Math.random() - 0.5) * 0.5, q = this.carro.mundo(new T.Vector3(r() * d.ancho, d.base + d.alto * 0.7, r() * d.largo)), t = 0.42; return { x: (q.x - o.x) / t, y: (q.y - o.y) / t + 4.9 * t, z: (q.z - o.z) / t } }
  tirar(v) { const p = this.enMano; if (!p) return; this.enMano = null; if (p.fuera || !p.cuerpo) return; p.cuerpo.setAngularDamping(1.6); if (!v && this.mira?.tipo === 'carro') return p.cuerpo.setLinvel(this.alCarro(p.cuerpo.translation()), true); const { d } = this.ojo(), w = this.jug.vel, k = v ? 1 : 0.3; p.cuerpo.setLinvel({ x: d.x * v + w.x * k, y: d.y * v + (v ? 0.6 : 0), z: d.z * v + w.z * k }, true) }
  vaciar(dt) { this.pausaQ = (this.pausaQ || 0) - dt; if (!this.tecla.has('KeyQ') || !this.mochila.length || this.pausaQ > 0) return; this.pausaQ = 0.11; const { o, d } = this.ojo(), dentro = this.mira?.tipo === 'carro', r = this.f.rayo(o, d, 1.2, G.FIJO | G.CARRO), L = dentro ? 0.35 : Math.max(0.35, (r ? r.d : 1.1) - 0.2), w = this.jug.vel, p = { x: o.x + d.x * L, y: o.y + d.y * L, z: o.z + d.z * L }; const u = this.mochila.at(-1); if (this.carbon.crear(u.kg, p, dentro ? this.alCarro(p) : { x: d.x * 0.8 + w.x, y: d.y * 0.8, z: d.z * 0.8 + w.z }, null, u.t)) { this.mochila.pop(); this.son.piedra(0.5) } }
  usarAntorcha() {
    const a = this.ant; if (!a.enMano) { if (this.mira?.tipo === 'antorcha' || a.pos.distanceTo(this.jug.pose.p) < 1.6) { a.enMano = true; this.son.antorcha(); this.sugerido.antorcha = true } return }
    const { o, d } = this.ojo(); let r = this.f.rayo(o, d, 2.3, G.FIJO); if (!r) { const q = o.clone().addScaledVector(d, 0.9); r = this.f.rayo(q, { x: 0, y: -1, z: 0 }, 4, G.FIJO) } if (!r) return this.ui.aviso('No hay dónde clavarla')
    const n = r.n, s = Math.sign(-(n.x * d.x + n.y * d.y + n.z * d.z)) || 1, N = Math.abs(n.y) > 0.98 ? { x: n.x, y: Math.abs(n.y), z: n.z } : { x: n.x * s, y: n.y * s, z: n.z * s }, techo = N.y < -0.5
    a.clavar(new T.Vector3(r.p.x + N.x * 0.03, r.p.y + N.y * 0.03 - (techo ? 0.5 : N.y > 0.7 ? 0.09 : 0.12), r.p.z + N.z * 0.03), techo ? { x: 0, y: 1, z: 0 } : N); this.antN = techo ? [0, 1, 0] : [N.x, N.y, N.z]; this.son.antorcha(); this.son.tierra()
  }
  cuidarAntorcha() { // si le cavaron el apoyo, cae hasta el próximo suelo
    const a = this.ant; if (a.enMano || a.pos.y > -0.3) return; const n = this.antN, q = a.pos; if (this.terreno.valor(q.x - n[0] * 0.12, q.y - n[1] * 0.12, q.z - n[2] * 0.12) < 0.1 && this.terreno.valor(q.x, q.y + 0.3, q.z) > 0) return
    const r = this.f.rayo({ x: q.x + n[0] * 0.15, y: q.y + 0.25, z: q.z + n[2] * 0.15 }, { x: 0, y: -1, z: 0 }, 15, G.FIJO); if (r) { a.clavar(new T.Vector3(r.p.x, r.p.y - 0.06, r.p.z), { x: 0, y: 1, z: 0 }); this.antN = [0, 1, 0] } else a.enMano = true
  }
  libre() { return (x, y, z) => Math.min(this.jug.distancia(x, y, z), this.carro ? this.carro.distancia(x, y, z) : 9) }

  // ---------- Rastra ----------
  /** Plano que sigue la rastra: nace en el piso bajo los pies, al apretar, y no cambia hasta soltar */
  anclar() { const p = this.jug.pies, r = this.terreno.rayo({ x: p.x, y: p.y + 0.7, z: p.z }, { x: 0, y: -1, z: 0 }, 1.6), g = this.jug.giro; return { x: p.x, y: r ? r.p.y : p.y - 0.02, z: p.z, dx: -Math.sin(g), dz: -Math.cos(g), s: MODOS[this.modo][1] * PENDIENTE } }
  altoDe(q) { return (x, z) => { if (!q.s) return q.y; const a = (x - q.x) * q.dx + (z - q.z) * q.dz; return a < -0.05 ? null : q.y + a * q.s } }
  /** Aro que muestra hasta dónde y a qué altura va a quedar el piso */
  crearGuia() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(49 * 3 + 9), 3)); const i = []; for (let k = 0; k < 48; k++) i.push(k, k + 1); i.push(49, 50, 50, 51); g.setIndex(i); const m = new T.LineSegments(g, new T.LineBasicMaterial({ color: '#ffc873', transparent: true, opacity: 0.55, depthTest: false, fog: false })); m.frustumCulled = m.visible = false; m.renderOrder = 5; return m }
  verGuia() {
    const g = this.guia; g.visible = false; if (this.manos.tipo !== 'rastra' || this.enMano || !this.activo()) return; const { o, d } = this.ojo(), t = this.terreno.rayo(o, d, ALCANCE); if (!t || t.p.y > -0.3) return
    const q = (this.apreta && this.plano) || this.anclar(), f = this.altoDe(q), R = this.manos.d.radio * 0.86, a = g.geometry.attributes.position, pon = (i, x, z) => { let y = f(x, z); if (y === null) { const k = (x - q.x) * q.dx + (z - q.z) * q.dz; x -= q.dx * k; z -= q.dz * k; y = q.y } a.setXYZ(i, x, y + 0.02, z) }
    for (let i = 0; i <= 48; i++) pon(i, t.p.x + Math.cos(i / 48 * 6.2832) * R, t.p.z + Math.sin(i / 48 * 6.2832) * R)
    const L = R * 0.55, px = q.dz * L * 0.35, pz = -q.dx * L * 0.35; pon(49, t.p.x + px, t.p.z + pz); pon(50, t.p.x + q.dx * L * 0.5, t.p.z + q.dz * L * 0.5); pon(51, t.p.x - px, t.p.z - pz); a.needsUpdate = true; g.visible = true
  }

  // ---------- Golpes ----------
  golpear(secundario) { if (this.manos.tipo === 'rastra' && !this.manos.ocupada && !this.plano) this.plano = this.anclar(); if (this.manos.golpear(() => this.pegar(secundario))) this.son.aire() }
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
      if (secundario) this.terreno.alisar(p.x, p.y, p.z, D.radio * 1.35, 0.85, this.libre()); else if (this.terreno.rellenar(p.x + n.x * 0.02, p.y + n.y * 0.02, p.z + n.z * 0.02, D.radio, this.libre()) < 0.0004) { this.son.no(); return 0 }
      this.golpes = this.golpes.filter((g) => Math.hypot(g.x - p.x, g.y - p.y, g.z - p.z) > D.radio); this.son.pison(); cam.x -= 0.02; this.part.nube(p, n, 7, 0.26); this.part.astilla(p, n, tierra, 7, 1, 0.022); this.cambio(p, D.radio); return 0.04
    }
    if (t.material === ROCA) { this.son.roca(); this.part.chispas(p, n, 7); cam.x += 0.02; if (!this.avisoRoca) { this.avisoRoca = true; this.ui.aviso('Roca madre: no se puede romper') } return 0.07 }
    const c = (k) => ({ x: p.x + d.x * k, y: p.y + d.y * k, z: p.z + d.z * k })
    const min = esMineral(t.material) && MINERALES[t.material], saca = (s) => { if (!Object.keys(s).length) return; this.carbon.sacar(s, p, hacia); for (const k in s) if (k > 1 && !this.sugerido['m' + k] && s[k] > 0.001) { this.sugerido['m' + k] = true; this.ui.aviso(`Encontraste ${MINERALES[k].nombre}: se vende a $ ${MINERALES[k].precio} el kilo`) } }
    if (tipo === 'pala') {
      if (min) { const q = c(0); this.terreno.cavar(q.x, q.y, q.z, 0.24, 0.05, 0.006); this.son.roca(); this.part.chispas(p, n, 5); this.part.astilla(p, n, min.color, 3, 1, 0.012); cam.x += 0.016; if (!this.sugerido.pico) { this.sugerido.pico = true; this.ui.aviso('La pala no puede con las vetas. Usá el pico (2).') } this.cambio(p, 0.3); return 0.06 }
      const q = c(D.radio * 0.42), s = this.terreno.cavar(q.x, q.y, q.z, D.radio, 9, 0); this.son.pala(); cam.x -= 0.018; cam.y += (Math.random() - 0.5) * 0.012
      this.part.astilla(p, hacia, tierra, 20, 1.9, 0.034); this.part.nube(p, hacia, 9, 0.34); saca(s); this.cambio(p, D.radio); return 0.03
    }
    // Pico
    if (!min) { const q = c(D.radio * 0.4), s = this.terreno.cavar(q.x, q.y, q.z, D.radio, 9, 0); this.son.tierra(); cam.x -= 0.016; this.part.astilla(p, hacia, tierra, 11, 1.7, 0.026); this.part.nube(p, hacia, 5, 0.24); saca(s); this.cambio(p, D.radio); return 0.03 }
    let g = this.golpes.find((g) => Math.hypot(g.x - p.x, g.y - p.y, g.z - p.z) < 0.46); if (!g) { g = { ...p, d: 0 }; this.golpes.push(g); if (this.golpes.length > 24) this.golpes.shift() } else { g.x += (p.x - g.x) * 0.4; g.y += (p.y - g.y) * 0.4; g.z += (p.z - g.z) * 0.4 }
    g.max = min.dureza; g.d += D.golpe; const k = g.d / g.max
    if (k >= 0.999) {
      this.golpes.splice(this.golpes.indexOf(g), 1); const q = c(D.quiebre * 0.4), s = this.terreno.cavar(q.x, q.y, q.z, D.quiebre, D.quiebre * 0.5, 9); saca(s); this.son.quiebre(); cam.x -= 0.045; cam.y += (Math.random() - 0.5) * 0.04
      this.part.astilla(p, hacia, min.color, 46, 2.6, 0.034); this.part.nube(p, hacia, 18, 0.5, 0.35); this.part.chispas(p, n, 10); this.cambio(p, D.quiebre); return 0.1
    }
    const s = this.terreno.cavar(p.x, p.y, p.z, 0.27, 0.06, D.muesca); saca(s); this.son.carbon(k); cam.x += 0.012; cam.y += (Math.random() - 0.5) * 0.014
    this.part.astilla(p, hacia, min.color, 7 + Math.round(k * 9), 1.7, 0.016 + k * 0.01); this.part.chispas(p, n, 4); this.part.nube(p, hacia, 3, 0.2, 0.3); this.cambio(p, 0.3); return 0.055
  }
  mallasTiene(col) { for (const q of this.mallas.trozos.values()) if (q.col.handle === col.handle) return true; return false }
  cambio(p, r) { this.mallas.actualizar(); this.carbon.despertar(p.x, p.y, p.z, r + 1); if (this.carro && this.carro.distancia(p.x, p.y, p.z) < r + 0.8) this.carro.cuerpo.wakeUp(); this.revisar = 2; this.sucio = true; this.pintarGrietas() }
  pintarGrietas() { const L = [...this.golpes].sort((a, b) => b.d / b.max - a.d / a.max); GRIETAS.value.forEach((v, i) => { const g = L[i]; g ? v.set(g.x, g.y, g.z, lim(g.d / g.max)) : v.set(0, 0, 0, 0) }) }

  // ---------- Venta y mejoras ----------
  carroEnGalpon() { return !!this.carro && enGalpon(this.carro.pose.p) }
  aVender() { const c = this.carroEnGalpon(); return this.carbon.lista.filter((p) => (p.carro ? c : enGalpon(p.pose.p))) }
  valor() { if (this.venta) return 0; return this.aVender().reduce((a, p) => a + valorDe({ kg: p.kg, t: p.tipo }), 0) + this.mochila.reduce((a, p) => a + valorDe(p), 0) }
  vender() { if (this.venta) return; const L = this.aVender(), v = this.valor(); if (!v) { this.son.no(); return this.ui.aviso('Traé mineral de la mina: en la mano, en la mochila o en el carro.') } this.venta = { t: 0, n: 0, paso: lim(1.6 / (L.length + this.mochila.length), 0.025, 0.11) }; this.sugerido.venta = true }
  pasoVenta(dt) {
    const v = this.venta; if (!v) return; v.t -= dt
    while (v.t <= 0) {
      v.t += v.paso; let v1; if (this.mochila.length) v1 = valorDe(this.mochila.pop()); else { const p = this.aVender()[0]; if (!p) { this.venta = null; this.sucio = true; this.guardar(); return } if (p === this.enMano) this.enMano = null; v1 = valorDe({ kg: p.kg, t: p.tipo }); this.carbon.quitar(p) }
      this.e.dinero += v1; this.son.moneda(v.n++); v.total = (v.total || 0) + v1; this.ui.ganancia(v.total); this.part.nube(this.galpon.venta, { x: 0, y: 1, z: 0 }, 1, 0.14, 0.3)
    }
  }
  abrirBanco(cual = 'banco') { this.enBanco = true; this.tecla.clear(); this.apreta = this.apreta2 = false; this.ui[cual](); this.ui.pantalla(cual); document.exitPointerLock?.() }
  cerrarBanco() { if (!this.enBanco) return; this.enBanco = false; this.ui.pantalla(null); this.capturar() }
  pagar(n) { if (this.e.dinero + 1e-6 < n) { this.son.no(); return false } this.e.dinero -= n; this.son.compra(); this.sucio = true; return true }
  /** Por qué no se puede comprar el próximo nivel, aparte de la plata */
  traba(k) { if (!abierto(this.e, k)) return 'Se abre al tener ' + vecinos(k).map((v) => RED[v].nombre.toLowerCase()).join(' o '); return k === 'carro' && this.carro && !this.carroEnGalpon() ? 'Traé el carro al galpón para cambiarlo' : '' }
  comprar(k) {
    const p = precioDe(this.e, k); if (p === null || this.traba(k) || !this.pagar(p)) return false; this.sugerido.compra = true; this.nivel(k, nivelDe(this.e, k) + 1)
    if (k === 'pison' || k === 'rastra') this.manos.poner(k, herramienta(this.e, k))
    if (k === 'pison' && this.e.pison === 1) this.ui.aviso('Pisón: clic rellena, clic derecho alisa'); if (k === 'rastra' && this.e.rastra === 1) this.ui.aviso('Rastra: mantené el clic y caminá. Clic derecho cambia entre piso y rampa.'); this.guardar(); return true
  }
  /** Pone un nodo en el nivel n (como se ve en la red) */
  nivel(k, n) {
    n = lim(n, RED[k].piso || 0, topeDe(k)); if (n === nivelDe(this.e, k)) return
    if (k === 'carro') this.cambiarCarro(n); else this.e[k] = n - (RED[k].piso || 0)
    if (this.manos.tipo === k) this.manos.poner(k, herramienta(this.e, k)); this.efectos(); this.sucio = true
  }
  /** Lleva las mejoras a lo que las usa */
  efectos() {
    const e = this.e, m = this.manos; this.jug.andar = andar(e); this.ant.potencia(alumbra(e)); if (this.carro) this.carro.liviano = engrase(e)
    if (!e[m.tipo] && (m.tipo === 'pison' || m.tipo === 'rastra')) m.poner('pala', herramienta(e, 'pala')); else m.d = herramienta(e, m.tipo)
  }
  /** Cambia el carro por el del nivel n (0: ninguno). La carga pasa al nuevo; si no hay, queda en el piso. */
  cambiarCarro(n) {
    const c = this.carro, L = c ? [...c.carga] : []; let p, q, y = 0; if (c) { p = c.pose.p.clone(); q = c.pose.q.clone(); c.soltar(); y = c.d.base }
    if (!n) { for (const u of L) this.carbon.sacarDelCarro(u); c?.quitar(); this.carro = null; this.e.carro = 0; return }
    if (!c) for (const u of this.carbon.lista) if (u.cuerpo && Math.hypot(u.pose.p.x - LUGAR_CARRO[0], u.pose.p.z - LUGAR_CARRO[2]) < 1 && u.pose.p.y > -0.2) u.cuerpo.setTranslation({ x: u.pose.p.x, y: 1, z: u.pose.p.z }, true)
    for (const u of L) this.carbon.porCol.delete(u.col.handle)
    c?.quitar(); if (p) p.y += 0.06; this.ponerCarro(n - 1, p, q); const d = this.carro.d, a = c && [d.ancho / c.d.ancho, d.largo / c.d.largo]
    for (const u of L) { u.local.y += d.base - y; if (a[0] < 1) { u.local.x *= a[0]; u.local.z *= a[1] } this.carbon.pegar(u, this.carro) }
  }

  /** Menú de desarrollador: pedazos de un mineral delante del jugador */
  soltarMineral(t, kg) { const { d } = this.ojo(), p = this.jug.pose.p, l = Math.hypot(d.x, d.z) || 1; for (; kg > 0.05; kg -= 2.5) this.carbon.crear(Math.min(2.5, kg), { x: p.x + (d.x / l) * 0.5 + (Math.random() - 0.5) * 0.3, y: p.y + 0.3 + kg * 0.03, z: p.z + (d.z / l) * 0.5 + (Math.random() - 0.5) * 0.3 }, null, null, t) }

  // ---------- Tiempo ----------
  paso() {
    const T_ = this.tecla, a = this.activo(), e = this.ent; e.x = a ? T_.has('KeyD') - T_.has('KeyA') : 0; e.z = a ? T_.has('KeyS') - T_.has('KeyW') : 0; e.correr = T_.has('ShiftLeft'); e.saltar = a && T_.has('Space')
    this.jug.paso(e, this.carro); this.carro?.paso(this.jug)
    const p = this.enMano; if (p) { if (p.fuera || !p.cuerpo) this.enMano = null; else { const { o, d } = this.ojo(), q = o.addScaledVector(d, 0.85); q.y -= 0.12; const t = p.cuerpo.translation(), x = q.x - t.x, y = q.y - t.y, z = q.z - t.z, L = Math.hypot(x, y, z); if (L > 1.7) this.tirar(0); else { const k = Math.min(14, 9 / Math.max(L, 0.01)); p.cuerpo.setLinvel({ x: x * k, y: y * k, z: z * k }, true) } } }
    this.f.mundo.step(); this.jug.tras()
    if (this.carro) { const volco = this.carro.tras(this.terreno, this.jug); this.carbon.tras(this.carro, this.enMano); if (volco) for (const q of [...this.carro.carga]) this.carbon.sacarDelCarro(q) } else this.carbon.tras(null, this.enMano)
    if (this.revisar && !--this.revisar) this.cuidarAntorcha()
  }
  avanzar(dt) {
    this.reloj += dt; this.acum = Math.min(this.acum + dt, PASO * 5); while (this.acum >= PASO) { this.acum -= PASO; this.paso() }
    const a = this.acum / PASO, j = this.jug; j.camara(a, dt); this.cam.updateMatrixWorld()
    const act = this.activo(); this.mira = act ? this.mirarA() : null
    if (act) { if ((this.apreta || (this.apreta2 && this.manos.tipo === 'pison')) && !this.enMano) this.golpear(!this.apreta); this.vaciar(dt)
      if (this.tecla.has('KeyE') && capacidad(this.e) && this.mira?.tipo === 'pieza' && (this.repetir -= dt) < 0 && this.mochilaKg + this.mira.p.kg <= capacidad(this.e)) { this.repetir = 0.13; this.juntar(this.mira.p) } }
    this.manos.actualizar(dt, !!this.enMano, this.mdx, this.mdy, j.balanceo, j.andado, !this.ant.enMano); this.mdx = this.mdy = 0; this.pasoVenta(dt)
    this.verGuia(); if (this.silueta) { const s = this.cuerpo; s.visible = !this.ant.enMano; if (s.visible) { const p = j.pies; s.position.set(this.cam.position.x, p.y, this.cam.position.z); s.rotation.y = j.giro + Math.PI; const t = this.manos.t; poseAndar(this.silueta.huesos, (j.andado / 1.05) * Math.PI, j.balanceo, t < 1 ? Math.sin(t * Math.PI) : 0) } }
    this.carro?.dibujar(a, j.ojoY - j.ojo.y, this.cam); this.carbon.dibujar(a); this.ant.actualizar(dt, lim(j.rapidez / 5 || 0)); this.part.actualizar(dt, this.cam.position, this.ant.luz.position, this.alto)
    const c = this.carro, dist = this.ant.boca.distanceTo(this.cam.position); this.son.cuadro(dt, { arrastre: c && this.jugando ? c.rapidez * (c.tirando ? 1 : 0.6) : 0, ruedas: c?.nivel > 0, fuego: lim(1.3 - dist / 6), hondo: suave(0, 6, -this.cam.position.y) })
    if (this.jugando) { this.ui.hud(); this.indicaciones(); this.consejos(dt) }
    if ((this.tGuardar = (this.tGuardar || 0) + dt) > 20) { this.tGuardar = 0; if (this.jugando) this.guardar() }
  }
  /** Una línea por vez, hasta la primera compra */
  consejos(dt) {
    if ((this.tCon = (this.tCon || 0) - dt) > 0) return; this.tCon = 0.3; const s = this.sugerido, y = this.jug.pies.y; if (this.ant.enMano) s.antorcha = true; if (y < -2.6) s.bajar = true; if (this.carbon.lista.length || this.mochila.length) s.picar = true; if (this.enMano || this.mochila.length || this.carro?.carga.size) s.juntar = true
    const L = [['antorcha', 'Acercate a la antorcha de la pared y tomala con F'], ['bajar', 'Bajá por la escalera a la mina'], ['picar', 'Buscá una veta negra y partila con el pico (2)'], ['juntar', 'Juntá los pedazos con E'], ['venta', 'Subí lo que juntaste y vendelo en la tolva del galpón'], ['compra', this.e.dinero >= 40 ? 'En el banco del galpón hay herramientas mejores' : '']]
    let i = L.length - 1; while (i >= 0 && !s[L[i][0]]) i--; this.ui.consejo(this.op.consejos && !this.enBanco ? L[i + 1]?.[1] || '' : '')
  }
  indicaciones() {
    const L = [], m = this.mira, c = this.carro
    if (this.enMano) L.push(['E', m?.tipo === 'carro' ? 'Echar al carro' : 'Soltar'], ['Clic', 'Tirar'])
    if (c?.tirando && m?.tipo !== 'venta' && m?.tipo !== 'banco') L.push(['E', 'Soltar la soga'])
    else if (m?.tipo === 'pieza') L.push(['E', `${this.mochilaKg + m.p.kg <= capacidad(this.e) ? 'Guardar' : 'Agarrar'} ${MINERALES[m.p.tipo].nombre} (${m.p.kg.toLocaleString('es-AR')} kg, $ ${Math.max(1, Math.round(m.p.kg * MINERALES[m.p.tipo].precio))})`])
    else if (m?.tipo === 'carro' && !this.enMano) { L.push(['E', 'Tirar del carro']); if (this.mochila.length) L.push(['Q', 'Vaciar la mochila en el carro']) }
    else if (m?.tipo === 'antorcha') L.push(['F', 'Tomar la antorcha'])
    if (m?.tipo === 'venta') { const v = this.valor(); L.push(['E', v ? `Vender todo ($ ${Math.round(v)})` : 'Vender mineral']) }
    if (m?.tipo === 'banco') L.push(['E', 'Mejoras'])
    if (!m && !this.enMano && this.manos.tipo === 'rastra') L.push(['Clic', 'Nivelar: ' + MODOS[this.modo][0]], ['Clic der.', 'Cambiar a ' + MODOS[(this.modo + 1) % 3][0]])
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
    const lim_ = this.convertir, e = { version: 2, e: { ...this.e }, mano: this.manos.tipo, sugerido: this.sugerido, mochila: [...this.mochila], jug: { p: [p.x, p.y + 0.02, p.z], giro: this.jug.giro, cabeceo: this.jug.cabeceo }, ant: { enMano: this.ant.enMano, p: v(this.ant.pos), n: this.antN }, carro: this.carro && { nivel: this.carro.nivel, p: v(this.carro.pose.p), q: w(this.carro.pose.q) }, piezas: this.carbon.lista.map((p) => (p.carro ? { kg: p.kg, t: p.tipo, l: 1, p: v(p.local), q: w(p.localQ) } : { kg: p.kg, t: p.tipo, p: v(p.pose.p), q: w(p.pose.q) })) }
    try { const ok = await this.guardado.guardar(e, L.map((c) => [c, this.terreno.leerTrozo(c)]), lim_); if (ok && lim_) this.convertir = false; return ok } catch (x) { for (const c of L) this.terreno.tocados.add(c); console.warn('No se pudo guardar', x); return false }
  }
  async nueva() { this.borrando = true; await this.guardado.borrar(); try { sessionStorage.setItem('nueva', '1') } catch { /* sigue igual */ } location.reload() }
}
const juego = new Juego(); if (import.meta.env.DEV) window.juego = juego
juego.iniciar().catch((e) => { console.error(e); document.querySelector('#carga-ini').textContent = 'No se pudo abrir el juego: ' + (e.message || e) })
