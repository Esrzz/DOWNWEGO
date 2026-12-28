// El minero: caminar, saltar y mirar. Choca con el terreno, las paredes y el carro.
import * as T from 'three'
import { R, G, GR, grupos, PASO, Pose } from './fisica.js'
import { lim } from './ruido.js'
import { medirPaso, PASO_ } from './andar.js'
export const RADIO = 0.28, MEDIO = 0.5, OJOS = 1.46, ALTO = (RADIO + MEDIO) * 2
/** Agachado: media altura del cuerpo y cuánto baja la vista (m). Los pies quedan donde estaban. */
const MEDIO_AG = 0.2, BAJA = 0.62, BAJO = MEDIO - MEDIO_AG, PARADO = new R.Capsule(MEDIO - 0.03, RADIO - 0.05), RECTO = { x: 0, y: 0, z: 0, w: 1 }

export class Jugador {
  constructor(f, terreno, camara, pos = [-0.3, 0.05, 1.7]) {
    this.vaiven = 1; this.andar = 1; this.agachado = false; this.baja = 0
    this.f = f; this.t = terreno; this.cam = camara; this.giro = 0; this.cabeceo = -0.05; this.vel = new T.Vector3(); this.piso = false; this.andado = 0; this.balanceo = 0; this.rapidez = 0; this.golpeCam = new T.Vector2()
    this.cuerpo = f.mundo.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(pos[0], pos[1] + ALTO / 2, pos[2]))
    this.col = f.mundo.createCollider(R.ColliderDesc.capsule(MEDIO, RADIO).setCollisionGroups(GR.jugador).setSolverGroups(grupos(G.JUGADOR, 0xffff)).setFriction(0), this.cuerpo)
    const c = this.ctl = f.mundo.createCharacterController(0.02); c.enableAutostep(0.32, 0.12, false); c.enableSnapToGround(0.28); c.setMaxSlopeClimbAngle(0.95); c.setMinSlopeSlideAngle(1.05); c.setApplyImpulsesToDynamicBodies(false) // el carro es pesado: chocarlo no lo mueve, solo la soga
    this.pose = new Pose(this.cuerpo.translation()); this.ojo = new T.Vector3()
  }
  /** ¿Entra parado? Mira el cuerpo entero contra la mina y las cosas */
  hayLugar() { const p = this.cuerpo.translation(); for (const h of [0.35, 0.72]) if (p.y + h < 0 && this.t.valor(p.x, p.y + h, p.z) < 0.03) return false; return !this.f.mundo.intersectionWithShape({ x: p.x, y: p.y + 0.02, z: p.z }, RECTO, PARADO, R.QueryFilterFlags.EXCLUDE_SENSORS, GR.jugador, this.col) }
  /** Se agacha o se para. Si arriba no hay lugar, sigue agachado. */
  agachar(si) { if (si === this.agachado || (!si && !this.hayLugar())) return; this.agachado = si; this.col.setHalfHeight(si ? MEDIO_AG : MEDIO); this.col.setTranslationWrtParent({ x: 0, y: si ? -BAJO : 0, z: 0 }); this.f.mundo.propagateModifiedBodyPositionsToColliders() }
  get pies() { const p = this.pose.p; return { x: p.x, y: p.y - ALTO / 2, z: p.z } }
  mover(p) { this.cuerpo.setTranslation(p, true); this.cuerpo.setNextKinematicTranslation(p); this.pose = new Pose(p); this.vel.set(0, 0, 0) }
  mirar(dx, dy) { this.giro -= dx; this.cabeceo = lim(this.cabeceo - dy, -1.5, 1.5) }
  /** Distancia desde un punto hasta el cuerpo (para no enterrarlo al rellenar) */
  distancia(x, y, z) { const p = this.pose.p, ag = this.agachado, dy = Math.max(0, Math.abs(y - p.y + (ag ? BAJO : 0)) - (ag ? MEDIO_AG : MEDIO)); return Math.hypot(x - p.x, dy, z - p.z) - RADIO }
  paso(ent, carro) {
    this.agachar(!!ent.agachar)
    const s = Math.sin(this.giro), c = Math.cos(this.giro); let x = ent.x, z = ent.z; const l = Math.hypot(x, z); if (l > 1) { x /= l; z /= l }
    const tirando = carro?.tirando, v = (this.agachado ? 1.7 : ent.correr && !tirando ? 4.7 * (ent.corrida || 1) : 3) * this.andar * (tirando ? carro.lentitud : 1), dx = (x * c + z * s) * v, dz = (z * c - x * s) * v, k = this.piso ? 0.22 : 0.06
    this.vel.x += (dx - this.vel.x) * k; this.vel.z += (dz - this.vel.z) * k
    if (tirando) carro.frenar(this)
    if (ent.saltar && this.piso && !this.agachado) { this.vel.y = 4.3; this.piso = false; this.alSaltar?.() }
    this.vel.y = Math.max(-18, this.vel.y - 12 * PASO)
    const m = { x: this.vel.x * PASO, y: this.vel.y * PASO, z: this.vel.z * PASO }
    this.ctl.computeColliderMovement(this.col, m, R.QueryFilterFlags.EXCLUDE_SENSORS, GR.jugador)
    const r = this.ctl.computedMovement(), p = this.cuerpo.translation(), antes = this.piso, cae = this.vel.y; this.piso = this.ctl.computedGrounded()
    if (this.piso && this.vel.y < 0) this.vel.y = -0.6; else if (r.y < m.y * 0.2 && this.vel.y > 0) this.vel.y = 0
    if (this.piso && !antes && cae < -3.2) { this.golpeCam.x -= Math.min(0.09, -cae * 0.011); this.alCaer?.(Math.min(1, -cae / 9)) }
    const q = { x: p.x + r.x, y: p.y + r.y, z: p.z + r.z }
    // Sobre el elevador, sube y baja con él. En marcha no se puede salir de la plataforma.
    const el = this.elev; this.sube = 0; if (el?.lleva(p)) { this.sube = el.dy / PASO; q.y = Math.max(q.y + el.dy, el.y + el.dy + ALTO / 2 + 0.015); if (el.anda) { const P = el.P, m = RADIO + 0.03; q.x = lim(q.x, P.x0 + m, P.x1 - m); q.z = lim(q.z, P.z0 + m, P.z1 - m) } } else if (el) q.z += el.aparta(q)
    // Si quedó enterrado (relleno, piso raro), sale hacia el aire
    const cy = q.y - (this.agachado ? BAJO : 0); if (q.y < -0.9 && this.t.valor(q.x, cy, q.z) < -0.12) { const n = this.t.normal(q.x, cy, q.z); q.x += n[0] * 0.08; q.y += Math.max(0.05, n[1] * 0.08); q.z += n[2] * 0.08 }
    this.cuerpo.setNextKinematicTranslation(q)
    const d = Math.hypot(r.x, r.z); this.rapidez = d / PASO; if (this.piso) { medirPaso(this, r.x, r.z, PASO); this.balanceo += (Math.min(1, this.rapidez / 3) - this.balanceo) * 0.12; const n = Math.floor(this.andado / PASO_); if (n !== this.nPaso) { this.nPaso = n; if (d > 0.01) this.alPisar?.(0.6 + this.rapidez * 0.1) } } else this.balanceo *= 0.9
  }
  /** Sentado en una vagoneta: lo lleva ella */
  sentado(p) { this.agachar(true); this.vel.set(0, 0, 0); this.rapidez = 0; this.balanceo *= 0.9; this.piso = true; this.sube = 0; this.cuerpo.setNextKinematicTranslation(p) }
  tras() { this.pose.leer(this.cuerpo) }
  camara(a, dt) {
    this.pose.en(a, this.ojo); this.ojoY = this.ojoY === undefined || Math.abs(this.ojoY - this.ojo.y) > 1 ? this.ojo.y : (this.ojoY += (this.sube || 0) * dt) + (this.ojo.y - this.ojoY) * (1 - Math.exp(-dt * 22))
    const f = (this.andado / PASO_) * Math.PI, b = this.balanceo * this.vaiven, g = this.vaiven; this.golpeCam.multiplyScalar(Math.exp(-dt * 11))
    this.baja += ((this.agachado ? BAJA : 0) - this.baja) * (1 - Math.exp(-dt * 13)); this.cam.position.set(this.ojo.x, this.ojoY - ALTO / 2 + OJOS - this.baja + Math.abs(Math.sin(f)) * 0.035 * b, this.ojo.z)
    this.cam.rotation.set(this.cabeceo + this.golpeCam.x * g, this.giro + this.golpeCam.y * g, Math.cos(f) * 0.0045 * b, 'YXZ')
  }
}
