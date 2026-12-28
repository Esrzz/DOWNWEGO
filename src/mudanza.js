// Pasar una partida de antes a la mina de ahora. Trabaja sobre lo guardado, sin abrir la partida: la mina nueva se cava al abrirla (`mudada`, en `armarTodo`).
import { MINERALES, MUNDO, esParte, esLlena, piezaDe, trato, pisosNuevos } from './datos.js'
import { partesDe, juntas } from './inventario.js'
const ABAJO = -0.3 // más abajo de esto ya es la mina
/** ¿Está en una mina de antes? */
export const enViejaMina = (s) => s.version < 5 || (s.mundo || 5) < MUNDO.v
/** Lo guardado, listo para la mina nueva. Queda todo lo del galpón, lo que se lleva encima y el carro con su carga. Las piezas de la mina van al inventario, con lo que tengan los taladros y los containers; vagonetas y focos devuelven lo pagado, y el mineral que quedó abajo se vende. */
export function mudar(estado) {
  const s = structuredClone(estado), e = s.e, k = trato(e), M = s.tendido, P = s.partes = partesDe(s.partes); const { pozo, vuelve } = (s.mundo || 5) < 11 || s.version < 5 ? pisosNuevos(e.pozo || 0, s.version < 5 ? 4 : s.mundo || 5) : { pozo: e.pozo, vuelve: 0 } /* de diez pisos a cuatro */; let plata = vuelve; e.pozo = pozo
  const vale = (t, kg) => { plata += (MINERALES[t]?.precio || 0) * (kg || 0) * k }, carga = (d) => { for (const [t, kg] of d?.L || []) vale(t, kg); for (const t in d?.carga || {}) vale(t, d.carga[t][1]) }
  if (M) { for (const [t, , , , , pago, d] of M.P) { if (esParte(t)) P[piezaDe(t)]++; else plata += pago || 0; if (esLlena(t)) P.cargas[piezaDe(t)].push(d?.G || juntas(d?.L || [])); else carga(d) } for (const [, pago, d] of M.V) { plata += pago || 0; carga(d) } for (const f of M.F) plata += f[2] || 0 }
  s.piezas = (s.piezas || []).filter((p) => { if (p.l || p.p[1] > ABAJO) return true; vale(p.t || 1, p.kg); return false }); e.dinero += Math.round(plata)
  for (const o of s.obra || []) if (o[0] === 'montacargas') o[6] = { sale: o[6]?.sale, sube: o[6]?.sube } // arriba, y con el pozo sin abrir
  for (const c of [s.carro, ...(s.carros || [])]) if (c && c.p[1] < ABAJO) { s.carroAbajo = true; c.p = [c.p[0], 30, c.p[2]]; c.q = [0, 0, 0, 1] }
  s.bultos = (s.bultos || []).filter(([t, n, G, p]) => { if (p[1] > ABAJO) return true; P[piezaDe(t)] += n; if (esLlena(t)) P.cargas[piezaDe(t)].push(G || {}); return false })
  for (const g of Object.values(s.gente || {})) { delete g.jug; delete g.ant }
  s.pared = (s.pared || []).filter((q) => q.p[1] > ABAJO); s.ant = { enMano: true, p: [0, 1, 0], n: [0, 0, 1] }; delete s.jug; delete s.elev; delete s.tendido; s.mundo = MUNDO.v; s.mudada = true; return s
}
