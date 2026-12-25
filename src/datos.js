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
// Son los niveles de un solo nodo: cada uno reemplaza al anterior. Medidas de la caja por dentro (m). base: altura del piso de la caja. roce: con el suelo.
export const CARROS = [
  { modelo: 'trineo', nombre: 'Trineo de tablas', ancho: 0.6, alto: 0.26, largo: 0.82, base: 0.12, masa: 22, roce: 0.32, freno: 0.42, precio: 35, nota: 'Sin ruedas, se arrastra. Entran unos 90 kg' },
  { modelo: 'carro', nombre: 'Carro de ruedas', ancho: 0.7, alto: 0.4, largo: 1.0, base: 0.22, masa: 32, roce: 0.07, freno: 0.26, precio: 135, nota: 'Rueda liviano y ensancha la escalera. Entran unos 180 kg' },
  { modelo: 'vagoneta', nombre: 'Vagoneta de hierro', ancho: 0.86, alto: 0.52, largo: 1.24, base: 0.26, masa: 55, roce: 0.04, freno: 0.16, precio: 430, nota: 'La más grande. Ensancha más la escalera. Entran unos 300 kg' }
]
// Galpón (m), por nivel. El primero viene de regalo. Solo crece hacia -x y +z: lo que ya está armado no se mueve.
export const GALPONES = [
  { nombre: 'Galpón', x0: -3.5, z1: 3.5 },
  { nombre: 'Galpón con ala', x0: -6, z1: 3.5, precio: 150, nota: 'Más piso hacia el costado del banco' },
  { nombre: 'Galpón largo', x0: -6, z1: 6, precio: 400, nota: 'El doble de lugar para cintas y almacenes' },
  { nombre: 'Galpón fábrica', x0: -9, z1: 8, precio: 900, nota: 'Entra un circuito grande' }
]
export const GALPON = { x1: 3.1, z0: -3, alto: 2.45 }
// Escalera: baja hacia -z. anchos: uno por carro, para que pase.
export const ESCALERA = { x0: 0.8, x1: 2.3, z0: -1.4, z1: 1.4, pend: 0.75, fondo: -3.4, anchos: [1.5, 1.8, 2.2] }
export const LUGAR_CARRO = [-2.6, 0.06, 1.5]
// Lo que se arma en el galpón, en una cuadrícula. w y h: celdas. cupo: minerales que entran. Al sacarlo se devuelve lo pagado.
export const CELDA = 0.5
export const OBRA = {
  cinta: { nombre: 'Cinta', w: 1, h: 1, precio: 6, cupo: 2, rapidez: 0.8 },
  almacen: { nombre: 'Almacén', w: 2, h: 2, precio: 60, cupo: 80 },
  ventanilla: { nombre: 'Ventanilla', w: 3, h: 1, precio: 120, cupo: 10, cada: 1 }
}

/**
 * Red de mejoras. Un nodo se puede comprar cuando un vecino suyo tiene al menos un nivel; los del anillo de adentro están siempre abiertos.
 * ang: grados desde arriba, en el sentido del reloj. anillo: 1 o 2. L: niveles con nombre propio (piso: cuántos vienen de regalo).
 * paso y precios: mejora que suma lo mismo en cada nivel. Los niveles se guardan en la partida con el nombre del nodo: no cambiarlo.
 */
