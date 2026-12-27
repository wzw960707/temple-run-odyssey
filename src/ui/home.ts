import { coin, crest, glyph, icon, type Icon } from './icons'
export const format = (value: number) => Math.floor(value).toLocaleString('en-US')
export const round = (action: string, name: Icon, title: string) =>
  `<button class="round" data-action="${action}" aria-label="${title}" title="${title}">${icon(name, 22)}</button>`

export function actionButton(action: string, label: string, name: Icon, primary = true) {
  return `<button data-action="${action}" class="action ${primary ? 'primary' : ''}"><span><i></i>${icon(name, 33)}${label}<i></i></span></button>`
}

export function home(
  best: number,
  balance: number,
  muted: boolean,
  dailyReady: boolean,
  trophyReady: boolean,
) {
  const menu = [
    ['hero', '探险家'],
    ['shop', '商店'],
    ['atlas', '百界图鉴'],
    ['quests', '任务'],
    ['trophy', '成就'],
  ] as const
  return `<section class="home">
    <header><div class="record">${glyph('trophy')}<div>最高分<b>${format(best)}</b></div></div>
     <div class="controls"><button class="wallet" aria-label="金币商店" data-action="shop">${coin}<strong>${format(balance)}</strong>${icon('Plus', 18)}</button>
     ${round('audio', muted ? 'VolumeX' : 'Volume2', muted ? '开启声音' : '静音')}${round('settings', 'Settings', '设置')}</div>
    </header>
    <div class="brand">${crest}
      <h1>星陨神庙</h1><div class="subtitle"><i></i>百界逃亡<i></i></div>
      <div class="english">Astral Temple</div>
    </div>
    <div class="modes">${actionButton('endless', '无尽百界', 'Loop')}${actionButton('chapters', '章节挑战', 'Swords', false)}</div>
    <nav>${menu.map(([key, label]) => `<button data-action="${key}">${glyph(key)}${label}${(key === 'quests' && dailyReady) || (key === 'trophy' && trophyReady) ? '<em class="dot"></em>' : ''}</button>`).join('')}</nav>
    <button data-action="guide" class="guide">${icon('Keyboard', 22)}操作指南</button>
  </section>`
}
