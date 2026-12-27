import { heroes, skins, maxLevel, powers, price, talents, type Power } from '../data/items'
import { REALMS } from '../data/realms'
import { CHAPTERS } from '../data/chapters'

export const SAVE_KEY = 'astral-temple.save.v1'
const BACKUP_KEY = SAVE_KEY + '.backup'
function parseSave(value: string | null) {
  if (!value) return null
  try {
    const raw = JSON.parse(value)
    return raw &&
      typeof raw === 'object' &&
      !Array.isArray(raw) &&
      ('coins' in raw || 'stats' in raw || 'owned' in raw)
      ? raw
      : null
  } catch {
    return null
  }
}
const stats = () => ({ coins: 0, runs: 0, distance: 0, items: 0, combo: 0, turns: 0, chapters: 0 })
export type Stats = ReturnType<typeof stats>
export const dayKey = (date = new Date()) =>
  [date.getFullYear(), date.getMonth() + 1, date.getDate()].join('-')
export function newProfile() {
  return {
    coins: 0,
    best: 0,
    unlocked: [0],
    completed: [] as number[],
    hero: 0,
    owned: [0],
    skin: 0,
    wardrobe: [0],
    levels: Object.fromEntries(powers.map((p) => [p, 1])) as Record<Power, number>,
    talents: talents.map(() => 1),
    stats: stats(),
    daily: stats(),
    day: dayKey(),
    claimed: [] as string[],
    sound: true,
    music: true,
    shake: true,
    low: false,
    storySeen: false,
  }
}
export type Profile = ReturnType<typeof newProfile>
export function refreshDay(p: Profile) {
  if (p.day === dayKey()) return
  p.day = dayKey()
  p.daily = stats()
  p.claimed = p.claimed.filter((key) => !key.startsWith('daily-'))
}
export function readProfile(): Profile {
  const p = newProfile()
  try {
    const raw = parseSave(localStorage.getItem(SAVE_KEY)) ?? parseSave(localStorage.getItem(BACKUP_KEY))
    if (!raw) return p
    const valid = (x: unknown): x is number => typeof x === 'number' && Number.isSafeInteger(x) && x >= 0
    const indices = (x: unknown, n: number, zero = true) => [
      ...new Set([...(zero ? [0] : []), ...(Array.isArray(x) ? x.filter((i) => valid(i) && i < n) : [])]),
    ]
    const level = (x: unknown) => (valid(x) && x > 0 && x <= maxLevel ? x : 1)
    for (const k of ['coins', 'best'] as const) if (valid(raw[k])) p[k] = raw[k]
    for (const k of ['sound', 'music', 'shake', 'low', 'storySeen'] as const)
      if (typeof raw[k] === 'boolean') p[k] = raw[k]
    for (const key of Object.keys(p.stats) as (keyof Stats)[]) {
      for (const group of ['stats', 'daily'] as const)
        if (valid(raw[group]?.[key])) p[group][key] = raw[group][key]
    }
    p.owned = indices(raw.owned, heroes.length)
    p.wardrobe = indices(raw.wardrobe, skins.length)
    p.completed = indices(raw.completed, CHAPTERS.length, false)
    p.unlocked = indices(raw.unlocked, REALMS.length)
    if (p.owned.includes(raw.hero)) p.hero = raw.hero
    if (p.wardrobe.includes(raw.skin)) p.skin = raw.skin
    for (const power of powers) p.levels[power] = level(raw.levels?.[power])
    p.talents = talents.map((_, i) => level(raw.talents?.[i]))
    if (Array.isArray(raw.claimed)) p.claimed = raw.claimed.filter((id: unknown) => typeof id === 'string')
    p.day = raw.day
    refreshDay(p)
  } catch {
    /* Private browsing or damaged JSON. Keep a playable in-memory save. */
  }
  return p
}
export function save(p: Profile) {
  try {
    const payload = JSON.stringify(p)
    localStorage.setItem(SAVE_KEY, payload)
    // A full quota may still allow replacing the primary key. Never remove that
    // copy or report a failed save just because the redundant write failed.
    try {
      localStorage.setItem(BACKUP_KEY, payload)
    } catch {
      // Preserve the last readable backup.
    }
    return true
  } catch {
    return false
  }
}

export type Purchase = 'hero' | 'skin' | 'talent' | 'power'
export function purchase(p: Profile, kind: Purchase, i: number) {
  if (!Number.isInteger(i) || i < 0) return false
  if (kind === 'hero' || kind === 'skin') {
    const owned = kind === 'hero' ? p.owned : p.wardrobe
    const entry = (kind === 'hero' ? heroes : skins)[i]
    if (!entry) return false
    if (!owned.includes(i)) {
      if (p.coins < entry.cost) return false
      p.coins -= entry.cost
      owned.push(i)
    }
    p[kind] = i
  } else {
    const level = kind === 'talent' ? p.talents[i] : p.levels[powers[i]]
    if (!level || level >= maxLevel || p.coins < price(level)) return false
    p.coins -= price(level)
    if (kind === 'talent') p.talents[i]++
    else p.levels[powers[i]]++
  }
  return true
}
export const tasks = [
  ['今日启程', 'runs', 1, 30],
  ['拾金之旅', 'coins', 100, 45],
  ['转角遇见', 'turns', 6, 50],
  ['初露锋芒', 'distance', 500, 50],
  ['连星成河', 'combo', 25, 60],
  ['寻宝大师', 'items', 35, 100],
  ['百折不挠', 'runs', 20, 150],
  ['登峰造极', 'distance', 10000, 180],
  ['改变明日', 'chapters', 10, 500],
] as const
export function taskInfo(p: Profile, i: number) {
  const [name, stat, target, reward] = tasks[i]
  const daily = i < 3,
    key = (daily ? 'daily-' : 'achievement-') + stat
  const count = p[daily ? 'daily' : 'stats'][stat]
  const claimed = p.claimed.includes(key)
  return { name, stat, target, reward, daily, key, count, claimed, ready: !claimed && count >= target }
}
export function claim(p: Profile, i: number) {
  refreshDay(p)
  if (!tasks[i]) return false
  const task = taskInfo(p, i)
  if (!task.ready) return false
  p.claimed.push(task.key)
  p.coins += task.reward
  return true
}
