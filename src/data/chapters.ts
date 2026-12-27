export const PROLOGUE =
  '星陨之夜，整座故乡凝固在最后一声钟响里。你潜入天穹神庙，盗走了囚禁众生明日的时砂圣器。百重裂隙在脚下展开，身后，守时魔像睁开了眼睛。'
export const ENDING =
  '你把最后一粒砂放回钟楼。凝在半空的雨珠落进掌心，街角的小贩接着喊完了百年前的吆喝。城门边，卸去石甲的守时人向你笑了一下。'

export type Objective = 'coins' | 'turns' | 'items' | 'jumps' | 'score' | 'slides' | 'combo'
export const objectives: Record<Objective, string> = {
  coins: '收集金币',
  turns: '正确转向',
  items: '拾取秘宝',
  jumps: '完成跳跃',
  score: '获得积分',
  slides: '完成滑铲',
  combo: '最高连击',
}
export const CHAPTERS = [
  {
    name: '翡翠遗迹',
    en: 'Jade Ruins',
    boss: '苔冠巨像',
    objective: 'coins',
    target: 45,
    story:
      '树根深处，百座门共用一把锁。第一粒时砂映出故乡钟楼的影子。沿亮起的石阶奔跑，别让苔冠巨像合上双掌。',
    ending: '石甲裂开，露出半枚刻着家徽的铜钥匙。另一半正在地下熔炉中发红。',
  },
  {
    name: '烬火王庭',
    en: 'Ember Court',
    boss: '赤炉君王',
    objective: 'jumps',
    target: 12,
    story: '王庭用被偷走的岁月铸造铠甲。铜钥匙指向一条横跨熔岩的铸造线，追兵踏出的每一步都带着火。',
    ending: '你从最后一炉铁水里捞出钥匙。它冷却时，北方的冰川也裂开了一线。',
  },
  {
    name: '极光雪原',
    en: 'Polar Reach',
    boss: '霜牙守卫',
    objective: 'turns',
    target: 8,
    story: '极光是一封反着写的长信。雪原的信差把它藏在冰面之下，只让走对岔路的人看完。',
    ending: '来信只有一句话——别把时砂交给太阳。落款竟是你的名字。',
  },
  {
    name: '流沙日冕',
    en: 'Solar Dunes',
    boss: '日蚀神使',
    objective: 'items',
    target: 6,
    story: '永昼之城把每一个影子都卖给了太阳。借秘宝避开神使的视线，在日全食结束前找到暗井。',
    ending: '井底没有水，只有一轮倒悬的月亮。你的影子先一步跳了下去。',
  },
  {
    name: '竹隐仙洲',
    en: 'Bamboo Isles',
    boss: '千面山君',
    objective: 'slides',
    target: 10,
    story: '月下百鬼提灯送行，林中每一张面具都借了故人的脸。俯身穿过结界，切莫应答背后的呼唤。',
    ending: '面具依次化作潮水。最后一盏灯里，故乡的钟声从海底传来。',
  },
  {
    name: '深海回廊',
    en: 'Abyssal Halls',
    boss: '沉渊石鲸',
    objective: 'combo',
    target: 18,
    story: '海底的钟声隔三次潮汐才响一下。让金币接连共鸣，唤醒沉睡在珊瑚中的钟匠。',
    ending: '钟匠说，圣器是囚笼，魔像才是囚徒。他把一枚生锈的齿轮交给你。',
  },
  {
    name: '霓虹天都',
    en: 'Neon Zenith',
    boss: '矩阵执政官',
    objective: 'score',
    target: 18000,
    story: '未来的城市以秒计价。齿轮上还留着第一代守时人的记忆，冲过电网就能读出他的姓名。',
    ending: '名字在万千屏幕上亮起。那是第一个试图拯救故乡的人，你失踪多年的兄长。',
  },
  {
    name: '暮影幽境',
    en: 'Twilight Veil',
    boss: '噬梦猎手',
    objective: 'items',
    target: 8,
    story: '梦境伸出无数双手，要把兄长的记忆拖回黑暗。拾起散落的光，拼回他未走完的路。',
    ending: '记忆深处，兄长把时间一分为二。一半藏入圣器，另一半被星海封存在云上。',
  },
  {
    name: '苍穹列岛',
    en: 'Sky Archipelago',
    boss: '风暴泰坦',
    objective: 'coins',
    target: 120,
    story: '云上群岛正在崩解。每枚金币都是一片星图，收齐它们就能在最后的岛屿坠落前定位星门。',
    ending: '星图连成一只沙漏，故乡正悬在最窄的地方。只差最后一跃。',
  },
  {
    name: '星海终焉',
    en: 'Astral Requiem',
    boss: '永劫守时人',
    objective: 'turns',
    target: 10,
    story: '所有歧路在此交叠。沿着兄长留下的十个路标向前，在沙漏翻转的瞬间穿过他守护的最后一道门。',
    ending: ENDING,
  },
] as const

export const REALMS_PER_CHAPTER = 11
export const TRACK_LENGTH = 144
export const chapterLength = REALMS_PER_CHAPTER * TRACK_LENGTH
export const pad = (v: number) => String(v).padStart(2, '0')
