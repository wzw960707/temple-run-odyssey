import { CHAPTERS, ENDING, PROLOGUE, chapterLength, objectives, pad } from '../data/chapters'
import { heroes, items, maxLevel, powers, price, shockCharge, skins, strength, talents } from '../data/items'
import { REALMS, chapterRealms } from '../data/realms'
import { taskInfo, tasks, type Profile } from '../game/profile'
import type { Run } from '../game/run'
import { advice } from '../game/track'
import { actionButton, format, round } from './home'
import { coin, glyph, icon, type Icon } from './icons'

export type Panel = 'hero' | 'shop' | 'atlas' | 'quests' | 'trophy' | 'settings' | 'guide' | 'chapters'
export type Screen = Panel | 'home' | 'prologue' | 'play' | 'pause' | 'finish'
const titles: Record<Panel, [string, string]> = {
  hero: ['探险家', 'EXPLORERS'],
  shop: ['秘宝商店', 'RELICS'],
  atlas: ['百界图鉴', 'ATLAS'],
  quests: ['每日任务', 'DAILY'],
  trophy: ['成就', 'MILESTONES'],
  settings: ['设置', 'SETTINGS'],
  guide: ['操作指南', 'CONTROLS'],
  chapters: ['章节挑战', 'CHAPTERS'],
}
type Toggle = 'sound' | 'music' | 'shake' | 'low'
const switches: [Toggle, string, string, Icon][] = [
  ['sound', '游戏声音', '所有音效与音乐', 'Volume2'],
  ['music', '动态音乐', '随速度与追逐变化的节奏', 'Wind'],
  ['shake', '震动反馈', '碰撞时的镜头震动与设备振动', 'MoveHorizontal'],
  ['low', '省电模式', '降低画面分辨率，适合较慢的设备', 'MoonStar'],
]
const balance = (p: Profile) => `<div class="balance">${coin}${format(p.coins)}</div>`
const buy = (action: string, label: string, cost = 0, disabled = false) =>
  `<button class="buy" data-action="${action}" ${disabled ? 'disabled' : ''}>${cost ? coin + format(cost) : ''}${label}</button>`
const back = () => round('home', 'X', '返回主菜单')
const summary = (kind: Panel, p: Profile) =>
  `<header class="panel-head"><h2>${titles[kind][0]}</h2><span>${titles[kind][1]}</span>${balance(p)}${back()}</header>`
export const guideKeys = () =>
  `<div class="keylist">${[
    ['← →', 'A / D', '换道或在路口转向', '左右滑动'],
    ['↑', 'W', '跳跃，跨越石栏和断崖', '上滑'],
    ['↓', 'S', '下滑，穿过倒柱与火门', '下滑'],
    ['Space', '', '释放冲击波', '点技能'],
    ['Esc', 'P', '暂停或继续', '点暂停'],
  ]
    .map(
      ([key, alt, text, touch]) =>
        `<div><span><kbd>${key}</kbd> ${alt}</span><strong>${text}</strong><span>${touch}</span></div>`,
    )
    .join('')}</div>`

