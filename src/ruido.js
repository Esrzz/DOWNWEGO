// Ruido y azar con semilla.
export const lim = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v)
export const mix = (a, b, t) => a + (b - a) * t
export const suave = (a, b, v) => { const t = lim((v - a) / (b - a)); return t * t * (3 - 2 * t) }
export function azar(s) { return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
export function hash3(x, y, z) { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647 ^ 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296 }
/** Ruido de valor, de -1 a 1 */
export function ruido(x, y, z) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); let u = x - X, v = y - Y, w = z - Z
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w)
  const a = mix(mix(hash3(X, Y, Z), hash3(X + 1, Y, Z), u), mix(hash3(X, Y + 1, Z), hash3(X + 1, Y + 1, Z), u), v)
  const b = mix(mix(hash3(X, Y, Z + 1), hash3(X + 1, Y, Z + 1), u), mix(hash3(X, Y + 1, Z + 1), hash3(X + 1, Y + 1, Z + 1), u), v)
  return mix(a, b, w) * 2 - 1
}
