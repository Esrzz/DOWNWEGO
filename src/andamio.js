// Andamio de madera de los rieles: lo que los sostiene donde el piso queda más abajo que la vía.
import * as T from 'three'
const M = ['#5a3f29', '#4b3423', '#634730'], O = '#3a291c', A = new T.Vector3(), B = new T.Vector3()
/** Tabla de un punto a otro */
const viga = (c, a, b, w, h, col, mas = 0) => {
  const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, l = Math.hypot(x, y, z), e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromEuler(new T.Euler(Math.asin(y / l), Math.atan2(-x, -z), 0, 'YXZ'))); c.tabla((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, w, h, l + mas, col, { rot: [e.x, e.y, e.z], torcido: 1.4 })
}
/** P: recorrido de la vía. pies: altura del piso debajo del medio y de cada pata (izquierda, derecha). patas: false si abajo pasa otra vía. */
export function andamio(c, P, pies, patas = true) {
  const N = P.length - 1, R = c.R, m = P.length % 2 ? P[N / 2] : A.addVectors(P[(N - 1) / 2], P[(N + 1) / 2]).multiplyScalar(0.5).clone(), en = (u) => { const e = u * N, i = Math.min(N - 1, Math.floor(e)); return B.lerpVectors(P[i], P[i + 1], e - i).clone() }, rumbo = (u) => { const a = en(Math.max(0, u - 0.12)), b = en(Math.min(1, u + 0.12)), l = Math.hypot(b.x - a.x, b.z - a.z) || 1; return [(b.x - a.x) / l, (b.z - a.z) / l] }
  const lado = (p, d, l, y = 0, a = 0) => new T.Vector3(p.x - d[1] * l + d[0] * a, p.y + y, p.z + d[0] * l + d[1] * a), alto = m.y - Math.min(...pies)
  if (alto < 0.22) { for (const u of [0.18, 0.5, 0.82]) { const p = en(u), d = rumbo(u); viga(c, lado(p, d, -0.35, -alto / 2 - 0.01), lado(p, d, 0.35, -alto / 2 - 0.01), 0.17, alto + 0.03, M[(R() * 3) | 0]) } return } // un desnivel chico: tacos
  for (let i = 0; i < 5; i++) { const u = (i + 0.5) / 5, p = en(u), d = rumbo(u), s = (R() - 0.5) * 0.05; viga(c, lado(p, d, -0.39 + s, -0.028), lado(p, d, 0.39 + s, -0.028), 0.135, 0.04, M[(R() * 3) | 0]) }
  for (const s of [-1, 1]) for (let i = 0; i < N; i++) viga(c, lado(P[i], rumbo(i / N), s * 0.24, -0.1), lado(P[i + 1], rumbo((i + 1) / N), s * 0.24, -0.1), 0.075, 0.1, O, 0.02)
  if (!patas) return; const d = rumbo(0.5), abre = Math.min(0.14, alto * 0.06), pie = [-1, 1].map((s, i) => { const y = Math.min(pies[i + 1], m.y - 0.24); return [lado(m, d, s * 0.3, -0.18), lado({ x: m.x, y, z: m.z }, d, s * (0.3 + abre), -0.04)] }), corta = (i, y) => { const [a, b] = pie[i], k = (a.y - y) / (a.y - b.y); return new T.Vector3().lerpVectors(a, b, Math.min(1, k)) }
  viga(c, lado(m, d, -0.4, -0.195), lado(m, d, 0.4, -0.195), 0.11, 0.09, M[1])
  for (const [a, b] of pie) { viga(c, a, b, 0.09, 0.09, M[0]); c.tabla(b.x, b.y + 0.045, b.z, 0.19, 0.05, 0.19, O, { rot: [0, Math.atan2(-d[0], -d[1]), 0] }) }
  const fondo = Math.max(pie[0][1].y, pie[1][1].y) + 0.12, techo = m.y - 0.3, n = Math.max(1, Math.round((techo - fondo) / 1.25)); if (techo - fondo > 0.45) for (let i = 0; i < n; i++) { // cruces entre las patas
    const y0 = techo - (techo - fondo) * i / n, y1 = techo - (techo - fondo) * (i + 1) / n, k = (i % 2) * 2 - 1; viga(c, corta(0, k > 0 ? y0 : y1).add(A.set(d[0] * 0.055, 0, d[1] * 0.055)), corta(1, k > 0 ? y1 : y0).add(A), 0.03, 0.075, M[2]); if (i) viga(c, corta(0, y0).add(A.set(-d[0] * 0.055, 0, -d[1] * 0.055)), corta(1, y0).add(A), 0.03, 0.08, M[1], 0.1)
  }
  if (alto > 0.75) for (const s of [-1, 1]) for (const k of [-1, 1]) { const u = en(0.5 + k * 0.42), a = corta(s < 0 ? 0 : 1, m.y - 0.55); viga(c, a, lado(u, rumbo(0.5 + k * 0.42), s * 0.27, -0.13), 0.05, 0.06, M[2]) } // tornapuntas hacia los costados
}
