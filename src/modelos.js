// Carga los modelos de public/modelos (formato del Taller 3D) y los deja listos para dibujar: una malla cada uno, pintada por punto.
// Lo que está en esos archivos es lo que se ve: cambiar el archivo cambia el juego. Los hace herramientas/modelos.mjs.
import * as T from 'three'
import { construir, ubicar } from './nucleo/modelo.js'
import { leerMalla, leerPixel } from './nucleo/malla.js'
import { traer, malla as mallaLista } from './paquete.js'
import { crearMaterial } from './material.js'
import { hash3 } from './ruido.js'
import { PALAS, PICOS, PISONES, CARROS, MONTA } from './datos.js'

export const MAT = crearMaterial(), MAT_MANO = crearMaterial({ mano: true }), /** Manos y mangas en primera persona: se ven de cerca, así que llevan más ruido */ MAT_PIEL = crearMaterial({ mano: true, rico: true })
/** Para los personajes que carga la gente: sus estampas y tatuajes son láminas y algunas miran para adentro. La sombra, como la de los demás. */
export const MAT_PROPIO = Object.assign(crearMaterial(), { side: T.DoubleSide, shadowSide: T.BackSide }), MAT_PIEL_PROPIO = Object.assign(crearMaterial({ mano: true, rico: true }), { side: T.DoubleSide })
const por = (k, n) => Array.from({ length: n }, (_, i) => `${k}-${i + 1}`)
/** Todo lo que se carga al empezar. Los personajes van aparte: ver minero.js */
const DE_MINA = ['riel', 'riel-tope', 'palanca', 'cinta-mina', 'vagoneta-mina', ...[2, 3, 4].map((n) => `vagoneta-mina-${n}`), ...por('contenedor', 4), ...por('taladro', 5), 'broca', 'foco', 'caja-corriente'], DE_GALPON = ['cinta', 'cinta-izquierda', 'cinta-derecha', ...por('almacen', 7), ...por('compactador', 3), 'pison-compactador', 'escalera-galpon', 'cinta-pata', 'ventanilla', ...por('horno', 3), 'brasa', ...por('prensa', 3), 'cabezal', ...por('pulidora', 3), 'rueda', ...['arriba', 'abajo', 'forro', 'polea'].map((k) => 'montacargas-' + k), ...por('montacargas-cajon', MONTA.cajones.length)]
export const LISTA = [...por('pala', PALAS.length), ...por('pico', PICOS.length - 1), ...por('pison', PISONES.length - 1), 'antorcha', ...new Set([...CARROS.map((c) => c.modelo), 'vagon']), ...DE_MINA, ...DE_GALPON]
const datos = new Map(), hechas = new Map()

