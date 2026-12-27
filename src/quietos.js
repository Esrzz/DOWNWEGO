// Los minerales guardados que ya no se mueven. Cada uno ocupa un lugar fijo adelante de todo en los datos que tiene la placa (los que se mueven van atrás, y esos sí se escriben en cada cuadro), y se toca solo cuando entra o sale: miles de minerales quietos no cuestan nada.
import * as T from 'three'
const TRAMOS = 24, NADA = [], V = new T.Vector3()
/** Datos nuevos con el doble de lugar, y los mismos adentro */
export const doble = (a) => { const b = new T.InstancedBufferAttribute(new Float32Array(a.array.length * 2), 16); b.array.set(a.array); return b }
/** Hay fichas de una lista que todavía vuelan hacia su lugar: las adelanta. Mientras no vuele ninguna ni entre o salga nada, no la recorre. */
export function volar(o, k) {
  const L = o.L, n = L.length, u = L[n - 1]; if (o.vL === L && o.vn === n && o.vu === u && !o.vv) return
  let v = 0; for (const q of L) if (q.v < 1 && (q.v = Math.min(1, q.v + k)) < 1) v++; o.vL = L; o.vn = n; o.vu = u; o.vv = v
}
export class Quietos {
  /** mallas: las de `Carbon`, por tipo y forma. En cada una, `todas` son los datos con los quietos adelante (`van`: cuáles) y `sueltas` los que se usan cuando los quietos no se ven. */
  constructor(mallas) { this.mallas = mallas; this.vez = 0; this.con = new Set(); this.seVen = false }
  /** Prepara los datos de una malla que recién se usa */
  lista(m) { if (m.van) return m; m.van = []; m.fijos = { caja: new T.Box3() }; m.sueltas = m.instanceMatrix; m.todas = doble(m.instanceMatrix); this.con.add(m); if (this.seVen) m.instanceMatrix = m.todas; return m }
  /** ve: si en este cuadro se ven. Cada malla toma los datos que le tocan. */
  mostrar(ve) { if (ve === this.seVen) return; this.seVen = ve; for (const m of this.con) m.instanceMatrix = ve ? m.todas : m.sueltas }
  cuantos(m) { return this.seVen && m.van ? m.van.length : 0 }
  marcar(m, i) { m.cambio = true; if (m.entera) return; const a = m.todas; if (a.updateRanges.length >= TRAMOS) m.entera = true; else a.addUpdateRange(i * 16, 16) }
  poner(u, o, M) {
    const m = this.lista(this.mallas[u.t][u.f]), i = m.van.length; if (i >= m.todas.count) { const antes = m.todas; m.dispose(); m.todas = doble(antes); m.entera = true; if (this.seVen) m.instanceMatrix = m.todas } M.toArray(m.todas.array, i * 16); m.van.push(u); u.qm = m; u.ql = i; u.qo = o; u.qn = u.n
    const g = m.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); const r = (g.boundingSphere.radius + g.boundingSphere.center.length()) * u.e * 1.01, c = m.fijos.caja; V.setFromMatrixPosition(M); c.min.set(Math.min(c.min.x, V.x - r), Math.min(c.min.y, V.y - r), Math.min(c.min.z, V.z - r)); c.max.set(Math.max(c.max.x, V.x + r), Math.max(c.max.y, V.y + r), Math.max(c.max.z, V.z + r)); this.marcar(m, i)
  }
  /** El último toma su lugar */
  sacar(u) { const m = u.qm, i = u.ql, w = m.van.pop(); if (w !== u) { m.todas.array.copyWithin(i * 16, w.ql * 16, w.ql * 16 + 16); m.van[i] = w; w.ql = i; this.marcar(m, i) } u.qm = u.qo = null; if (!m.van.length) m.fijos.caja.makeEmpty(); m.cambio = true }
  soltar(o) { for (const u of o.qd || NADA) if (u.qo === o) this.sacar(u); o.qd = null; o.qL = null }
  /** Pone al día un almacén: lo que llegó y está quieto queda fijo, y lo que se fue libera su lugar. clave: si cambia, cambiaron todos los lugares. hasta: los que entran a la vista. lugar(o, u): su matriz.*/
  almacen(o, clave, hasta, lugar) {
    const L = o.L, n = L.length, ult = L[n - 1]; if (o.qL === L && o.qc === clave && o.qk === n && o.qu === ult && !o.qv) return; if (o.qc !== clave) this.soltar(o)
    const D = o.qd ||= [], s = ++this.vez; let v = 0
    for (const u of L) { u.qs = s; if (u.v < 1) { v++; continue } if (u.n >= hasta || (u.qm && u.qo === o && u.qn === u.n)) continue; const mio = u.qo === o; if (u.qm) this.sacar(u); this.poner(u, o, lugar(o, u)); if (!mio) D.push(u) }
    let k = 0; for (const u of D) if (u.qo !== o) continue; else if (u.qs === s && u.v >= 1 && u.n < hasta) D[k++] = u; else this.sacar(u); D.length = k; o.qL = L; o.qc = clave; o.qk = n; o.qu = ult; o.qv = v
  }
  /** Lo que hay que mandar a la placa de una malla que dibuja q, con los quietos adelante. false: nada */
  subir(m, q) {
    const a = m.instanceMatrix, f = this.cuantos(m); if (a !== m.todas) { if (!q) return false; a.clearUpdateRanges(); a.addUpdateRange(0, q * 16); return true }
    if (m.entera) { a.clearUpdateRanges(); a.addUpdateRange(0, q * 16); m.entera = m.cambio = false; return true } if (q > f) a.updateRanges.length > TRAMOS * 2 ? (m.entera = true) : a.addUpdateRange(f * 16, (q - f) * 16); else if (!m.cambio) return false; m.cambio = false; return true
  }
}
