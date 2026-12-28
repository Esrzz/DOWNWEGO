// Los sonidos se sintetizan, salvo la música y el crepitar de la antorcha, que son archivos de public/audio.
// Los golpes son capas de ruido filtrado, tonos cortos y granos; lo continuo (carro, fuego, cintas, ambiente) son lazos que siguen al juego en `cuadro`.
import { lim } from './ruido.js'
/** Las canciones se turnan. Volumen arriba y en la mina, donde pierde presencia. */
const TEMAS = ['musica-1', 'musica-2'], ARRIBA = 0.42, ABAJO = 0.15, FUEGO = 0.3
const az = (a, b) => a + Math.random() * (b - a)
/** Deja un ruido sin corte al repetirse: mezcla la cola con el principio */
const cerrar = (d, n) => { const L = d.length - n; for (let i = 0; i < n; i++) { const k = i / n; d[i] = d[i] * Math.sqrt(k) + d[L + i] * Math.sqrt(1 - k) } return d.slice(0, L) }

export class Sonido {
  nivel = 0.75; efectos = 1; ambiente = 1; musica = 0.7; hondo = 0
  oido = { x: 0, y: 0, z: 0, dx: 1, dz: 0 }; reloj = 0; ultimo = {}
  /** General, efectos y ambiente, de 0 a 1 */
  volumen(v, e = 1, a = 1, m = this.musica) { this.nivel = v; this.efectos = e; this.ambiente = a; this.musica = m; if (this.c) { this.tema(this.hondo, 0.05); const t = this.c.currentTime; this.vol.gain.setTargetAtTime(v, t, 0.03); this.efe.gain.setTargetAtTime(e, t, 0.03); this.amb.gain.setTargetAtTime(a, t, 0.03) } }
  /** Corta los sonidos continuos (pausa) */
  callar() { if (this.c) for (const l of Object.values(this.L)) l.g.gain.setTargetAtTime(0, this.c.currentTime, 0.06) }
  iniciar() { if (this.c) return this.c.resume(); this.montar(new (window.AudioContext || window.webkitAudioContext)()); this.traer() }
  /** Música, por partes a medida que suena, y el lazo de la antorcha. Si algo no baja, el juego sigue: la antorcha queda con el fuego sintetizado. */
  traer() {
    const c = this.c, a = this.disco = new Audio(); a.preload = 'auto'; this.mus = c.createGain(); this.mus.gain.value = 0; c.createMediaElementSource(a).connect(this.mus).connect(this.vol); this.pista = 0
    const pone = () => { a.src = `./audio/${TEMAS[this.pista]}.mp3`; if (!document.hidden) a.play().catch(() => {}) }; a.onerror = () => setTimeout(pone, 5000) /* sin red no llega `ended`: se vuelve a pedir */; a.onended = () => { this.pista = (this.pista + 1) % TEMAS.length; pone() }; pone(); this.tema(this.hondo, 1)
    document.addEventListener('visibilitychange', () => { if (document.hidden) return a.pause(); c.resume(); a.play().catch(() => {}) })
    c.onstatechange = () => { if (c.state !== 'running') c.resume() } // el juego nunca lo frena: si lo hizo el navegador (cambio de parlantes), sigue
    fetch('./audio/antorcha.ogg').then((r) => (r.ok ? r.arrayBuffer() : Promise.reject())).then((b) => c.decodeAudioData(b)).then((b) => { const s = c.createBufferSource(), L = this.L.fuego; s.buffer = b; s.loop = true; L.s.stop(); L.b.disconnect(); s.connect(L.p); s.start(0, Math.random() * b.duration); L.s = s; this.brasa = true }).catch(() => {})
  }
  /** Volumen de la música de 0 (galpón) a 1 (abajo) */
  tema(h, s = 0.9) { this.hondo = h; this.mus?.gain.setTargetAtTime((ARRIBA + (ABAJO - ARRIBA) * h) * this.musica, this.c.currentTime, s) }
  montar(c) {
    this.c = c; const nodo = (g, a) => { const n = c.createGain(); n.gain.value = g; n.connect(a); return n }
    this.vol = nodo(this.nivel, c.destination); const m = c.createDynamicsCompressor(); m.threshold.value = -11; m.knee.value = 9; m.ratio.value = 9; m.attack.value = 0.003; m.release.value = 0.16; const g0 = nodo(1.5, this.vol); m.connect(g0)
    this.efe = nodo(this.efectos, m); this.amb = nodo(this.ambiente, m)
    // Eco de la mina: más largo y opaco cuanto más abajo
    const F = c.sampleRate, ir = c.createBuffer(2, F * 1.9, F); for (let k = 0; k < 2; k++) { const q = ir.getChannelData(k); let y = 0; for (let i = 0; i < q.length; i++) { const u = i / q.length, a = 0.75 - 0.62 * u; y += (Math.random() * 2 - 1 - y) * a; q[i] = i < F * 0.012 ? 0 : y * (1 - u) ** 3.6 } }
    const con = c.createConvolver(); con.buffer = ir; con.connect(this.efe); this.eco = nodo(0.18, con)
    // Materia prima: ruido parejo, ruido grave y gravilla (granitos sueltos)
    const buf = (d) => { const b = c.createBuffer(1, d.length, F); b.copyToChannel(d, 0); return b }, crudo = (s) => new Float32Array(F * s | 0)
    const r = crudo(2); for (let i = 0; i < r.length; i++) r[i] = Math.random() * 2 - 1; this.r = buf(r)
    const b = crudo(5.5); let y = 0, w = 0; for (let i = 0; i < b.length; i++) { y += (Math.random() * 2 - 1) * 0.045; y *= 0.996; w = Math.max(w, Math.abs(b[i] = y)) } for (let i = 0; i < b.length; i++) b[i] /= w; this.grave = buf(cerrar(b, F * 0.5 | 0))
    const g = crudo(4.5); for (let n = 0; n < 620; n++) { const p = Math.random() * g.length | 0, l = F * az(0.002, 0.013), a = Math.random() ** 2.6 * 0.9 + 0.05, f = az(600, 3800) / F * 6.283, z = Math.random() * 6; for (let i = 0; i < l * 4 && p + i < g.length; i++) g[p + i] += Math.exp(-i / l) * a * (Math.sin(i * f + z) * 0.55 + (Math.random() * 2 - 1) * 0.45) } this.gravilla = buf(cerrar(g, F * 0.3 | 0))
    const lazo = (de, tipo, f, q, a, vel = 1) => { const s = c.createBufferSource(), h = c.createBiquadFilter(), n = c.createGain(), p = c.createStereoPanner(); s.buffer = de; s.loop = true; s.playbackRate.value = vel; h.type = tipo; h.frequency.value = f; h.Q.value = q; n.gain.value = 0; s.connect(h).connect(p).connect(n).connect(a); s.start(0, Math.random() * 2); return { s, b: h, g: n, p } }
    this.L = {
      arrastre: lazo(this.r, 'bandpass', 260, 0.8, this.efe), torno: lazo(this.grave, 'lowpass', 190, 0.7, this.efe, 0.9), cinta: lazo(this.gravilla, 'bandpass', 620, 0.8, this.efe, 0.55), fuego: lazo(this.grave, 'bandpass', 380, 0.6, this.efe, 1.6),
      viento: lazo(this.grave, 'bandpass', 330, 0.7, this.amb, 1.4), mina: lazo(this.grave, 'lowpass', 92, 0.8, this.amb, 0.6), tiraje: lazo(this.r, 'bandpass', 480, 3, this.amb, 0.5)
    }
  }

