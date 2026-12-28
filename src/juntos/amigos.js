// Los amigos: cada jugador tiene un código para pasar y una llave que no sale de su navegador. El Worker guarda quién es amigo de quién y en qué sala está cada uno; solo se lo cuenta a los que se aceptaron.
import { crear, decirEn, leerNombre, anotarNombre } from './formas.js'
import { nombreOk } from './paquetes.js'
import { abrirSala } from './puerta.js'
const $ = (q) => document.querySelector(q), decir = decirEn('#amigos-dice'), CADA = 90000 /* aviso de que sigue acá */, MIRA = 10000 /* con la ventana abierta */
const PORQUE = { nadie: 'No hay nadie con ese código', yo: 'Ese es tu propio código', llena: 'Esa lista de amigos está llena', muchas: 'Demasiados intentos seguidos. Esperá un minuto.', red: 'No se pudo llegar al servidor de amigos' }
export const CODIGO = /^[A-HJKMNP-Z]{8}$/
const leer = () => { try { const y = JSON.parse(localStorage.getItem('downwego.amigos')); return CODIGO.test(y?.codigo) && y.llave ? y : null } catch { return null } }
let yo = leer(), J = null, latido = 0, ultimo = 0, donde = '', lista = null, pinta = ''
/** El código propio, para que los de la sala puedan agregarlo. '' si todavía no tiene. */
export const miCodigo = () => yo?.codigo || ''
async function mandar(d) {
  let r; try { r = await fetch('/api/amigos', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(d), signal: AbortSignal.timeout(8000) }) } catch { throw Object.assign(new Error(PORQUE.red), { por: 'red' }) }
  const q = await r.json().catch(() => ({ error: 'red' })); if (q.error) throw Object.assign(new Error(PORQUE[q.error] || PORQUE.red), { por: q.error }); return q
}
/** En qué sala está, si está en una: así un amigo puede entrar */
const sala = () => { const s = J?.sala; if (!s || s.cerrada || ['sin puerta', 'abriendo'].includes(s.estado)) return null; return { c: s.codigo, n: Math.max(1, s.fases ? s.fases.length : s.jugadores.length) } }
/** Le pide algo al servidor con lo propio. Siempre dice también dónde está. */
async function pedir(hace, mas) {
  ultimo = performance.now(); const s = sala(); donde = JSON.stringify(s)
  try { const q = await mandar({ ...yo, hace, nombre: nombreOk(leerNombre()) || undefined, sala: s, ...mas }); if (q.L) lista = q.L; piden(q.piden || 0); return q }
  catch (e) { if (e.por === 'llave') { yo = null; lista = null; try { localStorage.removeItem('downwego.amigos') } catch { /* sin permiso */ } } throw e }
}
function piden(n) { for (const b of document.querySelectorAll('[data-amigos]')) { const t = n ? `Amigos (${n})` : 'Amigos'; if (b.textContent !== t) b.textContent = t } }
/** Consigue un código, si no tiene. Sin servidor sigue todo igual, solo que sin amigos. */
export async function asegurar(nombre) { if (yo) return true; try { const q = await mandar({ hace: 'nuevo', nombre }); yo = { codigo: q.codigo, llave: q.llave }; localStorage.setItem('downwego.amigos', JSON.stringify(yo)); return true } catch (e) { console.warn('Amigos:', e.message); return false } }
/** Le avisa al servidor que está jugando y en qué sala */
export function vivir(juego) {
  J = juego; if (latido) return; const ver = () => { if (!yo) return; if (!ultimo || performance.now() - ultimo > CADA || JSON.stringify(sala()) !== donde) pedir('estoy').catch(() => {}) }
  latido = setInterval(ver, 3000); ver(); addEventListener('pagehide', () => { if (yo) try { fetch('/api/amigos', { method: 'POST', keepalive: true, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...yo, hace: 'chau' }) }).catch(() => {}) } catch { /* ya se cierra */ } })
}
export async function agregar(codigo) { const { e } = await pedir('agregar', { quien: codigo }); return e === 'si' ? 'Ya son amigos' : 'Pedido enviado: falta que lo acepte' }
/** Ya es amigo, o ya se lo pidió */
export const conocido = (codigo) => !!lista?.some((q) => q.c === codigo && q.e !== 'pide')

