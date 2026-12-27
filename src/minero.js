// Los personajes: carga sus modelos (public/modelos/minero-<id> y manos-<id>) y arma el cuerpo con huesos y las manos en primera persona. Frente +z, su izquierda +x.
import * as T from 'three'
import { expandir, pesosAutomaticos } from './nucleo/esqueleto.js'
import { MAT, MAT_MANO, MAT_PROPIO, piezasDe, normalesDe } from './modelos.js'
import { traer } from './paquete.js'
import { PERSONAJES, DE_FABRICA, personaje } from './aspecto.js'
import { esPropio, buscarPaquete, abrirPaquete, prepararPropio } from './propio.js'
/** Huesos del juego: [nombre, padre, lugar]. Se usan si el archivo no trae los suyos. */
const HUESOS = [['cadera', null, [0, 0.96, 0]], ['pecho', 'cadera', [0, 1.14, 0]], ['cabeza', 'pecho', [0, 1.5, -0.006]]]
for (const [l, s] of [['I', 1], ['D', -1]]) HUESOS.push(['brazo' + l, 'pecho', [s * 0.17, 1.39, -0.008]], ['ante' + l, 'brazo' + l, [s * 0.253, 1.122, -0.012]], ['mano' + l, 'ante' + l, [s * 0.327, 0.884, 0]], ['muslo' + l, 'cadera', [s * 0.092, 0.92, 0]], ['pierna' + l, 'muslo' + l, [s * 0.098, 0.5, 0.008]], ['pie' + l, 'pierna' + l, [s * 0.102, 0.09, -0.012]])
/** Punto de la mano donde nace el antebrazo, y cómo agarra un mango la mano caída (ver herramientas/taller/cuerpo.mjs) */
const MUNECA = [0.0351, 0, 0.1278], ANG = 0.3
export const munecaDe = (lado) => [MUNECA[0] * lado, MUNECA[1], MUNECA[2]]
const listos = new Map(), rotos = new Set()
/** Junta las superficies de un archivo en una geometría. ind: a qué hueso del juego va cada hueso del archivo */
function juntar(L, ind) {
  const n = L.reduce((a, q) => a + q.P.length / 3, 0), g = new T.BufferGeometry(), A = (k, t, C = Float32Array) => { const a = new C(n * t); g.setAttribute(k, new T.BufferAttribute(a, t)); return a }, P = A('position', 3), N = A('normal', 3), C = A('color', 3), F = A('info', 3), I = ind && A('skinIndex', 4, Uint16Array), W = ind && A('skinWeight', 4); let o = 0
  for (const q of L) { P.set(q.P, o * 3); N.set(q.N ||= normalesDe(q.P, q.suave ? 0.78 : 2), o * 3); C.set(q.C, o * 3); const m = q.P.length / 3; for (let i = 0; i < m; i++) F.set(q.inf, (o + i) * 3); if (ind) { for (let i = 0; i < m * 4; i++) I[o * 4 + i] = q.mapa[q.HI[i]] ?? 0; W.set(q.HW, o * 4) } o += m } return g
}
/** Las piezas del cuerpo con sus huesos. Lo que venga sin huesos se ata solo a los más cercanos. */
function preparar(L) {
  const esq = L.find((q) => q.parte.params.esqueleto)?.parte.params.esqueleto, suyos = esq ? (esq.base === 'libre' ? expandir(esq.huesos) : esq.huesos) : [], def = HUESOS.map(([n, pa, p]) => [n, pa, suyos.find((h) => h.n === n)?.a || p]), ind = Object.fromEntries(def.map((d, i) => [d[0], i])), H = def.map(([n, padre, a]) => { const h = def.find((d) => d[1] === n); return { n, padre, a, b: h && n !== 'pecho' ? h[2] : n === 'pecho' ? def[2][2] : [a[0], a[1] + (n === 'cabeza' ? 0.24 : -0.05), a[2] + (n.startsWith('pie') ? 0.16 : 0)], r: 0.06 } })
  for (const q of L) {
    const e = q.parte.params.esqueleto, S = e && (e.base === 'libre' ? expandir(e.huesos) : e.huesos)
    if (q.HI && S) q.mapa = S.map((h) => { let x = h; while (x && !(x.n in ind)) x = S.find((y) => y.n === x.padre); return x ? ind[x.n] : 0 })
    else { const M = { P: q.P, I: Uint32Array.from({ length: q.P.length / 3 }, (_, i) => i) }; pesosAutomaticos(M, H, 1.75); q.HI = M.HI; q.HW = M.HW; q.mapa = def.map((_, i) => i) }
  } return { L, def }
}
const PROPIOS = [], abriendo = new Map()
/** Si un personaje cargado por alguien ya se puede vestir */
export const listoPropio = (id) => !!listos.get(id)?.propio
/** Suma un personaje cargado por alguien, revisándolo. Se guardan los últimos 8. */
export function sumarPropio(id, b) {
  if (listoPropio(id)) return Promise.resolve(); if (!abriendo.has(id)) abriendo.set(id, (async () => { try { const q = await abrirPaquete(b, id), base = await cargarPersonaje(DE_FABRICA); listos.set(id, prepararPropio(q, base.manos)); PROPIOS.push(id); if (PROPIOS.length > 8) listos.delete(PROPIOS.shift()) } finally { abriendo.delete(id) } })()); return abriendo.get(id)
}
/** Trae un personaje. Hay que esperarlo antes de vestir. Si falta alguno de sus archivos, usa los de otro. */
export function cargarPersonaje(id) {
  if (esPropio(id) && !listoPropio(id)) return buscarPaquete(id).then((b) => { if (!b) throw new Error('no está en este navegador'); return sumarPropio(id, b) }).catch((e) => { console.warn('No se pudo abrir el personaje cargado:', e.message); return cargarPersonaje(DE_FABRICA).then((q) => { if (!listos.has(id)) listos.set(id, { ...q, propio: false }) }) }).then(() => listos.get(id)) // mientras no esté, uno de los de siempre
  if (!listos.has(id)) listos.set(id, (async () => { try { const [c, m] = await Promise.all([traer('minero-' + id).then(piezasDe), traer('manos-' + id).then(piezasDe)]); const q = { ...preparar(c), manos: m, geos: {} }; listos.set(id, q); return q } catch (e) { console.warn(`No se pudo leer el personaje ${id}: ${e.message}`); listos.delete(id); rotos.add(id); const otro = PERSONAJES.find((p) => !rotos.has(p.id)); if (!otro) throw e; const q = await cargarPersonaje(otro.id); listos.set(id, q); return q } })())
  return Promise.resolve(listos.get(id))
}
const de = (id) => { const q = listos.get(id); if (!q?.def) throw new Error('El personaje ' + id + ' no está cargado'); return q }
/** Las superficies de una mano. La izquierda es la derecha espejada. */
const espejo = (L) => L.map((q) => { const m = { ...q, P: q.P.slice(), C: q.C.slice(), N: null }; for (let t = 0; t < m.P.length; t += 9) { for (let v = 0; v < 9; v += 3) m.P[t + v] *= -1; for (const A of [m.P, m.C]) for (let e = 0; e < 3; e++) [A[t + 3 + e], A[t + 6 + e]] = [A[t + 6 + e], A[t + 3 + e]] } return m })
const propia = (id, pre, lado) => { const q = de(id), g = (q.geos[pre + lado] ||= (() => { const L = q.manos.filter((x) => x.nombre.startsWith(pre) && !x.oculta); return juntar(lado < 0 ? espejo(L) : L) })()), m = new T.Mesh(g, MAT_MANO); m.receiveShadow = false; return m }
/** Mano y manga en primera persona. lado: 1 derecha, -1 izquierda. */
export const manoPropia = (id, lado, pose = 'puño') => propia(id, pose === 'puño' ? 'puño' : 'mano abierta', lado), mangaPropia = (id, lado) => propia(id, 'antebrazo', lado)

