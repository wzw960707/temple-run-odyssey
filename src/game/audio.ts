import type { Signal } from './run'
import type { Profile } from './profile'

export type MusicMode = 'explore' | 'run' | 'boost' | 'pursuit'
export interface ChapterMusic {
  name: string
  bpm: number
  scale: number[]
  roots: number[]
  lead: OscillatorType
  bass: OscillatorType
  pad: OscillatorType
  leadVoice: string
  cadence: number[]
  cutoff: number
}

// Each chapter has its own scale, pulse, and timbral palette. The scheduler
// deliberately uses these data rather than a single global loop so a realm
// change is audible even when its colors are similar to the previous realm.
export const MUSIC_LAYERS = ['atmosphere', 'bassline', 'arpeggio', 'percussion'] as const
export const MUSIC_EFFECTS = ['convolver-reverb', 'stereo-delay', 'dynamics-compressor'] as const

export const CHAPTER_MUSIC: readonly ChapterMusic[] = [
  { name: 'dawn-pentatonic', bpm: 96, scale: [0, 2, 4, 7, 9], roots: [110, 123.47, 146.83, 98], lead: 'triangle', bass: 'sine', pad: 'sine', leadVoice: 'marimba-bamboo', cadence: [0, 4, 7, 9], cutoff: 1800 },
  { name: 'cinder-phrygian', bpm: 112, scale: [0, 1, 3, 5, 7, 8, 10], roots: [92.5, 103.83, 110, 123.47], lead: 'sawtooth', bass: 'triangle', pad: 'sawtooth', leadVoice: 'guzheng-woodblock', cadence: [0, 3, 7, 8], cutoff: 2200 },
  { name: 'frost-lydian', bpm: 88, scale: [0, 2, 4, 6, 7, 9, 11], roots: [130.81, 146.83, 164.81, 196], lead: 'sine', bass: 'triangle', pad: 'sine', leadVoice: 'ice-celesta', cadence: [0, 4, 6, 11], cutoff: 2400 },
  { name: 'sand-dorian', bpm: 104, scale: [0, 2, 3, 5, 7, 9, 10], roots: [98, 110, 123.47, 130.81], lead: 'triangle', bass: 'sawtooth', pad: 'triangle', leadVoice: 'oud-frame-drum', cadence: [0, 3, 7, 10], cutoff: 2000 },
  { name: 'iron-war', bpm: 126, scale: [0, 2, 3, 5, 7, 8, 10], roots: [82.41, 92.5, 103.83, 110], lead: 'square', bass: 'sawtooth', pad: 'sawtooth', leadVoice: 'brass-war-drum', cadence: [0, 3, 5, 8], cutoff: 2600 },
  { name: 'neon-synthwave', bpm: 118, scale: [0, 2, 4, 7, 9, 11], roots: [110, 123.47, 146.83, 164.81], lead: 'square', bass: 'sawtooth', pad: 'triangle', leadVoice: 'synthwave-arp', cadence: [0, 4, 7, 11], cutoff: 3200 },
  { name: 'abyssal-bells', bpm: 76, scale: [0, 2, 3, 7, 10], roots: [65.41, 73.42, 82.41, 98], lead: 'sine', bass: 'sine', pad: 'sine', leadVoice: 'deep-bell-sonar', cadence: [0, 3, 7, 10], cutoff: 1500 },
  { name: 'sky-harp', bpm: 100, scale: [0, 2, 4, 7, 9, 11], roots: [146.83, 164.81, 196, 220], lead: 'triangle', bass: 'sine', pad: 'sine', leadVoice: 'sky-harp', cadence: [0, 4, 7, 9], cutoff: 2800 },
  { name: 'star-epic', bpm: 108, scale: [0, 1, 3, 5, 7, 8, 10], roots: [98, 110, 130.81, 146.83], lead: 'sawtooth', bass: 'triangle', pad: 'sawtooth', leadVoice: 'cosmic-synth', cadence: [0, 3, 7, 10], cutoff: 3000 },
  { name: 'eternal-odyssey', bpm: 122, scale: [0, 2, 3, 5, 7, 9, 10], roots: [110, 123.47, 146.83, 164.81], lead: 'square', bass: 'sawtooth', pad: 'triangle', leadVoice: 'astral-choir', cadence: [0, 3, 7, 9], cutoff: 3400 },
]

const semitone = (hz: number, step: number) => hz * Math.pow(2, step / 12)

