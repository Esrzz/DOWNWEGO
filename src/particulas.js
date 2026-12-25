// Terrones, astillas de carbón, chispas y polvo.
import * as T from 'three'
import { MAT } from './modelos.js'
import { pintar } from './modelos.js'
const N = 420, P = 160, MOTAS = 260
export class Particulas {
  constructor(escena, terreno) {
    this.t = terreno; this.k = 1; this.i = 0; this.j = 0; const g = new T.TetrahedronGeometry(1, 0), a = g.attributes.position; for (let i = 0; i < a.count; i++) a.setY(i, a.getY(i) * 0.7)
    this.m = new T.InstancedMesh(pintar(g, new T.Color('#fff'), [0.8, 0, 0]), MAT, N); this.m.frustumCulled = false; this.m.instanceMatrix.setUsage(T.DynamicDrawUsage); escena.add(this.m)
    this.a = Array.from({ length: N }, () => ({ v: 0, p: new T.Vector3(), u: new T.Vector3(), r: new T.Euler(), w: new T.Vector3(), s: 0 })); const c = new T.Color('#fff'); for (let i = 0; i < N; i++) { this.m.setColorAt(i, c); this.m.setMatrixAt(i, new T.Matrix4().makeScale(0, 0, 0)) }
    const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); const tex = new T.CanvasTexture(cv)
    const puntos = (n, extra) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('dato', new T.BufferAttribute(new Float32Array(n * 4), 4)); const q = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { tex: { value: tex }, luz: { value: new T.Vector3() }, alto: { value: 1000 } }, vertexShader: 'attribute vec4 dato; varying vec4 vD; varying float vL; uniform vec3 luz; uniform float alto; void main(){ vD=dato; float d=distance(position,luz); vL=1./(1.+d*d*.55); vec4 q=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*q; gl_PointSize=min(alto*.5,dato.w*alto/max(.45,-q.z)); }', fragmentShader: `varying vec4 vD; varying float vL; uniform sampler2D tex; void main(){ float a=texture2D(tex,gl_PointCoord).a; ${extra} }`, ...(n === P ? {} : { blending: T.AdditiveBlending }) })); q.frustumCulled = false; escena.add(q); return q }
    this.polvo = puntos(P, 'gl_FragColor=vec4(mix(vec3(.02),vec3(.2,.125,.075),clamp(vL*1.6,0.,1.))*(.3+vD.y),a*vD.x*.36);'); this.pp = Array.from({ length: P }, () => ({ v: 0, p: new T.Vector3(), u: new T.Vector3(), s: 0, k: 0 }))
    this.motas = puntos(MOTAS, 'gl_FragColor=vec4(vec3(1.,.62,.3)*a*vD.x*vL*1.5,1.);'); this.mm = Array.from({ length: MOTAS }, () => ({ p: new T.Vector3(999, 0, 0), f: Math.random() * 6.28, s: 0.0016 + Math.random() * 0.0025 }))
  }
  astilla(p, n, color, cant, fuerza, tam) {
    const c = new T.Color(); cant = Math.ceil(cant * this.k)
    for (let q = 0; q < cant; q++) { const i = this.i++ % N, a = this.a[i], r = () => Math.random() - 0.5; a.v = 1 + Math.random() * 1.2; a.p.set(p.x + n.x * 0.04 + r() * 0.12, p.y + n.y * 0.04 + r() * 0.12, p.z + n.z * 0.04 + r() * 0.12); a.u.set(n.x * fuerza + r() * fuerza * 1.5, n.y * fuerza + r() * fuerza * 1.5 + 0.9, n.z * fuerza + r() * fuerza * 1.5); a.r.set(r() * 6, r() * 6, 0); a.w.set(r() * 22, r() * 22, r() * 22); a.s = tam * (0.35 + Math.random() ** 2 * 1.3); this.m.setColorAt(i, c.set(color).multiplyScalar(0.75 + Math.random() * 0.5)) }
    this.m.instanceColor.needsUpdate = true
  }
  chispas(p, n, cant) { const c = new T.Color(14, 5.5, 1.4); for (let q = 0; q < cant; q++) { const i = this.i++ % N, a = this.a[i], r = () => Math.random() - 0.5; a.v = 0.25 + Math.random() * 0.3; a.p.set(p.x + n.x * 0.03, p.y + n.y * 0.03, p.z + n.z * 0.03); a.u.set(n.x * 2.6 + r() * 4, n.y * 2.6 + r() * 4 + 1, n.z * 2.6 + r() * 4); a.w.set(20, 20, 0); a.s = 0.006 + Math.random() * 0.006; this.m.setColorAt(i, c) } this.m.instanceColor.needsUpdate = true }
  /** Pocas, normales o muchas (opción de video) */
  cantidad(k) { this.k = k; this.motas.geometry.setDrawRange(0, Math.min(MOTAS, Math.round(MOTAS * k * 0.65))) }
  nube(p, n, cant, tam, tono = 1) { cant = Math.ceil(cant * this.k); for (let q = 0; q < cant; q++) { const a = this.pp[this.j++ % P], r = () => Math.random() - 0.5; a.v = a.v0 = 0.9 + Math.random() * 1.3; a.p.set(p.x + n.x * 0.1 + r() * 0.2, p.y + n.y * 0.1 + r() * 0.2, p.z + n.z * 0.1 + r() * 0.2); a.u.set(n.x * 0.7 + r() * 0.7, n.y * 0.7 + r() * 0.7 + 0.1, n.z * 0.7 + r() * 0.7); a.s = tam * (0.6 + Math.random() * 0.8); a.k = tono } }
  actualizar(dt, cam, luz, alto) {
    const M = new T.Matrix4(), Q = new T.Quaternion(), S = new T.Vector3(); let hay = false
    for (let i = 0; i < N; i++) { const a = this.a[i]; if (a.v <= 0 && !a.s) continue; hay = true; a.v -= dt
      if (!a.fijo) { a.u.y -= 9.8 * dt; a.p.addScaledVector(a.u, dt); a.r.x += a.w.x * dt; a.r.y += a.w.y * dt; if (this.t.valor(a.p.x, a.p.y, a.p.z) < 0.01) { const n = this.t.normal(a.p.x, a.p.y, a.p.z), d = a.u.x * n[0] + a.u.y * n[1] + a.u.z * n[2]; if (d < 0) { a.u.x -= n[0] * d * 1.3; a.u.y -= n[1] * d * 1.3; a.u.z -= n[2] * d * 1.3 } a.u.multiplyScalar(0.55); a.w.multiplyScalar(0.5); a.p.x += n[0] * 0.012; a.p.y += n[1] * 0.012; a.p.z += n[2] * 0.012 } }
      if (a.v <= 0) a.s = 0; this.m.setMatrixAt(i, M.compose(a.p, Q.setFromEuler(a.r), S.setScalar(a.s * Math.min(1, a.v * 3)))) }
    if (hay) this.m.instanceMatrix.needsUpdate = true
    const pinta = (o) => { o.material.uniforms.luz.value.copy(luz); o.material.uniforms.alto.value = alto; o.geometry.attributes.position.needsUpdate = true; o.geometry.attributes.dato.needsUpdate = true }
    let A = this.polvo.geometry.attributes; this.pp.forEach((a, i) => { if (a.v > 0) { a.v -= dt; a.u.multiplyScalar(Math.exp(-dt * 2.2)); a.p.addScaledVector(a.u, dt) } const k = Math.max(0, a.v / (a.v0 || 1)); A.position.setXYZ(i, a.p.x, a.p.y, a.p.z); A.dato.setXYZW(i, k * k * Math.min(1, (1 - k) * 8), a.k, 0, a.s * (1.6 - k)) }); pinta(this.polvo)
    A = this.motas.geometry.attributes; this.mm.forEach((a, i) => { a.f += dt; a.p.x += Math.sin(a.f * 0.7) * 0.03 * dt; a.p.y += Math.sin(a.f * 0.43) * 0.04 * dt; a.p.z += Math.cos(a.f * 0.6) * 0.03 * dt; if (a.p.distanceTo(cam) > 3.6) a.p.set(cam.x + (Math.random() - 0.5) * 5, cam.y + (Math.random() - 0.5) * 3.4, cam.z + (Math.random() - 0.5) * 5); A.position.setXYZ(i, a.p.x, a.p.y, a.p.z); A.dato.setXYZW(i, 0.35 + 0.3 * Math.sin(a.f * 1.3), 0, 0, a.s) }); pinta(this.motas)
  }
}