/** Pasa una geometría cualquiera a caras planas con color y rugosidad/metal/emisión por cara */
export function pintar(g, color, info, semilla = 0, desgaste = false) {
  g = g.index ? g.toNonIndexed() : g.clone(); for (const k of Object.keys(g.attributes)) if (k !== 'position') g.deleteAttribute(k)
  g.computeVertexNormals(); const N = g.attributes.normal, n = N.count, c = new Float32Array(n * 3), f = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) {
    const t = (i / 3) | 0; let k = 0.86 + hash3(t, semilla, 5) * 0.28
    if (desgaste) { const q = Math.max(Math.abs(N.getX(i)), Math.abs(N.getY(i)), Math.abs(N.getZ(i))); if (q < 0.93) k *= 1.55 } // cantos gastados
    c[i * 3] = color.r * k; c[i * 3 + 1] = color.g * k; c[i * 3 + 2] = color.b * k; f.set(info, i * 3)
  }
  g.setAttribute('color', new T.BufferAttribute(c, 3)); g.setAttribute('info', new T.BufferAttribute(f, 3)); return g
}
/** Normales por esquina: suaves entre caras que se doblan menos de `cos`, filosas en lo demás. P: triángulos sueltos */
export function normalesDe(P, cos = 0.78) {
  const n = P.length / 3, F = new Float32Array(P.length), N = new Float32Array(P.length), id = new Int32Array(n), sig = new Int32Array(n).fill(-1), tam = 1 << (32 - Math.clz32(n * 2)), H = new Int32Array(tam).fill(-1), Q = new Int32Array(P.length)
  for (let i = 0; i < P.length; i++) Q[i] = Math.round(P[i] * 1e4)
  for (let t = 0; t < P.length; t += 9) { const ax = P[t + 3] - P[t], ay = P[t + 4] - P[t + 1], az = P[t + 5] - P[t + 2], bx = P[t + 6] - P[t], by = P[t + 7] - P[t + 1], bz = P[t + 8] - P[t + 2], x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, l0 = Math.hypot(x, y, z), l = l0 || 1; for (let v = 0; v < 9; v += 3) { F[t + v] = x / l; F[t + v + 1] = l0 ? y / l : 1; F[t + v + 2] = z / l } }
  if (cos > 1) return F
  for (let i = 0; i < n; i++) { const a = Q[i * 3], b = Q[i * 3 + 1], c = Q[i * 3 + 2]; let h = (Math.imul(a, 73856093) ^ Math.imul(b, 19349663) ^ Math.imul(c, 83492791)) & (tam - 1); while (H[h] >= 0) { const q = H[h] * 3; if (Q[q] === a && Q[q + 1] === b && Q[q + 2] === c) break; h = (h + 1) & (tam - 1) } if (H[h] < 0) { H[h] = i; id[i] = i } else { id[i] = H[h]; sig[i] = sig[H[h]]; sig[H[h]] = i } }
  for (let i = 0; i < n; i++) { const a = i * 3; let x = 0, y = 0, z = 0; for (let j = id[i]; j >= 0; j = sig[j]) { const b = j * 3; if (F[a] * F[b] + F[a + 1] * F[b + 1] + F[a + 2] * F[b + 2] > cos) { x += F[b]; y += F[b + 1]; z += F[b + 2] } } const l = Math.hypot(x, y, z); if (l < 1e-6) { N[a + 1] = 1; continue } N[a] = x / l; N[a + 1] = y / l; N[a + 2] = z / l } // nunca una normal nula: daría NaN y mancharía toda la imagen
  return N
}
/** Saca de un archivo del Taller sus superficies: { nombre, oculta, pos, P, C, inf, suave, HI, HW, huesos }. P ya está en su lugar, salvo lo que gira. */
export async function piezasDe(json) {
  if (json?.formato !== 'taller3d') throw new Error('no es un modelo del Taller 3D')
  const L = [], objs = {}; let s = 0
  for (const p of json.partes) {
    const m = p.material || {}, veta = /\(veta ([xyz])\)/.exec(p.nombre), color = new T.Color(m.color || '#c9ccd0'), inf = [m.rugosidad ?? 0.7, m.metal ?? 0, veta ? -1 - 'xyz'.indexOf(veta[1]) : m.emision ?? 0], base = { nombre: p.nombre || '', oculta: !!p.oculta, parte: p, inf }, obj = new T.Group(); ubicar(obj, p); objs[p.id] = obj; s++
    const pq = p.params || {}, malla = p.tipo === 'malla' && !pq.pintura && !p.espejo, sumar = (g, de) => L.push({ ...base, de, ...g })
    if (malla) { const M = typeof pq.malla.pos === 'string' ? leerMalla(pq.malla) : mallaLista(pq.malla), n = M.I.length, P = new Float32Array(n * 3), C = new Float32Array(n * 3), HI = M.HI && new Uint16Array(n * 4), HW = M.HI && new Float32Array(n * 4), k = [color.r, color.g, color.b]; for (let i = 0; i < n; i++) { const v = M.I[i]; for (let e = 0; e < 3; e++) { P[i * 3 + e] = M.P[v * 3 + e]; C[i * 3 + e] = M.C[v * 3 + e] * k[e] } if (HI) for (let e = 0; e < 4; e++) { HI[i * 4 + e] = M.HI[v * 4 + e]; HW[i * 4 + e] = M.HW[v * 4 + e] } } sumar({ P, C, HI, HW, suave: pq.sombreado !== 'facetado' }, obj); continue }
    // Cualquier otra parte del Taller: formas, esculturas, mallas pintadas, .glb
    const r = await construir(p); r.obj.updateMatrixWorld(true); r.obj.traverse((o) => { if (!o.isMesh || o.userData.ayuda) return
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, q = g.attributes.position, n = q.count, P = new Float32Array(n * 3), C = new Float32Array(n * 3), v = new T.Vector3(), kc = o.material.color || color, vc = o.material.vertexColors && g.attributes.color, uv = o.material.map && g.attributes.uv
      for (let i = 0; i < n; i++) { v.fromBufferAttribute(q, i).applyMatrix4(o.matrixWorld).toArray(P, i * 3); const t = i - i % 3; let px = null; if (uv) { const a = Math.min(n - 1, t + 2); px = leerPixel(o.material.map, (uv.getX(t) + uv.getX(t + 1) + uv.getX(a)) / 3, (uv.getY(t) + uv.getY(t + 1) + uv.getY(a)) / 3) } const j = uv || vc ? 1 : 0.9 + hash3(t, s, 5) * 0.2; for (const [e, k] of [[0, 'r'], [1, 'g'], [2, 'b']]) C[i * 3 + e] = kc[k] * j * (px ? px[k] : 1) * (vc ? vc.getComponent(i, e) : 1) }
      sumar({ P, C, suave: !pq.facetas, inf: p.tipo === 'glb' || p.tipo === 'imagen' ? [o.material.roughness ?? 0.7, o.material.metalness ?? 0, 0] : inf }, obj) })
  }
  for (const p of json.partes) if (objs[p.padre]) objs[p.padre].add(objs[p.id])
  for (const q of L) { let o = q.de; while (o.parent) o = o.parent; o.updateMatrixWorld(true); const M = q.de.matrixWorld, g = q.nombre.startsWith('rueda'), E = new T.Vector3().setFromMatrixPosition(M), v = new T.Vector3(); delete q.de; q.pos = E
    if (!M.equals(new T.Matrix4())) for (let i = 0; i < q.P.length; i += 3) { v.fromArray(q.P, i).applyMatrix4(M); if (g) v.sub(E); v.toArray(q.P, i) }
    if (M.determinant() < 0) for (let t = 0; t < q.P.length; t += 9) for (const A of [q.P, q.C]) for (let e = 0; e < 3; e++) { const a = A[t + 3 + e]; A[t + 3 + e] = A[t + 6 + e]; A[t + 6 + e] = a } }
  return L
}
export async function cargarModelos(nombres = LISTA) {
  await Promise.all(nombres.map(async (n) => { try { datos.set(n, await piezasDe(await traer(n))) } catch (e) { // un archivo roto no frena el juego: queda un bulto en su lugar
    console.warn(`No se pudo leer public/modelos/${n}.modelo.json: ${e.message}`); const g = new T.BoxGeometry(0.3, 0.3, 0.3).toNonIndexed(); datos.set(n, [{ nombre: 'falta', inf: [0.9, 0, 0], pos: new T.Vector3(), P: g.attributes.position.array, C: new Float32Array(g.attributes.position.count * 3).fill(0.3), suave: false }]) } }))
}
/** Las superficies de un modelo que cumplen algo (por su nombre) */
export const piezas = (n, si) => datos.get(n).filter((q) => !q.oculta && (!si || si(q.nombre)))
/** Junta superficies en una geometría */
export function juntar(L) {
  const n = L.reduce((a, q) => a + q.P.length, 0), g = new T.BufferGeometry(), A = ['position', 'normal', 'color', 'info'].map((k) => { const a = new Float32Array(n); g.setAttribute(k, new T.BufferAttribute(a, 3)); return a }); let o = 0
  for (const q of L) { A[0].set(q.P, o); A[1].set(q.N ||= normalesDe(q.P, q.suave ? 0.78 : 2), o); A[2].set(q.C, o); for (let i = 0; i < q.P.length; i += 3) A[3].set(q.inf, o + i); o += q.P.length } return g
}
/** Geometría de un modelo entero. Es una sola para todos los que lo usan: no hay que modificarla. */
export function geometria(n) { if (!hechas.has(n)) hechas.set(n, juntar(piezas(n))); return hechas.get(n) }
/** Como un Carpintero ya terminado: malla() da la geometría del archivo */
export const hecho = (n) => ({ malla: () => ({ geometry: geometria(n) }) })
/** Junta varios modelos en una geometría, cada uno a su altura y con su estirón. L: [[nombre, y, sy, desde]]; desde: saca las caras que quedan enteras debajo de esa altura */
export const apilar = (L) => juntar(L.flatMap(([n, y, sy = 1, desde]) => piezas(n).map((q) => { q.N ||= normalesDe(q.P, q.suave ? 0.78 : 2); if (desde !== undefined) { const V = []; for (let t = 0; t < q.P.length; t += 9) if (Math.max(q.P[t + 1], q.P[t + 4], q.P[t + 7]) > desde) V.push(t); const de = (A) => { const R = new Float32Array(V.length * 9); V.forEach((t, i) => R.set(A.subarray(t, t + 9), i * 9)); return R }; q = { ...q, P: de(q.P), N: de(q.N), C: de(q.C) } } const P = q.P.slice(); for (let i = 1; i < P.length; i += 3) P[i] = P[i] * sy + y; return { ...q, P } })))
/** Un modelo para poner en la escena: un grupo. userData.ruedas son las partes que giran. */
export function modelo(nombre, { material = MAT, sombra = true } = {}) {
  const g = new T.Group(), ruedas = [], cl = nombre + '|fijo'; if (!hechas.has(cl)) hechas.set(cl, { fijo: juntar(piezas(nombre, (q) => !q.startsWith('rueda'))), giran: piezas(nombre, (q) => q.startsWith('rueda')).map((q) => [juntar([q]), q.pos]) })
  const h = hechas.get(cl), w = new T.Mesh(h.fijo, material); w.castShadow = w.receiveShadow = sombra; g.add(w)
  for (const [geo, p] of h.giran) { const q = new T.Mesh(geo, material); q.castShadow = sombra; q.position.copy(p); g.add(q); ruedas.push(q) } g.userData.ruedas = ruedas; return g
}
