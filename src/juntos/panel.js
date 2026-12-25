// La ventana de «Jugar con otros»: crear una sala, entrar con un código, ver quiénes están y salir.
import { TOPE } from './sala.js'
import { nombreOk } from './paquetes.js'
import { marcas } from './puerta.js'
const $ = (q) => document.querySelector(q), crear = (t, a = {}, ...h) => { const e = Object.assign(document.createElement(t), a); e.append(...h); return e }, decir = (t) => { $('#sala-dice').textContent = t || '' }
const leer = () => { try { return localStorage.getItem('downwego.nombre') || '' } catch { return '' } }, anotar = (n) => { try { localStorage.setItem('downwego.nombre', n) } catch { /* sin permiso: se vuelve a escribir */ } }

export function abrir(j, codigo, aviso) { pintar(j, codigo); decir(aviso); if (j.ui.encima !== 'sala') j.ui.sobre('sala'); if (codigo) ($('#sala-nombre')?.value ? $('#sala-entrar') : $('#sala-nombre'))?.focus() }

function pintar(j, codigo) {
  const c = $('#sala-cuerpo'), s = j.juntos; c.textContent = ''; if (s) { s.alCambiar = () => { if (!$('#sala').hidden) pintar(j) }; return dentro(j, s, c) }
  const nombre = crear('input', { id: 'sala-nombre', type: 'text', maxLength: 16, value: leer(), autocomplete: 'off', spellcheck: false }), clave = crear('input', { id: 'sala-codigo', type: 'text', maxLength: 5, value: codigo || '', autocomplete: 'off', spellcheck: false }), quien = () => { const n = nombreOk(nombre.value); if (!n) { decir('Escribí tu nombre: es lo que van a ver los demás'); nombre.focus(); return '' } anotar(n); return n }
  const nueva = crear('button', { textContent: 'Crear una sala' }), entrar = crear('button', { id: 'sala-entrar', textContent: 'Entrar' })
  nueva.onclick = async () => { const n = quien(); if (!n) return; nueva.disabled = entrar.disabled = true; decir('Creando la sala…'); try { const a = await (await import('./anfitrion.js')).crear(j, n); a.via = ''; decir('') } catch (e) { decir(e.message) } pintar(j) }
  entrar.onclick = async () => { const n = quien(), k = clave.value.trim().toUpperCase(); if (!n) return; if (!/^[A-HJKMNP-Z]{5}$/.test(k)) { decir('El código son 5 letras'); return clave.focus() } nueva.disabled = entrar.disabled = true; decir('Entrando…'); if (j.sigue) await j.guardar(); marcas.pon('otra', { codigo: k, nombre: n }); if (!marcas.lee('otra')) { decir('Este navegador no permite entrar a una sala'); nueva.disabled = entrar.disabled = false; return } j.borrando = true; location.reload() }
  clave.onkeydown = (e) => { if (e.key === 'Enter') entrar.click() }
  c.append(crear('label', { htmlFor: 'sala-nombre', textContent: 'Tu nombre' }), crear('div', { className: 'fila' }, nombre), crear('p', { textContent: `Con una sala, hasta ${TOPE - 1} personas entran a tu partida: comparten la mina, el dinero, las mejoras y los logros.` }), nueva, crear('label', { htmlFor: 'sala-codigo', textContent: 'O entrá a la de alguien con su código. Tu partida queda como está.' }), crear('div', { className: 'fila' }, clave, entrar))
}
function dentro(j, s, c) {
  const enlace = `${location.origin}${location.pathname}?sala=${s.codigo}`, copiar = crear('button', { className: 'sec', textContent: 'Copiar enlace' }), salir = crear('button', { className: 'mal', textContent: s.invitado ? 'Salir de la sala' : 'Cerrar la sala' }), lista = crear('ul')
  copiar.onclick = async () => { try { await navigator.clipboard.writeText(enlace); decir('Enlace copiado') } catch { decir(enlace) } }; let seguro = !s.gente?.size && !s.invitado
  salir.onclick = async () => { if (!seguro) { seguro = true; salir.textContent = s.invitado ? '¿Salir?' : '¿Cerrarla para todos?'; return } salir.disabled = true; if (s.invitado) return s.salir(); await s.cerrar(); decir('Sala cerrada. La partida quedó guardada.'); pintar(j) }
  for (const q of s.jugadores) lista.append(crear('li', {}, crear('span', { textContent: q.nombre + (q.yo ? ' (vos)' : '') }), crear('small', { textContent: q.jefe ? 'Creó la sala' : { directa: 'Conexión directa', respaldo: 'Por el servidor de respaldo' }[q.via] || '' })))
  c.append(crear('p', { textContent: { reconectando: 'Buscando el servidor de salas. Los que ya están siguen jugando.', 'sin puerta': 'La sala ya no acepta gente nueva.' }[s.estado] || 'Pasá este código, o el enlace:' }), crear('div', { className: 'clave', textContent: s.codigo }), crear('div', { className: 'ops' }, copiar, salir), lista)
}
