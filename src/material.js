// Un solo material pintado para todo: color por cara, grano hecho a mano y grietas donde se golpea.
import * as T from 'three'
/* La cantidad de luces de la escena no cambia nunca: está escrita en cada programa, y al cambiar three los compila todos de nuevo (2 s congelado). Se prenden y apagan con la intensidad.
   Para que las apagadas y las lejanas no cuesten, acá se saltean antes de calcularlas. Con tantas luces compilar tarda más: por eso `preparar` (luces.js) lo manda a hacer apenas arranca, a la par de lo demás. */
const TRAE = 'getPointLightInfo( pointLight, geometryPosition, directLight );', DA = 'RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );'
T.ShaderChunk.lights_fragment_begin = [[/i < NUM_POINT_LIGHTS; i \+\+/, 'i < NUM_POINT_LIGHT_SHADOWS; i ++'], ['getSpotLightInfo( spotLight, geometryPosition, directLight );', 'if ( spotLight.color != vec3( 0. ) ) {\ngetSpotLightInfo( spotLight, geometryPosition, directLight );'], [/(getSpotLightInfo[\s\S]*?)(RE_Direct\([^;]*;)/, '$1if ( directLight.visible ) $2 }'], [/(#pragma unroll_loop_end)(\s+#endif\s+#if \( NUM_SPOT_LIGHTS)/, `$1
	for ( int i = NUM_POINT_LIGHT_SHADOWS; i < NUM_POINT_LIGHTS; i ++ ) {
		pointLight = pointLights[ i ]; vec3 lejos = pointLight.position - geometryPosition;
		if ( pointLight.color == vec3( 0. ) || dot( lejos, lejos ) >= pointLight.distance * pointLight.distance ) continue;
		${TRAE} ${DA}
	}
$2`]].reduce((t, [a, b]) => { if (typeof a === 'string' ? !t.includes(a) : !a.test(t)) throw new Error('three cambió el código de las luces: revisar material.js'); return t.replace(a, b) }, T.ShaderChunk.lights_fragment_begin)
export const GRIETAS = { value: Array.from({ length: 6 }, () => new T.Vector4()) }
const RUIDO = `
varying vec3 vInfo; varying vec3 vLoc;
float hh(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float rr(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f);
  return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z); }`
const GRIETA = `
uniform vec4 grietas[6];
float borde(vec3 x){ vec3 n=floor(x), f=fract(x); float a=8., b=8.;
  for(int k=-1;k<=1;k++) for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec3 g=vec3(i,j,k), o=vec3(hh(n+g),hh(n+g+7.3),hh(n+g+13.7)); float d=length(g+o-f); if(d<a){b=a;a=d;} else if(d<b) b=d; }
  return b-a; }`
/** terreno: con grietas. mano: suaviza el brillo de lo que está pegado a la antorcha. */
export function crearMaterial({ terreno = false, mano = false, luz = false } = {}) {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1 })
  m.onBeforeCompile = (s) => {
    s.uniforms.grietas = GRIETAS
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 info; varying vec3 vInfo; varying vec3 vLoc;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvInfo=info; vLoc=position;')
    // Lo que va en la mano se dibuja siempre delante de las paredes
    if (mano) s.vertexShader = s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\ngl_Position.z=(gl_Position.z/gl_Position.w*.04-.96)*gl_Position.w;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>' + RUIDO + (terreno ? GRIETA : ''))
      .replace('#include <color_fragment>', `#include <color_fragment>
        float gr=rr(vLoc*${terreno ? '9.' : '26.'})*.55+rr(vLoc*${terreno ? '31.' : 'vec3(90.,23.,90.)'})*.45;
        float pl=step(.03,vInfo.y)*step(vInfo.y,.07); diffuseColor.rgb*=mix(mix(.68,1.32,gr),mix(.94,1.06,gr),pl); // la piel, casi sin grano
        ${terreno ? `for(int i=0;i<6;i++){ vec4 g=grietas[i]; if(g.w>0.){ float d=distance(vLoc,g.xyz); float R=.16+.3*g.w; if(d<R){ float e=borde(vLoc*8.5); float c=smoothstep(.05+.1*g.w,.0,e)*smoothstep(R,R*.45,d); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.31,.28),c*(.35+.6*g.w)); } } }` : ''}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(vInfo.x*mix(.85,1.12,gr),.05,1.);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vInfo.y*(1.-pl);')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*vInfo.z;')
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nif(vInfo.y>.11&&vInfo.y<.13) reflectedLight.directSpecular*=.3; // carbón: brillo contenido, que siga negro')
      .replace('#include <opaque_fragment>', ('float mx=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b)); ' + (mano ? 'outgoingLight=(outgoingLight+diffuseColor.rgb*.035)/(1.+mx*1.6);\n' : 'outgoingLight/=1.+mx*.75;\n')) + '#include <opaque_fragment>')
  }
  m.customProgramCacheKey = () => `dwg${+terreno}${+mano}`
  return m
}
