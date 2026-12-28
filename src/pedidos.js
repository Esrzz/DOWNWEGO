// Pedidos del pueblo: tres encargos grandes a la vez, de lo que ya se descubrió. Lo que se vende en la ventanilla o en la entrega cuenta solo, y se cobra como siempre; al completar uno pagan además un premio.
// Van adentro de las cuentas de la partida (`cu.ped`): así se guardan y les llegan a los invitados sin nada aparte.
import { MINERALES, RECETAS, TIERRA, PAQUETE, trato } from './datos.js'
import { dibujoMineral } from './iconos.js'

const PARA = ['la escuela', 'el puente del río', 'la iglesia', 'la estación', 'el molino', 'el hospital', 'la plaza', 'la herrería', 'el mercado', 'la biblioteca', 'el correo', 'el dique', 'el teatro', 'los bomberos', 'el faro', 'la panadería', 'el banco', 'el club']
/** Desde cuántas ventas empiezan, y qué pide cada uno de los tres: cuántos minerales distintos, qué parte de todo lo que se sacó hasta ahora, y qué parte de su valor pagan de premio */
const DESDE = 25, CLASES = [{ n: 1, parte: 0.2, premio: 0.5 }, { n: 2, parte: 0.3, premio: 0.6 }, { n: 3, parte: 0.4, premio: 0.75 }]
const MIN = 40, MAX = 6000, kgDe = (t) => (t > 4 && t !== 22 ? 1.2 : 3), cifra = (n) => { const k = 10 ** Math.max(0, Math.floor(Math.log10(n)) - 1); return Math.round(n / k) * k }

