// La ventana de «Jugar con otros»: crear una sala, entrar con un código, ver quiénes están y salir.
import { TOPE } from './sala.js'
import { nombreOk } from './paquetes.js'
import { marcas } from './puerta.js'
import { FASE } from './protocolo.js'
import { crear, decirEn, leerNombre, anotarNombre } from './formas.js'
import { asegurar, agregar, conocido, miCodigo, vivir, CODIGO } from './amigos.js'
const $ = (q) => document.querySelector(q)
const decir = decirEn('#sala-dice')

export function abrir(j, codigo, aviso) { pintar(j, codigo); decir(aviso); if (j.ui.encima !== 'sala') j.ui.sobre('sala'); if (codigo) ($('#sala-nombre')?.value ? $('#sala-entrar') : $('#sala-nombre'))?.focus() }

function pintar(j, codigo) {
  const c = $('#sala-cuerpo'), s = j.sala; c.textContent = ''; if (s) { s.alCambiar = () => { if (!$('#sala').hidden) pintar(j) }; return dentro(j, s, c) } const antes = !j.terreno // en la portada
  const nombre = crear('input', { id: 'sala-nombre', type: 'text', maxLength: 16, value: leerNombre(), autocomplete: 'off', spellcheck: false }), clave = crear('input', { id: 'sala-codigo', type: 'text', maxLength: 5, value: codigo || '', autocomplete: 'off', spellcheck: false }), quien = () => { const n = nombreOk(nombre.value); if (!n) { decir('Escribí tu nombre: es lo que van a ver los demás'); nombre.focus(); return '' } anotarNombre(n); return n }
  const nueva = crear('button', { textContent: 'Crear una sala' }), entrar = crear('button', { id: 'sala-entrar', textContent: 'Entrar' })
  nueva.onclick = async () => { const n = quien(); if (!n) return; nueva.disabled = entrar.disabled = true; decir('Creando la sala…'); await asegurar(n); vivir(j); try { const a = await (await import('./anfitrion.js')).crear(j, n); a.via = ''; decir('') } catch (e) { decir(e.message) } pintar(j) }
  entrar.onclick = async () => { const n = quien(), k = clave.value.trim().toUpperCase(); if (!n) return; if (!/^[A-HJKMNP-Z]{5}$/.test(k)) { decir('El código son 5 letras'); return clave.focus() } nueva.disabled = entrar.disabled = true; decir('Entrando…'); await asegurar(n); if (antes) { try { await (await import('./invitado.js')).entrar(j, { codigo: k, nombre: n }, decir); if (j.sala?.enSala) { decir(''); pintar(j) } } catch (e) { decir(e.message); nueva.disabled = entrar.disabled = false } return } await j.guardar(); marcas.pon('otra', { codigo: k, nombre: n }); if (!marcas.lee('otra')) { decir('Este navegador no permite entrar a una sala'); nueva.disabled = entrar.disabled = false; return } j.borrando = true; location.reload() }
  clave.onkeydown = (e) => { if (e.key === 'Enter') entrar.click() }
  c.append(crear('label', { htmlFor: 'sala-nombre', textContent: 'Tu nombre' }), crear('div', { className: 'fila' }, nombre), crear('p', { textContent: `Con una sala, hasta ${TOPE - 1} personas entran a tu partida: comparten la mina, el dinero, las mejoras y los logros, y a cada uno le queda una copia.${antes ? ' La partida se elige después, cuando estén todos listos.' : ''}` }), nueva, crear('label', { htmlFor: 'sala-codigo', textContent: 'O entrá a la de alguien con su código. Tu partida queda como está.' }), crear('div', { className: 'fila' }, clave, entrar))
}
/** Para agregar como amigo a alguien de la sala */
function masAmigo(codigo) { if (!CODIGO.test(codigo || '') || codigo === miCodigo() || conocido(codigo)) return ''; const b = crear('button', { className: 'sec chico', textContent: 'Agregar amigo' }); b.onclick = async () => { b.disabled = true; try { decir(await agregar(codigo)); b.remove() } catch (e) { decir(e.message); b.disabled = false } }; return b }
/** Todavía no arrancó */
const antesDe = (s) => (s.invitado ? s.enSala : !s.montada)
/** La espera: cada invitado pone Listo y el que creó la sala, cuando están todos, elige la partida */
function sala(j, s, c, enlace, copiar, salir, lista) {
  for (const [n, nombre, f, am] of s.invitado ? s.jugadores.map((q) => [q.n, q.nombre, q.f, q.am]) : s.fases) lista.append(crear('li', { className: f === 1 && n ? 'si' : '' }, crear('span', { textContent: nombre + (n === (s.n || 0) ? ' (vos)' : '') }), crear('small', { textContent: n ? FASE[f] : 'Creó la sala' }), masAmigo(am)))
  const b = crear('button', { id: 'sala-listo' }), dice = crear('p'); if (s.invitado) { b.textContent = s.pronto ? 'Todavía no estoy listo' : 'Listo'; b.className = s.pronto ? 'sec' : ''; b.onclick = () => s.poner(!s.pronto); dice.textContent = s.pronto ? 'Esperando a que quien creó la sala arranque la partida.' : 'Cuando pongas Listo, se puede arrancar.' } else { const F = s.faltan; b.textContent = 'Jugar'; b.disabled = F.length > 0; b.onclick = () => j.ui.aJugar(); dice.textContent = F.length ? `Falta que ponga Listo: ${F.join(', ')}` : s.quienes.length ? 'Están todos listos. Elegí la partida y arrancan juntos.' : 'Pasales el código, o el enlace. Podés esperarlos acá, o jugar y que entren después.' }
  const foco = document.activeElement?.id === 'sala-listo'; c.append(crear('div', { className: 'clave', textContent: s.codigo }), crear('div', { className: 'ops' }, copiar, salir), lista, dice, b); if (foco) b.focus()
}
function dentro(j, s, c) {
  const enlace = `${location.origin}${location.pathname}?sala=${s.codigo}`, copiar = crear('button', { className: 'sec', textContent: 'Copiar enlace' }), salir = crear('button', { className: 'mal', textContent: s.invitado ? 'Salir de la sala' : 'Cerrar la sala' }), lista = crear('ul')
  copiar.onclick = async () => { try { await navigator.clipboard.writeText(enlace); decir('Enlace copiado') } catch { decir(enlace) } }; let seguro = !s.gente?.size && !s.invitado
  salir.onclick = async () => { if (!seguro) { seguro = true; salir.textContent = s.invitado ? '¿Salir?' : '¿Cerrarla para todos?'; return } salir.disabled = true; if (s.invitado) return s.salir(); await s.cerrar(); decir('Sala cerrada. La partida quedó guardada.'); pintar(j) }
  if (antesDe(s)) return sala(j, s, c, enlace, copiar, salir, lista)
  for (const q of s.jugadores) lista.append(crear('li', {}, crear('span', { textContent: q.nombre + (q.yo ? ' (vos)' : '') }), crear('small', { textContent: q.jefe ? 'Creó la sala' : { directa: 'Conexión directa', respaldo: 'Por el servidor de respaldo' }[q.via] || '' }), masAmigo(q.am)))
  c.append(crear('p', { textContent: { reconectando: 'Buscando el servidor de salas. Los que ya están siguen jugando.', 'sin puerta': 'La sala ya no acepta gente nueva.' }[s.estado] || 'Pasá este código, o el enlace:' }), crear('div', { className: 'clave', textContent: s.codigo }), crear('div', { className: 'ops' }, copiar, salir), lista)
}
