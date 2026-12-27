import * as T from 'three'
import { items, type Power } from '../data/items'
import { icons } from '../ui/icons'

// Use the same outlines as the inventory. Draw them directly into a texture
// so the first frame never depends on image or CJK font loading.
export function relicBadge(id: Power) {
  const item = items[id]
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 320
  const c = canvas.getContext('2d')!
  c.translate(160, 160)
  const enamel = c.createRadialGradient(-24, -50, 3, 0, 0, 152)
  enamel.addColorStop(0, '#34546b')
  enamel.addColorStop(0.63, '#152338')
  enamel.addColorStop(1, '#030d19')
  const bevel = c.createLinearGradient(0, -142, 0, 142)
  for (const [at, color] of [
    [0, '#fff3ae'],
    [0.43, '#f7b951'],
    [0.52, '#955126'],
    [0.84, '#fed479'],
    [1, '#9b4e27'],
  ] as const)
    bevel.addColorStop(at, color)
  c.fillStyle = enamel
  c.beginPath()
  c.arc(0, 0, 147, 0, Math.PI * 2)
  c.fill()
  c.strokeStyle = bevel
  c.lineWidth = 12
  c.stroke()
  c.strokeStyle = item.color
  c.lineWidth = 4
  c.beginPath()
  c.arc(0, 0, 119, 0, Math.PI * 2)
  c.stroke()
  c.fillStyle = bevel
  for (let i = 0; i < 32; i++) {
    c.rotate(Math.PI / 16)
    c.fillRect(-2, 124, 4, i % 4 ? 7 : 15)
  }
  c.save()
  c.scale(8, 8)
  c.translate(-12, -12)
  c.lineJoin = c.lineCap = 'round'
  c.shadowColor = item.color
  c.shadowBlur = 18
  c.lineWidth = 2.2
  for (const [tag, p] of icons[item.icon]) {
    const path = new Path2D(typeof p.d === 'string' ? p.d : undefined)
    if (tag === 'circle') path.arc(Number(p.cx), Number(p.cy), Number(p.r), 0, Math.PI * 2)
    if (tag === 'rect')
      path.roundRect(Number(p.x), Number(p.y), Number(p.width), Number(p.height), Number(p.rx || 0))
    c.stroke(path)
  }
  c.restore()
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  return tex
}
