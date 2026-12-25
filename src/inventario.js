// Inventario: qué herramienta va en cada número de la barra, cuáles quedan guardadas y qué hay en la mochila.
import { HERRAMIENTAS, MINERALES, capacidad } from './datos.js'
import { dibujo } from './iconos.js'
/** El dibujo de una herramienta en su nivel. La pala es la única que se tiene desde el nivel 0. */
export const dibujoDe = (t, e) => dibujo(t, e[t] + (HERRAMIENTAS[t].L[0].metal ? 1 : 0))
export const BARRA = 6, BOLSO = 12
const $ = (q) => document.querySelector(q), num = (n, d = 1) => n.toLocaleString('es-AR', { maximumFractionDigits: d })
const crear = (t, clase, texto) => { const e = document.createElement(t); if (clase) e.className = clase; if (texto !== undefined) e.textContent = texto; return e }

/** Los lugares. Cada herramienta que se tiene está una sola vez, en la barra o guardada. */
export class Inventario {
  /** d: lo guardado en la partida. mano: herramienta en mano de las partidas de antes, sin inventario */
  constructor(d, mano) {
    const L = (a, n) => Array.from({ length: n }, (_, i) => (a?.[i] in HERRAMIENTAS ? a[i] : null)); this.barra = L(d?.barra, BARRA); this.bolso = L(d?.bolso, BOLSO); this.sel = d ? Math.min(BARRA - 1, d.sel | 0) : Math.max(0, Object.keys(HERRAMIENTAS).indexOf(mano))
  }
  /** Lo que va en la mano, o null */
  get tipo() { return this.barra[this.sel] }
  /** Saca las que ya no se tienen y acomoda las nuevas en el primer número libre */
  ordenar(tiene) {
    const visto = new Set(); for (const Z of [this.barra, this.bolso]) Z.forEach((t, i) => { if (t && (!tiene(t) || visto.has(t))) Z[i] = null; else if (t) visto.add(t) })
    Object.keys(HERRAMIENTAS).forEach((t, n) => { if (!tiene(t) || visto.has(t)) return; const i = this.barra[n] ? this.barra.indexOf(null) : n; if (i >= 0) this.barra[i] = t; else this.bolso[this.bolso.indexOf(null)] = t })
  }
  /** Cambia de lugar: si en el otro había algo, se intercambian */
  mover(a, i, b, k) { const A = this[a], B = this[b], t = A[i]; A[i] = B[k]; B[k] = t }
  datos() { return { barra: [...this.barra], bolso: [...this.bolso], sel: this.sel } }
}

