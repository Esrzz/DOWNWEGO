// Convierte el campo del terreno en malla de caras planas (surface nets), de a trozos de 3,2 m.
import * as T from 'three'
import { H, TR, NX, NY, NZ, CX, CY, CZ, OX, OY, OZ, CARBON, ROCA, esMineral } from './terreno.js'
import { hash3, lim, mix } from './ruido.js'
import { pintaTierra } from './zonas.js'
const L = TR + 1, ids = new Int32Array(L * L * L), LP = [1, L, L * L]
let NXY, N, PASO, ESQ // saltos en la grilla: cambian con la mina
const medir = () => { NXY = NX * NY; N = [NX, NY, NZ]; PASO = [1, NX, NXY]; ESQ = [0, 1, NX, NX + 1, NXY, NXY + 1, NXY + NX, NXY + NX + 1] }
const ARI = new Uint8Array([0, 1, 2, 3, 4, 5, 6, 7, 0, 2, 1, 3, 4, 6, 5, 7, 0, 4, 1, 5, 2, 6, 3, 7])
/** Color, rugosidad, metal y brillo propio de una cara de mineral. h y q: azar de la cara. */
const PINTA = {
  3: (h, q) => (h > 0.7 ? [0.07, 0.24, 0.19, 0.6, 0.1, 0] : h > 0.22 ? [0.5 + q * 0.16, 0.2 + q * 0.07, 0.085, 0.34, 0.62, 0] : [0.11, 0.07, 0.05, 0.85, 0, 0]),
  4: (h, q) => (h > 0.6 ? [0.3 + q * 0.1, 0.095, 0.05, 0.8, 0.08, 0] : h > 0.2 ? [0.19 + q * 0.07, 0.17 + q * 0.06, 0.175 + q * 0.06, 0.3, 0.7, 0] : [0.09, 0.05, 0.045, 0.85, 0, 0]),
  5: (h, q) => (h > 0.42 ? [0.95, 0.56 + q * 0.12, 0.1, 0.25, 0.75, 0.05] : [0.3 + q * 0.1, 0.28 + q * 0.1, 0.25 + q * 0.08, 0.5, 0, 0]),
  6: (h, q) => (h > 0.25 ? [0.3 + q * 0.2, 0.1 + q * 0.08, 0.55 + q * 0.25, 0.12, 0.1, 0.12] : [0.13, 0.1, 0.17, 0.55, 0, 0]),
  8: (h, q) => (h > 0.28 ? [0.06 + q * 0.08, 0.3 + q * 0.22, 0.15 + q * 0.12, 0.26, 0.08, 0.06] : [0.08, 0.12, 0.1, 0.6, 0, 0]),
  9: (h, q) => (h > 0.34 ? [0.5 + q * 0.3, 0.02 + q * 0.03, 0.06 + q * 0.05, 0.1, 0.1, 0.14] : [0.16, 0.08, 0.09, 0.6, 0, 0]),
  10: (h, q) => (h > 0.42 ? [0.55 + q * 0.3, 0.75 + q * 0.2, 0.85 + q * 0.1, 0.05, 0.1, 0.16] : [0.12, 0.14, 0.16, 0.5, 0, 0]),
  22: (h, q) => (h > 0.55 ? [0.42 + q * 0.12, 0.4 + q * 0.12, 0.36 + q * 0.1, 0.4, 0.55, 0] : [0.12 + q * 0.05, 0.1 + q * 0.04, 0.09 + q * 0.04, 0.7, 0.2, 0]),
  23: (h, q) => (h > 0.45 ? [0.62 + q * 0.2, 0.66 + q * 0.2, 0.7 + q * 0.2, 0.18, 0.85, 0.03] : [0.16, 0.16, 0.18, 0.55, 0.1, 0]),
  24: (h, q) => (h > 0.45 ? [0.22 + q * 0.1, 0.3 + q * 0.12, 0.42 + q * 0.16, 0.2, 0.85, 0.02] : [0.08, 0.08, 0.1, 0.5, 0.3, 0]),
  25: (h, q) => (h > 0.32 ? [0.03 + q * 0.05, 0.1 + q * 0.12, 0.6 + q * 0.3, 0.08, 0.1, 0.14] : [0.08, 0.09, 0.15, 0.55, 0, 0]),
  26: (h, q) => (h > 0.34 ? [0.02 + q * 0.04, 0.45 + q * 0.25, 0.14 + q * 0.08, 0.08, 0.1, 0.12] : [0.09, 0.11, 0.07, 0.6, 0, 0]),
  27: (h, q) => (h > 0.38 ? (q > 0.6 ? [0.95, 0.42, 0.08, 0.08, 0.1, 0.24] : q > 0.3 ? [0.9, 0.16, 0.1, 0.08, 0.1, 0.22] : [0.3, 0.75, 0.55, 0.08, 0.1, 0.18]) : [0.2, 0.14, 0.12, 0.5, 0, 0])
}

