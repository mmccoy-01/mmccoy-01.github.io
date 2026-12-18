import { test } from 'node:test'
import assert from 'node:assert/strict'
import { hangingCloth } from './public/banner.js'
import { frameWindow, visibleCrop } from './public/viewport.js'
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

test('pinch zoom preserves the pool coordinates under a finger and bounds memory use', () => {
  const full = [0.96, 1, 0.025, 0]
  const width = 390,
    height = 844,
    budget = 3300000
  for (const scale of [1, 1.5, 2, 3, 5]) {
    const view = {
      scale,
      width: width / scale,
      height: height / scale,
      offsetLeft: width * 0.24 * (1 - 1 / scale),
      offsetTop: height * 0.4 * (1 - 1 / scale),
    }
    const box = frameWindow(width, height, { left: 0, top: 0 }, view, 3, budget)
    const crop = visibleCrop(full, width, height, box)
    assert(box.pixelsX * box.pixelsY < budget + 4096)
    assert(box.x <= view.offsetLeft && box.x + box.w >= view.offsetLeft + view.width)
    assert(box.y <= view.offsetTop && box.y + box.h >= view.offsetTop + view.height)
    const px = view.offsetLeft + view.width * 0.6,
      py = view.offsetTop + view.height * 0.47
    assert(
      Math.abs(((px - box.x) / box.w) * crop[0] + crop[2] - ((px / width) * full[0] + full[2])) <
        1e-8,
    )
    assert(
      Math.abs(((py - box.y) / box.h) * crop[1] + crop[3] - ((py / height) * full[1] + full[3])) <
        1e-8,
    )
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
