import { describe, expect, it } from 'vitest'
import { CHAPTER_MUSIC, MUSIC_EFFECTS, MUSIC_LAYERS } from '../src/game/audio'

describe('chapter music registry', () => {
  it('declares the four voices and spatial master effects', () => {
    expect(MUSIC_LAYERS).toEqual(['atmosphere', 'bassline', 'arpeggio', 'percussion'])
    expect(MUSIC_EFFECTS).toEqual(['convolver-reverb', 'stereo-delay', 'dynamics-compressor'])
  })

  it('defines ten distinct chapter themes with four-part arrangement data', () => {
    expect(CHAPTER_MUSIC).toHaveLength(10)
    expect(new Set(CHAPTER_MUSIC.map((theme) => theme.name)).size).toBe(10)
    expect(new Set(CHAPTER_MUSIC.map((theme) => theme.bpm)).size).toBeGreaterThan(6)
    for (const theme of CHAPTER_MUSIC) {
      expect(theme.scale.length).toBeGreaterThanOrEqual(5)
      expect(theme.roots.length).toBeGreaterThanOrEqual(3)
      expect(theme.cadence.length).toBeGreaterThanOrEqual(3)
      expect(theme.cutoff).toBeGreaterThan(900)
    }
  })

  it('keeps scene themes musically varied across the full run', () => {
    const modes = new Set(CHAPTER_MUSIC.map((theme) => theme.lead))
    const pads = new Set(CHAPTER_MUSIC.map((theme) => theme.pad))
    expect(modes.size).toBeGreaterThanOrEqual(3)
    expect(pads.size).toBeGreaterThanOrEqual(3)
    expect(Math.min(...CHAPTER_MUSIC.map((theme) => theme.bpm))).toBeLessThan(90)
    expect(Math.max(...CHAPTER_MUSIC.map((theme) => theme.bpm))).toBeGreaterThan(120)
  })
})
