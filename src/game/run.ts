import { CHAPTERS, chapterLength, TRACK_LENGTH, type Objective } from '../data/chapters'
import { REALMS } from '../data/realms'
import { shockCharge, strength, type Power } from '../data/items'
import { refreshDay, type Profile } from './profile'
import {
  entityX,
  isHazard,
  LANE,
  makeTrack,
  TURN_ZONE,
  type Direction,
  type Entity,
  type Hazard,
  type Lane,
  type Stretch,
} from './track'

export type Control = 'left' | 'right' | 'jump' | 'slide' | 'skill'
export type Signal =
  | 'coin'
  | 'jump'
  | 'slide'
  | 'move'
  | 'shock'
  | 'item'
  | 'hurt'
  | 'shield'
  | 'scene'
  | 'turn'
  | 'warn'
  | 'clear'
  | 'fail'
  | 'step'
  | 'boost'
  | 'spring'
  | 'rain'
export type Effect = Power | 'guard' | 'boost'
export type Result = 'running' | 'caught' | 'won' | 'short'
export interface RunOptions {
  start: number
  challenge: boolean
  seed: number
}
type EventSink = (signal: Signal, detail?: string) => void

export class Run {
  time = 0
  distance = 0
  section = 0
  speed = 14
  x = 0
  lane: Lane = 0
  y = 0
  vy = 0
  sliding = 0
  duration: Partial<Record<Effect, number>> = {}
  energy = 100
  score = 0
  coins = 0
  combo = 0
  peak = 0
  items = 0
  turns = 0
  jumps = 0
  slides = 0
  threatened = 0
  comboTime = 0
  selected: Lane = 0
  previous: Direction = 1
  private jumpBuffer = 0
  private branchSeed = 0
  result: Result = 'running'
  cause: Hazard | 'turn' | null = null
  track: Stretch
  private warning = false
  private foot = 0
  private goldCount = 0
  private rainCount = 0
  private rainTime = 0
  private credited = { coins: 0, distance: 0, items: 0, turns: 0, runs: 0 }
  reward = 0
  newRecord = false
  constructor(
    readonly profile: Profile,
    readonly options: RunOptions,
    private emit: EventSink = () => {},
  ) {
    this.track = this.makeStretch()
    if (profile.hero === 1) this.duration.shield = Infinity
  }
  get progress() {
    return this.distance - this.section * TRACK_LENGTH
  }
  get left() {
    return TRACK_LENGTH - this.progress
  }
  get realm() {
    return REALMS[this.track.index]
  }
  get chapter() {
    return CHAPTERS[this.realm.chapter]
  }
  get objective() {
    const stat: Objective = this.chapter.objective
    return Math.floor(stat === 'combo' ? this.peak : this[stat])
  }
  get atTurn() {
    return this.left <= TURN_ZONE && !this.track.boss
  }
  get close() {
    return this.threatened > 0 || this.track.boss
  }
  get airborne() {
    return this.y > 0 || this.vy > 0
  }
  get flying() {
    return this.active('rocket')
  }
  get safe() {
    return this.active('phase') || this.flying || this.active('guard')
  }
  get multiplier() {
    return (
      Math.max(1 + Math.min(4, Math.floor(this.combo / 10)), this.active('streak') ? 3 : 1) *
      (this.active('double') ? 2 : 1)
    )
  }
  get actionHint() {
    // An imperative cue should be safe to follow as soon as it appears.
    // Estimate travel through the end of a slow/boost instead of extrapolating it.
    const modifier = this.active('slow') ? 'slow' : this.active('boost') ? 'boost' : undefined
    const scale = modifier === 'slow' ? 0.57 : modifier === 'boost' ? 1.31 : 1
    const modifierTime = modifier ? this.duration[modifier]! : 0
    return this.track.entities.find((e) => {
      if (e.spent || !isHazard(e) || e.s < this.progress) return false
      const changeLane = e.kind === 'pillar' || e.kind === 'rock'
      if (changeLane && e.lane !== this.lane) return false
      const window = changeLane ? 1.12 : 0.68
      const modified = Math.min(window, modifierTime)
      const reach = this.speed * (modified + (window - modified) / scale)
      return e.s - this.progress <= reach + 0.55
    })
  }
  active(p: Effect) {
    return (this.duration[p] ?? 0) > 0
  }
  value(p: Power) {
    return strength(p, this.profile.levels[p])
  }
  private makeStretch() {
    const index = (this.options.start + this.section) % REALMS.length
    return makeTrack(index, this.options.seed, this.section, this.options.challenge, this.branchSeed)
  }
  private discover() {
    const unlocked = this.profile.unlocked
    if (!unlocked.includes(this.track.index)) unlocked.push(this.track.index)
  }
  control(key: Control) {
    if (this.result !== 'running') return
    if (key === 'left' || key === 'right') {
      const direction = key === 'left' ? -1 : 1
      if (this.atTurn) {
        this.selected = direction
        this.emit('turn')
        return
      }
      if (this.lane === direction) return
      this.lane = (this.lane + direction) as Lane
      this.emit('move')
    }
    if (key === 'jump' && !this.flying) {
      if (this.airborne) {
        if (this.vy < 0) this.jumpBuffer = 0.12
        return
      }
      this.jumpBuffer = 0
      this.vy = this.active('boots') ? 13.5 : 10.4
      this.sliding = 0
      this.jumps++
      this.emit('jump')
    }
    if (key === 'slide' && this.sliding < 0.12 && !this.flying) {
      this.jumpBuffer = 0
      this.vy = -20
      this.sliding = 0.9
      this.slides++
      this.emit('slide')
    }
    if (key === 'skill' && this.energy >= 100) {
      this.energy = 0
      this.duration.guard = 2.1
      this.threatened = 0
      this.blast(44)
    }
  }
  private points(v: number) {
    this.score += v * this.multiplier
  }
  private charge(energy: number) {
    this.energy = Math.min(
      100,
      this.energy + energy * (this.profile.hero === 0 ? 1.25 : 1) * (1 + (this.profile.talents[1] - 1) * 0.1),
    )
  }
  private collect(goldRain = false) {
    this.goldCount++
    this.coins += this.profile.hero === 3 && this.goldCount % 4 === 0 ? 2 : 1
    this.combo++
    this.peak = Math.max(this.peak, this.combo)
    this.comboTime = 2.15
    this.points(18)
    this.charge(2.4)
    this.emit(goldRain ? 'rain' : 'coin')
  }
  private blast(range: number) {
    for (const e of this.track.entities)
      if (!e.spent && e.s >= this.progress - 1 && e.s <= this.progress + range && isHazard(e)) {
        e.spent = true
        e.shattered = true
        this.points(90)
      }
    this.emit('shock')
  }
  pickup(power: Power) {
    this.items++
    const value = this.value(power)
    if (power === 'shield') this.duration.shield = Infinity
    else if (power === 'shock') {
      this.blast(value)
      this.energy = Math.min(100, this.energy + shockCharge(this.profile.levels.shock))
    } else if (power === 'luck') this.rainCount += value
    else this.duration[power] = value * (this.profile.hero === 2 ? 1.3 : 1)
    if (power === 'rocket' || power === 'phase') this.threatened = 0
    if (power === 'rocket') this.sliding = 0
    this.points(100)
    this.emit('item', power)
  }
  private hit(cause: Hazard | 'turn') {
    if (this.safe) return
    if (this.active('shield')) {
      delete this.duration.shield
      this.duration.guard = this.value('shield')
      this.emit('shield')
      return
    }
    if (!this.active('streak')) this.combo = 0
    if (this.close) {
      this.result = 'caught'
      this.cause = cause
      this.emit('fail')
      return
    }
    this.threatened = 9 - (this.profile.talents[2] - 1) * 0.8
    this.duration.guard = 1
    this.emit('hurt', cause)
  }
  private interact(e: Entity, dt: number) {
    if (e.spent) return
    const z = e.s - this.progress
    const ex = entityX(e, this.time)
    const dx = Math.abs(ex - this.x)
    if (e.kind === 'coin') {
      const magnetic = this.active('magnet') || this.flying
      if (
        !e.pull &&
        z >= -0.6 &&
        ((magnetic && z < 13) || (z < 3.2 && dx < 1.03 && Math.abs(this.y + 0.9 - (e.y ?? 1)) < 1.58))
      ) {
        e.pull = { x: ex, y: e.y ?? 1, z, t: 0 }
      }
      if (e.pull) {
        e.pull.t += dt * (magnetic ? 3.4 : 7.5)
        if (e.pull.t >= 1) {
          e.spent = true
          this.collect()
        }
      } else if (z < -0.6) e.spent = true
      return
    }
    if (z < -1) {
      e.spent = true
      return
    }
    if (z > 0.55) return
    e.spent = true
    if (e.kind === 'item') {
      if (dx < 1.32 || this.flying) this.pickup(e.power!)
      return
    }
    if (e.kind === 'spring' || e.kind === 'boost') {
      if (dx > 1.1 || this.y > 1) return
      if (e.kind === 'spring') {
        this.vy = 14.2
        this.sliding = 0
      } else this.duration.boost = 3
      this.emit(e.kind)
      return
    }
    const sliding = this.sliding > 0 && this.y < 0.42
    let contact = e.wide || dx < (e.kind === 'rock' ? 1.23 : 1.06)
    switch (e.kind) {
      case 'gate':
      case 'fire':
      case 'pendulum':
        contact = contact && !sliding
        break
      case 'gap':
        contact = contact && this.y < 0.34
        break
      case 'hurdle':
        contact = contact && this.y < 0.84
        break
      case 'platform':
        // Land on a shuttle or vault past it.
        if (this.y > 0.72 && contact) {
          this.vy = 7
          contact = false
        }
        break
      case 'rock':
        contact = contact && this.y < 1.75
        break
    }
    if (contact && !this.safe) this.hit(e.kind)
    else {
      this.points(45)
      this.charge(5)
    }
  }
  private crossBoundary() {
    if (this.track.boss) {
      this.distance = chapterLength
      const won = this.objective >= this.chapter.target
      this.result = won ? 'won' : 'short'
      if (won && !this.profile.completed.includes(this.realm.chapter)) {
        this.profile.completed.push(this.realm.chapter)
        this.reward = 125 + this.realm.chapter * 25
        this.profile.coins += this.reward
      }
      this.emit(won ? 'clear' : 'fail')
      return
    }
    const correct = this.selected !== 0 && (!this.track.turn || this.selected === this.track.turn)
    if (!correct && !this.safe) this.hit('turn')
    if (this.result !== 'running') return
    if (correct || this.flying || this.active('phase')) {
      this.turns++
      this.points(140)
    }
    this.previous = this.track.turn || this.selected || 1
    if (!this.track.turn) this.branchSeed = this.previous === 1 ? 391 : 683
    this.section++
    this.selected = 0
    this.lane = 0
    this.x = 0
    this.warning = false
    this.track = this.makeStretch()
    this.discover()
    this.emit('scene')
  }
  /** Bounded substeps keep a rocket from tunnelling through coins on a slow GPU. */
  advance(seconds: number) {
    while (seconds > 1e-8 && this.result === 'running') {
      const dt = Math.min(seconds, 1 / 90)
      this.step(dt)
      seconds -= dt
    }
  }
  private step(dt: number) {
    if (this.distance === 0) this.discover()
    this.time += dt
    for (const p of Object.keys(this.duration) as Effect[]) {
      const remaining = this.duration[p]! - dt
      if (remaining > 0) this.duration[p] = remaining
      else delete this.duration[p]
    }
    this.sliding = Math.max(0, this.sliding - dt)
    this.threatened = Math.max(0, this.threatened - dt)
    if (!this.active('streak') && (this.comboTime -= dt) <= 0) this.combo = 0
    if (this.rainCount > 0 && (this.rainTime -= dt) <= 0) {
      this.rainTime = 0.075
      this.rainCount--
      this.collect(true)
    }
    const base = Math.min(
      20,
      14 + this.distance / 320 + (this.options.challenge ? this.realm.chapter * 0.32 : 0),
    )
    this.speed = base * (this.flying ? 1.88 : this.active('slow') ? 0.57 : this.active('boost') ? 1.31 : 1)
    const distance = this.speed * dt
    this.distance += distance
    this.points(distance * (8 + 0.4 * (this.profile.talents[0] - 1)))
    this.charge(dt * 1.4)
    this.x += (LANE * this.lane - this.x) * (1 - Math.exp(-dt * 15))
    if (this.flying) {
      this.y += (3.2 - this.y) * (1 - Math.exp(-dt * 8))
      this.vy = 0
    } else {
      this.vy -= 23 * dt
      this.y = Math.max(0, this.y + this.vy * dt)
      if (!this.y && this.vy < 0) this.vy = 0
    }
    if (this.jumpBuffer > 0) {
      this.jumpBuffer = Math.max(0, this.jumpBuffer - dt)
      if (!this.airborne && this.jumpBuffer > 0) this.control('jump')
    }
    this.foot -= distance
    if (this.foot <= 0 && !this.airborne && !this.sliding) {
      this.foot = 3.4
      this.emit('step')
    }
    for (const e of this.track.entities) {
      if (e.s - this.progress > 14) break
      this.interact(e, dt)
      if (this.result !== 'running') return
    }
    if (this.atTurn && !this.warning) {
      this.warning = true
      this.emit('warn')
    }
    if (this.left <= 0) this.crossBoundary()
  }
  /** Commit only the delta since the last checkpoint, even if pagehide follows a finish. */
  checkpoint() {
    const p = this.profile
    refreshDay(p)
    const totals = {
      coins: this.coins,
      distance: Math.floor(this.distance),
      items: this.items,
      turns: this.turns,
      runs: this.distance > 0 ? 1 : 0,
    }
    p.coins += totals.coins - this.credited.coins
    for (const stats of [p.stats, p.daily]) {
      for (const key of Object.keys(totals) as (keyof typeof totals)[])
        stats[key] += totals[key] - this.credited[key]
      stats.combo = Math.max(stats.combo, this.peak)
      stats.chapters = p.completed.length
    }
    this.credited = totals
    if (this.score > p.best && Math.floor(this.score) > p.best) {
      this.newRecord = true
      p.best = Math.floor(this.score)
    }
  }
}
