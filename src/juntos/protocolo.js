// Lo que los dos lados tienen que entender igual. Si cambia algo de acá o de los mensajes, subir PROTOCOLO.
import { MINERALES } from '../datos.js'
export const PROTOCOLO = 18
/** En la sala, antes de jugar: cómo viene cada uno */
export const FASE = ['Esperando', 'Listo', 'Cargando la mina…', 'Adentro']
/** Primer byte de un mensaje */
export const M = { JSON: 1, FOTO: 2, TERRENO: 3, DENTRO: 4, POSES: 5, POSE: 6, MODELO: 7 }
/** Qué se tiene en la mano, por número */
export const EN_MANO = [null, 'pala', 'pico', 'pison']
/** Los gestos, por número */
export const GESTO = [null, 'ok', 'senala', 'saluda']
/** Con un mineral en la mano, el número es 100 más el del mineral */
export const enMano = (n) => (n >= 100 ? (Object.hasOwn(MINERALES, n - 100) ? n - 100 : null) : EN_MANO[n] ?? null)
/** Marcas de la pose de un jugador */
export const F = { AGACHADO: 1, ANTORCHA: 2, ELEVADOR: 4, VAGON: 8, LLEVA: 16, OCULTO: 32, AIRE: 64 }
/** Acciones que un invitado le pide al anfitrión: se llaman igual que en `main.js` y corren ahí, con su mochila y su mirada. Cada argumento dice qué se acepta: 'si' (sí o no), 'o' (una pieza), un par (número entre a y b).
    Una acción nueva que cambie la mina, el galpón, la plata o un mineral va en esta lista; si no, el invitado la haría solo en su pantalla. */
export const ACCIONES = {
  usar: [], poner: ['si'], alCarro: ['si'], despachar: [], cargar: [], volcar: [], juntar: ['o'], retirar: ['o', [0, 199]], tirar: [[0, 6]], tirarPila: [[1, 199]], cambiarPedido: [[0, 2]], cambiarSalida: ['o', [0, 3]], manejar: ['si'], bajarse: [], usarPared: [], volver: [], traerCarro: [], recoger: ['o'], invertir: ['o'], usarAntorcha: [], tirarParte: [[0, 20], [1, 9999]],
  deshacer: [], girarLinea: ['o'], sacarLinea: ['o'], adelantar: ['o'], ladoTaladro: ['o', [-1, 1]], usoDe: ['o', [0, 2]], moverZona: [[-450, 450], [-450, 450], [-450, 450], [-450, 450], [-1, 8], [-200, 200], [-200, 200]]
}
const TE = new TextEncoder(), TD = new TextDecoder()
export const empacar = (d) => { const a = TE.encode(JSON.stringify(d)), b = new Uint8Array(a.length + 1); b[0] = M.JSON; b.set(a, 1); return b }, desempacar = (b) => JSON.parse(TD.decode(b.subarray(1)))
