// Todo lo que no es 3D: portada, vestidor, pausa, opciones, banco y lo que se ve encima del juego.
import { PALAS, PICOS, MOCHILAS, PISONES, RASTRAS, CARROS } from './datos.js'
import { SECCIONES, alAzar } from './aspecto.js'
import { OPCIONES, CALIDADES, calidadDe } from './opciones.js'
const $ = (q) => document.querySelector(q), kg = (n) => (Math.round(n * 10) / 10).toLocaleString('es-AR') + ' kg', plata = (n) => '$ ' + Math.floor(n + 1e-6).toLocaleString('es-AR'), PANT = ['menu', 'vestidor', 'pausa', 'banco'], SOBRE = ['opciones', 'controles', 'borrar']
const crear = (t, clase, texto) => { const e = document.createElement(t); if (clase) e.className = clase; if (texto !== undefined) e.textContent = texto; return e }
export class Interfaz {
  constructor(j) {
    this.j = j; this.cache = {}; this.solapa = 0; this.grupo = 'Juego'; const al = (q, f) => { $(q).onclick = f }
    al('#seguir', () => j.jugar()); al('#nueva', () => (j.sigue ? this.sobre('borrar') : this.vestidor(true))); al('#no', () => this.sobre(null)); al('#si', () => j.nueva()); al('#ir-vestidor', () => this.vestidor(false))
    al('#listo', () => (this.entrando ? j.jugar() : this.pantalla('menu'))); al('#azar', () => { j.vestir(alAzar()); this.campos() }); al('#volver', () => j.jugar()); al('#al-menu', () => j.alMenu()); al('#cerrar', () => j.cerrarBanco()); al('#fabrica', () => { for (const o of OPCIONES) j.op[o.k] = o.def; j.aplicar(); this.ajustes() })
    for (const b of document.querySelectorAll('[data-ver]')) b.onclick = () => { this.ajustes(); this.sobre(b.dataset.ver) }; for (const b of document.querySelectorAll('[data-cerrar]')) b.onclick = () => this.sobre(null)
    document.addEventListener('keydown', () => { this.conTeclas = true }, true); document.addEventListener('pointerdown', () => { this.conTeclas = false }, true)
    document.addEventListener('click', (e) => { if (e.target.closest?.('button')) j.son.boton() }); this.armarVestidor()
  }
  txt(q, t) { if (this.cache[q] !== t) { this.cache[q] = t; $(q).textContent = t } }
  ver(q, s) { s = !!s; if (this.cache['v' + q] !== s) { this.cache['v' + q] = s; $(q).hidden = !s } }
  clase(q, c, s) { s = !!s; if (this.cache[q + c] !== s) { this.cache[q + c] = s; $(q).classList.toggle(c, s) } }

  // ---------- Pantallas ----------
  /** null: jugando */
  pantalla(n) { for (const p of PANT) this.ver('#' + p, p === n); this.sobre(null); this.actual = n; this.ver('#hud', !n || n === 'banco'); this.ver('#pista', n === 'vestidor'); this.j.vest.mirar(n === 'vestidor' ? SECCIONES[this.solapa].vista : 'menu'); if (n === 'menu') this.portada(); if (this.conTeclas && n && n !== 'banco') $('#' + n + ' button:not([hidden])')?.focus({ preventScroll: true }) }
  sobre(n) { const antes = this.encima; if (n && !antes) this.foco = document.activeElement; for (const p of SOBRE) this.ver('#' + p, p === n); this.encima = n; if (n) $('#' + n + (n === 'borrar' ? ' #no' : ' [data-cerrar]'))?.focus(); else if (antes) this.foco?.focus?.() }
  /** Escape: cierra lo de arriba. Devuelve si había algo para cerrar. */
  atras() { if (this.encima) return this.sobre(null), true; if (this.actual === 'vestidor') return this.pantalla('menu'), true; return false }
  portada() { const { sigue, e } = this.j; this.ver('#seguir', sigue); this.txt('#resumen', `${plata(e.dinero)} · ${PICOS[e.pico].nombre}`); $('#nueva').className = sigue ? 'sec' : '' }

