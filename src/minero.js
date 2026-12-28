// Los personajes: carga sus modelos (public/modelos/minero-<id> y manos-<id>) y arma el cuerpo con huesos y las manos en primera persona. Frente +z, su izquierda +x.
import * as T from 'three'
import { expandir, pesosAutomaticos } from './nucleo/esqueleto.js'
import { MAT, MAT_PIEL, MAT_PIEL_PROPIO, piezasDe, normalesDe } from './modelos.js'
import { traer } from './paquete.js'
import { suave } from './ruido.js'
import { PERSONAJES, DE_FABRICA, personaje } from './aspecto.js'
import { esPropio, buscarPaquete, abrirPaquete, prepararPropio } from './propio.js'
/** Huesos del juego: [nombre, padre, lugar]. Se usan si el archivo no trae los suyos. */
const HUESOS = [['cadera', null, [0, 0.96, 0]], ['pecho', 'cadera', [0, 1.14, 0]], ['cabeza', 'pecho', [0, 1.5, -0.006]]]
for (const [l, s] of [['I', 1], ['D', -1]]) HUESOS.push(['brazo' + l, 'pecho', [s * 0.17, 1.39, -0.008]], ['ante' + l, 'brazo' + l, [s * 0.253, 1.122, -0.012]], ['mano' + l, 'ante' + l, [s * 0.327, 0.884, 0]], ['muslo' + l, 'cadera', [s * 0.092, 0.92, 0]], ['pierna' + l, 'muslo' + l, [s * 0.098, 0.5, 0.008]], ['pie' + l, 'pierna' + l, [s * 0.102, 0.09, -0.012]])
/** Punto de la mano donde nace el antebrazo, y cómo agarra un mango la mano caída (ver herramientas/taller/cuerpo.mjs) */
const MUNECA = [0.0351, 0, 0.1278], ANG = 0.3
export const munecaDe = (lado) => [MUNECA[0] * lado, MUNECA[1], MUNECA[2]]
/** Las manos sin guantes ni manchas que se pintan para los personajes cargados */
const DESNUDAS = 'molde'
const listos = new Map(), rotos = new Set()
/** Hasta qué ángulo se ven suaves dos caras vecinas (coseno). La piel no tiene cantos y el pelo son mechones redondos; en la ropa y el cuero el canto de una costura sí se ve. */
export const filoDe = ([rug, met]) => (met === 0.05 ? -0.2 : met ? 0.78 : rug === 0.7 ? 0.1 : rug === 0.94 || rug === 0.62 ? 0.5 : 0.78)
/** Junta las superficies de un archivo en una geometría. ind: a qué hueso del juego va cada hueso del archivo */
function juntar(L, ind) {
  const n = L.reduce((a, q) => a + q.P.length / 3, 0), g = new T.BufferGeometry(), A = (k, t, C = Float32Array) => { const a = new C(n * t); g.setAttribute(k, new T.BufferAttribute(a, t)); return a }, P = A('position', 3), N = A('normal', 3), C = A('color', 3), F = A('info', 3), I = ind && A('skinIndex', 4, Uint16Array), W = ind && A('skinWeight', 4); let o = 0
  for (const q of L) { P.set(q.P, o * 3); N.set(q.N ||= normalesDe(q.P, q.suave ? filoDe(q.inf) : 2), o * 3); C.set(q.C, o * 3); const m = q.P.length / 3; if (q.F) F.set(q.F, o * 3); else for (let i = 0; i < m; i++) F.set(q.inf, (o + i) * 3); if (ind) { for (let i = 0; i < m * 4; i++) I[o * 4 + i] = q.mapa[q.HI[i]] ?? 0; W.set(q.HW, o * 4) } o += m } return g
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
  if (listoPropio(id)) return Promise.resolve(); if (!abriendo.has(id)) abriendo.set(id, (async () => { try { const q = await abrirPaquete(b, id), base = await traer('manos-' + DESNUDAS).then(piezasDe).catch(async () => (await cargarPersonaje(DE_FABRICA)).manos); listos.set(id, prepararPropio(q, base)); PROPIOS.push(id); if (PROPIOS.length > 8) listos.delete(PROPIOS.shift()) } finally { abriendo.delete(id) } })()); return abriendo.get(id)
}
/** Trae un personaje. Hay que esperarlo antes de vestir. Si falta alguno de sus archivos, usa los de otro. */
export function cargarPersonaje(id) {
  if (esPropio(id) && !listoPropio(id)) return buscarPaquete(id).then((b) => { if (!b) throw new Error('no está en este navegador'); return sumarPropio(id, b) }).catch((e) => { console.warn('No se pudo abrir el personaje cargado:', e.message); return cargarPersonaje(DE_FABRICA).then((q) => { if (!listos.has(id)) listos.set(id, { ...q, propio: false }) }) }).then(() => listos.get(id)) // mientras no esté, uno de los de siempre
  if (!listos.has(id)) listos.set(id, (async () => { try { const [c, m] = await Promise.all([traer('minero-' + id).then(piezasDe), traer('manos-' + id).then(piezasDe)]); const q = { ...preparar(c), manos: m, geos: {} }; listos.set(id, q); return q } catch (e) { console.warn(`No se pudo leer el personaje ${id}: ${e.message}`); listos.delete(id); rotos.add(id); const otro = PERSONAJES.find((p) => !rotos.has(p.id)); if (!otro) throw e; const q = await cargarPersonaje(otro.id); listos.set(id, q); return q } })())
  return Promise.resolve(listos.get(id))
}
export const de = (id) => { const q = listos.get(id); if (!q?.def) throw new Error('El personaje ' + id + ' no está cargado'); return q }
/** Las superficies de una mano. La izquierda es la derecha espejada. */
const espejo = (L) => L.map((q) => { const m = { ...q, P: q.P.slice(), C: q.C.slice(), HI: q.HI?.slice(), HW: q.HW?.slice(), N: null }; for (let t = 0; t < m.P.length; t += 9) { for (let v = 0; v < 9; v += 3) m.P[t + v] *= -1; for (const A of [m.P, m.C]) for (let e = 0; e < 3; e++) [A[t + 3 + e], A[t + 6 + e]] = [A[t + 6 + e], A[t + 3 + e]]; if (m.HI) for (const A of [m.HI, m.HW]) for (let e = 0, i = (t / 9) * 12; e < 4; e++) [A[i + 4 + e], A[i + 8 + e]] = [A[i + 8 + e], A[i + 4 + e]] } return m })
const propia = (id, pre, lado, ind) => { const q = de(id); return (q.geos[pre + lado] ||= (() => { const L = q.manos.filter((x) => x.nombre.startsWith(pre) && !x.oculta && (!x.lado || x.lado === lado)); return juntar(lado < 0 ? L.flatMap((x) => (x.lista ? x : espejo([x]))) : L, ind) })()) }
/** Manga en primera persona. lado: 1 derecha, -1 izquierda. */
export const mangaPropia = (id, lado) => { if (de(id).propio) return new T.Group() /* su brazo ya viene cosido a la mano */; const m = new T.Mesh(propia(id, 'antebrazo', lado), MAT_PIEL); m.receiveShadow = false; return m }
/** Mano en primera persona. huesos: las 15 falanges, de índice a pulgar; datos: lugar, punta y radio de cada una (los de la derecha). */
export function mallaMano(id, lado) {
  const datos = de(id).manos.find((x) => x.parte.params.esqueleto).parte.params.esqueleto.huesos, B = {}, L = datos.map((h) => { const b = new T.Bone(), o = h.padre ? datos.find((x) => x.n === h.padre).a : [0, 0, 0]; b.position.set((h.a[0] - o[0]) * lado, h.a[1] - o[1], h.a[2] - o[2]); B[h.n] = b; B[h.padre]?.add(b); return b })
  for (const x of de(id).manos) if (x.HI) x.mapa ||= datos.map((_, i) => i); const m = new T.SkinnedMesh(propia(id, 'mano', lado, true), de(id).propio ? MAT_PIEL_PROPIO : MAT_PIEL); m.receiveShadow = false; m.frustumCulled = false; m.add(L[0]); m.updateMatrixWorld(true); m.bind(new T.Skeleton(L, datos.map((h) => new T.Matrix4().makeTranslation(-h.a[0] * lado, -h.a[1], -h.a[2]))), new T.Matrix4()); return { malla: m, huesos: L.slice(1), /** La piel de la muñeca sigue al antebrazo */ ante: B.ante, datos }
}

