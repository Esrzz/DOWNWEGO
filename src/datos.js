// Números del juego: todo lo que se ajusta para equilibrar la progresión está acá.
// Lo que se saca con el pico. El número es el material en la mina: no cambiarlo, está en las partidas guardadas.
// golpes: daño que aguanta una veta. arriba y abajo: entre qué alturas aparece (m). vetas: cuántas. grosor (m). largo: manchones por veta.
export const MINERALES = {
  7: { nombre: 'tierra', precio: 0.5, color: '#7a5233' }, // sale con cualquier herramienta: ver TIERRA
  37: { nombre: 'piedra', precio: 0.6, color: '#8b837a' }, // lo mismo, de donde ya no hay tierra
  1: { nombre: 'carbón', precio: 1, dureza: 10, color: '#23242b' },
  3: { nombre: 'cobre', precio: 2, dureza: 10, color: '#b8693a', arriba: -5, abajo: -26, vetas: 150, grosor: 0.36, largo: 4 },
  4: { nombre: 'hierro', precio: 4, dureza: 14, color: '#8a4a38', arriba: -12, abajo: -37, vetas: 150, grosor: 0.38, largo: 4 },
  5: { nombre: 'oro', precio: 12, dureza: 12, color: '#e0a92e', arriba: -20, abajo: -37, vetas: 95, grosor: 0.23, largo: 4 },
  6: { nombre: 'amatista', precio: 30, dureza: 18, color: '#8d55c9', arriba: -28, abajo: -37, vetas: 60, grosor: 0.21, largo: 2, gema: true },
  8: { nombre: 'jade', precio: 16, dureza: 15, color: '#3f9d6b', arriba: -22, abajo: -37, vetas: 55, grosor: 0.21, largo: 2, gema: true },
  9: { nombre: 'rubí', precio: 75, dureza: 20, color: '#c02640', arriba: -30, abajo: -37, vetas: 40, grosor: 0.2, largo: 2, gema: true },
  10: { nombre: 'diamante', precio: 130, dureza: 26, color: '#a9dcea', arriba: -33, abajo: -37, vetas: 26, grosor: 0.19, largo: 1, gema: true },
  // Lo que sale de las máquinas del galpón. forma: ver FORMAS en carbon.js
  11: { nombre: 'lingote de cobre', precio: 6.5, color: '#c8743c', forma: 'lingote' },
  12: { nombre: 'lingote de hierro', precio: 13, color: '#a3a7ad', forma: 'lingote' },
  13: { nombre: 'lingote de oro', precio: 36, color: '#f0b62c', forma: 'lingote' },
  14: { nombre: 'amatista prensada', precio: 50, color: '#9a63d6', forma: 'prensada' },
  15: { nombre: 'jade prensado', precio: 27, color: '#4bb07b', forma: 'prensada' },
  16: { nombre: 'rubí prensado', precio: 125, color: '#d22f4b', forma: 'prensada' },
  17: { nombre: 'diamante prensado', precio: 215, color: '#bfe8f2', forma: 'prensada' },
  18: { nombre: 'joya de amatista', precio: 170, color: '#a765f0', forma: 'joya' },
  19: { nombre: 'joya de jade', precio: 90, color: '#45c987', forma: 'joya' },
  20: { nombre: 'joya de rubí', precio: 425, color: '#ef2f50', forma: 'joya' },
  21: { nombre: 'joya de diamante', precio: 740, color: '#d8f6ff', forma: 'joya' },
  // Los de las zonas nuevas. Dónde aparecen: NUEVAS
  22: { nombre: 'estaño', precio: 2.5, dureza: 10, color: '#a9a294' },
  23: { nombre: 'plata', precio: 18, dureza: 14, color: '#d3dbe2' },
  24: { nombre: 'titanio', precio: 42, dureza: 24, color: '#7f97b5' },
  25: { nombre: 'zafiro', precio: 60, dureza: 21, color: '#2f5fe0', gema: true },
  26: { nombre: 'esmeralda', precio: 48, dureza: 20, color: '#1fae5e', gema: true },
  27: { nombre: 'ópalo de fuego', precio: 190, dureza: 26, color: '#ff7a35', gema: true },
  28: { nombre: 'lingote de estaño', precio: 8, color: '#c4beb0', forma: 'lingote' },
  29: { nombre: 'lingote de plata', precio: 55, color: '#e3eaf0', forma: 'lingote' },
  30: { nombre: 'lingote de titanio', precio: 130, color: '#93abc9', forma: 'lingote' },
  31: { nombre: 'zafiro prensado', precio: 100, color: '#3f6dee', forma: 'prensada' },
  32: { nombre: 'esmeralda prensada', precio: 80, color: '#2cc06d', forma: 'prensada' },
  33: { nombre: 'ópalo prensado', precio: 315, color: '#ff8d4c', forma: 'prensada' },
  34: { nombre: 'joya de zafiro', precio: 340, color: '#3c74ff', forma: 'joya' },
  35: { nombre: 'joya de esmeralda', precio: 270, color: '#2ee07c', forma: 'joya' },
  36: { nombre: 'joya de ópalo', precio: 1100, color: '#ff9a4d', forma: 'joya' },
  // Del compactador
  38: { nombre: 'abono', precio: 1.5, color: '#3f2a1c', forma: 'bolsa' },
  39: { nombre: 'adoquín', precio: 1.9, color: '#9a938a', forma: 'adoquin' }
}
/** Paquetes de la empaquetadora: el número es 100 más el del mineral que llevan (de). Se encuentran por número, pero no salen al recorrer MINERALES: no son un mineral más de las listas. */
export const PAQUETE = { n: 20, extra: 1.25 }, PAQUETES = Object.keys(MINERALES).map((t) => +t + 100)
for (const t of PAQUETES) { const m = MINERALES[t - 100]; Object.defineProperty(MINERALES, t, { value: { nombre: `paquete de ${m.nombre}`, precio: m.precio * PAQUETE.extra, color: m.color, forma: 'paquete', de: t - 100 } }) }
export const esPaquete = (t) => t > 100
/** Tamaño con el que se ve un pedazo de tantos kilos. Los paquetes son todos iguales. */
export const escala = (t, kg) => (esPaquete(t) ? 1 : Math.cbrt(kg / 3))
const cifra = (n) => { const k = 10 ** Math.max(0, Math.floor(Math.log10(n)) - 2); return Math.round(n / k) * k }
/** Las mejoras de capacidad no terminan nunca: después de las que tienen precio propio, cada una sale un tercio más que la anterior. SIN_FIN es hasta dónde se calculan: nadie llega. */
const SIN_FIN = 150, sinFin = (P) => { const L = [...P]; while (L.length < SIN_FIN) L.push(cifra(L.at(-1) * 1.33)); return L }
/** Lo mismo con los niveles que tienen nombre. mas(nivel de antes): lo que cambia. */
const sigue = (L, mas) => { L.propios = L.length - 1; const { nombre } = L.at(-1); while (L.length <= SIN_FIN) { const u = L.at(-1), q = { ...u, ...mas(u), nombre: `${nombre} ${L.length}`, precio: cifra(u.precio * 1.33) }; L.push(q) } return L }
/** Vetas de la parte nueva de la mina: [mineral, cuántas, arriba, abajo, grosor, largo, dónde]. Dónde: 'costados' (alrededor de la mina de antes), 'hondo' o una zona. No cambiar el orden: correría todas las vetas. */
export const NUEVAS = [
  [1, 400, -1.6, -18, 0.55, 5, 'costados'], [1, 380, -18.5, -36.5, 0.65, 6, 'costados'], [3, 260, -5, -26, 0.36, 4, 'costados'], [4, 260, -12, -37, 0.38, 4, 'costados'], [5, 165, -20, -37, 0.23, 4, 'costados'], [8, 90, -22, -37, 0.21, 2, 'costados'], [6, 95, -28, -37, 0.21, 2, 'costados'], [9, 65, -30, -37, 0.2, 2, 'costados'], [10, 45, -33, -37, 0.19, 1, 'costados'],
  [22, 190, -3, -36, 0.4, 5, 'arcilla'], [23, 120, -8, -37, 0.27, 4, 'arenisca'], [26, 75, -12, -37, 0.21, 2, 'raices'],
  [1, 430, -37, -75, 0.7, 6, 'hondo'], [4, 230, -37, -58, 0.42, 4, 'hondo'], [5, 250, -37, -68, 0.26, 4, 'hondo'], [23, 260, -39, -64, 0.29, 4, 'hondo'], [6, 130, -37, -57, 0.24, 2, 'hondo'], [25, 140, -40, -60, 0.22, 2, 'hondo'], [9, 130, -42, -75, 0.22, 2, 'hondo'], [10, 150, -45, -75, 0.2, 2, 'hondo'], [24, 240, -52, -75, 0.3, 3, 'hondo'], [27, 120, -58, -75, 0.22, 2, 'hondo']
]
/** Qué hace cada máquina: de qué número a qué número. Lo demás pasa de largo por las cintas y no se acepta a mano. */
export const RECETAS = { compactador: { 7: 38, 37: 39 }, horno: { 3: 11, 4: 12, 5: 13, 22: 28, 23: 29, 24: 30 }, prensa: { 6: 14, 8: 15, 9: 16, 10: 17, 25: 31, 26: 32, 27: 33 }, pulidora: { 14: 18, 15: 19, 16: 20, 17: 21, 31: 34, 32: 35, 33: 36 } }
// La empaquetadora trabaja con todo: tampoco sale al recorrer las recetas
Object.defineProperty(RECETAS, 'empaquetadora', { value: Object.fromEntries(PAQUETES.map((t) => [t - 100, t])) })
/** Lugares de una máquina: lo que espera y lo que ya está hecho */
export const ENTRA = 4, SALE = 16

/** Cada cuántos golpes sale un montón de tierra o de piedra (`de`: sus números), y cuánto pesa con la pala del principio: 2 kg, $ 1. Con golpes más grandes pesa más. */
export const TIERRA = { cada: 5, kg: 2, radio: 0.37, max: 8, sueltos: 70, de: [7, 37] }

