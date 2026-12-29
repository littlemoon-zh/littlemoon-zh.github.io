// Educational poses. Each articulated segment is a rigid transform of the
// reference anatomy, in mm. +X is the subject's left, +Z anterior, +Y superior.
import { Vector3, Matrix4 } from './vendor/three.js'

export const v = (x = 0, y = 0, z = 0) => new Vector3(x, y, z)
const D = Math.PI / 180,
  cos = (a) => Math.cos(D * a),
  sin = (a) => Math.sin(D * a)
const eye = () => new Matrix4()
const X = (a) => eye().makeRotationX(a * D),
  Y = (a) => eye().makeRotationY(a * D),
  Z = (a) => eye().makeRotationZ(a * D)
const tr = (p) => eye().makeTranslation(p.x, p.y, p.z)
const at = (pt, r) => tr(pt).multiply(r).multiply(tr(pt.clone().negate()))
const sub = (q, p) => q.clone().sub(p)
const move = (pt, m) => pt.clone().applyMatrix4(m)
const along = (p, d, length) => p.clone().addScaledVector(d.clone().normalize(), length)
const clamp = (x) => Math.max(0, Math.min(1, x))
const smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x))
function basis(axis, front) {
  const a = axis.clone().normalize(),
    c = a.clone().cross(front).normalize()
  if (c.lengthSq() < 0.1)
    c.copy(a)
      .cross(v(1, 0, 0))
      .normalize()
  return eye().makeBasis(a, c.clone().cross(a), c)
}
function segment(o, j, ref, p, q, forward) {
  return tr(p)
    .multiply(basis(sub(q, p), forward))
    .multiply(basis(sub(j, o), ref).transpose())
    .multiply(tr(o.clone().negate()))
}
// Two-link solution, with a prescribed bending plane. Never stretch the bones.
function chain(origin, goal, first, second, pole) {
  const axis = sub(goal, origin),
    d = Math.max(Math.abs(first - second) + 0.01, Math.min(first + second - 0.01, axis.length()))
  axis.normalize()
  const u = (first ** 2 - second ** 2 + d ** 2) / (2 * d)
  const normal = pole.clone().addScaledVector(axis, -pole.dot(axis)).normalize()
  const joint = along(origin, axis, u).addScaledVector(normal, Math.sqrt(Math.max(0, first ** 2 - u ** 2)))
  return [joint, along(origin, axis, d)]
}
export const sideIndex = (s) => (s === 1 ? 3 : 13)
export const prone = (id) => id === 'prone-y' || id === 'prone-t'
export const floor = (id) => id === 'dead-bug' || id === 'bird-dog' || prone(id)
export const neck = (id) => ['nod', 'turn', 'tilt', 'chin', 'isometric'].includes(id)
export function pose(id, phase, other = false) {
  const active = other ? 1 : -1,
    a = clamp(phase),
    b = clamp(phase - 1),
    release = clamp(phase - 2)
  const p = a - release,
    q = b - release,
    up = prone(id),
    bird = id === 'bird-dog',
    dead = id === 'dead-bug',
    lat = id === 'pulldown'
  const seated = lat || id === 'extend' || id === 'twist' || neck(id)
  const band = id === 'band-in' || id === 'band-out'
  const plus = id === 'plus',
    slide = id === 'slide',
    bench = id === 'extend' || id === 'twist'
  const mats = Array.from({ length: 23 }, eye),
    joints = {},
    props = []
  const trunk =
    id === 'extend'
      ? at(v(0, -237, -45), X(-p * 11))
      : id === 'twist'
        ? at(v(0, -340, -30), Y(p * active * 32))
        : eye()
  let head = eye()
  if (id === 'nod') head = at(v(0, 149, -20), X(p * 10))
  if (id === 'turn') head = at(v(0, 106, -20), Y(p * active * 43))
  if (id === 'tilt') head = at(v(0, 71, -14), Z(-active * p * 19))
  if (id === 'chin') head = tr(v(0, 2 * p, 18 - 30 * p)).multiply(at(v(0, 145, -17), X(p * 2)))
  let root = up ? X(90) : bird ? X(81) : dead ? X(-90) : eye()
  const rod = (start, end, radius, type) => props.push({ start, end, radius, type })
  if (plus || slide) {
    const tilt = plus ? 10 + 6.4 * (p - q) - 1.13 * smooth((q - 0.7) / 0.3) : 1 + p * 3.1
    root = at(v(0, -1340, -42), X(tilt))
  }
  const chest = root.clone().multiply(trunk)
  mats[0] = root
  mats[1] = chest
  mats[2] = chest.clone().multiply(head)
  const place = (point, index = 1) => move(point, mats[index])
  joints.chin = place(v(0, 108, 72), 2)
  joints.ear = place(v(66 * active, 186, 6), 2)
  joints.c7 = place(v(0, 48, -55))
  joints.sternum = place(v(0, -68, 86))
  joints.pelvis = place(v(0, -506, 0), 0)
  for (const s of [1, -1]) {
    const i = sideIndex(s),
      working = s === active,
      armSide = working || !band
    const shoulder = v(164 * s, -19, -27),
      elbow = v(221 * s, -301, -32),
      wrist = v(259 * s, -539, 10)
    const l1 = shoulder.distanceTo(elbow),
      l2 = elbow.distanceTo(wrist)
    let pro = 0,
      rot = 0,
      elev = 0
    if (id === 'row') pro = 7 - 16 * p
    if (id === 'close' || id === 'open') pro = (id === 'close' ? -9 : 10) * p
    if (plus) pro = 1 - 5 * (p - q) + 7 * smooth((q - 0.7) / 0.3)
    if (slide) {
      pro = 6
      rot = 12 + 24 * p
      elev = 11 * p
    }
    if (id === 'raise') {
      rot = p * 21
      elev = 7 * p
    }
    if (lat) {
      rot = 39 - 34 * p
      elev = 21 - 22 * p
      pro = 3 - 7 * p
    }
    if (up) {
      rot = id === 'prone-y' ? 28 + 6 * p + 3 * q : 14
      pro = 1 - 3 * p - 4 * q
      elev = 5 * p
    }
    if (id === 'cross' && working) pro = 5 + 11 * p
    if (bird || dead) {
      rot = 18 + (working ? 28 * p : 0)
      pro = 5
      elev = working ? 19 * p : 2
    }
    const medial = v(12 * s, -2, 46)
    const blade = tr(v(0, elev, 0))
      .multiply(at(medial, Y(-s * pro)))
      .multiply(at(v(119 * s, -47, -71), Z(s * rot)))
    const scap = chest.clone().multiply(blade)
    mats[i] = scap
    mats[i + 1] = chest.clone().multiply(at(medial, Y(-s * pro).multiply(Z(s * (rot * 0.25 + elev * 0.29)))))
    const S = move(shoulder, blade)
    let E,
      W,
      palm = v(-s, 0, 0),
      fingers = null,
      bend = v(0, 0, 1),
      grasp = false,
      world = false
    const forward = (deg) => v(s * 0.065, -cos(deg), sin(deg))
    function direct(u, f) {
      E = along(S, u, l1)
      W = along(E, f, l2)
    }
    function solve(goal, pole) {
      ;[E, W] = chain(S, goal, l1, l2, pole)
    }
    if (id === 'row') {
      direct(forward(55 - 72 * p), v(-s * 0.07, -0.055 + 0.1 * p, 1))
      grasp = true
    } else if (plus || slide) {
      S.applyMatrix4(chest)
      world = true
      const w = plus ? v(204 * s, -40, 724) : v(214 * s, -100 + 428 * p, 455)
      solve(w, v(0.48 * s, -1, -0.2))
      palm = slide ? v(-s, 0, 0) : v(0, 0, 1)
      fingers = v(0, 1, 0)
    } else if (id === 'raise' || up) {
      const angle = up ? (id === 'prone-y' ? 130 : 90) : 9 + 62 * p
      const h = up ? 0.15 - 0.025 * p - 0.085 * q : 0.08
      const u = v(s * sin(angle), -cos(angle), h)
      direct(u, v(u.x, u.y, h + (up ? 0.12 : 0.06)))
      bend = up ? v(s * cos(angle), sin(angle), -0.25) : v(0, 0, 1)
      palm = up ? v(s * cos(angle), sin(angle), 0) : v(-s * cos(angle), -sin(angle), 0.08)
    } else if (lat) {
      solve(v(s * 320, 438 - p * 492, 161), v(0.8 * s, -1.5, -0.22))
      palm = v(0, 0, 1)
      fingers = v(0, 1, 0)
      grasp = true
    } else if ((band && armSide) || id === 'out') {
      const r = id === 'band-in' ? 20 - 57 * p : id === 'band-out' ? -29 + 68 * p : 39 * p
      const f = v(s * sin(r), 0, cos(r))
      direct(v(0.1 * s, -1, 0.02), f)
      bend = f
      palm = v(-s * cos(r), 0, sin(r))
      grasp = band
    } else if (bird || dead) {
      const h = working ? (bird ? 87 : 90) + (bird ? 87 : 67) * p : bird ? 87 : 90
      const u = forward(h)
      direct(u, u)
      bend = v(0, sin(h), cos(h))
      if (bird) {
        const onFloor = working ? 1 - smooth(p * 3) : 1
        fingers = v(0, 1, 0.1)
        palm = v(-s * (1 - onFloor), 0, 1)
      }
    } else if (bench) {
      solve(v(-110 * s, -60 + s * 25, 153), v(s, -1, 0.5))
      palm = v(0, 0, -1)
    } else if (id === 'cross') {
      if (working) {
        const u = v(-s * (0.22 + 0.68 * p), -0.22, 0.97 - 0.66 * p)
        direct(u, v(-s, 0.12, 0.32))
        palm = v(0, 0, -1)
      } else {
        solve(v(s * (-95 + 162 * p), -110, 231 - 81 * p), v(s, -1, 0.6))
        palm = v(0, 1, 0)
      }
    } else if (id === 'isometric' && working) {
      solve(v(-44, 169, 104), v(-1, -0.65, 1))
      palm = v(0, 0, -1)
      fingers = v(0.55, 1, 0)
    } else {
      direct(v(s * 0.148, -1, 0.025), seated ? v(-s * 0.06, -0.71, 0.73) : v(s * 0.09, -0.99, 0.1))
      if (id === 'open' || id === 'close') {
        E.z += (id === 'open' ? 1 : -1) * p * 13
        W.z += (id === 'open' ? 1 : -1) * p * 20
        E = along(S, sub(E, S), l1)
        W = along(E, sub(W, E), l2)
      }
    }
    const transform = world ? eye() : chest
    const U = sub(E, S).normalize(),
      F = sub(W, E).normalize()
    const tangent = F.clone().addScaledVector(U, -U.dot(F))
    if (
      plus ||
      slide ||
      lat ||
      bench ||
      id === 'row' ||
      id === 'cross' ||
      id === 'isometric' ||
      (band && armSide) ||
      id === 'out' ||
      (seated && !bird)
    )
      bend = tangent
    // Keep an explicit axial reference even at full extension.
    const upper = segment(shoulder, elbow, v(0, 0, 1), S, E, bend)
    const foreRef = plus ? v(-0.58 * s, -1, 0) : bird ? v(-s, 0, 0) : palm
    const lower = segment(elbow, wrist, v(0, 0.22, 1), E, W, foreRef)
    const hand = segment(wrist, v(276 * s, -675, 75), v(0, 0.3, 1), W, along(W, fingers || F, 150), palm)
    mats[i + 2] = transform.clone().multiply(upper)
    mats[i + 3] = transform.clone().multiply(lower)
    mats[i + 4] = transform.clone().multiply(hand)
    mats[i + 5] = mats[i + 4].clone().multiply(at(v(272 * s, -625, 40), X(grasp ? -54 : 0)))
    mats[i + 9] = mats[i + 5].clone().multiply(at(v(278 * s, -663, 55), X(grasp ? -63 : 0)))
    const inWorld = (pt) => move(pt, transform)
    const grip = move(v(273 * s, -614, 60), mats[i + 4])
    const joint = {
      shoulder: inWorld(S),
      elbow: inWorld(E),
      wrist: inWorld(W),
      grip,
      blade: move(v(71 * s, -80, -103), scap),
      tip: move(v(86 * s, -138, -91), scap),
    }
    joints[s] = joint
    if (id === 'row') rod(grip, v(s * 16, -217, 774), 7, 'band')
    if (band && working) rod(grip, v((id === 'band-in' ? s : -s) * 690, -291, 250), 7, 'band')
    // Lower limb. Rotate about the femoral heads, then about the knees.
    const H = v(s * 76, -541, -17),
      K = v(s * 82, -966, -22),
      A = v(s * 78, -1328, -37)
    let hipAngle = 0,
      kneeAngle = 0
    if (seated) hipAngle = 90
    if (bird) {
      hipAngle = 89 - (working ? 0 : 89 * p)
      kneeAngle = -7 + (working ? 0 : 7 * p)
    }
    if (dead) {
      hipAngle = 90 - (working ? 0 : 68 * p)
      kneeAngle = working ? 0 : 4 * p
    }
    if (up) {
      hipAngle = 3
      kneeAngle = 0
    }
    const hip = at(H, X(-hipAngle)),
      k = move(K, hip)
    const shin = tr(sub(k, K)).multiply(at(K, X(-kneeAngle)))
    const ankle = move(A, shin)
    const foot = tr(sub(ankle, A)).multiply(at(A, X(bird || up ? 65 : -kneeAngle)))
    mats[i + 6] = root.clone().multiply(hip)
    mats[i + 7] = root.clone().multiply(shin)
    mats[i + 8] = root.clone().multiply(foot)
    joint.knee = place(K, i + 6)
    joint.ankle = place(A, i + 7)
    joint.hip = place(H, 0)
  }
  if (lat) {
    const center = joints[1].grip.clone().lerp(joints[-1].grip, 0.5)
    rod(v(-408, center.y, center.z), v(408, center.y, center.z), 14, 'bar')
    rod(center, v(0, 860, center.z), 4, 'cable')
  }
  return { mats, joints, props, active }
}
