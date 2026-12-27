import * as T from 'three'
import { items } from '../data/items'
import { TRACK_LENGTH } from '../data/chapters'
import type { Realm } from '../data/realms'
import { entityX, type Entity, type Stretch } from '../game/track'
import type { Run } from '../game/run'
import { Solids, GOLD, PALE, INK, PI } from './solids'

const mixStone = (a: string, b: string, t: number) => {
  const ca = new T.Color(a), cb = new T.Color(b)
  return '#' + ca.lerp(cb, t).getHexString()
}

export function structure(b: Solids, r: Realm, track: Stretch, gaps: number[]) {
  b.clearFrame()
  const end = TRACK_LENGTH
  let start = -3.5
  for (const s of [...gaps, end + 6]) {
    const stop = s - 2.5
    const center = -(stop + start) / 2,
      length = stop - start,
      edge = r.stone,
      shade = '#101c2b'
    // A thick bridge deck, inset capstone and shadowed underside make the
    // route read as an ancient skyway instead of a single floating plane.
    b.box(shade, 0, -0.58, center, 7.22, 0.36, length)
    // A deep undercroft closes the empty air below the slabs. Its broad,
    // weathered mass and repeated piers read as a bridge over a canyon or
    // cloud sea, with a realm-coloured fissure far below the runner.
    b.box('#0a1827', 0, -2.72, center, 10.8, 4.15, length + 0.8)
    b.box(mixStone(r.stone, '#071321', 0.62), 0, -0.78, center, 8.72, 0.28, length + 0.32)
    for (let z = Math.ceil(start / 16) * 16; z < stop; z += 16) {
      for (const v of [-1, 1]) {
        b.addShape('column', shade, v * 2.74, -2.2, -z, 0.72, 4.65, 0.72)
        b.addShape('rock', mixStone(r.stone, '#071321', 0.4), v * 2.74, -4.78, -z, 1.55, 1.1, 1.55, v * 0.2)
      }
      const underGlow = r.chapter === 1 || r.chapter === 4 ? '#ff5b31' : r.chapter === 2 || r.chapter === 7 ? '#8ddcff' : r.accent
      b.glow(underGlow, 0, -4.15, -z, 0.16, 0.08, 5.3)
      b.halo(underGlow, 0, -4.08, -z, 0.58)
    }
    b.box(edge, 0, -0.38, center, 6.83, 0.73, length)
    b.box(r.accent, 0, 0.015, center, 6.56, 0.075, length)
    for (const v of [-1, 1]) {
      const railX = v * 3.48
      b.box(INK, railX, -0.08, center, 0.24, 0.68, length)
      b.box(edge, railX, 0.34, center, 0.42, 0.18, length)
      b.tube(GOLD, railX, 0.48, center, 0.18, length, PI / 2)
      b.glow(r.accent, railX, 0.13, center, 0.09, 0.034, length)
      // Repeated cap blocks and rivets create a readable rhythm at speed.
      for (let z = Math.ceil(start / 9.6) * 9.6; z < stop; z += 9.6) {
        b.addShape('bevel', edge, railX, 0.43, -z, 0.54, 0.22, 0.78)
        b.addShape('gem', GOLD, railX, 0.53, -z - v * 0.06, 0.075, 0.1, 0.075, 0, 0, 0, true)
      }
      // Short piers hang below the outer edge, visible over gaps and cliffs.
      for (let z = Math.ceil(start / 18) * 18; z < stop; z += 18)
        b.addShape('column', shade, railX * 0.91, -1.2, -z, 0.42, 1.9, 0.42)
    }
    start = s + 2.5
  }
  for (let i = 1; i < end / 6 - 1; i++)
    for (const v of [-1, 1]) {
      if (gaps.some((s) => Math.abs(s - i * 6) < 3.2)) continue
      b.addShape('taper', r.stone, v * 3.48, 0.14, -6 * i, 0.67, 0.72, 0.76)
      b.tube(GOLD, v * 3.48, 0.54, -6 * i, 0.57, 0.13)
      if (i % 3 === 1) {
        b.addShape('column', INK, v * 3.48, 0.89, -6 * i, 0.41, 0.78, 0.41)
        b.halo(r.accent, v * 3.48, 1.49, -6 * i + 0.25, 2.2)
        b.tube(GOLD, v * 3.48, 1.24, -6 * i, 0.49, 0.1)
        b.addShape('gem', r.accent, v * 3.48, 1.49, -6 * i, 0.56, 0.98, 0.56, 0, 0, 0, true)
      }
    }
  if (track.boss) {
    b.hoop(GOLD, 0, 3.11, -end, 8.67)
    b.hoop(PALE, 0, 3.11, -end, 9.5)
    b.hoop(r.accent, 0, 3.11, -end, 7.89)
    for (let i = 0; i < 12; i++)
      b.glow(
        GOLD,
        4.31 * Math.sin((i * PI) / 6),
        3.11 + 4.31 * Math.cos((i * PI) / 6),
        -end,
        0.54,
        0.54,
        0.21,
        PI / 4,
      )
  } else {
    // The fork is a carved temple corner. The route stays open in the centre,
    // while broken lintels, stair blocks and inlaid runes make the chosen turn
    // feel like architecture instead of a debug barricade.
    const shade = '#172337'
    for (const d of [-1, 1]) {
      if (track.turn !== 0 && d !== track.turn) continue
      const z = -end - 3.34
      for (let i = 0; i < 3; i++) {
        const x = d * (3.08 + i * 0.72)
        b.addShape('column', r.stone, x, 1.62 + i * 0.18, z - i * 0.12, 0.82, 3.25 + i * 0.35, 0.86)
        b.addShape('bevel', shade, x, 3.33 + i * 0.18, z - i * 0.12, 1.08, 0.26, 1.14)
        b.tube(GOLD, x, 2.78 + i * 0.18, z + 0.45, 0.36, 0.09)
        b.glow(r.accent, x, 2.35 + i * 0.18, z + 0.48, 0.14, 0.24, 0.08)
      }
      b.box(r.stone, d * 4.08, 4.42, z, 1.45, 0.46, 1.16, 0, 0, -d * 0.08)
      b.box(r.stone, d * 5.08, 4.06, z - 0.18, 1.05, 0.36, 1.05, 0, 0, d * 0.18)
      b.hoop(shade, d * 3.86, 3.32, z - 0.1, 2.48)
      b.hoop(r.accent, d * 3.86, 3.32, z - 0.16, 2.22)
      b.halo(r.accent, d * 3.86, 3.32, z - 0.2, 1.7)
      // Low stair fragments and a continuous rune trail lead into the opening.
      for (let i = 0; i < 4; i++) {
        const x = d * (0.62 + i * 0.78)
        b.box(r.stone, x, 0.12 + i * 0.035, z - 0.66 - i * 0.82, 0.72, 0.22, 0.72)
        chevron(b, x, z - 0.72 - i * 0.82, r.accent)
        b.glow(PALE, x, 0.19 + i * 0.035, z - 1.08 - i * 0.82, 0.42, 0.045, 0.16, -d * 0.36)
      }
      // A chipped wall return makes the corner read as a real 90-degree
      // structure and gives the camera a layered foreground during the turn.
      b.box(r.stone, d * 5.7, 1.28, z - 1.25, 0.74, 2.5, 2.35, 0, d * 0.15, 0)
      b.addShape('rock', shade, d * 5.55, 2.84, z - 2.14, 1.12, 0.76, 0.92, 0.2, 0.3, d * 0.4)
    }
  }
  b.finish()
}
function chevron(b: Solids, x: number, z: number, c: string) {
  for (const v of [-1, 1])
    b.addShape('box', c, x + v * 0.31, 0.113, z, 0.84, 0.05, 0.21, 0, -v * 0.65, 0, true)
}
function barricade(b: Solids, kind: string, x: number, y: number, z: number, width: number) {
  b.shadow(x, z + 0.14, width * 1.3, 1.82)
  b.addShape('bevel', '#681f2c', x, y, z, width, 0.67, 0.69)
  for (let i = -3; i <= 3; i++) {
    b.addShape('gem', '#c8904a', x + i * 0.87, y, z + 0.353, 0.87, 0.81, 0.13)
    b.addShape('gem', '#501c26', x + i * 0.87, y, z + 0.404, 0.73, 0.716, 0.09)
  }
  for (const v of [-1, 1]) {
    b.box('#d78531', x, y + v * 0.31, z, width + 0.04, 0.12, 0.79)
    b.glow('#ff613f', x, y + v * 0.39, z + 0.23, width, 0.07, 0.18)
  }
  for (let i = -3; i <= 3; i++) {
    for (const v of [-1, 1])
      b.glow(
        '#ffed9a',
        x + i * 0.87 + v * 0.132,
        y,
        z + 0.46,
        0.136,
        0.48,
        0.08,
        (kind === 'hurdle' ? 1 : -1) * v * 0.64,
      )
  }
}

