// Números del juego: todo lo que se ajusta para equilibrar la progresión está acá.
// Lo que se saca con el pico. El número es el material en la mina: no cambiarlo, está en las partidas guardadas.
// golpes: daño que aguanta una veta. arriba y abajo: entre qué alturas aparece (m). vetas: cuántas. grosor (m). largo: manchones por veta.
export const MINERALES = {
  7: { nombre: 'tierra', precio: 0.5, color: '#7a5233' }, // sale con cualquier herramienta: ver TIERRA
  1: { nombre: 'carbón', precio: 1, dureza: 10, color: '#23242b' },
  3: { nombre: 'cobre', precio: 2, dureza: 10, color: '#b8693a', arriba: -5, abajo: -26, vetas: 150, grosor: 0.36, largo: 4 },
  4: { nombre: 'hierro', precio: 3, dureza: 14, color: '#8a4a38', arriba: -12, abajo: -37, vetas: 150, grosor: 0.38, largo: 4 },
  5: { nombre: 'oro', precio: 9, dureza: 12, color: '#e0a92e', arriba: -20, abajo: -37, vetas: 95, grosor: 0.23, largo: 4 },
  6: { nombre: 'amatista', precio: 22, dureza: 18, color: '#8d55c9', arriba: -28, abajo: -37, vetas: 60, grosor: 0.21, largo: 2 }
}

/** Cada cuántas paladas sale un montón de tierra, y cuánto pesa con la pala del principio: 2 kg, $ 1. Con paladas más grandes pesa más. */
export const TIERRA = { cada: 5, kg: 2, radio: 0.37, max: 8, sueltos: 70 }

