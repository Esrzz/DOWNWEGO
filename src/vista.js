// Qué parte de la mina se puede ver desde donde está el jugador. Entre piso y piso hay roca maciza: los demás no se dibujan ni se recorren, salvo cerca de los pozos.
import { MUNDO, POZOS } from './datos.js'
import { bajada } from './zonas.js'
/** Más lejos que esto la niebla no deja ver nada (m) */
const LEJOS = 46
/** Lo que se prepara de más, para que ya esté cuando se llega (m) */
const ANTES = 14
export class Vista {
  constructor() { this.hoyos = []; this.pisos = []; this.cerca = []; this.x = 1e9; this.y = this.z = 0; this.vez = 0 }
  /** Se movió lo suficiente como para elegir de nuevo. pozos: [{ x, z, r: hasta dónde se ve alrededor (m) }], el elevador y los de carga */
  mover(p, pozos) {
    if (Math.hypot(p.x - this.x, p.y - this.y, p.z - this.z) < 1 && this.nPozos === pozos.length) return false
    this.x = p.x; this.y = p.y; this.z = p.z; this.nPozos = pozos.length; this.vez++; const b = bajada(p.x, p.z), alto = (q) => Math.abs(q.y - b - (p.y - 1.4)); this.pisos = POZOS.map((q) => alto(q) < 5.2 && p.y < -0.9); this.junto = POZOS.map((q) => alto(q) < 13)
    this.hoyos = pozos.map((q) => ({ x: q.x, z: q.z, r: q.r, cerca: Math.hypot(q.x - p.x, q.z - p.z) < 9 })); return true
  }
  /** 2: se puede ver. 1: conviene tenerlo listo. 0: no. n: su piso, si se sabe; r: su radio (m) */
  de(x, y, z, r, n = null) {
    const d = Math.hypot(x - this.x, z - this.z) - r, dy = Math.abs(y - this.y) - r; if (d > LEJOS + ANTES || dy > LEJOS) return 0; if (MUNDO.v < 5) return d < LEJOS ? 2 : 1 // en la mina de antes se cava para cualquier lado
    let hay = 0; if (n !== null) hay = this.pisos[n] ? 2 : this.junto[n] ? 1 : 0
    else { const b = bajada(x, z); for (let i = 0; i < POZOS.length && hay < 2; i++) { const h = y - POZOS[i].y + b; if (h < -2.5 - r || h > 4 + r) continue; hay = Math.max(hay, this.pisos[i] ? 2 : this.junto[i] ? 1 : 0) } }
    if (hay === 2) return d < LEJOS ? 2 : 1; for (const q of this.hoyos) { const l = Math.hypot(x - q.x, z - q.z) - r; if (q.cerca && l < q.r && dy < 22) return 2; if (l < q.r && dy < 30 && hay) return 1 } return hay && d < LEJOS / 2 ? 1 : 0
  }
}
