// Todo lo que no es 3D: portada, vestidor, pausa, opciones, banco y lo que se ve encima del juego.
import { PALAS, PICOS, PISONES, RASTRAS, capacidad } from './datos.js'
import { Red } from './red.js'
import { LOGROS, cuentas } from './logros.js'
import { imagen } from './iconos.js'
import { SECCIONES, alAzar } from './aspecto.js'
import { OPCIONES, CALIDADES, calidadDe, nombreTecla, cambiarTecla, sirve } from './opciones.js'
import { MINERALES, OBRA, MINA } from './datos.js'
import { ZONAS } from './zonas.js'
const $ = (q) => document.querySelector(q), kg = (n) => (Math.round(n * 10) / 10).toLocaleString('es-AR') + ' kg', plata = (n) => '$ ' + Math.floor(n + 1e-6).toLocaleString('es-AR'), PANT = ['menu', 'vestidor', 'pausa', 'banco', 'dev', 'mapa', 'oficina'], SOBRE = ['opciones', 'controles', 'borrar', 'copias']
const crear = (t, clase, texto) => { const e = document.createElement(t); if (clase) e.className = clase; if (texto !== undefined) e.textContent = texto; return e }
export class Interfaz {
  constructor(j) {
    this.j = j; this.cache = {}; this.solapa = 0; this.grupo = 'Juego'; const al = (q, f) => { $(q).onclick = f }
    al('#seguir', () => j.jugar()); al('#nueva', () => (j.sigue ? this.sobre('borrar') : this.vestidor(true))); al('#no', () => this.sobre(null)); al('#si', () => j.nueva()); al('#ir-vestidor', () => this.vestidor(false))
    al('#listo', () => (this.entrando ? j.jugar() : this.pantalla('menu'))); al('#azar', () => { j.vestir(alAzar()); this.campos() }); al('#volver', () => j.jugar()); al('#al-menu', () => j.alMenu()); al('#cerrar', () => j.cerrarBanco()); al('#mapa-cerrar', () => j.cerrarBanco()); al('#ir-galpon', () => { const no = j.volver(); if (no) return this.txt('#guardado', no); j.jugar() }); al('#traer', () => { j.traerCarro(); this.rescate(); this.txt('#guardado', 'El carro está en el galpón') }); al('#dev-cerrar', () => j.cerrarBanco()); al('#ofi-cerrar', () => j.cerrarBanco()); al('#ir-copias', () => { this.copias($('#copias-lista'), false); this.sobre('copias') }); this.red = new Red(j); for (const e of document.querySelectorAll('.solo-dev')) e.hidden = !j.dev; al('#fabrica', () => { for (const o of OPCIONES) j.op[o.k] = o.def; j.aplicar(); this.ajustes() })
    for (const b of document.querySelectorAll('[data-ver]')) b.onclick = () => { this.ajustes(); this.sobre(b.dataset.ver) }; for (const b of document.querySelectorAll('[data-cerrar]')) b.onclick = () => this.sobre(null)
    document.addEventListener('keydown', () => { this.conTeclas = true }, true); document.addEventListener('pointerdown', () => { this.conTeclas = false }, true)
    document.addEventListener('click', (e) => { if (e.target.closest?.('button')) j.son.boton() }); this.armarVestidor(); this.cola = []; $('#aviso').addEventListener('animationend', () => { this.dice = null; this.seguir() }); this.armarTeclas()
  }
  txt(q, t) { if (this.cache[q] !== t) { this.cache[q] = t; $(q).textContent = t } }
  ver(q, s) { s = !!s; if (this.cache['v' + q] !== s) { this.cache['v' + q] = s; $(q).hidden = !s } }
  clase(q, c, s) { s = !!s; if (this.cache[q + c] !== s) { this.cache[q + c] = s; $(q).classList.toggle(c, s) } }

