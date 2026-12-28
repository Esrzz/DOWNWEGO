// Las manos, talladas con sus huesos, tendones, pliegues, uñas y costuras. Es la derecha: el antebrazo sale hacia +z, el pulgar va hacia +y y el dorso mira a +x.
// Un mango vertical (+y) pasa por el origen. En primera persona cada dedo tiene sus huesos (ver src/mano.js); en el cuerpo entero va abierta o cerrada.
import * as T from 'three'
import { el, cap, un } from '../../src/nucleo/campo.js'
import { ruido, mix, lim, suave } from '../../src/ruido.js'
import { NUDILLO, LARGO, RADIO, GRUESO, PULGAR, L_PULGAR, R_PULGAR, MUNECA, BASE } from '../../src/nucleo/dedos.js'
import { tallar, cortes } from './tallado.mjs'
import { CUERO, PIEL, METAL } from './costura.mjs'
const V = (x, y, z) => new T.Vector3(x, y, z), aLista = (c) => (Array.isArray(c) ? c : new T.Color(c).toArray()), tono = (c, k) => aLista(c).map((v) => v * k), mezcla = (a, b, t) => { const p = aLista(a), q = aLista(b); return p.map((v, i) => v + (q[i] - v) * t) }, G = Math.PI / 180, gauss = (d, a) => Math.exp(-((d / a) ** 2))
/** Vuelta suave por una lista de puntos en y, z */
const curvo = (P) => { const L = [], q = (i) => P[Math.max(0, Math.min(P.length - 1, i))]; for (let i = 0; i + 1 < P.length; i++) for (let k = 0; k < 6; k++) { const t = k / 6, [a, b, c, d] = [q(i - 1), q(i), q(i + 1), q(i + 2)]; L.push([0, 1].map((e) => 0.5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t * t * t))) } L.push(P.at(-1)); return L }
/** Manchas redondeadas, de 0 a 1: dos capas de ruido giradas, para que no se note su cuadrícula */
const nube = (x, y, z, f) => 0.5 + 0.3 * ruido((x * 0.8 + y * 0.6) * f, (y * 0.8 - x * 0.6) * f * 0.94 + 5, z * f + (x + y) * f * 0.31) + 0.2 * ruido((x * 0.6 - z * 0.8) * f * 2.1 + 9, (y + x * 0.4) * f * 2.1, (z * 0.6 + x * 0.8) * f * 2.1)
/** Cuánto se dobla cada falange, contado desde la mano estirada (grados), y para dónde va cada tramo del pulgar. tuerce: cuánto gira la uña del pulgar hacia el costado. */
const POSES = {
  base: BASE,
  suelta: { d: [[24, 60, 84], [29, 71, 98], [35, 80, 110], [41, 88, 120]], abre: [0.04, 0.012, -0.015, -0.05], p: [[-0.42, 0.44, -0.79], [-0.36, 0.14, -0.92], [-0.42, 0, -0.91]], tuerce: 0.45 },
  puño: { d: [[50, 124, 176], [53, 127, 180], [56, 130, 184], [60, 134, 188]], abre: [0.02, 0.005, -0.01, -0.03], p: [[-0.6, 0.5, -0.62], [-0.82, 0.1, -0.57], [-0.42, -0.2, -0.88]], tuerce: 0.9 },
  ok: { d: [[42, 100, 134], [18, 34, 44], [8, 18, 26], [0, 6, 14]], abre: [0.03, 0.0, -0.09, -0.24], p: [[-0.56, 0.42, -0.72], [-0.52, 0.16, -0.84], [-0.4, 0.05, -0.91]], tuerce: 0.75 },
  senala: { d: [[-2, 3, 8], [64, 148, 206], [68, 152, 210], [72, 156, 212]], abre: [0.03, 0, -0.01, -0.03], p: [[-0.6, 0.42, -0.68], [-0.8, -0.1, -0.6], [-0.45, -0.5, -0.74]], tuerce: 0.9 },
  saluda: { d: [[-4, 1, 6], [-2, 4, 9], [0, 6, 12], [2, 10, 17]], abre: [0.17, 0.045, -0.085, -0.25], p: [[-0.26, 0.76, -0.6], [-0.16, 0.62, -0.77], [-0.12, 0.5, -0.86]], tuerce: 0.15 }
}
/** Tramos de cada dedo: a, b, radios, dedo, falange, y sus ejes: u a lo largo, l de costado, o hacia el dorso */
export function tramos(pose) {
  const S = POSES[pose], L = []; for (let i = 0; i < 5; i++) {
    let a = V(...(i < 4 ? NUDILLO[i] : PULGAR)); for (let k = 0; k < 3; k++) {
      const u = i < 4 ? V(-Math.sin(S.d[i][k] * G), S.abre[i], -Math.cos(S.d[i][k] * G)).normalize() : V(...S.p[k]).normalize(), largo = (i < 4 ? LARGO[i] : L_PULGAR)[k], b = a.clone().addScaledVector(u, largo), o = i < 4 ? u.clone().cross(V(0, 1, 0)).normalize() : V(-0.45, 0.9, 0).addScaledVector(u, -V(-0.45, 0.9, 0).dot(u)).normalize().applyAxisAngle(u, (S.tuerce || 0) * [0.5, 0.8, 1][k]), l = o.clone().cross(u), R = i < 4 ? RADIO.map((r) => r * GRUESO[i]) : R_PULGAR
      L.push({ a, b, r0: R[k], r1: R[k + 1], u, l, o, i, k, largo }); a = b } }
  for (const h of L) if (h.k) { const g = L[h.i * 3 + h.k - 1]; h.m = g.n = g.u.clone().add(h.u).normalize() } // plano que parte cada articulación al medio
  return L
}
/** Un tramo: más ancho en las articulaciones, fino al medio, chato arriba y con la yema llena abajo */
function falange(x, y, z, h) {
  const { a, u, l, o, largo } = h, X = x - a.x, Y = y - a.y, Z = z - a.z, s = X * u.x + Y * u.y + Z * u.z, t = s < 0 ? 0 : s > largo ? 1 : s / largo, e = s - t * largo, c = X * l.x + Y * l.y + Z * l.z, d = X * o.x + Y * o.y + Z * o.z, pi = Math.sin(Math.PI * t), yema = h.k === 2 ? 0.2 * suave(0.05, 0.5, t) : 0.17 * pi, r = mix(h.r0, h.r1, t) * (1 - (h.k === 2 ? 0.02 : 0.075) * pi)
  return Math.hypot(e, c, d > 0 ? d * 1.09 : d / (1 + yema)) - r
}
const enPoli = (y, z, P) => { let m = 9; for (let i = 0; i + 1 < P.length; i++) { const [a, b] = P[i], [c, d] = P[i + 1], u = c - a, v = d - b, t = lim(((y - a) * u + (z - b) * v) / (u * u + v * v)); m = Math.min(m, Math.hypot(y - a - u * t, z - b - v * t)) } return m }
/** Líneas de la palma y venas del dorso, en y, z */
const PALMA = [[[0.036, 0.0075], [0.025, 0.009], [0.0135, 0.022], [0.008, 0.045], [0.0095, 0.063]], [[0.034, 0.0045], [0.018, 0.007], [-0.004, 0.0185], [-0.026, 0.029]], [[0.018, -0.0125], [0.004, -0.0065], [-0.016, 0.0005], [-0.037, 0.0055]]].map(curvo), VENAS = [[[0.022, 0.0], [0.013, 0.02], [0.0145, 0.045], [0.006, 0.07], [0.008, 0.1], [0.004, 0.135]], [[0.001, -0.004], [0.004, 0.018], [0.0145, 0.045]], [[-0.0205, -0.002], [-0.013, 0.02], [-0.0145, 0.042], [-0.004, 0.066], [0.006, 0.07]]].map(curvo)
export { MUNECA }
const talladas = new Map(), FIN = 0.158
function tallaMano(pose, guantes, dedo, viva) {
  const clave = pose + guantes + dedo + viva; if (talladas.has(clave)) return talladas.get(clave)
  const H = tramos(pose), gr = guantes === 'nada' ? 0 : guantes === 'gruesos' ? 0.0026 : 0.0016, corta = guantes === 'mitones', grueso = guantes === 'gruesos'
  const cerca = (x, y, z) => { let m = 9, q = null; for (const h of H) { const d = falange(x, y, z, h); if (d < m) { m = d; q = h } } return [q, m] }, eje = (x, y, z, h) => (x - h.a.x) * h.u.x + (y - h.a.y) * h.u.y + (z - h.a.z) * h.u.z
  /** Cuánto cubre el guante: 1 tapado, 0 dedo al aire */
  const tapa = (x, y, z) => { if (!gr) return 0; if (!corta) return 1; const [h] = cerca(x, y, z), k = h.i === 4 ? 1 : 0; return h.k < k ? 1 : h.k > k ? 0 : suave(0.6, 0.56, eje(x, y, z, h) / h.largo) }
  const palma = (x, y, z) => {
    let p = un(cap(x, y, z, 0.0256, 0.0095, 0.066, 0.0168, 0.0258, 0.0092, 0.098, 0.0158), cap(x, y, z, 0.0256, -0.0095, 0.066, 0.0166, 0.0258, -0.0092, 0.098, 0.0158), 0.01)
    p = un(p, cap(x, y, z, 0.0256, 0.0088, 0.09, 0.0157, 0.0258, 0.0108, 0.175, 0.0188), 0.012); p = un(p, cap(x, y, z, 0.0258, -0.0088, 0.09, 0.0157, 0.0258, -0.0108, 0.175, 0.0188), 0.012)
    p = un(p, el(x, y, z, 0.0362, -0.0125, 0.103, 0.0062, 0.0072, 0.0092), 0.012) // el hueso de la muñeca
    for (let i = 0; i < 4; i++) { const [a, b, c] = NUDILLO[i]; p = un(p, cap(x, y, z, a - 0.0008, b, c + 0.001, 0.0109, 0.0262, b * 0.44, 0.07, 0.0128), 0.008); p = un(p, el(x, y, z, a - 0.0065, b, c + 0.005, 0.0085, 0.0098, 0.0115), 0.009) } // metacarpos y almohadillas
    p = un(p, cap(x, y, z, 0.0185, 0.0155, 0.069, 0.0148, 0.0098, 0.03, 0.045, 0.0148), 0.012); p = un(p, cap(x, y, z, 0.0198, -0.0185, 0.068, 0.0142, 0.0188, -0.0292, 0.02, 0.0124), 0.011) // base del pulgar y canto
    return un(p, cap(x, y, z, 0.0165, 0.0305, 0.036, 0.0102, 0.0245, 0.024, 0.009, 0.0092), 0.018) // la tela de piel entre pulgar e índice
  }
  /** Lo hundido (+) o levantado (-) sobre la forma: pliegues, tendones, venas, costuras */
  const relieve = (x, y, z) => {
    let d = 0; const [h] = cerca(x, y, z), s = eje(x, y, z, h), X = x - h.a.x, Y = y - h.a.y, Z = z - h.a.z, o = X * h.o.x + Y * h.o.y + Z * h.o.z, c = X * h.l.x + Y * h.l.y + Z * h.l.z, g = tapa(x, y, z), r = h.r0, arriba = suave(0.25 * r, 0.8 * r, o), abajo = suave(-0.2 * r, -0.75 * r, o)
    // En cada articulación se mide desde el plano que la parte al medio: así los pliegues de los dos tramos coinciden
    const art = (s, k) => { if (Math.abs(s) > 0.012) return 0; const curva = 0.0011 * (c / r) ** 2; return g > 0.5 ? (gauss(s, 0.0017) * 0.0005 + (gauss(s - 0.0052, 0.0016) + gauss(s + 0.0052, 0.0016)) * 0.0003) * (0.25 + 0.75 * arriba + abajo) * (0.6 + 0.8 * nube(x, y, z, 110)) : arriba * (gauss(s - curva, 0.0016) + 0.6 * gauss(s - 0.0038 + curva, 0.0016) + 0.6 * gauss(s + 0.0038 - curva, 0.0016)) * 0.00016 * k + abajo * gauss(s, 0.0019) * 0.00028 }, plano = (P, n) => (x - P.x) * n.x + (y - P.y) * n.y + (z - P.z) * n.z
    if (h.k) d += art(plano(h.a, h.m), h.k === 1 ? 1 : 0.7); if (h.k < 2) d += art(plano(h.b, h.n), h.k === 0 ? 1 : 0.7)
    if (h.k === 0 && h.i < 4) d += abajo * gauss(s - 0.02, 0.002) * 0.00022 * (1 - g)
    if (h.i < 4) { const [a, b, q] = NUDILLO[h.i], enDorso = suave(0.031, 0.037, x) * suave(-0.016, 0.004, z); d -= (g > 0.5 ? 0.45 : 1) * 0.0016 * Math.exp(-(((y - b) / 0.0066) ** 2) - ((z - q - 0.001) / 0.009) ** 2) * suave(a, a + 0.007, x) // nudillo
      if (enDorso) for (let i = 0; i < 4; i++) { const n = NUDILLO[i], t = lim((z - n[2]) / (0.07 - n[2])); d -= (g > 0.5 ? 0.5 : 1) * 0.0004 * suave(-0.1, 0.25, t) * gauss(y - mix(n[1], n[1] * 0.34, t), 0.0038) * enDorso * suave(0.086, 0.05, z) } }
    if (g < 0.5) { if (x > 0.03 && z > -0.012) for (const q of VENAS) d -= 0.0002 * gauss(enPoli(y, z, q), 0.003) * suave(0.032, 0.038, x) * suave(0.135, 0.1, z) * suave(0, 0.026, z) }
    if (x < 0.022 && z > -0.018 && z < 0.075) for (const q of PALMA) d += (g > 0.5 ? 0.0005 : 0.0003) * gauss(enPoli(y, z, q), 0.0019) * suave(0.022, 0.016, x)
    if (g > 0.5) { // paños del guante: costuras a los lados de cada dedo y refuerzo en los nudillos
      d += 0.0004 * gauss((Math.abs(Math.atan2(c, o)) - 1.15) * r, 0.0011) * suave(0.012, 0.018, s)
      if (h.i < 4 && x > 0.034) { const u = Math.max(Math.abs(y - 0.0006) - 0.036, Math.abs(z + 0.004 + (y - 0.01) * (y - 0.01) * -9) - 0.0145); d -= (grueso ? 0.0013 : 0.0008) * suave(0.0016, -0.0016, u); d += 0.0004 * gauss(u + 0.003, 0.0011) }
      d += 0.0011 * (nube(x, y, z, 70) - 0.5) + 0.0006 * suave(0.5, 0.75, nube(x + 0.3, y * 0.7, z * 1.4, 95)) }
    return d
  }
  const f = (x, y, z) => {
    let d = palma(x, y, z); for (let i = 0; i < 5; i++) { let e = 9; for (let k = 0; k < 3; k++) { const q = falange(x, y, z, H[i * 3 + k]); e = k ? un(e, q, 0.0024) : q } const a = H[i * 3].a; d = un(d, e, i === 4 ? 0.013 : mix(0.0085, 0.0009, suave(0.014, 0.028, Math.hypot(x - a.x, y - a.y, z - a.z)))) }
    d -= dedo; if (d > 0.008 || d < -0.006) return d; return d - gr * tapa(x, y, z) + relieve(x, y, z)
  }
  const c = viva ? 0.0015 : 0.0032, M = [9, 9, 9], N = [-9, -9, -9]; for (const h of H) for (const p of [h.a, h.b]) p.toArray().forEach((v, e) => { M[e] = Math.min(M[e], v - 0.021); N[e] = Math.max(N[e], v + 0.021) }); const m = tallar(f, cortes(Math.min(M[0], -0.008), [Math.max(N[0], 0.056), c]), cortes(Math.min(M[1], -0.052), [Math.max(N[1], 0.056), c]), viva ? cortes(M[2], [0.03, c], [0.085, 0.0022], [FIN, 0.0036]) : cortes(M[2], [0.03, c], [0.16, 0.0075]))
  Object.assign(m, { H, relieve, tapa, cerca, eje, f, palma, gr }); talladas.set(clave, m); return m
}
/** A qué hueso sigue cada punto de la mano con dedos que se mueven. Cada uno arranca en el suyo, cortado por el plano que parte la articulación al medio, y después se reparte entre vecinos por la piel: el dorso y la tela entre dedos se estiran parejos, y nunca pasa de un dedo al de al lado por el aire. */
function pesosDe(m) {
  const { H, P, I } = m, n = P.length / 3, N = 17, W = new Float32Array(n * N), plano = (h, x, y, z, q) => (x - h.a.x) * q.x + (y - h.a.y) * q.y + (z - h.a.z) * q.z, recta = V(0, 0, -1), ini = H.map((h) => (h.k ? h.m : h.i === 4 ? h.u.clone().multiplyScalar(0.8).add(V(-0.1, 0.35, -0.5)).normalize() : h.u.clone().add(recta).normalize()))
  for (let v = 0; v < n; v++) { const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2], e = m.cerca(x, y, z)[0].i * 3; let b = 0; if (plano(H[e], x, y, z, ini[e]) > (e === 12 ? 0.004 : 0)) b = 1 + e; if (b && plano(H[e + 1], x, y, z, ini[e + 1]) > 0) b++; if (b === 2 + e && plano(H[e + 2], x, y, z, ini[e + 2]) > 0) b++; if (!b && y > 0.012 && x < 0.038 && z < 0.06 && falange(x, y, z, H[12]) < cap(x, y, z, ...NUDILLO[0], 0.0108, 0.026, 0.014, 0.07, 0.0128) + 0.005) b = 13; if (z > MUNECA[2]) b = 16; W[v * N + b] = 1 }
  const V_ = Array.from({ length: n }, () => new Set()); for (let t = 0; t < I.length; t += 3) for (let e = 0; e < 3; e++) { V_[I[t + e]].add(I[t + (e + 1) % 3]); V_[I[t + (e + 1) % 3]].add(I[t + e]) } const ve = V_.map((s) => [...s])
  // Cuántas vueltas: pocas en los dedos, muchas en los nudillos grandes, la base del pulgar y la muñeca
  const vueltas = new Float32Array(n); for (let v = 0; v < n; v++) { const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2]; let d = 9; for (const q of NUDILLO) d = Math.min(d, Math.hypot(x - q[0], y - q[1], z - q[2])); vueltas[v] = Math.max(mix(9, 27, Math.max(suave(0.03, 0.018, d), suave(0.02, 0.03, z))), 170 * suave(0.055, 0.036, Math.hypot(x - PULGAR[0], y - PULGAR[1], z - PULGAR[2])) * suave(-0.022, 0, z)) }
  let A = W, B = new Float32Array(W.length); for (let k = 0; k < 170; k++) { for (let v = 0; v < n; v++) { const L = ve[v], g = lim(vueltas[v] - k) * 0.6, o = v * N; if (!g) { for (let b = 0; b < N; b++) B[o + b] = A[o + b]; continue } for (let b = 0; b < N; b++) { let s = 0; for (const q of L) s += A[q * N + b]; B[o + b] = A[o + b] + (s / (L.length || 1) - A[o + b]) * g } } [A, B] = [B, A] }
  const nom = ['mano', ...H.map((h) => `d${h.i}${h.k}`), 'ante'], porPunto = []; for (let v = 0; v < n; v++) { const L = []; for (let b = 0; b < N; b++) if (A[v * N + b] > 0.004) L.push([nom[b], A[v * N + b]]); L.sort((a, b) => b[1] - a[1]); L.length = Math.min(4, L.length); const s = L.reduce((a, b) => a + b[1], 0); porPunto.push(L.map(([q, w]) => [q, w / s])) } return { porPunto }
}
/** Huesos de la mano que se mueve: [nombre, padre, lugar, punta]. El último es el antebrazo: la piel de la muñeca lo sigue y así no hay costura. */
export const huesosMano = () => { const L = [['mano', null, V(...MUNECA), V(0.03, 0, -0.02)]]; for (const h of tramos('base')) L.push([`d${h.i}${h.k}`, h.k ? `d${h.i}${h.k - 1}` : 'mano', h.a, h.b]); L.push(['ante', 'mano', V(...MUNECA), V(MUNECA[0], 0, FIN)]); return L }
/** viva: con un hueso por falange. Si no, w y pesos dicen a qué hueso del cuerpo va. */
export function coserMano(c, A, lado, { pose = 'puño', w, M, pesos, viva = false } = {}) {
  const ini = c.marca(), con = A.guantes !== 'nada', m = tallaMano(pose, A.guantes, A.dedo, viva), vivo = viva && pesosDe(m), MF = pesos && M.clone().multiply(new T.Matrix4().makeScale(lado, 1, 1)), W = vivo || w
  const piel = aLista(A.piel), cu = con ? aLista(A.cGuantes) : piel, rojo = mezcla(A.piel, '#a8402c', 0.16), claro = mezcla(A.piel, '#e8b090', 0.24), azul = mezcla(tono(A.piel, 0.8), '#4a5a68', 0.28), hondoC = mezcla(tono(A.piel, 0.55), '#4a1f14', 0.35), sucio = mezcla(tono(A.piel, 0.5), '#2a1c12', 0.45), manch = mezcla(tono(A.piel, 0.66), '#84502c', 0.4), M3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]
  c.tallada(m, { w: pesos ? (q) => pesos(q.applyMatrix4(MF)) : W, inf: (x, y, z) => (con && m.tapa(x, y, z) > 0.5 ? CUERO : PIEL), pinta: (x, y, z, nx) => {
    const [h] = m.cerca(x, y, z), s = m.eje(x, y, z, h), g = m.tapa(x, y, z), rel = m.relieve(x, y, z), hondo = suave(0.00006, 0.0005, rel), alto = lim(-rel / 0.0016), nud = h.k ? gauss(s, 0.007) : gauss(s, 0.009), punta = h.k === 2 ? suave(0.4, 1, s / h.largo) : 0, abajo = suave(0.1, -0.5, nx), man = nube(x, y, z, 48)
    let p = M3(piel, claro, abajo * 0.75); p = M3(p, rojo, 0.42 * punta + 0.36 * nud * (1 - abajo * 0.5) + 0.25 * suave(0.45, 0.7, nube(z, x, y, 60)) * abajo); if (x > 0.034 && z > -0.012 && z < 0.13) { let v = 9; for (const q of VENAS) v = Math.min(v, enPoli(y, z, q)); p = M3(p, azul, 0.15 * gauss(v, 0.0036) * suave(0.13, 0.1, z) * suave(0, 0.026, z)) } p = M3(p, hondoC, (con ? 0.42 : 0.24) * hondo); p = M3(p, sucio, (A.limpias ? 0.05 : 0.3) * suave(0.52, 0.78, man) + 0.12 * hondo); if (A.manchas) p = M3(p, manch, 0.5 * suave(0.66, 0.74, nube(x + 0.4, y, z, 130)) * (1 - abajo) * suave(0.026, 0.034, x)); if (!con) return p
    const roce = lim(alto * 0.7 + nud * 0.35 * (1 - abajo) + punta * 0.35 + abajo * 0.35 * suave(0.45, 0.7, man)), k = (0.86 + 0.3 * man) * (1 - 0.45 * hondo), q = M3([cu[0] * k, cu[1] * k, cu[2] * k], mezcla(tono(A.cGuantes, 1.7), '#a88b6a', 0.3), roce * 0.5); return M3(p, q, suave(0.3, 0.7, g)) } })
  if (!con || A.guantes === 'mitones') for (const h of m.H) if (h.k === 2) { // uñas: láminas curvas que nacen bajo la cutícula y siguen la yema hasta la punta
    const an = (h.i === 4 ? 0.0071 : 0.0057 * GRUESO[h.i]) + A.dedo * 0.8, S = h.largo, una = mezcla(mezcla(A.piel, '#e2a890', 0.42), '#f0d2c0', 0.12), R = (s) => mix(h.r0, h.r1, lim(s / S)) * (1 - 0.02 * Math.sin(Math.PI * lim(s / S))) + A.dedo, p = (v, t, o) => { const s = mix(S * 0.36 + 0.003 * v * v, S + h.r1 * (0.5 - 0.3 * v * v), t), r = R(s), x = an * v * (0.84 + 0.16 * Math.sin(Math.PI * lim(t * 0.9 + 0.12))), e = Math.max(0, s - S) * 0.62, al = Math.sqrt(Math.max(1e-7, r * r - x * x - e * e)) / 1.09 + o; return h.a.clone().addScaledVector(h.u, s).addScaledVector(h.l, x).addScaledVector(h.o, al) }
    c.pano(p, [1, -1, viva ? 14 : 6], [0, 1, viva ? 16 : 6], { grosor: (v, t) => 0.00042 * (1 - v ** 8) * suave(-0.04, 0.14, t) + 0.00008, base: -0.0013, col: (v, t) => { const b = t > 0.9 - 0.05 * v * v ? mezcla(una, '#efe2cc', 0.55) : t < 0.2 - 0.12 * v * v ? mezcla(una, '#f6e4d8', 0.3) : una; return Math.abs(v) > 0.86 || t < 0.05 ? mezcla(b, hondoC, 0.4) : b }, inf: [0.34, 0.05, 0], w: vivo ? [[`d${h.i}2`, 1]] : w }) }
  if (A.guantes === 'mitones') for (const h of m.H) if (h.k === (h.i === 4 ? 1 : 0)) { const q = h.a.clone().lerp(h.b, 0.585), t = h.u.clone().multiplyScalar(0.0017), r = mix(h.r0, h.r1, 0.585) * 0.93 + m.gr + A.dedo + 0.0009; c.tubo([q.clone().sub(t).addScaledVector(h.o, -r * 0.05).toArray(), q.clone().add(t).addScaledVector(h.o, -r * 0.05).toArray()], r, r * 1.03, { n: viva ? 28 : 14, frente: h.o.toArray(), col: tono(A.cGuantes, 0.72), inf: CUERO, w: vivo ? [[`d${h.i}${h.k}`, 1]] : w, punta: [0.18, 0.18] }) } // ribete donde termina el guante
  if (con && viva) { // puntadas al borde del refuerzo, apoyadas sobre el cuero
    const hilo = mezcla(tono(A.cGuantes, 1.35), '#cbb68e', 0.28), apoya = (y, z) => { let x = 0.062; for (let i = 0; i < 40; i++) { const d = m.f(x, y, z); if (d < 0.0001) break; x -= Math.max(0.0001, d * 0.7) } return V(x + 0.0002, y, z) }
    for (let i = 0; i < 13; i++) { const y0 = mix(-0.032, 0.033, i / 13), y1 = y0 + 0.0031, z = (y) => 0.0085 + (y - 0.01) * (y - 0.01) * 9 - 0.0008, a = apoya(y0, z(y0)), b = apoya(y1, z(y1)); let k = 0, dm = 9; for (let v = 0; v < m.P.length; v += 3) { const d = (m.P[v] - a.x) ** 2 + (m.P[v + 1] - a.y) ** 2 + (m.P[v + 2] - a.z) ** 2; if (d < dm) { dm = d; k = v / 3 } } c.tubo([a.toArray(), b.toArray()], 0.0006, 0.0006, { n: 6, frente: [1, 0, 0], col: hilo, inf: CUERO, w: vivo.porPunto[k] }) } }
  if (A.anillo && lado < 0) { const h = m.H[6], q = h.a.clone().lerp(h.b, 0.5), t = h.u.clone().multiplyScalar(0.0022), r = h.r0 * 0.99; c.tubo([q.clone().sub(t).toArray(), q.clone().add(t).toArray()], r, r, { n: 24, frente: [0, 1, 0], col: '#d8ad4e', inf: METAL, w: vivo ? [['d20', 1]] : w, punta: [0, 0] }) }
  const E = new T.Matrix4().makeScale(lado, 1, 1); c.mover(ini, M ? M.clone().multiply(E) : E); return c
}
