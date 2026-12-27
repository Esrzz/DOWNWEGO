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
/** Lo que se ve de una tolva o de una vagoneta. En una vagoneta los minerales se acomodan de a 48 en los mismos lugares: con las cinco últimas tandas ya se ve igual de llena, y lo de abajo no se dibuja. */
const VE_TALADRO = 54, VE_VAGON = 96 /* cada 48 vuelven a empezar por el mismo lugar */, A = new T.Vector3(), B = new T.Vector3(), UNO = new T.Vector3()
/** Dibuja lo que lleva un taladro o una vagoneta. Lo quieto usa la cuenta que ya hizo; vuela(u, n): lo que todavía va por el aire. */
export function monton(D, o, pon, vuela, desde = 0) {
  const L = o.L, n = L.length, vag = o.tipo === 'vagoneta', a = Math.max(0, desde, vag ? n - VE_VAGON : 0), b = vag ? n : Math.min(n, VE_TALADRO); if (!n) { o.vL = L; o.vn = 0; o.vu = undefined; o.vv = 0; return }
  const u0 = L[n - 1], todo = o.vL !== L || o.vn !== n || o.vu !== u0 || o.vv; let v = 0
  if (todo) for (let i = 0; i < n; i++) { const u = L[i]; if (u.v < 1) { vuela(u, i); if (u.v < 1) v++; else u.yq = i >= a && i < b } }
  for (let i = a; i < b; i++) {
    const u = L[i]; if (u.v < 1) continue; if (u.yq) { u.yq = false; continue } // recién llegó: en este cuadro ya se dibujó
    if (u.to !== o || u.tn !== i) { u.to = o; u.tn = i; (u.m ||= new T.Matrix4()).compose(A.set(0, 0, 0), u.q, UNO.setScalar(u.e)); if (vag) D.enVagon(i, u.lu ||= new T.Vector3()); else u.m.setPosition(D.donde(o, u, A, 0, i)) } if (vag) u.m.setPosition(B.copy(u.lu).applyQuaternion(o.q).add(o.p)); pon(u.t, u.f, u.m)
  }
  o.vL = L; o.vn = n; o.vu = u0; o.vv = v
}
