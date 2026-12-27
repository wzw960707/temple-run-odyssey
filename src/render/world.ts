import * as T from 'three'
import { relicBadge } from './relic'
import type { Run, Signal } from '../game/run'
import { Solids, PI, GOLD, PALE } from './solids'
import { sceneryBatch } from './decor'
import { structure, nearObjects } from './course'
import { Scarf } from './ribbon'
import { adventurer, guardian } from './actors'
import { Particles } from './particles'
import { Deck, drawSky } from './textures'

const smooth = (x: number) => T.MathUtils.smoothstep(x, 0, 1)
export class World {
  private renderer = new T.WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  })
  private camera = new T.PerspectiveCamera(58, 1, 0.1, 134)
  private scene = new T.Scene()
  private environment = new Solids()
  private road = new Solids()
  private actors = new Solids()
  private scarf = new Scarf()
  private rim = new T.DirectionalLight(0xb1ecff, 2.05)
  private deck = new Deck()
  private glints = new Particles()
  private key = new T.DirectionalLight(0xffffff, 3.18)
  private ambient = new T.HemisphereLight(0xffffff, 0xd7b7af, 1.94)
  private fog = new T.Fog(0, 20, 95)
  private item = new T.Sprite(new T.SpriteMaterial({ transparent: true, depthWrite: false }))
  private sky = document.createElement('canvas')
  private lastTrack: Run['track'] | undefined
  private gapMask = ''
  private pressure = 0
  private shake = 0
  private shock = 0
  private fov = 58
  private root: HTMLElement | undefined
  private low = false
  private slowFrames = 0
  private scale = 1
  private exhibit = false
  constructor() {
    this.scene.fog = this.fog
    this.key.position.set(-5, 7, 4)
    this.rim.position.set(2, 4, -5)
    this.scene.add(
      this.ambient,
      this.key,
      this.rim,
      this.scarf,
      this.environment,
      this.road,
      this.actors,
      this.deck,
      this.item,
      this.glints.points,
    )
    this.sky.width = 1400
    this.sky.height = 850
    this.item.scale.setScalar(1.5)
    this.renderer.setClearColor(0, 0)
    window.addEventListener('resize', () => this.resize())
  }
  mount(root: HTMLElement, low: boolean) {
    this.low = low
    this.root = root
    this.scale = 1
    this.slowFrames = 0
    this.exhibit = !!root.closest('.panel-hero, .panel-shop')
    root.replaceChildren(this.sky, this.renderer.domElement)
    this.resize()
    delete this.renderer.domElement.dataset.realm
    this.lastTrack = undefined
    this.pressure = 0
    this.shake = 0
    this.shock = 0
    this.fov = 58
  }
  private resize() {
    if (!this.root?.isConnected) return
    const { clientWidth: w, clientHeight: h } = this.root
    if (!w || !h) return
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
    this.renderer.setPixelRatio(
      Math.min(devicePixelRatio, this.low ? 0.8 : 1.5, Math.sqrt((this.low ? 650000 : 1950000) / (w * h))) *
        this.scale,
    )
    this.renderer.setSize(w, h, false)
  }
  private setTrack(run: Run) {
    const r = run.realm
    const first = !this.lastTrack
    this.lastTrack = run.track
    this.gapMask = 'reset'
    this.ambient.color.set(r.ambient).lerp(new T.Color(0xfff9ed), 0.33)
    this.key.color.set(r.keyLight).lerp(new T.Color(0xfff3ce), 0.24)
    this.fog.color.set(r.fog.color)
    this.fog.near = r.fog.near
    this.fog.far = this.low ? Math.min(52, r.fog.far) : r.fog.far
    const ctx = this.sky.getContext('2d')!
    if (this.exhibit) {
      const bg = ctx.createRadialGradient(1022, 390, 8, 1022, 390, 602)
      bg.addColorStop(0, '#357885')
      bg.addColorStop(0.56, '#153a51')
      bg.addColorStop(1, '#071628')
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, 1400, 850)
    } else ctx.drawImage(drawSky(r), 0, 0)
    if (!this.exhibit) this.deck.setRealm(r)
    this.glints.setRealm(r)
    if (!this.exhibit) {
      sceneryBatch(this.environment, r)
      this.environment.freeze()
    }
    if (!first)
      this.root?.animate([{ filter: 'brightness(2.65) saturate(.3)' }, { filter: 'none' }], {
        duration: 660,
        easing: 'ease-out',
      })
    const pickup = run.track.entities.find((e) => e.power)
    if (pickup) {
      const mat = this.item.material
      mat.map?.dispose()
      mat.map = relicBadge(pickup.power!)
      mat.needsUpdate = true
    }
  }
  feedback(run: Run, signal: Signal) {
    const { x, y, progress: s } = run
    if (signal === 'coin' || signal === 'rain')
      this.glints.burst(x, y + 1, -s, GOLD, signal === 'rain' ? 12 : 5)
    if (signal === 'hurt' || signal === 'shield' || signal === 'fail') {
      if (run.profile.shake) this.shake = 0.42
      this.glints.burst(x, y + 1, -s, '#ff7233', 25)
    }
    if (signal === 'item' || signal === 'spring') this.glints.burst(x, y + 1, -s, PALE, 22)
    if (signal === 'shock') {
      this.shock = 0.56
      for (const e of run.track.entities)
        if (e.shattered && e.s >= s) this.glints.burst(e.lane * 2.25, 1.5, -e.s, '#ffc85c', 35)
    }
  }
  draw(run: Run, dt: number, preview?: 'atlas' | 'chapters' | 'hero' | 'shop') {
    if (run.track !== this.lastTrack) this.setTrack(run)
    if (!preview && !this.low && this.scale === 1) {
      // One quality step after sustained slow frames. Do not churn the WebGL
      // framebuffer after a single shader compile, a turn, or a pause.
      this.slowFrames = dt > 0.043 ? this.slowFrames + 1 : Math.max(0, this.slowFrames - 2)
      if (this.slowFrames >= 12) {
        this.scale = this.camera.aspect < 0.89 ? 0.82 : 0.69
        this.resize()
      }
    }
    const gaps = run.track.entities.filter((e) => e.kind === 'gap' && !e.shattered).map((e) => e.s)
    if (!this.exhibit && gaps.join() !== this.gapMask) {
      this.gapMask = gaps.join()
      structure(this.road, run.realm, run.track, gaps)
      this.road.freeze()
      this.deck.breaks(gaps)
    }
    const exhibit = preview === 'hero' || preview === 'shop'
    this.environment.visible = this.road.visible = this.deck.visible = !exhibit
    if (!exhibit) {
      this.environment.clip(run.progress, this.fog.far)
      this.road.clip(run.progress, this.fog.far)
    }
    const item = run.track.entities.find((e) => e.power)
    this.item.visible = !!item && !item.spent
    if (item) this.item.position.set(item.lane * 2.25, 1.39 + Math.sin(run.time * 2.6) * 0.1, -item.s + 0.12)
    this.shake = Math.max(0, this.shake - dt)
    this.pressure += ((run.close ? 1 : 0) - this.pressure) * (1 - Math.exp(-dt * 3))
    const start = run.section === 0 ? 1 : smooth(run.progress / 8),
      end = run.track.boss ? 1 : smooth(run.left / 8)
    const direction = run.track.turn || run.selected || 1
    const yaw = (PI / 4) * ((1 - end) * direction - (1 - start) * run.previous)
    const z = -run.progress,
      x = run.x * start * end
    const b = this.actors
    b.clearFrame()
    this.glints.update(dt, run.progress, b)
    nearObjects(b, run, x, this.fog.far)
    if (exhibit) {
      b.addShape('disc', '#122739', 0, -0.17, -8, 2.48, 0.34, 2.48)
      b.addShape('disc', GOLD, 0, -0.09, -8, 2.51, 0.058, 2.51)
      b.hoop(run.realm.accent, 0, 0.012, -8, 2.19, PI / 2)
      b.hoop(GOLD, 0, 1.38, -8.88, 2.82)
      b.halo('#4ac9bb', 0, 1.3, -8.85, 4.2)
    }
    this.scarf.visible = !preview || preview === 'hero'
    if (preview === 'hero')
      adventurer(b, run, 0, -8, PI + 0.32 + Math.sin(run.time * 0.84) * 0.43, this.scarf, true)
    if (preview === 'shop') {
      for (let i = 0; i < 5; i++) {
        const angle = run.time + i * PI * 0.4
        b.addShape(
          'gem',
          GOLD,
          1.36 * Math.sin(angle),
          1.42 + 0.48 * Math.sin(angle * 2),
          -8 + 1.18 * Math.cos(angle),
          0.12,
          0.24,
          0.12,
          0,
          0,
          0,
          true,
        )
      }
    }
    if (!preview) {
      adventurer(b, run, x, z, yaw, this.scarf)
      guardian(
        b,
        run,
        x * (this.camera.aspect < 0.89 ? 0.74 : 0.43),
        z,
        yaw,
        this.pressure,
        this.camera.aspect < 0.89,
      )
    }
    if (this.shock > 0) {
      this.shock = Math.max(0, this.shock - dt)
      b.hoop('#fff6c6', x, 1, z, 2 + (0.56 - this.shock) * 44, PI / 2)
      b.hoop('#65fefa', x, 0.6, z, 1 + (0.56 - this.shock) * 36, PI / 2)
    }
    b.finish()
    const aspect = this.camera.aspect
    const vertical = aspect < 0.89
    const ideal = preview
      ? preview === 'atlas'
        ? 65
        : 46
      : (vertical ? 69 : 55) + (run.speed - 14) * 0.73 + this.pressure * 3
    this.fov += (ideal - this.fov) * (1 - Math.exp(-dt * 6))
    this.camera.fov = this.fov
    this.camera.updateProjectionMatrix()
    const jitter = this.shake * (Math.random() - 0.5) * 0.52
    const back = (vertical ? 8.23 : 7.2) + this.pressure * 0.55
    const height = (vertical ? 4.92 : 4.23) + run.y * 0.34 + this.pressure * 0.54
    if (preview === 'shop' || preview === 'hero') {
      const height = preview === 'hero' ? 1.17 : 1.4
      this.camera.position.set(0, height + 0.16, -4.41)
      this.camera.lookAt(0, height, -8)
      this.camera.setViewOffset(aspect * 100, 100, -aspect * 23, 0, aspect * 100, 100)
    } else if (preview) {
      this.camera.clearViewOffset()
      this.camera.position.set(1.1 * Math.cos(run.time * 0.3), 3.25, -2)
      this.camera.lookAt(-0.6, 2, -26)
    } else {
      this.camera.clearViewOffset()
      const shift = vertical ? x * 0.74 : x * 0.43
      this.camera.position.set(
        shift - Math.sin(yaw) * back + jitter,
        height + jitter,
        z + Math.cos(yaw) * back,
      )
      this.camera.lookAt(x * 0.62 + Math.sin(yaw) * 10, 1 + run.y * 0.36, z - Math.cos(yaw) * 10)
      this.camera.rotateZ(-0.06 * Math.sin(yaw) + 0.009 * (run.x - run.lane * 2.25))
    }
    this.renderer.render(this.scene, this.camera)
    const canvas = this.renderer.domElement
    if (canvas.dataset.realm !== run.realm.id) canvas.dataset.realm = run.realm.id
  }
}
