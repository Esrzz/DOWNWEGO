// Cuello de botella de cada línea: se parte de lo que está esperando y se sigue hacia adelante hasta lo primero que no espera a nadie. Eso es lo que la frena.
import { esTaladro, RED } from './datos.js'
import { esMaquina } from './obra.js'
import { ARRIBA } from './montacargas.js'
import { porAca } from './ramales.js'
import { esBrazo } from './brazos.js'
import { noVa } from './estado.js'
import { esCinta } from './lineas.js'

const CADA = 0.5, PESO = 0.12, DESDE = 0.5, MEJORA = { ventanilla: 'venta', entrega: 'venta', montacargas: 'velcarga' }
export class Cuellos {
  constructor(obra, mina, lineas) { Object.assign(this, { O: obra, Mi: mina, Li: lineas, t: 0, reloj: 0, van: new Map(), de_: new WeakMap(), L: [] }) }
  sis(o) { return o.tipo === 'cinta' ? this.O : this.Mi }
  /** ¿El primero de la cinta está parado donde tendría que salir? */
  parada(o) { const u = o.L[0]; return !!u && !u.mov && u.s >= (o.bif ? 0.49 : this.aparta(o) ? 0.5 : 1) }
  aparta(o) { return !o.bif && !o.atras && o.filtro?.includes(o.L[0]?.t) && o.lados?.length }
  /** A dónde quiere pasar lo que está parado en la punta de una cinta */
  espera(o) {
    if (o.bif) { const x = o.ex?.find((x) => x.n && !this.sis(o).cabe(x.n)); return x?.n || o.va || o.baja || null }
    if (this.aparta(o)) return o.lados.find((q) => porAca(o, o.tipo === 'cinta' ? q[1] : (q[1] + 2) % 4, o.L[0].t))?.[0] || null; return o.va || o.baja || null
  }
  /** Lo que está lleno espera a lo que se lo lleva */
  sale(o, sin, con) {
    const B = this.salen.get(o); if (!B) return [o, sin]; const b = B.find((b) => this.parada(b)); if (b) return b; const r = B.find((b) => b.tipo === 'riel'); return r || [o, con]
  }
  /** Un paso para adelante: la pieza que sigue, o [cuál es, por qué] si no espera a nadie */
  paso(o) {
    if (esCinta(o)) {
      if (!this.parada(o)) { const [va, puede] = this.Li.ritmo(o); return va >= puede * 0.8 ? [o, 'le llega más de lo que puede llevar'] : null }
      const no = o.tipo === 'cinta' && noVa(o, this.O); if (no) return [o, no]; const n = this.espera(o); return n || [o, 'termina en el piso']
    }
    if (esMaquina(o)) return this.O.hechos(o) >= this.O.tope(o) ? this.sale(o, 'nadie vacía su bandeja', 'salen menos de los que hace') : [o, 'no da abasto']
    if (o.G || o.tipo === 'almacen') return this.sale(o, 'está lleno y nada lo vacía', 'está lleno: sale menos de lo que entra')
    if (o.tipo === 'montacargas') return o.est === ARRIBA && o.L.length && this.salen.get(o)?.some((b) => this.parada(b)) ? this.salen.get(o).find((b) => this.parada(b)) : [o, 'sube menos de lo que le llega']
    if (o.tipo === 'ventanilla' || o.tipo === 'entrega') return [o, 'vende más despacio de lo que le llega']
    if (o.tipo === 'riel') { const w = this.Mi.vagones.find((w) => w.riel.comp === o.comp && w.modo === 'vaciar' && !w.anda && w.L.length), r = w?.riel, n = r && (r.recibe || r.baja || r.suelta?.[0]?.[0]); return n && !this.Mi.cabe(n) && n.G ? n : [o.comp ? (o.comp.cuello ||= o) : o, 'las vagonetas no dan abasto'] /* un solo cartel por vía */ }
    return null
  }
  seguir(o) {
    const F = this.fin, C = []; let r = null; while (o && !F.has(o) && C.length < 600) { C.push(o); F.set(o, null); const q = this.paso(o); if (Array.isArray(q)) { r = q; o = null } else o = q } if (o) r = F.get(o); for (const c of C) { F.set(c, r); if (r) this.de_.set(c, { c: r[0], t: this.reloj }) }
    if (r) this.ve.set(r[0], r[1])
  }
  cuadro(dt) {
    this.reloj += dt; if ((this.t -= dt) > 0) return; this.t = CADA; const { O, Mi } = this; this.fin = new Map(); this.ve = new Map(); const S = this.salen = new Map(), pon = (a, b) => { const L = S.get(a); L ? L.push(b) : S.set(a, [b]) }
    for (const L of [O.lista, Mi.lista]) for (const o of L) if (esCinta(o) && o.atras) pon(o.atras, o); else if (o.tipo === 'riel' && o.da) pon(o.da, o)
    for (const L of [O.lista, Mi.lista]) for (const o of L) {
      if (esCinta(o)) { if (this.parada(o)) this.seguir(o) }
      else if (esTaladro(o.tipo)) { const n = o.L.length && o.salidas?.[0]?.[0]; if (n && o.salidas.every(([q]) => !Mi.cabe(q))) this.seguir(n) }
      else if (esBrazo(o)) { if (o.traba && o.D) this.seguir(o.D) }
      else if (o.G && o.rieles?.some((r) => r.da !== o) && !Mi.cabe(o)) this.seguir(o)
    }
    const V = this.van; for (const [o, q] of V) if (!this.ve.has(o)) { q.n *= 1 - PESO; if (q.n < 0.05) V.delete(o) } for (const [o, por] of this.ve) { const q = V.get(o) || { n: 0 }; q.n += (1 - q.n) * PESO; q.por = por; V.set(o, q) }
    this.L = [...V].filter(([o, q]) => q.n >= DESDE && (O.lista.includes(o) || Mi.lista.includes(o))).map(([o, q]) => [o, q.por])
  }
  /** Qué frena la línea de una pieza: [cuál, por qué], o null si nada la frena */
  de(o) { const q = this.de_.get(o); return (q && this.reloj - q.t < 6 && this.L.find(([c]) => c === q.c)) || null }
  /** Con qué mejora se arregla, si hay una */
  mejora(o, por) { const k = MEJORA[o.tipo] || (esMaquina(o) ? o.tipo : ''); return RED[k] && !/bandeja|salen/.test(por) ? RED[k].nombre : '' }
}