let reloj = 0
export function abrir(juego) { vivir(juego); decir(''); pinta = ''; pintar(); if (juego.ui.encima !== 'amigos') juego.ui.sobre('amigos'); mirar(); if (!reloj) reloj = setInterval(() => { if ($('#amigos').hidden) { clearInterval(reloj); reloj = 0 } else mirar() }, MIRA) }
async function mirar() { if (yo) try { await pedir('ver') } catch (e) { decir(e.message) } if (!$('#amigos').hidden) pintar() }
/** Hace algo con la lista y la vuelve a mostrar */
const hacer = async (b, f) => { b.disabled = true; try { decir((await f()) || '') } catch (e) { decir(e.message) } b.disabled = false; pinta = ''; await mirar() }
const boton = (t, clase, f) => { const b = crear('button', { textContent: t, className: clase }); b.onclick = () => f(b); return b }
const dividir = (c) => `${c.slice(0, 4)}-${c.slice(4)}`
function pintar() {
  const s = sala(), k = JSON.stringify([yo?.codigo, lista, s?.c]); if (k === pinta) return; pinta = k; const c = $('#amigos-cuerpo'), escrito = $('#amigos-codigo')?.value || '', foco = document.activeElement?.id; c.textContent = ''
  if (!yo) {
    const n = crear('input', { id: 'amigos-nombre', type: 'text', maxLength: 16, value: leerNombre(), autocomplete: 'off', spellcheck: false }), b = boton('Empezar', '', async () => { const v = nombreOk(n.value); if (!v) { decir('Escribí tu nombre: es lo que van a ver tus amigos'); return n.focus() } anotarNombre(v); b.disabled = true; decir((await asegurar(v)) ? '' : PORQUE.red); b.disabled = false; pinta = ''; await mirar() }); n.onkeydown = (e) => { if (e.key === 'Enter') b.click() }
    return c.append(crear('p', { textContent: 'Tus amigos ven si estás jugando y pueden entrar a tu sala sin que les pases el código. Vos ves lo mismo de ellos.' }), crear('label', { htmlFor: 'amigos-nombre', textContent: 'Tu nombre' }), crear('div', { className: 'fila' }, n, b))
  }
  const copiar = boton('Copiar', 'sec', async () => { try { await navigator.clipboard.writeText(yo.codigo); decir('Código copiado') } catch { decir(yo.codigo) } })
  const otro = crear('input', { id: 'amigos-codigo', type: 'text', maxLength: 9, value: escrito, autocomplete: 'off', spellcheck: false }), mas = boton('Agregar', '', (b) => { const q = otro.value.toUpperCase().replace(/[^A-Z]/g, ''); if (!CODIGO.test(q)) { decir('El código de amigo son 8 letras'); return otro.focus() } hacer(b, async () => { const t = await agregar(q); $('#amigos-codigo').value = ''; return t }) }); otro.onkeydown = (e) => { if (e.key === 'Enter') mas.click() }
  const ul = crear('ul'), orden = (q) => (q.e === 'pide' ? 0 : q.e === 'espera' ? 4 : q.s ? 1 : q.v ? 2 : 3), L = [...(lista || [])].sort((a, b) => orden(a) - orden(b) || a.n.localeCompare(b.n))
  for (const q of L) {
    const no = nombreOk(q.n) || 'Minero', sacar = (t, seguro) => { const b = boton(t, 'sec chico', () => { if (b.textContent !== seguro) { b.textContent = seguro; b.classList.add('mal'); setTimeout(() => { if (b.isConnected) { b.textContent = t; b.classList.remove('mal') } }, 3500); return } hacer(b, () => pedir('sacar', { quien: q.c }).then(() => '')) }); b.setAttribute('aria-label', `${t} a ${no}`); return b }
    const junta = q.s && s?.c === q.s.c, dice = q.e === 'pide' ? 'Quiere ser tu amigo' : q.e === 'espera' ? 'Falta que acepte' : junta ? 'En tu sala' : q.s ? `En una sala, ${q.s.n} de 4` : q.v ? 'Conectado' : 'Desconectado', ops = crear('div', { className: 'ops' })
    if (q.e === 'pide') ops.append(boton('Aceptar', 'chico', (b) => hacer(b, () => pedir('aceptar', { quien: q.c }).then(() => `${no} ya es tu amigo`))), sacar('Rechazar', '¿Rechazar?'))
    else { if (q.s && !junta && q.s.n < 4) { const b = boton('Unirse', 'chico', () => unirse(q.s.c)); b.setAttribute('aria-label', `Unirse a la sala de ${no}`); ops.append(b) } ops.append(sacar(q.e === 'espera' ? 'Cancelar' : 'Sacar', q.e === 'espera' ? '¿Cancelar?' : '¿Sacar?')) }
    ul.append(crear('li', { className: q.s || q.v ? 'si' : '' }, crear('div', {}, crear('span', { textContent: no }), crear('small', { textContent: dice })), ops))
  }
  c.append(crear('p', { textContent: 'Tu código de amigo. Quien lo tenga te puede mandar un pedido:' }), crear('div', { className: 'mio' }, crear('b', { textContent: dividir(yo.codigo) }), copiar), crear('label', { htmlFor: 'amigos-codigo', textContent: 'Agregar a alguien con su código' }), crear('div', { className: 'fila' }, otro, mas), L.length ? ul : crear('p', { textContent: lista ? 'Todavía no agregaste a nadie.' : 'Buscando a tus amigos…' })); if (foco === 'amigos-codigo') otro.focus()
}
/** Entra a la sala de un amigo: es lo mismo que escribir el código en «Jugar con otros» */
async function unirse(codigo) { if (J.sala) return decir(J.sala.invitado ? 'Primero salí de la sala en la que estás' : 'Primero cerrá tu sala'); await abrirSala(J, codigo); $('#sala-entrar')?.click() }
