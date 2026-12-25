// La pose de un jugador en unos 20 bytes: dónde está, a dónde mira y qué hace con las manos.
import { F, EN_MANO } from './protocolo.js'
/** La pose propia, para contarla */
export const poseDe = (J, enElev) => { const j = J.jug, p = j.pose.p, w = J.viaja; return { f: (j.agachado ? F.AGACHADO : 0) | (J.ant.enMano ? F.ANTORCHA : 0) | (enElev ? F.ELEVADOR : 0) | (w ? F.VAGON : 0) | (J.enMano ? F.LLEVA : 0) | (J.armando ? F.OCULTO : 0), w: w?.nid || 0, p: { x: p.x, y: enElev ? p.y - J.elev.y : p.y, z: p.z }, giro: j.giro, cabeceo: j.cabeceo, baja: j.baja, balanceo: j.balanceo, tipo: J.manos.mineral ? 100 + J.manos.mineral : Math.max(0, EN_MANO.indexOf(J.manos.tipo)), golpe: J.manos.t } }
export function ponerPose(w, m, t) { w.u32(t); w.u8(m.f); if (m.f & F.VAGON) w.u32(m.w); w.pos(m.p); w.i16(Math.atan2(Math.sin(m.giro), Math.cos(m.giro)) * 10000); w.i16(m.cabeceo * 10000); w.u8(m.baja * 200); w.u8(Math.min(1, m.balanceo) * 200); w.u8(m.tipo); w.u8(m.golpe >= 1 ? 255 : m.golpe * 200) }
export function leerPose(r) { const m = { t: r.u32(), f: r.u8(), w: 0 }; if (m.f & F.VAGON) m.w = r.u32(); m.p = r.pos(); m.giro = r.i16() / 10000; m.cabeceo = lim(r.i16() / 10000); m.baja = Math.min(0.7, r.u8() / 200); m.balanceo = Math.min(1, r.u8() / 200); m.tipo = r.u8(); const g = r.u8(); m.golpe = g > 200 ? 1 : g / 200; return m }
const lim = (v) => Math.max(-1.6, Math.min(1.6, v))