/** El personaje entero. dos: con las dos manos cerradas, para la sombra. */
export function crearMinero(id, { dos = false } = {}) {
  const q = de(id), raiz = new T.Group(), hu = {}, pos = {}; for (const [n, pa, p] of q.def) { const b = new T.Bone(), o = pa ? pos[pa] : [0, 0, 0]; b.name = n; b.position.set(p[0] - o[0], p[1] - o[1], p[2] - o[2]); hu[n] = b; pos[n] = p; (pa ? hu[pa] : raiz).add(b) }
  const g = (q.geos[dos ? 'dos' : 'uno'] ||= juntar(q.L.filter((x) => (x.nombre.startsWith('mano derecha cerrada') ? dos : x.nombre.startsWith('mano derecha abierta') ? !dos : !x.oculta)), true)), m = new T.SkinnedMesh(g, q.propio ? MAT_PROPIO : MAT); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; raiz.add(m); raiz.updateMatrixWorld(true); m.bind(new T.Skeleton(q.def.map((d) => hu[d[0]]), q.def.map((d) => new T.Matrix4().makeTranslation(-d[2][0], -d[2][1], -d[2][2]))), new T.Matrix4()); if (!dos) raiz.scale.setScalar(personaje(id)?.alto || 1)
  // Cómo pasa el mango por cada puño, visto desde el hueso de la mano: p, por dónde; q, hacia dónde sube; y con x, y, z (z: hacia el antebrazo)
  const agarreDe = (lado) => { const z = new T.Vector3(Math.sin(ANG) * lado, Math.cos(ANG), 0), y = new T.Vector3(0, 0, 1), M = new T.Matrix4().makeBasis(y.clone().cross(z), y, z); return { p: new T.Vector3(...munecaDe(lado)).applyMatrix4(M).negate(), q: new T.Quaternion().setFromRotationMatrix(M) } }, X = q.agarres || { I: agarreDe(-1), D: agarreDe(1) }; if (q.propio) { hu.cadera.alto = pos.cadera[1]; for (const l of 'ID') hu['pie' + l].alto = pos['pie' + l][1] } // un personaje cargado tiene las piernas de otro largo
  return { grupo: raiz, malla: m, huesos: hu, agarre: X.I, agarreD: X.D, triangulos: g.attributes.position.count / 3, quitar() { m.skeleton.dispose(); raiz.removeFromParent() } }
}

