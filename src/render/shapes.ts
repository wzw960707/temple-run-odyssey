import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

// Profiles are specified from bottom to top, with optional offsets of their
// centres. Sculpt the cross-section in model space and keep normals continuous.
type Section = [number, number, number?, number?, number?]
function profile(rings: Section[], steps = 16) {
  const vertices: number[] = [],
    uv: number[] = [],
    indices: number[] = []
  rings.forEach(([y, rx, rz = rx, cz = 0, cx = 0], row) => {
    for (let i = 0; i <= steps; i++) {
      const a = (2 * Math.PI * i) / steps
      vertices.push(cx + rx * Math.sin(a), y, cz + rz * Math.cos(a))
      uv.push(i / steps, row / (rings.length - 1))
      if (i === steps || row === 0) continue
      const k = row * (steps + 1) + i,
        p = k - steps - 1
      indices.push(p, p + 1, k, k, p + 1, k + 1)
    }
  })
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  const normals = geo.attributes.normal,
    sum = new T.Vector3(),
    v = new T.Vector3()
  for (let i = 0; i < rings.length; i++) {
    const first = i * (steps + 1),
      last = first + steps
    sum.fromBufferAttribute(normals, first).add(v.fromBufferAttribute(normals, last)).normalize()
    for (const at of [first, last]) normals.setXYZ(at, sum.x, sum.y, sum.z)
  }
  return geo
}

function frond() {
  const geo = new T.PlaneGeometry(1, 1, 2, 7)
  const p = geo.attributes.position
  for (let i = 0; i < p.count; i++) {
    const t = 0.5 - p.getY(i),
      u = p.getX(i)
    const width = Math.sin(Math.PI * t) ** 0.7 * (i % 6 > 2 ? 0.78 : 1)
    p.setXYZ(i, u * width, Math.sin(t * Math.PI) * 0.65 - t * 0.9 - Math.abs(u) * 0.49 * width, t - 0.5)
  }
  geo.computeVertexNormals()
  return geo
}
function weatheredRock() {
  const geo = new T.IcosahedronGeometry(0.5, 1)
  const p = geo.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const k = 1 + 0.12 * Math.sin(x * 13 + y * 9) * Math.cos(z * 10 + x * 6)
    p.setXYZ(i, x * k, y * k, z * k)
  }
  geo.computeVertexNormals()
  return geo
}

export const forms = {
  box: new T.BoxGeometry(1, 1, 1),
  bevel: new RoundedBoxGeometry(1, 1, 1, 1, 0.11),
  round: new T.CylinderGeometry(0.5, 0.5, 1, 12),
  disc: new T.CylinderGeometry(0.5, 0.5, 1, 24),
  cone: new T.ConeGeometry(0.5, 1, 10),
  taper: new T.CylinderGeometry(0.32, 0.5, 1, 12),
  gem: new T.OctahedronGeometry(0.5),
  rock: weatheredRock(),
  sphere: new T.SphereGeometry(0.5, 12, 9),
  rim: new T.RingGeometry(0.423, 0.5, 22),
  ring: new T.TorusGeometry(0.48, 0.017, 5, 40),
  band: new T.TorusGeometry(0.45, 0.05, 6, 24),
  shadow: new T.PlaneGeometry(),
  flare: new T.PlaneGeometry(),
  frond: frond(),
  face: profile(
    [
      [-0.49, 0.01, 0.01, -0.18],
      [-0.44, 0.23, 0.28, -0.12],
      [-0.31, 0.38, 0.41, -0.06],
      [-0.08, 0.48, 0.48],
      [0.15, 0.5, 0.47],
      [0.37, 0.39, 0.4],
      [0.5, 0],
    ],
    24,
  ),
  mantle: profile([
    [-0.5, 0],
    [-0.48, 0.47],
    [-0.37, 0.5],
    [-0.16, 0.42],
    [0.16, 0.36],
    [0.39, 0.32],
    [0.5, 0],
  ]),
  body: profile([
    [-0.5, 0],
    [-0.49, 0.44],
    [-0.26, 0.39],
    [0.08, 0.445],
    [0.35, 0.5],
    [0.44, 0.45],
    [0.5, 0.27],
    [0.5, 0],
  ]),
  limb: profile(
    [
      [-0.5, 0],
      [-0.46, 0.29],
      [-0.33, 0.36],
      [0.02, 0.47],
      [0.26, 0.5],
      [0.42, 0.43],
      [0.5, 0],
    ],
    12,
  ),
  boot: profile([
    [-0.5, 0],
    [-0.49, 0.47, 0.47, -0.13],
    [-0.26, 0.5, 0.5, -0.13],
    [0.02, 0.46, 0.46, -0.12],
    [0.19, 0.42, 0.33, -0.02],
    [0.44, 0.41, 0.27, 0.068],
    [0.5, 0],
  ]),
  lock: profile(
    [
      [-0.54, 0, 0, 0.51],
      [-0.33, 0.24, 0.18, 0.25],
      [-0.06, 0.42, 0.35, 0.09],
      [0.21, 0.49, 0.45],
      [0.43, 0.36, 0.4],
      [0.5, 0],
    ],
    12,
  ),
  tusk: profile([
    [-0.5, 0],
    [-0.49, 0.47],
    [-0.36, 0.5, 0.41],
    [0, 0.36, 0.34, -0.01, 0.13],
    [0.22, 0.27, 0.23, -0.05, 0.38],
    [0.42, 0.13, 0.12, -0.1, 0.52],
    [0.58, 0, 0, -0.14, 0.49],
  ]),
  mask: profile(
    [
      [-0.5, 0, 0, 0.18],
      [-0.38, 0.29, 0.43, 0.08],
      [-0.15, 0.39, 0.49, 0.03],
      [0.11, 0.5, 0.46],
      [0.35, 0.47, 0.43],
      [0.49, 0.28, 0.35],
      [0.51, 0],
    ],
    12,
  ),
  column: profile(
    [
      [-0.5, 0],
      [-0.5, 0.5],
      [-0.47, 0.5],
      [-0.46, 0.42],
      [-0.41, 0.4],
      [-0.4, 0.35],
      [0.39, 0.31],
      [0.4, 0.4],
      [0.45, 0.42],
      [0.49, 0.5],
      [0.5, 0],
    ],
    12,
  ),
  coin: profile(
    [
      [-0.5, 0],
      [-0.5, 0.42],
      [-0.33, 0.49],
      [0.25, 0.49],
      [0.5, 0.42],
      [0.5, 0],
    ],
    18,
  ),
}
