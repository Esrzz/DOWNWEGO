// El cuerpo de uno al mirar para abajo: torso, piernas y pies. Los brazos los pone `Manos` y la sombra, `Sombra`.
import * as T from 'three'
import { crearMinero, sinBrazos, poseAndar, enElAire } from './minero.js'
import { OJOS } from './jugador.js'
import { lim } from './ruido.js'
const ESC = OJOS / 1.625
export class CuerpoPropio {
  constructor(escena) { this.g = new T.Group(); this.g.scale.setScalar(ESC); this.g.visible = false; escena.add(this.g) }
  vestir(A) { this.min?.quitar(); this.min = crearMinero(A, { dos: true, geo: sinBrazos(A) }); const m = this.min.malla; m.castShadow = m.receiveShadow = false; this.g.add(this.min.grupo) }
  /** El cuerpo va un poco atrás de los ojos: si no, se vería el cuello por adentro. Al mirar bien abajo, un poco más. */
  actualizar(j, cam, ver) {
    this.g.visible = ver && !!this.min && j.cabeceo < -0.12; if (!this.g.visible) return; const h = this.min.huesos, baja = lim(-j.cabeceo / 1.3), a = lim(j.baja / 0.62), atras = 0.15 + 0.1 * baja + 0.08 * a
    this.g.position.set(cam.position.x + Math.sin(j.giro) * atras, j.pies.y, cam.position.z + Math.cos(j.giro) * atras); this.g.rotation.y = j.giro + Math.PI
    poseAndar(h, (j.andado / 1.05) * Math.PI, j.balanceo, j.baja / ESC, Math.sin(performance.now() * 0.0016)); if (j.aire > 0.02) enElAire(h, j.aire); h.pecho.rotation.x += 0.04 * baja - 0.3 * a; const k = -0.2 * baja * (1 - a); h.musloI.rotation.x += k; h.musloD.rotation.x += k; h.pieI.rotation.x -= k; h.pieD.rotation.x -= k // los pies asoman por delante de la ropa
  }
}
