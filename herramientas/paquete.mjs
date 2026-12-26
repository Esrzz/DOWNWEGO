// Al publicar (`vite build`), junta en pocos archivos livianos lo que se baja al abrir el juego. Los .modelo.json siguen siendo lo que se edita y no se tocan: en desarrollo se leen directo.
//   modelos-….bin     todos los modelos menos los personajes       <id>-….bin   un personaje: su cuerpo y sus manos
//   rapier-….bin      la física, que si no viaja como texto adentro del .js (4,1 MB que hay que leer antes de empezar)
// Van comprimidos con gzip y los abre src/paquete.js. Las direcciones quedan en index.html, que los pide mientras todavía se baja el .js.
import fs from 'node:fs'
import path from 'node:path'
import { gzipSync } from 'node:zlib'
/** Lo que en el .json va en base64: [tipo, cuántos números por punto] */
const LISTAS = { pos: [Uint16Array, 3], idx: [Uint32Array, 1], hi: [Uint8Array, 4], hw: [Uint8Array, 4], col: [Uint8Array, 3] }
const diferencias = (a, n) => { const q = a.slice(); for (let i = n; i < a.length; i++) q[i] = a[i] - a[i - n]; return q }
/** Los índices casi siempre son el anterior más o menos algo chico: guardados así, y con los bytes de cada clase juntos, ocupan la quinta parte */
const indices = (a) => { const q = diferencias(a, 1), n = q.length, r = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { const d = q[i] | 0, z = (d << 1) ^ (d >> 31); for (let b = 0; b < 4; b++) r[b * n + i] = z >>> (b * 8) } return r }
/** archivos: { nombre: json }. Queda: largo de la cabecera (4 bytes), cabecera en JSON con [desde, largo] en lugar de cada lista, y las listas. */
export function empaquetar(archivos) {
  const B = [], datos = Object.fromEntries(Object.entries(archivos).map(([n, j]) => [n, structuredClone(j)])); let o = 0
  for (const [k, [Tipo, n]] of Object.entries(LISTAS)) for (const j of Object.values(datos)) for (const p of j.partes) {
    const m = p.tipo === 'malla' && p.params?.malla; if (!m || typeof m[k] !== 'string') continue; const b = Buffer.from(m[k], 'base64'), a = new Tipo(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), q = k === 'idx' ? indices(a) : k === 'col' ? diferencias(a, n) : a
    m[k] = [o, q.byteLength]; B.push(Buffer.from(q.buffer, q.byteOffset, q.byteLength)); o += q.byteLength; if (o % 4) { B.push(Buffer.alloc(4 - (o % 4))); o += 4 - (o % 4) }
  }
  let c = Buffer.from(JSON.stringify(datos)); if (c.length % 4) c = Buffer.concat([c, Buffer.alloc(4 - (c.length % 4), 32)]); const l = Buffer.alloc(4); l.writeUInt32LE(c.length); return gzipSync(Buffer.concat([l, c, ...B]), { level: 9 })
}
/** Lo que corre en index.html antes que nada: pide los paquetes. Si algo falla, el juego usa los archivos sueltos. */
const pedir = (u, w) => `window.PAQ={u:${JSON.stringify(u)},p:{},pide(k){return this.p[k]||=fetch(this.u[k]).then(r=>{if(!r.ok)throw Error(r.status);return new Response(r.body.pipeThrough(new DecompressionStream('gzip')),{headers:{'content-type':'application/wasm'}})})},fisica(){return this.pide('rapier').catch(()=>fetch(${JSON.stringify(w)}))}};{const a=(k)=>PAQ.u[k]&&PAQ.pide(k).catch(()=>{});a('rapier');a('modelos');let d;try{d=JSON.parse(localStorage.getItem('downwego.aspecto'))}catch{}a(typeof d==='string'&&PAQ.u[d]?d:'elvira')}`
export default function paquete() {
  let R, fisica = null, refs = {}
  return {
    name: 'paquete', apply: 'build', enforce: 'post', configResolved(c) { R = c.root }, buildStart() { fisica = null; refs = {} },
    transform(code, id) {
      if (!/rapier3d-compat[\\/]dist[\\/]rapier\.mjs/.test(id)) return; const m = code.match(/\w+\.toByteArray\("(AGFzb[^"]*)"\)\.buffer/); if (!m) { this.warn('Rapier cambió: la física queda adentro del .js'); return }
      fisica = Buffer.from(m[1], 'base64'); return { code: code.replace(m[0], () => 'globalThis.PAQ.fisica()'), map: null }
    },
    generateBundle(_, salida) {
      const D = path.join(R, 'public/modelos'), F = fs.readdirSync(D).filter((f) => f.endsWith('.modelo.json')), G = { modelos: {} }; for (const f of F) { const n = f.replace('.modelo.json', ''), q = n.match(/^(?:minero|manos)-(.+)$/); try { (G[q ? q[1] : 'modelos'] ||= {})[n] = JSON.parse(fs.readFileSync(path.join(D, f), 'utf8')) } catch (e) { this.warn(`${f}: ${e.message}`) } }
      for (const k in G) refs[k] = this.emitFile({ type: 'asset', name: k + '.bin', source: empaquetar(G[k]) }); if (fisica) { refs.rapier = this.emitFile({ type: 'asset', name: 'rapier.bin', source: gzipSync(fisica, { level: 9 }) }); refs.suelta = this.emitFile({ type: 'asset', name: 'rapier.wasm', source: fisica }) }
      for (const k in refs) refs[k] = './' + this.getFileName(refs[k])
      const h = salida['index.html'], { suelta, ...u } = refs; if (!h) return this.error('no está index.html'); h.source = String(h.source).replace(/<meta charset[^>]*>/, (m) => `${m}\n<script>${pedir(u, suelta)}</script>`)
    }
  }
}
