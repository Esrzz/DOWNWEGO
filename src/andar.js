// El andar: cuánto mide cada paso, para dónde va el cuerpo y cómo se mueven sus huesos. Sirve para uno (cuerpo, sombra y manos) y para los demás.
import * as T from 'three'
import { mix, lim, suave } from './ruido.js'
/** Un paso caminando (m). `andado` cuenta pasos de este largo: corriendo se avanza más con cada uno. */
export const PASO_ = 1.05
/** Por velocidad (m/s): largo del paso, parte del ciclo en que cada pie pisa, dónde cae el pie (parte de su recorrido que queda adelante) y cuánto corre (0 a 1) */
const RITMO = [[1.7, 0.66, 0.56, 0.5, 0], [3, 1.05, 0.42, 0.4, 0.15], [4.7, 1.5, 0.29, 0.38, 1]]
function ritmo(v, i) { const L = RITMO; if (v <= L[0][0]) return L[0][i]; for (let n = 1; n < L.length; n++) if (v < L[n][0]) return mix(L[n - 1][i], L[n][i], (v - L[n - 1][0]) / (L[n][0] - L[n - 1][0])); return i === 1 ? L[2][1] + (v - L[2][0]) * 0.2 : L[2][i] }
/** En cada paso de física: cuenta lo andado y para dónde va respecto de donde mira. Para atrás, los pies van al revés. */
export function medirPaso(j, dx, dz, dt) {
  const d = Math.hypot(dx, dz), v = d / dt; j.marcha = (j.marcha ?? 3) + ((d > 1e-4 ? lim(v, 1.2, 9) : j.marcha ?? 3) - (j.marcha ?? 3)) * 0.12; if (d < 1e-4) return
  const s = Math.sin(j.giro), c = Math.cos(j.giro), ade = -(dx * s + dz * c), cos_ = dx * c - dz * s /* a la derecha */; if (Math.abs(ade) > d * 0.12) j.atras = ade < 0; const g = j.atras ? -1 : 1, r = Math.atan2(cos_ * g, Math.max(0, ade * g)); j.rumbo = (j.rumbo || 0) + (r - (j.rumbo || 0)) * 0.14; j.andado += g * d * PASO_ / ritmo(j.marcha, 1)
}
/** Cuánto corre, de 0 a 1 */
export const cuantoCorre = (j) => suave(3.3, 4.6, j.marcha ?? 3) * (j.agachado ? 0 : 1)
const Q = new T.Quaternion(), DIR = new T.Vector3(), ABAJO = new T.Vector3(0, -1, 0), EX = new T.Vector3(1, 0, 0), E = new T.Euler()
/** Entre dos puntos con la velocidad que trae y la que se lleva */
const curva = (a, b, u, v, t) => { const t2 = t * t, t3 = t2 * t; return a * (2 * t3 - 3 * t2 + 1) + u * (t3 - 2 * t2 + t) + b * (3 * t2 - 2 * t3) + v * (t3 - t2) }
const TALON = 0.05, PUNTA = 0.125
/** Dónde queda el tobillo con el pie apoyado y girado: r > 0, sobre el talón con la punta en alto; r < 0, sobre la punta con el talón en alto. Devuelve [adelante, alto]. alto: el del tobillo con el pie plano. */
const tobillo = (r, alto) => { const c = Math.cos(r), s = Math.sin(r); return r > 0 ? [-TALON + TALON * c - alto * s, alto * c + TALON * s] : [PUNTA - PUNTA * c - alto * s, alto * c - PUNTA * s] }
/** Pone los huesos del cuerpo como va el jugador. esc: a qué escala se dibuja; aire: respiración, de -1 a 1. Los brazos se balancean sueltos: el que lleva algo se acomoda después (ver `Sombra`).
    Cada pie, mientras pisa, queda clavado en el piso: retrocede justo lo que avanza el cuerpo, cae de talón, se apoya y despega de punta. La pierna se dobla lo que haga falta para llegar, y si no llega, baja la cadera. */
