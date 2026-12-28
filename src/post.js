// Imagen final: resplandor de la llama, viñeta, grano y color.
import * as T from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js'
import { FULGOR } from './material.js'
export function crearPost(r, escena, camara) {
  const rt = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4 }), c = new EffectComposer(r, rt); c.addPass(new RenderPass(escena, camara))
  const b = new UnrealBloomPass(new T.Vector2(4, 4), 0.42, 0.6, 1.1), tam = b.setSize.bind(b); b.setSize = (w, h) => tam(w / 2, h / 2); c.addPass(b)
  // En la mina, qué brilla se decide por el color más fuerte y no por lo claro: si no, un cristal azul o rojo nunca llega
  const pasa = b.materialHighPassFilter; pasa.uniforms.mina = { value: 0 }; pasa.fragmentShader = pasa.fragmentShader.replace('varying vec2 vUv;', 'varying vec2 vUv; uniform float mina;').replace('float v = luminance( texel.xyz );', 'texel.xyz=min(texel.xyz,vec3(mix(60.,3.,mina))); float v=mix(luminance(texel.xyz),max(texel.r,max(texel.g,texel.b)),mina);'); if (!pasa.fragmentShader.includes('mix(luminance')) throw new Error('three cambió el resplandor: revisar post.js')
  const f = new ShaderPass({ uniforms: { tDiffuse: { value: null }, t: { value: 0 }, exp: { value: 1.25 }, con: { value: 1 }, sat: { value: 1 }, gra: { value: 1 }, vin: { value: 1 } }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: `varying vec2 u; uniform sampler2D tDiffuse; uniform float t, exp, con, sat, gra, vin;
    vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
    float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
    void main(){ vec3 c=texture2D(tDiffuse,u).rgb*exp; c=aces(c); float l=dot(c,vec3(.3,.59,.11));
      c=mix(c,c*vec3(.86,.98,1.22),(1.-smoothstep(0.,.28,l))*.55); c=mix(vec3(l),c,1.02*sat);
      vec2 q=u-.5; c*=1.-smoothstep(.28,.95,length(q)*1.15)*.72*vin;
      c=pow(max(c,0.),vec3(1./2.2)); c=max((c-.22)*con+.22,0.); c+=(h(u*vec2(1920.,1080.)+t)-.5)*.022*gra; gl_FragColor=vec4(c,1.); }` })
  c.addPass(f)
  const m2 = T.MathUtils.lerp
  return { c, final: f, brillo: b, /** fuego: fuerza del resplandor de siempre. mina: la del bloom de abajo. hondo: 0 en la superficie, 1 en la mina. */
    resplandor(fuego, mina, hondo) { const k = mina > 0 ? hondo : 0; b.enabled = fuego > 0 || k > 0.01; b.strength = m2(fuego, 0.4 * mina, k); b.radius = m2(0.6, 0.68, k); b.threshold = m2(1.1, 0.85, k); pasa.uniforms.smoothWidth.value = m2(0.01, 0.5, k); pasa.uniforms.mina.value = k; FULGOR.value = 1.5 * Math.min(1.6, mina) * k }, /** Suavizado de bordes: 0, 2 o 4 muestras */ muestras(n) { for (const q of [c.renderTarget1, c.renderTarget2]) if (q.samples !== n) { q.samples = n; q.dispose() } } }
}
