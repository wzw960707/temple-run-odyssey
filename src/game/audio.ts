import type { Signal } from './run'
import type { Profile } from './profile'

// A small original score. The sequencer schedules against the audio clock,
// independent of rendering, and adds percussion as the guardian approaches.
export class Sound {
  private ctx?: AudioContext
  private master?: GainNode
  private music?: GainNode
  private buffer?: AudioBuffer
  private scheduler?: number
  private next = 0
  private tick = 0
  tension = 0
  chapter = 0
  constructor(private prefs: Profile) {}
  arm() {
    if (!window.AudioContext) return
    if (!this.ctx) {
      const c = (this.ctx = new AudioContext())
      this.master = c.createGain()
      this.master.connect(c.destination)
      this.music = c.createGain()
      this.music.connect(this.master)
      this.buffer = c.createBuffer(1, c.sampleRate * 0.5, c.sampleRate)
      const channel = this.buffer.getChannelData(0)
      for (let i = 0; i < channel.length; i++) channel[i] = Math.random() * 2 - 1
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume().catch(() => {})
    this.update()
  }
  update() {
    if (!this.ctx) return
    this.master!.gain.setTargetAtTime(this.prefs.sound ? 0.36 : 0, this.ctx.currentTime, 0.025)
    this.music!.gain.setTargetAtTime(this.prefs.music ? 0.46 : 0, this.ctx.currentTime, 0.045)
  }
  private tone(
    hz: number,
    length: number,
    vol: number,
    type: OscillatorType = 'sine',
    delay = 0,
    end = hz,
    music = false,
  ) {
    if (!this.ctx) return
    const c = this.ctx,
      osc = c.createOscillator(),
      gain = c.createGain(),
      t = c.currentTime + delay
    osc.type = type
    osc.frequency.setValueAtTime(hz, t)
    osc.frequency.exponentialRampToValueAtTime(end, t + length)
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.linearRampToValueAtTime(vol, t + 0.008)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length)
    osc.connect(gain)
    gain.connect((music ? this.music : this.master)!)
    osc.start(t)
    osc.stop(t + length + 0.01)
  }
  private noise(length: number, cutoff: number, vol: number, delay = 0, music = false) {
    if (!this.ctx) return
    const c = this.ctx,
      t = c.currentTime + delay
    const source = c.createBufferSource(),
      filter = c.createBiquadFilter(),
      gain = c.createGain()
    source.buffer = this.buffer!
    filter.type = 'lowpass'
    filter.frequency.value = cutoff
    gain.gain.setValueAtTime(vol, t)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length)
    source.connect(filter)
    filter.connect(gain)
    gain.connect((music ? this.music : this.master)!)
    source.start(t)
    source.stop(t + length)
  }
  play(signal: Signal | 'click', combo = 0) {
    if (!this.prefs.sound || !this.ctx) return
    const bell = (notes: number[], gap = 0.065) =>
      notes.forEach((hz, i) => this.tone(hz, 0.48, 0.25, 'sine', gap * i))
    switch (signal) {
      case 'step':
        this.noise(0.107, 550, 0.24)
        this.tone(113, 0.08, 0.15, 'sine', 0, 62)
        break
      case 'coin':
      case 'rain': {
        const hz = 650 * Math.pow(2, Math.min(combo, 24) / 24)
        this.tone(hz, 0.12, 0.16)
        this.tone(hz * 1.5, 0.19, 0.07, 'sine', 0.028)
        break
      }
      case 'jump':
      case 'spring':
        this.tone(196, 0.29, 0.2, 'triangle', 0, signal === 'spring' ? 1060 : 660)
        this.noise(0.16, 1250, 0.15)
        break
      case 'slide':
        this.noise(0.41, 1330, 0.51)
        this.tone(194, 0.3, 0.18, 'sine', 0, 72)
        break
      case 'move':
        this.noise(0.19, 1750, 0.14)
        break
      case 'warn':
        bell([445, 660, 445], 0.11)
        break
      case 'turn':
      case 'click':
        this.tone(560, 0.13, 0.18, 'sine', 0, 810)
        break
      case 'hurt':
      case 'fail':
        this.noise(0.43, 1120, 0.86)
        this.tone(187, 0.47, 0.65, 'triangle', 0, 37)
        if (signal === 'fail') bell([330, 246, 165, 82], 0.17)
        break
      case 'item':
      case 'shield':
        bell([587, 880, 1174])
        break
      case 'shock':
      case 'boost':
        this.noise(0.46, 2600, 0.42)
        this.tone(209, 0.43, 0.52, 'sine', 0, 36)
        break
      case 'scene':
      case 'clear':
        bell([392, 587, 740, 988, 1174], 0.093)
        this.noise(0.46, 2200, 0.18)
        break
    }
  }
  start() {
    this.stop()
    if (!this.ctx) return
    this.tick = 0
    this.next = this.ctx.currentTime
    this.scheduler = window.setInterval(() => {
      if (!this.ctx) return
      const now = this.ctx.currentTime
      if (this.next < now - 0.1) this.next = now
      while (this.next < now + 0.13) {
        const i = this.tick++,
          j = i % 16,
          wait = Math.max(0, this.next - now)
        this.next += 15 / (108 + 27 * this.tension)
        if (!this.prefs.music || !this.prefs.sound) continue
        const root = [110, 130.81, 98, 146.83][(Math.floor(i / 16) + this.chapter) % 4]
        if (j % 4 === 0 || (this.tension > 0.65 && j === 11))
          this.tone(144, 0.32, 0.78, 'sine', wait, 39, true)
        if ([4, 12].includes(j)) this.noise(0.16, 2230, 0.49, wait, true)
        if (j % 4 === 2 || (this.tension > 0.4 && j % 2)) this.noise(0.055, 7600, 0.107, wait, true)
        if ([0, 6, 8, 13].includes(j))
          this.tone(root * (j === 6 ? 1.5 : 1), 0.51, 0.46, 'triangle', wait, root, true)
        if (j === 0)
          for (const n of [1, 1.5, 2, 3]) this.tone(root * n, 2.1, 0.104, 'sine', wait, root * n, true)
        if ([2, 5, 10, 14].includes(j)) {
          const note = [3, 4, 6, 4.5, 5, 3, 4.5][(i + this.chapter * 3) % 7]
          this.tone(root * note, 0.47, 0.18, 'sine', wait, root * note, true)
        }
      }
    }, 45)
  }
  stop() {
    window.clearInterval(this.scheduler)
    this.scheduler = undefined
  }
}
