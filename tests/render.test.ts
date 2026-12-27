import { describe, expect, it } from 'vitest'
import * as T from 'three'
import { materialMaps, relief, surface } from '../src/render/materials'
import { Solids } from '../src/render/solids'
import { forms } from '../src/render/shapes'

describe('rendering invariants', () => {
  it('shares non-flat relief and packed maps, with different roughness for cloth and metal', () => {
    const metal = surface('bronze') as T.MeshStandardMaterial
    const stone = surface('stone') as T.MeshStandardMaterial
    const fabric = surface('fabric') as T.MeshStandardMaterial
    expect(surface('bronze')).toBe(metal)
    for (const mat of [metal, stone, fabric]) {
      expect(mat.aoMap).toBe(mat.roughnessMap)
      expect(mat.metalnessMap).toBe(mat.roughnessMap)
      const normal = mat.normalMap as T.DataTexture
      expect(normal.image.width).toBeGreaterThanOrEqual(256)
      expect(new Set(normal.image.data.slice(0, 3600)).size).toBeGreaterThan(16)
    }
    const data = (mat: T.MeshStandardMaterial) => (mat.roughnessMap as T.DataTexture).image.data
    expect(data(metal)[1]).toBeLessThan(data(fabric)[1])
    expect(data(metal)[2]).toBeGreaterThan(data(stone)[2])
    const height = relief(32, 93)
    expect(height).toEqual(relief(32, 93))
    const maps = materialMaps(height, new Uint8Array(32 * 32 * 4), 1)
    expect(maps.normalMap.image.data.length).toBe(32 * 32 * 4)
  })
  it('keeps geometry attributes finite including procedural sweeps', () => {
    for (const g of Object.values(forms)) {
      for (const k of ['position', 'normal', 'uv'])
        expect(g.getAttribute(k).array.every(Number.isFinite)).toBe(true)
    }
  })
  it('compacts static instances without losing colors or stale counts across mounts', () => {
    const b = new Solids()
    for (let i = 0; i < 160; i++) b.box('#887766', 0, 0, -i, 1, 1, 1)
    b.finish()
    b.freeze()
    const mesh = b.children[0] as T.InstancedMesh
    b.clip(0, 55)
    expect(mesh.count).toBeLessThan(70)
    b.clip(120, 55)
    expect(mesh.instanceMatrix.array[14]).toBeLessThan(-90)
    b.clip(0, 55)
    expect(Math.abs(mesh.instanceMatrix.array[14])).toBe(0)
    b.clearFrame()
    b.finish()
    b.freeze()
    b.clip(0, 55)
    expect(mesh.visible).toBe(false)
  })
})
