// Partida en IndexedDB: un registro con el estado y uno por cada trozo de mina modificado.
const NOMBRE = 'downwego', VERSION = 1
const pedir = (r) => new Promise((ok, mal) => { r.onsuccess = () => ok(r.result); r.onerror = () => mal(r.error) })
export class Guardado {
  async abrir() { try { const r = indexedDB.open(NOMBRE, VERSION); r.onupgradeneeded = () => { r.result.createObjectStore('estado'); r.result.createObjectStore('trozos') }; this.db = await pedir(r) } catch (e) { console.warn('No se puede guardar en este navegador', e) } }
  async leer() { if (!this.db) return null; const t = this.db.transaction(['estado', 'trozos']), e = t.objectStore('estado'), z = t.objectStore('trozos'), [estado, claves, trozos] = await Promise.all([pedir(e.get('juego')), pedir(z.getAllKeys()), pedir(z.getAll())]); return estado ? { estado, trozos: claves.map((k, i) => [k, trozos[i]]) } : null }
  /** limpiar: borra antes los trozos viejos (al pasar una partida a una versión nueva) */
  guardar(estado, trozos, limpiar) { if (!this.db) return Promise.resolve(false); return new Promise((ok, mal) => { const t = this.db.transaction(['estado', 'trozos'], 'readwrite'); t.objectStore('estado').put(estado, 'juego'); const z = t.objectStore('trozos'); if (limpiar) z.clear(); for (const [k, q] of trozos) z.put(q, k); t.oncomplete = () => ok(true); t.onerror = () => mal(t.error) }) }
  borrar() { if (!this.db) return Promise.resolve(); return new Promise((ok) => { const t = this.db.transaction(['estado', 'trozos'], 'readwrite'); t.objectStore('estado').clear(); t.objectStore('trozos').clear(); t.oncomplete = ok }) }
}
