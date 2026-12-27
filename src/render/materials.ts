import * as T from 'three'
import { randomStream } from '../random'

// Keep one quality knob for every generated texture. WebGL clamps this to the
// device maximum, while desktop hardware can use the full value to keep stone
// joints and metal inlays crisp during a fast camera sweep.
let textureAnisotropy = 4
export function setTextureAnisotropy(value: number) {
  textureAnisotropy = Math.max(1, Math.min(4, Math.floor(value) || 1))
}

// Tileable value noise. All octaves wrap at the same edge. Keep it out of the
// animation loop and share the same relief across every instance of a material.
export function relief(size: number, seed: number) {
  const rand = randomStream(seed)
  const field = new Float32Array(size * size)
  const fade = (n: number) => n * n * (3 - 2 * n)
  for (let freq = 4; freq <= size; freq *= 2) {
    const grid = Float32Array.from({ length: freq * freq }, () => rand() - 0.5)
    const weight = (4 / freq) ** 0.42
    const mask = freq - 1
    for (let y = 0; y < size; y++) {
      const gy = (y * freq) / size,
        row = Math.floor(gy)
      const dy = fade(gy - row)
      const v = row * freq,
        w = ((row + 1) & mask) * freq
      for (let x = 0; x < size; x++) {
        const gx = (x * freq) / size,
          left = Math.floor(gx),
          right = (left + 1) & mask
        const dx = fade(gx - left)
        const upper = grid[v + left] * (1 - dx) + grid[v + right] * dx
        const lower = grid[w + left] * (1 - dx) + grid[w + right] * dx
        field[y * size + x] += (upper * (1 - dy) + lower * dy) * weight
      }
    }
  }
  return field
}
export function materialMaps(height: Float32Array, orm: Uint8Array, gain: number) {
  const size = Math.sqrt(height.length)
  const normal = new Uint8Array(orm.length)
  for (let i = 0; i < height.length; i++) {
    const x = i % size
    const du = (height[x === 0 ? i + size - 1 : i - 1] - height[x === size - 1 ? i + 1 - size : i + 1]) * gain
    // Canvas rows run downwards. UV +V points to the preceding row.
    const dv =
      (height[(i + size) % height.length] - height[(i - size + height.length) % height.length]) * gain
    const unit = 127 / Math.hypot(du, dv, 1)
    normal[4 * i] = 128 + du * unit
    normal[4 * i + 1] = 128 + dv * unit
    normal[4 * i + 2] = 128 + unit
    normal[4 * i + 3] = 255
  }
  const upload = (bytes: Uint8Array) => {
    const tex = new T.DataTexture(bytes, size, size)
    tex.flipY = true
    tex.wrapS = tex.wrapT = T.RepeatWrapping
    tex.generateMipmaps = true
    tex.magFilter = T.LinearFilter
    tex.minFilter = T.LinearMipmapLinearFilter
    tex.anisotropy = textureAnisotropy
    tex.needsUpdate = true
    return tex
  }
  const packed = upload(orm)
  return { normalMap: upload(normal), roughnessMap: packed, metalnessMap: packed, aoMap: packed }
}

type Surface = 'stone' | 'bronze' | 'fabric'
const finishes = new Map<Surface, T.MeshStandardMaterial>()
function finish(kind: Surface) {
  const cached = finishes.get(kind)
  if (cached) return cached
  const metal = kind === 'bronze',
    cloth = kind === 'fabric'
  // 768px is a useful middle ground for sharp relief without making the
  // generated materials too expensive on mobile. The low-quality setting is
  // handled by the renderer pixel ratio, so the source detail stays stable.
  const n = cloth ? 320 : 640
  const field = relief(n, metal ? 31 : cloth ? 512 : 92)
  const h = new Float32Array(field.length)
  const albedo = new Uint8Array(h.length * 4),
    orm = new Uint8Array(h.length * 4)
  const byte = (v: number) => Math.max(0, Math.min(255, v))
  for (let i = 0; i < h.length; i++) {
    const x = i % n,
      y = Math.floor(i / n),
      noise = field[i]
    const weave = cloth ? Math.sin(((x + y) * Math.PI) / 2) * Math.sin(((x - y) * Math.PI) / 4) : 0
    const vein = metal || cloth ? 0 : Math.max(0, 1 - 25 * Math.abs(noise + 0.27))
    const scratch = metal ? Math.sin(y * 1.57 + noise * 8) * 0.04 : 0
    h[i] = noise + weave * 0.26 + scratch - vein * 0.1
    const c = byte((metal ? 244 : 231) + noise * (metal ? 22 : 46) + weave * 22 + scratch * 93 - vein * 27)
    const j = 4 * i
    albedo[j] = albedo[j + 1] = albedo[j + 2] = c
    albedo[j + 3] = 255
    orm[j] = byte(247 + noise * 14 - vein * 40)
    orm[j + 1] = byte((metal ? 91 : cloth ? 220 : 179) - 44 * noise + vein * 44)
    orm[j + 2] = byte(metal ? 166 + noise * 41 : cloth ? 0 : 9 + noise * 8)
    orm[j + 3] = 255
  }
  const map = new T.DataTexture(albedo, n, n)
  map.flipY = map.generateMipmaps = true
  map.needsUpdate = true
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.anisotropy = textureAnisotropy
  const material = new T.MeshStandardMaterial({
    map,
    ...materialMaps(h, orm, metal ? 0.93 : cloth ? 0.65 : 2.35),
    metalness: 1,
    roughness: 1,
  })
  finishes.set(kind, material)
  return material
}

// Instanced translucent decals for soft ground contact and light scatter.
// Additive sprites are kept small so a row of coins never whites out a hazard.
function falloff(glow: boolean) {
  const size = 96,
    pixels = new Uint8Array(size * size * 4)
  for (let i = 0; i < size * size; i++) {
    const d = Math.hypot((i % size) - 47.5, Math.floor(i / size) - 47.5) / 47.5
    const light = glow ? Math.max(0, 1 - d) ** 2.8 : Math.max(0, 1 - d * d) ** 2.6
    pixels[4 * i] = pixels[4 * i + 1] = pixels[4 * i + 2] = 255
    pixels[4 * i + 3] = Math.round(light * (glow ? 175 : 147))
  }
  const map = new T.DataTexture(pixels, size, size)
  map.magFilter = map.minFilter = T.LinearFilter
  map.needsUpdate = true
  return new T.MeshBasicMaterial({
    map,
    transparent: true,
    depthWrite: false,
    blending: glow ? T.AdditiveBlending : T.NormalBlending,
  })
}
let leaves: T.MeshStandardMaterial | undefined
const luminous = new T.MeshBasicMaterial()
const contact = falloff(false),
  halo = falloff(true)
const satin = new T.MeshStandardMaterial({ roughness: 0.64 })
export function surface(key: string) {
  if (key === 'frond') {
    if (!leaves) {
      leaves = finish('stone').clone()
      leaves.side = T.DoubleSide
    }
    return leaves
  }
  if (key === 'shadow') return contact
  if (key === 'flare') return halo
  if (key === 'light') return luminous
  if (key === 'satin') return satin
  return finish(key as Surface)
}
