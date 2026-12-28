// El cuerpo de un personaje, cosido a mano desde su ficha (personajes.mjs): cabeza, pelo, ropa, manos y huesos. Frente +z, su izquierda +x, 1.75 m.
import * as T from 'three'
import { el, cap, un, cut } from '../../src/nucleo/campo.js'
import { ruido, mix, lim, suave } from '../../src/ruido.js'
import { tallar, cortes } from './tallado.mjs'
import { cuelloDe, orejaDe, melena, Peinado } from './cabello.mjs'
import { Costura, curva, TELA, CUERO, PIEL, METAL, PELO, VIDRIO } from './costura.mjs'
const PI = Math.PI, V = (x, y, z) => new T.Vector3(x, y, z), aLista = (c) => (Array.isArray(c) ? c : new T.Color(c).toArray()), tono = (c, k) => aLista(c).map((v) => v * k), mezcla = (a, b, t) => { const p = aLista(a), q = aLista(b); return p.map((v, i) => v + (q[i] - v) * t) }

/* ---------- Manos ----------
   Cerrada sobre un mango vertical (+y) que pasa por el origen; el antebrazo sale hacia +z. Es la derecha: el dorso mira a +x. */
const DEDOS = {
  puño: [[0.0305, -0.021], [-0.003, -0.0405], [-0.0345, -0.0185], [-0.029, 0.0125]],
  suelta: [[0.0305, -0.025], [0.023, -0.064], [0.009, -0.088], [-0.009, -0.101]]
}
const PULGAR = { puño: [[0.0135, 0.027, 0.052], [-0.012, 0.0455, 0.031], [-0.0335, 0.0485, 0.005], [-0.031, 0.0465, -0.0185]], suelta: [[0.0135, 0.027, 0.052], [0.002, 0.0465, 0.026], [-0.005, 0.0535, -0.003], [-0.011, 0.0545, -0.025]] }
/** La muñeca: acá se une con el antebrazo, que puede venir en otra dirección */
const MUNECA = [0.0258, 0, 0.094], RD = [0.0102, 0.0106, 0.0101, 0.0088]
const talladas = new Map()
/** Tramos de cada dedo: [punta a, punta b, radio a, radio b, dedo, falange] */
function huesosMano(pose) {
  const S = DEDOS[pose], suelta = pose === 'suelta', L = []
  for (let i = 0; i < 4; i++) { const y = 0.0325 - i * 0.0214, l = [0.95, 1.05, 1, 0.83][i], r = RD[i], ab = suelta ? (1.5 - i) * 0.0035 : 0, P = S.map(([x, z], k) => [k ? mix(S[0][0], x, l) : x - (i === 3 ? 0.002 : i === 1 ? -0.0012 : 0), y + ab * k, (k ? mix(S[0][1], z, l) : z) + (i === 3 ? 0.004 : 0)]); for (let k = 0; k < 3; k++) L.push([P[k], P[k + 1], r * [1.06, 0.97, 0.9][k], r * [0.99, 0.92, 0.8][k], i, k]) }
  const Q = PULGAR[pose]; for (let k = 0; k < 3; k++) L.push([Q[k], Q[k + 1], [0.0148, 0.0118, 0.0112][k], [0.0118, 0.0108, 0.0088][k], 4, k]); return L
}
/** Mano entera de una pieza. Con guante, la tela engorda y termina en un borde a mitad de falange (mitones). */
/** larga: sigue hasta adentro de la manga, para el cuerpo entero (en primera persona el antebrazo va aparte) */
function tallaMano(pose, guantes, dedo = 0, larga = false) {
  const clave = pose + guantes + dedo + larga; if (talladas.has(clave)) return talladas.get(clave)
  const H = huesosMano(pose), gr = guantes === 'nada' ? 0 : guantes === 'gruesos' ? 0.0031 : 0.0017, corta = guantes === 'mitones', ca = (x, y, z, [a, b, r0, r1]) => cap(x, y, z, ...a, r0, ...b, r1)
  const enDedo = (x, y, z, [a, b]) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; return ((x - a[0]) * u[0] + (y - a[1]) * u[1] + (z - a[2]) * u[2]) / (u[0] ** 2 + u[1] ** 2 + u[2] ** 2) }
  /** Cuánto cubre el guante: 1 tapado, 0 dedo al aire */
  const tapa = (x, y, z) => { if (!gr) return 0; if (!corta) return 1; let m = 9, q = null; for (const h of H) { const d = ca(x, y, z, h); if (d < m) { m = d; q = h } } const [, , , , i, k] = q, lim_ = i === 4 ? 1 : 0; if (k < lim_) return 1; if (k > lim_) return 0; return suave(0.6, 0.5, enDedo(x, y, z, q)) }
  const f = (x, y, z) => {
    let palma = cap(x, y, z, 0.0256, 0.0095, 0.066, 0.0172, 0.0258, 0.0092, 0.096, 0.0163); palma = un(palma, cap(x, y, z, 0.0256, -0.0095, 0.066, 0.017, 0.0258, -0.0092, 0.096, 0.0163), 0.01)
    if (larga) { palma = un(palma, cap(x, y, z, 0.0256, 0.0088, 0.09, 0.0158, 0.0258, 0.0112, 0.17, 0.0192), 0.012); palma = un(palma, cap(x, y, z, 0.0258, -0.0088, 0.09, 0.0158, 0.0258, -0.0112, 0.17, 0.0192), 0.012); palma = un(palma, el(x, y, z, 0.0335, -0.0165, 0.108, 0.0075, 0.007, 0.009), 0.01) } // el hueso de la muñeca
    for (let i = 0; i < 4; i++) { const a = H[i * 3][0]; palma = un(palma, cap(x, y, z, a[0] + 0.0004, a[1], a[2] + 0.002, 0.0112, 0.0262, a[1] * 0.42, 0.07, 0.0128), 0.007) } // metacarpos
    palma = un(palma, cap(x, y, z, 0.0195, 0.0145, 0.064, 0.0142, 0.0085, 0.0305, 0.043, 0.0128), 0.012); palma = un(palma, cap(x, y, z, 0.0205, -0.0175, 0.06, 0.0142, 0.0205, -0.0285, 0.02, 0.0122), 0.01)
    let d = palma; for (let i = 0; i < 5; i++) { let e = 9; for (let k = 0; k < 3; k++) { const q = H[i * 3 + k]; e = k ? un(e, ca(x, y, z, q), 0.0022) : ca(x, y, z, q) } const a = H[i * 3][0]; if (i < 4) e = un(e, el(x, y, z, a[0] + 0.0032, a[1], a[2] + 0.001, 0.0095, 0.0086, 0.0105), 0.005); const cerca = Math.hypot(x - a[0], y - a[1], z - a[2]); d = un(d, e, i === 4 ? 0.009 : mix(0.0062, 0.0011, suave(0.012, 0.024, cerca))) }
    d -= dedo; return gr && d < 0.012 ? d - gr * tapa(x, y, z) : d
  }
  const c = larga ? 0.0042 : 0.0033, m = tallar(f, cortes(-0.054, [0.056, c]), cortes(pose === 'puño' ? -0.052 : -0.066, [0.072, c]), cortes(pose === 'puño' ? -0.06 : -0.142, [0.03, c], larga ? [0.16, 0.0075] : [0.118, 0.0055]))
  // Qué es cada punto: guante o piel, uña, yema, nudillo y pliegue entre dedos
  m.d = new Float32Array(m.P.length / 3 * 5); const U = H.filter((h) => h[5] === 2)
  for (let v = 0; v < m.P.length / 3; v++) {
    const x = m.P[v * 3], y = m.P[v * 3 + 1], z = m.P[v * 3 + 2], n = [m.N[v * 3], m.N[v * 3 + 1], m.N[v * 3 + 2]]; let una = 0, yema = 0, nud = 0, borde = 0
    for (const h of U) { const t = enDedo(x, y, z, h), d = ca(x, y, z, h); if (d > 0.004) continue; const u = new T.Vector3(...h[1]).sub(V(...h[0])).normalize(), lad = h[4] === 4 ? V(0.05, 1, 0).normalize() : V(0, 1, 0), dor = h[4] === 4 ? lad : u.clone().cross(lad).normalize(), s = n[0] * dor.x + n[1] * dor.y + n[2] * dor.z; yema = Math.max(yema, suave(0.45, 1, t)); una = Math.max(una, suave(0.66, 0.8, s) * suave(0.42, 0.52, t) * suave(1.28, 1.16, t)) }
    for (const h of H) if (h[5] < 2 || h[4] === 4) nud = Math.max(nud, Math.exp(-(((x - h[0][0]) ** 2 + (y - h[0][1]) ** 2 + (z - h[0][2]) ** 2) / 0.00016)))
    const T_ = tapa(x, y, z); if (corta) borde = 4 * T_ * (1 - T_); m.d.set([T_, una * (1 - T_), yema * (1 - T_), nud, borde], v * 5)
  }
  talladas.set(clave, m); return m
}
export function coserMano(c, A, lado, { pose = 'puño', w, M, larga, pesos } = {}) {
  const ini = c.marca(), con = A.guantes !== 'nada', m = tallaMano(pose, A.guantes, A.dedo, larga), hx = (q) => { const k = new T.Color(q); return [k.r, k.g, k.b] }, MF = pesos && M.clone().multiply(new T.Matrix4().makeScale(lado, 1, 1)), piel = hx(A.piel), cu = hx(A.cGuantes), rojo = mezcla(A.piel, '#a8402c', 0.16), sucio = mezcla(tono(A.piel, 0.5), '#2a1c12', 0.45), manch = mezcla(tono(A.piel, 0.55), '#7a4526', 0.4), una = mezcla(A.piel, '#e8c0a8', 0.2), M3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]; let v = 0, u = 0
  c.tallada(m, { w: pesos ? (q) => pesos(q.applyMatrix4(MF)) : w, pinta: () => { const [g, q, y, n, b] = m.d.subarray(v * 5, v++ * 5 + 5); const e = (v - 1) * 3, X = m.P[e], Y = m.P[e + 1], Z = m.P[e + 2]; let p = M3(piel, rojo, y * 0.55 + n * 0.4); p = M3(p, sucio, 0.34 * suave(0.05, 0.6, ruido(X * 60, Y * 60, Z * 60 + 3)) + 0.22 * n); if (A.manchas) p = M3(p, manch, 0.55 * suave(0.35, 0.6, ruido(X * 170, Y * 170, Z * 170))); p = M3(p, una, q); p = M3(p, sucio, q * (1 - q) * 2.2); const k = (1 + n * 0.22) * (1 - b * 0.45); return M3(p, [cu[0] * k, cu[1] * k, cu[2] * k], suave(0.3, 0.7, g)) }, inf: () => { const [g, q] = m.d.subarray(u * 5, u++ * 5 + 5); return g > 0.5 ? CUERO : q > 0.5 ? [0.34, 0.05, 0] : PIEL } })
  if (con) { const costura = tono(A.cGuantes, 0.6); for (let i = 0; i < 3; i++) { const y = 0.0215 - i * 0.0214; c.tubo([[0.0452, y * 0.7, 0.047], [0.0455, y * 0.9, 0.022], [0.0445, y, 0.0], [0.0415, y, -0.012]], 0.0011, 0.0011, { n: 4, pasos: 5, frente: [0, 1, 0], col: costura, inf: CUERO, w }) } }
  if (A.anillo && lado < 0) { const [a, b] = huesosMano(pose)[6], q = V(...a).lerp(V(...b), 0.55), t = V(...b).sub(V(...a)).normalize().multiplyScalar(0.0024); c.tubo([q.clone().sub(t).toArray(), q.clone().add(t).toArray()], 0.0118, 0.0118, { n: 16, frente: [0, 1, 0], col: '#d8ad4e', inf: METAL, w, punta: [0, 0] }) }
  if (A.guantes === 'gruesos') for (const y of [0.011, -0.011]) c.tubo([[0.046, y, 0.055], [0.0475, y, 0.035], [0.047, y, 0.016]], 0.0016, 0.0016, { n: 5, pasos: 5, frente: [0, 1, 0], col: tono(A.cGuantes, 0.5), inf: CUERO, w })
  const E = new T.Matrix4().makeScale(lado, 1, 1); c.mover(ini, M ? M.clone().multiply(E) : E); return c
}
/** De la muñeca (origen) hacia +z: piel o puño del guante. Arranca redondo, así dobla sin abrirse. */
function coserAntebrazo(c, A, { w, M, largo = 0.075 } = {}) {
  const ini = c.marca(), con = A.guantes !== 'nada', g = con ? 0.0018 : 0, col = con ? A.cGuantes : A.piel, inf = con ? CUERO : PIEL
  c.tubo([[0, 0, -0.014], [0, 0, 0.0], [0, 0, 0.022], [0, 0, largo]], [0.0235 + g, 0.0262 + g, 0.0272 + g, 0.034 + g], [0.0155 + g, 0.0172 + g, 0.0188 + g, 0.029 + g], { n: 20, pasos: 9, frente: [1, 0, 0], col, inf, w, punta: [1, 0] })
  if (con) { const t = tono(A.cGuantes, 0.62); c.tubo([[0, 0, 0.006], [0, 0, 0.0165]], 0.0296, 0.0207, { n: 20, frente: [1, 0, 0], col: t, inf, w, punta: [0.12, 0.12] }); c.bola([0.0212, 0.004, 0.0112], [0.0028, 0.0052, 0.0044], { nu: 8, nv: 5, col: '#8d8478', inf: METAL, w }) }
  if (M) c.mover(ini, M); return c
}
const telaManga = (A) => (['campera', 'corta'].includes(A.abrigo) ? A.cAbrigo : A.cCamisa)
/** Cuadros de una camisa: a lo largo y a lo ancho, en franjas */
const cuadros = (A, a, b) => { const f = (q) => { const m = ((Math.floor(q) % 4) + 4) % 4; return m === 0 ? 1 : m === 2 ? 0.45 : 0 }, k = f(a), j = f(b); return mezcla(tono(A.cCamisa, 1 - 0.12 * (k + j)), A.cuadros, 0.42 * (k + j)) }
/** En primera persona el lente achica lo que está cerca del borde: mano y brazo van más robustos. El físico elegido también cuenta. */
const GMANO = 1.36, GBRAZO = 1.54
/** Mano y manga en primera persona. lado: 1 derecha, -1 izquierda. */
export function manoPropia(A, pose = 'puño') { const c = new Costura(); coserMano(c, A, 1, { pose }); c.mover([0, 0], new T.Matrix4().makeScale(GMANO, GMANO, GMANO)); return c }
/** Punto de la mano donde nace la manga */
const munecaDe = (lado) => [MUNECA[0] * lado * GMANO, MUNECA[1], MUNECA[2] * GMANO]
export function mangaPropia(A) { // la derecha: sale de la muñeca (origen) hacia +z; el ancho de la muñeca va en y
  const c = new Costura(), t = telaManga(A), P = [[0, 0, 0.036], [0, 0, 0.11], [0, 0.002, 0.23], [0, 0, 0.38], [0, -0.004, 0.86]], frente = [1, 0, 0], tela = A.cuadros && A.abrigo !== 'corta' ? (q, g) => cuadros(A, q * 30, g / 6.2832 * 20) : t
  if (A.mangas === 'arremangadas') { // antebrazo al aire y la manga doblada cerca del codo
    const piel = (q, g) => mezcla(mezcla(A.piel, '#a8402c', 0.08 + 0.1 * Math.max(0, Math.sin(g))), '#2a1c12', 0.3 * suave(0.1, 0.6, ruido(Math.cos(g) * 2, Math.sin(g) * 2, q * 14))); coserAntebrazo(c, A, {})
    c.tubo([[0, 0, 0.02], [0, 0, 0.07], [0, 0.002, 0.16], [0, 0.001, 0.26], [0, 0, 0.34]], [0.028, 0.034, 0.043, 0.048, 0.049], [0.021, 0.029, 0.041, 0.047, 0.048], { n: 24, pasos: 22, frente, col: piel, inf: PIEL, punta: [0, 0], bulto: (g, q) => 1 + 0.035 * Math.sin(g * 3 + 0.6) * Math.sin(q * PI) })
    if (A.guantes === 'gruesos') { c.tubo([[0, 0, 0.004], [0, 0, 0.03], [0, 0, 0.1]], [0.031, 0.036, 0.049], [0.0225, 0.0295, 0.046], { n: 24, pasos: 8, frente, col: A.cGuantes, inf: CUERO, punta: [0, 0] }); c.tubo([[0, 0, 0.092], [0, 0, 0.104]], 0.0508, 0.0478, { n: 24, frente, col: tono(A.cGuantes, 0.6), inf: CUERO, punta: [0.12, 0.3] }) } // puño ancho
    for (const [z, k, q] of [[0.262, 0.062, 0.8], [0.284, 0.065, 0.92], [0.31, 0.066, 0.74]]) c.tubo([[0, 0, z - 0.012], [0, 0, z], [0, 0, z + 0.014]], [k * 0.94, k, k * 0.96], [k * 0.9, k * 0.96, k * 0.93], { n: 24, pasos: 4, frente, col: tono(t, q), inf: TELA, punta: [0.2, 0.2], bulto: (g) => 1 + 0.02 * Math.sin(g * 5 + z * 90) }); c.tubo([[0, 0, 0.3], [0, 0, 0.5], [0, 0, 0.86]], [0.062, 0.066, 0.074], [0.06, 0.064, 0.072], { n: 20, pasos: 8, frente, col: tela, inf: TELA, punta: [0, 0] })
  } else { coserAntebrazo(c, A, {})
    c.tubo(P, [0.039, 0.045, 0.056, 0.062, 0.074], [0.034, 0.041, 0.053, 0.06, 0.072], { n: 24, pasos: 34, frente, col: tela, inf: TELA, punta: [0, 0], bulto: (g, q) => 1 + 0.055 * Math.sin(q * 34 + Math.sin(g + 1) * 2.4) * suave(0.02, 0.2, q) + 0.05 * ruido(Math.cos(g) * 2, Math.sin(g) * 2, q * 9) })
    c.tubo([[0, 0, 0.026], [0, 0, 0.033], [0, 0, 0.072]], [0.0395, 0.0415, 0.044], [0.0335, 0.0355, 0.0385], { n: 24, pasos: 3, frente, col: tono(t, 0.8), inf: TELA, punta: [0, 0] }); c.tubo([[0, 0, 0.069], [0, 0, 0.0745]], 0.0452, 0.0398, { n: 24, frente, col: tono(t, 0.55), inf: TELA, punta: [0, 0] })
    c.bola([0.0385, 0.022, 0.05], [0.004, 0.0068, 0.0068], { nu: 9, nv: 5, col: '#a08c63', inf: METAL }); c.pano((g, v, o) => { const r = mix(0.0395, 0.028, v); return V(Math.cos(g) * r * 0.86, Math.sin(g) * r, 0.0262 + v * 0.016 + o) }, [PI, -PI, 24], [0, 1, 1], { col: tono(t, 0.3), w: null })
    if (A.abrigo === 'corta') c.tubo([[0, 0, 0.15], [0, 0.001, 0.19]], [0.0535, 0.0565], [0.05, 0.053], { n: 24, pasos: 2, frente, col: A.franja, inf: TELA, punta: [0, 0] }) }
  const k = GBRAZO * mix(1, CUERPOS[A.cuerpo].m, 0.5); c.mover([0, 0], new T.Matrix4().makeScale(k, k, 1.16)); return c
}

