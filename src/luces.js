// Todas las escenas tienen siempre la misma cantidad de luces: está escrita en cada programa de la placa, y si cambia, three los compila todos de nuevo (hasta 3 s congelado). Una luz se apaga con `intensity`, nunca con `visible` ni sacándola: apagada no cuesta (ver material.js).
import * as T from 'three'
import { crearMaterial } from './material.js'
import { MAT, MAT_MANO, MAT_PIEL, MAT_PROPIO, MAT_PIEL_PROPIO } from './modelos.js'
/** De punto: antorcha, ojos, lámpara y oficina, 4 antorchas de pared, 6 focos y 3 compañeros. Más un foco, el del casco. */
const PUNTOS = 17
/** Agrega luces apagadas hasta llegar a las de siempre */
export function completar(escena) {
  let p = 0, s = 0; escena.traverse((o) => { p += +!!o.isPointLight; s += +!!o.isSpotLight }); if (p > PUNTOS || s > 1) console.warn(`Hay ${p} luces y se esperaban ${PUNTOS}: actualizar PUNTOS en luces.js`)
  for (; p < PUNTOS; p++) escena.add(new T.PointLight('#fff', 0, 1)); if (!s) escena.add(new T.SpotLight('#fff', 0, 1))
}
export const TERRENO = crearMaterial({ terreno: true })
/** Manda a compilar los programas más pesados apenas arranca: la placa los hace a la par mientras se bajan los modelos y se arma la mina */
export function preparar(r) {
  const e = new T.Scene(), g = new T.BufferGeometry(), cam = new T.PerspectiveCamera(), luz = new T.PointLight(), pinta = new T.InstancedMesh(g, MAT, 1), huesos = new T.SkinnedMesh(g, MAT), propio = new T.SkinnedMesh(g, MAT_PROPIO), dedos = new T.SkinnedMesh(g, MAT_PIEL), suyos = new T.SkinnedMesh(g, MAT_PIEL_PROPIO); for (const k of ['position', 'normal', 'color', 'info']) g.setAttribute(k, new T.Float32BufferAttribute(new Float32Array(9), 3)); g.setAttribute('skinIndex', new T.Uint16BufferAttribute(new Uint16Array(12), 4)); g.setAttribute('skinWeight', new T.Float32BufferAttribute(new Float32Array(12), 4)); luz.castShadow = true; const vidrio = new T.InstancedMesh(g, new T.MeshBasicMaterial({ fog: false }), 1); for (const m of [pinta, vidrio]) m.setColorAt(0, new T.Color()); const oculto = new T.MeshBasicMaterial({ colorWrite: false }), cuerpo = new T.SkinnedMesh(g, oculto); for (const m of [huesos, propio, cuerpo, dedos, suyos]) m.bind(new T.Skeleton([new T.Bone()]), new T.Matrix4()); e.fog = new T.FogExp2('#000', 0.05)
  const solo = (m) => new T.Mesh(g, m); for (const m of [solo(MAT), solo(MAT_MANO), solo(MAT_PIEL), dedos, suyos, solo(TERRENO), solo(new T.MeshStandardMaterial()), solo(new T.MeshStandardMaterial({ flatShading: true })), new T.InstancedMesh(g, MAT, 1), pinta, huesos, propio, cuerpo, solo(oculto), solo(new T.MeshBasicMaterial({ fog: false })), vidrio, new T.Sprite(new T.SpriteMaterial({ map: new T.DataTexture(new Uint8Array(4), 1, 1), fog: false })) /* el cartel con el nombre, en las salas */]) { m.receiveShadow = m.castShadow = true; m.frustumCulled = false; e.add(m) } e.add(new T.HemisphereLight(), luz); completar(e); r.compile(e, cam)
  // Lo dibuja en un punto: así quedan hechos también los programas de las sombras. Dos veces, porque la primera three todavía no contó las luces.
  return () => { const t = new T.WebGLRenderTarget(1, 1, { samples: 4, type: T.HalfFloatType }); r.setRenderTarget(t); r.render(e, cam); r.render(e, cam); r.setRenderTarget(null); t.dispose(); luz.dispose() }
}