  // ---------- Pantallas ----------
  /** null: jugando */
  pantalla(n) { for (const p of PANT) this.ver('#' + p, p === n); this.sobre(null); this.actual = n; this.ver('#hud', !n || n === 'dev' || n === 'mapa'); this.ver('#pista', n === 'vestidor'); this.j.vest.mirar(n === 'vestidor' ? SECCIONES[this.solapa].vista : 'menu'); if (n === 'menu') this.portada(); if (n === 'pausa') this.rescate(); if (n === 'mapa') this.j.mapa.abrir(); this.ver('#brujula', this.j.op.brujula); if (this.conTeclas && n && n !== 'banco' && n !== 'dev') $('#' + n + ' button:not([hidden])')?.focus({ preventScroll: true }) }
  sobre(n) { const antes = this.encima; this.soltarTecla?.(); if (n && !antes) this.foco = document.activeElement; for (const p of SOBRE) this.ver('#' + p, p === n); this.encima = n; if (n) $('#' + n + (n === 'borrar' ? ' #no' : ' [data-cerrar]'))?.focus(); else if (antes) this.foco?.focus?.() }
  /** Escape: cierra lo de arriba. Devuelve si había algo para cerrar. */
  atras() { if (this.encima) return this.sobre(null), true; if (this.actual === 'vestidor') return this.pantalla('menu'), true; return false }
  /** Botones de la pausa para salir de un apuro: solo cuando sirven */
  rescate() { const j = this.j; this.ver('#ir-galpon', j.puedeVolver); this.ver('#traer', j.puedeTraer) }
  /** Las tres copias guardadas. guarda: si desde acá también se puede guardar. */
  async copias(c, guarda) {
    const L = await this.j.guardado.copias().catch(() => []); c.innerHTML = ''; if (!L.length) c.append(crear('p', '', 'Este navegador no permite guardar copias.'))
    L.forEach((q, i) => {
      const d = crear('div', 'copia'), t = crear('div'), o = crear('div', 'ops'); t.append(crear('b', '', `Copia ${i + 1}`), crear('small', '', q ? `${new Date(q.fecha).toLocaleString('es-AR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })} · ${q.resumen}` : 'Vacía'))
      const boton = (et, seguro, f) => { const b = crear('button', '', et); b.onclick = async () => { if (seguro && b.textContent === et) { b.textContent = seguro; b.classList.add('mal'); setTimeout(() => { if (b.isConnected) { b.textContent = et; b.classList.remove('mal') } }, 3500); return } b.disabled = true; await f() }; o.append(b) }
      if (guarda) boton('Guardar', q && '¿Pisarla?', async () => { const si = await this.j.copiar(i + 1); await this.copias(c, guarda); this.txt('#ofi-dice', si ? `Partida guardada en la copia ${i + 1}` : 'No se pudo guardar la copia') }); if (q) boton('Cargar', this.j.sigue && '¿Dejar la actual?', () => this.j.traerCopia(i + 1)); d.append(t, o); c.append(d)
    })
  }
  oficina() {
    const { cu, e } = this.j; this.txt('#ofi-dice', 'La partida se guarda sola. Una copia sirve para volver a este momento.'); this.copias($('#ofi-copias'), true); const c = $('#ofi-cuentas'), l = $('#ofi-logros'); c.innerHTML = l.innerHTML = ''
    for (const [a, b] of cuentas(cu)) c.append(crear('dt', '', a), crear('dd', '', b)); $('#ofi-n').textContent = `${LOGROS.filter((q) => cu.logros[q.k]).length} de ${LOGROS.length}`
    for (const q of LOGROS) { const si = cu.logros[q.k], d = crear('li', si ? 'si' : ''), i = crear('img'), t = crear('div'), v = q.va(cu, e); i.src = imagen(q.ic); i.alt = ''; t.append(crear('b', '', q.nombre), crear('small', '', q.nota)); if (!si && q.meta > 1) { const b = crear('div', 'barra'), k = crear('i'); k.style.transform = `scaleX(${v / q.meta})`; b.append(k); t.append(b, crear('small', 'va', `${Math.floor(v).toLocaleString('es-AR')} / ${q.meta.toLocaleString('es-AR')}`)) } d.append(i, t); l.append(d) }
  }
  portada() { this.j.guardado.copias().then((L) => this.ver('#ir-copias', L.some(Boolean))).catch(() => {}); const { sigue, e } = this.j; this.ver('#seguir', sigue); this.txt('#resumen', `${plata(e.dinero)} · ${(e.pico ? PICOS[e.pico] : PALAS[e.pala]).nombre}`); $('#nueva').className = sigue ? 'sec' : '' }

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

