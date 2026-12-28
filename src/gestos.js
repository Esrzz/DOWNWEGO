// La rueda de gestos: con la rueda del mouse apretada se elige uno moviendo el mouse y se hace al soltarla. Soltar sin elegir lo cancela.
import { GESTOS } from './manos.js'
import { dibujoGesto } from './iconos.js'
const NOMBRES = { ok: 'Todo bien', senala: 'Señalar', saluda: 'Saludar' }, R = 132, R0 = 50, LEJOS = 74, MIN = 30 /* cuánto hay que mover el mouse para elegir */, HUECO = 0.035
/** Un gajo de la rueda: el del medio apunta hacia arriba */
const gajo = (i, n, r0, r1) => { const a = (i - 0.5) / n * 2 * Math.PI, b = (i + 0.5) / n * 2 * Math.PI, p = (r, g) => `${(Math.sin(g) * r).toFixed(1)} ${(-Math.cos(g) * r).toFixed(1)}`, h = HUECO, H = HUECO * r1 / r0; return `M${p(r1, a + h)}A${r1} ${r1} 0 0 1 ${p(r1, b - h)}L${p(r0, b - H)}A${r0} ${r0} 0 0 0 ${p(r0, a + H)}Z` }
export class RuedaGestos {
  constructor(juego) {
    this.J = juego; this.abierta = false; this.x = this.y = 0; this.cual = null; const d = this.d = document.createElement('div'), n = GESTOS.length; d.id = 'gestos'; d.hidden = true; d.setAttribute('role', 'status')
    d.innerHTML = `<svg viewBox="-140 -140 280 280" aria-hidden="true">${GESTOS.map((_, i) => `<path d="${gajo(i, n, R0, R)}"/>`).join('')}<circle r="4"/></svg>${GESTOS.map((g, i) => { const a = i / n * 2 * Math.PI, r = 95; return `<figure style="left:${140 + Math.sin(a) * r}px;top:${140 - Math.cos(a) * r}px"><img src="${dibujoGesto(g)}" alt="">${NOMBRES[g]}</figure>` }).join('')}`
    document.querySelector('#hud').append(d); this.L = [...d.querySelectorAll('path')]; this.F = [...d.querySelectorAll('figure')]; this.punto = d.querySelector('circle')
  }
  /** Con las manos en otra cosa no se puede */
  get puede() { const J = this.J, m = J.manos; return !!m && J.activo() && !J.armando && !J.zona_ && !J.guion && !J.viaja && !J.enMano && !J.pisos && !m.ocupada }
  abrir() { if (!this.puede || this.J.manos.gesto) return; this.abierta = true; this.x = this.y = 0; this.elegir(null); this.punto.setAttribute('transform', ''); this.d.hidden = false }
  mover(dx, dy) {
    this.x += dx; this.y += dy; const l = Math.hypot(this.x, this.y); if (l > LEJOS) { this.x *= LEJOS / l; this.y *= LEJOS / l } const n = GESTOS.length
    this.punto.setAttribute('transform', `translate(${(this.x * 0.5).toFixed(1)} ${(this.y * 0.5).toFixed(1)})`); this.elegir(l < MIN ? null : (Math.round(Math.atan2(this.x, -this.y) / (2 * Math.PI) * n) + n) % n)
  }
  elegir(i) { if (i === this.cual) return; this.cual = i; this.L.forEach((p, k) => p.classList.toggle('si', k === i)); this.F.forEach((p, k) => p.classList.toggle('si', k === i)); if (i !== null) this.J.son.boton() }
  /** Se soltó la rueda: hace lo elegido */
  soltar() { if (!this.abierta) return; const i = this.cual; this.cerrar(); if (i !== null) this.J.hacerGesto(GESTOS[i]) }
  cerrar() { if (!this.abierta) return; this.abierta = false; this.cual = null; this.d.hidden = true }
  /** Un menú, un golpe, armar o agarrar algo la cierran sin hacer nada */
  cuadro() { if (this.abierta && !this.puede) this.cerrar() }
}