export class Sound {
  private ctx?: AudioContext
  private master?: GainNode
  private music?: GainNode
  private pad?: GainNode
  private bass?: GainNode
  private melody?: GainNode
  private percussion?: GainNode
  private reverb?: ConvolverNode
  private delay?: DelayNode
  private padFilter?: BiquadFilterNode
  private melodyFilter?: BiquadFilterNode
  private buffer?: AudioBuffer
  private scheduler?: number
  private next = 0
  private tick = 0
  private theme = -1
  private realm = -1
  private mode: MusicMode = 'explore'
  tension = 0
  chapter = 0
  constructor(private prefs: Profile) {}

  arm() {
    if (!window.AudioContext) return
    if (!this.ctx) {
      const c = (this.ctx = new AudioContext())
      this.master = c.createGain()
      this.master.connect(c.destination)
      const compressor = c.createDynamicsCompressor()
      compressor.threshold.value = -18
      compressor.knee.value = 24
      compressor.ratio.value = 5
      compressor.attack.value = 0.012
      compressor.release.value = 0.22
      compressor.connect(this.master)
      this.music = c.createGain()
      this.music.gain.value = 0.8
      // Dry signal keeps attacks clear. Parallel stereo reverb and a short
      // feedback delay give pads and marimba-like leads a physical space.
      this.music.connect(compressor)
      this.reverb = c.createConvolver()
      this.reverb.buffer = this.makeImpulse(c, 2.4, 2.8)
      const reverbWet = c.createGain()
      reverbWet.gain.value = 0.19
      this.music.connect(this.reverb)
      this.reverb.connect(reverbWet)
      reverbWet.connect(compressor)
      this.delay = c.createDelay(1.2)
      this.delay.delayTime.value = 0.23
      const delayFeedback = c.createGain()
      delayFeedback.gain.value = 0.24
      const delayWet = c.createGain()
      delayWet.gain.value = 0.13
      this.music.connect(this.delay)
      this.delay.connect(delayFeedback)
      delayFeedback.connect(this.delay)
      this.delay.connect(delayWet)
      delayWet.connect(compressor)
      this.pad = this.makeLayer(c, 0.34, 1300)
      this.bass = this.makeLayer(c, 0.46, 900)
      this.melody = this.makeLayer(c, 0.34, 2400)
      this.percussion = this.makeLayer(c, 0.3, 5200)
      this.padFilter = c.createBiquadFilter()
      this.padFilter.type = 'lowpass'
      this.padFilter.frequency.value = 1300
      this.pad!.connect(this.padFilter)
      this.padFilter.connect(this.music)
      this.melodyFilter = c.createBiquadFilter()
      this.melodyFilter.type = 'lowpass'
      this.melodyFilter.frequency.value = 2400
      this.melody!.connect(this.melodyFilter)
      this.melodyFilter.connect(this.music)
      this.bass!.connect(this.music)
      this.percussion!.connect(this.music)
      this.buffer = c.createBuffer(1, c.sampleRate * 0.7, c.sampleRate)
      const channel = this.buffer.getChannelData(0)
      for (let i = 0; i < channel.length; i++) channel[i] = Math.random() * 2 - 1
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume().catch(() => {})
    this.update()
  }

  private makeImpulse(c: AudioContext, seconds: number, decay: number) {
    const length = Math.floor(c.sampleRate * seconds)
    const impulse = c.createBuffer(2, length, c.sampleRate)
    for (let channel = 0; channel < impulse.numberOfChannels; channel++) {
      const data = impulse.getChannelData(channel)
      for (let i = 0; i < length; i++) {
        const tail = Math.pow(1 - i / length, decay)
        const shimmer = channel === 0 ? 1 : 0.82 + Math.sin(i * 0.0007) * 0.08
        data[i] = (Math.random() * 2 - 1) * tail * shimmer
      }
    }
    return impulse
  }

  private makeLayer(c: AudioContext, gain: number, cutoff: number) {
    const node = c.createGain()
    node.gain.value = gain
    const filter = c.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = cutoff
    node.connect(filter)
    return filter
  }

  /** Set a chapter and realm. Gain ramps create a click-free crossfade. */
  setScene(chapter: number, realm = chapter) {
    const next = Math.max(0, Math.min(CHAPTER_MUSIC.length - 1, chapter))
    const changed = this.theme !== next
    this.realm = realm
    this.chapter = next
    const profile = CHAPTER_MUSIC[next]
    const sceneCutoff = profile.cutoff * (0.88 + (realm % 5) * 0.06)
    if (!this.ctx) {
      this.theme = next
      return
    }
    const t = this.ctx.currentTime
    const brightness = this.mode === 'explore' ? 0.48 : this.mode === 'boost' ? 1.22 : this.mode === 'pursuit' ? 1.08 : 0.82
    this.padFilter?.frequency.setTargetAtTime(sceneCutoff * brightness * 0.54, t, 0.18)
    this.melodyFilter?.frequency.setTargetAtTime(sceneCutoff * brightness, t, 0.18)
    if (!changed) return
    this.theme = next
    this.music?.gain.cancelScheduledValues(t)
    this.music?.gain.setValueAtTime(this.music.gain.value, t)
    this.music?.gain.linearRampToValueAtTime(0.0001, t + 0.07)
    this.music?.gain.linearRampToValueAtTime(this.prefs.music ? 0.8 : 0, t + 0.65)
    this.tick = 0
  }
  setMode(mode: MusicMode) {
    this.mode = mode
    if (!this.ctx || this.theme < 0) return
    const profile = CHAPTER_MUSIC[this.theme]
    const scene = 0.88 + (this.realm % 5) * 0.06
    const brightness = mode === 'explore' ? 0.48 : mode === 'boost' ? 1.22 : mode === 'pursuit' ? 1.08 : 0.82
    const t = this.ctx.currentTime
    this.padFilter?.frequency.setTargetAtTime(profile.cutoff * scene * brightness * 0.54, t, 0.12)
    this.melodyFilter?.frequency.setTargetAtTime(profile.cutoff * scene * brightness, t, 0.12)
  }
  update() {
    if (!this.ctx) return
    this.master!.gain.setTargetAtTime(this.prefs.sound ? 0.36 : 0, this.ctx.currentTime, 0.025)
    this.music!.gain.setTargetAtTime(this.prefs.music ? 0.8 : 0, this.ctx.currentTime, 0.08)
  }

  private tone(hz: number, length: number, vol: number, type: OscillatorType = 'sine', delay = 0, end = hz, destination?: AudioNode) {
    if (!this.ctx) return
    const c = this.ctx
    const osc = c.createOscillator()
    const gain = c.createGain()
    const t = c.currentTime + delay
    osc.type = type
    osc.frequency.setValueAtTime(Math.max(1, hz), t)
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, end), t + length)
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.linearRampToValueAtTime(vol, t + Math.min(0.035, length * 0.2))
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length)
    osc.connect(gain)
    gain.connect(destination ?? this.master!)
    osc.start(t)
    osc.stop(t + length + 0.02)
  }
  private noise(length: number, cutoff: number, vol: number, delay = 0, destination?: AudioNode) {
    if (!this.ctx || !this.buffer) return
    const c = this.ctx
    const t = c.currentTime + delay
    const source = c.createBufferSource()
    const filter = c.createBiquadFilter()
    const gain = c.createGain()
    source.buffer = this.buffer
    filter.type = 'lowpass'
    filter.frequency.value = cutoff
    gain.gain.setValueAtTime(vol, t)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length)
    source.connect(filter)
    filter.connect(gain)
    gain.connect(destination ?? this.master!)
    source.start(t)
    source.stop(t + length)
  }
  play(signal: Signal | 'click', combo = 0) {
    if (!this.prefs.sound || !this.ctx) return
    const bell = (notes: number[], gap = 0.065) => notes.forEach((hz, i) => this.tone(hz, 0.48, 0.25, 'sine', gap * i))
    switch (signal) {
      case 'step': this.noise(0.107, 550, 0.24); this.tone(113, 0.08, 0.15, 'sine', 0, 62); break
      case 'coin':
      case 'rain': { const hz = 650 * Math.pow(2, Math.min(combo, 24) / 24); this.tone(hz, 0.12, 0.16); this.tone(hz * 1.5, 0.19, 0.07, 'sine', 0.028); break }
      case 'jump': case 'spring': this.tone(196, 0.29, 0.2, 'triangle', 0, signal === 'spring' ? 1060 : 660); this.noise(0.16, 1250, 0.15); break
      case 'slide': this.noise(0.41, 1330, 0.51); this.tone(194, 0.3, 0.18, 'sine', 0, 72); break
      case 'move': this.noise(0.19, 1750, 0.14); break
      case 'warn': bell([445, 660, 445], 0.11); break
      case 'turn': case 'click': this.tone(560, 0.13, 0.18, 'sine', 0, 810); break
      case 'hurt': case 'fail': this.noise(0.43, 1120, 0.86); this.tone(187, 0.47, 0.65, 'triangle', 0, 37); if (signal === 'fail') bell([330, 246, 165, 82], 0.17); break
      case 'item': case 'shield': bell([587, 880, 1174]); break
      case 'shock': case 'boost': this.noise(0.46, 2600, 0.42); this.tone(209, 0.43, 0.52, 'sine', 0, 36); break
      case 'scene': case 'clear': bell([392, 587, 740, 988, 1174], 0.093); this.noise(0.46, 2200, 0.18); break
    }
  }

  private leadTone(hz: number, length: number, vol: number, profile: ChapterMusic, delay: number) {
    const destination = this.melody
    if (!destination) return
    this.tone(hz, length, vol, profile.lead, delay, hz * 1.01, destination)
    if (profile.leadVoice.includes('marimba') || profile.leadVoice.includes('guzheng') || profile.leadVoice.includes('celesta'))
      this.tone(hz * 2, length * 0.52, vol * 0.28, 'sine', delay + 0.012, hz * 2.03, destination)
    if (profile.leadVoice.includes('harp') || profile.leadVoice.includes('oud'))
      this.tone(hz * 1.5, length * 0.7, vol * 0.2, 'triangle', delay + 0.018, hz * 1.49, destination)
    if (profile.leadVoice.includes('brass') || profile.leadVoice.includes('synth') || profile.leadVoice.includes('cosmic') || profile.leadVoice.includes('astral'))
      this.tone(hz * 0.5, length * 0.85, vol * 0.18, 'sawtooth', delay, hz * 0.48, destination)
  }

  private scheduleMusic(i: number, j: number, wait: number, profile: ChapterMusic) {
    if (!this.ctx || !this.pad || !this.bass || !this.melody || !this.percussion) return
    const root = profile.roots[Math.floor(i / 16) % profile.roots.length]
    const modeBoost = this.mode === 'boost' ? 1.22 : this.mode === 'pursuit' ? 1.1 : 1
    const bright = this.mode === 'explore' ? 0.48 : 0.78 + this.tension * 0.24
    if (j === 0) {
      for (const chord of profile.cadence) this.tone(semitone(root, chord), 2.35, 0.045, profile.pad, wait, semitone(root, chord), this.pad)
    }
    if (j % 4 === 0 || (this.mode === 'pursuit' && j % 2 === 0))
      this.tone(root * 0.5, 0.34, 0.34 * modeBoost, profile.bass, wait, root * 0.47, this.bass)
    if (j % 2 === 0 && this.mode !== 'explore') {
      const step = profile.scale[(i + j * 2 + this.realm) % profile.scale.length] + (j > 8 ? 12 : 0)
      this.leadTone(semitone(root, step), 0.32, 0.12 * bright, profile, wait)
    }
    if (this.mode === 'boost' && j % 2 === 1) {
      const step = profile.scale[(i * 2 + j) % profile.scale.length] + 12
      this.leadTone(semitone(root, step), 0.18, 0.1, profile, wait)
    }
    if ([4, 12].includes(j) || (this.mode === 'pursuit' && j % 4 === 2)) this.noise(0.13, 2400, 0.24 * modeBoost, wait, this.percussion)
    if (j % 4 === 2 || (this.mode !== 'explore' && j % 2 === 1)) this.noise(0.045, 7200, 0.075, wait, this.percussion)
  }
  start() {
    this.stop()
    if (!this.ctx) return
    if (this.theme < 0) this.setScene(this.chapter, this.chapter)
    this.tick = 0
    this.next = this.ctx.currentTime
    this.scheduler = window.setInterval(() => {
      if (!this.ctx || !this.prefs.music || !this.prefs.sound) return
      const now = this.ctx.currentTime
      const profile = CHAPTER_MUSIC[this.theme < 0 ? this.chapter : this.theme]
      if (this.next < now - 0.1) this.next = now
      const bpm = profile.bpm * (1 + ((this.realm % 5) - 2) * 0.018 + this.tension * 0.18 + (this.mode === 'pursuit' ? 0.12 : 0))
      while (this.next < now + 0.13) {
        const i = this.tick++, j = i % 16, wait = Math.max(0, this.next - now)
        this.next += 60 / bpm / 4
        this.scheduleMusic(i, j, wait, profile)
      }
    }, 35)
  }
  stop() {
    window.clearInterval(this.scheduler)
    this.scheduler = undefined
  }
}