function guide() {
  return `${guideKeys()}<div class="prose">
  <h3>夺回明日</h3><p>${PROLOGUE}</p>
  <h3>逃亡法则</h3>
  <p>路口前 28 米出现转向提示，此时左右键用于确认转向。岔路两边都可以走。普通石柱必须换道，摆锤可以下滑躲避，跳上移动平台会弹起。青色加速，绿色弹跳。</p>
  <p>第一次失误会引来魔像，趁它逼近时再失误便会被捕。首领段从一开始就处于追逐状态。积攒金币和躲过机关可以充能，冲击波震碎前方障碍并暂时保护你。</p>
  <p>每 10 连击增加一档倍率，最高 ×5，可与双倍积分叠加。图鉴中能从任意一界开始无尽模式。章节挑战需要按顺序通关。</p>
  </div>`
}
function settings(p: Profile) {
  return (
    switches
      .map(
        ([key, text, sub, ic]) =>
          `<button class="option" data-action="toggle:${key}" aria-pressed="${p[key]}">${icon(ic)}<div><h3>${text}</h3><small>${sub}</small></div><i></i></button>`,
      )
      .join('') + '<p class="minor">进度自动保存于当前浏览器</p>'
  )
}
function missions(p: Profile, daily: boolean) {
  return (
    `<p class="minor">${daily ? '每天本地时间零点更新' : '永久里程碑 · 每项可领取一次'}</p>` +
    tasks
      .map((_, i) => {
        const t = taskInfo(p, i)
        if (t.daily !== daily) return ''
        const metric = {
          runs: '开始奔跑',
          coins: '收集金币',
          turns: '正确转向',
          distance: '累计米数',
          items: '拾取秘宝',
          combo: '最高连击',
          chapters: '通关章节',
        }[t.stat]
        return `<article class="task">${icon(t.claimed ? 'Check' : daily ? 'ScrollText' : 'Award', 32)}
       <div><h3>${t.name}</h3><small>${metric}　${format(Math.min(t.count, t.target))} / ${format(t.target)}</small>
       <div class="progress"><i style="width:${Math.min(100, (t.count / t.target) * 100)}%"></i></div></div>
       ${buy('claim:' + i, t.claimed ? '已领取' : t.ready ? '领取' : '', t.claimed ? 0 : t.reward, !t.ready)}</article>`
      })
      .join('')
  )
}
function exhibit(content: string) {
  return `<div class="exhibit"><div class="world" aria-hidden="true"></div><div class="exhibit-info">${content}</div></div>`
}
function shop(p: Profile, selection: number) {
  const chosen = items[powers[selection]]
  const showcase = exhibit(
    `<small>秘宝预览　·　${pad(selection + 1)} / 10</small><h3>${chosen.name}</h3><p>${chosen.description}</p>`,
  )
  return (
    `${showcase}<p class="minor">点击图标预览秘宝，升级永久生效</p><div class="store">` +
    powers
      .map((id, i) => {
        const item = items[id],
          level = p.levels[id]
        const max = level >= maxLevel
        return `<article style="--accent:${item.color}">
      <button class="relic" data-action="select:${i}" aria-label="预览${item.name}" aria-pressed="${selection === i}">${icon(item.icon, 28)}</button>
      <div><h3>${item.name} <small>Lv. ${level}</small></h3><p>${item.description}</p>
      <strong>${strength(id, level)}${max ? '' : ' → ' + strength(id, level + 1)} ${item.unit}${id === 'shock' ? `<br>充能 +${shockCharge(level)}${max ? '' : ' → +' + shockCharge(level + 1)}%` : ''}</strong></div>
      ${buy('purchase:power:' + i, max ? '已满级' : '升级', price(level), max)}
    </article>`
      })
      .join('') +
    '</div>'
  )
}
function portrait(i: number, skin: number) {
  const h = heroes[i],
    s = skins[skin]
  return `<svg viewBox="0 0 130 119" class="portrait" aria-hidden="true">
   <circle cx="65" cy="59" r="48" fill="#ffffff0c" stroke="#ffc6747f"/>
   <path fill="none" stroke="#ffc67466" d="M65 1 120 58 65 116 10 58Z"/>
   <path fill="${h.hair}" d="M22 102 36 38 43 20 67 13 90 26 115 104Z"/>
   <path fill="${h.skin}" d="M40 40 59 29 91 45 84 67 66 80 45 65Z"/>
   <path fill="#191b31" d="M44 48 60 53 56 56 48 53ZM87 48 71 53 74 56 82 53Z"/>
   <path fill="#482736" d="M62 67H73L68 69Z"/>
   <path fill="${h.hair}" d="M34 66 34 33 66 12 96 25 97 61 84 42 77 31 61 46 66 33 48 48 41 42Z"/>
   <path fill="#ffca63" d="M38 32 62 26 66 18 70 26 93 32 68 30 66 37 62 30Z M38 58 42 64 38 72 34 64Z"/>
   <path fill="${s.color || h.color}" d="M7 118 28 81 65 70 105 82 124 118Z"/>
   <path fill="${s.scarf || h.scarf}" d="M32 66 65 79 97 65 88 87 60 100 40 84Z"/>
   <path fill="#ffd265" d="M14 111 24 83 38 78 45 93 27 93ZM116 111 106 83 92 78 85 93 103 93Z M65 94 72 104 65 114 58 104Z"/>
  </svg>`
}
function characters(p: Profile) {
  return `${exhibit(`<small>当前出战　·　${skins[p.skin].name}</small><h3>${heroes[p.hero].name}</h3><p>${heroes[p.hero].talent}</p>`)}<div class="heroes">${heroes
    .map(
      (h, i) => `<article class="${i === p.hero ? 'selected' : ''}" style="--accent:${h.color}">
    ${portrait(i, p.skin)}<h3>${h.name}</h3><small>${h.title}</small><p>${h.talent}</p>
    ${buy('purchase:hero:' + i, p.hero === i ? '已出战' : p.owned.includes(i) ? '选择' : '解锁', p.owned.includes(i) ? 0 : h.cost, p.hero === i)}
    </article>`,
    )
    .join('')}</div>
  <h3 class="subhead">外观</h3><div class="skins">${skins.map((s, i) => buy('purchase:skin:' + i, s.name, p.wardrobe.includes(i) ? 0 : s.cost, p.skin === i)).join('')}</div>
  <h3 class="subhead">共通天赋</h3>${talents.map((t, i) => `<article class="task">${icon(t.icon)}<div><h3>${t.name} <small>Lv. ${p.talents[i]}</small></h3><small>${t.description}</small></div>${buy('purchase:talent:' + i, p.talents[i] >= maxLevel ? '已满级' : '升级', price(p.talents[i]), p.talents[i] >= maxLevel)}</article>`).join('')}`
}