// radio: tamaño de la palada (m). tiempo: segundos por golpe.
export const PALAS = [
  { nombre: 'Pala gastada', radio: 0.37, tiempo: 0.72, metal: '#6d5a4c' },
  { nombre: 'Pala de hierro', radio: 0.45, tiempo: 0.64, precio: 25, metal: '#7d8086', nota: 'Paladas más grandes y rápidas' },
  { nombre: 'Pala de acero', radio: 0.54, tiempo: 0.56, precio: 110, metal: '#a3adb8', nota: 'Abre un túnel en pocos golpes' },
  { nombre: 'Pala de minero', radio: 0.64, tiempo: 0.48, precio: 340, metal: '#c9a45c', nota: 'La hoja más ancha que hay' }
]
// golpe: daño al carbón. muesca: cuánto lo hunde cada golpe (m). quiebre: radio del pedazo que se parte.
export const PICOS = [
  { nombre: 'Sin pico' },
  { nombre: 'Pico oxidado', golpe: 1, muesca: 0.022, quiebre: 0.31, radio: 0.23, tiempo: 0.8, precio: 5, metal: '#75503c', nota: 'Parte las vetas de carbón, que la pala no puede' },
  { nombre: 'Pico de hierro', golpe: 1.8, muesca: 0.032, quiebre: 0.34, radio: 0.26, tiempo: 0.7, precio: 45, metal: '#7d8086', nota: 'Seis golpes para partir una veta, en vez de diez' },
  { nombre: 'Pico de acero', golpe: 3.1, muesca: 0.045, quiebre: 0.39, radio: 0.3, tiempo: 0.6, precio: 170, metal: '#a3adb8', nota: 'Cuatro golpes para partir una veta' },
  { nombre: 'Pico templado', golpe: 5, muesca: 0.06, quiebre: 0.46, radio: 0.34, tiempo: 0.52, precio: 500, metal: '#c9a45c', nota: 'Dos golpes y saca más carbón' }
]
export const MOCHILAS = [
  { nombre: 'Sin mochila', kg: 0 },
  { nombre: 'Morral', kg: 12, precio: 30, nota: 'Carga 12 kg' },
  { nombre: 'Mochila de cuero', kg: 26, precio: 120, nota: 'Carga 26 kg' },
  { nombre: 'Mochila de minero', kg: 50, precio: 340, nota: 'Carga 50 kg' }
]
export const PISONES = [
  { nombre: 'Sin pisón' },
  { nombre: 'Pisón de relleno', radio: 0.42, tiempo: 0.6, precio: 70, metal: '#6b6560', nota: 'Reconstruye el terreno y lo alisa' },
  { nombre: 'Pisón pesado', radio: 0.62, tiempo: 0.48, precio: 220, metal: '#a3adb8', nota: 'Rellena y alisa zonas más grandes' }
]
// Empareja el piso para que ruede el carro. radio: medio ancho de cada pasada (m).
export const RASTRAS = [
  { nombre: 'Sin rastra' },
  { nombre: 'Rastra de nivelar', radio: 0.75, tiempo: 0.62, precio: 45, metal: '#6b6560', nota: 'Deja el piso parejo y hace rampas para el carro' },
  { nombre: 'Rastra ancha', radio: 1.15, tiempo: 0.52, precio: 200, metal: '#a3adb8', nota: 'Un camino completo en una sola pasada' }
]
/** Subida o bajada de las rampas: metros de alto por metro de largo */
export const PENDIENTE = 0.3
// Son los niveles de un solo nodo: cada uno reemplaza al anterior. Medidas de la caja por dentro (m). base: altura del piso de la caja. roce: con el suelo. cupo: minerales que entran, sin mejoras.
export const CARROS = [
  { modelo: 'trineo', nombre: 'Trineo de tablas', ancho: 0.6, alto: 0.26, largo: 0.82, base: 0.12, masa: 22, roce: 0.32, freno: 0.42, precio: 20, cupo: 15, nota: 'Sin ruedas, se arrastra. Entran 15 minerales' },
  { modelo: 'carro', nombre: 'Carro de ruedas', ancho: 0.7, alto: 0.4, largo: 1.0, base: 0.22, masa: 32, roce: 0.07, freno: 0.26, precio: 110, cupo: 25, nota: 'Rueda liviano. Entran 25 minerales' },
  { modelo: 'vagoneta', nombre: 'Vagoneta de hierro', ancho: 0.86, alto: 0.52, largo: 1.24, base: 0.26, masa: 55, roce: 0.04, freno: 0.16, precio: 380, cupo: 40, nota: 'La más grande. Entran 40 minerales' }
]
// Galpón (m), por nivel. El primero viene de regalo. Solo crece hacia -x y +z: lo que ya está armado no se mueve.
export const GALPONES = [
  { nombre: 'Galpón', x0: -3.5, z1: 3.5 },
  { nombre: 'Galpón con ala', x0: -6, z1: 3.5, precio: 120, nota: 'Más piso hacia el costado del banco' },
  { nombre: 'Galpón largo', x0: -6, z1: 6, precio: 350, nota: 'El doble de lugar para cintas y almacenes' },
  { nombre: 'Galpón fábrica', x0: -9, z1: 8, precio: 850, nota: 'Entra un circuito grande' }
]
export const GALPON = { x1: 3.1, z0: -3, alto: 2.45 }
// Elevador. x0 es fijo: al agrandarse crece hacia +x y a los dos lados en z. w, l: medidas de la plataforma (m). kg: con cuánta carga anda a la mitad.
export const PLATAFORMAS = [
  { nombre: 'Tablas atadas', w: 1.6, l: 1.75, kg: 160 },
  { nombre: 'Plataforma reforzada', w: 1.9, l: 2.1, kg: 380, precio: 70, nota: 'Más lugar, y la carga la frena menos' },
  { nombre: 'Jaula de hierro', w: 2.14, l: 2.45, kg: 900, precio: 240, nota: 'Entran el carro más grande y varios montones sueltos' }
]
/** v: metros por segundo, sin carga */
export const MOTORES = [
  { nombre: 'Torno de soga', v: 1.1 },
  { nombre: 'Malacate de hierro', v: 1.8, precio: 30, nota: 'Sube y baja a 1,8 metros por segundo' },
  { nombre: 'Motor a vapor', v: 2.8, precio: 90, nota: 'Sube y baja a 2,8 metros por segundo' },
  { nombre: 'Motor diésel', v: 4, precio: 220, nota: 'Sube y baja a 4 metros por segundo' },
  { nombre: 'Motor eléctrico', v: 5.6, precio: 500, nota: 'Sube y baja a 5,6 metros por segundo' }
]
/** Pisos de la mina a los que llega. El primero viene hecho. */
export const POZOS = [
  { nombre: 'Un piso, a 3 m', y: -3.4 },
  { nombre: 'Dos pisos, hasta 10 m', y: -10, precio: 90, nota: 'Abre una galería a 10 m, donde ya hay cobre' },
  { nombre: 'Tres pisos, hasta 18 m', y: -18, precio: 220, nota: 'Abre una galería a 18 m, con cobre y hierro' },
  { nombre: 'Cuatro pisos, hasta 26 m', y: -26, precio: 480, nota: 'Abre una galería a 26 m, donde aparece el oro' },
  { nombre: 'Cinco pisos, hasta 34 m', y: -34, precio: 950, nota: 'Abre una galería a 34 m, entre oro y amatista' }
]
export const ELEV_X = 0.84
/** El rectángulo que ocupa la plataforma */
export const pozoDe = (n) => { const p = PLATAFORMAS[n]; return { x0: ELEV_X, x1: ELEV_X + p.w, z0: -p.l / 2, z1: p.l / 2 } }
// Lo que se abre y mejora del circuito. cada: segundos por venta. cupo: minerales que guarda (de a 16, un piso del cajón). rapidez (m/s).
export const VENTAS = [
  { nombre: 'Un cajero dormido', cada: 1 },
  { nombre: 'Un cajero despierto', cada: 0.75, precio: 25, nota: 'Vende un tercio más rápido, y ya podés armar otras' },
  { nombre: 'Balanza nueva', cada: 0.55, precio: 80, nota: 'Vende casi dos por segundo' },
  { nombre: 'Dos cajeros', cada: 0.42, precio: 200, nota: 'Vende más de dos por segundo' },
  { nombre: 'Caja registradora', cada: 0.33, precio: 450, nota: 'Vende tres por segundo' }
]
export const ALMACENES = [
  { nombre: 'Sin almacenes' },
  { nombre: 'Cajón de tablas', cupo: 80, precio: 35, nota: 'Ya podés armar almacenes de 80 minerales' },
  { nombre: 'Cajón alto', cupo: 112, precio: 110, nota: 'Entran 112 minerales en cada almacén' },
  { nombre: 'Cajón de silo', cupo: 144, precio: 280, nota: 'Entran 144 minerales en cada almacén' }
]
export const CINTAS = [
  { nombre: 'Sin cintas' },
  { nombre: 'Cinta de listones', rapidez: 0.8, precio: 35, nota: 'Ya podés armar cintas que llevan el mineral solas' },
  { nombre: 'Cinta engrasada', rapidez: 1.3, precio: 110, nota: 'Llevan el mineral bastante más rápido' },
  { nombre: 'Cinta con motor', rapidez: 2, precio: 260, nota: 'Más del doble de rápido que la primera' }
]
export const LUCES = [
  { nombre: 'Sin lámparas' },
  { nombre: 'Una lámpara', n: 1, precio: 15, nota: 'El galpón se ve sin gastar la antorcha' },
  { nombre: 'Dos lámparas', n: 2, precio: 45, nota: 'Llega también a los costados' },
  { nombre: 'Lámparas eléctricas', n: 3, precio: 120, nota: 'Luz clara en todo el galpón' }
]
export const SUELOS = [
  { nombre: 'Tablas viejas', col: ['#4a3423', '#553c28', '#3f2c1e'] },
  { nombre: 'Tablas cepilladas', col: ['#6b4d33', '#76553a', '#63472f'], precio: 25, nota: 'En el galpón caminás más rápido y el carro frena menos' },
  { nombre: 'Tablones encerados', col: ['#7d5230', '#874f2c', '#744a2b'], precio: 80, brillo: 0.5, nota: 'Todavía más rápido para vos y para el carro' },
  { nombre: 'Piso de chapa', col: ['#5f6164', '#686a6d', '#57595c'], precio: 200, brillo: 0.42, metal: 0.6, nota: 'El carro casi no frena en el galpón' }
]
/** Luz del casco: no reemplaza a la antorcha, pero deja las dos manos libres. luz, largo (m) y abre (rad). */
export const CASCOS = [
  { nombre: 'Sin luz en el casco' },
  { nombre: 'Vela en el casco', luz: 9, largo: 7, abre: 0.62, color: '#ffc27a', precio: 35, nota: 'Alumbra un poco hacia donde mirás' },
  { nombre: 'Lámpara de carburo', luz: 22, largo: 12, abre: 0.6, color: '#ffe2b0', precio: 110, nota: 'Alumbra el doble de lejos' },
  { nombre: 'Lámpara eléctrica', luz: 48, largo: 20, abre: 0.56, color: '#f3f1e6', precio: 300, nota: 'Un chorro de luz blanca de 20 m' }
]
export const LUGAR_CARRO = [-2.6, 0.06, 1.5]
// Lo que se arma en el galpón, en una cuadrícula. w y h: celdas. cupo: minerales que entran. Al sacarlo se devuelve lo pagado.
export const CELDA = 0.5
export const OBRA = {
  cinta: { nombre: 'Cinta', w: 1, h: 1, precio: 6, cupo: 2 },
  almacen: { nombre: 'Almacén', w: 2, h: 2, precio: 60 },
  ventanilla: { nombre: 'Ventanilla de venta', w: 3, h: 1, precio: 120, cupo: 10 }
}

