// Las partidas, en IndexedDB. Cada una tiene su base (la primera, la de siempre): un registro con el estado y uno por cada trozo de mina modificado.
const NOMBRE = 'downwego', VERSION = 1
const pedir = (r) => new Promise((ok, mal) => { r.onsuccess = () => ok(r.result); r.onerror = () => mal(r.error) })
/** Cuántas partidas se pueden tener */
export const RANURAS = 5
export class Guardado {
  constructor(n = 1) { this.n = n }
  /** Qué hay en cada lugar: { n, estado, copias }; estado, null si está vacío. Vacía si el navegador no deja guardar. */
  static async todas() { const L = await Promise.all(Array.from({ length: RANURAS }, async (_, i) => { const g = new Guardado(i + 1); await g.abrir(); if (!g.db) return null; try { return { n: i + 1, estado: (await pedir(g.db.transaction('estado').objectStore('estado').get('juego'))) || null, copias: (await g.copias()).filter(Boolean).length } } finally { g.db.close() } })); return L.filter(Boolean) }
  /** El estado de la que se jugó último */
  static async ultima() { return (await Guardado.todas()).map((q) => q.estado).filter(Boolean).sort((a, b) => (b.fecha || 0) - (a.fecha || 0))[0] || null }
  async abrir() { try { const r = indexedDB.open(NOMBRE + (this.n > 1 ? '-' + this.n : ''), VERSION); r.onupgradeneeded = () => { r.result.createObjectStore('estado'); r.result.createObjectStore('trozos') }; this.db = await pedir(r) } catch (e) { console.warn('No se puede guardar en este navegador', e) } }
  async leer() { if (!this.db) return null; const t = this.db.transaction(['estado', 'trozos']), e = t.objectStore('estado'), z = t.objectStore('trozos'), [estado, claves, trozos] = await Promise.all([pedir(e.get('juego')), pedir(z.getAllKeys()), pedir(z.getAll())]); return estado ? { estado, trozos: claves.map((k, i) => [k, trozos[i]]) } : null }
  /** limpiar: borra antes los trozos viejos (al pasar una partida a una versión nueva) */
  guardar(estado, trozos, limpiar) { if (!this.db) return Promise.resolve(false); return new Promise((ok, mal) => { const t = this.db.transaction(['estado', 'trozos'], 'readwrite'); t.objectStore('estado').put(estado, 'juego'); const z = t.objectStore('trozos'); if (limpiar) z.clear(); for (const [k, q] of trozos) z.put(q, k); t.oncomplete = () => ok(true); t.onerror = t.onabort = () => mal(t.error || new Error('Se cortó el guardado')) }) }
  /** Copias de la partida: hasta 3, guardadas aparte. La lista trae solo la fecha y el resumen. */
  async copias() { if (!this.db) return []; const z = this.db.transaction('estado').objectStore('estado'), L = await Promise.all([1, 2, 3].map((n) => pedir(z.get('copia' + n)))); return L.map((c) => (c ? { fecha: c.fecha, resumen: c.resumen } : null)) }
  async copiar(n, resumen) { const p = await this.leer(); if (!p) return false; const t = this.db.transaction('estado', 'readwrite'); return new Promise((ok) => { t.objectStore('estado').put({ ...p, fecha: Date.now(), resumen }, 'copia' + n); t.oncomplete = () => ok(true); t.onerror = t.onabort = () => ok(false) }) }
  /** Pone una copia como partida actual */
  async traer(n) { const c = await pedir(this.db.transaction('estado').objectStore('estado').get('copia' + n)); return c ? this.guardar(c.estado, c.trozos, true) : false }
  borrar() { if (!this.db) return Promise.resolve(); return new Promise((ok) => { const t = this.db.transaction(['estado', 'trozos'], 'readwrite'); t.objectStore('estado').delete('juego'); t.objectStore('trozos').clear(); t.oncomplete = t.onerror = t.onabort = () => ok() }) }
}
