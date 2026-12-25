// La sombra del jugador: su propio cuerpo, que no se ve pero tapa la luz. Copia lo que se ve en primera persona: manos, herramienta y golpe.
import * as T from 'three'
import { crearMinero, poseAndar } from './minero.js'
import { modelo } from './modelos.js'
import { OJOS } from './jugador.js'
import { lim } from './ruido.js'
/** El minero mide más que la altura de los ojos en primera persona */
const ESC = OJOS / 1.625, v = () => new T.Vector3(), A = v(), B = v(), C = v(), D = v(), E = v(), F = v(), Q = new T.Quaternion(), Q2 = new T.Quaternion()

export class Sombra {
  constructor(escena) { this.g = new T.Group(); this.g.scale.setScalar(ESC); this.util = new T.Group(); this.util.matrixAutoUpdate = false; escena.add(this.g, this.util); this.mat = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false }); this.mods = {}; this.x = v(); this.d = v(); this.i = v() }
  vestir(aspecto) { this.min?.quitar(); const m = this.min = crearMinero({ ...aspecto, puño: 'dos' }); m.malla.material = this.mat; m.malla.receiveShadow = false; m.malla.frustumCulled = false; this.g.add(m.grupo) }
  /** Lleva la mano de un brazo hasta un punto del mundo, doblando el codo hacia abajo y afuera */
  tender(l, s, p) {
    const h = this.min.huesos, b = h['brazo' + l], a = h['ante' + l], m = h['mano' + l], L1 = a.position.length(), L2 = m.position.length(), t = b.parent.worldToLocal(A.copy(p)).sub(b.position), d = lim(t.length(), 0.12, L1 + L2 - 0.004); t.normalize()
    const co = lim((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1), polo = B.set(s * 0.55, -1, -0.35); polo.addScaledVector(t, -polo.dot(t)).normalize(); const codo = C.copy(t).multiplyScalar(co * L1).addScaledVector(polo, Math.sqrt(1 - co * co) * L1)
    b.quaternion.setFromUnitVectors(D.copy(a.position).normalize(), E.copy(codo).normalize()); F.copy(t).multiplyScalar(d).sub(codo).normalize().applyQuaternion(Q.copy(b.quaternion).invert()); a.quaternion.setFromUnitVectors(D.copy(m.position).normalize(), F); m.quaternion.identity()
  }
  /** Cuánto hay que acercar un punto para que el brazo derecho llegue */
  acercar(p, out) { const h = this.min.huesos, o = h.brazoD.getWorldPosition(A), L = (h.anteD.position.length() + h.manoD.position.length()) * ESC * 0.94, d = out.copy(p).sub(o).length(); return out.multiplyScalar(d > L ? L / d - 1 : 0) }
  /** ver: si hace falta (con la antorcha en la mano la luz sale de uno mismo). carga: centro de lo que lleva en las manos, o null. soga: mano que tira del carro, o null. */
  actualizar({ ver, jug: j, cam, manos: M, carga, soga }) {
    this.g.visible = this.util.visible = ver && !!this.min; if (!this.g.visible) return; const h = this.min.huesos, p = j.pies; this.g.position.set(cam.position.x, p.y, cam.position.z); this.g.rotation.y = j.giro + Math.PI; this.g.scale.y = ESC * (1 - j.baja / OJOS)
    poseAndar(h, (j.andado / 1.05) * Math.PI, j.balanceo, 0); h.pecho.rotation.x += lim(-j.cabeceo, -0.3, 1.2) * 0.16; h.cabeza.rotation.x = -j.cabeceo * 0.6; this.g.updateMatrixWorld(true)
    const con = M.g.visible && M.obj; this.util.visible = !!con
    if (con) {
      if (this.tipo !== M.archivo) { if (this.tipo) this.util.remove(this.mods[this.tipo]); this.tipo = M.archivo; this.util.add(this.mods[M.archivo] ||= modelo(M.archivo, { material: this.mat })) }
      M.g.updateWorldMatrix(true, false); const [a, b] = M.agarres; M.g.localToWorld(this.d.set(0, a, 0)); M.g.localToWorld(this.i.set(0, b, 0)); const corre = this.acercar(this.d, F).clone(); this.util.matrix.copy(M.g.matrixWorld); this.util.matrix.elements[12] += corre.x; this.util.matrix.elements[13] += corre.y; this.util.matrix.elements[14] += corre.z; this.util.updateMatrixWorld(true)
      this.tender('D', -1, this.d.add(corre)); this.tender('I', 1, this.i.add(corre))
    } else if (carga) { const lado = this.x.setFromMatrixColumn(cam.matrixWorld, 0); this.tender('D', -1, this.d.copy(carga).addScaledVector(lado, 0.15)); this.tender('I', 1, this.i.copy(carga).addScaledVector(lado, -0.15)) }
    if (soga && !carga) this.tender('D', -1, soga)
  }
}
