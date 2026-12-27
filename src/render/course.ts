import { items } from '../data/items'
import { TRACK_LENGTH } from '../data/chapters'
import type { Realm } from '../data/realms'
import { entityX, type Entity, type Stretch } from '../game/track'
import type { Run } from '../game/run'
import { Solids, GOLD, PALE, INK, PI } from './solids'

export function structure(b: Solids, r: Realm, track: Stretch, gaps: number[]) {
  b.clearFrame()
  const end = TRACK_LENGTH
  let start = -3.5
  for (const s of [...gaps, end + 6]) {
    const stop = s - 2.5
    b.box(r.stone, 0, -0.42, -(stop + start) / 2, 6.83, 0.73, stop - start)
    for (const v of [-1, 1]) {
      b.box(INK, v * 3.46, -0.17, -(start + stop) / 2, 0.23, 0.56, stop - start)
      b.glow(r.accent, v * 3.46, 0.121, -(start + stop) / 2, 0.09, 0.034, stop - start)
    }
    start = s + 2.5
  }
  for (let i = 1; i < end / 6 - 1; i++)
    for (const v of [-1, 1]) {
      if (gaps.some((s) => Math.abs(s - i * 6) < 3.2)) continue
      b.box(r.stone, v * 3.48, 0.13, -6 * i, 0.52, 0.65, 0.68)
      b.box(GOLD, v * 3.48, 0.54, -6 * i, 0.57, 0.17, 0.74)
      if (i % 3 === 1) {
        b.tube(INK, v * 3.48, 0.89, -6 * i, 0.39, 0.78)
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
    for (const d of [-1, 1]) {
      if (track.turn !== 0 && d !== track.turn) continue
      b.box(r.stone, d * 32, -0.46, -end, 58, 0.81, 6.75)
      for (const v of [-1, 1]) b.glow(r.accent, d * 32, 0.06, -end + v * 3.36, 58, 0.14, 0.12)
      for (let i = 1; i <= 7; i++) {
        b.box(INK, d * i * 6, 1.75, -end - 3.3, 0.94, 4, 0.96)
        b.box(GOLD, d * i * 6, 3.71, -end - 3.3, 1.17, 0.29, 1.18)
      }
    }
    b.box(INK, 0, 1.52, -end - 3.34, 7, 3.51, 0.37)
    b.box(GOLD, 0, 3.34, -end - 3.34, 7.35, 0.21, 0.75)
    for (const d of [-1, 1]) {
      if (track.turn !== 0 && d !== track.turn) continue
      for (let i = 0; i < 2; i++)
        for (const v of [-1, 1]) {
          b.glow(PALE, d * (0.86 + i * 1.46), 1.77 + v * 0.48, -end - 3, 1.6, 0.33, 0.08, -d * v * 0.78)
        }
    }
  }
  b.finish()
}
function chevron(b: Solids, x: number, z: number, c: string) {
  for (const v of [-1, 1])
    b.addShape('box', c, x + v * 0.31, 0.113, z, 0.84, 0.05, 0.21, 0, -v * 0.65, 0, true)
}
function barricade(b: Solids, kind: string, x: number, y: number, z: number, width: number) {
  b.box('#611d26', x, y, z, width, 0.59, 0.67)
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
        z + 0.35,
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
        arc = f ? f.t * f.t : 0
      const cx = f ? f.x + (px - f.x) * arc : x,
        cz = f ? -run.progress - f.z * (1 - arc) : z
      const cy = f ? f.y + (run.y + 1 - f.y) * arc + Math.sin(f.t * PI) * 1.55 : (e.y ?? 0.92)
      const spin = t * 3.4 + e.s * 0.19
      b.origin(cx, cy + Math.sin(t * 4 + e.s) * 0.068, cz, 0, spin)
      b.addShape('disc', '#ffa024', 0, 0, 0, 0.614, 0.135, 0.614, PI / 2, 0, 0, true)
      for (const v of [-1, 1]) {
        b.hoop('#fff59e', 0, 0, v * 0.072, 0.56)
        b.glow('#ffff86', 0, 0, v * 0.074, 0.231, 0.231, 0.04, PI / 4)
      }
      b.reset()
      return
    }
    case 'item': {
      const color = items[e.power!].color
      b.hoop(color, x, 1.39, z, 1.94, 0, 0.56 * Math.sin(t * 3))
      b.hoop(PALE, x, 1.39, z, 1.64, 0, -0.63 * Math.cos(t * 3))
      for (let i = 0; i < 4; i++)
        b.glow(
          color,
          x + Math.sin(t * 3 + i * 1.57),
          1.39 + Math.cos(t * 3 + i * 1.57),
          z,
          0.14,
          0.14,
          0.18,
          PI / 4,
        )
      break
    }
    case 'pillar':
      b.box('#472535', x, 1.57, z, 1.79, 3.26, 1.82)
      for (const y of [0.19, 2.96]) b.box('#cf6631', x, y, z, 2, 0.5, 2)
      b.glow('#ff9235', x, 1.52, z + 0.96, 0.92, 0.92, 0.11, 0.78)
      b.glow('#ff372d', x, 1.52, z + 1.06, 0.62, 0.62, 0.11, 0.78)
      for (const v of [-1, 1]) b.glow(PALE, x, 1.52, z + 1.15, 0.1, 0.56, 0.07, v * 0.78)
      break
    case 'hurdle':
      barricade(b, e.kind, x, 0.49, z, 6.78)
      break
    case 'gap':
      for (const v of [-1, 1]) {
        b.glow('#fc5931', x, 0, z + v * 2.51, 6.78, 0.22, 0.22)
        b.glow('#ffb73a', x, -0.3, z + v * 2.5, 6.78, 0.16, 0.27)
        for (let i = -1; i <= 1; i++) chevron(b, i * 2.25, z + 4.14, '#ffdd62')
      }
      break
    case 'fire':
    case 'gate':
      for (const v of [-1, 1]) b.box(c, v * 3.31, 1.64, z, 0.48, 3.36, 0.91)
      barricade(b, e.kind, x, 1.86, z, 6.52)
      if (e.kind === 'fire') {
        for (let i = 0; i < 17; i++)
          b.addShape(
            'cone',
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
        for (const v of [-1, 1]) b.box(GOLD, 2.6 * v, 2.72, z, 0.46, 1.27, 1.29)
      }
      break
    case 'rock':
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
      b.box(INK, x, 0.49, z, 2.04, 0.99, 2.14)
      b.box('#26b8ac', x, 0.98, z, 2.16, 0.18, 2.36)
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
export function nearObjects(b: Solids, run: Run, x: number) {
  for (const e of run.track.entities) {
    if (!e.spent && e.s - run.progress < 85) object(b, e, run, x)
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
