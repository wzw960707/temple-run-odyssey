import type { Decor, Realm } from '../data/realms'
import { mix } from '../data/realms'
import { randomStream } from '../random'
import { TRACK_LENGTH } from '../data/chapters'
import { GOLD, INK, PALE, PI, Solids } from './solids'

function landmark(b: Solids, kind: Decor, r: Realm, side: number) {
  const { accent: a, stone: c, foliage: f } = r
  const shade = mix(c, INK, 0.48),
    light = mix(c, '#ffefd4', 0.29),
    bark = '#744037'
  const angle = PI / 2
  const beam = (x: number, y: number, w: number, h: number, color = c) => b.box(color, x, y, 0, w, h, w)
  const point = (x: number, y: number, w: number, h: number, color = f, z = 0, tilt = 0) =>
    b.addShape('cone', color, x, y, z, w, h, w, 0, 0, tilt)
  const pedestal = () => {
    beam(0, 0, 2.2, 1, shade)
    beam(0, 0.54, 2.38, 0.23, light)
  }
  const tower = (x: number, y: number, scale: number) => {
    beam(x, y, scale, 2 * y, shade)
    for (let j = -1; j <= 1; j++) b.glow(a, x + j * scale * 0.31, y + 0.4, scale * 0.51, 0.09, 1.6 * y, 0.08)
  }
  function arch(d: number, h: number) {
    for (const v of [-1, 1]) beam(v * d, h / 2, 0.62, h, shade)
    b.box(c, 0, h, 0, d * 2 + 0.85, 0.57, 0.83)
  }
  switch (kind) {
    case 'pillar':
      pedestal()
      b.addShape('column', c, 0, 3.26, 0, 2.12, 5.55, 2.12)
      for (let j = 0; j < 8; j++) {
        const angle = (j * PI) / 4
        b.tube(light, Math.sin(angle) * 0.701, 3.37, Math.cos(angle) * 0.701, 0.111, 4.32)
      }
      b.tube(GOLD, 0, 5.34, 0, 1.65, 0.16)
      for (let i = 0; i < 3; i++) beam(0, 5.61 + i * 0.25, 1.56 + i * 0.25, 0.25, i === 1 ? GOLD : light)
      b.tube(shade, 0, 1.15, 0, 1.65, 0.45)
      b.tube(GOLD, 0, 1.4, 0, 1.68, 0.1)
      b.glow(a, 0, 3.4, 0.75, 0.12, 2.6, 0.05)
      b.glow(a, 0, 3.8, 0.76, 0.61, 0.61, 0.05, PI / 4)
      b.stone(f, 0, 6.41, 0, 2.5, 0.86, 2.4)
      for (let j = 0; j < 4; j++) b.tube(f, 0.9 * side, 5.9 - j * 0.45, j * 0.34 - 0.6, 0.09, 1.4 + j * 0.51)
      break
    case 'fern':
    case 'palm': {
      const palm = kind === 'palm',
        h = palm ? 5.2 : 0.35
      if (palm)
        for (let i = 0; i < 6; i++)
          b.addShape(
            'taper',
            bark,
            Math.sin(i * 0.69) * 0.4,
            i * 0.91,
            0,
            0.53,
            1.3,
            0.54,
            0,
            0,
            -Math.cos(i * 0.69) * 0.25,
          )
      for (let i = 0; i < 11; i++) {
        const angle = i * 2.4,
          dx = Math.cos(angle),
          dz = Math.sin(angle),
          s = palm ? 1.6 : 0.98
        b.addShape(
          'frond',
          i % 3 ? f : mix(f, '#dfec75', 0.52),
          dx * s,
          h + 0.47 + (i % 3) * 0.26,
          dz * s,
          1.2,
          0.58,
          s * 2.6,
          i * 0.087,
          PI / 2 - angle,
        )
      }
      break
    }
    case 'gate':
    case 'torii':
    case 'neon': {
      const color = kind === 'torii' ? '#c72c21' : kind === 'neon' ? INK : c
      for (const v of [-1, 1]) {
        beam(v * 1.8, 2.6, 0.61, 6, color)
        beam(v * 1.8, 0.2, 0.87, 1.6, shade)
        b.glow(kind === 'torii' ? GOLD : a, v * 1.8, 3, 0.33, 0.16, 3.7, 0.09)
        b.box(shade, v * 2.16, 5.95, 0, 1.96, 0.43, 1.17, 0, 0, v * 0.24)
      }
      b.box(color, 0, 4.6, 0, 5.66, 0.36, 0.5)
      b.box(color, 0, 5.59, 0, 5.93, 0.48, 1.14)
      b.glow(a, 0, 5.62, 0.58, 5.96, 0.16, 0.08)
      if (kind === 'neon') b.hoop(a, 0, 3.15, 0, 2.15)
      else beam(0, 5.1, 0.78, 1.67, shade)
      break
    }
    case 'ziggurat':
    case 'pyramid':
      if (kind === 'pyramid') b.addShape('cone', light, 0, 3.5, 0, 11, 8, 11, 0, 0.3)
      else for (let j = 0; j < 6; j++) beam(0, j * 0.91, 7.46 - j * 1.11, 1, j % 2 ? light : c)
      point(0, kind === 'pyramid' ? 6.8 : 5.4, 1.87, 2, GOLD)
      break
    case 'statue':
      pedestal()
      beam(0, 2.1, 1.85, 3, shade)
      b.addShape('mask', c, 0, 4.07, 0, 2.6, 2.3, 1.94)
      b.addShape('gem', GOLD, 0, 4.64, 1.01, 0.66, 1.35, 0.58)
      for (const v of [-1, 1]) {
        b.box(shade, v * 1.25, 3.15, 0, 0.82, 3, 1.25)
        b.glow(a, v * 0.52, 4.26, 1.01, 0.58, 0.16, 0.15, v * 0.16)
        b.addShape('tusk', light, v * 1.15, 5.4, 0, 0.61, 1.8, 0.74, 0, v < 0 ? PI : 0, -v * 0.24)
      }
      b.box(GOLD, 0, 5.13, 0, 3, 0.25, 2.2)
      b.box(light, 0, 3.69, 1, 0.35, 0.77, 0.46)
      b.glow(a, 0, 2.04, 0.97, 0.61, 0.61, 0.12, 0.78)
      break
    case 'basalt':
    case 'iceberg':
    case 'crystal':
    case 'shard':
      for (let i = 0; i < 4; i++) {
        const x = (i - 1.5) * 1.18,
          h = [3, 7, 4.52, 2][i]
        if (kind === 'basalt') b.tube(shade, x, h * 0.4, 0, 1.69, h)
        else if (kind === 'iceberg') point(x, h * 0.5, 3, h + 1, '#bcecff', 0, x * -0.1)
        else
          b.addShape(
            'gem',
            i === 1 ? a : f,
            x,
            h * 0.46,
            0,
            kind === 'shard' ? 0.91 : 1.74,
            h,
            1.67,
            0,
            i,
            -x * 0.26,
          )
      }
      break
    case 'volcano':
      b.addShape('taper', shade, 0, 1.65, 0, 6.2, 4.36, 6.2)
      b.tube('#ed3719', 0, 3.8, 0, 3.66, 0.5)
      for (let i = 0; i < 6; i++)
        point(Math.sin(i) * 1.37, 4.37, 1.15, 2.4 + (i % 3), a, Math.cos(i), Math.sin(i))
      break
    case 'furnace':
      pedestal()
      beam(0, 2.3, 2.7, 4, shade)
      b.tube(c, 0, 5, 0, 1.9, 2)
      for (let i = -2; i <= 2; i++) b.glow(a, i * 0.45, 2.17, 1.39, 0.25, 1.7, 0.13)
      for (const y of [1, 3.34, 5.8]) b.tube(GOLD, 0, y, 0, y > 5 ? 2.1 : 3.8, 0.26)
      break
    case 'pine':
      b.tube(bark, 0, 2, 0, 0.66, 5)
      for (let i = 0; i < 4; i++) {
        point(0, 2.56 + i * 1.39, 5 - i, 4, f)
        point(0, 3.13 + i * 1.39, 3.95 - i * 0.8, 3.24, r.chapter === 2 ? '#ecfbff' : mix(f, '#afe683', 0.37))
      }
      break
    case 'needle':
    case 'obelisk':
      pedestal()
      b.addShape('taper', c, 0, 4, 0, 1.97, 7.7, 1.96)
      point(0, 8.34, 1.3, kind === 'needle' ? 4 : 1.66, kind === 'needle' ? a : GOLD)
      for (let j = 0; j < 5; j++) b.glow(a, 0, 2 + j * 0.9, 0.91 - j * 0.046, 0.4, 0.4, 0.08, 0.78)
      break
    case 'cactus':
      b.tube('#6c9b5e', 0, 1.83, 0, 0.84, 4.32)
      for (const v of [-1, 1]) {
        b.tube('#509063', v * 0.49, 1.64 + v * 0.42, 0, 0.61, 1, 0, angle)
        b.tube('#509063', v, 2.31 + v * 0.42, 0, 0.58, 1.92)
        b.stone(a, v, 3.42 + v * 0.42, 0, 0.62, 0.49, 0.52)
      }
      break
    case 'arch':
      arch(1.83, 4)
      for (let j = 0; j <= 8; j++)
        b.box(
          light,
          Math.cos((j * PI) / 8) * 1.83,
          4 + Math.sin((j * PI) / 8) * 1.83,
          0,
          0.77,
          0.71,
          0.89,
          0,
          0,
          (j * PI) / 8,
        )
      break
    case 'bamboo':
      for (let i = 0; i < 4; i++) {
        const x = i - 0.9
        b.tube(f, x, 4.7, 0, 0.29, 11, 0, 0.08 * x)
        for (let j = 1; j < 6; j++) b.tube(shade, x * (1 - (j * 1.7 - 4.7) * 0.08), 1.7 * j, 0, 0.33, 0.13)
        for (const v of [-1, 1])
          b.addShape('gem', '#83ca5c', x + 0.5 * v, 4 + i, 0, 1.7, 0.42, 0.42, 0, 0, 0.62 * v)
      }
      break
    case 'lantern':
      beam(0, 2, 0.29, 5, shade)
      b.box(shade, 0, 4.39, 0, 2.6, 0.24, 0.44)
      for (const v of [-1, 1]) {
        b.tube(GOLD, v, 3.51, 0, 0.08, 1.55)
        b.addShape('sphere', a, v, 3.33, 0, 0.93, 1.16, 0.93, 0, 0, 0, true)
        b.tube(GOLD, v, 2.52, 0, 0.13, 0.43)
      }
      break
    case 'blossom':
    case 'deadwood':
      b.tube(bark, 0, 2, 0, 0.66, 5, 0, 0.09)
      for (const v of [-1, 1]) {
        b.tube(bark, v, 3.69 + v * 0.64, 0, 0.4, 3.22, 0, -v * 0.7)
        if (kind === 'blossom') {
          b.stone('#fc94b8', v * 1.85, 4.8 + v * 0.54, 0, 4.4, 2.6, 4.2)
          b.stone('#ffcfcc', v * 0.94, 5.75 + v * 0.53, 0, 3.16, 1.51, 3)
        } else point(v * 1.8, 5.13 + v * 0.64, 0.32, 2, bark)
      }
      break
    case 'coral':
    case 'kelp':
      for (let i = -2; i <= 2; i++) {
        const x = i * 0.72,
          h = 3.92 - Math.abs(i * 0.82)
        b.tube(f, x, h * 0.5, 0, 0.3, h, 0, -x * 0.36)
        if (kind === 'coral')
          for (const v of [-1, 1]) b.tube(a, x * 1.4 + v * 0.33, h * 0.95, 0, 0.23, 1.25, 0, -v * 0.56)
        else b.addShape('gem', a, x * 1.43, h, 0, 0.58, 2.37, 0.37, 0, 0, x * 0.18)
      }
      break
    case 'shell':
      for (let i = -4; i <= 4; i++) b.stone(i % 2 ? f : a, i * 0.44, 1.29, 0, 1.2, 3.6, 0.8, -i * 0.23)
      b.stone('#fffddc', 0, 1, 1, 1.55)
      break
    case 'tower':
    case 'antenna':
      tower(0, 6, 2.88)
      if (kind === 'antenna') {
        b.tube(shade, 0, 14, 0, 0.25, 6)
        b.hoop(a, 0, 14, 0, 3)
        b.glow(a, 0, 17, 0, 0.43, 0.43, 0.43)
      } else {
        tower(2.33, 4, 1.61)
        tower(-1.93, 9, 1.54)
      }
      break
    case 'mushroom':
      for (let i = 0; i < 3; i++) {
        const x = (i - 1) * 1.72,
          h = [1.52, 4, 2.12][i]
        b.tube('#a689b4', x, h / 2, 0, 0.64, h)
        b.stone(f, x, h, 0, 3.05, 1.32, 3.05)
        b.hoop(a, x, h - 0.24, 0, 2.71, angle)
      }
      break
    case 'island':
      b.addShape('cone', c, 0, 4.3, 0, 6, 6, 6, PI)
      b.stone(f, 0, 7.1, 0, 6, 1.41, 5.8)
      beam(0, 8.84, 1.4, 3.3)
      point(0, 10.72, 2.68, 1.53, shade)
      break
    case 'windmill':
      b.addShape('taper', light, 0, 2.6, 0, 2.65, 6, 2.65)
      point(0, 6, 2.8, 2.4, f)
      for (let j = 0; j < 4; j++) {
        const rot = 0.51 + j * angle
        b.box('#ffe4aa', Math.sin(rot) * 1.85, 4.6 + Math.cos(rot) * 1.85, 1.43, 0.66, 3.2, 0.18, 0, 0, -rot)
      }
      b.tube(GOLD, 0, 4.6, 1.5, 0.78, 0.45, angle)
      break
    case 'ring':
    case 'planet':
      if (kind === 'planet') b.stone(f, 0, 6.8, 0, 6.6)
      else {
        pedestal()
        b.hoop(GOLD, 0, 5.27, 0, 6.8, 0, side * 0.42)
      }
      b.hoop(a, 0, 6.21, 0, kind === 'planet' ? 10 : 5.45, kind === 'planet' ? 1.16 : 0.24, side * 0.45)
      b.addShape('gem', a, 0, 5.44, 0, 1.29, 2.6, 1.29, 0, 0, 0, true)
  }
}

