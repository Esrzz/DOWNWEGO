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
export const MIRAS = { crema: '#f1dfc0b0', blanco: '#ffffff', amarillo: '#ffe23d', verde: '#4dff6a', celeste: '#4de1ff', rosa: '#ff6ad5' }
export const OPCIONES = [
  { g: 'Juego', k: 'brujula', et: 'Brújula', def: true },
  { g: 'Juego', k: 'miraT', et: 'Tamaño de la mira', min: 0.5, max: 3, paso: 0.1, def: 1, ver: pct },
  { g: 'Juego', k: 'miraC', et: 'Color de la mira', op: { crema: 'Crema', blanco: 'Blanco', amarillo: 'Amarillo', verde: 'Verde', celeste: 'Celeste', rosa: 'Rosa' }, def: 'crema' },
  { g: 'Juego', k: 'miraB', et: 'Contraste de la mira', nota: 'El borde oscuro que la separa del fondo', op: { suave: 'Suave', fuerte: 'Fuerte' }, def: 'suave' },
  { g: 'Juego', k: 'vaiven', et: 'Vaivén de la cámara', def: true },
  { g: 'Juego', k: 'guia', et: 'Guía de las herramientas', nota: 'El aro que muestra dónde vas a cavar o rellenar', def: true },
  { g: 'Juego', k: 'ayudas', et: 'Ayuda de teclas en pantalla', nota: 'La lista de abajo a la izquierda y la de abajo al armar', def: true },
  { g: 'Juego', k: 'rejilla', et: 'Cuadrícula al armar', def: true },
  { g: 'Juego', k: 'consejos', et: 'Consejos al empezar', def: true },
  { g: 'Juego', k: 'nombres', et: 'Nombres a través de las paredes', nota: 'Jugando con otros, ves dónde está cada uno aunque haya roca en el medio', def: true },
  { g: 'Juego', k: 'nombresO', et: 'Opacidad de esos nombres', min: 0.1, max: 1, paso: 0.05, def: 0.55, ver: pct },
  { g: 'Juego', k: 'hud', et: 'Tamaño de los textos en juego', min: 0.8, max: 1.5, paso: 0.05, def: 1, ver: pct },
  { g: 'Controles', k: 'sens', et: 'Sensibilidad del mouse', min: 0.3, max: 2.5, paso: 0.05, def: 1, ver: pct },
  { g: 'Controles', k: 'invertir', et: 'Invertir el eje vertical', def: false },
  { g: 'Controles', k: 'correr', et: 'Correr siempre', nota: 'La tecla de correr pasa a ser la de caminar', def: false },
  { g: 'Controles', k: 'correToque', et: 'Correr con un toque', nota: 'Sigue hasta otro toque o hasta que te quedes quieto. Si no, hay que mantener la tecla', def: false },
  { g: 'Controles', k: 'agacha', et: 'Agacharse con un toque', nota: 'Si no, hay que mantener la tecla', def: false },
  { g: 'Controles', k: 'dosclics', et: 'Trazar con dos clics', nota: 'Un clic empieza la cinta o la vía y otro la termina, sin mantener apretado', def: false },
  { g: 'Sonido', k: 'vol', et: 'Volumen general', min: 0, max: 1, paso: 0.05, def: 0.75, ver: pct },
  { g: 'Sonido', k: 'volM', et: 'Música', nota: 'Baja sola al entrar en la mina', min: 0, max: 1, paso: 0.05, def: 0.7, ver: pct },
  { g: 'Sonido', k: 'volE', et: 'Efectos', nota: 'Golpes, pasos, carro y cintas', min: 0, max: 1, paso: 0.05, def: 1, ver: pct },
  { g: 'Sonido', k: 'volA', et: 'Ambiente', nota: 'Viento, goteras y el fondo de la mina', min: 0, max: 1, paso: 0.05, def: 1, ver: pct },
  { g: 'Video', k: 'completa', et: 'Pantalla completa', nota: 'Necesaria para que Ctrl+W y otros atajos no cierren el juego', def: true },
  { g: 'Video', k: 'calidad', et: 'Calidad', op: { baja: 'Baja', media: 'Media', alta: 'Alta', ultra: 'Ultra' }, def: 'alta' },
  { g: 'Video', k: 'res', et: 'Resolución', min: 0.5, max: 1.5, paso: 0.05, def: 1, ver: pct },
  { g: 'Video', k: 'sombras', et: 'Sombras', op: { no: 'No', bajas: 'Bajas', medias: 'Medias', altas: 'Altas' }, def: 'medias' },
  { g: 'Video', k: 'suavizado', et: 'Suavizado de bordes', op: { no: 'No', x2: '2x', x4: '4x' }, def: 'x4' },
  { g: 'Video', k: 'resplandor', et: 'Resplandor del fuego', op: { no: 'No', suave: 'Suave', normal: 'Normal' }, def: 'normal' },
  { g: 'Video', k: 'bloom', et: 'Bloom en la mina', nota: 'El brillo que dejan alrededor el fuego, las luces y los cristales', min: 0, max: 1.5, paso: 0.05, def: 1, ver: (v) => (v ? pct(v) : 'No') },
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
export function leerOpciones() { const g = leer('opciones') || {}; if (g.calidad && g.res === undefined) Object.assign(g, CALIDADES[g.calidad]) /* opciones de antes: la calidad mandaba sobre todo */; const teclas = Object.fromEntries(Object.entries(g.teclas || {}).filter(([k, c]) => TECLAS[k] && sirve(c))); if (!g.conI && teclas.Tab) { teclas.KeyI = teclas.Tab; delete teclas.Tab } /* el inventario estaba en Tab */ destrabar(teclas); return Object.fromEntries([['conI', true], ['teclas', teclas], ...OPCIONES.map((o) => { const v = g[o.k]; return [o.k, typeof v !== typeof o.def || (o.op && !o.op[v]) ? o.def : o.op || typeof v === 'boolean' ? v : Math.min(o.max, Math.max(o.min, v))] })]) }
/** Teclas que se pueden cambiar. El juego siempre usa las de fábrica: `op.teclas` dice cuál se aprieta en su lugar. */
export const TECLAS = { KeyW: 'Caminar', KeyA: 'Caminar', KeyS: 'Caminar', KeyD: 'Caminar', ShiftLeft: 'Correr', KeyC: 'Agacharse', KeyI: 'Inventario', Tab: 'Jugadores', KeyM: 'Mapa', KeyH: 'Manual', Space: 'Saltar', KeyE: 'Usar', KeyQ: 'Dejar', KeyR: 'Sacar y girar', KeyT: 'Cargar el carro', KeyX: 'Mandar', KeyB: 'Armar', KeyF: 'Antorcha', KeyL: 'Luz del casco', KeyV: 'Recorridos', KeyP: 'Marcar un punto', KeyJ: 'Señalar', KeyO: 'Elegir', KeyK: 'Copiar', KeyZ: 'Deshacer', KeyN: 'Dar vuelta una línea', KeyU: 'Sacar una línea', KeyY: 'Mover una zona', Backquote: 'Mirar lo que tenés en la mano', Mouse0: 'Golpear y colocar', Mouse2: 'Cambiar y sacar', Mouse1: 'Gestos' }
/** Cómo se ven en Opciones: por grupo, [teclas, qué es, para qué sirve].  */
export const CONTROLES = [
  ['Moverse', [
    [['KeyW', 'KeyA', 'KeyS', 'KeyD'], 'Caminar', 'Adelante, izquierda, atrás y derecha. Arriba de una vagoneta: ir hacia donde mirás, y frenar o ir para atrás'],
    [['ShiftLeft'], 'Correr', 'Mientras te dure el aire'], [['Space'], 'Saltar'], [['KeyC'], 'Agacharse', 'Para pasar por túneles bajos']]],
  ['Manos', [
    [['Mouse0'], 'Golpear y colocar', 'Mantenelo apretado para seguir. Armando, coloca la pieza o traza cintas y rieles'],
    [['Mouse2'], 'Cambiar y sacar', 'Cambia el modo del pisón, o las opciones de lo que mirás. Armando, saca la pieza; si tiene mineral, mantenelo'],
    [['KeyE'], 'Usar', 'Agarrar mineral, elevador, soga del carro, vagoneta, desvíos, banco, oficina, y sacar una antorcha de la pared. Armando, mueve lo que apuntás'],
    [['KeyQ'], 'Dejar lo que llevás', 'En lo que mirás o en el piso. Mantenela para dejar todo'],
    [['KeyR'], 'Sacar mineral', 'De donde sea, y lo llevás encima. Armando, gira la pieza; trazando, fija la esquina'],
    [['KeyF'], 'Antorcha', 'Tomarla o clavarla. Si sacaste una de la pared, clava esa primero'],
    [['KeyL'], 'Luz del casco'],
    [['Backquote'], 'Mirar lo que tenés en la mano', 'Sin nada, tus manos']]],
  ['Carro y vagonetas', [
    [['KeyT'], 'Cargar el carro', 'Con el carro atado: lo que hay en lo que mirás o, si no, lo que llevás'],
    [['KeyX'], 'Mandar', 'Una vagoneta o un elevador de carga, sin esperar a que se llene. Armando, cambia la forma de la cinta. También el camino principal, el sentido de un circuito y correr un taladro']]],
  ['Armar', [
    [['KeyB'], 'Armar', 'Entrar y salir del modo construcción'],
    [['KeyO'], 'Elegir qué hace lo que mirás', 'Filtro y forma de una cinta, de dónde saca un brazo, nombre y uso de un contenedor'],
    [['KeyK'], 'Copiar la pieza', 'Con su giro, su forma y su filtro'], [['KeyZ'], 'Deshacer'],
    [['KeyN'], 'Dar vuelta la línea', 'Todas las cintas de la que apuntás'], [['KeyU'], 'Sacar la línea', 'De cintas o rieles. Pide apretarla dos veces'],
    [['KeyY'], 'Mover una zona', 'En el galpón: marcás dos esquinas y elegís dónde va'], [['KeyV'], 'Ver los recorridos', 'Cada línea de cintas y cada vía, de un color']]],
  ['Ventanas y avisos', [
    [['KeyI'], 'Inventario'], [['KeyM'], 'Mapa'], [['KeyH'], 'Manual', 'Minerales y precios. Con la tablet, también las mejoras'], [['Tab'], 'Jugadores', 'Mientras la tenés apretada'],
    [['KeyP'], 'Marcar dónde estás', 'Para seguirlo con la brújula. Ahí mismo, borra la marca'], [['KeyJ'], 'Señalar lo que mirás', 'En una sala lo ven todos'],
    [['Mouse1'], 'Gestos', 'Mantenelo apretado, mové el mouse y soltá']]]
]
/** Las que no cambian */
export const FIJOS = [['1 a 6', 'Lugares de la barra'], ['1 a 9, 0 y las dos siguientes', 'Piezas, al armar'], ['Rueda', 'Pasar de lugar o de pieza. Trazando rieles, subir o bajar la vía'], ['Esc', 'Cerrar la ventana, o pausa'], ['F11', 'Pantalla completa'], ['F3', 'Ver los FPS']]
/** Teclas elegidas antes de que existiera una acción nueva: si le ocuparon la suya, a la nueva le toca una que haya quedado libre */
function destrabar(t) { for (const k in TECLAS) if (!t[k] && Object.values(t).includes(k)) t[k] = Object.keys(TECLAS).find((c) => t[c] && !Object.values(t).includes(c)) }
/** De la tecla apretada a la de fábrica. null: esa tecla quedó libre. */
export const canon = (op, c) => { const t = op.teclas || {}; for (const k in t) if (t[k] === c) return k; return t[c] ? null : c }
const NOMBRES = { Backquote: '| °', Space: 'Espacio', ShiftLeft: 'Shift', ShiftRight: 'Shift der.', Enter: 'Enter', Backspace: 'Borrar', Tab: 'Tab', CapsLock: 'Bloq Mayús', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Semicolon: 'Ñ', Comma: ',', Period: '.', Insert: 'Insert', Delete: 'Supr', Home: 'Inicio', End: 'Fin', PageUp: 'Re Pág', PageDown: 'Av Pág', NumpadEnter: 'Núm Enter', NumpadAdd: 'Núm +', NumpadSubtract: 'Núm -', NumpadMultiply: 'Núm *', NumpadDivide: 'Núm /', NumpadDecimal: 'Núm .', Mouse0: 'Clic', Mouse1: 'Clic rueda', Mouse2: 'Clic der.', Mouse3: 'Mouse 4', Mouse4: 'Mouse 5' }, SIGNOS = { BracketLeft: '[', BracketRight: ']', Quote: "'", Backslash: '\\', IntlBackslash: '<', Equal: '=', Minus: '-', Slash: '/' }
/** Lo que dice cada tecla en el teclado de uno, si el navegador lo cuenta */
let TECLADO = null; globalThis.navigator?.keyboard?.getLayoutMap?.().then((m) => { TECLADO = m }, () => {})
export const nombreTecla = (op, k) => { const c = op.teclas?.[k] || k; return NOMBRES[c] || TECLADO?.get(c)?.toUpperCase() || SIGNOS[c] || c.replace(/^(Key|Digit)/, '').replace('Numpad', 'Núm ') }
/** Se puede usar para una acción: ni la fila de los números, ni F1 a F12, ni las que atrapa el sistema */
export const sirve = (c) => !!c && !/^(Digit|Minus$|Equal$|F\d|Escape|Control|Alt|Meta|ContextMenu|PrintScreen|Pause|ScrollLock|NumLock)/.test(c)
/** Cambia una tecla. Si otra acción la usaba, las intercambia y devuelve cuál era. */
export function cambiarTecla(op, k, c) { const t = { ...op.teclas }, antes = t[k] || k, otra = Object.keys(TECLAS).find((q) => q !== k && (t[q] || q) === c); t[k] = c; if (otra) t[otra] = antes; for (const q in t) if (t[q] === q) delete t[q]; op.teclas = t; return otra }
export const guardarOpciones = (o) => poner('opciones', o)
/** Qué personaje se eligió */
export const leerAspecto = () => revisar(leer('aspecto')), guardarAspecto = (a) => poner('aspecto', a)
