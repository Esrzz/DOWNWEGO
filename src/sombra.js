// La sombra del jugador: su propio cuerpo, que no se ve pero tapa la luz. Copia lo que se ve en primera persona: manos, herramienta y golpe.
import * as T from 'three'
import { crearMinero, enElAire } from './minero.js'
import { poseAndar, cuantoCorre } from './andar.js'
import { modelo, MAT_PROPIO } from './modelos.js'
import { OJOS } from './jugador.js'
import { lim, suave } from './ruido.js'
/** El minero mide más que la altura de los ojos en primera persona */
const ESC = OJOS / 1.625, v = () => new T.Vector3(), A = v(), B = v(), C = v(), D = v(), E = v(), F = v(), Q = new T.Quaternion(), G = v(), H = v(), W = v(), X = v(), Y = v(), Z = v(), N = new T.Matrix4(), RQ = new T.Quaternion(), ARRIBA = new T.Vector3(0, 1, 0)

export class Sombra {
  constructor(escena) { this.g = new T.Group(); this.g.scale.setScalar(ESC); this.util = new T.Group(); this.util.matrixAutoUpdate = false; escena.add(this.g, this.util); this.mat = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false }); this.mods = {}; this.x = v(); this.d = v(); this.i = v() }
  vestir(aspecto) { this.min?.quitar(); const m = this.min = crearMinero(aspecto, { dos: true }); m.malla.material = m.propio && this.mat.vertexColors ? MAT_PROPIO : this.mat /* las estampas y los tatuajes de un personaje cargado son láminas: con el material de los demás no se ven */; m.malla.receiveShadow = !!this.mat.vertexColors; if (!this.mat.vertexColors) { m.malla.onBeforeRender = (r, e, c, g) => { g.index = g.userData.sombra }; m.malla.onAfterRender = (r, e, c, g) => { g.index = g.userData.fina } } // el cuerpo de uno no se ve: alcanza con la lista corta
    m.malla.frustumCulled = false; this.g.add(m.grupo) }
  /** Lleva la mano de un brazo hasta un punto del mundo, doblando el codo hacia abajo y afuera */
  tender(l, s, p) {
    const h = this.min.huesos, b = h['brazo' + l], a = h['ante' + l], m = h['mano' + l], L1 = a.position.length(), L2 = m.position.length(), t = b.parent.worldToLocal(A.copy(p)).sub(b.position), d = lim(t.length(), 0.12, L1 + L2 - 0.004); t.normalize()
    const co = lim((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1), polo = B.set(s * 0.55, -1, -0.35); polo.addScaledVector(t, -polo.dot(t)).normalize(); const codo = C.copy(t).multiplyScalar(co * L1).addScaledVector(polo, Math.sqrt(1 - co * co) * L1)
    b.quaternion.setFromUnitVectors(D.copy(a.position).normalize(), E.copy(codo).normalize()); F.copy(t).multiplyScalar(d).sub(codo).normalize().applyQuaternion(Q.copy(b.quaternion).invert()); a.quaternion.setFromUnitVectors(D.copy(m.position).normalize(), F); m.quaternion.identity()
  }
  /** Cómo queda la mano cerrada sobre un mango: deja en W dónde va la muñeca y en RQ su giro. K: lugar del mango en el mundo; alto: por dónde se lo agarra. El puño gira alrededor del mango hasta mirar al codo. */
  puño(l, K, alto, codo) {
    const g = l === 'D' ? this.min.agarreD : this.min.agarre; G.set(0, alto, 0).applyMatrix4(K); Y.setFromMatrixColumn(K, 1).normalize(); Z.copy(codo).sub(G); const cae = Z.dot(Y); Z.addScaledVector(Y, -cae); const lado = Z.length(); Z.divideScalar(lado || 1)
    const t = lim(Math.atan2(cae, lado) * 0.7, -0.4, 0.4), c = Math.cos(t), s = Math.sin(t); X.copy(Z); Z.multiplyScalar(c).addScaledVector(Y, s); Y.multiplyScalar(c).addScaledVector(X, -s) // la palma se inclina un poco sobre el mango
    RQ.setFromRotationMatrix(N.makeBasis(X.crossVectors(Y, Z), Y, Z)).multiply(Q.copy(g.q).invert()); return W.copy(g.p).multiplyScalar(-this.g.scale.x).applyQuaternion(RQ).add(G)
  }
  /** Lo que mide un brazo estirado, en el mundo */
  largo(l) { const h = this.min.huesos; return (h['ante' + l].position.length() + h['mano' + l].position.length()) * this.g.scale.x * 0.97 }
  /** Agarra un mango con una mano: el codo y la muñeca se buscan entre sí en pocas vueltas. Devuelve cuánto le falta para llegar (m). */
  agarrar(l, s, K, alto) {
    const h = this.min.huesos, b = h['brazo' + l], a = h['ante' + l]; b.getWorldPosition(H); const falta = this.puño(l, K, alto, H).distanceTo(H) - this.largo(l); for (let i = 0; i < 3; i++) { this.tender(l, s, W); b.updateMatrixWorld(true); this.puño(l, K, alto, a.getWorldPosition(H)) }
    this.tender(l, s, W); b.updateMatrixWorld(true); h['mano' + l].quaternion.copy(a.getWorldQuaternion(Q).invert()).multiply(RQ); return falta
  }
  /** Arrima una herramienta hasta que el brazo llegue a su mango */
  arrimar(l, K, alto) { const o = this.min.huesos['brazo' + l].getWorldPosition(H), d = F.copy(this.puño(l, K, alto, o)).sub(o), L = d.length(), m = this.largo(l); if (L > m) { d.multiplyScalar(m / L - 1); K.elements[12] += d.x; K.elements[13] += d.y; K.elements[14] += d.z } }
  /** Hace un gesto con un brazo, para que lo vean los demás. n: cuál; t: por dónde va (0 a 1). La mano va contada desde el hombro, así sirve para cualquier cuerpo. */
  gesto(l, s, { n, t }, j) {
    const h = this.min.huesos, B_ = ['brazo', 'ante', 'mano'].map((x) => h[x + l]), antes = B_.map((b) => b.quaternion.clone()), k = suave(0, 0.2, t) * suave(1, 0.8, t), L = this.largo(l), g = l === 'D' ? this.min.agarreD : this.min.agarre, giro = j.giro + Math.PI, f = (t - 0.2) * 2 * Math.PI * 3 / 0.58, va = suave(0.17, 0.26, t) * suave(0.82, 0.74, t)
    // afuera, arriba y adelante: la muñeca; hacia dónde van los dedos; hacia dónde mira el dorso
    const c = lim(j.cabeceo, -0.9, 0.9), w = Math.sin(f) * va, [p, d, o] = n === 'senala' ? [[-0.1, Math.sin(c) * 0.95 + 0.04, Math.cos(c) * 0.95], [-0.05, Math.sin(c), Math.cos(c)], [0.55, 0.85, 0]] : n === 'saluda' ? [[0.42 + w * 0.13, 0.16 - Math.abs(w) * 0.02, 0.36], [0.12 + w * 0.42, 1, 0.08], [0.05, 0.05, -1]] : [[0.12, 0.02, 0.66 + 0.06 * suave(0.24, 0.4, t) * suave(0.52, 0.4, t)], [0.02, 1, 0.12], [0.3, 0.1, -1]]
    const mundo = (q, a) => q.set(a[0] * s, a[1], a[2]).applyAxisAngle(ARRIBA, giro); this.g.updateMatrixWorld(true); B_[0].getWorldPosition(H); mundo(W, p).multiplyScalar(L).add(H); this.tender(l, s, W); B_[0].updateMatrixWorld(true)
    mundo(Z, d).normalize().negate(); mundo(X, o).multiplyScalar(-s); X.addScaledVector(Z, -X.dot(Z)).normalize(); RQ.setFromRotationMatrix(N.makeBasis(X, Y.crossVectors(Z, X), Z)).multiply(Q.copy(g.q).invert()); B_[2].quaternion.copy(B_[1].getWorldQuaternion(Q).invert()).multiply(RQ); B_.forEach((b, i) => { const q = b.quaternion.clone(); b.quaternion.slerpQuaternions(antes[i], q, k) }); return k > 0.45 ? n : false
  }
  /** ver: si hace falta (con la antorcha en la mano la luz sale de uno mismo). carga: centro de lo que lleva en las manos, o null. soga: mano que tira del carro, o null. una: lo que lleva entra en la mano derecha. otra: en la izquierda tiene otra cosa, no la herramienta. gesto: el que hace, { n, t, mano }, o null. */
  actualizar({ ver, jug: j, cam, manos: M, carga, soga, una, otra, gesto }) {
    this.g.visible = this.util.visible = ver && !!this.min; if (!this.g.visible) return; const h = this.min.huesos, p = j.pies; this.g.position.set(cam.position.x, p.y, cam.position.z); this.g.rotation.y = j.giro + Math.PI;
    poseAndar(h, j, ESC, Math.sin(performance.now() * 0.0016)); if (j.aire > 0.02) enElAire(h, j.aire); let ci = !!otra, cd = false; h.pecho.rotation.x += lim(-j.cabeceo, -0.3, 1.2) * 0.16; h.cabeza.rotation.x = -j.cabeceo * 0.6 - Math.min(1, j.baja / 0.54) * 0.5; const con = M.g.visible && M.obj, dos = con && !otra; if (dos) { h.pecho.rotation.y -= 0.42; h.cabeza.rotation.y += 0.36 } /* con las dos manos en el mango, el hombro izquierdo va adelante */; this.g.updateMatrixWorld(true)
    this.util.visible = !!con
    if (con) {
      if (this.tipo !== M.archivo) { if (this.tipo) this.util.remove(this.mods[this.tipo]); this.tipo = M.archivo; this.util.add(this.mods[M.archivo] ||= modelo(M.archivo, { material: this.mat })) }
      M.g.updateWorldMatrix(true, false); const [a, b] = M.agarres, K = this.util.matrix.copy(M.g.matrixWorld); if (this.min.malla.receiveShadow) { const q = M.t < 1 ? 1 - Math.sin(Math.PI * lim(M.t, 0, 1)) : 1, g = j.giro, s = Math.sin(g), c = Math.cos(g), z = 0.2 * q, pala = M.archivo?.startsWith('pala'), x = pala && dos ? 0.1 : dos ? -0.14 : 0 /* al medio, para que llegue la otra mano; la pala no, que con la hoja en alto taparía la cara */; K.elements[12] += s * z + c * x; K.elements[13] -= 0.08 * q; K.elements[14] += c * z - s * x } /* a los demás se los ve con la herramienta cerca del cuerpo, y la estiran al pegar */ this.arrimar('D', K, a); this.util.updateMatrixWorld(true); this.agarrar('D', -1, K, a); cd = true
      const suelta = ['brazoI', 'anteI', 'manoI'].map((n) => h[n].quaternion.clone()); if (!otra) for (let k = 1; k > 0.15; k -= 0.2) if (this.agarrar('I', 1, K, a + (b - a) * k) < 0.02) { ci = true; break }
      if (dos && !ci) { const g = j.giro, c = Math.cos(g), s = Math.sin(g); if (this.min.malla.receiveShadow && !M.archivo.startsWith('pala')) { K.elements[12] += c * 0.24; K.elements[14] -= s * 0.24; this.arrimar('D', K, a); this.util.updateMatrixWorld(true); this.agarrar('D', -1, K, a) } /* con una sola mano, a un costado */; ['brazoI', 'anteI', 'manoI'].forEach((n, i) => h[n].quaternion.copy(suelta[i])) } // no llega: queda suelta
      // si no llega, toma el mango más abajo
    } else if (carga) { const lado = this.x.setFromMatrixColumn(cam.matrixWorld, 0), atras = E.setFromMatrixColumn(cam.matrixWorld, 2).clone(); this.tender('D', -1, this.d.copy(carga).addScaledVector(lado, una ? 0 : 0.15).addScaledVector(atras, 0.09)); if (!una && !otra) this.tender('I', 1, this.i.copy(carga).addScaledVector(lado, -0.15).addScaledVector(atras, 0.09)) }
    if (soga && !carga && !con) { this.tender('D', -1, soga); cd = true }
    if (!con && !carga && cuantoCorre(j) * j.balanceo > 0.5) { ci = true; cd = true } // corriendo, los puños flojos
    if (gesto) { if (gesto.mano) ci = this.gesto('I', 1, gesto, j); else cd = this.gesto('D', -1, gesto, j) }
    this.min.cerrar(ci, cd)
  }
}
