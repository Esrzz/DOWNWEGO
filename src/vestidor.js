// Escena del menú: el minero de pie en el galpón, con la antorcha en la mano. Acá también se elige el personaje.
import * as T from 'three'
import { crearMinero } from './minero.js'
import { modelo } from './modelos.js'
import { crearLlama } from './antorcha.js'
import { lim } from './ruido.js'
import { completar } from './luces.js'
const VISTAS = { menu: [[-0.38, 1.18, 2.55], [-0.62, 1.12, 0]], cuerpo: [[-0.3, 1.1, 3.0], [-0.52, 0.9, 0]], torso: [[-0.12, 1.42, 1.62], [-0.27, 1.33, 0]], cara: [[-0.02, 1.62, 0.98], [-0.16, 1.61, 0]] }
const LUGAR = new T.Vector3(0.15, 0, -1.3)
export class Vestidor {
  constructor(malla, mas = []) {
    const e = this.escena = new T.Scene(); e.background = new T.Color('#020202'); e.fog = new T.FogExp2('#060403', 0.05); e.add(new T.HemisphereLight('#7f92b8', '#54402f', 0.75)); this.cam = new T.PerspectiveCamera(38, 1, 0.05, 30)
    const g = this.galpon = new T.Mesh(malla.geometry, malla.children[0].material /* viene en partes: el material lo tienen ellas */); g.receiveShadow = g.castShadow = true; e.add(g); this.torre = new T.Group(); e.add(this.torre); this.elevador(mas); this.soporte = new T.Group(); this.soporte.position.copy(LUGAR); e.add(this.soporte)
    this.luz = new T.PointLight('#ffc18c', 6, 12, 1.5); this.luz.castShadow = true; this.luz.shadow.mapSize.set(1024, 1024); this.luz.shadow.bias = -0.003; this.luz.shadow.normalBias = 0.02; this.luz.shadow.radius = 3; this.luz.shadow.camera.near = 0.05; this.luz.shadow.camera.far = 9; e.add(this.luz)
    this.cla = new T.PointLight('#ffe6cf', 2.1, 6, 1.4); this.cla.position.set(-0.9, 1.9, 0.9); e.add(this.cla); this.contra = new T.PointLight('#8fb0e0', 2.2, 5, 1.4); this.contra.position.set(1.0, 2.0, -2.2); e.add(this.contra) /* luz de frente y contraluz fría */; completar(e)
    this.ant = modelo('antorcha'); this.fuego = crearLlama(); e.add(this.fuego.g); this.t = 0; this.giro = this.giroA = 0.12; this.vista = 'menu'; this.alza = 1; this.p = new T.Vector3(...VISTAS.menu[0]); this.m = new T.Vector3(...VISTAS.menu[1]); this.boca = new T.Vector3(); this.lejos = new T.Vector3(0.75, 1.95, 1.0).add(LUGAR)
  }
  /** Copias del elevador, que se rehace al mejorarlo */
  elevador(mallas) { this.torre.clear(); for (const m of mallas) { const q = new T.Mesh(m.geometry, m.material); q.position.copy(m.position); q.castShadow = q.receiveShadow = true; this.torre.add(q) } }
  vestir(A) { this.min?.quitar(); const m = this.min = crearMinero(A); this.soporte.add(m.grupo); m.huesos.manoI.add(this.ant); this.ant.position.copy(m.agarre.p); this.ant.quaternion.copy(m.agarre.q); this.ant.translateY(-0.12); this.pose() }
  girar(d) { this.giro += d }
  mirar(v) { this.vista = v; if (v !== 'cuerpo') this.giro = Math.round((this.giro - 0.12) / 6.2832) * 6.2832 + 0.12 }
  pose() {
    const h = this.min.huesos, t = this.t, r = Math.sin(t * 1.5), s = Math.sin(t * 0.43)
    h.cadera.position.y = (h.cadera.alto ?? 0.96) + r * 0.0015; h.cadera.rotation.set(0, 0.03 * s, 0.018 * s); h.pecho.rotation.set(0.015 * r, -0.05 * s, -0.02 * s); h.cabeza.rotation.set(0.02 - 0.012 * r, 0.09 * Math.sin(t * 0.31) - 0.02, 0.012 * s)
    const u = this.alza, w = 1 - u; this.min.cerrar(u > 0.6, false); h.brazoI.rotation.set(-0.42 * u + 0.05 * w + 0.012 * r, 0.1 * u, 0.02 * u - 0.13 * w); h.anteI.rotation.set(-1.28 * u - 0.2 * w + 0.015 * r, 0.12 * u, -0.1); h.manoI.rotation.set(0.12 * u, 0, 0); h.brazoD.rotation.set(0.05, 0, 0.13 + 0.01 * r); h.anteD.rotation.set(-0.2, 0, 0.1); h.manoD.rotation.set(0.02, 0, 0.03)
    // El peso va sobre una pierna y la otra descansa, con la rodilla floja y la punta hacia afuera
    h.cadera.rotation.z += 0.03; h.pecho.rotation.z -= 0.035; h.cabeza.rotation.z += 0.012; h.musloI.rotation.set(0.0, 0.1, 0.005 - 0.018 * s); h.piernaI.rotation.set(0.02, 0, 0); h.pieI.rotation.set(-0.02, 0, -0.035); h.musloD.rotation.set(-0.15, -0.2, -0.085 - 0.018 * s); h.piernaD.rotation.set(0.25, 0, 0); h.pieD.rotation.set(-0.1, 0, 0.055)
  }
  medir(w, h) { this.cam.aspect = w / h; this.angosta = w / h < 1; this.cam.updateProjectionMatrix() }
  actualizar(dt) {
    this.t += dt; const k = 1 - Math.exp(-dt * 6), [p, m] = VISTAS[this.vista], a = lim(this.cam.aspect / 1.78, 0.45, 1); this.p.lerp(new T.Vector3(this.angosta ? 0.1 : p[0] * a, p[1], p[2] / (this.angosta ? 0.62 : 1)), k); this.m.lerp(new T.Vector3(this.angosta ? 0.05 : m[0] * a, m[1] - (this.angosta ? 0.35 * (p[2] / 2.75) : 0), 0), k)
    this.cam.position.copy(this.p).add(LUGAR); this.cam.position.x += Math.sin(this.t * 0.37) * 0.008; this.cam.lookAt(this.m.x + LUGAR.x, this.m.y, LUGAR.z); this.giroA += (this.giro - this.giroA) * (1 - Math.exp(-dt * 9)); this.soporte.rotation.y = this.giroA; this.pose(); this.soporte.updateMatrixWorld(true)
    // De cerca, guarda la antorcha: si no, encandila al girar
    const cerca = this.vista === 'cara' || this.vista === 'torso'; this.alza += ((cerca ? 0 : 1) - this.alza) * k; this.ant.visible = this.fuego.g.visible = this.alza > 0.6; this.boca.set(0, 0.52, 0).applyMatrix4(this.ant.matrixWorld); this.boca.lerp(this.lejos, 1 - this.alza); this.fuego.mover(this.t, this.boca); this.luz.position.copy(this.boca); this.luz.position.y += 0.1; this.luz.intensity = (3.1 + 2.6 * (1 - this.alza)) * this.fuego.brillo(this.t)
  }
}
