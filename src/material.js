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
/* Qué es cada cosa, por lo que trae `info` (rugosidad, metal, emisión): tela .94 y .96, cuero .62, pelo .70, piel con metal .05, madera con emisión negativa, metal y pintura de .25 para arriba.
   Cada una tiene su trama con las mismas dos muestras de ruido de siempre (cambia dónde se toman) y con eso mismo se arma el relieve: no lleva texturas ni agrega muestras. */
const TRAMA = `
varying vec3 vNob; float relieve;
float es(float a, float b){ return step(abs(a-b),.006); }
/** Tejido cruzado, sobre el plano que más mira la cara */
float tejido(vec3 p, vec3 n){ n=abs(n); vec2 q=n.x>n.y&&n.x>n.z?p.zy:n.y>n.z?p.xz:p.xy; q*=2850.; float f=1.-smoothstep(.5,1.5,length(fwidth(q))); return (sin(q.x+q.y*.5)*.65+sin(q.y*1.7)*.35)*f; }`
const TRAMA_COLOR = `
        float nom=step(vInfo.y,.02)*step(-.5,vInfo.z)*step(vInfo.z,.02), tela=nom*max(es(vInfo.x,.94),es(vInfo.x,.96)), cuero=nom*es(vInfo.x,.62), pelo=nom*es(vInfo.x,.7), pl=step(.03,vInfo.y)*step(vInfo.y,.07);
        float mad=step(vInfo.z,-.5), hie=step(.25,vInfo.y); vec3 ej=vInfo.z<-2.5?vec3(0,0,1):vInfo.z<-1.5?vec3(0,1,0):vec3(1,0,0);
        vec3 q1=vLoc*mix(vec3(26.),mix(vec3(34.),vec3(2.6),ej),mad), q2=vLoc*mix(vec3(90.,23.,90.),mix(vec3(120.),vec3(7.),ej),mad); q2=mix(q2,mat3(.36,.48,-.8,-.8,.6,0.,.48,.64,.6)*vLoc*700.,pl); if(cuero>.5) q2=mat3(.36,.48,-.8,-.8,.6,0.,.48,.64,.6)*vLoc*430.; // girado: si no, el ruido muestra su cuadrícula
        if(pelo>.5){ q1=vNob*2.5+vLoc*vec3(70.,8.,70.); q2=vNob*9.+vLoc*vec3(290.,17.,290.); } // las hebras corren a lo largo del mechón: ahí la normal no cambia, a lo ancho sí
        float r1=rr(q1), r2=mix(.5,rr(q2),1.-smoothstep(mix(.45,.16,pl),mix(1.3,.5,pl),length(fwidth(q2))));`