  // ---------- Piezas ----------
  /** Los sonidos que arranca f salen de un lugar: más bajos, opacos y a un costado según la distancia */
  aca(p, f, alcance = 14) {
    if (!this.c) return; const c = this.c, d = Math.hypot(p.x - this.oido.x, p.y - this.oido.y, p.z - this.oido.z); if (d > alcance) return; if (d < 0.7) return f()
    const n = c.createGain(), b = c.createBiquadFilter(), s = c.createStereoPanner(); n.gain.value = (1 - d / alcance) / (1 + d * 0.22); b.frequency.value = 14000 / (1 + d * 0.7); s.pan.value = this.lado(p); b.connect(s).connect(n); n.connect(this.efe); n.connect(this.eco); const u = this.sal = { b, n, voces: 0 }; f(); this.sal = null; if (!u.voces) n.disconnect()
  }
  lado(p) { const o = this.oido, x = p.x - o.x, z = p.z - o.z; return lim((x * o.dx + z * o.dz) / Math.max(1.4, Math.hypot(x, z)), -1, 1) * 0.75 }
  /** No deja repetir un sonido antes de s segundos */
  cada(k, s) { const t = this.c?.currentTime || 0; if (t - (this.ultimo[k] || -9) < s) return false; this.ultimo[k] = t; return true }
  /** Al terminar s, la voz se desconecta: si no, el navegador sigue calculándola hasta juntar basura y, con muchas máquinas cerca, el audio entero no llega a tiempo y se corta */
  salir(g, s) { const u = this.sal; if (u) { u.voces++; g.connect(u.b) } else { g.connect(this.efe); g.connect(this.eco) } s.onended = () => { g.disconnect(); if (u && !--u.voces) u.n.disconnect() } }
  curva(g, t, vol, dur, ataque = 0.002) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + ataque); g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(dur, ataque + 0.005)) }
  ruido(f, dur, vol, { tipo = 'lowpass', q = 0.8, hasta, en = 0, ataque = 0.002, de = this.r, vel = 1 } = {}) { const c = this.c; if (!c) return; const t = c.currentTime + en, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = de; s.playbackRate.value = vel; b.type = tipo; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (hasta) b.frequency.exponentialRampToValueAtTime(hasta, t + dur); this.curva(g, t, vol, dur, ataque); s.connect(b).connect(g); this.salir(g, s); s.start(t, Math.random() * (de.duration - (dur + 0.05) * vel), (dur + 0.05) * vel) }
  tono(f, dur, vol, { tipo = 'sine', hasta, en = 0, ataque = 0.002 } = {}) { const c = this.c; if (!c) return; const t = c.currentTime + en, o = c.createOscillator(), g = c.createGain(); o.type = tipo; o.frequency.setValueAtTime(f, t); if (hasta) o.frequency.exponentialRampToValueAtTime(hasta, t + dur); this.curva(g, t, vol, dur, ataque); o.connect(g); this.salir(g, o); o.start(t); o.stop(t + dur + 0.02) }
  /** Tierra y piedritas que caen después de un golpe */
  granos(dur, vol, { en = 0, f = 2600, vel = 1 } = {}) { if (this.c) this.ruido(f, dur, vol, { de: this.gravilla, en, vel: vel * az(0.85, 1.2), ataque: 0.02, q: 0.4 }) }
  metal(f, vol, dur = 0.4, en = 0) { for (const [k, a] of [[1, 1], [2.76, 0.6], [5.4, 0.35], [8.9, 0.18]]) if (f * k < 11000) this.tono(f * k * az(0.99, 1.01), dur / Math.sqrt(k), vol * a, { en }) }
  /** Golpe seco en una tabla */
  tabla(f, vol, en = 0) { vol *= 0.55; this.tono(f, 0.085, vol, { hasta: f * 0.72, en }); this.tono(f * 2.32, 0.045, vol * 0.45, { en }); this.ruido(f * 5, 0.03, vol * 0.55, { tipo: 'bandpass', q: 1.2, en }) }
  /** Crujido: madera o soga que se queja */
  cruje(f, dur, vol, en = 0) {
    const c = this.c; if (!c) return; const t = c.currentTime + en, o = c.createOscillator(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(az(28, 40), t); o.frequency.linearRampToValueAtTime(az(48, 75), t + dur * 0.6); o.frequency.linearRampToValueAtTime(az(25, 40), t + dur); this.curva(g, t, vol, dur, dur * 0.35)
    for (const [k, a] of [[1, 1], [1.73, 0.6]]) { const b = c.createBiquadFilter(), n = c.createGain(); b.type = 'bandpass'; b.frequency.setValueAtTime(f * k, t); b.frequency.linearRampToValueAtTime(f * k * az(1.05, 1.25), t + dur); b.Q.value = 9; n.gain.value = a * 3; o.connect(b).connect(n).connect(g) } this.salir(g, o); o.start(t); o.stop(t + dur + 0.02)
  }

  // ---------- Herramientas ----------
  aire(k = 1) { this.ruido(420 * k, 0.22, 0.075, { tipo: 'bandpass', hasta: 1150 * k, ataque: 0.1, q: 1.1 }) }
  pala() { const k = az(0.88, 1.14); this.ruido(2300 * k, 0.07, 0.3, { tipo: 'bandpass', q: 0.7 }); this.ruido(1150 * k, 0.19, 0.5, { hasta: 210, ataque: 0.008 }); this.tono(98 * k, 0.14, 0.45, { hasta: 46 }); this.metal(1480 * k, 0.012, 0.12); this.granos(az(0.5, 0.8), 0.34, { en: 0.09 }) }
  tierra() { const k = az(0.88, 1.14); this.ruido(1000 * k, 0.11, 0.48, { hasta: 170 }); this.tono(132 * k, 0.12, 0.45, { hasta: 55 }); this.granos(az(0.35, 0.55), 0.24, { en: 0.06 }) }
  /** Palanca de un desvío */
  palanca() { this.metal(520, 0.09, 0.3); this.ruido(1400, 0.05, 0.3, { hasta: 400 }) }
  /** El pico saca un pedazo de piedra */
  pica() { const k = az(0.9, 1.1); this.metal(820 * k, 0.045, 0.2); this.ruido(2600 * k, 0.07, 0.42, { hasta: 520 }); this.tono(150 * k, 0.11, 0.42, { hasta: 58 }); this.granos(az(0.35, 0.55), 0.3, { en: 0.05, f: 3200, vel: 1.15 }); if (Math.random() < 0.6) this.piedra(az(0.25, 0.5), az(0.08, 0.2)) }
  carbon(avance) { const k = az(0.95, 1.05) - avance * 0.12; this.metal(640 * k, 0.085, 0.34); this.ruido(3800, 0.05, 0.42, { hasta: 1000 }); this.tono(168 * k, 0.1, 0.5, { hasta: 72 }); this.granos(0.25 + avance * 0.3, 0.16 + avance * 0.16, { en: 0.04, f: 4200, vel: 1.3 }); if (avance > 0.55) { this.ruido(760, 0.16, 0.24, { tipo: 'bandpass', q: 4, en: 0.03 }); this.ruido(480, 0.2, 0.16, { tipo: 'bandpass', q: 5, en: 0.09 }) } }
  quiebre() { this.ruido(4300, 0.12, 0.68, { hasta: 400 }); this.tono(118, 0.34, 0.75, { hasta: 34 }); this.ruido(240, 0.8, 0.5, { hasta: 60, de: this.grave }); for (let i = 0; i < 7; i++) this.piedra(az(0.3, 0.8), 0.07 + Math.random() ** 1.5 * 0.65); this.granos(1.1, 0.45, { en: 0.05, f: 3600 }) }
  roca() { this.metal(az(1080, 1200), 0.09, 0.38); this.ruido(5200, 0.035, 0.3); this.tono(210, 0.06, 0.25, { hasta: 120 }) }
  madera() { this.tabla(az(170, 215), 0.5) }
  pison() { const k = az(0.93, 1.07); this.tono(82 * k, 0.22, 0.85, { hasta: 36 }); this.ruido(440 * k, 0.13, 0.5, { hasta: 100 }); this.granos(0.3, 0.12, { en: 0.05, f: 1500 }) }
  /** La herramienta roza y no saca nada */
  rasca() { this.ruido(1300, 0.13, 0.13, { tipo: 'bandpass', hasta: 620, ataque: 0.03 }); this.granos(0.16, 0.14) }
  empunar(tipo) { this.ruido(700, 0.09, 0.09, { tipo: 'bandpass', ataque: 0.03 }); tipo === 'pala' || tipo === 'pico' ? this.metal(tipo === 'pico' ? 900 : 1250, 0.014, 0.14, 0.06) : this.tabla(170, 0.1, 0.06) }

  // ---------- Pasos ----------
  /** suelo: 'madera', 'tierra' o 'piedra'. Cada pie suena apenas distinto. */
  paso(f, suelo) {
    this.pie = !this.pie; const k = (this.pie ? 1 : 0.9) * az(0.94, 1.06)
    if (suelo === 'madera') { this.tono(104 * k, 0.09, 0.2 * f, { hasta: 62 }); this.ruido(330 * k, 0.07, 0.2 * f, { tipo: 'bandpass', q: 2.2 }); this.ruido(900, 0.03, 0.05 * f, { en: 0.055 }); if (Math.random() < 0.07) this.cruje(az(330, 460), 0.28, 0.035, 0.04) }
    else if (suelo === 'piedra') { this.ruido(1500 * k, 0.045, 0.13 * f, { hasta: 420 }); this.tono(120 * k, 0.05, 0.09 * f, { hasta: 70 }); this.granos(0.16, 0.15 * f, { en: 0.03, f: 4200, vel: 1.25 }) }
    else { this.ruido(420 * k, 0.1, 0.24 * f, { hasta: 130, ataque: 0.006 }); this.tono(76 * k, 0.07, 0.12 * f, { hasta: 48 }); this.granos(0.15, 0.13 * f, { en: 0.03, f: 1900 }) }
  }
  salto() { this.ruido(520, 0.13, 0.07, { tipo: 'bandpass', hasta: 850, ataque: 0.05 }) }
  aterriza(k, suelo) { this.tono(72, 0.15, 0.5 * k, { hasta: 38 }); this.paso(1.3 * k, suelo); this.ruido(300, 0.14, 0.25 * k, { hasta: 90 }) }

  // ---------- Minerales, soga y antorcha ----------
  piedra(f = 1, en = 0) { const k = az(0.85, 1.2); this.ruido(1750 * k, 0.045, 0.2 * f, { tipo: 'bandpass', q: 2.4, en }); this.tono(255 * k, 0.05, 0.16 * f, { hasta: 140, en }); this.tono(640 * k, 0.025, 0.06 * f, { en }) }
  /** Un mineral suelto que golpea contra algo. f: 0 a 1 */
  caida(p, f, madera) { if (this.cada('caida', 0.04)) this.aca(p, () => { this.piedra(0.35 + f * 0.7); if (madera) this.tabla(az(130, 170), 0.2 * f); else this.ruido(300, 0.06, 0.2 * f, { hasta: 110 }) }, 11) }
  agarrar() { this.ruido(900, 0.07, 0.1, { tipo: 'bandpass', ataque: 0.015 }); this.piedra(0.5, 0.02) }
  /** La mochila no da más */
  llena() { this.tabla(118, 0.24); this.tabla(98, 0.2, 0.11) }
  /** Primera vez que aparece un mineral */
  hallazgo() { [659, 988, 1319].forEach((f, i) => { this.tono(f, 0.9, 0.075, { en: 0.12 + i * 0.1, ataque: 0.01 }); this.tono(f * 2.01, 0.5, 0.02, { en: 0.12 + i * 0.1 }) }) }
  sogaToma() { this.ruido(800, 0.1, 0.13, { tipo: 'bandpass', hasta: 500, ataque: 0.02 }); this.cruje(520, 0.22, 0.07, 0.06) }
  sogaSuelta() { this.ruido(650, 0.16, 0.12, { tipo: 'bandpass', hasta: 280, ataque: 0.02 }); this.tono(95, 0.07, 0.13, { hasta: 60, en: 0.13 }) }
  sogaCorta() { this.ruido(2400, 0.05, 0.4, { tipo: 'bandpass' }); this.ruido(1500, 0.26, 0.2, { tipo: 'bandpass', hasta: 400, en: 0.03 }); this.tono(150, 0.12, 0.3, { hasta: 60 }) }
  /** El carro choca contra algo. k: 0 a 1 */
  carroGolpe(p, k, metal) { if (this.cada('carro', 0.18)) this.aca(p, () => { this.tabla(az(78, 96), 0.55 * k); this.ruido(260, 0.12, 0.35 * k, { hasta: 90 }); if (metal) this.metal(430, 0.05 * k, 0.3) }) }
  antorcha() { this.ruido(420, 0.4, 0.24, { tipo: 'bandpass', hasta: 1000, ataque: 0.07 }); this.ruido(200, 0.3, 0.25, { ataque: 0.05, de: this.grave }) }
  clavar() { this.antorcha(); this.tabla(150, 0.3); this.ruido(700, 0.1, 0.3, { hasta: 170 }); this.granos(0.3, 0.2, { en: 0.05 }) }

  // ---------- Galpón e interfaz ----------
  moneda(i, k = 1) { if (!this.cada('moneda', 0.05)) return; const f = 1180 * 2 ** (Math.min(i, 14) / 14); this.metal(f, 0.05 * k, 0.32); this.metal(f * 1.34, 0.045 * k, 0.4, 0.06); this.tabla(210, 0.09 * k) }
  /** Un mineral entra en un almacén, una cinta o el mostrador */
  guarda(k = 1) { this.piedra(0.65 * k, 0.05); this.tabla(az(125, 150), 0.24 * k, 0.055) }
  /** El horno respira, la pulidora raspa y cada una avisa cuando termina */
  fragua() { this.ruido(210, 0.5, 0.16, { hasta: 120, ataque: 0.15, de: this.grave }); if (Math.random() < 0.5) this.ruido(az(1800, 4200), 0.02, 0.05, { tipo: 'bandpass', q: 1.6 }) }
  pule() { this.ruido(az(2300, 2900), 0.36, 0.05, { tipo: 'bandpass', q: 3.5, ataque: 0.08 }); this.tono(az(640, 700), 0.32, 0.012, { tipo: 'triangle', ataque: 0.08 }) }
  hecho(t) { if (t === 'horno') { this.metal(720, 0.05, 0.4); this.ruido(3200, 0.3, 0.06, { tipo: 'bandpass', ataque: 0.05 }) } else if (t === 'prensa') { this.tono(88, 0.18, 0.4, { hasta: 45 }); this.metal(460, 0.04, 0.25) } else [1568, 2093, 2637].forEach((f, i) => this.tono(f, 0.6, 0.03, { en: i * 0.07, ataque: 0.005 })) }
  /** Rueda de vagoneta en la junta del riel, golpe de taladro y foco que prende */
  via() { this.metal(az(300, 340), 0.035, 0.12); this.tabla(az(92, 104), 0.16); this.metal(az(300, 340), 0.025, 0.1, 0.09); this.tabla(az(92, 104), 0.11, 0.09) }
  taladra(veta) { this.ruido(az(330, 420), 0.42, 0.26, { hasta: 200, ataque: 0.04, de: this.grave }); this.tono(az(62, 68), 0.4, 0.2, { tipo: 'sawtooth', hasta: 56, ataque: 0.04 }); if (veta) this.ruido(az(2100, 2700), 0.3, 0.1, { tipo: 'bandpass', q: 2.5, ataque: 0.05 }); this.granos(0.3, 0.3, { f: veta ? 2600 : 1500 }) }
  prende() { this.metal(1500, 0.02, 0.06); this.tono(120, 0.5, 0.03, { tipo: 'sawtooth', ataque: 0.02 }); this.tono(1200, 0.25, 0.02, { en: 0.05, ataque: 0.05 }) }
  /** Sin aire de tanto correr */
  jadeo() { this.ruido(900, 0.34, 0.06, { tipo: 'bandpass', q: 1.4, hasta: 1300, ataque: 0.16 }); this.ruido(620, 0.42, 0.05, { tipo: 'bandpass', q: 1.2, hasta: 380, ataque: 0.12, en: 0.42 }) }
  martillo() { this.tabla(az(215, 245), 0.42); this.metal(1900, 0.02, 0.09); this.tabla(az(235, 265), 0.32, 0.13); this.metal(2100, 0.016, 0.09, 0.13) }
  desarma() { this.cruje(400, 0.16, 0.1); this.tabla(170, 0.35, 0.12); this.tabla(130, 0.25, 0.21) }
  compra() { [523, 659, 784].forEach((f, i) => { this.tono(f, 0.5, 0.085, { tipo: 'triangle', en: i * 0.075, ataque: 0.006 }) }); this.metal(1250, 0.03, 0.4, 0.2); this.tabla(160, 0.2) }
  /** Algo se frenó: dos notas que bajan, bajito */
  frena() { if (!this.cada('frena', 1.5)) return; this.tono(392, 0.3, 0.06, { tipo: 'triangle', ataque: 0.01 }); this.tono(294, 0.5, 0.06, { tipo: 'triangle', en: 0.17, ataque: 0.01 }) }
  no() { this.tabla(135, 0.24); this.tabla(108, 0.24, 0.1) }
  boton() { this.iniciar(); this.tabla(330, 0.12) }
  panel(abre) { this.ruido(abre ? 500 : 900, 0.13, 0.08, { tipo: 'bandpass', hasta: abre ? 1000 : 450, ataque: 0.04 }); this.tabla(abre ? 190 : 150, 0.15, abre ? 0 : 0.05) }

  // ---------- Lo continuo ----------
  /** oido: posición y vector derecha. carro: { v, p, nivel, madera, kg, tension, liviano } o null. fuego: { k, p }. cinta: { k, p, fase } o null. hondo: 0 (galpón) a 1 (6 m) */
  cuadro(dt, { oido, carro, fuego, cinta, hondo, mina = hondo, elev }) {
    this.oido = oido; if (!this.c) return; if (Math.abs(mina - this.hondo) > 0.01 || (mina !== this.hondo && mina % 1 === 0)) this.tema(mina); this.reloj += dt; const t = this.c.currentTime, L = this.L, pon = (a, v, s = 0.08) => Number.isFinite(v) && a.setTargetAtTime(v, t, s), lejos = (p, a) => { const d = Math.hypot(p.x - oido.x, p.y - oido.y, p.z - oido.z); return lim(1 - d / a) }
    this.arrastre(carro, pon, carro ? lejos(carro.p, 14) : 0); this.elevador(elev, pon, lejos(elev.p, 16))
    pon(L.fuego.g.gain, this.brasa ? fuego.k ** 1.6 * FUEGO : fuego.k * 0.075); pon(L.fuego.p.pan, this.lado(fuego.p) * 0.8); if (!this.brasa && Math.random() < dt * 6 * fuego.k) { const v = Math.random() ** 2 * 0.13 * fuego.k; this.aca(fuego.p, () => { this.ruido(az(1800, 5200), az(0.006, 0.02), v, { tipo: 'bandpass', q: 1.6 }); if (v > 0.07) this.tono(az(240, 420), 0.02, v * 0.6) }) }
    pon(L.cinta.g.gain, cinta ? cinta.k * 0.025 : 0, 0.15); if (cinta) { pon(L.cinta.p.pan, this.lado(cinta.p)); const n = Math.floor(cinta.fase * 4); if (n !== this.nCinta) { this.nCinta = n; this.aca(cinta.p, () => this.tabla(n % 2 ? 236 : 208, 0.006 * cinta.k)) } }
    // Ambiente: viento contra las tablas arriba; abajo, un fondo grave, aire que se cuela, gotas y derrumbes lejanos
    const u = this.reloj, onda = 0.6 + 0.25 * Math.sin(u * 0.31) + 0.25 * Math.sin(u * 0.83 + 1.7), a = 1 - hondo
    pon(L.viento.g.gain, a * 0.075 * onda, 0.4); pon(L.viento.b.frequency, 260 + 170 * onda, 0.5); pon(L.mina.g.gain, 0.012 + hondo * 0.055 * (0.8 + 0.2 * Math.sin(u * 0.17)), 0.4); pon(L.tiraje.g.gain, hondo * 0.012 * (0.5 + onda), 0.6); pon(L.tiraje.b.frequency, 420 + 120 * Math.sin(u * 0.23), 0.6); pon(this.eco.gain, 0.05 + hondo * 0.38, 0.2)
    const rincon = (d) => { const g = Math.random() * 6.283; return { x: oido.x + Math.cos(g) * d, y: oido.y, z: oido.z + Math.sin(g) * d } }, v = this.ambiente; if (v < 0.02) return
    if (a > 0.6 && Math.random() < dt * 0.05) this.aca(rincon(3), () => this.cruje(az(240, 420), az(0.4, 0.9), 0.07 * v))
    if (hondo > 0.3 && Math.random() < dt * 0.13) { const f = az(850, 1700), p = rincon(az(2, 7)); this.aca(p, () => { this.tono(f, 0.07, 0.11 * v, { hasta: f * 1.8 }); if (Math.random() < 0.4) this.tono(f * 1.1, 0.06, 0.06 * v, { hasta: f * 1.9, en: az(0.12, 0.3) }) }) }
    if (hondo > 0.5 && Math.random() < dt * 0.022) this.aca(rincon(8), () => { this.ruido(150, 2.2, 0.8 * v, { hasta: 55, ataque: 0.6, de: this.grave }); this.granos(1.6, 0.35 * v, { en: 0.4, f: 1100 }) }, 20)
  }
  /** El carro raspa contra el piso: más fuerte y apenas más agudo cuanto más rápido va */
  arrastre(c, pon, cerca) { const L = this.L.arrastre, v = c ? c.v * (c.tirando ? 1 : 0.6) : 0; pon(L.g.gain, Math.min(0.11, v * 0.055) * cerca, 0.05); if (!c) return; pon(L.b.frequency, (c.nivel ? 160 : 330) + v * 60, 0.05); pon(L.p.pan, this.lado(c.p)) }
  /** El elevador: el torno zumba, el trinquete golpea y la soga se queja. e: { v, p, m: metros, motor } */
  elevador(e, pon, cerca) {
    const L = this.L.torno; pon(L.g.gain, e.v > 0.02 ? Math.min(0.2, 0.09 + e.v * 0.03) * cerca : 0, 0.12); pon(L.p.pan, this.lado(e.p)); pon(L.b.frequency, 150 + e.motor * 45, 0.2); const n = Math.floor(e.m / 0.34); if (n === this.nTorno) return; this.nTorno = n; if (e.v < 0.02) return
    this.aca(e.p, () => { e.motor ? this.metal(az(300, 330), 0.018, 0.08) : this.tabla(n % 2 ? 176 : 158, 0.13); if (Math.random() < 0.12) this.cruje(az(300, 420), 0.3, 0.04) })
  }
  campana(p) { this.aca(p, () => { this.metal(1480, 0.07, 0.9); this.metal(1480, 0.04, 0.7, 0.16) }, 20) }
  /** La plataforma arranca o se apoya */
  tope(p, k = 1) { this.aca(p, () => { this.tabla(92, 0.5 * k); this.ruido(260, 0.16, 0.3 * k, { hasta: 80 }); this.metal(410, 0.025 * k, 0.25, 0.03) }) }
}