/* ---------- Cuerpo ---------- */
const CUERPOS = { medio: { h: 1, p: 1, c: 1, q: 1, m: 1 }, menudo: { h: 0.86, p: 0.92, c: 0.85, q: 0.98, m: 0.83 }, fornido: { h: 1.12, p: 1.1, c: 1.04, q: 1.02, m: 1.14 }, curvo: { h: 0.93, p: 1.06, c: 0.9, q: 1.1, m: 0.95 }, robusta: { h: 0.93, p: 1.06, c: 1.03, q: 1.14, m: 0.97 }, herrero: { h: 1.15, p: 1.15, c: 1.13, q: 1.04, m: 1.24 }, flaco: { h: 0.97, p: 0.9, c: 0.88, q: 0.93, m: 0.86 } }
const ANG = 0.3, DIR = [Math.sin(ANG), -Math.cos(ANG)], CAB = [0, 1.628, 0.006], ESC_CAB = 1.05

/** Devuelve lo cosido, los huesos y las dos manos derechas (suelta y cerrada), que van aparte */
export function coserCuerpo(A) {
  const B = CUERPOS[A.cuerpo], F = A.cara, [nLar, nAn] = A.nariz, xh = 0.17 * B.h, hom = [xh, 1.39, -0.008], cod = [xh + DIR[0] * 0.28, 1.39 + DIR[1] * 0.28, -0.012], mun = [xh + DIR[0] * 0.53, 1.39 + DIR[1] * 0.53, 0], xc = 0.092 * B.q
  const def = [['cadera', null, [0, 0.96, 0]], ['pecho', 'cadera', [0, 1.14, 0]], ['cabeza', 'pecho', [0, 1.5, -0.006]]]
  for (const [l, s] of [['I', 1], ['D', -1]]) def.push(['brazo' + l, 'pecho', [hom[0] * s, hom[1], hom[2]]], ['ante' + l, 'brazo' + l, [cod[0] * s, cod[1], cod[2]]], ['mano' + l, 'ante' + l, [mun[0] * s, mun[1], mun[2]]], ['muslo' + l, 'cadera', [xc * s, 0.92, 0]], ['pierna' + l, 'muslo' + l, [(xc + 0.006) * s, 0.5, 0.008]], ['pie' + l, 'pierna' + l, [(xc + 0.01) * s, 0.09, -0.012]])
  const pos = {}, ind = {}; def.forEach(([n, , p], i) => { pos[n] = p; ind[n] = i }); const c = new Costura(ind), manos = ['I', 'D'].flatMap((l) => ['abierta', 'cerrada'].map((p) => [`mano ${l === 'I' ? 'izquierda' : 'derecha'} ${p}`, new Costura(ind), p === 'cerrada'])), cab = [['cabeza', 1]]
  const campera = A.abrigo === 'campera', jard = A.abrigo === 'jardinero', corta = A.abrigo === 'corta', delantal = A.abrigo === 'delantal', manga = telaManga(A), pant = jard ? A.cAbrigo : A.cPantalon

  /* Torso */
  const Y = [0.79, 0.9, 1.0, 1.1, 1.22, 1.32, 1.4, 1.445, 1.485], An = [0.18, 0.168, 0.153, 0.152, 0.17, 0.186, 0.182, 0.14, 0.072], Fr = [0.128, 0.118, 0.112, 0.114, 0.13, 0.13, 0.105, 0.078, 0.062], At = [0.13, 0.124, 0.108, 0.106, 0.114, 0.118, 0.104, 0.082, 0.066], Zc = [0, 0, 0.003, 0.004, 0.004, 0, -0.008, -0.012, -0.012]
  const enY = (y) => { let i = 0; while (i < Y.length - 2 && y > Y[i + 1]) i++; return (i + lim((y - Y[i]) / (Y[i + 1] - Y[i]))) / (Y.length - 1) }
  const ancho = (y) => { const h = mix(B.h, 1, suave(1.42, 1.47, y)), k = y < 1.05 ? mix(B.q, B.c, suave(0.9, 1.04, y)) : mix(B.c, h, suave(1.08, 1.28, y)); return k }
  const torso = (g, y, o = 0) => {
    const t = enY(y), k = ancho(y), s = Math.sin(g), z = Math.cos(g), n = (Math.abs(s) ** 2.5 + Math.abs(z) ** 2.5) ** (-1 / 2.5), pe = mix(1, B.p, suave(1.05, 1.25, y)) * mix(1, k, 0.45)
    const pan = B.c > 1.1 ? 0.045 * Math.exp(-(((y - 1.06) / 0.11) ** 2)) * Math.max(0, z) : 0, busto = A.busto ? A.busto * Math.exp(-(((y - 1.27) / 0.065) ** 2) - ((Math.abs(g) - 0.55) / 0.42) ** 2) : 0
    return V(s * n * (curva(An, t) * k + o), y, curva(Zc, t) + z * n * ((z > 0 ? curva(Fr, t) : curva(At, t)) * pe + o + pan + busto))
  }
  const pT = (q) => { const p = suave(0.98, 1.2, q.y), b = suave(0.12, 0.2, Math.abs(q.x)) * suave(1.26, 1.4, q.y) * 0.45, n = 'brazo' + (q.x > 0 ? 'I' : 'D'); return [['cadera', (1 - p) * (1 - b)], ['pecho', p * (1 - b)], [n, b]] }
  const arruga = (g, y, k = 1) => k * (0.0045 * Math.sin(y * 58 + Math.sin(g * 2) * 3) * suave(1.18, 1.02, y) * suave(0.86, 0.95, y) + 0.004 * ruido(Math.sin(g) * 3, y * 13, Math.cos(g) * 3))
  const paño = (f, o = 0) => (g, y, d) => torso(g, y, d + (f ? arruga(g, y, f) : 0) + o)
  const placa = (g0, g1, y0, y1, o, esp, col, inf = TELA, n = 3, m = 2) => c.pano(paño(0, o), [g0, g1, n], [y0, y1, m], { grosor: esp, base: -0.006, col, inf, w: pT }), boton = (g, y, o, r = 0.0085, col = '#a08c63') => { const p = torso(g, y, o); c.bola([p.x, p.y, p.z], [r, r, r * 0.55], { nu: 8, nv: 5, col, inf: METAL, w: pT }) }
  /** Costura a la vista: hilos cortos a lo largo de una línea. p(t): el lugar, de 0 a 1 */
  const puntadas = (p, n, col, w = pT, k = 1.5) => { const hilo = tono(col, k); for (let i = 0; i < n; i++) { const a = p((i + 0.2) / n), b = p((i + 0.8) / n); c.tubo([a.toArray(), b.toArray()], 0.00095, 0.0007, { n: 3, frente: [0.2, 0.3, 1], col: hilo, w, porLugar: true, punta: [0, 0] }) } }
  const marco = (p, [u0, u1], [v0, v1], n, col, w, k) => { const du = (u1 - u0) * 0.08, dv = (v1 - v0) * 0.1; puntadas((t) => p(mix(u0 + du, u1 - du, t), v0 + dv, 0), n, col, w, k); for (const u of [u0 + du, u1 - du]) puntadas((t) => p(u, mix(v0 + dv, v1 - dv, t), 0), Math.round(n * 0.8), col, w, k) }
  const vuelta = [-PI, PI, 48], cinto = (y, h, o, col, inf = CUERO) => c.pano(paño(0, o), vuelta, [y - h / 2, y + h / 2, 1], { grosor: 0.005, base: -0.014, col, inf, w: pT })
  /** Correa: una tira plana por una lista de lugares, siempre acostada sobre el cuerpo */
  const correa = (P, medio, esp, col, inf, w, n = 30) => { const C = new T.CatmullRomCurve3(P.map((q) => (q.isVector3 ? q : V(...q)))), F = Array.from({ length: n + 1 }, (_, i) => { const t = i / n, p = C.getPoint(t), d = C.getTangent(t), m = V(p.x * mix(1, 0.25, suave(1.38, 1.46, p.y)), p.y > 1.38 ? (p.y - 1.38) * 2.2 : 0, p.z + 0.01); m.addScaledVector(d, -m.dot(d)).normalize(); return { p, m, l: d.cross(m).normalize() } }), en = (u, t, o) => { const q = F[Math.round(t * n)]; return q.p.clone().addScaledVector(q.l, u * medio).addScaledVector(q.m, o) }
    const wq = typeof w === 'function' ? (q) => { let b = 9, k = 0; for (let i = 0; i <= n; i++) { const d = F[i].p.distanceToSquared(q); if (d < b) { b = d; k = i } } return w(k / n) } : w; c.pano(en, [-1, 1, 2], [0, 1, n], { grosor: esp, base: -esp, fondo: true, col, inf, w: wq }); for (const u of [-0.78, 0.78]) for (let i = 0; i < n; i++) c.tubo([en(u, i / n, esp + 0.0002).lerp(en(u, (i + 1) / n, esp + 0.0002), 0.2).toArray(), en(u, i / n, esp + 0.0002).lerp(en(u, (i + 1) / n, esp + 0.0002), 0.75).toArray()], 0.0009, 0.0006, { n: 3, frente: [0.2, 0.3, 1], col: tono(col, 1.9), w: wq, porLugar: true, punta: [0, 0] }) }
  const wTira = (t) => { const k = 0.85 * suave(0.72, 1, t); return [['pecho', 1 - k], ['cadera', k]] } // los tiradores van del pecho a la cintura
  if (campera) {
    c.pano(paño(1, 0.012), vuelta, [0.8, 1.478, 20], { grosor: 0.004, col: A.cAbrigo, w: pT })
    c.pano(paño(0, 0.016), [-0.16, 0.13, 3], [0.803, 1.44, 14], { grosor: 0.007, col: tono(A.cAbrigo, 0.84), w: pT }) // tapeta
    c.pano(paño(0, 0.012), vuelta, [0.795, 0.822, 1], { grosor: 0.0065, col: tono(A.cAbrigo, 0.72), w: pT })
    for (let i = 0; i < 5; i++) { const p = torso(-0.02, 0.9 + i * 0.118, 0.026); c.bola([p.x, p.y, p.z], [0.0105, 0.0105, 0.005], { nu: 8, nv: 5, col: '#a08c63', inf: METAL, w: pT }) }
    for (const s of [-1, 1]) { // bolsillos con tapa
      const b = (a, d, y0, y1, o, k, n = 4) => c.pano(paño(0, 0.014), s > 0 ? [a, d, n] : [-d, -a, n], [y0, y1, 3], { grosor: o, col: tono(A.cAbrigo, k), w: pT })
      b(0.35, 0.92, 0.86, 0.965, 0.008, 0.92); b(0.33, 0.94, 0.95, 0.985, 0.013, 0.74); b(0.36, 0.8, 1.25, 1.325, 0.007, 0.92); b(0.34, 0.82, 1.315, 1.345, 0.0115, 0.74)
      const p = torso(s * 0.58, 1.328, 0.03); c.bola([p.x, p.y, p.z], [0.0065, 0.0065, 0.004], { nu: 6, nv: 4, col: '#a08c63', inf: METAL, w: pT })
    }
  } else {
    c.pano((g, y, d) => torso(g, y, d + arruga(g, y) + 0.005 - 0.024 * suave(1.03, 1.005, y)), [-PI, PI, A.cuadros ? 48 : 36], [0.9, 1.478, A.cuadros ? 30 : 24], { grosor: 0.003, col: A.cuadros ? (g, y) => cuadros(A, (g + PI) / (2 * PI) * 48, (y - 0.9) / 0.578 * 30) : A.cCamisa, w: pT })
    for (const s of [-1, 1]) if (!jard && !delantal && !corta) { marco(paño(0, 0.0145), s > 0 ? [0.42, 0.86] : [-0.86, -0.42], [1.235, 1.31], 9, A.cCamisa, pT, 0.55); placa(...(s > 0 ? [0.42, 0.86] : [-0.86, -0.42]), 1.235, 1.325, 0.009, 0.004, tono(A.cCamisa, 0.9), TELA, 4, 3); placa(...(s > 0 ? [0.4, 0.88] : [-0.88, -0.4]), 1.31, 1.335, 0.0115, 0.004, tono(A.cCamisa, 0.76), TELA, 4, 1) }
    c.pano(paño(0, 0.008), [-0.12, 0.12, 2], [1.0, 1.44, 8], { grosor: 0.004, col: tono(A.cCamisa, 0.86), w: pT }); for (let i = 0; i < 5; i++) { const p = torso(0, 1.05 + i * 0.09, 0.014); c.bola([p.x, p.y, p.z], [0.0065, 0.0065, 0.003], { nu: 6, nv: 4, col: '#6b5a44', inf: CUERO, w: pT }) }
  }
  if (A.abrigo === 'chaleco') {
    const reg = (g, y) => Math.min(Math.abs(g) + 0.03 - Math.max(0, y - 1.1) * 1.75, Math.max((1.235 - y) * 6, Math.abs(Math.abs(g) - PI / 2) - 0.32 - Math.max(0, y - 1.24) * 1.2)), V_ = (o) => paño(0.5, o)
    c.recorte(V_(0.013), [-PI, PI, 44], [0.86, 1.452, 24], reg, { grosor: () => 0.007, base: -0.008, w: pT, col: () => A.cAbrigo }); c.recorte(V_(0.013), [-PI, PI, 60], [0.86, 1.452, 30], (g, y) => Math.min(reg(g, y), 0.075 - reg(g, y)), { grosor: () => 0.0095, base: null, w: pT, col: () => tono(A.cAbrigo, 0.7) })
    c.pano(V_(0.013), vuelta, [0.856, 0.88, 1], { grosor: 0.01, base: -0.008, w: pT, col: tono(A.cAbrigo, 0.7) })
    for (let i = 0; i < 4; i++) { const p = torso(-0.1, 0.92 + i * 0.066, 0.024); c.bola([p.x, p.y, p.z], [0.0085, 0.0085, 0.0045], { nu: 8, nv: 5, col: '#a08c63', inf: METAL, w: pT }) }
    for (const s of [-1, 1]) { c.pano(paño(0, 0.018), s > 0 ? [0.42, 0.85, 3] : [-0.85, -0.42, 3], [0.945, 1.0, 2], { grosor: 0.006, col: tono(A.cAbrigo, 0.9), w: pT }); c.pano(paño(0, 0.018), s > 0 ? [0.4, 0.87, 3] : [-0.87, -0.4, 3], [0.995, 1.012, 1], { grosor: 0.009, col: tono(A.cAbrigo, 0.62), w: pT }) }
    c.tubo([[torso(-0.12, 0.95, 0.027).x, 0.95, torso(-0.12, 0.95, 0.027).z], [torso(0.25, 0.92, 0.03).x, 0.925, torso(0.25, 0.92, 0.03).z], [torso(0.6, 1.0, 0.027).x, 1.0, torso(0.6, 1.0, 0.027).z]], 0.0028, 0.0028, { n: 5, pasos: 8, col: '#c39b4c', inf: METAL, w: [['cadera', 0.7], ['pecho', 0.3]] })
  }
  if (jard) {
    marco(paño(0, 0.0275), [-0.34, 0.34], [1.12, 1.215], 14, A.cAbrigo, pT, 2.4); for (const y of [1.263, 1.038]) puntadas((t) => torso(mix(-0.7, 0.7, t), y, 0.0225), 34, A.cAbrigo, pT, 2.4); for (const u of [-0.69, 0.69]) puntadas((t) => torso(u, mix(1.05, 1.26, t), 0.0222), 22, A.cAbrigo, pT, 2.4) // hilo claro, como en la ropa de trabajo
    c.pano(paño(0.3, 0.012), vuelta, [0.968, 1.045, 3], { grosor: 0.006, col: A.cAbrigo, w: pT }); c.pano(paño(0.2, 0.014), [-0.72, 0.72, 10], [1.03, 1.29, 8], { grosor: 0.007, base: -0.01, col: A.cAbrigo, w: pT }); c.pano(paño(0, 0.019), [-0.74, 0.74, 10], [1.268, 1.294, 1], { grosor: 0.005, col: tono(A.cAbrigo, 0.7), w: pT })
    c.pano(paño(0, 0.02), [-0.34, 0.34, 5], [1.12, 1.215, 3], { grosor: 0.006, col: tono(A.cAbrigo, 0.88), w: pT }); c.pano(paño(0, 0.02), [-0.36, 0.36, 5], [1.205, 1.225, 1], { grosor: 0.009, col: tono(A.cAbrigo, 0.66), w: pT })
    for (const s of [-1, 1]) { // tiradores por encima del hombro
      const a = torso(s * 0.55, 1.275, 0.022), P = [a, torso(s * 0.56, 1.36, 0.02), torso(s * 0.72, 1.425, 0.02), V(s * 0.093, 1.468, -0.012), torso(s * (PI - 0.62), 1.42, 0.018), torso(s * (PI - 0.45), 1.3, 0.016), torso(s * (PI - 0.25), 1.04, 0.022)].map((q) => q.toArray())
      correa(P, 0.0175, 0.0026, tono(A.cAbrigo, 0.82), TELA, wTira); c.pano((u, v, o) => torso(s * 0.55 + u, v, 0.027 + o), [-0.09, 0.09, 2], [1.262, 1.29, 1], { grosor: 0.005, col: '#a08c63', inf: METAL, w: pT }) }
  }
  if (corta) { // campera corta y abierta, con cierre, una franja clara y elástico abajo
    const ab = (y) => 0.34 - 0.1 * suave(1.0, 1.3, y) + 0.1 * suave(1.36, 1.47, y), lado = (o) => (q, y, d) => { const g = ab(y) + (2 * PI - 2 * ab(y)) * q; return torso(g > PI ? g - 2 * PI : g, y, d + arruga(g, y, 1.2) + o) }
    c.pano(lado(0.016), [0, 1, 40], [1.0, 1.478, 20], { grosor: 0.006, base: -0.012, col: (q, y) => (y > 1.17 && y < 1.205 ? A.franja : A.cAbrigo), w: pT }); c.pano(lado(0.02), [0, 1, 40], [0.985, 1.028, 2], { grosor: 0.007, base: -0.016, col: (q) => tono(A.cAbrigo, Math.floor(q * 40) % 2 ? 0.62 : 0.74), w: pT })
    for (const s of [-1, 1]) { const q = s > 0 ? [0, 0.011] : [0.989, 1]; c.pano(lado(0.0205), [...q, 1], [1.0, 1.46, 52], { grosor: 0.005, col: (g, y) => (Math.floor(y * 113) % 2 ? '#8d8478' : '#5e574e'), inf: METAL, w: pT }); placa(...(s > 0 ? [0.6, 1.05] : [-1.05, -0.6]), 1.05, 1.145, 0.022, 0.006, tono(A.cAbrigo, 0.9), TELA, 4, 3); placa(...(s > 0 ? [0.58, 1.07] : [-1.07, -0.58]), 1.128, 1.155, 0.026, 0.006, tono(A.cAbrigo, 0.68), TELA, 4, 1); boton(s * 0.82, 1.139, 0.035); marco(paño(0, 0.0285), s > 0 ? [0.6, 1.05] : [-1.05, -0.6], [1.05, 1.13], 11, A.cAbrigo, pT, 0.5); puntadas((t) => torso(s * mix(0.42, 1.1, t), 1.2 + 0.02 * t, 0.0225), 1, A.cAbrigo) }
    for (const s of [-1, 1]) c.pano((u, v, o) => torso(s * (0.3 + 0.34 * v * (1 - 0.35 * u)), 1.28 + 0.185 * u, 0.026 + 0.006 * Math.sin(v * PI) + o), [0, 1, 6], s > 0 ? [1, 0, 3] : [0, 1, 3], { grosor: 0.005, base: -0.004, col: tono(A.cAbrigo, 0.78), w: pT })
  }
  if (A.bandolera) { // correa cruzada, bolso y planos enrollados
    const hb = V(0.1 * B.h, 1.494, -0.012), P = [[0.76, 1.432], [0.66, 1.37], [0.5, 1.315], [0.33, 1.265], [0.08, 1.2], [-0.35, 1.1], [-0.95, 0.99], [-1.5, 0.945], [-2.0, 0.945]].map(([g, y]) => torso(g, y, 0.036 + 0.014 * suave(1.2, 1.28, y) * suave(1.44, 1.35, y))), Q = [[PI - 0.8, 1.425], [PI - 0.4, 1.3], [-PI + 0.3, 1.14], [-PI + 0.75, 1.02], [-2.1, 0.95]].map(([g, y]) => torso(g, y, 0.034)), cu = A.bandolera, x = -torso(PI / 2, 0.9, 0.075).x, bo = [['cadera', 1]]
    for (const L of [P, Q]) correa([hb, ...L], 0.0175, 0.0028, tono(cu, 0.8), CUERO, (t) => [['pecho', 1 - suave(0.6, 1, t)], ['cadera', suave(0.6, 1, t)]], 34); c.bola(torso(0.2, 1.235, 0.052).toArray(), [0.021, 0.015, 0.006], { nu: 8, nv: 4, col: '#a08c63', inf: METAL, w: pT })
    const ini = c.marca(); c.tubo([[x, 0.93, 0.01], [x, 0.735, 0.01]], [0.045, 0.05], [0.115, 0.12], { n: 16, pasos: 5, col: cu, inf: CUERO, w: bo, cuadrado: 5, punta: [0.15, 0.2] }); c.pano((u, v, o) => V(x - Math.sin(Math.min(1, v * 2.4) * PI * 0.5) * 0.054 - o, 0.946 - Math.max(0, v - 0.3) * 0.17, 0.01 + u * 0.122), [-1, 1, 6], [1, 0, 8], { grosor: 0.005, base: -0.003, col: tono(cu, 0.78), inf: CUERO, w: bo }); c.bola([x - 0.06, 0.838, 0.01], [0.006, 0.013, 0.011], { nu: 8, nv: 5, col: '#a08c63', inf: METAL, w: bo })
    for (const [dx, dz, h, k] of [[0.006, -0.06, 0.13, 1], [0.012, -0.022, 0.09, 0.88], [-0.004, 0.02, 0.11, 0.94]]) { c.tubo([[x + dx, 0.9, 0.01 + dz], [x + dx - 0.008, 0.95 + h, 0.01 + dz * 1.15]], 0.0165, 0.0165, { n: 10, pasos: 2, col: tono('#d8c9a0', k), w: bo, punta: [0, 0.05] }); c.tubo([[x + dx - 0.004, 0.94 + h * 0.55, 0.01 + dz * 1.09], [x + dx - 0.005, 0.95 + h * 0.6, 0.01 + dz * 1.1]], 0.0178, 0.0178, { n: 10, col: '#7a2f24', w: bo, punta: [0, 0] }) }
    c.mover(ini, new T.Matrix4().makeTranslation(0.006, 0, 0.05).multiply(new T.Matrix4().makeRotationY(-0.95)))
  }
  if (delantal) { // cuero grueso del pecho a las rodillas, con tiradores, remaches, bolsillo y un martillo
    const d = A.cAbrigo, cuero = (u, v) => tono(d, 0.94 + 0.05 * ruido(u * 3, v * 9, 2)), an = (y) => mix(0.98, 0.5, suave(1.06, 1.3, y)), pecho = (u, y, o) => torso(u * an(y), y, 0.018 + o + arruga(u, y, 0.3)), cae = (u, y, o) => { const p = torso(u * 0.98, 0.93, 0.018), k = suave(0.95, 0.5, y); return V(p.x * (1 + 0.1 * k), y, p.z + 0.03 * k + 0.009 * k * Math.sin(u * 7 + 1) + o) }
    // La falda acompaña a cada pierna por su lado: así el muslo no la atraviesa al correr ni al agacharse
    const wCae = (q) => { const k = suave(0.945, 0.8, q.y), z = suave(-0.075, 0.075, q.x); return [['cadera', 1 - k], ['musloI', k * z], ['musloD', k * (1 - z)]] }
    c.pano(pecho, [-1, 1, 16], [0.94, 1.33, 12], { grosor: 0.006, base: -0.008, col: cuero, inf: CUERO, w: pT }); c.pano(cae, [-1, 1, 16], [0.5, 0.945, 12], { grosor: 0.006, base: -0.003, fondo: true, col: cuero, inf: CUERO, w: wCae })
    c.pano((u, y, o) => pecho(u, y, 0.006 + o), [-1, 1, 14], [1.3, 1.336, 1], { grosor: 0.005, col: tono(d, 0.62), inf: CUERO, w: pT }); c.pano((u, y, o) => cae(u, y, 0.006 + o), [-0.98, 0.98, 14], [0.5, 0.525, 1], { grosor: 0.004, col: tono(d, 0.62), inf: CUERO, w: wCae })
    c.pano(paño(0, 0.027), vuelta, [0.985, 1.018, 1], { grosor: 0.006, col: tono(d, 0.55), inf: CUERO, w: pT }); placa(-0.16, 0.16, 0.978, 1.025, 0.033, 0.007, '#a08c63', METAL); placa(-0.1, 0.1, 0.988, 1.015, 0.037, 0.006, tono(d, 0.5), CUERO)
    c.pano((u, y, o) => pecho(u, y, 0.012 + o), [-0.42, 0.42, 7], [1.12, 1.225, 4], { grosor: 0.006, col: tono(d, 0.66), inf: CUERO, w: pT }); marco((u, y) => pecho(u, y, 0.0185), [-0.42, 0.42], [1.12, 1.205], 14, d, pT, 2.2); for (const s of [-1, 1]) { puntadas((t) => pecho(s * 0.94, mix(0.96, 1.29, t), 0.0075), 30, d, pT, 2.2); puntadas((t) => cae(s * 0.95, mix(0.53, 0.93, t), 0.0075), 34, d, wCae, 2.2) }; c.pano((u, y, o) => pecho(u, y, 0.018 + o), [-0.44, 0.44, 7], [1.205, 1.232, 1], { grosor: 0.004, col: tono(d, 0.48), inf: CUERO, w: pT }); for (const [u, y] of [[-0.4, 1.13], [0.4, 1.13], [-0.4, 1.215], [0.4, 1.215], [-0.88, 1.315], [0.88, 1.315]]) c.bola(pecho(u, y, 0.026).toArray(), [0.0065, 0.0065, 0.004], { nu: 7, nv: 4, col: '#b08a4a', inf: METAL, w: pT })
    for (const s of [-1, 1]) correa([pecho(s * 0.86, 1.31, 0.01), torso(s * 0.52, 1.38, 0.018), torso(s * 0.72, 1.43, 0.018), V(s * 0.093, 1.472, -0.012), torso(s * (PI - 0.62), 1.42, 0.016), torso(s * (PI - 0.2), 1.25, 0.014), torso(s * -(PI - 0.35), 1.01, 0.024)], 0.0185, 0.003, tono(d, 0.72), CUERO, wTira, 34)
    const m = torso(-1.32, 0.95, 0.045), wm = [['cadera', 1]]; c.tubo([[m.x, 0.99, m.z], [m.x - 0.004, 0.72, m.z + 0.012]], 0.0115, 0.0115, { n: 8, pasos: 3, col: '#8a5f36', w: wm }); c.tubo([[m.x, 1.0, m.z - 0.052], [m.x, 1.002, m.z + 0.046]], [0.021, 0.0185], [0.021, 0.0185], { n: 8, pasos: 2, frente: [0, 1, 0], col: '#7d8086', inf: METAL, w: wm, cuadrado: 4, punta: [0.2, 0.2] }); c.tubo([[m.x + 0.004, 0.965, m.z - 0.022], [m.x - 0.02, 0.945, m.z], [m.x + 0.004, 0.965, m.z + 0.022]], 0.004, 0.012, { n: 6, pasos: 6, frente: [0, 1, 0], col: tono(d, 0.6), inf: CUERO, w: wm })
  }
  if (jard) { // lápiz y libreta en el peto, cinturón y una cartuchera
    const a = torso(0.12, 1.2, 0.034), p = [['pecho', 1]], b = -torso(PI / 2, 0.97, 0.05).x, bo = [['cadera', 1]]; c.tubo([[a.x, 1.17, a.z], [a.x + 0.004, 1.262, a.z + 0.001]], 0.0052, 0.0052, { n: 6, col: '#c9862a', w: p, punta: [0, 0.2] }); c.tubo([[a.x + 0.004, 1.262, a.z + 0.001], [a.x + 0.0048, 1.274, a.z + 0.001]], [0.005, 0.001], [0.005, 0.001], { n: 6, col: '#d8c9a0', w: p, punta: [0, 0] }); c.pano((u, y, o) => { const q = torso(-0.13 + u, y, 0.03); q.z += o; return q }, [-0.13, 0.13, 2], [1.16, 1.244, 1], { grosor: 0.009, base: -0.003, fondo: true, col: '#7a2f24', inf: CUERO, w: p }); cinto(1.0, 0.03, 0.0185, '#3b2618'); placa(-0.17, 0.17, 0.98, 1.02, 0.028, 0.006, '#a08c63', METAL)
    const ini = c.marca(); c.tubo([[b, 0.995, 0.03], [b, 0.87, 0.03]], [0.03, 0.036], [0.058, 0.062], { n: 14, pasos: 4, col: '#6a4630', inf: CUERO, w: bo, cuadrado: 4.5, punta: [0.1, 0.25] }); c.tubo([[b - 0.004, 1.004, 0.03], [b - 0.004, 0.955, 0.03]], [0.031, 0.036], [0.061, 0.064], { n: 14, pasos: 2, col: '#523422', inf: CUERO, w: bo, cuadrado: 4.5, punta: [0.1, 0] }); c.bola([b - 0.041, 0.962, 0.03], [0.005, 0.009, 0.009], { nu: 7, nv: 4, col: '#a08c63', inf: METAL, w: bo }); c.mover(ini, new T.Matrix4().makeTranslation(0.016, 0, 0.07).multiply(new T.Matrix4().makeRotationY(-1.05)))
  }
  if (!jard && !delantal && A.abrigo !== 'chaleco') { cinto(campera ? 1.03 : 0.99, 0.034, campera ? 0.02 : 0.012, '#3b2618'); if (campera) { c.pano(paño(0, 0.026), [-0.2, 0.2, 3], [1.008, 1.052, 1], { grosor: 0.007, col: '#a08c63', inf: METAL, w: pT }); c.pano(paño(0, 0.03), [-0.13, 0.13, 2], [1.018, 1.042, 1], { grosor: 0.005, col: '#3b2618', inf: CUERO, w: pT }) } }
  // Cuello de la ropa: banda y solapas
  const cRopa = campera || corta ? A.cAbrigo : A.cCamisa, rc = Math.max(0.066, 0.0555 * mix(1, B.m, 0.65) + 0.007) + (A.cuello === 'panuelo' ? 0.009 : 0), piel_ = cuelloDe(0.0515 * mix(1, B.m, 0.65), A.barba !== 'nada'), rCuello = (g, y) => { let r = 0.13; for (let i = 0; i < 50; i++) { const d = piel_(Math.abs(Math.sin(g) * r) / ESC_CAB, (y - CAB[1]) / ESC_CAB, (-0.012 + Math.cos(g) * r - CAB[2]) / ESC_CAB) * ESC_CAB; if (d < 0.0002) break; r -= d * 0.9 } return r }, gira = (g) => (g > PI ? 2 * PI - g : g)
  // De una pieza: sube pegado al cuello, dobla y cae hasta apoyarse en los hombros; adelante abre en dos puntas
  const PR = [0, 0.001, 0.004, 0.0095, 0.018, 0.03, 0.042, 0.05], PH = [-0.03, -0.012, 0.004, 0.009, 0.005, -0.008, -0.022, -0.031], cu = (g, v, o) => { const ab = lim(1 - gira(g) / 1.15) ** 1.2, r = Math.max(rc, rCuello(g, 1.49) + (A.cuello === 'panuelo' ? 0.019 : 0.005)) + curva(PR, v) * (1 + 0.55 * ab) + o * (v < 0.35 ? -0.4 : 0.6), y = 1.5 + curva(PH, v) - ab * (0.04 + 0.034 * v * v) + (v > 0.35 ? o * 0.8 : 0) + 0.0016 * Math.sin(g * 5 + 1) * v; return V(Math.sin(g) * r * 1.07, y, -0.012 + Math.cos(g) * r * 1.02 + 0.012 * ab * v) }
  c.pano(cu, [2 * PI - 0.17, 0.17, 44], [0, 1, 12], { grosor: 0.0032, base: -0.0012, fondo: true, col: (g, v) => tono(cRopa, v > 0.9 ? 0.76 : v > 0.42 ? 0.9 : 0.72), w: [['pecho', 1]] }); puntadas((t) => cu(mix(2 * PI - 0.19, 0.19, t), 0.86, 0.0042), 46, cRopa, [['pecho', 1]])
  if (A.cuello === 'panuelo') { const pañ = [['pecho', 0.8], ['cabeza', 0.2]]
    // Rollo de tela alrededor del cuello, con pliegues que van para el nudo, y adelante el triángulo que cae
    for (const [dy, e, ro] of [[0, 0.0105, 0.004], [-0.011, 0.0115, 0.007]]) c.tubo(Array.from({ length: 33 }, (_, i) => { const g = -PI + i / 32 * 2 * PI, y = 1.506 + dy - 0.03 * Math.max(0, Math.cos(g)) ** 2 + 0.002 * Math.sin(g * 3 + dy * 300), r = rCuello(g, y) + ro; return [Math.sin(g) * r, y, -0.012 + Math.cos(g) * r] }), e * 0.62, e, { n: 12, pasos: 48, frente: [0, 1, 0], col: (t, a) => tono(A.cCuello, 0.9 + 0.12 * Math.sin(a * 3 + t * 40)), w: pañ, bulto: (a, t) => 1 + 0.12 * Math.sin(a * 4 + t * 44) + 0.05 * Math.sin(a * 2 - t * 90), punta: [0, 0] })
    c.bola([0, 1.474, rCuello(0, 1.474) + 0.0], [0.016, 0.013, 0.012], { nu: 12, nv: 8, col: tono(A.cCuello, 0.86), w: pañ }) // el nudo
    const cae = (u, v, o) => { const an = 0.064 * (1 - v) ** 0.85 + 0.002, y = 1.492 - v * 0.122 + 0.024 * u * u * (1 - v), t = torso(u * an * 5, Math.min(1.44, y), 0).z; return V(u * an + 0.004 * v, y, mix(rCuello(0, 1.48) - 0.004, t + 0.027, suave(0, 0.35, v)) + 0.0085 * (1 - u * u) * (1 - v) + 0.0032 * Math.sin(u * 9 + v * 2) * (1 - 0.6 * v) - 0.03 * u * u * (1 - v) + o) }
    c.pano(cae, [-1, 1, 14], [1, 0, 12], { grosor: 0.0022, base: -0.0012, fondo: true, col: (u, v) => tono(A.cCuello, (Math.abs(u) > 0.86 ? 0.74 : 0.96) + 0.07 * Math.sin(u * 9 + v * 2)), w: pañ })
  }


  /* Brazos y manos */
  for (const [l, s] of [['I', 1], ['D', -1]]) {
    const L = (t, d = 0) => [s * (hom[0] + DIR[0] * t), hom[1] + DIR[1] * t, mix(hom[2], 0, t / 0.53) + d], H = (d, h) => [s * (hom[0] - d), hom[1] + h, hom[2]], hB = 'brazo' + l, hA = 'ante' + l, hM = 'mano' + l
    const arrem = A.mangas === 'arremangadas', tela = A.cuadros && !corta && !campera ? (t, a) => cuadros(A, t * 26, a / 6.2832 * 18) : corta ? (t) => (t > 0.4 && t < 0.47 ? A.franja : manga) : manga, w = (t) => { const k = suave(0.42, 0.66, t), p = 0.35 * suave(0.2, 0, t); return [[hB, (1 - k) * (1 - p)], [hA, k], ['pecho', (1 - k) * p]] }, g = B.m * (campera || corta ? 1.08 : 1)
    if (arrem) { // brazo al aire desde el codo
      const f = mix(1, B.m, 0.5); c.tubo([L(0.24, -0.003), L(0.31), L(0.4), L(0.5)], [0.038 * B.m, 0.043 * B.m, 0.036 * B.m, 0.026 * f], [0.041 * B.m, 0.046 * B.m, 0.038 * B.m, 0.027 * f], { n: 18, pasos: 12, col: (t, a) => mezcla(mezcla(A.piel, '#a8402c', 0.12), '#2a1c12', 0.28 * suave(0.1, 0.6, ruido(Math.cos(a) * 2 + s, Math.sin(a) * 2, t * 7))), inf: PIEL, w: (t) => w(0.5 + t * 0.46), punta: [0, 0] })
      c.tubo([H(0.07, 0.012), H(0.022, 0.0), L(0.05), L(0.14), L(0.22, -0.002), L(0.27, -0.004)], [0.02 * g, 0.044 * g, 0.052 * g, 0.054 * g, 0.05 * g, 0.049 * g], [0.028 * g, 0.055 * g, 0.062 * g, 0.061 * g, 0.055 * g, 0.053 * g], { n: 20, pasos: 16, col: tela, w: (t) => w(t * 0.55), bulto: (a, t) => 1 + 0.05 * ruido(Math.cos(a) * 2 + s * 5, Math.sin(a) * 2, t * 6), punta: [1, 0] })
      for (const [t0, k, q] of [[0.255, 1.0, 0.92], [0.275, 1.04, 0.8], [0.294, 1.0, 0.7]]) c.tubo([L(t0 - 0.012), L(t0), L(t0 + 0.012)], [0.05 * g * k, 0.053 * g * k, 0.05 * g * k], [0.054 * g * k, 0.057 * g * k, 0.054 * g * k], { n: 20, pasos: 3, col: tono(manga, q), w: () => w(t0 / 0.52), punta: [0.2, 0.2] })
      if (A.guantes === 'gruesos') { c.tubo([L(0.425), L(0.45), L(0.5), L(0.53)], [0.05 * B.m, 0.045 * B.m, 0.032 * B.m, 0.03], [0.052 * B.m, 0.047 * B.m, 0.032 * B.m, 0.028], { n: 18, pasos: 7, col: A.cGuantes, inf: CUERO, w: [[hA, 1]], punta: [0, 0] }); c.tubo([L(0.421), L(0.434)], 0.0515 * B.m, 0.0535 * B.m, { n: 18, col: tono(A.cGuantes, 0.6), inf: CUERO, w: [[hA, 1]], punta: [0.1, 0.1] }) } // puño ancho del guante
    } else {
    c.tubo([H(0.07, 0.012), H(0.022, 0.0), L(0.05), L(0.16), L(0.28, -0.004), L(0.4), L(0.5)], [0.02 * g, 0.044 * g, 0.052 * g, 0.053 * g, 0.048 * g, 0.045 * g, 0.039 * g], [0.028 * g, 0.055 * g, 0.062 * g, 0.059 * g, 0.052 * g, 0.047 * g, 0.039 * g], { n: 20, pasos: 28, col: tela, w, bulto: (a, t) => 1 + 0.045 * Math.sin(t * 50 + Math.sin(a) * 2.2) * Math.exp(-(((t - 0.55) / 0.13) ** 2)) + 0.03 * Math.sin(t * 38 + Math.cos(a) * 2) * suave(0.75, 0.92, t) + 0.045 * ruido(Math.cos(a) * 2 + s * 5, Math.sin(a) * 2, t * 9), punta: [1, 0] })
    c.tubo([L(0.465), L(0.514), L(0.522)], [0.0455 * g, 0.041 * mix(1, g, 0.6), 0.034], [0.0455 * g, 0.041 * mix(1, g, 0.6), 0.032], { n: 18, pasos: 3, col: tono(manga, 0.78), w: [[hA, 1]], punta: [0, 0.25] })
    }
    if (campera || corta || A.abrigo === 'chaleco') { const q = L(0.285, -0.0475 * g); c.bola(q, [0.031 * g, 0.045, 0.0125], { nu: 14, nv: 6, col: tono(A.cAbrigo, corta ? 0.62 : 1.25), inf: CUERO, w: [[hB, 0.5], [hA, 0.5]] }) } // codera
    // La mano: del marco del puño (antebrazo +z, mango +y) al brazo caído
    const y = V(0, 0, 1), z = V(-DIR[0] * s, -DIR[1], 0), x = y.clone().cross(z), M = new T.Matrix4().makeBasis(x, y, z), fin = V(...L(0.53)); M.setPosition(fin.clone().sub(V(...munecaDe(s > 0 ? -1 : 1)).applyMatrix4(M)))
    const wm = [[hM, 1]], pesos = (q) => { const t = (q.x * s - hom[0]) * DIR[0] + (q.y - hom[1]) * DIR[1], k = suave(0.5, 0.552, t); return [[hA, 1 - k], [hM, k]] }, o = { w: wm, M, larga: true, pesos }
    for (const [i, pose] of ['suelta', 'puño'].entries()) coserMano(manos[(s > 0 ? 0 : 2) + i][1], A, -s, { ...o, pose })
    if (A.guantes === 'largos' || A.guantes === 'mitones') c.tubo([L(0.505), L(0.527), L(0.531)], [0.0305, 0.0312, 0.0275], [0.026, 0.0262, 0.0225], { n: 20, pasos: 3, col: tono(A.cGuantes, 0.72), inf: CUERO, w: [[hA, 1]], punta: [0, 0.3] })
  }

  /* Piernas y botas */
  const b2 = tono(A.cBotas, 0.62), qA = mix(1, B.q, 0.8)
  // Pantalón de una pieza: la cadera y las dos piernas se funden, sin costura en la entrepierna
  const PY = [0.92, 0.78, 0.63, 0.49, 0.37, 0.26], PX = [1, 1.01, 1.03, 1.05, 1.08, 1.09], PZ = [0, 0.003, 0.006, 0.008, 0, -0.006], RX = [0.088 * qA, 0.085 * qA, 0.074 * qA, 0.063, 0.066, 0.048], RZ = [0.105 * qA, 0.096 * qA, 0.081 * qA, 0.068, 0.07, 0.051]
  const campo = (x, y, z) => {
    const a = Math.hypot(x, 0.003); let i = 0; while (i < 4 && y < PY[i + 1]) i++; const t = (i + lim((y - PY[i]) / (PY[i + 1] - PY[i]))) / 5, dx = a - xc * curva(PX, t), dz = z - curva(PZ, t), g = Math.atan2(dx, dz), rx = curva(RX, t), rz = curva(RZ, t), s = x > 0 ? 1 : -1
    const pli = 0.0026 * Math.sin(y * 105 + Math.sin(g) * 2.5) * Math.exp(-(((y - 0.5) / 0.065) ** 2)) + 0.0034 * Math.sin(y * 92 + Math.cos(g) * 1.6) * suave(0.41, 0.32, y) + 0.0035 * ruido(Math.cos(g) * 2, Math.sin(g) * 2 + s * 4, y * 14), pierna = Math.max((Math.hypot(dx / rx, dz / rz) - 1) * Math.min(rx, rz) - pli, y - 0.95); if (y < 0.7) return pierna
    const h = Math.atan2(x, z), p = torso(h, Math.max(0.8, y), -0.002 - 0.045 * suave(0.95, 0.79, y)), tor = Math.hypot(x, z) - Math.hypot(p.x, p.z), base = 0.8 - y; return un(pierna, -un(-tor, -base, 0.06) - 0.0025 * ruido(Math.sin(h) * 3, y * 16, Math.cos(h) * 3), 0.045)
  }, pantalon = tallar(campo, cortes(-0.23, [0.23, 0.0125]), cortes(0.262, [0.42, 0.013], [0.44, 0.017], [0.56, 0.013], [0.7, 0.018], [1.022, 0.015]), cortes(-0.16, [0.17, 0.0135]))
  c.tallada(pantalon, { inf: () => TELA, w: (q) => { const ca = suave(0.73, 0.93, q.y), k = suave(0.57, 0.43, q.y), z = suave(-0.03, 0.03, q.x); return [['cadera', ca], ['musloI', (1 - ca) * (1 - k) * z], ['musloD', (1 - ca) * (1 - k) * (1 - z)], q.x > 0 ? ['piernaI', (1 - ca) * k] : ['piernaD', (1 - ca) * k]] }, pinta: (x, y, z) => tono(pant, 1 + 0.16 * ruido(x * 11, y * 8, z * 11)) })
  for (const [l, s] of [['I', 1], ['D', -1]]) {
    const hU = 'muslo' + l, hP = 'pierna' + l, hF = 'pie' + l, x = xc * s, w = (t) => { const k = suave(0.5, 0.78, t), q = suave(0.25, 0, t) * 0.6; return [[hU, (1 - k) * (1 - q)], [hP, k], ['cadera', (1 - k) * q]] }
    c.tubo([[x * 1.01 + s * 0.088 * qA, 0.84, 0.0], [x * 1.03 + s * 0.075 * qA, 0.63, 0.006], [x * 1.05 + s * 0.064, 0.49, 0.008], [x * 1.08 + s * 0.067, 0.35, 0]], 0.0022, 0.0022, { n: 4, pasos: 12, col: tono(pant, 1.5), w }) // costura del costado
    if (A.parche && s < 0) c.pano((u, v, o) => { const px = x * 1.015 + u * 0.034, y = 0.7 + v * 0.042; let z = 0.2; for (let i = 0; i < 90; i++) { const d = campo(px, y, z); if (d < 0.0003) break; z -= d * 0.6 } return V(px, y, z + o) }, [-1, 1, 8], [-1, 1, 8], { grosor: 0.003, base: -0.004, col: A.parche, w: [[hU, 1]] }) // remiendo, apoyado sobre la tela
    { const cx = x * 1.045, en = (u, v, o) => { const px = cx + u * Math.sqrt(1 - v * v * 0.42) * 0.043, y = 0.505 + v * Math.sqrt(1 - u * u * 0.42) * 0.052; let z = 0.2; for (let i = 0; i < 90; i++) { const d = campo(px, y, z); if (d < 0.0003) break; z -= d * 0.6 } return V(px, y, z + o) }, wr = (q) => { const k = suave(0.57, 0.43, q.y); return [[hU, 1 - k], [hP, k]] }
      c.pano(en, [-1, 1, 9], [-1, 1, 9], { grosor: 0.003, base: -0.004, col: tono(pant, 0.74), w: wr }); puntadas((t) => { const g = t * 2 * PI, a = Math.cos(g), b = Math.sin(g), m = 0.88 / Math.max(Math.abs(a), Math.abs(b)); return en(a * m, b * m, 0.0034) }, 34, pant, wr, 1.9) } // rodillera cosida
    // Bota: caña, vuelta, empeine, puntera, suela y taco
    const X = (xc + 0.01) * s, wb = [[hP, 1]], deX = (a, z) => X + (a + 0.06 * (z + 0.05)) * s, wBota = (q) => { const k = Math.max(suave(0.175, 0.095, q.y), suave(0.02, 0.07, q.z)); return [[hF, k], [hP, 1 - k]] }
    const bota = (a, y, z) => {
      let d = un(cap(a, y, z, 0, 0.31, -0.009, 0.0615, 0, 0.17, -0.014, 0.0525), cap(a, y, z, 0, 0.17, -0.014, 0.0525, 0, 0.09, -0.02, 0.0475), 0.015); d = un(d, el(a, y, z, 0, 0.052, -0.042, 0.041, 0.047, 0.044), 0.02); d = un(d, cap(a, y, z, 0, 0.066, -0.01, 0.041, 0.002, 0.046, 0.085, 0.036), 0.03)
      d = un(d, cap(a, y, z, 0, 0.13, 0.008, 0.04, 0.001, 0.07, 0.085, 0.027), 0.035); d = un(d, el(a, y, z, 0.003, 0.038, 0.1, 0.0485, 0.034, 0.055), 0.03); d = un(d, el(a, y, z, 0.001, 0.043, 0.15, 0.0435, 0.0335, 0.0425), 0.014)
      d -= 0.0021 * Math.sin(y * 105 + z * 45 + a * 14) * Math.exp(-(((y - 0.135) / 0.045) ** 2)) + 0.0012 * ruido(a * 40, y * 40, z * 40); return Math.max(d, 0.022 - y)
    }, planta = (a, z) => un(cap(a, 0, z, 0, 0, -0.045, 0.0455, 0.003, 0, 0.09, 0.0525), cap(a, 0, z, 0.003, 0, 0.09, 0.0525, 0.001, 0, 0.148, 0.0475), 0.02), suela = (a, y, z) => Math.max(planta(a, z) + (y < 0.013 && Math.sin(z * 330) > 0.35 ? 0.0024 : 0) + (y > 0.0235 ? 0.0012 : 0), y - 0.0275, -y, -Math.max(y - 0.0095, Math.abs(z - 0.012) - 0.017)), cuB = aLista(A.cBotas), goma = aLista('#1d1612')
    const mb = tallar((a, y, z) => Math.min(bota(a, y, z), suela(a, y, z)), cortes(-0.074, [0.074, 0.0078]), cortes(-0.006, [0.032, 0.0042], [0.306, 0.0105]), cortes(-0.108, [0.206, 0.0082])), Ib = mb.I.slice(); if (s < 0) for (let t = 0; t < Ib.length; t += 3) [Ib[t + 1], Ib[t + 2]] = [Ib[t + 2], Ib[t + 1]]
    c.tallada({ ...mb, I: Ib }, { w: wBota, lugar: (a, y, z) => [deX(a, z), y, z], inf: (a, y, z) => (suela(a, y, z) < bota(a, y, z) - 0.0004 ? [0.8, 0, 0] : CUERO), pinta: (a, y, z) => { if (suela(a, y, z) < bota(a, y, z) - 0.0004) return goma; let k = 1 + 0.16 * ruido(a * 30, y * 26, z * 30); if (z > 0.117) k *= 0.66; if (Math.abs(z - 0.117) < 0.005) k *= 0.5; if (z < -0.03 && y < 0.098) k *= 0.74; if (Math.abs(a) < 0.006 && z < -0.02) k *= 0.7; const roce = suave(0.15, 0.55, ruido(a * 55, y * 55, z * 55)) * suave(0.1, 0.03, y); return mezcla(tono(cuB, k), '#a08468', 0.3 * roce) } })
    c.tubo([[X, 0.306, -0.008], [X, 0.299, -0.008], [X, 0.268, -0.0095], [X, 0.263, -0.0095]], [0.069, 0.0715, 0.0695, 0.0665], [0.073, 0.0755, 0.0735, 0.0705], { n: 22, pasos: 5, col: b2, inf: CUERO, w: wb, punta: [0, 0] }); puntadas((t) => V(X + Math.sin(t * 2 * PI) * 0.0711, 0.274, -0.009 + Math.cos(t * 2 * PI) * 0.0751), 34, A.cBotas, wb, 1.7)
    puntadas((t) => { const g = t * 2 * PI, a = Math.sin(g), b = Math.cos(g); let r = 0.2; for (let i = 0; i < 40; i++) { const d = planta(a * r, 0.05 + b * r); if (d < 0.0003) break; r -= d * 0.9 } r -= 0.0032; return V(deX(a * r, 0.05 + b * r), 0.0282, 0.05 + b * r) }, 46, '#a88a58', wBota, 1) // vira cosida
    { const F = (a, y, o) => { let z = 0.2; for (let i = 0; i < 60; i++) { const d = bota(a, y, z); if (d < 0.0003) break; z -= d * 0.7 } return V(deX(a, z), y + o * 0.35, z + o) }, Yc = [0.093, 0.114, 0.138, 0.164, 0.191, 0.218, 0.244], hilo = { n: 5, pasos: 4, frente: [0, 1, 0], col: '#b79a68', w: wBota, porLugar: true }
      c.pano((u, v, o) => F(u * 0.013, mix(0.086, 0.252, v), o), [-1, 1, 3], [0, 1, 12], { grosor: 0.0014, base: -0.003, col: tono(cuB, 0.62), inf: CUERO, w: wBota }) // lengüeta
      for (const [i, y] of Yc.entries()) for (const l of [-1, 1]) { const q = F(l * 0.0185, y, 0.001); c.bola(q.toArray(), [0.0042, 0.0042, 0.0026], { nu: 8, nv: 4, col: '#a08c63', inf: METAL, w: wBota }); if (i < Yc.length - 1) { const alto = l > 0 ? 0.0034 : 0.0056; c.tubo([F(l * 0.0185, y, 0.0022), F(l * 0.008, mix(y, Yc[i + 1], 0.3), alto), F(-l * 0.008, mix(y, Yc[i + 1], 0.7), alto), F(-l * 0.0185, Yc[i + 1], 0.0022)].map((p) => p.toArray()), 0.0022, 0.0017, hilo) } }
      for (const l of [-1, 1]) { const o = F(0, 0.25, 0.004); c.tubo([o, o.clone().add(V(l * 0.016, 0.009, 0.006)), o.clone().add(V(l * 0.029, -0.002, 0.004)), o.clone().add(V(l * 0.017, -0.01, 0.005)), o].map((p) => p.toArray()), 0.0021, 0.0017, { ...hilo, pasos: 10 }); c.tubo([o, o.clone().add(V(l * 0.009, -0.016, 0.006)), o.clone().add(V(l * 0.013, -0.036, 0.0045))].map((p) => p.toArray()), 0.0021, 0.0017, hilo) } c.bola(F(0, 0.25, 0.005).toArray(), [0.0048, 0.0042, 0.0038], { nu: 7, nv: 5, col: '#a88c5c', w: wBota }) } // cordones cruzados, con su moño
  }
  cabeza(c, A, F, nLar, nAn, cab, torso, B)
  return { c, manos, huesos: def }
}

