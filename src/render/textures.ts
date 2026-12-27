import * as T from 'three'
import type { Realm } from '../data/realms'
import { mix } from '../data/realms'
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
  return tex
}

function tiles(r: Realm) {
  const ctx = canvas(512, 512),
    rand = randomStream(4823 + r.index)
  const w = 512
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
      brick: [5, 6],
      slate: [3, 4],
      rune: [4, 4],
      wood: [1, 16],
      grid: [8, 8],
      marble: [3, 3],
      circuit: [3, 6],
      mosaic: [12, 12],
      cracked: [4, 5],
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
    for (let x = 42; x < 500; x += 86) {
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, 207)
      ctx.lineTo(x + 22, 242)
      ctx.lineTo(x + 22, 300)
      ctx.lineTo(x, 355)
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
  for (let i = 0; i < 4200; i++) {
    ctx.fillStyle = rand() < 0.5 ? '#17162625' : '#ffefcd32'
    ctx.fillRect(rand() * w, rand() * w, rand() * (r.paving === 'wood' ? 65 : 4), rand() * 2)
  }
  // The two inlaid brass strips separate the playable lanes.
  for (const x of [171, 341]) {
    ctx.fillStyle = stroke + 'a0'
    ctx.fillRect(x - 4, 0, 8, w)
    ctx.fillStyle = '#fddb97a6'
    ctx.fillRect(x - 1.5, 0, 3, w)
    ctx.fillStyle = r.accent
    shape(x, 256, 11, 4)
    ctx.fill()
  }
  const map = paint(ctx)
  map.wrapT = T.RepeatWrapping
  map.anisotropy = 4
  return map
}

export class Deck extends T.Group {
  private solid = new T.MeshLambertMaterial()
  private patches: T.Mesh<T.PlaneGeometry>[] = []
  private mask = ''
  setRealm(r: Realm) {
    this.solid.map?.dispose()
    this.solid.map = tiles(r)
    this.solid.needsUpdate = true
    this.mask = ''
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
  for (let i = 0; i < 36 && !night; i++) {
    ctx.fillStyle = '#fff5cc28'
    ctx.beginPath()
    ctx.ellipse(1400 * rnd(), 100 + rnd() * 220, 60 + rnd() * 125, 4 + rnd() * 18, 0, 0, 2 * Math.PI)
    ctx.fill()
  }
  for (let j = 0; j < 3; j++) {
    ctx.fillStyle = mix(zenith, r.fog.color, 0.43 + j * 0.2)
    ctx.beginPath()
    ctx.moveTo(0, 600)
    for (let x = 0; x < 1500; x += 28) {
      const y = 285 + j * 88 - 92 * rnd() - Math.sin(x * 0.016 + j * 4) * 67
      ctx.lineTo(x, y)
      if (r.chapter === 6) ctx.lineTo(x + 28, y)
    }
    ctx.lineTo(1500, 610)
    ctx.closePath()
    ctx.fill()
  }
  return ctx.canvas
}

export function badgeTexture(drawing: (ctx: CanvasRenderingContext2D) => void) {
  const ctx = canvas(160, 160)
  drawing(ctx)
  return paint(ctx)
}
