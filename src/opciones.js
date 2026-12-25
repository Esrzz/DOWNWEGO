// Preferencias y aspecto: viven aparte de la partida, así no se pierden al empezar de cero.
import { revisar } from './aspecto.js'
const pct = (v) => Math.round(v * 100) + ' %'
/** Calidades de fábrica: cada una fija estas opciones de video */
export const CALIDADES = {
  baja: { res: 0.7, sombras: 'bajas', suavizado: 'no', resplandor: 'suave', particulas: 'pocas' },
  media: { res: 0.85, sombras: 'medias', suavizado: 'x2', resplandor: 'normal', particulas: 'normales' },
  alta: { res: 1, sombras: 'medias', suavizado: 'x4', resplandor: 'normal', particulas: 'normales' },
  ultra: { res: 1.25, sombras: 'altas', suavizado: 'x4', resplandor: 'normal', particulas: 'muchas' }
}
export const OPCIONES = [
  { g: 'Juego', k: 'sens', et: 'Sensibilidad del mouse', min: 0.3, max: 2.5, paso: 0.05, def: 1, ver: pct },
  { g: 'Juego', k: 'invertir', et: 'Invertir el eje vertical', def: false },
  { g: 'Juego', k: 'vol', et: 'Volumen', min: 0, max: 1, paso: 0.05, def: 0.75, ver: pct },
  { g: 'Juego', k: 'vaiven', et: 'Vaivén de la cámara', def: true },
  { g: 'Juego', k: 'consejos', et: 'Consejos al empezar', def: true },
  { g: 'Video', k: 'completa', et: 'Pantalla completa', nota: 'Necesaria para que Ctrl+W y otros atajos no cierren el juego', def: true },
  { g: 'Video', k: 'calidad', et: 'Calidad', op: { baja: 'Baja', media: 'Media', alta: 'Alta', ultra: 'Ultra' }, def: 'alta' },
  { g: 'Video', k: 'res', et: 'Resolución', min: 0.5, max: 1.5, paso: 0.05, def: 1, ver: pct },
  { g: 'Video', k: 'sombras', et: 'Sombras', op: { no: 'No', bajas: 'Bajas', medias: 'Medias', altas: 'Altas' }, def: 'medias' },
  { g: 'Video', k: 'suavizado', et: 'Suavizado de bordes', op: { no: 'No', x2: '2x', x4: '4x' }, def: 'x4' },
  { g: 'Video', k: 'resplandor', et: 'Resplandor del fuego', op: { no: 'No', suave: 'Suave', normal: 'Normal' }, def: 'normal' },
  { g: 'Video', k: 'particulas', et: 'Polvo y astillas', op: { pocas: 'Poco', normales: 'Normal', muchas: 'Mucho' }, def: 'normales' },
  { g: 'Video', k: 'limite', et: 'Límite de FPS', op: { 30: '30', 60: '60', 120: '120', 0: 'Sin límite' }, def: '0' },
  { g: 'Video', k: 'auto', et: 'Bajar la resolución si va lento', def: true },
  { g: 'Video', k: 'fps', et: 'Mostrar los FPS', def: false },
  { g: 'Imagen', k: 'fov', et: 'Campo de visión', min: 60, max: 100, paso: 1, def: 74, ver: (v) => v + '°' },
  { g: 'Imagen', k: 'brillo', et: 'Brillo', min: 0.7, max: 1.7, paso: 0.05, def: 1, ver: pct },
  { g: 'Imagen', k: 'contraste', et: 'Contraste', min: 0.8, max: 1.3, paso: 0.05, def: 1, ver: pct },
  { g: 'Imagen', k: 'color', et: 'Intensidad del color', min: 0, max: 1.5, paso: 0.05, def: 1, ver: pct },
  { g: 'Imagen', k: 'vineta', et: 'Bordes oscuros', def: true },
  { g: 'Imagen', k: 'grano', et: 'Grano de película', def: true }
]
const leer = (k) => { try { return JSON.parse(localStorage.getItem('downwego.' + k)) } catch { return null } }, poner = (k, v) => { try { localStorage.setItem('downwego.' + k, JSON.stringify(v)) } catch { /* sin permiso: dura hasta cerrar */ } }
/** Qué calidad de fábrica coincide con lo elegido, o '' si es a medida */
export const calidadDe = (o) => Object.keys(CALIDADES).find((c) => Object.entries(CALIDADES[c]).every(([k, v]) => o[k] === v)) || ''
export function leerOpciones() { const g = leer('opciones') || {}; if (g.calidad && g.res === undefined) Object.assign(g, CALIDADES[g.calidad]) /* opciones de antes: la calidad mandaba sobre todo */; return Object.fromEntries(OPCIONES.map((o) => { const v = g[o.k]; return [o.k, typeof v !== typeof o.def || (o.op && !o.op[v]) ? o.def : o.op || typeof v === 'boolean' ? v : Math.min(o.max, Math.max(o.min, v))] })) }
export const guardarOpciones = (o) => poner('opciones', o)
export const leerAspecto = () => revisar(leer('aspecto')), guardarAspecto = (a) => poner('aspecto', a)
