// Abre los paquetes de modelos que arma herramientas/paquete.mjs al publicar. En desarrollo no hay: `traer` lee el .modelo.json de siempre.
const listos = {}
const LISTAS = { pos: (b, o, l) => new Uint16Array(b, o, l / 2), hi: (b, o, l) => new Uint8Array(b, o, l), hw: (b, o, l) => new Uint8Array(b, o, l), col: (b, o, l) => { const a = new Uint8Array(b, o, l); for (let i = 3; i < l; i++) a[i] += a[i - 3]; return a }, idx: (b, o, l) => { const u = new Uint8Array(b, o, l), n = l / 4, a = new Uint32Array(n); let q = 0; for (let i = 0; i < n; i++) { const z = u[i] | (u[n + i] << 8) | (u[2 * n + i] << 16) | (u[3 * n + i] << 24); a[i] = q = (q + ((z >>> 1) ^ -(z & 1))) | 0 } return a } }
async function abrir(k) {
  const b = await (await globalThis.PAQ.pide(k)).arrayBuffer(), l = new DataView(b).getUint32(0, true), J = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, l)))
  for (const j of Object.values(J)) for (const p of j.partes) { const m = p.tipo === 'malla' && p.params?.malla; if (m) for (const c in LISTAS) if (Array.isArray(m[c])) m[c] = LISTAS[c](b, 4 + l + m[c][0], m[c][1]) } return J
}
/** Un modelo, tal como está en su archivo; las listas de sus mallas pueden venir ya leídas */
export async function traer(n) {
  const de = n.match(/^(?:minero|manos)-(.+)$/)?.[1] || 'modelos'; if (globalThis.PAQ?.u[de]) try { const q = (await (listos[de] ||= abrir(de)))[n]; if (q) return q } catch (e) { console.warn(`Paquete ${de}: ${e.message}`) }
  const r = await fetch(`./modelos/${n}.modelo.json`), t = await r.text(); if (!r.ok || t[0] === '<') throw new Error('no está el archivo'); return JSON.parse(t)
}
/** Lo mismo que `leerMalla` del Taller, pero con las listas ya leídas y sin las normales, que acá se calculan de otra forma */
export function malla(d) {
  const n = d.n * 3, { pos: q, col: c } = d, P = new Float32Array(n), C = new Float32Array(n), M = { P, C, I: d.idx, HI: null, HW: null }; for (let i = 0; i < n; i++) { P[i] = d.min[i % 3] + (q[i] / 65535) * d.tam[i % 3]; C[i] = (c[i] / 255) ** 2 }
  if (d.hi) { M.HI = d.hi; const W = M.HW = Float32Array.from(d.hw, (v) => v / 255); for (let i = 0; i < W.length; i += 4) { const s = W[i] + W[i + 1] + W[i + 2] + W[i + 3] || 1; for (let j = 0; j < 4; j++) W[i + j] /= s } } return M
}