  // ---------- Teclas ----------
  armarTeclas() {
    const op = this.j.op, L = [...document.querySelectorAll('#controles [data-tecla]')]; let espera = null
    const soltar = () => { espera?.classList.remove('espera'); espera = null; this.rotular() }
    for (const b of L) b.onclick = () => { const era = espera; soltar(); if (era === b) return; espera = b; b.classList.add('espera'); b.textContent = '…'; this.txt('#tecla-ayuda', 'Apretá la tecla nueva. Esc cancela.') }
    addEventListener('keydown', (e) => { if (!espera) return; e.preventDefault(); e.stopImmediatePropagation(); if (e.code === 'Escape') return soltar(); if (!sirve(e.code)) return this.txt('#tecla-ayuda', 'Esa tecla no se puede usar. Probá con otra.'); cambiarTecla(op, espera.dataset.tecla, e.code); this.j.aplicar(); soltar() }, true)
    addEventListener('keyup', (e) => { if (e.code === 'Space' && e.target.dataset?.tecla) e.preventDefault() }, true) // que Espacio no vuelva a apretar el botón
    $('#teclas-fabrica').onclick = () => { op.teclas = {}; this.j.aplicar(); soltar() }; this.soltarTecla = soltar; this.rotular()
  }
  /** Escribe el nombre de cada tecla donde aparece */
  rotular() { const op = this.j.op; for (const e of document.querySelectorAll('[data-tecla],[data-t]')) e.textContent = nombreTecla(op, e.dataset.tecla || e.dataset.t); this.txt('#tecla-ayuda', 'Tocá una tecla de la lista para cambiarla.'); this.ver('#teclas-fabrica', Object.keys(op.teclas).length); this.cache.ind = null }

