// La conexión: el Worker presenta (`Senal`) y después cada invitado queda unido directo al anfitrión por WebRTC (`Lazo`).
import { PROTOCOLO } from './protocolo.js'
export const VERSION = `${PROTOCOLO}.${__HECHO__}`, TOPE = 4
/** Por qué no se pudo, en palabras. `nada` puede ser un código mal escrito. */
export const PORQUE = { nada: 'No hay ninguna sala con ese código', llena: `La sala está llena: entran ${TOPE}`, version: 'Los dos tienen que tener la misma versión del juego. Recarguen la página los dos y prueben de nuevo.', cerrada: 'Se cerró la sala', anfitrion: 'Quien creó la sala perdió la conexión', espera: 'Quien creó la sala está sin conexión. Probá en unos segundos.', otro: 'Entraste a esta sala desde otra pestaña', muchas: 'Demasiados intentos seguidos. Esperá un minuto.', mucho: 'Se cortó la conexión con la sala', llave: 'La sala ya no es tuya', red: 'No se pudo llegar al servidor de salas', p2p: 'No se pudo conectar con quien creó la sala' }
/** Vale la pena volver a probar */
export const PASAJERO = new Set(['espera', 'red', 'p2p', 'muchas'])
const falla = (por) => Object.assign(new Error(PORQUE[por] || PORQUE.red), { por })

export async function crearSala() { let r; try { r = await fetch('/api/salas', { method: 'POST' }) } catch { throw falla('red') } if (!r.ok) throw falla(r.status === 429 ? 'muchas' : 'red'); const d = await r.json().catch(() => null); if (!d?.codigo) throw falla('red'); return d }

/** El hilo con el Worker. al(mensaje); alCorte(por): se cortó sin que lo pidiéramos */
export class Senal {
  constructor(codigo, hola, al, alCorte) {
    this.al = al; this.alCorte = alCorte; const w = this.w = new WebSocket(`${location.origin.replace(/^http/, 'ws')}/api/salas/${codigo}/ws`); this.por = 'red'
    w.onopen = () => { w.send(JSON.stringify({ k: 'hola', v: VERSION, ...hola })); this.late = setInterval(() => w.readyState === 1 && w.send('ping'), 25000) }
    w.onmessage = (e) => { if (e.data === 'pong') return; let m; try { m = JSON.parse(e.data) } catch { return } if (m.k === 'no') { this.por = m.por; return } this.al(m) }; w.onclose = () => { clearInterval(this.late); if (!this.listo) { this.listo = true; this.alCorte(this.por) } }
  }
  di(m) { if (this.w.readyState === 1) this.w.send(JSON.stringify(m)) }
  cerrar() { this.listo = true; clearInterval(this.late); this.w.close() }
}

const PARTE = 15000, LLENO = 1 << 19
/** Un par de navegadores unidos. `seguro` llega siempre y en orden; `rapido` puede perderse y es para poses. Los mensajes largos van en partes. */
export class Lazo {
  /** manda(d): le hace llegar algo al otro por el Worker. max: cuánto se le acepta en un mensaje. */
  constructor(ice, manda, llama, max) {
    Object.assign(this, { manda, max, cola: [], partes: [], junto: 0, espera: [], visto: performance.now() }); const p = this.pc = new RTCPeerConnection({ iceServers: ice })
    const a = this.a = p.createDataChannel('seguro', { negotiated: true, id: 0 }), b = this.b = p.createDataChannel('rapido', { negotiated: true, id: 1, ordered: false, maxRetransmits: 0 }); a.binaryType = b.binaryType = 'arraybuffer'; a.bufferedAmountLowThreshold = LLENO / 2; a.onbufferedamountlow = () => this.empujar()
    a.onopen = () => { this.abierto = true; this.alAbrir?.(); this.empujar() }; a.onclose = () => this.cortar(); b.onmessage = (e) => { this.visto = performance.now(); this.alRapido?.(new Uint8Array(e.data)) }; a.onmessage = (e) => { this.visto = performance.now(); this.juntar(new Uint8Array(e.data)) }
    p.onicecandidate = (e) => { if (e.candidate) manda({ ice: e.candidate.toJSON() }) }; p.onconnectionstatechange = () => { if (p.connectionState === 'failed' || p.connectionState === 'closed') this.cortar() }
    if (llama) p.createOffer().then((o) => p.setLocalDescription(o)).then(() => manda({ sdp: p.localDescription.toJSON() })).catch(() => this.cortar())
  }
  async oye(d) {
    const p = this.pc; try {
      if (d?.sdp) { await p.setRemoteDescription(d.sdp); for (const c of this.espera.splice(0)) await p.addIceCandidate(c); if (d.sdp.type === 'offer') { await p.setLocalDescription(await p.createAnswer()); this.manda({ sdp: p.localDescription.toJSON() }) } }
      else if (d?.ice) p.remoteDescription ? await p.addIceCandidate(d.ice) : this.espera.length < 60 && this.espera.push(d.ice)
    } catch (e) { console.warn('No se entendió al otro lado', e.message) }
  }
  juntar(q) {
    if (q[0] === 1 || q[0] === 2) { this.junto += q.length - 1; if (this.junto > this.max) return this.cortar(); this.partes.push(q.subarray(1)); this.alParte?.(this.junto); if (q[0] === 1) return; const b = new Uint8Array(this.junto); let i = 0; for (const p of this.partes) { b.set(p, i); i += p.length } this.partes = []; this.junto = 0; return this.alMensaje?.(b) }
    if (q.length - 1 > this.max) return this.cortar(); this.alMensaje?.(q.subarray(1))
  }
  /** Manda un mensaje entero: 0, uno solo; 1, sigue; 2, última parte */
  seguro(b) { if (this.muerto) return; const N = Math.ceil(b.length / PARTE); for (let i = 0; i < N; i++) { const p = b.subarray(i * PARTE, (i + 1) * PARTE), q = new Uint8Array(p.length + 1); q[0] = N === 1 ? 0 : i < N - 1 ? 1 : 2; q.set(p, 1); this.cola.push(q) } this.empujar() }
  empujar() { while (this.cola.length && this.a.readyState === 'open' && this.a.bufferedAmount < LLENO) this.a.send(this.cola.shift()) }
  /** Si la red está atascada, una pose vieja no le sirve a nadie */
  rapido(b) { if (!this.muerto && this.b.readyState === 'open' && this.b.bufferedAmount < 65536) this.b.send(b) }
  get atascado() { return this.cola.length > 40 }
  cortar() { if (this.muerto) return; this.muerto = true; this.pc.onconnectionstatechange = this.a.onclose = null; try { this.pc.close() } catch { /* ya cerrado */ } this.alCorte?.() }
  /** Ida y vuelta hasta el otro lado, en ms, medida por el navegador; null si todavía no se sabe */
  async ping() { try { let r = null; (await this.pc.getStats()).forEach((q) => { if (q.type === 'candidate-pair' && q.nominated && q.state === 'succeeded' && q.currentRoundTripTime !== undefined) r = Math.max(1, Math.round(q.currentRoundTripTime * 1000)) }); return r } catch { return null } }
  /** 'directa', 'respaldo' (pasa por TURN) o '' si todavía no se sabe */
  async via() { try { const S = await this.pc.getStats(); let r = ''; S.forEach((q) => { if (q.type === 'candidate-pair' && q.nominated && q.state === 'succeeded') r = [q.localCandidateId, q.remoteCandidateId].some((i) => S.get(i)?.candidateType === 'relay') ? 'respaldo' : 'directa' }); return r } catch { return '' } }
}
