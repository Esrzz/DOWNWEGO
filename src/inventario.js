// Inventario: qué hay en cada número de la barra y en la mochila. Las herramientas y los minerales van en cualquier lugar.
import { HERRAMIENTAS, MINERALES, RECETAS, OBRA, MINA, PIEZAS, LLENAS, piezaDe, puestaEn, capacidad, trato } from './datos.js'
import { dibujo, dibujoMineral } from './iconos.js'
const DIBUJO = { riel: 'rieles' } // las demás piezas se llaman igual que su ícono
export const esPieza = (t) => PIEZAS.includes(t)
/** Cuántas piezas de cada clase se llevan, limpio de cualquier cosa rara: { taladro: 2, riel: 14 } */
export const partesDe = (d) => ({ ...Object.fromEntries(PIEZAS.map((t) => [t, Math.min(9999, [t, ...(puestaEn(t, true) !== t ? [puestaEn(t, true)] : [])].reduce((n, k) => n + Math.max(0, Math.floor(+d?.[k]) || 0), 0)) /* las cintas de la mina eran otra pieza */])), cargas: cargasDe(d?.cargas) })
/** Lo que tienen adentro los taladros y los contenedores que se llevan: de cada clase, una lista con la cuenta de cada uno ({ mineral: [pedazos, kg] }), del primero levantado al último */
const cargasDe = (d) => { const D = Array.isArray(d) ? { taladro: d.map((c) => (Array.isArray(c) ? juntas(c) : {})) } /* antes era solo de los taladros */ : d || {}; return Object.fromEntries(LLENAS.map((t) => [t, (Array.isArray(D[t]) ? D[t] : []).slice(-60).map(cuenta)])) }
const cuenta = (G) => { const R = {}; for (const [t, q] of Object.entries(G || {})) if (Object.hasOwn(MINERALES, t) && Array.isArray(q) && q[0] > 0 && q[1] > 0) R[t] = [Math.min(1e6, Math.floor(q[0])), Math.min(1e8, +q[1])]; return R }
/** De una lista de [mineral, kg] a su cuenta, y al revés */
export const juntas = (L) => { const G = {}; for (const [t, kg] of L) if (MINERALES[t] && kg > 0) { const q = G[t] ||= [0, 0]; q[0]++; q[1] += kg } return G }
export const sueltas = (G) => Object.entries(G || {}).flatMap(([t, [n, kg]]) => Array.from({ length: n }, () => [+t, Math.max(0.1, Math.round(kg / n * 10) / 10)]))
/** Cuántos minerales suman las cargas de una clase */
export const cargadas = (partes, t) => (partes.cargas?.[t] || []).reduce((n, G) => n + Object.values(G).reduce((a, q) => a + q[0], 0), 0)
/** Cómo se llama lo que hay en un lugar */
export const rotulo = (t, e) => (typeof t === 'number' ? mayus(MINERALES[t].nombre) : esPieza(t) ? (MINA[t] || OBRA[t]).nombre : HERRAMIENTAS[t].L[e[t]].nombre)
/** El dibujo de una herramienta en su nivel. La pala es la única que se tiene desde el nivel 0. */
export const dibujoDe = (t, e) => (typeof t === 'number' ? dibujoMineral(t) : esPieza(t) ? dibujo(DIBUJO[t] || t) : dibujo(t, e[t] + (HERRAMIENTAS[t].L[0].metal ? 1 : 0)))
export const BARRA = 6, BOLSO = 18
const TOPE = 60 // lugares de la mochila: crece de a una fila si se juntan muchos minerales distintos
const $ = (q) => document.querySelector(q), num = (n, d = 1) => n.toLocaleString('es-AR', { maximumFractionDigits: d })
const crear = (t, clase, texto) => { const e = document.createElement(t); if (clase) e.className = clase; if (texto !== undefined) e.textContent = texto; return e }
const esMineral = (t) => typeof t === 'number', vale = (t) => (esMineral(t) ? Object.hasOwn(MINERALES, t) : typeof t === 'string' && (Object.hasOwn(HERRAMIENTAS, t) || esPieza(t))), mayus = (t) => t[0].toUpperCase() + t.slice(1)
/** Kilos, pedazos y precio de cada mineral que se lleva: Map(tipo → { kg, n, $ }) */
/** k: cuánto más pagan los compradores (`trato`) */
export function pilas(mochila, k = 1) { const P = new Map(); for (const u of mochila) { const p = P.get(u.t) || { kg: 0, n: 0, $: 0 }; p.kg += u.kg; p.n++; p.$ += u.kg * MINERALES[u.t].precio * k; P.set(u.t, p) } return P }

