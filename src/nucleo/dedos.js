// Medidas de la mano derecha (m), para tallarla (herramientas/taller/mano.mjs) y para moverla (src/mano.js). El antebrazo sale hacia +z, el pulgar va hacia +y y el dorso mira a +x; un mango vertical pasa por el origen.
/** La muñeca: acá se une con el antebrazo, que puede venir en otra dirección */
export const MUNECA = [0.0258, 0, 0.094]
/** En primera persona el lente achica lo que está cerca del borde: la mano va más grande */
export const GMANO = 1.36
/** Índice, medio, anular y meñique: nudillo, largo de cada falange y radio en cada articulación */
export const NUDILLO = [[0.0305, 0.0325, -0.021], [0.0322, 0.0111, -0.0245], [0.0308, -0.0103, -0.0205], [0.0268, -0.0312, -0.0125]], LARGO = [[0.042, 0.0255, 0.0215], [0.0455, 0.029, 0.0225], [0.042, 0.027, 0.0225], [0.0335, 0.0205, 0.0195]], RADIO = [0.0108, 0.0101, 0.009, 0.0078], GRUESO = [1, 1.03, 0.98, 0.87]
export const PULGAR = [0.0125, 0.029, 0.05], L_PULGAR = [0.036, 0.031, 0.0262], R_PULGAR = [0.0152, 0.0124, 0.0118, 0.0092]
/** Cómo está tallada: cuánto se dobla cada falange contado desde la mano estirada (grados), cuánto se abre cada dedo y para dónde va cada tramo del pulgar */
export const BASE = { d: [[24, 54, 74], [27, 59, 80], [30, 64, 86], [34, 70, 92]], abre: [0.05, 0.015, -0.025, -0.075], p: [[-0.36, 0.5, -0.79], [-0.24, 0.22, -0.95], [-0.28, 0.04, -0.96]] }
/** Radio de una falange por su nombre: d<dedo><falange>, donde 4 es el pulgar */
export const radioDe = (n) => { const m = /^d(\d)(\d)$/.exec(n); return m ? (+m[1] < 4 ? ((RADIO[+m[2]] + RADIO[+m[2] + 1]) / 2) * GRUESO[+m[1]] : (R_PULGAR[+m[2]] + R_PULGAR[+m[2] + 1]) / 2) : 0 }
