// El minero, cosido a mano desde su aspecto: cabeza, pelo, ropa, manos y huesos. Frente +z, su izquierda +x, 1.75 m.
import * as T from 'three'
import { el, cap, un, cut } from './nucleo/campo.js'
import { MAT, MAT_MANO } from './modelos.js'
import { ruido, mix, lim, suave } from './ruido.js'
import { tallar, cortes } from './tallado.js'
import { Costura, curva, TELA, CUERO, PIEL, METAL, PELO } from './costura.js'
const PI = Math.PI, V = (x, y, z) => new T.Vector3(x, y, z), tono = (c, k) => { const q = new T.Color(c); return [q.r * k, q.g * k, q.b * k] }, aLista = (c) => (Array.isArray(c) ? c : new T.Color(c).toArray()), mezcla = (a, b, t) => { const p = aLista(a), q = aLista(b); return p.map((v, i) => v + (q[i] - v) * t) }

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
function tallaMano(pose, guantes) {
  const clave = pose + guantes; if (talladas.has(clave)) return talladas.get(clave)
  const H = huesosMano(pose), gr = guantes === 'nada' ? 0 : 0.0017, corta = guantes === 'mitones', ca = (x, y, z, [a, b, r0, r1]) => cap(x, y, z, ...a, r0, ...b, r1)
  const enDedo = (x, y, z, [a, b]) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; return ((x - a[0]) * u[0] + (y - a[1]) * u[1] + (z - a[2]) * u[2]) / (u[0] ** 2 + u[1] ** 2 + u[2] ** 2) }
  /** Cuánto cubre el guante: 1 tapado, 0 dedo al aire */
  const tapa = (x, y, z) => { if (!gr) return 0; if (!corta) return 1; let m = 9, q = null; for (const h of H) { const d = ca(x, y, z, h); if (d < m) { m = d; q = h } } const [, , , , i, k] = q, lim_ = i === 4 ? 1 : 0; if (k < lim_) return 1; if (k > lim_) return 0; return suave(0.6, 0.5, enDedo(x, y, z, q)) }
  const f = (x, y, z) => {
    let palma = cap(x, y, z, 0.0256, 0.0095, 0.066, 0.0172, 0.0258, 0.0092, 0.096, 0.0163); palma = un(palma, cap(x, y, z, 0.0256, -0.0095, 0.066, 0.017, 0.0258, -0.0092, 0.096, 0.0163), 0.01)
    for (let i = 0; i < 4; i++) { const a = H[i * 3][0]; palma = un(palma, cap(x, y, z, a[0] + 0.0004, a[1], a[2] + 0.002, 0.0112, 0.0262, a[1] * 0.42, 0.07, 0.0128), 0.007) } // metacarpos
    palma = un(palma, cap(x, y, z, 0.0195, 0.0145, 0.064, 0.0142, 0.0085, 0.0305, 0.043, 0.0128), 0.012); palma = un(palma, cap(x, y, z, 0.0205, -0.0175, 0.06, 0.0142, 0.0205, -0.0285, 0.02, 0.0122), 0.01)
    let d = palma; for (let i = 0; i < 5; i++) { let e = 9; for (let k = 0; k < 3; k++) { const q = H[i * 3 + k]; e = k ? un(e, ca(x, y, z, q), 0.0022) : ca(x, y, z, q) } const a = H[i * 3][0]; if (i < 4) e = un(e, el(x, y, z, a[0] + 0.0032, a[1], a[2] + 0.001, 0.0095, 0.0086, 0.0105), 0.005); const cerca = Math.hypot(x - a[0], y - a[1], z - a[2]); d = un(d, e, i === 4 ? 0.009 : mix(0.0062, 0.0011, suave(0.012, 0.024, cerca))) }
    return gr && d < 0.012 ? d - gr * tapa(x, y, z) : d
  }
  const c = 0.0033, m = tallar(f, cortes(-0.054, [0.056, c]), cortes(-0.052, [0.072, c]), cortes(pose === 'puño' ? -0.06 : -0.122, [0.03, c], [0.118, 0.0055]))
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
export function coserMano(c, A, lado, { pose = 'puño', w, M } = {}) {
  const ini = c.marca(), con = A.guantes !== 'nada', m = tallaMano(pose, A.guantes), hx = (q) => { const k = new T.Color(q); return [k.r, k.g, k.b] }, piel = hx(A.piel), cu = hx(A.cGuantes), rojo = mezcla(A.piel, '#a8402c', 0.3), una = mezcla(A.piel, '#ffe6da', 0.35), M3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]; let v = 0, u = 0
  c.tallada(m, { w, pinta: () => { const [g, q, y, n, b] = m.d.subarray(v * 5, v++ * 5 + 5); let p = M3(piel, rojo, y * 0.55 + n * 0.4); p = M3(p, una, q); const k = (1 + n * 0.22) * (1 - b * 0.45); return M3(p, [cu[0] * k, cu[1] * k, cu[2] * k], suave(0.3, 0.7, g)) }, inf: () => { const [g, q] = m.d.subarray(u * 5, u++ * 5 + 5); return g > 0.5 ? CUERO : q > 0.5 ? [0.34, 0.05, 0] : PIEL } })
  if (con) { const costura = tono(A.cGuantes, 0.6); for (let i = 0; i < 3; i++) { const y = 0.0215 - i * 0.0214; c.tubo([[0.0452, y * 0.7, 0.047], [0.0455, y * 0.9, 0.022], [0.0445, y, 0.0], [0.0415, y, -0.012]], 0.0011, 0.0011, { n: 4, pasos: 5, frente: [0, 1, 0], col: costura, inf: CUERO, w }) } }
  const E = new T.Matrix4().makeScale(lado, 1, 1); c.mover(ini, M ? M.clone().multiply(E) : E); return c
}
/** De la muñeca (origen) hacia +z: piel o puño del guante. Arranca redondo, así dobla sin abrirse. */
function coserAntebrazo(c, A, { w, M, largo = 0.075 } = {}) {
  const ini = c.marca(), con = A.guantes !== 'nada', g = con ? 0.0018 : 0, col = con ? A.cGuantes : A.piel, inf = con ? CUERO : PIEL
  c.tubo([[0, 0, -0.014], [0, 0, 0.0], [0, 0, 0.022], [0, 0, largo]], [0.0235 + g, 0.0262 + g, 0.0272 + g, 0.034 + g], [0.0155 + g, 0.0172 + g, 0.0188 + g, 0.029 + g], { n: 20, pasos: 9, frente: [1, 0, 0], col, inf, w, punta: [1, 0] })
  if (con) { const t = tono(A.cGuantes, 0.62); c.tubo([[0, 0, 0.006], [0, 0, 0.0165]], 0.0296, 0.0207, { n: 20, frente: [1, 0, 0], col: t, inf, w, punta: [0.12, 0.12] }); c.bola([0.0212, 0.004, 0.0112], [0.0028, 0.0052, 0.0044], { nu: 8, nv: 5, col: '#8d8478', inf: METAL, w }) }
  if (M) c.mover(ini, M); return c
}
const telaManga = (A) => (A.abrigo === 'campera' ? A.cAbrigo : A.cCamisa)
/** En primera persona el lente achica lo que está cerca del borde: mano y brazo van más robustos. El físico elegido también cuenta. */
const GMANO = 1.36, GBRAZO = 1.54
/** Mano y manga en primera persona. lado: 1 derecha, -1 izquierda. */
export function manoPropia(A, lado, pose = 'puño') { const c = new Costura(); coserMano(c, A, lado, { pose }); const m = new T.Mesh(c.geometria(0.85).scale(GMANO, GMANO, GMANO), MAT_MANO); m.receiveShadow = false; return m }
/** Punto de la mano donde nace la manga */
export const munecaDe = (lado) => [MUNECA[0] * lado * GMANO, MUNECA[1], MUNECA[2] * GMANO]
export function mangaPropia(A, lado) { // sale de la muñeca (origen) hacia +z; el ancho de la muñeca va en y
  const c = new Costura(), t = telaManga(A), P = [[0, 0, 0.036], [0, 0, 0.11], [0, 0.002, 0.23], [0, 0, 0.38], [0, -0.004, 0.86]]; coserAntebrazo(c, A, { M: lado < 0 ? new T.Matrix4().makeScale(-1, 1, 1) : null })
  c.tubo(P, [0.039, 0.045, 0.056, 0.062, 0.074], [0.034, 0.041, 0.053, 0.06, 0.072], { n: 20, pasos: 26, frente: [1, 0, 0], col: t, inf: TELA, punta: [0, 0], bulto: (g, q) => 1 + 0.05 * Math.sin(q * 34 + Math.sin(g + 1) * 2.4) * suave(0.02, 0.2, q) + 0.05 * ruido(Math.cos(g) * 2, Math.sin(g) * 2, q * 9) })
  c.tubo([[0, 0, 0.026], [0, 0, 0.033], [0, 0, 0.072]], [0.0395, 0.0415, 0.044], [0.0335, 0.0355, 0.0385], { n: 20, pasos: 3, frente: [1, 0, 0], col: tono(t, 0.8), inf: TELA, punta: [0, 0] }); c.tubo([[0, 0, 0.069], [0, 0, 0.0745]], 0.0452, 0.0398, { n: 20, frente: [1, 0, 0], col: tono(t, 0.55), inf: TELA, punta: [0, 0] })
  c.bola([0.0372 * lado, 0.006, 0.05], [0.004, 0.0068, 0.0068], { nu: 9, nv: 5, col: '#8d8070', inf: METAL }); c.pano((g, v, o) => { const r = mix(0.0395, 0.028, v); return V(Math.cos(g) * r * 0.86, Math.sin(g) * r, 0.0262 + v * 0.016 + o) }, [PI, -PI, 20], [0, 1, 1], { col: tono(t, 0.3), w: null })
  const k = GBRAZO * mix(1, CUERPOS[A.cuerpo].m, 0.5); return new T.Mesh(c.geometria(0.8).scale(k, k, 1.16), MAT_MANO)
}

