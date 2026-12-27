import * as T from 'three'
import { heroes, skins } from '../data/items'
import type { Run } from '../game/run'

// One double-sided, tapered textile with longitudinal seams. Only the vertex
// positions change during play. All rows share edges, including the forked tip.
export class Scarf extends T.Mesh<T.PlaneGeometry, T.MeshStandardMaterial> {
  private color = new T.Color()
  constructor() {
    const g = new T.PlaneGeometry(1, 1, 6, 18)
    const colors = new T.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3)
    g.setAttribute('color', colors)
    const vertices = g.getAttribute('position') as T.BufferAttribute
    vertices.setUsage(T.DynamicDrawUsage)
    super(g, new T.MeshStandardMaterial({ side: T.DoubleSide, vertexColors: true, roughness: 0.78 }))
    this.frustumCulled = false
  }
  update(run: Run, x: number, y: number, z: number, yaw: number, preview: boolean) {
    const { hero, skin } = run.profile
    const dye = skins[skin].scarf || heroes[hero].scarf
    const a = this.geometry.attributes,
      p = a.position,
      t = run.time
    this.position.set(x, y, z)
    this.rotation.y = -yaw
    if (this.color.getHexString() !== dye.slice(1)) {
      this.color.set(dye)
      const trim = new T.Color('#ffe9aa')
      for (let i = 0; i < p.count; i++) {
        const c = i % 7 === 0 || i % 7 === 6 || Math.floor(i / 7) === 16 ? trim : this.color
        a.color.setXYZ(i, c.r, c.g, c.b)
      }
      a.color.needsUpdate = true
    }
    for (let i = 0; i < p.count; i++) {
      const u = (i % 7) / 6 - 0.5,
        v = Math.floor(i / 7) / 18
      const wave = v * 7 - t * (preview ? 2 : 10)
      const l = v - (v === 1 ? 0.14 * (1 - 2 * Math.abs(u)) : 0)
      const twist = Math.sin(wave * 0.7) * 0.7 + 0.83
      const width = (0.32 - 0.07 * v) * u
      p.setXYZ(
        i,
        -0.15 - l * (preview ? 0.4 : 0.74) + Math.sin(wave * 0.6) * l * 0.16 + width * Math.cos(twist),
        -0.09 - l * (preview ? 0.98 : 0.33) + Math.sin(wave) * 0.17 * l + width * Math.sin(twist),
        0.14 + l * (preview ? 0.45 : 1.35) + (1 - 4 * u * u) * 0.04,
      )
    }
    p.needsUpdate = true
    this.geometry.computeVertexNormals()
  }
}
