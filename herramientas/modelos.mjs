// Escribe public/modelos/*.modelo.json. Se abren y se retocan en el Taller 3D.
// Las partes que se llaman "metal..." toman el color de la mejora; las "rueda..." giran.
import { writeFileSync, mkdirSync } from 'node:fs'
import { CARROS } from '../src/datos.js'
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

guardar('pico', 'Pico', 'Herramienta en mano. El mango sube por +y y la punta que golpea mira a -z.', [
  cil('mango', 0.02, 0.026, 0.86, [0, 0.4, 0], mat(MAD), null, 7), cil('mango pomo', 0.032, 0.027, 0.05, [0, -0.02, 0], mat(MAD2), null, 7),
  caja('atadura', [0.062, 0.05, 0.062], [0, 0.72, 0], mat(CUE), null, 0.1), caja('atadura 2', [0.056, 0.02, 0.056], [0, 0.675, 0], mat(SOGA), null, 0.1),
  caja('metal centro', [0.068, 0.078, 0.12], [0, 0.79, 0], mat(HIE, 0.5, 0.75), null, 0.12),
  cil('metal brazo', 0.024, 0.037, 0.2, [0, 0.783, -0.14], mat(HIE, 0.45, 0.8), [-97 * G, 0, 0], 5), parte('metal punta', 'cono', { r: 0.026, y: 0.17, seg: 5, ruido: 0.1, ruidoT: 9 }, [0, 0.747, -0.315], [-107 * G, 0, 0], mat(HIE, 0.3, 0.85)),
  cil('metal brazo atras', 0.022, 0.036, 0.18, [0, 0.784, 0.13], mat(HIE, 0.45, 0.8), [97 * G, 0, 0], 5), caja('metal azada', [0.07, 0.016, 0.12], [0, 0.752, 0.265], mat(HIE, 0.35, 0.85), [17 * G, 0, 0], 0.08)
])
guardar('pala', 'Pala', 'Herramienta en mano. El mango sube por +y y la hoja mira a -z.', [
  cil('mango', 0.019, 0.022, 0.82, [0, 0.38, 0], mat(MAD3), null, 7), cil('empuñadura', 0.019, 0.019, 0.15, [0, -0.05, 0], mat(MAD2), [0, 0, 90 * G], 7),
  cil('metal cuello', 0.03, 0.024, 0.16, [0, 0.8, 0], mat(HIE, 0.5, 0.75), null, 6), caja('metal nervio', [0.03, 0.2, 0.018], [0, 0.94, -0.012], mat(HIE, 0.45, 0.8), null, 0.05),
  caja('metal hoja', [0.13, 0.27, 0.012], [0, 0.985, 0], mat(HIE, 0.4, 0.8), null, 0.03), caja('metal ala i', [0.07, 0.25, 0.012], [0.09, 0.975, -0.014], mat(HIE, 0.4, 0.8), [0, 24 * G, 0], 0.03), caja('metal ala d', [0.07, 0.25, 0.012], [-0.09, 0.975, -0.014], mat(HIE, 0.4, 0.8), [0, -24 * G, 0], 0.03),
  parte('metal punta', 'cono', { r: 0.125, y: 0.13, seg: 4, ruido: 0.03, ruidoT: 7 }, [0, 1.165, -0.006], [0, 45 * G * 0, 0], mat(HIE, 0.3, 0.85), [1, 1, 0.09]),
  caja('metal pie i', [0.07, 0.018, 0.034], [0.075, 0.845, -0.006], mat(HIE, 0.5, 0.7)), caja('metal pie d', [0.07, 0.018, 0.034], [-0.075, 0.845, -0.006], mat(HIE, 0.5, 0.7))
])
guardar('pison', 'Pisón', 'Herramienta en mano para rellenar y alisar. La placa va arriba (+y).', [
  cil('mango', 0.024, 0.024, 0.82, [0, 0.38, 0], mat(MAD), null, 7), cil('empuñadura', 0.021, 0.021, 0.2, [0, 0.0, 0], mat(MAD2), [0, 0, 90 * G], 7),
  caja('bloque', [0.17, 0.15, 0.17], [0, 0.84, 0], mat(MAD2), null, 0.05), caja('bloque aro', [0.182, 0.03, 0.182], [0, 0.8, 0], mat(OSC, 0.6, 0.6)), caja('metal placa', [0.24, 0.034, 0.24], [0, 0.93, 0], mat(HIE, 0.45, 0.75), null, 0.03)
])
guardar('antorcha', 'Antorcha', 'Se lleva en la mano izquierda o se clava. La llama nace en y = 0.5.', [
  cil('palo', 0.027, 0.019, 0.46, [0, 0.21, 0], mat(MAD2), null, 6, 0.2), cil('trapo', 0.05, 0.034, 0.13, [0, 0.43, 0], mat('#3a2a1e'), [0, 0.4, 0], 7, 0.35), cil('trapo quemado', 0.036, 0.052, 0.05, [0, 0.505, 0], mat('#171210'), null, 6, 0.4),
  parte('alambre', 'aro', { r: 0.045, tubo: 0.005, seg: 8 }, [0, 0.4, 0], [84 * G, 0, 0], mat(OSC, 0.5, 0.8)), parte('alambre 2', 'aro', { r: 0.049, tubo: 0.005, seg: 8 }, [0, 0.45, 0], [95 * G, 0, 0], mat(OSC, 0.5, 0.8))
])
guardar('mano', 'Mano', 'Mano cerrada sobre un mango vertical (+y). El brazo sale hacia +z.', [
  caja('palma', [0.075, 0.1, 0.06], [0.008, 0, 0.038], mat('#7a5a3e'), null, 0.1, 0.018),
  ...[0, 1, 2, 3].map((i) => caja('dedo ' + i, [0.088, 0.022, 0.034], [0, 0.036 - i * 0.0245, -0.032], mat('#80603f'), [0, 0, (i - 1.5) * 0.03], 0.12, 0.009)),
  caja('pulgar', [0.03, 0.03, 0.08], [-0.045, 0.045, 0.0], mat('#80603f'), [0.2, 0.35, 0], 0.1, 0.01),
  caja('puño', [0.085, 0.095, 0.045], [0.012, -0.004, 0.09], mat('#4a3526'), null, 0.1, 0.012)
])
guardar('manga', 'Manga', 'Antebrazo: sale de la muñeca (origen) hacia +z.', [
  cil('manga', 0.043, 0.068, 0.62, [0, 0, 0.33], mat('#3d4038'), [-90 * G, 0, 0], 8, 0.22), cil('manga vuelta', 0.054, 0.052, 0.05, [0, 0, 0.045], mat('#4b4f45'), [-90 * G, 0, 0], 8, 0.12)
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
