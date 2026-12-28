// Mapa de lo cavado, visto desde arriba, y brújula. El norte es -z.
import { H, NX, NY, NZ, OX, OY, OZ, TR, CX, CY } from './terreno.js'
import { MUNDO, TUNEL } from './datos.js'
import { lim } from './ruido.js'
import { bajada } from './zonas.js'
const CERCA = 2.2, G = 180 / Math.PI
/** Dibujos de 20 x 20 que comparten la brújula y el mapa */
export const ICONOS = { galpon: ['M3 9.5 10 3l7 6.5V17H3Z', '#f2c873'], carro: ['M2.5 5h15l-2 7.5h-11ZM6.5 13.2a2.1 2.1 0 1 0 .01 0M13.5 13.2a2.1 2.1 0 1 0 .01 0', '#a9c4d8'], antorcha: ['M10 1.5c3.5 3.8 4.6 5.6 4.6 8A4.6 4.6 0 0 1 10 14a4.6 4.6 0 0 1-4.6-4.5C5.4 7 8 6 10 1.5ZM9 15h2v4H9Z', '#ff9d47'] }
export const icono = (k) => `<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="${ICONOS[k][0]}" fill="${ICONOS[k][1]}"/></svg>`

export class Mapa {
  constructor(j, lienzo, tira) {
    this.j = j; this.c = lienzo; this.x = lienzo.getContext('2d'); this.zoom = 14; this.cx = this.cz = 0; this.capa = document.createElement('canvas'); this.capa.width = NX; this.capa.height = NZ
    let a = null; lienzo.addEventListener('pointerdown', (e) => { a = [e.clientX, e.clientY]; lienzo.setPointerCapture(e.pointerId) }); lienzo.addEventListener('pointermove', (e) => { if (!a) return; this.cx -= (e.clientX - a[0]) / this.zoom; this.cz -= (e.clientY - a[1]) / this.zoom; a = [e.clientX, e.clientY]; this.dibujar() }); for (const n of ['pointerup', 'pointercancel']) lienzo.addEventListener(n, () => { a = null })
    lienzo.addEventListener('wheel', (e) => { this.zoom = lim(this.zoom * (e.deltaY > 0 ? 0.85 : 1.18), 3, 60); this.dibujar() }, { passive: true })
    this.marcas = Object.entries({ N: 0, E: -Math.PI / 2, S: Math.PI, O: Math.PI / 2 }).map(([t, g]) => ({ e: this.marca(tira, t), g })); for (const k in ICONOS) this.marcas.push({ e: this.marca(tira, icono(k), k), k })
  }
  marca(tira, html, k) { const e = document.createElement('span'); e.innerHTML = html; if (k) e.className = 'ic'; tira.append(e); return e }
  /** Dónde está cada cosa que vale la pena señalar; null si está al lado o la lleva encima */
  lugares() { const { carro: c, ant, jug } = this.j, p = jug.pose.p; return { galpon: p.y > -1 ? null : { x: this.j.elev.cx, y: 0, z: 0 }, carro: c && !c.tirando && c.pose.p.distanceTo(p) > 2.5 ? c.pose.p : null, antorcha: ant.lleva || ant.vendida || ant.pos.distanceTo(p) < 2.5 ? null : ant.pos } }
  /** Corre las marcas de la brújula según hacia dónde se mira */
  brujula() {
    const { jug } = this.j, p = jug.pose.p, L = this.lugares()
    for (const m of this.marcas) {
      const q = m.k && L[m.k]; let g = m.k ? (q ? Math.atan2(-(q.x - p.x), -(q.z - p.z)) : null) : m.g, x = null; if (g !== null) { g = (jug.giro - g) * G; g = ((g % 360) + 540) % 360 - 180; if (m.k) g = lim(g, -76, 76); if (Math.abs(g) < 80) x = Math.round(g * 20) / 10 }
      if (m.x === x) continue; m.x = x; m.e.hidden = x === null; if (x !== null) { m.e.style.transform = `translateX(-50%) translateX(${x}px)`; m.e.style.opacity = lim((82 - Math.abs(g)) / 25, 0.35, 1) }
    }
  }
  abrir() { const p = this.j.jug.pose.p; this.cx = p.x; this.cz = p.z; this.leer(); this.dibujar() }
  /** Cuántas muestras abiertas tiene cada columna de cada trozo. Se cuenta de nuevo solo donde cambió la mina. tope: cuántos trozos como mucho; jugando se cuentan de a pocos, así abrir el mapa no traba. */
  contar(tope = Infinity) {
    const t = this.j.terreno, v = t.v, F = this.F ||= new Uint8Array(NX * CY * NZ), NXY = NX * NY
    for (const c of t.nuevos) { if (!tope--) break; t.nuevos.delete(c); const x = (c % CX) * TR, y = ((c / CX) | 0) % CY, z = ((c / (CX * CY)) | 0) * TR; for (let k = z; k < z + TR; k++) for (let i = x; i < x + TR; i++) { let s = 0; for (let q = y * TR, h = Math.min(NY - 1, q + TR), n = i + NX * q + NXY * k; q < h; q++, n += NX) if (v[n] > 0) s++; F[i + NX * (y + CY * k)] = s } }
    return F
  }
  /** Mira cada columna de la mina: qué hay abierto cerca de la altura del jugador y qué más arriba o más abajo */
  leer() {
    const v = this.j.terreno.v, y0 = this.j.jug.pies.y, x = this.capa.getContext('2d'), im = x.createImageData(NX, NZ), D = im.data, P = this.j.jug.pies, baja = bajada(P.x, P.z)
    const NXY = NX * NY, A = new Uint16Array(NX * 3), F = this.contar() // por columna: abajo, acá, arriba
    for (let k = 0; k < NZ; k++) {
      const y = y0 + (MUNDO.v > 5 ? baja - bajada(P.x, OZ + k * H) : 0) /* el piso baja a lo largo del túnel */, a = Math.max(0, Math.round((y - CERCA - OY) / H)), b = Math.round((y + 1.6 + CERCA - OY) / H); A.fill(0); for (let j = 0; j < CY; j++) {
        const q0 = j * TR, q1 = Math.min(NY - 2, q0 + TR - 1), e = q1 < a ? 0 : q0 > b ? 2 : -1; if (e >= 0) { for (let i = 0, n = NX * (j + CY * k); i < NX; i++, n++) A[i * 3 + e] += F[n]; continue }
        for (let q = q0; q <= q1; q++) { const e = q < a ? 0 : q > b ? 2 : 1; for (let i = 0, n = NX * q + NXY * k; i < NX; i++, n++) if (v[n] > 0) A[i * 3 + e]++ }
      }
      for (let i = 0; i < NX; i++) { const t = (i + NX * k) * 4, c = A[i * 3 + 1] > 1 ? [214, 164, 100, 255] : A[i * 3] > 1 ? [74, 92, 120, 235] : A[i * 3 + 2] > 1 ? [96, 72, 52, 235] : null; if (c) { D[t] = c[0]; D[t + 1] = c[1]; D[t + 2] = c[2]; D[t + 3] = c[3] } }
    }
    x.putImageData(im, 0, 0)
  }
  dibujar() {
    const c = this.c, x = this.x, r = Math.min(2, devicePixelRatio), W = c.clientWidth, A = c.clientHeight, z = this.zoom, j = this.j; if (!W) return; if (c.width !== Math.round(W * r)) { c.width = Math.round(W * r); c.height = Math.round(A * r) } x.setTransform(r, 0, 0, r, 0, 0)
    this.cx = lim(this.cx, OX, OX + NX * H); this.cz = lim(this.cz, OZ, OZ + NZ * H); const X = (q) => W / 2 + (q - this.cx) * z, Z = (q) => A / 2 + (q - this.cz) * z
    x.fillStyle = '#120c08'; x.fillRect(0, 0, W, A); x.strokeStyle = '#2a1d13'; x.lineWidth = 1; x.beginPath(); for (let q = Math.ceil(OX / 5) * 5; q <= OX + NX * H; q += 5) { x.moveTo(X(q), Z(OZ)); x.lineTo(X(q), Z(OZ + NZ * H)) } for (let q = Math.ceil(OZ / 5) * 5; q <= OZ + NZ * H; q += 5) { x.moveTo(X(OX), Z(q)); x.lineTo(X(OX + NX * H), Z(q)) } x.stroke()
    x.imageSmoothingEnabled = true; x.drawImage(this.capa, X(OX - H / 2), Z(OZ - H / 2), NX * H * z, NZ * H * z)
    if (MUNDO.v > 5) { const { x0, x1, fondo, xc, zc, za, zb } = TUNEL; x.strokeStyle = '#57432f'; x.lineWidth = 2; x.beginPath(); for (const [a, b] of [[x1, zc], [x1, fondo], [x0, fondo], [x0, zb], [xc, za], [xc, zc]]) x.lineTo(X(a), Z(b)); x.closePath(); x.stroke() }
    const m = j.galpon.medidas; x.strokeStyle = ICONOS.galpon[1]; x.lineWidth = 2; x.setLineDash([6, 5]); x.strokeRect(X(m.x0), Z(m.z0), (m.x1 - m.x0) * z, (m.z1 - m.z0) * z); x.setLineDash([])
    const J_ = j.jug.pies, yo = J_.y + bajada(J_.x, J_.z), cerca = (p) => Math.abs(p.y + bajada(p.x, p.z) - yo) < 4, te = j.tendido, L_ = 0.8 * z; for (const p of te.lista) { x.globalAlpha = cerca(p) ? 1 : 0.35; x.fillStyle = { riel: '#b9c0c8', cintamina: '#c98a4a', taladro: '#ffd24a', gruamina: '#e08a2a', contenedor: '#7fb08a' }[p.tipo]; const s = p.tipo === 'riel' ? 0.34 : p.tipo === 'taladro' ? 0.9 : p.tipo === 'contenedor' ? 1.9 : 0.55; x.fillRect(X(p.x) - L_ / 2 * (p.tipo === 'riel' ? 1 : s), Z(p.z) - L_ / 2 * s, L_ * (p.tipo === 'riel' ? 1 : s), L_ * s); if (p.tipo === 'riel') x.fillRect(X(p.x) - L_ / 2 * s, Z(p.z) - L_ / 2, L_ * s, L_) }
    x.fillStyle = '#ffe9a8'; for (const f of te.focos) { x.globalAlpha = cerca(f.p) ? 1 : 0.35; x.beginPath(); x.arc(X(f.p.x), Z(f.p.z), 2.6, 0, 7); x.fill() } x.globalAlpha = 1; x.fillStyle = '#7fc4ff'; for (const w of te.vagones) { x.beginPath(); x.arc(X(w.p.x), Z(w.p.z), 4, 0, 7); x.fill() }
    for (const o of j.obra.cargas) { const u = X((o.i + 1) * 0.5), w = Z((o.k + 1) * 0.5); x.lineWidth = 2; x.strokeStyle = '#8fd07a'; x.strokeRect(u - z * 0.5, w - z * 0.5, z, z); x.fillStyle = '#8fd07a'; x.font = '600 11px Georgia, serif'; x.textAlign = 'center'; x.fillText('Carga', u, w + 4) }
    x.fillStyle = '#efe2c9'; for (const p of j.carbon.lista) if (p.cuerpo && p.pose.p.y < -0.3) { x.beginPath(); x.arc(X(p.pose.p.x), Z(p.pose.p.z), 2.2, 0, 7); x.fill() }
    x.fillStyle = '#ff9d47'; for (const q of j.pared.lista) { x.beginPath(); x.arc(X(q.p.x), Z(q.p.z), 3.4, 0, 7); x.fill() }
    x.font = '600 13px Georgia, serif'; x.textAlign = 'center'; const et_ = [], pon = (k, p, et) => { const [d, col] = ICONOS[k], u = lim(X(p.x), 16, W - 16), w = lim(Z(p.z), 16, A - 34); x.save(); x.translate(u - 11, w - 11); x.scale(1.1, 1.1); const f = new Path2D(d); x.lineWidth = 3; x.strokeStyle = '#120c08'; x.stroke(f); x.fillStyle = col; x.fill(f); x.restore(); let q = w + 24; while (et_.some((o) => Math.abs(o[0] - u) < 80 && Math.abs(o[1] - q) < 15)) q += 15; et_.push([u, q]); x.lineWidth = 3; x.strokeStyle = '#120c08'; x.strokeText(et, u, q); x.fillStyle = col; x.fillText(et, u, q) }
    const hondo = (p) => (p.y > -0.4 ? '' : ` ${Math.round(-p.y)} m`); pon('galpon', { x: (m.x0 + m.x1) / 2, z: m.z1 - 0.9 }, 'Galpón'); if (!j.ant.lleva && !j.ant.vendida) pon('antorcha', j.ant.pos, 'Antorcha' + hondo(j.ant.pos)); for (const c of j.carros) pon('carro', c.pose.p, 'Carro' + hondo(c.pose.p))
    const p = j.jug.pose.p; x.save(); x.translate(X(p.x), Z(p.z)); x.rotate(-j.jug.giro); x.beginPath(); x.moveTo(0, -12); x.lineTo(8, 9); x.lineTo(0, 5); x.lineTo(-8, 9); x.closePath(); x.lineWidth = 3; x.strokeStyle = '#120c08'; x.stroke(); x.fillStyle = '#fff6df'; x.fill(); x.restore()
    x.fillStyle = x.strokeStyle = '#cbb997'; x.lineWidth = 2; x.beginPath(); x.moveTo(18, A - 24); x.lineTo(18, A - 18); x.lineTo(18 + 5 * z, A - 18); x.lineTo(18 + 5 * z, A - 24); x.stroke(); x.fillText('5 m', 18 + 2.5 * z, A - 26); x.fillText('N', W - 24, 40); x.beginPath(); x.moveTo(W - 24, 10); x.lineTo(W - 18, 25); x.lineTo(W - 30, 25); x.fill()
  }
}
