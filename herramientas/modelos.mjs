// Escribe public/modelos/*.modelo.json. Se abren y se retocan en el Taller 3D.
// Las partes que se llaman "metal..." toman el color de la mejora; las "rueda..." giran.
import { writeFileSync, mkdirSync } from 'node:fs'
import { CARROS } from '../src/datos.js'
import { guardarMalla } from '../src/nucleo/malla.js'
mkdirSync('public/modelos', { recursive: true })
let n = 0, usados = new Set()
const MAD = '#6b4a2e', MAD2 = '#5a3d27', MAD3 = '#7a5836', HIE = '#5b5652', OSC = '#2c2826', CUE = '#6a4630', SOGA = '#9a8058'
const mat = (color, rugosidad = 0.9, metal = 0, emision = 0) => ({ color, rugosidad, metal, emision })
const unico = (q) => { let r = q, i = 2; while (usados.has(r)) r = q + ' ' + i++; usados.add(r); return r }
const parte = (nombre, tipo, params, pos, rot, material, esc) => ({ id: 'p' + ++n, nombre: unico(nombre), tipo, params: { facetas: true, ...params }, pos, rot: rot || [0, 0, 0], esc: esc || [1, 1, 1], material })
const caja = (nom, [x, y, z], pos, m, rot, ruido = 0.05, red) => parte(nom, 'caja', { x, y, z, redondeo: red ?? Math.min(0.012, Math.min(x, y, z) * 0.28), seg: 2, ruido, ruidoT: 7 }, pos, rot, m)
const cil = (nom, r1, r2, y, pos, m, rot, seg = 7, ruido = 0.12) => parte(nom, 'cilindro', { r1, r2, y, seg, ruido, ruidoT: 9 }, pos, rot, m)
const guardar = (archivo, nombre, uso, partes) => { usados = new Set(); writeFileSync(`public/modelos/${archivo}.modelo.json`, JSON.stringify({ formato: 'taller3d', version: 1, nombre, uso, colision: '', notas: 'Generado por herramientas/modelos.mjs', partes }, null, 1)) }
const G = Math.PI / 180
/** Hoja de pala: una sola chapa forjada, cóncava y con punta */
function hoja() {
  const F = [[0.838, 0.098], [0.87, 0.114], [0.95, 0.117], [1.03, 0.114], [1.09, 0.1], [1.14, 0.074], [1.178, 0.04], [1.2, 0.012]], C = [-1, -0.72, -0.4, -0.13, 0, 0.13, 0.4, 0.72, 1], P = [], I = [], a = C.length, k = a * F.length, q = (x, y, z, w) => I.push(x, y, z, x, z, w)
  for (const s of [0, 1]) for (const [y, w] of F) for (const u of C) P.push(u * w, y, -0.034 * u * u * (w / 0.117) + (Math.abs(u) < 0.2 ? 0.009 * (1.2 - y) / 0.36 : 0) - s * 0.007 * (1 - 0.7 * Math.max(0, (y - 1.03) / 0.17)))
  for (let j = 0; j < F.length - 1; j++) for (let i = 0; i < a - 1; i++) { const v = i + a * j; q(v, v + 1, v + a + 1, v + a); q(k + v, k + v + a, k + v + a + 1, k + v + 1) }
  for (let j = 0; j < F.length - 1; j++) { const v = a * j, w = v + a - 1; q(v, v + a, k + v + a, k + v); q(w, k + w, k + w + a, w + a) } for (let i = 0; i < a - 1; i++) { const v = a * (F.length - 1) + i; q(i, k + i, k + i + 1, i + 1); q(v, v + 1, k + v + 1, k + v) }
  return guardarMalla({ P: new Float32Array(P), C: new Float32Array(P.length).fill(1), I: new Uint32Array(I) })
}
/** Cabeza del pico: una barra forjada y curva, con ojo para el mango, punta adelante (-z) y azada atrás */
function pica() {
  const F = [[-0.405, 0.006, 0.006], [-0.36, 0.013, 0.013], [-0.27, 0.021, 0.021], [-0.16, 0.026, 0.028], [-0.075, 0.029, 0.033], [-0.045, 0.039, 0.042], [0.045, 0.039, 0.042], [0.075, 0.029, 0.033], [0.15, 0.027, 0.025], [0.22, 0.031, 0.016], [0.28, 0.039, 0.0095], [0.325, 0.043, 0.004]], P = [], I = [], c = 0.36, n = 8
  for (const [z, w, h] of F) { const y = 0.805 - 0.62 * z * z - (z > 0 ? 0.05 * z : 0); for (const [u, v] of [[-1, -1 + c], [-1 + c, -1], [1 - c, -1], [1, -1 + c], [1, 1 - c], [1 - c, 1], [-1 + c, 1], [-1, 1 - c]]) P.push(u * w, y + v * h, z) }
  for (let j = 0; j < F.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; I.push(a, b, b + n, a, b + n, a + n) }
  for (let i = 1; i < n - 1; i++) { const k = (F.length - 1) * n; I.push(0, i + 1, i, k, k + i, k + i + 1) }
  return guardarMalla({ P: new Float32Array(P), C: new Float32Array(P.length).fill(1), I: new Uint32Array(I) })
}

