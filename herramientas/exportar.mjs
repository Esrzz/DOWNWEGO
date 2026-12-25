// Pasa public/modelos a .glb, para abrirlos en Blender u otro programa: npm run exportar [-- pala minero]. Quedan en modelos-exportados.
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs'
import * as T from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { expandir } from '../src/nucleo/esqueleto.js'
import { piezasDe, normalesDe } from '../src/modelos.js'
globalThis.FileReader ??= class { readAsArrayBuffer(b) { b.arrayBuffer().then((r) => { this.result = r; this.onloadend() }) } } // Node no lo trae y el exportador lo usa
const DE = new URL('../public/modelos/', import.meta.url), A = new URL('../modelos-exportados/', import.meta.url), cual = process.argv.slice(2); mkdirSync(A, { recursive: true }); let peso = 0, n = 0
for (const a of readdirSync(DE).filter((q) => q.endsWith('.modelo.json')).map((q) => q.slice(0, -12))) {
  if (a.startsWith('rastra') || (cual.length && !cual.some((c) => a.startsWith(c)))) continue
  const j = JSON.parse(readFileSync(new URL(a + '.modelo.json', DE), 'utf8')), L = await piezasDe(j), g = new T.Scene(), esq = L.find((q) => q.parte.params?.esqueleto)?.parte.params.esqueleto; g.name = a; let E = null, bind
  if (esq) { const H = expandir(esq.huesos), B = {}; for (const h of H) { const b = B[h.n] = new T.Bone(), o = h.padre ? H.find((q) => q.n === h.padre).a : [0, 0, 0]; b.name = h.n; b.position.set(h.a[0] - o[0], h.a[1] - o[1], h.a[2] - o[2]); (h.padre ? B[h.padre] : g).add(b) } g.updateMatrixWorld(true); E = new T.Skeleton(H.map((h) => B[h.n])); bind = new T.Matrix4() }
  for (const q of L) {
    let geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(q.P, 3)); geo.setAttribute('normal', new T.BufferAttribute(normalesDe(q.P, q.suave ? 0.78 : 2), 3)); geo.setAttribute('color', new T.BufferAttribute(q.C, 3)); if (E && q.HI) { geo.setAttribute('skinIndex', new T.BufferAttribute(q.HI, 4)); geo.setAttribute('skinWeight', new T.BufferAttribute(q.HW, 4)) } geo = mergeVertices(geo, 1e-5)
    const m = new T.MeshStandardMaterial({ name: q.nombre, vertexColors: true, roughness: q.inf[0], metalness: q.inf[1] }); if (q.inf[2]) { const k = [0, 0, 0]; q.C.forEach((v, i) => { k[i % 3] += v / (q.C.length / 3) }); m.emissive.setRGB(...k); m.emissiveIntensity = q.inf[2] }
    const o = E && q.HI ? new T.SkinnedMesh(geo, m) : new T.Mesh(geo, m); o.name = q.nombre + (q.oculta ? ' (oculta)' : ''); if (q.nombre.startsWith('rueda')) o.position.copy(q.pos); g.add(o); if (o.isSkinnedMesh) o.bind(E, bind) }
  const b = Buffer.from(await new GLTFExporter().parseAsync(g, { binary: true, onlyVisible: false })); writeFileSync(new URL(a + '.glb', A), b); peso += b.length; n++
}
console.log(`${n} modelos, ${(peso / 1048576).toFixed(1)} MB`)
