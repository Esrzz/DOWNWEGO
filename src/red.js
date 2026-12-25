// La red de mejoras (telaraña de nodos) y el menú de desarrollador.
import { RED, HILOS, MINERALES, CARROS, topeDe, nivelDe, precioDe, abierto } from './datos.js'
const W = 720, H = 620, CX = W / 2, CY = H / 2, RX = [0, 150, 290], RY = [0, 128, 248], VIA = 'http://www.w3.org/2000/svg'
const $ = (q) => document.querySelector(q), plata = (n) => '$ ' + Math.floor(n + 1e-6).toLocaleString('es-AR')
const crear = (t, clase, texto) => { const e = document.createElement(t); if (clase) e.className = clase; if (texto !== undefined) e.textContent = texto; return e }
const trazo = (t, a) => { const e = document.createElementNS(VIA, t); for (const k in a) e.setAttribute(k, a[k]); return e }
const polar = (g, r) => { const a = ((g - 90) * Math.PI) / 180; return [CX + Math.cos(a) * RX[r], CY + Math.sin(a) * RY[r]] }
/** Dibujos de los nodos, en 24×24 */
const DIBUJOS = {
  pala: 'M12 2v11M9.5 2h5M7.5 13h9v4c0 3-2.5 5-4.5 5s-4.5-2-4.5-5z', pico: 'M5 21 14.5 8M4 6.5C9 3 16 4 21 11.5 17 9 14 8 12.5 9.5 11 7 8 6 4 6.5z',
  mochila: 'M6 9c0-3 2.5-5 6-5s6 2 6 5v11H6zM9.5 4c0-3 5-3 5 0M9 14h6v6H9zM6 11H4v6h2M18 11h2v6h-2', luz: 'M12 2c3 3.5 4.5 5 4.5 7.5a4.5 4.5 0 0 1-9 0C7.5 7.5 11 6 12 2zM10 14h4l-1 8h-2z',
  carro: 'M3 7h18l-2.5 9h-13zM8 20.5a1.8 1.8 0 1 0 0-.1M16 20.5a1.8 1.8 0 1 0 0-.1M10 7l-.8 9M14 7l.8 9', rastra: 'M12 2v13M4 15h16v3H4zM6 18v3M10 18v3M14 18v3M18 18v3',
  hoja: 'M8 8h8v6c0 4-2.5 6-4 7-1.5-1-4-3-4-7zM12 8V4M5 11 2 13.5l3 2.5M19 11l3 2.5-3 2.5', brazo: 'M4 20c0-6 2-11 6-13l3-4 3 1-1 4c0 0 5 2 5 7s-5 6-9 5M10 12c2-1 4-1 5 1',
  muneca: 'M20 12a8 8 0 1 1-3-6.2M20.5 2.5V7H16M12 8v4.5l3 2', punta: 'M12 2 17 13 12 22 7 13zM7 13h10M3 5l2 2M21 5l-2 2', bolsillos: 'M4 5h16v9c0 4-4 7-8 7s-8-3-8-7zM4 9h16M12 12.5v5M9.5 15h5',
  botas: 'M8 3h6v10c3 1 6 1.5 6 5v2H8zM8 17h12M8 6.5h6', ejes: 'M12 12m-8.5 0a8.5 8.5 0 1 0 17 0 8.5 8.5 0 1 0-17 0M12 12m-2.5 0a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0M12 3.5v6M12 14.5v6M3.5 12h6M14.5 12h6', manos: 'M7 12V6.5a1.4 1.4 0 0 1 2.8 0V11V4.5a1.4 1.4 0 0 1 2.8 0V11V5.5a1.4 1.4 0 0 1 2.8 0V12V8a1.3 1.3 0 0 1 2.6 0v7c0 4-2.5 6.5-6 6.5S6.5 19 4.5 14.5c-.7-1.6 1-2.8 2.5-1', galpon: 'M3 21V10l9-6 9 6v11zM8 21v-7h8v7M3 10h18', pison: 'M12 2v12M8.5 2h7M6 14h12v7H6zM3 21h18'
}
/** Lo que da un nodo en el nivel n */
const da = (k, n) => { const q = RED[k]; if (q.ver) return n ? q.ver(n) : 'Sin mejorar'; if (k === 'carro') return n ? CARROS[n - 1].nombre : 'Sin carro'; return q.L[n - q.piso].nombre }
const notaDe = (k, n) => { const q = RED[k]; return q.nota || (k === 'carro' ? CARROS[n - 1] : q.L[n - q.piso]).nota || '' }

