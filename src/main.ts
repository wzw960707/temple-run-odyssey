import '@fontsource/cinzel/latin-600.css'
import './style.css'
import './ui/panels.css'
import './ui/hud.css'
import { paintTitle } from './ui/panorama'
import { paints } from './ui/icons'
import { home } from './ui/home'
import { finish, panel, pause, prologue, chapterOpen, type Panel, type Screen } from './ui/panels'
import { gameShell, Hud } from './ui/hud'
import {
  claim,
  purchase,
  readProfile,
  refreshDay,
  save,
  taskInfo,
  tasks,
  type Purchase,
} from './game/profile'
import { Sound } from './game/audio'
import { Run, type Control, type RunOptions } from './game/run'
import { powers } from './data/items'
import { REALMS } from './data/realms'
import { CHAPTERS, REALMS_PER_CHAPTER } from './data/chapters'
import type { World } from './render/world'

const art = document.querySelector<HTMLElement>('#art')!
const app = document.querySelector<HTMLElement>('#app')!
const notice = document.querySelector<HTMLElement>('#notice')!
document.body.insertAdjacentHTML('afterbegin', paints)
paintTitle(art)

const p = readProfile()
const sound = new Sound(p)
let screen: Screen = 'home'
let selected = 0,
  frame = 0,
  lastFrame = 0,
  ready = 0,
  noticeTimer = 0,
  version = 0
let run: Run | undefined, world: World | undefined, hud: Hud | undefined
let pending: RunOptions
let pointer: { x: number; y: number; id: number } | undefined