/** Para las sombras: a qué punto va cada uno si se juntan los que caen en el mismo cubito de 1,1 cm y siguen al mismo hueso. Los puntos son los mismos, así que no ocupa otra copia, y una sombra no deja ver la diferencia. */
export function grueso(t) {
  const P = t.attributes.position.array, HI = t.attributes.skinIndex.array, HW = t.attributes.skinWeight.array, n = P.length / 3, R = new Uint32Array(n), M = new Map(); let x0 = 1e9, y0 = 1e9, z0 = 1e9; for (let i = 0; i < n; i++) { x0 = Math.min(x0, P[i * 3]); y0 = Math.min(y0, P[i * 3 + 1]); z0 = Math.min(z0, P[i * 3 + 2]) }
  for (let i = 0; i < n; i++) { let h = 0; for (let e = 1; e < 4; e++) if (HW[i * 4 + e] > HW[i * 4 + h]) h = e; const k = (((((P[i * 3] - x0) / 0.011) | 0) * 1024 + (((P[i * 3 + 1] - y0) / 0.011) | 0)) * 1024 + (((P[i * 3 + 2] - z0) / 0.011) | 0)) * 256 + HI[i * 4 + h], r = M.get(k); if (r === undefined) M.set(k, R[i] = i); else R[i] = r } return R
}
/** Le agrega a un cuerpo la lista corta para las sombras */
export function conSombra(g, G) { const X = g.index.array, S = []; for (let i = 0; i < X.length; i += 3) { const a = G[X[i]], b = G[X[i + 1]], c = G[X[i + 2]]; if (a !== b && b !== c && a !== c) S.push(a, b, c) } g.userData.fina = g.index; g.userData.sombra = new T.BufferAttribute(new Uint32Array(S), 1); return g }
/** El cuerpo con las manos abiertas o cerradas: los mismos puntos para todos, cambia la lista de cuáles se dibujan. */
function conManos(q, I, D) {
  return (q.geos[`cuerpo${+I}${+D}`] ||= (() => {
    if (q.cuerpo) { const g = q.cuerpo(I, D); return conSombra(g, q.geos.grueso ||= grueso(g)) } // un personaje cargado
    if (!q.geos.todo) { const de_ = (l) => (x) => x.nombre.startsWith('mano ' + l), L = [], C = {}; let n = 0; const suma = (k, fn) => { const q0 = n; for (const x of q.L.filter(fn)) { L.push(x); n += x.P.length / 3 } C[k] = [q0, n] }; suma('cuerpo', (x) => !x.oculta && !/^mano (derecha|izquierda) (abierta|cerrada)/.test(x.nombre)); for (const [l, k] of [['izquierda', 'I'], ['derecha', 'D']]) { suma(k + 0, de_(l + ' abierta')); suma(k + 1, de_(l + ' cerrada')) } q.geos.todo = juntar(L, true); q.geos.cortes = C; q.geos.grueso = grueso(q.geos.todo) }
    const t = q.geos.todo, C = q.geos.cortes, g = new T.BufferGeometry(), R = [C.cuerpo, C['I' + +I], C['D' + +D]], X = new Uint32Array(R.reduce((a, [x, y]) => a + y - x, 0)); let o = 0; for (const [x, y] of R) for (let i = x; i < y; i++) X[o++] = i
    for (const k in t.attributes) g.setAttribute(k, t.attributes[k]); g.setIndex(new T.BufferAttribute(X, 1)); return conSombra(g, q.geos.grueso) })())
}
/** El cuerpo sin cabeza ni brazos, para verse a uno mismo: los mismos puntos, otra lista */
export function sinBrazos(id) {
  const q = de(id); return (q.geos.yo ||= (() => {
    const g = conManos(q, false, false), h = new T.BufferGeometry(), fuera = new Set(q.def.flatMap(([n], i) => (/^(brazo|ante|mano|cabeza)/.test(n) ? [i] : []))), HI = g.attributes.skinIndex.array, HW = g.attributes.skinWeight.array, X = g.userData.fina.array, S = []; for (const k in g.attributes) h.setAttribute(k, g.attributes[k])
    const no = (i) => { let s = 0; for (let e = 0; e < 4; e++) if (fuera.has(HI[i * 4 + e])) s += HW[i * 4 + e]; return s > 0.5 }; for (let i = 0; i < X.length; i += 3) if (!no(X[i]) && !no(X[i + 1]) && !no(X[i + 2])) S.push(X[i], X[i + 1], X[i + 2])
    h.setIndex(new T.BufferAttribute(new Uint32Array(S), 1)); h.userData.fina = h.userData.sombra = h.index; return h })())
}
/** Mientras se dibuja una sombra (hasta 6 por luz y por cuadro), la lista corta */
export const conPocos = (r, o, c, l, g) => { g.index = g.userData.sombra }, conTodos = (r, o, c, l, g) => { g.index = g.userData.fina }
/** El personaje entero. dos: para `Sombra`, que lo escala a la altura de los ojos y cierra las manos según lo que lleve. */
export function crearMinero(id, { dos = false, geo = null, mat = null } = {}) {
  const q = de(id), raiz = new T.Group(), hu = {}, pos = {}; for (const [n, pa, p] of q.def) { const b = new T.Bone(), o = pa ? pos[pa] : [0, 0, 0]; b.name = n; b.position.set(p[0] - o[0], p[1] - o[1], p[2] - o[2]); hu[n] = b; pos[n] = p; (pa ? hu[pa] : raiz).add(b) }
  const g = geo || conManos(q, false, false), m = new T.SkinnedMesh(g, mat || (q.propio ? MAT_PROPIO : MAT)); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.onBeforeShadow = conPocos; m.onAfterShadow = conTodos; raiz.add(m); raiz.updateMatrixWorld(true); m.bind(new T.Skeleton(q.def.map((d) => hu[d[0]]), q.def.map((d) => new T.Matrix4().makeTranslation(-d[2][0], -d[2][1], -d[2][2]))), new T.Matrix4()); if (!dos) raiz.scale.setScalar(personaje(id)?.alto || 1)
  // Cómo pasa el mango por cada puño, visto desde el hueso de la mano: p, por dónde; q, hacia dónde sube; y con x, y, z (z: hacia el antebrazo)
  const agarreDe = (lado) => { const z = new T.Vector3(Math.sin(ANG) * lado, Math.cos(ANG), 0), y = new T.Vector3(0, 0, 1), M = new T.Matrix4().makeBasis(y.clone().cross(z), y, z); return { p: new T.Vector3(...munecaDe(lado)).applyMatrix4(M).negate(), q: new T.Quaternion().setFromRotationMatrix(M) } }, X = q.agarres || { I: agarreDe(-1), D: agarreDe(1) }; if (q.propio) { hu.cadera.alto = pos.cadera[1]; for (const l of 'ID') hu['pie' + l].alto = pos['pie' + l][1] } // un personaje cargado tiene las piernas de otro largo
  return { grupo: raiz, malla: m, propio: !!q.propio, huesos: hu, agarre: X.I, agarreD: X.D, triangulos: g.index.count / 3, /** Qué manos van cerradas */ cerrar(I, D) { m.geometry = conManos(q, !!I, !!D) }, quitar() { m.skeleton.dispose(); raiz.removeFromParent() } }
}

