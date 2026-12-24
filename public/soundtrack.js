import { prepare, rickroll, rickrolled } from './rickroll.js'

// Original modal phrases for one plucked harp, with the lower strings
// allowed to ring into the next phrase. Recorded notes are six seconds apart.
const roots = [38, 41, 45, 48, 52, 55, 59, 62, 65, 69, 72]
const choose = (list) => list[Math.floor(Math.random() * list.length)]
const phrases = [
  [
    [0, 62],
    [1.7, 65],
    [2.65, 67],
    [4, 69],
    [7.6, 64],
  ],
  [
    [0.25, 69],
    [1.5, 67],
    [3.1, 62],
    [6.5, 57],
  ],
  [
    [0.6, 60],
    [2.2, 62],
    [4.4, 69],
    [5.3, 67],
    [7, 65],
  ],
  [
    [0, 57],
    [2.3, 62],
    [4.9, 64],
    [5.65, 65],
    [7.3, 62],
  ],
  [
    [1.3, 67],
    [3, 69],
    [4.7, 72],
    [7.4, 67],
  ],
  [
    [1.4, 65],
    [3.65, 62],
    [6.8, 57],
  ],
  [
    [0.5, 69],
    [2.9, 64],
    [5, 62],
  ],
]
export function* score() {
  let last
  for (let passage = 0; ; passage++) {
    const journey = choose([
      [38, 48, 43, 38],
      [38, 41, 48, 45],
      [38, 43, 48, 38],
      [38, 45, 41, 43],
    ])
    for (let bar = 0; bar < 4; bar++) {
      const root = journey[bar]
      const opening = bar === 0 && passage % 3 === 0
      const phrase = opening ? phrases[0] : choose(phrases.filter((p) => p !== last))
      last = phrase
      const pulse = 0.89 + Math.random() * 0.15
      const notes = [
        [0, root, 0.49],
        [0.14 + Math.random() * 0.34, root + 7, 0.31],
      ]
      if (bar !== 3 || Math.random() < 0.51) {
        for (const [t, key] of phrase)
          notes.push([0.6 + t * pulse + Math.random() * 0.09, key, 0.42 + Math.random() * 0.21])
      } else notes.push([3.1, 62, 0.34])
      if (Math.random() < 0.64) notes.push([4.4 + Math.random(), root + 12, 0.26])
      yield { notes, duration: 9.25 + Math.random() * 1.35 }
    }
  }
}

export async function strings(ctx) {
  const response = await fetch('/lyre.mp3')
  if (!response.ok) throw Error('Harp unavailable')
  return ctx.decodeAudioData(await response.arrayBuffer())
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

function harp(ctx, output, bank) {
  const keys = gain(ctx, output, 0.78)
  // A diffuse stone room. Reflections decay continuously across page turns.
  const hall = ctx.createConvolver()
  const impulse = noise(ctx, 3.8)
  for (let ch = 0; ch < 2; ch++) {
    const samples = impulse.getChannelData(ch)
    for (let i = 0; i < samples.length; i++) {
      const t = i / ctx.sampleRate
      samples[i] *= Math.min(1, Math.max(0, (t - 0.026) * 32)) * Math.exp(-1.43 * t)
    }
  }
  hall.buffer = impulse
  hall.connect(filter(ctx, gain(ctx, output, 0.53), 'lowpass', 2600))
  keys.connect(hall)
  const soundboard = filter(ctx, keys, 'lowpass', 4500)
  return (start, midi, velocity) => {
    const index = roots.reduce(
      (a, v, i) => (Math.abs(v - midi) < Math.abs(roots[a] - midi) ? i : a),
      0,
    )
    const voice = ctx.createBufferSource()
    voice.buffer = bank
    const rate = 2 ** ((midi - roots[index]) / 12)
    voice.playbackRate.value = rate
    const pan = ctx.createStereoPanner()
    pan.pan.value = (midi - 56) * 0.012
    const level = gain(ctx, pan, 0)
    const peak = velocity * (midi < 49 ? 0.37 : 0.32)
    level.gain.setValueAtTime(0, start)
    level.gain.linearRampToValueAtTime(peak, start + 0.012)
    level.gain.setValueAtTime(peak, start + 4.6 / rate)
    level.gain.linearRampToValueAtTime(0, start + 5.92 / rate)
    voice.connect(level)
    pan.connect(soundboard)
    voice.start(start, index * 6, 5.96)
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

export function ensemble(ctx, home, bank) {
  const master = gain(ctx, ctx.destination, 0)
  const water = gain(ctx, master, home ? 1 : 0)
  const play = harp(ctx, master, bank)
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
    loading,
    band,
    interval,
    stop,
    rolled = rickrolled(),
    enabled = rolled
  function show() {
    if (rolled || document.querySelector('.wildlife')) prepare()
    const button = document.querySelector('.audio')
    if (!button) return
    button.hidden = false
    button.setAttribute('aria-pressed', String(enabled))
    button.title = rolled ? 'Never gonna mute' : enabled ? 'Mute sound' : 'Play sound'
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
  function roll() {
    if (!rolled) turnOff()
    rolled = enabled = true
    show()
    rickroll()
  }
  async function toggle() {
    if (rolled) return
    if (enabled) return turnOff()
    clearTimeout(stop)
    try {
      context ??= new AudioContext({ latencyHint: 'playback' })
      const open = context.resume()
      enabled = true
      show()
      loading ??= strings(context)
      const [bank] = await Promise.all([loading, open])
      band ??= ensemble(context, document.body.classList.contains('home'), bank)
      if (!enabled) return
      band.fade(true)
      const tick = () => band.schedule(context.currentTime + 12)
      tick()
      clearInterval(interval)
      interval = setInterval(tick, 2200)
    } catch {
      loading = undefined
      turnOff()
      document.querySelector('.audio').title = 'Retry sound'
    }
  }
  document.addEventListener('click', (e) => {
    // Leaving the pigeon's page, or trying its sound button, starts it. After a reload, any click does.
    if (rolled || (document.querySelector('.wildlife') && e.target.closest('a[href],button.audio'))) roll()
    else if (e.target.closest('button.audio')) toggle()
  })
  window.addEventListener('pagehide', () => {
    if (enabled && !rolled) turnOff()
  })
  enter()
  return {
    enter,
    get active() {
      return enabled
    },
  }
}
