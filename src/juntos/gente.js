// Los demás jugadores: dónde están, cómo se los ve y cómo se los oye. Igual para el anfitrión y para los invitados.
import * as T from 'three'
import { Pose, PASO } from '../fisica.js'
import { Jugador, ALTO, OJOS } from '../jugador.js'
import { Sombra } from '../sombra.js'
import { Manos, duraGesto } from '../manos.js'
import { crearLlama } from '../antorcha.js'
import { modelo, MAT } from '../modelos.js'
import { piedra } from '../carbon.js'
import { cargarPersonaje, listoPropio } from '../minero.js'
import { esPropio } from '../propio.js'
import { DE_FABRICA } from '../aspecto.js'
import { herramienta, alumbra } from '../datos.js'
import { ZONAS, zonaEn } from '../zonas.js'
import { lim } from '../ruido.js'
import { medirPaso, cuantoCorre, PASO_ } from '../andar.js'
import { Rastro } from './paquetes.js'
import { F, GESTO, enMano } from './protocolo.js'
const V = new T.Vector3(), W = new T.Vector3(), Q = new T.Quaternion(), UNO = new T.Vector3(1, 1, 1), M = new T.Matrix4(), EN = new T.Matrix4().compose(new T.Vector3(-0.34, -0.43, -0.6), new T.Quaternion().setFromEuler(new T.Euler(-0.12, 0.12, 0.16)), UNO), CERCA = 45

/** Un jugador que se mueve en otra computadora. Sirve donde el juego espera un `Jugador` (pies, distancia, pose…), pero no tiene cuerpo: a dónde va lo dice la red. */
export function lejano(alMover) {
  return Object.assign(Object.create(Jugador.prototype), { pose: new Pose({ x: 0, y: 1, z: 0 }), vel: new T.Vector3(), giro: 0, cabeceo: 0, baja: 0, agachado: false, andado: 0, balanceo: 0, rapidez: 0, sube: 0, golpeCam: new T.Vector2(), vagon: null,
    mover(p) { this.pose = new Pose(p); this.vel.set(0, 0, 0); alMover?.(p) }, agachar(si) { this.agachado = !!si }, sentado(p) { this.agachado = true; this.pose.p0.copy(this.pose.p); this.pose.p.copy(p); this.rapidez = 0 }, mirar() {}, paso() {}, tras() {} })
}
/** El cartel con el nombre. Se dibuja como texto en una imagen: nunca pasa por HTML. */
function cartel(nombre) {
  const c = document.createElement('canvas'), x = c.getContext('2d'), f = '600 34px Georgia, serif'; x.font = f; const w = c.width = Math.ceil(x.measureText(nombre).width) + 28; c.height = 52; x.font = f; x.textBaseline = 'middle'; x.lineWidth = 7; x.lineJoin = 'round'; x.strokeStyle = '#0a0604d0'; x.strokeText(nombre, 14, 27); x.fillStyle = '#f0dcb4'; x.fillText(nombre, 14, 27)
  const t = new T.CanvasTexture(c), s = new T.Sprite(new T.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false })); s.scale.set(w / 52 * 0.17, 0.17, 1); return s
}