/** Los dos triángulos de una cara, según para dónde mira y qué diagonal es más corta */
const TA = [0, 1, 2, 0, 2, 3], TB = [0, 1, 3, 1, 2, 3], TC = [0, 2, 1, 0, 3, 2], TD = [0, 3, 1, 1, 3, 2], Q4 = new Int32Array(4)
const MAX = L * L * L, P = new Float64Array(MAX * 3), GRA = new Float64Array(MAX * 3), CARB = new Float64Array(MAX), CUAL = new Uint8Array(MAX), LUZ = new Float32Array(MAX), CEL = new Int32Array(MAX), w = new Float32Array(8), IND = new Uint32Array(MAX * 18), CARA = new Float64Array(MAX * 12), P32 = new Float32Array(MAX * 3), S3 = [0, 0, 0] // borradores: se usan de nuevo en cada trozo
const igual = (a, b, n) => { if (a.length !== n) return false; for (let i = 0; i < n; i++) if (a[i] !== b[i]) return false; return true }
/** antes: lo que devolvió la vez anterior. Si no cambió nada (pasa en uno de cada tres: solo cambió tierra que no se ve), devuelve lo mismo; si cambiaron solo los colores, conserva `vertices` e `indices`. */
export function mallar(t, c, antes) {
  const v = t.v, m = t.m, o = [(c % CX) * TR, (((c / CX) | 0) % CY) * TR, ((c / (CX * CY)) | 0) * TR]; let nv = 0, ni = 0, nc = 0
  ids.fill(-1)
  for (let k = -1; k < TR; k++) { const K = o[2] + k; if (K < 0 || K > NZ - 2) continue
    for (let j = -1; j < TR; j++) { const J = o[1] + j; if (J < 0 || J > NY - 2) continue; let lleno = -1 // qué esquinas son sólidas, un bit cada una: al avanzar, las de la derecha pasan a la izquierda
      for (let i = -1; i < TR; i++) { const I = o[0] + i; if (I < 0 || I > NX - 2) continue
        const n = I + NX * J + NXY * K; if (lleno < 0) lleno = (v[n] < 0 ? 2 : 0) | (v[n + NX] < 0 ? 8 : 0) | (v[n + NXY] < 0 ? 32 : 0) | (v[n + NXY + NX] < 0 ? 128 : 0)
        lleno = ((lleno >> 1) & 85) | (v[n + 1] < 0 ? 2 : 0) | (v[n + NX + 1] < 0 ? 8 : 0) | (v[n + NXY + 1] < 0 ? 32 : 0) | (v[n + NXY + NX + 1] < 0 ? 128 : 0); if (!lleno || lleno === 255) continue
        let s = 0, cb = 0, id = 0; for (let e = 0; e < 8; e++) { w[e] = v[n + ESQ[e]]; if (w[e] < 0) { s++; const q = m[n + ESQ[e]]; if (esMineral(q)) { cb++; id = q } } }
        let x = 0, y = 0, z = 0, q = 0
        for (let e = 0; e < 24; e += 2) { const a = ARI[e], b = ARI[e + 1], A = w[a], B = w[b]; if (A < 0 === B < 0) continue; const f = A / (A - B), g = 1 - f; x += (a & 1) * g + (b & 1) * f; y += ((a >> 1) & 1) * g + ((b >> 1) & 1) * f; z += (a >> 2) * g + (b >> 2) * f; q++ }
        let gx = w[1] + w[3] + w[5] + w[7] - w[0] - w[2] - w[4] - w[6], gy = w[2] + w[3] + w[6] + w[7] - w[0] - w[1] - w[4] - w[5], gz = w[4] + w[5] + w[6] + w[7] - w[0] - w[1] - w[2] - w[3]; const gl = Math.sqrt(gx * gx + gy * gy + gz * gz) || 1; gx /= gl; gy /= gl; gz /= gl
        const c0 = i + 1 + L * (j + 1) + L * L * (k + 1), h = nv * 3; ids[c0] = nv; CEL[nv] = c0; CARB[nv] = cb / s; CUAL[nv] = id; x = P[h] = OX + (I + x / q) * H; y = P[h + 1] = OY + (J + y / q) * H; z = P[h + 2] = OZ + (K + z / q) * H
        // Sombra de rincón: cuánto aire hay delante de cada vértice
        const a = t.valor(x + gx * 0.22, y + gy * 0.22, z + gz * 0.22) / 0.22, b = t.valor(x + gx * 0.5, y + gy * 0.5, z + gz * 0.5) / 0.4; LUZ[nv++] = mix(0.34, 1, lim(a * 0.45 + b * 0.55))
      } } }
  if (!nv) return null
  const s = S3; for (let r = 0; r < nv; r++) { // cada cara sale de su vértice C
    const c0 = CEL[r], i = c0 % L - 1, j = ((c0 / L) | 0) % L - 1, k = ((c0 / (L * L)) | 0) - 1; if (i < 0 || j < 0 || k < 0) continue; s[0] = o[0] + i; s[1] = o[1] + j; s[2] = o[2] + k; const n = s[0] + NX * s[1] + NXY * s[2], a = v[n]
    for (let e = 0; e < 3; e++) {
      const u = (e + 1) % 3, q = (e + 2) % 3
      if (s[e] > N[e] - 2 || s[u] < 1 || s[q] < 1 || s[u] > N[u] - 2 || s[q] > N[q] - 2) continue
      const b = v[n + PASO[e]]; if (a < 0 === b < 0) continue
      const A = ids[c0 - LP[u] - LP[q]], B = ids[c0 - LP[q]], C = r, D = ids[c0 - LP[u]]; if (A < 0 || B < 0 || D < 0) continue
      const mat = m[a < 0 ? n : n + PASO[e]], x1 = P[A * 3] - P[C * 3], y1 = P[A * 3 + 1] - P[C * 3 + 1], z1 = P[A * 3 + 2] - P[C * 3 + 2], x2 = P[B * 3] - P[D * 3], y2 = P[B * 3 + 1] - P[D * 3 + 1], z2 = P[B * 3 + 2] - P[D * 3 + 2], corta = x1 * x1 + y1 * y1 + z1 * z1 < x2 * x2 + y2 * y2 + z2 * z2
      const T0 = a < 0 ? (corta ? TA : TB) : corta ? TC : TD; Q4[0] = A; Q4[1] = B; Q4[2] = C; Q4[3] = D; for (let g = 0; g < 6; g++) IND[ni++] = Q4[T0[g]]
      const h = hash3(s[0] * 3 + e, s[1], s[2]); CARA[nc++] = mat; CARA[nc++] = h; CARA[nc++] = mat; CARA[nc++] = (h * 7.31) % 1
    }
  }
  if (!ni) return null
  for (let i = nv * 3; i--;) P32[i] = P[i]; const quieto = antes && igual(antes.vertices, P32, nv * 3) && igual(antes.indices, IND, ni); if (quieto && igual(antes.luz, LUZ, nv) && igual(antes.carb, CARB, nv) && igual(antes.cual, CUAL, nv) && igual(antes.cara, CARA, nc)) return antes
  const ind = IND, nt = ni, pos = new Float32Array(nt * 3), nor = new Float32Array(nt * 3), col = new Float32Array(nt * 3), inf = new Float32Array(nt * 3)
  for (let f = 0; f < nt; f += 3) {
    const a = ind[f] * 3, b = ind[f + 1] * 3, d = ind[f + 2] * 3, ax = P[a], ay = P[a + 1], az = P[a + 2], ux = P[b] - ax, uy = P[b + 1] - ay, uz = P[b + 2] - az, wx = P[d] - ax, wy = P[d + 1] - ay, wz = P[d + 2] - az
    let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l
    let mat = CARA[(f / 3) * 2]; if (mat !== ROCA) mat = CARB[ind[f]] + CARB[ind[f + 1]] + CARB[ind[f + 2]] > 1.5 ? CUAL[ind[f]] || CUAL[ind[f + 1]] || CUAL[ind[f + 2]] : 0
    const h = CARA[(f / 3) * 2 + 1]; let r, g, z, rug = 0.95, met = 0, bri = 0
    if (mat === CARBON) { const k = h > 0.8 ? 0.075 : 0.022 + h * 0.022; r = k; g = k * 1.02; z = k * 1.16; rug = 0.2 + h * 0.35; met = 0.12 }
    else if (mat > ROCA) [r, g, z, rug, met, bri] = PINTA[mat](h, (h * 13.7) % 1)
    else if (mat === ROCA) { const k = 0.07 + h * 0.03; r = k; g = k * 1.02; z = k * 1.1; rug = 0.8 }
    else [r, g, z, rug, met, bri] = pintaTierra(ax, ay, az, h)
    for (let e = 0; e < 3; e++) { const i = (f + e) * 3, q = ind[f + e], y = LUZ[q]; pos[i] = P[q * 3]; pos[i + 1] = P[q * 3 + 1]; pos[i + 2] = P[q * 3 + 2]; nor[i] = nx; nor[i + 1] = ny; nor[i + 2] = nz; col[i] = r * y; col[i + 1] = g * y; col[i + 2] = z * y; inf[i] = rug; inf[i + 1] = met; inf[i + 2] = bri }
  }
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('normal', new T.BufferAttribute(nor, 3)); geo.setAttribute('color', new T.BufferAttribute(col, 3)); geo.setAttribute('info', new T.BufferAttribute(inf, 3)); geo.computeBoundingSphere()
  return { geo, vertices: quieto ? antes.vertices : P32.slice(0, nv * 3), indices: quieto ? antes.indices : IND.slice(0, ni), luz: LUZ.slice(0, nv), carb: CARB.slice(0, nv), cual: CUAL.slice(0, nv), cara: CARA.slice(0, nc) }
}

