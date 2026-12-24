import { exposure, rockDove } from '../public/dove.js'
import { terraceBreeze } from '../public/terrace.js'
import { coverProjection, terraceFit } from '../public/jacket.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { hangingCloth } from '../public/banner.js'
import { frameSize } from '../public/viewport.js'
import { capillarySlopes, poolOptics, reservoir } from '../public/water.js'
import { gardenFlight } from '../public/pollinators.js'

test('fine wave slopes are repeatable and do not tilt the reflected horizon', () => {
  const slopes = capillarySlopes()
  assert.ok(slopes instanceof Uint8Array)
  assert.equal(slopes.length, 128 * 128 * 2)
  assert.deepEqual(slopes, capillarySlopes())
  for (let channel = 0; channel < 2; channel++) {
    let sum = 0, energy = 0
    for (let j = channel; j < slopes.length; j += 2) {
      const slope = slopes[j] - 127.5
      sum += slope
      energy += slope * slope
    }
    assert.ok(Math.abs(sum / (128 * 128)) < 0.1)
    assert.ok(energy / (128 * 128) > 1)
  }
})

test('refraction preserves the normals and redistributes light across the tile seam', () => {
  const slopes = capillarySlopes()
  const tile = poolOptics(slopes)
  assert.equal(tile.length, 128 * 128 * 4)
  const totals = [0, 0]
  let sharp = 0
  let soft = 0
  for (let i = 0; i < tile.length; i += 4) {
    assert.equal(tile[i], slopes[i / 2])
    assert.equal(tile[i + 1], slopes[i / 2 + 1])
    totals[0] += tile[i + 2]
    totals[1] += tile[i + 3]
    sharp += (tile[i + 2] - 64) ** 2
    soft += (tile[i + 3] - 64) ** 2
  }
  for (const sum of totals) assert.ok(Math.abs(sum / (128 * 128) - 64) < 1)
  assert.ok(sharp > soft && soft > 0)
  // Uniform refraction translates the light field by a fractional texel.
  // Even the four corners must receive one full packet.
  const even = poolOptics(slopes.fill(157))
  for (let i = 0; i < even.length; i += 4) {
    assert.equal(even[i + 2], 64)
    assert.equal(even[i + 3], 64)
  }
})

test('butterflies return to the blooms and hoverflies keep their reflections across both cameras', () => {
  const flight = gardenFlight(() => 0.5)
  for (const tall of [true, false]) {
    const at = (seconds) => flight(seconds, tall, tall ? 864 / 1821 : 2)
    const perch = at(0).slice()
    assert.ok(at(5)[0] > perch[0] + 0.04)
    assert.ok(at(12)[8] < perch[8] - 0.04)
    const rest = at(20)
    for (const i of [0, 1, 8, 9]) assert.equal(rest[i], perch[i])
    const frozen = at(4.5).slice()
    assert.deepEqual(at(4.5), frozen)
    for (let frame = 0; frame < 900; frame++) {
      const data = at(frame / 10)
      assert.equal(data, rest)
      assert.ok(data.every(Number.isFinite))
      for (let j = 0; j < 64; j += 8) {
        assert.ok(data[j + 5] >= 0 && data[j + 5] <= 1)
        assert.ok(Number.isInteger(data[j + 6]) && data[j + 6] >= 0 && data[j + 6] < 8)
        assert.ok(Number.isInteger(data[j + 7]) && data[j + 7] >= 0 && data[j + 7] < 5)
        if (j < 16) assert.ok(data[j + 1] < (tall ? 0.37 : 0.617))
      }
      for (const j of [16, 24, 32]) {
        const mirror = j + 24
        assert.equal(data[mirror], data[j])
        assert.ok(data[mirror + 1] > data[j + 1])
        assert.equal(data[mirror + 3], -data[j + 3])
        assert.ok(data[mirror + 5] < data[j + 5])
      }
    }
  }
})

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

test('the first phone flight leaves the flowers early and both insects remain visible in a tall crop', () => {
  const flight = gardenFlight(() => 0.5)
  const at = (t) => flight(t, true, 864 / 1821, [.78, 1, .139, 0])
  const start = at(0)[0]
  assert.ok(at(3)[0] > start + .09)
  for (let frame = 0; frame < 600; frame++) {
    const data = at(frame / 10)
    for (const j of [0, 8, 16, 24, 32]) {
      assert.ok(data[j] > .139 && data[j] < .919)
      const span = data[j + 3] * 800
      if (j < 16) assert.ok(span > 13 && span < 17)
      else assert.ok(span > 7)
    }
  }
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

test('the supplied artwork meets all four corners inside the cloth lip', () => {
  const m = coverProjection()
  for (const [u, v, x, y] of [
    [0, 0, 584, 127],
    [1, 0, 825, 83],
    [1, 1, 998, 346],
    [0, 1, 714, 407],
  ]) {
    const w = m[2] * u + m[5] * v + m[8]
    assert.ok(w > 0)
    assert.ok(Math.abs((m[0] * u + m[3] * v + m[6]) / w - x) < 1e-7)
    assert.ok(Math.abs((m[1] * u + m[4] * v + m[7]) / w - y) < 1e-7)
  }
})

test('the cover and animated half follow the terrace crop on resize', () => {
  assert.deepEqual(terraceFit(1440, 720, 0.66), { side: 720, left: 0, top: 0 })
  assert.deepEqual(terraceFit(390, 345, 0.98), { side: 345, left: -294, top: 0 })
  assert.deepEqual(terraceFit(2160, 990, 0.66), { side: 1080, left: 0, top: -45 })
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

test('a poke sends the dove away and it returns on its own', (t) => {
  const context = new Proxy({}, {
    get: (_, key) => key === 'createRadialGradient' ? () => ({ addColorStop() {} }) : () => {},
    set: () => true,
  })
  const sprite = { style: {}, setAttribute() {}, getContext: () => context }
  globalThis.document = { createElement: () => sprite }
  t.after(() => delete globalThis.document)
  for (const [width, height, crop, tall] of [[1280, 800, [1, 1, 0, 0], false], [390, 844, [1, 1, 0, 0], true]]) {
    for (let run = 0; run < 40; run++) {
      const dove = rockDove({ clientWidth: width, clientHeight: height, append() {} }, { naturalWidth: 2016 }, true)
      dove.fit(tall, crop)
      const place = () => sprite.style.transform.match(/-?[\d.]+(?:e-?\d+)?(?=px)/g).map(Number)
      let time = 0
      dove.draw(time)
      const [x, y] = place()
      assert.equal(dove.poke(x + 200, y), false)
      assert.equal(dove.poke(x, y - 5), true)
      assert.equal(dove.poke(x, y - 5), false, 'one tap counts once')
      for (; time < 1; time += 1 / 60) dove.draw(time)
      assert.ok(place()[1] < y - 20, 'already climbing within a second')
      for (; time < 1.5; time += 1 / 60) dove.draw(time)
      assert.equal(dove.reflection[6], 0, 'gone')
      for (; time < 30; time += 1 / 60) dove.draw(time)
      assert.ok(dove.reflection[6] > 0, 'back again')
    }
  }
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