export class Compa {
  constructor(juego, n, nombre, aspecto, alMover) {
    Object.assign(this, { J: juego, n, nombre }); const es = juego.escena; this.jug = lejano(alMover); this.rastro = new Rastro(); this.cam = new T.PerspectiveCamera(74, 1, 0.03, 60); this.marcas = 0; this.tipo = null
    this.sombra = new Sombra(es); this.sombra.mat = MAT; this.manos = new Manos(this.cam); this.cartel = cartel(nombre); es.add(this.cartel)
    this.ant = { enMano: true, p: new T.Vector3(), boca: new T.Vector3(), q: new T.Quaternion() }; this.palo = modelo('antorcha', { sombra: false }); this.palo.matrixAutoUpdate = false; this.fuego = crearLlama(); this.luz = juego.luzGente; es.add(this.palo, this.fuego.g); this.reloj = n * 3.7; this.vestir(aspecto)
  }
  vestir(id) { this.aspecto = id; if (esPropio(id) && !listoPropio(id)) { if (this.sombra.min) return; return void cargarPersonaje(DE_FABRICA).then(() => { if (!this.fuera && !this.sombra.min) this.sombra.vestir(DE_FABRICA) }).catch(() => {}) } /* mientras llega el suyo */ cargarPersonaje(id).then(() => { if (!this.fuera && this.aspecto === id) this.sombra.vestir(id) }).catch(() => {}) }
  quitar() { this.fuera = true; const es = this.J.escena; if (this.gema) es.remove(this.gema); this.sombra.min?.quitar(); es.remove(this.sombra.g, this.sombra.util, this.palo, this.fuego.g, this.cartel); if (this.J.ant.lleva === this.jug) this.luz.intensity = 0; this.cartel.material.map.dispose(); this.cartel.material.dispose(); this.fuego.g.traverse((x) => x.geometry?.dispose()) }
  /** Un paso de física: lo lleva a donde estaba a la hora t */
  paso(t, vagon) {
    const j = this.jug, r = this.rastro.en(t); if (!r) return; const [a, b, k] = r, m = k < 0.5 ? a : b, P = j.pose, e = this.J.elev; this.marcas = m.f; const w = m.f & F.VAGON ? vagon(m.w) : null; j.vagon = w
    j.agachado = !!(m.f & F.AGACHADO); j.giro = a.giro + Math.atan2(Math.sin(b.giro - a.giro), Math.cos(b.giro - a.giro)) * k; j.cabeceo = a.cabeceo + (b.cabeceo - a.cabeceo) * k; j.baja = a.baja + (b.baja - a.baja) * k; j.balanceo = a.balanceo; { const t = enMano(m.tipo); if (t !== this.tipo) this.tomar(t) }
    if (w) V.set(w.p.x, w.p.y + 0.24 + ALTO / 2, w.p.z); else { V.lerpVectors(a.p, b.p, k); if (m.f & F.ELEVADOR) { if (!(a.f & F.ELEVADOR)) V.copy(b.p); V.y += e.y + e.dy } } // en el elevador, la altura se cuenta desde la plataforma: así no se hunde en ella
    const salto = P.p.distanceTo(V) > 3; P.p0.copy(salto ? V : P.p); P.p.copy(V); const d = Math.hypot(P.p.x - P.p0.x, P.p.z - P.p0.z); j.vel.set((P.p.x - P.p0.x) / PASO, 0, (P.p.z - P.p0.z) / PASO); j.rapidez = w || salto ? 0 : d / PASO; j.sube = 0
    if (!w && !salto) { const aire = !!(m.f & F.AIRE); j.aire = (j.aire || 0) + (aire - (j.aire || 0)) * 0.22; if (!aire) medirPaso(j, P.p.x - P.p0.x, P.p.z - P.p0.z, PASO); const n = Math.floor(j.andado / PASO_); if (n !== this.nPaso) { this.nPaso = n; if (d > 0.01 && P.p.distanceTo(this.J.cam.position) < 12) this.pisar(0.6 + j.rapidez * 0.1) } }
    if (m !== this.ultima) { this.ultima = m; if (m.golpe < 1 && (this.manos.t >= 1 || m.golpe < this.manos.t - 0.3)) { this.manos.t = m.golpe; this.manos.pego = true; this.manos.freno = 0 } if (m.gesto !== this.vioGesto) { this.vioGesto = m.gesto; const g = this.gesto, n = GESTO[m.gesto]; if (n) this.gesto = { n, t: 0, mano: this.J.ant.lleva !== this.jug && (this.manos.tipo || this.gema || this.J.carros.some((c) => c.quien === this.jug)) ? 1 : 0 }; else if (g && g.t < 0.7) g.t = 0.8 /* lo cortó */ } }
  }
  pisar(k) { const p = this.jug.pies, J = this.J, P = J.elev.P, madera = p.y > -0.2 || J.elev.lleva(this.jug.pose.p) || (p.z > P.z0 - 0.6 && p.z < P.z1 && p.x > P.x0 && p.x < P.x1); J.son.aca({ x: p.x, y: p.y, z: p.z }, () => J.son.paso(k * 0.8, madera ? 'madera' : ZONAS[zonaEn(p.x, p.y, p.z)].suelo)) }
  tomar(t) { this.tipo = t; if (this.gema) this.J.escena.remove(this.gema); this.gema = null; if (typeof t === 'number') { this.gema = piedra(t, MAT); this.gema.castShadow = true; this.J.escena.add(this.gema); t = null } this.manos.poner(t, t && herramienta(this.J.e, t)) }
  /** Pone sus ojos donde mira, para que el juego apunte como si fuera él */
  mirar(p, giro, cabeceo, baja) { const c = this.cam; c.position.set(p.x, p.y - ALTO / 2 + OJOS - baja, p.z); c.rotation.set(cabeceo, giro, 0, 'YXZ'); c.updateMatrixWorld() }
  dibujar(a, dt) {
    const j = this.jug, J = this.J, p = j.pose.en(a, V) || V, L = p.distanceTo(J.cam.position), ver = L < CERCA && L > 0.45 /* encimados, no taparle la pantalla */ && this.rastro.L.length > 0, A = this.ant, s = this.sombra, da = A.enMano = this.J.ant.lleva === this.jug, lleva = !!(this.marcas & F.LLEVA), g = this.gema, muestra = !!g && !lleva && !(this.marcas & (F.OCULTO | F.VAGON)), ge = this.gesto, quieta = this.manos.t < 1 ? 1 - Math.sin(Math.PI * Math.max(0, this.manos.t)) : 1; this.mirar(p, j.giro, lleva ? j.cabeceo : j.cabeceo + (Math.max(-0.5, j.cabeceo) - j.cabeceo) * quieta, j.baja) /* mirando al piso, lo que lleva no baja con los ojos: quedaría adentro del cuerpo. Al pegar, sí */; this.reloj += dt; if (ge && (ge.t += dt / duraGesto(ge.n)) >= 1) this.gesto = null
    this.manos.corre = cuantoCorre(j) * j.balanceo; this.manos.actualizar(dt, lleva || (ge && !ge.mano && ge.t < 0.78) || !!(this.marcas & F.OCULTO), 0, 0, j.balanceo, j.andado, !A.enMano); this.cam.updateMatrixWorld(true); const c = J.carros.find((c) => c.quien === j); if (g) { g.visible = ver && muestra; this.cam.localToWorld(g.position.set(0.2, -0.3, -0.5)); g.quaternion.copy(this.cam.quaternion) }
    s.actualizar({ ver, jug: j, cam: this.cam, manos: this.manos, otra: A.enMano, una: !lleva, carga: lleva ? this.cam.localToWorld(W.set(0, -0.12, -0.85)) : muestra ? this.cam.localToWorld(W.set(0.2, -0.4, -0.5)) /* debajo de la piedra */ : null, soga: c ? c.mano(j) : null, gesto: this.gesto })
    if (!da) { this.palo.visible = this.fuego.g.visible = false; return this.nombrar(p, L, ver) }
    // La antorcha, en la mano izquierda. Si está clavada la dibuja `Antorcha`.
    { M.multiplyMatrices(this.cam.matrixWorld, EN); if (ver && s.min) { s.arrimar('I', M, 0.1); s.agarrar('I', 1, M, 0.1); s.g.updateMatrixWorld(true) } }
    this.palo.matrix.copy(M); this.palo.matrixWorldNeedsUpdate = true; this.palo.visible = this.fuego.g.visible = ver; A.boca.set(0, 0.52, 0).applyMatrix4(M); if (this.palo.visible) this.fuego.mover(this.reloj, A.boca); this.fuego.g.quaternion.identity().slerp(Q.setFromRotationMatrix(M), 0.75)
    const f = alumbra(J.e); this.luz.distance = 15 * f; this.luz.intensity = 6.6 * f * this.fuego.brillo(this.reloj); this.luz.position.copy(A.boca).y += 0.14; if (J.terreno.valor(this.luz.position.x, this.luz.position.y, this.luz.position.z) < 0.1) this.luz.position.copy(this.cam.position)
    this.nombrar(p, L, ver)
  }
  /** El nombre arriba de la cabeza. Con la opción puesta también se ve detrás de la roca, a cualquier distancia y siempre del mismo tamaño, con la opacidad elegida. */
  nombrar(p, L, ver) {
    const c = this.cartel, o = this.J.op, cam = this.J.cam.position, P = c.position.set(p.x, p.y - ALTO / 2 + 1.86 - this.jug.baja, p.z), a = lim((22 - L) / 6) * (L < 1.2 ? 0.25 : 0.92); c.escala ||= c.scale.clone(); c.material.depthTest = !o.nombres; c.renderOrder = o.nombres ? 6 : 0
    if (!o.nombres) { c.visible = ver && L < 22; c.scale.copy(c.escala); c.material.opacity = a; return }
    c.visible = L > 0.45 && this.rastro.L.length > 0; if (!c.visible) return; if (!(this.nVe-- > 0)) { this.nVe = 8; this.tapado = this.oculto(cam, P) } // mirar si hay algo en el medio en cada cuadro no hace falta
    const f = this.tapado ? o.nombresO : Math.max(a, L > 3 ? o.nombresO : 0), D = P.distanceTo(cam), M = Math.min(D, 35); if (D > 35) P.sub(cam).multiplyScalar(35 / D).add(cam) // más lejos la cámara no dibuja
    c.scale.copy(c.escala).multiplyScalar(Math.max(1, D / 3.5) * M / D); c.material.opacity = f
  }
  oculto(a, b) { if (a.y > -0.3 !== b.y > -0.3) return true; const d = W.copy(b).sub(a), l = d.length() || 1; d.divideScalar(l); return a.y < -0.3 && !!this.J.terreno.rayo(a, d, l) }
}

/** Con la pestaña tapada el navegador deja de pedir cuadros, y la sala no puede frenar: un reloj aparte la sigue moviendo sin dibujar. */
export function latir(juego) {
  const u = URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 1000 / 30)'], { type: 'text/javascript' })), w = new Worker(u); URL.revokeObjectURL(u)
  w.onmessage = () => { if (juego.manual) return; const t = performance.now(), dt = (t - juego.ultimo) / 1000; if (document.hidden ? dt > 0.025 : dt > 0.25) { juego.ultimo = t; juego.avanzar(Math.min(0.08, dt)) } }; return () => w.terminate()
}