  // ---------- Encima del juego ----------
  hud() {
    const { e, carro, mochilaKg, manos, mochila, ant, mira, jug, reloj } = this.j, cap = capacidad(e); if (!(reloj - this.tVale < 0.25)) { this.tVale = reloj; let a = 0, b = 0; for (const q of mochila) a += q.kg * MINERALES[q.t].precio; if (carro) for (const q of carro.carga) b += q.kg * MINERALES[q.tipo].precio; this.vale = { mochila: a, carro: b } } this.txt('#dinero', plata(e.dinero)); this.clase('#mira', 'algo', mira)
    this.ver('#h-mochila', cap > 0); if (cap) { this.txt('#mochila', kg(mochilaKg) + ' / ' + cap + (this.vale.mochila ? ' · ' + plata(this.vale.mochila) : '')); const p = Math.min(1, mochilaKg / cap).toFixed(3); if (this.cache.barra !== p) { this.cache.barra = p; $('#mochila-barra').style.transform = `scaleX(${p})` } }
    this.ver('#h-carro', carro); if (carro) { const d = carro.pose.p.distanceTo(jug.pose.p); this.txt('#carga', `${carro.carga.size} / ${carro.cupo} · ` + kg(carro.kg) + (this.vale.carro ? ' · ' + plata(this.vale.carro) : '') + (d > 6 ? ` · a ${Math.round(d)} m` : '')) }
    const y = -jug.pies.y; this.ver('#h-hondo', y > 1.5); if (y > 1.5) this.txt('#hondo', Math.round(y) + ' m · ' + ZONAS[this.j.zona].nombre)
    const ai = this.j.aire; this.ver('#aire', ai < 0.995); if (ai < 0.995) { const v = ai.toFixed(2); if (this.cache.aire !== v) { this.cache.aire = v; $('#aire i').style.transform = `scaleX(${v})` } this.clase('#aire', 'sin', this.j.agotado) }
    for (const [i, t] of ['pala', 'pico', 'pison', 'rastra'].entries()) { this.ver('#t' + (i + 1), !i || e[t] > 0); const si = manos.tipo === t; this.clase('#t' + (i + 1), 'activa', si); this.txt(`#t${i + 1} small`, (si && this.j.modo?.[0]) || '') }
    this.txt('#t1 span', PALAS[e.pala].nombre); this.txt('#t2 span', PICOS[e.pico].nombre); this.txt('#t3 span', PISONES[e.pison].nombre); this.txt('#t4 span', RASTRAS[e.rastra].nombre); this.txt('#h-ant span', ant.enMano ? 'Clavar la antorcha' : `Antorcha clavada a ${Math.max(1, Math.round(ant.pos.distanceTo(jug.pose.p)))} m`); this.clase('#h-ant', 'activa', ant.enMano); this.ver('#h-q', mochila.length > 0); const nA = e.antorchas - this.j.pared.lista.length; this.ver('#h-par', e.antorchas > 0); this.txt('#h-par span', nA > 0 ? `Antorcha de pared (${nA})` : 'Antorchas de pared: todas clavadas')
  }
  consejo(t) { this.txt('#consejo', t) }
  indicar(lineas) { const h = lineas.map(([t, q]) => `<div><kbd>${/^[ERQFBG]$/.test(t) ? nombreTecla(this.j.op, 'Key' + t) : t}</kbd>${q}</div>`).join(''); if (this.cache.ind !== h) { this.cache.ind = h; $('#indicar').innerHTML = h } }
/** Mensaje en pantalla. Se muestran de a uno; ya: responde a algo que se acaba de hacer y pasa adelante. */
  aviso(t, ya = false) {
    if (this.dice?.t === t && !ya) return; if (!ya) { if (this.dice) { if (this.cola.length < 4 && !this.cola.includes(t)) this.cola.push(t); return } } else if (this.dice && !this.dice.ya && performance.now() - this.dice.en < 1800) this.cola.unshift(this.dice.t)
    this.dice = { t, ya, en: performance.now() }; const a = $('#aviso'); a.textContent = t; a.style.animationDuration = Math.max(ya ? 2 : 2.8, 0.9 + t.length * 0.055) + 's'; a.classList.remove('sale'); void a.offsetWidth; a.classList.add('sale')
  }
  seguir() { if (this.cola.length) this.aviso(this.cola.shift()) }
  /** Cuánto falta para partir la veta (0 a 1) */
  avance(k) { const a = $('#avance'); a.style.setProperty('--k', k >= 0.999 ? 1 : k); a.classList.remove('va'); void a.offsetWidth; a.classList.add('va') }
  guardo(si) { if (!si) return this.j.guardado.db && this.aviso('No se pudo guardar la partida. Se vuelve a intentar en unos segundos.'); const a = $('#guardo'); a.classList.remove('sale'); void a.offsetWidth; a.classList.add('sale') }
  /** Total de la venta en curso; se va cuando deja de sumar */
  ganancia(total) { const a = $('#sumas'); a.textContent = '+ $ ' + Math.round(total); a.classList.remove('suma'); clearTimeout(this.tSuma); this.tSuma = setTimeout(() => a.classList.add('suma'), 900) }
  /** Barra de lo que se puede armar */
  obra(d) { this.ver('#obra', d); this.ver('#herr', !d); if (d) { const h = d.L.map(([t, p], i) => `<span class="${t === d.parte ? 'activa' : ''}"><kbd>${i + 1}</kbd>${(OBRA[t] || MINA[t]).nombre}<i>${p ? '$ ' + p : 'gratis'}</i></span>`).join(''); if (this.cache.obra !== h) { this.cache.obra = h; $('#obra div').innerHTML = h } } this.ver('#h-b', this.j.enMina ? this.j.abiertasEn('mina').length : this.j.enCasa && (this.j.e.montacargas || this.j.e.cinta || this.j.e.almacen || this.j.e.venta || this.j.e.regalo)) }
  fps(t) { this.ver('#fps', t); if (t) this.txt('#fps', t) }

  banco() { requestAnimationFrame(() => this.red.abrir()) }
  mapa() {}
  /** Entró plata con el banco abierto */
  cobro() { if (this.actual === 'banco') this.red.pintar(); else this.txt('#dev-dinero', plata(this.j.e.dinero)) }
  dev() { this.red.dev() }
}
