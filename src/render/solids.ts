import * as T from 'three'

// Reuse one instanced draw per shape and lighting model. The track and scenery
// live in separate batches so only the moving figures are rewritten each frame.
import { forms } from './shapes'
import { surface } from './materials'

export type Shape = keyof typeof forms
const metals = new Set([
  '#ffc25b',
  '#ebad58',
  '#b97939',
  '#e7c489',
  '#c8904a',
  '#d78531',
  '#cf6631',
  '#cab591',
  '#ffe9aa',
])
const textiles = new Set(['body', 'mantle', 'limb', 'boot'])
const polished = new Set(['sphere', 'lock', 'face'])
function finish(shape: Shape, color: string, bright: boolean) {
  if (shape === 'shadow' || shape === 'flare' || shape === 'frond') return shape
  if (bright) return 'light'
  if (metals.has(color) || shape === 'coin') return 'bronze'
  if (textiles.has(shape)) return 'fabric'
  if (polished.has(shape)) return 'satin'
  return 'stone'
}
const tint = new T.Color()
const unit = new T.Object3D()
const frame = new T.Matrix4()
const base = new T.Object3D()

export class Solids extends T.Group {
  private batches = new Map<string, T.InstancedMesh>()
  private local = false
  private snapshot: { mesh: T.InstancedMesh; matrices: Float32Array; colors: Float32Array }[] = []
  private slice = -1

  // Static instancing still submits everything in an InstancedMesh, including
  // the 100 metres behind the camera. Compact only when crossing an 8 m slice.
  freeze() {
    this.slice = -1
    this.snapshot = []
    for (const mesh of this.batches.values()) {
      if (!mesh.count) continue
      this.snapshot.push({
        mesh,
        matrices: new Float32Array(mesh.instanceMatrix.array.subarray(0, 16 * mesh.count)),
        colors: new Float32Array(mesh.instanceColor!.array.subarray(0, 3 * mesh.count)),
      })
    }
  }
  clip(distance: number, far: number) {
    const start = Math.floor(distance / 8) * 8
    if (this.slice === start) return
    this.slice = start
    for (const { mesh, matrices, colors } of this.snapshot) {
      let n = 0
      for (let i = 0; i < matrices.length; i += 16) {
        const ahead = -matrices[i + 14] - start
        const depth =
          (Math.abs(matrices[i + 2]) + Math.abs(matrices[i + 6]) + Math.abs(matrices[i + 10])) * 0.56
        if (ahead + depth < -10 || ahead - depth > far + 8) continue
        mesh.instanceMatrix.array.set(matrices.subarray(i, i + 16), 16 * n)
        const j = (i / 16) * 3
        mesh.instanceColor!.array.set(colors.subarray(j, j + 3), 3 * n++)
      }
      mesh.count = n
      mesh.visible = n > 0
      mesh.instanceMatrix.needsUpdate = true
      mesh.instanceColor!.needsUpdate = true
    }
  }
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
    const key = finish(shape, color, bright)
    const id = shape + ':' + key
    let mesh = this.batches.get(id)
    if (!mesh || mesh.count === mesh.instanceMatrix.count) {
      const capacity = mesh ? mesh.count * 2 : 64
      const next = new T.InstancedMesh(forms[shape], surface(key), capacity)
      next.count = mesh?.count ?? 0
      next.renderOrder = shape === 'flare' ? 2 : shape === 'shadow' ? -1 : 0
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
  shadow(x: number, z: number, w: number, d: number, y = 0.018) {
    this.addShape('shadow', '#090d23', x, y, z, w, d, 1, -PI / 2)
  }
  halo(c: string, x: number, y: number, z: number, size: number) {
    this.addShape('flare', c, x, y, z, size, size, 1)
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