export class Red {
  constructor(j) {
    this.j = j; this.elegido = 'pala'; this.nodos = {}; const c = $('#red'), s = this.svg = trazo('svg', { viewBox: `0 0 ${W} ${H}`, 'aria-hidden': 'true' }); c.append(s)
    // Hilos de adorno que siguen hasta el borde, como los que sostienen una telaraña
    for (let i = 0; i < 12; i++) { const a = ((i * 30 + 15) * Math.PI) / 180; s.append(trazo('path', { class: 'fondo', d: `M${CX + Math.cos(a) * 46} ${CY + Math.sin(a) * 40}L${CX + Math.cos(a) * 420} ${CY + Math.sin(a) * 360}` })) }
    for (const r of [0.55, 1.5, 2.45]) { let d = ''; for (let i = 0; i <= 12; i++) { const p = [CX + Math.cos((i * 30 + 15) * Math.PI / 180) * 142 * r, CY + Math.sin((i * 30 + 15) * Math.PI / 180) * 122 * r]; if (!i) d = `M${p}`; else { const m = (i * 30 * Math.PI) / 180; d += `Q${CX + Math.cos(m) * 126 * r} ${CY + Math.sin(m) * 108 * r} ${p}` } } s.append(trazo('path', { class: 'fondo', d })) }
    this.hilos = [...Object.keys(RED).filter((k) => RED[k].anillo === 1).map((k) => [null, k]), ...HILOS].map(([a, b]) => {
      const p = a ? polar(RED[a].ang, RED[a].anillo) : [CX, CY], q = polar(RED[b].ang, RED[b].anillo), igual = a && RED[a].anillo === RED[b].anillo, h = igual ? 0.12 : 0, m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], e = trazo('path', { d: `M${p}Q${m[0] + (CX - m[0]) * h} ${m[1] + (CY - m[1]) * h} ${q}` }); s.append(e); return { a, b, e }
    })
    const cen = crear('div', 'centro'); cen.innerHTML = `<svg viewBox="0 0 24 24"><path d="M4 14c0-6 3-9 8-9s8 3 8 9M2.5 14h19v2.5h-19zM10 5h4v5h-4zM11 7.5h2"/></svg>`; c.append(cen)
    for (const [k, q] of Object.entries(RED)) {
      const [x, y] = polar(q.ang, q.anillo), b = crear('button', 'nodo'); b.style.left = (x / W) * 100 + '%'; b.style.top = (y / H) * 100 + '%'; const de = topeDe(k), g = trazo('svg', { viewBox: '-34 -34 68 68', 'aria-hidden': 'true' }), paso = 300 / de
      const arcos = Array.from({ length: de }, (_, i) => { const u = ((-240 + i * paso + (de > 1 ? 4 : 0)) * Math.PI) / 180, v = ((-240 + (i + 1) * paso - (de > 1 ? 4 : 0)) * Math.PI) / 180, R = 31, e = trazo('path', { class: 'arco', d: `M${Math.cos(u) * R} ${Math.sin(u) * R}A${R} ${R} 0 ${paso > 188 ? 1 : 0} 1 ${Math.cos(v) * R} ${Math.sin(v) * R}` }); g.append(e); return e })
      g.append(trazo('path', { class: 'dib', d: DIBUJOS[k], transform: 'translate(-15 -15) scale(1.25)' })); b.append(g, crear('span', '', q.nombre)); b.onclick = () => { this.elegido = k; this.pintar() }; b.ondblclick = () => this.comprar(); c.append(b); this.nodos[k] = { b, arcos }
    }
    this.boton = $('#nodo-comprar'); this.boton.onclick = () => this.comprar()
  }
  comprar() { const k = this.elegido; if (!this.j.comprar(k)) return; this.pintar(); const b = this.nodos[k].b; b.classList.remove('sube'); void b.offsetWidth; b.classList.add('sube') }
  pintar() {
    const { e } = this.j; $('#b-dinero').textContent = plata(e.dinero)
    for (const k in RED) { const { b, arcos } = this.nodos[k], n = nivelDe(e, k), p = precioDe(e, k), ab = abierto(e, k), puede = p !== null && ab && e.dinero + 1e-6 >= p; b.className = 'nodo' + (n ? ' tiene' : '') + (p === null ? ' todo' : '') + (ab ? '' : ' cerrado') + (puede ? ' puede' : ''); b.setAttribute('aria-pressed', k === this.elegido); b.setAttribute('aria-label', `${RED[k].nombre}, nivel ${n} de ${topeDe(k)}${ab ? '' : ', cerrado'}${puede ? ', alcanza para mejorarlo' : ''}`); arcos.forEach((a, i) => a.classList.toggle('si', i < n)) }
    for (const { a, b, e: h } of this.hilos) { const A = !a || nivelDe(e, a) > 0, B = nivelDe(e, b) > 0; h.setAttribute('class', A && B ? 'lleno' : A || B ? 'medio' : '') }
    this.detalle()
  }
  detalle() {
    const k = this.elegido, { j } = this, q = RED[k], n = nivelDe(j.e, k), de = topeDe(k), p = precioDe(j.e, k), t = j.traba(k), falta = p === null ? 0 : Math.ceil(p - j.e.dinero - 1e-6), pon = (id, v) => { const o = $(id); o.textContent = v; o.hidden = !v }
    pon('#nodo-nombre', q.nombre); pon('#nodo-nivel', `Nivel ${n} de ${de}`); pon('#nodo-hoy', da(k, n)); pon('#nodo-sig', p === null ? '' : da(k, n + 1)); $('#nodo-paso').hidden = p === null; pon('#nodo-nota', p === null ? 'No se puede mejorar más' : notaDe(k, n + 1)); pon('#nodo-traba', p === null ? '' : t || (falta > 0 ? `Te faltan $ ${falta.toLocaleString('es-AR')}` : ''))
    this.boton.hidden = p === null; if (p !== null) { this.boton.textContent = `${n ? 'Mejorar' : 'Comprar'} ${plata(p)}`; this.boton.disabled = !!t || falta > 0 }
  }

  // ---------- Desarrollador ----------
  dev() {
    const { j } = this, c = $('#dev-lista'); c.innerHTML = ''; $('#dev-dinero').textContent = plata(j.e.dinero)
    const boton = (t, f, et) => { const b = crear('button', 'sec', t); if (et) b.setAttribute('aria-label', et); b.onclick = () => { f(); j.sucio = true; j.guardar(); const i = [...c.querySelectorAll('button')].indexOf(b); this.dev(); c.querySelectorAll('button')[i]?.focus({ preventScroll: true }) }; return b }
    const fila = (nombre, dato, ...q) => { const d = crear('div', 'dev'), o = crear('div', 'ops'); d.append(crear('span', '', nombre), crear('i', '', dato)); o.append(...q); d.append(o); c.append(d) }, plus = (n) => () => { j.e.dinero = Math.max(0, j.e.dinero + n) }
    fila('Dinero', '', ...[-100, 100, 1000, 10000].map((n) => boton((n < 0 ? '− ' : '+ ') + Math.abs(n).toLocaleString('es-AR'), plus(n))), boton('Cero', () => { j.e.dinero = 0 }))
    fila('Mineral a tus pies', '10 kg', ...Object.entries(MINERALES).map(([t, m]) => boton(m.nombre[0].toUpperCase() + m.nombre.slice(1), () => j.soltarMineral(+t, 10))))
    fila('Todas las mejoras', '', boton('Al máximo', () => { for (const k in RED) j.nivel(k, topeDe(k)) }), boton('Quitar todas', () => { for (const k in RED) j.nivel(k, k === 'carro' ? 1 : 0) }))
    for (const k in RED) { const n = nivelDe(j.e, k), de = topeDe(k), a = boton('−', () => j.nivel(k, n - 1), `Bajar ${RED[k].nombre}`), b = boton('+', () => j.nivel(k, n + 1), `Subir ${RED[k].nombre}`), m = boton('Máx.', () => j.nivel(k, de), `${RED[k].nombre} al máximo`); a.disabled = n <= (RED[k].piso || 0); b.disabled = m.disabled = n >= de; fila(RED[k].nombre, `${n} de ${de} · ${da(k, n)}`, a, b, m) }
  }
}