const pc = (n) => Math.round(n * 100) + '%'
export const RED = {
  pala: { nombre: 'Pala', ang: 0, anillo: 1, L: PALAS, piso: 1 },
  pico: { nombre: 'Pico', ang: 60, anillo: 1, L: PICOS, piso: 1 },
  mochila: { nombre: 'Mochila', ang: 120, anillo: 1, L: MOCHILAS, piso: 0 },
  luz: { nombre: 'Aceite de antorcha', ang: 180, anillo: 1, paso: 0.09, precios: [15, 30, 60, 110, 190], nota: 'La antorcha alumbra más fuerte y más lejos', ver: (n) => `+${pc(n * 0.09)} de luz` },
  carro: { nombre: 'Carro', ang: 240, anillo: 1, L: CARROS, piso: 0 },
  rastra: { nombre: 'Rastra', ang: 300, anillo: 1, L: RASTRAS, piso: 0 },
  hoja: { nombre: 'Hoja ancha', ang: -20, anillo: 2, paso: 0.05, precios: [25, 45, 80, 145, 250], nota: 'Cada palada saca más tierra', ver: (n) => `+${pc(n * 0.05)} de tamaño` },
  brazo: { nombre: 'Brazo firme', ang: 22, anillo: 2, paso: 0.06, precios: [20, 40, 70, 125, 220], nota: 'Paladas más seguidas', ver: (n) => `+${pc(n * 0.06)} de velocidad` },
  muneca: { nombre: 'Muñeca suelta', ang: 58, anillo: 2, paso: 0.06, precios: [25, 45, 85, 150, 260], nota: 'Golpes de pico más seguidos', ver: (n) => `+${pc(n * 0.06)} de velocidad` },
  punta: { nombre: 'Punta afilada', ang: 92, anillo: 2, paso: 0.12, precios: [30, 55, 100, 180, 310], nota: 'El pico pega más fuerte', ver: (n) => `+${pc(n * 0.12)} de fuerza` },
  bolsillos: { nombre: 'Bolsillos', ang: 117, anillo: 2, paso: 3, precios: [15, 30, 55, 100, 170], nota: 'Kilos extra, incluso sin mochila', ver: (n) => `+${n * 3} kg` },
  botas: { nombre: 'Botas', ang: 167, anillo: 2, paso: 0.04, precios: [20, 40, 75, 130, 220], nota: 'Caminás y corrés más rápido', ver: (n) => `+${pc(n * 0.04)} de paso` },
  manos: { nombre: 'Manos grandes', ang: 142, anillo: 2, paso: 1, precios: [30, 60, 120, 220, 380], nota: 'Agarrás, tirás y guardás más minerales de una vez', ver: (n) => `${n + 1} por vez` },
  galpon: { nombre: 'Galpón', ang: 201, anillo: 2, L: GALPONES, piso: 1 },
  ejes: { nombre: 'Ejes engrasados', ang: 236, anillo: 2, paso: 0.09, precios: [20, 40, 70, 125, 220], nota: 'El carro te frena menos', ver: (n) => `−${pc(n * 0.09)} de freno` },
  pison: { nombre: 'Pisón', ang: 295, anillo: 2, L: PISONES, piso: 0 }
}
/** Hilos que unen los nodos del anillo de afuera con los de adentro y entre sí */
const UNE = 'pala-hoja pala-brazo pico-muneca pico-punta mochila-bolsillos mochila-manos luz-botas carro-galpon carro-ejes rastra-pison hoja-brazo brazo-muneca muneca-punta punta-bolsillos bolsillos-manos manos-botas botas-galpon galpon-ejes ejes-pison pison-hoja pala-pico pico-mochila mochila-luz luz-carro carro-rastra rastra-pala'
export const HILOS = UNE.split(' ').map((h) => h.split('-'))
/** Cuántos niveles se ven en total. El carro y las herramientas cuentan el que ya se tiene. */
export const topeDe = (k) => { const q = RED[k]; return q.precios ? q.precios.length : k === 'carro' ? CARROS.length : q.L.length - 1 + q.piso }
export const nivelDe = (e, k) => (e[k] || 0) + (RED[k].piso || 0)
export const precioDe = (e, k) => { const n = nivelDe(e, k), q = RED[k]; return n >= topeDe(k) ? null : q.precios ? q.precios[n] : k === 'carro' ? CARROS[n].precio : q.L[e[k] + 1].precio }
export const vecinos = (k) => HILOS.filter((h) => h.includes(k)).map(([a, b]) => (a === k ? b : a))
export const abierto = (e, k) => RED[k].anillo === 1 || vecinos(k).some((v) => nivelDe(e, v) > 0)
const mas = (e, k) => (e[k] || 0) * RED[k].paso
/** Lo que valen las mejoras sumadas */
export const capacidad = (e) => MOCHILAS[e.mochila].kg + mas(e, 'bolsillos')
/** Minerales por vez al agarrar, tirar y guardar */
export const porVez = (e) => 1 + mas(e, 'manos')
export const andar = (e) => 1 + mas(e, 'botas')
export const alumbra = (e) => 1 + mas(e, 'luz')
export const engrase = (e) => 1 - mas(e, 'ejes')
/** La herramienta con sus mejoras puestas */
export function herramienta(e, t) {
  const d = { ...{ pala: PALAS, pico: PICOS, pison: PISONES, rastra: RASTRAS }[t][e[t]] }
  if (t === 'pala') { d.radio *= 1 + mas(e, 'hoja'); d.tiempo /= 1 + mas(e, 'brazo') }
  if (t === 'pico') { d.golpe *= 1 + mas(e, 'punta'); d.tiempo /= 1 + mas(e, 'muneca') }
  return d
}
