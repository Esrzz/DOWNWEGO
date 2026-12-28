// Herramienta en mano y su golpe: preparar, pegar (acá pasa todo) y volver.
import * as T from 'three'
import { modelo, MAT_MANO } from './modelos.js'
import { piedra } from './carbon.js'
import { mangaPropia, munecaDe } from './minero.js'
import { Mano, agarre, mangoEn, sostener } from './mano.js'
import { HERRAMIENTAS } from './datos.js'
import { lim, suave } from './ruido.js'
import { vaiven, PASO_ } from './andar.js'
const v = (a, b, c) => new T.Vector3(a, b, c), pose = (p, r) => ({ p: v(...p), q: new T.Quaternion().setFromEuler(new T.Euler(...r, 'YXZ')) })
/** Archivo del modelo de una herramienta según su nivel: pala-1, pala-2... */
const archivoDe = (tipo, d) => { const L = HERRAMIENTAS[tipo].L, n = L.findIndex((q) => q.nombre === d.nombre); return `${tipo}-${Math.max(1, n + (L[0].metal ? 1 : 0))}` }
const POSES = {
  pico: { agarre: 0.14, otra: 0.42, quieto: pose([0.36, -0.5, -0.62], [-0.32, 0.18, -0.12]), arriba: pose([0.4, -0.3, -0.42], [0.75, 0.1, -0.22]), golpe: pose([0.2, -0.3, -0.72], [-1.32, 0.06, 0.1]) },
  pala: { agarre: 0.24, otra: 0.5, quieto: pose([0.5, -0.5, -0.42], [-0.92, 0.3, 0.06]), arriba: pose([0.42, -0.42, -0.12], [-1.2, 0.2, 0]), golpe: pose([0.2, -0.32, -0.78], [-1.5, 0.12, 0]), saca: pose([0.3, -0.36, -0.5], [-0.75, 0.3, 0.3]) },
  pison: { agarre: 0.2, otra: 0.5, quieto: pose([0.36, -0.58, -0.6], [-0.5, 0.15, -0.1]), arriba: pose([0.34, -0.42, -0.25], [-1.1, 0.1, 0]), golpe: pose([0.16, -0.32, -0.74], [-1.52, 0.05, 0]) },
}
/** Cómo se da vuelta cada herramienta al mirarla: [momento (0 a 1), pose] */
const MIRAR = {
  pico: [[0.2, pose([0.22, -0.61, -0.74], [0.12, 0.95, 0.3])], [0.42, pose([0.17, -0.59, -0.68], [0.24, 1.25, 0.34])], [0.62, pose([0.2, -0.61, -0.72], [0.1, -1.2, -0.3])], [0.8, pose([0.2, -0.59, -0.68], [-0.12, -1.5, -0.36])]],
  pala: [[0.2, pose([0.42, -0.74, -0.8], [0.1, 0.5, 0.6])], [0.42, pose([0.4, -0.7, -0.74], [0.2, 0.12, 0.64])], [0.62, pose([0.4, -0.68, -0.74], [0.1, -2.75, -0.58])], [0.8, pose([0.4, -0.65, -0.7], [-0.12, -3.05, -0.62])]],
  pison: [[0.2, pose([0.24, -0.71, -0.86], [0.1, 0.8, 0.36])], [0.42, pose([0.2, -0.72, -0.84], [0.22, 1.1, 0.42])], [0.62, pose([0.22, -0.72, -0.86], [0.1, -1.1, -0.36])], [0.8, pose([0.22, -0.72, -0.84], [-0.12, -1.4, -0.42])]],
}
const T_MIRAR = 4, T_MANOS = 4.6, T_RARA = 2.5, T_PISTOLAS = 2.6
/** Lo inusual, que sale cada tanto al mirar: la herramienta vuela, da una vuelta y se la ataja. Momentos: la suelta la izquierda, sale, cae en la mano. */
const SALE = 0.27, CAE = 0.5
/** Los gestos: [cuánto dura (s), momentos]. Se hacen con una mano libre. */
export const GESTOS = ['ok', 'senala', 'saluda']
/** Una mano libre: dónde va la palma, hacia dónde apuntan los dedos y hacia dónde mira el dorso (la derecha, visto desde la cámara) */
const libre = (p, dedos, dorso) => { const z = v(...dedos).normalize().negate(), x = v(...dorso); x.addScaledVector(z, -x.dot(z)).normalize(); return { p: v(...p), q: new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x, v(0, 0, 0).crossVectors(z, x), z)) } }
const REPOSO = libre([0.2, -0.265, -0.47], [-0.3, 0.3, -0.9], [0.5, 0.84, 0.2])
/** Mirarse las manos: el dorso, un puño, la palma y los dedos uno por uno */
const MIRARSE = [[0, REPOSO], [0.14, libre([0.13, -0.17, -0.4], [-0.14, 0.86, -0.42], [0.12, 0.42, 0.9])], [0.4, libre([0.135, -0.16, -0.39], [-0.1, 0.88, -0.38], [0.02, 0.4, 0.92])], [0.5, libre([0.14, -0.165, -0.4], [-0.06, 0.9, -0.36], [0.95, 0.1, 0.1])], [0.6, libre([0.13, -0.17, -0.4], [-0.08, 0.84, -0.36], [0.16, -0.45, -0.9])], [0.86, libre([0.135, -0.165, -0.39], [-0.1, 0.86, -0.3], [0.05, -0.4, -0.92])], [1, REPOSO]]
/** Con las manos vacías lo inusual es apuntar con los dedos, como si fueran pistolas */
const PISTOLAS = [[0, REPOSO], [0.13, libre([0.2, -0.33, -0.36], [-0.12, 0.05, -0.98], [0.86, 0.5, 0.1])], [0.26, libre([0.17, -0.2, -0.47], [-0.16, 0.2, -0.96], [0.9, 0.42, 0.05])], [0.84, libre([0.17, -0.2, -0.46], [-0.16, 0.2, -0.96], [0.9, 0.42, 0.05])], [1, REPOSO]]
/** Hacia el centro de la mira, cruzado: así el índice se ve largo */
const SENALA = [-0.45, 0.3, -0.84]
const HACER = {
  ok: [1.7, [[0.24, libre([0.15, -0.115, -0.44], [0.08, 0.95, -0.28], [0.42, 0.05, 0.9])], [0.4, libre([0.14, -0.09, -0.5], [0.05, 0.95, -0.34], [0.4, 0.05, 0.92])], [0.52, libre([0.145, -0.1, -0.475], [0.07, 0.95, -0.3], [0.41, 0.05, 0.91])], [0.76, libre([0.145, -0.1, -0.475], [0.07, 0.95, -0.3], [0.41, 0.05, 0.91])]]],
  senala: [1.6, [[0.2, libre([0.23, -0.25, -0.4], [-0.3, 0.42, -0.85], [0.5, 0.82, 0.2])], [0.34, libre([0.19, -0.16, -0.56], SENALA, [0.5, 0.82, 0.2])], [0.46, libre([0.2, -0.17, -0.53], SENALA, [0.5, 0.82, 0.2])], [0.76, libre([0.2, -0.17, -0.53], SENALA, [0.5, 0.82, 0.2])]]],
  saluda: [2.1, [[0.2, libre([0.19, -0.1, -0.47], [0.1, 0.97, -0.22], [0.12, 0.1, 0.98])], [0.8, libre([0.19, -0.1, -0.47], [0.1, 0.97, -0.22], [0.12, 0.1, 0.98])]]],
}
/** Cuánto dura un gesto (s) */
export const duraGesto = (n) => HACER[n][0]
const suaviza = (t) => t * t * (3 - 2 * t)
/** Entre qué dos momentos de una lista cae t; deja la mezcla en p y q */
function enLista(L, t, p, q) { let i = 0; while (i < L.length - 2 && t > L[i + 1][0]) i++; const [a, A] = L[i], [b, B] = L[i + 1], k = suaviza(lim((t - a) / (b - a))); p.lerpVectors(A.p, B.p, k); q.slerpQuaternions(A.q, B.q, k) }
const cierres = new Map(), GQ = new T.Quaternion(), EJEX = v(1, 0, 0), EJEZ = v(0, 0, 1), HP = v(0, 0, 0)
/** Una mano con su antebrazo, que siempre viene desde el codo por más que gire lo que agarra */
export class Brazo {
  /** dedos: la pose cuando no agarra un mango */
  constructor(camara, lado, codo, dedos = 'quieta') { this.dedos = dedos; this.lado = lado; this.codo = codo; this.cam = camara; this.o = new T.Group(); camara.add(this.o); this.mano = new T.Group(); this.a = v(0, 0, 0); this.d = v(0, 0, 0); this.i = new T.Quaternion(); this.x = v(0, 0, 0); this.y = v(0, 0, 0); this.M = new T.Matrix4(); this.suelta = new T.Group(); camara.add(this.suelta); this.corre = this.atras = 0; this.centro = v(0, 0, 0); /** Cómo quedó puesta la mano en el mango: girada alrededor y cruzada en diagonal */ this.rueda = this.ladea = 0 }
  vestir(A) { this.m?.quitar(); this.o.clear(); this.mano.clear(); this.A = A; this.m = new Mano(A, this.lado); this.o.add(mangaPropia(A, this.lado)); this.mano.add(this.m.malla); if (this.mango) this.empunar(...this.mango); else this.abrir() }
  abrir() { this.mango = null; this.cierre = null; this.corre = this.atras = 0; this.centro.set(0, 0, 0); if (this.m) { this.m.malla.position.set(0, 0, 0); this.acostar(); this.m.poner(this.m.pose(this.dedos)) } }
  /** Hacia dónde queda el codo, visto desde lo que agarra: cuánto girar la mano alrededor del mango y cuánto cruzarla */
  haciaCodo(p, q, alto, gira = 1.3) { const c = this.d.copy(this.codo); c.y += p.y * 0.35; const L = this.a.copy(c).sub(p).applyQuaternion(this.i.copy(q).invert()); L.y -= alto; return [lim(Math.atan2(L.x, L.z), -gira, gira), -lim(Math.atan2(L.y, Math.hypot(L.x, L.z)) * 0.6, -0.3, 0.3)] }
  /** Cierra los dedos sobre el mango de una herramienta, con la forma que tiene ahí. obj: su modelo; alto: por dónde; clave: para no volver a medir la misma; P: dónde se la tiene quieta, que decide cómo se pone la mano. */
  empunar(obj, alto, clave, P) {
    this.mango = [obj, alto, clave, P]; if (!this.m) return; [this.rueda, this.ladea] = P ? this.haciaCodo(P.p, P.q, alto) : [0, 0]; this.usar(this.firme = this.cerrar(this.rueda))
  }
  /** El agarre con la mano girada así alrededor del mango. Se calcula una vez. */
  cerrar(rueda, desde) {
    const [obj, alto, clave] = this.mango, k = `${this.A} ${this.lado} ${clave} ${alto} ${rueda.toFixed(2)} ${this.ladea.toFixed(2)}`; let c = cierres.get(k); if (c) return c; const kw = `${clave} ${alto}`; let w = cierres.get(kw); if (cierres.size > 90) cierres.clear(); if (!w) cierres.set(kw, w = mangoEn(obj, alto)); c = { w, ...agarre(this.m.malla, this.m.datos, this.lado, w, alto, rueda, this.ladea, desde) }; cierres.set(k, c); return c
  }
  /** Afloja los dedos sobre el mango: 0 firme, 1 sueltos. pulgar: el pulgar aparte. */
  aflojar(k, pulgar = k, hacia = 'floja') { if (this.m && this.cierre && (k > 0.001 || pulgar > 0.001 || this.flojo)) { this.flojo = k > 0.001 || pulgar > 0.001; this.m.entre(this.cierre.giros, hacia, pulgar === k ? k : (i) => (i === 4 ? pulgar : k)) } }
  /** Vuelve a agarrar con la mano girada de otra forma alrededor del mango, para que la muñeca no se quiebre. Con los dedos flojos no se nota. */
  reagarrar(rueda) { if (!this.mango || !this.m) return; this.rueda = Math.round(rueda / 0.35) * 0.35; const c = this.cerrar(this.rueda, this.cierre); if (c !== this.cierre) this.usar(c) }
  usar(c) { this.cierre = c; this.corre = c.corre; this.atras = c.atras; this.centro.set(c.w.x, 0, c.w.z); this.m.malla.position.set(this.corre * this.lado, 0, this.atras); this.acostar(c.q); this.m.poner(c.giros) }
  /** La palma, inclinada como apoya mejor sobre el mango (el giro es de la derecha) */
  acostar(q) { const s = this.lado, m = this.m.malla.quaternion; if (q) m.set(q.x, q.y * s, q.z * s, q.w); else m.identity() }
  /** alto: a qué altura del mango. La mano queda como agarró y la muñeca acompaña al codo; suelta: cuánto puede correrse alrededor del mango. */
  seguir(grupo, alto, ver = grupo.visible, suelta = 0.22) {
    ver &&= !!this.m; this.o.visible = this.mano.visible = ver; if (!ver) return; if (this.mano.parent !== grupo) grupo.add(this.mano); this.mano.position.set(this.centro.x, alto, this.centro.z)
    if (this.mango) { const [r] = this.haciaCodo(grupo.position, grupo.quaternion, alto, 3); this.mano.rotation.set(this.ladea, this.rueda + lim(r - this.rueda, -suelta, suelta), 0, 'YXZ') } else { const [r, l] = this.haciaCodo(grupo.position, grupo.quaternion, 0); this.mano.rotation.set(l, r, 0, 'YXZ') }
    const codo = this.d.copy(this.codo); codo.y += grupo.position.y * 0.35; this.manga(grupo, codo)
  }
  /** Dónde quedó la mano, vista desde la cámara y como si fuera la derecha: de ahí arranca un gesto */
  donde(p, q) { const g = this.mano.parent, s = this.lado; g.updateMatrix(); this.mano.updateMatrix(); q.copy(g.quaternion).multiply(this.mano.quaternion).multiply(this.m.malla.quaternion); p.copy(this.m.malla.position).applyMatrix4(this.mano.matrix).applyMatrix4(g.matrix); p.x *= s; q.set(q.x, q.y * s, q.z * s, q.w) }
  /** Sostiene piedras: ver `sostener` en mano.js. p: el centro, visto desde la cámara; dorso: hacia dónde mira el dorso (derecha). */
  *tomarBulto(L, p, dorso, dos) {
    let suya = null; if (dos && L.length > 1) { const cu = (u) => u.p.x * this.lado - u.p.y * 0.5 + u.p.z * 0.3; suya = L.reduce((a, b) => (cu(b) > cu(a) ? b : a)); const o = suya.p.clone(); L = [suya, ...L.filter((u) => u !== suya)].map((u) => ({ ...u, p: u.p.clone().sub(o) })); p.add(o); suya = o } /* cada mano toma la de su lado */
    const s = this.lado, z = this.x.copy(this.codo).sub(p).normalize(), x = v(dorso[0] * s, dorso[1], dorso[2]), Q = new T.Quaternion(); x.addScaledVector(z, -x.dot(z)).normalize(); if (s < 0) x.negate(); Q.setFromRotationMatrix(this.M.makeBasis(x, v(0, 0, 0).crossVectors(z, x), z)); const m = this.m, c = yield* sostener(this.m.malla, this.m.datos, s, L, Q, this.bulto, !!suya); if (m !== this.m) return; this.bq = Q; this.corrida = suya; this.mango = this.cierre = null; this.bulto = c; this.corre = c.corre; this.atras = c.atras; this.centro.set(0, 0, 0); this.m.malla.position.set(c.corre * s, 0, c.atras); this.acostar(); return c
  }
  /** Las manos en lo que sostienen. k: 0 abiertas y apartadas, 1 firmes. */
  seguirBulto(p, k, ver) { ver &&= !!this.m && !!this.bulto; this.o.visible = this.mano.visible = ver; if (!ver) return; const g = this.suelta, s = this.lado, a = (1 - k) * 0.09; if (this.mano.parent !== g) g.add(this.mano); this.mano.rotation.set(0, 0, 0); this.mano.position.set(a * s, 0, 0); g.quaternion.copy(this.bq); g.position.set(p.x, p.y - (1 - k) * 0.16, p.z); if (this.corrida) g.position.add(this.corrida); this.m.entre('carga', this.bulto.giros, suave(0.35, 1, k)); const codo = this.d.copy(this.codo); codo.y += p.y * 0.35; this.manga(g, codo) }
  /** La mano libre, sin nada: palma en p con el giro q (los de la derecha; la izquierda es su espejo) */
  poner(p, q, ver) {
    ver &&= !!this.m; this.o.visible = this.mano.visible = ver; if (!ver) return; const s = this.lado, g = this.suelta; if (this.mano.parent !== g) g.add(this.mano); this.bulto = null; this.corre = this.atras = 0; this.m.malla.position.set(0, 0, 0); this.acostar(); this.mano.position.set(0, 0, 0); this.mano.rotation.set(0, 0, 0); g.position.set(p.x * s, p.y, p.z); g.quaternion.set(q.x, q.y * s, q.z * s, q.w); const codo = this.d.copy(this.codo); codo.y += p.y * 0.35; this.manga(g, codo)
  }
  /** Lleva el antebrazo de la muñeca al codo */
  manga(grupo, codo) {
    this.mano.updateMatrix(); this.a.set(...munecaDe(this.lado)).applyQuaternion(this.m.malla.quaternion); this.a.x += this.corre * this.lado; this.a.z += this.atras; this.a.applyMatrix4(this.mano.matrix).applyQuaternion(grupo.quaternion).add(grupo.position); this.o.position.copy(this.a); const z = codo.sub(this.a).normalize(), m = this.i.copy(grupo.quaternion).multiply(this.mano.quaternion).multiply(this.m.malla.quaternion), y = this.y.set(0, 1, 0).applyQuaternion(m); y.addScaledVector(z, -y.dot(z)).normalize(); this.o.quaternion.setFromRotationMatrix(this.M.makeBasis(this.x.crossVectors(y, z), y, z)) // el antebrazo gira con la mano
    if (this.m.ante) { this.m.ante.quaternion.copy(m.invert()).multiply(this.o.quaternion); this.dobla = 2 * Math.acos(Math.min(1, Math.abs(this.m.ante.quaternion.w))) } // la piel de la muñeca los une
  }
}
/** Cuándo cambia el agarre al mirar la herramienta: [empieza, cambia, termina] */
const CAMBIOS = [[0.06, 0.1, 0.15], [0.45, 0.5, 0.56], [0.86, 0.9, 0.95]], LEJOS = v(-0.42, -0.95, -0.45)
/** A qué altura está el medio de cada una (m): por ahí gira en el aire */
const LARGOS = { pico: 0.5, pala: 0.56, pison: 0.5 }
const sal = (t) => 1 - (1 - t) ** 3, ent = (t) => t * t * t, IMPACTO = 0.46
export class Manos {
  constructor(camara) { this.cam = camara; this.mineral = null; this.g = new T.Group(); camara.add(this.g); this.brazo = new Brazo(camara, 1, v(0.5, -0.75, 0.15)); this.izq = new Brazo(camara, -1, v(-0.46, -0.8, 0.12)); this.dos = 0; this.carga = [1, -1].map((s) => ({ b: new Brazo(camara, s, v(0.44 * s, -0.78, 0.12), 'carga'), g: new T.Group(), k: 0 })); for (const c of this.carga) camara.add(c.g); this.tipo = null; this.t = 1; this.saca = 1; this.p = v(0, 0, 0); this.q = new T.Quaternion(); this.mec = new T.Vector2(); /** Cuánto falta de mirar la herramienta o las manos (1: nada) y cuánto se ven las manos vacías */ this.tm = 1; this.vacias = 0; /** Cuánto corre, de 0 a 1: lo pone quien la usa */ this.corre = this.lleva = 0; this.va = {}; /** Mirar, pero de la forma inusual; cada cuántas veces sale */ this.rara = false; this.faltan = 3; /** El gesto que se está haciendo: { n, t, mano: 0 derecha, 1 izquierda } */ this.gesto = null; this.fan = [0, 1].map(() => { const g = new T.Group(); camara.add(g); return g }) }
  /** tipo: null, manos vacías. d: datos de la herramienta con sus mejoras */
  poner(tipo, d) {
    this.tipo = tipo; this.d = d; this.vuela = false; this.luego = null; if (this.gesto) this.gesto.t = Math.max(this.gesto.t, 0.8); if (this.obj) this.g.remove(this.obj); this.t = 1; this.tm = 1; this.saca = 0; if (!tipo) { this.obj = null; this.brazo.abrir(); this.izq.abrir(); return }
    this.g.add(this.obj = modelo(this.archivo = archivoDe(tipo, d), { material: MAT_MANO, sombra: false })); const P = POSES[tipo]; this.brazo.empunar(this.obj, P.agarre, this.archivo, P.quieto); this.izq.empunar(this.obj, P.otra, this.archivo, P.quieto)
  }
  /** El mineral elegido en la barra, en la palma derecha. Devuelve dónde está, visto desde la cámara, o null. */
  tener(t, dt, balanceo, andado) {
    if (t !== this.mineral) { this.mineral = t; if (this.gema) this.cam.remove(this.gema); this.gema = t ? piedra(t, MAT_MANO) : null; this.sube = 0; if (t) this.cam.add(this.gema) } if (!t) return null
    this.sube += (1 - this.sube) * (1 - Math.exp(-dt * 11)); const w = vaiven(andado, balanceo, this.corre, this.va); return this.gema.position.set(0.25 + w.x, -0.27 - (1 - this.sube) * 0.4 + w.y, -0.62 + w.z)
  }
  vestir(A) { this.brazo.vestir(A); this.izq.vestir(A); for (const c of this.carga) c.b.vestir(A) }
  /** Calcula de antemano cómo se agarra cada herramienta, también al mirarla: si no, la primera vez se traba. L: [[tipo, datos]] */
  calentar(L) { const era = [this.tipo, this.d, this.saca]; if (!this.brazo.m) return; for (const [t, d] of L) { this.poner(t, d); for (const [b, al] of [[this.brazo, POSES[t].agarre], [this.izq, POSES[t].otra]]) for (const n of [1, 3]) { const q = MIRAR[t][n][1]; b.reagarrar(b.haciaCodo(q.p, q.q, al, 3)[0]) } } this.poner(era[0], era[1]); this.saca = era[2] }
  /** Por dónde se agarra la herramienta: derecha e izquierda */
  get agarres() { const P = POSES[this.tipo]; return [P.agarre, P.otra] }
  /** Las manos en lo que se lleva. p: centro, visto desde la cámara, o null. dos: si la izquierda está libre. L: las piedras (ver `sostener`), con su lugar desde p; clave: cuáles son. */
  llevar(p, dos, L, clave, dt) {
    let gira = 0, corre = 0, tiembla = 0; if (p) L.forEach((u, i) => { const a = this.qCarga?.[i], b = this.pCarga?.[i], e = this.qAntes?.[i], ang = (q) => (q ? 2 * Math.acos(Math.min(1, Math.abs(u.q.dot(q)))) : 9); gira = Math.max(gira, ang(a)); corre = Math.max(corre, b ? u.p.distanceTo(b) : 9); tiembla = Math.max(tiembla, ang(e)) }); this.qAntes = p ? L.map((u, i) => (this.qAntes?.[i] || new T.Quaternion()).copy(u.q)) : null
    this.reCarga = Math.max(0, (this.reCarga || 0) - dt); const cual = `${clave} ${!!dos}`, sola = this.quedan > 0 && tiembla < 0.004 && (gira > 0.04 || corre > 0.003) /* se acomodó y quedó quieta: la mano se acomoda con ella */, otra = !!p && (cual !== this.cual || ((gira > 0.3 || corre > 0.02 || sola) && !this.reCarga && !(sola && this.carga.some((c) => c.pasos)))); this.hace = cual === this.cual ? (this.hace || 0) + dt : 0; if (cual !== this.cual || gira > 0.3 || corre > 0.02) this.quedan = 3; else if (otra) this.quedan--; if (otra) { this.reCarga = sola ? 0.8 : 0.35; this.qCarga = L.map((u) => u.q.clone()); this.pCarga = L.map((u) => u.p.clone()) } if (p) this.cual = cual; else this.cual = null
    // Lo que llevan se dibuja otra vez con el material de las manos, que van siempre adelante: si no, los dedos de atrás se verían delante de la piedra
    const C = this.copias ||= [], n = p && !this.gema && this.brazo.m ? L.length : 0; while (C.length < n) { const m = new T.Mesh(L[0].geo, MAT_MANO); m.frustumCulled = false; this.cam.add(m); C.push(m) } C.forEach((m, i) => { if (!(m.visible = i < n)) return; const u = L[i]; m.geometry = u.geo; m.position.copy(p).add(u.p); m.quaternion.copy(u.q); m.scale.setScalar(u.s) })
    const hasta = performance.now() + (this.hace < 1.2 ? 2 : 0.4) /* recién agarrada, apurado; después, de a gotas */; this.carga.forEach((c, i) => { const ver = !!p && (!i || dos); if (i === this.gesto?.mano && !ver) return; c.k = ver && c.b.bulto ? Math.min(1, c.k + dt * 5.5) : 0; if (!ver) c.b.bulto = null; if (otra) { c.falta = c.b.bulto ? 1 : 2; if (cual !== c.cual) c.pasos = null; c.cual = cual } if (!ver || !c.b.m) c.pasos = null; else { if (!c.b.bulto && !c.pasos) c.falta = 2; if (c.falta && !c.pasos) { c.falta--; c.pasos = c.b.tomarBulto(L, p.clone(), dos ? [0.8, -0.5, -0.12] : [0.35, -0.8, -0.35], dos) } while (c.pasos && performance.now() < hasta) if (c.pasos.next().done) c.pasos = null } /* de a poco en cada cuadro, y primero sin afinar: así no se traba */ c.b.seguirBulto(p || this.p, sal(c.k), ver) })
  }
  /** Hace un gesto con la mano libre: la izquierda si la derecha tiene algo. izq: si la izquierda está libre; soga: si tira del carro. Devuelve si pudo. */
  gestear(n, izq, soga) { if (this.ocupada || this.gesto || !HACER[n]) return false; if (this.vuela) { this.luego = [n, izq, soga]; return true } /* primero ataja la herramienta */ if (this.tm < 1 && this.tipo) { this.soltarMirada(POSES[this.tipo]); this.corte = { p: this.p.clone(), q: this.q.clone(), k: 1, dura: 0.3 } } const mano = izq && (this.tipo || this.mineral || soga) ? 1 : 0; this.tm = 1; this.gesto = { n, t: 0, mano, sale: null }; return true }
  /** Corta el gesto: la mano vuelve rápido a lo suyo */
  dejarGesto() { this.luego = null; const g = this.gesto; if (g && g.t < 0.8) { g.corta = { p: g.p?.clone(), q: g.q?.clone() }; g.t = 0.8; g.rapido = true } }
  hacerGesto(dt) { if (this.luego && !this.vuela) { const l = this.luego; this.luego = null; this.gestear(...l) }
    const g = this.gesto; if (!g) return; const [dura, L] = HACER[g.n], b = this.carga[g.mano].b; if (!b.m) return void (this.gesto = null); const suya = g.mano ? this.izq : this.brazo // de dónde sale y a dónde vuelve
    if (!g.sale) { g.sale = { p: v(0.3, -0.72, -0.4), q: REPOSO.q.clone(), giros: 'quieta' }; if (suya.mano.visible && suya.m) { suya.donde(g.sale.p, g.sale.q); g.sale.giros = suya.cierre?.giros || 'quieta' } g.p = v(0, 0, 0); g.q = new T.Quaternion() }
    g.t += dt / (g.rapido ? 0.7 : dura); if (g.t >= 1) { b.poner(g.p, g.q, false); this.gesto = null; this.vuelve = g.mano ? 1 : 0; return }
    const S = g.sale, t = g.t; enLista([[0, S], ...(g.corta?.p ? [[0.8, g.corta]] : L), [1, S]], t, g.p, g.q); if (g.n === 'saluda') { const w = suave(0.17, 0.26, t) * suave(0.82, 0.74, t), f = (t - 0.2) * 2 * Math.PI * 3 / 0.58; g.q.premultiply(GQ.setFromAxisAngle(this.eje ||= v(0, 0, 1), -Math.sin(f) * 0.33 * w)); g.p.x += Math.sin(f) * 0.045 * w; g.p.y -= Math.abs(Math.sin(f)) * 0.006 * w } // la muñeca lleva el saludo y el brazo la acompaña
    const cierra = (i) => { const d = i === 4 ? 0.03 : i * 0.012; return suave(0.05 + d, 0.23 + d, t) * suave(0.97, 0.8 + d, t) }; b.m.entre(S.giros, g.n, cierra); b.poner(g.p, g.q, true); suya.o.visible = suya.mano.visible = false
  }
  get ocupada() { return this.t < 1 }
  /** Mira la herramienta de los dos lados o, con las manos vacías, las manos. Devuelve si pudo. */
  mirar() { if (this.ocupada || this.gesto || this.tm < 1 || (this.tipo ? !MIRAR[this.tipo] || this.saca < 0.7 : this.vacias < 0.7)) return false; this.tm = 0; this.rara = --this.faltan < 0; if (this.rara) this.faltan = 3 + Math.floor(Math.random() * 4); this.vio = 0; return true }
  /** Las dos manos sin nada, a la vista. dos: si la izquierda está libre */
  sinNada(dt, ver, balanceo, andado, dos) {
    this.vacias += ((ver ? 1 : 0) - this.vacias) * (1 - Math.exp(-dt * 9)); const si = this.vacias > 0.03; if (!ver) this.tm = 1; if (this.tm < 1) this.tm = Math.min(1, this.tm + dt / (this.rara ? T_PISTOLAS : T_MANOS)); this.reposo = (this.reposo || 0) + dt; const w = vaiven(andado, balanceo, this.corre, this.va), f = andado / PASO_ * Math.PI, co = this.corre, r = this.reposo
    this.dos += ((dos ? 1 : 0) - this.dos) * (1 - Math.exp(-dt * 9)); for (const [b, s, k] of [[this.brazo, 1, 1], [this.izq, -1, this.dos]]) {
      const t = this.tm < 1 ? lim(this.tm * 1.03 - (s < 0 ? 0.03 : 0)) : 1, ve = si && k > 0.03; if (ve) { if (t > 0 && t < 1) enLista(this.rara ? PISTOLAS : MIRARSE, t, this.p, this.q); else { this.p.copy(REPOSO.p); this.q.copy(REPOSO.q) }
        const c = Math.cos(f - 0.3) * s /* cada brazo va con la pierna del otro lado; corriendo, suben y bajan más */; this.p.x += (this.mec.x + w.x) * s - co * 0.03 * (0.5 - 0.5 * c); this.p.y += -this.mec.y - (1 - this.vacias * k) * 0.42 + w.y + 0.0035 * Math.sin(r * 1.5 + s * 0.4) + co * (0.05 - 0.075 * c); this.p.z += c * (0.045 + 0.075 * co) * balanceo; this.q.premultiply(GQ.setFromAxisAngle(EJEX, co * (0.25 - 0.3 * c) + w.rx))
        if (t < 1 && this.rara) { // dos tiros con cada una, primero la derecha, y sopla
          let pum = 0; for (const x of s > 0 ? [0.36, 0.6] : [0.47, 0.68]) pum += suave(x, x + 0.018, t) * suave(x + 0.13, x + 0.03, t); this.q.premultiply(GQ.setFromAxisAngle(EJEX, pum * 0.42)); this.p.z += pum * 0.05; this.p.y += pum * 0.03; b.m?.entre('quieta', 'pistola', (i) => suave(0.06 + i * 0.012, 0.2 + i * 0.012, t) * suave(0.98, 0.86, t) * (i === 4 ? 1 - 0.75 * pum : 1))
        } else if (t < 1) { const puño = suave(0.2, 0.27, t) * suave(0.38, 0.31, t), ab = suave(0.02, 0.14, t) * suave(0.98, 0.88, t); if (puño > 0) b.m?.entre('abierta', 'puño', puño); else if (t > 0.6 && t < 0.87) b.m?.entre('abierta', 'puño', (i) => { const d = i === 4 ? 0.045 : (3 - i) * 0.022; return 0.8 * suave(0.63 + d, 0.69 + d, t) * suave(0.86, 0.79, t) }); else b.m?.entre('quieta', 'abierta', ab) } else b.m?.entre('quieta', 'puño', (i) => 0.05 + 0.045 * Math.sin(r * 0.9 + i * 0.7 + s)) }
      b.poner(this.p, this.q, ve) }
  }
  golpear(alPegar) { if (this.ocupada || this.saca < 0.7 || (this.gesto && !this.gesto.rapido && (this.dejarGesto(), true)) || this.vuela) return false; if (this.tm < 1 && this.tipo) this.soltarMirada(POSES[this.tipo]); if (this.tm < 1) this.corte = { p: this.p.clone(), q: this.q.clone(), k: 1 } /* lo estaba mirando: que no salte */; this.t = 0; this.tm = 1; this.pego = false; this.alPegar = alPegar; this.freno = 0; return true }
  /** libres: sin nada en el lugar elegido ni en las manos, así que se ven vacías */
  actualizar(dt, escondida, dx, dy, balanceo, andado, dos, libres = false) {
    const ge = this.gesto; if (ge && !ge.mano && this.tipo && ge.t < 0.78) escondida = true /* con la antorcha en la otra, baja la herramienta */; if (this.vuela) escondida = false; this.cuadro(dt, escondida, dx, dy, balanceo, andado, dos, libres); this.hacerGesto(dt)
  }
  cuadro(dt, escondida, dx, dy, balanceo, andado, dos, libres) {
    this.saca += ((escondida ? 0 : 1) - this.saca) * (1 - Math.exp(-dt * 11)); this.g.visible = this.saca > 0.03 && !!this.tipo; this.mec.x += (Math.max(-0.05, Math.min(0.05, dx * 0.6)) - this.mec.x) * (1 - Math.exp(-dt * 9)); this.mec.y += (Math.max(-0.05, Math.min(0.05, dy * 0.6)) - this.mec.y) * (1 - Math.exp(-dt * 9)); if (!this.tipo) return this.sinNada(dt, libres && !escondida, balanceo, andado, dos); this.vacias = 0
    if (this.t < 1) {
      if (this.freno > 0) this.freno -= dt; else this.t = Math.min(1, this.t + dt / this.d.tiempo)
      if (!this.pego && this.t >= IMPACTO) { this.pego = true; this.t = IMPACTO; const duro = this.alPegar(); this.freno = duro || 0 }
    }
    const P = POSES[this.tipo], t = this.t, A = 0.3; let a, b, k
    if (t < A) { a = P.quieto; b = P.arriba; k = sal(t / A) } else if (t < IMPACTO) { a = P.arriba; b = P.golpe; k = ent((t - A) / (IMPACTO - A)) } else if (P.saca && t < 0.72) { a = P.golpe; b = P.saca; k = sal((t - IMPACTO) / (0.72 - IMPACTO)) } else { a = P.saca || P.golpe; const i = P.saca ? 0.72 : IMPACTO; b = P.quieto; k = (t - i) / (1 - i); k = k * k * (3 - 2 * k) }
    this.p.lerpVectors(a.p, b.p, k); this.q.slerpQuaternions(a.q, b.q, k)
    let suelta = 0.22, izq = 0, pal = 0, libreD = 0; this.vuela = false; if (escondida) { if (this.tm < 1) this.soltarMirada(P); this.tm = 1 }
    if (this.tm < 1 && this.rara) { // la tira al aire, da una vuelta y la ataja
      const m = this.tm = Math.min(1, this.tm + dt / T_RARA), medio = HP.set(0, LARGOS[this.tipo], 0), C = this.C ||= v(0, 0, 0), toma = suave(0.08, 0.19, m) * suave(0.27, 0.21, m), cae = m > CAE ? Math.exp(-(m - CAE) * 13) * Math.sin(Math.min(Math.PI * 3, (m - CAE) * 26)) : 0; this.p.y -= 0.075 * toma + 0.1 * cae; this.q.premultiply(GQ.setFromAxisAngle(EJEZ, 0.16 * toma - 0.1 * cae)); this.vuela = m > SALE - 0.02 && m < CAE + 0.02
      const sube = suave(0.21, SALE, m) * suave(SALE + 0.09, SALE, m); this.p.y += 0.05 * sube; libreD = m > SALE && m < CAE ? 1 : 0; this.fan[0].position.copy(this.p); this.fan[0].quaternion.copy(this.q); this.fan[0].position.y -= 0.03 * Math.sin(Math.PI * lim((m - SALE) / (CAE - SALE)))
      if (libreD) { const t = (m - SALE) / (CAE - SALE), alto = 4 * t * (1 - t), lejos = suave(0, 0.42, t) * suave(1, 0.58, t); C.copy(medio).applyQuaternion(this.q).add(this.p); C.x += (0.05 - C.x) * lejos; C.y += alto * 0.12 + (-0.05 - C.y) * lejos * 0.9; C.z += (-1.32 - C.z) * lejos; this.q.premultiply(GQ.setFromAxisAngle(EJEZ, 2 * Math.PI * (t + 0.06 * Math.sin(2 * Math.PI * t)))); this.p.copy(medio).applyQuaternion(this.q).negate().add(C) }
      const abre = suave(SALE - 0.025, SALE + 0.04, m) * suave(CAE + 0.014, CAE - 0.04, m); this.brazo.aflojar(abre, abre, 'espera') /* se abre al soltar, espera abierta y se cierra al atajar */; izq = suave(0.02, 0.13, m) * suave(0.9, 0.7, m); this.izq.aflojar(suave(0, 0.05, m) * suave(0.95, 0.88, m) * 0.9)
    } else if (this.tm < 1) { const m = this.tm = Math.min(1, this.tm + dt / T_MIRAR); enLista([[0, P.quieto], ...MIRAR[this.tipo], [1, P.quieto]], m, this.p, this.q); suelta = 0.35
      // Acomoda el agarre cada vez que la da vuelta, le pasa el pulgar y, al final, la sopesa
      const cambia = CAMBIOS.reduce((k, [a, , c]) => Math.max(k, suave(a - 0.045, a, m) * suave(c + 0.045, c, m)), 0); pal = 0.32 * suave(0.24, 0.27, m) * suave(0.4, 0.37, m) * (0.5 - 0.5 * Math.cos((m - 0.25) * 2 * Math.PI * 3 / 0.13)); this.brazo.aflojar(0.42 * cambia, Math.max(pal, 0.42 * cambia)); this.izq.aflojar(0.5 * cambia); const pesa = suave(0.66, 0.68, m) * suave(0.84, 0.8, m), f = (m - 0.67) * 2 * Math.PI / 0.075; this.p.y += pesa * (0.018 * Math.sin(f)); this.q.premultiply(GQ.setFromAxisAngle(EJEX, pesa * 0.035 * Math.sin(f - 0.7)))
      const n = CAMBIOS.filter(([, b]) => m > b).length; if (n !== this.vio) { this.vio = n; const L = MIRAR[this.tipo], q = n === 1 ? L[1][1] : n === 2 ? L[3][1] : P.quieto; for (const [b, al] of [[this.brazo, P.agarre], [this.izq, P.otra]]) { if (n === 3) { b.rueda = b.firme ? b.haciaCodo(P.quieto.p, P.quieto.q, al)[0] : 0; if (b.firme) b.usar(b.firme) } else { b.reagarrar(b.haciaCodo(q.p, q.q, al, 3)[0]) } } }
      if (m >= 1) this.soltarMirada(P)
    } else { this.brazo.aflojar(0); this.izq.aflojar(0) }
    const co = this.corte; if (co) { if ((co.k -= dt / (co.dura || 0.16)) <= 0) this.corte = null; else { const k = suave(0, 1, co.k); this.p.lerp(co.p, k); this.q.slerp(co.q, k) } }
    const w = vaiven(andado, balanceo, this.corre, this.va), cor = this.corre * (this.t < 1 || this.tm < 1 ? 0 : 1); this.lleva += (cor - this.lleva) * (1 - Math.exp(-dt * 7)); const c = this.lleva; this.g.position.copy(this.p); this.g.position.x += this.mec.x + w.x - 0.05 * c; this.g.position.y += -this.mec.y - (1 - this.saca) * 0.75 + w.y - 0.03 * c; this.g.position.z += w.z + 0.05 * c; this.g.quaternion.copy(this.q).premultiply(GQ.setFromAxisAngle(EJEX, w.rx + 0.12 * c)).premultiply(GQ.setFromAxisAngle(EJEZ, w.rz + 0.16 * c)) /* corriendo la lleva más cruzada y pegada al cuerpo */; if (libreD) { const g = this.fan[0]; g.position.x += this.g.position.x - this.p.x; g.position.y += this.g.position.y - this.p.y; this.brazo.seguir(g, P.agarre, this.g.visible, suelta) } else this.brazo.seguir(this.g, P.agarre, this.g.visible, suelta)
    // Con la antorcha clavada, la otra mano también agarra la herramienta
    this.dos += ((dos ? 1 : 0) - this.dos) * (1 - Math.exp(-dt * 9)); let ve = this.g.visible && dos && this.dos > 0.35, g = this.g; if (this.gesto?.mano) ve = ve && !this.gesto.sale // se fue a hacer un gesto
    if (izq > 0) { g = this.fan[1]; const o = libreD ? this.fan[0] : this.g; g.position.copy(o.position).lerp(LEJOS, izq); g.quaternion.copy(o.quaternion); ve = ve && izq < 0.97 } this.izq.seguir(g, P.otra - (1 - this.dos) * 0.5, ve, suelta)
  }
  /** Terminó de mirarla: las manos, como la tienen siempre */
  soltarMirada(P) { this.vio = 0; for (const [b, al] of [[this.brazo, P.agarre], [this.izq, P.otra]]) if (b.firme && b.m) { b.rueda = b.haciaCodo(P.quieto.p, P.quieto.q, al)[0]; b.usar(b.firme); b.flojo = false }
  }
}
