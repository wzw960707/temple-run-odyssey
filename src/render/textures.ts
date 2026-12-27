import * as T from 'three'
import type { Realm } from '../data/realms'
import { mix } from '../data/realms'
import { materialMaps, relief } from './materials'
import { randomStream } from '../random'
import { TRACK_LENGTH } from '../data/chapters'

function canvas(width: number, height: number) {
  const el = document.createElement('canvas')
  el.width = width
  el.height = height
  return el.getContext('2d')!
}
const paint = (ctx: CanvasRenderingContext2D) => {
  const tex = new T.CanvasTexture(ctx.canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.generateMipmaps = true
  tex.magFilter = T.LinearFilter
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.anisotropy = 4
  return tex
}

// Fractal pits, a second grain at a different frequency and shallow oxidation
// come from the same height field for every realm. Only the joints change.
const grain = relief(640, 147)
function tiles(r: Realm) {
  const ctx = canvas(640, 640),
    rand = randomStream(4823 + r.index)
  const w = 640
  const stroke = mix(r.stone, '#04182a', 0.54),
    light = mix(r.stone, '#fff6bf', 0.4)
  ctx.fillStyle = stroke
  ctx.fillRect(0, 0, w, w)
  const block = (x: number, y: number, width: number, height: number) => {
    ctx.fillStyle = mix(r.stone, rand() < 0.5 ? '#223442' : '#ffe9cf', rand() * 0.17)
    ctx.fillRect(x + 1, y + 1, width - 2, height - 2)
    ctx.fillStyle = light
    ctx.fillRect(x + 2, y + 1, width - 4, 2)
  }
  const shape = (x: number, y: number, radius: number, n: number, offset = 0) => {
    ctx.beginPath()
    for (let i = 0; i < n; i++) {
      const a = offset + (i * 2 * Math.PI) / n
      ctx.lineTo(x + Math.sin(a) * radius, y + Math.cos(a) * radius)
    }
    ctx.closePath()
  }
  ctx.lineWidth = 2
  ctx.strokeStyle = stroke
  if (r.paving === 'hex' || r.paving === 'scale') {
    ctx.fillStyle = r.stone
    ctx.fillRect(0, 0, w, w)
    for (let y = -1; y < 10; y++)
      for (let x = -1; x < 10; x++) {
        const u = x * 64 + (y % 2) * 32,
          v = y * 64
        if (r.paving === 'scale') {
          ctx.beginPath()
          ctx.arc(u, v, 43, 0, Math.PI)
        } else shape(u, v, 36, 6)
        ctx.stroke()
      }
  } else {
    const [n, m] = {
      brick: [6, 7],
      slate: [4, 5],
      rune: [5, 5],
      wood: [1, 18],
      grid: [9, 9],
      marble: [4, 4],
      circuit: [4, 7],
      mosaic: [14, 14],
      cracked: [5, 6],
    }[r.paving]
    for (let i = 0; i < m; i++)
      for (let j = -1; j < n; j++)
        block(((j + (i % 2 && r.paving === 'brick' ? 0.5 : 0)) * w) / n, (i * w) / m, w / n, w / m)
  }
  if (r.paving === 'rune' || r.paving === 'mosaic') {
    ctx.strokeStyle = r.accent
    ctx.lineWidth = 4
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < 2; i++) {
        shape(128 + i * 256, 128 + j * 256, 79, 4)
        ctx.stroke()
        shape(128 + i * 256, 128 + j * 256, 55, 4)
        ctx.stroke()
      }
  }
  if (r.paving === 'circuit' || r.paving === 'grid') {
    ctx.strokeStyle = r.accent
    ctx.lineWidth = 3
    for (let x = 62; x < w; x += 129) {
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, 311)
      ctx.lineTo(x + 33, 363)
      ctx.lineTo(x + 33, 450)
      ctx.lineTo(x, 533)
      ctx.lineTo(x, w)
      ctx.stroke()
    }
  }
  for (let j = 0; j < (r.paving === 'cracked' ? 64 : 14); j++) {
    let x = rand() * w,
      y = rand() * w
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineWidth = rand() * 2
    ctx.strokeStyle = stroke + '98'
    for (let i = 0; i < 5; i++) {
      x += (rand() - 0.44) * 35
      y += rand() * 18
      ctx.lineTo(x, y)
    }
    ctx.stroke()
  }
  for (let i = 0; i < 5200; i++) {
    ctx.fillStyle = rand() < 0.5 ? '#17162625' : '#ffefcd32'
    ctx.fillRect(rand() * w, rand() * w, rand() * (r.paving === 'wood' ? 65 : 4), rand() * 2)
  }
  // The two inlaid brass strips separate the playable lanes.
  for (const x of [256, 512]) {
    ctx.fillStyle = stroke + 'a0'
    ctx.fillRect(x - 4, 0, 8, w)
    ctx.fillStyle = '#fddb97a6'
    ctx.fillRect(x - 1.5, 0, 3, w)
    ctx.fillStyle = r.accent
    shape(x, w / 2, 16, 4)
    ctx.fill()
  }
  // A border of inlaid stepped keys, bolts and dark mortar frames the road.
  for (const side of [0, 1]) {
    ctx.save()
    if (side) {
      ctx.translate(w, 0)
      ctx.scale(-1, 1)
    }
    ctx.fillStyle = stroke
    ctx.fillRect(0, 0, 32, w)
    ctx.fillStyle = '#c8944b'
    ctx.fillRect(5, 0, 3, w)
    ctx.fillRect(27, 0, 2, w)
    ctx.strokeStyle = '#edc481'
    ctx.lineWidth = 2
    for (let y = 0; y < w; y += 96) {
      ctx.beginPath()
      ctx.moveTo(14, y)
      ctx.lineTo(14, y + 11)
      ctx.lineTo(22, y + 19)
      ctx.lineTo(22, y + 40)
      ctx.lineTo(14, y + 40)
      ctx.lineTo(14, y + 26)
      ctx.stroke()
      ctx.fillStyle = '#ffdc83'
      shape(26, y + 78, 6, 4)
      ctx.fill()
    }
    ctx.restore()
  }
  const pixels = ctx.getImageData(0, 0, w, w),
    rgba = pixels.data
  const h = new Float32Array(w * w),
    packed = new Uint8Array(rgba.length)
  const luminance = (i: number) => (rgba[i] + rgba[i + 1] * 2 + rgba[i + 2]) / 1020
  const reference = new T.Color(r.stone).convertLinearToSRGB()
  const mid = (reference.r + reference.g * 2 + reference.b) / 4
  for (let i = 0; i < h.length; i++) {
    const x = i % w,
      j = i * 4,
      y = Math.floor(i / w)
    const edge = Math.min(x, w - 1 - x)
    const metal =
      (edge < 32 || Math.abs(x - 171) < 3 || Math.abs(x - 341) < 3) &&
      rgba[j] > 155 &&
      rgba[j] > rgba[j + 2] * 1.2
    const noise = grain[i]
    const grainY = grain[(y * w + Math.floor(x / 9)) % grain.length]
    const value = r.paving === 'wood' ? grainY * 0.8 + noise * 0.28 : noise
    const groove = Math.min(0, (luminance(j) - mid) * 2.5 + 0.12)
    const wear = Math.max(0, 1 - Math.abs(value + 0.24) * 30)
    h[i] = value * 0.41 + groove * 0.73 - wear * 0.045 + (metal ? 0.16 : 0)
    const darken = 1 - 0.38 * Math.exp(-edge / 38)
    const variation = 1 + value * 0.27 + grain[((x * w + y) * 3) % grain.length] * 0.11
    const d = variation * darken
    rgba[j] = rgba[j] * d + wear * 14
    rgba[j + 1] = rgba[j + 1] * d + wear * 13
    rgba[j + 2] = rgba[j + 2] * d + wear * 12
    packed[j] = Math.max(0, Math.min(255, 248 + groove * 92))
    packed[j + 1] = Math.min(255, (metal ? 87 : r.paving === 'marble' ? 117 : 177) + value * 39)
    packed[j + 2] = metal ? 157 : r.paving === 'circuit' ? 81 : 4
    packed[j + 3] = 255
  }
  ctx.putImageData(pixels, 0, 0)
  const map = paint(ctx)
  map.wrapT = T.RepeatWrapping
  map.anisotropy = 4
  return { map, ...materialMaps(h, packed, 3.18) }
}

