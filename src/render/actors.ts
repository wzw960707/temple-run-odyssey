import { heroes, skins } from '../data/items'
import type { Run } from '../game/run'
import { GOLD, INK, PALE, PI, Solids } from './solids'
import type { Scarf } from './ribbon'

const brass = '#c8904a'
const leather = '#583036'
const edge = '#ffe9aa'

export function adventurer(
  b: Solids,
  run: Run,
  x: number,
  z: number,
  yaw: number,
  ribbon: Scarf,
  preview = false,
) {
  const { profile, time, flying } = run
  const hero = heroes[profile.hero],
    skin = skins[profile.skin]
  const phase = run.active('phase')
  const coat = phase ? '#b96dff' : skin.color || hero.color
  const scarf = skin.scarf || hero.scarf
  const slide = run.sliding > 0 && run.y < 0.5
  const pace = run.distance * 0.924
  const stride = preview ? 0 : run.airborne ? 0.64 : Math.sin(pace)
  const bob = preview ? 0.018 * Math.sin(time * 2) : run.airborne || slide ? 0 : 0.065 * Math.abs(stride)
  const y = run.y + bob,
    hip = slide ? 0.31 : 0.96
  const lean = preview ? 0 : slide ? 1.08 : flying ? -0.9 : -0.17
  const roll = (x - run.lane * 2.25) * 0.06
  const spin = preview ? 0 : stride * 0.13
  const orb = (
    color: string,
    cx: number,
    cy: number,
    cz: number,
    w: number,
    h = w,
    d = w,
    rx = 0,
    ry = 0,
    rz = 0,
  ) => b.addShape('sphere', color, cx, cy, cz, w, h, d, rx, ry, rz)
  if (!run.track.entities.some((e) => e.kind === 'gap' && !e.shattered && Math.abs(e.s - run.progress) < 2.5))
    b.shadow(x, z, 1.63 + run.y * 0.23, slide ? 2.5 : 1.05 + run.y * 0.19)
  b.origin(x, y + hip, z, lean, -yaw + spin, roll)
  b.addShape('body', coat, 0, 0.35, 0, 0.72, 0.79, 0.49)
  b.addShape('mantle', coat, 0, -0.075, 0.015, 0.77, 0.34, 0.56)
  b.addShape('mantle', brass, 0, -0.202, 0.015, 0.756, 0.085, 0.55)
  b.addShape('disc', leather, 0, 0.05, 0, 0.69, 0.155, 0.54)
  for (const side of [-1, 1]) {
    b.addShape('disc', brass, 0, 0.05 + side * 0.064, 0, 0.69, 0.026, 0.55)
    // Crossed harness and a star reliquary on the back.
    b.addShape('bevel', leather, side * 0.142, 0.433, 0.203, 0.104, 0.652, 0.055, -0.054, 0, -side * 0.51)
    b.addShape('bevel', brass, side * 0.153, 0.424, -0.203, 0.055, 0.58, 0.047, 0.06, 0, -side * 0.49)
    b.addShape('disc', GOLD, 0, 0.376, 0.234 * side, 0.316, 0.066, 0.316, PI / 2)
    b.addShape('disc', INK, 0, 0.376, 0.27 * side, 0.249, 0.04, 0.249, PI / 2)
    b.addShape('gem', '#75f7ff', 0, 0.377, 0.303 * side, 0.147, 0.217, 0.092, 0, 0, 0, true)
    b.addShape('gem', GOLD, 0, 0.049, 0.278 * side, 0.19, 0.18, 0.065)
  }
  // Short cloak panels, collar and neck.
  b.tube(hero.skin, 0, 0.771, 0, 0.29, 0.31)
  for (let i = 0; i < 3; i++)
    b.addShape(
      'band',
      scarf,
      0,
      0.669 + i * 0.066,
      0,
      0.72 - i * 0.06,
      0.628 - i * 0.055,
      1.31,
      PI / 2,
      0,
      0.1,
    )
  b.addShape('disc', scarf, 0, 0.732, 0, 0.606, 0.14, 0.513)
  b.addShape('face', hero.skin, 0, 1.071, -0.035, 0.575, 0.632, 0.56)
  orb(hero.hair, 0, 1.169, 0.062, 0.665, 0.619, 0.605)
  // A swept fringe, sidelocks, pinned hair and ear pendants.
  for (const v of [-1, 1]) {
    orb(hero.skin, v * 0.264, 1.039, -0.016, 0.104, 0.169, 0.12)
    b.addShape('gem', GOLD, 0.289 * v, 0.939, -0.079, 0.061, 0.133, 0.068)
    b.addShape('lock', hero.hair, v * 0.258, 1.116, -0.128, 0.15, 0.48, 0.203, -0.02, 0, v * 0.05)
    for (let j = 0; j < 3; j++) {
      b.addShape(
        'lock',
        hero.hair,
        v * (0.04 + 0.07 * j),
        1.292 - j * 0.015,
        -0.211 + j * 0.028,
        0.221,
        0.36,
        0.16,
        0.49,
        PI,
        -0.37 + v * 0.22,
      )
      b.addShape(
        'lock',
        hero.hair,
        v * (0.05 + j * 0.075),
        1.16 - j * 0.02,
        0.233 - j * 0.024,
        0.213,
        0.465,
        0.204,
        0.06,
        0,
        v * 0.27,
      )
    }
    orb('#fff1da', v * 0.117, 1.063, -0.29, 0.126, 0.07, 0.046, 0, -v * 0.29, v * 0.094)
    orb(INK, v * 0.116, 1.064, -0.312, 0.063, 0.079, 0.027)
    orb('#ffffff', v * 0.117 - 0.008, 1.079, -0.328, 0.019)
    orb(hero.hair, v * 0.117, 1.135, -0.293, 0.159, 0.029, 0.048, 0, -v * 0.29, v * 0.17)
  }
  orb(hero.skin, 0, 1.003, -0.306, 0.063, 0.093, 0.066)
  orb('#9d423a', 0, 0.939, -0.289, 0.105, 0.02, 0.026)
  b.addShape('disc', GOLD, 0, 1.249, 0.009, 0.686, 0.052, 0.644)
  b.addShape('gem', edge, 0, 1.246, -0.324, 0.12, 0.186, 0.064)
  if (profile.hero === 1 || profile.hero === 3) {
    b.addShape('mantle', coat, 0, 1.341, 0.017, 0.712, 0.272, 0.675)
    for (const v of [-1, 1])
      b.addShape('tusk', brass, 0.25 * v, 1.47, 0.04, 0.15, 0.32, 0.13, 0, v < 0 ? PI : 0, -0.21 * v)
  } else {
    orb(hero.hair, 0, 1.411, 0.231, 0.313, 0.32, 0.34)
    b.tube(GOLD, 0, 1.333, 0.267, 0.291, 0.073)
    const sway = 0.23 * Math.sin(time * 8)
    b.addShape(
      'lock',
      hero.hair,
      0.048 * sway,
      1.146,
      0.33,
      0.28,
      profile.hero === 2 ? 0.801 : 0.55,
      0.286,
      0.02,
      sway,
      sway,
    )
  }
  // Layered shoulder guards and buckled bracers follow an opposed arm swing.
  for (const v of [-1, 1]) {
    const a = preview ? -0.26 : slide ? -0.92 : flying ? -1.48 : stride * v * 0.93 - 0.18
    const ex = v * 0.412,
      ey = 0.574 - 0.375 * Math.cos(a),
      ez = -0.375 * Math.sin(a)
    b.addShape('limb', coat, ex, (ey + 0.574) / 2, ez * 0.5, 0.252, 0.465, 0.245, a)
    orb(brass, v * 0.375, 0.583, 0, 0.357, 0.312, 0.445)
    orb(coat, v * 0.379, 0.624, 0, 0.345, 0.288, 0.425)
    orb(GOLD, v * 0.429, 0.625, 0.157, 0.106, 0.122, 0.086)
    const bend = a + (preview ? 0.51 : 1.22)
    b.addShape(
      'limb',
      leather,
      ex,
      ey - 0.142 * Math.cos(bend),
      ez - 0.142 * Math.sin(bend),
      0.221,
      0.41,
      0.215,
      bend,
    )
    orb(INK, ex, ey, ez, 0.203)
    for (const at of [0.054, 0.265])
      b.tube(brass, ex, ey - at * Math.cos(bend), ez - at * Math.sin(bend), 0.214, 0.063, bend)
    orb(hero.skin, ex, ey - 0.344 * Math.cos(bend), ez - 0.344 * Math.sin(bend), 0.175, 0.216, 0.181, bend)
  }
  b.reset()
  const anchorZ = Math.sin(lean) * 0.74
  ribbon.update(
    run,
    x - Math.sin(yaw) * anchorZ,
    y + hip + 0.76 * Math.cos(lean),
    z + Math.cos(yaw) * anchorZ,
    yaw,
    preview,
  )
  b.origin(x, y + hip, z, 0, -yaw)
  for (const v of [-1, 1]) {
    const thigh = preview ? 0.07 : slide ? 1.39 : flying ? -0.64 : -stride * v * 0.81 + 0.21
    const shin = preview
      ? -0.06
      : slide
        ? 1.28
        : flying
          ? -1.28
          : thigh - 0.32 - Math.max(0, -Math.cos(pace) * v) * 1.04
    const sx = v * 0.166,
      kneeY = -Math.cos(thigh) * 0.454,
      kneeZ = -Math.sin(thigh) * 0.454
    const footY = kneeY - 0.388 * Math.cos(shin),
      footZ = kneeZ - 0.388 * Math.sin(shin)
    b.addShape('limb', INK, sx, kneeY / 2, kneeZ / 2, 0.326, 0.571, 0.317, thigh)
    orb(leather, sx, kneeY, kneeZ, 0.257)
    b.addShape('limb', leather, sx, (kneeY + footY) / 2, (kneeZ + footZ) / 2, 0.274, 0.505, 0.282, shin)
    b.tube(brass, sx, kneeY - 0.088 * Math.cos(shin), kneeZ - 0.088 * Math.sin(shin), 0.279, 0.072, shin)
    b.tube(GOLD, sx, footY + 0.06 * Math.cos(shin), footZ + 0.06 * Math.sin(shin), 0.212, 0.045, shin)
    b.addShape(
      'boot',
      run.active('boots') ? '#81fa53' : INK,
      sx,
      footY,
      footZ,
      0.258,
      0.248,
      0.415,
      shin * 0.65,
    )
    if (flying)
      b.addShape('cone', '#ffb934', sx, footY - 0.58, footZ + 0.43, 0.28, 1.42, 0.28, PI - 0.66, 0, 0, true)
  }
  b.reset()
  if (run.safe || run.active('shield')) {
    const c = phase ? '#e0acff' : run.active('shield') ? '#8cecff' : PALE
    b.hoop(c, x, run.y + 1.15, z, 2.72, 0.1, Math.sin(time * 5) * 0.6)
    b.hoop(c, x, run.y + 0.84, z, 2.23, PI / 2, 0.4)
  }
  if (run.active('magnet'))
    for (let i = 0; i < 3; i++) b.hoop('#ff6363', x, 0.16, z, 1.6 + ((time * 4 + i) % 3), PI / 2)
}

