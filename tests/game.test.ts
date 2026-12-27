import { describe, it, expect, vi, afterEach } from 'vitest'
import { Run } from '../src/game/run'
import { newProfile, readProfile, claim, purchase, save, SAVE_KEY, refreshDay } from '../src/game/profile'
import { maxLevel, powers, price, strength } from '../src/data/items'
import { TRACK_LENGTH, REALMS_PER_CHAPTER, chapterLength, CHAPTERS } from '../src/data/chapters'
import { REALMS } from '../src/data/realms'
import { isHazard, type Entity, type Lane } from '../src/game/track'

function testRun(...entities: Entity[]) {
  const run = new Run(newProfile(), { start: 0, challenge: false, seed: 5 })
  run.track.entities = entities
  return run
}
const block = (s: number): Entity => ({ s, kind: 'pillar', lane: 0 })

describe('movement and guardian', () => {
  it('limits lateral travel to three lanes and smoothly follows the target', () => {
    const g = testRun()
    g.control('right')
    g.control('right')
    g.advance(0.04)
    expect(g.lane).toBe(1)
    expect(g.x).toBeGreaterThan(0)
    expect(g.x).toBeLessThan(2.25)
    g.advance(0.45)
    expect(g.x).toBeCloseTo(2.25, 2)
    g.control('left')
    g.control('left')
    g.control('left')
    expect(g.lane).toBe(-1)
  })
  it('jumps a gap, blocks mid-air jumps, and slides under a gate', () => {
    const g = testRun(
      { kind: 'gap', lane: 0, s: 6, wide: true },
      { kind: 'gate', lane: 0, s: 20, wide: true },
    )
    g.control('jump')
    g.advance(0.35)
    g.control('jump')
    expect(g.jumps).toBe(1)
    g.advance(0.75)
    g.control('slide')
    g.advance(0.5)
    expect(g.result).toBe('running')
    expect(g.threatened).toBe(0)
    expect(g.y).toBe(0)
    expect(g.sliding).toBeGreaterThan(0)
  })
  it('moves the guardian closer on a mistake and catches a repeat offender', () => {
    const g = testRun(block(3), block(24))
    g.advance(0.46)
    expect(g.close).toBe(true)
    g.advance(2)
    expect(g.result).toBe('caught')
    const end = g.distance
    g.advance(2)
    expect(g.distance).toBe(end)
  })
  it('turns left or right only inside the prompt and records exploration', () => {
    const g = testRun()
    g.control('left')
    expect(g.selected).toBe(0)
    g.distance = TRACK_LENGTH - 6
    g.control('right')
    g.advance(0.5)
    expect(g.previous).toBe(1)
    expect(g.turns).toBe(1)
    expect(g.section).toBe(1)
    expect(g.profile.unlocked).toEqual([0, 1])
    g.track.turn = 0
    g.distance = 2 * TRACK_LENGTH - 8
    g.control('left')
    g.advance(0.6)
    expect(g.previous).toBe(-1)
    expect(g.turns).toBe(2)
  })
  it('penalizes a wrong turn and wraps the final endless realm', () => {
    const g = new Run(newProfile(), { start: REALMS.length - 1, challenge: false, seed: 1 })
    g.distance = TRACK_LENGTH - 2
    g.control('left')
    g.advance(0.4)
    expect(g.threatened).toBeGreaterThan(0)
    expect(g.realm.index).toBe(0)
    expect(g.turns).toBe(0)
  })
  it('activates boost and spring pads only on contact', () => {
    const g = testRun({ kind: 'boost', lane: 0, s: 2 }, { kind: 'spring', lane: 0, s: 8 })
    g.advance(0.61)
    expect(g.speed).toBeGreaterThan(17)
    expect(g.airborne).toBe(true)
  })
  it('uses bounded substeps so low and high frame rates agree', () => {
    const a = testRun(block(28)),
      b = testRun(block(28))
    a.advance(3)
    for (let i = 0; i < 270; i++) b.advance(1 / 90)
    expect(a.distance).toBeCloseTo(b.distance, 5)
    expect(a.threatened).toBeCloseTo(b.threatened, 5)
  })
})
describe('relics', () => {
  it('attracts off-lane coins and counts the combo', () => {
    const g = testRun(...Array.from({ length: 11 }, (_, i): Entity => ({ kind: 'coin', s: 3 + i, lane: 1 })))
    g.pickup('magnet')
    g.advance(0.55)
    expect(g.coins).toEqual(11)
    expect(g.multiplier).toBe(2)
    g.advance(2.5)
    expect(g.combo).toBe(0)
  })
  it('spends a shield exactly once before the next collision', () => {
    const g = testRun(block(3), block(40))
    g.pickup('shield')
    g.advance(0.4)
    expect(g.active('shield')).toBe(false)
    expect(g.safe).toBe(true)
    g.advance(2.6)
    expect(g.close).toBe(true)
  })
  it.each(['phase', 'rocket'] as const)('%s ignores an obstacle and turns automatically', (power) => {
    const g = testRun(block(127))
    g.distance = 124
    g.pickup(power)
    g.advance(1.6)
    expect(g.turns).toBe(1)
    expect(g.close).toBe(false)
    if (power === 'rocket') {
      expect(g.y).toBeGreaterThan(2)
      expect(g.speed).toBeGreaterThan(24)
    }
  })
  it('applies time dilation, jump boots, double score and streak protection', () => {
    const g = testRun(),
      plain = testRun()
    g.pickup('double')
    g.pickup('streak')
    g.pickup('slow')
    g.pickup('boots')
    g.control('jump')
    plain.control('jump')
    g.advance(0.45)
    plain.advance(0.45)
    expect(g.y).toBeGreaterThan(plain.y)
    expect(g.speed).toBeLessThan(plain.speed)
    expect(g.multiplier).toBe(6)
    g.advance(10)
    expect(g.multiplier).toBe(1)
  })
  it('gold rain awards the upgraded amount and shock shatters only nearby barriers', () => {
    const g = testRun(block(36), block(91))
    g.profile.levels.luck = 3
    g.pickup('luck')
    g.pickup('shock')
    g.advance(2)
    expect(g.coins).toBe(strength('luck', 3))
    expect(g.track.entities.map((e) => !!e.shattered)).toEqual([true, false])
  })
  it('takes a pickup on the correct lane, spends charged energy and recharges it', () => {
    const g = testRun({ s: 3, kind: 'item', lane: 0, power: 'phase' }, block(17))
    g.control('skill')
    expect(g.energy).toBe(0)
    g.advance(0.5)
    expect(g.active('phase')).toBe(true)
    expect(g.items).toBe(1)
    expect(g.energy).toBeGreaterThan(0)
  })
  it('gives a guardian hero a shield and augments timed powers for the priestess', () => {
    const p = newProfile(),
      options = { start: 0, challenge: false, seed: 2 }
    p.hero = 1
    expect(new Run(p, options).active('shield')).toBe(true)
    p.hero = 2
    const g = new Run(p, options)
    g.pickup('magnet')
    expect(g.duration.magnet).toBeCloseTo(strength('magnet', 1) * 1.3)
  })
})

