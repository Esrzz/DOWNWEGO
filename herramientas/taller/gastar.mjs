// El uso: tierra acumulada abajo, óxido en juntas y rincones, pintura saltada en los cantos, manchas y piezas de distinta tanda. Queda pintado en el color de cada punto: no agrega triángulos ni cuesta nada al dibujar.
import * as T from 'three'
import { ruido, hash3, lim, suave } from '../../src/ruido.js'
const lin = (c) => new T.Color(c).toArray(), TIERRA = lin('#4a3826'), OXIDO = [lin('#6a3418'), lin('#8a4a22'), lin('#4a2413')], LATON = lin('#4c6a4a'), CHAPA = lin('#8d8f92'), CENIZA = lin('#8b8378')
/** Varias escalas de ruido juntas, de 0 a 1 */
const nube = (x, y, z, f, s) => lim(0.5 + 0.5 * (ruido(x * f + s, y * f, z * f) * 0.62 + ruido(x * f * 2.7, y * f * 2.7 + s, z * f * 2.7) * 0.38) * 1.35)
/** L: partes con P (triángulos sueltos), C (color, ya con los rincones oscurecidos) y C0 (como estaba antes). apoya: si está en el piso, junta tierra abajo. uso: cuánto, de 0 a 1. */
export function gastar(L, { semilla = 1, uso = 1, apoya = true } = {}) {
  let y0 = 1e9, y1 = -1e9; for (const p of L) for (let i = 1; i < p.P.length; i += 3) { y0 = Math.min(y0, p.P[i]); y1 = Math.max(y1, p.P[i]) } const alto = Math.min(0.34, (y1 - y0) * 0.4)
  L.forEach((p, n) => {
    const [rug, met, emi] = p.mat, { P, C, C0 } = p, s = semilla * 3.7; if (emi > 0.2 || p.limpio) return
    const madera = met === 0 && rug >= 0.9, hierro = met >= 0.5 && rug >= 0.42, pintura = met > 0.05 && met < 0.55 && rug > 0.3, laton = met >= 0.7 && rug <= 0.32 && C[0] > C[2] * 2, piedra = met === 0 && rug >= 0.95
    for (let t = 0; t < P.length; t += 9) {
      const ax = P[t + 3] - P[t], ay = P[t + 4] - P[t + 1], az = P[t + 5] - P[t + 2], bx = P[t + 6] - P[t], by = P[t + 7] - P[t + 1], bz = P[t + 8] - P[t + 2], nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, area = Math.hypot(nx, ny, nz) / 2, arriba = ny / (area * 2 || 1), largo = Math.sqrt(Math.max(ax * ax + ay * ay + az * az, bx * bx + by * by + bz * bz)) || 1, canto = area / largo < 0.0062 // tira finita: un canto
      const dado = hash3(Math.round(P[t] * 300) + n * 7, Math.round(P[t + 1] * 300), Math.round(P[t + 2] * 300) + semilla)
      for (let v = 0; v < 9; v += 3) {
        const x = P[t + v], y = P[t + v + 1], z = P[t + v + 2], i = t + v, hueco = lim(1 - C[i + 1] / (C0[i + 1] || 1e-6)); let r = C[i], g = C[i + 1], b = C[i + 2]; const va = (c, k) => { k = lim(k * uso); r += (c[0] - r) * k; g += (c[1] - g) * k; b += (c[2] - b) * k }, por = (k) => { r *= k; g *= k; b *= k }
        const a = nube(x, y, z, 3.1, s), c = nube(x, y, z, 11, s + 9)
        if (madera) { por(1 + (a - 0.5) * 0.5 * uso); if (a > 0.62) va([r * 0.42, g * 0.36, b * 0.32], (a - 0.62) * 1.9) /* mancha de humedad */; if (canto && arriba > -0.2) va(CENIZA, 0.1 + 0.3 * dado * c) /* gris de manoseado */ }
        else if (hierro) { por(1 + (c - 0.5) * 0.36 * uso); const k = suave(0.6, 1.02, a * 0.5 + hueco * 0.85 + (dado - 0.5) * 0.08); va(OXIDO[c < 0.45 ? 0 : c < 0.7 ? 1 : 2], k * 0.55); if (canto && k < 0.4 && dado > 0.35) va(CHAPA, 0.32 * c) }
        else if (laton) { por(1 + (c - 0.5) * 0.3 * uso); va(LATON, suave(0.35, 0.8, hueco + (a - 0.5) * 0.5) * 0.45) }
        else if (pintura) { por(1 + (a - 0.5) * 0.34 * uso); if (canto && dado > 0.42) va(dado > 0.7 ? CHAPA : OXIDO[0], 0.55) /* saltada en los cantos */; else if (dado > 0.93) va(OXIDO[0], 0.4); va(OXIDO[1], suave(0.6, 1.05, hueco + a * 0.35) * 0.4) }
        else if (piedra) { por(1 + (a - 0.5) * 0.42 * uso + (c - 0.5) * 0.24 * uso); if (canto) va(CENIZA, 0.18 * dado) }
        else por(1 + (a - 0.5) * 0.3 * uso)
        if (apoya && alto > 0.02) { const k = suave(1, 0, (y - y0) / alto) * (0.45 + 0.75 * a); va(TIERRA, k * (arriba > 0.5 ? 0.62 : 0.44)) } if (arriba > 0.7 && !canto) va(TIERRA, 0.16 * a * (met > 0.7 && rug < 0.42 ? 0.4 : 1)) // polvo sobre lo que mira arriba
        C[i] = r; C[i + 1] = g; C[i + 2] = b
      }
    }
  })
}
