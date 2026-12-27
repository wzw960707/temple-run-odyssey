import { heroes, skins } from '../data/items'
import type { Run } from '../game/run'
import { GOLD, INK, PALE, PI, Solids } from './solids'

export function adventurer(b: Solids, run: Run, x: number, z: number, yaw: number) {
  const { profile, time, sliding, flying } = run
  const hero = heroes[profile.hero],
    skin = skins[profile.skin]
  const phase = run.active('phase'),
    coat = phase ? '#b96dff' : skin.color || hero.color
  const scarf = skin.scarf || hero.scarf
  const runPhase = run.distance * 0.924
  const stride = run.airborne ? 0.56 : Math.sin(runPhase)
  const bob = run.airborne ? 0 : Math.abs(Math.cos(runPhase)) * 0.092
  const slide = sliding > 0 && run.y < 0.5,
    y = run.y + bob
  b.addShape('disc', '#172133', x, 0.027, z, 1.04, 0.026, 0.74, 0, 0, 0, true)
  const lean = slide ? 1.04 : flying ? -0.86 : -0.16
  const hip = slide ? 0.34 : 1.0
  b.origin(x, y + hip, z, lean, -yaw, (x - run.lane * 2.25) * 0.055, 1)
  b.addShape('taper', coat, 0, 0.32, 0, 0.76, 0.76, 0.48, PI)
  b.box('#5f3025', 0, 0.08, 0, 0.66, 0.14, 0.52)
  b.box(GOLD, 0, 0.09, 0.28, 0.18, 0.16, 0.052)
  b.addShape('taper', coat, 0, -0.025, 0, 0.79, 0.26, 0.61)
  b.tube(scarf, 0, 0.756, 0, 0.65, 0.22)
  b.tube(GOLD, 0, 0.64, 0, 0.62, 0.05)
  b.stone(hero.skin, 0, 1.048, 0, 0.62, 0.66, 0.62)
  b.stone(hero.hair, 0, 1.151, 0.064, 0.688, 0.655, 0.666)
  b.box(GOLD, 0, 1.167, 0.362, 0.44, 0.058, 0.07)
  if (profile.hero === 0 || profile.hero === 2) {
    b.stone(hero.hair, 0, 1.24, 0.38, 0.22, 0.24, 0.28)
    b.stone(hero.hair, Math.sin(time * 12) * 0.12, 1.04, 0.55, 0.26, 0.61, 0.32, 0.25)
  } else {
    b.tube(coat, 0, 1.27, 0, 0.67, 0.26)
    b.tube(GOLD, 0, 1.17, 0, 0.68, 0.078)
  }
  b.glow('#80ffff', 0, 0.38, 0.253, 0.218, 0.218, 0.056, PI / 4)
  for (let i = 0; i < 7; i++) {
    b.box(
      scarf,
      -0.12 - 0.064 * i,
      0.78 - 0.055 * i + 0.078 * Math.cos(i * 0.85 - time * 9),
      0.34 + 0.153 * i,
      0.22 - i * 0.009,
      0.064,
      0.235,
      0.27,
      -0.27,
      0.48,
    )
  }
  for (const v of [-1, 1]) {
    b.stone(GOLD, 0.394 * v, 0.613, 0, 0.36, 0.29, 0.41)
    const armRot = slide ? -0.8 : flying ? -1.88 : stride * v * 0.9 - 0.16
    const elbowY = 0.58 - 0.403 * Math.cos(armRot),
      elbowZ = -0.403 * Math.sin(armRot)
    b.tube(hero.skin, 0.403 * v, (elbowY + 0.586) / 2, elbowZ / 2, 0.203, 0.43, armRot)
    b.stone(coat, 0.405 * v, elbowY, elbowZ, 0.221)
    const forearm = armRot + 1.27
    b.tube(
      '#754130',
      0.414 * v,
      elbowY - 0.185 * Math.cos(forearm),
      elbowZ - 0.185 * Math.sin(forearm),
      0.208,
      0.386,
      forearm,
    )
    b.stone(GOLD, 0.412 * v, elbowY - 0.37 * Math.cos(forearm), elbowZ - 0.37 * Math.sin(forearm), 0.214)
  }
  b.reset()
  for (const v of [-1, 1]) {
    b.origin(x, y + hip, z, 0, -yaw)
    const thigh = slide ? 1.39 : flying ? -0.64 : -stride * v * 0.78 + 0.27
    const shin = slide ? 1.28 : flying ? -1.28 : thigh - 0.19 - Math.max(0, -Math.cos(runPhase) * v) * 1.04
    const sx = v * 0.178,
      kneeY = -Math.cos(thigh) * 0.46,
      kneeZ = -Math.sin(thigh) * 0.46
    const footY = kneeY - 0.407 * Math.cos(shin),
      footZ = kneeZ - 0.407 * Math.sin(shin)
    b.tube(INK, sx, kneeY / 2, kneeZ / 2, 0.279, 0.49, thigh)
    b.stone(INK, sx, kneeY, kneeZ, 0.279)
    b.tube('#572f26', sx, (kneeY + footY) / 2, (kneeZ + footZ) / 2, 0.26, 0.45, shin)
    b.tube(GOLD, sx, kneeY - 0.082 * Math.cos(shin), kneeZ - 0.082 * Math.sin(shin), 0.274, 0.082, shin)
    b.box(
      run.active('boots') ? '#81fa53' : INK,
      sx,
      footY - 0.034,
      footZ - 0.064,
      0.265,
      0.184,
      0.413,
      shin * 0.74,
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

// A full stone pursuer emerges over the lower edge when the guard is alerted.
export function guardian(b: Solids, run: Run, x: number, z: number, yaw: number, pressure: number) {
  const t = run.time,
    c = run.track.boss ? '#682535' : '#26334c',
    gold = run.track.boss ? '#ef9437' : '#755343'
  const eye = run.track.boss ? '#ffea52' : '#ff4128'
  const gap = 4.38 - 1.12 * pressure
  const h = 0.58 + 1.33 * pressure + 0.11 * Math.cos(t * 9)
  b.origin(
    x - Math.sin(yaw) * gap + Math.cos(yaw) * 1.24 * pressure,
    h,
    z + Math.cos(yaw) * gap + Math.sin(yaw) * 1.24 * pressure,
    0,
    -yaw,
  )
  b.stone(INK, 0, -0.86, 0, 2.76, 2.6, 1.75)
  b.box(c, 0, 0.01, 0, 1.55, 1.32, 1.36)
  b.box(gold, 0, 0.71, 0, 1.95, 0.17, 1.46)
  b.box(c, 0, 0.78, 0, 1.6, 0.15, 1.28)
  b.glow(eye, 0, 0.52, 0.71, 0.31, 0.31, 0.1, PI / 4)
  for (const v of [-1, 1]) {
    b.addShape('taper', gold, v * 0.92, 0.94, 0, 0.32, 1.02, 0.46, 0, 0, -v * 0.44)
    b.glow(eye, 0.38 * v, 0.168, 0.696, 0.52, 0.154, 0.096, 0.25 * v)
    b.stone(c, v * 1.22, -0.29, 0, 1.38, 1.32, 1.51)
    b.box(gold, v * 1.42, 0.12, 0, 0.91, 0.23, 1.15, 0, 0, -v * 0.29)
    const reach = Math.sin(t * 7) * v
    b.stone(c, v * 1.71, -0.05 + 0.25 * reach, -1.1, 1.12, 1.14, 1.64)
    b.tube(gold, v * 1.73, 0.06, -1.64, 1.04, 0.34, PI / 2)
    for (let i = 0; i < 3; i++) {
      b.box(c, (1.48 + 0.25 * i) * v, 0.17 + reach * 0.19, -1.94, 0.236, 0.44, 0.83, 0.22)
      b.addShape('cone', gold, (1.47 + 0.25 * i) * v, 0.35 + reach * 0.19, -2.48, 0.28, 0.71, 0.29, -1.41)
    }
  }
  b.reset()
}
