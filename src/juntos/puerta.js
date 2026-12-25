// La puerta a las salas: lo único de la red que se carga jugando solo. Lo demás se trae al crear una sala o entrar a una.
const cual = { otra: 'downwego.sala', mia: 'downwego.mia', dice: 'downwego.dice' }, S = { lee(k) { try { return JSON.parse(sessionStorage.getItem(cual[k])) } catch { return null } }, pon(k, v) { try { v ? sessionStorage.setItem(cual[k], JSON.stringify(v)) : sessionStorage.removeItem(cual[k]) } catch { /* sin permiso: no se puede volver sola */ } } }
/** Qué sala se tiene abierta en esta pestaña: `otra`, a la que se entró ({ codigo, hasta }); `mia`, la que se creó ({ codigo, llave }); `dice`, lo que hay que avisar al volver a la partida propia */
export const marcas = S
let dicho = ''
/** Si esta pestaña está entrando a la sala de otro, trae su partida en vez de abrir la propia, que no se toca. Devuelve null si se juega la propia. */
export async function entrarSala(juego) {
  const m = S.lee('otra'); if (!m) return null; const t = document.querySelector('#carga-ini'), b = document.querySelector('#carga-no'); b.hidden = false; b.onclick = () => { S.pon('otra', null); location.reload() }
  try { const q = await (await import('./invitado.js')).entrar(juego, m, (d) => { t.textContent = d }); b.hidden = true; t.textContent = 'Cavando la mina…'; return q } catch (e) { console.warn('Sala:', e.message); S.pon('otra', null); dicho = e.message; b.hidden = true; t.textContent = 'Cavando la mina…'; return null }
}
/** Al terminar de abrir el juego */
export function alArrancar(juego) {
  if (juego.juntos) return juego.jugar(); const u = new URL(location.href), c = u.searchParams.get('sala'); if (c) { u.searchParams.delete('sala'); history.replaceState(null, '', u) }
  dicho ||= S.lee('dice') || ''; S.pon('dice', null)
  if (S.lee('mia')) import('./anfitrion.js').then((q) => q.reabrir(juego)); if (c || dicho) abrirSala(juego, c, dicho)
}
export const abrirSala = async (juego, codigo, aviso) => (await import('./panel.js')).abrir(juego, codigo, aviso)