/* ---------- Cabeza ---------- */
const cabezas = new Map()
function cabeza(c, A, F, nLar, nAn, w, torso, B) {
  const con = !['nada', 'antiparras'].includes(A.gorro), an = F.an, U = (x, y, z) => V(CAB[0] + x * ESC_CAB, CAB[1] + y * ESC_CAB, CAB[2] + z * ESC_CAB), arr = (x, y, z) => U(x, y, z).toArray(), piel = A.piel
  const OJO = [0.0312, 0.0015, 0.0722], RO = 0.0131, zN = 0.0095 * nLar
  // La abertura del ojo es una almendra (b: ángulo de costado, hacia afuera; da el ángulo de alto)
  const parpado = (b, k, p) => 0.055 * b - 0.02 + k * Math.max(0, 1 - Math.abs(b / 1.02) ** p), pArr = (b) => parpado(b, 0.43 * F.abre, 2.3), pAba = (b) => parpado(b, -0.35 * F.abre, 2)
  const f = (x, y, z) => {
    const a = Math.hypot(x, 0.0028); let d = el(a, y, z, 0, 0.036, -0.014, 0.0745 * mix(1, an, 0.5), 0.082, 0.094)
    d = un(d, el(a, y, z, 0, -0.028, 0.02, 0.0585 * an, 0.074 * F.lar, 0.0675), 0.04)
    d = un(d, cap(a, y, z, 0.0445 * F.man, -0.05, 0.01, 0.0155, 0.0135, -0.097 * F.lar, 0.0615, 0.0158), 0.044) // mandíbula
    d = un(d, el(a, y, z, 0.007 * F.men, -0.101 * F.lar, 0.0705, 0.0155 * F.men, 0.0135, 0.0142), 0.026)
    d = un(d, el(a, y, z, 0.0435 * an, -0.0165, 0.0565, 0.018, 0.0135 * F.pom, 0.0175), 0.03); d = un(d, el(a, y, z, 0.034 * an, -0.047, 0.055, 0.019, 0.021, 0.0165), 0.03) // pómulo y mejilla
    d = un(d, cap(a, y, z, 0.007, 0.0245, 0.0825 + F.cej, 0.0085 + F.cej * 0.6, 0.043, 0.0225, 0.066 + F.cej * 0.7, 0.0078 + F.cej * 0.6), 0.022); d = cut(d, el(a, y, z, OJO[0], 0.0005, 0.1005, 0.0195, 0.0122, 0.0205), 0.015) // ceja y cuenca
    d = un(d, cap(a, y, z, 0, 0.0145, 0.0848, 0.0056, 0, -0.0265, 0.0925 + zN, 0.0074 * mix(1, nAn, 0.6)), 0.0135); d = un(d, el(a, y, z, 0.0018, -0.0295, 0.0935 + zN, 0.0088 * nAn, 0.0078, 0.0085), 0.007) // tabique y punta
    d = un(d, el(a, y, z, 0.0112 * nAn, -0.0335, 0.0895 + zN * 0.4, 0.0066 * nAn, 0.0058, 0.0088), 0.0065); d = cut(d, el(a, y, z, 0.0064 * nAn, -0.0405, 0.0935 + zN * 0.55, 0.0036 * nAn, 0.0038, 0.0062), 0.003)
    d = un(d, el(a, y, z, 0, -0.063, 0.0765, 0.0232, 0.0178, 0.0148), 0.022); if (F.sur) d = cut(d, cap(a, y, z, 0.0205, -0.035, 0.0965, 0.001, 0.031, -0.064, 0.083, 0.001), 0.014 * F.sur)
    if (F.arr && z > 0.03) { d = un(d, el(a, y, z, 0.032, -0.017, 0.074, 0.0125, 0.0042, 0.0072), 0.006 * F.arr); d = cut(d, cap(a, y, z, 0.021, -0.02, 0.0885, 0.0006, 0.04, -0.0245, 0.081, 0.0003), 0.004 * F.arr); for (const h of [0.046, 0.057]) d = cut(d, cap(a, y, z, 0, h, 0.0835 - (h - 0.046) * 0.45, 0.0005, 0.036, h - 0.003, 0.0705 - (h - 0.046) * 0.45, 0.0004), 0.0045 * F.arr); d = cut(d, cap(a, y, z, 0.0045, 0.019, 0.094, 0.0006, 0.004, 0.031, 0.092, 0.0004), 0.0045 * F.arr) } // bolsas, frente y entrecejo
    if (F.hun) d = cut(d, el(a, y, z, 0.0665 * an, -0.043, 0.047, 0.011, 0.02, 0.018), 0.032 * F.hun) // mejillas hundidas
    d = cut(d, cap(a, y, z, 0, -0.046, 0.0975, 0.0036, 0, -0.0545, 0.0975, 0.0034), 0.006) // surco sobre el labio
    d = un(d, cap(a, y, z, 0.0035, -0.0612, 0.0915, 0.0035 * F.lab, 0.0165 * F.boca, -0.0651 + F.son, 0.0848, 0.0018), 0.0055); d = un(d, cap(a, y, z, 0, -0.0716, 0.0905, 0.0046 * F.lab, 0.0135 * F.boca, -0.0692 + F.son * 0.6, 0.0855, 0.0022), 0.0055) // labios
    d = cut(d, cap(a, y, z, 0, -0.0661, 0.0972, 0.0032, 0.0175 * F.boca, -0.0662 + F.son, 0.0905, 0.0004), 0.0042); d = cut(d, cap(a, y, z, 0, -0.0835, 0.0925, 0.004, 0.011, -0.084, 0.0885, 0.002), 0.013)
    if (z > 0.046 && Math.abs(y) < 0.03 && a < 0.062) { const p = a - OJO[0], q = y - OJO[1], h = z - OJO[2], l = Math.hypot(p, q, h); d = un(d, l - RO - 0.0016, 0.009); if (l < 0.026) { const b = Math.asin(lim(p / l, -1, 1)), e = Math.atan2(q, h); const m = 0.13 * Math.max(0, 1 - (b / 0.95) ** 2) - 0.012; d = cut(d, Math.max(e - pArr(b) - m, pAba(b) - m - e, Math.abs(b) - 1.0, (l - 0.0205) / RO) * RO, 0.0018) } } // párpados
    return d
  }
  const oreja = orejaDe(f, F.ore || 1), cuello = cuelloDe(0.0515 * mix(1, B.m, 0.65), A.barba !== 'nada')
  const largoDe = (g, h) => { const x = Math.sin(g) * Math.cos(h), y = Math.sin(h), z = Math.cos(g) * Math.cos(h); let r = 0.17; for (let i = 0; i < 40; i++) { const d = f(x * r, y * r, z * r); if (d < 0.0002) break; r -= d * 0.85 } return [x * r, y * r, z * r, r] }, clave = A.id, previa = cabezas.get(clave) || { en: new Map() }, en = (g, h) => { const k = Math.round(g * 8000) * 65536 + Math.round(h * 8000); let q = previa.en.get(k); if (!q) previa.en.set(k, q = largoDe(g, h)); return q }; cabezas.set(clave, previa) // la forma no cambia con la ropa ni los colores: se talla una vez
 
  const lon = (u) => PI * (0.42 * u + 0.58 * u ** 3), lat = (v) => -0.2 + (v > 0 ? (PI / 2 + 0.2) * (0.5 * v + 0.5 * v * v) : (PI / 2 - 0.2) * (0.5 * v - 0.5 * v * v))
  const sup = (corre) => (u, v, o) => { const [x, y, z, r] = en(lon(u), lat(v)), e = o + (corre ? corre(x, y, z) : 0), k = (r + e) / r; return U(x * k, y * k, z * k) }, G = [[-1, 1, 52], [-1, 1, 42]], donde = (fn) => (u, v) => { const [x, y, z] = en(lon(u), lat(v)); return fn(x, y, z) }
  // Regiones de la barba y del pelo. Positivo: adentro.
  const barbaEn = (x, y, z) => { const a = Math.abs(x), borde = mix(-0.0485, -0.004, suave(0.026, 0.072, a) ** 1.4); return Math.min(borde - y, z + 0.012 + Math.max(0, -y - 0.05) * 0.2, (Math.hypot(a * 0.72, (y + 0.0655) * 1.62) - (A.barba === 'larga' ? 0.0142 : 0.0182)) * 1.2) }
  const peloEn = (x, y, z) => { const a = Math.abs(x), at = Math.atan2(a, z), base = at < 0.75 ? 0.083 - 0.012 * suave(0.2, 0.7, at) : at < 1.25 ? mix(0.071, -0.012, suave(0.75, 1.25, at)) : at < 1.75 ? mix(-0.012, 0.022, suave(1.25, 1.75, at)) : mix(0.022, A.pelo === 'trenza' ? -0.03 : -0.042, suave(1.7, 2.5, at)); return y - base - (A.pelo === 'trenza' ? 0.026 * suave(0.6, 1.0, at) * suave(1.6, 1.3, at) : 0) }
  const hx = (q) => new T.Color(q).toArray(), base = hx(piel), rub = mezcla(piel, '#b03a28', 0.3), osc = mezcla(tono(piel, 0.62), '#5a2a22', 0.2), labio = mezcla(piel, '#9c3a32', 0.32), pel = hx(A.cPelo), M3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)], man = (x, y, z, a, b, c, r) => Math.exp(-((x - a) ** 2 + (y - b) ** 2 + (z - c) ** 2) / (r * r))
  const arqC = A.cejas === 'arqueadas' ? 0.0058 : 0.0006, grC = A.cejas === 'gruesas' ? 1.45 : A.cejas === 'arqueadas' ? 0.68 : 1, lineaC = (t) => [mix(0.0115, 0.0505, t), 0.0208 + F.ceja * (1 - t) ** 2 + F.alza + 0.0052 * Math.sin(Math.min(1, t * 1.25) * PI * 0.62) + arqC * Math.sin(t * PI) - 0.0062 * t * t]
  // La cabeza, de una pieza: labios, rubor, cuencas, barba de días y cuero cabelludo son color por punto
  const cc = 0.0032, X = cortes(-0.094, [-0.07, 0.0036], [-0.05, 0.0055], [-0.015, 0.002], [0.015, cc], [0.05, 0.002], [0.07, 0.0055], [0.094, 0.0036]), todo = (x, y, z) => { const d = f(x, y, z); return y < 0.03 ? un(d, cuello(Math.hypot(x, 0.0028), y, z), 0.026) : d }, eje = previa.malla ||= tallar(todo, X, cortes(-0.196, [-0.128, 0.0085], [-0.092, 0.0045], [-0.012, cc], [0.0135, 0.0018], [0.034, cc], [0.128, 0.008]), cortes(-0.124, [0.0, 0.0068], [0.058, 0.006], [0.118, cc]))
  // El cuello dobla de a poco entre el pecho y la cabeza; el mentón va entero con la cabeza
  const wc = (q) => { const k = suave(1.45, 1.565, q.y + 0.9 * Math.max(0, q.z - 0.012)); return [['cabeza', k], ['pecho', 1 - k]] }
  const infPiel = (x, y, z) => { const a = Math.abs(x); return z > 0.07 && a < 0.021 * F.boca && y < -0.057 && y > -0.077 ? [0.5, 0.05, 0] : PIEL }, pintaPiel = (x, y, z) => {
    const a = Math.abs(x), an_ = a / F.boca, son = F.son * (an_ / 0.0175) ** 2, sube = 0.0032 * Math.max(0, F.lab - 1), arriba = -0.0565 + sube + son - 0.0062 * (an_ / 0.021) ** 1.6 - 0.0012 * Math.exp(-((a / 0.0035) ** 2)), abajo = -0.0772 - sube * 0.6 + son * 0.6 + 0.0098 * (an_ / 0.021) ** 2; let p = M3(base, rub, 0.6 * man(a, y, z, 0.043, -0.024, 0.068, 0.02) + 0.6 * man(a, y, z, 0, -0.03, 0.105, 0.0125) + 0.5 * suave(0.074, 0.084, a))
    p = M3(p, osc, 0.42 * man(a, y, z, OJO[0] + 0.001, 0.0005, 0.084, 0.0155) + 0.3 * man(a, y, z, 0.021, -0.006, 0.083, 0.009)); if (a < 0.013 * nAn && y < -0.036 && y > -0.046) p = M3(p, tono(piel, 0.2), 0.9 * man(a, y, z, 0.0064 * nAn, -0.039, 0.0935 + zN * 0.55, 0.0042))
    if (z > 0.06) { p = M3(p, labio, suave(0, 0.0022, arriba - y) * suave(0, 0.0022, y - abajo) * suave(0.0208, 0.0168, an_)); p = M3(p, tono(piel, 0.2), 0.6 * suave(0.0024, 0.0004, Math.abs(y + 0.0663 - son)) * suave(0.021, 0.016, an_)) }
    if (A.barba !== 'nada') { const q = Math.max(suave(-0.003, 0.012, barbaEn(x, y, z)), z > 0.06 ? suave(0.029, 0.02, a) * suave(-0.0445, -0.0495, y) * suave(-0.063, -0.058, y) : 0); p = M3(p, pel, (A.barba === 'bigote' ? 0.14 : 0.42) * q) }
    if (A.pelo !== 'pelado') p = M3(p, pel, 0.72 * suave(A.pelo === 'trenza' ? -0.02 : -0.011, A.pelo === 'trenza' ? 0.012 : 0.005, peloEn(x, y, z) + 0.004 * ruido(x * 150, y * 150, z * 150)) ); const n1 = 0.62 * ruido(x * 27 + y * 13 + 5, y * 29 - z * 11, z * 27 + x * 9) + 0.38 * ruido(x * 71 - z * 20, y * 66 + x * 24, z * 70 + 3) // la raíz del pelo se pinta en el cuero
    if (z > 0.05) { const t = lim((a - 0.0115) / 0.039); p = M3(p, pel, 0.42 * suave(0.0042 * grC, 0.0008, Math.abs(y - lineaC(t)[1])) * suave(0.008, 0.013, a) * suave(0.054, 0.049, a)) }
    if (F.arr) { const g = (h, k) => Math.exp(-(((y - h + 0.0025 * Math.sin(x * 60)) / 0.0016) ** 2)) * suave(0.044, 0.034, a) * k; let q = z > 0.03 ? g(0.046, 1) + g(0.057, 0.9) + g(0.067, 0.6) : 0; if (a > 0.05 && a < 0.068 && z > 0.03) for (const k of [-0.5, 0, 0.5]) q += Math.exp(-(((y - 0.002 - (a - 0.05) * k) / 0.0013) ** 2)) * 0.8; p = M3(p, osc, Math.min(0.75, q * 0.55 * F.arr)) } // arrugas
    if (A.pecas && z > 0.03 && y < 0.012 && y > -0.045) p = M3(p, mezcla(piel, '#6a3218', 0.6), 0.6 * suave(0.28, 0.5, ruido(x * 210, y * 210, z * 210)) * man(a * 0.8, y, z, 0.022, -0.016, 0.075, 0.03))
    if (A.cicatriz) { const t = (y + 0.045) / 0.05, q = suave(0.0024, 0.0008, Math.abs(x + 0.048 - 0.006 * t)) * (t > 0 && t < 1 && z > 0 ? 1 : 0); p = M3(p, mezcla(piel, '#f2c0a8', 0.55), 0.85 * q) }
    return M3(p, tono('#1c130d', 1), A.hollin * suave(0.12, 0.6, n1) * (z > 0 ? 1 : 0.5)) }
  c.tallada(eje, { w: wc, lugar: arr, inf: infPiel, pinta: pintaPiel })
  { const m = previa.oreja ||= oreja.malla(), fondo = tono(piel, 0.42), roja = mezcla(piel, '#b03a28', 0.34) // las orejas: el borde más rojo y el hueco oscuro
    for (const s of [-1, 1]) { const I = m.I.slice(); if (s < 0) for (let t = 0; t < I.length; t += 3) [I[t + 1], I[t + 2]] = [I[t + 2], I[t + 1]]
      const de = (a, b, d) => { const p = oreja.a(a, b, d); return [p.x * s, p.y, p.z] }; c.tallada({ ...m, I }, { w, lugar: (...q) => arr(...de(...q)), inf: PIEL, pinta: (a, b, d) => { const p = de(a, b, d), k = suave(0.004, -0.0005, oreja.sola(a, b, d)); let q = M3(pintaPiel(...p), roja, k * (0.35 + 0.65 * suave(0.001, 0.0045, d))); q = M3(q, fondo, k * (0.8 * man(a, b, d, 0.0068, -0.0035, 0, 0.0058) + 0.45 * man(a, b, d, 0.0245, 0.012, 0.001, 0.005) + 0.4 * man(a, b, d, 0.0115, 0.0105, 0, 0.0055))); return q } }) } }
  // Ojos con iris, pupila y párpados
  const frente = (x, y) => { let z = 0.14; for (let i = 0; i < 40; i++) { const d = f(x, y, z); if (d < 0.0002) break; z -= d * 0.8 } return z }
  const P_ = new Peinado(c, { arr, en, tinta: (k) => tono(A.cPelo, k), w })
  for (const s of [-1, 1]) {
    const o = [s * OJO[0], OJO[1], OJO[2]], R = RO, B = (ang, giro, r) => { const e = Math.sin(ang) * r; return U(o[0] + Math.cos(giro) * e, o[1] + Math.sin(giro) * e, o[2] + Math.cos(ang) * r) }, iris = hx(A.ojos), IR = 0.47
    c.pano((g, a, k) => B(PI / 2 - a, g, R + k), [0, 2 * PI, 24], [0, PI / 2, 24], { col: (g, a) => { const q = PI / 2 - a; if (q < 0.19) return '#070606'; if (q < IR) { const u = (q - 0.19) / (IR - 0.19), k = mix(1.75, 0.95, u) * (u > 0.8 ? 0.45 : 1) * (1 + 0.16 * Math.sin(g * 11)); return [iris[0] * k, iris[1] * k, iris[2] * k] } return mezcla('#cfc6ba', '#a87868', suave(0.75, 1.35, q)) }, inf: [0.6, 0, 0], w })
    c.bola(U(o[0] + 0.0032, o[1] + 0.0038, o[2] + 0.0124).toArray(), [0.0012, 0.0012, 0.0008], { nu: 6, nv: 4, col: '#ffffff', inf: [0.2, 0, 0.9], w })
    // Párpados: la abertura es una almendra, con el lagrimal más bajo que la punta de afuera
    const arriba = (b) => pArr(b * s), abajo = (b) => pAba(b * s), pl = (b, a, k) => { const r = R + k; return U(o[0] + Math.sin(b) * r, o[1] + Math.cos(b) * Math.sin(a) * r, o[2] + Math.cos(b) * Math.cos(a) * r) }, cp = M3(base, osc, 0.3), fin = (b) => 1 - 0.8 * suave(0.7, 1.05, Math.abs(b))
    c.pano((b, v, k) => pl(b, arriba(b) + 0.42 * v, k), [-1.12, 1.12, 20], [0, 1, 4], { grosor: (b, v) => (0.0022 - 0.0016 * v) * fin(b), base: 0.0002, col: cp, inf: PIEL, w }); c.pano((b, v, k) => pl(b, abajo(b) - 0.36 * (1 - v), k), [-1.12, 1.12, 20], [0, 1, 4], { grosor: (b, v) => (0.0005 + 0.0009 * v) * fin(b), base: 0.0002, col: cp, inf: PIEL, w })
    c.tubo(Array.from({ length: 9 }, (_, i) => { const b = s * mix(-0.86, 1.0, i / 8); return pl(b, arriba(b) - 0.01, 0.002).toArray() }), [0.0003, 0.0007, 0.0008, 0.0009, 0.0005].map((q) => q * F.pest), [0.0004, 0.0008, 0.0009, 0.0012, 0.0008].map((q) => q * F.pest), { n: 5, pasos: 16, col: tono(A.cPelo, 0.3), inf: PELO, w })
    // Cejas: anchas adentro, finas hacia la sien
    for (let i = 0; i < 12; i++) { const t = i / 11, [x, y] = lineaC(t), [x1, y1] = lineaC(Math.min(1, t + 0.09)), sube = mix(0.0042, -0.0004, suave(0, 0.55, t)), L = mix(1, 0.62, t); P_.mechon([[x - 0.0012, y - 0.0018 * grC * (1 - t), 0.0003], [mix(x, x1, 0.6), mix(y, y1, 0.6) + sube * 0.5, 0.0017], [x + (x1 - x) * 1.6 * L + 0.002, y + (y1 - y) * 1.3 + sube, 0.0008]].map(([p, q, k]) => [s * p, q, frente(s * p, q) + k]), 0.0019 * grC * mix(1, 0.55, t), { gordo: 0.55, n: 5, pasos: 3, fuera: [0, 0, 1], punta: 0.15 }) }
  }

  /* Pelo y barba */
  const filo = (x, y, z, n, k) => 1 + k * Math.sin(Math.atan2(x, z + 0.02) * n + y * 40 + 1.5 * Math.sin(y * 60)), capa = (reg, gr, bajo) => c.recorte(sup(), ...G, donde((x, y, z) => (bajo ? Math.min(reg(x, y, z), bajo(x, z) - y) : reg(x, y, z))), { w, inf: PELO, base: -0.002, grosor: (u, v) => { const [x, y, z] = en(lon(u), lat(v)); return mix(0.25, 1, suave(0, 0.013, reg(x, y, z))) * gr(x, y, z) }, col: donde((x, y, z) => tono(A.cPelo, 0.82 + 0.36 * (0.5 + 0.5 * Math.sin(Math.atan2(x, z + 0.02) * 23 + y * 55)))) })
  const bajoGorro = con ? (x, z) => mix(0.02, 0.05, suave(-0.08, 0.08, z)) : null, pelo = A.pelo

  if (pelo === 'trenza') { capa(peloEn, (x, y, z) => 0.0045 * (0.55 + 0.6 * suave(-0.06, 0.08, y)) * filo(x, y, z, 21, 0.2), bajoGorro) }
  if (pelo === 'trenza') { // tirante hacia atrás: todo va a dar a la nuca, y de ahí la trenza cae adelante, sobre un hombro
    const K = [0.004, -0.047, -0.1], va = (s, g0, h0, k, n = 5) => Array.from({ length: n }, (_, i) => { const t = i / (n - 1) * 0.94; return P_.en_(s * mix(g0, PI, t), mix(h0, -0.44, t ** k), 0.003 + 0.0055 * Math.sin(Math.min(1, t * 1.3) * PI * 0.5)) }).concat([K])
    for (const s of [-1, 1]) {
      for (let i = 0; i < 12; i++) P_.mechon(va(s, mix(0.86, 3.02, i / 11), 0.5 + 0.02 * (i % 2), mix(2.1, 1.1, i / 11)), 0.0125 - 0.003 * (i / 11), { pasos: 12, raiz: 0.9, punta: 0.45 })
      for (let i = 0; i < 9; i++) { const g = mix(0.9, 1.2, i / 8), h = mix(0.36, 0.1, i / 8), k = mix(2.8, 4.6, i / 8); const P = va(s, g, h, k); P[1] = P_.en_(s * mix(g, PI, 0.2), h + 0.2, 0.0065); P[2] = P_.en_(s * mix(g, PI, 0.42), 0.34 + 0.012 * (i % 3), 0.0085); P_.mechon(P, 0.0056, { n: 6, pasos: 11, raiz: 0.3, punta: 0.6, gordo: 0.6 }) } // sien: pasa por arriba de la oreja
      for (let i = 0; i < 4; i++) P_.mechon([P_.en_(s * (2.08 + i * 0.1), 0.12 - i * 0.14, 0.001), P_.en_(s * (2.4 + i * 0.08), 0.02 - i * 0.14, 0.006), P_.en_(s * 2.8, -0.24 - i * 0.05, 0.008), K], 0.0095, { pasos: 8, raiz: 0.35, punta: 0.5 })
      P_.mechon([P_.en_(s * 0.98, 0.36, 0.002), P_.en_(s * 1.03, 0.16, 0.0075), P_.en_(s * 1.13, -0.06, 0.007), P_.en_(s * 1.19, -0.24, 0.0045), P_.en_(s * 1.17, -0.36, 0.006)], 0.0024, { n: 5, raiz: 0.8, k: 1.12 }) // un mechón suelto
    }
    const C_ = new T.CatmullRomCurve3([arr(...K), arr(0.03, -0.07, -0.103), arr(0.078, -0.108, -0.078), torso(1.25, 1.462, 0.05).toArray(), torso(0.84, 1.425, 0.043).toArray(), torso(0.62, 1.34, 0.036).toArray(), torso(0.55, 1.26, 0.034).toArray(), torso(0.52, 1.19, 0.034).toArray()].map((q) => V(...q))), wt = (t) => { const k = suave(0.12, 0.42, t); return [['cabeza', 1 - k], ['pecho', k]] }
    c.bola(arr(0.004, -0.048, -0.099), [0.021, 0.018, 0.016], { nu: 14, nv: 9, col: tono(A.cPelo, 0.9), inf: PELO, w }); P_.trenza(C_, (t) => 0.0185 * (1 - 0.42 * t) * suave(-0.12, 0.05, t), wt)
    const f = C_.getPoint(0.985), d = C_.getTangent(1), wp = [['pecho', 1]], b = (k) => f.clone().addScaledVector(d, k).toArray(); for (const k of [-0.004, 0.001, 0.006]) c.tubo([b(k - 0.0028), b(k + 0.0028)], 0.0125, 0.0112, { n: 12, col: tono('#7a2f24', 1 + k * 20), w: wp, punta: [0.4, 0.4] })
    for (let i = 0; i < 7; i++) { const g = i / 7 * 6.283, q = b(0.006), z = b(0.03), y = b(0.052 + 0.006 * (i % 3)); c.tubo([q, [z[0] + Math.cos(g) * 0.008, z[1], z[2] + Math.sin(g) * 0.006], [y[0] + Math.cos(g) * 0.004, y[1], y[2] + Math.sin(g) * 0.003]], [0.006, 0.0062, 0.001], [0.005, 0.0045, 0.001], { n: 6, pasos: 5, col: tono(A.cPelo, 0.86 + 0.1 * (i % 3)), inf: PELO, w: wp }) }
  }
  const mata = ({ m, bulto }, k0 = 0.62, k1 = 0.42) => c.tallada(m, { w, inf: PELO, lugar: arr, pinta: (x, y, z) => { const [h, q] = bulto(x, y, z); return tono(A.cPelo, k0 + k1 * Math.min(1.2, h) + 0.16 * (q - 0.5)) } }), deshilacha = (x, y, z) => 0.0045 * ruido(x * 130, y * 34, z * 130)
  if (pelo === 'corto') { // canoso, corto y peinado para abajo; por delante de la oreja, la patilla
    const reg = (x, y, z) => { const a = Math.abs(x), at = Math.atan2(a, z), d = Math.max(at > 1.02 && at < 1.42 ? 1 - Math.abs(at - 1.22) / 0.2 : 0, 0); return Math.min(peloEn(x, y, z) + 0.022 * d, bajoGorro ? bajoGorro(x, z) + 0.01 - y : 1) + deshilacha(x, y, z) }
    mata(melena(f, (x, y, z) => f(x, y, z) - mix(-0.004, 0.0062, suave(-0.001, 0.011, reg(x, y, z))), (x, y, z) => [x * 88 + 1.4 * Math.sin(y * 45), y * 30 + 9, z * 88 + 0.8 * Math.sin(y * 38)], 0.0042, cortes(-0.1, [0.1, 0.0036]), cortes(-0.09, [0.075, 0.0042]), cortes(-0.132, [0.066, 0.0036])))
  }
  if (pelo === 'rulos') { // una masa de rulos con su rodete atrás, y algunos sueltos en el borde
    const o = [0, 0.052, -0.137], base = (x, y, z) => { const gr = 0.0125 + 0.006 * suave(0.02, 0.11, y); return un(f(x, y, z) - mix(-0.006, gr, suave(-0.002, 0.012, peloEn(x, y, z) + 0.004 * ruido(x * 70, y * 70, z * 70))), Math.hypot(x, y - o[1], (z - o[2]) * 1.08) - 0.045, 0.006) }
    mata(melena(f, base, (x, y, z) => [x * 50, y * 50 + 3, z * 50 + 7], 0.0062, cortes(-0.112, [0.112, 0.0041]), cortes(-0.09, [0.142, 0.0041]), cortes(-0.196, [0.092, 0.0041]), { espiral: 0.42 }), 0.5, 0.46)
    for (const s of [-1, 1]) for (const [g, h, l] of [[1.1, 0.02, 0.05], [1.2, 0.05, 0.036]]) P_.rulo(P_.en_(s * g, h, 0.0075), [s * 0.1, -1, 0.06], l, 0.0052, 0.0034, l * 62) // la patilla
  }
  const bigote = (k) => { for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const x = 0.0008 + (i % 5) * 0.0036, y = -0.0452 - (i % 5) * 0.0007 - (i > 4 ? 0.0022 : 0), L = [[x, y, 0], [x + 0.008, y - 0.0032, 0.0058 + (i > 4 ? 0 : 0.0016)], [x + 0.0175, y - 0.0108, 0.0052], [x + 0.0225, y - 0.021 - 0.002 * (i % 3), 0.0012]]; P_.mechon(L.map(([a, b, q]) => [s * a, b, frente(s * a, b) + q * k]), 0.0047 * k, { n: 6, pasos: 7, gordo: 0.6, fuera: [0, 0, 1], punta: 0.12 }) } }
  if (A.barba === 'larga') { // una sola masa: pegada a la mandíbula, cierra el mentón y cae en punta, con los mechones en relieve
    const base = (x, y, z) => { const a = Math.hypot(x, 0.004), q = barbaEn(x, y, z) + 0.7 * deshilacha(x, y, z), d = f(x, y, z) - mix(-0.005, 0.0115 + 0.004 * suave(-0.05, -0.1, y), suave(-0.003, 0.034, q) ** 0.8); return un(d, un(cap(a, y, z, 0.016, -0.116, 0.058, 0.03, 0, -0.152, 0.074, 0.024), cap(a, y, z, 0, -0.152, 0.074, 0.024, 0, -0.193, 0.085, 0.006), 0.012), 0.02) }
    mata(melena(f, base, (x, y, z) => { const k = 0.3 + 0.7 * lim((y + 0.23) / 0.17); return [x / k * 84 + 0.9 * Math.sin(y * 38), y * 11 + 2 + Math.abs(x) * 9, z * 74 + 0.7 * Math.sin(y * 34 + x * 30)] }, 0.0044, cortes(-0.092, [0.092, 0.0034]), cortes(-0.214, [-0.075, 0.0042], [0.012, 0.0036]), cortes(-0.026, [0.118, 0.0036])), 0.6, 0.5)
  }
  if (A.barba !== 'nada') bigote(A.barba === 'bigote' ? 1.15 : 1)

  /* Lo que lleva en la cabeza */
  if (A.aros) for (const s of [-1, 1]) c.tubo(Array.from({ length: 11 }, (_, i) => { const g = i / 10 * 2 * PI; return ((p) => arr(s * (p.x + 0.0008), p.y - 0.0052 + Math.cos(g) * 0.0062, p.z + Math.sin(g) * 0.0062))(oreja.a(0.0108, -0.0262, 0.001)) }), 0.0012, 0.0012, { n: 5, pasos: 14, frente: [1, 0, 0], col: '#d8ad4e', inf: METAL, w })
  if (A.lentes) for (const s of [-1, 1]) { // redondos, de alambre
    const o = [s * 0.031, -0.004, 0.0985 + zN * 0.35], R = 0.0195, al = { inf: METAL, col: '#b08a4a', w, n: 5 }; c.tubo(Array.from({ length: 17 }, (_, i) => { const g = i / 16 * 2 * PI, k = Math.cos(g) * s; return arr(o[0] + Math.cos(g) * R, o[1] + Math.sin(g) * R * 0.92, o[2] - Math.max(0, k) * R * 0.2) }), 0.0012, 0.0012, { ...al, pasos: 26 })
    c.tubo([arr(s * 0.0502, 0.0, 0.0965), arr(s * 0.068, 0.004, 0.06), arr(s * 0.0825, 0.01, 0.002), arr(s * 0.083, -0.002, -0.022)], 0.0012, 0.0012, { ...al, pasos: 10 }); if (s > 0) c.tubo([arr(-0.0118, -0.001, o[2] + 0.001), arr(0, 0.003, o[2] + 0.004), arr(0.0118, -0.001, o[2] + 0.001)], 0.0013, 0.0013, { ...al, pasos: 6 })
  }
  if (A.gorro === 'antiparras') { // subidas a la frente
    const an_ = (g, h, k) => { const q = 0.62 - 0.5 * suave(0.6, 2.6, Math.abs(g)), r = en(g, q)[3] + k; return U(Math.sin(g) * Math.cos(q) * r, Math.sin(q) * r + h, Math.cos(g) * Math.cos(q) * r) }; c.pano((g, v, o) => an_(g, v, 0.024 + o), [-PI, PI, 40], [-0.011, 0.011, 2], { grosor: 0.004, col: '#3b2618', inf: CUERO, w }); c.tubo([an_(-0.13, 0, 0.034), an_(0, 0.002, 0.036), an_(0.13, 0, 0.034)].map((q) => q.toArray()), 0.005, 0.005, { n: 7, pasos: 4, col: '#b08a4a', inf: METAL, w })
    for (const s of [-1, 1]) { const q = an_(s * 0.4, 0, 0.03), d = V(Math.sin(s * 0.4) * 0.8, 0.5, 0.85).normalize(), e = (r, a, b, col, inf, punta) => c.tubo([q.clone().addScaledVector(d, a).toArray(), q.clone().addScaledVector(d, b).toArray()], r, r, { n: 26, frente: [0, 1, 0], col, inf, w, punta }); e(0.0295, -0.016, 0.014, '#4a3020', CUERO, [0, 0]); e(0.031, 0.008, 0.0155, '#b08a4a', METAL, [0, 0]); e(0.0245, 0.0, 0.0165, '#3f7d86', VIDRIO, [0, 0.12]) }
  }
  if (!con) return
  const col = A.cGorro, cen = [0, 0.034, -0.014], ra = [0.076 * mix(1, an, 0.5) + 0.006, 0.09, 0.101], cas = (g, h, o) => { const x = Math.sin(g) * Math.cos(h), y = Math.sin(h), z = Math.cos(g) * Math.cos(h), r = 1 / Math.hypot(x / ra[0], y / ra[1], z / ra[2]) + o; return U(cen[0] + x * r, cen[1] + y * r, cen[2] + z * r) }, borde = (g) => 0.07 + 0.15 * Math.cos(g), corre = (g, v) => mix(borde(g), PI / 2, v), VU = [-PI, PI, 28]
  if (A.gorro === 'casco') {
    c.pano((g, v, o) => cas(g, corre(g, v), 0.008 + 0.004 * suave(0, 0.3, v) + o), VU, [0, 1, 10], { grosor: 0.003, col, inf: CUERO, w })
    c.pano((g, v, o) => { const q = v * (0.025 + 0.018 * Math.max(0, Math.cos(g)) ** 2), p = cas(g, borde(g), 0.007); p.x += Math.sin(g) * q; p.z += Math.cos(g) * q; p.y += -v * v * 0.009 + o; return p }, [PI, -PI, 28], [0, 1, 3], { grosor: 0.005, base: -0.002, fondo: true, col: tono(col, 0.86), inf: CUERO, w })
    c.pano((g, v, o) => cas(g, corre(g, v), 0.0125 + o), VU, [0.04, 0.2, 1], { grosor: 0.004, col: tono(col, 0.5), inf: CUERO, w })
    for (const g of [0, PI / 2, -PI / 2, PI]) c.pano((u, v, o) => cas(g + u / Math.max(0.12, Math.cos(corre(g, v))), corre(g, v), 0.0135 + o), [-0.055, 0.055, 1], [0.2, 0.97, 9], { grosor: 0.004, col: tono(col, 0.72), inf: CUERO, w })
    c.bola(cas(0, PI / 2, 0.018).toArray(), [0.013, 0.006, 0.013], { nu: 8, nv: 4, col: '#8d7a52', inf: METAL, w }); c.pano((u, v, o) => cas(u, corre(0, v), 0.018 + o), [-0.24, 0.24, 4], [0.2, 0.48, 3], { grosor: 0.005, col: '#8d7a52', inf: METAL, w }); c.pano((u, v, o) => cas(u, corre(0, v), 0.0235 + o), [-0.14, 0.14, 2], [0.27, 0.41, 1], { grosor: 0.003, col: '#5e4f33', inf: METAL, w })
    { const o = cas(0, corre(0, 0.34), 0.026), e = (r0, r1, a, b, col, inf, punta = [0, 0]) => c.tubo([[o.x, o.y + a * 0.12, o.z + a], [o.x, o.y + b * 0.12, o.z + b]], [r0, r1], [r0, r1], { n: 28, frente: [0, 1, 0], col, inf, w, punta }); e(0.017, 0.029, -0.006, 0.02, '#a8843c', METAL); e(0.0305, 0.0305, 0.018, 0.026, '#c9a045', METAL); e(0.026, 0.026, 0.018, 0.0275, '#ffe3a0', [0.3, 0, 1.5], [0, 0.18]); c.tubo([[o.x, o.y + 0.028, o.z + 0.004], [o.x, o.y + 0.044, o.z]], [0.007, 0.005], [0.007, 0.005], { n: 8, col: '#8d7a52', inf: METAL, w }) } // lámpara de carburo
    for (let i = 0; i < 12; i++) { const g = (i + 0.5) / 12 * 2 * PI; c.bola(cas(g, corre(g, 0.12), 0.0175).toArray(), [0.003, 0.003, 0.003], { nu: 5, nv: 4, col: '#8d7a52', inf: METAL, w }) }
  }
  if (A.gorro === 'lana') { c.pano((g, v, o) => cas(g, corre(g, v), 0.008 + 0.01 * v * v + 0.0018 * Math.sin(g * 24) * (1 - v) + o), [-PI, PI, 72], [0, 1, 10], { grosor: 0.002, col: (g, v) => tono(col, v > 0.9 ? 0.8 : 1), w }); c.pano((g, v, o) => cas(g, mix(borde(g) - 0.2, borde(g) + 0.26, v), 0.013 + 0.004 * Math.sin(v * PI) + 0.002 * Math.sin(g * 24) + o), [-PI, PI, 96], [0, 1, 4], { grosor: 0.004, col: tono(col, 0.76), w }) }
  if (A.gorro === 'boina') {
    c.pano((g, v, o) => { const p = cas(g, corre(g, v), 0.007 + 0.03 * Math.sin(Math.min(1, v * 1.35) * PI * 0.62) * (1 + 0.25 * Math.sin(g)) * (v < 0.97 ? 1 : 0.9) + o + 0.0018 * ruido(Math.sin(g) * 4, v * 6, Math.cos(g) * 4)); p.y -= 0.02 * v * v; p.z += 0.012 * v; return p }, [-PI, PI, 32], [0, 1, 10], { grosor: 0.003, col: (g) => tono(col, Math.floor((g + PI) / (PI / 4)) % 2 ? 1 : 0.88), w })
    c.pano((g, v, o) => { const p = cas(g, borde(g) + 0.02, 0.008 + v * 0.05 * Math.cos(g * 1.48) ** 0.7); p.y += o - v * v * 0.017; return p }, [1.05, -1.05, 14], [0, 1, 4], { grosor: 0.005, base: -0.002, fondo: true, col: tono(col, 0.72), w }); c.pano((g, v, o) => cas(g, corre(g, v), 0.009 + o), VU, [-0.05, 0.09, 1], { grosor: 0.003, col: tono(col, 0.62), w }); c.bola(cas(0, PI / 2, 0.012).toArray(), [0.008, 0.005, 0.008], { nu: 7, nv: 4, col: tono(col, 0.65), w })
  }
  if (A.gorro === 'panuelo') { c.pano((g, v, o) => cas(g, corre(g, v), 0.0065 + 0.0014 * Math.sin(g * 5 + v * 9) + o), [-PI, PI, 32], [-0.04, 1, 10], { grosor: 0.002, col, w }); c.pano((g, v, o) => cas(g, corre(g, v), 0.0095 + o), VU, [-0.06, 0.1, 2], { grosor: 0.0025, col: tono(col, 0.75), w }); c.bola(arr(0, 0.024, -0.127), [0.0145, 0.012, 0.011], { nu: 8, nv: 5, col: tono(col, 0.8), w }); for (const s of [-1, 1]) c.tubo([arr(s * 0.006, 0.02, -0.128), arr(s * 0.022, -0.012, -0.142), arr(s * 0.026, -0.058, -0.134)], [0.006, 0.014, 0.011], [0.004, 0.003, 0.002], { n: 6, pasos: 6, col: tono(col, 0.9), w }) }
}