  // ---------- Vestidor ----------
  armarVestidor() {
    const s = $('#solapas'); SECCIONES.forEach((q, i) => { const b = crear('button', '', q.nombre); b.setAttribute('role', 'tab'); b.onclick = () => { this.solapa = i; this.campos(); this.j.vest.mirar(q.vista) }; s.append(b) })
    let x = null; const c = document.querySelector('canvas'); c.addEventListener('pointerdown', (e) => { if (this.j.pantalla === 'menu') { x = e.clientX; c.setPointerCapture(e.pointerId) } }); c.addEventListener('pointermove', (e) => { if (x === null) return; this.j.vest.girar((e.clientX - x) * 0.009); x = e.clientX }); for (const n of ['pointerup', 'pointercancel']) c.addEventListener(n, () => { x = null })
  }
  vestidor(entrando) { this.entrando = entrando; this.txt('#listo', entrando ? 'Entrar a la mina' : 'Listo'); this.campos(); this.pantalla('vestidor') }
  campos() {
    [...$('#solapas').children].forEach((b, i) => b.setAttribute('aria-selected', i === this.solapa)); const c = $('#campos'), A = this.j.aspecto; c.innerHTML = ''; let ant = ''
    for (const q of SECCIONES[this.solapa].campos) {
      if (q.si && !q.si(A)) { ant = q.et; continue } const d = crear('div', 'campo'), nom = q.et === 'Color' && ant ? `Color (${ant.toLowerCase()})` : q.et; d.append(crear('span', '', nom)); const o = crear('div', 'ops'); if (q.et !== 'Color') ant = q.et
      ;(q.color || Object.keys(q.op)).forEach((v, i) => { const b = crear('button', q.color ? 'tono' : '', q.color ? undefined : q.op[v]); if (q.color) { b.style.background = v; b.setAttribute('aria-label', `${nom} ${i + 1}`) } b.setAttribute('aria-pressed', A[q.k] === v); b.onclick = () => { this.j.vestir({ ...this.j.aspecto, [q.k]: v }); this.campos(); [...$('#campos').querySelectorAll('button[aria-pressed=true]')].find((n) => n.closest('.campo')?.firstChild.textContent === nom)?.focus() }; o.append(b) }); d.append(o); c.append(d)
    }
  }

