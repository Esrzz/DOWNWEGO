// El árbol de mejoras (tres líneas que se abren desde el medio) y el menú de desarrollador.
import { RED, RAMAS, MINERALES, CARROS, topeDe, nivelDe, precioDe, abierto } from './datos.js'
import { lim } from './ruido.js'
/** Un paso del árbol en pantalla (px) y sus bordes */
const U = 104, TODOS = [...Object.values(RED), ...Object.values(RAMAS), { x: 0, y: 0 }], X0 = Math.min(...TODOS.map((q) => q.x)) - 1, X1 = Math.max(...TODOS.map((q) => q.x)) + 1, Y0 = Math.min(...TODOS.map((q) => q.y)) - 0.95, Y1 = Math.max(...TODOS.map((q) => q.y)) + 0.8, W = (X1 - X0) * U, H = (Y1 - Y0) * U, VIA = 'http://www.w3.org/2000/svg'
const HECHOS = Object.keys(RED).filter((k) => !RED[k].pronto), lugar = (q) => [(q.x - X0) * U, (Y1 - q.y) * U]
const $ = (q) => document.querySelector(q), plata = (n) => '$ ' + Math.floor(n + 1e-6).toLocaleString('es-AR')
const crear = (t, clase, texto) => { const e = document.createElement(t); if (clase) e.className = clase; if (texto !== undefined) e.textContent = texto; return e }
const trazo = (t, a) => { const e = document.createElementNS(VIA, t); for (const k in a) e.setAttribute(k, a[k]); return e }
/** Nodos con ícono propio en public/iconos. A los demás se les dibuja uno en 24×24 hasta tenerlo. */
const ICONO = new Set(['casco', 'pala', 'pico', 'carro', 'hoja', 'brazo', 'muneca', 'punta', 'mochila', 'bolsillos', 'manos', 'botas', 'galpon', 'luz', 'ejes', 'rastra', 'pison'])
const DIBUJOS = {
  personal: 'M12 11a4 4 0 1 0-.01 0M4.5 21c0-5 3-7.5 7.5-7.5s7.5 2.5 7.5 7.5M7 6.5h10', superficie: 'M3 21V10l9-6 9 6v11M3 21h18M9 21v-7h6v7', mina: 'M3 21V9l4-5h10l4 5v12M7 21V11h10v10M7 11 5 7M17 11l2-4',
  fuerza: 'M3 9v6M6 6.5v11M18 6.5v11M21 9v6M6 12h12', vista: 'M2 12c3-5 6.5-7 10-7s7 2 10 7c-3 5-6.5 7-10 7s-7-2-10-7zM12 15a3 3 0 1 0-.01 0',
  venta: 'M3 9l2-5h14l2 5M4 9v11h16V9M3 9h18M8 20v-6h8v6M12 6v0', almacen: 'M3 7l9-4 9 4v11l-9 4-9-4zM3 7l9 4 9-4M12 11v11', cinta: 'M2 13h20M5 19a3 3 0 1 1 0-6h14a3 3 0 1 1 0 6zM8 5h6v5H8zM17 7h4M19 5l2 2-2 2',
  fabrica: 'M3 21V11l5 3v-3l5 3v-3l5 3V4h3v17zM7 17h2M12 17h2', luces: 'M12 2v4M7 12a5 5 0 0 1 10 0zM6 12h12M12 15v4M7 14.5l-2 3M17 14.5l2 3', suelo: 'M2 8l10-4 10 4-10 4zM2 12l10 4 10-4M2 16l10 4 10-4',
  motor: 'M5 8h10v9H5zM15 10h3v5h-3M18 12.5h3M8 8V5h4v3M5 12H2M2 9.5v5M7 20h6', plataforma: 'M4 17h16v3H4zM4 17 12 5l8 12M12 5V2', pozo: 'M4 3h16M7 3v18M17 3v18M7 9h10M7 15h10M12 17v5M10 20l2 2 2-2',
  ruedas: 'M12 12m-9 0a9 9 0 1 0 18 0 9 9 0 1 0-18 0M12 12m-5.5 0a5.5 5.5 0 1 0 11 0 5.5 5.5 0 1 0-11 0M12 6.5v11M6.5 12h11', rieles: 'M8 2 5 22M16 2l3 20M7 6h10M6.5 11h11M6 16h12M5.3 20.5h13.4', vagonetas: 'M2 7h9l-1 7H3zM13 7h9l-1 7h-7zM11 10h2M5 18a1.5 1.5 0 1 0 .01 0M9 18a1.5 1.5 0 1 0 .01 0M16 18a1.5 1.5 0 1 0 .01 0M20 18a1.5 1.5 0 1 0 .01 0',
  carga: 'M4 10h16l-2 8H6zM4 10V5M20 10V5M4 7h16M9 10V5M15 10V5M8 21h.01M16 21h.01M12 2v0',
  taladro: 'M3 7h9v7H3zM12 8.5l3 1v2l-3 1M15 10.5h7M17 9l1.500 3M20 9l1.500 3M5 14v6h4v-6', antorchas: 'M5 2v20M5 14l7 3M12 17l3-6M15.500 10c-3-2-1-5 1-7 2 3 4 5 1.500 7.500'
}
/** Lo que da un nodo en el nivel n */
const da = (k, n) => { const q = RED[k]; if (q.pronto) return ''; if (q.ver) return n ? q.ver(n) : 'Sin mejorar'; if (k === 'carro') return n ? CARROS[n - 1].nombre : 'Sin carro'; return q.L[n - q.piso].nombre }
const notaDe = (k, n) => { const q = RED[k]; return q.nota || (k === 'carro' ? CARROS[n - 1] : q.L[n - q.piso]).nota || '' }
const imagen = (k) => (ICONO.has(k) ? `./iconos/${k}.webp` : 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="${VIA}" viewBox="0 0 48 48"><defs><linearGradient id="o" x2=".6" y2="1"><stop stop-color="#f0cd7c"/><stop offset=".5" stop-color="#a8742f"/><stop offset="1" stop-color="#d9a950"/></linearGradient><radialGradient id="f"><stop stop-color="#4a3828"/><stop offset="1" stop-color="#241910"/></radialGradient></defs><circle cx="24" cy="24" r="22" fill="url(#f)" stroke="url(#o)" stroke-width="3"/><path transform="translate(11.400 11.400) scale(1.050)" d="${DIBUJOS[k]}" fill="none" stroke="#e6c58a" stroke-width="1.700" stroke-linejoin="round" stroke-linecap="round"/></svg>`))

export class Red {
  constructor(j) {
    this.j = j; this.elegido = 'pala'; this.nodos = {}; this.vista = { x: 0, y: 0, k: 1 }; const c = this.lona = $('#lona'), s = trazo('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, 'aria-hidden': 'true' }); c.style.width = W + 'px'; c.style.height = H + 'px'; c.append(s)
    // Hilos: del medio a cada rama, y de cada nodo al que lo abre
    const une = (a, b, rama) => { const [x, y] = lugar(a), [u, v] = lugar(b), e = trazo('path', { d: `M${x} ${y}L${u} ${v}` }); e.dataset.rama = rama; s.append(e); return e }
    for (const [r, q] of Object.entries(RAMAS)) une({ x: 0, y: 0 }, q, r).classList.add('lleno')
    this.hilos = Object.entries(RED).map(([k, q]) => ({ k, e: une(q.de ? RED[q.de] : RAMAS[q.rama], q, q.rama) }))
    const pon = (q, clase, rama) => { const e = crear(clase === 'nodo' ? 'button' : 'div', clase), [x, y] = lugar(q); e.style.left = x + 'px'; e.style.top = y + 'px'; if (rama) e.dataset.rama = rama; c.append(e); return e }
    pon({ x: 0, y: 0 }, 'raiz').innerHTML = '<svg viewBox="0 0 24 24"><path d="M4 14c0-6 3-9 8-9s8 3 8 9M2.500 14h19v2.500h-19zM10 5h4v5h-4z"/></svg>'
    for (const [r, q] of Object.entries(RAMAS)) { const e = pon(q, 'rama', r), i = crear('img'); i.src = imagen(r); i.alt = ''; e.append(i, crear('b', '', q.nombre)); const b = crear('button', 'sec', q.nombre); b.dataset.rama = r; b.onclick = () => this.enfocar(r); $('#ramas').append(b) } const t = crear('button', 'sec', 'Todo'); t.onclick = () => this.enfocar(); $('#ramas').append(t)
    for (const [k, q] of Object.entries(RED)) { const b = pon(q, 'nodo', q.rama), i = crear('img'), n = crear('i'); i.src = imagen(k); i.alt = ''; i.draggable = false; b.append(i, n, crear('span', '', q.nombre)); b.onclick = () => { this.elegido = k; this.pintar() }; b.ondblclick = () => this.comprar(); b.onfocus = () => { if (b.matches(':focus-visible')) this.traer(q) }; this.nodos[k] = { b, n } }
    this.boton = $('#nodo-comprar'); this.boton.onclick = () => this.comprar(); this.mover()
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
    const { e } = this.j; $('#b-dinero').textContent = plata(e.dinero)
    for (const k in RED) {
      const { b, n: et } = this.nodos[k], q = RED[k], n = nivelDe(e, k), p = q.pronto ? null : precioDe(e, k), ab = !q.pronto && abierto(e, k), puede = p !== null && ab && e.dinero + 1e-6 >= p, lleno = !q.pronto && p === null
      b.className = 'nodo' + (n ? ' tiene' : '') + (lleno ? ' todo' : '') + (ab ? '' : ' cerrado') + (puede ? ' puede' : ''); b.setAttribute('aria-pressed', k === this.elegido); et.textContent = q.pronto ? 'Más adelante' : `${n}/${topeDe(k)}`; b.setAttribute('aria-label', q.pronto ? `${q.nombre}, más adelante` : `${q.nombre}, nivel ${n} de ${topeDe(k)}${ab ? '' : ', cerrado'}${puede ? ', alcanza para mejorarlo' : ''}`)
    }
    for (const { k, e: h } of this.hilos) h.setAttribute('class', RED[k].pronto ? 'lejos' : nivelDe(e, k) > 0 ? 'lleno' : abierto(e, k) ? 'medio' : '')
    this.detalle()
  }
  detalle() {
    const k = this.elegido, { j } = this, q = RED[k], pon = (id, v) => { const o = $(id); o.textContent = v; o.hidden = !v }; $('#nodo-icono').src = imagen(k); pon('#nodo-nombre', q.nombre)
    if (q.pronto) { pon('#nodo-nivel', RAMAS[q.rama].nombre); for (const i of ['#nodo-hoy', '#nodo-sig', '#nodo-traba']) pon(i, ''); $('#nodo-paso').hidden = this.boton.hidden = true; return pon('#nodo-nota', q.nota + '. Llega más adelante.') }
    const n = nivelDe(j.e, k), p = precioDe(j.e, k), t = j.traba(k), falta = p === null ? 0 : Math.ceil(p - j.e.dinero - 1e-6)
    pon('#nodo-nivel', `Nivel ${n} de ${topeDe(k)}`); pon('#nodo-hoy', da(k, n)); pon('#nodo-sig', p === null ? '' : da(k, n + 1)); $('#nodo-paso').hidden = p === null; pon('#nodo-nota', p === null ? 'No se puede mejorar más' : notaDe(k, n + 1)); pon('#nodo-traba', p === null ? '' : t || (falta > 0 ? `Te faltan $ ${falta.toLocaleString('es-AR')}` : ''))
    this.boton.hidden = p === null; if (p !== null) { this.boton.textContent = `${n ? 'Mejorar' : 'Comprar'} ${plata(p)}`; this.boton.disabled = !!t || falta > 0 }
  }

  // ---------- Desarrollador ----------
  dev() {
    const { j } = this, c = $('#dev-lista'); c.innerHTML = ''; $('#dev-dinero').textContent = plata(j.e.dinero)
    const boton = (t, f, et) => { const b = crear('button', 'sec', t); if (et) b.setAttribute('aria-label', et); b.onclick = () => { f(); j.sucio = true; j.guardar(); const i = [...c.querySelectorAll('button')].indexOf(b); this.dev(); c.querySelectorAll('button')[i]?.focus({ preventScroll: true }) }; return b }
    const fila = (nombre, dato, ...q) => { const d = crear('div', 'dev'), o = crear('div', 'ops'); d.append(crear('span', '', nombre), crear('i', '', dato)); o.append(...q); d.append(o); c.append(d) }, plus = (n) => () => { j.e.dinero = Math.max(0, j.e.dinero + n) }
    fila('Dinero', '', ...[-100, 100, 1000, 10000].map((n) => boton((n < 0 ? '− ' : '+ ') + Math.abs(n).toLocaleString('es-AR'), plus(n))), boton('Cero', () => { j.e.dinero = 0 }))
    fila('Mineral a tus pies', '10 kg', ...Object.entries(MINERALES).map(([t, m]) => boton(m.nombre[0].toUpperCase() + m.nombre.slice(1), () => j.soltarMineral(+t, 10))))
    fila('Todas las mejoras', '', boton('Al máximo', () => { for (const k of HECHOS) j.nivel(k, topeDe(k)) }), boton('Quitar todas', () => { for (const k of HECHOS) j.nivel(k, 0) }))
    for (const k of HECHOS) { const n = nivelDe(j.e, k), de = topeDe(k), a = boton('−', () => j.nivel(k, n - 1), `Bajar ${RED[k].nombre}`), b = boton('+', () => j.nivel(k, n + 1), `Subir ${RED[k].nombre}`), m = boton('Máx.', () => j.nivel(k, de), `${RED[k].nombre} al máximo`); a.disabled = n <= (RED[k].piso || 0); b.disabled = m.disabled = n >= de; fila(RED[k].nombre, `${n} de ${de} · ${da(k, n)}`, a, b, m) }
  }
}
