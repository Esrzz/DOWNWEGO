// Las fichas de los cuatro personajes y cómo pasan a partes del Taller 3D, con sus huesos.
import * as T from 'three'
import { PERSONAJES } from '../../src/aspecto.js'
import { ruido, suave } from '../../src/ruido.js'
import { guardarMalla } from '../../src/nucleo/malla.js'
import { engrosar } from './tallado.mjs'
import { afinar } from './afinar.mjs'
import { sombrear } from './rincones.mjs'
import { soldar, mezcla } from './forja.mjs'
import { coserCuerpo, manoPropia, mangaPropia } from './cuerpo.mjs'
// cara: an ancho, man mandíbula, men mentón, pom pómulos, lar largo, lab labios, sur surcos, cej arco de las cejas (m), arr arrugas, hun mejillas hundidas. nariz: [largo, ancho]
const FICHAS = {
  elvira: { cuerpo: 'robusta', piel: '#c98f68', aros: true, busto: 0.032, cara: { an: 1.01, man: 0.76, men: 0.72, pom: 1.14, lar: 0.94, lab: 1.2, sur: 0.6, cej: -0.0022, arr: 0.5, hun: 0, abre: 1.0, pest: 1.7, son: 0.0014, boca: 1.08, ceja: -0.0016, alza: 0.0008 }, nariz: [0.88, 0.94], ojos: '#5a3a1e', cejas: 'arqueadas', pelo: 'trenza', cPelo: '#8f8a84', barba: 'nada', hollin: 0.2, abrigo: 'jardinero', cAbrigo: '#37506b', cCamisa: '#8a3a2c', cuadros: '#e0cba4', cBotas: '#5a3a26', gorro: 'casco', cGorro: '#7a4c2c', guantes: 'largos', cGuantes: '#8a6236', cuello: 'panuelo', cCuello: '#c08a34' },
  bruno: { cuerpo: 'herrero', piel: '#dba383', cara: { an: 1.03, man: 1.13, men: 1.18, pom: 0.95, lar: 1.02, lab: 0.85, sur: 0.25, cej: 0.0026, arr: 0.15, hun: 0, abre: 0.86, pest: 1, son: 0.0042, boca: 1.2, ceja: -0.0008, alza: -0.0006 }, nariz: [1.05, 1.3], ojos: '#47708c', cejas: 'gruesas', pelo: 'pelado', cPelo: '#74452a', barba: 'larga', cicatriz: true, hollin: 0.3, dedo: 0.0011, abrigo: 'delantal', cAbrigo: '#5e3c26', cCamisa: '#a89c84', cPantalon: '#2f2c2a', mangas: 'arremangadas', cBotas: '#33241b', gorro: 'nada', guantes: 'gruesos', cGuantes: '#4a3324', cuello: 'nada' },
  nina: { cuerpo: 'menudo', piel: '#7d4c31', aros: true, busto: 0.022, cara: { an: 0.94, man: 0.74, men: 0.74, pom: 1.18, lar: 0.93, lab: 1.5, sur: 0, cej: -0.003, arr: 0, hun: 0, abre: 1.2, pest: 1.9, son: 0.0026, boca: 1.08, ceja: 0.0014, alza: 0.0022 }, nariz: [0.72, 1.04], ojos: '#4a2c16', cejas: 'arqueadas', pelo: 'rulos', cPelo: '#241712', barba: 'nada', pecas: true, hollin: 0.1, dedo: -0.0007, abrigo: 'corta', cAbrigo: '#a04a24', franja: '#d9c08a', cCamisa: '#cfc4a8', cPantalon: '#4b5240', parche: '#6b6a48', bandolera: '#6b452b', cBotas: '#7a5230', gorro: 'antiparras', guantes: 'mitones', cGuantes: '#3a3a3c', cuello: 'panuelo', cCuello: '#2f6a6e' },
  anselmo: { cuerpo: 'flaco', piel: '#c08a66', cara: { an: 0.96, man: 0.93, men: 1.05, pom: 0.95, lar: 1.05, lab: 0.68, sur: 1.1, cej: 0.0014, arr: 1.1, hun: 0, abre: 0.6, pest: 1, son: 0.0018, boca: 1.1, ceja: 0.0018, alza: -0.0012 }, nariz: [1.28, 1.14], ojos: '#6f7a80', cejas: 'gruesas', pelo: 'corto', cPelo: '#d9d2c4', barba: 'bigote', manchas: true, anillo: true, lentes: true, hollin: 0.25, dedo: -0.0004, abrigo: 'chaleco', cAbrigo: '#43392f', cCamisa: '#b9b09a', cPantalon: '#4a3f33', parche: '#6e5a42', cBotas: '#3a2a20', gorro: 'boina', cGorro: '#4a5046', guantes: 'nada', cuello: 'panuelo', cCuello: '#7d2c24' }
}
/** Solo sus manos: las que se pintan con los colores de un personaje cargado */
FICHAS.molde = { ...FICHAS.anselmo, manchas: false, limpias: true, anillo: false, dedo: 0 }
for (const k in FICHAS) FICHAS[k] = { id: k, dedo: 0, ...FICHAS[k] }
const MAT = [[[0.62, 0.05], 'piel'], [[0.34, 0.05], 'uñas'], [[0.5, 0.05], 'labios'], [[0.94, 0], 'tela'], [[0.62, 0], 'cuero'], [[0.36, 0.8], 'metal'], [[0.7, 0], 'pelo'], [[0.12, 0], 'vidrio'], [[0.6, 0], 'ojos'], [[0.3, 0, 1.5], 'lámpara']]
const nombreDe = (inf) => MAT.find(([q]) => q.every((v, i) => Math.abs(v - inf[i]) < 1e-3))?.[1] || 'brillo'
/** Tierra de las botas para arriba y manchones de uso en la ropa */
const gastar = (q) => { if (['piel', 'uñas', 'labios', 'ojos', 'brillo', 'lámpara', 'pelo'].includes(nombreDe(q.inf))) return; for (let i = 0; i < q.P.length; i += 3) { const [x, y, z] = q.P.slice(i, i + 3), t = 0.42 * suave(0.42, 0.0, y + 0.08 * ruido(x * 9, y * 9, z * 9)) + 0.24 * suave(0.12, 0.6, ruido(x * 7 + 3, y * 7, z * 7)); const c = mezcla([q.C[i], q.C[i + 1], q.C[i + 2]], '#4a3a2b', t); for (let e = 0; e < 3; e++) q.C[i + e] = c[e] } }
/** La piel tiene un solo color por punto, así no se ven las caras */
const emparejar = (q) => { const M = new Map(), k = (i) => [0, 1, 2].map((e) => Math.round(q.P[i + e] * 2e4)).join(); for (let i = 0; i < q.P.length; i += 3) { const n = k(i), s = M.get(n) || [0, 0, 0, 0]; for (let e = 0; e < 3; e++) s[e] += q.C[i + e]; s[3]++; M.set(n, s) } for (let i = 0; i < q.P.length; i += 3) { const s = M.get(k(i)); for (let e = 0; e < 3; e++) q.C[i + e] = s[e] / s[3] } }
const parte = (q, nombre, i, mas = {}, esqueleto) => ({ id: 'p' + i, nombre, tipo: 'malla', params: { malla: guardarMalla(soldar(q.P, q.C, q.HI.length ? [q.HI, q.HW] : null)), sombreado: 'suave', ...(esqueleto ? { esqueleto } : {}) }, pos: [0, 0, 0], rot: [0, 0, 0], esc: [1, 1, 1], material: { color: '#ffffff', rugosidad: q.inf[0], metal: q.inf[1], emision: q.inf[2] }, ...mas })
export function cuerpo(id) {
  engrosar(1.24); const { c, manos, huesos } = coserCuerpo(FICHAS[id]); engrosar(1); const brazos = new Set(huesos.flatMap(([n], i) => (/^(brazo|ante|mano)/.test(n) ? [i] : []))), G = [['', c.separar().map((q) => afinar(q, brazos)), {}], ...manos.map(([n, m, oculta]) => [n + ': ', m.separar(), oculta ? { oculta } : {}])], pos = Object.fromEntries(huesos.map(([n, , p]) => [n, p])), hijo = { cadera: 'pecho', pecho: 'cabeza' }
  for (const l of 'ID') Object.assign(hijo, { ['brazo' + l]: 'ante' + l, ['ante' + l]: 'mano' + l, ['muslo' + l]: 'pierna' + l, ['pierna' + l]: 'pie' + l }); const fin = (n, [x, y, z]) => (hijo[n] ? pos[hijo[n]] : n === 'cabeza' ? [x, y + 0.24, z] : n.startsWith('pie') ? [x, 0.03, z + 0.16] : [x * 1.08, y - 0.16, z])
  const rol = (n) => (n.startsWith('brazo') || n.startsWith('ante') || n.startsWith('mano') ? 'brazo' : n === 'cabeza' ? 'cabeza' : n.length > 6 || n.startsWith('pie') || n.startsWith('muslo') ? 'pata' : 'cuerpo'), esq = { base: 'libre', huesos: huesos.map(([n, padre, a]) => ({ n, padre, a, b: fin(n, a), rol: ['cadera', 'pecho'].includes(n) ? 'cuerpo' : rol(n), lado: n.endsWith('I') && n !== 'cadera' ? 1 : n.endsWith('D') ? -1 : 0 })) }
  const L = G.flatMap(([pre, S, mas]) => S.map((q) => Object.assign(q, { nom: pre + nombreDe(q.inf), mas }))); for (const q of L) gastar(q); sombrear(L.filter((q) => !q.mas.oculta), 0.075, 0.6); for (const q of L) if (q.inf[1] === 0.05) emparejar(q)
  return L.map((q, i) => parte(q, q.nom, i + 1, q.mas, esq))
}
export function manos(id) {
  const A = FICHAS[id], viva = manoPropia(A), esq = { base: 'libre', huesos: viva.huesos.map((h) => ({ ...h, rol: 'brazo', lado: 0 })) }, G = [['mano: ', viva.c], ['antebrazo: ', mangaPropia(A)]], L = []; for (const [pre, c] of G) { const S = c.separar(); sombrear(S, 0.05, 0.5); for (const q of S) { if (q.inf[1] === 0.05) emparejar(q); L.push([pre + nombreDe(q.inf), q]) } }
  return L.map(([n, q], i) => parte(q, n, i + 1, {}, q.HI.length ? esq : undefined))
}
export { PERSONAJES }