/** Pose al caminar. fase: pasos dados; k: cuánto se mueve; agacha: cuánto bajan los ojos (m del modelo); aire: respiración, de -1 a 1. Los brazos cuelgan y se balancean: el que lleva algo se acomoda después (ver `Sombra`).
    Cada pie sigue su recorrido (apoya de talón, va plano, despega de punta y pasa en el aire) y la pierna se dobla lo que haga falta para llegar: así no flota ni se hunde. */
export function poseAndar(h, fase, k, agacha = 0, aire = 0) {
  const q = Math.sin(fase) * k, a = Math.min(1, agacha / 0.6), atras = 0.16 * a, y = (h.cadera.alto ?? 0.96) - 0.008 - k * (0.05 - 0.018 * Math.cos(2 * fase)) * (1 - 0.6 * a) - agacha * 0.74; h.cadera.position.y = y; h.cadera.position.z = -atras; h.cadera.rotation.set(0, -0.07 * q, 0.025 * Math.cos(fase) * k)
  h.pecho.rotation.set(0.1 * k + 0.62 * a + 0.012 * aire, 0.17 * q, -0.02 * Math.cos(fase) * k)
  for (const [l, s, f0] of [['I', 1, 0], ['D', -1, Math.PI]]) {
    const m = h['muslo' + l], p = h['pierna' + l], f = h['pie' + l], g = ((((fase + f0 + Math.PI / 2) / Math.PI) % 2) + 2) % 2, vuela = g < 1, t = vuela ? g : g - 1, A = 0.37 * k * (1 - 0.35 * a), z = vuela ? -A * Math.cos(Math.PI * t) : A * (1 - 2 * t)
    const pisa = k * (vuela ? 0.7 - 0.95 * suave(0.05, 0.75, t) : -0.25 * (1 - suave(0, 0.18, t)) + 0.7 * suave(0.62, 1, t)) * (1 - 0.4 * a), sube = (vuela ? k * 0.17 * Math.sin(Math.PI * t ** 0.8) * (1 - 0.4 * t) * (1 - 0.35 * a) : 0) + Math.max(0, pisa) * 0.12 + Math.max(0, -pisa) * 0.05
    const L1 = p.position.length(), L2 = f.position.length(), H = Math.max(0.2, y + m.position.y - (f.alto ?? 0.09) - sube), Z = atras + z, D = Math.min(L1 + L2 - 0.0015, Math.hypot(H, Z)), B = Math.acos((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D)), C = Math.PI - Math.acos((L1 * L1 + L2 * L2 - D * D) / (2 * L1 * L2))
    m.rotation.set(-B - Math.atan2(Z, H), s * 0.09, s * (0.02 + 0.05 * a)); p.rotation.set(C, 0, 0); f.rotation.set(pisa - m.rotation.x - C, 0, -s * (0.02 + 0.05 * a))
  }
  for (const [l, s] of [['I', 1], ['D', -1]]) { const v = s * q; h['brazo' + l].rotation.set(0.62 * v + 0.05 - 0.3 * a, 0, -s * (0.11 - 0.03 * k - 0.01 * aire)); h['ante' + l].rotation.set(-0.24 - 0.5 * k + 0.32 * v, 0, -s * (0.05 + 0.1 * k)); h['mano' + l].rotation.set(-0.06, 0, -s * 0.03) }
}
/** En el salto: una pierna recogida y la otra atrás, los brazos un poco abiertos. a: cuánto, de 0 a 1 */
export function enElAire(h, a) {
  const va = (n, x) => { h[n].rotation.x += (x - h[n].rotation.x) * a }
  va('musloI', -0.75); va('piernaI', 1.05); va('pieI', 0.35); va('musloD', 0.05); va('piernaD', 0.6); va('pieD', 0.45); va('brazoI', -0.35); va('brazoD', -0.35); h.brazoI.rotation.z += 0.3 * a; h.brazoD.rotation.z -= 0.3 * a; h.pecho.rotation.x += 0.08 * a
}
