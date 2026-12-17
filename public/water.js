// Each impulse is (pool x, pool z, seconds since impact, strength).
// A small list of analytic wave packets keeps the rings at display resolution,
// without a frame-sized simulation texture or a CPU grid upload.
const capacity = 8
export const waveGLSL = `
uniform vec4 impacts[${capacity}];
vec2 surfaceUV(vec2 pixel, float width, float horizon, float focal) {
  float depth = max(.08, pixel.y-horizon);
  return vec2((pixel.x-.5)*width, focal)/depth;
}
vec2 wake(vec2 world) {
  vec2 gradient = vec2(0.);
  for (int i=0; i<${capacity}; ++i) {
    vec4 drop = impacts[i];
    if (drop.w<=0.) break;
    vec2 d = world-drop.xy;
    float t = drop.z;
    float radius = .253*t;
    float band = .096+.038*t;
    if (dot(d,d) > (radius+2.8*band)*(radius+2.8*band)) continue;
    float r = length(d);
    // Wider ripples lead. Short capillary crests trail the front.
    float q = (r-radius)/band;
    if (q < -2.8) continue;
    float phase = (r-.325*t)*82. - .68*q*q;
    float envelope = exp(-q*q*.74-.50*t)*smoothstep(.0,.115,t)
                   * (1.-smoothstep(2.35,3.65,t));
    float slope = cos(phase)*(1.-1.36*q/(82.*band))-1.48*q*sin(phase)/(82.*band);
    gradient += d/max(.025,r) * (slope*drop.w*envelope*inversesqrt(1.+5.*r));
  }
  return gradient;
}
`

export function reservoir(canvas, project) {
  const impacts = new Float32Array(capacity * 4)
  const target = canvas.closest('#recent') ?? canvas.parentElement
  const near = target.id === 'recent'
  const controller = new AbortController()
  let running = false
  let lastTap = -Infinity,
    lastPoint = -Infinity
  let nextDrop = 0
  let first = true
  let count = 0

  function disturb(x, y, strength, age = 0) {
    const camera = project(x, y)
    if (!camera) return
    const depth = Math.max(0.08, camera.y - camera.horizon)
    if (count === capacity) {
      // A hover can never erase a more visible tap.
      let weakest = 0
      for (let i = 4; i < impacts.length; i += 4) {
        if (
          impacts[i + 3] / (1 + impacts[i + 2]) <
          impacts[weakest + 3] / (1 + impacts[weakest + 2])
        )
          weakest = i
      }
      if (strength < impacts[weakest + 3] / (1 + impacts[weakest + 2])) return
      count--
      impacts.copyWithin(weakest, 4 * count, 4 * count + 4)
    }
    const i = count++ * 4
    impacts[i] = ((camera.x - 0.5) * camera.aspect) / depth
    impacts[i + 1] = camera.focal / depth
    impacts[i + 2] = age
    impacts[i + 3] = strength
  }

  function ripple(event) {
    if (!running || event.target.closest('a,button,input,select,summary')) return
    const tap = event.type === 'pointerdown'
    if (event.timeStamp - (tap ? lastTap : lastPoint) < (tap ? 160 : 270)) return
    if (tap) lastTap = event.timeStamp
    const bounds = canvas.getBoundingClientRect()
    const x = (event.clientX - bounds.left) / bounds.width
    const y = (event.clientY - bounds.top) / bounds.height
    disturb(x, y, tap ? 0.235 : event.buttons ? 0.063 : 0.021)
    lastPoint = event.timeStamp
  }
  for (const type of ['pointermove', 'pointerdown']) {
    target.addEventListener(type, ripple, { passive: true, signal: controller.signal })
  }

  function advance(dt) {
    if (!running) return
    for (let i = count - 1; i >= 0; i--) {
      const j = i * 4
      impacts[j + 2] += dt
      if (impacts[j + 2] < 3.65) continue
      count--
      if (i !== count) impacts.copyWithin(j, count * 4, count * 4 + 4)
      impacts.fill(0, count * 4, count * 4 + 4)
    }
    nextDrop -= dt
    if (nextDrop <= 0) {
      const tall = matchMedia('(max-aspect-ratio: 9/10)').matches
      const x = first ? (near ? 0.86 : 0.56) : 0.28 + 0.64 * Math.random()
      const y = near
        ? 0.32 + 0.28 * Math.random()
        : tall
          ? 0.452 + 0.046 * Math.random()
          : 0.73 + 0.105 * Math.random()
      disturb(x, y, 0.133 + 0.052 * Math.random(), first ? 0.3 : 0)
      first = false
      nextDrop = 3.3 + Math.random() * 4.6
    }
  }
  return {
    impacts,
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