/** Pose al caminar. fase: pasos dados; k: cuánto se mueve; agacha: cuánto bajan los ojos (m del modelo). Los brazos cuelgan y se balancean: el que lleva algo se acomoda después (ver `Sombra`). */
export function poseAndar(h, fase, k, agacha = 0) {
  const q = Math.sin(fase) * k, r = Math.cos(fase) * k, a = Math.min(1, agacha / 0.6), atras = 0.16 * a, y = (h.cadera.alto ?? 0.96) - 0.02 * k * Math.abs(Math.sin(fase)) - agacha * 0.74; h.cadera.position.y = y; h.cadera.position.z = -atras; h.pecho.rotation.set(0.05 * k + 0.62 * a, -0.1 * q, 0)
  for (const [l, s, c] of [['I', -q, r], ['D', q, -r]]) { // agachado, las rodillas se doblan lo justo para que el pie quede en el piso
    const m = h['muslo' + l], p = h['pierna' + l], f = h['pie' + l], base = 0.5 * s, dobla = 0.1 + 0.55 * Math.max(0, c); if (a < 0.02) { m.rotation.x = base; p.rotation.x = dobla; f.rotation.x = 0; continue }
    const L1 = p.position.length(), L2 = f.position.length(), H = Math.max(0.2, y + m.position.y - (f.alto ?? 0.09)), D = Math.min(L1 + L2 - 0.004, Math.hypot(H, atras)), A = Math.acos((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D)), B = Math.PI - Math.acos((L1 * L1 + L2 * L2 - D * D) / (2 * L1 * L2)); m.rotation.x = -A - Math.atan2(atras, H) + base * 0.6; p.rotation.x = B + (dobla - 0.1) * 0.5; f.rotation.x = -(m.rotation.x + p.rotation.x)
  }
  h.brazoI.rotation.set(0.42 * q - 0.3 * a, 0, 0.06); h.anteI.rotation.set(-0.28 - 0.18 * Math.max(0, -q), 0, 0); h.brazoD.rotation.set(-0.42 * q - 0.3 * a, 0, -0.06); h.anteD.rotation.set(-0.28 - 0.18 * Math.max(0, q), 0, 0); h.manoI.rotation.set(0, 0, 0); h.manoD.rotation.set(0, 0, 0)
}
