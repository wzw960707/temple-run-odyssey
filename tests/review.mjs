import { chromium } from 'playwright-core'
import { mkdirSync, writeFileSync, existsSync } from 'node:fs'
import { preview } from 'vite'
import { PNG } from 'pngjs'
import assert from 'node:assert/strict'

// Capture at the same distances on fast and slow GPUs. Drive only the browser clock
// and public controls. No test-only API or modification of Run or its entities.
const label = process.argv[2] || 'review'
const out = 'test-results/' + label
mkdirSync(out, { recursive: true })
const server = await preview({ preview: { host: '127.0.0.1', port: 4196 } })
const url = 'http://127.0.0.1:' + server.httpServer.address().port
const executablePath =
  process.env.CHROME_PATH ||
  ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find(existsSync)
const browser = await chromium.launch({
  executablePath,
  args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
})
const errors = [],
  results = []
try {
  for (const [mode, width, height] of [
    ['desk', 1280, 800],
    ['touch', 390, 844],
    ['short', 844, 390],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      hasTouch: mode !== 'desk',
      isMobile: mode !== 'desk',
    })
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text())
    })
    page.on('response', (res) => {
      if (res.status() >= 400) errors.push(res.url())
    })
    await page.addInitScript(() => {
      const queue = new Map()
      let id = 0,
        tick = 0
      window.requestAnimationFrame = (fn) => {
        queue.set(++id, fn)
        return id
      }
      window.cancelAnimationFrame = (key) => queue.delete(key)
      window.nextFrame = () => {
        tick = (tick || performance.now()) + 100
        const batch = [...queue.values()]
        queue.clear()
        batch.forEach((fn) => fn(tick))
      }
      // Count draw calls and submitted triangles per frame without GPU readback.
      const gl = WebGL2RenderingContext.prototype
      window.budget = { calls: 0, triangles: 0 }
      for (const fn of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) {
        const draw = gl[fn]
        gl[fn] = function (...args) {
          window.budget.calls++
          if (args[0] === this.TRIANGLES)
            window.budget.triangles +=
              ((fn.includes('Elements') ? args[1] : args[2]) * (fn.includes('Instanced') ? args.at(-1) : 1)) /
              3
          return draw.apply(this, args)
        }
      }
    })
    const act = (a) =>
      page
        .locator('[data-action="' + a + '"]')
        .first()
        .evaluate((b) => b.click())
    const start = async () => {
      await page.goto(url, { waitUntil: 'networkidle' })
      await page.evaluate(() => document.fonts.ready)
      await act('endless')
      if (await page.locator('.intro').count()) await act('begin')
      await page.locator('.world canvas[data-realm]').waitFor({ state: 'attached' })
    }
    const step = () =>
      page.evaluate(() => {
        window.budget = { calls: 0, triangles: 0 }
        window.nextFrame()
        return parseInt(document.querySelector('#meters')?.textContent)
      })
    const shot = async (name) => {
      await page.waitForTimeout(350)
      const state = await page.evaluate(() => {
        const nodes = [
          '.meters',
          '.where',
          '.run-tools',
          '#combo',
          '#effects',
          '#hint',
          '#skill',
          '#feedback',
          '#realm-intro',
          '#pursuit',
          '#ready',
        ]
        const boxes = nodes.flatMap((id) => {
          const el = document.querySelector(id),
            r = el?.getBoundingClientRect()
          if (!r?.width || !r.height || el.hidden) return []
          return [{ id, x: r.left, y: r.top, right: r.right, bottom: r.bottom }]
        })
        const overlaps = []
        for (let i = 0; i < boxes.length; i++)
          for (const a of boxes.slice(i + 1)) {
            const b = boxes[i]
            if (
              Math.min(a.right, b.right) - Math.max(a.x, b.x) > 1 &&
              Math.min(a.bottom, b.bottom) - Math.max(a.y, b.y) > 1
            )
              overlaps.push([a.id, b.id])
          }
        return {
          meters: document.querySelector('#meters')?.textContent,
          hint: document.querySelector('#hint')?.textContent,
          pursuit: document.querySelector('#pursuit')?.textContent,
          ...window.budget,
          overlaps,
        }
      })
      const png = PNG.sync.read(await page.screenshot({ path: out + '/' + mode + '-' + name + '.png' }))
      const hist = new Map()
      for (let i = 0; i < png.data.length; i += 4) {
        const key = png.data.readUInt32BE(i)
        hist.set(key, (hist.get(key) || 0) + 1)
      }
      const top3 =
        (100 *
          [...hist.values()]
            .sort((a, b) => b - a)
            .slice(0, 3)
            .reduce((a, b) => a + b, 0)) /
        (png.width * png.height)
      results.push({ mode, name, ...state, top3: +top3.toFixed(2) })
      console.log(results.at(-1))
    }
    const cdp = await page.context().newCDPSession(page)
    const swipe = async (dx, dy) => {
      const x = Math.floor(width * 0.51),
        y = Math.floor(height * 0.65)
      for (const [type, touchPoints] of [
        ['touchStart', [{ x, y }]],
        ['touchMove', [{ x: x + dx, y: y + dy }]],
        ['touchEnd', []],
      ])
        await cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
    }
    await start()
    let m = 0,
      first
    for (let i = 0; i < 64; i++) {
      m = await step()
      if (m === 16) await shot('approach')
      if (m === 22) await shot('cue')
      if (m >= 42) break
    }
    await shot('chase')
    await act('pause')
    await act('retry')
    await page.waitForFunction(() => !!document.querySelector('canvas[data-realm]'), null, { polling: 50 })
    await act('pause')
    await act('home')
    const runs = await page.evaluate(
      () => JSON.parse(localStorage.getItem('astral-temple.save.v1')).stats.runs,
    )
    await start()
    for (let i = 0; i < 55; i++) {
      m = await step()
      if (!first && (await page.locator('#hint').textContent())) {
        first = m
        if (mode === 'desk') await page.keyboard.press('ArrowUp')
        else await swipe(0, -90)
      }
      if (m >= 33) break
    }
    const collision = await page.locator('.stage.alarm').count()
    console.log({ mode, first, collision, runs })
    results.push({ mode, first, collision, runs })
    await shot('landing')
    if (mode === 'touch') {
      const reach = async (goal) => {
        for (let frame = 0; frame < 75 && m < goal; frame++) m = await step()
        assert.ok(m >= goal, 'touch route should reach ' + goal)
      }
      await reach(59)
      await swipe(0, 85)
      await reach(63)
      await shot('slide')
      await reach(75)
      await swipe(-95, 0)
      await reach(104)
      await shot('spring')
      await reach(118)
      await swipe(95, 0)
      await step()
      assert.equal(await page.locator('#hint .ack').count(), 1)
      await reach(146)
      assert.equal(await page.locator('.stage.alarm').count(), 0)
      await shot('turn')
    }
    if (mode !== 'short') {
      await act('pause')
      await act('home')
      for (const panel of ['hero', 'shop', 'atlas']) {
        await act(panel)
        await page.locator('.world canvas[data-engine]').waitFor({ state: 'attached' })
        for (let j = 0; j < 5; j++) await step()
        await shot(panel)
        await act('home')
      }
    }
    await page.close()
  }
  assert.deepEqual(errors, [])
  writeFileSync(out + '/review.json', JSON.stringify(results, null, 2))
  if (label !== 'baseline') {
    assert.deepEqual(
      results.filter(
        (s) => s.collision || (s.runs !== undefined && (s.runs !== 1 || !s.first)) || s.overlaps?.length,
      ),
      [],
    )
  }
} finally {
  await browser.close()
  await new Promise((resolve) => server.httpServer.close(resolve))
}
