// Preferencias y aspecto: viven aparte de la partida, así no se pierden al empezar de cero.
import { revisar } from './aspecto.js'
export const OPCIONES = [
  { k: 'sens', et: 'Sensibilidad del mouse', min: 0.3, max: 2.5, paso: 0.05, def: 1, ver: (v) => Math.round(v * 100) + ' %' },
  { k: 'invertir', et: 'Invertir el eje vertical', def: false },
  { k: 'vol', et: 'Volumen', min: 0, max: 1, paso: 0.05, def: 0.75, ver: (v) => Math.round(v * 100) + ' %' },
  { k: 'fov', et: 'Campo de visión', min: 60, max: 90, paso: 1, def: 74, ver: (v) => v + '°' },
  { k: 'brillo', et: 'Brillo', min: 0.7, max: 1.7, paso: 0.05, def: 1, ver: (v) => Math.round(v * 100) + ' %' },
  { k: 'calidad', et: 'Calidad de imagen', op: { alta: 'Alta', media: 'Media', baja: 'Baja' }, def: 'alta' },
  { k: 'vaiven', et: 'Vaivén de la cámara', def: true },
  { k: 'consejos', et: 'Consejos al empezar', def: true }
]
const leer = (k) => { try { return JSON.parse(localStorage.getItem('downwego.' + k)) } catch { return null } }, poner = (k, v) => { try { localStorage.setItem('downwego.' + k, JSON.stringify(v)) } catch { /* sin permiso: dura hasta cerrar */ } }
export function leerOpciones() { const g = leer('opciones') || {}; return Object.fromEntries(OPCIONES.map((o) => { const v = g[o.k]; return [o.k, typeof v !== typeof o.def || (o.op && !o.op[v]) ? o.def : o.op || typeof v === 'boolean' ? v : Math.min(o.max, Math.max(o.min, v))] })) }
export const guardarOpciones = (o) => poner('opciones', o)
export const leerAspecto = () => revisar(leer('aspecto')), guardarAspecto = (a) => poner('aspecto', a)