/** Cuánta luz propia de más dan los cristales de la pared: es lo que después toma el resplandor */
export const FULGOR = { value: 0 }
/* Capa de ruido de más, para las manos en primera persona: desteñido, tierra y sudor en la tela, hilos gruesos, cuero cuarteado, poros y manchas en la piel, rayones en el metal. Lo fino se apaga de lejos, así no titila. */
const RICO = `
float fb(vec3 p){ return rr(p)*.52+rr(p*2.13+7.1)*.29+rr(p*4.37+3.7)*.19; }
float celda(vec3 x){ vec3 n=floor(x), f=fract(x); float a=8., b=8.; for(int k=-1;k<=1;k++) for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec3 g=vec3(i,j,k), o=vec3(hh(n+g),hh(n+g+7.3),hh(n+g+13.7)); float d=length(g+o-f); if(d<a){b=a;a=d;} else if(d<b) b=d; } return b-a; }`
const RICO_COLOR = `
        float fino=1.-smoothstep(.00022,.0006,length(fwidth(vLoc))) /* un poro mide un milímetro: de más lejos salpica en vez de verse */, cerca=1.-smoothstep(.0012,.005,length(fwidth(vLoc))), medio=1.-smoothstep(.005,.02,length(fwidth(vLoc))), masRel=0., masRug=0.;
        float m1=fb(vLoc*6.5+3.), m2=fb(vLoc*21.+11.);
        if(tela>.5){ float gasta=smoothstep(.5,.72,m1), sucio=smoothstep(.5,.74,fb(vLoc*9.+31.))*.6+smoothstep(.62,.05,vLoc.y+m2*.3-.1)*.55*step(vNob.z,.9999), hilo=rr(vec3(vLoc.x*95.,vLoc.y*620.,vLoc.z*95.))*.5+rr(vec3(vLoc.x*620.,vLoc.y*95.,vLoc.z*620.))*.5;
          vec3 c=diffuseColor.rgb; float l=dot(c,vec3(.3,.59,.11)); c=mix(c,mix(vec3(l),c,.72)*1.42,gasta*.6); c=mix(c,vec3(.085,.062,.043),clamp(sucio,0.,.72)); c*=mix(1.,.62+hilo*.78,cerca*.85+medio*.1); c*=.86+m2*.3; diffuseColor.rgb=c;
          masRel+=(hilo*.00042)*cerca+(m2*.0045+m1*.004)*medio; }
        if(cuero>.5){ float q=cerca>.01?celda(vLoc*vec3(520.,430.,520.)+m2*2.):1., raja=smoothstep(.12,.0,q)*cerca*smoothstep(.3,.62,m1+m2*.2), roce=smoothstep(.55,.78,m2); diffuseColor.rgb=mix(diffuseColor.rgb*(.8+m1*.45),diffuseColor.rgb*1.9+.012,roce*.42); diffuseColor.rgb*=1.-raja*.26; masRel+=smoothstep(0.,.3,q)*.0001*fino-r2*.0002+m2*.0022*medio; masRug-=roce*.16; }
        if(pl>.5){ float poro=fino>.01?celda(vLoc*900.):1.; diffuseColor.rgb*=mix(vec3(1.),vec3(1.1,.9,.86),smoothstep(.45,.75,m1)*.35); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.55,.5,.47),smoothstep(.58,.82,fb(vLoc*17.+5.))*.28); diffuseColor.rgb*=1.-smoothstep(.16,.0,poro)*.14*fino; masRel+=(smoothstep(0.,.3,poro)*.00004*fino+m2*.00018*medio); masRug-=smoothstep(.5,.8,m2)*.2; }
        if(pelo>.5){ float h=rr(vNob*21.+vLoc*vec3(620.,26.,620.)); diffuseColor.rgb*=mix(1.,.55+h*.95,cerca); diffuseColor.rgb*=.8+m2*.42; masRel+=h*.0005*cerca; }
        if(vInfo.y>.5){ float ray=rr(vLoc*vec3(900.,60.,60.))*rr(vLoc*vec3(50.,700.,60.)); diffuseColor.rgb*=.72+m2*.55; diffuseColor.rgb+=smoothstep(.42,.62,ray)*.16*cerca; masRug+=(m2-.5)*.4; masRel+=ray*.0002*cerca; }`
