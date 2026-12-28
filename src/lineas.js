// Seguir una cinta para los dos lados: de dónde viene lo que lleva, a dónde termina y qué cintas son una misma línea. Sirve igual para el galpón y la mina.
import { RECETAS } from './datos.js'
import { DIR, esMaquina } from './obra.js'
import { nombreEn } from './estado.js'
export const esCinta = (o) => o?.tipo === 'cinta' || o?.tipo === 'cintamina'
export const deEl = (o) => { const n = nombreEn(o); return n.startsWith('el ') ? 'd' + n : 'de ' + n }, aEl = (o) => { const n = nombreEn(o); return n.startsWith('el ') ? 'a' + n.slice(1) : 'a ' + n }
/** «a, b y c», sin repetir y sin alargarse */
const juntar = (L) => { const S = [...new Set(L)]; return S.length > 3 ? `${S.slice(0, 2).join(', ')} y ${S.length - 2} lugares más` : S.length > 1 ? `${S.slice(0, -1).join(', ')} y ${S.at(-1)}` : S[0] }

export class Lineas {
  constructor(obra, mina) { this.O = obra; this.Mi = mina; this.v = new Map() }
  /** A dónde entrega una cinta */
  sigue(o) { return [...new Set([o.va, o.baja, ...(o.lados || []).map((q) => q[0])].filter(Boolean))] }
  /** Qué le entrega a una cinta */
  viene(o) {
    const L = o.atras ? [o.atras] : []; if (o.tipo === 'cinta') return [...new Set([...L, ...o.entra.map((u) => (u.tipo ? u : u.de)).filter(Boolean)])]
    for (const q of o.dan) L.push(q); for (const q of this.Mi.lista) if (q.salidas && q.tipo !== 'contenedor' ? q.salidas?.some((s) => s[0] === o) : q.tipo === 'riel' && q.suelta?.some((s) => s[0] === o)) L.push(q); return [...new Set(L)]
  }
  /** C: las cintas por las que se pasa; F: dónde se corta (contenedores, máquinas, vías). como: 'viene', 'sigue' o los dos */
  recorre(o, ...como) { const C = new Set([o]), F = new Set(), P = [o]; while (P.length) { const a = P.pop(); for (const k of como) for (const b of this[k](a)) if (!esCinta(b)) F.add(b); else if (!C.has(b)) { C.add(b); P.push(b) } } return { C, F } }
  /** Las cintas seguidas, sin pasar por ningún cruce ni ramal, en el orden en que corre el mineral */
  tramo(o) {
    if (o.tipo === 'riel') return this.via(o); if (!esCinta(o) || o.bif) return [o]; const L = [o], cintas = (a) => this.viene(a).filter(esCinta), S = new Set(L)
    for (let a = o; ;) { const b = a.va; if (!esCinta(b) || b.bif || S.has(b) || cintas(b).length !== 1) break; L.push(b); S.add(b); a = b }
    for (let a = o; ;) { const [b, c] = cintas(a); if (!b || c || b.bif || S.has(b) || b.va !== a) break; L.unshift(b); S.add(b); a = b } return L
  }
  /** Una vía hasta el próximo desvío, cruce o punta */
  via(o) { const L = [o], S = new Set(L), P = [o]; while (P.length) { const a = P.pop(); if (a.con.size > 2) continue; for (const d of a.con) { const b = this.Mi.vecino(a, d); if (b?.tipo === 'riel' && b.con.size < 3 && !S.has(b)) { S.add(b); L.push(b); P.push(b) } } } return L }
  /** Los minerales que pasan, o pueden pasar, por una cinta: lo que hay en las cintas de atrás y adentro de donde sacan */
  lleva(o) {
    const S = new Set(), { C, F } = this.recorre(o, 'viene'); for (const c of C) for (const u of c.L) S.add(u.t)
    for (const q of F) { if (q.G) for (const t in q.G) S.add(+t); else if (esMaquina(q)) for (const u of q.L) S.add(u.fin ? u.t : RECETAS[q.tipo][u.t] || u.t); else for (const u of q.L) S.add(u.t); if (q.tipo === 'riel') for (const w of this.Mi.vagones) if (w.riel.comp === q.comp) for (const u of w.L) S.add(u.t) } return S
  }
  /** Se pregunta en cada cuadro por la cinta que se mira: el texto se rehace dos veces por segundo */
  texto(o, reloj) {
    const v = this.v.get(o); if (v && Math.abs(reloj - v.t) < 0.5) return v.d; const A = this.recorre(o, 'viene'), B = this.recorre(o, 'sigue'), de = [...A.F].map((q) => (q.tipo === 'riel' ? 'de las vagonetas' : deEl(q))), a = [...B.F].map((q) => (q.tipo === 'riel' ? 'a las vagonetas' : aEl(q)))
    let d = de.length && a.length ? `Viene ${juntar(de)} y va ${juntar(a)}` : a.length ? `Va ${juntar(a)}` : de.length ? `Viene ${juntar(de)}` : '', no = ''
    if (!this.sigue(o).length) no = 'Termina en el piso: no entrega en nada'; else if (!a.length) no = 'Más adelante la línea termina en el piso: no entrega en nada'
    if (!A.F.size && A.C.size === 1 && !o.L.length) { const n = this.costados(o).find((q) => ['almacen', 'contenedor', 'montacargas'].includes(q.tipo) && !this.sigue(o).includes(q)); if (n) d = `Pasa al lado ${deEl(n)}, pero no saca: para eso tiene que nacer pegada y salir derecho para afuera${d ? '. ' + d : ''}` }
    const r = { d, no }; if (this.v.size > 40) this.v.clear(); this.v.set(o, { t: reloj, d: r }); return r
  }
  costados(o) { return [1, 3].map((l) => (o.r + l) % 4).map((d) => (o.tipo === 'cinta' ? this.O.alLado(o, d, true) : this.Mi.en(o.i + DIR[d][0], o.k + DIR[d][1], o.y, 0.6))).filter(Boolean) }
  /** Cuántos minerales por minuto pasan por una cinta y con cuántos puede */
  ritmo(o) { const S = o.tipo === 'cinta' ? this.O : this.Mi, hace = S.n - (o.nE ?? -1e9), cada = Math.max(o.cada || 0, hace); return [o.cada && hace < 900 ? Math.round(3600 / cada) : 0, Math.round(3600 * S.pasa / S.gap)] }
}
