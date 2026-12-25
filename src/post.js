// Imagen final: resplandor de la llama, viñeta, grano y color.
import * as T from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js'
export function crearPost(r, escena, camara) {
  const rt = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4 }), c = new EffectComposer(r, rt); c.addPass(new RenderPass(escena, camara))
  const b = new UnrealBloomPass(new T.Vector2(4, 4), 0.42, 0.6, 1.1), tam = b.setSize.bind(b); b.setSize = (w, h) => tam(w / 2, h / 2); c.addPass(b)
  const f = new ShaderPass({ uniforms: { tDiffuse: { value: null }, t: { value: 0 }, exp: { value: 1.25 }, con: { value: 1 }, sat: { value: 1 }, gra: { value: 1 }, vin: { value: 1 } }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: `varying vec2 u; uniform sampler2D tDiffuse; uniform float t, exp, con, sat, gra, vin;
    vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
    float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
    void main(){ vec3 c=texture2D(tDiffuse,u).rgb*exp; c=aces(c); float l=dot(c,vec3(.3,.59,.11));
      c=mix(c,c*vec3(.86,.98,1.22),(1.-smoothstep(0.,.28,l))*.55); c=mix(vec3(l),c,1.02*sat);
      vec2 q=u-.5; c*=1.-smoothstep(.28,.95,length(q)*1.15)*.72*vin;
      c=pow(max(c,0.),vec3(1./2.2)); c=max((c-.22)*con+.22,0.); c+=(h(u*vec2(1920.,1080.)+t)-.5)*.022*gra; gl_FragColor=vec4(c,1.); }` })
  c.addPass(f)
  return { c, final: f, brillo: b, /** Suavizado de bordes: 0, 2 o 4 muestras */ muestras(n) { for (const q of [c.renderTarget1, c.renderTarget2]) if (q.samples !== n) { q.samples = n; q.dispose() } } }
}
