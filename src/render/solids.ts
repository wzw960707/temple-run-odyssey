import * as T from 'three'

// Reuse one instanced draw per shape and lighting model. The track and scenery
// live in separate batches so only the moving figures are rewritten each frame.
const forms = {
  box: new T.BoxGeometry(1, 1, 1),
  round: new T.CylinderGeometry(0.5, 0.5, 1, 12),
  disc: new T.CylinderGeometry(0.5, 0.5, 1, 24),
  cone: new T.ConeGeometry(0.5, 1, 7),
  taper: new T.CylinderGeometry(0.32, 0.5, 1, 7),
  gem: new T.OctahedronGeometry(0.5),
  rock: new T.DodecahedronGeometry(0.5),
  sphere: new T.SphereGeometry(0.5, 12, 8),
  ring: new T.TorusGeometry(0.48, 0.022, 6, 32),
  band: new T.TorusGeometry(0.45, 0.05, 6, 20),
}
export type Shape = keyof typeof forms
const matte = new T.MeshLambertMaterial({ flatShading: true })
const lit = new T.MeshBasicMaterial()
const tint = new T.Color()
const unit = new T.Object3D()
const frame = new T.Matrix4()
const base = new T.Object3D()

export class Solids extends T.Group {
  private batches = new Map<string, T.InstancedMesh>()
  private local = false
  clearFrame() {
    this.batches.forEach((mesh) => (mesh.count = 0))
    this.local = false
  }
  origin(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) {
    base.position.set(x, y, z)
    base.rotation.set(rx, ry, rz, 'YXZ')
    base.scale.setScalar(s)
    base.updateMatrix()
    this.local = true
  }
  reset() {
    this.local = false
  }
  addShape(
    shape: Shape,
    color: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rx = 0,
    ry = 0,
    rz = 0,
    bright = false,
  ) {
    const id = shape + (bright ? '*' : '')
    let mesh = this.batches.get(id)
    if (!mesh || mesh.count === mesh.instanceMatrix.count) {
      const capacity = mesh ? mesh.count * 2 : 64
      const next = new T.InstancedMesh(forms[shape], bright ? lit : matte, capacity)
      next.count = mesh?.count ?? 0
      next.frustumCulled = false
      next.instanceMatrix.setUsage(T.DynamicDrawUsage)
      if (mesh) {
        next.instanceMatrix.array.set(mesh.instanceMatrix.array)
        next.setColorAt(0, tint)
        next.instanceColor!.array.set(mesh.instanceColor!.array)
        this.remove(mesh)
        mesh.dispose()
      }
      this.add(next)
      this.batches.set(id, next)
      mesh = next
    }
    unit.position.set(x, y, z)
    unit.scale.set(w, h, d)
    unit.rotation.set(rx, ry, rz, 'YXZ')
    unit.updateMatrix()
    mesh.setMatrixAt(mesh.count, this.local ? frame.multiplyMatrices(base.matrix, unit.matrix) : unit.matrix)
    mesh.setColorAt(mesh.count++, tint.set(color))
  }
  box(c: string, x: number, y: number, z: number, w: number, h: number, d: number, rx = 0, ry = 0, rz = 0) {
    this.addShape('box', c, x, y, z, w, h, d, rx, ry, rz)
  }
  glow(c: string, x: number, y: number, z: number, w: number, h: number, d: number, rz = 0) {
    this.addShape('box', c, x, y, z, w, h, d, 0, 0, rz, true)
  }
  stone(c: string, x: number, y: number, z: number, w: number, h = w, d = w, rz = 0) {
    this.addShape('rock', c, x, y, z, w, h, d, 0.2, 0.5, rz)
  }
  tube(c: string, x: number, y: number, z: number, w: number, h: number, rx = 0, rz = 0) {
    this.addShape('round', c, x, y, z, w, h, w, rx, 0, rz)
  }
  hoop(c: string, x: number, y: number, z: number, w: number, rx = 0, ry = 0) {
    this.addShape('ring', c, x, y, z, w, w, w, rx, ry, 0, true)
  }
  finish() {
    this.batches.forEach((mesh) => {
      mesh.visible = mesh.count > 0
      if (!mesh.visible) return
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    })
  }
}
export const PI = Math.PI
export const GOLD = '#ffc25b'
export const PALE = '#fff2ae'
export const INK = '#1b2031'
