// Carga los modelos del Taller 3D y los funde en una sola malla pintada por cara (una llamada de dibujo cada uno).
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { crearModelo } from './nucleo/modelo.js'
import { crearMaterial } from './material.js'
import { hash3 } from './ruido.js'

export const MAT = crearMaterial(), MAT_MANO = crearMaterial({ mano: true })
const datos = new Map()
export async function cargarModelos(nombres) { await Promise.all(nombres.map(async (n) => { const r = await fetch(`./modelos/${n}.modelo.json`); datos.set(n, await crearModelo(await r.json())) })) }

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
/** metal: color de la mejora. Devuelve un grupo; userData.ruedas son las que giran. */
export function modelo(nombre, { metal, material = MAT, sombra = true } = {}) {
  const m = datos.get(nombre), fijo = [], g = new T.Group(), ruedas = []; m.grupo.updateMatrixWorld(true); let s = 0
  for (const [i, p] of m.datos.partes.entries()) {
    const o = m.grupo.children[i], malla = o.children.find((q) => q.isMesh); if (!malla) continue
    const c = new T.Color(metal && p.nombre.startsWith('metal') ? metal : p.material.color), geo = pintar(malla.geometry, c, [p.material.rugosidad, p.material.metal, p.material.emision], ++s, p.tipo === 'caja')
    if (p.nombre.startsWith('rueda')) { const q = new T.Group(), w = new T.Mesh(geo, material); w.rotation.copy(o.rotation); w.scale.copy(o.scale); w.castShadow = sombra; q.position.copy(o.position); q.add(w); g.add(q); ruedas.push(q) }
    else { geo.applyMatrix4(malla.matrixWorld); fijo.push(geo) }
  }
  const w = new T.Mesh(mergeGeometries(fijo), material); w.castShadow = w.receiveShadow = sombra; g.add(w); g.userData.ruedas = ruedas; return g
}