/** terreno: con grietas. mano: suaviza el brillo de lo que está pegado a la antorcha. */
export function crearMaterial({ terreno = false, mano = false, luz = false, rico = false } = {}) {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1 })
  m.onBeforeCompile = (s) => {
    s.uniforms.grietas = GRIETAS; s.uniforms.fulgor = FULGOR
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 info; varying vec3 vInfo; varying vec3 vLoc;' + (terreno ? '' : ' varying vec3 vNob;')).replace('#include <begin_vertex>', '#include <begin_vertex>\nvInfo=info; vLoc=position;' + (terreno ? '' : ' vNob=normal;'))
    // En la piel la luz no se corta de golpe: la sombra entra de a poco, como en la carne
    if (rico) s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', T.ShaderChunk.lights_physical_pars_fragment.replace('float dotNL = saturate( dot( geometryNormal, directLight.direction ) );', 'float dotNL = pow2( saturate( ( dot( geometryNormal, directLight.direction ) + .3 ) / 1.3 ) );').replace('reflectedLight.directSpecular += irradiance *', 'reflectedLight.directSpecular += saturate( dot( geometryNormal, directLight.direction ) ) * directLight.color *'))
    // Lo que va en la mano se dibuja siempre delante de las paredes
    if (mano) s.vertexShader = s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\ngl_Position.z=(gl_Position.z/gl_Position.w*.04-.96)*gl_Position.w;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>' + RUIDO + (terreno ? 'uniform float fulgor;' + GRIETA : TRAMA) + (rico ? RICO : ''))
      .replace('#include <color_fragment>', `#include <color_fragment>
        ${terreno ? 'float r1=rr(vLoc*9.), r2=rr(vLoc*31.), pl=step(.03,vInfo.y)*step(vInfo.y,.07);' : TRAMA_COLOR}
        float gr=r1*.55+r2*.45;
        diffuseColor.rgb*=mix(mix(.68,1.32,gr),mix(.94,1.06,gr),pl); // la piel, casi sin grano
        ${terreno ? '' : `float te=tela>.5?tejido(vLoc,vNob):0.;
        diffuseColor.rgb*=1.+tela*(te*.13+(r1-.5)*.2)+pelo*((r2-.5)*.75+(r1-.5)*.3)-cuero*(.16*smoothstep(.5,.2,r2)+.12*smoothstep(.6,.25,r1)); // hilos, hebras y poros del cuero
        diffuseColor.rgb*=mix(vec3(1.),vec3(1.05,.97,.94)-(r2-.5)*.07,pl);
        relieve=(tela*(te*.00022+r1*.0032)+cuero*(r2*.00034+r1*.0014)+pelo*(r2*.0008+r1*.0011)+pl*(r2*.00006+r1*.0002)+mad*(r2*.0016+r1*.0022)+hie*(r2*.0007+r1*.0011)+nom*step(.75,vInfo.x)*(1.-tela)*(r2*.0016+r1*.003))*(1.-smoothstep(.004,.018,length(fwidth(vLoc))));
        diffuseColor.rgb*=1.-mad*(.42*smoothstep(.56,.8,r2)*smoothstep(.25,.6,r1)+.2*smoothstep(.62,.85,r1));
        float ox=smoothstep(.35,.8,gr)*step(.5,vInfo.y)*smoothstep(.4,.52,vInfo.x)*smoothstep(1.5,3.2,vColor.r/(vColor.b+.002)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.12,.056,.028)*(.6+r2*.8),ox*.4); // solo donde el modelo ya viene oxidado
        ${rico ? RICO_COLOR + '\n        relieve+=masRel;' : ''}`}
        ${terreno ? `for(int i=0;i<6;i++){ vec4 g=grietas[i]; if(g.w>0.){ float d=distance(vLoc,g.xyz); float R=.16+.3*g.w; if(d<R){ float e=borde(vLoc*8.5); float c=smoothstep(.05+.1*g.w,.0,e)*smoothstep(R,R*.45,d); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.31,.28),c*(.35+.6*g.w)); } } }` : ''}`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor=clamp(vInfo.x*mix(.85,1.12,gr)${terreno ? '' : '+ox*.35'}${rico ? '+masRug' : ''},.05,1.);`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>' + (terreno ? '' : `
{ vec3 px=dFdx(-vViewPosition), py=dFdy(-vViewPosition), a=cross(py,normal), b=cross(normal,px); float d=dot(px,a); vec3 g=sign(d)*(dFdx(relieve)*a+dFdy(relieve)*b); float l=length(g), m=abs(d); g*=min(1.,m*${rico ? '.16' : '.6'}/(l+1e-12)); normal=normalize(m*normal-g); }`))
      .replace('#include <metalnessmap_fragment>', `float metalnessFactor=vInfo.y*(1.-pl)${terreno ? '' : '*(1.-ox*.8)'};`)
      .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance+=diffuseColor.rgb*max(vInfo.z,0.);`)
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nif(vInfo.y>.11&&vInfo.y<.13) reflectedLight.directSpecular*=.3; // carbón: brillo contenido, que siga negro' + (terreno ? '' : '\nreflectedLight.directDiffuse*=1.+tela*.55*pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.); // la pelusa de la tela'))
      .replace('#include <opaque_fragment>', ('float mx=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b)); ' + (mano ? 'outgoingLight=(outgoingLight+diffuseColor.rgb*.035)/(1.+mx*1.6);\n' : 'outgoingLight/=1.+mx*.75;\n' + (terreno ? 'outgoingLight+=diffuseColor.rgb*smoothstep(.052,.1,vInfo.z)*fulgor*(1.-.55*min(1.,min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b))));\n' : ''))) + '#include <opaque_fragment>')
  }
  m.customProgramCacheKey = () => `dwg${+terreno}${+mano}${+rico}`
  return m
}