/** Los lugares. En cada uno va una herramienta (su nombre), todas las piezas de una clase (`PIEZAS`) o todo lo que se lleva de un mineral (su número): cada cosa está una sola vez. Los kilos están en `juego.mochila` y las piezas, en `juego.partes`. */
export class Inventario {
  /** d: lo guardado en la partida. mano: herramienta en mano de las partidas de antes, sin inventario */
  constructor(d, mano) {
    const L = (a, n) => Array.from({ length: n }, (_, i) => { const t = piezaDe(a?.[i]); return vale(t) ? t : null }); this.barra = L(d?.barra, BARRA); this.bolso = L(d?.bolso, Math.min(TOPE, Math.max(BOLSO, Math.ceil((d?.bolso?.length || 0) / 6) * 6))); this.sel = d ? Math.min(BARRA - 1, Math.max(0, d.sel | 0)) : Math.max(0, Object.keys(HERRAMIENTAS).indexOf(mano)); this.casa = new Map()
  }
  /** La herramienta que va en la mano, o null */
  get tipo() { const t = this.barra[this.sel]; return esMineral(t) || esPieza(t) ? null : t }
  /** La pieza que se va a colocar, o null */
  get pieza() { const t = this.barra[this.sel]; return esPieza(t) ? t : null }
  /** El mineral que va en la mano, o null */
  get mineral() { const t = this.barra[this.sel]; return esMineral(t) ? t : null }
  /** Saca las herramientas que ya no se tienen y acomoda las nuevas en el primer número libre. Con `lleva` (los minerales de la mochila), también los minerales: uno que vuelve va al lugar que tenía. */
  ordenar(tiene, lleva) {
    const visto = new Set(); for (const z of ['barra', 'bolso']) this[z].forEach((t, i) => { if (t === null) return; if (visto.has(t) || (esMineral(t) ? lleva && !lleva.has(t) : !tiene(t))) { if (esMineral(t) || esPieza(t)) this.casa.set(t, [z, i]); this[z][i] = null } else visto.add(t) })
    Object.keys(HERRAMIENTAS).forEach((t, n) => { if (!tiene(t) || visto.has(t)) return; const i = this.barra[n] !== null ? this.barra.indexOf(null) : n; if (i >= 0) this.barra[i] = t; else this.bolso[this.libre()] = t })
    for (const t of PIEZAS) if (tiene(t) && !visto.has(t)) { const [z, i] = this.casa.get(t) || [], b = this.barra.indexOf(null); if (z && this[z][i] === null) this[z][i] = t; else if (b >= 0) this.barra[b] = t; else this.bolso[this.libre()] = t }
    if (!lleva) return; for (const t of lleva) if (!visto.has(t)) { const [z, i] = this.casa.get(t) || []; if (z && this[z][i] === null) this[z][i] = t; else this.bolso[this.libre()] = t }
    while (this.bolso.length > BOLSO && this.bolso.slice(-6).every((t) => t === null)) this.bolso.length -= 6
  }
  /** El primer lugar vacío de la mochila; si no queda, le agrega una fila */
  libre() { const i = this.bolso.indexOf(null); if (i >= 0) return i; this.bolso.push(...Array(6).fill(null)); return this.bolso.length - 6 }
  /** Cambia de lugar: si en el otro había algo, se intercambian */
  mover(a, i, b, k) { const A = this[a], B = this[b], t = A[i]; A[i] = B[k]; B[k] = t }
  /** La mochila en orden: las herramientas y después los minerales, del que más vale al que menos */
  prolijo(P) { const v = (t) => (esMineral(t) ? P.get(t)?.$ || 0 : 1e9), L = this.bolso.filter((t) => t !== null).sort((a, b) => v(b) - v(a)); this.bolso = this.bolso.map((_, i) => L[i] ?? null) }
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
    p.addEventListener('pointerup', (e) => { if (!this.lleva || Math.hypot(e.clientX - this.desde[0], e.clientY - this.desde[1]) < 12) return; const q = document.elementFromPoint(e.clientX, e.clientY), c = q?.closest('.celda'); c ? this.dejar(c) : q?.closest('.caja') ? this.soltar() : this.afuera() })
    p.addEventListener('click', (e) => { const c = celda(e); if (c && !e.detail) this.lleva ? this.dejar(c) : c.dataset.cosa && this.tomar(c) }) // con el teclado
    p.addEventListener('focusin', (e) => { const c = celda(e); if (c) { this.sobre = c; this.contar(c) } }); $('#inv-cerrar').onclick = () => j.cerrarBanco(); $('#inv-orden').onclick = () => { this.lleva = null; this.fan.hidden = true; j.inv.prolijo(pilas(j.mochila)); this.cambio(); this.pintar() }
  }
  abrir() { this.soltar(); this.sobre = null; this.contar(null) }
  tomar(c) { const { z, i } = c.dataset; this.lleva = { z, i: +i, t: this.j.inv[z][i] }; this.fan.innerHTML = ''; this.fan.append(...[...c.children].filter((q) => q.tagName !== 'KBD').map((q) => q.cloneNode(true))); this.fan.hidden = false; this.j.son.agarrar(); this.pintar(); this.contar(this.celda(z, i)) }
  soltar() { this.lleva = null; this.fan.hidden = true; this.pintar() }
  /** Lo que se estaba moviendo sigue ahí: en una sala puede haber cambiado mientras tanto */
  sigue(v) { return this.j.inv[v.z][v.i] === v.t }
  dejar(c) { const v = this.lleva, { z, i } = c.dataset; if ((v.z !== z || v.i !== +i) && this.sigue(v)) { this.j.inv.mover(v.z, v.i, z, +i); this.cambio() } this.soltar(); this.contar(this.celda(z, i)) }
  /** Afuera de la ventana: los minerales y las piezas se tiran al piso; las herramientas no se pierden */
  afuera() { const v = this.lleva; this.soltar(); if (!this.sigue(v)) return; if (esPieza(v.t)) { this.j.tirarParte(PIEZAS.indexOf(v.t), this.j.partes[v.t]); this.pintar(); return this.contar(null) } if (!esMineral(v.t)) { this.j.son.no(); return this.decir('Las herramientas no se tiran', 'Guardala en la mochila si no la querés en la barra.') } this.j.tirarPila(v.t); this.pintar(); this.contar(null) }
  /** Mayúsculas y clic: de la barra a la mochila, o al revés */
  rapido(c) { const { z, i } = c.dataset, I = this.j.inv, a = z === 'barra' ? 'bolso' : 'barra', k = z === 'barra' ? I.libre() : I.barra.indexOf(null); if (k < 0) return this.j.son.no(); I.mover(z, +i, a, k); this.cambio(); this.pintar() }
  /** Tecla de número: lo que se lleva o se señala va a ese lugar de la barra */
  numero(n) { const s = this.sobre?.dataset, v = this.lleva || (s?.cosa && { z: s.z, i: +s.i }); if (!v || n < 0 || n >= BARRA) return; this.j.inv.mover(v.z, v.i, 'barra', n); this.cambio(); this.soltar() }
  cambio() { this.j.tomar(); this.j.sucio = true; this.j.son.guarda(0.6) }
  celda(z, i) { return $(`#inventario .celda[data-z="${z}"][data-i="${i}"]`) }
  decir(t, d = '') { $('#inv-dice').replaceChildren(crear('b', '', t), crear('span', '', d)) }
  contar(c) {
    const j = this.j, t = c?.dataset.cosa && j.inv[c.dataset.z]?.[c.dataset.i]; if (t === null || t === undefined || t === '') return this.decir('Todo va en cualquier lugar', 'Arrastralo, o señalalo y apretá un número para ponerlo en la barra. El mineral que tengas en la mano es el único que se deja. Para tirarlo, arrastralo afuera.')
    if (esPieza(t)) return this.decir(`${rotulo(t)}: ${j.partes[t]}`, `Con un número de la barra la tenés en la mano y la colocás con un clic, ${puestaEn(t, true) in MINA ? (puestaEn(t, false) in OBRA ? 'en el galpón o en la mina' : 'adentro de la mina') : 'en el galpón'}, sin pagarla de nuevo.${LLENAS.includes(t) && cargadas(j.partes, t) ? ` Adentro: ${num(cargadas(j.partes, t), 0)} minerales.` : ''} Para dejarla en el piso, arrastrala afuera.`)
    if (!esMineral(t)) { const { L, dice } = HERRAMIENTAS[t]; return this.decir(L[j.e[t]].nombre, dice) } const p = pilas(j.mochila, trato(j.e)).get(t), q = MINERALES[t], maq = Object.keys(RECETAS).find((k) => RECETAS[k][t]); if (!p) return this.decir(mayus(q.nombre))
    this.decir(mayus(q.nombre), `${num(p.kg)} kg en ${p.n} ${p.n > 1 ? 'pedazos' : 'pedazo'}: $ ${num(p.$, 0)}, a $ ${num(q.precio)} el kilo.${maq ? ` ${OBRA[maq].nombre}: sale ${MINERALES[RECETAS[maq][t]].nombre}, que vale $ ${num(MINERALES[RECETAS[maq][t]].precio)} el kilo.` : ''}`)
  }
  pintar() {
    const j = this.j; j.acomodar(true); const { inv, mochila, e } = j, v = this.lleva, foco = document.activeElement?.dataset, volver = foco?.z && [foco.z, foco.i], P = pilas(mochila)
    const pon = (id, z) => { const d = $(id); d.innerHTML = ''; inv[z].forEach((t, i) => { const c = crear('button', 'celda' + (v && v.z === z && v.i === i ? ' va' : '') + (z === 'barra' && i === inv.sel ? ' activa' : '')); c.dataset.z = z; c.dataset.i = i; if (z === 'barra') c.append(crear('kbd', '', i + 1)); if (t !== null) { c.dataset.cosa = t; const g = crear('img'); g.src = dibujoDe(t, e); g.alt = rotulo(t, e); g.draggable = false; c.append(g); if (esMineral(t)) c.append(crear('span', '', num(P.get(t)?.kg || 0) + ' kg')); if (esPieza(t)) c.append(crear('span', '', '× ' + j.partes[t])) } else c.setAttribute('aria-label', 'Lugar vacío'); d.append(c) }) }
    pon('#inv-bolso', 'bolso'); pon('#inv-barra', 'barra'); let kg = 0, $$ = 0; for (const p of P.values()) { kg += p.kg; $$ += p.$ } const cap = capacidad(e); $('#inv-kg').textContent = cap ? `${num(kg)} de ${cap} kg` : 'Sin mochila ni bolsillos: el mineral se lleva de a uno'; $('#inv-vale').textContent = $$ ? `$ ${num($$, 0)}` : ''; const b = $('#inv-peso'); b.style.transform = `scaleX(${cap ? Math.min(1, kg / cap) : 0})`; b.classList.toggle('lleno', cap > 0 && kg / cap > 0.95)
    if (volver) this.celda(...volver)?.focus({ preventScroll: true })
  }
}