describe('save, rewards, purchases', () => {
  afterEach(() => vi.unstubAllGlobals())
  it('credits a run once across pause, pagehide and finish checkpoints', () => {
    const g = testRun({ s: 2, lane: 0, kind: 'coin' })
    g.advance(0.5)
    g.checkpoint()
    g.advance(1)
    g.checkpoint()
    g.checkpoint()
    expect(g.profile.coins).toBe(1)
    expect(g.profile.stats.runs).toBe(1)
    expect(g.profile.best).toBe(Math.floor(g.score))
    expect(g.profile.stats.distance).toBe(Math.floor(g.distance))
  })
  it('rejects insufficient funds, prevents duplicate unlock costs and caps all levels', () => {
    const p = newProfile()
    expect(purchase(p, 'hero', 1)).toBe(false)
    p.coins = 50000
    expect(purchase(p, 'hero', 1)).toBe(true)
    const balance = p.coins
    purchase(p, 'hero', 1)
    expect(p.coins).toBe(balance)
    expect(purchase(p, 'skin', 2)).toBe(true)
    expect(p.skin).toBe(2)
    expect(purchase(p, 'talent', 0)).toBe(true)
    expect(p.talents[0]).toBe(2)
    for (const [i, id] of powers.entries()) {
      for (let l = 1; l < maxLevel; l++) {
        const prev = p.coins
        expect(purchase(p, 'power', i)).toBe(true)
        expect(p.coins).toBe(prev - price(l))
        expect(p.levels[id]).toBe(l + 1)
      }
      expect(purchase(p, 'power', i)).toBe(false)
    }
  })
  it('resets only daily claims on local date change', () => {
    const p = newProfile()
    p.daily.runs = 2
    p.stats.distance = 500
    expect(claim(p, 0)).toBe(true)
    expect(claim(p, 0)).toBe(false)
    expect(claim(p, 3)).toBe(true)
    p.day = '1998-1-1'
    refreshDay(p)
    expect(p.daily.runs).toBe(0)
    expect(claim(p, 3)).toBe(false)
    p.daily.runs = 1
    expect(claim(p, 0)).toBe(true)
  })
  it('round-trips a real save and recovers from bad or inaccessible storage', () => {
    const storage = new Map<string, string>()
    vi.stubGlobal('localStorage', { getItem: storage.get.bind(storage), setItem: storage.set.bind(storage) })
    const p = newProfile()
    p.coins = 357
    p.completed = [0]
    p.unlocked = [0, 1]
    p.levels.shield = 3
    expect(save(p)).toBe(true)
    expect(readProfile()).toEqual(p)
    storage.set(SAVE_KEY, '{')
    expect(readProfile()).toEqual(p)
    storage.set(SAVE_KEY + '.backup', '{')
    expect(readProfile()).toEqual(newProfile())
    storage.set(SAVE_KEY, '{"coins":-20,"hero":7,"owned":[7],"unlocked":[-1,0,0,420],"levels":{"slow":444}}')
    expect(readProfile()).toEqual(newProfile())
    vi.stubGlobal('localStorage', undefined)
    expect(save(p)).toBe(false)
    expect(readProfile()).toEqual(newProfile())
  })
})