export function poseAndar(h, j, esc = 1, aire = 0) {
  const k = j.balanceo, kk = suave(0, 0.5, k), v = j.marcha ?? 3, largo = ritmo(v, 1) / esc, S = ritmo(v, 2), cae = ritmo(v, 3), co = ritmo(v, 4), agacha = j.baja / esc, a = Math.min(1, agacha / 0.6), at = j.atras ? 1 : 0, ciclo = j.andado / PASO_ / 2, ru = j.rumbo || 0
  const C0 = 0.4, recorre = Math.min(2 * largo * S, 0.98) * kk, X0 = recorre * cae + 0.09 * a, X1 = X0 - recorre, onda = Math.cos(2 * Math.PI * (ciclo - C0 + 0.02)) * kk, medio = C0 + S / 2, sube = -Math.cos(4 * Math.PI * (ciclo - medio)) * kk // onda: 1 con el pie izquierdo adelante; sube: -1 con el peso en una pierna
  const yaw = -lim(ru, -1.1, 1.1) * 0.5 * kk /* de costado, la cadera se perfila hacia donde va */, cad = h.cadera, alto = cad.alto ?? 0.96, atrasC = 0.16 * a; let y = alto - 0.008 - kk * mix(0.045, 0.06, co) * (1 - 0.6 * a) + sube * mix(0.016, 0.034, co) * (1 - 0.5 * a) - agacha * 0.74
  const peso = Math.cos(2 * Math.PI * (ciclo - medio)) * kk // 1 con el peso en la izquierda
  const giroC = yaw - 0.13 * onda, rolC = 0.045 * peso * (1 - 0.4 * co), L = []
  for (const [l, f0] of [['I', 0], ['D', 0.5]]) {
    const u = ((ciclo - C0 + f0) % 1 + 1) % 1, pie = h['pie' + l], h0 = pie.alto ?? 0.09, q0 = mix(0.3, 0.16, co) * kk * (1 - 0.5 * a), q1 = mix(0.72, 0.95, co) * kk * (1 - 0.45 * a); let x, z, r
    const roll = (t) => q0 * (1 - suave(0, 0.22, t)) - q1 * suave(0.5, 1, t) ** 1.4, enPiso = (t) => { r = roll(t); const [dx, dz] = tobillo(r, h0); x = X0 - recorre * t + dx; z = dz }
    if (u < S) enPiso(u / S); else { // en el aire: el talón sube hacia atrás, la rodilla pasa adelante y el pie se estira para caer
      const t = (u - S) / (1 - S); enPiso(1); const x1 = x, z1 = z, r1 = r; enPiso(0); const vel = -recorre * (1 - S) / S * 0.55, m = Math.sin(Math.PI * t ** 0.72); x = curva(x1, x, vel, vel, t); z = mix(z1, z, suave(0, 1, t)) + kk * mix(0.1, 0.27, co) * m * (1 - 0.35 * a) * (1 - 0.45 * at); r = curva(r1, r, -1.2 * kk, 0, t) - 0.25 * co * kk * m }
    L.push([l, x, z, r, u < S])
  }
  // La cadera baja lo que haga falta para que la pierna que pisa llegue
  for (const [l, x, z, , pisa] of L) { const R = h['pierna' + l].position.length() + h['pie' + l].position.length() - 0.004, b = h['muslo' + l].position.y; if (pisa) y = Math.min(y, z + Math.sqrt(Math.max(0.01, R * R - (x + atrasC) ** 2)) - b) }
  cad.position.set(0.02 * peso * (1 - 0.5 * co), y, -atrasC); cad.rotation.set(0, giroC, rolC)
  const incl = (mix(0.05, 0.2, co) * (at ? -0.35 : 1)) * kk + 0.62 * a, tor = mix(0.24, 0.34, co) * onda; h.pecho.rotation.set(incl + 0.012 * aire + 0.018 * sube, tor - yaw * 0.6 * 1, -rolC * 1.35); h.cabeza.rotation.set(0, -(giroC + tor - yaw * 0.6) * 0.9, rolC * 0.3)
  const cr = Math.cos(ru + giroC), sr = Math.sin(ru + giroC)
  for (const [l, x, z, r] of L) {
    const s = l === 'I' ? 1 : -1, m = h['muslo' + l], p = h['pierna' + l], f = h['pie' + l], L1 = p.position.length(), L2 = f.position.length(), X = x + atrasC * cr, H = Math.max(0.15, y + m.position.y + m.position.x * rolC - z)
    DIR.set(-X * sr - 0.012 * s * kk - cad.position.x, -H, X * cr); const D = lim(DIR.length(), 0.2, L1 + L2 - 0.0015), B = Math.acos(lim((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D), -1, 1)), C = Math.PI - Math.acos(lim((L1 * L1 + L2 * L2 - D * D) / (2 * L1 * L2), -1, 1)); DIR.normalize()
    m.quaternion.setFromUnitVectors(ABAJO, DIR).multiply(Q.setFromAxisAngle(EX, -B)); const abre = s * (0.09 + 0.05 * a) * (1 - 0.6 * kk); m.quaternion.premultiply(Q.setFromAxisAngle(ABAJO, -abre)); p.rotation.set(C, 0, 0)
    f.quaternion.copy(m.quaternion).multiply(p.quaternion).invert().premultiply(Q.identity()).multiply(Q.setFromEuler(E.set(-r, abre - giroC + yaw * 1, -rolC))) // el pie, siempre derecho contra el piso
  }
  const dobla = mix(0.16, 1.45, co) * kk, amp = mix(0.4, 0.72, co); for (const [l, s] of [['I', 1], ['D', -1]]) { const w = s * onda; h['brazo' + l].rotation.set(amp * w + 0.05 - 0.3 * a - 0.02 * co, 0.12 * s * co * kk, -s * (0.11 - 0.01 * aire + 0.05 * co)); h['ante' + l].rotation.set(-0.24 - dobla + mix(0.13, 0.3, co) * w, 0, -s * (0.05 + 0.22 * kk * co + 0.06 * kk)); h['mano' + l].rotation.set(-0.06 + 0.12 * w, -s * 0.35 /* la palma mira al muslo */, -s * 0.03) }
}
/** El vaivén de lo que va en las manos en primera persona: { x, y, z, rx, rz }. Cada pisada se siente abajo y el peso llega un poco después. */
export function vaiven(andado, k, co, o = {}) { const f = andado / PASO_ * Math.PI, A = 1 + 0.9 * co; o.x = Math.cos(f - 0.25) * 0.013 * k * A; o.y = -(Math.cos(2 * f - 0.55) + 0.3 * Math.cos(4 * f - 1.1)) * 0.0085 * k * A; o.z = Math.sin(2 * f - 0.4) * 0.006 * k * A; o.rz = Math.cos(f - 0.6) * 0.022 * k * A; o.rx = Math.sin(2 * f - 0.9) * 0.013 * k * A; return o }