/** Lo que se puede pedir: { mineral: cuántos se sacaron }. Lo que hacen las máquinas cuenta por el mineral del que sale, si la máquina ya está comprada. */
function sePide(cu, e) {
  const S = {}; for (const t in cu.sacos || {}) if (MINERALES[t] && !TIERRA.de.includes(+t) && cu.sacos[t] > 0) S[t] = [cu.sacos[t], kgDe(+t)]
  for (const m of ['horno', 'prensa', 'pulidora']) if (e[m] > 0) for (const [a, b] of Object.entries(RECETAS[m])) if (S[a]) S[b] = [S[a][0] * 0.6, S[a][1]] // una parte se vende sin trabajar
  return S
}
function nuevo(clase, cu, e, otros) {
  const { n, parte, premio } = CLASES[clase], S = sePide(cu, e), usados = new Set(otros.flatMap((p) => p.L.map((q) => q[0]))), T = Object.keys(S).map(Number), L = []; if (!T.length) return null
  while (L.length < n) {
    const libres = T.filter((t) => !L.some((q) => q[0] === t)), nuevos = libres.filter((t) => !usados.has(t)), A = (nuevos.length ? nuevos : libres).sort((a, b) => MINERALES[b].precio - MINERALES[a].precio); if (!A.length) break
    const t = A[Math.floor(Math.random() ** 1.6 * A.length)] /* más seguido, de lo más caro que se conoce */, c = Math.round(Math.min(MAX, Math.max(MIN, S[t][0] * parte * (0.7 + Math.random() * 0.6) / n)) / PAQUETE.n) * PAQUETE.n; L.push([t, c, 0])
  }
  const vale = L.reduce((a, [t, c]) => a + c * S[t][1] * MINERALES[t].precio, 0) * trato(e), nombres = PARA.map((_, i) => i).filter((i) => !otros.some((p) => p.para === i)); return { para: nombres[Math.floor(Math.random() * nombres.length)], clase, L, paga: cifra(Math.max(50, vale * premio)) }
}
/** Completa los tres. Solo en la partida propia: a los invitados les llegan hechos. */
export function revisar(cu, e) {
  if ((cu.ventas || 0) < DESDE) return; const P = cu.ped ||= []; for (let i = 0; i < CLASES.length; i++) if (!P[i] || !P[i].L?.length || P[i].L.some((q) => !MINERALES[q[0]])) { const p = nuevo(i, cu, e, P.filter((q, j) => q && j !== i)); if (!p) return void (cu.ped = P.filter(Boolean)); P[i] = p }
}
/** Se vendieron n de un mineral: cuentan para el primer pedido que los necesite, y lo que sobra para el que sigue. Devuelve los que se completaron. */
export function anotarVenta(cu, e, t, n) {
  const listos = []; for (const p of cu.ped || []) for (const q of p?.L || []) if (q[0] === t && n > 0 && q[2] < q[1]) { const k = Math.min(n, q[1] - q[2]); q[2] += k; n -= k }
  for (const p of cu.ped || []) if (p.L.every((q) => q[2] >= q[1])) listos.push(p)
  for (const p of listos) { cu.hechosPed = (cu.hechosPed || 0) + 1; cu.ultPed = [p.para, p.paga]; cu.ped[cu.ped.indexOf(p)] = null } if (listos.length) revisar(cu, e); return listos
}
/** Otro en lugar de ese: lo que se llevaba entregado no se guarda */
export function cambiar(cu, e, i) { const p = cu.ped?.[i]; if (!p) return false; const q = nuevo(p.clase, cu, e, cu.ped.filter((x) => x)); if (!q) return false; cu.ped[i] = q; return true }
export const nombrePed = (para) => `Pedido para ${PARA[para] || 'el pueblo'}`
const avance = (p) => p.L.reduce((a, q) => a + q[2] / q[1], 0) / p.L.length, num = (n) => n.toLocaleString('es-AR')
/** El que va más adelantado, para el costado de la pantalla: «la escuela · cobre 120 / 400». '' si no hay ninguno empezado */
export function enCurso(cu) { const p = (cu.ped || []).filter((q) => q && avance(q) > 0).sort((a, b) => avance(b) - avance(a))[0]; if (!p) return ''; const q = p.L.filter((q) => q[2] < q[1]).sort((a, b) => b[2] / b[1] - a[2] / a[1])[0]; return q ? `${PARA[p.para] || 'el pueblo'} · ${MINERALES[q[0]].nombre} ${num(q[2])} / ${num(q[1])}` : '' }
const crear = (t, clase, texto) => { const e = document.createElement(t); if (clase) e.className = clase; if (texto !== undefined) e.textContent = texto; return e }
/** La hoja del manual. alCambiar(i): pide otro */
export function pintarPedidos(c, cu, alCambiar) {
  const P = (cu.ped || []).filter(Boolean), k = JSON.stringify([P, cu.hechosPed || 0, cu.ventas > 0]); if (c.dataset.k === k) return; c.dataset.k = k
  if (!P.length) return c.replaceChildren(crear('p', '', `Cuando hayas vendido ${DESDE} minerales, el pueblo empieza a hacer encargos grandes.`))
  c.replaceChildren(crear('p', '', `Lo que vendas en la ventanilla o en la entrega cuenta solo y se paga como siempre. Un paquete vale por ${PAQUETE.n}. Al completar un pedido cobrás además el premio.${cu.hechosPed ? ` Llevás ${num(cu.hechosPed)} ${cu.hechosPed > 1 ? 'completos' : 'completo'}.` : ''}`), ...P.map((p, i) => {
    const s = crear('section', 'pedido'), h = crear('header'); h.append(crear('h3', '', nombrePed(p.para)), crear('b', '', `Premio $ ${num(p.paga)}`)); s.append(h)
    for (const [t, pide, va] of p.L) { const f = crear('div', 'renglon' + (va >= pide ? ' listo' : '')), g = crear('img'), b = crear('div', 'barra'), r = crear('i'); g.src = dibujoMineral(t); g.alt = ''; r.style.transform = `scaleX(${va / pide})`; b.append(r); f.append(g, crear('span', '', MINERALES[t].nombre), b, crear('small', '', `${num(va)} / ${num(pide)}`)); s.append(f) }
    const o = crear('button', 'sec', 'Pedir otro'); o.title = 'Lo que ya entregaste para este no se guarda'; o.onclick = () => alCambiar(i); s.append(o); return s
  }))
}
