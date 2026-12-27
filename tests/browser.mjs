import assert from 'node:assert/strict'
import { existsSync, mkdirSync } from 'node:fs'
import { chromium } from 'playwright-core'
import { PNG } from 'pngjs'
import { createServer, preview } from 'vite'

const dev = process.argv.includes('--dev')
const full = process.argv.includes('--all-realms')
const mode = dev ? 'dev' : 'production'
const folder = 'test-results/' + mode
mkdirSync(folder, { recursive: true })
const executablePath =
  process.env.CHROME_PATH ||
  ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((x) => existsSync(x))
const errors = []
const host = '127.0.0.1'
const server = dev
  ? await createServer({ server: { host, port: 5193 }, optimizeDeps: { force: true } })
  : await preview({ preview: { host, port: 4193 } })
if (dev) await server.listen()
const port = server.httpServer.address().port
let browser
try {
  browser = await chromium.launch({ executablePath, args: ['--no-sandbox', '--enable-unsafe-swiftshader'] })
  async function open(width, height, mobile = false) {
    const page = await browser.newPage({ viewport: { width, height }, hasTouch: mobile, isMobile: mobile })
    page.setDefaultTimeout(15000)
    page.on('pageerror', (err) => errors.push(err.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text())
    })
    page.on('response', (res) => {
      if (res.status() >= 400) errors.push(res.status() + ' ' + res.url())
    })
    // Track live WebGL handles, independently of the engine's renderer.info.
    await page.addInitScript(() => {
      const gl = WebGL2RenderingContext.prototype
      window.resources = {}
      for (const kind of ['Texture', 'Buffer', 'Program']) {
        const make = gl['create' + kind],
          drop = gl['delete' + kind]
        const live = new WeakSet()
        window.resources[kind] = 0
        gl['create' + kind] = function (...args) {
          const handle = make.apply(this, args)
          if (handle) {
            live.add(handle)
            window.resources[kind]++
          }
          return handle
        }
        gl['delete' + kind] = function (handle) {
          if (live.delete(handle)) window.resources[kind]--
          return drop.call(this, handle)
        }
      }
    })
    await page.goto('http://' + host + ':' + port, { waitUntil: 'networkidle' })
    await page.locator('.home').waitFor()
    await page.evaluate(() => document.fonts.ready)
    return page
  }
  const act = (page, a) =>
    page
      .locator('[data-action="' + a + '"]')
      .first()
      .click()
  const checkCanvas = async (page, index) => {
    const realm = 'realm-' + String(index + 1).padStart(3, '0')
    const view = page.locator('.world canvas[data-realm="' + realm + '"]')
    await view.waitFor()
    assert.equal(
      await view.evaluate(
        (c) =>
          c.width >= 200 &&
          c.height >= 80 &&
          !!c.getContext('webgl2') &&
          !c.getContext('webgl2').isContextLost(),
      ),
      true,
      realm + ' has a live WebGL2 canvas',
    )
    assert.deepEqual(errors, [])
  }
  async function shot(page, name, selector = 'body') {
    const path = folder + '/' + name + '.png'
    const data =
      selector === 'body'
        ? await page.screenshot({ path })
        : await page.locator(selector).screenshot({ path })
    const png = PNG.sync.read(data),
      buckets = new Set()
    for (let i = 0; i < png.data.length; i += 68) {
      const [r, g, b] = png.data.subarray(i, i + 3)
      buckets.add((r >> 4) * 256 + (g >> 4) * 16 + (b >> 4))
    }
    assert.ok(buckets.size > 55, name + ' cannot be a blank or flat frame')
    return data
  }
  const page = await open(1200, 740)
  let reloads = 0
  page.on('framenavigated', (f) => {
    if (f === page.mainFrame()) reloads++
  })
  await shot(page, 'home')
  // Exercise the formerly failing route first, before three has been loaded.
  await act(page, 'atlas')
  await checkCanvas(page, 0)
  const first = await shot(page, 'atlas', '.preview')
  await act(page, 'next')
  await checkCanvas(page, 1)
  assert.equal(reloads, 0, 'lazy-load must not trigger Vite full-reload')
  await act(page, 'prev')
  await checkCanvas(page, 0)
  await page.selectOption('#era', '9')
  await checkCanvas(page, 99)
  await act(page, 'select:109')
  await checkCanvas(page, 109)
  const last = await shot(page, 'atlas-end', '.preview')
  assert.ok(!first.equals(last))
  await act(page, 'next')
  await checkCanvas(page, 0)
  const count = await page.locator('#era option').count()
  assert.equal(count, 10)
  if (full) {
    for (let era = 0; era < count; era++) {
      await page.selectOption('#era', String(era))
      await checkCanvas(page, era * 11)
      const entries = page.locator('.world-rail button')
      assert.equal(await entries.count(), 11)
      for (let n = 1; n <= 10; n++) {
        await entries.nth(n).evaluate((b) => b.click())
        await checkCanvas(page, era * 11 + n)
      }
      console.log('3D preview reached realm', 11 * (era + 1))
    }
    // Repeat the exact same sequence after warming all instance capacities.
    const snapshots = []
    for (let pass = 0; pass < 3; pass++) {
      for (const era of [0, 2, 6, 9]) {
        await page.selectOption('#era', String(era))
        await checkCanvas(page, era * 11)
      }
      snapshots.push(await page.evaluate(() => ({ ...window.resources })))
    }
    console.log('Atlas WebGL handle counts', snapshots)
    assert.deepEqual(snapshots[2], snapshots[0], 'repeating an atlas tour releases transient WebGL resources')
  }
  await act(page, 'home')
  console.log('Atlas navigation and WebGL frames passed')
  await act(page, 'endless')
  await page.locator('.intro').waitFor()
  await act(page, 'begin')
  await checkCanvas(page, 0)
  await page.waitForFunction(() => parseInt(document.getElementById('meters').textContent) > 2)
  await page.keyboard.press('ArrowLeft')
  await page.keyboard.press('d')
  await page.keyboard.press('Space')
  await page.waitForFunction(() => !document.getElementById('skill').classList.contains('charged'))
  await shot(page, 'endless')
  const frameSample = await page.evaluate(async () => {
    const frames = []
    let last = performance.now()
    for (let i = 0; i < 10; i++) {
      await new Promise((resolve) => requestAnimationFrame(resolve))
      const now = performance.now()
      frames.push(now - last)
      last = now
    }
    const c = document.querySelector('.world canvas[data-realm]')
    const gl = c.getContext('webgl2')
    const info = gl.getExtension('WEBGL_debug_renderer_info')
    return {
      size: [c.width, c.height],
      software: !!info && /swiftshader|llvmpipe/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)),
      medianMs: Math.round(frames.sort((a, b) => a - b)[5]),
    }
  })
  console.log('Desktop RAF sample', frameSample)
  await page.keyboard.press('Escape')
  await page.locator('.paused').waitFor()
  const paused = await page.locator('#meters').innerText()
  await page.waitForTimeout(360)
  assert.equal(await page.locator('#meters').innerText(), paused)
  await act(page, 'resume')
  await page.waitForFunction((prev) => document.getElementById('meters').innerText !== prev, paused)
  // Stay on the spring lane and confirm the first right angle in the live renderer.
  const reach = (meters) =>
    page.waitForFunction((d) => parseInt(document.getElementById('meters').textContent) >= d, meters, {
      timeout: 30000,
    })
  await reach(53)
  await page.keyboard.press('a')
  await reach(59)
  await page.keyboard.press('s')
  await reach(118)
  await page.keyboard.press('ArrowRight')
  await page.locator('#hint .ack').waitFor()
  await checkCanvas(page, 1)
  await shot(page, 'first-turn')
  await act(page, 'pause')
  await act(page, 'home')
  const getSave = () => page.evaluate(() => JSON.parse(localStorage.getItem('astral-temple.save.v1')))
  const saved = await getSave()
  assert.ok(saved.best > 0 && saved.stats.runs === 1 && saved.storySeen)
  assert.deepEqual(saved.unlocked, [0, 1], 'preview must not grant exploration')
  await act(page, 'quests')
  await act(page, 'claim:0')
  await act(page, 'home')
  assert.equal((await getSave()).coins, saved.coins + 30)
  await act(page, 'chapters')
  await checkCanvas(page, 0)
  await act(page, 'select:1')
  await checkCanvas(page, 11)
  assert.equal(await page.locator('[data-action="challenge:1"]').count(), 0)
  await act(page, 'select:0')
  await checkCanvas(page, 0)
  await shot(page, 'chapters')
  await act(page, 'challenge:0')
  await checkCanvas(page, 0)
  await page.locator('#goal').filter({ hasText: '收集金币' }).waitFor()
  await page.waitForFunction(() => document.getElementById('goal').textContent.includes('1584'))
  await act(page, 'pause')
  await act(page, 'retry')
  await checkCanvas(page, 0)
  await act(page, 'pause')
  await act(page, 'home')
  console.log(
    'Endless, live 90-degree turn, tutorial, skill, pause/resume, persistence, missions and chapter run passed',
  )
  // Fund a fresh shop fixture without exposing a debug API in the shipped app.
  await page.evaluate(() => {
    const key = 'astral-temple.save.v1',
      p = JSON.parse(localStorage.getItem(key))
    p.coins = 900
    localStorage.setItem(key, JSON.stringify(p))
  })
  await page.reload({ waitUntil: 'networkidle' })
  await act(page, 'shop')
  await checkCanvas(page, 0)
  assert.equal(await page.locator('.store article').count(), 10)
  for (const id of [2, 3, 4, 5, 6, 7, 8, 9, 0, 1]) {
    await act(page, 'select:' + id)
    await checkCanvas(page, 0)
    assert.equal(await page.locator('.relic[aria-pressed=true]').getAttribute('data-action'), 'select:' + id)
  }
  await act(page, 'purchase:power:1')
  await checkCanvas(page, 0)
  assert.equal((await getSave()).levels.shield, 2)
  assert.equal((await getSave()).coins, 825)
  await shot(page, 'shop')
  await act(page, 'home')
  await act(page, 'hero')
  await checkCanvas(page, 0)
  await act(page, 'purchase:hero:1')
  await checkCanvas(page, 0)
  await act(page, 'purchase:skin:1')
  await checkCanvas(page, 0)
  await act(page, 'purchase:talent:0')
  await checkCanvas(page, 0)
  await shot(page, 'characters')
  await act(page, 'home')
  await act(page, 'settings')
  await act(page, 'toggle:music')
  await act(page, 'toggle:low')
  await act(page, 'home')
  await act(page, 'audio')
  await page.reload({ waitUntil: 'networkidle' })
  const profile = await getSave()
  assert.equal(profile.hero, 1)
  assert.equal(profile.skin, 1)
  assert.equal(profile.talents[0], 2)
  assert.ok(!profile.sound && !profile.music && profile.low)
  await act(page, 'guide')
  await page.locator('.keylist').waitFor()
  await act(page, 'home')
  await act(page, 'trophy')
  await page.locator('.task').first().waitFor()
  await act(page, 'home')
  await act(page, 'atlas')
  await page.selectOption('#era', '6')
  await checkCanvas(page, 66)
  // Use a reproducible no-input route for the failure/settlement check. Only
  // the seed draw is fixed, leaving movement, timing and rewards untouched.
  await page.locator('[data-action="travel:66"]').evaluate((button) => {
    const random = Math.random
    try {
      Math.random = () => 0.000002
      button.click()
    } finally {
      Math.random = random
    }
  })
  await checkCanvas(page, 66)
  await page.locator('.finish').waitFor({ timeout: 45000 })
  await shot(page, 'finish')
  await act(page, 'home')
  assert.ok((await getSave()).unlocked.includes(66))
  await page.close()
  console.log('Relics, hero, talent, skin, settings, atlas launch and game over passed')
  const mobile = await open(390, 844, true)
  await shot(mobile, 'phone')
  for (const a of ['shop', 'hero', 'atlas', 'chapters']) {
    await act(mobile, a)
    await checkCanvas(mobile, 0)
    assert.ok(
      await mobile.locator('.inside').evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      a + ' fits mobile width',
    )
    await act(mobile, 'home')
  }
  await act(mobile, 'chapters')
  await mobile.setViewportSize({ width: 360, height: 740 })
  await mobile.locator('.chapter .action').scrollIntoViewIfNeeded()
  assert.ok(
    await mobile.locator('.inside').evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
    'chapters fits narrow phones',
  )
  await mobile.setViewportSize({ width: 390, height: 844 })
  await act(mobile, 'home')
  await act(mobile, 'endless')
  await act(mobile, 'begin')
  await checkCanvas(mobile, 0)
  await mobile.waitForFunction(() => parseInt(document.getElementById('meters').textContent) > 0)
  const cdp = await mobile.context().newCDPSession(mobile)
  const touch = (type, points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points })
  await touch('touchStart', [{ x: 170, y: 635 }])
  await touch('touchMove', [{ x: 170, y: 510 }])
  await touch('touchEnd', [])
  await mobile.locator('#skill').tap()
  await mobile.waitForFunction(() => !document.getElementById('skill').classList.contains('charged'))
  await shot(mobile, 'phone-run')
  await act(mobile, 'pause')
  await mobile.locator('.paused').waitFor()
  await act(mobile, 'home')
  await act(mobile, 'quests')
  await act(mobile, 'claim:0')
  await act(mobile, 'home')
  await act(mobile, 'chapters')
  await act(mobile, 'challenge:0')
  await checkCanvas(mobile, 0)
  await shot(mobile, 'phone-chapter')
  await act(mobile, 'pause')
  await act(mobile, 'home')
  await mobile.evaluate(() => {
    const key = 'astral-temple.save.v1'
    const p = JSON.parse(localStorage.getItem(key))
    p.coins = 900
    localStorage.setItem(key, JSON.stringify(p))
  })
  await mobile.reload({ waitUntil: 'networkidle' })
  for (const [name, actions] of [
    ['hero', ['hero:1', 'skin:1', 'talent:0']],
    ['shop', ['power:1']],
  ]) {
    await act(mobile, name)
    for (const item of actions) {
      await checkCanvas(mobile, 0)
      await mobile.locator('[data-action="purchase:' + item + '"]').tap()
    }
    await checkCanvas(mobile, 0)
    await shot(mobile, 'phone-' + name)
    await act(mobile, 'home')
  }
  // Simulate a corrupted main copy, then reload and ensure all four purchases survive.
  await mobile.evaluate(() => localStorage.setItem('astral-temple.save.v1', '{'))
  await mobile.reload({ waitUntil: 'networkidle' })
  await act(mobile, 'audio')
  const restored = await mobile.evaluate(() => JSON.parse(localStorage.getItem('astral-temple.save.v1')))
  assert.deepEqual(
    [restored.coins, restored.hero, restored.skin, restored.talents[0], restored.levels.shield],
    [440, 1, 1, 2, 2],
  )
  console.log('Touch purchases, mobile chapter, daily claim and backup recovery passed')
  await mobile.close()
  assert.deepEqual(errors, [])
  console.log('PASS', mode, 'desktop and phone · no runtime, console or HTTP errors')
} catch (e) {
  console.error('Browser errors', errors)
  if (browser)
    for (const context of browser.contexts())
      for (const page of context.pages()) {
        console.error((await page.locator('body').innerText()).slice(0, 450))
        await page.screenshot({ path: folder + '/failure.png' }).catch(() => {})
      }
  throw e
} finally {
  await browser?.close()
  if (dev) await server.close()
  else await new Promise((resolve) => server.httpServer.close(resolve))
}
