// Herramienta en mano y su golpe: preparar, pegar (acá pasa todo) y volver.
import * as T from 'three'
import { modelo, MAT_MANO } from './modelos.js'
import { piedra } from './carbon.js'
import { mangaPropia, munecaDe } from './minero.js'
import { Mano, agarre, mangoEn } from './mano.js'
import { HERRAMIENTAS } from './datos.js'
import { lim, suave } from './ruido.js'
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
  pala: [[0.2, pose([0.42, -0.68, -0.76], [0.1, 0.5, 0.6])], [0.42, pose([0.4, -0.64, -0.7], [0.2, 0.12, 0.64])], [0.62, pose([0.4, -0.68, -0.74], [0.1, -2.75, -0.58])], [0.8, pose([0.4, -0.65, -0.7], [-0.12, -3.05, -0.62])]],
  pison: [[0.2, pose([0.24, -0.65, -0.78], [0.1, 0.8, 0.36])], [0.42, pose([0.2, -0.63, -0.72], [0.22, 1.1, 0.42])], [0.62, pose([0.22, -0.65, -0.76], [0.1, -1.1, -0.36])], [0.8, pose([0.22, -0.63, -0.72], [-0.12, -1.4, -0.42])]],
}
const T_MIRAR = 4, T_MANOS = 4.6
/** Una mano libre: dónde va la palma, hacia dónde apuntan los dedos y hacia dónde mira el dorso (la derecha, visto desde la cámara) */
const libre = (p, dedos, dorso) => { const z = v(...dedos).normalize().negate(), x = v(...dorso); x.addScaledVector(z, -x.dot(z)).normalize(); return { p: v(...p), q: new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x, v(0, 0, 0).crossVectors(z, x), z)) } }
const REPOSO = libre([0.2, -0.265, -0.47], [-0.3, 0.3, -0.9], [0.5, 0.84, 0.2])
/** Mirarse las manos: el dorso, un puño, la palma y los dedos uno por uno */
const MIRARSE = [[0, REPOSO], [0.14, libre([0.13, -0.17, -0.4], [-0.14, 0.86, -0.42], [0.12, 0.42, 0.9])], [0.4, libre([0.135, -0.16, -0.39], [-0.1, 0.88, -0.38], [0.02, 0.4, 0.92])], [0.5, libre([0.14, -0.165, -0.4], [-0.06, 0.9, -0.36], [0.95, 0.1, 0.1])], [0.6, libre([0.13, -0.17, -0.4], [-0.08, 0.84, -0.36], [0.16, -0.45, -0.9])], [0.86, libre([0.135, -0.165, -0.39], [-0.1, 0.86, -0.3], [0.05, -0.4, -0.92])], [1, REPOSO]]
const suaviza = (t) => t * t * (3 - 2 * t)
/** Entre qué dos momentos de una lista cae t; deja la mezcla en p y q */
function enLista(L, t, p, q) { let i = 0; while (i < L.length - 2 && t > L[i + 1][0]) i++; const [a, A] = L[i], [b, B] = L[i + 1], k = suaviza(lim((t - a) / (b - a))); p.lerpVectors(A.p, B.p, k); q.slerpQuaternions(A.q, B.q, k) }
const cierres = new Map(), GQ = new T.Quaternion(), UNO = new T.Quaternion()
/** Una mano con su antebrazo, que siempre viene desde el codo por más que gire lo que agarra */
export class Brazo {
  /** dedos: la pose cuando no agarra un mango */
  constructor(camara, lado, codo, dedos = 'quieta') { this.dedos = dedos; this.lado = lado; this.codo = codo; this.cam = camara; this.o = new T.Group(); camara.add(this.o); this.mano = new T.Group(); this.a = v(0, 0, 0); this.d = v(0, 0, 0); this.i = new T.Quaternion(); this.x = v(0, 0, 0); this.y = v(0, 0, 0); this.M = new T.Matrix4(); this.suelta = new T.Group(); camara.add(this.suelta); this.corre = this.atras = 0; this.centro = v(0, 0, 0); /** Cómo quedó puesta la mano en el mango: girada alrededor y cruzada en diagonal */ this.rueda = this.ladea = 0 }
  vestir(A) { this.m?.quitar(); this.o.clear(); this.mano.clear(); this.A = A; this.m = new Mano(A, this.lado); this.o.add(mangaPropia(A, this.lado)); this.mano.add(this.m.malla); if (this.mango) this.empunar(...this.mango); else this.abrir() }
  abrir() { this.mango = null; this.cierre = null; this.corre = this.atras = 0; this.centro.set(0, 0, 0); if (this.m) { this.m.malla.position.set(0, 0, 0); this.m.poner(this.m.pose(this.dedos)) } }
  /** Hacia dónde queda el codo, visto desde lo que agarra: cuánto girar la mano alrededor del mango y cuánto cruzarla */
  haciaCodo(p, q, alto, gira = 1.3) { const c = this.d.copy(this.codo); c.y += p.y * 0.35; const L = this.a.copy(c).sub(p).applyQuaternion(this.i.copy(q).invert()); L.y -= alto; return [lim(Math.atan2(L.x, L.z), -gira, gira), -lim(Math.atan2(L.y, Math.hypot(L.x, L.z)) * 0.6, -0.3, 0.3)] }
  /** Cierra los dedos sobre el mango de una herramienta, con la forma que tiene ahí. obj: su modelo; alto: por dónde; clave: para no volver a medir la misma; P: dónde se la tiene quieta, que decide cómo se pone la mano. */
  empunar(obj, alto, clave, P) {
    this.mango = [obj, alto, clave, P]; if (!this.m) return; [this.rueda, this.ladea] = P ? this.haciaCodo(P.p, P.q, alto) : [0, 0]; this.cierre = this.cerrar(this.rueda); this.corre = this.cierre.corre; this.atras = this.cierre.atras; this.centro.set(this.cierre.w.x, 0, this.cierre.w.z); this.m.malla.position.set(this.corre * this.lado, 0, this.atras); this.m.poner(this.cierre.giros)
  }
  /** El agarre con la mano girada así alrededor del mango. Se calcula una vez. */
  cerrar(rueda) {
    const [obj, alto, clave] = this.mango, k = `${this.A} ${this.lado} ${clave} ${alto} ${rueda.toFixed(2)} ${this.ladea.toFixed(2)}`; let c = cierres.get(k); if (c) return c; const kw = `${clave} ${alto}`; let w = cierres.get(kw); if (cierres.size > 90) cierres.clear(); if (!w) cierres.set(kw, w = mangoEn(obj, alto)); c = { w, ...agarre(this.m.malla, this.m.datos, this.lado, w, alto, rueda, this.ladea) }; cierres.set(k, c); return c
  }
  /** Afloja los dedos sobre el mango: 0 firme, 1 sueltos */
  aflojar(k) { if (this.m && this.cierre && (k > 0.001 || this.flojo)) { this.flojo = k > 0.001; this.m.entre(this.cierre.giros, 'floja', k) } }
  /** alto: a qué altura del mango. La mano queda como agarró y la muñeca acompaña al codo; suelta: cuánto puede correrse alrededor del mango. */
  seguir(grupo, alto, ver = grupo.visible, suelta = 0.22) {
    ver &&= !!this.m; this.o.visible = this.mano.visible = ver; if (!ver) return; if (this.mano.parent !== grupo) grupo.add(this.mano); this.mano.position.set(this.centro.x, alto, this.centro.z)
    if (this.mango) { const [r] = this.haciaCodo(grupo.position, grupo.quaternion, alto, 3); this.mano.rotation.set(this.ladea, this.rueda + lim(r - this.rueda, -suelta, suelta), 0, 'YXZ') } else { const [r, l] = this.haciaCodo(grupo.position, grupo.quaternion, 0); this.mano.rotation.set(l, r, 0, 'YXZ') }
    const codo = this.d.copy(this.codo); codo.y += grupo.position.y * 0.35; this.manga(grupo, codo)
  }
  /** La mano libre, sin nada: palma en p con el giro q (los de la derecha; la izquierda es su espejo) */
  poner(p, q, ver) {
    ver &&= !!this.m; this.o.visible = this.mano.visible = ver; if (!ver) return; const s = this.lado, g = this.suelta; if (this.mano.parent !== g) g.add(this.mano); this.mano.position.set(0, 0, 0); this.mano.rotation.set(0, 0, 0); g.position.set(p.x * s, p.y, p.z); g.quaternion.set(q.x, q.y * s, q.z * s, q.w); const codo = this.d.copy(this.codo); codo.y += p.y * 0.35; this.manga(g, codo)
  }
  /** Lleva el antebrazo de la muñeca al codo */
  manga(grupo, codo) {
    this.mano.updateMatrix(); this.a.set(...munecaDe(this.lado)); this.a.x += this.corre * this.lado; this.a.z += this.atras; this.a.applyMatrix4(this.mano.matrix).applyQuaternion(grupo.quaternion).add(grupo.position); this.o.position.copy(this.a); const z = codo.sub(this.a).normalize(), m = this.i.copy(grupo.quaternion).multiply(this.mano.quaternion), y = this.y.set(0, 1, 0).applyQuaternion(m); y.addScaledVector(z, -y.dot(z)).normalize(); this.o.quaternion.setFromRotationMatrix(this.M.makeBasis(this.x.crossVectors(y, z), y, z)) // el antebrazo gira con la mano
    if (this.m.ante) { this.m.ante.quaternion.copy(m.invert()).multiply(this.o.quaternion); this.dobla = 2 * Math.acos(Math.min(1, Math.abs(this.m.ante.quaternion.w))) } // la piel de la muñeca los une
  }
}
const sal = (t) => 1 - (1 - t) ** 3, ent = (t) => t * t * t, IMPACTO = 0.46
export class Manos {
  constructor(camara) { this.cam = camara; this.mineral = null; this.g = new T.Group(); camara.add(this.g); this.brazo = new Brazo(camara, 1, v(0.5, -0.75, 0.15)); this.izq = new Brazo(camara, -1, v(-0.46, -0.8, 0.12)); this.dos = 0; this.carga = [1, -1].map((s) => ({ b: new Brazo(camara, s, v(0.44 * s, -0.78, 0.12), 'carga'), g: new T.Group(), k: 0 })); for (const c of this.carga) camara.add(c.g); this.tipo = null; this.t = 1; this.saca = 1; this.p = v(0, 0, 0); this.q = new T.Quaternion(); this.mec = new T.Vector2(); /** Cuánto falta de mirar la herramienta o las manos (1: nada) y cuánto se ven las manos vacías */ this.tm = 1; this.vacias = 0 }
  /** tipo: null, manos vacías. d: datos de la herramienta con sus mejoras */
  poner(tipo, d) {
    this.tipo = tipo; this.d = d; if (this.obj) this.g.remove(this.obj); this.t = 1; this.tm = 1; this.saca = 0; if (!tipo) { this.obj = null; this.brazo.abrir(); this.izq.abrir(); return }
    this.g.add(this.obj = modelo(this.archivo = archivoDe(tipo, d), { material: MAT_MANO, sombra: false })); const P = POSES[tipo]; this.brazo.empunar(this.obj, P.agarre, this.archivo, P.quieto); this.izq.empunar(this.obj, P.otra, this.archivo, P.quieto)
  }
  /** El mineral elegido en la barra, en la palma derecha. Devuelve dónde está, visto desde la cámara, o null. */
  tener(t, dt, balanceo, andado) {
    if (t !== this.mineral) { this.mineral = t; if (this.gema) this.cam.remove(this.gema); this.gema = t ? piedra(t, MAT_MANO) : null; this.sube = 0; if (t) this.cam.add(this.gema) } if (!t) return null
    this.sube += (1 - this.sube) * (1 - Math.exp(-dt * 11)); const f = (andado / 1.05) * Math.PI; return this.gema.position.set(0.25 + Math.cos(f) * 0.01 * balanceo, -0.27 - (1 - this.sube) * 0.4 + Math.abs(Math.sin(f)) * 0.012 * balanceo, -0.62)
  }
  vestir(A) { this.brazo.vestir(A); this.izq.vestir(A); for (const c of this.carga) c.b.vestir(A) }
  /** Por dónde se agarra la herramienta: derecha e izquierda */
  get agarres() { const P = POSES[this.tipo]; return [P.agarre, P.otra] }
  /** Manos abiertas a los costados de lo que se lleva. p: centro, visto desde la cámara, o null. dos: si la izquierda está libre. ancho: medio ancho de lo que lleva. */
  llevar(p, dos, ancho, dt) { this.carga.forEach(({ b, g, k }, i) => { const ver = !!p && (!i || dos), c = this.carga[i]; c.k = ver ? Math.min(1, k + dt * 7) : 0; if (ver) g.position.set(p.x + (i ? -1 : 1) * (ancho + (1 - c.k) * 0.12), p.y - 0.035 - (1 - c.k) * 0.3, p.z + 0.03); g.visible = ver; b.seguir(g, 0) }) }
  get ocupada() { return this.t < 1 }
  /** Mira la herramienta de los dos lados o, con las manos vacías, las manos. Devuelve si pudo. */
  mirar() { if (this.ocupada || this.tm < 1 || (this.tipo ? !MIRAR[this.tipo] || this.saca < 0.7 : this.vacias < 0.7)) return false; this.tm = 0; return true }
  /** Las dos manos sin nada, a la vista. dos: si la izquierda está libre */
  sinNada(dt, ver, balanceo, andado, dos) {
    this.vacias += ((ver ? 1 : 0) - this.vacias) * (1 - Math.exp(-dt * 9)); const si = this.vacias > 0.03; if (!ver) this.tm = 1; if (this.tm < 1) this.tm = Math.min(1, this.tm + dt / T_MANOS); this.reposo = (this.reposo || 0) + dt; const f = (andado / 1.05) * Math.PI, r = this.reposo
    this.dos += ((dos ? 1 : 0) - this.dos) * (1 - Math.exp(-dt * 9)); for (const [b, s, k] of [[this.brazo, 1, 1], [this.izq, -1, this.dos]]) {
      const t = this.tm < 1 ? lim(this.tm * 1.03 - (s < 0 ? 0.03 : 0)) : 1, ve = si && k > 0.03; if (ve) { if (t > 0 && t < 1) enLista(MIRARSE, t, this.p, this.q); else { this.p.copy(REPOSO.p); this.q.copy(REPOSO.q) }
        const c = Math.cos(f + (s < 0 ? Math.PI : 0)); this.p.x += (this.mec.x + Math.cos(f) * 0.008 * balanceo) * s; this.p.y += -this.mec.y - (1 - this.vacias * k) * 0.42 + Math.abs(Math.sin(f)) * 0.012 * balanceo + 0.0035 * Math.sin(r * 1.5 + s * 0.4); this.p.z += c * 0.045 * balanceo
        if (t < 1) { const puño = suave(0.2, 0.27, t) * suave(0.38, 0.31, t), ab = suave(0.02, 0.14, t) * suave(0.98, 0.88, t); if (puño > 0) b.m?.entre('abierta', 'puño', puño); else if (t > 0.6 && t < 0.87) b.m?.entre('abierta', 'puño', (i) => { const d = i === 4 ? 0.045 : (3 - i) * 0.022; return 0.8 * suave(0.63 + d, 0.69 + d, t) * suave(0.86, 0.79, t) }); else b.m?.entre('quieta', 'abierta', ab) } else b.m?.entre('quieta', 'puño', (i) => 0.05 + 0.045 * Math.sin(r * 0.9 + i * 0.7 + s)) }
      b.poner(this.p, this.q, ve) }
  }
  golpear(alPegar) { if (this.ocupada || this.saca < 0.7) return false; if (this.tm < 1) this.corte = { p: this.p.clone(), q: this.q.clone(), k: 1 } /* lo estaba mirando: que no salte */; this.t = 0; this.tm = 1; this.pego = false; this.alPegar = alPegar; this.freno = 0; return true }
  /** libres: sin nada en el lugar elegido ni en las manos, así que se ven vacías */
  actualizar(dt, escondida, dx, dy, balanceo, andado, dos, libres = false) {
    this.saca += ((escondida ? 0 : 1) - this.saca) * (1 - Math.exp(-dt * 11)); this.g.visible = this.saca > 0.03 && !!this.tipo; this.mec.x += (Math.max(-0.05, Math.min(0.05, dx * 0.6)) - this.mec.x) * (1 - Math.exp(-dt * 9)); this.mec.y += (Math.max(-0.05, Math.min(0.05, dy * 0.6)) - this.mec.y) * (1 - Math.exp(-dt * 9)); if (!this.tipo) return this.sinNada(dt, libres && !escondida, balanceo, andado, dos); this.vacias = 0
    if (this.t < 1) {
      if (this.freno > 0) this.freno -= dt; else this.t = Math.min(1, this.t + dt / this.d.tiempo)
      if (!this.pego && this.t >= IMPACTO) { this.pego = true; this.t = IMPACTO; const duro = this.alPegar(); this.freno = duro || 0 }
    }
    const P = POSES[this.tipo], t = this.t, A = 0.3; let a, b, k
    if (t < A) { a = P.quieto; b = P.arriba; k = sal(t / A) } else if (t < IMPACTO) { a = P.arriba; b = P.golpe; k = ent((t - A) / (IMPACTO - A)) } else if (P.saca && t < 0.72) { a = P.golpe; b = P.saca; k = sal((t - IMPACTO) / (0.72 - IMPACTO)) } else { a = P.saca || P.golpe; const i = P.saca ? 0.72 : IMPACTO; b = P.quieto; k = (t - i) / (1 - i); k = k * k * (3 - 2 * k) }
    this.p.lerpVectors(a.p, b.p, k); this.q.slerpQuaternions(a.q, b.q, k)
    let gira = 1.3; if (escondida) this.tm = 1; if (this.tm < 1) { const antes = this.tm; this.tm = Math.min(1, this.tm + dt / T_MIRAR); const L = MIRAR[this.tipo], m = this.tm; enLista([[0, P.quieto], ...L, [1, P.quieto]], m, this.p, this.q); gira = 2.9; const suelto = 0.3 * suave(0.42, 0.48, m) * suave(0.62, 0.56, m); this.brazo.aflojar(suelto); this.izq.aflojar(suelto * 1.4); if (antes < 1 && m >= 1) { this.brazo.aflojar(0); this.izq.aflojar(0) } } else { this.brazo.aflojar(0); this.izq.aflojar(0) }
    const co = this.corte; if (co) { if ((co.k -= dt / 0.16) <= 0) this.corte = null; else { this.p.lerp(co.p, co.k); this.q.slerp(co.q, co.k) } }
    const f = (andado / 1.05) * Math.PI; this.g.position.copy(this.p); this.g.position.x += this.mec.x + Math.cos(f) * 0.012 * balanceo; this.g.position.y += -this.mec.y - (1 - this.saca) * 0.75 + Math.abs(Math.sin(f)) * 0.014 * balanceo; this.g.quaternion.copy(this.q); this.brazo.seguir(this.g, P.agarre, this.g.visible, gira)
    // Con la antorcha clavada, la otra mano también agarra la herramienta
    this.dos += ((dos ? 1 : 0) - this.dos) * (1 - Math.exp(-dt * 9)); this.izq.seguir(this.g, P.otra - (1 - this.dos) * 0.5, this.g.visible && dos && this.dos > 0.35, gira)
  }
}