export const chapterOpen = (p: Profile, i: number) => i === 0 || p.completed.includes(i - 1)
function chapters(p: Profile, selected: number) {
  const chapter = CHAPTERS[selected],
    list = chapterRealms(selected),
    r = list[0]
  const open = chapterOpen(p, selected)
  return `<div class="chapters"><div class="chapter-list">${CHAPTERS.map(
    (c, i) => `<button class="${i === selected ? 'active' : ''}" data-action="select:${i}">
  <b>${pad(i + 1)}</b>${c.name}${p.completed.includes(i) ? icon('Check', 17) : !chapterOpen(p, i) ? icon('Lock', 15) : icon('ChevronRight', 17)}</button>`,
  ).join('')}</div>
  <div class="chapter" style="--accent:${r.accent};--chapter:${r.fog.color}">${exhibit(`<small>CHAPTER ${pad(selected + 1)}　/　${chapter.en}</small><h2>${chapter.name}</h2>`)}<p>${chapter.story}</p>
   <div class="route">${list.map((item) => `<span class="${p.unlocked.includes(item.index) ? 'known' : ''}">${item.name}</span>`).join('')}</div>
   <div class="objective">${icon('Crown')}<div><h3>${chapter.boss} · 追逐战</h3>
   <p>跑完 ${chapterLength} 米并${objectives[chapter.objective]} ${chapter.target}</p></div></div>
   ${open ? actionButton('challenge:' + selected, '进入章节', 'Swords') : '<small>通关上一章节后解锁</small>'}
  </div></div>`
}

