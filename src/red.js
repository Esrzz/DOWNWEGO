// El árbol de mejoras (tres líneas que se abren desde el medio, y las grandes obras abajo) y el menú de desarrollador.
import { RED, RAMAS, MINERALES, CARROS, topeDe, nivelDe, precioDe, abierto, sinTope, maximo } from './datos.js'
import { lim } from './ruido.js'
import { imagen } from './iconos.js'
/** Un paso del árbol en pantalla (px) y sus bordes */
const U = 104, TODOS = [...Object.values(RED), ...Object.values(RAMAS), { x: 0, y: 0 }], X0 = Math.min(...TODOS.map((q) => q.x)) - 1, X1 = Math.max(...TODOS.map((q) => q.x)) + 1, Y0 = Math.min(...TODOS.map((q) => q.y)) - 0.95, Y1 = Math.max(...TODOS.map((q) => q.y)) + 0.8, W = (X1 - X0) * U, H = (Y1 - Y0) * U, VIA = 'http://www.w3.org/2000/svg'
const HECHOS = Object.keys(RED).filter((k) => !RED[k].pronto), lugar = (q) => [(q.x - X0) * U, (Y1 - q.y) * U]
const $ = (q) => document.querySelector(q), plata = (n) => '$ ' + Math.floor(n + 1e-6).toLocaleString('es-AR')
const crear = (t, clase, texto) => { const e = document.createElement(t); if (clase) e.className = clase; if (texto !== undefined) e.textContent = texto; return e }
const trazo = (t, a) => { const e = document.createElementNS(VIA, t); for (const k in a) e.setAttribute(k, a[k]); return e }
/** Lo que da un nodo en el nivel n */
const da = (k, n) => { const q = RED[k]; if (q.pronto) return ''; if (q.ver) return n ? q.ver(n) : 'Sin mejorar'; if (k === 'carro') return n ? CARROS[n - 1].nombre : 'Sin carro'; return q.L[n - q.piso].nombre }
const notaDe = (k, n) => { const q = RED[k]; return q.nota || (k === 'carro' ? CARROS[n - 1] : q.L[n - q.piso]).nota || '' }

