// Los personajes que se pueden elegir. Es solo estético: no cambia nada del juego. Se recuerda entre partidas.
// Sus modelos son public/modelos/minero-<id> (cuerpo entero) y manos-<id> (lo que se ve en primera persona).
export const PERSONAJES = [
  { id: 'elvira', nombre: 'Elvira Paz', edad: 51, oficio: 'Capataz', alto: 0.97, dice: 'Treinta años bajando primero y subiendo última.' },
  { id: 'bruno', nombre: 'Bruno Kessler', edad: 36, oficio: 'Herrero', alto: 1.03, dice: 'Lo que se rompe en la mina, lo arregla a martillazos.' },
  { id: 'nina', nombre: 'Nina Sosa', edad: 26, oficio: 'Topógrafa', alto: 0.95, dice: 'Dibuja el mapa antes de que exista el túnel.' },
  { id: 'anselmo', nombre: 'Anselmo Ruiz', edad: 64, oficio: 'Minero viejo', alto: 0.98, dice: 'Conoce cada veta por su nombre y el cerro lo conoce a él.' }
]
export const personaje = (id) => PERSONAJES.find((p) => p.id === id)
export const DE_FABRICA = PERSONAJES[0].id
/** Lo guardado puede ser de antes, cuando se armaba a mano: se elige el más parecido */
export const revisar = (a) => {
  if (typeof a === 'string') return personaje(a) || /^propio:[0-9a-f]{16}$/.test(a) /* cargado por alguien: ver propio.js */ ? a : DE_FABRICA; if (!a || typeof a !== 'object') return DE_FABRICA
  const canas = ['#8c8780', '#d9d2c4'].includes(a.cPelo); if (['bigote', 'corta', 'larga', 'sombra'].includes(a.barba)) return canas || a.gorro === 'boina' || a.barba === 'bigote' ? 'anselmo' : 'bruno'
  if (['fornido', 'robusto'].includes(a.cuerpo) && a.pelo === 'pelado') return 'bruno'; return canas || ['robusto', 'fornido'].includes(a.cuerpo) || ['melena', 'rodete'].includes(a.pelo) ? 'elvira' : a.pelo === 'rulos' || ['menudo', 'curvo'].includes(a.cuerpo) ? 'nina' : DE_FABRICA
}