// radio: tamaño de la palada (m). tiempo: segundos por golpe.
export const PALAS = [
  { nombre: 'Pala gastada', radio: 0.37, tiempo: 0.72, metal: '#6d5a4c' },
  { nombre: 'Pala de hierro', radio: 0.45, tiempo: 0.64, precio: 10, metal: '#7d8086', nota: 'Paladas más grandes. Solo sirve en la tierra de arriba' },
  { nombre: 'Pala de acero', radio: 0.54, tiempo: 0.56, precio: 30, metal: '#a3adb8', nota: 'Abre un túnel en pocos golpes, donde haya tierra' },
  { nombre: 'Pala de minero', radio: 0.64, tiempo: 0.48, precio: 80, metal: '#c9a45c', nota: 'La hoja más ancha que hay' }
]
// radio: cuánta piedra saca por golpe (m). golpe: daño a las vetas. muesca: cuánto lo hunde cada golpe (m). quiebre: radio del pedazo que se parte.
export const PICOS = [
  { nombre: 'Sin pico' },
  { nombre: 'Pico oxidado', golpe: 1, muesca: 0.022, quiebre: 0.31, radio: 0.34, tiempo: 0.8, precio: 10, metal: '#75503c', nota: 'Saca la piedra y las vetas, que la pala no puede' },
  { nombre: 'Pico de hierro', golpe: 1.8, muesca: 0.032, quiebre: 0.34, radio: 0.4, tiempo: 0.7, precio: 45, metal: '#7d8086', nota: 'Saca más piedra, y parte una veta en seis golpes' },
  { nombre: 'Pico de acero', golpe: 3.1, muesca: 0.045, quiebre: 0.39, radio: 0.46, tiempo: 0.6, precio: 170, metal: '#a3adb8', nota: 'Saca más piedra, y parte una veta en cuatro golpes' },
  { nombre: 'Pico templado', golpe: 5, muesca: 0.06, quiebre: 0.46, radio: 0.52, tiempo: 0.52, precio: 600, metal: '#c9a45c', nota: 'Una veta en dos golpes, y pedazos de piedra enormes' },
  { nombre: 'Pico de titanio', golpe: 7.6, muesca: 0.075, quiebre: 0.51, radio: 0.57, tiempo: 0.46, precio: 2000, metal: '#93abc9', nota: 'Parte de un golpe cobre y hierro con la punta afilada, y saca media pared' },
  { nombre: 'Pico de diamante', golpe: 11.5, muesca: 0.09, quiebre: 0.57, radio: 0.62, tiempo: 0.41, precio: 5100, metal: '#a9dcea', nota: 'El mejor pico que hay: hasta el diamante cae en tres golpes' }
]
/** Lo que lleva encima cualquiera, sin mochila (kg). La mochila y los bolsillos se suman a esto. */
export const ENCIMA = 20
export const MOCHILAS = [
  { nombre: 'Sin mochila', kg: 0 },
  { nombre: 'Morral', kg: 12, precio: 120, nota: 'Suma 12 kg a lo que cargás encima' },
  { nombre: 'Mochila de cuero', kg: 26, precio: 350, nota: 'Suma 26 kg a lo que cargás encima' },
  { nombre: 'Mochila de minero', kg: 50, precio: 2200, nota: 'Suma 50 kg a lo que cargás encima' },
  { nombre: 'Mochila con armazón', kg: 80, precio: 4700, nota: 'Suma 80 kg a lo que cargás encima' }
]
sigue(MOCHILAS, (u) => ({ kg: u.kg + 30, nota: `Suma ${u.kg + 30} kg a lo que cargás encima` }))
export const PISONES = [
  { nombre: 'Sin pisón' },
  { nombre: 'Pisón de relleno', radio: 0.42, tiempo: 0.6, precio: 70, metal: '#6b6560', nota: 'Tapa de un golpe los pozos que dejan las vetas del piso, y levanta paredes' },
  { nombre: 'Pisón pesado', radio: 0.62, tiempo: 0.48, precio: 220, metal: '#a3adb8', nota: 'Rellena zonas más grandes en cada golpe' }
]
/** Lo que se puede llevar en la mano, en el orden de los números de la barra */
export const HERRAMIENTAS = {
  pala: { L: PALAS, dice: 'Cava la tierra de arriba. No puede con la piedra ni con las vetas.' },
  pico: { L: PICOS, dice: 'Saca piedra, tierra y vetas.' },
  pison: { L: PISONES, dice: 'Tapa pozos hasta el nivel del piso, y con clic derecho levanta paredes o alisa.' }
}
// Son los niveles de un solo nodo: cada uno reemplaza al anterior. Medidas de la caja por dentro (m). base: altura del piso de la caja. roce: con el suelo. cupo: minerales que entran, sin mejoras.
export const CARROS = [
  { modelo: 'trineo', nombre: 'Trineo de tablas', ancho: 0.6, alto: 0.26, largo: 0.82, base: 0.12, masa: 22, roce: 0.32, freno: 0.42, precio: 20, cupo: 15, nota: 'Sin ruedas, se arrastra. Entran 15 minerales' },
  { modelo: 'carro', nombre: 'Carro de ruedas', ancho: 0.7, alto: 0.4, largo: 1.0, base: 0.22, masa: 32, roce: 0.07, freno: 0.26, precio: 110, cupo: 25, nota: 'Rueda liviano. Entran 25 minerales' },
  { modelo: 'vagoneta', nombre: 'Vagoneta de hierro', ancho: 0.86, alto: 0.52, largo: 1.24, base: 0.26, masa: 55, roce: 0.04, freno: 0.16, precio: 380, cupo: 40, nota: 'Entran 40 minerales' }
]
sigue(CARROS, (u) => ({ cupo: u.cupo + 15, nota: `Entran ${u.cupo + 15} minerales` }))
// Del sexto en adelante es más grande
CARROS.forEach((c, i) => { if (i > 2) c.nombre = `${i > 4 ? 'Vagón de carga' : CARROS[2].nombre} ${i + 1}`; if (i > 4) Object.assign(c, { modelo: 'vagon', ancho: 1, alto: 0.64, largo: 1.46, base: 0.28, masa: 70, roce: 0.035, freno: 0.13 }) })
// Galpón (m), por nivel. El primero viene de regalo. Solo crece hacia -x y +z: lo que ya está armado no se mueve.
export const GALPONES = [
  { nombre: 'Galpón', x0: -3.5, z1: 3.5 },
  { nombre: 'Galpón con ala', x0: -6, z1: 3.5, precio: 350, nota: 'Más piso hacia el costado del banco' },
  { nombre: 'Galpón largo', x0: -6, z1: 6, precio: 2500, nota: 'El doble de lugar para cintas y contenedores' },
  { nombre: 'Galpón fábrica', x0: -9, z1: 8, precio: 6200, nota: 'Entra un circuito grande' },
  { nombre: 'Galpón industrial', x0: -12, z1: 10, precio: 14000, nota: 'Lugar para varias líneas de máquinas' },
  { nombre: 'Nave de fundición', x0: -15, z1: 12, precio: 27000, nota: 'Entran varias líneas de punta a punta' },
  { nombre: 'Nave doble', x0: -16.5, z1: 13, precio: 55000, nota: 'Lugar para otra fila de contenedores' },
  { nombre: 'Complejo minero', x0: -18, z1: 14, precio: 100000, nota: 'Lugar para una fábrica entera, con todos sus elevadores de carga' },
  { nombre: 'Gran acería', x0: -21, z1: 16, precio: 170000, nota: 'Otra ala para contenedores y máquinas. Ahí abajo hay roca viva: los elevadores de carga van más al centro' },
  { nombre: 'Ciudad minera', x0: -24, z1: 18, precio: 260000, nota: 'El galpón más grande que se puede levantar' }
]
/** Oficina del jefe: un cuarto detrás de la pared del elevador. puerta: tramo de z, que no choca con los postes en ningún tamaño del galpón. */
export const OFICINA = { x0: 3.24, x1: 6.1, z0: 0.6, z1: 3.5, alto: 2.35, puerta: [1.62, 2.42] }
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
  { nombre: 'Malacate de hierro', v: 1.8, precio: 130, nota: 'Sube y baja a 1,8 metros por segundo' },
  { nombre: 'Motor a vapor', v: 2.8, precio: 190, nota: 'Sube y baja a 2,8 metros por segundo' },
  { nombre: 'Motor diésel', v: 4, precio: 420, nota: 'Sube y baja a 4 metros por segundo' },
  { nombre: 'Motor eléctrico', v: 5.6, precio: 850, nota: 'Sube y baja a 5,6 metros por segundo' },
  { nombre: 'Motor de doble bobina', v: 7.6, precio: 1800, nota: 'Sube y baja a 7,6 metros por segundo' },
  { nombre: 'Motor de alta tensión', v: 10, precio: 5600, nota: 'Sube y baja a 10 metros por segundo: al fondo en unos segundos' }
]
/** Pisos del elevador. Cada uno es una zona de la mina. y: su altura al lado del elevador. zona: ver zonas.js; tramos: en qué zonas sigue hacia el fondo, y desde qué z. cuantas: vetas que hay; vetas: de cada 100, cuántas son de cada mineral: [al lado del elevador, en el fondo del túnel]; en el medio va pasando de una a otra. El primero viene hecho.
    Con otras alturas o vetas cambia la mina: hay que tratar las partidas guardadas como se hizo con PISOS_4 y PISOS_10. */