/* ---------- Cuerpo ---------- */
const CUERPOS = { medio: { h: 1, p: 1, c: 1, q: 1, m: 1 }, menudo: { h: 0.91, p: 0.92, c: 0.88, q: 0.94, m: 0.88 }, fornido: { h: 1.12, p: 1.1, c: 1.04, q: 1.02, m: 1.14 }, curvo: { h: 0.93, p: 1.06, c: 0.9, q: 1.1, m: 0.95 }, robusto: { h: 1.06, p: 1.14, c: 1.27, q: 1.12, m: 1.12 } }
const CARAS = { angulosa: { an: 1, man: 1.06, men: 1.12, pom: 1, lar: 1, lab: 0.9, sur: 0 }, redonda: { an: 1.07, man: 1.12, men: 0.92, pom: 1.1, lar: 0.95, lab: 1.1, sur: 0 }, fina: { an: 0.93, man: 0.82, men: 0.85, pom: 1.12, lar: 1.02, lab: 1.22, sur: 0 }, curtida: { an: 1, man: 1.02, men: 1.05, pom: 0.9, lar: 1.03, lab: 0.75, sur: 1 } }
const NARICES = { media: [1, 1], chica: [0.82, 0.88], ancha: [1, 1.38], larga: [1.25, 1.05] }
const ANG = 0.3, DIR = [Math.sin(ANG), -Math.cos(ANG)], CAB = [0, 1.628, 0.006], ESC_CAB = 1.05

