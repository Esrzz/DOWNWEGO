// Las menas de la roca madre: repartidas al azar por su bioma, pegadas a las paredes del túnel. No se gastan nunca y solo las saca un taladro automático.
// No van en el terreno: salen siempre de la misma cuenta. De una partida se guarda solo cuáles quedaron donde estaban antes (`dejarMenas`).
import * as T from 'three'
import { R, GR } from './fisica.js'
import { TRAMO as C, POZOS, MUNDO, TUNEL, MINERALES, TALADROS } from './datos.js'
import { bajada } from './zonas.js'

/** Minerales por minuto que da una mena con el primer taladro, sin mejoras */
const POR_MINUTO = { 1: 30, 3: 30, 22: 30, 4: 20, 23: 10, 5: 10, 24: 6, 8: 4, 6: 4, 25: 4, 26: 4, 9: 3, 10: 3, 27: 3 }
/** Lo que saca por minuto un taladro con estas mejoras (D: de `taladroDe`) */
export const porMinuto = (t, D) => POR_MINUTO[t] * TALADROS[1].cada / D.cada * (D.mena || 1)
/** De cada piso: [bioma, desde qué z, hasta cuál, sus minerales]. La tierra toca la pared solo cerca del elevador, en unos 8 m de la derecha: ahí queda una de las suyas y las otras dos van más adelante en el mismo tramo, que ya es piedra. */
const DONDE = [
  [['tierra', -2, -7, [1]], ['piedra', -14, -126, [1, 3, 1, 3, 22]], ['arcilla', -138, -274, [3, 4, 22]]],
  [['raices', -12, -85, [4, 3, 4]], ['pizarra', -97, -178, [22, 23, 8]], ['arenisca', -190, -274, [5, 23, 8]]],
  [['geoda', -12, -135, [5, 23, 6]], ['sal', -147, -274, [24, 26, 25]]],
  [['brasa', -12, -135, [24, 9, 24]], ['cristal', -147, -274, [25, 10, 27]]]
]
/** Dónde iban hasta las partidas de la versión 7: al principio, al medio y al final de cada bioma. En el mismo orden que las de ahora. */
const DONDE_7 = [
  [['tierra', -2, -7, [1, 1, 3]], ['piedra', -24, -120, [1, 3, 22]], ['arcilla', -145, -268, [3, 4, 22]]],
  [['raices', -12, -78, [4, 3, 4]], ['pizarra', -104, -170, [22, 23, 8]], ['arenisca', -198, -268, [5, 23, 8]]],
  [['geoda', -14, -122, [5, 23, 6]], ['sal', -160, -268, [24, 26, 25]]],
  [['brasa', -14, -122, [24, 9, 24]], ['cristal', -160, -268, [25, 10, 27]]]
]
const azar = (n) => { const s = Math.sin(n * 127.1 + 31.7) * 43758.5453; return s - Math.floor(s) }
const FRENTE = 0.6 /* cuánto sobresale de la pared (m) */, ALTO = 1.1 /* su centro: la broca le entra por abajo */, TAMANO = new T.Vector3(2.8, 2.8, 2) /* el modelo, agrandado; menos en hondo para que no se trague el taladro */
/** Una mena: { n, piso, zona, t: mineral, x, y, z: al pie, en la pared; i, k: la celda donde va su taladro; r: hacia dónde mira }. y: la del piso */
const mena = (n, piso, zona, t, der, k) => { const x = der ? TUNEL.x1 : TUNEL.x0, z = (k + 0.5) * C; return { n, piso, zona, t, x, z, y: POZOS[piso].y - 0.03 - bajada(x, z), i: der ? Math.round(x / C) - 2 : Math.round(x / C) + 1, k, r: der ? 1 : 3, s: der ? -1 : 1 } }
function lasDe7() {
  const L = []; DONDE_7.forEach((P, piso) => P.forEach(([zona, za, zb, M], b) => M.forEach((t, j) => {
    const der = zona === 'tierra' || (j + b + piso) % 2 === 0, corre = zona === 'tierra' ? 0 : ((j * 37 + b * 53 + piso * 71) % 11 - 5) * 0.8; L.push(mena(L.length, piso, zona, t, der, Math.floor((za + (zb - za) * j / 2 + (j === 1 ? corre : 0)) / C)))
  }))); return L
}
let fijas = []
/** Las que no se mudan (sus números): las que ya tenían un taladro automático en una partida de la versión 7 o anterior. Hay que decirlo antes de armar la mina. */
export const dejarMenas = (L) => { fijas = L }
/** Cuáles de las de antes tienen un taladro puesto. P: las piezas guardadas de la mina */
export const conTaladro = (P) => (MUNDO.v < 11 ? [] : lasDe7().filter((m) => P.some(([t, i, k, y]) => t === 'automatico' && i === m.i && k === m.k && Math.abs(y - m.y) < 1)).map((m) => m.n))
/** Todas, cada una en un lugar al azar de su bioma y de cualquiera de las dos paredes, sin quedar encimadas. El azar es siempre el mismo. */
export function lasMenas() {
  if (MUNDO.v < 11) return []; const L = [], viejas = lasDe7(), quedan = viejas.filter((m) => fijas.includes(m.n)), llano = (k) => { const z = (k + 0.5) * C; return Math.abs(bajada(0, z - 1.2) - bajada(0, z + 1.2)) < 0.02 } // en una rampa el taladro quedaría torcido
  let n = 0; DONDE.forEach((P, piso) => P.forEach(([zona, za, zb, M]) => M.forEach((t, j) => {
    const q = quedan.find((m) => m.n === n); if (q) { L.push(q); n++; return } const aire = Math.min(16, (Math.abs(zb - za) / M.length) * 0.5), cerca = [...L, ...quedan].filter((m) => m.piso === piso); let k = 0, mejor = -1
    for (let v = 0; v < 60 && mejor < aire; v++) { const c = Math.floor((za + (zb - za) * azar(n * 97 + v * 13 + 5)) / C); if (!llano(c) && zona !== 'tierra') continue; const d = Math.min(99, ...cerca.map((m) => Math.abs(m.z - (c + 0.5) * C))); if (d > mejor) { mejor = d; k = c } }
    L.push(mena(n, piso, zona, t, zona === 'tierra' || azar(n * 31 + 7) < 0.5, k)); n++
  }))); return L
}
export const MENAS_MAX = DONDE.flat().reduce((n, q) => n + q[3].length, 0)

