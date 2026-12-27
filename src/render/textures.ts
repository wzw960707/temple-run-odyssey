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

const skyCtx = canvas(1400, 850)
export function drawSky(r: Realm) {
  const ctx = skyCtx,
    rnd = randomStream(517 + r.index)
  const [zenith, horizon] = r.sky
  const grad = ctx.createLinearGradient(0, 0, 0, 480)
  grad.addColorStop(0, zenith)
  grad.addColorStop(0.6, horizon)
  grad.addColorStop(1, r.fog.color)
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 1400, 850)
  const night = r.chapter === 9 || r.chapter === 6 || r.chapter === 7
  const sunX = 847 + Math.sin(r.index * 1.85) * 235,
    sunY = 105 + (r.index % 4) * 28
  const light = night ? r.accent : '#ffefbd'
  for (let i = 0; i < (night ? 440 : 94); i++) {
    ctx.fillStyle = light
    const w = rnd() * 2.4
    ctx.fillRect(rnd() * 1400, rnd() * 320, w, w)
  }
  const bloom = ctx.createRadialGradient(sunX, sunY, 39, sunX, sunY, 255)
  bloom.addColorStop(0, light + 'e0')
  bloom.addColorStop(1, light + '00')
  ctx.fillStyle = bloom
  ctx.fillRect(sunX - 255, 0, 510, 450)
  ctx.beginPath()
  ctx.arc(sunX, sunY, 54, 0, 2 * Math.PI)
  ctx.fillStyle = light
  ctx.fill()
  for (let i = 0; i < 3; i++) {
    ctx.lineWidth = i === 1 ? 3 : 1
    ctx.strokeStyle = light + 'c7'
    ctx.beginPath()
    ctx.ellipse(sunX, sunY, 64 + i * 19, night ? 24 + i * 7 : 64 + i * 19, -0.3, 0, 2 * Math.PI)
    ctx.stroke()
  }
  // Cloud banks with lit upper edges, then narrow shafts of light behind
  // three receding ridgelines. These layers are painted only on a realm change.
  ctx.save()
  for (let i = 0; i < (night ? 18 : 47); i++) {
    const x = rnd() * 1510 - 55,
      y = rnd() * 241 + 57,
      radius = 24 + rnd() * 83
    const clouds = ctx.createLinearGradient(0, y - radius * 0.26, 0, y + radius * 0.27)
    clouds.addColorStop(0, night ? r.accent + '25' : '#fffde681')
    clouds.addColorStop(0.43, night ? zenith + '18' : '#fff4c745')
    clouds.addColorStop(1, zenith + '00')
    ctx.fillStyle = clouds
    ctx.beginPath()
    for (let j = -4; j <= 4; j++) {
      const cx = x + j * radius * 0.35,
        ry = radius * (0.08 + rnd() * 0.21) * (1 - Math.abs(j) * 0.105)
      ctx.moveTo(cx + radius * 0.51, y)
      ctx.ellipse(cx, y + Math.abs(j) * ry * 0.23, radius * 0.51, ry, -0.04, 0, Math.PI * 2)
    }
    ctx.fill()
  }
  for (let i = 0; i < 17; i++) {
    const target = sunX + (rnd() - 0.5) * 1580
    const rays = ctx.createLinearGradient(sunX, sunY, target, 480)
    rays.addColorStop(0, light + '32')
    rays.addColorStop(1, light + '00')
    ctx.fillStyle = rays
    ctx.beginPath()
    ctx.moveTo(sunX, sunY)
    ctx.lineTo(target, 530)
    ctx.lineTo(target + 25 + 112 * rnd(), 530)
    ctx.fill()
  }
  for (let j = 0; j < 4; j++) {
    const base = 258 + j * 91
    const mountain = mix(zenith, r.fog.color, 0.65 - j * 0.143)
    const ridge = ctx.createLinearGradient(0, base - 88, 0, base + 220)
    ridge.addColorStop(0, mountain)
    ridge.addColorStop(0.63, mix(mountain, r.fog.color, 0.83))
    ridge.addColorStop(1, r.fog.color)
    ctx.fillStyle = ridge
    ctx.beginPath()
    ctx.moveTo(-5, 850)
    let detail = 0
    for (let x = -5; x <= 1410; x += 5) {
      detail = 0.86 * detail + 18 * (rnd() - 0.48)
      const y =
        base -
        51 * Math.sin(x * 0.014 + j * 4) -
        33 * Math.sin(0.027 * x + 2 * j) +
        detail +
        52 * Math.exp(-(((x - 700) / 175) ** 2))
      ctx.lineTo(x, y)
      if (r.chapter === 6 || (j === 1 && rnd() < 0.09)) {
        const height = (16 + rnd() * 63) * (r.chapter === 6 ? 1.57 : 1)
        ctx.lineTo(x, y - height)
        ctx.lineTo(x + 6, y - height)
        ctx.lineTo(x + 6, y)
      }
    }
    ctx.lineTo(1410, 850)
    ctx.fill()
  }
  ctx.restore()
  // The soft haze near the horizon blends into the 3D distance fog.
  const haze = ctx.createLinearGradient(0, 100, 0, 850)
  haze.addColorStop(0, r.fog.color + '00')
  haze.addColorStop(0.34, r.fog.color + '56')
  haze.addColorStop(0.8, zenith + '51')
  haze.addColorStop(1, zenith + 'ae')
  ctx.fillStyle = haze
  ctx.fillRect(0, 100, 1400, 750)
  return ctx.canvas
}

export function badgeTexture(drawing: (ctx: CanvasRenderingContext2D) => void) {
  const ctx = canvas(160, 160)
  drawing(ctx)
  return paint(ctx)
}