/** La ventana. Se arrastra o se hace clic en una cosa y después en su lugar; apretar un número la manda a ese lugar de la barra. */
export class Ventana {
  constructor(j) {
    this.j = j; this.lleva = null; this.sobre = null; const p = $('#inventario'), g = this.fan = crear('div', 'llevado'); g.hidden = true; p.append(g); const celda = (e) => e.target.closest?.('.celda'), mueve = (e) => { g.style.left = e.clientX + 'px'; g.style.top = e.clientY + 'px' }
    p.addEventListener('pointerdown', (e) => {
      if (e.button) return; const c = celda(e); mueve(e); this.desde = [e.clientX, e.clientY]; if (this.lleva) { c ? this.dejar(c) : e.target.closest('.caja') ? this.soltar() : this.afuera(); return } if (!c || !c.dataset.cosa) return; e.preventDefault()
      if (e.shiftKey) this.rapido(c); else this.tomar(c)
    })
    p.addEventListener('pointermove', (e) => { mueve(e); const c = celda(e); if (c !== this.sobre) { this.sobre = c; this.contar(c) } })
    p.addEventListener('pointerup', (e) => { if (!this.lleva || Math.hypot(e.clientX - this.desde[0], e.clientY - this.desde[1]) < 12) return; const c = celda({ target: document.elementFromPoint(e.clientX, e.clientY) || p }); c ? this.dejar(c) : e.target.closest('.caja') && document.elementFromPoint(e.clientX, e.clientY)?.closest('.caja') ? this.soltar() : this.afuera() })
    p.addEventListener('click', (e) => { const c = celda(e); if (c && !e.detail) this.lleva ? this.dejar(c) : c.dataset.cosa && this.tomar(c) }) // con el teclado
    p.addEventListener('focusin', (e) => { const c = celda(e); if (c) { this.sobre = c; this.contar(c) } }); $('#inv-cerrar').onclick = () => j.cerrarBanco()
  }
  abrir() { this.soltar(); this.sobre = null; this.contar(null) }
  tomar(c) { this.lleva = { z: c.dataset.z, i: +c.dataset.i, t: c.dataset.cosa }; const v = this.lleva; this.fan.innerHTML = ''; this.fan.append(...[...c.children].filter((q) => q.tagName !== 'KBD').map((q) => q.cloneNode(true))); this.fan.hidden = false; this.j.son.agarrar(); this.pintar(); this.contar(this.celda(v.z, v.i)) }
  soltar() { this.lleva = null; this.fan.hidden = true; this.pintar() }
  dejar(c) {
    const v = this.lleva, { z, i } = c.dataset; if (v.z === 'mineral' || z === 'mineral') { if (v.z !== z) { this.j.son.no(); this.decir(v.z === 'mineral' ? 'El mineral va en la mochila. Arrastralo afuera de la ventana para tirarlo.' : 'Acá va solo mineral') } return this.soltar() }
    if (v.z !== z || v.i !== +i) { this.j.inv.mover(v.z, v.i, z, +i); this.cambio() } this.soltar(); this.contar(this.celda(z, i))
  }
  /** Afuera de la ventana: el mineral se tira al piso; las herramientas no se pierden */
  afuera() { const v = this.lleva; this.soltar(); if (v.z === 'mineral') { this.j.tirarPila(+v.t); this.pintar(); this.contar(null) } }
  /** Mayúsculas y clic: de la barra a lo guardado, o al revés */
  rapido(c) { const { z, i } = c.dataset; if (z === 'mineral') return; const I = this.j.inv, a = z === 'barra' ? 'bolso' : 'barra', k = I[a].indexOf(null); if (k < 0) return this.j.son.no(); I.mover(z, +i, a, k); this.cambio(); this.pintar() }
  /** Tecla de número: lo que se lleva o se señala va a ese lugar de la barra */
  numero(n) { const v = this.lleva || (this.sobre?.dataset.cosa && { z: this.sobre.dataset.z, i: +this.sobre.dataset.i }); if (!v || v.z === 'mineral' || n >= BARRA) return; this.j.inv.mover(v.z, v.i, 'barra', n); this.cambio(); this.soltar() }
  cambio() { this.j.tomar(); this.j.sucio = true; this.j.son.guarda(0.6) }
  celda(z, i) { return $(`#inventario .celda[data-z="${z}"][data-i="${i}"]`) }
  decir(t) { $('#inv-dice').textContent = t }
  contar(c) {
    const t = c?.dataset.cosa; if (!t) return this.decir('Arrastrá una herramienta a otro lugar, o señalala y apretá un número. Un lugar vacío de la barra te deja con las manos libres.'); const j = this.j
    if (c.dataset.z === 'mineral') { const n = j.mochila.filter((q) => q.t === +t), k = n.reduce((a, q) => a + q.kg, 0); return this.decir(`${MINERALES[t].nombre}: ${num(k)} kg, $ ${num(k * MINERALES[t].precio, 0)}. Arrastralo afuera de la ventana para tirarlo.`) }
    const { L, dice } = HERRAMIENTAS[t]; this.decir(`${L[j.e[t]].nombre}. ${dice}`)
  }
  pintar() {
    const { inv, mochila, e } = this.j, v = this.lleva, foco = document.activeElement?.dataset, volver = foco?.z && [foco.z, foco.i]
    const pon = (id, z, L, con) => { const d = $(id); d.innerHTML = ''; L.forEach((t, i) => { const c = crear('button', 'celda' + (v && v.z === z && v.i === i ? ' va' : '') + (z === 'barra' && i === inv.sel ? ' activa' : '')); c.dataset.z = z; c.dataset.i = i; if (z === 'barra') c.append(crear('kbd', '', i + 1)); if (t) { c.dataset.cosa = t; con(c, t) } else c.setAttribute('aria-label', 'Lugar vacío'); d.append(c) }) }
    const herr = (c, t) => { const i = crear('img'); i.src = dibujoDe(t, e); i.alt = HERRAMIENTAS[t].L[e[t]].nombre; i.draggable = false; c.append(i) }
    pon('#inv-barra', 'barra', inv.barra, herr); pon('#inv-bolso', 'bolso', inv.bolso, herr)
    const pilas = new Map(); let kg = 0; for (const q of mochila) { pilas.set(q.t, (pilas.get(q.t) || 0) + q.kg); kg += q.kg } const cap = capacidad(e), M = [...pilas.keys()]; $('#inv-kg').textContent = cap ? `${num(kg)} de ${cap} kg` : 'todavía no tenés'; while (M.length < 6) M.push(null)
    pon('#inv-mineral', 'mineral', M, (c, t) => { const g = crear('i', 'gema'); g.style.background = MINERALES[t].color; c.append(g, crear('span', '', num(pilas.get(t)) + ' kg')); c.setAttribute('aria-label', MINERALES[t].nombre) }); if (volver) this.celda(...volver)?.focus({ preventScroll: true })
  }
}
