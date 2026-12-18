// A quiet miniature in D, played on the Web Audio clock. The bass and
// inner voices move independently of the right-hand phrases.
const harmony = {
  D: [38, 57, 62, 66, 69, 74, 76],
  Bm: [35, 54, 62, 66, 69, 73, 74],
  G: [43, 55, 59, 62, 69, 71, 74],
  A: [45, 52, 61, 64, 69, 71, 76],
  Em: [40, 55, 59, 64, 67, 71, 74],
  FsharpMinor: [42, 54, 61, 64, 69, 73, 76],
}
const passages = [
  ['D', 'G', 'Bm', 'A'],
  ['D', 'FsharpMinor', 'G', 'Em'],
  ['Bm', 'G', 'D', 'A'],
  ['G', 'D', 'Em', 'A'],
  ['Bm', 'FsharpMinor', 'Em', 'G'],
  ['D', 'A', 'Bm', 'G'],
]
// Offsets in beats and scale positions within each voicing.
const phrases = [
  [
    [0, 4],
    [1.5, 5],
    [2.5, 3],
    [5.5, 2],
  ],
  [
    [1, 3],
    [3.5, 4],
    [4, 3],
    [5, 2],
  ],
  [
    [0.5, 2],
    [2.5, 4],
    [3.5, 5],
    [6, 4],
  ],
  [
    [1.5, 5],
    [2, 6],
    [3, 4],
    [4.5, 3],
  ],
  [
    [0, 3],
    [2, 2],
    [4.5, 4],
  ],
  [
    [2, 4],
    [5.5, 3],
  ],
]
const choose = (options) => options[Math.floor(Math.random() * options.length)]

export function* score() {
  let passage,
    last,
    beat = 1.09
  for (let section = 0; ; section++) {
    passage = section ? choose(passages.filter((p) => p !== passage)) : passages[0]
    for (let bar = 0; bar < 4; bar++) {
      const chord = harmony[passage[bar]]
      const breathe = bar === 3 ? 0.32 + Math.random() * 0.54 : 0
      beat = 0.72 * beat + 0.28 * (1 + Math.random() * 0.23)
      const notes = [
        [0, chord[0], 0.57],
        [0.69 * beat, chord[1], 0.42],
        [1.48 * beat, chord[2], 0.29],
      ]
      if (Math.random() < 0.77) notes.push([(3.7 + Math.random() * 0.6) * beat, chord[2], 0.31])
      const phrase =
        section % 3 === 0 && bar === 0 ? phrases[0] : choose(phrases.filter((p) => p !== last))
      last = phrase
      if (bar !== 3 || Math.random() > 0.36) {
        for (const [offset, degree] of phrase) {
          notes.push([
            offset * beat + 0.05 + Math.random() * 0.046,
            chord[degree],
            0.55 + Math.random() * 0.22,
          ])
        }
      }
      yield { notes, duration: beat * 8 + breathe }
    }
  }
}

function noise(context, seconds, rate = context.sampleRate) {
  const buffer = context.createBuffer(2, Math.ceil(seconds * rate), rate)
  for (let ch = 0; ch < 2; ch++) {
    const samples = buffer.getChannelData(ch)
    for (let i = 0; i < samples.length; i++) samples[i] = 2 * Math.random() - 1
  }
  return buffer
}

function gain(ctx, output, level) {
  const node = ctx.createGain()
  node.gain.value = level
  node.connect(output)
  return node
}

function filter(ctx, output, type, hz) {
  const node = ctx.createBiquadFilter()
  node.type = type
  node.Q.value = 0.54
  node.frequency.value = hz
  node.connect(output)
  return node
}