// El modelo de cada mineral: sale de la pared hacia +z. Vienen con la luz pintada, así se ven a oscuras; el brillo es solo el de sus caras.
const LUZ = new T.Vector3(0.35, 0.8, 0.5).normalize(), MEDIO = new T.Vector3(0, 0, 1).add(LUZ).normalize(), ARRIBA = new T.Vector3(0, 1, 0), DELANTE = new T.Vector3(0, 0, 1)
/** Va sumando piezas a una sola malla. pieza(forma, color, { en, mira: hacia dónde apunta su eje, gira, escala, filo: cuánto destella, rugoso }) */
function tallador() {
  const P = [], K = [], q = new T.Quaternion(), r = new T.Quaternion(), M = new T.Matrix4(), v = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3(), n = new T.Vector3(), c = new T.Color(), BLANCO = new T.Color(1, 1, 1)
  return {
    pieza(forma, color, { en = [0, 0, 0], mira, gira = 0, escala = [1, 1, 1], filo = 0.6, rugoso = 0, tonos } = {}) {
      const g = forma.index ? forma.toNonIndexed() : forma, p = g.attributes.position
      // el ruido sale de la posición: los vértices compartidos se mueven juntos y no se abre la malla
      if (rugoso) for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 1 + (azar(Math.round(v.x * 500) + Math.round(v.y * 500) * 57 + Math.round(v.z * 500) * 131 + en[0] * 900) - 0.5) * rugoso; p.setXYZ(i, v.x * k, v.y * k, v.z * k) }
      q.setFromUnitVectors(ARRIBA, mira ? n.set(...mira).normalize() : ARRIBA).multiply(r.setFromAxisAngle(ARRIBA, gira)); M.compose(v.set(...en), q, a.set(...escala)); g.applyMatrix4(M)
      for (let i = 0; i < p.count; i += 3) {
        v.fromBufferAttribute(p, i); a.fromBufferAttribute(p, i + 1).sub(v); b.fromBufferAttribute(p, i + 2).sub(v); n.crossVectors(a, b); if (n.lengthSq() < 1e-14) continue; n.normalize()
        c.set(tonos ? tonos[Math.floor(azar(i + en[1] * 700) * tonos.length)] : color).multiplyScalar(0.3 + 0.75 * Math.max(0, n.dot(LUZ)) + 0.15 * Math.max(0, n.dot(DELANTE))).lerp(BLANCO, Math.min(0.7, filo * 0.7 * Math.pow(Math.max(0, n.dot(MEDIO)), 22)))
        for (let j = 0; j < 3; j++) { v.fromBufferAttribute(p, i + j); P.push(v.x, v.y, v.z); K.push(c.r, c.g, c.b) }
      }
      g.dispose()
    },
    malla() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(K, 3)); return g }
  }
}
const bola = (r, d = 0) => new T.IcosahedronGeometry(r, d), octa = (r) => new T.OctahedronGeometry(r), bloque = (x, y, z) => new T.BoxGeometry(x, y, z)
/** Un cristal parado sobre su base: de `lados` caras, con punta de alto `punta` (0: cortado plano) */
const prisma = (r, l, lados = 6, punta = 0, base = 0.9) => { const L = [new T.Vector2(0, 0), new T.Vector2(r * base, 0), new T.Vector2(r, l)]; L.push(new T.Vector2(punta ? 0 : r * 0.6, l + (punta || r * 0.25))); if (!punta) L.push(new T.Vector2(0, l + r * 0.25)); return new T.LatheGeometry(L, lados) }
/** Dónde van las piezas de un racimo: [x, y, inclinación x, inclinación y, tamaño] */
const RACIMO = [[0, 0, 0, 0.05, 1], [0.21, 0.1, 0.5, 0.25, 0.8], [-0.22, 0.08, -0.55, 0.2, 0.85], [0.05, 0.27, 0.1, 0.75, 0.72], [-0.1, -0.21, -0.2, -0.55, 0.7], [0.23, -0.17, 0.65, -0.45, 0.62], [-0.3, -0.12, -0.8, -0.3, 0.55], [-0.2, 0.29, -0.45, 0.75, 0.5], [0.34, 0.27, 0.8, 0.55, 0.45]]
const racimo = (t, fn, n = RACIMO.length) => RACIMO.slice(0, n).forEach(([x, y, ax, ay, k], i) => fn(x, y, [ax, ay, 1], k, i))
/** La roca de la que asoma */
const matriz = (t, color) => { for (let i = 0; i < 9; i++) { const a = i * 0.7, d = i ? 0.3 : 0; t.pieza(bola(0.2, 0), color, { en: [Math.cos(a) * d, Math.sin(a) * d * 0.8, 0], gira: i, escala: [1, 0.85, 0.45], rugoso: 0.5, filo: 0.05 }) } }
const MODELOS = {
  1: (t) => { matriz(t, '#17171b'); racimo(t, (x, y, d, k, i) => t.pieza(bola(0.15 * k, 0), '#26262c', { en: [x, y, 0.1 * k], mira: d, gira: i * 1.3, rugoso: 0.55, filo: 1.4 })) }, // carbón: terrones negros que espejan
  3: (t) => { matriz(t, '#3c2d26'); racimo(t, (x, y, d, k, i) => t.pieza(bola(0.12 * k, 1), '#c4622f', { en: [x, y, 0.12 * k], escala: [1.15, 0.9, 0.8], rugoso: 0.45, filo: 0.8, tonos: i % 3 === 1 ? ['#c4622f', '#3f9c7c', '#d9793c'] : ['#b4552a', '#d9793c', '#c4622f'] })) }, // cobre: pepitas rojizas con verdín
  22: (t) => { matriz(t, '#4a4640'); racimo(t, (x, y, d, k, i) => t.pieza(prisma(0.1 * k, 0.16 * k, 4, 0.08 * k, 1), '#8f8a7c', { en: [x, y, 0.02], mira: d, gira: 0.8 + i, filo: 0.9 })) }, // estaño: tacos cuadrados opacos
  4: (t) => { matriz(t, '#3b221c'); racimo(t, (x, y, d, k, i) => t.pieza(bola(0.13 * k, 1), i % 3 === 2 ? '#6d7078' : '#8c3524', { en: [x, y, 0.11 * k], filo: i % 3 === 2 ? 0.9 : 0.25, rugoso: 0.12 })) }, // hierro: bochas herrumbradas
  23: (t) => { matriz(t, '#2c3036'); const rama = (x, y, z, ax, ay, l, n) => { const d = new T.Vector3(ax, ay, 0.55).normalize(); t.pieza(new T.CylinderGeometry(0.012 * n, 0.02 * n, l, 5).translate(0, l / 2, 0), '#c9d2e0', { en: [x, y, z], mira: [d.x, d.y, d.z], filo: 1.2 }); const f = [x + d.x * l, y + d.y * l, z + d.z * l]; t.pieza(bola(0.022 * n), '#e8eef8', { en: f, filo: 1.2 }); if (n > 1) for (const s of [-1, 1]) rama(...f, ax + s * 0.9, ay + s * 0.35 * Math.sign(ax || 1), l * 0.68, n - 1) }; for (let i = 0; i < 6; i++) rama(0, 0, 0.08, Math.cos(i * 1.047 + 0.3), Math.sin(i * 1.047 + 0.3), 0.19, 3) }, // plata: alambres ramificados
  5: (t) => { matriz(t, '#8d8579'); racimo(t, (x, y, d, k, i) => t.pieza(bola(0.11 * k, 1), '#f2b21c', { en: [x * 0.95, y * 0.95, 0.09], gira: i, escala: [1.35, 0.75, 0.7], rugoso: 0.6, filo: 1 })); for (let i = 0; i < 16; i++) t.pieza(bola(0.028), '#ffcf3a', { en: [(azar(i) - 0.5) * 0.6, (azar(i + 40) - 0.5) * 0.5, 0.085], rugoso: 0.5, filo: 1.2 }) }, // oro: pepitas en cuarzo blanco
  8: (t) => { for (const [x, y, r, k] of [[-0.08, -0.04, 0.27, 0], [0.22, 0.13, 0.17, 1], [0.18, -0.2, 0.14, 2], [-0.3, 0.2, 0.12, 3]]) t.pieza(bola(r, 2), '#3f9e68', { en: [x, y, r * 0.35], gira: k, escala: [1.15, 0.9, 0.7], rugoso: 0.1, filo: 0.45, tonos: ['#3f9e68', '#48aa71', '#369160'] }) }, // jade: cantos lisos
  6: (t) => { for (let i = 0; i < 13; i++) { const a = i / 13 * 6.2832; t.pieza(bola(0.11), '#6b6166', { en: [Math.cos(a) * 0.37, Math.sin(a) * 0.33, 0.02], gira: i, rugoso: 0.5, filo: 0.05 }) } for (let i = 0; i < 26; i++) { const a = i * 2.4, d = 0.28 * Math.sqrt(i / 26); t.pieza(prisma(0.052, 0.07 + azar(i) * 0.07, 6, 0.09), '#8a3fd0', { en: [Math.cos(a) * d, Math.sin(a) * d, 0], mira: [-Math.cos(a) * d * 1.2, -Math.sin(a) * d * 1.2, 1], filo: 0.9, tonos: ['#7a2fc0', '#9a52dc', '#b57ae8'] }) } }, // amatista: una geoda abierta
  24: (t) => { matriz(t, '#35343c'); for (let i = 0; i < 9; i++) { const a = (i - 4) * 0.34; t.pieza(bloque(0.07 + azar(i) * 0.05, 0.3 + azar(i + 9) * 0.22, 0.025).translate(0, 0.16, 0), '#7d8ea8', { en: [(i - 4) * 0.035, -0.18, 0.08 + (i % 3) * 0.05], mira: [Math.sin(a), Math.cos(a), 0.15], gira: (azar(i + 3) - 0.5) * 0.7, filo: 1.3, tonos: ['#7d8ea8', '#8b84b4', '#6f97a8'] }) } }, // titanio: láminas metálicas tornasoladas
  26: (t) => { matriz(t, '#77726b'); racimo(t, (x, y, d, k) => t.pieza(prisma(0.072 * k, 0.34 * k, 6, 0), '#0fa255', { en: [x, y, 0.05], mira: d, filo: 1 }), 7) }, // esmeralda: varas de seis caras, cortadas
  25: (t) => { matriz(t, '#8b8780'); racimo(t, (x, y, d, k, i) => { const l = 0.22 * k; for (const s of [1, -1]) t.pieza(prisma(0.11 * k, l * 0.45, 6, l * 0.8, 1.35), '#1f4fd8', { en: [x, y, 0.1 + 0.14 * k], mira: [d[0] * s + 0.25, (d[1] + 0.5) * s, d[2] * s * 0.35], filo: 1.1 }) }, 6) }, // zafiro: barriles en punta por los dos lados
  9: (t) => { matriz(t, '#2a2226'); racimo(t, (x, y, d, k, i) => t.pieza(prisma(0.14 * k, 0.07 * k, 6, 0, 0.55), '#d3112f', { en: [x, y, 0.07], mira: [d[0] * 0.5, d[1] * 0.5 + 0.15, 1], gira: i * 0.5, filo: 1 }), 8) }, // rubí: tabletas facetadas
  10: (t) => { matriz(t, '#23303a'); racimo(t, (x, y, d, k, i) => t.pieza(octa(0.17 * k), '#bfe6f2', { en: [x, y, 0.1 + 0.08 * k], mira: d, gira: 0.5 + i * 0.9, escala: [1, 1.25, 1], filo: 1.6, tonos: ['#bfe6f2', '#e6fbff', '#8fc4da', '#ffffff'] }), 7) }, // diamante: octaedros
  27: (t) => { matriz(t, '#5a2b1c'); racimo(t, (x, y, d, k, i) => t.pieza(bola(0.13 * k, 1), '#ff6a1a', { en: [x, y, 0.11 * k], gira: i, escala: [1.1, 1, 0.75], filo: 0.9, tonos: ['#ff5a10', '#ff5a10', '#ff8c1a', '#ffc61a', '#e8254a', '#29c78a'] }), 7) } // ópalo de fuego: cabujones de colores mezclados
}
/** La malla de la mena de un mineral */
export function modeloMena(t) { const h = tallador(); MODELOS[t](h); return h.malla() }
export class Menas {
  constructor(f, escena, terreno) {
    this.t = terreno; this.L = lasMenas(); this.reloj = 0; if (!this.L.length) return
    const M = new T.Matrix4(), Q = new T.Quaternion(), EJE = new T.Vector3(0, 1, 0), V = new T.Vector3()
    this.mat = new T.MeshBasicMaterial({ vertexColors: true })
    for (const t of new Set(this.L.map((m) => m.t))) { // una malla por mineral
      const L = this.L.filter((m) => m.t === t), q = new T.InstancedMesh(modeloMena(t), this.mat, L.length)
      L.forEach((m, i) => q.setMatrixAt(i, M.compose(V.set(m.x + m.s * 0.06, m.y + ALTO, m.z), Q.setFromAxisAngle(EJE, -m.r * Math.PI / 2), TAMANO))); q.computeBoundingSphere(); escena.add(q)
    }
    for (const m of this.L) f.mundo.createCollider(R.ColliderDesc.cuboid(0.22, 0.85, 0.9).setTranslation(m.x + m.s * 0.24, m.y + ALTO, m.z).setCollisionGroups(GR.fijo))
  }
  /** La mena que está cerca de un punto, o null */
  cerca(x, y, z, r = 2) { let c = null; for (const m of this.L) { const d = Math.hypot(m.x - x, m.z - z); if (d < r && Math.abs(m.y + ALTO - y) < 2) { c = m; r = d } } return c }
  /** La de un taladro automático puesto en esa celda */
  de(i, k, y) { return this.L.find((m) => m.i === i && m.k === k && Math.abs(m.y - y) < 1) || null }
  /** ¿Ya se cavó hasta ella? */
  vista(m) { return this.t.valor(m.x + m.s * (FRENTE + 0.1), m.y + ALTO, m.z) > 0.02 }
  /** Laten despacio */
  latir(dt) { if (!this.L.length) return; this.reloj += dt; const k = 1.04 + 0.14 * Math.sin(this.reloj * 1.9); this.mat.color.setScalar(k) }
}
