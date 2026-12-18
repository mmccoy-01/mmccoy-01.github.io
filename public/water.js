// Each impulse is (pool x, pool z, seconds since impact, strength).
// A small list of analytic wave packets keeps the rings at display resolution,
// without a frame-sized simulation texture or a CPU grid upload.
const capacity = 8

// Two components of the gradient of a periodic height field. Integer
// wavelengths meet across all four seams. Evaluate the spectrum just once
// on a small grid and let hardware mipmaps integrate it at grazing angles.
export function capillarySlopes() {
  const side = 128
  const table = new Float32Array(side)
  const field = new Float32Array(side * side * 2)
  for (let i = 0; i < side; i++) table[i] = Math.cos((2 * Math.PI * i) / side)
  const modes = [
    [3, 7], [-4, 11], [1, 13], [6, 9], [-2, 15], [8, 17], [-7, 21],
    [9, 23], [-5, 29], [2, 31], [-11, 27], [13, 34], [-8, 39], [7, 45],
  ]
  for (const [i, [kx, ky]] of modes.entries()) {
    const gain = 1 / (Math.hypot(kx, ky) * (1 + i * 0.08))
    for (let y = 0; y < side; y++) {
      const phase = y * ky + 13 * i * i + 7 * i
      for (let x = 0; x < side; x++) {
        const slope = gain * table[(phase + x * kx) & 127]
        const index = 2 * (y * side + x)
        field[index] += kx * slope
        field[index + 1] += ky * slope
      }
    }
  }
  const pixels = new Uint8ClampedArray(field.length)
  for (let i = 0; i < pixels.length; i++) pixels[i] = 127.5 + 19 * field[i]
  return new Uint8Array(pixels.buffer)
}
// Project equal packets of sunlight through the slope field onto a
// periodic plane. Bilinear splats conserve flux at the seams. Blue stores
// the concentration and alpha the same field softened by the sun's width.
// This small lookup is built once, including on devices without float FBOs.
export function poolOptics(slopes = capillarySlopes()) {
  const side = 128
  const flux = new Float32Array(side * side)
  const tile = new Uint8ClampedArray(side * side * 4)
  const wrap = (x, y) => (x & 127) + side * (y & 127)
  for (let i = 0; i < flux.length; i++) {
    const dx = slopes[2 * i]
    const dy = slopes[2 * i + 1]
    tile[4 * i] = dx
    tile[4 * i + 1] = dy
    const x = (i & 127) + (dx - 127.5) * 0.042
    const y = (i >> 7) + (dy - 127.5) * 0.027
    const ix = Math.floor(x), iy = Math.floor(y)
    const u = x - ix, v = y - iy
    flux[wrap(ix, iy)] += (1 - u) * (1 - v)
    flux[wrap(ix + 1, iy)] += u * (1 - v)
    flux[wrap(ix, iy + 1)] += (1 - u) * v
    flux[wrap(ix + 1, iy + 1)] += u * v
  }
  for (let i = 0; i < flux.length; i++) {
    const x = i & 127, y = i >> 7
    const adjacent = flux[wrap(x + 1, y)] + flux[wrap(x - 1, y)] +
      flux[wrap(x, y + 1)] + flux[wrap(x, y - 1)]
    tile[4 * i + 2] = flux[i] * 64
    tile[4 * i + 3] = (flux[i] * 4 + adjacent) * 8
  }
  return new Uint8Array(tile.buffer)
}

export const waveGLSL = `
uniform vec4 impacts[${capacity}];
vec2 surfaceUV(vec2 pixel, float width, float horizon, float focal) {
  float depth = max(.08, pixel.y-horizon);
  return vec2((pixel.x-.5)*width, focal)/depth;
}
// Long, crossing gravity waves, in pool coordinates. The same phases
// drive the reflection normals and the heave of each anchored plant.
vec3 swell(vec2 p, float time) {
  vec3 phase = vec3(dot(p,vec2(3.8,2.1)),dot(p,vec2(-2.7,6.2)),dot(p,vec2(1.4,10.6)))
             -time*vec3(.86,1.07,1.35);
  vec3 c = cos(phase);
  return vec3(dot(sin(phase),vec3(.59,.29,.12)),dot(c,vec3(.52,-.18,.04)),
              dot(c,vec3(.28,.41,.29)));
}
vec2 breezeSlope(vec2 p, float time) {
  vec3 flow = swell(p,time);
  vec3 phase = vec3(dot(p,vec2(6.9,28.)),dot(p,vec2(-11.1,42.7)),dot(p,vec2(19.,72.)))
             -time*vec3(2.16,2.78,3.56) + flow.x*1.14;
  vec3 c = cos(phase);
  float gust = .7+.3*sin(2.3*p.x+4.2*p.y-.58*time);
  return .00185*flow.yz+gust*vec2(dot(c,vec3(.00026,-.00018,.00011)),
                                     dot(c,vec3(.00092,.00068,.00041)));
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
  let nextDrop = 6 + Math.random() * 7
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
      const x = 0.28 + 0.64 * Math.random()
      const y = near
        ? 0.32 + 0.28 * Math.random()
        : tall
          ? 0.452 + 0.046 * Math.random()
          : 0.73 + 0.105 * Math.random()
      disturb(x, y, 0.052 + 0.033 * Math.random())
      nextDrop = 9 + Math.random() * 15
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