function piano(ctx, output) {
  const keys = gain(ctx, output, 0.78)
  // A diffuse stone room. Reflections decay continuously across page turns.
  const hall = ctx.createConvolver()
  const impulse = noise(ctx, 3.8)
  for (let ch = 0; ch < 2; ch++) {
    const samples = impulse.getChannelData(ch)
    for (let i = 0; i < samples.length; i++) {
      const t = i / ctx.sampleRate
      samples[i] *= Math.min(1, Math.max(0, (t - 0.026) * 32)) * Math.exp(-1.91 * t)
    }
  }
  hall.buffer = impulse
  hall.connect(filter(ctx, gain(ctx, output, 0.37), 'lowpass', 2600))
  keys.connect(hall)
  const felt = noise(ctx, 0.104)
  const action = filter(ctx, keys, 'lowpass', 1750)
  const casing = filter(ctx, keys, 'bandpass', 381)
  return (start, midi, velocity) => {
    const frequency = 440 * 2 ** ((midi - 69) / 12)
    const pan = ctx.createStereoPanner()
    pan.pan.value = (midi - 59) * 0.014
    pan.connect(keys)
    const power = velocity * (midi < 48 ? 0.048 : 0.06)
    // Attack, body and after-ring. A slightly mistuned partner string
    // shares energy with the fundamental. The high modes decay much faster.
    for (const [partial, weight, decay] of [
      [1, 0.82, 1.52],
      [1.0013, 0.34, 2.2],
      [2, 0.61, 0.96],
      [3, 0.31, 0.61],
      [4, 0.19, 0.34],
      [5, 0.103, 0.24],
      [6, 0.079, 0.17],
      [7, 0.041, 0.128],
      [9, 0.027, 0.084],
    ]) {
      const osc = ctx.createOscillator()
      const hz = frequency * partial * Math.sqrt(1 + 0.00023 * partial * partial)
      osc.frequency.value = hz
      const level = gain(ctx, pan, 0)
      const shape = level.gain
      const peak = power * weight * Math.min(1, 1600 / hz)
      const attack = 0.0035 + 0.005 / partial
      const sustain = decay * 2 ** ((59 - midi) / 49)
      const t = start + attack
      shape.setValueAtTime(0, start)
      shape.linearRampToValueAtTime(peak, t)
      shape.exponentialRampToValueAtTime(peak * 0.58, t + 0.068)
      shape.exponentialRampToValueAtTime(peak * 0.32, t + 0.24)
      const end = t + 0.24 + 5 * sustain
      shape.exponentialRampToValueAtTime(peak * 0.002, end)
      shape.linearRampToValueAtTime(0, end + 0.065)
      osc.connect(level)
      osc.start(start)
      osc.stop(end + 0.085)
    }
    const hammer = ctx.createBufferSource()
    hammer.buffer = felt
    const level = gain(ctx, action, 0)
    level.connect(casing)
    level.gain.setValueAtTime(0, start)
    level.gain.linearRampToValueAtTime(0.033 * velocity, start + 0.004)
    level.gain.exponentialRampToValueAtTime(0.00001, start + 0.102)
    hammer.connect(level)
    hammer.start(start)
  }
}

// Broad, unpitched washes. Very slow random swells have no synchronized seam.
// The noise is stationary, so wrapping the source adds no periodic transient.
function pool(ctx, output) {
  const layers = []
  for (const [duration, low, high, weight] of [
    [7.19, 105, 630, 0.024],
    [11.83, 440, 2400, 0.007],
  ]) {
    const current = ctx.createBufferSource()
    current.buffer = noise(ctx, duration, 22050)
    current.loop = true
    const swell = gain(ctx, output, weight * 0.62)
    current.connect(filter(ctx, filter(ctx, swell, 'lowpass', high), 'highpass', low))
    current.start()
    layers.push({ swell, weight, next: 0 })
  }
  return (until) => {
    for (const layer of layers) {
      const { swell, weight } = layer
      while (layer.next < until) {
        layer.next += 1.4 + Math.random() * 3.6
        swell.gain.linearRampToValueAtTime(weight * (0.36 + 0.6 * Math.random()), layer.next)
      }
    }
  }
}

export function ensemble(ctx, home) {
  const master = gain(ctx, ctx.destination, 0)
  const water = gain(ctx, master, home ? 1 : 0)
  const play = piano(ctx, master)
  const ebb = pool(ctx, water)
  const bars = score()
  let next = ctx.currentTime + 0.065
  function schedule(until) {
    ebb(until)
    next = Math.max(next, ctx.currentTime + 0.02)
    while (next < until) {
      const { notes, duration } = bars.next().value
      for (const [offset, midi, level] of notes) play(next + offset, midi, level)
      next += duration
    }
  }
  function place(inCourtyard) {
    const t = ctx.currentTime

    water.gain.setTargetAtTime(inCourtyard ? 1 : 0, t, 0.72)
  }
  function fade(on) {
    const t = ctx.currentTime
    master.gain.setTargetAtTime(on ? 0.94 : 0, t, on ? 0.16 : 0.048)
  }
  return { schedule, place, fade }
}

export function soundtrack() {
  let context,
    band,
    interval,
    stop,
    enabled = false
  function show() {
    const button = document.querySelector('.audio')
    if (!button) return
    button.hidden = false
    button.setAttribute('aria-pressed', String(enabled))
    button.title = enabled ? 'Mute sound' : 'Play sound'
  }
  function enter() {
    show()
    band?.place(document.body.classList.contains('home'))
  }
  function turnOff() {
    enabled = false
    show()
    clearInterval(interval)
    band?.fade(false)
    stop = setTimeout(() => context?.suspend().catch(() => {}), 320)
  }
  async function toggle() {
    if (enabled) return turnOff()
    clearTimeout(stop)
    try {
      context ??= new AudioContext({ latencyHint: 'playback' })
      const open = context.resume()
      enabled = true
      show()
      band ??= ensemble(context, document.body.classList.contains('home'))
      await open
      if (!enabled) return
      band.fade(true)
      const tick = () => band.schedule(context.currentTime + 12)
      tick()
      clearInterval(interval)
      interval = setInterval(tick, 2200)
    } catch {
      turnOff()
      document.querySelector('.audio').title = 'Retry sound'
    }
  }
  document.addEventListener('click', (e) => {
    if (e.target.closest('button.audio')) toggle()
  })
  window.addEventListener('pagehide', () => {
    if (enabled) turnOff()
  })
  enter()
  return {
    enter,
    get active() {
      return enabled
    },
  }
}