// Input-only playthrough, using the same controls as a human. No invulnerability
// flag or direct mutation of position, pickups, distance, or run statistics.
function pilot(g: Run) {
  if (g.atTurn) {
    g.control(g.track.turn === -1 ? 'left' : 'right')
    return
  }
  const ahead = g.track.entities.filter((e) => !e.spent && e.s >= g.progress)
  const next = ahead.find((e) => isHazard(e))
  const eta = next ? (next.s - g.progress) / g.speed : Infinity
  const item = ahead.find((e) => e.kind === 'item' && e.s - g.progress < 14)
  let target: Lane = item?.lane ?? 0
  if (next && eta < 1.1 && ['pillar', 'rock', 'platform'].includes(next.kind)) {
    const sameRow = ahead.filter((e) => e.s === next.s && isHazard(e))
    target =
      next.kind === 'platform' ? -1 : ([0, -1, 1] as Lane[]).find((l) => sameRow.every((e) => e.lane !== l))!
  }
  if (g.lane !== target) g.control(g.lane < target ? 'right' : 'left')
  if (next && eta < 0.47 && eta > 0.36) {
    if (['gate', 'fire', 'pendulum'].includes(next.kind)) g.control('slide')
    else if (['gap', 'hurdle', 'platform'].includes(next.kind)) g.control('jump')
  }
  if (eta > 1.56 && g.objective < g.chapter.target) {
    if (g.chapter.objective === 'slides' && g.sliding === 0) g.control('slide')
    if (g.chapter.objective === 'jumps') g.control('jump')
  }
  if ((g.close || g.track.boss) && !g.safe && g.energy === 100 && eta < 0.75) g.control('skill')
}

describe('chapter completion', () => {
  it.each(CHAPTERS.map((c, i) => [i, c.name] as const))(
    'chapter %i %s is winnable with ordinary controls',
    (chapter) => {
      const start = chapter * REALMS_PER_CHAPTER,
        p = newProfile()
      const g = new Run(p, { start, challenge: true, seed: 153 + start })
      for (let i = 0; i < 60 * 180 && g.result === 'running'; i++) {
        pilot(g)
        g.advance(1 / 60)
      }
      g.checkpoint()
      expect(
        g.result,
        JSON.stringify({ at: g.distance, cause: g.cause, objective: g.objective, target: g.chapter.target }),
      ).toBe('won')
      expect(g.distance).toBe(chapterLength)
      expect(p.completed).toContain(chapter)
      expect(g.reward).toBeGreaterThan(0)
      expect(p.coins).toBe(g.coins + g.reward)
      expect(g.track.boss).toBe(true)
    },
  )
})

