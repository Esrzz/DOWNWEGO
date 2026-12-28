// El manual: una hoja con los minerales de la mina, cuánto se paga cada uno y cuánto ya trabajado. Los que todavía no se sacaron quedan en sombra.
import { MINERALES, RECETAS, trato, terminado, joyeria } from './datos.js'
import { dibujoMineral } from './iconos.js'

/** Del más barato al más caro */
const LISTA = Object.keys(RECETAS).filter((m) => m !== 'pulidora').flatMap((m) => Object.keys(RECETAS[m]).map(Number)).concat(1).sort((a, b) => MINERALES[a].precio - MINERALES[b].precio)
/** En qué se convierte un mineral: [el del compactador, el horno o la prensa, el de la pulidora] */
const pasos = (t) => { const a = RECETAS.compactador[t] || RECETAS.horno[t] || RECETAS.prensa[t]; return [a, RECETAS.pulidora[a]] }
const crear = (t, clase, texto) => { const e = document.createElement(t); if (clase) e.className = clase; if (texto !== undefined) e.textContent = texto; return e }
const plata = (n) => '$ ' + n.toLocaleString('es-AR', { maximumFractionDigits: 1 })

export function pintarManual(j) {
  const filas = document.querySelector('#man-filas'), k = trato(j.e), conocido = (t) => [t, ...pasos(t)].some((q) => q && (j.cu.sacos?.[q] > 0 || j.mochila.some((u) => u.t === q)))
  const celda = (t, si) => {
    const td = crear('td'); if (!t) { td.append(crear('span', 'no', '—')); return td }
    const q = MINERALES[t], img = crear('img'); img.src = dibujoMineral(t); img.alt = ''; td.title = si ? q.nombre[0].toUpperCase() + q.nombre.slice(1) : 'Sin descubrir'; td.append(img, crear('b', '', si ? plata(q.precio * k * (q.forma ? terminado(j.e) : 1) * (q.forma === 'joya' ? joyeria(j.e) : 1)) : '?')); return td
  }
  let n = 0; filas.replaceChildren(...LISTA.map((t) => {
    const si = conocido(t), tr = crear('tr', si ? '' : 'sombra'), q = MINERALES[t]; if (si) n++
    tr.append(crear('th', '', si ? q.nombre : '???'), celda(t, si), ...pasos(t).map((p) => celda(p, si))); return tr
  }))
  document.querySelector('#man-dice').textContent = `Conocés ${n} de ${LISTA.length}. Precios por kilo${k > 1 || terminado(j.e) > 1 ? ', con tus mejoras' : ''}.`
}