  // ---------- Opciones ----------
  ajustes() {
    const c = $('#ajustes'), op = this.j.op, G = $('#grupos'); c.innerHTML = G.innerHTML = ''
    for (const g of new Set(OPCIONES.map((o) => o.g))) { const b = crear('button', '', g); b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', g === this.grupo); b.onclick = () => { this.grupo = g; this.ajustes(); [...G.children].find((q) => q.textContent === g).focus() }; G.append(b) }
    const poner = (o, v) => { op[o.k] = v; if (o.k === 'calidad') Object.assign(op, CALIDADES[v]); if (o.k === 'completa') this.j.completa(v); op.calidad = calidadDe(op) || op.calidad; this.j.aplicar(); marcar() }, marcas = [], marcar = () => { for (const f of marcas) f() }
    for (const o of OPCIONES.filter((q) => q.g === this.grupo)) {
      const d = crear(o.op ? 'div' : 'label', 'ajuste'), et = crear('span', '', o.et); if (o.nota) et.append(crear('small', '', o.nota)); d.append(et); c.append(d)
      if (o.op) { const g = crear('div', 'ops'); g.setAttribute('role', 'group'); g.setAttribute('aria-label', o.et); for (const [v, t] of Object.entries(o.op).sort((a, b) => (a[0] === '0') - (b[0] === '0'))) { const b = crear('button', '', t); marcas.push(() => b.setAttribute('aria-pressed', (o.k === 'calidad' ? calidadDe(op) : op[o.k]) === v)); b.onclick = () => poner(o, v); g.append(b) } d.append(g); continue }
      const i = crear('input'); if (o.min === undefined) { i.type = 'checkbox'; marcas.push(() => { i.checked = op[o.k] }); i.onchange = () => poner(o, i.checked); d.append(i); continue }
      i.type = 'range'; Object.assign(i, { min: o.min, max: o.max, step: o.paso }); const s = crear('output'); marcas.push(() => { i.value = op[o.k]; s.textContent = o.ver(op[o.k]) }); i.oninput = () => poner(o, +i.value); d.append(i, s)
    }
    marcar()
  }

  // ---------- Encima del juego ----------
  hud() {
    const { e, carro, mochilaKg, manos, mochila, ant, mira } = this.j, cap = MOCHILAS[e.mochila].kg; this.txt('#dinero', plata(e.dinero)); this.clase('#mira', 'algo', mira)
    this.ver('#h-mochila', cap > 0); if (cap) { this.txt('#mochila', kg(mochilaKg) + ' / ' + cap); const p = Math.min(1, mochilaKg / cap).toFixed(3); if (this.cache.barra !== p) { this.cache.barra = p; $('#mochila-barra').style.transform = `scaleX(${p})` } }
    this.ver('#h-carro', carro); if (carro) this.txt('#carga', kg(carro.kg))
    for (const [i, t] of ['pala', 'pico', 'pison', 'rastra'].entries()) { this.ver('#t' + (i + 1), i < 2 || e[t] > 0); this.clase('#t' + (i + 1), 'activa', manos.tipo === t) }
    this.txt('#t1 span', PALAS[e.pala].nombre); this.txt('#t2 span', PICOS[e.pico].nombre); this.txt('#t3 span', PISONES[e.pison].nombre); this.txt('#t4 span', RASTRAS[e.rastra].nombre); this.txt('#h-ant span', ant.enMano ? 'Clavar la antorcha' : 'La antorcha está clavada'); this.clase('#h-ant', 'activa', ant.enMano); this.ver('#h-q', mochila.length > 0)
  }
  consejo(t) { this.txt('#consejo', t) }
  indicar(lineas) { const h = lineas.map(([t, q]) => `<div><kbd>${t}</kbd>${q}</div>`).join(''); if (this.cache.ind !== h) { this.cache.ind = h; $('#indicar').innerHTML = h } }
  aviso(t) { const a = $('#aviso'); a.textContent = t; a.classList.remove('sale'); void a.offsetWidth; a.classList.add('sale') }
  /** Total de la venta en curso; se va cuando deja de sumar */
  ganancia(total) { const a = $('#sumas'); a.textContent = '+ $ ' + Math.round(total); a.classList.remove('suma'); clearTimeout(this.tSuma); this.tSuma = setTimeout(() => a.classList.add('suma'), 900) }
  fps(t) { this.ver('#fps', t); if (t) this.txt('#fps', t) }

  // ---------- Banco ----------
  banco() {
    const j = this.j, { e, carro } = j; $('#b-dinero').textContent = plata(e.dinero); const c = $('#lista'); c.innerHTML = ''
    const fila = ({ titulo, sig, nota, boton, precio = 0, hacer, traba, nivel, de, seguro }) => {
      const d = crear('div', 'fila'), t = crear('div'), falta = Math.ceil(precio - e.dinero - 1e-6), b1 = crear('b', '', sig); t.append(b1); if (de) { const n = crear('span', 'niv'); for (let i = 0; i < de; i++) n.append(crear('s', i < nivel ? 'si' : '')); n.setAttribute('aria-label', `Nivel ${nivel} de ${de}`); b1.append(n) }
      t.append(crear('i', '', titulo), crear('p', '', traba || nota || '')); if (boton && falta > 0) t.append(crear('p', 'falta', `Te faltan $ ${falta}`)); d.append(t)
      if (boton) { const b = crear('button', '', boton); b.disabled = !!traba || falta > 0; b.onclick = () => { if (seguro && !b.dataset.ok) { b.dataset.ok = 1; b.textContent = seguro; b.classList.add('mal'); return } hacer() }; d.append(b) } c.append(d)
    }
    const mejora = (k, titulo, L) => { const n = e[k], s = L[n + 1], base = L[0].metal ? 1 : 0, de = L.length - 1 + base, tiene = n || base ? ` · tenés: ${L[n].nombre}` : ''; s ? fila({ titulo: titulo + tiene, sig: s.nombre, nota: s.nota, boton: '$ ' + s.precio, precio: s.precio, hacer: () => j.comprar(k), nivel: n + base, de }) : fila({ titulo, sig: L[n].nombre, nota: 'Es la mejor que hay', nivel: de, de }) }
    mejora('pala', 'Pala', PALAS); mejora('pico', 'Pico', PICOS); mejora('mochila', 'Mochila', MOCHILAS); mejora('rastra', 'Nivelar', RASTRAS); mejora('pison', 'Reconstruir', PISONES)
    if (carro) fila({ titulo: 'Tu carro', sig: carro.d.nombre, nota: 'Vendelo para poder comprar otro. Lo que lleva queda en el piso.', boton: 'Vender $ ' + carro.d.venta, seguro: '¿Vender?', hacer: () => j.venderCarro(), traba: j.carroEnGalpon() ? '' : 'Traelo al galpón para venderlo' })
    else CARROS.forEach((q, i) => fila({ titulo: 'Carro', sig: q.nombre, nota: q.nota, boton: '$ ' + q.precio, precio: q.precio, hacer: () => j.comprarCarro(i) }))
  }
}