export class MallaTerreno {
  constructor(terreno, fisica, material) { medir(); this.t = terreno; this.f = fisica; this.mat = material; this.grupo = new T.Group(); this.trozos = new Map(); this.pend = new Set(); this.hecho = new Map(); this.luego = []; this.pasos = 0 }
  /** Arma un trozo sin mostrarlo: el choque nuevo queda apagado. undefined: no cambió nada */
  preparar(c) {
    const viejo = this.trozos.get(c), r = mallar(this.t, c, viejo?.r); if (r === (viejo?.r || null)) return
    return { r, col: !r ? null : r.vertices === viejo?.r.vertices ? viejo.col : this.f.malla(r.vertices, r.indices, false) }
  }
  /** Pone un trozo preparado: el dibujo y el choque cambian a la vez */
  poner(c, q) {
    const viejo = this.trozos.get(c), { r, col } = q; if (viejo) { if (viejo.col !== col) this.f.mundo.removeCollider(viejo.col, true); viejo.malla.geometry.dispose(); if (!r) { this.grupo.remove(viejo.malla); this.trozos.delete(c); return } }
    if (!r) return; if (viejo?.col !== col) col.setEnabled(true)
    let malla = viejo?.malla; if (malla) malla.geometry = r.geo; else { malla = new T.Mesh(r.geo, this.mat); malla.castShadow = malla.receiveShadow = true; malla.matrixAutoUpdate = false; this.grupo.add(malla) }
    this.trozos.set(c, { malla, r, col })
  }
  rehacer(c) { const q = this.preparar(c); if (q) this.poner(c, q) }
  /** Rehace ya lo que cambió. Si toca algo que se venía preparando, eso también se termina ahora. */
  actualizar() { const S = this.t.sucios; if (!S.size) return false; for (const c of S) if (this.pend.has(c) || this.hecho.has(c)) { this.empezar(); this.terminar(); return true } for (const c of S) this.rehacer(c); S.clear(); return true }
  /** Lo que cambió se prepara de a poco (`avanzar`) y aparece todo junto: hasta entonces siguen el dibujo y el choque de antes, así nunca difieren ni queda una grieta. luego: qué hacer cuando ya está. */
  empezar(luego) { for (const c of this.t.sucios) { this.tirar(c); this.pend.add(c) } this.t.sucios.clear(); if (luego) this.luego.push(luego) }
  tirar(c) { const q = this.hecho.get(c); if (!q) return; this.hecho.delete(c); if (q.r) { q.r.geo.dispose(); if (q.col !== this.trozos.get(c)?.col) this.f.mundo.removeCollider(q.col, false) } }
  get ocupada() { return this.pend.size + this.hecho.size + this.luego.length > 0 }
  /** Un paso: prepara trozos durante 1,5 ms (al menos uno) y, si no falta ninguno, los pone */
  avanzar() { if (!this.ocupada) return; const t = performance.now(); if (++this.pasos > 40) return this.terminar(); for (const c of this.pend) { this.uno(c); if (performance.now() - t > 1.5) break } if (!this.pend.size) this.terminar() }
  uno(c) { this.pend.delete(c); const q = this.preparar(c); if (q) this.hecho.set(c, q) }
  terminar() { for (const c of this.pend) this.uno(c); for (const [c, q] of this.hecho) this.poner(c, q); this.hecho.clear(); this.pasos = 0; const L = this.luego; this.luego = []; for (const f of L) f() }
}