describe('long runs, branches and chapter outcomes', () => {
  it('traverses all 110 realms and loops in endless mode using real input', () => {
    const g = new Run(newProfile(), { start: 0, challenge: false, seed: 731 })
    for (let i = 0; i < 60 * 1200 && g.result === 'running' && g.section < REALMS.length; i++) {
      pilot(g)
      g.advance(1 / 60)
    }
    expect(g.result, JSON.stringify({ section: g.section, cause: g.cause, distance: g.distance })).toBe(
      'running',
    )
    expect(g.section).toBe(REALMS.length)
    expect(g.realm.index).toBe(0)
    expect(g.profile.unlocked).toHaveLength(REALMS.length)
  })
  it('keeps the selected direction and branches into different tracks', () => {
    const options = { start: 0, challenge: false, seed: 236 }
    const a = new Run(newProfile(), options),
      b = new Run(newProfile(), options)
    for (const g of [a, b]) {
      g.track.turn = 0
      g.distance = TRACK_LENGTH - 3
      g.control(g === a ? 'left' : 'right')
      g.advance(0.38)
    }
    expect(a.previous).toBe(-1)
    expect(b.previous).toBe(1)
    expect(a.track.entities).not.toEqual(b.track.entities)
  })
  it('does not count a missed goal as a win or grant the first-clear bonus twice', () => {
    const profile = newProfile()
    function finishLine(coins: number) {
      const run = new Run(profile, { challenge: true, start: 0, seed: 153 })
      run.section = REALMS_PER_CHAPTER - 1
      run.distance = chapterLength - 1
      run.track.boss = true
      run.coins = coins
      run.advance(0.18)
      return run
    }
    expect(finishLine(0).result).toBe('short')
    expect(profile.completed).toEqual([])
    expect(finishLine(50).reward).toBeGreaterThan(0)
    expect(finishLine(50).reward).toBe(0)
    expect(profile.completed).toEqual([0])
  })
})

describe('play review regressions', () => {
  it.each(['hurdle', 'gap', 'gate', 'fire'] as const)(
    'an immediate or delayed response to the %s cue works',
    (kind) => {
      for (const speed of ['normal', 'slow', 'boost'] as const) {
        for (const delay of [0, 0.28, 0.45]) {
          const g = testRun({ kind, s: 31, lane: 0, wide: true })
          if (speed !== 'normal') g.duration[speed] = 4
          while (!g.actionHint && g.distance < 31) g.advance(1 / 60)
          expect(g.actionHint?.kind).toBe(kind)
          g.advance(delay)
          g.control(kind === 'hurdle' || kind === 'gap' ? 'jump' : 'slide')
          g.advance(1)
          expect(g.threatened).toBe(0)
        }
      }
    },
  )
  it('stops directing the player to change lanes once their target is clear', () => {
    const g = testRun(block(12))
    expect(g.actionHint).toBeDefined()
    g.control('left')
    expect(g.actionHint).toBeUndefined()
  })
  it('queues only landing-adjacent jumps and cancels the queue on slide', () => {
    for (const slide of [true, false]) {
      const g = testRun()
      g.control('jump')
      g.advance(0.83)
      g.control('jump')
      expect(g.jumps).toBe(1)
      if (slide) g.control('slide')
      g.advance(0.13)
      expect(g.jumps).toBe(slide ? 1 : 2)
    }
  })
  it('does not count a countdown exit or reward it', () => {
    const g = testRun()
    g.checkpoint()
    expect(g.profile.daily.runs).toBe(0)
    expect(claim(g.profile, 0)).toBe(false)
    g.advance(0.2)
    g.checkpoint()
    g.checkpoint()
    expect(g.profile.daily.runs).toBe(1)
  })
  it('improves shock beyond the last obstacle without exceeding the cap', () => {
    for (let level = 1; level <= 5; level++) {
      const g = testRun()
      g.energy = 0
      g.profile.levels.shock = level
      g.pickup('shock')
      expect(g.energy).toBe(12 * (level - 1))
      g.energy = 99
      g.pickup('shock')
      expect(g.energy).toBeLessThanOrEqual(100)
    }
  })
})

it('does not unlock an atlas destination before movement', () => {
  const g = new Run(newProfile(), { start: 66, challenge: false, seed: 123 })
  g.checkpoint()
  expect(g.profile.unlocked).toEqual([0])
  g.advance(0.05)
  expect(g.profile.unlocked).toEqual([0, 66])
})
