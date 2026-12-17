// Damped shallow-water waves on a square patch of the pool, in world units.
// The camera projection below must agree with the shader that reads the field.
export const side = 208
export const span = 9
export const waveGLSL = `
vec2 surfaceUV(vec2 pixel, float width, float horizon, float focal) {
    float depth = max(.08, pixel.y - horizon);
    return vec2(.5,0.) + vec2((pixel.x-.5)*width, focal) / (depth * ${span}.0);
}
vec2 wake(sampler2D field, vec2 p) {
    return texture(field,p).rg - vec2(128./255.);
}
`

export function reservoir(canvas, project) {
  let current = new Float32Array(side * side)
  let previous = new Float32Array(side * side)
  const bytes = new Uint8Array(side * side * 2).fill(128)
  const damping = new Float32Array(current.length)
  for (let y = 0; y < side; y++) {
    for (let x = 0; x < side; x++) {
      // Let waves leave the simulated patch without reflecting at its edges.
      const edge = Math.min(x, y, side - 1 - x, side - 1 - y)
      damping[y * side + x] = 0.975 * Math.min(1, 0.66 + 0.034 * edge)
    }
  }
  let running = false
  let remaining = 0
  let nextDrop = 7 + Math.random() * 6
  let lastPoint = -Infinity
  let lastTap = -Infinity

  function disturb(x, y, amplitude) {
    const camera = project(x, y)
    if (!camera) return
    const depth = Math.max(0.08, camera.y - camera.horizon)
    const u = side * (0.5 + ((camera.x - 0.5) * camera.aspect) / (span * depth))
    const v = (side * camera.focal) / (span * depth)
    for (let row = Math.floor(v) - 5; row <= v + 5; row++) {
      for (let col = Math.floor(u) - 5; col <= u + 5; col++) {
        if (row < 1 || col < 1 || row >= side - 1 || col >= side - 1) continue
        const r2 = (col - u) ** 2 + (row - v) ** 2
        previous[row * side + col] += amplitude * Math.exp(-r2 / 6.5)
      }
    }
  }

  function ripple(event) {
    if (!running || event.target.closest('a,button,input,select,summary')) return
    const tap = event.type === 'pointerdown'
    // A moving hand leaves a soft wake. Cap the impulse rate for rapid taps.
    if (event.timeStamp - (tap ? lastTap : lastPoint) < (tap ? 95 : 165)) return
    if (tap) lastTap = event.timeStamp
    const bounds = canvas.getBoundingClientRect()
    const x = (event.clientX - bounds.left) / bounds.width
    const y = (event.clientY - bounds.top) / bounds.height
    disturb(x, y, tap ? 0.095 : event.buttons ? 0.015 : 0.004)
    lastPoint = event.timeStamp
  }
  const hero = canvas.closest?.('#recent') ?? canvas.parentElement
  const controller = new AbortController()
  for (const type of ['pointermove', 'pointerdown']) {
    hero.addEventListener(type, ripple, { passive: true, signal: controller.signal })
  }

  function step() {
    // Each crest crosses a fifth of a cell per tick, about 0.52 m/s.
    const courant = 0.2
    for (let i = side + 1; i < current.length - side - 1; i++) {
      const h = current[i]
      const laplace =
        current[i - 1] + current[i + 1] + current[i - side] + current[i + side] - 4 * h
      previous[i] = h + (h - previous[i] + courant * courant * laplace) * damping[i]
    }
    const swap = previous
    previous = current
    current = swap
  }
  function advance(delta) {
    remaining += Math.min(0.075, delta)
    nextDrop -= delta
    if (nextDrop <= 0) {
      const tall = matchMedia('(max-aspect-ratio: 9/10)').matches
      const x = 0.39 + 0.55 * Math.random()
      const y = tall ? 0.44 + 0.16 * Math.random() : 0.68 + 0.23 * Math.random()
      disturb(x, y, 0.01 + 0.012 * Math.random())
      nextDrop = 8 + Math.random() * 9
    }
    while (remaining >= 1 / 60) {
      step()
      remaining -= 1 / 60
    }
    for (let i = side; i < current.length - side; i++) {
      // Round both signs so a fading ripple settles at exactly neutral.
      const dx = Math.round(210 * (current[i + 1] - current[i - 1]))
      const dy = Math.round(210 * (current[i + side] - current[i - side]))
      bytes[2 * i] = Math.max(0, Math.min(255, 128 + dx))
      bytes[2 * i + 1] = Math.max(0, Math.min(255, 128 + dy))
    }
  }
  return {
    bytes,
    advance,
    start() {
      running = true
    },
    pause() {
      running = false
    },
    dispose() {
      controller.abort()
    },
  }
}