/**
 * Árbol de mejoras: tres líneas que salen del mismo lugar. Cada nodo se abre cuando el anterior (`de`) llega al nivel `req` (1 si no dice).
 * x, y: lugar en el árbol, en pasos; y crece hacia arriba. L: niveles con nombre propio (piso: cuántos vienen de regalo).
 * paso y precios: mejora que suma lo mismo en cada nivel. Los niveles se guardan en la partida con el nombre del nodo: no cambiarlo.
 * pronto: se ve, pero todavía no está hecho.
 */
export const RAMAS = {
  personal: { nombre: 'Personal', x: -2.3, y: 1.05, nota: 'Fuerza, herramientas y equipo' },
  superficie: { nombre: 'Superficie', x: 0, y: 1.45, nota: 'Galpón, venta y elevador' },
  mina: { nombre: 'Mina', x: 2.3, y: 1.05, nota: 'Carro, luces y transporte' }
}
const pc = (n) => Math.round(n * 100) + '%'
export const RED = {
  // Personal
  pala: { rama: 'personal', x: -3.5, y: 1.55, nombre: 'Pala', L: PALAS, piso: 1 },
  pico: { rama: 'personal', de: 'pala', x: -4.75, y: 2.05, nombre: 'Pico', L: PICOS, piso: 0 },
  muneca: { rama: 'personal', de: 'pico', x: -6.1, y: 2.3, nombre: 'Muñeca suelta', paso: 0.06, precios: [12, 28, 60, 120, 230], nota: 'Golpes de pico más seguidos', ver: (n) => `+${pc(n * 0.06)} de velocidad` },
  punta: { rama: 'personal', de: 'pico', x: -5.5, y: 3.35, nombre: 'Punta afilada', paso: 0.12, precios: [15, 35, 75, 150, 280], nota: 'El pico pega más fuerte', ver: (n) => `+${pc(n * 0.12)} de fuerza` },
  hoja: { rama: 'personal', de: 'pala', x: -3.55, y: 2.85, nombre: 'Hoja ancha', paso: 0.05, precios: [8, 20, 45, 95, 190], nota: 'Cada palada saca más tierra', ver: (n) => `+${pc(n * 0.05)} de tamaño` },
  brazo: { rama: 'personal', de: 'hoja', x: -2.75, y: 3.95, nombre: 'Brazo firme', paso: 0.06, precios: [8, 18, 40, 85, 170], nota: 'Paladas más seguidas', ver: (n) => `+${pc(n * 0.06)} de velocidad` },
  rastra: { rama: 'personal', de: 'hoja', x: -4.15, y: 4.05, nombre: 'Rastra', L: RASTRAS, piso: 0 },
  pison: { rama: 'personal', de: 'rastra', x: -4.15, y: 5.3, nombre: 'Pisón', L: PISONES, piso: 0 },
  bolsillos: { rama: 'personal', de: 'pala', x: -4.55, y: 0.75, nombre: 'Bolsillos', paso: 4, precios: [3, 10, 25, 60, 130], nota: 'Kilos extra, incluso sin mochila', ver: (n) => `+${n * 4} kg` },
  mochila: { rama: 'personal', de: 'bolsillos', x: -5.85, y: 0.95, nombre: 'Mochila', L: MOCHILAS, piso: 0 },
  manos: { rama: 'personal', de: 'mochila', x: -7.15, y: 1.2, nombre: 'Manos grandes', paso: 1, precios: [20, 50, 110, 210, 370], nota: 'Agarrás, tirás y guardás más minerales de una vez', ver: (n) => `${n + 1} por vez` },
  botas: { rama: 'personal', de: 'bolsillos', x: -5.35, y: -0.3, nombre: 'Botas', paso: 0.04, precios: [10, 25, 55, 110, 200], nota: 'Caminás y corrés más rápido', ver: (n) => `+${pc(n * 0.04)} de paso` },
  fuerza: { rama: 'personal', de: 'botas', x: -6.65, y: -0.2, nombre: 'Fuerza', paso: 0.12, precios: [15, 35, 75, 150, 280], nota: 'La carga del carro te frena menos', ver: (n) => `−${pc(n * 0.12)} de peso al tirar` },
  casco: { rama: 'personal', de: 'pala', x: -3.2, y: 0.15, nombre: 'Casco con luz', L: CASCOS, piso: 0 },
  vista: { rama: 'personal', de: 'casco', x: -4.15, y: -0.75, nombre: 'Vista de minero', paso: 0.25, precios: [12, 30, 70, 150], nota: 'Tus ojos se acostumbran: ves más en lo oscuro', ver: (n) => `+${pc(n * 0.25)} de visión sin luz` },
  // Superficie
  venta: { rama: 'superficie', x: 0, y: 2.6, nombre: 'Ventanilla de venta', L: VENTAS, piso: 1 },
  almacen: { rama: 'superficie', de: 'venta', x: -1.3, y: 3.15, nombre: 'Almacenes', L: ALMACENES, piso: 0 },
  cinta: { rama: 'superficie', de: 'almacen', x: -1.65, y: 4.35, nombre: 'Cintas', L: CINTAS, piso: 0 },
  fabrica: { rama: 'superficie', de: 'cinta', x: -1.9, y: 5.55, nombre: 'Fábrica', pronto: true, nota: 'Máquinas que convierten el mineral en algo que vale más' },
  galpon: { rama: 'superficie', de: 'venta', x: 0, y: 3.9, nombre: 'Galpón', L: GALPONES, piso: 1 },
  luces: { rama: 'superficie', de: 'galpon', x: -0.6, y: 5.15, nombre: 'Luces del galpón', L: LUCES, piso: 0 },
  suelo: { rama: 'superficie', de: 'galpon', x: 0.55, y: 5.15, nombre: 'Piso del galpón', L: SUELOS, piso: 1 },
  motor: { rama: 'superficie', de: 'venta', x: 1.45, y: 3.05, nombre: 'Motor del elevador', L: MOTORES, piso: 1 },
  plataforma: { rama: 'superficie', de: 'motor', x: 1.55, y: 4.35, nombre: 'Plataforma', L: PLATAFORMAS, piso: 1 },
  pozo: { rama: 'superficie', de: 'motor', req: 2, x: 2.7, y: 4.7, nombre: 'Más pisos', L: POZOS, piso: 1 },
  // Mina
  carro: { rama: 'mina', x: 3.5, y: 1.55, nombre: 'Carro', L: CARROS, piso: 0 },
  carga: { rama: 'mina', de: 'carro', x: 4.85, y: 1.0, nombre: 'Barandas altas', paso: 3, precios: [15, 35, 70, 140, 260], nota: 'Entran más minerales en el carro, sea cual sea', ver: (n) => `+${n * 3} minerales` },
  ejes: { rama: 'mina', de: 'carro', x: 3.45, y: 2.85, nombre: 'Ejes engrasados', paso: 0.09, precios: [15, 35, 65, 120, 210], nota: 'El carro te frena menos', ver: (n) => `−${pc(n * 0.09)} de freno` },
  ruedas: { rama: 'mina', de: 'ejes', x: 3.65, y: 4.1, nombre: 'Ruedas anchas', paso: 0.15, precios: [20, 50, 110, 220], nota: 'Se traba menos en la tierra y cuesta más volcarlo', ver: (n) => `+${pc(n * 0.15)} de agarre` },
  rieles: { rama: 'mina', de: 'carro', x: 4.8, y: 2.2, nombre: 'Rieles', pronto: true, nota: 'Vías en la mina para que el carro ruede sin esfuerzo' },
  vagonetas: { rama: 'mina', de: 'rieles', x: 6.1, y: 2.35, nombre: 'Vagonetas', pronto: true, nota: 'Llevan el mineral solas hasta el elevador' },
  taladro: { rama: 'mina', de: 'rieles', x: 5.4, y: 3.35, nombre: 'Taladro', pronto: true, nota: 'Maquinaria que pica la veta mientras hacés otra cosa' },
  luz: { rama: 'mina', x: 3.75, y: 0.3, nombre: 'Aceite de antorcha', paso: 0.09, precios: [8, 20, 45, 95, 180], nota: 'La antorcha alumbra más fuerte y más lejos', ver: (n) => `+${pc(n * 0.09)} de luz` },
  antorchas: { rama: 'mina', de: 'luz', x: 5.05, y: -0.2, nombre: 'Antorchas de pared', paso: 1, precios: [20, 45, 90, 170], nota: 'Una antorcha más para dejar clavada en la mina', ver: (n) => (n === 1 ? '1 antorcha' : n + ' antorchas') }
}
/** Cuántos niveles se ven en total. El carro y las herramientas cuentan el que ya se tiene. */
export const topeDe = (k) => { const q = RED[k]; return q.pronto ? 0 : q.precios ? q.precios.length : k === 'carro' ? CARROS.length : q.L.length - 1 + q.piso }
export const nivelDe = (e, k) => (e[k] || 0) + (RED[k].piso || 0)
export const precioDe = (e, k) => { const n = nivelDe(e, k), q = RED[k]; return n >= topeDe(k) ? null : q.precios ? q.precios[n] : k === 'carro' ? CARROS[n].precio : q.L[e[k] + 1].precio }
export const abierto = (e, k) => { const { de, req = 1 } = RED[k]; return !de || nivelDe(e, de) >= req }
const mas = (e, k) => (e[k] || 0) * RED[k].paso
/** Lo que valen las mejoras sumadas */
export const capacidad = (e) => MOCHILAS[e.mochila].kg + mas(e, 'bolsillos')
/** Minerales por vez al agarrar, tirar y guardar */
export const porVez = (e) => 1 + mas(e, 'manos')
export const andar = (e) => 1 + mas(e, 'botas')
export const alumbra = (e) => 1 + mas(e, 'luz')
export const engrase = (e) => 1 - mas(e, 'ejes')
/** Cuánto pesa la carga del carro para quien tira */
export const aliviado = (e) => 1 - mas(e, 'fuerza')
/** Cuántos minerales entran en el carro */
export const cupoCarro = (e) => (e.carro ? CARROS[e.carro - 1].cupo + mas(e, 'carga') : 0)
export const agarre = (e) => 1 + mas(e, 'ruedas')
export const vision = (e) => 1 + mas(e, 'vista')
/** La herramienta con sus mejoras puestas */
export function herramienta(e, t) {
  const d = { ...{ pala: PALAS, pico: PICOS, pison: PISONES, rastra: RASTRAS }[t][e[t]] }
  if (t === 'pala') { d.radio *= 1 + mas(e, 'hoja'); d.tiempo /= 1 + mas(e, 'brazo') }
  if (t === 'pico') { d.golpe *= 1 + mas(e, 'punta'); d.tiempo /= 1 + mas(e, 'muneca') }
  return d
}