export function crearMinero(A) {
  const B = CUERPOS[A.cuerpo], F = CARAS[A.cara], [nLar, nAn] = NARICES[A.nariz], xh = 0.17 * B.h, hom = [xh, 1.39, -0.008], cod = [xh + DIR[0] * 0.28, 1.39 + DIR[1] * 0.28, -0.012], mun = [xh + DIR[0] * 0.53, 1.39 + DIR[1] * 0.53, 0], xc = 0.092 * B.q
  const def = [['cadera', null, [0, 0.96, 0]], ['pecho', 'cadera', [0, 1.14, 0]], ['cabeza', 'pecho', [0, 1.5, -0.006]]]
  for (const [l, s] of [['I', 1], ['D', -1]]) def.push(['brazo' + l, 'pecho', [hom[0] * s, hom[1], hom[2]]], ['ante' + l, 'brazo' + l, [cod[0] * s, cod[1], cod[2]]], ['mano' + l, 'ante' + l, [mun[0] * s, mun[1], mun[2]]], ['muslo' + l, 'cadera', [xc * s, 0.92, 0]], ['pierna' + l, 'muslo' + l, [(xc + 0.006) * s, 0.5, 0.008]], ['pie' + l, 'pierna' + l, [(xc + 0.01) * s, 0.09, -0.012]])
  const hu = {}, pos = {}, ind = {}, raiz = new T.Group(); def.forEach(([n, pa, p], i) => { const b = new T.Bone(), q = pa ? pos[pa] : [0, 0, 0]; b.name = n; b.position.set(p[0] - q[0], p[1] - q[1], p[2] - q[2]); hu[n] = b; pos[n] = p; ind[n] = i; (pa ? hu[pa] : raiz).add(b) })
  const c = new Costura(ind), cab = [['cabeza', 1]]
  const campera = A.abrigo === 'campera', jard = A.abrigo === 'jardinero', manga = telaManga(A), pant = jard ? A.cAbrigo : A.cPantalon

  /* Torso */
  const Y = [0.79, 0.9, 1.0, 1.1, 1.22, 1.32, 1.4, 1.445, 1.485], An = [0.18, 0.168, 0.153, 0.152, 0.17, 0.186, 0.182, 0.14, 0.072], Fr = [0.128, 0.118, 0.112, 0.114, 0.13, 0.13, 0.105, 0.078, 0.062], At = [0.13, 0.124, 0.108, 0.106, 0.114, 0.118, 0.104, 0.082, 0.066], Zc = [0, 0, 0.003, 0.004, 0.004, 0, -0.008, -0.012, -0.012]
  const enY = (y) => { let i = 0; while (i < Y.length - 2 && y > Y[i + 1]) i++; return (i + lim((y - Y[i]) / (Y[i + 1] - Y[i]))) / (Y.length - 1) }
  const ancho = (y) => { const h = mix(B.h, 1, suave(1.42, 1.47, y)), k = y < 1.05 ? mix(B.q, B.c, suave(0.9, 1.04, y)) : mix(B.c, h, suave(1.08, 1.28, y)); return k }
  const torso = (g, y, o = 0) => {
    const t = enY(y), k = ancho(y), s = Math.sin(g), z = Math.cos(g), n = (Math.abs(s) ** 2.5 + Math.abs(z) ** 2.5) ** (-1 / 2.5), pe = mix(1, B.p, suave(1.05, 1.25, y)) * mix(1, k, 0.45)
    const pan = B.c > 1.1 ? 0.045 * Math.exp(-(((y - 1.06) / 0.11) ** 2)) * Math.max(0, z) : 0, busto = A.cuerpo === 'curvo' ? 0.036 * Math.exp(-(((y - 1.27) / 0.065) ** 2) - ((Math.abs(g) - 0.55) / 0.42) ** 2) : 0
    return V(s * n * (curva(An, t) * k + o), y, curva(Zc, t) + z * n * ((z > 0 ? curva(Fr, t) : curva(At, t)) * pe + o + pan + busto))
  }
  const pT = (q) => { const p = suave(0.98, 1.2, q.y), b = suave(0.12, 0.2, Math.abs(q.x)) * suave(1.26, 1.4, q.y) * 0.45, n = 'brazo' + (q.x > 0 ? 'I' : 'D'); return [['cadera', (1 - p) * (1 - b)], ['pecho', p * (1 - b)], [n, b]] }
  const arruga = (g, y, k = 1) => k * (0.0045 * Math.sin(y * 58 + Math.sin(g * 2) * 3) * suave(1.18, 1.02, y) * suave(0.86, 0.95, y) + 0.004 * ruido(Math.sin(g) * 3, y * 13, Math.cos(g) * 3))
  const paño = (f, o = 0) => (g, y, d) => torso(g, y, d + (f ? arruga(g, y, f) : 0) + o)
  const vuelta = [-PI, PI, 30], cinto = (y, h, o, col, inf = CUERO) => c.pano(paño(0, o), vuelta, [y - h / 2, y + h / 2, 1], { grosor: 0.006, col, inf, w: pT })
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
    c.pano(paño(1, 0.005), vuelta, [0.9, 1.478, 18], { grosor: 0.003, col: A.cCamisa, w: pT })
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
    c.pano(paño(0.4, 0.013), vuelta, [0.85, 1.045, 7], { grosor: 0.006, col: A.cAbrigo, w: pT }); c.pano(paño(0.2, 0.014), [-0.72, 0.72, 10], [1.03, 1.29, 8], { grosor: 0.007, base: -0.01, col: A.cAbrigo, w: pT }); c.pano(paño(0, 0.019), [-0.74, 0.74, 10], [1.268, 1.294, 1], { grosor: 0.005, col: tono(A.cAbrigo, 0.7), w: pT })
    c.pano(paño(0, 0.02), [-0.34, 0.34, 5], [1.12, 1.215, 3], { grosor: 0.006, col: tono(A.cAbrigo, 0.88), w: pT }); c.pano(paño(0, 0.02), [-0.36, 0.36, 5], [1.205, 1.225, 1], { grosor: 0.009, col: tono(A.cAbrigo, 0.66), w: pT })
    for (const s of [-1, 1]) { // tiradores por encima del hombro
      const a = torso(s * 0.55, 1.275, 0.022), P = [a, torso(s * 0.56, 1.36, 0.02), torso(s * 0.72, 1.425, 0.02), V(s * 0.093, 1.468, -0.012), torso(s * (PI - 0.62), 1.42, 0.018), torso(s * (PI - 0.45), 1.3, 0.016), torso(s * (PI - 0.25), 1.04, 0.022)].map((q) => q.toArray())
      c.tubo(P, 0.017, 0.0045, { n: 6, pasos: 20, frente: [0, 0.6, 1], col: tono(A.cAbrigo, 0.82), w: [['pecho', 1]], cuadrado: 4 }); c.pano((u, v, o) => torso(s * 0.55 + u, v, 0.027 + o), [-0.09, 0.09, 2], [1.262, 1.29, 1], { grosor: 0.005, col: '#a08c63', inf: METAL, w: pT }) }
  }
  if (!jard) { cinto(campera ? 1.03 : 0.99, 0.034, campera ? 0.02 : 0.012, '#3b2618'); if (campera) { c.pano(paño(0, 0.026), [-0.2, 0.2, 3], [1.008, 1.052, 1], { grosor: 0.007, col: '#a08c63', inf: METAL, w: pT }); c.pano(paño(0, 0.03), [-0.13, 0.13, 2], [1.018, 1.042, 1], { grosor: 0.005, col: '#3b2618', inf: CUERO, w: pT }) } }
  // Cuello de la ropa: banda y solapas
  const cRopa = campera ? A.cAbrigo : A.cCamisa, cu = (g, v, o) => { const ab = lim(1 - Math.abs(g) / 0.9), r = 0.068 + v * 0.018 + o; return V(Math.sin(g) * r * 1.05, 1.462 + v * 0.045 - ab * 0.03 * v - ab * 0.012, -0.012 + Math.cos(g) * r * 1.02) }
  c.pano(cu, [0.16, 2 * PI - 0.16, 22], [0, 1, 3], { grosor: 0.007, base: -0.002, col: tono(cRopa, 0.92), w: [['pecho', 1]] })
  c.pano((g, v, o) => { const r = 0.084 + v * 0.034 + o * 0.7, ab = lim(1 - Math.abs(g > PI ? 2 * PI - g : g) / 1.1); return V(Math.sin(g) * r * 1.1, 1.503 - v * (0.034 + ab * 0.03) - ab * 0.036 + o, -0.012 + Math.cos(g) * r * 1.02) }, [2 * PI - 0.2, 0.2, 22], [0, 1, 2], { grosor: 0.007, base: -0.001, fondo: true, col: tono(cRopa, 0.8), w: [['pecho', 1]] })
  // Cuello de piel
  c.tubo([[0, 1.43, -0.016], [0, 1.49, -0.01], [0, 1.56, 0.0]], [0.056 * mix(1, B.m, 0.7), 0.052 * mix(1, B.m, 0.7), 0.054 * mix(1, B.m, 0.6)], [0.054, 0.051, 0.055], { n: 14, pasos: 5, col: tono(A.piel, 0.9), inf: PIEL, w: (t) => [['pecho', 1 - suave(0.2, 0.8, t)], ['cabeza', suave(0.2, 0.8, t)]] })
  if (A.cuello === 'panuelo') { const pañ = [['pecho', 0.8], ['cabeza', 0.2]]
    c.pano((g, v, o) => { const ab = Math.max(0, Math.cos(g)), h = 0.5 + 0.5 * Math.sin(v * PI), r = 0.064 + 0.02 * h + 0.005 * Math.sin(g * 9 + v * 7) + o; return V(Math.sin(g) * r * 1.03, 1.478 + v * 0.052 - ab * 0.028 * (1 - v * 0.4), -0.01 + Math.cos(g) * r * 1.06) }, [-PI, PI, 26], [0, 1, 5], { grosor: 0.003, col: A.cCuello, w: pañ })
    c.pano((u, v, o) => { const an = 0.062 * (1 - v) ** 0.8; return V(u * an + 0.006 * v, 1.478 - v * 0.108 + 0.03 * u * u * (1 - v), torso(u * an * 5, Math.min(1.44, 1.478 - v * 0.108), 0).z + mix(0.034, 0.03, v) + 0.008 * (1 - Math.abs(u)) * (1 - v) + 0.003 * Math.sin(u * 7 + v * 3) - 0.026 * u * u * (1 - v) + o) }, [-1, 1, 6], [0.97, 0, 6].map((q, i) => (i === 0 ? 0.97 : q)), { grosor: 0.004, base: -0.002, col: tono(A.cCuello, 0.9), w: pañ })
    c.bola([0.004, 1.476, 0.087], [0.017, 0.0135, 0.012], { nu: 8, nv: 5, col: tono(A.cCuello, 0.75), w: pañ }) }

  /* Brazos y manos */
  for (const [l, s] of [['I', 1], ['D', -1]]) {
    const L = (t, d = 0) => [s * (hom[0] + DIR[0] * t), hom[1] + DIR[1] * t, mix(hom[2], 0, t / 0.53) + d], hB = 'brazo' + l, hA = 'ante' + l, hM = 'mano' + l
    const w = (t) => { const k = suave(0.42, 0.66, t), p = 0.35 * suave(0.2, 0, t); return [[hB, (1 - k) * (1 - p)], [hA, k], ['pecho', (1 - k) * p]] }, g = B.m * (campera ? 1.08 : 1)
    c.tubo([L(-0.022), L(0.05), L(0.16), L(0.28, -0.004), L(0.4), L(0.5)], [0.036 * g, 0.053 * g, 0.053 * g, 0.048 * g, 0.045 * g, 0.039 * g], [0.046 * g, 0.063 * g, 0.059 * g, 0.052 * g, 0.047 * g, 0.039 * g], { n: 18, pasos: 24, col: manga, w, bulto: (a, t) => 1 + 0.045 * Math.sin(t * 50 + Math.sin(a) * 2.2) * Math.exp(-(((t - 0.55) / 0.13) ** 2)) + 0.04 * Math.sin(t * 60 + Math.cos(a) * 2) * suave(0.78, 0.95, t) + 0.045 * ruido(Math.cos(a) * 2 + s * 5, Math.sin(a) * 2, t * 9), punta: [1, 0] })
    c.tubo([L(0.468), L(0.503), L(0.51)], [0.0425 * g, 0.0405 * g, 0.038 * g], [0.0425 * g, 0.0405 * g, 0.038 * g], { n: 18, pasos: 3, col: tono(manga, 0.78), w: [[hA, 1]], punta: [0, 0.25] })
    if (campera) c.tubo([L(0.25, -0.0325), L(0.31, -0.0325)], [0.03, 0.03], [0.022, 0.022], { n: 8, pasos: 2, col: tono(A.cAbrigo, 0.7), w: [[hB, 0.5], [hA, 0.5]] }) // codera
    // La mano: del marco del puño (antebrazo +z, mango +y) al brazo caído
    const y = V(0, 0, 1), z = V(-DIR[0] * s, -DIR[1], 0), x = y.clone().cross(z), M = new T.Matrix4().makeBasis(x, y, z), fin = V(...L(0.53)); M.setPosition(fin.clone().sub(V(...munecaDe(s > 0 ? -1 : 1)).applyMatrix4(M)))
    coserMano(c, A, s > 0 ? -1 : 1, { pose: A.puño === 'dos' || (l === 'I' && A.puño !== false) ? 'puño' : 'suelta', w: [[hM, 1]], M }); const Mb = M.clone().setPosition(fin); if (s > 0) Mb.multiply(new T.Matrix4().makeScale(-1, 1, 1)); coserAntebrazo(c, A, { w: [[hA, 1]], M: Mb, largo: 0.06 }); if (l === 'I') raiz.userData.agarre = { p: V(0, 0, 0).applyMatrix4(M).sub(V(...pos[hM])), q: new T.Quaternion().setFromRotationMatrix(M) }
  }

  /* Piernas y botas */
  const b2 = tono(A.cBotas, 0.62), qA = mix(1, B.q, 0.8)
  c.pano((g, y, o) => torso(g, y, o + (y < 0.93 ? 0.002 : 0)), vuelta, [0.845, 1.02, 5], { grosor: 0.004, col: pant, w: [['cadera', 1]] })
  c.bola([0, 0.862, 0], [0.13 * qA, 0.075, 0.108 * qA], { nu: 14, nv: 6, col: pant, w: [['cadera', 1]] })
  for (const [l, s] of [['I', 1], ['D', -1]]) {
    const hU = 'muslo' + l, hP = 'pierna' + l, hF = 'pie' + l, x = xc * s, w = (t) => { const k = suave(0.5, 0.78, t), q = suave(0.25, 0, t) * 0.6; return [[hU, (1 - k) * (1 - q)], [hP, k], ['cadera', (1 - k) * q]] }
    c.tubo([[x, 0.92, 0], [x * 1.01, 0.78, 0.003], [x * 1.03, 0.63, 0.006], [x * 1.05, 0.49, 0.008], [x * 1.08, 0.37, 0], [x * 1.09, 0.27, -0.006]], [0.088 * qA, 0.085 * qA, 0.074 * qA, 0.063, 0.066, 0.06], [0.105 * qA, 0.096 * qA, 0.081 * qA, 0.068, 0.07, 0.064], { n: 14, pasos: 26, col: pant, w, punta: [0, 0], bulto: (a, t) => 1 + 0.04 * Math.sin(t * 44 + Math.sin(a) * 2.5) * Math.exp(-(((t - 0.64) / 0.1) ** 2)) + 0.055 * Math.sin(t * 40 + Math.cos(a) * 1.6) * suave(0.78, 0.92, t) + 0.04 * ruido(Math.cos(a) * 2, Math.sin(a) * 2 + s * 4, t * 9) })
    if (jard || A.abrigo === 'chaleco') c.tubo([[x * 1.035, 0.55, 0.043], [x * 1.05, 0.44, 0.042]], [0.04, 0.038], [0.036, 0.035], { n: 10, pasos: 3, col: tono(pant, 0.75), w: [[hU, 0.5], [hP, 0.5]] }) // rodillera
    // Bota: caña, vuelta, empeine, puntera, suela y taco
    const X = (xc + 0.01) * s, wb = [[hP, 1]], wf = [[hF, 1]], abre = 0.05 * s
    c.tubo([[X, 0.3, -0.008], [X, 0.22, -0.01], [X, 0.13, -0.014], [X, 0.075, -0.012]], [0.063, 0.058, 0.05, 0.047], [0.067, 0.063, 0.057, 0.06], { n: 14, pasos: 9, col: A.cBotas, inf: CUERO, punta: [0, 0], w: (t) => [[hP, 1 - suave(0.55, 0.95, t)], [hF, suave(0.55, 0.95, t)]], bulto: (a, t) => 1 + 0.035 * Math.sin(t * 30 + Math.sin(a) * 2) * suave(0.4, 0.8, t) })
    c.tubo([[X, 0.308, -0.008], [X, 0.268, -0.009]], [0.069, 0.067], [0.073, 0.071], { n: 14, pasos: 2, col: b2, inf: CUERO, w: wb, punta: [0, 0] })
    const f = (z) => X + abre * (z + 0.05) * 1.2, pie = [-0.078, -0.045, 0.01, 0.065, 0.115, 0.158, 0.182]
    c.tubo(pie.map((z, i) => [f(z), [0.056, 0.066, 0.07, 0.058, 0.05, 0.045, 0.04][i], z]), [0.034, 0.045, 0.046, 0.049, 0.052, 0.046, 0.03], [0.034, 0.046, 0.05, 0.04, 0.033, 0.028, 0.02], { n: 14, pasos: 13, frente: [0, 1, 0], col: (t) => (t > 0.76 ? b2 : A.cBotas), inf: CUERO, w: wf, cuadrado: 2.4 })
    const sue = (z0, z1, y0, y1, k) => c.tubo([[0, y1, 0], [0, y0, 0]].map(([, y]) => [f((z0 + z1) / 2), y, (z0 + z1) / 2]), k, (z1 - z0) / 2, { n: 18, frente: [abre * 1.2, 0, 1], col: '#1d1612', inf: CUERO, w: wf, cuadrado: 2.6, punta: [0, 0] }); sue(-0.098, 0.206, 0.012, 0.03, 0.0545); sue(-0.1, -0.012, 0, 0.026, 0.049); sue(0.035, 0.2, 0, 0.02, 0.0525)
    for (let i = 0; i < 5; i++) { const y = 0.098 + i * 0.03, z = [0.066, 0.052, 0.046, 0.047, 0.05][i]; c.tubo([[X - 0.024, y + 0.004, z - 0.008], [X, y, z + 0.0035], [X + 0.024, y + 0.004, z - 0.008]], 0.0032, 0.0032, { n: 5, pasos: 4, frente: [0, 1, 0], col: '#b79a68', w: i ? wb : wf }) }
  }
  cabeza(c, A, F, nLar, nAn, cab)
  const g = c.geometria(0.68), m = new T.SkinnedMesh(g, MAT); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; raiz.add(m); raiz.updateMatrixWorld(true); m.bind(new T.Skeleton(def.map((d) => hu[d[0]]), def.map((d) => new T.Matrix4().makeTranslation(-d[2][0], -d[2][1], -d[2][2]))), new T.Matrix4())
  return { grupo: raiz, malla: m, huesos: hu, agarre: raiz.userData.agarre, triangulos: g.attributes.position.count / 3, quitar() { g.dispose(); m.skeleton.dispose(); raiz.removeFromParent() } }
}

