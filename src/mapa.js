// Mapa de lo cavado, visto desde arriba, y brújula. El norte es -z.
import { H, NX, NY, NZ, OX, OY, OZ, TR, CX, CY } from './terreno.js'
import { MUNDO, TUNEL, OBRA, MINERALES } from './datos.js'
import { lim } from './ruido.js'
import { bajada } from './zonas.js'
const CERCA = 2.2, G = 180 / Math.PI
/** Dibujos de 20 x 20 que comparten la brújula y el mapa */
export const ICONOS = { galpon: ['M3 9.5 10 3l7 6.5V17H3Z', '#f2c873'], carro: ['M2.5 5h15l-2 7.5h-11ZM6.5 13.2a2.1 2.1 0 1 0 .01 0M13.5 13.2a2.1 2.1 0 1 0 .01 0', '#a9c4d8'], marca: ['M10 1.500a6 6 0 0 1 6 6c0 4.200-6 11-6 11s-6-6.800-6-11a6 6 0 0 1 6-6Z', '#ff7b6b'], antorcha: ['M10 1.5c3.5 3.8 4.6 5.6 4.6 8A4.6 4.6 0 0 1 10 14a4.6 4.6 0 0 1-4.6-4.5C5.4 7 8 6 10 1.5ZM9 15h2v4H9Z', '#ff9d47'], senal: ['M10 18 3 8h4.500V2h5v6H17Z', '#7fe3ff'] }
export const icono = (k) => `<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="${ICONOS[k][0]}" fill="${ICONOS[k][1]}"/></svg>`

