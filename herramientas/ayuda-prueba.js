// Ayudas para probar el juego sin manos, desde la consola en desarrollo: import('/herramientas/ayuda-prueba.js')
const j = window.juego; if (!j.jug) await j.abrir(1); j.sinCaptura = true; j.jugar(); j.son.volumen(0); j.manual = true
const w = window
w.pas = (s) => { for (let i = 0; i < s * 60; i++) j.avanzar(1 / 60) }
w.ver = () => j.dibujar()
w.mirar = (x, y, z) => { const p = j.cam.position, a = x - p.x, b = y - p.y, c = z - p.z; j.jug.giro = Math.atan2(-a, -c); j.jug.cabeceo = Math.atan2(b, Math.hypot(a, c)); j.avanzar(1 / 60) }
w.ir = (x, z, max = 8) => { let t = 0; while (t < max) { const p = j.jug.pose.p; if (Math.hypot(p.x - x, p.z - z) < 0.12) break; j.jug.giro = Math.atan2(-(x - p.x), -(z - p.z)); j.tecla.add('KeyW'); j.avanzar(1 / 60); t += 1 / 60 } j.tecla.clear(); w.pas(0.2); const p = j.jug.pies; return [p.x, p.y, p.z, t].map((v) => +v.toFixed(2)) }
w.pega = (n, s) => { for (let i = 0; i < n; i++) { while (!j.manos.golpear(() => j.pegar(s))) j.avanzar(1 / 60); while (j.manos.ocupada) j.avanzar(1 / 60) } }
w.C = () => { const p = j.carro.pose.p, q = j.carro.pose.q; return [p.x, p.y, p.z, q.x, q.y, q.z].map((v) => +v.toFixed(2)) }
w.viaje = (L) => L.map(([x, z, m]) => [w.ir(x, z, m).join(), w.C().join(), +j.carro.kg.toFixed(1), j.carro.tirando])
w.antorcha = () => { w.pas(0.3); w.ir(-0.5, -0.6); w.mirar(-0.55, 1.7, -2.6); j.pulsar('KeyF') }
