import { describe, it, expect } from 'vitest'
import { CHAPTERS, REALMS_PER_CHAPTER, TRACK_LENGTH } from '../src/data/chapters'
import { REALMS, chapterRealms, scenery } from '../src/data/realms'
import { powers } from '../src/data/items'
import { hazards, isHazard, makeTrack, TURN_ZONE } from '../src/game/track'

describe('百界注册表', () => {
  it('has 100+ reachable realms and unique stable IDs and bilingual names', () => {
    expect(REALMS.length).toBeGreaterThanOrEqual(100)
    expect(CHAPTERS).toHaveLength(10)
    expect(REALMS).toHaveLength(CHAPTERS.length * REALMS_PER_CHAPTER)
    for (const key of ['id', 'name', 'en', 'story'] as const)
      expect(new Set(REALMS.map((r) => r[key])).size).toBe(REALMS.length)
    expect(new Set(REALMS.map((r) => [r.decor, r.paving, r.particles].join('|'))).size).toBe(REALMS.length)
    expect(new Set(REALMS.flatMap((r) => r.decor))).toEqual(new Set(scenery))
    expect(new Set(REALMS.map((r) => r.paving)).size).toBe(11)
    expect(new Set(REALMS.map((r) => r.particles)).size).toBeGreaterThanOrEqual(12)
  })
  it.each(REALMS)(
    '$id $en contains complete story, lighting, fog, weather, material and scenery data',
    (r) => {
      expect(r.id).toMatch(/^realm-\d{3}$/)
      expect(REALMS[r.index]).toBe(r)
      expect(r.chapter).toBe(Math.floor(r.index / REALMS_PER_CHAPTER))
      expect(r.name).toMatch(/[\u4e00-\u9fff]/)
      expect(r.en).toMatch(/^[A-Z]/)
      expect(r.story.length).toBeGreaterThan(10)
      expect(r.sky).toHaveLength(2)
      for (const color of [...r.sky, r.fog.color, r.keyLight, r.ambient, r.stone, r.foliage, r.accent])
        expect(color).toMatch(/^#[0-9a-f]{6}$/i)
      expect(r.fog.near).toBeGreaterThan(0)
      expect(r.fog.far).toBeGreaterThan(r.fog.near)
      expect(r.height).toBeGreaterThan(0)
      expect(r.spacing).toBeGreaterThan(0)
      expect(r.decor).toHaveLength(2)
      r.decor.forEach((type) => expect(scenery).toContain(type))
      expect(r.decor[0]).not.toBe(r.decor[1])
      expect(r.particles).toBeTruthy()
      expect(r.paving).toBeTruthy()
    },
  )
  it('orders each chapter with a unique boss and goal', () => {
    expect(new Set(CHAPTERS.map((c) => c.boss)).size).toBe(CHAPTERS.length)
    CHAPTERS.forEach((c, i) => {
      const list = chapterRealms(i)
      expect(list).toHaveLength(REALMS_PER_CHAPTER)
      expect(c.story.length).toBeGreaterThan(18)
      expect(c.ending.length).toBeGreaterThan(18)
      expect(c.target).toBeGreaterThan(0)
      list.forEach((r, section) =>
        expect(makeTrack(r.index, 53, section, true).boss).toBe(section === list.length - 1),
      )
    })
  })
})

describe('procedural track generator', () => {
  it('is repeatable and reserves a safe window for each turn', () => {
    const kinds = new Set(),
      loot = new Set(),
      turns = new Set()
    for (const r of REALMS) {
      const section = r.index % REALMS_PER_CHAPTER
      const track = makeTrack(r.index, 47, section, true)
      expect(makeTrack(r.index, 47, section, true)).toEqual(track)
      turns.add(track.turn)
      let last = 0
      for (const e of track.entities) {
        kinds.add(e.kind)
        if (e.power) loot.add(e.power)
        if (e.s < last || e.s >= TRACK_LENGTH || Math.abs(e.lane) > 1)
          throw new Error('invalid entity in ' + r.id)
        if (isHazard(e)) expect(e.s).toBeLessThan(TRACK_LENGTH - TURN_ZONE)
        last = e.s
      }
    }
    expect(loot).toEqual(new Set(powers))
    expect(turns).toEqual(new Set([-1, 0, 1]))
    expect(kinds).toEqual(new Set([...hazards, 'boost', 'spring', 'coin', 'item']))
  })
})

it('varies the tempo away from the tutorial without crowding two required actions', () => {
  const layouts = new Set()
  for (let i = 0; i < 1100; i++) {
    const { entities } = makeTrack(i % 110, 277 + i, i % 11, false)
    const rows = [...new Set(entities.filter(isHazard).map((e) => e.s))]
    layouts.add(rows.join())
    expect(rows.at(-1)!).toBeLessThan(TRACK_LENGTH - TURN_ZONE)
    for (let j = 1; j < rows.length; j++) expect(rows[j] - rows[j - 1]).toBeGreaterThanOrEqual(22)
  }
  expect(layouts.size).toBeGreaterThanOrEqual(6)
})