export const POZOS = [
  { nombre: 'Piso 1: Tierra', y: -4.4, zona: 'tierra', tramos: [['arcilla', -132]], cuantas: 320, vetas: { 1: [80, 40], 3: [16, 32], 22: [4, 18], 4: [0, 10] } },
  { nombre: 'Piso 2: Roca con musgo', y: -14, zona: 'raices', tramos: [['pizarra', -91], ['arenisca', -184]], precio: 4000, nota: 'A 14 m. Mucho hierro y, yendo hacia el fondo, jade, plata y oro', cuantas: 520, vetas: { 4: [32, 26], 3: [24, 8], 1: [22, 8], 22: [14, 6], 8: [3, 12], 23: [4, 18], 5: [1, 22] } },
  { nombre: 'Piso 3: Geoda', y: -26, zona: 'geoda', tramos: [['sal', -141]], precio: 45000, nota: 'A 26 m. Oro, plata y amatista; al fondo, titanio, esmeralda y zafiro', cuantas: 660, vetas: { 5: [28, 12], 23: [26, 12], 4: [18, 4], 8: [12, 4], 6: [12, 22], 24: [2, 20], 26: [2, 15], 25: [0, 11] } },
  { nombre: 'Piso 4: Roca de fuego', y: -40, zona: 'brasa', tramos: [['cristal', -141]], precio: 350000, nota: 'El fondo de la mina. Titanio, rubí y zafiro; al fondo, diamante y ópalo de fuego', cuantas: 800, vetas: { 24: [32, 18], 5: [14, 2], 23: [12, 0], 25: [16, 14], 26: [10, 12], 9: [14, 20], 10: [2, 18], 27: [0, 16] } }
]
for (const p of POZOS) if (p.nota) p.nota += '. De cada 100 vetas, cerca del elevador y al fondo del túnel: ' + Object.entries(p.vetas).sort((a, b) => a[1][1] - a[1][0] - b[1][1] + b[1][0]).map(([t, [a, b]]) => `${MINERALES[t].nombre} ${a} y ${b}`).join(', ')
/** Cómo son las vetas: [grosor (m), largo en manchones] */
export const FORMA_VETA = { 1: [0.5, 5], 3: [0.36, 4], 4: [0.4, 4], 5: [0.25, 4], 6: [0.24, 2], 8: [0.23, 2], 9: [0.22, 2], 10: [0.21, 2], 22: [0.4, 4], 23: [0.29, 4], 24: [0.3, 3], 25: [0.23, 2], 26: [0.22, 2], 27: [0.23, 2] }
/** El piso baja de a poco al alejarse del elevador: cada tantos metros, una rampa corta. techo: hasta dónde se puede cavar para arriba (m sobre el piso) */
export const SUELO = { cada: 20, seguido: 12 /* desde la mina 7 */, largo: 3, baja: 0.4, techo: 3.1 }
/** Los pisos de las partidas de hasta la versión 4, que siguen con su mina y sus vetas (MINERALES.arriba y NUEVAS) */
const PISOS_4 = [
  { nombre: 'Un piso, a 3 m', y: -3.4 },
  { nombre: 'Dos pisos, hasta 10 m', y: -10, precio: 90, nota: 'Abre una galería a 10 m, donde ya hay cobre' },
  { nombre: 'Tres pisos, hasta 18 m', y: -18, precio: 220, nota: 'Abre una galería a 18 m, con cobre y hierro' },
  { nombre: 'Cuatro pisos, hasta 26 m', y: -26, precio: 480, nota: 'Abre una galería a 26 m, donde aparece el oro' },
  { nombre: 'Cinco pisos, hasta 34 m', y: -34, precio: 950, nota: 'Abre una galería a 34 m, entre oro y amatista' },
  { nombre: 'Seis pisos, hasta 42 m', y: -42, precio: 1700, nota: 'Llega al cristal azul: plata, zafiro y diamante' },
  { nombre: 'Siete pisos, hasta 50 m', y: -50, precio: 2800, nota: 'Abre una galería a 50 m, en pleno cristal azul' },
  { nombre: 'Ocho pisos, hasta 58 m', y: -58, precio: 4400, nota: 'Llega a la roca de fuego, donde hay titanio y ópalo' },
  { nombre: 'Nueve pisos, hasta 66 m', y: -66, precio: 6800, nota: 'Abre una galería a 66 m, entre titanio y ópalo' },
  { nombre: 'Diez pisos, hasta 74 m', y: -74, precio: 9800, nota: 'El fondo de la mina' }
]
/** Los diez de la mina 10 para atrás */
const PISOS_10 = [
  { nombre: 'Piso 1: Tierra', y: -4.4, zona: 'tierra', cuantas: 270, vetas: { 1: 88, 3: 12 } },
  { nombre: 'Piso 2: Piedra', y: -12, zona: 'piedra', precio: 10000, nota: 'A 12 m. Carbón, cobre y algo de estaño', cuantas: 370, vetas: { 1: 55, 3: 35, 22: 10 } },
  { nombre: 'Piso 3: Roca con musgo', y: -19.5, zona: 'raices', precio: 20000, nota: 'A 19 m. Aparecen el hierro y, muy cada tanto, el jade', cuantas: 450, vetas: { 1: 35, 3: 30, 22: 20, 4: 12, 8: 3 } },
  { nombre: 'Piso 4: Pizarra', y: -27, zona: 'pizarra', precio: 44220, nota: 'A 27 m. Mucho hierro, jade y la primera plata', cuantas: 500, vetas: { 1: 28, 4: 35, 22: 17, 3: 12, 8: 5, 23: 3 } },
  { nombre: 'Piso 5: Roca roja', y: -34.5, zona: 'arcilla', precio: 90500, nota: 'A 34 m. Hierro y las primeras vetas de oro', cuantas: 580, vetas: { 4: 38, 1: 22, 5: 15, 3: 12, 23: 8, 8: 4, 9: 1 } },
  { nombre: 'Piso 6: Arenisca', y: -42, zona: 'arenisca', precio: 100900, nota: 'A 42 m. Oro, plata y las primeras amatistas', cuantas: 650, vetas: { 4: 28, 5: 24, 23: 18, 1: 18, 6: 6, 8: 4, 9: 2 } },
  { nombre: 'Piso 7: Salina', y: -49.5, zona: 'sal', precio: 330300, nota: 'A 49 m. Mucha plata, titanio y alguna esmeralda', cuantas: 630, vetas: { 23: 28, 4: 20, 5: 18, 1: 14, 24: 8, 6: 7, 26: 5 } },
  { nombre: 'Piso 8: Geoda', y: -57, zona: 'geoda', precio: 530000, nota: 'A 57 m. Amatista por todos lados, y los primeros zafiros', cuantas: 670, vetas: { 6: 22, 23: 20, 24: 18, 5: 14, 1: 12, 25: 7, 26: 5, 9: 2 } },
  { nombre: 'Piso 9: Cristal azul', y: -64.5, zona: 'cristal', precio: 800000, nota: 'A 64 m. Zafiro, titanio y los primeros diamantes', cuantas: 705, vetas: { 24: 26, 25: 16, 23: 16, 6: 12, 1: 10, 9: 8, 10: 7, 26: 5 } },
  { nombre: 'Piso 10: Roca de fuego', y: -72, zona: 'brasa', precio: 1150000, nota: 'El fondo de la mina: rubí, diamante y ópalo de fuego', cuantas: 790, vetas: { 24: 30, 9: 18, 27: 14, 10: 12, 5: 10, 1: 10, 25: 6 } }
]
/** v: con qué mina se juega. 4: la de las partidas de hasta la versión 4; 5: la cuadrada, de 64 m de lado; 6: un túnel largo (`TUNEL`); 7: el mismo túnel con más bajada; 8: 80 m más larga; 9: 340 m de largo; 10: de 280 m y con todo el ancho de punta a punta; 11: la de ahora, igual de larga y con cuatro pisos en vez de diez */
export const MUNDO = { v: 11 }
/** La mina de ahora (m). Hacia adelante (-z) es un túnel ancho; atrás queda la zona de carga, debajo de donde puede llegar el galpón con sus elevadores de carga. x0, x1: paredes. fondo: dónde termina. xc: pared de la zona de carga del lado en que crece el galpón. zc: su pared de atrás. za, zb: hasta la 9, entre esas dos se angostaba. */
export const TUNEL = { x0: -18.4 /* -6.4 hasta la 9 */, x1: 9.6, fondo: -281.4 /* -341.4 en la 9; -217.4 en la 8; -137.4 en la 6 y la 7 */, xc: -18.4, zc: 14.4, za: -7, zb: -13 }
/** Pone la mina con la que se guardó una partida. Hay que llamarlo antes de armar el terreno */
export function mundoViejo(v) { MUNDO.v = v; if (v < 10) { TUNEL.x0 = -6.4; TUNEL.fondo = v < 8 ? -137.4 : v < 9 ? -217.4 : -341.4 } if (v < 11) POZOS.splice(0, POZOS.length, ...(v < 5 ? PISOS_4 : PISOS_10)) }
/** Al pasar a la mina de cuatro pisos: con cuántos queda quien tenía `n` comprados (sin contar el primero), y lo que se le devuelve de lo que pagó de más. v: su mina */
export function pisosNuevos(n, v) { const q = n > 6 ? 3 : n > 3 ? 2 : n > 0 ? 1 : 0, suma = (L, k) => L.slice(1, k + 1).reduce((a, p) => a + p.precio, 0); return { pozo: q, vuelve: Math.max(0, suma(v < 5 ? PISOS_4 : PISOS_10, n) - suma(POZOS, q)) } }
/** Qué parte de un piso hay que tener abierta para poder comprar el que sigue */
export const ABIERTO = 0.33
export const ELEV_X = 0.84
/** El rectángulo que ocupa la plataforma */
export const pozoDe = (n) => { const p = PLATAFORMAS[n]; return { x0: ELEV_X, x1: ELEV_X + p.w, z0: -p.l / 2, z1: p.l / 2 } }
// Lo que se abre y mejora del circuito. cada: segundos por venta. cupo: minerales que guarda (de a 16, un piso del cajón). rapidez (m/s).
export const VENTAS = [
  { nombre: 'Un cajero dormido', cada: 1 },
  { nombre: 'Un cajero despierto', cada: 0.75, precio: 100, nota: 'Vende un tercio más rápido, y ya podés armar otras' },
  { nombre: 'Balanza nueva', cada: 0.55, precio: 800, nota: 'Vende casi dos por segundo' },
  { nombre: 'Dos cajeros', cada: 0.42, precio: 1700, nota: 'Vende más de dos por segundo' },
  { nombre: 'Caja registradora', cada: 0.33, precio: 2900, nota: 'Vende tres por segundo' },
  { nombre: 'Mostrador doble', cada: 0.25, precio: 7400, nota: 'Vende cuatro por segundo' },
  { nombre: 'Venta por mayor', cada: 0.18, precio: 19000, nota: 'Vende más de cinco por segundo' },
  { nombre: 'Casa exportadora', cada: 0.125, precio: 55000, nota: 'Vende ocho por segundo' }
]
export const ALMACENES = [
  { nombre: 'Sin almacenes' },
  { nombre: 'Cajón de tablas', cupo: 80, precio: 35, nota: 'Ya podés armar almacenes de 80 minerales, en el galpón y en la mina' },
  { nombre: 'Cajón alto', cupo: 112, precio: 1100, nota: 'Entran 112 minerales en cada almacén' },
  { nombre: 'Cajón de silo', cupo: 144, precio: 2100, nota: 'Entran 144 minerales en cada almacén' },
  { nombre: 'Silo reforzado', cupo: 192, precio: 4700, nota: 'Entran 192 minerales en cada almacén' },
  { nombre: 'Torre de acopio', cupo: 240, precio: 11000, nota: 'Entran 240 minerales en cada almacén: llega casi al techo' }
]
for (const a of ALMACENES) if (a.cupo) a.ve = a.cupo // los que se ven
sigue(ALMACENES, (u) => ({ cupo: u.cupo + 48, nota: `Entran ${u.cupo + 48} minerales en cada almacén` }))
/** De qué nivel es el modelo de algo que se mejora sin fin: `de` dice desde qué nivel va cada uno. Después del 10 ya no cambia. */
export const modeloDe = (n, de) => { let k = 1; de.forEach((d, i) => { if (n >= d) k = i + 1 }); return k }
export const NIVELES = { almacen: [1, 2, 3, 4, 5, 7, 10], vagonetas: [1, 3, 5, 8], contenedor: [1, 3, 6, 10] }
export const CINTAS = [
  { nombre: 'Sin cintas' },
  { nombre: 'Cinta de lona', rapidez: 0.4, precio: 50, nota: 'Ya podés armar cintas que llevan el mineral solas' },
  { nombre: 'Cinta engrasada', rapidez: 0.6, precio: 250, nota: 'La mitad más rápido que la primera' },
  { nombre: 'Cinta con motor', rapidez: 0.85, precio: 1200, nota: 'Más del doble de rápido que la primera' },
  { nombre: 'Cinta de goma', rapidez: 1.15, precio: 2500, nota: 'Casi tres veces más rápido que la primera' },
  { nombre: 'Cinta de alta velocidad', rapidez: 1.5, precio: 4700, nota: 'Casi cuatro veces más rápido que la primera' },
  { nombre: 'Cinta de acero', rapidez: 1.9, precio: 7400, nota: 'Casi cinco veces más rápido que la primera' },
  { nombre: 'Cinta magnética', rapidez: 2.4, precio: 30000, nota: 'Seis veces más rápido que la primera' }
]
// Máquinas del circuito. cada: segundos por pieza.
export const COMPACTADORES = [
  { nombre: 'Sin compactador' },
  { nombre: 'Compactador a mano', cada: 4, precio: 120, nota: 'Ya podés armar compactadores: la tierra sale como abono y la piedra como adoquín, que valen el triple' },
  { nombre: 'Compactador de rodillo', cada: 2.4, precio: 300, nota: 'Una pieza cada 2,4 segundos' },
  { nombre: 'Compactador a vapor', cada: 1.3, precio: 900, nota: 'Una pieza cada 1,3 segundos' },
  { nombre: 'Compactador doble', cada: 0.8, precio: 2700, nota: 'Una pieza cada 0,8 segundos' },
  { nombre: 'Compactador hidráulico', cada: 0.5, precio: 7400, nota: 'Dos piezas por segundo' },
  { nombre: 'Compactador industrial', cada: 0.3, precio: 19000, nota: 'Más de tres piezas por segundo' }
]
export const HORNOS = [
  { nombre: 'Sin horno' },
  { nombre: 'Horno de barro', cada: 5, precio: 250, nota: 'Ya podés armar hornos: cobre, hierro y oro salen en lingotes, que valen el triple' },
  { nombre: 'Horno de ladrillo', cada: 3, precio: 480, nota: 'Un lingote cada 3 segundos' },
  { nombre: 'Horno de fundición', cada: 1.6, precio: 1400, nota: 'Un lingote cada 1,6 segundos' },
  { nombre: 'Horno de arco', cada: 1, precio: 12000, nota: 'Un lingote por segundo' },
  { nombre: 'Alto horno', cada: 0.6, precio: 17000, nota: 'Un lingote cada 0,6 segundos' },
  { nombre: 'Horno de plasma', cada: 0.35, precio: 55000, nota: 'Casi tres lingotes por segundo' }
]
export const PRENSAS = [
  { nombre: 'Sin prensa' },
  { nombre: 'Prensa de tornillo', cada: 6, precio: 300, nota: 'Ya podés armar prensas: preparan amatista, jade, rubí y diamante para pulir' },
  { nombre: 'Prensa de palanca', cada: 3.6, precio: 800, nota: 'Una piedra cada 3,6 segundos' },
  { nombre: 'Prensa hidráulica', cada: 2, precio: 1400, nota: 'Una piedra cada 2 segundos' },
  { nombre: 'Prensa doble', cada: 1.3, precio: 7400, nota: 'Una piedra cada 1,3 segundos' },
  { nombre: 'Prensa de vapor', cada: 0.8, precio: 20000, nota: 'Una piedra cada 0,8 segundos' },
  { nombre: 'Prensa industrial', cada: 0.45, precio: 71000, nota: 'Más de dos piedras por segundo' }
]
export const PULIDORAS = [
  { nombre: 'Sin pulidora' },
  { nombre: 'Piedra de pulir', cada: 8, precio: 400, nota: 'Ya podés armar pulidoras: las piedras prensadas salen como joyas, que valen casi seis veces la piedra' },
  { nombre: 'Pulidora a correa', cada: 5, precio: 1000, nota: 'Una joya cada 5 segundos' },
  { nombre: 'Pulidora de precisión', cada: 2.8, precio: 1700, nota: 'Una joya cada 2,8 segundos' },
  { nombre: 'Pulidora doble', cada: 1.8, precio: 9900, nota: 'Una joya cada 1,8 segundos' },
  { nombre: 'Pulidora de diamante', cada: 1.1, precio: 27000, nota: 'Una joya cada 1,1 segundos' },
  { nombre: 'Pulidora láser', cada: 0.6, precio: 100000, nota: 'Una joya cada 0,6 segundos' }
]
/** cada: segundos por mineral que mete en la caja */
export const EMPAQUETADORAS = [
  { nombre: 'Sin empaquetadora' },
  { nombre: 'Empaquetadora a mano', cada: 0.5, precio: 450, nota: 'Ya podés armar empaquetadoras y entregas de paquetes. Junta 20 minerales iguales en un paquete, que en la entrega se paga un 25 % más' },
  { nombre: 'Empaquetadora a pedal', cada: 0.3, precio: 1200, nota: 'Un paquete cada 6 segundos' },
  { nombre: 'Empaquetadora a vapor', cada: 0.18, precio: 4000, nota: 'Un paquete cada 3,6 segundos' },
  { nombre: 'Empaquetadora eléctrica', cada: 0.1, precio: 13000, nota: 'Un paquete cada 2 segundos' },
  { nombre: 'Línea de empaque', cada: 0.06, precio: 45000, nota: 'Casi un paquete por segundo' }
]
export const MAQUINAS = { compactador: COMPACTADORES, horno: HORNOS, prensa: PRENSAS, pulidora: PULIDORAS, empaquetadora: EMPAQUETADORAS }
/** Elevador de carga: una jaula con un cajón, sin mejoras. v (m/s). cajones: minerales que entran en cada nivel del cajón; son los de los contenedores del galpón, porque es el mismo cajón. Después del último sigue creciendo de a `mas`, sin que se vea. */
export const MONTA = { v: 1.6, cajones: [80, 112, 144, 192], mas: 48 }
const cajon = (n) => MONTA.cajones[n] ?? MONTA.cajones.at(-1) + (n + 1 - MONTA.cajones.length) * MONTA.mas
/** Lo que se puede poner de a muchos arrastrando: uno y varios */
export const VARIOS = { cinta: ['cinta', 'cintas'], cintamina: ['cinta', 'cintas'], riel: ['riel', 'rieles'], foco: ['foco', 'focos'] }
// Lo que se arma adentro de la mina, en tramos de 0,8 m. Al sacarlo se devuelve lo pagado, salvo las PIEZAS, que van al inventario.
export const TRAMO = 0.8 // w: celdas de lado; sube: cuántas veces lo que salió la anterior; hasta: lo más que llega a salir
/** Containers y almacenes: cada uno sale un poco más que el anterior, estén donde estén, hasta un tope */
const PRECIO_C = { precio: 150, sube: 1.15, hasta: 60000 }, PRECIO_A = { precio: 100, sube: 1.12, hasta: 25000 }
export const MINA = {
  riel: { nombre: 'Riel', precio: 3, nodo: 'rieles' },
  vagoneta: { nombre: 'Vagoneta', precio: 500, precios: [500, 1400, 2900, 8400, 25000, 110000], nodo: 'vagonetas' },
  cintamina: { nombre: 'Cinta', precio: 6, nodo: 'cintamina' },
  contenedor: { nombre: 'Container', ...PRECIO_C, w: 2, nodo: 'contenedor' },
  almacenmina: { nombre: 'Almacén', ...PRECIO_A, nodo: 'almacen' },
  gruamina: { nombre: 'Brazo de carga', precio: 800, nodo: 'grua' },
  taladro: { nombre: 'Taladro secuencial', precio: 1000, precios: [1000, 2000, 4700, 14000, 52000, 202500], nodo: 'taladro' },
  automatico: { nombre: 'Taladro automático', precio: 1000, sube: 1.25, nodo: 'taladro' },
  foco: { nombre: 'Foco con cable', precio: 10, nodo: 'luzmina' }
}
export const RIELES = [{ nombre: 'Sin rieles' }, { nombre: 'Rieles de mina', precio: 60, nota: 'Ya podés tender vías en la mina. El carro rueda mucho más liviano sobre ellas' }]
/** cupo: minerales. v: metros por segundo */
export const VAGONETAS = [
  { nombre: 'Sin vagonetas' },
  { nombre: 'Vagoneta de mina', cupo: 120, v: 1.8, precio: 140, nota: 'Anda sola por los rieles: junta 120 minerales y los descarga en un elevador de carga, un container o una cinta pegados a la vía' },
  { nombre: 'Vagoneta reforzada', cupo: 180, v: 2.6, precio: 360, nota: 'Lleva 180 minerales y anda más rápido' },
  { nombre: 'Vagoneta a motor', cupo: 260, v: 3.6, precio: 1000, nota: 'Lleva 260 minerales, al doble de velocidad' },
  { nombre: 'Vagoneta diésel', cupo: 360, v: 4.8, precio: 3700, nota: 'Lleva 360 minerales y anda un tercio más rápido' },
  { nombre: 'Vagoneta eléctrica', cupo: 500, v: 6, precio: 12000, nota: 'Lleva 500 minerales, a 6 metros por segundo' },
  { nombre: 'Vagoneta blindada', cupo: 700, v: 7.5, precio: 39000, nota: 'Lleva 700 minerales, a 7,5 metros por segundo' }
]
sigue(VAGONETAS, (u) => ({ cupo: u.cupo + 200, nota: `Lleva ${(u.cupo + 200).toLocaleString('es-AR')} minerales` }))
/** Los containers de la mina. cupo: minerales */
export const CONTENEDORES = [
  { nombre: 'Sin containers' },
  { nombre: 'Container', cupo: 2000, precio: 400, nota: 'Ya podés poner containers en la mina y en el galpón: entran 2.000 minerales. Se llenan con cintas y taladros, y las vagonetas cargan o descargan ahí. Al levantarlos se llevan lo que tienen' },
  { nombre: 'Container alto', cupo: 3000, precio: 2200, nota: 'Entran 3.000 minerales en cada uno' },
  { nombre: 'Container reforzado', cupo: 4500, precio: 5600, nota: 'Entran 4.500 minerales en cada uno' },
  { nombre: 'Container de acero', cupo: 6500, precio: 16000, nota: 'Entran 6.500 minerales en cada uno' }
]
sigue(CONTENEDORES, (u) => ({ cupo: u.cupo + 2000, nota: `Entran ${(u.cupo + 2000).toLocaleString('es-AR')} minerales en cada uno` }))
/** Cuántos containers puede haber en cada piso de la mina, y cuántos almacenes. En el galpón no hay tope. */
export const CONTENEDORES_MAX = 50
/** Brazos de carga. alcance: desde su centro hasta el de un contenedor (m); max: por piso */
export const BRAZO = { alcance: 2.9, lleva: 100, max: 8 }
export const CINTAS_MINA = [
  { nombre: 'Sin cintas en la mina' },
  { nombre: 'Cinta de mina', rapidez: 0.45, precio: 280, nota: 'Ya podés armar cintas abajo: suben y bajan con el terreno' },
  { nombre: 'Cinta reforzada', rapidez: 0.7, precio: 800, nota: 'Llevan el mineral bastante más rápido' },
  { nombre: 'Cinta eléctrica', rapidez: 1, precio: 1800, nota: 'Más del doble de rápido que la primera' },
  { nombre: 'Cinta de goma', rapidez: 1.35, precio: 3500, nota: 'El triple de rápido que la primera' },
  { nombre: 'Cinta de acero', rapidez: 1.75, precio: 7100, nota: 'Casi cuatro veces más rápido que la primera' },
  { nombre: 'Cinta magnética', rapidez: 2.2, precio: 11000, nota: 'Casi cinco veces más rápido que la primera' }
]
/** cada: segundos por golpe. largo: hasta dónde llega (m). fuerza: cuánto hunde la veta. cupo: minerales en la tolva */
export const TALADROS = [
  { nombre: 'Sin taladro' },
  { nombre: 'Taladro a vapor', cada: 1.1, largo: 6, fuerza: 1.4, cupo: 100, precio: 600, nota: 'Abre dos. El secuencial cava un túnel de 6 m y, si tiene una vía o una cinta, se corre solo al costado y sigue. El automático va contra una mena de la roca madre, que no se acaba nunca' },
  { nombre: 'Taladro diésel', cada: 0.75, largo: 10, fuerza: 2.4, cupo: 120, precio: 1400, nota: 'Llega a 10 m y cava más rápido' },
  { nombre: 'Taladro de diamante', cada: 0.5, largo: 16, fuerza: 4, cupo: 140, precio: 2600, nota: 'Llega a 16 m y parte cualquier veta en un momento' },
  { nombre: 'Taladro hidráulico', cada: 0.42, largo: 24, fuerza: 5.5, cupo: 160, precio: 5900, nota: 'Llega a 24 m, más rápido y con una tolva más honda' },
  { nombre: 'Taladro de tungsteno', cada: 0.36, largo: 34, fuerza: 7.5, cupo: 180, precio: 14000, nota: 'Llega a 34 m de una sola vez' }
]
/** Cuántos taladros secuenciales se pueden tener en toda la partida: puestos o guardados */
export const TALADROS_MAX = 6
/** Empaquetadoras en todo el galpón: las del principio y las que suma la mejora «Más empaquetadoras», hasta 4. Y entregas de paquetes. */
export const EMPAQUETADORAS_BASE = 2, ENTREGAS_MAX = 2, empaquetadorasDe = (e) => EMPAQUETADORAS_BASE + (e.masempaque || 0)
/** Cuántas vagonetas puede haber en toda la mina */
export const VAGONETAS_MAX = 6
/** Las tres mejoras de pasar minerales más rápido ya no existen: lo que se pagó por cada nivel, para devolverlo */
export const SACADAS = { rastra: [45, 200], descarga: [900, 2000, 4300, 11000, 27000], cargarapida: [1600, 3400, 9300, 24000] }
/** Lo que sale la próxima pieza, teniendo ya `tengo` de esa clase */
export const precioMina = (t, tengo) => { const { precio, precios, sube, hasta = Infinity } = MINA[t] || OBRA[t]; return sube ? Math.min(hasta, Math.round(precio * sube ** tengo)) : precios ? precios[Math.min(tengo, precios.length - 1)] : precio }
/** Cuántas cintas entran en cada piso de la mina, conectadas o no */
export const CINTAS_MAX = 50
/** Piedra o tierra que saca un taladro por cada 30 cm que abre (kg). No ocupa más de media tolva, así siempre hay lugar para las vetas. */
export const ESCOMBRO = 4
/** Lo que al levantarlo va al inventario y de ahí se vuelve a poner. No devuelve plata. */
export const PIEZAS = ['taladro', 'riel', 'cinta', 'contenedor', 'almacen', 'automatico']
/** Cintas, containers y almacenes son los mismos arriba y abajo: en el inventario hay una sola clase, y al ponerla cambia cómo se ve. Acá, lo armado y la pieza que es. */
const ES = { cintamina: 'cinta', almacenmina: 'almacen', contgalpon: 'contenedor' }, EN_MINA = { cinta: 'cintamina', almacen: 'almacenmina' }, EN_GALPON = { contenedor: 'contgalpon' }
export const piezaDe = (t) => ES[t] || t
/** Lo que se arma con una pieza en cada lugar */
export const puestaEn = (t, mina) => (mina ? EN_MINA : EN_GALPON)[t] || t
/** ¿Lo armado vuelve al inventario? ¿Y se lleva lo que tiene adentro? */
export const esParte = (t) => PIEZAS.includes(piezaDe(t)), esLlena = (t) => LLENAS.includes(piezaDe(t))
/** Los containers y los almacenes, de los dos lados */
export const guarda = (t) => t === 'contenedor' || t === 'contgalpon' || t === 'almacen' || t === 'almacenmina'
/** El secuencial y el automático: entregan igual y comparten las mejoras */
export const esTaladro = (t) => t === 'taladro' || t === 'automatico'
/** Las que al levantarlas se llevan lo que tienen adentro */
export const LLENAS = ['taladro', 'contenedor', 'almacen', 'automatico']
/** Cuándo salen una vagoneta y un elevador de carga. parte: del cupo. seg: segundos desde que juntan el primero; llenos salen igual. */
export const SALIDAS = [{ dice: 'cuando se llena', parte: 1 }, { dice: 'a la mitad', parte: 0.5 }, { dice: 'cada 30 segundos', seg: 30 }, { dice: 'cada 2 minutos', seg: 120 }]
export const toca = (o, cupo, dt) => { const s = SALIDAS[o.sale || 0], n = o.L.length; o.junta = n ? (o.junta || 0) + dt : 0; return n >= Math.ceil(cupo * (s.parte || 1)) || (n > 0 && o.junta >= (s.seg || Infinity)) }
/** Largo máximo del cable entre dos focos (m) */
export const CABLE = 8
// cada: separación al ponerlos en fila
export const FOCOS = [
  { nombre: 'Sin luz eléctrica' },
  { nombre: 'Focos de mina', luz: 5, largo: 9, cada: 5, precio: 45, nota: 'Ya podés poner focos en paredes y techos, cableados de uno a otro desde la caja del elevador' },
  { nombre: 'Focos grandes', luz: 8, largo: 12, cada: 6.2, precio: 130, nota: 'Alumbran más fuerte y más lejos' },
  { nombre: 'Reflectores', luz: 12, largo: 16, cada: 7.4, precio: 340, nota: 'Una galería entera con pocos focos' }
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
  { nombre: 'Piso de chapa', col: ['#5f6164', '#686a6d', '#57595c'], precio: 200, brillo: 0.42, metal: 0.6, nota: 'El carro casi no frena en el galpón' },
  { nombre: 'Baldosas de granito', col: ['#4d4a4c', '#575456', '#454245'], precio: 900, brillo: 0.3, nota: 'Caminás un poco más rápido, y el carro se desliza' },
  { nombre: 'Acero pulido', col: ['#7d858d', '#878f97', '#747c84'], precio: 2000, brillo: 0.22, metal: 0.8, nota: 'El que mejor se camina, y el carro no pesa' }
]
/** Cuánto frena el carro en cada piso del galpón */
export const FRENO_SUELO = [1, 0.75, 0.5, 0.25, 0.16, 0.1]
/** Luz del casco: no reemplaza a la antorcha, pero deja las dos manos libres. luz, largo (m) y abre (rad). */
export const CASCOS = [
  { nombre: 'Sin luz en el casco' },
  { nombre: 'Vela en el casco', luz: 9, largo: 7, abre: 0.62, color: '#ffc27a', precio: 35, nota: 'Alumbra un poco hacia donde mirás' },
  { nombre: 'Lámpara de carburo', luz: 22, largo: 12, abre: 0.6, color: '#ffe2b0', precio: 110, nota: 'Alumbra el doble de lejos' },
  { nombre: 'Lámpara eléctrica', luz: 48, largo: 20, abre: 0.56, color: '#f3f1e6', precio: 300, nota: 'Un chorro de luz blanca de 20 m' }
]
export const LUGAR_CARRO = [-2.6, 0.06, 1.5]
// Lo que se arma en el galpón, en una cuadrícula. w y h: celdas. cupo: minerales que entran. Al sacarlo se devuelve lo pagado, salvo las cintas, que van al inventario.
export const CELDA = 0.5
export const OBRA = {
  cinta: { nombre: 'Cinta', w: 1, h: 1, precio: 6, cupo: 2 },
  almacen: { nombre: 'Almacén', w: 2, h: 2, ...PRECIO_A },
  contgalpon: { nombre: 'Container', w: 3, h: 3, ...PRECIO_C, nodo: 'contenedor' },
  ventanilla: { nombre: 'Ventanilla de venta', w: 3, h: 1, precio: 120, cupo: 10 },
  compactador: { nombre: 'Compactador', w: 2, h: 2, precio: 60 },
  horno: { nombre: 'Horno', w: 2, h: 2, precio: 90 },
  prensa: { nombre: 'Prensa', w: 2, h: 2, precio: 120 },
  pulidora: { nombre: 'Pulidora', w: 2, h: 2, precio: 150 },
  empaquetadora: { nombre: 'Empaquetadora', w: 2, h: 2, precio: 200 },
  entrega: { nombre: 'Entrega de paquetes', w: 3, h: 3, precio: 150, cupo: 18 },
  montacargas: { nombre: 'Elevador de carga', w: 2, h: 2, precio: 0 },
  grua: { nombre: 'Brazo de carga', w: 1, h: 1, precio: 800 }
}

