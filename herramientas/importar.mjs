// Trae un .glb retocado al juego: node herramientas/importar.mjs mi-pala.glb pala-2. Pisa public/modelos/pala-2.modelo.json.
// Cada objeto es una parte. Los colores salen de los puntos o del color del material: las texturas no se leen.
import { readFileSync, writeFileSync } from 'node:fs'
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { guardarMalla } from '../src/nucleo/malla.js'
import { expandir } from '../src/nucleo/esqueleto.js'
import { soldar } from './taller/forja.mjs'
const [de, a] = process.argv.slice(2); if (!de || !a) { console.log('Uso: node herramientas/importar.mjs archivo.glb nombre-del-modelo'); process.exit(1) }
const ruta = new URL(`../public/modelos/${a}.modelo.json`, import.meta.url), viejo = JSON.parse(readFileSync(ruta, 'utf8')), b = readFileSync(de), { scene } = await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), ''), partes = []
const esq = viejo.partes.find((p) => p.params?.esqueleto)?.params.esqueleto, H = esq && expandir(esq.huesos).map((h) => h.n), v = new T.Vector3(); scene.updateMatrixWorld(true); let triangulos = 0
scene.traverse((o) => {
  if (!o.isMesh) return; let q = o.geometry; if (q.index) q = q.toNonIndexed(); const n = q.attributes.position.count, P = [], C = [], HI = [], HW = [], m = o.material, c = q.attributes.color, nom = m.name && !o.userData.name && /^mesh|_\d+$/i.test(o.name) ? m.name : o.userData.name || o.name, hu = H && o.isSkinnedMesh && o.skeleton.bones.map((h) => H.indexOf(h.userData.name || h.name)), con = hu && hu.every((i) => i >= 0), rueda = nom.startsWith('rueda'), E = new T.Vector3().setFromMatrixPosition(o.matrixWorld), alReves = o.matrixWorld.determinant() < 0
  for (let k = 0; k < n; k++) { const i = alReves ? k - (k % 3) + [0, 2, 1][k % 3] : k; v.fromBufferAttribute(q.attributes.position, i); if (!o.isSkinnedMesh) v.applyMatrix4(o.matrixWorld); if (rueda) v.sub(E); P.push(...v.toArray()); C.push(...['x', 'y', 'z'].map((_, e) => m.color.toArray()[e] * (c ? c.getComponent(i, e) : 1))); if (con) for (let e = 0; e < 4; e++) { HI.push(hu[q.attributes.skinIndex.getComponent(i, e)]); HW.push(q.attributes.skinWeight.getComponent(i, e)) } }
  triangulos += n / 3; const e = m.emissive, luz = e && e.r + e.g + e.b > 0 ? m.emissiveIntensity : 0, oculta = nom.endsWith(' (oculta)')
  partes.push({ id: 'p' + (partes.length + 1), nombre: nom.replace(' (oculta)', ''), tipo: 'malla', params: { malla: guardarMalla(soldar(P, C, con ? [HI, HW] : null)), sombreado: 'suave', ...(con ? { esqueleto: esq } : {}) }, pos: rueda ? E.toArray() : [0, 0, 0], rot: [0, 0, 0], esc: [1, 1, 1], material: { color: '#ffffff', rugosidad: m.roughness ?? 0.7, metal: m.metalness ?? 0, emision: luz }, ...(oculta ? { oculta } : {}) })
})
if (!partes.length) { console.log('Ese .glb no tiene mallas'); process.exit(1) }
const faltan = [...new Set(viejo.partes.map((p) => p.nombre))].filter((n) => !partes.some((p) => p.nombre === n)); writeFileSync(ruta, JSON.stringify({ ...viejo, notas: 'Traído de un .glb.', partes }).replace(/\{"id":/g, '\n{"id":')); console.log(`${a}: ${partes.length} partes, ${triangulos} triángulos`); if (faltan.length) console.log('Partes de antes que no vinieron:', faltan.join(', '))
