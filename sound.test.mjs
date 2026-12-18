import { test } from 'node:test'
import assert from 'node:assert/strict'
import { score, ensemble } from './public/soundtrack.js'

test('an hour of music has playable notes within each measure', () => {
  const song = score()
  let seconds = 0
  while (seconds < 3600) {
    const { notes, duration } = song.next().value
    assert(duration > 7 && duration < 11)
    assert(notes.length >= 3)
    for (const [offset, pitch, velocity] of notes) {
      assert(offset >= 0 && offset < duration)
      assert(Number.isInteger(pitch) && pitch >= 35 && pitch <= 76)
      assert(velocity > 0 && velocity < 1)
    }
    seconds += duration
  }
})

test('leaving the pool fades only the water and preserves scheduled notes', () => {
  const targets = []
  const notes = []
  const param = () => ({
    value: 0,
    setTargetAtTime(...values) {
      targets.push([this, ...values])
    },
    setValueAtTime() {},
    linearRampToValueAtTime() {},
    exponentialRampToValueAtTime() {},
  })
  const node = () => ({ connect() {} })
  const ctx = {
    currentTime: 0,
    sampleRate: 8000,
    destination: node(),
    createGain: () => ({ ...node(), gain: param() }),
    createStereoPanner: () => ({ ...node(), pan: param() }),
    createOscillator: () => ({
      ...node(),
      frequency: param(),
      start(at) {
        notes.push(at)
      },
      stop() {},
    }),
    createConvolver: node,
    createBuffer: (_, size) => ({ getChannelData: () => new Float32Array(size) }),
    createBufferSource: () => ({ ...node(), start() {} }),
    createBiquadFilter: () => ({ ...node(), frequency: param(), Q: param() }),
  }
  const band = ensemble(ctx, true)
  band.fade(true)
  band.schedule(12)
  const count = notes.length
  assert(count > 0)
  ctx.currentTime = 2
  band.place(false)
  assert.equal(notes.length, count)
  assert.notEqual(targets[0][0], targets[1][0])
  assert.deepEqual(targets[1].slice(1), [0, 2, 0.72])
  band.schedule(12)
  assert.equal(notes.length, count)
  ctx.currentTime = 9
  band.schedule(27)
  assert(notes.slice(count).every((t) => t >= 12))
  assert(notes.length > count)
  band.place(true)
  assert.equal(targets.at(-1)[0], targets[1][0])
  assert.equal(targets.at(-1)[1], 1)
})
