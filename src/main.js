import * as T from 'three'
import { Fisica, G, PASO } from './fisica.js'
import { Terreno, CARBON, ROCA } from './terreno.js'
import { MallaTerreno } from './malla-terreno.js'
import { crearMaterial, GRIETAS } from './material.js'
import { cargarModelos } from './modelos.js'
import { crearGalpon, enGalpon } from './galpon.js'
import { Jugador, ALTO } from './jugador.js'
import { Carbon } from './carbon.js'
import { Carro } from './carro.js'
import { Antorcha } from './antorcha.js'
import { Manos, LISTA } from './manos.js'
import { Particulas } from './particulas.js'
import { Sonido } from './sonido.js'
import { Interfaz } from './interfaz.js'
import { Guardado } from './guardado.js'
import { crearPost } from './post.js'
import { PRECIO_KG, MOCHILAS, CARROS, DUREZA_CARBON, LUGAR_CARRO, PALAS, PICOS, PISONES } from './datos.js'
import { lim, suave } from './ruido.js'
import { Vestidor } from './vestidor.js'
import { crearMinero, poseAndar } from './minero.js'
import { leerOpciones, guardarOpciones, leerAspecto, guardarAspecto } from './opciones.js'
const ALCANCE = 2.5, COL = { tierra: '#6b452a', carbon: '#23242b', roca: '#4c4d55' }
const NIVELES = { pala: PALAS, pico: PICOS, mochila: MOCHILAS, pison: PISONES }

