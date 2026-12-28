// Todo lo que no es 3D: portada, vestidor, pausa, opciones, banco y lo que se ve encima del juego.
import { PALAS, PICOS, HERRAMIENTAS, capacidad } from './datos.js'
import { Ventana, dibujoDe, esPieza, rotulo } from './inventario.js'
import { Red } from './red.js'
import { abrirSala, abrirAmigos } from './juntos/puerta.js'
import { Guardado } from './guardado.js'
import { enViejaMina, mudar } from './mudanza.js'
import { LOGROS, cuentas } from './logros.js'
import { imagen, dibujo, dibujoMineral } from './iconos.js'
import { PERSONAJES } from './aspecto.js'
import { cargarPersonaje } from './minero.js'
import { fichaPropia } from './vestidor-propio.js'
import { OPCIONES, CALIDADES, calidadDe, nombreTecla, cambiarTecla, sirve, CONTROLES, FIJOS, TECLAS } from './opciones.js'
import { GRUPOS, POZOS, MINERALES, OBRA, MINA, TIERRA, RECETAS, RED, trato, precioDe, esPaquete, guarda, PAQUETE } from './datos.js'
import { pintarPedidos, enCurso } from './pedidos.js'
import { ZONAS } from './zonas.js'
import { ANDA, nombreDe, lugarDe, frenado } from './estado.js'
import { FORMAS, LADO, ramalDe, salidasDe } from './ramales.js'
import { claveDe } from './brazos.js'
/** En una sala hay textos que vienen de otra compu: nunca van como HTML */
const limpio = (t) => String(t).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`)
import { pintarManual } from './manual.js'
/** Una cinta vista desde arriba, con sus salidas. b: su ramal, para marcar la principal */
const dibujoForma = (i, b) => { const S = i ? salidasDe(b || ramalDe(i)) : [0], P = { 0: ['M20 20V7', 'M14.5 11.5 20 5l5.5 6.5'], 1: ['M20 20H33', 'M28.5 14.5 35 20l-6.5 5.5'], 3: ['M20 20H7', 'M11.5 14.5 5 20l6.5 5.5'] }; return `<svg viewBox="0 0 40 40" width="40" height="40" aria-hidden="true"><path d="M20 36V20" class="ent"/>${S.map((l, n) => `<g class="${b && (!n || b[2]) ? 'pri' : ''}">${P[l].map((d) => `<path d="${d}"/>`).join('')}</g>`).join('')}</svg>` }
const $ = (q) => document.querySelector(q), kg = (n) => (Math.round(n * 10) / 10).toLocaleString('es-AR') + ' kg', plata = (n) => '$ ' + Math.floor(n + 1e-6).toLocaleString('es-AR'), PANT = ['menu', 'vestidor', 'pausa', 'banco', 'dev', 'mapa', 'oficina', 'inventario', 'filtro', 'deposito', 'brazo', 'manual'], SOBRE = ['opciones', 'borrar', 'copias', 'sala', 'partidas', 'mudar', 'amigos']
/** El dibujo de cada pieza que se llama distinto que su ícono */
const ICONO = { riel: 'rieles', vagoneta: 'recolector', foco: 'luzmina', gruamina: 'grua', ventanilla: 'venta', almacenmina: 'almacen', contgalpon: 'contenedor' }
const crear = (t, clase, texto) => { const e = document.createElement(t); if (clase) e.className = clase; if (texto !== undefined) e.textContent = texto; return e }
/** Cómo se muestra un cartel: ver `indicar` */
export const CHICA = 1, DATO = 2, ELIGE = 3
export class Interfaz {
  constructor(j) {
    this.j = j; this.cache = {}; this.grupo = 'Juego'; const al = (q, f) => { $(q).onclick = f }
    al('#jugar', () => this.aJugar()); al('#no', () => this.partidas()); al('#si', async () => { const g = new Guardado(this.borra); await g.abrir(); await g.borrar(); g.db?.close(); this.partidas() }); al('#copias-volver', () => this.partidas()); al('#mudar-no', () => this.partidas()); al('#mudar-si', () => this.mudar()); al('#ir-vestidor', () => this.vestidor(false))
    al('#bra-cerrar', () => j.cerrarBanco()); al('#listo', () => (this.entrando ? j.entrar(this.entrando) : this.salirVest())); al('#cerca', () => this.acercar(!this.deCerca)); al('#volver', () => j.jugar()); al('#al-menu', () => this.salir()); al('#cerrar', () => j.cerrarBanco()); al('#man-cerrar', () => j.cerrarBanco()); al('#mapa-cerrar', () => j.cerrarBanco()); al('#ir-galpon', () => { const no = j.volver(); if (no) return this.txt('#guardado', no); j.jugar() }); al('#traer', () => { j.traerCarro(); this.rescate(); this.txt('#guardado', 'El carro está en el galpón') }); al('#dev-cerrar', () => j.cerrarBanco()); al('#ofi-cerrar', () => j.cerrarBanco()); al('#fil-cerrar', () => j.cerrarBanco()); for (const b of $('#ing-cuando').children) b.onclick = () => { this.ingTodo = b.dataset.c === 'todo'; this.ingresos() }; al('#dep-cerrar', () => j.cerrarBanco()); $('#dep-nombre').addEventListener('input', () => j.nombrar(j.filtra, $('#dep-nombre').value)); $('#dep-nombre').addEventListener('keydown', (e) => { if (e.code === 'Enter') { e.preventDefault(); e.stopPropagation(); j.cerrarBanco() } }); for (const b of document.querySelectorAll('[data-hoja]')) b.onclick = () => this.hojaDe(b.dataset.hoja); for (const b of $('#ofi-solapas').children) b.onclick = () => this.solapaOfi(b.dataset.s); al('[data-mejoras]', () => { this.hoja = 'banco'; j.abrirBanco('manual') }); al('[data-minerales]', () => { this.hoja = null; j.abrirBanco('manual') }); this.red = new Red(j); this.inv = new Ventana(j); this.desarrollo(); al('#fabrica', () => { if (!this.seguro) { this.seguro = setTimeout(() => this.dudar(), 3500); this.txt('#fabrica', '¿Volver a lo de fábrica?'); return this.clase('#fabrica', 'mal', true) } if (this.grupo === 'Controles') j.op.teclas = {}; for (const o of OPCIONES) if (o.g === this.grupo) this.j.op[o.k] = o.def; if (this.grupo === 'Video') j.completa(j.op.completa); j.aplicar(); this.rotular(); this.ajustes() })
    for (const b of document.querySelectorAll('[data-sala]')) b.onclick = () => abrirSala(j); for (const b of document.querySelectorAll('[data-amigos]')) b.onclick = () => abrirAmigos(j); for (const b of document.querySelectorAll('[data-ver]')) b.onclick = () => { if (b.dataset.ver === 'controles') this.grupo = 'Controles'; else if (this.grupo === 'Controles') this.grupo = 'Juego'; this.ajustes(); this.sobre('opciones') }; for (const b of document.querySelectorAll('[data-cerrar]')) b.onclick = () => this.sobre(null)
    document.addEventListener('keydown', () => { this.conTeclas = true }, true); document.addEventListener('pointerdown', () => { this.conTeclas = false }, true)
    document.addEventListener('click', (e) => { if (e.target.closest?.('button')) j.son.boton() }); this.armarVestidor(); this.cola = []; $('#aviso').addEventListener('animationend', () => { this.dice = null; this.seguir() }); this.armarTeclas()
  }
  desarrollo() { for (const e of document.querySelectorAll('.solo-dev')) e.hidden = !this.j.dev }
  txt(q, t) { if (this.cache[q] !== t) { this.cache[q] = t; $(q).textContent = t } }
  ver(q, s) { s = !!s; if (this.cache['v' + q] !== s) { this.cache['v' + q] = s; $(q).hidden = !s } }
  clase(q, c, s) { s = !!s; if (this.cache[q + c] !== s) { this.cache[q + c] = s; $(q).classList.toggle(c, s) } }

  // ---------- Pantallas ----------
  /** null: jugando */
  pantalla(n) { for (const p of PANT) this.ver('#' + p, p === n); this.sobre(null); this.actual = n; this.ver('#hud', !n || n === 'dev' || n === 'mapa'); this.ver('#pista', n === 'vestidor'); this.j.vest.mirar(n === 'vestidor' ? 'cuerpo' : 'menu'); if (n === 'pausa') { this.rescate(); this.verViejos() } if (n === 'mapa') this.j.mapa.abrir(); this.ver('#brujula', this.j.op.brujula); if (this.conTeclas && n && n !== 'banco' && n !== 'dev') (n === 'deposito' ? $('#dep-nombre') : $('#' + n + ' button:not([hidden])'))?.focus({ preventScroll: true }) }
  sobre(n) { const antes = this.encima; this.soltarTecla?.(); if (n && !antes) this.foco = document.activeElement; for (const p of SOBRE) this.ver('#' + p, p === n); this.encima = n; if (n) $('#' + n + (n === 'borrar' ? ' #no' : n === 'partidas' ? ' .elige' : n === 'copias' ? ' #copias-volver' : n === 'mudar' ? ' #mudar-no' : ' [data-cerrar]'))?.focus(); else if (antes) this.foco?.focus?.() }
  /** Escape: cierra lo de arriba. Devuelve si había algo para cerrar. */
  atras() { if (this.encima) return this.sobre(null), true; if (this.actual === 'vestidor') return this.salirVest(), true; return false }
  /** Botones de la pausa para salir de un apuro: solo cuando sirven */
  rescate() { const j = this.j, S = j.juntos; this.seguro = !S || S.jugadores.length < 2; this.igual = false; this.txt('#al-menu', S ? (S.invitado ? 'Salir de la sala' : 'Cerrar la sala y salir') : 'Menú principal'); this.ver('#ir-galpon', j.puedeVolver); this.ver('#traer', j.puedeTraer) }
  /** Botón de la pausa para irse. Pide confirmar si hay otros en la sala o si no se pudo guardar. */
  async salir() { if (!this.seguro) { this.seguro = true; return this.txt('#al-menu', this.j.juntos?.invitado ? '¿Salir de la sala?' : '¿Cerrarla para todos?') } const no = await this.j.alMenu(this.igual); if (no) { this.igual = true; this.txt('#guardado', no + ': si salís, se pierde lo último'); this.txt('#al-menu', 'Salir igual') } }
  /** El cartel que tapa todo mientras se carga. boton: para dejar de esperar. */
  cargando(t, boton, f) { this.ver('#cargando', true); this.txt('#carga-ini', t); this.ver('#carga-no', !!boton); if (boton) { this.txt('#carga-no', boton); if (f || !$('#carga-no').onclick) $('#carga-no').onclick = f || (() => location.reload()) } }
  /** Quiénes faltan cargar. L: [nombre, cómo va, si ya está]. ya: para arrancar sin ellos. */
  espera(L, ya) { const c = $('#carga-gente'); this.ver('#carga-gente', !!L); this.ver('#carga-ya', !!L && !!ya); if (!L) return; c.textContent = ''; for (const [n, d, si] of L) { const e = crear('li', si ? 'si' : ''); e.append(crear('span', '', n), crear('small', '', d)); c.append(e) } $('#carga-ya').onclick = ya || null }
  /** Jugar: en la sala de otro espera a que arranque; en la propia, a que estén todos listos */
  aJugar() { const S = this.j.sala; if (S && (S.invitado || S.faltan.length)) return abrirSala(this.j, '', S.invitado ? '' : `Falta que ponga Listo: ${S.faltan.join(', ')}`); this.partidas() }
  /** Las partidas guardadas, para elegir cuál jugar */
  async partidas() {
    const L = await Guardado.todas().catch(() => []), c = $('#partidas-lista'), juega = (n, hay) => (hay || this.j.sala ? (this.sobre(null), this.j.entrar(n)) : this.vestidor(n)); c.textContent = ''; if (!L.length) { c.append(crear('p', '', 'Este navegador no permite guardar: la partida se pierde al cerrar.')); L.push({ n: 1, estado: null, copias: 0 }) }
    const ult = L.filter((q) => q.estado).sort((a, b) => (b.estado.fecha || 0) - (a.estado.fecha || 0))[0]?.n
    for (const { n, estado: s, copias } of L) {
      const d = crear('div', 'partida'), b = crear('button', n === (ult || 1) ? 'elige' : 'sec'), e = s?.e; b.append(crear('b', '', s ? `Partida ${n}` : `Partida nueva`), crear('small', '', s ? [s.copiaDe && `Copia de la de ${s.copiaDe.de}`, plata(e.dinero || 0), (e.pico ? PICOS[e.pico] : PALAS[e.pala || 0])?.nombre, `${1 + (e.pozo || 0)} ${e.pozo ? 'pisos' : 'piso'}`, s.fecha && new Date(s.fecha).toLocaleString('es-AR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })].filter(Boolean).join(' · ') : `Lugar ${n}, vacío`)); b.onclick = () => juega(n, !!s); d.append(b)
      if (copias) { const q = crear('button', 'sec chico', 'Copias'); q.onclick = async () => { const g = new Guardado(n); await g.abrir(); this.copias($('#copias-lista'), false, g, () => { g.db?.close(); this.sobre(null); this.j.entrar(n) }, !!s); this.sobre('copias') }; d.append(q) }
      if (s && enViejaMina(s)) { const q = crear('button', 'sec chico', 'Mina nueva'); q.setAttribute('aria-label', `Pasar la partida ${n} a la mina nueva`); q.onclick = () => { this.muda = n; this.txt('#mudar-cual', `¿Pasar la partida ${n} a la mina nueva?`); this.txt('#mudar-copia', copias < 3 ? 'Antes se guarda una copia, por si querés volver atrás.' : 'Las tres copias de esta partida están ocupadas: no se guarda otra y no se puede deshacer.'); this.ver('#mudar-si', true); this.sobre('mudar') }; d.append(q) }
      if (s) { const q = crear('button', 'sec chico', 'Borrar'); q.setAttribute('aria-label', `Borrar la partida ${n}`); q.onclick = () => { this.borra = n; this.txt('#borrar-cual', `¿Borrar la partida ${n}?`); this.sobre('borrar') }; d.append(q) } c.append(d)
    }
    this.sobre('partidas')
  }
  /** Pasa la partida elegida a la mina de ahora. Si hay lugar, antes guarda una copia. */
  async mudar() {
    const g = new Guardado(this.muda); this.ver('#mudar-si', false); await g.abrir()
    try { const p = await g.leer(), i = (await g.copias()).indexOf(null); if (i >= 0 && !(await g.copiar(i + 1, `${plata(p.estado.e.dinero || 0)} · mina anterior`))) throw new Error('sin copia'); await g.guardar(mudar(p.estado), [], true); this.partidas() } catch (x) { console.warn(x); this.txt('#mudar-copia', 'No se pudo pasar la partida: quedó como estaba.') } finally { g.db?.close() }
  }
  /** Las tres copias de una partida. guarda: si desde acá también se puede guardar. abre: qué hacer al traer una, si no es la que se está jugando; pisa: si hay algo que perder. */
  async copias(c, guarda, g = this.j.guardado, abre, pisa = true) {
    const L = await g.copias().catch(() => []); c.innerHTML = ''; if (!L.length) c.append(crear('p', '', 'Este navegador no permite guardar copias.'))
    L.forEach((q, i) => {
      const d = crear('div', 'copia'), t = crear('div'), o = crear('div', 'ops'); t.append(crear('b', '', `Copia ${i + 1}`), crear('small', '', q ? `${new Date(q.fecha).toLocaleString('es-AR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })} · ${q.resumen}` : 'Vacía'))
      const boton = (et, seguro, f) => { const b = crear('button', '', et); b.onclick = async () => { if (seguro && b.textContent === et) { b.textContent = seguro; b.classList.add('mal'); setTimeout(() => { if (b.isConnected) { b.textContent = et; b.classList.remove('mal') } }, 3500); return } b.disabled = true; await f() }; o.append(b) }
      if (guarda) boton('Guardar', q && '¿Pisarla?', async () => { const si = await this.j.copiar(i + 1); await this.copias(c, guarda); this.txt('#ofi-dice', si ? `Partida guardada en la copia ${i + 1}` : 'No se pudo guardar la copia') }); if (q) boton('Cargar', pisa && '¿Dejar la actual?', async () => (abre ? (await g.traer(i + 1)) && abre() : this.j.traerCopia(i + 1))); d.append(t, o); c.append(d)
    })
  }
  /** Tablero, logros o copias */
  solapaOfi(s) { this.ofi = s; for (const b of $('#ofi-solapas').children) b.setAttribute('aria-selected', b.dataset.s === s); for (const n of ['tablero', 'ingresos', 'logros', 'copias']) this.ver('#ofi-' + n + '-p', n === s); if (s === 'tablero') this.tablero(); if (s === 'ingresos') this.ingresos() }
  /** Lo que entra por minuto, cuánto está andando, y qué está frenado y dónde */
  tablero() {
    const { caja, estados, obra, elev, reloj } = this.j, { barras, ultimo, medio } = caja.cuentas(reloj), L = estados.todas(), mal = L.filter(([o, e]) => frenado(o, e, obra)), maq = L.filter(([o]) => !['cinta', 'cintamina'].includes(o.tipo) && !guarda(o.tipo)), max = Math.max(1, ...barras); this.txt('#tab-min', plata(ultimo)); this.txt('#tab-med', plata(medio)); this.txt('#tab-and', `${maq.filter(([, e]) => e[0] === ANDA).length} de ${maq.length}`)
    const h = barras.map((v, i) => `<i style="height:${Math.max(3, v / max * 100)}%" title="${i === 9 ? 'Este minuto' : `Hace ${9 - i} min`}: ${plata(v)}"></i>`).join(''); if (this.cache.barras !== h) { this.cache.barras = h; $('#tab-barras').innerHTML = h }
    const cu = this.j.cuellos.L.map(([o, por]) => { const m = this.j.cuellos.mejora(o, por); return `<li><b>${limpio(nombreDe(o))}</b> ${limpio(por)}${m ? `. Se acelera con ${limpio(m)}` : ''}<small>${limpio(lugarDe(o, obra, elev))}</small></li>` }).join('') || '<li class="bien">Ninguna línea está esperando</li>'; if (this.cache.cue !== cu) { this.cache.cue = cu; $('#tab-cue').innerHTML = cu }
    const G = new Map(); for (const [o, e] of mal) { const k = `${nombreDe(o)}|${e[1]}|${lugarDe(o, obra, elev)}`; G.set(k, (G.get(k) || 0) + 1) } const t = [...G].map(([k, n]) => { const [a, b, c] = k.split('|'); return `<li><b>${limpio(a)}${n > 1 ? ` (${n})` : ''}</b> ${limpio(b)}<small>${limpio(c)}</small></li>` }).join('') || `<li class="bien">${maq.length ? 'Nada está frenado' : 'Todavía no armaste ninguna máquina'}</li>`; if (this.cache.mal !== t) { this.cache.mal = t; $('#tab-mal').innerHTML = t }
  }
  /** Cuánto dejó cada mineral. Un paquete cuenta para el mineral que lleva. */
  ingresos() {
    const { cu, caja, reloj } = this.j, todo = !!this.ingTodo, D = todo ? cu.plata || {} : caja.porTipo(reloj), L = Object.entries(D).filter(([t, v]) => v >= 0.5 && (t === '0' || MINERALES[t])).sort((a, b) => b[1] - a[1]), suma = L.reduce((n, q) => n + q[1], 0), max = L[0]?.[1] || 1, k = JSON.stringify([todo, L]); if (this.cache.ing === k) return; this.cache.ing = k
    for (const b of $('#ing-cuando').children) b.setAttribute('aria-pressed', (b.dataset.c === 'todo') === todo); const antes = todo ? (cu.ganado || 0) - suma : 0; this.txt('#ing-total', plata(suma)); this.txt('#ing-dice', antes > 1 ? `Hay ${plata(antes)} de antes, cuando todavía no se anotaba de qué mineral eran` : ''); const c = $('#ing-lista')
    if (!L.length) return c.replaceChildren(crear('li', 'nada', todo ? 'Todavía no se vendió nada' : 'No se vendió nada en los últimos diez minutos'))
    c.replaceChildren(...L.map(([t, v]) => { const f = crear('li'), g = t === '0' ? crear('span', 'hueco') : crear('img'), b = crear('div', 'barra'), i = crear('i'), n = t === '0' ? 'Premios de pedidos' : MINERALES[t].nombre; if (t !== '0') { g.src = dibujoMineral(+t); g.alt = '' } i.style.width = Math.max(0.6, v / max * 100) + '%'; b.append(i); if (todo && t !== '0' && cu.vend?.[t]) f.title = `${cu.vend[t].toLocaleString('es-AR')} vendidos en total`; f.append(g, crear('span', 'n', n), b, crear('b', '', plata(v)), crear('small', '', v / suma < 0.01 ? 'menos de 1 %' : Math.round(v / suma * 100) + ' %')); return f }))
  }
  /** Las formas de cinta para elegir con X. n: la elegida; -1: no se ve */
  formas(n) { const c = $('#formas'); this.ver('#formas', n >= 0); if (n < 0 || this.cache.forma === n) return; if (!c.children.length) c.innerHTML = `<kbd></kbd>${FORMAS.map((f, i) => `<span title="${f}">${dibujoForma(i)}</span>`).join('')}`; this.cache.forma = n; c.firstChild.textContent = nombreTecla(this.j.op, 'KeyX'); [...c.children].slice(1).forEach((e, i) => e.classList.toggle('activa', i === n)) }
  /** Los caminos de una cinta: qué forma tiene, cuál es el principal y cómo reparte */
  caminos(o) {
    const j = this.j, b = o.bif, F = $('#fil-forma'), C = $('#fil-caminos'), pon = (v) => { j.ramal(o, v); this.filtro() }, boton = (c, t, si, f, html) => { const q = crear('button', '', html ? undefined : t); if (html) { q.innerHTML = html; q.append(crear('span', '', t)) } q.setAttribute('aria-pressed', !!si); q.onclick = f; c.append(q) }
    F.innerHTML = C.innerHTML = ''; FORMAS.forEach((t, i) => boton(F, t, (b?.[0] || 0) === i, () => pon(i ? [i, b?.[1], b?.[2]] : null), dibujoForma(i, b?.[0] === i ? b : null))); this.ver('#fil-ramal', !!b); if (!b) return
    for (const l of [3, 0, 1].filter((l) => salidasDe(b).includes(l))) { const x = o.ex.find((x) => x.lado === l), n = x?.n || (!l && (o.va || o.baja)); boton(C, `${LADO[l]}: ${n ? nombreDe(n).toLowerCase() : 'nada todavía'}`, !b[2] && b[1] === l, () => pon([b[0], l, 0])) }
    const M = $('#fil-modo'); M.innerHTML = ''; boton(M, 'Primero el principal', !b[2], () => pon([b[0], b[1], 0])); boton(M, 'Uno a cada camino', b[2], () => pon([b[0], b[1], 1])); this.txt('#fil-reparte', b[2] ? 'Reparte por turno. Si un camino está lleno o demorado, sigue por otro.' : 'Va siempre al principal. Si está lleno o demorado, sigue por otro camino.')
  }
  /** De dónde saca un brazo y dónde deja. Los lados se cuentan desde donde está parado el jugador. */
  brazo() {
    const j = this.j, o = j.filtra, B = j.brazos, p = B.pie(o), g = j.jug.giro, L = B.alcanza(o), lado = (x, z) => { const a = x - p.x, b = z - p.z, f = -a * Math.sin(g) - b * Math.cos(g), d = a * Math.cos(g) - b * Math.sin(g); return Math.abs(f) > Math.abs(d) ? (f > 0 ? 'atrás del brazo' : 'de tu lado') : d > 0 ? 'a la derecha' : 'a la izquierda' }
    const pinta = (id, va, sel, elegir) => { const c = $(id); c.innerHTML = ''; const pon = (t, k, det) => { const q = crear('button', '', t); if (det) q.append(crear('small', '', det)); q.setAttribute('aria-pressed', sel === k); q.onclick = () => { elegir(k); this.brazo() }; c.append(q) }; pon('Automático', null, id === '#bra-saca' ? 'Lo que tenga atrás' : 'Lo que tenga adelante'); for (const [q, x, z] of L) if (va(q)) pon(`${nombreDe(q)}, ${lado(x, z)}`, claveDe(q), q.tipo === 'montacargas' ? (o.tipo === 'grua' ? 'Lo vacía cuando llega arriba' : 'Lo llena cuando baja a este piso') : j.queTiene(q.G || q.L.reduce((G, u) => { (G[u.t] ||= [0, 0])[0]++; return G }, {})) || 'Vacío') }
    pinta('#bra-saca', (q) => B.da(o, q), o.saca, (k) => j.brazo(o, k, k && k === o.deja ? null : o.deja)); pinta('#bra-deja', (q) => B.toma(o, q), o.deja, (k) => j.brazo(o, k && k === o.saca ? null : o.saca, k)); B.ver(o)
    const n = (q) => { const u = L.find((l) => l[0] === q); return u ? `${nombreDe(q).toLowerCase()} ${lado(u[1], u[2])}` : '' }; this.txt('#bra-dice', !L.length ? 'No llega a ningún contenedor ni elevador de carga. Movelo más cerca.' : o.S && o.D ? `Ahora: del ${n(o.S)} al ${n(o.D)}.` : o.S ? 'Falta un lugar donde dejar.' : 'Falta de dónde sacar.'); this.txt('#bra-lleva', `Lleva hasta ${B.v.lleva} minerales por viaje. Si hay menos, lleva lo que haya.`)
  }
  /** Lo que hay en cada lado de una cinta: { l: 3 izquierda, 0 adelante, 1 derecha; n: qué hay, si le puede entregar } */
  salidasDe_(o) { const j = this.j, S = j.sis(o); return [3, 0, 1].map((l) => { const d = (o.r + l) % 4, n = l ? (o.tipo === 'cinta' ? S.alLado(o, d) : S.vecino(o, d, 0.6)) : o.va || o.baja; return { l, n: !n || (l && (['montacargas', 'taladro', 'automatico', 'gruamina', 'grua'].includes(n.tipo) || (['cinta', 'cintamina'].includes(n.tipo) && n.r === (d + 2) % 4))) ? null : n } }) }
  /** La cinta vista desde arriba, con lo que sale por cada lado */
  dibujoSalidas(o) {
    const c = $('#fil-dibujo'), F = o.filtro, sal = o.bif ? salidasDe(o.bif) : o.atras || !F ? [0] : [3, 0, 1]; c.replaceChildren(...this.salidasDe_(o).map(({ l, n }) => {
      const d = crear('div', 'costado' + (sal.includes(l) ? '' : ' no')), q = l && !o.bif && F ? F.filter((t) => !o.por?.[t] || o.por[t] === l) : []; d.append(crear('b', '', `${{ 3: '← Izquierda', 0: '↑ Adelante', 1: 'Derecha →' }[l]}`), crear('span', '', n ? nombreDe(n) : 'Nada')); const p = crear('p'); if (sal.includes(l)) { if (l && !o.bif) { for (const t of q.slice(0, 5)) { const i = crear('img'); i.src = dibujoMineral(t); i.alt = MINERALES[t].nombre; p.append(i) } if (q.length > 5) p.append(`+${q.length - 5}`) } else p.append(o.bif ? 'De todo' : o.atras && F ? 'Solo lo marcado' : F ? 'Lo demás' : 'Todo') } d.append(p); return d }))
  }
  /** Qué separa una cinta por el costado */
  filtro() {
    this.caminos(this.j.filtra); const ram = !!this.j.filtra.bif && !this.j.filtra.atras; for (const q of ['#fil-dice', '#fil-mas', '#fil-grupos', '#fil-lista']) this.ver(q, !ram)
    const j = this.j, o = j.filtra, c = $('#fil-lista'), S = new Set(o.filtro || []), visto = (t) => S.has(t) || [1, ...TIERRA.de].includes(t) || j.cu.sacos[t] > 0, paq = [...new Set([...(o.filtro || []), ...j.lineas.lleva(o)])].filter(esPaquete), L = [...Object.keys(MINERALES).map(Number), ...paq].filter((t) => esPaquete(t) || visto(t) || Object.values(RECETAS).some((R) => Object.entries(R).some(([a, b]) => b === t && (visto(+a) || Object.values(RECETAS).some((Q) => Object.entries(Q).some(([x, y]) => y === +a && visto(+x)))))))
    const poner = (N, por = o.por) => { const A = [...N]; j.filtrar(o, A.length ? A : null, por); this.filtro() }, pasa = j.lineas.lleva(o), dos = !o.atras && !o.bif && this.salidasDe_(o).filter((q) => q.l && q.n).length > 1, tipo = { lingote: (t) => MINERALES[t].forma === 'lingote', prensada: (t) => MINERALES[t].forma === 'prensada', joya: (t) => MINERALES[t].forma === 'joya', metal: (t) => t in RECETAS.horno, gema: (t) => t in RECETAS.prensa, comun: (t) => t === 1 || TIERRA.de.includes(t), compacto: (t) => Object.values(RECETAS.compactador).includes(t) }
    L.sort((a, b) => pasa.has(b) - pasa.has(a)); c.innerHTML = ''; for (const t of L) {
      const d = crear('div', 'min'), b = crear('button', 'mineral'), g = crear('img'); g.src = dibujoMineral(t); g.alt = ''; b.append(g, crear('span', '', MINERALES[t].nombre)); if (pasa.has(t)) b.append(crear('small', 'pasa', 'Pasa acá')); b.setAttribute('aria-pressed', S.has(t)); b.onclick = () => { S.has(t) ? S.delete(t) : S.add(t); poner(S); $(`#fil-lista [data-m="${t}"]`)?.focus() }; b.dataset.m = t; d.append(b)
      if (dos && S.has(t)) { const l = o.por?.[t] || 0, q = crear('button', 'lado', { 0: '← →', 3: '←', 1: '→' }[l]); q.title = 'Por qué costado sale'; q.setAttribute('aria-label', `${MINERALES[t].nombre}: sale por ${{ 0: 'los dos costados', 3: 'la izquierda', 1: 'la derecha' }[l]}`); q.onclick = () => { const p = { ...o.por }, n = { 0: 3, 3: 1, 1: 0 }[l]; n ? (p[t] = n) : delete p[t]; poner(S, p); $(`#fil-lista [data-m="${t}"] + .lado`)?.focus() }; d.append(q) } c.append(d)
    }
    this.dibujoSalidas(o); const mas = $('#fil-mas'); mas.innerHTML = ''; const boton = (t, f, si = true) => { const b = crear('button', 'sec', t); b.disabled = !si; b.onclick = f; mas.append(b); return b }; boton('Todo menos esto', () => poner(new Set(Object.keys(MINERALES).map(Number).filter((t) => !S.has(t)))), S.size > 0); boton('Copiar', () => { j.copiaF = { L: [...S], por: o.por }; this.filtro() }, S.size > 0); boton('Pegar', () => poner(new Set(j.copiaF.L), j.copiaF.por), !!j.copiaF)
    for (const F of j.usados.filter((F) => F.every((t) => MINERALES[t]) && !(F.length === S.size && F.every((t) => S.has(t))))) { const b = boton('', () => poner(new Set(F), null)); b.classList.add('usado'); b.setAttribute('aria-label', `Volver a usar: ${F.map((t) => MINERALES[t].nombre).join(', ')}`); b.title = F.length > 8 ? `${F.length} minerales` : F.map((t) => MINERALES[t].nombre).join(', '); for (const t of F.slice(0, 4)) { const i = crear('img'); i.src = dibujoMineral(t); i.alt = ''; b.append(i) } if (F.length > 4) b.append(`+${F.length - 4}`) }
    const g = $('#fil-grupos'); g.innerHTML = ''; for (const [n, f] of [['Nada', () => false], ['Tierra, piedra y carbón', tipo.comun], ['Metales', tipo.metal], ['Piedras preciosas', tipo.gema], ['Abono y adoquín', tipo.compacto], ['Lingotes', tipo.lingote], ['Prensadas', tipo.prensada], ['Joyas', tipo.joya], ['Paquetes', esPaquete]]) { const A = L.filter(f); if (n !== 'Nada' && !A.length) continue; const b = crear('button', '', n); b.setAttribute('aria-pressed', A.length === S.size && A.every((t) => S.has(t))); b.onclick = () => poner(new Set(A)); g.append(b) }
    this.txt('#filtro h2', o.atras ? 'Qué lleva esta cinta' : o.bif ? 'Caminos de la cinta' : 'Separar minerales'); this.txt('#fil-dice', o.atras ? (o.filtro ? `La cinta saca solo lo marcado de ${nombreDe(o.atras).toLowerCase()}. Lo demás queda adentro.` : `La cinta saca de todo de ${nombreDe(o.atras).toLowerCase()}. Marcá uno o varios para que saque solo eso.`) : !o.filtro ? 'Marcá lo que tiene que salir por el costado. Lo demás sigue derecho.' : o.lados?.length ? `Lo marcado sale por el costado hacia ${[...new Set(o.lados.map(([n]) => ({ cinta: 'la cinta', cintamina: 'la cinta', riel: 'los rieles', contenedor: 'el container', contgalpon: 'el container', almacen: 'el almacén', almacenmina: 'el almacén' }[n.tipo] || nombreDe(n).toLowerCase())))].join(' y ')}. Lo demás sigue derecho.` : 'Al costado de esta cinta no hay nada que reciba: poné otra cinta, un contenedor o una máquina. Mientras tanto, todo sigue derecho.')
  }
  oficina() {
    this.solapaOfi(this.ofi || 'tablero')
    const { cu, e } = this.j; this.txt('#ofi-dice', 'La partida se guarda sola. Una copia sirve para volver a este momento.'); this.copias($('#ofi-copias'), true); const c = $('#ofi-cuentas'), l = $('#ofi-logros'); c.innerHTML = l.innerHTML = ''
    for (const [a, b] of cuentas(cu)) c.append(crear('dt', '', a), crear('dd', '', b)); $('#ofi-n').textContent = `${LOGROS.filter((q) => cu.logros[q.k]).length} de ${LOGROS.length}`
    for (const q of LOGROS) { const si = cu.logros[q.k], d = crear('li', si ? 'si' : ''), i = crear('img'), t = crear('div'), v = q.va(cu, e); i.src = imagen(q.ic); i.alt = ''; t.append(crear('b', '', q.nombre), crear('small', '', q.nota)); if (!si && q.meta > 1) { const b = crear('div', 'barra'), k = crear('i'); k.style.transform = `scaleX(${v / q.meta})`; b.append(k); t.append(b, crear('small', 'va', `${Math.floor(v).toLocaleString('es-AR')} / ${q.meta.toLocaleString('es-AR')}`)) } d.append(i, t); l.append(d) }
  }

  // ---------- Vestidor ----------
  armarVestidor() {
    const c0 = $('#gente'); PERSONAJES.forEach((p, i) => { const b = crear('button', 'persona'); b.dataset.id = p.id; b.setAttribute('role', 'radio'); b.append(crear('kbd', '', i + 1), crear('b', '', p.nombre), crear('small', '', `${p.oficio}, ${p.edad} años`), crear('span', '', p.dice)); b.onclick = () => this.elegir(i); c0.append(b) })
    addEventListener('keydown', (e) => { // flechas o 1 a 4 para elegir; Enter en un personaje confirma
      if (this.actual !== 'vestidor' || this.encima) return; const n = PERSONAJES.length, d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.code], k = /^(Digit|Numpad)([1-9])$/.exec(e.code), i = PERSONAJES.findIndex((p) => p.id === this.quien); if (d) this.elegir((i + d + n) % n); else if (k && k[2] <= n) this.elegir(k[2] - 1); else if (k && +k[2] === n + 1) $('#gente .propia').click(); else if (e.code === 'Enter' && document.activeElement?.dataset.id === this.quien) $('#listo').click(); else return; e.preventDefault() })
    let x = null; const c = document.querySelector('canvas'); c.addEventListener('pointerdown', (e) => { if (this.j.pantalla === 'menu') { x = e.clientX; c.setPointerCapture(e.pointerId) } }); c.addEventListener('pointermove', (e) => { if (x === null) return; this.j.vest.girar((e.clientX - x) * 0.009); x = e.clientX }); for (const n of ['pointerup', 'pointercancel']) c.addEventListener(n, () => { x = null }); fichaPropia(this)
  }
  /** entrando: el número de la partida nueva que se va a empezar; si no, solo se cambia de personaje */
  vestidor(entrando) { this.entrando = entrando; this.txt('#listo', entrando ? 'Entrar a la mina' : 'Listo'); this.quien = this.j.aspecto; this.marcar(); this.pantalla('vestidor'); this.acercar(false); $('#gente [aria-checked=true]')?.focus({ preventScroll: true }); for (const p of PERSONAJES) cargarPersonaje(p.id) }
  salirVest() { this.pantalla('menu'); if (this.conTeclas) $('#ir-vestidor').focus({ preventScroll: true }) }
  marcar() { for (const b of $('#gente').children) { const s = b.dataset.id === this.quien; b.setAttribute('aria-checked', s); b.tabIndex = s ? 0 : -1 } }
  /** Marca al personaje y lo muestra apenas está cargado */
  elegir(i) { const id = this.quien = PERSONAJES[i].id; this.marcar(); $('#gente [aria-checked=true]').focus({ preventScroll: true }); cargarPersonaje(id).then(() => { if (this.quien === id && this.j.aspecto !== id) this.j.vestir(id) }) }
  acercar(s) { this.deCerca = s; this.txt('#cerca', s ? 'Ver de cuerpo entero' : 'Ver de cerca'); this.j.vest.mirar(s ? 'cara' : 'cuerpo') }



  // ---------- Opciones ----------
  ajustes() {
    this.escucha = null; const c = $('#ajustes'), op = this.j.op, G = $('#grupos'); c.innerHTML = G.innerHTML = ''
    for (const g of new Set(OPCIONES.map((o) => o.g))) { const b = crear('button', '', g); b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', g === this.grupo); b.onclick = () => { this.grupo = g; this.ajustes(); [...G.children].find((q) => q.textContent === g).focus() }; G.append(b) }
    const poner = (o, v) => { op[o.k] = v; if (o.k === 'calidad') Object.assign(op, CALIDADES[v]); if (o.k === 'completa') this.j.completa(v); op.calidad = calidadDe(op) || op.calidad; this.j.aplicar(); marcar() }, marcas = [], marcar = () => { for (const f of marcas) f() }
    for (const o of OPCIONES.filter((q) => q.g === this.grupo)) {
      const d = crear(o.op ? 'div' : 'label', 'ajuste'), et = crear('span', '', o.et); if (o.nota) et.append(crear('small', '', o.nota)); d.append(et); c.append(d)
      if (o.op) { const g = crear('div', 'ops'); g.setAttribute('role', 'group'); g.setAttribute('aria-label', o.et); for (const [v, t] of Object.entries(o.op).sort((a, b) => (a[0] === '0') - (b[0] === '0'))) { const b = crear('button', '', t); marcas.push(() => b.setAttribute('aria-pressed', (o.k === 'calidad' ? calidadDe(op) : op[o.k]) === v)); b.onclick = () => poner(o, v); g.append(b) } d.append(g); continue }
      const i = crear('input'); if (o.min === undefined) { i.type = 'checkbox'; marcas.push(() => { i.checked = op[o.k] }); i.onchange = () => poner(o, i.checked); d.append(i); continue }
      i.type = 'range'; Object.assign(i, { min: o.min, max: o.max, step: o.paso }); const s = crear('output'); marcas.push(() => { i.value = op[o.k]; s.textContent = o.ver(op[o.k]) }); i.oninput = () => poner(o, +i.value); d.append(i, s)
    }
    marcar(); if (this.grupo === 'Controles') this.listaTeclas(c); this.dudar()
  }
  /** El botón de restablecer pide dos toques: vuelve al primero */
  dudar() { clearTimeout(this.seguro); this.seguro = 0; this.txt('#fabrica', `Restablecer ${this.grupo.toLowerCase()}`); this.clase('#fabrica', 'mal', false) }

  // ---------- Teclas ----------
  /** La lista de Opciones > Controles: cada acción con sus teclas. Se toca una y se aprieta la nueva. */
  listaTeclas(c) {
    const op = this.j.op, dice = crear('p', '', 'Tocá una tecla para cambiarla. Sirve cualquier tecla o botón del mouse.'); dice.id = 'tecla-ayuda'; dice.setAttribute('role', 'status'); c.append(dice)
    for (const [g, L] of CONTROLES) {
      c.append(crear('h3', 'grupo-teclas', g)); for (const [T_, et, nota] of L) {
        const d = crear('div', 'ajuste accion'), s = crear('span', '', et), q = crear('div', 'pares'); if (nota) s.append(crear('small', '', nota)); d.append(s, q); c.append(d)
        for (const k of T_) { const b = crear('button', 'tec'); b.dataset.tecla = k; b.onclick = () => this.pedirTecla(b); q.append(b) }
        const v = crear('button', 'vuelve', '↺'); v.title = 'Volver a la de fábrica'; v.setAttribute('aria-label', `Volver a la de fábrica: ${et}`); v.dataset.vuelve = T_.join(); v.onclick = () => { for (const k of T_) if (op.teclas[k]) cambiarTecla(op, k, k); this.j.aplicar(); this.rotular(); this.decirTecla(`${et}: volvió a la de fábrica`); q.querySelector('.tec').focus() }; q.append(v)
      }
    }
    c.append(crear('h3', 'grupo-teclas', 'No se cambian')); const f = crear('dl', 'fijos'); for (const [t, d] of [...FIJOS, ...(this.j.dev ? [['F2', 'Menú de desarrollador']] : [])]) { const x = crear('dt'); x.append(crear('kbd', '', t)); f.append(x, crear('dd', '', d)) } c.append(f); this.rotular()
  }
  decirTecla(t) { const e = $('#tecla-ayuda'); if (e) e.textContent = t }
  pedirTecla(b) { if (this.saltaClic) return void (this.saltaClic = false); if (this.escucha) this.soltarTecla(); this.escucha = b; b.classList.add('espera'); b.textContent = '…'; this.decirTecla(`${TECLAS[b.dataset.tecla]}: apretá la tecla o el botón nuevo. Para el clic izquierdo, hacelo acá mismo. Esc cancela.`) }
  soltarTecla() { if (!this.escucha) return; this.escucha.classList.remove('espera'); this.escucha = null; this.rotular(); this.decirTecla('Tocá una tecla para cambiarla. Sirve cualquier tecla o botón del mouse.') }
  ponerTecla(c) {
    const op = this.j.op, k = this.escucha.dataset.tecla; if (!sirve(c)) return this.decirTecla('Esa no se puede usar: la fila de los números, Esc, Ctrl, Alt y las F están ocupadas. Probá con otra.')
    const otra = cambiarTecla(op, k, c); this.j.aplicar(); this.soltarTecla(); this.decirTecla(`${TECLAS[k]} ahora es ${nombreTecla(op, k)}${otra ? `, que era de ${TECLAS[otra]}. Esa pasó a ${nombreTecla(op, otra)}` : ''}`)
  }
  armarTeclas() {
    addEventListener('keydown', (e) => { if (!this.escucha) return; e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return; if (e.code === 'Escape') return this.soltarTecla(); this.ponerTecla(e.code) }, true)
    addEventListener('keyup', (e) => { if (['Space', 'Enter'].includes(e.code) && e.target.dataset?.tecla) e.preventDefault() }, true) // que Espacio no vuelva a apretar el botón
    addEventListener('pointerdown', () => { this.saltaClic = false }, true)
    addEventListener('mousedown', (e) => { if (!this.escucha) return; if (e.button) { e.preventDefault(); e.stopImmediatePropagation(); return this.ponerTecla('Mouse' + e.button) } if (e.target === this.escucha) { this.ponerTecla('Mouse0'); this.saltaClic = true } else this.soltarTecla() }, true); this.rotular()
  }
  /** Escribe el nombre de cada tecla donde aparece */
  rotular() { const op = this.j.op; for (const e of document.querySelectorAll('[data-tecla],[data-t]')) { const k = e.dataset.tecla || e.dataset.t; e.textContent = nombreTecla(op, k); if (e.dataset.tecla) e.setAttribute('aria-label', `${TECLAS[k]}: ${e.textContent}. Cambiar`) } for (const e of document.querySelectorAll('[data-vuelve]')) e.style.visibility = e.dataset.vuelve.split(',').some((k) => op.teclas[k]) ? '' : 'hidden'; this.cache.ind = null }

  // ---------- Encima del juego ----------
  hud() {
    const { e, carro, mochilaKg, manos, mochila, ant, mira, jug, reloj } = this.j, cap = capacidad(e); if (!(reloj - this.tVale < 0.25)) { this.tVale = reloj; let a = 0, b = 0; for (const q of mochila) a += q.kg * MINERALES[q.t].precio; if (carro) for (const q of carro.carga) b += q.kg * MINERALES[q.tipo].precio; const k = trato(e); this.vale = { mochila: a * k, carro: b * k } } this.txt('#dinero', plata(e.dinero)); this.cuentas(); this.clase('#mira', 'algo', mira)
    this.ver('#h-mochila', cap > 0); if (cap) { this.txt('#mochila', kg(mochilaKg) + ' / ' + cap + (this.vale.mochila ? ' · ' + plata(this.vale.mochila) : '')); const p = Math.min(1, mochilaKg / cap).toFixed(3); if (this.cache.barra !== p) { this.cache.barra = p; $('#mochila-barra').style.transform = `scaleX(${p})` } }
    this.ver('#h-carro', carro); if (carro) { const d = carro.pose.p.distanceTo(jug.pose.p); this.txt('#carga', `${carro.carga.size} / ${carro.cupo} · ` + kg(carro.kg) + (this.vale.carro ? ' · ' + plata(this.vale.carro) : '') + (d > 6 ? ` · a ${Math.round(d)} m` : '')) }
    const y = -jug.pies.y, bajo = y > 1.5, br = this.j.op.brujula, cav = y > 2 ? this.j.cavado() : '', don = bajo ? `${Math.round(y)} m · ${ZONAS[this.j.zona].nombre}` : ''; this.ver('#donde', br && bajo); this.clase('#consejo', 'baja', br && bajo); if (br) this.txt('#donde', don); this.ver('#h-hondo', br ? cav : bajo); this.txt('#hondo-t', br ? 'Piso cavado' : 'Profundidad'); if (bajo) this.txt('#hondo', br ? cav : don + (cav ? ` · ${cav} cavado` : ''))
    const ai = this.j.aire; this.ver('#aire', ai < 0.995); if (ai < 0.995) { const v = ai.toFixed(2); if (this.cache.aire !== v) { this.cache.aire = v; $('#aire i').style.transform = `scaleX(${v})` } this.clase('#aire', 'sin', this.j.agotado) }
    if (this.actual === 'oficina' && this.ofi === 'tablero' && !(Math.abs(reloj - (this.tTab || -9)) < 1)) { this.tTab = reloj; this.tablero() } if (this.actual === 'oficina' && this.ofi === 'ingresos' && !(Math.abs(reloj - (this.tTab || -9)) < 1)) { this.tTab = reloj; this.ingresos() }
    const { barra, sel } = this.j.inv, kilos = {}, B = barra.map((t) => { if (esPieza(t)) return t + '×' + this.j.partes[t]; if (typeof t !== 'number') return t && t + e[t]; kilos[t] = 0; for (const u of mochila) if (u.t === t) kilos[t] += u.kg; return t + ':' + kilos[t].toFixed(1) }).join() + '|' + sel; if (this.cache.lugares !== B) { this.cache.lugares = B; $('#lugares').innerHTML = barra.map((t, i) => `<span class="celda${i === sel ? ' activa' : ''}"><kbd>${i + 1}</kbd>${t !== null ? `<img src="${limpio(dibujoDe(t, e))}" alt="">` : ''}${t in kilos ? `<small>${kilos[t] < 10 ? kilos[t].toLocaleString('es-AR', { maximumFractionDigits: 1 }) : Math.round(kilos[t])}</small>` : esPieza(t) ? `<small>× ${this.j.partes[t]}</small>` : ''}</span>`).join('') }
    const tengo = this.j.tengo; this.jugadores(); this.txt('#en-mano', tengo ? MINERALES[tengo].nombre[0].toUpperCase() + MINERALES[tengo].nombre.slice(1) : this.j.inv.pieza ? rotulo(this.j.inv.pieza) : manos.tipo ? rotulo(manos.tipo, e) : 'Manos libres'); this.txt('#en-modo', this.j.claseModo === 'rellenar' ? this.j.modo[0] : this.j.inv.pieza && !this.j.conParte ? (this.j.inv.pieza in MINA ? 'se arma en la mina' : 'se arma en el galpón') : '')
    const nA = this.j.sacadas; this.ver('#h-ant', !ant.vendida || nA > 0); this.txt('#h-ant span', nA > 0 ? `Clavar la antorcha que sacaste${nA > 1 ? ` (${nA})` : ''}` : ant.ajena ? 'La antorcha la lleva otro' : ant.enMano ? 'Clavar la antorcha' : `Antorcha clavada a ${Math.max(1, Math.round(ant.pos.distanceTo(jug.pose.p)))} m`); this.clase('#h-ant', 'activa', ant.enMano || nA > 0); this.ver('#h-q', mochila.length > 0 || !!this.j.enMano || !!this.j.inv.pieza); this.txt('#h-q span', this.j.inv.pieza && !this.j.enMano ? 'Tirarlo al piso' : tengo && !this.j.enMano ? `Dejar ${MINERALES[tengo].nombre}` : 'Dejar lo que llevás'); this.ver('#h-luz', e.casco > 0); this.txt('#h-luz span', this.j.modos.sinCasco ? 'Prender la luz del casco' : 'Apagar la luz del casco'); this.clase('#h-luz', 'activa', !this.j.modos.sinCasco)
  }
  /** Abajo de la plata: lo que entra por minuto, lo frenado, la meta y el punto marcado */
  cuentas() {
    const J = this.j, { reloj, e } = J; if (Math.abs(reloj - (this.tCue ?? -9)) < 0.5) return; this.tCue = reloj; const v = J.caja.cuentas(reloj).ultimo, n = J.frenadas || 0; this.ver('#h-caja', v >= 1); if (v >= 1) this.txt('#caja-min', plata(v)); this.ver('#h-mal', n > 0); if (n) this.txt('#caja-mal', n > 1 ? `${n} cosas` : 'una cosa')
    const k = J.meta && RED[J.meta] ? J.meta : null, p = k && precioDe(e, k); if (k && p === null) J.meta = null; this.ver('#h-meta', k && p !== null); if (k && p !== null) { const f = p - e.dinero, ya = f <= 1e-6; this.txt('#meta', `${RED[k].nombre} · ${ya ? 'ya te alcanza' : `faltan ${plata(Math.ceil(f))}`}`); this.clase('#h-meta', 'ya', ya) }
    const ped = enCurso(J.cu); this.ver('#h-ped', !!ped); if (ped) this.txt('#ped', ped); if (J.enBanco && this.actual === 'manual') this.pedidos()
    const m = J.marca; this.ver('#h-marca', m); if (m) { const q = J.jug.pies, y = Math.round(m.y - q.y); this.txt('#marca', `a ${Math.round(Math.hypot(m.x - q.x, m.z - q.z))} m${Math.abs(y) > 3 ? `, ${Math.abs(y)} m más ${y > 0 ? 'arriba' : 'abajo'}` : ''}`) }
  }
  /** Con Tab apretada: quiénes están, dónde, a cuánto y con qué demora */
  jugadores() {
    const J = this.j, ver = J.tecla.has('Tab') && !J.enBanco; this.ver('#jugadores', ver); if (!ver) return (this.cache.jug = null); const S = J.juntos, yo = J.jug.pose.p, L = S?.jugadores.length ? S.jugadores : [{ nombre: 'Vos', yo: true, solo: true, jug: J.jug }]
    const filas = L.map((q) => { const p = q.jug?.pose.p, d = p && Math.round(p.distanceTo(yo)); return [q.nombre + (q.yo && !q.solo ? ' (vos)' : ''), p ? J.lugarDe(p, q.jug.vagon || (q.yo && J.viaja)) : '—', q.yo ? '—' : p ? (d < 1 ? 'Al lado' : `${d} m`) : '—', q.solo ? '—' : q.jefe ? 'Anfitrión' : Number.isFinite(q.ms) ? `${q.ms} ms` : 'Midiendo…', !q.jefe && Number.isFinite(q.ms) ? (q.ms < 90 ? 'bien' : q.ms < 180 ? 'justo' : 'lento') : ''] })
    const nota = S ? `Sala ${S.codigo}. El ping es lo que tarda en ir y volver un aviso hasta el anfitrión.` : 'Estás jugando solo. Para que entren otros, creá una sala desde la pausa.', k = JSON.stringify([filas, nota]); if (this.cache.jug === k) return; this.cache.jug = k
    $('#jug-filas').innerHTML = filas.map(([n, l, d, p, c]) => `<tr><td>${limpio(n)}</td><td>${limpio(l)}</td><td>${d}</td><td class="${c}">${p}</td></tr>`).join(''); this.txt('#jug-nota', nota)
  }
  /** Qué mineral está en la mira. null: ninguno */
  veta(t) { const n = t ? MINERALES[t].nombre : ''; this.ver('#veta', n); if (this.cache.veta === n) return; this.cache.veta = n; if (n) { $('#veta span').textContent = n[0].toUpperCase() + n.slice(1); $('#veta i').style.background = MINERALES[t].color } }
  /** El tablero del elevador. L: alturas de las paradas; en: dónde está; a: a dónde va o qué se eligió; va: en viaje; y: por dónde anda. null: escondido */
  pisos(q) {
    const c = $('#pisos'); if (this.cache.pisos !== !!q) { this.cache.pisos = !!q; c.classList.toggle('ve', !!q) } if (!q) return
    const k = [q.L.length, q.en, q.a, q.va, nombreTecla(this.j.op, 'KeyE'), this.nombreDe('Clic der.')].join(); if (this.cache.piso !== k) {
      this.cache.piso = k; c.classList.toggle('va', q.va); $('#pisos h2').textContent = q.va ? (q.a ? `Al piso ${q.a}` : 'Al galpón') : '¿A qué piso?'; $('#pisos p').innerHTML = q.va ? '' : `<span><kbd>Rueda</kbd>Elegir</span><span><kbd>${limpio(nombreTecla(this.j.op, 'KeyE'))}</kbd>Ir</span><span><kbd>${limpio(this.nombreDe('Clic der.'))}</kbd>Cerrar</span>`
      $('#pisos ol').replaceChildren(...q.L.map((y, n) => { const l = crear('li', [n === q.a && 'esta', n === q.en && 'aca'].filter(Boolean).join(' ')), t = crear('div'); t.append(crear('b', '', n ? `Piso ${n}` : 'Galpón'), crear('small', '', n === q.en ? 'Estás acá' : n ? `${POZOS[n - 1].nombre.split(': ')[1]}, a ${Math.round(-y)} m` : 'Banco, máquinas y ventas')); l.append(crear('kbd', '', n + 1), t); return l }))
    }
    let i = 0; while (i < q.L.length - 2 && q.y < q.L[i + 1]) i++; const f = i + Math.min(1, Math.max(0, (q.L[i] - q.y) / (q.L[i] - q.L[i + 1]))); if (this.cache.caja !== f) { this.cache.caja = f; const F = $('#pisos ol').children, a = F[i], b = F[i + 1], m = (e) => e.offsetTop + e.offsetHeight / 2; $('#pisos i').style.transform = `translateY(${m(a) + (m(b) - m(a)) * (f - i)}px)` }
  }
  consejo(t) { this.txt('#consejo', t) }
  /** El nombre de una tecla o de un botón del mouse en un cartel */
  nombreDe(t) { return t === 'Clic' ? nombreTecla(this.j.op, 'Mouse0') : t === 'Clic der.' ? nombreTecla(this.j.op, 'Mouse2') : t.startsWith('Key') ? nombreTecla(this.j.op, t) : t }
  /** lineas: [tecla, texto, clase]. Sin clase, un renglón grande. CHICA: junto a otras, en uno chico. DATO: cómo está lo que se mira, arriba. ELIGE: el texto es una lista de opciones y sigue cuál está puesta. La tecla 'i' es un dato suelto. */
  indicar(lineas) {
    const tecla = (t) => `<kbd>${limpio(/^[A-Z]$/.test(t) ? nombreTecla(this.j.op, 'Key' + t) : this.nombreDe(t))}</kbd>`, de = (c) => lineas.filter((q) => (q[2] || 0) === c), grandes = de(0).filter((q) => q[0] !== 'i'), datos = de(0).filter((q) => q[0] === 'i')
    const h = de(DATO).map(([t, q]) => `<p class="como"><b>${limpio(t)}</b>${limpio(q)}</p>`).join('') + grandes.map(([t, q]) => `<div${t === '!' ? ' class="ojo"' : ''}>${tecla(t)}${limpio(q)}</div>`).join('') + de(ELIGE).map(([t, L, , n]) => `<p class="elige">${tecla(t)}Sale ${L.map((q, i) => `<span${i === n ? ' class="esta"' : ''}>${limpio(q)}</span>`).join('')}</p>`).join('') + (de(CHICA).length ? `<p>${de(CHICA).map(([t, q]) => `<span>${tecla(t)}${limpio(q)}</span>`).join('')}</p>` : '') + datos.map(([, q]) => `<p>${limpio(q)}</p>`).join(''); if (this.cache.ind !== h) { this.cache.ind = h; $('#indicar').innerHTML = h; if (h) this.encajar() }
  }
/** Mensaje en pantalla. Se muestran de a uno; ya: responde a algo que se acaba de hacer y pasa adelante. */
  aviso(t, ya = false) {
    if (this.dice?.t === t && !ya) return; if (!ya) { if (this.dice) { if (this.cola.length < 4 && !this.cola.includes(t)) this.cola.push(t); return } } else if (this.dice && !this.dice.ya && performance.now() - this.dice.en < 1800) this.cola.unshift(this.dice.t)
    this.anota(t); this.dice = { t, ya, en: performance.now() }; const a = $('#aviso'); a.textContent = t; a.style.animationDuration = Math.max(ya ? 2 : 2.8, 0.9 + t.length * 0.055) + 's'; a.classList.remove('sale'); void a.offsetWidth; a.classList.add('sale')
  }
  /** Los últimos mensajes, para leerlos en la pausa */
  anota(t) { const V = this.viejos ||= []; if (V[0]?.t === t) return void (V[0].h = Date.now()); V.unshift({ t, h: Date.now() }); if (V.length > 12) V.length = 12 }
  verViejos() { const V = this.viejos || [], c = $('#viejos-lista'); this.ver('#viejos', V.length); c.replaceChildren(...V.map((q) => { const s = Math.round((Date.now() - q.h) / 1000), l = crear('li', '', q.t); l.append(crear('small', '', s < 60 ? 'recién' : `hace ${Math.round(s / 60)} min`)); return l })) }
  seguir() { if (this.cola.length) this.aviso(this.cola.shift()) }
  /** Cuánto falta para partir la veta (0 a 1) */
  avance(k) { const a = $('#avance'); a.style.setProperty('--k', k >= 0.999 ? 1 : k); a.classList.remove('va'); void a.offsetWidth; a.classList.add('va') }
  /** En una pantalla baja o con los textos grandes, achica los carteles lo justo para que no tapen lo de abajo. Mide solo cuando cambian. */
  encajar() {
    const a = $('#indicar'), o = $('#obra'), b = $('#barra'); for (const [e, f] of [[o, () => innerHeight * 0.25], [a, () => ((o.offsetHeight ? o : b).getBoundingClientRect().top || innerHeight) - 8 - innerHeight * 0.58]]) { e.style.zoom = ''; const m = f(); for (let k = 0.95; k > 0.6 && e.getBoundingClientRect().height > m; k -= 0.05) e.style.zoom = k }
  }
  /** Cuánto falta para sacar algo con el clic derecho apretado (0 a 1). null: nada */
  sacando(k) { const v = k === null ? null : k.toFixed(2); if ((this.cache.saca ?? null) === v) return; this.cache.saca = v; const a = $('#avance'); a.classList.toggle('fijo', v !== null); if (v !== null) { a.classList.remove('va'); a.style.setProperty('--k', v) } }
  guardo(si) { if (!si) return this.j.guardado.db && this.aviso('No se pudo guardar la partida. Se vuelve a intentar en unos segundos.'); const a = $('#guardo'); a.classList.remove('sale'); void a.offsetWidth; a.classList.add('sale') }
  /** Total de la venta en curso; se va cuando deja de sumar */
  ganancia(total) { const a = $('#sumas'); a.textContent = '+ $ ' + Math.round(total); a.classList.remove('suma'); clearTimeout(this.tSuma); this.tSuma = setTimeout(() => a.classList.add('suma'), 900) }
  /** Barra de lo que se puede armar */
  obra(d) { this.ver('#obra', d); const ay = this.j.op.ayudas; this.ver('#herr', !d && ay); this.ver('#obra p', ay); this.ver('#barra', !d); if (d) { const pieza = ([t, p, n, q], i) => `<span class="${t === d.parte ? 'activa' : ''}${q && q[0] >= q[1] && !n ? ' llena' : ''}"><kbd>${limpio(i < 10 ? String((i + 1) % 10) : nombreTecla(this.j.op, i === 10 ? 'Minus' : 'Equal'))}</kbd><img src="${dibujo(ICONO[t] || t)}" alt=""><b>${(OBRA[t] || MINA[t]).nombre}</b>${q ? `<small>${q[0]} de ${q[1]}</small>` : ''}<i>${n ? 'tenés ' + n : p ? '$ ' + p : 'gratis'}</i></span>`, h = GRUPOS[this.j.armando]?.map(([g, T_]) => { const S = d.L.map((q, i) => (T_.includes(q[0]) ? pieza(q, i) : '')).join(''); return S && `<section><em>${g}</em><div>${S}</div></section>` }).join('') || ''; if (this.cache.obra !== h) { this.cache.obra = h; $('#obra div').innerHTML = h } const a = d.ayuda.map(([t, q]) => `<kbd>${limpio(this.nombreDe(t))}</kbd>${q}`).join(''); if (this.cache.ayuda !== a) { this.cache.ayuda = a; $('#obra p').innerHTML = a } const m = [h.length, a.length, ay, innerWidth, innerHeight, this.j.op.hud].join(); if (this.cache.alto !== m) { this.cache.alto = m; this.encajar(); const o = $('#obra'); $('#formas').style.bottom = 36 + o.offsetHeight * (+o.style.zoom || 1) + 'px' } } else if (this.cache.alto) { this.cache.alto = ''; $('#formas').style.bottom = '' } this.ver('#h-b', this.j.enMina ? this.j.abiertasEn('mina').length : this.j.enCasa && (this.j.e.montacargas || this.j.e.cinta || this.j.e.almacen || this.j.e.venta || this.j.e.regalo)) }
  fps(t) { this.ver('#fps', t); if (t) this.txt('#fps', t) }

  /** tablet: abierto desde el manual, en cualquier lado */
  banco(tablet = false) { this.ver('#ban-solapas', tablet); this.txt('#banco h2', tablet ? 'Manual del minero' : 'Árbol de mejoras'); this.txt('#cerrar-t', nombreTecla(this.j.op, tablet ? 'KeyH' : 'KeyE')); requestAnimationFrame(() => this.red.abrir()) }
  mapa() { const J = this.j, y = J.jug.pies.y, n = J.pisoDe(); this.txt('#mapa h2', y < -2 ? `Mapa · Piso ${n + 1}: ${J.cavado()} cavado` : 'Mapa') }
  inventario() { this.inv.abrir() }
  manual() { this.ver('[data-mejoras]', this.j.e.tablet); pintarManual(this.j); this.hojaDe(this.hojaM || 'minerales') }
  pedidos() { pintarPedidos($('#man-pedidos'), this.j.cu, (i) => this.j.cambiarPedido(i)) }
  hojaDe(h) { this.hojaM = h; this.ver('#man-pedidos', h === 'pedidos'); if (h === 'pedidos') this.pedidos(); for (const b of document.querySelectorAll('[data-hoja]')) b.setAttribute('aria-selected', b.dataset.hoja === h); this.ver('#man-conecta', h === 'conecta'); this.ver('#man-tabla', h === 'minerales'); this.ver('#man-dice', h === 'minerales') }
  /** Qué minerales junta una empaquetadora, y cuántos lleva de cada uno */
  empaqueta(o) {
    const j = this.j, S = new Set(o.solo || []), P = o.pila, V = new Set([...S, ...Object.keys(P).map(Number), ...Object.keys(j.cu.sacos).map(Number).filter((t) => j.cu.sacos[t] > 0)]); for (let i = 0; i < 3; i++) for (const m of ['compactador', 'horno', 'prensa', 'pulidora']) if (j.e[m] > 0) for (const [a, b] of Object.entries(RECETAS[m])) if (V.has(+a)) V.add(b)
    this.txt('#deposito h2', 'Empaquetadora'); const c = $('#dep-lista'); c.innerHTML = ''; const pon = (t, nombre, det, si, f) => { const b = crear('button', 'mineral'); if (t) { const g = crear('img'); g.src = dibujoMineral(t); g.alt = ''; b.append(g); b.dataset.m = t } b.append(crear('span', '', nombre), crear('small', '', det)); b.setAttribute('aria-pressed', si); b.onclick = () => { j.empaca(o, f()); this.empaqueta(o); $(`#dep-lista ${t ? `[data-m="${t}"]` : 'button'}`)?.focus() }; c.append(b) }
    pon(0, 'Todos', 'Lo que llegue', !S.size, () => null); for (const t of [...V].filter((t) => MINERALES[t] && !esPaquete(t)).sort((a, b) => (P[b]?.[0] || 0) - (P[a]?.[0] || 0) || MINERALES[b].precio - MINERALES[a].precio)) pon(t, MINERALES[t].nombre, P[t] ? `${P[t][0]} de ${PAQUETE.n}` : '', S.has(t), () => { S.has(t) ? S.delete(t) : S.add(t); return [...S] })
  }
  /** Un contenedor: su nombre, qué se saca y, en la mina, qué hacen ahí las vagonetas */
  deposito() {
    const emp = this.j.filtra.tipo === 'empaquetadora'; for (const q of ['#dep-et', '#dep-nombre', '#dep-saca']) this.ver(q, !emp); this.ver('#dep-emp', emp); if (emp) { this.ver('#dep-uso', false); return this.empaqueta(this.j.filtra) }
    const j = this.j, o = j.filtra, mina = !!o.rieles, G = j.adentro(o), L = Object.entries(G).sort((a, b) => b[1][0] - a[1][0]), t0 = j.sacaDe(o), i = $('#dep-nombre'); this.txt('#deposito h2', (OBRA[o.tipo] || MINA[o.tipo]).nombre); if (document.activeElement !== i) i.value = o.nom || ''
    this.ver('#dep-uso', mina && o.rieles?.length); if (mina) { const c = $('#dep-usos'); c.innerHTML = ''; ['Lo decide sola', 'Cargan', 'Descargan'].forEach((t, n) => { const b = crear('button', '', t); b.setAttribute('aria-pressed', (o.uso || 0) === n); b.onclick = () => { j.usoDe(o, n); this.deposito() }; c.append(b) }); const da = o.rieles?.some((r) => r.da === o); this.txt('#dep-uso-dice', `Ahora ${da ? 'cargan: se llevan lo que hay acá' : 'descargan: dejan acá lo que traen'}.${o.uso ? '' : ' Si lo llena una cinta o un taladro, cargan; si no, descargan.'}`) }
    const c = $('#dep-lista'); c.innerHTML = ''; const pon = (t, img, nombre, det) => { const b = crear('button', 'mineral'); if (img) { const g = crear('img'); g.src = img; g.alt = ''; b.append(g) } b.append(crear('span', '', nombre), crear('small', '', det)); b.setAttribute('aria-pressed', (t0 || null) === t); b.onclick = () => { t ? j.elegidos.set(o, t) : j.elegidos.delete(o); this.deposito() }; c.append(b) }
    pon(null, '', 'De todo', L.length ? `${L.reduce((n, q) => n + q[1][0], 0).toLocaleString('es-AR')} en total` : 'Está vacío'); for (const [t, [n, k]] of L) pon(+t, dibujoMineral(+t), MINERALES[t].nombre, `${n.toLocaleString('es-AR')} · ${kg(k)}`)
  }
  /** Entró plata con el banco abierto */
  cobro() { if (this.actual === 'banco') this.red.pintar(); else this.txt('#dev-dinero', plata(this.j.e.dinero)) }
  dev() { this.red.dev() }
}
