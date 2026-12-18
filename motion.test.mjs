import { exposure } from './public/dove.js'
import { terraceBreeze } from './public/terrace.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { hangingCloth } from './public/banner.js'
import { frameSize } from './public/viewport.js'
import { reservoir } from './public/water.js'

test('cloth stays pinned and its hem remains within the rendered bounds', () => {
  const { shape, advance } = hangingCloth()
  let min = Infinity,
    max = -Infinity
  for (let frame = 0; frame < 3600; frame++) {
    advance(1 / 30)
    assert.equal(shape[0], 0)
    assert.equal(shape[1], 0)
    assert.equal(shape[2], 0)
    min = Math.min(min, shape[48])
    max = Math.max(max, shape[48])
    assert.ok(shape[49] > 1.91 && shape[49] < 2.07)
    for (let j = 4; j < shape.length; j += 4) {
      const segment = Math.hypot(
        shape[j] - shape[j - 4],
        shape[j + 1] - shape[j - 3],
        shape[j + 2] - shape[j - 2],
      )
      assert.ok(Math.abs(segment - 1 / 6) < 0.004)
    }
  }
  assert.ok(max - min > 0.08 && min > -0.29 && max < 0.29)
})

test('tap projection, pause, expiration and rapid input', (t) => {
  const host = new EventTarget()
  host.closest = () => null
  const canvas = {
    closest: () => null,
    parentElement: host,
    getBoundingClientRect: () => ({ left: 10, top: 20, width: 400, height: 800 }),
  }
  const project = (x, y) => (y < 0.4 ? null : { x, y, aspect: 0.5, horizon: 0.25, focal: 0.625 })
  const pool = reservoir(canvas, project)
  t.after(() => pool.dispose())
  const { impacts } = pool
  let ts = 0
  function tap(y) {
    const event = Object.assign(new Event('pointerdown'), { clientX: 310, clientY: y })
    Object.defineProperty(event, 'timeStamp', { value: (ts += 230) })
    host.dispatchEvent(event)
  }
  globalThis.matchMedia = () => ({ matches: true })
  t.after(() => {
    delete globalThis.matchMedia
  })
  pool.start()
  tap(44)
  assert.ok(impacts.every((n) => n === 0))
  tap(620)
  assert.equal(impacts[0], 0.25)
  assert.equal(impacts[1], 1.25)
  pool.advance(0.1)
  pool.pause()
  const still = impacts.slice()
  tap(450)
  pool.advance(1)
  assert.deepEqual(impacts, still)
  pool.start()
  for (let i = 0; i < 21; i++) tap(620)
  assert.ok(impacts.every(Number.isFinite))
  pool.advance(3.7)
  for (let j = 3; j < impacts.length; j += 4) assert.ok(impacts[j] < 0.2)
})

test('zoom retains the full scene aspect and fits the phone pixel budget', () => {
  for (const [width, height] of [
    [390, 844],
    [844, 390],
    [320, 1000],
    [1440, 900],
  ]) {
    let previous = 0
    for (const scale of [1, 1.1, 1.5, 2, 3, 5]) {
      const { pixelsX, pixelsY } = frameSize(width, height, 3, scale, 2100000)
      assert(Math.abs(pixelsX * height - pixelsY * width) <= (width + height) / 2)
      assert(pixelsX <= 4096 && pixelsY <= 4096)
      assert(pixelsX * pixelsY <= (scale === 1 ? 2100000 : 4800000) + 4096)
      assert(pixelsX >= previous)
      previous = pixelsX
    }
  }
})

test('a still visitor sees continuous water before any automatic drops', () => {
  const canvas = { closest: () => null, parentElement: new EventTarget() }
  const pool = reservoir(canvas, () => {
    throw Error('unexpected splash')
  })
  pool.start()
  for (let i = 0; i < 300; i++) pool.advance(1 / 60)
  assert(pool.impacts.every((v) => v === 0))
  pool.dispose()
})

test('silk lags the branch and both remain bounded in the breeze', () => {
  const sample = terraceBreeze()
  let peak = 0,
    lag = 0
  for (let i = 0; i < 7200; i++) {
    const [ribbon, leaves, flutter] = sample(1 / 30)
    assert(Math.abs(ribbon) < 1.62 && Math.abs(leaves) < 1.62 && Math.abs(flutter) < 0.55)
    peak = Math.max(peak, leaves)
    lag = Math.max(lag, Math.abs(ribbon - leaves))
  }
  assert(peak > 0.46 && lag > 0.04)
})

test('dove unfolds and flares through separate poses at the top of the wingbeat', () => {
  const tile = (kind, t) => exposure(kind, t, 1.8, 8, 1, 0)
  assert.equal(tile('rest', 0), 0)
  assert.equal(tile('leave', 0), 0)
  assert.equal(tile('land', 1), 0)
  for (let i = 0; i <= 100; i++) {
    const pose = tile('hop', i / 100)
    assert(pose === 0 || (pose >= 45 && pose <= 48))
  }
  for (let j = 0; j < 8; j++) {
    const t = 0.085 + ((j + 0.5) * 0.105) / 8
    assert.equal(tile('leave', t), 65 + j)
    assert.equal(tile('land', 1 - t), 80 - j)
  }
  for (const kind of ['leave', 'land']) {
    for (let i = 191; i <= 1000; i++) {
      const frame = tile(kind, kind === 'leave' ? i / 1000 : 1 - i / 1000)
      assert(frame >= 49 && frame <= 64)
      if (i === 191) assert.equal(frame, 49)
    }
  }
})