class Juego {
  async iniciar() {
    this.guardado = new Guardado(); await this.guardado.abrir()
    const [f, partida] = await Promise.all([Fisica.crear(), this.guardado.leer().catch(() => null), cargarModelos(['pico', 'pala', 'pison', 'antorcha', ...CARROS.map((c) => c.modelo)])]); this.f = f; const s = partida?.estado
    this.op = leerOpciones(); this.aspecto = leerAspecto(); this.pantalla = 'menu'
    this.e = { dinero: 0, pala: 0, pico: 0, mochila: 0, pison: 0, ...s?.e }
    const r = this.r = new T.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }); r.toneMapping = T.NoToneMapping; r.outputColorSpace = T.LinearSRGBColorSpace; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.info.autoReset = false; document.body.prepend(r.domElement)
    const es = this.escena = new T.Scene(); es.background = new T.Color('#020202'); es.fog = new T.FogExp2('#060403', 0.05); this.cam = new T.PerspectiveCamera(74, 1, 0.03, 60); es.add(this.cam)
    es.add(new T.HemisphereLight('#6a7ea6', '#4a3a2c', 0.62)); const v = new T.PointLight('#929aa6', 0.32, 5, 1.6); v.position.set(0, 0.1, 0.1); this.cam.add(v) // vista acostumbrada a la oscuridad
    this.terreno = new Terreno(7); if (partida) for (const [c, q] of partida.trozos) this.terreno.ponerTrozo(c, q)
    this.mallas = new MallaTerreno(this.terreno, f, crearMaterial({ terreno: true })); this.mallas.todo(); es.add(this.mallas.grupo)
    this.galpon = crearGalpon(f); es.add(this.galpon.malla)
    this.jug = new Jugador(f, this.terreno, this.cam, s?.jug?.p); if (s?.jug) { this.jug.giro = s.jug.giro; this.jug.cabeceo = s.jug.cabeceo } this.manos = new Manos(this.cam); this.manos.poner(s?.mano || 'pala', this.e[s?.mano || 'pala'])
    this.carbon = new Carbon(f, this.terreno, es); this.part = new Particulas(es, this.terreno); this.son = new Sonido(); this.ant = new Antorcha(es, this.cam, this.terreno)
    if (s?.ant) { this.ant.enMano = s.ant.enMano; this.ant.clavar(new T.Vector3(...s.ant.p), new T.Vector3(...s.ant.n)); this.ant.enMano = s.ant.enMano; this.antN = s.ant.n } else { this.antN = [0, 0, 1]; this.ant.clavar(new T.Vector3(-0.55, 1.25, -2.62), new T.Vector3(0, 0, 1)) }
    if (!s) this.ponerCarro(0); else if (s.carro) this.ponerCarro(s.carro.nivel, new T.Vector3(...s.carro.p), new T.Quaternion(...s.carro.q))
    this.mochila = s?.mochila || []; for (const p of s?.piezas || []) { const q = this.carbon.crear(p.kg, new T.Vector3(...p.p), null, new T.Quaternion(...p.q)); if (p.l && this.carro) { q.local = new T.Vector3(...p.p); q.localQ = new T.Quaternion(...p.q); this.carbon.porCol.delete(q.col.handle); f.mundo.removeRigidBody(q.cuerpo); q.cuerpo = null; this.carbon.pegar(q, this.carro) } }
    this.golpes = []; this.venta = null; this.enMano = null; this.ent = { x: 0, z: 0 }; this.tecla = new Set(); this.jugando = false; this.acum = 0; this.reloj = 0; this.mdx = this.mdy = 0; this.sigue = !!s; this.sugerido = { ...s?.sugerido }
    this.jug.alPisar = (k) => this.son.paso(k, this.pisoMadera()); this.carbon.alMeter = () => this.son.piedra(0.6)
    this.post = crearPost(r, es, this.cam); this.escala = 1; addEventListener('resize', () => this.medir())
    this.vest = new Vestidor(this.galpon.malla)
    // Silueta del jugador: no se ve, pero hace sombra cuando la antorcha queda clavada
    this.sinColor = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false }); this.cuerpo = new T.Group(); es.add(this.cuerpo); this.vestir(this.aspecto)
    this.ui = new Interfaz(this); this.controles(); this.aplicar(); this.f.mundo.step(); this.avanzar(1 / 60); this.dibujar('juego'); this.vest.actualizar(9)
    const de0 = sessionStorage.getItem('nueva'); sessionStorage.removeItem('nueva'); de0 ? this.ui.vestidor(true) : this.ui.pantalla('menu'); this.dibujar(); document.querySelector('#cargando').hidden = true
    if (!this.guardado.db) this.ui.aviso('Este navegador no permite guardar: la partida se pierde al cerrar'); this.ultimo = performance.now(); r.setAnimationLoop((t) => this.cuadro(t)); if (this.terreno.tocados.size) this.terreno.tocados.clear()
  }
  /** Cambia el aspecto en todos lados: portada, manos y sombra */
  vestir(A) { this.aspecto = A; guardarAspecto(A); this.vest.vestir(A); this.manosViejas = true }
  vestirManos() { if (!this.manosViejas) return; this.manosViejas = false; const A = this.aspecto; this.manos.vestir(A); this.ant.brazo.vestir(A); this.silueta?.quitar(); this.silueta = crearMinero({ ...A, puño: false }); this.silueta.malla.material = this.sinColor; this.silueta.malla.receiveShadow = false; this.cuerpo.add(this.silueta.grupo) }
  /** Aplica las opciones */
  aplicar() {
    const o = this.op; guardarOpciones(o); this.cam.fov = o.fov; this.son.volumen(o.vol); this.post.final.uniforms.exp.value = 1.25 * o.brillo; this.jug.vaiven = o.vaiven ? 1 : 0; this.escala = 1; this.medir()
    const s = o.calidad === 'baja' ? 512 : 1024; for (const l of [this.ant.luz, this.vest.luz]) if (l.shadow.mapSize.x !== s) { l.shadow.mapSize.set(s, s); l.shadow.map?.dispose(); l.shadow.map = null }
  }
  medir() { const w = innerWidth, h = innerHeight, d = Math.min(devicePixelRatio, { alta: 1.5, media: 1, baja: 0.7 }[this.op.calidad]) * this.escala; this.vest.medir(w, h); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.r.setPixelRatio(d); this.r.setSize(w, h, false); this.post.c.setPixelRatio(d); this.post.c.setSize(w, h); this.alto = h * d }
  ponerCarro(n, p, q) { this.carro = new Carro(this.f, this.escena, n, p || new T.Vector3(...LUGAR_CARRO), q || 0.35); this.carro.chocar(false); this.carro.alCortar = () => this.ui.aviso('Se te escapó la soga') }
  pisoMadera() { const p = this.jug.pies; return p.y > -0.2 || (p.x > 0.7 && p.x < 2.4 && p.z > -3.2 && p.z < 1.5 && p.y > -3.3 + 0.1) }

  // ---------- Entrada ----------
  controles() {
    const d = document, el = this.r.domElement
    d.addEventListener('pointerlockchange', () => { this.ui.ver('#captura', false); if (d.pointerLockElement !== el && this.jugando && !this.enBanco) this.pausar(); else if (d.pointerLockElement === el && (!this.jugando || this.enBanco)) d.exitPointerLock() })
    d.addEventListener('mousemove', (e) => { if (!this.activo()) return; if (Math.abs(e.movementX) > 400 || Math.abs(e.movementY) > 400) return; const k = 0.0021 * this.op.sens; this.jug.mirar(e.movementX * k, e.movementY * k * (this.op.invertir ? -1 : 1)); this.mdx += e.movementX * k; this.mdy += e.movementY * k })
    d.addEventListener('mousedown', (e) => { if (!this.activo()) { if (this.jugando && !this.enBanco) this.capturar(); return } if (e.button === 0) this.apreta = true; if (e.button === 2) this.apreta2 = true; if (e.button === 0 && this.enMano) { this.tirar(4.5); this.apreta = false } })
    d.addEventListener('mouseup', (e) => { if (e.button === 0) this.apreta = false; if (e.button === 2) this.apreta2 = false }); d.addEventListener('contextmenu', (e) => e.preventDefault())
    d.addEventListener('wheel', (e) => { if (!this.activo()) return; const L = ['pala', 'pico', ...(this.e.pison ? ['pison'] : [])]; this.elegir(L[(L.indexOf(this.manos.tipo) + (e.deltaY > 0 ? 1 : L.length - 1)) % L.length]) }, { passive: true })
    d.addEventListener('keydown', (e) => { if (e.code === 'F3') { e.preventDefault(); this.verFps = !this.verFps; return } if (e.repeat) return; if (this.enBanco) { if (e.code === 'KeyE' || e.code === 'Escape') this.cerrarBanco(); return } if (!this.jugando) { if (e.code === 'Escape' && !this.ui.atras() && this.pantalla === 'pausa' && performance.now() - this.tPausa > 250) this.jugar(); return } if (!this.activo()) return; if (['Space', 'Tab'].includes(e.code)) e.preventDefault(); this.tecla.add(e.code); this.pulsar(e.code) })
    d.addEventListener('keyup', (e) => this.tecla.delete(e.code)); addEventListener('blur', () => { this.tecla.clear(); this.apreta = this.apreta2 = false }); d.addEventListener('visibilitychange', () => { if (d.hidden) { if (this.jugando && !this.enBanco) this.pausar(); else this.guardar() } }); addEventListener('pagehide', () => { if (this.sigue) this.guardar() })
  }
  activo() { return this.jugando && !this.enBanco && (this.sinCaptura || document.pointerLockElement === this.r.domElement) }
  /** Pide el mouse. Después de Escape el navegador lo niega por un segundo: reintenta y, si no hay caso, pide un clic. */
  async capturar() {
    if (this.sinCaptura) return; const el = this.r.domElement, n = this.nCap = (this.nCap || 0) + 1, listo = () => document.pointerLockElement === el || !this.jugando || this.enBanco || n !== this.nCap
    for (let i = 0; i < 6; i++) { for (const o of [{ unadjustedMovement: true }, undefined]) { if (listo()) return; try { await el.requestPointerLock(o) } catch { /* se reintenta */ } } await new Promise((r) => setTimeout(r, i ? 300 : 60)); if (listo()) return; if (i === 1) this.ui.ver('#captura', true) }
  }
  jugar() { this.son.iniciar(); this.vestirManos(); this.jugando = true; this.pantalla = 'juego'; this.sigue = true; this.ui.pantalla(null); document.activeElement?.blur?.(); this.capturar() }
  pausar() { this.jugando = false; this.pantalla = 'pausa'; this.tPausa = performance.now(); this.tecla.clear(); this.apreta = this.apreta2 = false; this.ui.ver('#captura', false); this.ui.pantalla('pausa'); this.son.callar(); this.ui.txt('#guardado', 'Guardando…'); this.guardar().then((si) => this.ui.txt('#guardado', si ? 'Partida guardada' : 'No se pudo guardar la partida')) }
  alMenu() { this.pantalla = 'menu'; this.ui.pantalla('menu') }
  pulsar(c) {
    if (c === 'Digit1') this.elegir('pala'); if (c === 'Digit2') this.elegir('pico'); if (c === 'Digit3' && this.e.pison) this.elegir('pison')
    if (c === 'KeyF') this.usarAntorcha(); if (c === 'KeyE') { this.usar(); this.repetir = 0.3 }
  }
  elegir(t) { if (this.manos.tipo === t || this.manos.ocupada) return; this.manos.poner(t, this.e[t]); this.son.ruido(900, 0.08, 0.1, { tipo: 'bandpass' }) }

  // ---------- Mirar y usar ----------
  get mochilaKg() { return this.mochila.reduce((a, b) => a + b, 0) }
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
    if (m.tipo === 'pieza') this.juntar(m.p); if (m.tipo === 'carro') { this.carro.agarrar(); this.son.agarrar() } if (m.tipo === 'antorcha') this.usarAntorcha(); if (m.tipo === 'venta') this.vender(); if (m.tipo === 'banco') this.abrirBanco()
  }
  juntar(p) {
    const cap = MOCHILAS[this.e.mochila].kg
    if (this.mochilaKg + p.kg <= cap) { this.mochila.push(p.kg); this.carbon.quitar(p); this.son.agarrar(); return }
    this.enMano = p; p.cuerpo.wakeUp(); p.cuerpo.setAngularDamping(8); this.son.agarrar(); if (cap && !this.avisoMochila) { this.avisoMochila = true; this.ui.aviso('Mochila llena. Vaciala en el carro con Q o vendé.') }
  }
  /** Velocidad para que algo caiga adentro del carro */
  alCarro(o) { const d = this.carro.d, r = () => (Math.random() - 0.5) * 0.5, q = this.carro.mundo(new T.Vector3(r() * d.ancho, d.base + d.alto * 0.7, r() * d.largo)), t = 0.42; return { x: (q.x - o.x) / t, y: (q.y - o.y) / t + 4.9 * t, z: (q.z - o.z) / t } }
  tirar(v) { const p = this.enMano; if (!p) return; this.enMano = null; if (p.fuera || !p.cuerpo) return; p.cuerpo.setAngularDamping(1.6); if (!v && this.mira?.tipo === 'carro') return p.cuerpo.setLinvel(this.alCarro(p.cuerpo.translation()), true); const { d } = this.ojo(), w = this.jug.vel, k = v ? 1 : 0.3; p.cuerpo.setLinvel({ x: d.x * v + w.x * k, y: d.y * v + (v ? 0.6 : 0), z: d.z * v + w.z * k }, true) }
  vaciar(dt) { this.pausaQ = (this.pausaQ || 0) - dt; if (!this.tecla.has('KeyQ') || !this.mochila.length || this.pausaQ > 0) return; this.pausaQ = 0.11; const { o, d } = this.ojo(), dentro = this.mira?.tipo === 'carro', r = this.f.rayo(o, d, 1.2, G.FIJO | G.CARRO), L = dentro ? 0.35 : Math.max(0.35, (r ? r.d : 1.1) - 0.2), w = this.jug.vel, p = { x: o.x + d.x * L, y: o.y + d.y * L, z: o.z + d.z * L }; if (this.carbon.crear(this.mochila.at(-1), p, dentro ? this.alCarro(p) : { x: d.x * 0.8 + w.x, y: d.y * 0.8, z: d.z * 0.8 + w.z })) { this.mochila.pop(); this.son.piedra(0.5) } }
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

  // ---------- Golpes ----------
  golpear(secundario) { if (this.manos.golpear(() => this.pegar(secundario))) this.son.aire() }
  pegar(secundario) {
    const { o, d } = this.ojo(), t = this.terreno.rayo(o, d, ALCANCE), obj = this.f.rayo(o, d, ALCANCE, G.FIJO | G.CARRO), cam = this.jug.golpeCam, D = this.manos.d, tipo = this.manos.tipo
    if (obj && (!t || obj.d < t.d - 0.12)) { if (this.mallasTiene(obj.col)) { /* terreno recién cambiado */ } else { cam.x -= 0.012; if (this.carro?.nivel === 2 && obj.col.parent()) this.son.roca(); else this.son.madera(); this.part.astilla(obj.p, { x: -d.x, y: -d.y, z: -d.z }, '#6b4a2e', 5, 0.8, 0.012); return 0.05 } }
    if (!t) return 0
    const p = t.p, n = t.n, hacia = { x: n.x * 0.6 - d.x * 0.4, y: n.y * 0.6 - d.y * 0.4, z: n.z * 0.6 - d.z * 0.4 }
    if (tipo === 'pison') {
      if (secundario) this.terreno.alisar(p.x, p.y, p.z, D.radio * 1.35, 0.85, this.libre()); else if (this.terreno.rellenar(p.x + n.x * 0.02, p.y + n.y * 0.02, p.z + n.z * 0.02, D.radio, this.libre()) < 0.0004) { this.son.no(); return 0 }
      this.golpes = this.golpes.filter((g) => Math.hypot(g.x - p.x, g.y - p.y, g.z - p.z) > D.radio); this.son.pison(); cam.x -= 0.02; this.part.nube(p, n, 7, 0.26); this.part.astilla(p, n, COL.tierra, 7, 1, 0.022); this.cambio(p, D.radio); return 0.04
    }
    if (t.material === ROCA) { this.son.roca(); this.part.chispas(p, n, 7); cam.x += 0.02; if (!this.avisoRoca) { this.avisoRoca = true; this.ui.aviso('Roca madre: no se puede romper') } return 0.07 }
    const c = (k) => ({ x: p.x + d.x * k, y: p.y + d.y * k, z: p.z + d.z * k })
    if (tipo === 'pala') {
      if (t.material === CARBON) { const q = c(0); this.terreno.cavar(q.x, q.y, q.z, 0.24, 0.05, 0.006); this.son.roca(); this.part.chispas(p, n, 5); this.part.astilla(p, n, COL.carbon, 3, 1, 0.012); cam.x += 0.016; if (!this.sugerido.pico) { this.sugerido.pico = true; this.ui.aviso('La pala no puede con el carbón. Usá el pico (2).') } this.cambio(p, 0.3); return 0.06 }
      const q = c(D.radio * 0.42), s = this.terreno.cavar(q.x, q.y, q.z, D.radio, 9, 0); this.son.pala(); cam.x -= 0.018; cam.y += (Math.random() - 0.5) * 0.012
      this.part.astilla(p, hacia, COL.tierra, 20, 1.9, 0.034); this.part.nube(p, hacia, 9, 0.34); if (s.carbon > 0) this.carbon.sacar(s.carbon, p, hacia); this.cambio(p, D.radio); return 0.03
    }
    // Pico
    if (t.material !== CARBON) { const q = c(D.radio * 0.4), s = this.terreno.cavar(q.x, q.y, q.z, D.radio, 9, 0); this.son.tierra(); cam.x -= 0.016; this.part.astilla(p, hacia, COL.tierra, 11, 1.7, 0.026); this.part.nube(p, hacia, 5, 0.24); if (s.carbon > 0) this.carbon.sacar(s.carbon, p, hacia); this.cambio(p, D.radio); return 0.03 }
    let g = this.golpes.find((g) => Math.hypot(g.x - p.x, g.y - p.y, g.z - p.z) < 0.46); if (!g) { g = { ...p, d: 0 }; this.golpes.push(g); if (this.golpes.length > 24) this.golpes.shift() } else { g.x += (p.x - g.x) * 0.4; g.y += (p.y - g.y) * 0.4; g.z += (p.z - g.z) * 0.4 }
    g.d += D.golpe; const k = g.d / DUREZA_CARBON
    if (k >= 0.999) {
      this.golpes.splice(this.golpes.indexOf(g), 1); const q = c(D.quiebre * 0.4), s = this.terreno.cavar(q.x, q.y, q.z, D.quiebre, D.quiebre * 0.5, 9); this.carbon.sacar(s.carbon, p, hacia); this.son.quiebre(); cam.x -= 0.045; cam.y += (Math.random() - 0.5) * 0.04
      this.part.astilla(p, hacia, COL.carbon, 46, 2.6, 0.034); this.part.nube(p, hacia, 18, 0.5, 0.35); this.part.chispas(p, n, 10); this.cambio(p, D.quiebre); return 0.1
    }
    const s = this.terreno.cavar(p.x, p.y, p.z, 0.27, 0.06, D.muesca); this.carbon.sacar(s.carbon, p, hacia); this.son.carbon(k); cam.x += 0.012; cam.y += (Math.random() - 0.5) * 0.014
    this.part.astilla(p, hacia, COL.carbon, 7 + Math.round(k * 9), 1.7, 0.016 + k * 0.01); this.part.chispas(p, n, 4); this.part.nube(p, hacia, 3, 0.2, 0.3); this.cambio(p, 0.3); return 0.055
  }
  mallasTiene(col) { for (const q of this.mallas.trozos.values()) if (q.col.handle === col.handle) return true; return false }
  cambio(p, r) { this.mallas.actualizar(); this.carbon.despertar(p.x, p.y, p.z, r + 1); if (this.carro && this.carro.distancia(p.x, p.y, p.z) < r + 0.8) this.carro.cuerpo.wakeUp(); this.revisar = 2; this.sucio = true; this.pintarGrietas() }
  pintarGrietas() { const L = [...this.golpes].sort((a, b) => b.d - a.d); GRIETAS.value.forEach((v, i) => { const g = L[i]; g ? v.set(g.x, g.y, g.z, lim(g.d / DUREZA_CARBON)) : v.set(0, 0, 0, 0) }) }

  // ---------- Venta y mejoras ----------
  carroEnGalpon() { return !!this.carro && enGalpon(this.carro.pose.p) }
  aVender() { const c = this.carroEnGalpon(); return this.carbon.lista.filter((p) => (p.carro ? c : enGalpon(p.pose.p))) }
  valor() { if (this.venta) return 0; return (this.aVender().reduce((a, p) => a + p.kg, 0) + this.mochilaKg) * PRECIO_KG }
  vender() { if (this.venta) return; const L = this.aVender(), v = this.valor(); if (!v) { this.son.no(); return this.ui.aviso('Traé carbón de la mina: en la mano, en la mochila o en el carro.') } this.venta = { t: 0, n: 0, paso: lim(1.6 / (L.length + this.mochila.length), 0.025, 0.11) }; this.sugerido.venta = true }
  pasoVenta(dt) {
    const v = this.venta; if (!v) return; v.t -= dt
    while (v.t <= 0) {
      v.t += v.paso; let kg; if (this.mochila.length) kg = this.mochila.pop(); else { const p = this.aVender()[0]; if (!p) { this.venta = null; this.sucio = true; this.guardar(); return } if (p === this.enMano) this.enMano = null; kg = p.kg; this.carbon.quitar(p) }
      this.e.dinero += kg * PRECIO_KG; this.son.moneda(v.n++); v.total = (v.total || 0) + kg * PRECIO_KG; this.ui.ganancia(v.total); this.part.nube(this.galpon.venta, { x: 0, y: 1, z: 0 }, 1, 0.14, 0.3)
    }
  }
  abrirBanco() { this.enBanco = true; this.tecla.clear(); this.apreta = this.apreta2 = false; this.ui.banco(); this.ui.pantalla('banco'); document.exitPointerLock?.() }
  cerrarBanco() { if (!this.enBanco) return; this.enBanco = false; this.ui.pantalla(null); this.capturar() }
  pagar(n) { if (this.e.dinero + 1e-6 < n) { this.son.no(); return false } this.e.dinero -= n; this.son.compra(); this.sucio = true; return true }
  comprar(k) { const s = NIVELES[k][this.e[k] + 1]; if (!s || !this.pagar(s.precio)) return; this.e[k]++; this.sugerido.compra = true; if (LISTA[k] && (this.manos.tipo === k || k === 'pison')) this.manos.poner(k, this.e[k]); if (k === 'pison' && this.e.pison === 1) this.ui.aviso('Pisón: clic rellena, clic derecho alisa'); this.ui.banco(); this.guardar() }
  venderCarro() { if (!this.carroEnGalpon()) return; const c = this.carro; c.soltar(); for (const p of [...c.carga]) this.carbon.sacarDelCarro(p); c.quitar(); this.carro = null; this.e.dinero += c.d.venta; this.son.moneda(3); this.son.moneda(6); this.ui.banco(); this.sucio = true; this.guardar() }
  comprarCarro(n) { if (this.carro || !this.pagar(CARROS[n].precio)) return; for (const p of this.carbon.lista) if (p.cuerpo && Math.hypot(p.pose.p.x - LUGAR_CARRO[0], p.pose.p.z - LUGAR_CARRO[2]) < 1 && p.pose.p.y > -0.2) p.cuerpo.setTranslation({ x: p.pose.p.x, y: 1, z: p.pose.p.z }, true); this.ponerCarro(n); this.ui.banco(); this.guardar() }

  // ---------- Tiempo ----------
  paso() {
    const T_ = this.tecla, a = this.activo(), e = this.ent; e.x = a ? T_.has('KeyD') - T_.has('KeyA') : 0; e.z = a ? T_.has('KeyS') - T_.has('KeyW') : 0; e.correr = T_.has('ShiftLeft'); e.saltar = a && T_.has('Space')
    this.jug.paso(e, this.carro); this.carro?.paso(this.jug)
    const p = this.enMano; if (p) { if (p.fuera || !p.cuerpo) this.enMano = null; else { const { o, d } = this.ojo(), q = o.addScaledVector(d, 0.85); q.y -= 0.12; const t = p.cuerpo.translation(), x = q.x - t.x, y = q.y - t.y, z = q.z - t.z, L = Math.hypot(x, y, z); if (L > 1.7) this.tirar(0); else { const k = Math.min(14, 9 / Math.max(L, 0.01)); p.cuerpo.setLinvel({ x: x * k, y: y * k, z: z * k }, true) } } }
    this.f.mundo.step(); this.jug.tras()
    if (this.carro) { const volco = this.carro.tras(this.terreno); this.carbon.tras(this.carro, this.enMano); if (volco) for (const q of [...this.carro.carga]) this.carbon.sacarDelCarro(q) } else this.carbon.tras(null, this.enMano)
    if (this.revisar && !--this.revisar) this.cuidarAntorcha()
  }
  avanzar(dt) {
    this.reloj += dt; this.acum = Math.min(this.acum + dt, PASO * 5); while (this.acum >= PASO) { this.acum -= PASO; this.paso() }
    const a = this.acum / PASO, j = this.jug; j.camara(a, dt); this.cam.updateMatrixWorld()
    const act = this.activo(); this.mira = act ? this.mirarA() : null
    if (act) { if ((this.apreta || (this.apreta2 && this.manos.tipo === 'pison')) && !this.enMano) this.golpear(!this.apreta); this.vaciar(dt)
      if (this.tecla.has('KeyE') && this.e.mochila && this.mira?.tipo === 'pieza' && (this.repetir -= dt) < 0 && this.mochilaKg + this.mira.p.kg <= MOCHILAS[this.e.mochila].kg) { this.repetir = 0.13; this.juntar(this.mira.p) } }
    this.manos.actualizar(dt, !!this.enMano, this.mdx, this.mdy, j.balanceo, j.andado, !this.ant.enMano); this.mdx = this.mdy = 0; this.pasoVenta(dt)
    if (this.silueta) { const s = this.cuerpo; s.visible = !this.ant.enMano; if (s.visible) { const p = j.pies; s.position.set(this.cam.position.x, p.y, this.cam.position.z); s.rotation.y = j.giro + Math.PI; const t = this.manos.t; poseAndar(this.silueta.huesos, (j.andado / 1.05) * Math.PI, j.balanceo, t < 1 ? Math.sin(t * Math.PI) : 0) } }
    this.carro?.dibujar(a, this.cam); this.carbon.dibujar(a); this.ant.actualizar(dt, lim(j.rapidez / 5 || 0)); this.part.actualizar(dt, this.cam.position, this.ant.luz.position, this.alto)
    const c = this.carro, dist = this.ant.boca.distanceTo(this.cam.position); this.son.cuadro(dt, { arrastre: c && this.jugando ? c.rapidez * (c.tirando ? 1 : 0.6) : 0, ruedas: c?.nivel > 0, fuego: lim(1.3 - dist / 6), hondo: suave(0, 6, -this.cam.position.y) })
    if (this.jugando) { this.ui.hud(); this.indicaciones(); this.consejos(dt) }
    if ((this.tGuardar = (this.tGuardar || 0) + dt) > 20) { this.tGuardar = 0; if (this.jugando) this.guardar() }
  }
  /** Una línea por vez, hasta la primera compra */
  consejos(dt) {
    if ((this.tCon = (this.tCon || 0) - dt) > 0) return; this.tCon = 0.3; const s = this.sugerido, y = this.jug.pies.y; if (this.ant.enMano) s.antorcha = true; if (y < -2.6) s.bajar = true; if (this.carbon.lista.length || this.mochila.length) s.picar = true; if (this.enMano || this.mochila.length || this.carro?.carga.size) s.juntar = true
    const L = [['antorcha', 'Acercate a la antorcha de la pared y tomala con F'], ['bajar', 'Bajá por la escalera a la mina'], ['picar', 'Buscá una veta negra y partila con el pico (2)'], ['juntar', 'Juntá los pedazos con E'], ['venta', 'Subí el carbón y vendelo en la tolva del galpón'], ['compra', this.e.dinero >= 40 ? 'En el banco del galpón hay herramientas mejores' : '']]
    let i = L.length - 1; while (i >= 0 && !s[L[i][0]]) i--; this.ui.consejo(this.op.consejos && !this.enBanco ? L[i + 1]?.[1] || '' : '')
  }
  indicaciones() {
    const L = [], m = this.mira, c = this.carro
    if (this.enMano) L.push(['E', m?.tipo === 'carro' ? 'Echar al carro' : 'Soltar'], ['Clic', 'Tirar'])
    if (c?.tirando && m?.tipo !== 'venta' && m?.tipo !== 'banco') L.push(['E', 'Soltar la soga'])
    else if (m?.tipo === 'pieza') L.push(['E', `${this.mochilaKg + m.p.kg <= MOCHILAS[this.e.mochila].kg ? 'Guardar' : 'Agarrar'} carbón (${m.p.kg.toLocaleString('es-AR')} kg)`])
    else if (m?.tipo === 'carro' && !this.enMano) { L.push(['E', 'Tirar del carro']); if (this.mochila.length) L.push(['Q', 'Vaciar la mochila en el carro']) }
    else if (m?.tipo === 'antorcha') L.push(['F', 'Tomar la antorcha'])
    if (m?.tipo === 'venta') { const v = this.valor(); L.push(['E', v ? `Vender carbón ($ ${Math.round(v)})` : 'Vender carbón']) }
    if (m?.tipo === 'banco') L.push(['E', 'Mejoras'])
    this.ui.indicar(L)
  }
  cuadro(t) {
    const dt = Math.min(0.1, (t - this.ultimo) / 1000); if (this.manual) return; this.ultimo = t; const a = performance.now(); if (this.pantalla === 'menu') this.vest.actualizar(dt); else if (this.jugando) this.avanzar(dt); const b = performance.now(); this.dibujar(); const c = performance.now(); this.contar(dt, b - a, c - b)
  }
  dibujar(cual = this.pantalla) { const p = this.post.c.passes[0], m = cual === 'menu'; p.scene = m ? this.vest.escena : this.escena; p.camera = m ? this.vest.cam : this.cam; this.r.info.reset(); this.post.final.uniforms.t.value = this.reloj % 7; this.post.c.render() }
  contar(dt, logica, dibujo) {
    const q = this.q ||= { n: 0, t: 0, l: 0, d: 0, peor: 0, lento: 0 }; q.n++; q.t += dt; q.l += logica; q.d += dibujo; q.peor = Math.max(q.peor, dt); if (q.t < 0.5) return
    const f = q.n / q.t; this.medida = { fps: f, peor: q.peor * 1000, logica: q.l / q.n, dibujo: q.d / q.n, llamadas: this.r.info.render.calls, tri: this.r.info.render.triangles, escala: this.escala }
    // Si la placa no llega a 55 cuadros, baja la resolución de a poco
    if (this.jugando && document.hasFocus()) { q.lento = f < 55 ? q.lento + 1 : 0; if (q.lento >= 4 && this.escala > 0.6) { this.escala = Math.max(0.6, this.escala - 0.12); this.medir(); q.lento = 0 } }
    const m = this.medida; this.ui.fps(this.verFps ? `${f.toFixed(0)} FPS  peor cuadro ${m.peor.toFixed(1)} ms\nlógica ${m.logica.toFixed(2)} ms  dibujo ${m.dibujo.toFixed(2)} ms\n${m.llamadas} llamadas  ${(m.tri / 1000).toFixed(0)} mil triángulos  escala ${m.escala.toFixed(2)}` : ''); Object.assign(q, { n: 0, t: 0, l: 0, d: 0, peor: 0 })
  }

  // ---------- Guardado ----------
  async guardar() {
    if (this.borrando || !this.jug) return false; const v = (q) => [q.x, q.y, q.z], w = (q) => [q.x, q.y, q.z, q.w], p = this.jug.pies, L = [...this.terreno.tocados]; this.terreno.tocados.clear()
    const e = { version: 1, e: { ...this.e }, mano: this.manos.tipo, sugerido: this.sugerido, mochila: [...this.mochila], jug: { p: [p.x, p.y + 0.02, p.z], giro: this.jug.giro, cabeceo: this.jug.cabeceo }, ant: { enMano: this.ant.enMano, p: v(this.ant.pos), n: this.antN }, carro: this.carro && { nivel: this.carro.nivel, p: v(this.carro.pose.p), q: w(this.carro.pose.q) }, piezas: this.carbon.lista.map((p) => (p.carro ? { kg: p.kg, l: 1, p: v(p.local), q: w(p.localQ) } : { kg: p.kg, p: v(p.pose.p), q: w(p.pose.q) })) }
    try { return await this.guardado.guardar(e, L.map((c) => [c, this.terreno.leerTrozo(c)])) } catch (x) { for (const c of L) this.terreno.tocados.add(c); console.warn('No se pudo guardar', x); return false }
  }
  async nueva() { this.borrando = true; await this.guardado.borrar(); try { sessionStorage.setItem('nueva', '1') } catch { /* sigue igual */ } location.reload() }
}
const juego = new Juego(); if (import.meta.env.DEV) window.juego = juego
juego.iniciar().catch((e) => { console.error(e); document.querySelector('#carga-ini').textContent = 'No se pudo abrir el juego: ' + (e.message || e) })