export function panel(p: Profile, screen: Panel, index: number) {
  const content = () => {
    switch (screen) {
      case 'guide':
        return guide()
      case 'settings':
        return settings(p)
      case 'trophy':
      case 'quests':
        return missions(p, screen === 'quests')
      case 'shop':
        return shop(p, index)
      case 'hero':
        return characters(p)
      case 'chapters':
        return chapters(p, index)
      case 'atlas':
        return atlas(p, index)
    }
  }
  return `<section class="veil panel-${screen}"><section class="panel" role="dialog" aria-label="${titles[screen][0]}">${summary(screen, p)}<div class="inside">${content()}</div></section></section>`
}
function atlas(p: Profile, index: number) {
  const r = REALMS[index]
  return `<div class="atlas-head">
   <select id="era" aria-label="纪元">${CHAPTERS.map((c, i) => `<option value="${i}" ${i === r.chapter ? 'selected' : ''}>${pad(i + 1)} · ${c.name}</option>`).join('')}</select>
   <span>已探索 ${p.unlocked.length} / ${REALMS.length}</span></div>
   <div class="preview"><div class="world"></div><div class="preview-nav">${round('prev', 'ChevronLeft', '上一界')}${round('next', 'ChevronRight', '下一界')}</div></div>
   <div class="atlas-info"><div><small>${r.id.toUpperCase()}　·　${r.en}　·　${p.unlocked.includes(index) ? '已探索' : '未探索'}</small><h2>${r.name}</h2>
   <p>${r.story}</p></div>${actionButton('travel:' + index, '从此起跑', 'Play')}</div>
   <div class="world-rail">${chapterRealms(r.chapter)
     .map(
       (
         scene,
       ) => `<button data-action="select:${scene.index}" class="${index === scene.index ? 'active' : ''}" style="--fog:${scene.fog.color};--sky:${scene.sky[0]}">
    ${p.unlocked.includes(scene.index) ? icon('Check', 14) : pad(scene.index + 1)}<span>${scene.name}</span></button>`,
     )
     .join('')}</div>`
}

export function prologue() {
  return `<section class="veil"><article class="panel center intro"><div class="exit">${back()}</div>
   ${icon('Hourglass', 44)}<small>PROLOGUE　 /　 序章</small><h2>时间窃贼</h2><p>${PROLOGUE}</p>
   ${guideKeys()}${actionButton('begin', '踏入裂隙', 'Play')}</article></section>`
}

export function pause(p: Profile) {
  return `<section class="veil"><article class="panel center paused"><small>PAUSED</small><h2>暂停逃亡</h2>
   ${guideKeys()}${actionButton('resume', '继续奔跑', 'Play')}<div class="group">
   ${round('audio', p.sound ? 'Volume2' : 'VolumeX', '声音')}${round('retry', 'RotateCcw', '重试')}${round('home', 'Home', '返回主菜单')}</div>
  </article></section>`
}
export function finish(g: Run) {
  const won = g.result === 'won',
    short = g.result === 'short',
    chapter = g.realm.chapter
  const explanation = won
    ? chapter === 9
      ? ENDING
      : g.chapter.ending
    : short
      ? `已逃脱追逐，仍需${objectives[g.chapter.objective]} ${g.chapter.target}。本局完成 ${g.objective}。`
      : g.cause === 'turn'
        ? '错过弯道，亮起路标时按对应方向转弯。'
        : g.cause
          ? '下次遇到这个机关，记得' + advice[g.cause] + '。'
          : '魔像追上了你。'
  return `<section class="veil"><article class="panel center finish">
    ${glyph(won ? 'trophy' : 'hero')}<small>${g.realm.name}　·　${g.newRecord ? '刷新最高分' : '本局结算'}</small>
    <h2>${won ? (chapter === 9 ? '明日重现' : '章节完成') : short ? '未达成目标' : '守时人追上了你'}</h2>
    <p>${explanation}</p><strong class="result-score">${format(g.score)}</strong>
    <div class="results"><div>距离<b>${format(g.distance)} m</b></div><div>最高连击<b>${g.peak}</b></div><div>金币<b>${coin} +${g.coins + g.reward}</b></div></div>
    ${g.reward ? '<small>含首通奖励 ' + g.reward + ' 金币</small>' : ''}
    ${won && chapter < 9 ? actionButton('nextChapter', '下一章', 'ChevronRight') : actionButton('retry', '再跑一次', 'RotateCcw')}
    <button class="text-link" data-action="home">${icon('Home', 18)} 返回主菜单</button>
  </article></section>`
}