guardar('pico', 'Pico', 'Herramienta en mano. El mango sube por +y y la punta que golpea mira a -z.', [
  cil('mango', 0.02, 0.026, 0.86, [0, 0.4, 0], mat(MAD), null, 7), cil('mango pomo', 0.032, 0.027, 0.05, [0, -0.02, 0], mat(MAD2), null, 7),
  caja('atadura', [0.062, 0.05, 0.062], [0, 0.72, 0], mat(CUE), null, 0.1), caja('atadura 2', [0.056, 0.02, 0.056], [0, 0.675, 0], mat(SOGA), null, 0.1),
  parte('metal cabeza', 'malla', { malla: pica(), sombreado: 'facetado', facetas: undefined }, [0, 0, 0], null, mat(HIE, 0.42, 0.8)), caja('cuña', [0.026, 0.02, 0.05], [0, 0.852, 0], mat(MAD3), null, 0.08), caja('metal remache', [0.088, 0.014, 0.014], [0, 0.803, 0], mat(HIE, 0.35, 0.9))
])
guardar('pala', 'Pala', 'Herramienta en mano. El mango sube por +y y la hoja mira a -z.', [
  cil('mango', 0.019, 0.022, 0.82, [0, 0.38, 0], mat(MAD3), null, 7), cil('empuñadura', 0.019, 0.019, 0.15, [0, -0.05, 0], mat(MAD2), [0, 0, 90 * G], 7),
  cil('metal cuello', 0.03, 0.024, 0.16, [0, 0.8, 0], mat(HIE, 0.5, 0.75), null, 6), caja('metal nervio', [0.03, 0.2, 0.018], [0, 0.94, -0.012], mat(HIE, 0.45, 0.8), null, 0.05),
  parte('metal hoja', 'malla', { malla: hoja(), sombreado: 'facetado', facetas: undefined }, [0, 0, 0], null, mat(HIE, 0.4, 0.8)),
  caja('metal pie i', [0.07, 0.018, 0.034], [0.075, 0.845, -0.006], mat(HIE, 0.5, 0.7)), caja('metal pie d', [0.07, 0.018, 0.034], [-0.075, 0.845, -0.006], mat(HIE, 0.5, 0.7))
])
guardar('pison', 'Pisón', 'Herramienta en mano para rellenar y alisar. La placa va arriba (+y).', [
  cil('mango', 0.024, 0.024, 0.82, [0, 0.38, 0], mat(MAD), null, 7), cil('empuñadura', 0.021, 0.021, 0.2, [0, 0.0, 0], mat(MAD2), [0, 0, 90 * G], 7),
  caja('bloque', [0.17, 0.15, 0.17], [0, 0.84, 0], mat(MAD2), null, 0.05), caja('bloque aro', [0.182, 0.03, 0.182], [0, 0.8, 0], mat(OSC, 0.6, 0.6)), caja('metal placa', [0.24, 0.034, 0.24], [0, 0.93, 0], mat(HIE, 0.45, 0.75), null, 0.03)
])
guardar('rastra', 'Rastra', 'Herramienta en mano para nivelar el piso. La tabla va arriba (+y) y el filo mira a -z.', [
  cil('mango', 0.02, 0.023, 1.02, [0, 0.45, 0], mat(MAD3), null, 7), cil('mango pomo', 0.028, 0.024, 0.045, [0, -0.07, 0], mat(MAD2), null, 7), caja('agarre', [0.05, 0.13, 0.05], [0, 0.22, 0], mat(CUE), null, 0.06),
  cil('metal cuello', 0.031, 0.025, 0.13, [0, 0.93, 0], mat(HIE, 0.5, 0.75), null, 7), caja('tabla', [0.56, 0.115, 0.032], [0, 1.0, -0.008], mat(MAD2), null, 0.03), caja('tabla vieja', [0.5, 0.022, 0.036], [0, 0.968, -0.008], mat(MAD3), null, 0.04),
  caja('metal filo', [0.6, 0.05, 0.016], [0, 1.062, -0.014], mat(HIE, 0.35, 0.85), null, 0.03), ...[-1, 1].flatMap((s) => [caja('metal tirante', [0.018, 0.24, 0.014], [s * 0.095, 0.9, 0.016], mat(HIE, 0.5, 0.75), [0, 0, s * -42 * G], 0.03), caja('metal zuncho', [0.03, 0.13, 0.042], [s * 0.2, 1.0, -0.008], mat(OSC, 0.5, 0.8), null, 0.03), caja('clavo', [0.012, 0.012, 0.01], [s * 0.2, 0.98, 0.016], mat(HIE, 0.4, 0.9)), caja('clavo', [0.012, 0.012, 0.01], [s * 0.2, 1.03, 0.016], mat(HIE, 0.4, 0.9))])
])
guardar('antorcha', 'Antorcha', 'Se lleva en la mano izquierda o se clava. La llama nace en y = 0.5.', [
  cil('palo', 0.027, 0.019, 0.46, [0, 0.21, 0], mat(MAD2), null, 6, 0.2), cil('trapo', 0.05, 0.034, 0.13, [0, 0.43, 0], mat('#3a2a1e'), [0, 0.4, 0], 7, 0.35), cil('trapo quemado', 0.036, 0.052, 0.05, [0, 0.505, 0], mat('#171210'), null, 6, 0.4),
  parte('alambre', 'aro', { r: 0.045, tubo: 0.005, seg: 8 }, [0, 0.4, 0], [84 * G, 0, 0], mat(OSC, 0.5, 0.8)), parte('alambre 2', 'aro', { r: 0.049, tubo: 0.005, seg: 8 }, [0, 0.45, 0], [95 * G, 0, 0], mat(OSC, 0.5, 0.8))
])
for (const [ci, c] of CARROS.entries()) {
  const { ancho: a, alto: h, largo: l, base: b } = c, P = [], g = 0.035, met = ci === 2
  const mA = met ? mat('#4d4a49', 0.55, 0.7) : mat(MAD), mB = met ? mat('#45403e', 0.6, 0.65) : mat(MAD2)
  const tablas = ci === 0 ? 4 : 5; for (let i = 0; i < tablas; i++) { const w = (a + 2 * g) / tablas; P.push(caja('piso ' + i, [w * 0.96, g, l + 2 * g], [-a / 2 - g + w * (i + 0.5), b - g / 2, 0], i % 2 ? mat(MAD3) : mat(MAD2), null, 0.04)) }
  const filas = ci === 0 ? 2 : 3, hf = h / filas
  for (let i = 0; i < filas; i++) { const y = b + hf * (i + 0.5), m = i % 2 ? mA : mB
    for (const s of [-1, 1]) { P.push(caja(`lado ${i}${s}`, [g, hf * 0.95, l + 2 * g + (met ? 0 : 0.03 * ((i + s + 2) % 2))], [s * (a / 2 + g / 2), y, 0], m, [0, 0, (i - 0.5) * 0.01 * s], 0.04)); P.push(caja(`punta ${i}${s}`, [a, hf * 0.95, g], [0, y, s * (l / 2 + g / 2)], i % 2 ? mB : mA, null, 0.04)) } }
  for (const s of [-1, 1]) for (const t of [-1, 1]) { P.push(caja(`parante ${s}${t}`, [0.045, h + 0.05, 0.05], [s * (a / 2 + g + 0.018), b + h / 2, t * l * 0.34], met ? mat(OSC, 0.5, 0.8) : mat(MAD3), null, 0.05)); for (const y of [0.2, 0.8]) P.push(caja('clavo', [0.012, 0.018, 0.018], [s * (a / 2 + g + 0.045), b + h * y, t * l * 0.34], mat(HIE, 0.4, 0.9))) }
  if (ci === 0) for (const s of [-1, 1]) { const x = s * (a / 2 - 0.04); P.push(caja('patín', [0.06, 0.07, l + 0.02], [x, 0.045, -0.02], mat(MAD2), null, 0.05)); P.push(caja('patín punta', [0.058, 0.06, 0.17], [x, 0.085, l / 2 + 0.045], mat(MAD2), [-34 * G, 0, 0], 0.05)); P.push(caja('patín chapa', [0.064, 0.014, l], [x, 0.008, -0.02], mat(HIE, 0.6, 0.7))) }
  else { const r = b * 0.62; for (const t of [-1, 1]) { P.push(cil('eje', 0.02, 0.02, a + 0.1, [0, r, t * l * 0.32], mat(OSC, 0.5, 0.8), [0, 0, 90 * G], 6)); P.push(caja('travesaño', [a, b - g - r + 0.03, 0.07], [0, (r + b - g) / 2, t * l * 0.32], mat(MAD2)))
    for (const s of [-1, 1]) { const q = 'rueda ' + (t > 0 ? 'A' : 'B') + (s > 0 ? 'I' : 'D'), x = s * (a / 2 + 0.045); const w = cil(q, r, r, 0.05, [x, r, t * l * 0.32], met ? mat(HIE, 0.45, 0.8) : mat(MAD3), [0, 0, 90 * G], 11, 0.03); P.push(w) } } }
  for (const s of [-1, 1]) P.push(caja('argolla ' + s, [0.03, 0.09, 0.05], [s * a * 0.3, b + 0.03, l / 2 + g + 0.02], mat(OSC, 0.45, 0.85)))
  if (met) for (const s of [-1, 1]) { P.push(caja('borde', [0.055, 0.03, l + 0.13], [s * (a / 2 + g / 2), b + h + 0.01, 0], mat(HIE, 0.4, 0.85))); P.push(caja('borde p', [a + 0.1, 0.03, 0.055], [0, b + h + 0.01, s * (l / 2 + g / 2)], mat(HIE, 0.4, 0.85))) }
  guardar(c.modelo, c.nombre, 'Carro del jugador. Se tira desde el frente (+z). El piso de la caja está en y = ' + b, P)
}
console.log('Modelos listos')
