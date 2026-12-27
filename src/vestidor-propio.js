// La ficha «Tu personaje» de la portada: cargar un .json del Taller 3D, cambiarlo o sacarlo.
import { leerArchivo, guardarMio, borrarMio, leerMio, tener, NoSirve } from './propio.js'
import { sumarPropio } from './minero.js'
import { DE_FABRICA, PERSONAJES } from './aspecto.js'
const crear = (t, c = '', x = '') => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e }
export function fichaPropia(ui) {
  const gente = document.querySelector('#gente'), b = crear('button', 'persona propia'), nombre = crear('b'), dice = crear('span'), pie = crear('div', 'propia-pie'), otro = crear('button', 'sec', 'Cargar otro'), sacar = crear('button', 'sec', 'Sacarlo'), estado = crear('p', 'propia-dice'), f = crear('input'); let mio = null, ocupado = false
  b.type = 'button'; b.setAttribute('role', 'radio'); b.append(crear('kbd', '', String(PERSONAJES.length + 1)), nombre, crear('small', '', 'Tuyo'), dice); f.type = 'file'; f.accept = '.json,application/json'; f.hidden = true; estado.setAttribute('role', 'status'); pie.append(otro, sacar); gente.append(b); gente.after(pie, estado, f)
  const pintar = () => { b.dataset.id = mio?.id || 'propio'; nombre.textContent = mio?.nombre || 'Tu personaje'; dice.textContent = mio ? 'Lo hiciste vos en el Taller 3D.' : 'Cargá un .json del Taller 3D.'; pie.hidden = !mio; ui.marcar() }, decir = (t, mal) => { estado.textContent = t; estado.classList.toggle('mal', !!mal) }
  const poner = (id) => { ui.quien = id; ui.marcar(); if (ui.j.aspecto !== id) ui.j.vestir(id) }
  b.onclick = () => { if (ocupado) return; if (!mio) return f.click(); decir(''); sumarPropio(mio.id, mio.b).then(() => poner(mio.id)).catch(() => decir('No se pudo abrir tu personaje. Cargalo de nuevo.', true)) }; otro.onclick = () => !ocupado && f.click()
  sacar.onclick = async () => { if (ocupado) return; const era = ui.j.aspecto === mio?.id; await borrarMio().catch(() => {}); mio = null; pintar(); decir('Se sacó tu personaje de este navegador.'); if (era) ui.elegir(PERSONAJES.findIndex((p) => p.id === DE_FABRICA)) }
  f.onchange = async () => {
    const a = f.files[0]; f.value = ''; if (!a || ocupado) return; ocupado = true; b.setAttribute('aria-busy', 'true'); decir('Leyendo el archivo…')
    try { const q = await leerArchivo(a, (t) => decir(t)); await sumarPropio(q.id, q.b); tener(q.id, q.b); let guardado = true; try { await guardarMio(q) } catch { guardado = false } mio = q; pintar(); poner(q.id); decir(`${q.nombre}: listo${q.conHuesos ? ', con su propio esqueleto' : '. No traía esqueleto: se le armó uno'}.${guardado ? '' : ' El navegador no dejó guardarlo: vas a tener que cargarlo de nuevo la próxima vez.'}`) } catch (e) { if (!(e instanceof NoSirve)) console.warn(e); decir(e instanceof NoSirve ? e.message : 'No se pudo usar este modelo. Abrilo en el taller, exportalo otra vez y probá de nuevo.', true) } finally { ocupado = false; b.removeAttribute('aria-busy') }
  }
  pintar(); leerMio().then((q) => { if (q?.id && !mio) { mio = q; tener(q.id, q.b); pintar() } })
}
