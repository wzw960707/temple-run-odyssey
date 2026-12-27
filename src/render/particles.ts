import * as T from 'three'
import type { Realm } from '../data/realms'
import { randomStream } from '../random'
import { badgeTexture } from './textures'
import { Solids } from './solids'

function weatherTexture(r: Realm) {
  return badgeTexture((ctx) => {
    ctx.fillStyle = '#fff'
    ctx.strokeStyle = '#fff'
    ctx.lineWidth = 9
    const p = r.particles
    if (p === 'leaf' || p === 'petal' || p === 'feather') {
      ctx.beginPath()
      ctx.ellipse(80, 80, p === 'feather' ? 16 : 33, 71, 0.43, 0, Math.PI * 2)
      ctx.fill()
    } else if (p === 'rain' || p === 'code') ctx.fillRect(76, 4, 8, 152)
    else if (p === 'star' || p === 'ice' || p === 'snow') {
      for (let i = 0; i < (p === 'star' ? 4 : 6); i++) {
        ctx.translate(80, 80)
        ctx.rotate(Math.PI / (p === 'star' ? 2 : 3))
        ctx.translate(-80, -80)
        ctx.beginPath()
        ctx.moveTo(65, 80)
        ctx.lineTo(80, 2)
        ctx.lineTo(95, 80)
        ctx.fill()
      }
    } else if (p === 'bubble') {
      ctx.beginPath()
      ctx.arc(80, 80, 55, 0, Math.PI * 2)
      ctx.stroke()
    } else {
      const glow = ctx.createRadialGradient(80, 80, 3, 80, 80, 79)
      glow.addColorStop(0, '#fff')
      glow.addColorStop(0.3, '#ffffffdd')
      glow.addColorStop(1, '#ffffff00')
      ctx.fillStyle = glow
      ctx.fillRect(0, 0, 160, 160)
    }
  })
}

export class Particles {
  private attr = new T.BufferAttribute(new Float32Array(480 * 3), 3)
  private mat = new T.PointsMaterial({ transparent: true, opacity: 0.92, depthWrite: false })
  points = new T.Points(new T.BufferGeometry().setAttribute('position', this.attr), this.mat)
  private drift = 0
  private speed = 0
  private sparks: {
    x: number
    y: number
    z: number
    vx: number
    vy: number
    vz: number
    age: number
    color: string
  }[] = []
  constructor() {
    this.points.frustumCulled = false
  }
  setRealm(r: Realm) {
    const rnd = randomStream(982 + r.index),
      p = r.particles
    this.mat.map?.dispose()
    this.mat.map = weatherTexture(r)
    this.mat.needsUpdate = true
    this.mat.size = p === 'rain' ? 0.72 : p === 'snow' ? 0.23 : 0.34
    const white = ['rain', 'snow', 'feather', 'bubble', 'ice', 'ash'].includes(p)
    this.mat.color.set(white ? '#f2fcff' : p === 'leaf' ? r.foliage : p === 'petal' ? '#ff93be' : r.accent)
    this.mat.blending = white || p === 'leaf' || p === 'petal' ? T.NormalBlending : T.AdditiveBlending
    this.speed =
      p === 'rain'
        ? -14
        : p === 'bubble'
          ? 1.85
          : ['firefly', 'star', 'plankton', 'ember'].includes(p)
            ? 0.69
            : -2.8
    this.drift = p === 'sand' ? 12 : p === 'rain' ? 1.38 : 0.76
    for (let i = 0; i < this.attr.count; i++)
      this.attr.setXYZ(i, rnd() * 32 - 16, rnd() * 17 - 2, -rnd() * 65)
    this.attr.needsUpdate = true
    this.sparks = []
  }
  burst(x: number, y: number, z: number, color: string, count: number) {
    for (let i = 0; i < count && this.sparks.length < 144; i++) {
      const angle = Math.random() * Math.PI * 2,
        v = Math.random() * 7
      this.sparks.push({
        x,
        y,
        z,
        vx: v * Math.sin(angle),
        vy: Math.random() * 5,
        vz: v * Math.cos(angle) - 4,
        age: 0,
        color,
      })
    }
  }
  update(dt: number, dist: number, b: Solids) {
    const a = this.attr
    for (let i = 0; i < a.count; i++) {
      const x = a.getX(i) + dt * this.drift,
        y = a.getY(i) + dt * this.speed * (1 + (i % 7) * 0.09)
      let z = a.getZ(i)
      if (z + dist > 6) z -= 65
      a.setXYZ(i, x > 16 ? x - 32 : x, y < -2 ? y + 17 : y > 15 ? y - 17 : y, z)
    }
    a.needsUpdate = true
    for (const s of this.sparks) {
      s.age += dt
      s.x += s.vx * dt
      s.y += s.vy * dt
      s.z += s.vz * dt
      s.vy -= 12 * dt
      const size = Math.max(0.01, 0.16 - s.age * 0.3)
      b.addShape('gem', s.color, s.x, s.y, s.z, size * 0.67, size * 1.7, size * 0.67, 0, 0, s.age * 6, true)
      if (s.age < 0.24) b.halo(s.color, s.x, s.y, s.z, size * 3.5)
    }
    this.sparks = this.sparks.filter((s) => s.age < 0.5)
  }
}
