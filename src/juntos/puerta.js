// La puerta a las salas: lo único de la red que se carga jugando solo. Lo demás se trae al crear una sala o entrar a una.
const cual = { otra: 'downwego.sala', mia: 'downwego.mia', dice: 'downwego.dice', entra: 'downwego.entra' }, S = { lee(k) { try { return JSON.parse(sessionStorage.getItem(cual[k])) } catch { return null } }, pon(k, v) { try { v ? sessionStorage.setItem(cual[k], JSON.stringify(v)) : sessionStorage.removeItem(cual[k]) } catch { /* sin permiso: no se puede volver sola */ } } }
/** Qué sala se tiene abierta en esta pestaña: `otra`, a la que se entró ({ codigo, hasta }); `mia`, la que se creó ({ codigo, llave }); `dice`, lo que hay que avisar al volver a la portada; `entra`, el número de la partida que hay que abrir sola */
export const marcas = S
/** Con la portada lista: vuelve a la sala o a la partida que tenía abierta esta pestaña, o abre la ventana si se llegó con un enlace */
export async function alArrancar(juego) {
  try { if (localStorage.getItem('downwego.amigos')) import('./amigos.js').then((m) => m.vivir(juego), () => {}) } catch { /* sin permiso */ }
  const u = new URL(location.href), c = u.searchParams.get('sala'), dicho = S.lee('dice') || '', otra = S.lee('otra'), mia = S.lee('mia'), entra = S.lee('entra'); S.pon('dice', null); S.pon('entra', null); if (c) { u.searchParams.delete('sala'); history.replaceState(null, '', u) }
  if (otra) {
    juego.ui.cargando('Volviendo a la sala…', 'No volver', () => { S.pon('otra', null); location.reload() })
    try { const q = await (await import('./invitado.js')).entrar(juego, otra, (d) => juego.ui.cargando(d, 'No volver')); if (q.enSala) { juego.ui.ver('#cargando', false); abrirSala(juego) } } catch (e) { console.warn('Sala:', e.message); S.pon('otra', null); juego.ui.ver('#cargando', false); abrirSala(juego, c, e.message) } return
  }
  if (mia) return (await import('./anfitrion.js')).reabrir(juego); if (entra) return juego.entrar(entra); if (c || dicho) abrirSala(juego, c, dicho)
}
export const abrirAmigos = async (juego) => (await import('./amigos.js')).abrir(juego)
export const abrirSala = async (juego, codigo, aviso) => (await import('./panel.js')).abrir(juego, codigo, aviso)
