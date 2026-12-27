import type { Icon } from '../ui/icons'
export const powers = [
  'magnet',
  'shield',
  'phase',
  'rocket',
  'double',
  'slow',
  'luck',
  'boots',
  'shock',
  'streak',
] as const
export type Power = (typeof powers)[number]
export interface Relic {
  name: string
  icon: Icon
  color: string
  description: string
  base: number
  step: number
  unit: string
}
export const items: Record<Power, Relic> = {
  magnet: {
    name: '引星磁铁',
    icon: 'Magnet',
    color: '#ff6877',
    description: '跨越三条跑道，吸取前方金币',
    base: 9,
    step: 2,
    unit: '秒',
  },
  shield: {
    name: '曜石护盾',
    icon: 'Shield',
    color: '#48cbff',
    description: '抵消一次失误，升级延长破盾保护',
    base: 2,
    step: 0.6,
    unit: '秒',
  },
  phase: {
    name: '幽灵相位',
    icon: 'Ghost',
    color: '#bd95fc',
    description: '穿过一切障碍，自动通过弯道',
    base: 6,
    step: 1,
    unit: '秒',
  },
  rocket: {
    name: '流星推进',
    icon: 'Rocket',
    color: '#ff8445',
    description: '高速飞行，无敌、自动吸金与转向',
    base: 5,
    step: 0.8,
    unit: '秒',
  },
  double: {
    name: '双倍积分',
    icon: 'Sparkles',
    color: '#ffe37b',
    description: '奔跑、收集与躲避积分翻倍',
    base: 10,
    step: 2,
    unit: '秒',
  },
  slow: {
    name: '时间缓流',
    icon: 'Hourglass',
    color: '#72fff7',
    description: '放慢世界，延长反应时间',
    base: 6,
    step: 1.3,
    unit: '秒',
  },
  luck: {
    name: '幸运金雨',
    icon: 'Dice5',
    color: '#ffc33e',
    description: '额外洒下飞向你的幸运金币',
    base: 12,
    step: 5,
    unit: '枚',
  },
  boots: {
    name: '逐风跳靴',
    icon: 'Footprints',
    color: '#91fa6e',
    description: '大幅提升跳跃高度并延长滞空',
    base: 10,
    step: 2,
    unit: '秒',
  },
  shock: {
    name: '狂暴冲击',
    icon: 'Zap',
    color: '#ff6095',
    description: '震碎前方机关，修复断崖',
    base: 52,
    step: 12,
    unit: '米',
  },
  streak: {
    name: '不灭星火',
    icon: 'Flame',
    color: '#f8905f',
    description: '连击不中断，积分倍率至少 ×3',
    base: 10,
    step: 2,
    unit: '秒',
  },
}
// A larger radius alone stops adding value once it reaches the last hazard.
export const shockCharge = (level: number) => (level - 1) * 12
export const maxLevel = 5
export const price = (level: number) => [75, 150, 280, 450][level - 1] ?? 0
export const strength = (p: Power, level: number) => +(items[p].base + items[p].step * (level - 1)).toFixed(1)

export const heroes = [
  {
    name: '岚',
    title: '逐星盗客',
    cost: 0,
    talent: '冲击波充能加快 25%',
    color: '#087e8c',
    scarf: '#fa422a',
    hair: '#34233c',
    skin: '#edaa76',
    icon: 'Wind',
  },
  {
    name: '赫洛',
    title: '遗迹卫士',
    cost: 220,
    talent: '开局自带一次曜石护盾',
    color: '#3356a6',
    scarf: '#f8832e',
    hair: '#452f26',
    skin: '#ae6445',
    icon: 'Shield',
  },
  {
    name: '弥月',
    title: '月影祭司',
    cost: 360,
    talent: '计时类秘宝持续时间增加 30%',
    color: '#964594',
    scarf: '#82ffff',
    hair: '#e9ddff',
    skin: '#ffca99',
    icon: 'MoonStar',
  },
  {
    name: '烁金',
    title: '流沙猎人',
    cost: 480,
    talent: '每收集 4 枚金币额外获得 1 枚',
    color: '#984832',
    scarf: '#ffcf44',
    hair: '#191c32',
    skin: '#bc7646',
    icon: 'Crown',
  },
] as const
export const skins = [
  { name: '初始', cost: 0, color: '', scarf: '' },
  { name: '苍雪', cost: 90, color: '#bce8ef', scarf: '#367aff' },
  { name: '暮霞', cost: 130, color: '#6e245d', scarf: '#ff7095' },
  { name: '曜金', cost: 210, color: '#29233d', scarf: '#ffc137' },
] as const
export const talents = [
  { name: '风行', description: '每级增加 5% 奔跑积分', icon: 'Wind' },
  { name: '共鸣', description: '每级多获得 10% 技能能量', icon: 'Zap' },
  { name: '脱身', description: '每级缩短 0.8 秒脱险时间', icon: 'Heart' },
] as const
