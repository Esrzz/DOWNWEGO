// Cintas en F, en T y en +: por dónde sale cada mineral. Lo usan igual las del galpón (`obra.js`) y las de la mina (`tendido.js`).
// Un ramal es [forma, principal, uno]. forma: lugar en FORMAS. principal: el lado de siempre. uno: 1 si va uno a cada lado, por turno. Los lados se cuentan desde la cinta: 0 adelante, 1 derecha, 3 izquierda.
export const FORMAS = ['Recta', 'F a la izquierda', 'F a la derecha', 'T', '+']
export const LADO = { 0: 'Adelante', 1: 'Derecha', 3: 'Izquierda' }
const SALE = [[0], [0, 3], [0, 1], [3, 1], [0, 3, 1]]
/** Limpio de cualquier cosa rara. null: una cinta común */
export const ramalDe = (v) => { const f = Array.isArray(v) ? v[0] : v; return [1, 2, 3, 4].includes(f) ? [f, SALE[f].includes(v[1]) ? v[1] : SALE[f][0], v[2] ? 1 : 0] : null }
/** Los lados por los que sale, primero el principal */
export const salidasDe = (b) => (b ? [b[1], ...SALE[b[0]].filter((l) => l !== b[1])] : [0])
/** El mismo, con una salida más */
export const sumar = (b, lado) => { const S = new Set([...SALE[b ? b[0] : 0], lado]), f = SALE.findIndex((L) => L.length === S.size && L.every((l) => S.has(l))); return ramalDe([f, b ? b[1] : 0, b ? b[2] : 0]) }
/** Al trazar para el costado desde el medio de una línea: en vez de torcer la cinta y cortarla, le saca un ramal. null: no hace falta */
export const abre = (o, d) => { const l = (d - o.r + 4) % 4; return (o.va || o.baja || o.bif) && l !== 2 && (l || o.bif) && !(o.filtro && !o.atras) ? sumar(o.bif, l) : null }

/** Una cinta con filtro: ¿ese mineral puede salir por el lado d? `por`: { mineral: 1 (derecha) o 3 (izquierda) }; sin nada, por cualquiera de los dos */
export const porAca = (o, d, t) => !o.por?.[t] || (d - o.r + 4) % 4 === o.por[t]
/** ¿Se aparta por el costado? lado(q): hacia dónde queda esa salida */
export const aparta = (o, t, lado) => o.filtro.includes(t) && o.lados.some((q) => porAca(o, lado(q), t))
/** Limpio de cualquier cosa rara: solo minerales que están en el filtro */
export const porDe = (v, F) => { if (!v || typeof v !== 'object' || !F) return null; const L = Object.entries(v).filter(([t, l]) => F.includes(+t) && (l === 1 || l === 3)); return L.length ? Object.fromEntries(L) : null }
/** Anota que entró un mineral, para saber cuántos pasan por minuto (`Lineas.ritmo`) */
export const anota = (o, n) => { const d = n - (o.nE ?? -1e9); o.nE = n; o.cada = d > 900 ? 0 : o.cada ? o.cada * 0.8 + d * 0.2 : d }

/** La salida para un mineral, o null si espera. D: ver `pasoRamal` */
function elige(o, j, D) {
  const u = o.L[j], a = o.L[j - 1], E = o.ex, n = E.length, k = o.bif[2] ? (o.turno || 0) % n : 0; let L = k ? [...E.slice(k), ...E.slice(0, k)] : E; const S = L.filter((x) => D.sirve(x, u)); if (S.length) L = S // lo que una máquina no trabaja va por el otro lado, si hay
  for (let i = 0; i < L.length; i++) {
    const x = L[i]; let q = x.lado ? D.hueco(x.n, u) : a && !a.mov ? (D.sigue(o) ? 'espera' : 'no') : D.derecho(o, u); if (!x.lado && q === 'espera' && !(a && !a.mov)) q = 'si' // la de adelante se mueve: cuando llegue va a tener lugar
    if (q === 'si') { u.w = 0; if (o.bif[2]) o.turno = (E.indexOf(x) + 1) % n; return x } if (q === 'duda' || (!i && q === 'espera' && (u.w = (u.w || 0) + 1) < D.gap / D.pasa * 1.5)) return null // va lenta pero avanza: le da un rato antes de contarla como demorada
  } return null
}
/** Un paso de una cinta con ramal. En el medio se decide para dónde va cada mineral; si después adelante se traba, el que quedó esperando todavía puede salir por el costado.
    D: { gap, pasa, hueco(pieza, ficha) → 'si' | 'espera' | 'no', derecho(cinta, ficha), sigue(cinta): si la de adelante se mueve, sirve(salida, ficha), porLado(cinta, ficha, salida) } */
export function pasoRamal(o, D) {
  const F = o.L; for (let j = 0; j < F.length; j++) {
    const u = F[j], paso = u.d || u.s > 0.55, m = Math.min(j ? F[j - 1].s - D.gap : 1, paso ? 1 : 0.5), s = Math.min(u.s + D.pasa, m); u.mov = s > u.s + 1e-6; if (s > u.s) u.s = s
    if (paso ? u.mov || u.s > 0.95 : u.s < 0.5 - 1e-6) continue; const x = elige(o, j, D); if (!x) continue; if (!x.lado) { u.d = 1; continue } u.d = 0; F.splice(j--, 1); D.porLado(o, u, x)
  }
}