export class Deck extends T.Group {
  private solid = new T.MeshStandardMaterial({ metalness: 1, roughness: 1 })
  private realm = -1
  private patches: T.Mesh<T.PlaneGeometry>[] = []
  private mask = ''
  setRealm(r: Realm) {
    if (r.index === this.realm) return
    this.realm = r.index
    this.solid.map?.dispose()
    this.solid.normalMap?.dispose()
    // AO, roughness and metalness share one GPU texture.
    this.solid.roughnessMap?.dispose()
    Object.assign(this.solid, tiles(r))
    this.solid.needsUpdate = true
  }
  breaks(gaps: number[]) {
    const key = 'deck' + gaps.join(',')
    if (this.mask === key) return
    this.mask = key
    this.patches.forEach((m) => {
      this.remove(m)
      m.geometry.dispose()
    })
    this.patches = []
    let start = -4
    for (const s of [...gaps, TRACK_LENGTH + 6.5]) {
      const end = s - 2.5,
        h = end - start
      const geo = new T.PlaneGeometry(6.75, h)
      const uv = geo.attributes.uv
      for (let i = 0; i < uv.count; i++) uv.setY(i, (uv.getY(i) * h) / 6)
      const slab = new T.Mesh(geo, this.solid)
      slab.rotation.x = -Math.PI / 2
      slab.position.z = -(start + end) / 2
      this.add(slab)
      this.patches.push(slab)
      start = s + 2.5
    }
  }
}

export function badgeTexture(drawing: (ctx: CanvasRenderingContext2D) => void) {
  const ctx = canvas(160, 160)
  drawing(ctx)
  return paint(ctx)
}
