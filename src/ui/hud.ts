import { chapterLength, objectives, pad, TRACK_LENGTH } from '../data/chapters'
import { items, powers } from '../data/items'
import { advice, type Hazard } from '../game/track'
import type { Run, Signal } from '../game/run'
import { format, round } from './home'
import { coin, icon } from './icons'

const effectIcons = Object.fromEntries(powers.map((id) => [id, icon(items[id].icon, 21)]))
const compact = (n: number) => (n < 1000000 ? format(n) : Math.floor(n / 100000) / 10 + 'M')

export const gameShell = () => `<div class="stage">
 <div class="world"></div><div class="speed-lines"></div><div class="danger"></div>
 <div class="hud">
  <div class="meters"><strong id="score">0</strong><div>${coin}<b id="cash">0</b><span></span><b id="meters">0 m</b></div></div>
  <div class="where"><b id="where"></b><div class="progress"><i></i></div><small id="goal"></small></div>
  <div class="run-tools">${round('pause', 'Pause', '暂停')}</div>
  <div id="combo"></div><div id="effects"></div>
  <div id="realm-intro"></div><div id="hint"></div><div id="feedback"></div>
  <button id="skill" data-action="skill" aria-label="冲击波"><span>${icon('Zap', 31)}</span><b>冲击波</b></button>
  <div id="pursuit"></div><div id="ready"></div>
 </div><div id="overlay"></div>
</div>`

export class Hud {
  private stage = document.querySelector<HTMLElement>('.stage')!
  private lastRegion = -1
  private lastBanner = ''
  private messageUntil = 0
  private introUntil = 0
  private lastEffects = ''
  private lastGoal = ''
  private lastCombo = ''
  private lastPursuit = ''
  private el = (id: string) => document.getElementById(id)!
  private write = (id: string, value: string) => {
    const el = this.el(id)
    if (el.textContent !== value) el.textContent = value
  }
  cue(value: string) {
    this.write('ready', value)
  }
  feedback(g: Run, s: Signal, detail?: string) {
    if (s === 'hurt' || s === 'shield')
      this.stage.animate([{ filter: 'sepia(1) brightness(1.5)' }, { filter: 'none' }], { duration: 340 })
    let text = ''
    if (s === 'item') text = items[detail as keyof typeof items].name
    if (s === 'shield') text = '护盾抵挡'
    if (s === 'hurt') text = '魔像逼近！'
    if (s === 'shock') text = '冲击波释放'
    if (s === 'boost') text = '疾速加成'
    if (s === 'spring') text = '弹簧起跳'
    if (s === 'coin' && g.combo % 10 === 0) text = g.combo + ' 连击'
    if (!text) return
    if (s === 'hurt') {
      this.el('feedback').hidden = true
      this.messageUntil = 0
      return
    }
    const el = this.el('feedback')
    el.textContent = text
    el.hidden = false
    this.messageUntil = g.time + 1.23
    el.animate(
      [
        { opacity: 0, transform: 'translateY(10px)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 124 },
    )
  }
  update(g: Run) {
    const r = g.realm,
      challenge = g.options.challenge
    const combo = g.combo > 1 ? `<small>COMBO</small> ${g.combo} <b>×${g.multiplier}</b>` : ''
    if (this.lastCombo !== combo) {
      this.el('combo').innerHTML = combo
      this.lastCombo = combo
    }
    this.write('score', compact(g.score))
    this.write('cash', compact(g.coins))
    this.write('meters', compact(g.distance) + ' m')
    this.stage.classList.toggle('fast', g.speed > 21 || g.flying)
    this.stage.classList.toggle('alarm', g.close)
    if (this.lastRegion !== g.section) {
      this.lastRegion = g.section
      this.write('where', pad(r.index + 1) + ' · ' + r.name)
      this.el('realm-intro').innerHTML =
        `<small>${g.track.boss ? '首领追逐 · ' + g.chapter.boss : g.chapter.name + '　 /　' + r.en}</small><b>${r.name}</b><span>${r.story}</span>`
      this.introUntil = g.time + (g.section === 0 ? 2.1 : 2.4)
    }
    const width = challenge ? g.distance / chapterLength : g.progress / TRACK_LENGTH
    this.stage.querySelector<HTMLElement>('.where i')!.style.transform = 'scaleX(' + width + ')'
    const goal = challenge
      ? `${objectives[g.chapter.objective]}　${g.objective} / ${g.chapter.target}　·　${chapterLength} m`
      : ''
    if (this.lastGoal !== goal) {
      this.write('goal', goal)
      this.lastGoal = goal
    }
    const effects = powers
      .filter((id) => g.active(id))
      .map(
        (id) =>
          `<div style="color:${items[id].color}">${effectIcons[id]}<span>${items[id].name}${id === 'shield' ? '' : ' ' + Math.ceil(g.duration[id]!) + 's'}</span></div>`,
      )
      .join('')
    if (effects !== this.lastEffects) {
      this.el('effects').innerHTML = effects
      this.lastEffects = effects
    }
    const skill = this.el('skill')
    skill.style.setProperty('--energy', g.energy * 3.6 + 'deg')
    skill.classList.toggle('charged', g.energy >= 100)
    const pursuit = g.track.boss
      ? '首领追逐 · ' + g.chapter.boss
      : g.threatened > 0
        ? '魔像逼近　' + Math.ceil(g.threatened) + 's'
        : ''
    if (pursuit !== this.lastPursuit) {
      this.write('pursuit', pursuit)
      this.lastPursuit = pursuit
    }
    let banner = ''
    if (g.atTurn) {
      const d = g.track.turn
      const correct = g.selected && (!d || d === g.selected)
      const label = correct
        ? g.selected === 1
          ? '右转已确认'
          : '左转已确认'
        : d === 0
          ? '岔路 · 选择方向'
          : d === 1
            ? '向右转'
            : '向左转'
      banner = `<div class="direction ${correct ? 'ack' : ''}"><span class="turn-glyph">${d <= 0 ? icon('ArrowLeft', 22) : ''}${d >= 0 ? icon('ArrowRight', 22) : ''}</span><span>${label}</span><i aria-hidden="true"></i></div>`
    } else if (!g.safe) {
      const hazard = g.actionHint
      if (hazard) {
        const k = hazard.kind as Hazard
        const symbol = ['gate', 'fire', 'pendulum'].includes(k)
          ? 'ArrowDown'
          : ['rock', 'pillar'].includes(k)
            ? 'MoveHorizontal'
            : 'ArrowUp'
        banner = `<div>${icon(symbol, 22)}${advice[k]}</div>`
      }
    }
    if (banner !== this.lastBanner) {
      this.el('hint').innerHTML = banner
      this.lastBanner = banner
    }
    this.el('realm-intro').hidden = g.time >= this.introUntil || !!banner || g.combo > 1
    this.el('feedback').hidden = g.time > this.messageUntil
  }
}