/** Pose al caminar, para la sombra del jugador. fase: pasos dados. */
export function poseAndar(h, fase, k, brazo) {
  const q = Math.sin(fase) * k, r = Math.cos(fase) * k; h.cadera.position.y = 0.96 - 0.02 * k * Math.abs(Math.sin(fase)); h.pecho.rotation.set(0.05 * k, -0.1 * q, 0)
  h.musloI.rotation.x = -0.5 * q; h.musloD.rotation.x = 0.5 * q; h.piernaI.rotation.x = 0.1 + 0.55 * Math.max(0, r); h.piernaD.rotation.x = 0.1 + 0.55 * Math.max(0, -r); h.brazoI.rotation.set(0.4 * q, 0, 0.1); h.anteI.rotation.x = -0.4; h.brazoD.rotation.set(-0.7 - brazo * 0.9, 0, 0); h.anteD.rotation.x = -0.9 + brazo * 0.4
}

/* ---------- Cabeza ---------- */
const cabezas = new Map()
function cabeza(c, A, F, nLar, nAn, w) {
  const con = A.gorro !== 'nada', an = F.an, U = (x, y, z) => V(CAB[0] + x * ESC_CAB, CAB[1] + y * ESC_CAB, CAB[2] + z * ESC_CAB), arr = (x, y, z) => U(x, y, z).toArray(), piel = A.piel
  const OJO = [0.0312, 0.0015, 0.0722], RO = 0.0131, zN = 0.0095 * nLar
  // La abertura del ojo es una almendra (b: ángulo de costado, hacia afuera; da el ángulo de alto)
  const parpado = (b, k, p) => 0.055 * b - 0.02 + k * Math.max(0, 1 - Math.abs(b / 1.02) ** p), pArr = (b) => parpado(b, 0.43, 2.3), pAba = (b) => parpado(b, -0.35, 2)
  const f = (x, y, z) => {
    const a = Math.hypot(x, 0.0028); let d = el(a, y, z, 0, 0.036, -0.014, 0.0745 * mix(1, an, 0.5), 0.082, 0.094)
    d = un(d, el(a, y, z, 0, -0.028, 0.02, 0.0585 * an, 0.074 * F.lar, 0.0675), 0.04)
    d = un(d, cap(a, y, z, 0.0445 * F.man, -0.05, 0.01, 0.0155, 0.0135, -0.097 * F.lar, 0.0615, 0.0158), 0.044) // mandíbula
    d = un(d, el(a, y, z, 0.007 * F.men, -0.101 * F.lar, 0.0705, 0.0155 * F.men, 0.0135, 0.0142), 0.026)
    d = un(d, el(a, y, z, 0.0435 * an, -0.0165, 0.0565, 0.018, 0.0135 * F.pom, 0.0175), 0.03); d = un(d, el(a, y, z, 0.034 * an, -0.047, 0.055, 0.019, 0.021, 0.0165), 0.03) // pómulo y mejilla
    d = un(d, cap(a, y, z, 0.007, 0.0245, 0.0825, 0.0085, 0.043, 0.0225, 0.066, 0.0078), 0.022); d = cut(d, el(a, y, z, OJO[0], 0.0005, 0.1005, 0.0195, 0.0122, 0.0205), 0.015) // ceja y cuenca
    d = un(d, cap(a, y, z, 0, 0.0145, 0.0848, 0.0056, 0, -0.0265, 0.0925 + zN, 0.0074 * mix(1, nAn, 0.6)), 0.0135); d = un(d, el(a, y, z, 0.0018, -0.0295, 0.0935 + zN, 0.0088 * nAn, 0.0078, 0.0085), 0.007) // tabique y punta
    d = un(d, el(a, y, z, 0.0112 * nAn, -0.0335, 0.0895 + zN * 0.4, 0.0066 * nAn, 0.0058, 0.0088), 0.0065); d = cut(d, el(a, y, z, 0.0064 * nAn, -0.0405, 0.0935 + zN * 0.55, 0.0036 * nAn, 0.0038, 0.0062), 0.003)
    d = un(d, el(a, y, z, 0, -0.063, 0.0765, 0.0255, 0.019, 0.0158), 0.022); if (F.sur) d = cut(d, cap(a, y, z, 0.0205, -0.035, 0.0965, 0.001, 0.031, -0.064, 0.083, 0.001), 0.014 * F.sur)
    d = cut(d, cap(a, y, z, 0, -0.046, 0.0975, 0.0036, 0, -0.0545, 0.0975, 0.0034), 0.006) // surco sobre el labio
    d = un(d, cap(a, y, z, 0.0035, -0.0612, 0.0915, 0.0035 * F.lab, 0.0165, -0.0651, 0.0848, 0.0018), 0.0055); d = un(d, cap(a, y, z, 0, -0.0716, 0.0905, 0.0046 * F.lab, 0.0135, -0.0692, 0.0855, 0.0022), 0.0055) // labios
    d = cut(d, cap(a, y, z, 0, -0.0661, 0.0972, 0.0032, 0.0175, -0.0662, 0.0905, 0.0004), 0.0042); d = cut(d, cap(a, y, z, 0, -0.0835, 0.0925, 0.004, 0.011, -0.084, 0.0885, 0.002), 0.013)
    if (z > 0.046 && Math.abs(y) < 0.03 && a < 0.062) { const p = a - OJO[0], q = y - OJO[1], h = z - OJO[2], l = Math.hypot(p, q, h); d = un(d, l - RO - 0.0016, 0.009); if (l < 0.026) { const b = Math.asin(lim(p / l, -1, 1)), e = Math.atan2(q, h); const m = 0.13 * Math.max(0, 1 - (b / 0.95) ** 2) - 0.012; d = cut(d, Math.max(e - pArr(b) - m, pAba(b) - m - e, Math.abs(b) - 1.0, (l - 0.0205) / RO) * RO, 0.0018) } } // párpados
    return d
  }
  const oreja = (x, y, z) => { // borde enrollado, cuenco y lóbulo
    const a = Math.abs(x) + 0.0745 - 0.0745 * mix(1, an, 0.55); if (a < 0.058 || Math.abs(y) > 0.05) return 1
    let d = cap(a, y, z, 0.0728, 0.012, -0.003, 0.0032, 0.0782, 0.0268, -0.0105, 0.0038); d = un(d, cap(a, y, z, 0.0782, 0.0268, -0.0105, 0.0038, 0.0845, 0.0195, -0.0225, 0.0036), 0.003); d = un(d, cap(a, y, z, 0.0845, 0.0195, -0.0225, 0.0036, 0.0828, -0.0035, -0.0215, 0.0034), 0.003); d = un(d, cap(a, y, z, 0.0828, -0.0035, -0.0215, 0.0034, 0.0762, -0.0225, -0.0085, 0.0052), 0.003)
    d = un(d, el(a, y, z, 0.0765, 0.003, -0.0125, 0.0046, 0.0215, 0.0118), 0.004); d = un(d, cap(a, y, z, 0.0798, 0.0155, -0.0155, 0.002, 0.0785, -0.009, -0.0125, 0.0026), 0.004); return cut(d, el(a, y, z, 0.0805, -0.001, -0.0075, 0.0036, 0.0085, 0.0045), 0.003)
  }
  const largoDe = (g, h) => { const x = Math.sin(g) * Math.cos(h), y = Math.sin(h), z = Math.cos(g) * Math.cos(h); let r = 0.17; for (let i = 0; i < 40; i++) { const d = f(x * r, y * r, z * r); if (d < 0.0002) break; r -= d * 0.85 } return [x * r, y * r, z * r, r] }, clave = A.cara + A.nariz, previa = cabezas.get(clave) || { en: new Map() }, en = (g, h) => { const k = Math.round(g * 8000) * 65536 + Math.round(h * 8000); let q = previa.en.get(k); if (!q) previa.en.set(k, q = largoDe(g, h)); return q }; cabezas.set(clave, previa) // la forma no cambia con la ropa ni los colores: se talla una vez
 
  const lon = (u) => PI * (0.42 * u + 0.58 * u ** 3), lat = (v) => -0.2 + (v > 0 ? (PI / 2 + 0.2) * (0.5 * v + 0.5 * v * v) : (PI / 2 - 0.2) * (0.5 * v - 0.5 * v * v))
  const sup = (corre) => (u, v, o) => { const [x, y, z, r] = en(lon(u), lat(v)), e = o + (corre ? corre(x, y, z) : 0), k = (r + e) / r; return U(x * k, y * k, z * k) }, G = [[-1, 1, 52], [-1, 1, 42]], donde = (fn) => (u, v) => { const [x, y, z] = en(lon(u), lat(v)); return fn(x, y, z) }
  // Regiones de la barba y del pelo. Positivo: adentro.
  const barbaEn = (x, y, z) => { const a = Math.abs(x), borde = mix(-0.0485, 0.0, suave(0.026, 0.07, a) ** 1.25); return Math.min(borde - y, z + 0.012 + Math.max(0, -y - 0.05) * 0.2, (Math.hypot(a * 0.72, (y + 0.0662) * 1.55) - 0.0182) * 1.2) }
  const peloEn = (x, y, z) => { const a = Math.abs(x), at = Math.atan2(a, z), base = at < 0.75 ? 0.083 - 0.012 * suave(0.2, 0.7, at) : at < 1.25 ? mix(0.071, -0.012, suave(0.75, 1.25, at)) : at < 1.75 ? mix(-0.012, 0.022, suave(1.25, 1.75, at)) : mix(0.022, -0.075, suave(1.75, 2.1, at)); return y - base }
  const hx = (q) => new T.Color(q).toArray(), base = hx(piel), rub = mezcla(piel, '#b03a28', 0.3), osc = mezcla(tono(piel, 0.62), '#5a2a22', 0.2), labio = mezcla(piel, '#9c3a32', 0.42), pel = hx(A.cPelo), M3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)], man = (x, y, z, a, b, c, r) => Math.exp(-((x - a) ** 2 + (y - b) ** 2 + (z - c) ** 2) / (r * r))
  // La cabeza, de una pieza: labios, rubor, cuencas, barba de días y cuero cabelludo son color por punto
  const cc = 0.0029, X = cortes(-0.094, [-0.07, 0.0036], [-0.05, 0.0055], [-0.015, 0.002], [0.015, cc], [0.05, 0.002], [0.07, 0.0055], [0.094, 0.0036]), todo = (x, y, z) => { const o = oreja(x, y, z), d = f(x, y, z); return o < 0.03 ? un(d, o, 0.005) : d }, eje = previa.malla ||= tallar(todo, X, cortes(-0.128, [-0.092, 0.0045], [-0.012, cc], [0.0135, 0.0018], [0.034, cc], [0.128, 0.008]), cortes(-0.118, [0.0, 0.0068], [0.058, 0.006], [0.118, cc]))
  c.tallada(eje, { w, lugar: arr, inf: (x, y, z) => { const a = Math.abs(x); return z > 0.07 && a < 0.021 && y < -0.057 && y > -0.077 ? [0.42, 0.05, 0] : PIEL }, pinta: (x, y, z) => {
    const a = Math.abs(x), arriba = -0.0565 - 0.0062 * (a / 0.021) ** 1.6 - 0.0012 * Math.exp(-((a / 0.0035) ** 2)), abajo = -0.0772 + 0.0098 * (a / 0.021) ** 2; let p = M3(base, rub, 0.6 * man(a, y, z, 0.043, -0.024, 0.068, 0.02) + 0.6 * man(a, y, z, 0, -0.03, 0.105, 0.0125) + 0.5 * suave(0.074, 0.084, a))
    p = M3(p, osc, 0.42 * man(a, y, z, OJO[0] + 0.001, 0.0005, 0.084, 0.0155) + 0.3 * man(a, y, z, 0.021, -0.006, 0.083, 0.009)); if (a < 0.013 * nAn && y < -0.036 && y > -0.046) p = M3(p, tono(piel, 0.2), 0.9 * man(a, y, z, 0.0064 * nAn, -0.039, 0.0935 + zN * 0.55, 0.0042))
    if (z > 0.06) { p = M3(p, labio, suave(0, 0.0022, arriba - y) * suave(0, 0.0022, y - abajo) * suave(0.0222, 0.0185, a)); p = M3(p, tono(piel, 0.2), 0.6 * suave(0.0024, 0.0004, Math.abs(y + 0.0663)) * suave(0.021, 0.016, a)) }
    if (A.barba !== 'nada') { const q = Math.max(suave(-0.003, 0.012, barbaEn(x, y, z)), z > 0.06 ? suave(0.029, 0.02, a) * suave(-0.0445, -0.0495, y) * suave(-0.063, -0.058, y) : 0); p = M3(p, pel, 0.42 * q) }
    if (A.pelo !== 'pelado') p = M3(p, pel, 0.75 * suave(-0.004, 0.004, peloEn(x, y, z)) * suave(0.079, 0.074, a)); return p } })
  // Ojos con iris, pupila y párpados
  const frente = (x, y) => { let z = 0.14; for (let i = 0; i < 40; i++) { const d = f(x, y, z); if (d < 0.0002) break; z -= d * 0.8 } return z }
  for (const s of [-1, 1]) {
    const o = [s * OJO[0], OJO[1], OJO[2]], R = RO, B = (ang, giro, r) => { const e = Math.sin(ang) * r; return U(o[0] + Math.cos(giro) * e, o[1] + Math.sin(giro) * e, o[2] + Math.cos(ang) * r) }, iris = hx(A.ojos), IR = 0.47
    c.pano((g, a, k) => B(PI / 2 - a, g, R + k), [0, 2 * PI, 24], [0, PI / 2, 24], { col: (g, a) => { const q = PI / 2 - a; if (q < 0.19) return '#070606'; if (q < IR) { const u = (q - 0.19) / (IR - 0.19), k = mix(1.75, 0.95, u) * (u > 0.8 ? 0.45 : 1) * (1 + 0.16 * Math.sin(g * 11)); return [iris[0] * k, iris[1] * k, iris[2] * k] } return mezcla('#cfc6ba', '#a87868', suave(0.75, 1.35, q)) }, inf: [0.6, 0, 0], w })
    c.bola(U(o[0] + 0.0032, o[1] + 0.0038, o[2] + 0.0124).toArray(), [0.0012, 0.0012, 0.0008], { nu: 6, nv: 4, col: '#ffffff', inf: [0.2, 0, 0.9], w })
    // Párpados: la abertura es una almendra, con el lagrimal más bajo que la punta de afuera
    const arriba = (b) => pArr(b * s), abajo = (b) => pAba(b * s), pl = (b, a, k) => { const r = R + k; return U(o[0] + Math.sin(b) * r, o[1] + Math.cos(b) * Math.sin(a) * r, o[2] + Math.cos(b) * Math.cos(a) * r) }, cp = M3(base, osc, 0.3), fin = (b) => 1 - 0.8 * suave(0.7, 1.05, Math.abs(b))
    c.pano((b, v, k) => pl(b, arriba(b) + 0.42 * v, k), [-1.12, 1.12, 20], [0, 1, 4], { grosor: (b, v) => (0.0022 - 0.0016 * v) * fin(b), base: 0.0002, col: cp, inf: PIEL, w }); c.pano((b, v, k) => pl(b, abajo(b) - 0.36 * (1 - v), k), [-1.12, 1.12, 20], [0, 1, 4], { grosor: (b, v) => (0.0005 + 0.0009 * v) * fin(b), base: 0.0002, col: cp, inf: PIEL, w })
    c.tubo(Array.from({ length: 9 }, (_, i) => { const b = s * mix(-0.86, 1.0, i / 8); return pl(b, arriba(b) - 0.01, 0.002).toArray() }), [0.0003, 0.0007, 0.0008, 0.0007, 0.0003], [0.0004, 0.0008, 0.0009, 0.0008, 0.0004], { n: 5, pasos: 16, col: tono(A.cPelo, 0.3), inf: PELO, w })
    // Cejas: anchas adentro, finas hacia la sien
    const arq = A.cejas === 'arqueadas' ? 0.0042 : 0.0006, gr = A.cejas === 'gruesas' ? 1.45 : A.cejas === 'arqueadas' ? 0.75 : 1, linea = (t) => [mix(0.0115, 0.0505, t), 0.0208 + 0.0052 * Math.sin(Math.min(1, t * 1.25) * PI * 0.62) + arq * Math.sin(t * PI) - 0.0062 * t * t], pc = (x, y, k) => arr(s * x, y, frente(s * x, y) + k)
    c.tubo(Array.from({ length: 9 }, (_, i) => { const [x, y] = linea(i / 8); return pc(x, y, 0.0006) }), [0.0021, 0.0032, 0.0035, 0.0034, 0.0031, 0.0027, 0.0021, 0.0014, 0.0005].map((q) => q * gr), [0.0012, 0.0019, 0.0021, 0.002, 0.0019, 0.0017, 0.0014, 0.001, 0.0005], { n: 10, pasos: 22, frente: [0, 0, 1], punta: [0.6, 0.5], col: (t, g) => tono(A.cPelo, 0.86 + 0.16 * Math.sin(t * 60 + g * 2)), inf: PELO, w })
  }

  /* Pelo y barba */
  const filo = (x, y, z, n, k) => 1 + k * Math.sin(Math.atan2(x, z + 0.02) * n + y * 40 + 1.5 * Math.sin(y * 60)), capa = (reg, gr, bajo) => c.recorte(sup(), ...G, donde((x, y, z) => (bajo ? Math.min(reg(x, y, z), bajo(x, z) - y) : reg(x, y, z))), { w, inf: PELO, base: -0.002, grosor: (u, v) => { const [x, y, z] = en(lon(u), lat(v)); return mix(0.25, 1, suave(0, 0.013, reg(x, y, z))) * gr(x, y, z) }, col: donde((x, y, z) => tono(A.cPelo, 0.82 + 0.36 * (0.5 + 0.5 * Math.sin(Math.atan2(x, z + 0.02) * 23 + y * 55)))) })
  const bajoGorro = con ? (x, z) => mix(0.02, 0.05, suave(-0.08, 0.08, z)) : null, pelo = A.pelo
  const mecha = (P, r, k = 1) => c.tubo(P, [r * 0.55, r, r * 0.9, r * 0.22], [r * 0.4, r * 0.62, r * 0.56, r * 0.2], { n: 6, pasos: 7, frente: [P[1][0], 0, P[1][2] + 0.02], col: tono(A.cPelo, k), inf: PELO, w })
  if (pelo !== 'pelado') {
    const gr = { corto: 0.0085, costado: 0.011, melena: 0.013, rodete: 0.0075, rulos: 0.012 }[pelo]; capa(peloEn, (x, y, z) => gr * (0.55 + 0.6 * suave(-0.06, 0.08, y)) * filo(x, y, z, 21, 0.2), bajoGorro)
    if (!con && (pelo === 'corto' || pelo === 'costado')) { // mechones peinados: filas que se tapan unas a otras
      const lado = pelo === 'costado', punto = (g, h, o) => { const x = Math.sin(g) * Math.cos(h), y = Math.sin(h), z = Math.cos(g) * Math.cos(h), R_ = en(g, h)[3] + o; return arr(x * R_, y * R_, z * R_) }
      for (let fila = 0; fila < 4; fila++) for (let i = 0; i < 11; i++) { const q = (i + (fila % 2) * 0.5) / 10.5, g = mix(-1.05, 1.05, q), az = ((i * 7 + fila * 5) % 5) / 5, h1 = [1.02, 1.2, 1.36, 1.5][fila] - 0.1 * Math.abs(g), giro = lado ? 0.42 : 0.12 * Math.sin(i * 2.4), sube = lado ? 0.008 : 0.0105, k = 1 - 0.25 * Math.abs(g)
        mecha([punto(g - giro * 0.9, h1 + 0.42, 0.007), punto(g - giro * 0.45, h1 + 0.2, 0.008 + sube * k), punto(g, h1, 0.007 + (sube + az * 0.004) * k), punto(g + giro * 0.5, h1 - 0.14 - az * 0.06, 0.006 + (fila ? 0.002 : 0.004 + az * 0.004))], 0.0125, 0.84 + az * 0.3) }
    }
    if (pelo === 'melena') for (let fila = 0; fila < 2; fila++) for (let i = 0; i < 19; i++) { const g = mix(1.2, 2 * PI - 1.2, i / 18), s = Math.sin(g), z = Math.cos(g), r = 0.086 + fila * 0.006, o = (i * 7 % 5) * 0.004; mecha([arr(s * 0.07, 0.055, z * 0.08 - 0.014), arr(s * r, 0.0 - fila * 0.01, z * (r + 0.008) - 0.014), arr(s * (r + 0.004), -0.065 - o, z * (r + 0.004) - 0.016), arr(s * (r - 0.012 + o), -0.122 - o * 2 - fila * 0.012, z * (r - 0.004) - 0.018)], 0.0155, 0.82 + (i * 5 % 4) * 0.1) }
    if (pelo === 'rodete') { const o = [0, con ? -0.018 : 0.075, con ? -0.125 : -0.105]; c.bola(arr(...o), [0.036, 0.034, 0.033], { nu: 14, nv: 9, col: (u, v) => tono(A.cPelo, 0.84 + 0.3 * (0.5 + 0.5 * Math.sin(u * 5 + v * 7))), inf: PELO, w }); c.tubo([arr(o[0], o[1] + (con ? 0.002 : -0.008), o[2] + 0.034), arr(o[0], o[1], o[2] + 0.024)], 0.026, 0.026, { n: 10, col: '#6e2f28', w, frente: [0, 1, 0] }) }
    if (pelo === 'rulos') for (let i = 0; i < 120; i++) { const y = 1 - (i + 0.5) / 120 * 1.5, r = Math.sqrt(Math.max(0, 1 - y * y)), g = i * 2.39996, d = [Math.sin(g) * r, y, Math.cos(g) * r], P = [d[0] * 0.083, 0.036 + d[1] * 0.09, -0.014 + d[2] * 0.1]; if (peloEn(...P) < 0.004 || (con && P[1] > bajoGorro(P[0], P[2]) - 0.004)) continue; const q = 0.0125 + (i * 13 % 7) * 0.0009; c.bola(arr(...P), [q, q, q], { nu: 7, nv: 5, col: tono(A.cPelo, 0.8 + (i * 5 % 5) * 0.1), inf: PELO, w }) }
  }
  if (A.barba === 'corta' || A.barba === 'larga') capa(barbaEn, (x, y, z) => (A.barba === 'larga' ? 0.013 : 0.0075) * filo(x, y, z, 27, 0.22) * (0.6 + 0.5 * suave(-0.02, -0.09, y)))
  if (A.barba === 'larga') for (let fila = 0; fila < 2; fila++) for (let i = 0; i < 9 - fila * 2; i++) { const q = i / (8 - fila * 2) * 2 - 1, z = 0.075 - q * q * 0.028 - fila * 0.012; mecha([arr(q * 0.046, -0.078, z), arr(q * 0.045, -0.108, z + 0.012), arr(q * 0.036, -0.142 - fila * 0.008, z + 0.012), arr(q * 0.018, -0.186 + q * q * 0.028 - (i % 2) * 0.008, z + 0.006)], 0.0145, 0.84 + (i % 3) * 0.12) }
  if (['bigote', 'corta', 'larga'].includes(A.barba)) for (const s of [-1, 1]) { const k = A.barba === 'bigote' ? 1.25 : 1; c.tubo([[0.001, -0.0475, 0.002], [0.012, -0.051, 0.003], [0.024, -0.0595, 0.002], [0.031, -0.071, 0.001]].map(([x, y, q]) => arr(s * x, y, frente(s * x, y) + q)), [0.0042 * k, 0.0062 * k, 0.0054 * k, 0.0018], [0.0042, 0.0056, 0.0046, 0.0018], { n: 8, pasos: 8, col: (t, g) => tono(A.cPelo, 0.85 + 0.2 * Math.sin(g * 3 + t * 6)), inf: PELO, w }) }

  /* Lo que lleva en la cabeza */
  if (!con) return
  const col = A.cGorro, cen = [0, 0.034, -0.014], ra = [0.076 * mix(1, an, 0.5) + 0.006, 0.09, 0.101], cas = (g, h, o) => { const x = Math.sin(g) * Math.cos(h), y = Math.sin(h), z = Math.cos(g) * Math.cos(h), r = 1 / Math.hypot(x / ra[0], y / ra[1], z / ra[2]) + o; return U(cen[0] + x * r, cen[1] + y * r, cen[2] + z * r) }, borde = (g) => 0.07 + 0.15 * Math.cos(g), corre = (g, v) => mix(borde(g), PI / 2, v), VU = [-PI, PI, 28]
  if (A.gorro === 'casco') {
    c.pano((g, v, o) => cas(g, corre(g, v), 0.008 + 0.004 * suave(0, 0.3, v) + o), VU, [0, 1, 10], { grosor: 0.003, col, inf: CUERO, w })
    c.pano((g, v, o) => { const q = v * (0.025 + 0.018 * Math.max(0, Math.cos(g)) ** 2), p = cas(g, borde(g), 0.007); p.x += Math.sin(g) * q; p.z += Math.cos(g) * q; p.y += -v * v * 0.009 + o; return p }, [PI, -PI, 28], [0, 1, 3], { grosor: 0.005, base: -0.002, fondo: true, col: tono(col, 0.86), inf: CUERO, w })
    c.pano((g, v, o) => cas(g, corre(g, v), 0.0125 + o), VU, [0.04, 0.2, 1], { grosor: 0.004, col: tono(col, 0.5), inf: CUERO, w })
    for (const g of [0, PI / 2, -PI / 2, PI]) c.pano((u, v, o) => cas(g + u / Math.max(0.12, Math.cos(corre(g, v))), corre(g, v), 0.0135 + o), [-0.055, 0.055, 1], [0.2, 0.97, 9], { grosor: 0.004, col: tono(col, 0.72), inf: CUERO, w })
    c.bola(cas(0, PI / 2, 0.018).toArray(), [0.013, 0.006, 0.013], { nu: 8, nv: 4, col: '#8d7a52', inf: METAL, w }); c.pano((u, v, o) => cas(u, corre(0, v), 0.018 + o), [-0.24, 0.24, 4], [0.2, 0.48, 3], { grosor: 0.005, col: '#8d7a52', inf: METAL, w }); c.pano((u, v, o) => cas(u, corre(0, v), 0.0235 + o), [-0.14, 0.14, 2], [0.27, 0.41, 1], { grosor: 0.003, col: '#5e4f33', inf: METAL, w })
    for (let i = 0; i < 12; i++) { const g = (i + 0.5) / 12 * 2 * PI; c.bola(cas(g, corre(g, 0.12), 0.0175).toArray(), [0.003, 0.003, 0.003], { nu: 5, nv: 4, col: '#8d7a52', inf: METAL, w }) }
  }
  if (A.gorro === 'lana') { c.pano((g, v, o) => cas(g, corre(g, v), 0.008 + 0.01 * v * v + 0.0018 * Math.sin(g * 24) * (1 - v) + o), [-PI, PI, 72], [0, 1, 10], { grosor: 0.002, col: (g, v) => tono(col, v > 0.9 ? 0.8 : 1), w }); c.pano((g, v, o) => cas(g, mix(borde(g) - 0.2, borde(g) + 0.26, v), 0.013 + 0.004 * Math.sin(v * PI) + 0.002 * Math.sin(g * 24) + o), [-PI, PI, 96], [0, 1, 4], { grosor: 0.004, col: tono(col, 0.76), w }) }
  if (A.gorro === 'boina') {
    c.pano((g, v, o) => { const p = cas(g, corre(g, v), 0.007 + 0.03 * Math.sin(Math.min(1, v * 1.35) * PI * 0.62) * (1 + 0.25 * Math.sin(g)) * (v < 0.97 ? 1 : 0.9) + o + 0.0018 * ruido(Math.sin(g) * 4, v * 6, Math.cos(g) * 4)); p.y -= 0.02 * v * v; p.z += 0.012 * v; return p }, [-PI, PI, 32], [0, 1, 10], { grosor: 0.003, col: (g) => tono(col, Math.floor((g + PI) / (PI / 4)) % 2 ? 1 : 0.88), w })
    c.pano((g, v, o) => { const p = cas(g, borde(g) + 0.02, 0.008 + v * 0.046 * Math.cos(g * 1.15)); p.y += o - v * v * 0.017; return p }, [1.05, -1.05, 14], [0, 1, 4], { grosor: 0.005, base: -0.002, fondo: true, col: tono(col, 0.72), w }); c.pano((g, v, o) => cas(g, corre(g, v), 0.009 + o), VU, [-0.05, 0.09, 1], { grosor: 0.003, col: tono(col, 0.62), w }); c.bola(cas(0, PI / 2, 0.012).toArray(), [0.008, 0.005, 0.008], { nu: 7, nv: 4, col: tono(col, 0.65), w })
  }
  if (A.gorro === 'panuelo') { c.pano((g, v, o) => cas(g, corre(g, v), 0.0065 + 0.0014 * Math.sin(g * 5 + v * 9) + o), [-PI, PI, 32], [-0.04, 1, 10], { grosor: 0.002, col, w }); c.pano((g, v, o) => cas(g, corre(g, v), 0.0095 + o), VU, [-0.06, 0.1, 2], { grosor: 0.0025, col: tono(col, 0.75), w }); c.bola(arr(0, 0.024, -0.127), [0.0145, 0.012, 0.011], { nu: 8, nv: 5, col: tono(col, 0.8), w }); for (const s of [-1, 1]) c.tubo([arr(s * 0.006, 0.02, -0.128), arr(s * 0.022, -0.012, -0.142), arr(s * 0.026, -0.058, -0.134)], [0.006, 0.014, 0.011], [0.004, 0.003, 0.002], { n: 6, pasos: 6, col: tono(col, 0.9), w }) }
}
