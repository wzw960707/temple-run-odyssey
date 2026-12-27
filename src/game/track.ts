import { powers, type Power } from '../data/items'
import { REALMS_PER_CHAPTER, TRACK_LENGTH } from '../data/chapters'
import { randomStream } from '../random'

export const LANE = 2.25
export const TURN_ZONE = 28
export type Direction = -1 | 1
export type Lane = -1 | 0 | 1
export const hazards = ['hurdle', 'gate', 'pillar', 'gap', 'rock', 'pendulum', 'platform', 'fire'] as const
export type Hazard = (typeof hazards)[number]
export type Kind = Hazard | 'coin' | 'item' | 'boost' | 'spring'
export type Entity = {
  kind: Kind
  s: number // distance from the beginning of this stretch
  lane: Lane
  /** Collision extends across all lanes */
  wide?: boolean
  power?: Power
  y?: number
  spent?: boolean
  shattered?: boolean
  pull?: { x: number; y: number; z: number; t: number }
}
export const isHazard = (e: Entity) => hazards.includes(e.kind as Hazard)
export const advice: Record<Hazard, string> = {
  hurdle: '跳过石栏',
  gate: '下滑穿过倒柱',
  pillar: '换道避开石柱',
  gap: '跳过断崖',
  rock: '换道躲避滚石',
  pendulum: '换道或下滑',
  platform: '跳上移动平台',
  fire: '下滑穿过火门',
}
// Horizontal motion and vertical lift use the same clock in physics and rendering.
export function entityX(e: Entity, t: number) {
  if (e.kind === 'pendulum') return Math.sin(t * 2.4 + e.s) * LANE * 1.12
  if (e.kind === 'platform') return Math.sin(t * 2 + e.s) * LANE
  return e.lane * LANE
}
export const fullWidth = (kind: Kind) => ['hurdle', 'gate', 'gap', 'fire'].includes(kind)
// Preserve the last decision window and leave room for a full jump at 20 m/s.
const rhythms = [
  [29, 58, 84, 107],
  [34, 64, 86, 110],
  [26, 61, 88, 111],
  [32, 56, 80, 109],
  [27, 62, 85, 112],
  [35, 65, 87, 109],
] as const
const bossPatterns: Hazard[][] = [
  ['hurdle', 'gate', 'rock', 'gap'],
  ['fire', 'gap', 'fire', 'hurdle'],
  ['rock', 'platform', 'gap', 'pendulum'],
  ['pillar', 'rock', 'pendulum', 'gate'],
  ['gate', 'fire', 'gate', 'hurdle'],
  ['platform', 'gap', 'gate', 'platform'],
  ['pendulum', 'gate', 'rock', 'fire'],
  ['pillar', 'pendulum', 'fire', 'rock'],
  ['gap', 'platform', 'hurdle', 'gap'],
  ['fire', 'pendulum', 'platform', 'gap'],
]
export interface Stretch {
  entities: Entity[]
  turn: Lane // 0 denotes a two-way junction
  boss: boolean
  index: number
}
export function makeTrack(
  index: number,
  seed: number,
  section: number,
  challenge: boolean,
  branchSeed = 0,
): Stretch {
  const rng = randomStream(seed + branchSeed + section * 941 + index * 71771)
  const pick = <T>(list: readonly T[]) => list[Math.floor(rng() * list.length)]
  const lane = () => pick([-1, 0, 1] as const)
  const boss = challenge && section === REALMS_PER_CHAPTER - 1
  const turn: Lane = boss ? 0 : section % 3 === 2 ? 0 : section === 0 ? 1 : pick([-1, 1])
  const entities: Entity[] = []
  function coins(start: number, count: number, line: Lane, arc = false) {
    for (let i = 0; i < count; i++) {
      entities.push({
        kind: 'coin',
        s: start + i * 2.45,
        lane: line,
        y: arc ? 0.92 + Math.sin((Math.PI * i) / (count - 1)) * 1.52 : 0.94,
      })
    }
  }
  const intro = section === 0 && index === 0
  coins(8, 8, 0)
  const trail = intro ? 0 : lane()
  const cycle = ((seed % powers.length) + section) % powers.length
  const power = intro ? 'magnet' : powers[cycle]
  entities.push({ kind: 'item', lane: trail, s: 45, power })
  coins(38, 3, trail)
  coins(49, 4, trail)
  function obstacle(kind: Hazard, s: number, track: Lane) {
    entities.push({ kind, s, lane: fullWidth(kind) ? 0 : track, wide: fullWidth(kind) })
  }
  const chapter = Math.floor(index / REALMS_PER_CHAPTER)
  const signature = bossPatterns[chapter]
  const rows = intro || boss ? [31, 65, 87, 109] : pick(rhythms)
  if (boss) {
    signature.forEach((kind, i) => obstacle(kind, rows[i], lane()))
  } else if (intro) {
    obstacle('hurdle', 31, 0)
    obstacle('gate', 65, 0)
    obstacle('pillar', 87, 0)
    entities.push({ kind: 'spring', s: 101, lane: -1 })
    obstacle('gap', 109, 0)
  } else {
    const [opening, second, third, final] = rows
    const kindFor = (previous?: Hazard): Hazard => {
      const pool = rng() < 0.6 ? signature : hazards
      return pick(pool.filter((kind) => kind !== previous))
    }
    const first = kindFor()
    const next = kindFor(first)
    obstacle(first, opening, lane())
    obstacle(next, second, lane())
    let last = next
    if (section % 3 === 1) entities.push({ kind: 'boost', s: third - 6, lane: 0 })
    else {
      const kind = kindFor(next),
        blocked = lane()
      last = kind
      obstacle(kind, third, blocked)
      if (section > 2 && kind === 'pillar') obstacle('rock', third, blocked === -1 ? 0 : -1)
    }
    if (section % 3 === 0 && last !== 'gap') {
      entities.push({ kind: 'spring', s: final - 9, lane: 0 })
      obstacle('gap', final, 0)
    } else obstacle(kindFor(last), final, lane())
  }
  // Gold marks the safe lane or the arc over a break in the road.
  for (const s of rows) {
    const blocks = entities.filter((e) => e.s === s)
    const obstacle = blocks[0]
    if (!obstacle) continue
    if (['hurdle', 'gap', 'platform'].includes(obstacle.kind))
      coins(s - 5, 5, intro && s === 109 ? -1 : 0, true)
    else if (obstacle.kind === 'pendulum') coins(s + 3, 4, lane())
    else if (!obstacle.wide) {
      const safe = ([-1, 0, 1] as const).filter((l) => blocks.every((b) => b.lane !== l))
      coins(s - 8, 6, pick(safe))
    } else coins(s + 3, 4, lane())
  }
  coins(TRACK_LENGTH - 23, 7, 0)
  return { entities: entities.sort((a, b) => a.s - b.s), turn, boss, index }
}