function toast(text: string) {
  notice.textContent = text
  notice.classList.add('visible')
  clearTimeout(noticeTimer)
  noticeTimer = window.setTimeout(() => notice.classList.remove('visible'), 2000)
}
function persist() {
  const saved = save(p)
  let warning = document.getElementById('storage-warning')
  if (saved) warning?.remove()
  else if (!warning) {
    warning = document.createElement('div')
    warning.id = 'storage-warning'
    warning.setAttribute('role', 'alert')
    warning.textContent = '无法写入存档，进度仅在本页有效'
    document.body.append(warning)
  }
}
function commit() {
  run?.checkpoint()
  persist()
}
function reset() {
  cancelAnimationFrame(frame)
  sound.stop()
  version++
  if (run) {
    commit()
    run = undefined
  }
  pointer = undefined
  hud = undefined
  art.hidden = false
}
function show(screenName: 'home' | Panel, index = 0, keepScroll = false) {
  const scroll = keepScroll ? (document.querySelector('.inside')?.scrollTop ?? 0) : 0
  reset()
  refreshDay(p)
  screen = screenName
  selected = index
  app.innerHTML =
    screen === 'home'
      ? home(
          p.best,
          p.coins,
          !p.sound,
          tasks.some((_, i) => taskInfo(p, i).daily && taskInfo(p, i).ready),
          tasks.some((_, i) => !taskInfo(p, i).daily && taskInfo(p, i).ready),
        )
      : panel(p, screen, selected)
  if (keepScroll) app.querySelector('.inside')!.scrollTop = scroll
  if (screen === 'chapters')
    app.querySelector('.chapter-list .active')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  if (screen === 'atlas' || screen === 'chapters' || screen === 'shop' || screen === 'hero')
    void preview(screen, index)
}
async function mount() {
  const stamp = version
  const target = app.querySelector<HTMLElement>('.world')!
  target.innerHTML = '<span>星门开启中…</span>'
  try {
    const renderer = await import('./render/world')
    if (stamp !== version) return
    world ??= new renderer.World()
    world.mount(target, p.low)
    return world
  } catch (error) {
    console.error(error)
    toast('无法启动 3D 画面，请使用支持 WebGL 2 的浏览器')
    if (screen === 'play') show('home')
  }
}
async function preview(mode: 'atlas' | 'chapters' | 'shop' | 'hero', index: number) {
  const stamp = version
  const renderer = await mount()
  if (!renderer) return
  const realm = mode === 'chapters' ? index * REALMS_PER_CHAPTER : mode === 'atlas' ? index : 0
  const demo = new Run({ ...p, unlocked: [] }, { start: realm, challenge: false, seed: 124 })
  sound.arm()
  sound.setMode('explore')
  sound.setScene(demo.realm.chapter, demo.realm.index)
  sound.start()
  if (mode === 'shop') demo.track.entities = [{ kind: 'item', power: powers[index], s: 8, lane: 0 }]
  if (mode === 'hero') demo.track.entities = []
  const start = performance.now()
  let prev = 0
  function draw(now: number) {
    if (screen !== mode || stamp !== version) return
    if (now - prev > 42) {
      demo.time = (now - start) / 1000
      renderer!.draw(demo, Math.min(0.1, (now - prev) / 1000), mode)
      prev = now
    }
    frame = requestAnimationFrame(draw)
  }
  frame = requestAnimationFrame(draw)
}
function choose(start = 0, challenge = false) {
  pending = { start, challenge, seed: challenge ? 153 + start : Math.floor(Math.random() * 1e6) }
  if (!p.storySeen) {
    reset()
    screen = 'prologue'
    app.innerHTML = prologue()
  } else void startGame()
}
async function startGame() {
  reset()
  screen = 'play'
  art.hidden = true
  app.innerHTML = gameShell()
  const renderer = await mount()
  if (!renderer) return
  p.storySeen = true
  hud = new Hud()
  sound.setMode('run')
  run = new Run(p, pending, (s, detail) => {
    const g = run!
    sound.play(s, g.combo)
    renderer.feedback(g, s)
    hud!.feedback(g, s, detail)
    if (s === 'scene') commit()
    if (p.shake && s === 'hurt') navigator.vibrate?.(70)
  })
  persist()
  sound.setScene(run.realm.chapter, run.realm.index)
  hud.update(run)
  renderer.draw(run, 0)
  resume(1.55)
}
function resume(wait: number) {
  if (!run) return
  screen = 'play'
  document.getElementById('overlay')!.innerHTML = ''
  ready = wait
  lastFrame = performance.now()
  sound.start()
  cancelAnimationFrame(frame)
  frame = requestAnimationFrame(loop)
}
function loop(now: number) {
  if (!run || !hud || !world || screen !== 'play') return
  const dt = Math.min(0.1, Math.max(0, (now - lastFrame) / 1000))
  lastFrame = now
  if (ready > 0) {
    ready = Math.max(0, ready - dt)
    hud.cue(ready > 0.4 ? String(Math.ceil((ready - 0.4) * 2)) : ready > 0 ? '奔跑！' : '')
  } else run.advance(dt)
  sound.tension = run.close || run.flying ? 1 : Math.min(0.84, (run.speed - 14) / 8)
  sound.setScene(run.realm.chapter, run.realm.index)
  sound.setMode(run.close ? 'pursuit' : run.flying || run.active('boost') || run.combo >= 12 ? 'boost' : 'run')
  world.draw(run, dt)
  hud.update(run)
  if (run.result !== 'running') {
    screen = 'finish'
    sound.stop()
    commit()
    document.getElementById('overlay')!.innerHTML = finish(run)
    return
  }
  frame = requestAnimationFrame(loop)
}
function stop() {
  if (screen !== 'play' || !run) return
  cancelAnimationFrame(frame)
  sound.stop()
  screen = 'pause'
  pointer = undefined
  commit()
  document.getElementById('overlay')!.innerHTML = pause(p)
}
function input(key: Control) {
  if (screen === 'play' && run && ready <= 0.4) run.control(key)
}
const panels: Panel[] = ['hero', 'shop', 'atlas', 'trophy', 'quests', 'guide', 'settings', 'chapters']
function act(command: string) {
  const [a, b, c] = command.split(':')
  const i = Number(b)
  if (panels.includes(a as Panel)) {
    const chapter = CHAPTERS.findIndex((_, idx) => !p.completed.includes(idx))
    show(a as Panel, a === 'chapters' ? (chapter < 0 ? 9 : chapter) : 0)
    return
  }
  switch (a) {
    case 'home':
      show('home')
      break
    case 'audio':
      p.sound = !p.sound
      persist()
      sound.update()
      if (screen === 'pause') document.getElementById('overlay')!.innerHTML = pause(p)
      else show('home')
      break
    case 'toggle': {
      const key = b as 'music' | 'sound' | 'shake' | 'low'
      p[key] = !p[key]
      persist()
      sound.update()
      show('settings', 0, true)
      break
    }
    case 'select':
      if (screen === 'chapters' || screen === 'atlas' || screen === 'shop') show(screen, i)
      break
    case 'next':
    case 'prev':
      show('atlas', (selected + (a === 'next' ? 1 : -1) + REALMS.length) % REALMS.length)
      break
    case 'claim':
      if (claim(p, i)) {
        sound.play('coin', 8)
        persist()
        show(screen as Panel, selected, true)
        toast('奖励已领取')
      } else if (screen === 'quests') show('quests', 0, true)
      break
    case 'purchase':
      if (purchase(p, b as Purchase, Number(c))) {
        persist()
        show(screen as Panel, selected, true)
        sound.play('item')
      } else toast('金币不足，奔跑或完成任务获得金币')
      break
    case 'endless':
      choose()
      break
    case 'travel':
      choose(i)
      break
    case 'challenge':
      if (chapterOpen(p, i)) choose(i * REALMS_PER_CHAPTER, true)
      break
    case 'nextChapter':
      show('chapters', run!.realm.chapter + 1)
      break
    case 'begin':
    case 'retry':
      void startGame()
      break
    case 'pause':
      stop()
      break
    case 'resume':
      resume(1.16)
      break
    case 'skill':
      input('skill')
      break
  }
}
app.addEventListener('click', (e) => {
  const button = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-action]')
  if (!button || button.disabled) return
  sound.arm()
  sound.play('click')
  act(button.dataset.action!)
})
app.addEventListener('change', (e) => {
  const select = e.target as HTMLSelectElement
  if (select.id === 'era') show('atlas', Number(select.value) * REALMS_PER_CHAPTER)
})
const keys: Record<string, Control> = {
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
  KeyW: 'jump',
  ArrowUp: 'jump',
  KeyS: 'slide',
  ArrowDown: 'slide',
  Space: 'skill',
}
window.addEventListener('keydown', (e) => {
  if (e.repeat || e.altKey || e.ctrlKey || e.metaKey) return
  if (e.code === 'Escape' || (e.code === 'KeyP' && run)) {
    if (screen === 'play') stop()
    else if (screen === 'pause') resume(1.16)
    else show('home')
    return
  }
  if (
    screen === 'atlas' &&
    e.target !== document.querySelector('#era') &&
    ['ArrowLeft', 'ArrowRight'].includes(e.code)
  ) {
    act(e.code === 'ArrowLeft' ? 'prev' : 'next')
    return
  }
  if (screen === 'play' && keys[e.code]) {
    e.preventDefault()
    input(keys[e.code])
    return
  }
  if ((e.code === 'Enter' || e.code === 'Space') && (e.target === document.body || screen === 'prologue')) {
    e.preventDefault()
    sound.arm()
    if (screen === 'home') choose()
    else if (screen === 'prologue') void startGame()
    else if (screen === 'pause') resume(1.16)
    else if (screen === 'finish') void startGame()
  }
})
app.addEventListener('pointerdown', (e) => {
  if (pointer || screen !== 'play' || !e.isPrimary || (e.target as HTMLElement).closest('button')) return
  pointer = { x: e.clientX, y: e.clientY, id: e.pointerId }
  app.setPointerCapture(e.pointerId)
})
function swipe(e: PointerEvent) {
  if (pointer?.id !== e.pointerId) return
  const dx = e.clientX - pointer.x,
    dy = e.clientY - pointer.y
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return
  input(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'slide' : 'jump')
  pointer = undefined
}
app.addEventListener('pointermove', swipe)
app.addEventListener('pointerup', (e) => {
  if (pointer?.id !== e.pointerId) return
  swipe(e)
  pointer = undefined
})
app.addEventListener('pointercancel', (e) => {
  if (pointer?.id === e.pointerId) pointer = undefined
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stop()
  else if (screen === 'home' || screen === 'quests') show(screen, selected, true)
})
window.addEventListener('blur', stop)
window.addEventListener('pagehide', () => {
  if (run) commit()
})
show('home')