export function sceneryBatch(b: Solids, r: Realm) {
  const rnd = randomStream(817 + r.index * 27)
  b.clearFrame()
  for (const side of [-1, 1]) {
    for (let i = 0; i < Math.floor((TRACK_LENGTH - 16) / r.spacing); i++) {
      const z = -(10 + i * r.spacing)
      const x = side * (6.8 + rnd() * 1.35)
      const scale = (0.77 + rnd() * 0.32) * r.height
      const kind = r.decor[(i + (side === 1 ? 1 : 0)) % 2]
      const flying = kind === 'planet' || kind === 'island' || kind === 'shard'
      if (!flying) b.stone(r.stone, x, -2.1, z, 6.32, 5, 6)
      b.origin(x, 0, z, 0, -side * 0.46, 0, scale)
      landmark(b, kind, r, side)
      b.reset()
      if (i % 3 === 1) {
        b.origin(side * (15 + rnd() * 6), -2, z, 0, 0.3, 0, 1.62)
        landmark(b, r.decor[i % 2], r, side)
        b.reset()
      }
      if (!flying) {
        for (let j = 0; j < 3; j++)
          b.stone(r.foliage, side * (4.72 + rnd() * 1.9), -0.21, z + rnd() * 5, 1.88, 0.85 + rnd(), 2)
      }
    }
  }
  // Large silhouette layers close the horizon and give the route a destination.
  // They stay behind the playable deck, so the center remains readable while
  // the sides gain the monumental scale of a temple complex.
  const silhouette = mix(r.stone, INK, 0.72)
  const distant = mix(r.stone, r.fog.color, 0.56)
  for (const [z, scale, color] of [
    [-36, 1.2, distant],
    [-82, 1.55, silhouette],
    [-126, 1.9, silhouette],
  ] as const) {
    for (const side of [-1, 1]) {
      const x = side * (12.6 + rnd() * 3.8)
      b.origin(x, -1.5, z, 0, side * -0.2, 0, scale)
      b.addShape('column', color, 0, 3.35, 0, 2.45, 7.6, 2.2)
      b.box(color, 0, 7.75, 0, 5.4, 0.56, 1.75)
      b.addShape('taper', color, 0, 9.7, 0, 1.4, 3.5, 1.4)
      b.glow(r.accent, 0, 6.9, 0.88, 0.18, 1.8, 0.14)
      b.reset()
    }
  }
  // Mid-distance floating monoliths break up the empty sky and echo each
  // realm's accent without competing with hazards on the road.
  for (let i = 0; i < 4; i++) {
    const side = i % 2 ? 1 : -1
    const z = -28 - i * 21 - rnd() * 9
    const x = side * (10.4 + rnd() * 4.8)
    b.origin(x, 4.6 + rnd() * 2.6, z, rnd() * 0.2, rnd() * 0.4, rnd() * 0.2, 0.74 + rnd() * 0.4)
    b.addShape('rock', silhouette, 0, 0, 0, 3.1, 2.5, 2.8, 0.2, 0.4, rnd() * 1.8)
    b.addShape('gem', r.accent, 0, -0.35, 0.46, 0.5, 0.9, 0.5, 0, 0, 0, true)
    b.reset()
  }
  // Close lanterns add a moving-looking rhythm to the outer edges. Their
  // halo remains restrained so the road and warning cues retain priority.
  for (let i = 0; i < 4; i++) {
    const z = -14 - i * 17
    for (const side of [-1, 1]) {
      const x = side * (4.95 + (i % 2) * 0.3)
      b.tube(mix(r.stone, INK, 0.5), x, 1.35, z, 0.13, 2.7)
      b.hoop(GOLD, x, 2.7, z, 0.31)
      b.glow(r.accent, x, 2.7, z + 0.2, 0.18, 0.18, 0.18, 0.78)
    }
  }
  // A processional arcade with a winged sun disk. The central opening has
  // clearance even for jump boots and the raised flight camera.
  if ([0, 1, 2, 3, 4, 7].includes(r.chapter)) {
    const bronze = '#c8904a',
      shade = mix(r.stone, INK, 0.48)
    for (const z of [-21 - (r.index % 6), -77, -124]) {
      for (const v of [-1, 1]) {
        const x = v * 4.76
        b.addShape('column', r.stone, x, 3.26, z, 2.04, 7.26, 2.03)
        for (const y of [0.52, 5.93, 6.72]) b.tube(bronze, x, y, z, 1.86, 0.21)
        b.addShape('gem', bronze, x, 3.24, z + 0.63, 0.69, 4.49, 0.28)
        b.addShape('gem', r.accent, x, 3.24, z + 0.76, 0.42, 3.47, 0.14, 0, 0, 0, true)
        b.addShape('tusk', bronze, v * 5.2, 7.55, z, 0.82, 2.25, 0.9, 0, v < 0 ? PI : 0, -v * 0.48)
        b.box(r.stone, v * 3.97, 6.39, z, 2.55, 0.62, 1.15, 0, 0, -v * 0.55)
        for (let j = 0; j < 4; j++)
          b.addShape(
            'gem',
            j === 1 ? bronze : r.stone,
            v * (1.57 + j * 0.47),
            7.14 + j * 0.22,
            z + 0.72,
            3.06,
            0.34,
            0.46,
            0,
            0,
            v * 0.16,
          )
      }
      b.box(shade, 0, 7.11, z, 10.67, 0.79, 1.36)
      b.box(bronze, 0, 6.78, z, 10.73, 0.118, 1.43)
      b.tube(bronze, 0, 7.29, z + 0.77, 1.93, 0.35, PI / 2)
      b.tube(shade, 0, 7.29, z + 0.99, 1.54, 0.22, PI / 2)
      b.hoop(r.accent, 0, 7.29, z + 1.12, 1.32)
      b.addShape('gem', PALE, 0, 7.29, z + 1.17, 0.61, 1.39, 0.28, 0, 0, 0, true)
      b.halo(r.accent, 0, 7.29, z + 1.27, 3.41)
      b.shadow(0, z - 1.35, 12, 3.67)
    }
  }
  b.finish()
}
