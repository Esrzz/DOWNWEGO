// Todos los sonidos se sintetizan: no hay archivos de audio.
export class Sonido {
  nivel = 0.75
  volumen(v) { this.nivel = v; if (this.c) this.vol.gain.setTargetAtTime(v, this.c.currentTime, 0.03) }
  /** Corta los sonidos continuos (pausa) */
  callar() { if (this.c) for (const l of [this.arr, this.fue, this.gra]) l.g.gain.setTargetAtTime(0, this.c.currentTime, 0.05) }
  boton() { this.iniciar(); this.ruido(1700, 0.04, 0.12, { tipo: 'bandpass' }) }
  iniciar() {
    if (this.c) return this.c.resume(); const c = this.c = new (window.AudioContext || window.webkitAudioContext)()
    this.sal = c.createDynamicsCompressor(); const v = this.vol = c.createGain(); v.gain.value = this.nivel; this.sal.connect(v).connect(c.destination)
    this.r = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = this.r.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
    const ir = c.createBuffer(2, c.sampleRate * 1.7, c.sampleRate); for (let k = 0; k < 2; k++) { const q = ir.getChannelData(k); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * (1 - i / q.length) ** 3.4 } const con = c.createConvolver(); con.buffer = ir; this.eco = c.createGain(); this.eco.gain.value = 0.18; const lp = c.createBiquadFilter(); lp.frequency.value = 2100; this.eco.connect(con).connect(lp).connect(this.sal)
    const lazo = (tipo, f, q) => { const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.r; s.loop = true; b.type = tipo; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b).connect(g).connect(this.sal); s.start(0, Math.random()); return { b, g } }
    this.arr = lazo('bandpass', 260, 0.8); this.fue = lazo('bandpass', 420, 0.5); this.gra = lazo('lowpass', 85, 1)
  }
  ruido(f, dur, vol, { tipo = 'lowpass', q = 0.8, hasta, en = 0, ataque = 0.002 } = {}) { const c = this.c; if (!c) return; const t = c.currentTime + en, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.r; b.type = tipo; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (hasta) b.frequency.exponentialRampToValueAtTime(hasta, t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + ataque); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(b).connect(g); g.connect(this.sal); g.connect(this.eco); s.start(t, Math.random() * 1.2, dur + 0.05) }
  tono(f, dur, vol, { tipo = 'sine', hasta, en = 0 } = {}) { const c = this.c; if (!c) return; const t = c.currentTime + en, o = c.createOscillator(), g = c.createGain(); o.type = tipo; o.frequency.setValueAtTime(f, t); if (hasta) o.frequency.exponentialRampToValueAtTime(hasta, t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(this.sal); g.connect(this.eco); o.start(t); o.stop(t + dur + 0.02) }
  metal(f, vol, dur = 0.4) { for (const [k, a] of [[1, 1], [2.76, 0.6], [5.4, 0.35], [8.9, 0.18]]) this.tono(f * k * (0.99 + Math.random() * 0.02), dur / Math.sqrt(k), vol * a) }
  aire() { this.ruido(500, 0.2, 0.07, { tipo: 'bandpass', hasta: 1300, ataque: 0.08 }) }
  pala() { const k = 0.85 + Math.random() * 0.3; this.ruido(1500 * k, 0.16, 0.5, { hasta: 240 }); this.tono(105 * k, 0.12, 0.4, { hasta: 50 }); for (let i = 0; i < 6; i++) this.ruido(500 + Math.random() * 900, 0.05, 0.1, { tipo: 'bandpass', q: 2, en: 0.1 + Math.random() * 0.4 }) }
  tierra() { const k = 0.85 + Math.random() * 0.3; this.ruido(900 * k, 0.12, 0.45, { hasta: 180 }); this.tono(140 * k, 0.1, 0.4, { hasta: 60 }); for (let i = 0; i < 3; i++) this.ruido(700, 0.04, 0.08, { en: 0.1 + Math.random() * 0.3 }) }
  carbon(avance) { const k = 0.95 + Math.random() * 0.1 - avance * 0.12; this.metal(620 * k, 0.09, 0.32); this.ruido(3600, 0.07, 0.4, { hasta: 900 }); this.tono(170 * k, 0.09, 0.5, { hasta: 75 }); this.ruido(1800, 0.05, 0.14, { tipo: 'bandpass', q: 3, en: 0.07 + Math.random() * 0.1 }); if (avance > 0.6) this.ruido(700, 0.18, 0.2, { tipo: 'bandpass', q: 4, en: 0.04 }) }
  quiebre() { this.ruido(4200, 0.12, 0.7, { hasta: 400 }); this.tono(120, 0.3, 0.75, { hasta: 36 }); for (let i = 0; i < 12; i++) this.ruido(700 + Math.random() * 2200, 0.05 + Math.random() * 0.05, 0.2, { tipo: 'bandpass', q: 3, en: 0.04 + Math.random() ** 1.5 * 0.7 }); this.ruido(260, 0.7, 0.35, { hasta: 70 }) }
  roca() { this.metal(1150, 0.09, 0.35); this.ruido(5000, 0.04, 0.3) }
  madera() { this.tono(210, 0.1, 0.5, { hasta: 120 }); this.ruido(900, 0.07, 0.3) }
  pison() { this.tono(85, 0.2, 0.8, { hasta: 38 }); this.ruido(420, 0.14, 0.5, { hasta: 110 }) }
  rastra() { const k = 0.9 + Math.random() * 0.2; this.ruido(1100 * k, 0.34, 0.42, { hasta: 260, ataque: 0.05 }); this.tono(95 * k, 0.12, 0.35, { hasta: 55 }); for (let i = 0; i < 5; i++) this.ruido(600 + Math.random() * 900, 0.05, 0.09, { tipo: 'bandpass', en: 0.05 + i * 0.05 }) }
  paso(f, madera) { madera ? (this.tono(125 + Math.random() * 30, 0.07, 0.17 * f, { hasta: 75 }), this.ruido(600, 0.05, 0.08 * f)) : (this.ruido(520 + Math.random() * 260, 0.09, 0.13 * f, { hasta: 160 }), this.ruido(2400, 0.04, 0.02 * f, { en: 0.03 })) }
  piedra(f = 1) { this.ruido(1500 + Math.random() * 900, 0.05, 0.22 * f, { tipo: 'bandpass', q: 2.4 }); this.tono(230 + Math.random() * 80, 0.05, 0.16 * f, { hasta: 130 }) }
  agarrar() { this.ruido(1300, 0.06, 0.16, { tipo: 'bandpass' }); this.piedra(0.5) }
  moneda(i, k = 1) { const f = 1250 * 2 ** (Math.min(i, 14) / 14); this.tono(f, 0.16, 0.09 * k); this.tono(f * 1.5, 0.22, 0.06 * k, { en: 0.03 }); this.piedra(0.5 * k) }
  compra() { [523, 659, 784].forEach((f, i) => this.tono(f, 0.35, 0.1, { tipo: 'triangle', en: i * 0.07 })); this.metal(900, 0.05) }
  no() { this.tono(150, 0.14, 0.2, { tipo: 'triangle' }); this.tono(118, 0.2, 0.2, { tipo: 'triangle', en: 0.09 }) }
  antorcha() { this.ruido(500, 0.35, 0.22, { tipo: 'bandpass', hasta: 1100, ataque: 0.05 }) }
  cuadro(dt, { arrastre, ruedas, fuego, hondo }) {
    if (!this.c) return; const t = this.c.currentTime, p = (a, v) => Number.isFinite(v) && a.setTargetAtTime(v, t, 0.08)
    p(this.arr.g.gain, Math.min(0.32, arrastre * 0.16)); p(this.arr.b.frequency, (ruedas ? 160 : 330) + arrastre * 60); p(this.fue.g.gain, fuego * 0.045); p(this.gra.g.gain, 0.05 + hondo * 0.12); p(this.eco.gain, 0.1 + hondo * 0.3)
    if (Math.random() < dt * 7 * fuego) this.ruido(2500 + Math.random() * 3000, 0.018, 0.09 * fuego, { tipo: 'bandpass', q: 2 })
    if (hondo > 0.3 && Math.random() < dt * 0.14) { const f = 900 + Math.random() * 900; this.tono(f, 0.09, 0.05, { hasta: f * 1.7 }) }
    if (hondo > 0.5 && Math.random() < dt * 0.02) this.ruido(140, 1.8, 0.16, { hasta: 55, ataque: 0.5 })
  }
}
