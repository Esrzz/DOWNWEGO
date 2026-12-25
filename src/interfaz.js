// Lo que se ve encima del juego: dinero, carga, avisos, banco de mejoras y pausa.
import { PALAS, PICOS, MOCHILAS, PISONES, CARROS } from './datos.js'
const $ = (q) => document.querySelector(q), kg = (n) => (Math.round(n * 10) / 10).toLocaleString('es-AR') + ' kg'
export class Interfaz {
  constructor(j) { this.j = j; this.cache = {}; $('#cerrar').onclick = () => j.cerrarBanco(); $('#jugar').onclick = () => j.jugar(); $('#nueva').onclick = () => { $('#confirmar').hidden = false; $('#nueva').hidden = true }; $('#no').onclick = () => { $('#confirmar').hidden = true; $('#nueva').hidden = false }; $('#si').onclick = () => j.nueva() }
  txt(q, t) { if (this.cache[q] !== t) { this.cache[q] = t; $(q).textContent = t } }
  ver(q, s) { if (this.cache['v' + q] !== s) { this.cache['v' + q] = s; $(q).hidden = !s } }
  hud() {
    const { e, carro, mochilaKg, manos } = this.j; this.txt('#dinero', '$ ' + Math.floor(e.dinero).toLocaleString('es-AR'))
    this.ver('#h-mochila', e.mochila > 0); if (e.mochila) this.txt('#mochila', kg(mochilaKg) + ' / ' + MOCHILAS[e.mochila].kg)
    this.ver('#h-carro', !!carro); if (carro) this.txt('#carga', kg(carro.kg))
    for (const [i, t] of ['pala', 'pico', 'pison'].entries()) { this.ver('#t' + (i + 1), t !== 'pison' || e.pison > 0); const c = manos.tipo === t; if (this.cache['c' + t] !== c) { this.cache['c' + t] = c; $('#t' + (i + 1)).classList.toggle('activa', c) } }
    this.txt('#t1 span', PALAS[e.pala].nombre); this.txt('#t2 span', PICOS[e.pico].nombre); this.txt('#t3 span', PISONES[e.pison].nombre)
  }
  indicar(lineas) { const h = lineas.map(([t, q]) => `<div><kbd>${t}</kbd>${q}</div>`).join(''); if (this.cache.ind !== h) { this.cache.ind = h; $('#indicar').innerHTML = h } }
  aviso(t) { const a = $('#aviso'); a.textContent = t; a.classList.remove('sale'); void a.offsetWidth; a.classList.add('sale') }
  /** Total de la venta en curso; se va cuando deja de sumar */
  ganancia(total) { const a = $('#sumas'); a.textContent = '+ $ ' + Math.round(total); a.classList.remove('suma'); clearTimeout(this.tSuma); this.tSuma = setTimeout(() => a.classList.add('suma'), 500) }
  inicio(si, sigue) { this.ver('#inicio', si); this.txt('#jugar', sigue ? 'Seguir' : 'Bajar a la mina'); this.ver('#nueva', !!sigue); this.ver('#confirmar', false) }
  banco() {
    const j = this.j, { e, carro } = j; $('#b-dinero').textContent = '$ ' + Math.floor(e.dinero).toLocaleString('es-AR'); const c = $('#lista'); c.innerHTML = ''
    const fila = (titulo, tiene, sig, nota, boton, precio, hacer, traba) => { const d = document.createElement('div'); d.className = 'fila'; const caro = precio > e.dinero; d.innerHTML = `<div><b></b><i></i><p></p></div>`; d.querySelector('b').textContent = sig; d.querySelector('i').textContent = titulo + (tiene ? ' · tenés: ' + tiene : ''); d.querySelector('p').textContent = traba || nota || ''; if (boton) { const b = document.createElement('button'); b.textContent = boton; b.disabled = !!traba || caro; b.onclick = hacer; d.append(b) } c.append(d) }
    const mejora = (k, titulo, L, corto) => { const n = e[k], s = L[n + 1], t = n || corto ? L[n].nombre : ''; s ? fila(titulo, t, s.nombre, s.nota, '$ ' + s.precio, s.precio, () => j.comprar(k)) : fila(titulo, '', L[n].nombre, 'No hay una mejor') }
    mejora('pala', 'Pala', PALAS, true); mejora('pico', 'Pico', PICOS, true); mejora('mochila', 'Mochila', MOCHILAS); mejora('pison', 'Reconstruir', PISONES)
    if (carro) { const cerca = j.carroEnGalpon(); fila('Tu carro', '', carro.d.nombre, 'Vendelo para poder comprar otro. El carbón que lleva queda en el piso.', 'Vender $ ' + carro.d.venta, 0, () => j.venderCarro(), cerca ? '' : 'Traelo al galpón para venderlo') }
    else CARROS.forEach((q, i) => fila('Carro', '', q.nombre, q.nota, '$ ' + q.precio, q.precio, () => j.comprarCarro(i)))
  }
  abrirBanco(si) { if (si) this.banco(); this.ver('#banco', si) }
  fps(t) { this.ver('#fps', !!t); if (t) this.txt('#fps', t) }
}
