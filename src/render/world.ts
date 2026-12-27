import * as T from 'three'
import { relicBadge } from './relic'
import type { Run, Signal } from '../game/run'
import { Solids, PI, GOLD, PALE } from './solids'
import { sceneryBatch } from './decor'
import { structure, nearObjects } from './course'
import { Scarf } from './ribbon'
import { adventurer, guardian } from './actors'
import { Particles } from './particles'
import { Deck } from './textures'
import { setTextureAnisotropy } from './materials'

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
  private depth = new T.Group()
  private depthRealm = -1
  private lastTrack: Run['track'] | undefined
  private gapMask = ''
  private pressure = 0
  private shake = 0
  private shock = 0
  private fov = 58
  private cameraYaw = 0
  private cameraRoll = 0
  private cameraTarget = new T.Vector3()
  private cameraPosition = new T.Vector3()
  private root: HTMLElement | undefined
  private low = false
  private slowFrames = 0
  private scale = 1
  private software = false
  private exhibit = false
  constructor() {
    setTextureAnisotropy(this.renderer.capabilities.getMaxAnisotropy())
    const gl = this.renderer.getContext()
    const debug = gl.getExtension('WEBGL_debug_renderer_info')
    const name = debug ? String(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL)) : ''
    this.software = /swiftshader|llvmpipe|software rasterizer/i.test(name)
    this.renderer.outputColorSpace = T.SRGBColorSpace
    this.renderer.toneMapping = T.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.12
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
      this.depth,
      this.item,
      this.glints.points,
    )
    this.depth.name = 'three-dimensional-horizon'
    this.item.scale.setScalar(1.5)
    this.renderer.setClearColor(0, 0)
    window.addEventListener('resize', () => this.resize())
  }
  mount(root: HTMLElement, low: boolean) {
    this.low = low
    this.root = root
    // SwiftShader and llvmpipe are common in automation and low-end devices.
    // Start those contexts at a smaller framebuffer so gameplay time does not
    // stall while the adaptive quality loop waits for twelve slow frames.
    this.scale = this.software ? 0.42 : 1
    this.slowFrames = 0
    this.exhibit = !!root.closest('.panel-hero, .panel-shop')
    root.replaceChildren(this.renderer.domElement)
    this.resize()
    delete this.renderer.domElement.dataset.realm
    this.lastTrack = undefined
    this.pressure = 0
    this.shake = 0
    this.shock = 0
    this.fov = 58
    this.cameraYaw = 0
    this.cameraRoll = 0
    this.cameraTarget.set(0, 1, -10)
  }
  private resize() {
    if (!this.root?.isConnected) return
    const { clientWidth: w, clientHeight: h } = this.root
    if (!w || !h) return
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
    const quality =
        Math.min(devicePixelRatio, this.low ? 0.8 : 1.5, Math.sqrt((this.low ? 650000 : 1950000) / (w * h))) *
        this.scale,
      // Keep preview canvases large enough for the live-WebGL contract even
      // when a small panel is rendered through software WebGL.
      minimum = Math.max(204 / w, 84 / h)
    this.renderer.setPixelRatio(Math.max(quality, minimum))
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
    // The DOM contributes a clean gradient only. Sun, starfield, ridges and
    // clouds are real Three.js meshes so camera yaw and forward motion create
    // depth parallax instead of a painted wallpaper effect.
    if (this.root) {
      const [zenith, horizon] = r.sky
      this.root.style.background = `linear-gradient(180deg, ${zenith} 0%, ${horizon} 52%, ${r.fog.color} 100%)`
    }
    this.setDepthRealm(r)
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
  private setDepthRealm(r: Run['realm']) {
    if (this.depthRealm === r.index) return
    this.depthRealm = r.index
    while (this.depth.children.length) {
      const child = this.depth.children.pop()!
      child.traverse((node) => {
        const mesh = node as T.Mesh
        if (mesh.geometry) mesh.geometry.dispose()
        const material = mesh.material as T.Material | T.Material[] | undefined
        if (Array.isArray(material)) material.forEach((m) => m.dispose())
        else material?.dispose()
      })
    }
    const accent = new T.Color(r.accent)
    const haze = new T.Color(r.fog.color)
    const distant = new T.Color(r.stone).lerp(haze, 0.62)
    const basic = (color: T.ColorRepresentation, opacity = 1) =>
      new T.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity > 0.8 })
    const sun = new T.Mesh(new T.SphereGeometry(4.6, 24, 16), basic(r.chapter >= 6 ? r.accent : '#ffe8a6'))
    sun.position.set(13, 14, -74)
    this.depth.add(sun)
    for (let i = 0; i < 4; i++) {
      const ring = new T.Mesh(new T.TorusGeometry(6.3 + i * 1.2, 0.055 + i * 0.018, 8, 96), basic(accent, 0.34 - i * 0.045))
      ring.position.set(13, 14, -74 - i * 0.14)
      ring.rotation.z = -0.18 + i * 0.12
      this.depth.add(ring)
    }
    const starPositions: number[] = []
    const rnd = (n: number) => {
      const x = Math.sin(n * 91.17 + r.index * 17.3) * 43758.5453
      return x - Math.floor(x)
    }
    for (let i = 0; i < 380; i++) {
      starPositions.push(rnd(i) * 100 - 50, 5 + rnd(i + 3) * 33, -18 - rnd(i + 7) * 180)
    }
    const starGeo = new T.BufferGeometry()
    starGeo.setAttribute('position', new T.Float32BufferAttribute(starPositions, 3))
    const stars = new T.Points(starGeo, new T.PointsMaterial({ color: r.chapter >= 6 ? accent : '#d9f3ff', size: 0.18, transparent: true, opacity: r.chapter >= 6 ? 0.95 : 0.42, sizeAttenuation: true, depthWrite: false }))
    stars.frustumCulled = false
    this.depth.add(stars)
    // Layered cones and floating islands form a volumetric horizon. They are
    // repeated along the route so the silhouette remains spatial during turns.
    for (let layer = 0; layer < 3; layer++) {
      const z = -42 - layer * 55
      for (let i = 0; i < 13; i++) {
        const side = i % 2 ? 1 : -1
        const x = side * (7 + (i % 6) * 2.6)
        const mountain = new T.Mesh(new T.ConeGeometry(3.2 + (i % 3) * 1.1, 8 + (i % 4) * 2.8, 7), basic(distant.clone().lerp(haze, layer * 0.15), 0.88))
        mountain.position.set(x, 1.8 + (i % 3) * 0.35, z - (i % 4) * 3)
        mountain.scale.x = 1.35
        this.depth.add(mountain)
      }
      for (const side of [-1, 1]) {
        const island = new T.Mesh(new T.ConeGeometry(2.5, 4.5, 7), basic(r.stone, 0.94))
        island.position.set(side * (12 + layer * 2), 7 - layer * 1.4, z - 17)
        island.rotation.x = Math.PI
        this.depth.add(island)
        const crown = new T.Mesh(new T.SphereGeometry(2.7, 12, 7), basic(r.foliage, 0.6))
        crown.position.set(side * (12 + layer * 2), 9 - layer * 1.4, z - 17)
        crown.scale.set(1.25, 0.24, 1.05)
        this.depth.add(crown)
      }
    }
    // Transparent cloud volumes sit at different depths and catch the realm
    // light without becoming a flat painted band.
    for (let i = 0; i < 14; i++) {
      const cloud = new T.Mesh(new T.SphereGeometry(2.4 + (i % 3) * 1.2, 12, 8), basic(i % 2 ? r.fog.color : '#e8f6f2', 0.075))
      cloud.position.set((rnd(i + 80) - 0.5) * 38, -0.5 + rnd(i + 81) * 7, -22 - rnd(i + 82) * 135)
      cloud.scale.set(2.8, 0.35, 1.45)
      this.depth.add(cloud)
    }
    // A distant processional temple gives the eye a destination and varies
    // with each realm through its stone and accent materials.
    for (let i = 0; i < 7; i++) {
      const tower = new T.Mesh(new T.BoxGeometry(1.3 + (i % 2) * 0.8, 5 + (i % 3) * 2, 1.25), basic(r.stone, 0.74))
      tower.position.set((i - 3) * 4.4, 2.4 + (i % 3), -58 - (i % 2) * 15)
      this.depth.add(tower)
      const cap = new T.Mesh(new T.ConeGeometry(1.1, 2, 4), basic(accent, 0.7))
      cap.position.set(tower.position.x, tower.position.y + tower.scale.y * 0.5 + 1, tower.position.z)
      this.depth.add(cap)
    }
  }

  feedback(run: Run, signal: Signal) {
    const { x, y, progress: s } = run
    if (signal === 'coin' || signal === 'rain')
      this.glints.burst(x, y + 1, -s, GOLD, signal === 'rain' ? 12 : 5)
    if (signal === 'step') this.glints.burst(x, 0.05, -s + 0.22, '#d9c39c', 3)
    if (signal === 'jump') this.glints.burst(x, 0.08, -s + 0.2, '#f3e6bd', 7)
    if (signal === 'slide') this.glints.burst(x, 0.08, -s + 0.16, '#d89062', 9)
    if (signal === 'move') this.glints.burst(x, 0.22, -s + 0.12, PALE, 3)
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
    const desiredYaw = (PI / 4) * ((1 - end) * direction - (1 - start) * run.previous)
    // Temple Run's turn is a camera-and-body arc. Keep a separate inertial yaw
    // so crossing a stretch boundary never snaps the view back to zero.
    const yawRate = run.atTurn ? 10 : 7
    this.cameraYaw += (desiredYaw - this.cameraYaw) * (1 - Math.exp(-dt * yawRate))
    const laneError = run.x - run.lane * 2.25
    const bank = T.MathUtils.clamp(-laneError * 0.042 - (desiredYaw - this.cameraYaw) * 0.14, -0.14, 0.14)
    this.cameraRoll += (bank - this.cameraRoll) * (1 - Math.exp(-dt * 9))
    const yaw = this.cameraYaw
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
      this.cameraPosition.set(
        shift - Math.sin(yaw) * back + jitter,
        height + jitter,
        z + Math.cos(yaw) * back,
      )
      this.camera.position.lerp(this.cameraPosition, 1 - Math.exp(-dt * 12))
      this.cameraTarget.set(x * 0.62 + Math.sin(yaw) * 10, 1 + run.y * 0.36, z - Math.cos(yaw) * 10)
      this.camera.lookAt(this.cameraTarget)
      this.camera.rotateZ(-0.1 * Math.sin(yaw) + this.cameraRoll)
    }
    this.renderer.render(this.scene, this.camera)
    const canvas = this.renderer.domElement
    if (canvas.dataset.realm !== run.realm.id) canvas.dataset.realm = run.realm.id
  }
}
