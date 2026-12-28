// Las manos, talladas con sus huesos, tendones, pliegues, uñas y costuras. Es la derecha: el antebrazo sale hacia +z, el pulgar va hacia +y y el dorso mira a +x.
// Un mango vertical (+y) pasa por el origen. En primera persona cada dedo tiene sus huesos (ver src/mano.js); en el cuerpo entero va abierta o cerrada.
import * as T from 'three'
import { el, cap, un } from '../../src/nucleo/campo.js'
import { ruido, mix, lim, suave } from '../../src/ruido.js'
import { NUDILLO, LARGO, RADIO, GRUESO, PULGAR, L_PULGAR, R_PULGAR, MUNECA, BASE } from '../../src/nucleo/dedos.js'
import { tallar, cortes } from './tallado.mjs'
import { CUERO, PIEL, METAL } from './costura.mjs'
const V = (x, y, z) => new T.Vector3(x, y, z), aLista = (c) => (Array.isArray(c) ? c : new T.Color(c).toArray()), tono = (c, k) => aLista(c).map((v) => v * k), mezcla = (a, b, t) => { const p = aLista(a), q = aLista(b); return p.map((v, i) => v + (q[i] - v) * t) }, G = Math.PI / 180, gauss = (d, a) => Math.exp(-((d / a) ** 2))
/** Cuánto se dobla cada falange, contado desde la mano estirada (grados), y para dónde va cada tramo del pulgar */
const POSES = {
  base: BASE,
  suelta: { d: [[14, 34, 50], [18, 42, 60], [22, 48, 69], [27, 55, 77]], abre: [0.04, 0.012, -0.02, -0.06], p: [[-0.33, 0.5, -0.8], [-0.2, 0.2, -0.95], [-0.24, 0.04, -0.96]] },
  puño: { d: [[62, 126, 184], [63, 128, 188], [64, 130, 190], [66, 132, 192]], abre: [0, 0, 0, 0], p: [[-0.62, 0.5, -0.6], [-0.72, 0.1, -0.69], [-0.02, -0.08, -1]] }
}
/** Tramos de cada dedo: a, b, radios, dedo, falange, y sus ejes: u a lo largo, l de costado, o hacia el dorso */
export function tramos(pose) {
  const S = POSES[pose], L = []; for (let i = 0; i < 5; i++) {
    let a = V(...(i < 4 ? NUDILLO[i] : PULGAR)); for (let k = 0; k < 3; k++) {
      const u = i < 4 ? V(-Math.sin(S.d[i][k] * G), S.abre[i] * (1 - k * 0.3), -Math.cos(S.d[i][k] * G)).normalize() : V(...S.p[k]).normalize(), largo = (i < 4 ? LARGO[i] : L_PULGAR)[k], b = a.clone().addScaledVector(u, largo), o = i < 4 ? u.clone().cross(V(0, 1, 0)).normalize() : V(-0.45, 0.9, 0).addScaledVector(u, -V(-0.45, 0.9, 0).dot(u)).normalize(), l = o.clone().cross(u), R = i < 4 ? RADIO.map((r) => r * GRUESO[i]) : R_PULGAR
      L.push({ a, b, r0: R[k], r1: R[k + 1], u, l, o, i, k, largo }); a = b } } return L
}
/** Un tramo: más ancho en las articulaciones, fino al medio, chato arriba y con la yema llena abajo */
function falange(x, y, z, h) {
  const { a, u, l, o, largo } = h, X = x - a.x, Y = y - a.y, Z = z - a.z, s = X * u.x + Y * u.y + Z * u.z, t = s < 0 ? 0 : s > largo ? 1 : s / largo, e = s - t * largo, c = X * l.x + Y * l.y + Z * l.z, d = X * o.x + Y * o.y + Z * o.z, pi = Math.sin(Math.PI * t), yema = h.k === 2 ? 0.2 * suave(0.15, 0.6, t) : 0.15 * pi, r = mix(h.r0, h.r1, t) * (1 - (h.k === 2 ? 0.03 : 0.1) * pi)
  return Math.hypot(e, c, d > 0 ? d * 1.09 : d / (1 + yema)) - r
}
const enPoli = (y, z, P) => { let m = 9; for (let i = 0; i + 1 < P.length; i++) { const [a, b] = P[i], [c, d] = P[i + 1], u = c - a, v = d - b, t = lim(((y - a) * u + (z - b) * v) / (u * u + v * v)); m = Math.min(m, Math.hypot(y - a - u * t, z - b - v * t)) } return m }
/** Líneas de la palma y venas del dorso, en y, z */
const PALMA = [[[0.043, 0.004], [0.027, 0.008], [0.014, 0.022], [0.0085, 0.046], [0.0095, 0.066]], [[0.043, 0.0015], [0.018, 0.006], [-0.006, 0.018], [-0.03, 0.03]], [[0.02, -0.013], [0.004, -0.0065], [-0.018, 0.0005], [-0.042, 0.006]]], VENAS = [[[0.022, 0.0], [0.013, 0.02], [0.0145, 0.045], [0.006, 0.07], [0.008, 0.1]], [[0.001, -0.004], [0.004, 0.018], [0.0145, 0.045]], [[-0.0205, -0.002], [-0.013, 0.02], [-0.0145, 0.042], [-0.004, 0.066], [0.006, 0.07]]]
export { MUNECA }
const talladas = new Map()
/** larga: sigue hasta adentro de la manga, para el cuerpo entero (en primera persona el antebrazo va aparte) */
function tallaMano(pose, guantes, dedo, larga) {
  const clave = pose + guantes + dedo + larga; if (talladas.has(clave)) return talladas.get(clave)
  const H = tramos(pose), gr = guantes === 'nada' ? 0 : guantes === 'gruesos' ? 0.0028 : 0.0016, corta = guantes === 'mitones', grueso = guantes === 'gruesos'
  const cerca = (x, y, z) => { let m = 9, q = null; for (const h of H) { const d = falange(x, y, z, h); if (d < m) { m = d; q = h } } return [q, m] }, eje = (x, y, z, h) => (x - h.a.x) * h.u.x + (y - h.a.y) * h.u.y + (z - h.a.z) * h.u.z
  /** Cuánto cubre el guante: 1 tapado, 0 dedo al aire */
  const tapa = (x, y, z) => { if (!gr) return 0; if (!corta) return 1; const [h] = cerca(x, y, z), k = h.i === 4 ? 1 : 0; return h.k < k ? 1 : h.k > k ? 0 : suave(0.62, 0.54, eje(x, y, z, h) / h.largo) }
  const palma = (x, y, z) => {
    let p = un(cap(x, y, z, 0.0256, 0.0095, 0.066, 0.0168, 0.0258, 0.0092, 0.098, 0.016), cap(x, y, z, 0.0256, -0.0095, 0.066, 0.0166, 0.0258, -0.0092, 0.098, 0.016), 0.01)
    if (larga) { p = un(p, cap(x, y, z, 0.0256, 0.0088, 0.09, 0.0158, 0.0258, 0.0112, 0.17, 0.0192), 0.012); p = un(p, cap(x, y, z, 0.0258, -0.0088, 0.09, 0.0158, 0.0258, -0.0112, 0.17, 0.0192), 0.012) }
    p = un(p, el(x, y, z, 0.0345, -0.0155, 0.1, 0.0075, 0.0072, 0.0095), 0.009) // el hueso de la muñeca
    for (let i = 0; i < 4; i++) { const [a, b, c] = NUDILLO[i]; p = un(p, cap(x, y, z, a - 0.0008, b, c + 0.003, 0.0109, 0.0262, b * 0.44, 0.07, 0.0128), 0.006); p = un(p, el(x, y, z, a - 0.0065, b, c + 0.006, 0.0085, 0.0095, 0.0105), 0.006) } // metacarpos y almohadillas
    p = un(p, cap(x, y, z, 0.0185, 0.0155, 0.069, 0.0148, 0.0095, 0.031, 0.044, 0.0146), 0.01); p = un(p, cap(x, y, z, 0.0198, -0.0185, 0.068, 0.0142, 0.0188, -0.0292, 0.02, 0.0124), 0.009) // base del pulgar y canto
    return un(p, el(x, y, z, 0.0232, 0.0315, 0.019, 0.0095, 0.012, 0.023), 0.012) // el músculo entre pulgar e índice
  }
  /** Lo hundido (+) o levantado (-) sobre la forma: pliegues, tendones, venas, costuras */
  const relieve = (x, y, z) => {
    let d = 0; const [h] = cerca(x, y, z), s = eje(x, y, z, h), X = x - h.a.x, Y = y - h.a.y, Z = z - h.a.z, o = X * h.o.x + Y * h.o.y + Z * h.o.z, c = X * h.l.x + Y * h.l.y + Z * h.l.z, g = tapa(x, y, z), arriba = suave(0.001, 0.006, o), abajo = suave(0.001, -0.005, o), r = h.r0
    const art = (s, k) => { if (Math.abs(s) > 0.012) return 0; const curva = 0.0012 * (c / r) ** 2; return g > 0.5 ? (gauss(s, 0.0013) * 0.0007 + (gauss(s - 0.0052, 0.0012) + gauss(s + 0.0052, 0.0012)) * 0.0005) * (0.5 + 0.5 * arriba) * (1 + abajo * 0.8) : arriba * (gauss(s - curva, 0.00085) + 0.75 * gauss(s - 0.0031 + curva, 0.0008) + 0.75 * gauss(s + 0.0031 - curva, 0.0008) + 0.4 * gauss(s + 0.0058, 0.0008)) * 0.00052 * k + abajo * gauss(s, 0.00095) * 0.0009 }
    if (h.k) d += art(s, h.k === 1 ? 1 : 0.7); if (h.k < 2) d += art(s - h.largo, h.k === 0 ? 1 : 0.7)
    if (h.k === 0 && h.i < 4) d += abajo * gauss(s - 0.019, 0.001) * 0.0008 * (1 - g)
    if (h.i < 4) { const [a, b, q] = NUDILLO[h.i], enDorso = suave(0.031, 0.037, x) * suave(-0.016, 0.004, z); d -= (g > 0.5 ? 0.4 : 1) * 0.0019 * Math.exp(-(((y - b) / 0.0062) ** 2) - ((z - q - 0.001) / 0.0085) ** 2) * suave(a, a + 0.007, x) // nudillo
      if (enDorso) for (let i = 0; i < 4; i++) { const n = NUDILLO[i], t = lim((z - n[2]) / (0.07 - n[2])); d -= (g > 0.5 ? 0.25 : 1) * 0.0011 * gauss(y - mix(n[1], n[1] * 0.34, t), 0.0021) * enDorso * suave(0.086, 0.05, z) } }
    if (g < 0.5) { if (x > 0.03 && z > -0.012) for (const q of VENAS) d -= 0.00062 * gauss(enPoli(y, z, q), 0.0013) * suave(0.032, 0.038, x) } 
    if (x < 0.022 && z > -0.018 && z < 0.075) for (const q of PALMA) d += (g > 0.5 ? 0.0006 : 0.0008) * gauss(enPoli(y, z, q), g > 0.5 ? 0.0015 : 0.001) * suave(0.022, 0.016, x)
    if (g > 0.5) { // paños del guante: costuras a los lados de cada dedo y refuerzo en los nudillos
      if (s > (h.i === 4 ? 0.012 : 0.008)) d += 0.00055 * gauss((Math.abs(Math.atan2(c, o)) - 1.15) * r, 0.0007)
      if (h.i < 4 && x > 0.034) { const u = Math.max(Math.abs(y - 0.0006) - 0.036, Math.abs(z + 0.004 + (y - 0.01) * (y - 0.01) * -9) - 0.0145); d -= (grueso ? 0.0015 : 0.0008) * suave(0.0012, -0.0012, u); d += 0.0005 * gauss(u + 0.0028, 0.0006) }
      d += 0.0009 * (ruido(x * 85, y * 60 + 3, z * 60) * 0.6 + Math.abs(ruido(x * 130 + 7, y * 95, z * 120)) * 0.7 - 0.25) }
    return d
  }
  const f = (x, y, z) => {
    let d = palma(x, y, z); for (let i = 0; i < 5; i++) { let e = 9; for (let k = 0; k < 3; k++) { const q = falange(x, y, z, H[i * 3 + k]); e = k ? un(e, q, 0.0018) : q } const a = H[i * 3].a; d = un(d, e, i === 4 ? 0.01 : mix(0.0066, 0.0009, suave(0.013, 0.024, Math.hypot(x - a.x, y - a.y, z - a.z)))) }
    d -= dedo; if (d > 0.008 || d < -0.006) return d; return d - gr * tapa(x, y, z) + relieve(x, y, z)
  }
  const c = larga ? 0.0032 : 0.00155, M = [9, 9, 9], N = [-9, -9, -9]; for (const h of H) for (const p of [h.a, h.b]) p.toArray().forEach((v, e) => { M[e] = Math.min(M[e], v - 0.021); N[e] = Math.max(N[e], v + 0.021) }); const m = tallar(f, cortes(Math.min(M[0], -0.008), [Math.max(N[0], 0.056), c]), cortes(Math.min(M[1], -0.052), [Math.max(N[1], 0.056), c]), cortes(M[2], [0.03, c], larga ? [0.16, 0.0075] : [0.118, 0.0026]))
  Object.assign(m, { H, relieve, tapa, cerca, eje, f, palma }); talladas.set(clave, m); return m
}
/** A qué hueso sigue cada punto, para la mano con dedos que se mueven. Devuelve [[hueso, cuánto]] */
function pesosDe(m) {
  const { H, eje } = m; return (q) => {
    const D = [0, 1, 2, 3, 4].map((i) => Math.min(...[0, 1, 2].map((k) => falange(q.x, q.y, q.z, H[i * 3 + k])))), min = Math.min(...D), W = new Map(), suma = (n, w) => w > 0.004 && W.set(n, (W.get(n) || 0) + w); let t = 0; const E = D.map((d) => { const w = Math.exp(-(d - min) / 0.0013); t += w; return w })
    E.forEach((w, i) => { w /= t; if (w < 0.01) return; const [a, b, c] = H.slice(i * 3, i * 3 + 3), en = (h, g, r) => suave(-r, r, (q.x - h.a.x) * (g.u.x + h.u.x) / 2 + (q.y - h.a.y) * (g.u.y + h.u.y) / 2 + (q.z - h.a.z) * (g.u.z + h.u.z) / 2), k0 = i === 4 ? suave(-0.012, 0.02, eje(q.x, q.y, q.z, a)) : suave(-0.01, 0.011, eje(q.x, q.y, q.z, a)), k1 = en(b, a, 0.0065), k2 = en(c, b, 0.0055); suma('mano', w * (1 - k0)); suma(`d${i}0`, w * k0 * (1 - k1)); suma(`d${i}1`, w * k0 * k1 * (1 - k2)); suma(`d${i}2`, w * k0 * k1 * k2) })
    const L = [...W].sort((a, b) => b[1] - a[1]).slice(0, 4), s = L.reduce((a, b) => a + b[1], 0); return L.map(([n, w]) => [n, w / s]) }
}
/** Huesos de la mano que se mueve: [nombre, padre, lugar, punta] */
export const huesosMano = () => { const L = [['mano', null, V(...MUNECA), V(0.03, 0, -0.02)]]; for (const h of tramos('base')) L.push([`d${h.i}${h.k}`, h.k ? `d${h.i}${h.k - 1}` : 'mano', h.a, h.b]); return L }
/** viva: con un hueso por falange. Si no, w y pesos dicen a qué hueso del cuerpo va. */
export function coserMano(c, A, lado, { pose = 'puño', w, M, larga = false, pesos, viva = false } = {}) {
  const ini = c.marca(), con = A.guantes !== 'nada', m = tallaMano(pose, A.guantes, A.dedo, larga), vivo = viva && pesosDe(m), MF = pesos && M.clone().multiply(new T.Matrix4().makeScale(lado, 1, 1)), W = vivo || w
  const piel = aLista(A.piel), cu = con ? aLista(A.cGuantes) : piel, rojo = mezcla(A.piel, '#a8402c', 0.15), claro = mezcla(A.piel, '#e8b090', 0.22), azul = mezcla(tono(A.piel, 0.72), '#3a4a5c', 0.3), sucio = mezcla(tono(A.piel, 0.42), '#21150d', 0.5), manch = mezcla(tono(A.piel, 0.55), '#7a4526', 0.4), M3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]
  c.tallada(m, { w: pesos ? (q) => pesos(q.applyMatrix4(MF)) : W, inf: (x, y, z) => (con && m.tapa(x, y, z) > 0.5 ? CUERO : PIEL), pinta: (x, y, z, nx) => {
    const [h] = m.cerca(x, y, z), s = m.eje(x, y, z, h), g = m.tapa(x, y, z), rel = m.relieve(x, y, z), hondo = lim(rel / 0.0006), alto = lim(-rel / 0.0016), nud = h.k ? gauss(s, 0.007) : gauss(s, 0.009), punta = h.k === 2 ? suave(0.4, 1, s / h.largo) : 0, abajo = suave(0.1, -0.5, nx), man = ruido(x * 60, y * 60, z * 60 + 3)
    let p = M3(piel, claro, abajo * 0.75); p = M3(p, rojo, 0.42 * punta + 0.34 * nud * (1 - abajo * 0.5)); if (x > 0.034 && z > -0.012 && alto > 0.1) { let v = 9; for (const q of VENAS) v = Math.min(v, enPoli(y, z, q)); p = M3(p, azul, 0.5 * gauss(v, 0.0016)) } p = M3(p, sucio, lim(0.42 * suave(0.02, 0.55, man) + 0.72 * hondo + 0.2 * suave(0.3, 0.7, ruido(x * 190, y * 190, z * 190)))); if (A.manchas) p = M3(p, manch, 0.6 * suave(0.33, 0.55, ruido(x * 170, y * 170, z * 170)) * (1 - abajo)); if (!con) return p
    const roce = lim(alto * 0.8 + nud * 0.5 * (1 - abajo) + punta * 0.35 + abajo * 0.2 * suave(-0.2, 0.4, man)), k = (0.9 + 0.22 * man) * (1 - 0.62 * hondo), q = M3([cu[0] * k, cu[1] * k, cu[2] * k], mezcla(tono(A.cGuantes, 1.7), '#a88b6a', 0.3), roce * 0.55); return M3(p, q.map((v) => v * (1 - 0.5 * (g > 0.02 && g < 0.98 ? 1 : 0))), suave(0.3, 0.7, g)) } })
  if (A.guantes === 'nada' || A.guantes === 'mitones') for (const h of m.H) if (h.k === 2) { // uñas: láminas curvas que nacen bajo la cutícula
    const an = (h.i === 4 ? 0.0074 : 0.0061 * GRUESO[h.i]) + A.dedo * 0.8, S = h.largo, una = mezcla(A.piel, '#e6bfa6', 0.42), p = (v, t, o) => { const s = mix(S * 0.42 + 0.0032 * v * v, S + h.r1 * (0.78 - 0.24 * v * v), t), r = mix(h.r0, h.r1, lim(s / S)) + A.dedo, x = an * v * (0.86 + 0.14 * Math.sin(Math.PI * Math.min(1, t * 1.2 + 0.15))), al = (r / 1.09) * Math.cos(Math.min(1.35, x / r)) - 0.0016 * suave(0.75, 1, t) + 0.00005 + o; return h.a.clone().addScaledVector(h.u, s).addScaledVector(h.l, x).addScaledVector(h.o, al) }
    c.pano(p, [1, -1, larga ? 6 : 12], [0, 1, larga ? 6 : 12], { grosor: (v, t) => 0.00055 * (1 - v ** 6) * suave(-0.05, 0.12, t) + 0.00012, base: -0.0014, col: (v, t) => (t > 0.86 ? mezcla('#e8dcc4', '#4a3826', 0.35 + 0.3 * Math.abs(v)) : t < 0.2 && Math.abs(v) < 0.7 ? mezcla(una, '#f2e2d6', 0.45) : Math.abs(v) > 0.84 ? mezcla(una, sucio, 0.5) : una), inf: [0.34, 0.05, 0], w: vivo ? [[`d${h.i}2`, 1]] : w }) }
  if (con && !larga) { // puntadas al borde del refuerzo, apoyadas sobre el cuero
    const hilo = mezcla(tono(A.cGuantes, 1.5), '#cbb68e', 0.5), apoya = (y, z) => { let x = 0.062; for (let i = 0; i < 40; i++) { const d = m.f(x, y, z); if (d < 0.0001) break; x -= Math.max(0.0001, d * 0.7) } return V(x + 0.0002, y, z) }
    for (let i = 0; i < 26; i++) { const y0 = mix(-0.032, 0.033, i / 26), y1 = y0 + 0.0014, z = (y) => 0.0085 + (y - 0.01) * (y - 0.01) * 9 - 0.0008, a = apoya(y0, z(y0)), b = apoya(y1, z(y1)); c.tubo([a.toArray(), b.toArray()], 0.00036, 0.00036, { n: 5, frente: [1, 0, 0], col: hilo, inf: CUERO, w: vivo ? [['mano', 1]] : w }) } }
  if (A.anillo && lado < 0) { const h = m.H[6], q = h.a.clone().lerp(h.b, 0.5), t = h.u.clone().multiplyScalar(0.0022), r = h.r0 * 0.99; c.tubo([q.clone().sub(t).toArray(), q.clone().add(t).toArray()], r, r, { n: 24, frente: [0, 1, 0], col: '#d8ad4e', inf: METAL, w: vivo ? [['d20', 1]] : w, punta: [0, 0] }) }
  const E = new T.Matrix4().makeScale(lado, 1, 1); c.mover(ini, M ? M.clone().multiply(E) : E); return c
}
