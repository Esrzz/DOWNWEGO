// El manual: una hoja con los minerales de la mina, cuánto se paga cada uno y cuánto ya trabajado. Los que todavía no se sacaron quedan en sombra.
import { MINERALES, RECETAS, trato, terminado, joyeria } from './datos.js'
import { dibujoMineral } from './iconos.js'

/** Del más barato al más caro */
const LISTA = Object.keys(RECETAS).filter((m) => m !== 'pulidora').flatMap((m) => Object.keys(RECETAS[m]).map(Number)).concat(1).sort((a, b) => MINERALES[a].precio - MINERALES[b].precio)
/** En qué se convierte un mineral: [el del compactador, el horno o la prensa, el de la pulidora] */
const pasos = (t) => { const a = RECETAS.compactador[t] || RECETAS.horno[t] || RECETAS.prensa[t]; return [a, RECETAS.pulidora[a]] }
const crear = (t, clase, texto) => { const e = document.createElement(t); if (clase) e.className = clase; if (texto !== undefined) e.textContent = texto; return e }
const plata = (n) => '$ ' + n.toLocaleString('es-AR', { maximumFractionDigits: 1 })

/** Dibujos de cómo se arma cada conexión, vistos desde arriba */
const P = { cinta: (x, y, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r})"><rect x="-13" y="-15" width="26" height="30" rx="2" fill="#8d5f36" stroke="#4d3118"/><path d="M0 9V-8M-6-2 0-9l6 7" fill="none" stroke="#fff1d0" stroke-width="3"/></g>`, caja: (x, y, t, c = '#5f8d6b', w = 46, h = 46) => `<g transform="translate(${x} ${y})"><rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="3" fill="${c}" stroke="#2f2114"/><text y="4" text-anchor="middle" font-size="11" fill="#fff8e8">${t}</text></g>`, riel: (x, y) => `<g transform="translate(${x} ${y})" stroke="#4a3a2a"><path d="M-15-9V9M-5-9V9M5-9V9M15-9V9" stroke-width="4" stroke="#8a6238"/><path d="M-18-6H18M-18 6H18" stroke-width="2.500"/></g>` }
const CONECTA = [
  ['Sacar de un almacén o un container', 'La cinta nace pegada y sale derecho para afuera. Con clic derecho elegís qué lleva.', P.caja(34, 45, 'Cont.') + P.cinta(75, 45, 90) + P.cinta(107, 45, 90) + P.cinta(139, 45, 90)],
  ['Entregar en una máquina', 'La punta de la cinta tiene que apuntar a la máquina. Si termina pegada al costado, dobla sola.', P.cinta(24, 45, 90) + P.cinta(56, 45, 90) + P.cinta(88, 45, 90) + P.caja(132, 45, 'Horno', '#a5512f')],
  ['Vender por paquete', 'La empaquetadora junta 20 del mismo mineral, y podés elegir cuáles. Podés armar dos y, con mejoras, hasta cuatro. El paquete vale más, y se vende solo en la entrega de paquetes: entran dos.', P.cinta(18, 45, 90) + P.caja(56, 45, 'Empaq.', '#a5512f', 40, 38) + P.cinta(94, 45, 90) + P.caja(138, 45, 'Entrega', '#4f8a4a', 50, 50)],
  ['Separar por el costado', 'Lo que marcás en el filtro sale para el costado, si hay algo que lo reciba. Lo demás sigue.', P.cinta(24, 60, 90) + P.cinta(56, 60, 90) + P.cinta(88, 60, 90) + P.cinta(120, 60, 90) + P.cinta(56, 27, 0) + '<text x="78" y="30" font-size="11" fill="#5c3412">Oro</text>'],
  ['Repartir en varios caminos', 'Con la tecla de forma, la cinta se hace en F, en T o en +. Elegís el camino principal o que vaya uno a cada uno.', P.cinta(40, 45, 90) + P.cinta(74, 45, 90) + P.cinta(74, 14, 0) + P.cinta(74, 76, 180) + P.cinta(108, 45, 90)],
  ['Taladro y vía', 'El taladro entrega atrás y a los costados. La vagoneta para al lado, se llena y se va.', P.caja(84, 26, 'Taladro', '#b9801f', 58, 30) + P.riel(40, 62) + P.riel(76, 62) + P.riel(112, 62) + P.riel(148, 62) + P.caja(76, 62, '', '#5a7f9d', 24, 16)],
  ['Taladro secuencial', 'Al terminar su túnel se corre solo al costado, si la vía o la cinta sigue. Si hay otro taladro, lo pasa por encima. Con clic derecho elegís para qué lado; la flecha verde lo marca.', P.caja(48, 26, 'Taladro', '#b9801f', 58, 30) + '<path d="M84 26h34M110 18l9 8-9 8" fill="none" stroke="#2f9a4a" stroke-width="5"/>' + P.cinta(30, 64, 90) + P.cinta(62, 64, 90) + P.cinta(94, 64, 90) + P.cinta(126, 64, 90)],
  ['Taladro automático', 'Va contra una mena brillante de la pared de roca madre. No se mueve, y la mena no se acaba nunca. Entrega igual que el otro.', '<rect x="140" y="4" width="26" height="82" fill="#57504a"/><path d="M142 30l-14 8 14 5zM142 41l-18 6 18 6zM142 52l-13 7 13 3z" fill="#5fb8d8" stroke="#2c6d86"/>' + P.caja(92, 45, 'Autom.', '#d8892a', 52, 34) + P.cinta(48, 45, 270) + P.cinta(18, 45, 270)],
  ['Descargar una vagoneta', 'En un container, en una cinta pegada a la vía o en un elevador de carga. En un container podés elegir si ahí carga o descarga.', P.riel(30, 62) + P.riel(66, 62) + P.riel(102, 62) + P.riel(138, 62) + P.caja(50, 25, 'Cont.', '#5f8d6b', 50, 34) + P.caja(120, 25, 'Elev.', '#4f8a4a', 50, 34)],
  ['Subir al galpón', 'Una cinta, una vía o un taladro pegados al elevador de carga lo llenan. Arriba, una cinta que nace pegada lo vacía.', P.cinta(30, 45, 90) + P.cinta(62, 45, 90) + P.caja(100, 45, 'Elev.', '#4f8a4a') + P.cinta(141, 45, 90)],
  ['Brazo de carga', 'Saca de lo que tiene atrás y deja en lo que tiene adelante. Con clic derecho lo cambiás.', P.caja(30, 45, 'Saca') + P.caja(85, 45, 'Brazo', '#b9801f', 38, 38) + P.caja(140, 45, 'Deja') + '<path d="M54 45h9M106 45h9" stroke="#5c3412" stroke-width="3"/>']
]
export function pintarManual(j) {
  const con = document.querySelector('#man-conecta'); if (!con.children.length) for (const [t, d, s] of CONECTA) { const f = crear('figure'); f.innerHTML = `<svg viewBox="0 0 170 90" aria-hidden="true">${s}</svg>`; const c = crear('figcaption'); c.append(crear('b', '', t), crear('span', '', d)); f.append(c); con.append(f) }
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