/** Cómo se agrupan las piezas en la barra de armar. El orden es el de las teclas. */
export const GRUPOS = {
  galpon: [['Transporte', ['cinta', 'montacargas', 'grua']], ['Depósito y venta', ['almacen', 'contgalpon', 'ventanilla', 'entrega']], ['Máquinas', ['compactador', 'horno', 'prensa', 'pulidora', 'empaquetadora']]],
  mina: [['Transporte', ['riel', 'vagoneta', 'cintamina', 'gruamina']], ['Depósito', ['contenedor', 'almacenmina']], ['Taladros y luz', ['taladro', 'automatico', 'foco']]]
}

/**
 * Árbol de mejoras: tres líneas que salen del mismo lugar. Cada nodo se abre cuando el anterior (`de`) llega al nivel `req` (1 si no dice).
 * x, y: lugar en el árbol, en pasos; y crece hacia arriba. L: niveles con nombre propio (piso: cuántos vienen de regalo).
 * paso y precios: mejora que suma lo mismo en cada nivel. Los niveles se guardan en la partida con el nombre del nodo: no cambiarlo.
 * pide: cuántos hay que haber vendido en la partida de cada mineral, para poder comprarlo.
 * pronto: se ve, pero todavía no está hecho.
 */
export const RAMAS = {
  personal: { nombre: 'Personal', x: -2.3, y: 1.05, nota: 'Fuerza, herramientas y equipo' },
  superficie: { nombre: 'Superficie', x: 0, y: 1.45, nota: 'Galpón, venta y elevador' },
  mina: { nombre: 'Mina', x: 2.3, y: 1.05, nota: 'Carro, luces y transporte' },
  obras: { nombre: 'Grandes obras', x: 0, y: -1.3, nota: 'Para cuando ya sobra la plata' }
}
/** Segundos que se puede correr sin la mejora de resistencia */
export const AIRE = 4
/** Con la mejora, en su nivel n: el primero se nota mucho */
const aire = (n) => n > 0 ? 6 + n * 3 : AIRE
const obra = (nombre, precio, nota) => [{ nombre: 'Sin construir' }, { nombre, precio, nota }]
export const TABLETS = [{ nombre: 'Sin tablet' }, { nombre: 'Tablet de mejoras', precio: 900, nota: 'Llevás el árbol de mejoras encima: comprás desde el manual, en cualquier lado, sin volver a la mesa' }]
/** El segundo piso del galpón. y: a qué altura queda (m) */
export const ALTILLOS = [{ nombre: 'Un solo piso' }, { nombre: 'Segundo piso', precio: 9300, nota: 'Otro galpón arriba de este, con escalera. Se le llega con cintas en subida o con los elevadores de carga, y entra otro tanto de máquinas' }]
export const ALTO_PISO = 2.9
/** Lo que paga la ventanilla por la antorcha del principio */
export const ANTORCHA = 5
export const RECOLECTORES = [{ nombre: 'Sin recolector' }, { nombre: 'Recolector automático', precio: 100, nota: 'El carro junta solo los minerales que tenga cerca, de a tantos como agarrás vos con «Manos grandes»' }]
export const VIAS = [{ nombre: 'Vías comunes' }, { nombre: 'Vías pulidas', precio: 2700, nota: 'Todas las vagonetas andan un 50 % más rápido sobre los rieles' }]
export const OFICINAS = [{ nombre: 'Sin oficina' }, { nombre: 'Escritorio propio', precio: 560, nota: 'Un cuarto para guardar copias de la partida, ver tus logros y las cuentas de la mina' }]
const pc = (n) => Math.round(n * 100) + '%'
export const RED = {
  // Personal
  pala: { rama: 'personal', x: -3.5, y: 1.55, nombre: 'Pala', L: PALAS, piso: 1 },
  pico: { rama: 'personal', de: 'pala', x: -4.75, y: 2.05, nombre: 'Pico', L: PICOS, piso: 0 },
  muneca: { rama: 'personal', de: 'pico', x: -6.1, y: 2.3, nombre: 'Muñeca suelta', paso: 0.06, precios: [120, 280, 600, 1100, 1800, 4300, 11000], nota: 'Golpes de pico más seguidos', ver: (n) => `+${pc(n * 0.06)} de velocidad` },
  punta: { rama: 'personal', de: 'pico', x: -5.5, y: 3.35, nombre: 'Punta afilada', paso: 0.12, precios: [15, 35, 75, 150, 280, 850, 1800], nota: 'El pico pega más fuerte', ver: (n) => `+${pc(n * 0.12)} de fuerza` },
  certero: { rama: 'personal', de: 'punta', x: -6.85, y: 3.4, nombre: 'Golpe certero', paso: 0.08, precios: [180, 450, 1100, 2200, 4000], nota: 'Cada tanto un golpe de pico a una veta vale por tres', ver: (n) => `${pc(n * 0.08)} de las veces` },
  rinde: { rama: 'personal', de: 'punta', x: -5.75, y: 4.6, nombre: 'Veta rendidora', paso: 0.06, precios: sinFin([250, 700, 1600, 2800, 5600, 12000, 29000]), propios: 7, nota: 'De cada veta que picás sacás más kilos', ver: (n) => `+${pc(n * 0.06)} de mineral` },
  hoja: { rama: 'personal', de: 'pala', x: -3.55, y: 2.85, nombre: 'Golpe ancho', paso: 0.05, precios: [80, 200, 450, 950, 1600], nota: 'Cada golpe de pico o de pala saca más', ver: (n) => `+${pc(n * 0.05)} de tamaño` },
  brazo: { rama: 'personal', de: 'hoja', x: -2.85, y: 3.7, nombre: 'Brazo firme', paso: 0.06, precios: [18, 180, 400, 805, 1500, 3700, 9900], nota: 'Golpes de pico y de pala más seguidos', ver: (n) => `+${pc(n * 0.06)} de velocidad` },
  pison: { rama: 'personal', de: 'hoja', x: -4.15, y: 4.05, nombre: 'Pisón', L: PISONES, piso: 0 },
  bolsillos: { rama: 'personal', de: 'pala', x: -4.55, y: 0.75, nombre: 'Bolsillos', paso: 4, precios: sinFin([30, 75, 150, 360, 530, 1400, 3300]), propios: 7, nota: 'Kilos extra, incluso sin mochila', ver: (n) => `+${n * 4} kg` },
  mochila: { rama: 'personal', de: 'bolsillos', x: -5.85, y: 0.95, nombre: 'Mochila', L: MOCHILAS, piso: 0 },
  manos: { rama: 'personal', de: 'mochila', x: -7.15, y: 1.2, nombre: 'Manos grandes', paso: 1, precios: [50, 150, 310, 610, 970, 1700, 3600], nota: 'Agarrás, tirás y guardás más minerales de una vez', ver: (n) => `${n + 1} por vez` },
  botas: { rama: 'personal', de: 'bolsillos', x: -5.35, y: -0.3, nombre: 'Botas', paso: 0.02, precios: [10, 25, 55, 110, 200], nota: 'Caminás y corrés más rápido', ver: (n) => `+${pc(n * 0.02)} de paso` },
  fuerza: { rama: 'personal', de: 'botas', x: -6.65, y: -0.2, nombre: 'Fuerza', paso: 0.12, precios: [15, 35, 75, 150, 280, 900], nota: 'La carga del carro te frena menos', ver: (n) => `−${pc(n * 0.12)} de peso al tirar` },
  correr: { rama: 'personal', de: 'botas', x: -6.1, y: -1.35, nombre: 'Correr', paso: 0.03, precios: [12, 30, 65, 130, 240], nota: 'Corrés más rápido', ver: (n) => `+${pc(n * 0.03)} al correr` },
  resistencia: { rama: 'personal', de: 'correr', x: -7.45, y: -1.25, nombre: 'Resistencia', paso: 3, precios: [10, 25, 55, 110, 200], nota: 'Aguantás más tiempo corriendo y recuperás el aire antes', ver: (n) => `${aire(n)} segundos corriendo` },
  casco: { rama: 'personal', de: 'pala', x: -3.2, y: 0.15, nombre: 'Casco con luz', L: CASCOS, piso: 0 },
  vista: { rama: 'personal', de: 'casco', x: -4.15, y: -0.75, nombre: 'Vista de minero', paso: 0.25, precios: [12, 30, 70, 150], nota: 'Tus ojos se acostumbran: ves más en lo oscuro', ver: (n) => `+${pc(n * 0.25)} de visión sin luz` },
  tablet: { rama: 'personal', de: 'casco', x: -2.95, y: -1.05, nombre: 'Tablet de mejoras', L: TABLETS, piso: 0 },
  // Superficie
  venta: { rama: 'superficie', x: 0, y: 2.6, nombre: 'Ventanilla de venta', L: VENTAS, piso: 1 },
  almacen: { rama: 'superficie', de: 'venta', x: -1.3, y: 3.15, nombre: 'Almacenes', L: ALMACENES, piso: 0 },
  cinta: { rama: 'superficie', de: 'almacen', x: -1.65, y: 4.35, nombre: 'Cintas', L: CINTAS, piso: 0 },
  lavado: { rama: 'superficie', de: 'cinta', x: -2.85, y: 4.8, nombre: 'Lavado en cinta', paso: 0.05, precios: sinFin([400, 1000, 1900, 3200, 6100, 13000, 29000, 77000]), propios: 8, nota: 'Lo que llega a la ventanilla por una cinta sale limpio y se paga más', ver: (n) => `+${pc(n * 0.05)} al vender por cinta` },
  horno: { rama: 'superficie', de: 'compactador', x: -1.95, y: 6.7, nombre: 'Horno', L: HORNOS, piso: 0 },
  empaquetadora: { rama: 'superficie', de: 'compactador', x: -0.95, y: 7, nombre: 'Empaquetadora', L: EMPAQUETADORAS, piso: 0 },
  masempaque: { rama: 'superficie', de: 'empaquetadora', x: -0.4, y: 8.95, nombre: 'Más empaquetadoras', paso: 1, precios: [3500, 15000], nota: 'Una empaquetadora más para armar en el galpón. El máximo es 4', ver: (n) => `Hasta ${EMPAQUETADORAS_BASE + n} empaquetadoras` },
  compactador: { rama: 'superficie', de: 'cinta', x: -1.8, y: 5.5, nombre: 'Compactador', L: COMPACTADORES, piso: 0 },
  terminado: { rama: 'superficie', de: 'afinado', x: -3.75, y: 7.4, nombre: 'Terminado fino', paso: 0.1, precios: sinFin([900, 1800, 3200, 7400, 16000, 39000, 100000, 220000, 400000, 700000]), propios: 10, nota: 'Todo lo que hacen tus máquinas se vende más caro', ver: (n) => `+${pc(n * 0.1)} al vender lo trabajado` },
  altillo: { rama: 'superficie', de: 'oficina', x: 0, y: 7.6, nombre: 'Segundo piso', L: ALTILLOS, piso: 0 },
  prensa: { rama: 'superficie', de: 'horno', x: -2.6, y: 7.85, nombre: 'Prensa', L: PRENSAS, piso: 0 },
  pulidora: { rama: 'superficie', de: 'prensa', x: -1.35, y: 8.1, nombre: 'Pulidora', L: PULIDORAS, piso: 0 },
  galpon: { rama: 'superficie', de: 'venta', x: 0, y: 3.9, nombre: 'Más espacio', L: GALPONES, piso: 1 },
  oficina: { rama: 'superficie', de: 'galpon', req: 2, x: 0, y: 6.3, nombre: 'Oficina del jefe', L: OFICINAS, piso: 0 },
  luces: { rama: 'superficie', de: 'galpon', x: -0.6, y: 5.15, nombre: 'Luces del galpón', L: LUCES, piso: 0 },
  suelo: { rama: 'superficie', de: 'galpon', x: 0.55, y: 5.15, nombre: 'Piso del galpón', L: SUELOS, piso: 1 },
  motor: { rama: 'superficie', de: 'venta', x: 1.45, y: 3.05, nombre: 'Motor del elevador', L: MOTORES, piso: 1 },
  plataforma: { rama: 'superficie', de: 'motor', x: 1.55, y: 4.35, nombre: 'Plataforma', L: PLATAFORMAS, piso: 1 },
  montacargas: { rama: 'superficie', de: 'plataforma', x: 1.6, y: 5.7, nombre: 'Elevadores de carga', paso: 1, precios: [800, 1200, 1700, 2500, 3400, 5300, 7400, 16000], nota: 'Uno más para armar en el galpón. Para en todos los pisos que tengas: va solo adonde hay carga y sube cuando se llena', ver: (n) => (n === 1 ? '1 elevador de carga' : n + ' elevadores de carga') },
  cajoncarga: { rama: 'superficie', de: 'montacargas', x: 2.35, y: 6.85, nombre: 'Cajón de carga', paso: 1, precios: sinFin([2000, 4300, 9900]), propios: 3, nota: 'Cada elevador de carga lleva más minerales por viaje', ver: (n) => `${cajon(n)} minerales por viaje` },
  grua: { rama: 'superficie', de: 'montacargas', x: 1.65, y: 8.2, nombre: 'Brazos de carga', L: [{ nombre: 'Sin brazos de carga' }, { nombre: 'Brazo de carga', precio: 2500, nota: 'Ya podés armar brazos en el galpón y en la mina. Pasan 100 minerales por viaje de un contenedor a otro, o cargan y vacían un elevador de carga' }], piso: 0 },
  gruafuerza: { rama: 'superficie', de: 'grua', x: 2.95, y: 8.35, nombre: 'Garra grande', paso: 50, precios: [1800, 3200, 5600, 9500, 16000, 27000, 45000, 75000, 125000, 200000, 320000, 500000], nota: 'Los brazos de carga llevan más minerales por viaje', ver: (n) => `${100 + n * 50} minerales por viaje` },
  gruavel: { rama: 'superficie', de: 'grua', x: 1.1, y: 9.35, nombre: 'Motor del brazo', paso: 0.2, precios: [1500, 2800, 5000, 9000, 17000, 32000, 60000, 110000], nota: 'Los brazos de carga se mueven más rápido', ver: (n) => `+${pc(n * 0.2)} de velocidad` },
  velcarga: { rama: 'superficie', de: 'montacargas', x: 0.95, y: 7.05, nombre: 'Motor de carga', paso: 0.4, precios: [1100, 1900, 3000, 5000, 9300, 17000, 29000, 77000], nota: 'Los elevadores de carga suben y bajan más rápido', ver: (n) => `+${pc(n * 0.4)} de velocidad` },
  trato: { rama: 'superficie', de: 'venta', x: -1.05, y: 2.05, nombre: 'Buen trato', paso: 0.04, precios: sinFin([1700, 2800, 5600, 14000, 32000, 60000, 100000, 180000, 250000]), propios: 9, nota: 'Los compradores pagan más por todo lo que vendés', ver: (n) => `+${pc(n * 0.04)} al vender` },
  mostrador: { rama: 'superficie', de: 'venta', x: 1.05, y: 2.0, nombre: 'Mostrador largo', paso: 10, precios: sinFin([180, 500, 1200, 2500, 5600, 7400]), propios: 6, nota: 'Cada ventanilla tiene más minerales esperando para venderse', ver: (n) => `${10 + n * 10} en espera` },
  estantes: { rama: 'superficie', de: 'almacen', x: -2.35, y: 2.55, nombre: 'Fondo falso', paso: 40, precios: sinFin([400, 1000, 1900, 3200, 7400, 16000, 34000]), propios: 7, nota: 'Cada almacén guarda más de lo que se ve, tenga el tamaño que tenga', ver: (n) => `+${n * 40} minerales` },
  afinado: { rama: 'superficie', de: 'compactador', x: -3.05, y: 5.95, nombre: 'Máquinas afinadas', paso: 0.15, precios: [750, 1500, 2500, 4700, 9900, 21000, 55000, 88000, 150000, 220000, 330000, 480000], nota: 'Todas las máquinas del galpón trabajan más rápido', ver: (n) => `+${pc(n * 0.15)} de velocidad` },
  bandejas: { rama: 'superficie', de: 'afinado', x: -4.3, y: 6.35, nombre: 'Bandejas hondas', paso: 8, precios: sinFin([450, 1100, 2000, 4300]), propios: 4, nota: 'En cada máquina entra más trabajo terminado antes de frenarse', ver: (n) => `${SALE + n * 8} terminados` },
  contrapeso: { rama: 'superficie', de: 'motor', x: 2.6, y: 3.6, nombre: 'Contrapeso', paso: 0.6, precios: [80, 220, 600, 1400, 2400], nota: 'La carga frena menos al elevador', ver: (n) => `Aguanta ${pc(n * 0.6)} más de carga` },
  arranque: { rama: 'superficie', de: 'contrapeso', x: 2.7, y: 4.8, nombre: 'Freno de tambor', paso: 0.35, precios: [120, 350, 900, 1800], nota: 'El elevador arranca y para más rápido', ver: (n) => `+${pc(n * 0.35)} de arranque` },
  // Mina
  pozo: { rama: 'mina', x: 2.45, y: 2.45, nombre: 'Pisos del elevador', L: POZOS, piso: 1 },
  carro: { rama: 'mina', x: 3.5, y: 1.55, nombre: 'Carro', L: CARROS, piso: 0 },
  carga: { rama: 'mina', de: 'carro', x: 4.85, y: 1.0, nombre: 'Barandas altas', paso: 3, precios: sinFin([35, 70, 140, 260, 800, 1700, 2500]), propios: 7, nota: 'Entran más minerales en el carro, sea cual sea', ver: (n) => `+${n * 3} minerales` },
  ejes: { rama: 'mina', de: 'carro', x: 3.45, y: 2.85, nombre: 'Ejes engrasados', paso: 0.09, precios: [15, 35, 65, 120, 210], nota: 'El carro te frena menos', ver: (n) => `−${pc(n * 0.09)} de freno` },
  ruedas: { rama: 'mina', de: 'ejes', x: 3.65, y: 4.1, nombre: 'Ruedas anchas', paso: 0.15, precios: [20, 50, 110, 220], nota: 'Se traba menos en la tierra y cuesta más volcarlo', ver: (n) => `+${pc(n * 0.15)} de agarre` },
  rieles: { rama: 'mina', de: 'carro', x: 4.95, y: 2.2, nombre: 'Rieles', L: RIELES, piso: 0 },
  vagonetas: { rama: 'mina', de: 'rieles', x: 6.3, y: 1.95, nombre: 'Vagonetas', L: VAGONETAS, piso: 0 },
  cajahonda: { rama: 'mina', de: 'vagonetas', x: 6.05, y: 0.65, nombre: 'Caja honda', paso: 0.25, precios: sinFin([2900, 4300, 7400, 17000, 28000, 60000]), propios: 6, nota: 'En cada vagoneta entran más minerales, sea cual sea', ver: (n) => `+${pc(n * 0.25)} de capacidad` },
  velvagon: { rama: 'mina', de: 'vagonetas', x: 7.3, y: -0.65, nombre: 'Motor de vagoneta', paso: 2.25 / 7, precios: [1600, 3100, 8100, 20000, 55000, 140000, 210000], nota: 'Las vagonetas andan y arrancan más rápido, sean cuales sean', ver: (n) => `+${pc(n * 2.25 / 7)} de velocidad` },
  cochera: { rama: 'mina', de: 'vagonetas', x: 7.65, y: 1.7, nombre: 'Cochera de vagonetas', paso: 1, precios: [2000, 6000, 15000, 40000], nota: 'Una vagoneta más de las que puede haber en la mina', ver: (n) => `Hasta ${VAGONETAS_MAX + n} vagonetas` },
  brocamena: { rama: 'mina', de: 'tolva', x: 9, y: 1.6, nombre: 'Broca de mena', paso: 0.15, precios: [1500, 3200, 7000, 15000, 33000, 72000, 150000, 300000], nota: 'Los taladros automáticos sacan más minerales por minuto de su mena', ver: (n) => `+${pc(n * 0.15)} de cada mena` },
  acopio: { rama: 'mina', de: 'cochera', x: 7.4, y: 0.5, nombre: 'Tolva de acopio', paso: 452, precios: sinFin([6800, 17000, 49000, 120000]), propios: 4, nota: 'Cada elevador de carga lleva más minerales por viaje de los que se ven en el cajón', ver: (n) => `+${n * 452} minerales por viaje` },
  cintamina: { rama: 'mina', de: 'rieles', x: 5.3, y: 3.45, nombre: 'Cintas de mina', L: CINTAS_MINA, piso: 0 },
  taladro: { rama: 'mina', de: 'cintamina', x: 6.65, y: 3.3, nombre: 'Taladros', L: TALADROS, piso: 0 },
  tolva: { rama: 'mina', de: 'taladro', x: 8, y: 2.85, nombre: 'Tolva honda', paso: 40, precios: sinFin([350, 800, 1500, 2400, 3700, 5900, 9900, 17000]), propios: 8, nota: 'Cada taladro guarda más minerales antes de frenarse', ver: (n) => `+${n * 40} minerales` },
  mecha: { rama: 'mina', de: 'taladro', x: 7.45, y: 4.45, nombre: 'Mecha templada', paso: 0.1, precios: [1100, 1800, 2900, 5000, 8100, 16000], nota: 'Los taladros trabajan más rápido, los dos', ver: (n) => `+${pc(n * 0.1)} de velocidad` },
  apretada: { rama: 'mina', de: 'cintamina', x: 5.95, y: 4.7, nombre: 'Carga apretada', paso: 0.25, precios: [350, 1100, 2200], nota: 'Los minerales van más juntos: todas las cintas, las de la mina y las del galpón, llevan más', ver: (n) => `+${pc(n * 0.25)} de carga por cinta` },
  filon: { rama: 'mina', de: 'mecha', x: 8.75, y: 4.35, nombre: 'Broca de filón', paso: 0.08, precios: sinFin([1400, 2400, 4300, 7800, 16000, 39000, 100000, 250000]), propios: 8, nota: 'Los taladros sacan más kilos de cada veta', ver: (n) => `+${pc(n * 0.08)} de mineral` },
  recolector: { rama: 'mina', de: 'ruedas', x: 3.7, y: 5.35, nombre: 'Recolector automático', L: RECOLECTORES, piso: 0 },
  otrocarro: { rama: 'mina', de: 'recolector', x: 3.75, y: 6.6, nombre: 'Otro carro', paso: 1, precios: [400, 1100, 2500], nota: 'Para jugar con otros: un carro más, igual que el que tenés. Se compra en una sala', ver: (n) => `${n + 1} carros` },
  contenedor: { rama: 'mina', de: 'cintamina', x: 4.85, y: 5.0, nombre: 'Containers', L: CONTENEDORES, piso: 0 },
  vias: { rama: 'mina', de: 'velvagon', x: 8.65, y: -0.35, nombre: 'Vías pulidas', L: VIAS, piso: 0 },
  luz: { rama: 'mina', x: 3.75, y: 0.3, nombre: 'Aceite de antorcha', paso: 0.09, precios: [8, 20, 45, 95, 180], nota: 'La antorcha alumbra más fuerte y más lejos', ver: (n) => `+${pc(n * 0.09)} de luz` },
  luzmina: { rama: 'mina', de: 'luz', x: 4.1, y: -0.95, nombre: 'Luz eléctrica', L: FOCOS, piso: 0 },
  antorchas: { rama: 'mina', de: 'luz', x: 5.05, y: -0.2, nombre: 'Antorchas de pared', paso: 1, precios: [20, 45, 90, 170], nota: 'Una antorcha más. Aparece clavada en una pared del galpón: la sacás y la clavás donde quieras', ver: (n) => (n === 1 ? '1 antorcha' : n + ' antorchas') },
  // Grandes obras: una atrás de la otra, cada una con su pedido. Las claves van a la partida
  camino: { rama: 'obras', x: 0, y: -2.85, nombre: 'Camino al pueblo', L: obra('Camino al pueblo', 250000, 'Llegan más compradores: todas las ventanillas venden un 25 % más rápido'), piso: 0, pide: { 13: 600 } },
  usina: { rama: 'obras', de: 'camino', x: 1.4, y: -2.95, nombre: 'Usina propia', L: obra('Usina propia', 900000, 'Corriente de sobra: todas las máquinas del galpón trabajan un 30 % más rápido'), piso: 0, pide: { 29: 800 } },
  tren: { rama: 'obras', de: 'usina', x: 2.8, y: -2.8, nombre: 'Ramal del tren', L: obra('Ramal del tren', 2500000, 'Las vagonetas y los elevadores de carga andan un 30 % más rápido'), piso: 0, pide: { 30: 1000 } },
  joyeria: { rama: 'obras', de: 'tren', x: 4.2, y: -2.95, nombre: 'Joyería en la capital', L: obra('Joyería en la capital', 7000000, 'Las joyas se venden un 40 % más caras'), piso: 0, pide: { 34: 600, 35: 600 } },
  feria: { rama: 'obras', de: 'joyeria', x: 5.6, y: -2.8, nombre: 'Feria mundial', L: obra('Feria mundial', 18000000, 'La mina se hace conocida en todos lados: todo se vende un 30 % más caro'), piso: 0, pide: { 20: 1000, 21: 600 } },
  monumento: { rama: 'obras', de: 'feria', x: 7, y: -2.95, nombre: 'Monumento al minero', L: obra('Monumento al minero', 45000000, 'La obra más grande que se puede hacer: todo se vende un 50 % más caro'), piso: 0, pide: { 36: 1200 } },
  fama: { rama: 'obras', de: 'camino', x: -1.5, y: -2.95, nombre: 'Fama de la mina', paso: 0.05, precios: sinFin([120000, 160000, 210000, 280000, 370000]), propios: 5, nota: 'Todo lo que vendés vale más', ver: (n) => `+${pc(n * 0.05)} al vender` }
}
/** Cuántos niveles se ven en total. El carro y las herramientas cuentan el que ya se tiene. */
export const topeDe = (k) => { const q = RED[k]; return q.pronto ? 0 : q.precios ? q.precios.length : k === 'carro' ? CARROS.length : q.L.length - 1 + q.piso }
/** Las que no terminan nunca */
export const sinTope = (k) => { const q = RED[k]; return !!(q.propios || q.L?.propios) }
/** Hasta dónde se sube con «Al máximo», en el menú de desarrollador */
export const maximo = (k) => (sinTope(k) ? Math.max(10, RED[k].propios || RED[k].L.propios) : topeDe(k))
export const nivelDe = (e, k) => (e[k] || 0) + (RED[k].piso || 0)
export const precioDe = (e, k) => { const n = nivelDe(e, k), q = RED[k]; return n >= topeDe(k) ? null : q.precios ? q.precios[n] : k === 'carro' ? CARROS[n].precio : q.L[e[k] + 1].precio }
export const abierto = (e, k) => { const { de, req = 1 } = RED[k]; return !de || nivelDe(e, de) >= req || (e[k] || 0) > 0 /* lo que ya se tiene sigue abierto aunque el árbol haya cambiado */ }
const mas = (e, k) => (e[k] || 0) * RED[k].paso
/** Lo que valen las mejoras sumadas */
export const capacidad = (e) => ENCIMA + MOCHILAS[e.mochila].kg + mas(e, 'bolsillos')
/** Minerales por vez al agarrar, tirar y guardar */
export const porVez = (e) => 1 + mas(e, 'manos')
export const andar = (e) => 1 + mas(e, 'botas')
/** Cuánto más rápido se corre, y por cuántos segundos */
export const corrida = (e) => 1 + mas(e, 'correr')
export const aguante = (e) => aire(e.resistencia)
export const alumbra = (e) => 1 + mas(e, 'luz')
export const engrase = (e) => 1 - mas(e, 'ejes')
/** Cuánto pesa la carga del carro para quien tira */
export const aliviado = (e) => 1 - mas(e, 'fuerza')
/** Cuántos minerales entran en el carro */
export const cupoCarro = (e) => (e.carro ? CARROS[e.carro - 1].cupo + mas(e, 'carga') : 0)
/** El taladro con sus mejoras puestas */
export const taladroDe = (e) => { const d = TALADROS[Math.max(1, e.taladro || 0)]; return { ...d, cupo: d.cupo + mas(e, 'tolva'), cada: d.cada / (1 + mas(e, 'mecha')), rinde: 1 + mas(e, 'filon'), mena: 1 + mas(e, 'brocamena') } }
export const velVagon = (e) => (1 + mas(e, 'velvagon')) * (e.vias ? 1.5 : 1) * (e.tren ? 1.3 : 1)
/** Cuánto más juntos van los minerales en las cintas */
export const apretado = (e) => 1 + mas(e, 'apretada')
/** Las vías. vagon: minerales que entran en una vagoneta; vagones: cuántas puede haber en la mina; dep: minerales que entran en un container */
export const tolvaDe = (e) => ({ vagon: Math.round(VAGONETAS[Math.max(1, e.vagonetas || 0)].cupo * (1 + mas(e, 'cajahonda'))), vagones: VAGONETAS_MAX + mas(e, 'cochera'), dep: CONTENEDORES[Math.max(1, e.contenedor || 0)].cupo, alm: obraDe(e).almacen })
/** Un brazo de carga con sus mejoras: minerales por viaje y rapidez */
export const brazoDe = (e) => ({ lleva: BRAZO.lleva + mas(e, 'gruafuerza'), vel: 1 + mas(e, 'gruavel') })
/** El elevador de carga con las suyas */
export const cargaDe = (e) => ({ cajon: Math.min(MONTA.cajones.length - 1, e.cajoncarga || 0), cupo: cajon(e.cajoncarga || 0) + mas(e, 'acopio'), v: MONTA.v * (1 + mas(e, 'velcarga')) * (e.tren ? 1.3 : 1) })
/** Cuánto más pagan los compradores */
export const trato = (e) => (1 + mas(e, 'trato')) * (1 + mas(e, 'fama')) * (e.feria ? 1.3 : 1) * (e.monumento ? 1.5 : 1)
/** Cuánto más se pagan las joyas */
export const joyeria = (e) => (e.joyeria ? 1.4 : 1)
/** Cuánto más se paga lo que hacen las máquinas */
export const terminado = (e) => 1 + mas(e, 'terminado')
/** Cuánto más se paga lo que llega por cinta */
export const lavado = (e) => 1 + mas(e, 'lavado')
/** Lo que suman las mejoras del galpón: lugar en ventanillas, almacenes y bandejas, y apuro de las máquinas */
export const obraDe = (e) => ({ mostrador: OBRA.ventanilla.cupo + mas(e, 'mostrador'), almacen: ALMACENES[Math.max(1, e.almacen || 0)].cupo + mas(e, 'estantes'), sale: SALE + mas(e, 'bandejas'), apuro: (1 + mas(e, 'afinado')) * (e.usina ? 1.3 : 1), vende: e.camino ? 1.25 : 1 })
/** Cuánto más aguanta y arranca el elevador */
export const elevDe = (e) => ({ aguanta: 1 + mas(e, 'contrapeso'), arranca: 1 + mas(e, 'arranque') })
export const agarre = (e) => 1 + mas(e, 'ruedas')
export const vision = (e) => 1 + mas(e, 'vista')
/** La herramienta con sus mejoras puestas */
export function herramienta(e, t) {
  const d = { ...HERRAMIENTAS[t].L[e[t]] }
  if (t === 'pala' || t === 'pico') { d.radio *= 1 + mas(e, 'hoja'); d.tiempo /= 1 + mas(e, 'brazo') + (t === 'pico' ? mas(e, 'muneca') : 0) }
  if (t === 'pico') { d.golpe *= 1 + mas(e, 'punta'); d.certero = mas(e, 'certero'); d.rinde = 1 + mas(e, 'rinde') }
  return d
}
