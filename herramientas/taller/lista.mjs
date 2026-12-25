// Todos los modelos: archivo, nombre, para qué es y quién lo arma.
import { palas, picos, pisones, rastras, antorcha } from './manuales.mjs'
import { carros } from './carros.mjs'
import { PALAS, PICOS, PISONES, RASTRAS, CARROS } from '../../src/datos.js'
const MANO = 'Herramienta en mano. El mango sube por +y desde el origen y lo que golpea mira a -z. Las manos agarran entre 0,1 y 0,6 m de alto.'
export const MODELOS = {}
const niveles = (k, arma, L, piso, uso, o) => arma.forEach((f, i) => { MODELOS[`${k}-${i + 1}`] = { nombre: L[i + piso].nombre, uso, arma: f, ...o } })
niveles('pala', palas, PALAS, 0, MANO, { rincon: 0.05, sombreado: 'bordes' }); niveles('pico', picos, PICOS, 1, MANO, { rincon: 0.05, sombreado: 'bordes' }); niveles('pison', pisones, PISONES, 1, MANO + ' La placa va arriba.', { rincon: 0.06, sombreado: 'bordes' }); niveles('rastra', rastras, RASTRAS, 1, MANO + ' El filo va arriba.', { rincon: 0.06, sombreado: 'bordes' })
MODELOS.antorcha = { nombre: 'Antorcha', uso: 'Se lleva en la mano izquierda o se clava. La llama nace en y = 0,5.', arma: antorcha, rincon: 0.05, sombreado: 'bordes' }
for (const c of CARROS) MODELOS[c.modelo] = { nombre: c.nombre, uso: `Carro del jugador. Se tira desde el frente (+z). El piso de la caja está en y = ${c.base}; por dentro mide ${c.ancho} × ${c.alto} × ${c.largo} m. Las partes "rueda..." giran sobre su centro.`, arma: carros[c.modelo], rincon: 0.2, sombreado: 'bordes' }
