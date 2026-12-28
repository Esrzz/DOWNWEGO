// Las acciones de armar que abarcan más de una pieza: deshacer, dar vuelta o sacar una línea, copiar, mover una zona y correr un taladro. Son métodos de `Juego`: lo que cambia el mundo va también en ACCIONES (`juntos/protocolo.js`).
import { porMinuto } from './menas.js'
import { esTaladro, MINA, esParte, esLlena, piezaDe, guarda, MINERALES, TRAMO, CELDA, RED, ALTO_PISO } from './datos.js'
import { DIR } from './obra.js'
import { conNombre } from './trazado.js'
import { nombreTecla } from './opciones.js'
import { ramalDe, porDe } from './ramales.js'
import { sueltas } from './inventario.js'
import { claveDe } from './brazos.js'
import { esCinta } from './lineas.js'
import * as T from 'three'
import { G } from './fisica.js'
import { nombreEn } from './estado.js'
const op = (d) => (d + 2) % 4, HASTA = 30
/** Segundos que se ve lo que alguien señaló */
export const SENAL = 10
export const PASOS = {
  // ---------- Deshacer ----------
  /** pon: piezas nuevas; compra: [tipo, cuántas se pagaron, precio]; saca: de `fichaDe`; eran: cintas que cambiaron; mueve, zona, linea: cómo volver */
  anotar(p) { if (this.sinNota) return; const H = this.hist ||= [], u = H.at(-1); if (p.saca && u?.saca && this.reloj - u.t < 0.7) { u.saca.push(...p.saca); u.t = this.reloj; return } p.t = this.reloj; H.push(p); if (H.length > HASTA) H.shift() },
  /** Lo que hace falta para volver a poner algo que se saca. Lo de adentro no vuelve: queda en el piso, en la mochila o en la pieza guardada. */
  fichaDe(o) {
    if (o.tipo === 'vagoneta') return { t: o.tipo, riel: o.riel, pagado: o.pagado, sale: o.sale }; if (o.tipo === 'foco') return { t: o.tipo, p: o.p.clone(), n: { x: o.n[0], y: o.n[1], z: o.n[2] }, pagado: o.pagado, de: o.de }
    if (o.tipo in MINA) return { t: o.tipo, i: o.i, k: o.k, y: o.y, r: o.r, pagado: o.pagado, mas: { ...this.tendido.dato(o), L: [], G: undefined, con: [], carga: undefined }, con: [...o.con] }; const d = this.obra.dato(o); if (o.G) d[6] = { ...d[6], G: undefined }; return { t: o.tipo, d, gratis: o.tipo === 'ventanilla' && !o.pagado }
  },
  deshacer() {
    const p = this.hist?.pop(), O = this.obra, Mi = this.tendido, esta = (o) => O.lista.includes(o) || Mi.lista.includes(o) || Mi.vagones.includes(o) || Mi.focos.includes(o); if (!p) { this.son.no(); return this.ui.aviso('No hay nada para deshacer', true) } let n = 0, no = ''; this.sinNota = true; try {
      if (p.linea) { if (esta(p.linea)) { this.girarLinea(p.linea); n++ } } else if (p.zona) n += this.moverZona(...p.zona) ? 1 : 0
      else if (p.mueve) { const { o, q, r, y } = p.mueve; if (esta(o)) { O.salvo = o; const t = o.tipo === 'gruamina' ? '' : O.traba(o.tipo, ...q, r, this.estorba(o.tipo), y); O.salvo = null; if (t) no = t; else { this.antesParte = this.parte; this.mueve = o; this.mudar(o.tipo === 'gruamina' ? { i: q[0], k: q[1], y } : q, r, y); n++ } } }
      else {
        const [t, k = 0, precio = 0] = p.compra || []; let v = 0; const de0 = (p.pon || []).length > 8; Mi.carga = de0; try { for (const o of [...(p.pon || [])].reverse()) if (esta(o) && (o.tipo in MINA ? this.sacarMina(o) : this.sacarParte(o, true))) { n++; if (esParte(t) && v < k && this.partes[piezaDe(t)] > 0) { if (esLlena(t)) { const C = this.partes.cargas[piezaDe(t)]; if (Object.keys(C.at(-1) || {}).length) continue; C.pop() } v++; this.partes[piezaDe(t)]--; this.e.dinero += precio } } } finally { Mi.carga = false; if (de0) Mi.unir() }
        for (const q of [...(p.saca || [])].reverse()) { const r = this.reponer(q); if (r) no = r; else n++ }
        for (const [o, r, bif, filtro, por] of p.eran || []) if (esta(o)) { this.ramal(o, bif); this.sis(o).girar(o, r); this.filtrar(o, filtro, por); n++ }
      }
    } finally { this.sinNota = false } this.acomodar(true); this.sucio = true; if (n) this.son.desarma(); else this.son.no(); this.ui.aviso(no ? `${n ? 'Se deshizo en parte' : 'No se puede deshacer'}. ${no}` : n ? 'Deshecho' : 'Eso ya no está para deshacer', true)
  },
  /** Vuelve a poner lo que se sacó y a cobrar lo que se devolvió. Da por qué no, o ''. */
  reponer(q) {
    const { t } = q, O = this.obra, Mi = this.tendido, pz = piezaDe(t), pieza = esParte(t), pagado = q.d ? q.d[4] : q.pagado || 0; if (pieza ? !(this.partes[pz] > 0) : this.e.dinero + 1e-6 < pagado) return pieza ? 'Esa pieza ya no está en el inventario' : 'No alcanza la plata para volver a ponerlo'
    let o; const cobra = () => { if (!pieza) this.e.dinero -= pagado; else { this.partes[pz]--; if (esLlena(t)) return this.partes.cargas[pz].pop() } }
    if (t === 'vagoneta') { const R = q.riel, r = Mi.lista.includes(R) ? R : Mi.en(R.i, R.k, R.y, 0.3), no = r?.tipo === 'riel' ? Mi.trabaVagon(r) : 'La vía ya no está'; if (no) return no; cobra(); Mi.ponerVagon(r, pagado, { sale: q.sale }); return '' } if (t === 'foco') { cobra(); Mi.ponerFoco(q.p, q.n, pagado, Mi.focos.includes(q.de) || q.de?.caja ? q.de : undefined); return '' }
    if (q.d) { const [, i, k, r, pag, , mas] = q.d, no = O.traba(t, i, k, r, this.estorba(t), mas?.alt || 0); if (no) return no; const G = cobra(); if (q.gratis) this.e.regalo = Math.max(0, (this.e.regalo || 0) - 1); o = O.poner(t, i, k, r, pag, G && t !== 'contgalpon' ? sueltas(G) : [], t === 'montacargas' ? { ...mas, hechos: 0 } : t === 'contgalpon' ? { ...mas, G } : mas); if (t === 'montacargas') this.cavarCarga(o); return '' }
    if (Mi.en(q.i, q.k, q.y, 0.5)) return 'Ya hay algo ahí'; const l = t === 'contenedor' ? Mi.lugar(t, q.i, q.k, q.y, null, this.entorno) : null; if (l?.no) return l.no; const G = cobra(); o = Mi.poner(t, q.i, q.k, q.y, q.r, pagado, { ...q.mas, ...(G && (esTaladro(t) ? { L: sueltas(G) } : { G })) }); for (const d of q.con) { const v = t === 'riel' && Mi.vecino(o, d); if (v?.tipo === 'riel') Mi.enlazar(o, v) } this.mallas.actualizar(); this.revisar = 2; return ''
  },

  // ---------- Una línea entera ----------
  /** Da vuelta todas las cintas seguidas: lo que venía ahora va */
  girarLinea(o) {
    if (o?.tipo === 'riel' && o.comp?.ciclo) return this.invertir(o); if (!esCinta(o)) { this.son.no(); return this.ui.aviso('Apuntá a una cinta para dar vuelta su línea', true) } if (o.bif) { this.son.no(); return this.ui.aviso('Una cinta con ramales no se da vuelta: cambiale los caminos', true) }
    const L = this.lineas.tramo(o), mina = o.tipo === 'cintamina', Mi = this.tendido, R = L.map((q, n) => op(n ? L[n - 1].r : q.r)); L.forEach((q, n) => { for (const u of q.L) { u.s = Math.max(0, Math.min(1, 1 - u.s)); u.de = mina ? q.r : op(q.r) } q.L.reverse(); q.r = R[n] })
    if (mina) { Mi.carga = true; for (const q of L) Mi.unir(q); Mi.carga = false; Mi.unir(null, L) } else this.obra.unir(); this.anotar({ linea: o }); this.sucio = true; this.son.palanca(); this.ui.aviso(L.length > 1 ? `Se dieron vuelta ${L.length} cintas` : 'Se dio vuelta la cinta', true)
  },
  sacarLinea(o) {
    if (!esCinta(o) && o?.tipo !== 'riel') return void this.son.no(); const L = this.lineas.tramo(o), Mi = this.tendido, O = this.obra; let n = 0; O.junta = true; Mi.carga = true; try { for (const q of L) { if (q.tipo === 'riel') while (Mi.vagones.some((w) => w.riel === q)) if (!this.sacarMina(q)) break; if (q.tipo === 'cinta' ? this.sacarParte(q) : this.sacarMina(q)) n++ } } finally { O.junta = Mi.carga = false; O.unir(); Mi.unir() } this.ui.aviso(`${n} ${o.tipo === 'riel' ? 'rieles' : 'cintas'} al inventario`, true)
  },
  /** La primera vez dice cuántas son; la segunda, las saca */
  pedirLinea(o) { if (!esCinta(o) && o?.tipo !== 'riel') { this.son.no(); return this.ui.aviso('Apuntá a una cinta o a un riel para sacar su línea', true) } const q = this.pideL; if (q?.o === o && this.reloj < q.t) { this.pideL = null; return this.sacarLinea(o) } const n = this.lineas.tramo(o).length; this.pideL = { o, t: this.reloj + 4 }; this.son.boton(); this.ui.aviso(`${nombreTecla(this.op, 'KeyU')} otra vez para sacar ${n > 1 ? `las ${n} piezas de esta línea` : 'esta pieza'}`, true) },

  // ---------- Copiar ----------
  /** La misma pieza que se mira, con su giro, su forma y su filtro */
  copiar() {
    const o = this.armando ? this.apuntada || this.mira?.o : this.mira?.o; if (!o || o.tipo === 'vagoneta' && !this.enMina) { this.son.no(); return this.ui.aviso('Mirá una pieza para copiarla', true) } const no = this.sinAbrir(o.tipo); if (no) { this.son.no(); return this.ui.aviso(no, true) }
    if (!this.armando || this.conParte) this.armar(true); if (!this.armando || !this.abiertas.includes(o.tipo)) return; this.dejarZona(); this.parte = o.tipo; this.rumbo += (o.r ?? 0) - this.rumboDe(); this.forma = o.bif?.[0] || 0; this.trazo = null; this.calco = esCinta(o) && (o.filtro || o.bif) ? { t: o.tipo, filtro: o.filtro, por: o.por, bif: o.bif } : null; this.son.agarrar(); this.ui.aviso(`Copiaste ${conNombre({ tipo: o.tipo })}${this.calco?.filtro ? ', con su filtro' : ''}`, true)
  },
  /** Le pone a una cinta recién armada lo que tenía la copiada */
  calcar(o, c) { if (!esCinta(o) || !c) return; if (c.bif && o.bif?.[0] === c.bif[0]) this.ramal(o, ramalDe(c.bif)); if (c.filtro) this.filtrar(o, c.filtro, porDe(c.por, c.filtro)) },

  // ---------- Mover una zona del galpón ----------
  corre(z) { const c = z.c || z.b; return [c[0] - z.b[0], c[1] - z.b[1]] },
  dejarZona() { this.zona_ = null },
  /** Primera vez: una esquina. Segunda: la otra. Después, un clic elige dónde va. */
  marcarZona() {
    const z = this.zona_, p = this.apunta(); if (this.armando !== 'galpon') { this.son.no(); return this.ui.aviso('Mover una zona entera es solo para el galpón', true) } if (z?.L) return this.dejarZona(); if (!p) return this.son.no(); const c = [Math.floor(p.x / CELDA), Math.floor(p.z / CELDA)]; if (!z) { this.zona_ = { a: c, c, y: p.y }; this.trazo = null; return this.son.boton() }
    z.b = z.c = c; z.L = this.enZona(z.a[0], z.a[1], c[0], c[1], z.y); if (!z.L.length) { this.dejarZona(); this.son.no(); return this.ui.aviso('En esa zona no hay nada que se pueda mover', true) } this.son.agarrar()
  },
  enZona(a, b, c, d, y) { const i0 = Math.min(a, c), i1 = Math.max(a, c) + 1, k0 = Math.min(b, d), k1 = Math.max(b, d) + 1, arriba = (h) => h > ALTO_PISO - 0.2; return this.obra.lista.filter((o) => o.tipo !== 'montacargas' && arriba(o.alt) === arriba(y) && o.i >= i0 && o.k >= k0 && o.i + o.w <= i1 && o.k + o.h <= k1) },
  trabaZona(L, di, dk) { const O = this.obra; O.salvos = new Set(L); try { for (const o of L) { const t = O.traba(o.tipo, o.i + di, o.k + dk, o.r, this.estorba(o.tipo), o.alt); if (t) return t } } finally { O.salvos = null } return '' },
  pasoZona() { const z = this.zona_; if (!z) return; if (this.armando !== 'galpon' || this.conParte) return this.dejarZona(); const p = this.apunta(); if (p) z.c = [Math.floor(p.x / CELDA), Math.floor(p.z / CELDA)]; if (z.L) { if (z.L.some((o) => !this.obra.lista.includes(o))) return this.dejarZona(); const c = z.c.join(); if (c !== z.k || this.reloj - z.t > 0.3) { z.k = c; z.t = this.reloj; z.no = this.trabaZona(z.L, ...this.corre(z)) } } },
  clicZona(b) { const z = this.zona_; if (b === 2) { this.son.boton(); return this.dejarZona() } if (b !== 0) return; if (!z.L) return this.marcarZona(); const [di, dk] = this.corre(z); if (!di && !dk) return this.son.no(); if (z.no) { this.son.no(); return this.ui.aviso(z.no, true) } this.dejarZona(); this.moverZona(z.a[0], z.a[1], z.b[0], z.b[1], z.y, di, dk) },
  moverZona(...v) {
    const [a, b, c, d, y, di, dk] = v.map((n, i) => (i === 4 ? n : Math.round(n))), O = this.obra, L = this.enZona(a, b, c, d, y), no = L.length ? this.trabaZona(L, di, dk) : 'Ahí ya no hay nada'; if (no) { this.son.no(); this.ui.aviso(no, true); return false }
    const D = L.map((o) => [O.dato(o), o.turno, claveDe(o)]), va = new Map(), nada = O.salvo; O.junta = true; try { for (const o of L) O.quitar(o); for (const [q, turno, k] of D) { const n = O.poner(q[0], q[1] + di, q[2] + dk, q[3], q[4], q[5], q[6]); n.turno = turno; va.set(k, claveDe(n)) } } finally { O.junta = false; O.salvo = nada; O.unir() }
    for (const o of this.brazos.lista) for (const k of ['saca', 'deja']) if (va.has(o[k])) o[k] = va.get(o[k]); this.anotar({ zona: [a + di, b + dk, c + di, d + dk, y, -di, -dk] }); this.son.martillo(); this.sucio = true; this.ui.aviso(L.length > 1 ? `Se movieron ${L.length} piezas` : 'Se movió la pieza', true); return true
  },

  // ---------- Taladro ----------
  /** Lo lleva hasta el fondo de lo que cavó, con lo que tiene adentro */
  adelantar(o) {
    const Mi = this.tendido, [dx, dz] = DIR[o?.r ?? 0]; if (o?.tipo !== 'taladro' || o.mueve) return; let q = null; for (let n = Math.floor((o.avance + 0.2) / TRAMO); n > 0 && !q; n--) { const i = o.i + dx * n, k = o.k + dz * n, y = Mi.suelo((i + 0.5) * TRAMO, (k + 0.5) * TRAMO, o.y); if (y === null || y === undefined || Math.abs(y - o.y) > 1.5 || Mi.en(i, k, y, 0.7)) continue; const l = Mi.lugar('taladro', i, k, y, null, this.entorno); if (!l.no) q = l }
    if (!q) { this.son.no(); return this.ui.aviso(o.avance < TRAMO ? 'Todavía no cavó lo suficiente para correrlo' : 'Adelante no hay lugar para apoyarlo', true) } const d = Mi.dato(o), r = o.r, pag = o.pagado, m = Math.round(Math.hypot((q.i - o.i) * TRAMO, (q.k - o.k) * TRAMO)); Mi.quitar(o); const n = Mi.poner('taladro', q.i, q.k, q.y, r, pag, { L: d.L, resto: d.resto, lado: d.lado }); this.mallas.actualizar(); this.revisar = 2; this.sucio = true; this.son.martillo(); this.ui.aviso(`El taladro avanzó ${m} m${n.salidas?.length || n.baja ? '' : '. Ahora no tiene salida: ponele una vía o una cinta al lado'}`, true)
  },

  /** Para dónde se corre al terminar: 1 derecha, -1 izquierda, 0 queda fijo */
  ladoTaladro(o, n) {
    if (o?.tipo !== 'taladro') return; const Mi = this.tendido; if (!Mi.enLinea(o)) { this.son.no(); return this.ui.aviso('Se corre solo cuando tiene una vía o una cinta pegada', true) } o.lado = Math.sign(n) || 0; o.trabaL = undefined; this.sucio = true; this.son.boton()
    const q = o.lado && Mi.seguido(o, o.lado); this.ui.aviso(o.lado ? `Al terminar se corre a la ${o.lado > 0 ? 'derecha' : 'izquierda'}${q.no ? '. Ahora no puede: ' + q.no : ''}` : 'Queda fijo en este lugar', true)
  },
  /** Qué da una mena con los taladros de ahora */
  deMena(m) { return `Mena infinita de ${MINERALES[m.t].nombre}: ${porMinuto(m.t, this.tendido.D).toLocaleString('es-AR', { maximumFractionDigits: 1 })} por minuto` },
  menaMirada() { const { o, d } = this.ojo(), t = this.terreno.rayo(o, d, 4.6), m = t && this.tendido.menas.cerca(t.p.x, t.p.y, t.p.z, 1.4); return m && this.tendido.menas.vista(m) && !this.tendido.en(m.i, m.k, m.y) ? m : null },

  // ---------- Contenedores ----------
  nombrar(o, t) { if (!guarda(o?.tipo)) return; o.nom = String(t ?? '').replace(/\s+/g, ' ').trim().slice(0, 18); this.sucio = true },
  /** Qué minerales junta una empaquetadora. null: todos */
  empaca(o, L) { o.solo = L?.length ? [...L] : null; this.sucio = true },
  /** Qué hace una vagoneta al parar al lado: 0, lo decide sola; 1, carga; 2, descarga */
  usoDe(o, n) { if (!o?.rieles) return; o.uso = Math.round(n) || 0; this.tendido.unir(o); this.sucio = true },
  /** El mineral que se saca de un contenedor. null: cualquiera */
  sacaDe(o) { const t = this.elegidos?.get(o); return t && this.adentro(o)[t] ? t : null },
  /** Lo que hay adentro: { mineral: [pedazos, kg] } */
  adentro(o) { if (o.G) return o.G; const c = o.cuenta_; if (c && c.n === o.L.length && Math.abs(this.reloj - c.t) < 0.5) return c.G; const G = {}; for (const u of o.L) { const q = G[u.t] ||= [0, 0]; q[0]++; q[1] += u.kg } o.cuenta_ = { n: o.L.length, t: this.reloj, G }; return G },
  /** Abre la ventana de lo que se mira o se apunta */
  abrirDe(o) { const cual = esCinta(o) ? 'filtro' : ['grua', 'gruamina'].includes(o?.tipo) ? 'brazo' : guarda(o?.tipo) || o?.tipo === 'empaquetadora' ? 'deposito' : ''; if (!cual) { this.son.no(); return this.ui.aviso(o ? `Para ${nombreEn(o)} no hay nada que elegir` : 'Mirá una cinta, un contenedor o un brazo', true) } this.filtra = o; this.abrirBanco(cual) },

  // ---------- Seguir ----------
  rutas() { if (!this.armando || this.conParte) { this.son.no(); return this.ui.aviso(`Los recorridos se ven en el modo construcción: entrá con ${nombreTecla(this.op, 'KeyB')}`, true) } this.verRutas = !this.verRutas; this.guias.t = 0; this.son.boton(); this.ui.aviso(this.verRutas ? 'Recorridos: cada línea, de un color' : 'Recorridos ocultos', true) },
  marcar(p = this.jug.pies) { const m = this.marca; if (m && Math.hypot(m.x - p.x, m.z - p.z) < 3) { this.marca = null; this.ui.aviso('Se borró el punto marcado', true) } else { this.marca = { x: p.x, y: p.y, z: p.z }; this.ui.aviso('Punto marcado: seguilo con la brújula', true) } this.son.boton(); this.sucio = true },
  /** Señala lo que se está mirando, a la distancia que sea: lo ven todos los de la sala. Devuelve dónde quedó. */
  senalar() {
    const { o, d } = this.ojo(), a = this.f.rayo(o, d, 60, G.FIJO | G.CARRO | G.PIEZA | G.CARGA), b = o.y < 1 && this.terreno.rayo(o, d, 60), q = a && (!b || a.d < b.d) ? a : b; if (!q) { this.son.no(); this.ui.aviso('Apuntá a algo para señalarlo', true); return null }
    const p = [q.p.x, q.p.y, q.p.z]; this.verSenal('yo', '', p); this.juntos?.senalo?.(0, p); return p
  },
  /** nombre: quién lo hizo; vacío, uno mismo */
  verSenal(n, nombre, p) {
    if (!Array.isArray(p) || p.length < 3 || !p.slice(0, 3).every(Number.isFinite)) return; const v = new T.Vector3(p[0], p[1], p[2]), que = this.queHay(v); (this.senales ||= new Map()).set(n, { p: v, nombre, que, t: this.reloj }); const S = this.son
    if (!nombre) { S.boton(); return this.ui.aviso(que ? `Señalaste ${que}` : 'Señalaste ese lugar', true) } S.hallazgo(); const l = Math.round(v.distanceTo(this.jug.pose.p)); this.ui.aviso(`${nombre} señala ${que || 'un lugar'}${l > 2 ? `, a ${l} m` : ''}`)
  },
  /** Lo último que señaló otro, mientras dura: para la brújula y el mapa */
  senalada() { let u = null; for (const q of this.senales?.values() || []) if (q.nombre && this.reloj - q.t < SENAL && (!u || q.t > u.t)) u = q; return u && u.p },
  queHay(v) {
    const C = CELDA; for (const o of this.obra.lista) if (v.x > o.i * C - 0.1 && v.x < (o.i + o.w) * C + 0.1 && v.z > o.k * C - 0.1 && v.z < (o.k + o.h) * C + 0.1 && v.y > o.alt + 0.05 && v.y < o.alt + 2.2) return nombreEn(o)
    if (v.y > -1) return ''; for (const w of this.tendido.vagones) if (w.p.distanceTo(v) < 0.8) return nombreEn(w); for (const o of this.tendido.lista) if (Math.abs(v.x - o.x) < (o.tipo === 'contenedor' ? 0.85 : 0.5) && Math.abs(v.z - o.z) < (o.tipo === 'contenedor' ? 0.85 : 0.5) && v.y > o.y + 0.03 && v.y < o.y + 1.9) return nombreEn(o)
    const m = this.tendido.menas.cerca(v.x, v.y, v.z, 1.4); return m && this.tendido.menas.vista(m) ? `una mena de ${MINERALES[m.t].nombre}` : ''
  },
  anotarMeta(k) { this.meta = this.meta === k ? null : k; this.sucio = true; this.son.boton() },
  /** «Cobre → lingote de cobre: $ 2 → $ 6,5 el kilo» */
  receta(a, b, valor) { const p = (t) => valor({ t, kg: 1 }).toLocaleString('es-AR', { maximumFractionDigits: 1 }), n = MINERALES[a].nombre; return `${n[0].toUpperCase() + n.slice(1)} → ${MINERALES[b].nombre}: $ ${p(a)} → $ ${p(b)} el kilo` },
  nombreMeta() { return this.meta && RED[this.meta] ? RED[this.meta].nombre : '' }
}