/** En qué nivel va, con cuántos son si terminan */
const nivelEn = (k, n, junto) => (sinTope(k) ? (junto ? `${n}` : `Nivel ${n}`) : junto ? `${n}/${topeDe(k)}` : `Nivel ${n} de ${topeDe(k)}`)
/** Un precio que entre abajo de un nodo: $ 850, $ 1,2 mil, $ 3,4 M */
const corta = (p) => { const f = (v, s) => '$ ' + v.toLocaleString('es-AR', { maximumFractionDigits: v < 10 ? 1 : 0 }) + s; return p < 1000 ? f(Math.ceil(p), '') : p < 1e6 ? f(p / 1000, ' mil') : p < 1e9 ? f(p / 1e6, ' M') : f(p / 1e9, ' MM') }
export class Red {
  constructor(j) {
    this.j = j; this.elegido = 'pala'; this.nodos = {}; this.vista = { x: 0, y: 0, k: 1 }; const c = this.lona = $('#lona'), s = trazo('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, 'aria-hidden': 'true' }); c.style.width = W + 'px'; c.style.height = H + 'px'; c.append(s)
    // Hilos: del medio a cada rama, y de cada nodo al que lo abre
    const une = (a, b, rama) => { const [x, y] = lugar(a), [u, v] = lugar(b), e = trazo('path', { d: `M${x} ${y}L${u} ${v}` }); e.dataset.rama = rama; s.append(e); return e }
    for (const [r, q] of Object.entries(RAMAS)) une({ x: 0, y: 0 }, q, r).classList.add('lleno')
    this.hilos = Object.entries(RED).map(([k, q]) => ({ k, e: une(q.de ? RED[q.de] : RAMAS[q.rama], q, q.rama) }))
    const pon = (q, clase, rama) => { const e = crear(clase === 'nodo' ? 'button' : 'div', clase), [x, y] = lugar(q); e.style.left = x + 'px'; e.style.top = y + 'px'; if (rama) e.dataset.rama = rama; c.append(e); return e }
    pon({ x: 0, y: 0 }, 'raiz').innerHTML = '<svg viewBox="0 0 24 24"><path d="M4 14c0-6 3-9 8-9s8 3 8 9M2.500 14h19v2.500h-19zM10 5h4v5h-4z"/></svg>'
    for (const [r, q] of Object.entries(RAMAS)) { const e = pon(q, 'rama', r), i = crear('img'); i.src = imagen(r, r); i.alt = ''; e.append(i, crear('b', '', q.nombre)); const b = crear('button', 'sec', q.nombre); b.dataset.rama = r; b.onclick = () => this.enfocar(r); $('#ramas').append(b) } const t = crear('button', 'sec', 'Todo'), v = this.alcanza = crear('button', 'sec', 'Lo que me alcanza'); t.onclick = () => this.enfocar(); v.onclick = () => { this.solo = !this.solo; this.pintar() }; $('#ramas').append(t, v)
    for (const [k, q] of Object.entries(RED)) { const b = pon(q, 'nodo', q.rama), i = crear('img'), n = crear('i'); i.src = imagen(k, q.rama); i.alt = ''; i.draggable = false; b.append(i, n, crear('span', '', q.nombre)); b.onclick = () => { this.elegido = k; this.pintar() }; b.ondblclick = () => this.comprar(); b.onfocus = () => { if (b.matches(':focus-visible')) this.traer(q) }; this.nodos[k] = { b, n } }
    this.boton = $('#nodo-comprar'); this.boton.onclick = () => this.comprar(); this.meta = $('#nodo-meta'); this.meta.onclick = () => { this.j.anotarMeta(this.elegido); this.pintar() }; this.mover()
  }
  /** Arrastrar para recorrerlo, rueda para acercar */
  mover() {
    const m = this.marco = $('#red'); let a = null
    m.addEventListener('pointerdown', (e) => { if (e.button === 0) a = { x: e.clientX, y: e.clientY, va: false } }); m.addEventListener('pointermove', (e) => { if (!a) return; const dx = e.clientX - a.x, dy = e.clientY - a.y; if (!a.va && Math.hypot(dx, dy) < 5) return; if (!a.va) { a.va = true; m.setPointerCapture(e.pointerId); m.classList.add('va') } a.x = e.clientX; a.y = e.clientY; this.vista.x += dx; this.vista.y += dy; this.ubicar() })
    for (const n of ['pointerup', 'pointercancel']) m.addEventListener(n, () => { a = null; m.classList.remove('va') })
    m.addEventListener('wheel', (e) => { const v = this.vista, r = m.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, k = lim(v.k * (e.deltaY > 0 ? 0.88 : 1.14), 0.35, 1.7), f = k / v.k; v.x = x - (x - v.x) * f; v.y = y - (y - v.y) * f; v.k = k; this.ubicar() }, { passive: true }); addEventListener('resize', () => { if (m.offsetParent) this.enfocar(this.rama) })
  }
  ubicar(suave = false) { const v = this.vista, w = this.marco.clientWidth, h = this.marco.clientHeight, m = 120; v.x = lim(v.x, m - W * v.k, w - m); v.y = lim(v.y, m - H * v.k, h - m); this.lona.classList.toggle('suave', suave); this.lona.style.transform = `translate(${v.x}px,${v.y}px) scale(${v.k})` }
  /** Encuadra una rama, o el árbol entero */
  enfocar(r, suave = true) {
    this.rama = r; const L = r ? [...Object.values(RED).filter((q) => q.rama === r), RAMAS[r]] : TODOS, P = L.map(lugar), x0 = Math.min(...P.map((p) => p[0])) - 95, x1 = Math.max(...P.map((p) => p[0])) + 95, y0 = Math.min(...P.map((p) => p[1])) - 60, y1 = Math.max(...P.map((p) => p[1])) + 85, w = this.marco.clientWidth, h = this.marco.clientHeight; if (!w) return
    const k = lim(Math.min(w / (x1 - x0), h / (y1 - y0)), 0.35, 1.25); this.vista = { k, x: w / 2 - (x0 + x1) / 2 * k, y: h / 2 - (y0 + y1) / 2 * k }; this.ubicar(suave)
  }
  /** Con el teclado: si el nodo quedó afuera de la vista, la corre */
  traer(q) { this.marco.scrollTo(0, 0); const [x, y] = lugar(q), v = this.vista, w = this.marco.clientWidth, h = this.marco.clientHeight, a = v.x + x * v.k, b = v.y + y * v.k; if (a > 60 && a < w - 60 && b > 60 && b < h - 80) return; v.x = w / 2 - x * v.k; v.y = h / 2 - y * v.k; this.ubicar(true) }
  abrir() { this.pintar(); this.enfocar(this.rama, false) }
  comprar() { const k = this.elegido; if (!this.j.comprar(k)) return; this.pintar(); const b = this.nodos[k].b; b.classList.remove('sube'); void b.offsetWidth; b.classList.add('sube') }
  pintar() {
    const { e } = this.j; $('#b-dinero').textContent = plata(e.dinero); this.lona.classList.toggle('solo', !!this.solo); this.alcanza.setAttribute('aria-pressed', !!this.solo); let hay = 0
    for (const k in RED) {
      const { b, n: et } = this.nodos[k], q = RED[k], n = nivelDe(e, k), p = q.pronto ? null : precioDe(e, k), ab = !q.pronto && abierto(e, k), puede = p !== null && ab && e.dinero + 1e-6 >= p, lleno = !q.pronto && p === null
      b.className = 'nodo' + (n ? ' tiene' : '') + (lleno ? ' todo' : '') + (ab ? '' : ' cerrado') + (puede ? ' puede' : ''); b.setAttribute('aria-pressed', k === this.elegido); if (puede) hay++; b.classList.toggle('meta', this.j.meta === k); et.textContent = q.pronto ? 'Más adelante' : (n || lleno ? nivelEn(k, n, true) : '') + (p === null ? '' : (n ? ' · ' : '') + corta(p)); b.setAttribute('aria-label', q.pronto ? `${q.nombre}, más adelante` : `${q.nombre}, ${nivelEn(k, n).toLowerCase()}${ab ? '' : ', cerrado'}${puede ? ', alcanza para mejorarlo' : ''}`)
    }
    this.alcanza.textContent = `Lo que me alcanza (${hay})`
    for (const { k, e: h } of this.hilos) h.setAttribute('class', RED[k].pronto ? 'lejos' : nivelDe(e, k) > 0 ? 'lleno' : abierto(e, k) ? 'medio' : '')
    this.detalle()
  }
  detalle() {
    const k = this.elegido, { j } = this, q = RED[k], pon = (id, v) => { const o = $(id); o.textContent = v; o.hidden = !v }; $('#nodo-icono').src = imagen(k, q.rama); pon('#nodo-nombre', q.nombre)
    if (q.pronto) { pon('#nodo-nivel', RAMAS[q.rama].nombre); for (const i of ['#nodo-hoy', '#nodo-sig', '#nodo-traba']) pon(i, ''); $('#nodo-paso').hidden = this.boton.hidden = this.meta.hidden = true; return pon('#nodo-nota', q.nota + '. Llega más adelante.') }
    const n = nivelDe(j.e, k), p = precioDe(j.e, k), t = j.traba(k), falta = p === null ? 0 : Math.ceil(p - j.e.dinero - 1e-6)
    pon('#nodo-nivel', sinTope(k) ? `Nivel ${n}. Se puede mejorar siempre` : nivelEn(k, n)); pon('#nodo-hoy', da(k, n)); pon('#nodo-sig', p === null ? '' : da(k, n + 1)); $('#nodo-paso').hidden = p === null; pon('#nodo-nota', p === null ? 'No se puede mejorar más' : notaDe(k, n + 1)); pon('#nodo-traba', p === null ? '' : t || (falta > 0 ? `Te faltan $ ${falta.toLocaleString('es-AR')}` : ''))
    this.meta.hidden = p === null; this.meta.textContent = j.meta === k ? 'Dejar de anotarla' : 'Anotar como meta'; this.boton.hidden = p === null; if (p !== null) { this.boton.textContent = `${n ? 'Mejorar' : 'Comprar'} ${plata(p)}`; this.boton.disabled = !!t || falta > 0 }
  }

  // ---------- Desarrollador ----------
  dev() {
    const { j } = this, c = $('#dev-lista'); c.innerHTML = ''; $('#dev-dinero').textContent = plata(j.e.dinero)
    const boton = (t, f, et) => { const b = crear('button', 'sec', t); if (et) b.setAttribute('aria-label', et); b.onclick = () => { f(); j.sucio = true; j.guardar(); const i = [...c.querySelectorAll('button')].indexOf(b); this.dev(); c.querySelectorAll('button')[i]?.focus({ preventScroll: true }) }; return b }
    const fila = (nombre, dato, ...q) => { const d = crear('div', 'dev'), o = crear('div', 'ops'); d.append(crear('span', '', nombre), crear('i', '', dato)); o.append(...q); d.append(o); c.append(d) }, plus = (n) => () => { j.e.dinero = Math.max(0, j.e.dinero + n) }
    fila('Dinero', '', ...[-100, 100, 1000, 10000].map((n) => boton((n < 0 ? '− ' : '+ ') + Math.abs(n).toLocaleString('es-AR'), plus(n))), boton('Cero', () => { j.e.dinero = 0 }))
    fila('Mineral a tus pies', '10 kg', ...Object.entries(MINERALES).map(([t, m]) => boton(m.nombre[0].toUpperCase() + m.nombre.slice(1), () => j.soltarMineral(+t, 10))))
    fila('Todas las mejoras', '', boton('Al máximo', () => { for (const k of HECHOS) j.nivel(k, maximo(k)) }), boton('Quitar todas', () => { for (const k of HECHOS) j.nivel(k, 0) }))
    for (const k of HECHOS) { const n = nivelDe(j.e, k), de = maximo(k), a = boton('−', () => j.nivel(k, n - 1), `Bajar ${RED[k].nombre}`), b = boton('+', () => j.nivel(k, n + 1), `Subir ${RED[k].nombre}`), m = boton('Máx.', () => j.nivel(k, de), `${RED[k].nombre} al máximo`); a.disabled = n <= (RED[k].piso || 0); b.disabled = n >= topeDe(k); m.disabled = n >= de; fila(RED[k].nombre, `${sinTope(k) ? n : `${n} de ${de}`} · ${da(k, n)}`, a, b, m) }
  }
}
