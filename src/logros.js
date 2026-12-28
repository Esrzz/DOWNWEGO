// Logros y cuentas de la mina. `cu` son las cuentas de la partida; `e`, las mejoras. Los logros no dan nada: quedan en la oficina.
import { MINERALES } from './datos.js'
const saco = (cu, t) => cu.sacos?.[t] || 0, VETAS = Object.keys(MINERALES).filter((t) => MINERALES[t].vetas || t === '1')
const OBRAS = ['camino', 'usina', 'tren', 'joyeria', 'feria', 'monumento'], PIEDRAS = Object.keys(MINERALES).filter((t) => MINERALES[t].gema)
/** [clave, ícono, nombre, qué hay que hacer, cuánto va, cuánto hace falta] */
export const LOGROS = [
  ['venta', 'venta', 'Primera venta', 'Vendé un mineral en la ventanilla', (cu) => cu.ventas, 1],
  ['pico', 'pico', 'Con pico propio', 'Comprá el pico', (cu, e) => e.pico, 1],
  ['palas', 'pala', 'Mil paladas', 'Cavá mil veces con la pala o el pico', (cu) => cu.paladas, 1000],
  ['carbon', 'punta', 'Manos negras', 'Sacá 100 pedazos de carbón', (cu) => saco(cu, 1), 100],
  ['oro', 'mina', 'Fiebre del oro', 'Sacá 50 pedazos de oro', (cu) => saco(cu, 5), 50],
  ['todos', 'vista', 'Coleccionista', 'Encontrá todos los minerales de la mina', (cu) => VETAS.filter((t) => saco(cu, t)).length, VETAS.length],
  ['piedras', 'pulidora', 'Ojo de joyero', 'Sacá 25 piedras preciosas', (cu) => PIEDRAS.reduce((a, t) => a + saco(cu, t), 0), 25],
  ['hondo', 'pozo', 'A media mina', 'Bajá a 20 metros', (cu) => cu.hondo, 20],
  ['fondo', 'linterna', 'Donde no llega nadie', 'Bajá a 39 metros', (cu) => cu.hondo, 39],
  ['carro', 'carro', 'Un kilómetro de soga', 'Tirá del carro mil metros', (cu) => cu.tirado, 1000],
  ['carga', 'montacargas', 'Sube solo', 'Que un elevador de carga suba lleno', (cu) => cu.cargas, 1],
  ['flota', 'plataforma', 'Cinco pozos', 'Armá cinco elevadores de carga', (cu) => cu.pozos, 5],
  ['taladro', 'taladro', 'Trabaja mientras mirás', 'Sacá 100 minerales con taladros', (cu) => cu.taladrado, 100],
  ['vias', 'rieles', 'Ferrocarril propio', 'Tené 60 rieles puestos en la mina', (cu) => cu.rieles, 60],
  ['lingote', 'horno', 'Primer lingote', 'Fundí un mineral en el horno', (cu) => cu.lingotes, 1],
  ['fundicion', 'horno', 'Fundición propia', 'Fundí 200 lingotes', (cu) => cu.lingotes, 200],
  ['joya', 'pulidora', 'Primera joya', 'Prensá y pulí una piedra preciosa', (cu) => cu.joyas, 1],
  ['joyas', 'prensa', 'Joyería del pueblo', 'Hacé 50 joyas', (cu) => cu.joyas, 50],
  ['mil', 'superficie', 'Mil en ventas', 'Ganá $ 1.000 vendiendo', (cu) => cu.ganado, 1000],
  ['jefe', 'oficina', 'El jefe de la mina', 'Ganá $ 25.000 vendiendo', (cu) => cu.ganado, 25000],
  ['millon', 'trato', 'El primer millón', 'Ganá $ 1.000.000 vendiendo', (cu) => cu.ganado, 1e6],
  ['magnate', 'fama', 'Magnate', 'Ganá $ 50.000.000 vendiendo', (cu) => cu.ganado, 5e7],
  ['opalo', 'joyeria', 'Corazón de fuego', 'Vendé 100 joyas de ópalo', (cu) => cu.vend?.[36], 100],
  ['obras', 'monumento', 'Quedó en la historia', 'Construí las seis grandes obras', (cu, e) => OBRAS.filter((k) => e[k] > 0).length, OBRAS.length]
].map(([k, ic, nombre, nota, va, meta]) => ({ k, ic, nombre, nota, va: (cu, e) => Math.min(meta, va(cu, e) || 0), meta }))
export const cumplido = (l, cu, e) => l.va(cu, e) >= l.meta - 1e-6
const n0 = (n) => Math.floor(n || 0).toLocaleString('es-AR')
/** Las cuentas que se leen en el escritorio */
export const cuentas = (cu) => { const h = Math.floor((cu.tiempo || 0) / 3600), m = Math.floor((cu.tiempo || 0) / 60) % 60; return [['Ganado en ventas', '$ ' + n0(cu.ganado)], ['Minerales vendidos', n0(cu.ventas)], ['Lingotes fundidos', n0(cu.lingotes)], ['Joyas hechas', n0(cu.joyas)], ['Paladas', n0(cu.paladas)], ['Lo más hondo', n0(cu.hondo) + ' m'], ['Tiempo en la mina', (h ? h + ' h ' : '') + m + ' min']] }