function object(b: Solids, e: Entity, run: Run, px: number) {
  const t = run.time,
    z = -e.s,
    x = entityX(e, t),
    c = run.realm.stone
  switch (e.kind) {
    case 'coin': {
      const f = e.pull,
        pullT = f ? Math.min(1, Math.max(0, f.t)) : 0
      // A quadratic Bézier gives the magnet a visible lift and a soft landing
      // into the player's chest instead of a straight-line teleport.
      const cx = f
          ? (1 - pullT) ** 2 * f.x +
            2 * (1 - pullT) * pullT * ((f.x + px) * 0.5 + Math.sin(pullT * PI) * 0.34) +
            pullT ** 2 * px
          : x,
        startZ = f ? -run.progress - f.z : z,
        targetZ = -run.progress,
        cz = f ? (1 - pullT) ** 2 * startZ + 2 * (1 - pullT) * pullT * ((startZ + targetZ) * 0.5) + pullT ** 2 * targetZ : z,
        controlY = f ? Math.max(f.y, run.y + 1) + 1.35 : 0,
        cy = f
          ? (1 - pullT) ** 2 * f.y + 2 * (1 - pullT) * pullT * controlY + pullT ** 2 * (run.y + 1)
          : (e.y ?? 0.92)
      // At this distance the projected coin is a few pixels wide. Keep its
      // bright silhouette without submitting the near-field bevel and relief.
      if (!f && e.s - run.progress > 23) {
        b.addShape('disc', '#ffb739', cx, cy, cz, 0.61, 0.09, 0.61, PI / 2, 0, 0, true)
        b.addShape('gem', PALE, cx, cy, cz + 0.064, 0.24, 0.4, 0.04, 0, 0, 0, true)
        return
      }
      const spin = t * 3.4 + e.s * 0.19
      b.origin(cx, cy + Math.sin(t * 4 + e.s) * 0.068, cz, 0, spin)
      b.addShape('coin', GOLD, 0, 0, 0, 0.62, 0.134, 0.62, PI / 2)
      for (const v of [-1, 1]) {
        b.addShape('rim', '#fff59e', 0, 0, v * 0.072, 0.56, 0.56, 1, 0, v < 0 ? PI : 0, 0, true)
        b.addShape('gem', '#fff4a0', 0, 0, v * 0.078, 0.162, 0.41, 0.065, 0, 0, 0, true)
        b.addShape('gem', '#ffdc68', 0, 0, v * 0.078, 0.39, 0.151, 0.064, 0, 0, 0, true)
      }
      b.reset()
      if (e.s - run.progress < 21) b.halo('#ffaf32', cx, cy, cz + 0.12, 1.03)
      return
    }
    case 'item': {
      const color = items[e.power!].color
      const y = 1.39 + Math.sin(t * 2.6) * 0.1
      b.shadow(x, z, 1.63, 1.27)
      b.halo(color, x, y, z - 0.36, 3.55)
      b.addShape('band', GOLD, x, y, z, 1.81, 1.81, 0.84, 0, 0, 0)
      b.hoop(color, x, y, z, 1.99, 0, 0.52 * Math.sin(t * 3))
      for (let i = 0; i < 6; i++) {
        const a = t * 1.44 + (i * PI) / 3
        b.addShape('gem', PALE, x + Math.sin(a), y + Math.cos(a), z, 0.155, 0.34, 0.14, 0, 0, -a, true)
      }
      break
    }
    case 'pillar':
      b.shadow(x, z, 3.17, 3.36)
      b.addShape('column', '#472535', x, 1.57, z, 2.16, 3.26, 2.16)
      for (const y of [0.23, 2.96]) b.tube('#cf6631', x, y, z, 2, 0.23)
      for (const v of [-1, 1]) {
        b.addShape('gem', '#c8904a', x + v * 0.59, 1.58, z + 0.42, 0.46, 2.59, 0.45)
        b.addShape('tusk', '#c8904a', x + 0.66 * v, 3.41, z, 0.36, 0.94, 0.45, 0, v < 0 ? PI : 0, -v * 0.42)
      }
      b.addShape('mask', '#642c2a', x, 1.55, z + 0.5, 1.62, 1.91, 0.93)
      b.halo('#ff5522', x, 1.55, z + 0.99, 2.22)
      b.glow('#ff9235', x, 1.52, z + 0.96, 0.92, 0.92, 0.11, 0.78)
      b.glow('#ff372d', x, 1.52, z + 1.06, 0.62, 0.62, 0.11, 0.78)
      for (const v of [-1, 1]) b.glow(PALE, x, 1.52, z + 1.15, 0.1, 0.56, 0.07, v * 0.78)
      break
    case 'hurdle':
      barricade(b, e.kind, x, 0.49, z, 6.78)
      break
    case 'gap':
      for (let i = -1; i <= 1; i++) chevron(b, i * 2.25, z + 4.14, '#ffdd62')
      for (const v of [-1, 1]) {
        b.glow('#fc5931', x, 0, z + v * 2.51, 6.78, 0.22, 0.22)
        b.glow('#ffb73a', x, -0.3, z + v * 2.5, 6.78, 0.16, 0.27)
      }
      break
    case 'fire':
    case 'gate':
      for (const v of [-1, 1]) {
        b.addShape('column', c, v * 3.33, 1.64, z, 0.83, 3.36, 1.09)
        b.tube(GOLD, v * 3.33, 3.2, z, 0.87, 0.152)
        b.addShape('gem', '#ff8d42', v * 3.33, 3.56, z, 0.55, 0.87, 0.55, 0, 0, 0, true)
        b.halo('#ff7026', v * 3.33, 3.56, z + 0.21, 1.71)
      }
      barricade(b, e.kind, x, 1.86, z, 6.52)
      if (e.kind === 'fire') {
        for (let i = -2; i <= 2; i++) b.halo('#ff671a', x + i * 1.24, 2.72, z + 0.27, 2.69)
        for (let i = 0; i < 17; i++)
          b.addShape(
            'tusk',
            i % 2 ? '#ff5318' : '#ffcc39',
            i * 0.38 - 3,
            2.59,
            z,
            0.63,
            1.38 + 0.76 * Math.sin(t * 13 + i),
            0.76,
            0,
            0,
            0,
            true,
          )
      } else {
        b.tube(c, 0, 2.73, z, 1.16, 7, 0, PI / 2)
        for (const v of [-1, 1]) b.tube(GOLD, 2.6 * v, 2.72, z, 1.26, 0.46, 0, PI / 2)
      }
      break
    case 'rock':
      b.shadow(x, z, 2.94, 2.5)
      b.addShape('rock', '#692d28', x, 1.07, z, 2.25, 2.25, 2.25, t * 4.5, 0.6)
      b.hoop('#ff6135', x, 1.11, z, 2.24, 0, 1.45)
      b.addShape('band', '#ffad44', x, 1.08, z, 2.22, 2.22, 2.22, t * 4.5, 0, 0, true)
      break
    case 'pendulum': {
      b.box(INK, 0, 5.97, z, 8, 0.42, 0.54)
      const rod = Math.hypot(x, 4)
      b.tube('#cab591', x / 2, 4, z, 0.16, rod, 0, Math.atan2(x, 4))
      b.stone('#512134', x, 2, z, 1.91)
      b.hoop('#ff4624', x, 2, z, 1.99)
      for (let j = 0; j < 8; j++)
        b.glow('#ffb651', x + Math.cos((j * PI) / 4), 2 + Math.sin((j * PI) / 4), z, 0.32, 0.32, 0.38, PI / 4)
      break
    }
    case 'platform':
      b.shadow(x, z, 3.4, 3.16)
      b.addShape('bevel', INK, x, 0.49, z, 2.04, 0.99, 2.14)
      b.addShape('bevel', '#26b8ac', x, 0.98, z, 2.16, 0.18, 2.36)
      b.glow('#ff6d32', x, 0.41, z + 1.09, 2, 0.36, 0.086)
      chevron(b, x, z + 2.55, PALE)
      break
    case 'spring':
    case 'boost': {
      const color = e.kind === 'spring' ? '#61ff9c' : '#36ddff'
      b.box(INK, x, 0.024, z, 1.97, 0.12, 3.64)
      for (let i = -1; i <= 1; i++) chevron(b, x, z + 1.07 * i, color)
      for (const v of [-1, 1]) b.glow(color, x + v * 0.94, 0.113, z, 0.096, 0.094, 3.68)
    }
  }
}
export function nearObjects(b: Solids, run: Run, x: number, far: number) {
  for (const e of run.track.entities) {
    if (!e.spent && e.s - run.progress < Math.min(64, far)) object(b, e, run, x)
    // Keep physical obstacles on screen as the player passes them.
    else if (
      e.spent &&
      !e.shattered &&
      !run.safe &&
      e.s - run.progress > -5 &&
      e.s - run.progress <= 0.55 &&
      e.kind !== 'coin' &&
      e.kind !== 'item'
    )
      object(b, e, run, x)
  }
}
