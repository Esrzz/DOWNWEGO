// Números del juego: todo lo que se ajusta para equilibrar la progresión está acá.
// Lo que se saca con el pico. El número es el material en la mina: no cambiarlo, está en las partidas guardadas.
// golpes: daño que aguanta una veta. arriba y abajo: entre qué alturas aparece (m). vetas: cuántas. grosor (m). largo: manchones por veta.
export const MINERALES = {
  1: { nombre: 'carbón', precio: 1, dureza: 10, color: '#23242b' },
  3: { nombre: 'cobre', precio: 2, dureza: 10, color: '#b8693a', arriba: -5, abajo: -26, vetas: 150, grosor: 0.36, largo: 4 },
  4: { nombre: 'hierro', precio: 3, dureza: 14, color: '#8a4a38', arriba: -12, abajo: -37, vetas: 150, grosor: 0.38, largo: 4 },
  5: { nombre: 'oro', precio: 9, dureza: 12, color: '#e0a92e', arriba: -20, abajo: -37, vetas: 95, grosor: 0.23, largo: 4 },
  6: { nombre: 'amatista', precio: 22, dureza: 18, color: '#8d55c9', arriba: -28, abajo: -37, vetas: 60, grosor: 0.21, largo: 2 }
}

// radio: tamaño de la palada (m). tiempo: segundos por golpe.
export const PALAS = [
  { nombre: 'Pala gastada', radio: 0.37, tiempo: 0.72, metal: '#6d5a4c' },
  { nombre: 'Pala de hierro', radio: 0.45, tiempo: 0.64, precio: 45, metal: '#7d8086', nota: 'Paladas más grandes y rápidas' },
  { nombre: 'Pala de acero', radio: 0.54, tiempo: 0.56, precio: 160, metal: '#a3adb8', nota: 'Abre un túnel en pocos golpes' },
  { nombre: 'Pala de minero', radio: 0.64, tiempo: 0.48, precio: 420, metal: '#c9a45c', nota: 'La hoja más ancha que hay' }
]
// golpe: daño al carbón. muesca: cuánto lo hunde cada golpe (m). quiebre: radio del pedazo que se parte.
export const PICOS = [
  { nombre: 'Pico oxidado', golpe: 1, muesca: 0.022, quiebre: 0.31, radio: 0.23, tiempo: 0.8, metal: '#75503c' },
  { nombre: 'Pico de hierro', golpe: 1.8, muesca: 0.032, quiebre: 0.34, radio: 0.26, tiempo: 0.7, precio: 70, metal: '#7d8086', nota: 'Seis golpes para partir una veta, en vez de diez' },
  { nombre: 'Pico de acero', golpe: 3.1, muesca: 0.045, quiebre: 0.39, radio: 0.3, tiempo: 0.6, precio: 220, metal: '#a3adb8', nota: 'Cuatro golpes para partir una veta' },
  { nombre: 'Pico templado', golpe: 5, muesca: 0.06, quiebre: 0.46, radio: 0.34, tiempo: 0.52, precio: 600, metal: '#c9a45c', nota: 'Dos golpes y saca más carbón' }
]
export const MOCHILAS = [
  { nombre: 'Sin mochila', kg: 0 },
  { nombre: 'Morral', kg: 12, precio: 40, nota: 'Carga 12 kg' },
  { nombre: 'Mochila de cuero', kg: 26, precio: 140, nota: 'Carga 26 kg' },
  { nombre: 'Mochila de minero', kg: 50, precio: 380, nota: 'Carga 50 kg' }
]
export const PISONES = [
  { nombre: 'Sin pisón' },
  { nombre: 'Pisón de relleno', radio: 0.42, tiempo: 0.6, precio: 90, metal: '#6b6560', nota: 'Reconstruye el terreno y lo alisa' },
  { nombre: 'Pisón pesado', radio: 0.62, tiempo: 0.48, precio: 260, metal: '#a3adb8', nota: 'Rellena y alisa zonas más grandes' }
]
// Empareja el piso para que ruede el carro. radio: medio ancho de cada pasada (m).
export const RASTRAS = [
  { nombre: 'Sin rastra' },
  { nombre: 'Rastra de nivelar', radio: 0.75, tiempo: 0.62, precio: 60, metal: '#6b6560', nota: 'Deja el piso parejo y hace rampas para el carro' },
  { nombre: 'Rastra ancha', radio: 1.15, tiempo: 0.52, precio: 240, metal: '#a3adb8', nota: 'Un camino completo en una sola pasada' }
]
/** Subida o bajada de las rampas: metros de alto por metro de largo */
export const PENDIENTE = 0.3
// Medidas de la caja por dentro (m). base: altura del piso de la caja. roce: con el suelo.
export const CARROS = [
  { modelo: 'trineo', nombre: 'Trineo de tablas', ancho: 0.6, alto: 0.26, largo: 0.82, base: 0.12, masa: 22, roce: 0.32, freno: 0.42, precio: 35, venta: 25, nota: 'Sin ruedas, se arrastra. Entran unos 90 kg' },
  { modelo: 'carro', nombre: 'Carro de ruedas', ancho: 0.7, alto: 0.4, largo: 1.0, base: 0.22, masa: 32, roce: 0.07, freno: 0.26, precio: 160, venta: 90, nota: 'Rueda liviano. Entran unos 180 kg' },
  { modelo: 'vagoneta', nombre: 'Vagoneta de hierro', ancho: 0.86, alto: 0.52, largo: 1.24, base: 0.26, masa: 55, roce: 0.04, freno: 0.16, precio: 520, venta: 300, nota: 'La más grande. Entran unos 300 kg' }
]
// Galpón y escalera (m). El agujero del piso va de z0 a z1 y la escalera baja hacia -z.
export const GALPON = { x0: -2.4, x1: 2.4, z0: -2.7, z1: 3.1, alto: 2.45 }
export const ESCALERA = { x0: 0.8, x1: 2.3, z0: -1.4, z1: 1.4, pend: 0.75, fondo: -3.4 }
export const LUGAR_CARRO = [-0.75, 0.06, -1.5]