export class Mapa {
  constructor(j, lienzo, tira) {
    this.j = j; this.c = lienzo; this.x = lienzo.getContext('2d'); this.zoom = 14; this.cx = this.cz = 0; this.capa = document.createElement('canvas'); this.capa.width = NX; this.capa.height = NZ
    let a = null, m = null; lienzo.addEventListener('pointerdown', (e) => { a = [e.clientX, e.clientY]; m = [...a]; lienzo.setPointerCapture(e.pointerId) }); lienzo.addEventListener('pointermove', (e) => { if (!a) return; this.cx -= (e.clientX - a[0]) / this.zoom; this.cz -= (e.clientY - a[1]) / this.zoom; a = [e.clientX, e.clientY]; this.dibujar() }); lienzo.addEventListener('pointerup', (e) => { if (m && Math.hypot(e.clientX - m[0], e.clientY - m[1]) < 5) this.tocar(e) }); for (const n of ['pointerup', 'pointercancel']) lienzo.addEventListener(n, () => { a = m = null })
    lienzo.addEventListener('wheel', (e) => { this.zoom = lim(this.zoom * (e.deltaY > 0 ? 0.85 : 1.18), 3, 60); this.dibujar() }, { passive: true })
    this.marcas = Object.entries({ N: 0, E: -Math.PI / 2, S: Math.PI, O: Math.PI / 2 }).map(([t, g]) => ({ e: this.marca(tira, t), g })); for (const k in ICONOS) this.marcas.push({ e: this.marca(tira, icono(k), k), k })
  }
  marca(tira, html, k) { const e = document.createElement('span'); e.innerHTML = html; if (k) e.className = 'ic'; tira.append(e); return e }
  /** Dónde está cada cosa que vale la pena señalar; null si está al lado o la lleva encima */
  lugares() { const { carro: c, ant, jug } = this.j, p = jug.pose.p; return { senal: this.j.senalada(), marca: this.j.marca && Math.hypot(this.j.marca.x - p.x, this.j.marca.z - p.z) > 2.5 ? this.j.marca : null, galpon: p.y > -1 ? null : { x: this.j.elev.cx, y: 0, z: 0 }, carro: c && !c.tirando && c.pose.p.distanceTo(p) > 2.5 ? c.pose.p : null, antorcha: ant.lleva || ant.vendida || ant.pos.distanceTo(p) < 2.5 ? null : ant.pos } }
  /** Corre las marcas de la brújula según hacia dónde se mira */
  brujula() {
    const { jug } = this.j, p = jug.pose.p, L = this.lugares()
    for (const m of this.marcas) {
      const q = m.k && L[m.k]; let g = m.k ? (q ? Math.atan2(-(q.x - p.x), -(q.z - p.z)) : null) : m.g, x = null; if (g !== null) { g = (jug.giro - g) * G; g = ((g % 360) + 540) % 360 - 180; if (m.k) g = lim(g, -76, 76); if (Math.abs(g) < 80) x = Math.round(g * 20) / 10 }
      if (m.x === x) continue; m.x = x; m.e.hidden = x === null; if (x !== null) { m.e.style.transform = `translateX(-50%) translateX(${x}px)`; m.e.style.opacity = lim((82 - Math.abs(g)) / 25, 0.35, 1) }
    }
  }
  abrir() { const p = this.j.jug.pose.p; this.cx = p.x; this.cz = p.z; this.piso = this.donde(); if (!this.piso) this.zoom = Math.max(this.zoom, 28); this.solapas(); this.leer(); this.dibujar() }
  /** El piso en el que se está: 0 es el galpón */
  donde() { return this.j.jug.pies.y > -1.4 ? 0 : this.j.pisoDe() + 1 }
  solapas() {
    const c = document.querySelector('#mapa-pisos'), L = this.j.elev.L; c.replaceChildren(...L.map((_, n) => { const b = document.createElement('button'); b.textContent = n ? `Piso ${n}` : 'Galpón'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', n === this.piso); b.onclick = () => { this.piso = n; if (!n) { const m = this.j.galpon.medidas; this.cx = (m.x0 + m.x1) / 2; this.cz = (m.z0 + m.z1) / 2; this.zoom = 28 } this.solapas(); this.leer(); this.dibujar() }; return b }))
  }
  /** Altura del piso que se mira, contada en la entrada: si es en el que se está, la del jugador */
  altura() { const J = this.j, P = J.jug.pies; return this.piso === undefined || this.piso === this.donde() ? [P.y, bajada(P.x, P.z)] : [J.elev.L[this.piso] ?? 0, bajada(J.elev.cx, 0)] }
  /** Un clic deja un punto marcado, o saca el que había ahí */
  tocar(e) { const r = this.c.getBoundingClientRect(), x = this.cx + (e.clientX - r.left - r.width / 2) / this.zoom * (this.c.clientWidth / r.width), z = this.cz + (e.clientY - r.top - r.height / 2) / this.zoom * (this.c.clientHeight / r.height), [y, b] = this.altura(); this.j.marcar({ x, z, y: this.piso ? y + b - bajada(x, z) : 0 }); this.dibujar() }
  /** Cuántas muestras abiertas tiene cada columna de cada trozo. Se cuenta de nuevo solo donde cambió la mina. tope: cuántos trozos como mucho; jugando se cuentan de a pocos, así abrir el mapa no traba. */
  contar(tope = Infinity) {
    const t = this.j.terreno, v = t.v, F = this.F ||= new Uint8Array(NX * CY * NZ), NXY = NX * NY
    for (const c of t.nuevos) { if (!tope--) break; t.nuevos.delete(c); const x = (c % CX) * TR, y = ((c / CX) | 0) % CY, z = ((c / (CX * CY)) | 0) * TR; for (let k = z; k < z + TR; k++) for (let i = x; i < x + TR; i++) { let s = 0; for (let q = y * TR, h = Math.min(NY - 1, q + TR), n = i + NX * q + NXY * k; q < h; q++, n += NX) if (v[n] > 0) s++; F[i + NX * (y + CY * k)] = s } }
    return F
  }
  /** Mira cada columna de la mina: qué hay abierto cerca de la altura del jugador y qué más arriba o más abajo */
  leer() {
    const v = this.j.terreno.v, [y0, baja] = this.altura(), x = this.capa.getContext('2d'), im = x.createImageData(NX, NZ), D = im.data
    const NXY = NX * NY, A = new Uint16Array(NX * 3), F = this.contar() // por columna: abajo, acá, arriba
    for (let k = 0; k < NZ; k++) {
      const y = y0 + (MUNDO.v > 5 ? baja - bajada(this.j.elev.cx, OZ + k * H) : 0) /* el piso baja a lo largo del túnel */, a = Math.max(0, Math.round((y - CERCA - OY) / H)), b = Math.round((y + 1.6 + CERCA - OY) / H); A.fill(0); for (let j = 0; j < CY; j++) {
        const q0 = j * TR, q1 = Math.min(NY - 2, q0 + TR - 1), e = q1 < a ? 0 : q0 > b ? 2 : -1; if (e >= 0) { for (let i = 0, n = NX * (j + CY * k); i < NX; i++, n++) A[i * 3 + e] += F[n]; continue }
        for (let q = q0; q <= q1; q++) { const e = q < a ? 0 : q > b ? 2 : 1; for (let i = 0, n = NX * q + NXY * k; i < NX; i++, n++) if (v[n] > 0) A[i * 3 + e]++ }
      }
      for (let i = 0; i < NX; i++) { const t = (i + NX * k) * 4, c = A[i * 3 + 1] > 1 ? [214, 164, 100, 255] : A[i * 3] > 1 ? [74, 92, 120, 235] : A[i * 3 + 2] > 1 ? [96, 72, 52, 235] : null; if (c) { D[t] = c[0]; D[t + 1] = c[1]; D[t + 2] = c[2]; D[t + 3] = c[3] } }
    }
    x.putImageData(im, 0, 0)
  }
  /** Lo que hay armado en el galpón, con su nombre */
  galpon(x, X, Z, z) {
    const O = this.j.obra; x.font = '600 11px Georgia, serif'; x.textAlign = 'center'; for (const o of O.lista) if (o.tipo === 'cinta') { x.globalAlpha = o.alt > 2 ? 0.5 : 1; x.fillStyle = '#c98a4a'; const a = X((o.i + 0.5) * 0.5), b = Z((o.k + 0.5) * 0.5), s = z * 0.5; x.fillRect(a - s * 0.42, b - s * 0.42, s * 0.84, s * 0.84); x.save(); x.translate(a, b); x.rotate(o.r * Math.PI / 2); x.fillStyle = '#2a1608'; x.beginPath(); x.moveTo(0, -s * 0.3); x.lineTo(s * 0.24, s * 0.2); x.lineTo(-s * 0.24, s * 0.2); x.fill(); x.restore() }
    x.globalAlpha = 1; for (const o of O.lista) if (o.tipo !== 'cinta') { const a = X(o.i * 0.5), b = Z(o.k * 0.5), w = o.w * 0.5 * z, h = o.h * 0.5 * z; x.fillStyle = { almacen: '#7fb08a', contgalpon: '#5f9a86', grua: '#e08a2a', montacargas: '#8fd07a', ventanilla: '#f2c873', entrega: '#d9a24a' }[o.tipo] || '#b9a3d8'; x.fillRect(a + 1, b + 1, w - 2, h - 2); if (z > 20) { const t = o.nom || OBRA[o.tipo].nombre; x.lineWidth = 3; x.strokeStyle = '#120c08'; x.strokeText(t, a + w / 2, b + h / 2 + 4); x.fillStyle = '#fff1d6'; x.fillText(t, a + w / 2, b + h / 2 + 4) } }
  }
  dibujar() {
    const c = this.c, x = this.x, r = Math.min(2, devicePixelRatio), W = c.clientWidth, A = c.clientHeight, z = this.zoom, j = this.j; if (!W) return; if (c.width !== Math.round(W * r)) { c.width = Math.round(W * r); c.height = Math.round(A * r) } x.setTransform(r, 0, 0, r, 0, 0)
    this.cx = lim(this.cx, OX, OX + NX * H); this.cz = lim(this.cz, OZ, OZ + NZ * H); const X = (q) => W / 2 + (q - this.cx) * z, Z = (q) => A / 2 + (q - this.cz) * z
    x.fillStyle = '#120c08'; x.fillRect(0, 0, W, A); x.strokeStyle = '#2a1d13'; x.lineWidth = 1; x.beginPath(); for (let q = Math.ceil(OX / 5) * 5; q <= OX + NX * H; q += 5) { x.moveTo(X(q), Z(OZ)); x.lineTo(X(q), Z(OZ + NZ * H)) } for (let q = Math.ceil(OZ / 5) * 5; q <= OZ + NZ * H; q += 5) { x.moveTo(X(OX), Z(q)); x.lineTo(X(OX + NX * H), Z(q)) } x.stroke()
    x.imageSmoothingEnabled = true; const casa = this.piso === 0; if (!casa) x.drawImage(this.capa, X(OX - H / 2), Z(OZ - H / 2), NX * H * z, NZ * H * z)
    if (MUNDO.v > 5 && !casa) { const { x0, x1, fondo, xc, zc, za, zb } = TUNEL; x.strokeStyle = '#57432f'; x.lineWidth = 2; x.beginPath(); for (const [a, b] of [[x1, zc], [x1, fondo], [x0, fondo], [x0, zb], [xc, za], [xc, zc]]) x.lineTo(X(a), Z(b)); x.closePath(); x.stroke() }
    const m = j.galpon.medidas; x.strokeStyle = ICONOS.galpon[1]; x.lineWidth = 2; x.setLineDash([6, 5]); x.strokeRect(X(m.x0), Z(m.z0), (m.x1 - m.x0) * z, (m.z1 - m.z0) * z); x.setLineDash([])
    const [ya, yb] = this.altura(), yo = ya + yb, cerca = (p) => !casa && Math.abs(p.y + bajada(p.x, p.z) - yo) < 4, te = j.tendido, L_ = 0.8 * z; if (!casa) for (const p of te.lista) { if (!cerca(p)) continue; x.fillStyle = { riel: '#b9c0c8', cintamina: '#c98a4a', taladro: '#ffd24a', automatico: '#ff9d2e', gruamina: '#e08a2a', contenedor: '#5f9a86', almacenmina: '#7fb08a' }[p.tipo]; const s = p.tipo === 'riel' ? 0.34 : p.tipo === 'taladro' || p.tipo === 'automatico' ? 0.9 : p.tipo === 'contenedor' ? 1.9 : p.G ? 0.9 : 0.55; x.fillRect(X(p.x) - L_ / 2 * (p.tipo === 'riel' ? 1 : s), Z(p.z) - L_ / 2 * s, L_ * (p.tipo === 'riel' ? 1 : s), L_ * s); if (p.tipo === 'riel') x.fillRect(X(p.x) - L_ / 2 * s, Z(p.z) - L_ / 2, L_ * s, L_) }
    if (!casa) for (const m of te.menas.L) { if (!cerca(m) || !te.menas.vista(m)) continue; const u = X(m.x), w = Z(m.z); x.beginPath(); x.moveTo(u, w - 7); x.lineTo(u + 6, w); x.lineTo(u, w + 7); x.lineTo(u - 6, w); x.closePath(); x.lineWidth = 2; x.strokeStyle = '#fff6df'; x.fillStyle = m.t === 1 ? '#7d8fc4' : MINERALES[m.t].color; x.fill(); x.stroke(); if (z > 7) { x.font = '600 11px Georgia, serif'; x.textAlign = m.s > 0 ? 'left' : 'right'; x.fillStyle = '#fff1d6'; x.fillText(MINERALES[m.t].nombre, u + m.s * 11, w + 4) } }
    x.fillStyle = '#ffe9a8'; for (const f of te.focos) { if (!cerca(f.p)) continue; x.beginPath(); x.arc(X(f.p.x), Z(f.p.z), 2.6, 0, 7); x.fill() } x.globalAlpha = 1; x.fillStyle = '#7fc4ff'; for (const w of te.vagones) { if (!cerca(w.p)) continue; x.beginPath(); x.arc(X(w.p.x), Z(w.p.z), 4, 0, 7); x.fill() }
    if (casa) this.galpon(x, X, Z, z); else for (const o of j.obra.cargas) { const u = X((o.i + 1) * 0.5), w = Z((o.k + 1) * 0.5); x.lineWidth = 2; x.strokeStyle = '#8fd07a'; x.strokeRect(u - z * 0.5, w - z * 0.5, z, z); x.fillStyle = '#8fd07a'; x.font = '600 11px Georgia, serif'; x.textAlign = 'center'; x.fillText('Carga', u, w + 4) }
    x.fillStyle = '#efe2c9'; for (const p of j.carbon.lista) if (p.cuerpo && (casa ? p.pose.p.y > -0.3 : cerca(p.pose.p))) { x.beginPath(); x.arc(X(p.pose.p.x), Z(p.pose.p.z), 2.2, 0, 7); x.fill() }
    x.fillStyle = '#ff9d47'; for (const q of j.pared.lista) { if (!(casa ? q.p.y > -0.3 : cerca(q.p))) continue; x.beginPath(); x.arc(X(q.p.x), Z(q.p.z), 3.4, 0, 7); x.fill() }
    x.strokeStyle = '#ff4326'; x.lineWidth = 3; for (const [o, e] of j.estados.L) if (e[0] === 2) { const g = o.tipo in OBRA, q = g ? j.obra.centro(o) : o.p || o; if (g !== casa || (!g && !cerca(q))) continue; x.beginPath(); x.arc(X(q.x), Z(q.z), Math.max(7, z * (g ? 0.45 : 0.6)), 0, 7); x.stroke() }
    x.font = '600 13px Georgia, serif'; x.textAlign = 'center'; const et_ = [], pon = (k, p, et) => { const [d, col] = ICONOS[k], u = lim(X(p.x), 16, W - 16), w = lim(Z(p.z), 16, A - 34); x.save(); x.translate(u - 11, w - 11); x.scale(1.1, 1.1); const f = new Path2D(d); x.lineWidth = 3; x.strokeStyle = '#120c08'; x.stroke(f); x.fillStyle = col; x.fill(f); x.restore(); let q = w + 24; while (et_.some((o) => Math.abs(o[0] - u) < 80 && Math.abs(o[1] - q) < 15)) q += 15; et_.push([u, q]); x.lineWidth = 3; x.strokeStyle = '#120c08'; x.strokeText(et, u, q); x.fillStyle = col; x.fillText(et, u, q) }
    const hondo = (p) => (p.y > -0.4 ? '' : ` ${Math.round(-p.y)} m`); if (!casa) pon('galpon', { x: (m.x0 + m.x1) / 2, z: m.z1 - 0.9 }, 'Galpón'); if (!j.ant.lleva && !j.ant.vendida) pon('antorcha', j.ant.pos, 'Antorcha' + hondo(j.ant.pos)); if (j.senalada()) pon('senal', j.senalada(), 'Señal'); if (j.marca) pon('marca', j.marca, 'Tu marca' + hondo(j.marca)); for (const c of j.carros) pon('carro', c.pose.p, 'Carro' + hondo(c.pose.p))
    const p = j.jug.pose.p; x.save(); if (this.piso !== undefined && this.piso !== this.donde()) x.globalAlpha = 0.4; x.translate(X(p.x), Z(p.z)); x.rotate(-j.jug.giro); x.beginPath(); x.moveTo(0, -12); x.lineTo(8, 9); x.lineTo(0, 5); x.lineTo(-8, 9); x.closePath(); x.lineWidth = 3; x.strokeStyle = '#120c08'; x.stroke(); x.fillStyle = '#fff6df'; x.fill(); x.restore()
    x.fillStyle = x.strokeStyle = '#cbb997'; x.lineWidth = 2; x.beginPath(); x.moveTo(18, A - 24); x.lineTo(18, A - 18); x.lineTo(18 + 5 * z, A - 18); x.lineTo(18 + 5 * z, A - 24); x.stroke(); x.fillText('5 m', 18 + 2.5 * z, A - 26); x.fillText('N', W - 24, 40); x.beginPath(); x.moveTo(W - 24, 10); x.lineTo(W - 18, 25); x.lineTo(W - 30, 25); x.fill()
  }
}