// The stone warden leans in from the edge of the frame. The mask and its
// articulated arms stay below the next hazard, even on portrait viewports.
export function guardian(
  b: Solids,
  run: Run,
  x: number,
  z: number,
  yaw: number,
  pressure: number,
  portrait: boolean,
) {
  if (pressure < 0.025) return
  const t = run.time
  const boss = run.track.boss
  const stone = boss ? '#63283b' : '#344862'
  const shade = boss ? '#24172d' : '#121e32'
  const eye = boss ? '#ffdf63' : '#ff713c'
  const edge = boss ? '#ffe9aa' : '#d6b77b'
  const gap = portrait ? 3.37 : 3.1
  const side = portrait ? -1 : 1
  const offset = side * (portrait ? 1.14 : 2.25)
  const px = x - Math.sin(yaw) * gap + Math.cos(yaw) * offset
  const pz = z + Math.cos(yaw) * gap + Math.sin(yaw) * offset
  const scale = portrait ? 0.68 : 0.87
  const stride = Math.sin(t * 8.2)
  const rebound = Math.abs(Math.cos(t * 8.2)) * 0.07
  b.shadow(px, pz, 3.35 * scale, 2.65 * scale)
  // The origin is the bridge surface. Every boot sole is above y=0, which
  // keeps the warden grounded while still allowing the articulated stride.
  b.origin(px, 0, pz, 0.1 + pressure * 0.14, -yaw - side * 0.19, 0.04 * Math.sin(t * 5), scale)
  b.addShape('body', shade, 0, 1.52 + rebound, 0, 2.65, 2.28, 1.74)
  b.addShape('mantle', stone, 0, 1.66 + rebound, -0.1, 2.44, 1.58, 1.58)
  b.addShape('mask', stone, 0, 2.45 + rebound, 0.02, 1.82, 1.72, 1.48)
  b.addShape('mask', shade, 0, 2.33 + rebound, 0.56, 0.89, 0.74, 0.62)
  b.addShape('gem', edge, 0, 2.93 + rebound, 0.66, 0.68, 1.3, 0.3)
  b.addShape('gem', shade, 0, 2.98 + rebound, 0.79, 0.47, 0.78, 0.13)
  b.addShape('gem', eye, 0, 2.97 + rebound, 0.87, 0.28, 0.48, 0.09, 0, 0, 0, true)
  b.halo(eye, 0, 2.97 + rebound, 0.96, 1.16)
  b.addShape('gem', edge, 0, 2.36 + rebound, 0.86, 0.34, 0.68, 0.18)
  for (const v of [-1, 1]) {
    const armSwing = stride * v * 0.5
    b.addShape('tusk', edge, v * 0.72, 3.05 + rebound, 0.03, 0.51, 1.42, 0.61, -0.1, v < 0 ? PI : 0, -0.38)
    b.addShape('mask', stone, v * 0.74, 2.55 + rebound, 0.18, 0.56, 1.2, 0.58, 0.1, 0, -v * 0.46)
    b.addShape('limb', stone, v * 1.42, 1.62 + armSwing * 0.2, -0.22, 0.8, 1.68, 0.83, 1.08 + armSwing)
    b.tube(edge, v * 1.43, 1.05 + armSwing * 0.2, -0.62, 0.82, 0.25, PI / 2)
    b.addShape('sphere', shade, v * 1.43, 0.81 + armSwing * 0.2, -0.83, 0.86, 0.76, 0.7)
    for (let i = -1; i <= 1; i++) {
      const clawX = v * (1.43 + i * 0.25)
      b.addShape('tusk', edge, clawX, 0.38, -1.12, 0.2, 0.7, 0.22, -1.35, 0, -0.24 * v)
    }
  }
  // Two complete legs alternate their stride. The planted foot is always at
  // the bridge plane, with dust and core light selling weight and momentum.
  for (const v of [-1, 1]) {
    const phase = stride * v
    const thigh = -0.1 + phase * 0.46
    const shin = -0.14 + phase * 0.78
    const kneeY = 0.76 + Math.max(0, -phase) * 0.16
    const kneeZ = -Math.sin(thigh) * 0.42
    const footY = Math.max(0.14, kneeY - 0.45 * Math.cos(shin))
    const footZ = kneeZ - 0.45 * Math.sin(shin)
    b.addShape('limb', stone, v * 0.57, kneeY * 0.55, kneeZ * 0.5, 0.55, 0.95, 0.57, thigh)
    b.addShape('sphere', shade, v * 0.57, kneeY, kneeZ, 0.5, 0.5, 0.5)
    b.addShape('limb', stone, v * 0.57, (kneeY + footY) * 0.5, (kneeZ + footZ) * 0.5, 0.48, 0.92, 0.5, shin)
    b.addShape('boot', shade, v * 0.57, footY, footZ - 0.05, 0.6, 0.36, 0.82, shin * 0.5)
    b.tube(edge, v * 0.57, footY + 0.22, footZ, 0.3, 0.08, shin)
    b.addShape('gem', eye, v * 0.57, footY + 0.12, footZ - 0.43, 0.12, 0.22, 0.08, 0, 0, 0, true)
    for (let i = 0; i < 3; i++) {
      const dust = 0.18 + i * 0.18
      b.addShape('gem', edge, v * (0.57 + Math.sin(t * 7 + i) * dust), 0.08 + i * 0.07, footZ - 0.26 + Math.cos(t * 6 + i) * 0.16, 0.11, 0.2, 0.11, 0, 0, t * 3 + i, true)
    }
  }
  b.hoop(eye, 0, 1.76 + rebound, 0.08, 1.12, 0, t * 0.4)
  b.glow(eye, 0, 1.7 + rebound, 0.29, 0.42, 0.42, 0.08, 0.78)
  b.reset()
}
