// Two short excursions from the flowers and three tiny insects at the
// waterline. Positions stay in plate space, including during a pinch.
const tau = 2 * Math.PI
const clamp = (x) => Math.max(0, Math.min(1, x))
function ease(x) {
  const t = clamp(x)
  return t * t * (3 - 2 * t)
}

// Width and height are in plate fractions. Sign selects heading or mirror.
// Both views use the very same timing, so an orientation change never resets
// a flight. The water insects have a second, fainter exposure below them.
export function gardenFlight(random = Math.random) {
  const data = new Float32Array(8 * 8)
  const phases = Array.from({ length: 5 }, () => random() * tau)
  const periods = [24 + random() * 8, 33 + random() * 9]
  function pose(index, x, y, width, height, angle, opacity, col, row) {
    const j = index * 8
    data[j] = x
    data[j + 1] = y
    data[j + 2] = width
    data[j + 3] = height
    data[j + 4] = angle
    data[j + 5] = opacity
    data[j + 6] = col
    data[j + 7] = row
  }
  return (time, tall, aspect, crop = null) => {
    // Keep the flight in the open part of the phone crop, even on tall screens.
    const left = crop?.[2] ?? 0
    const right = left + (crop?.[0] ?? 1)
    for (let i = 0; i < 2; i++) {
      const phase = phases[i]
      const s = Math.max(0, time - (tall ? (i ? 6.6 : 0) : (i ? 8.4 : 1.6)))
      const period = tall ? periods[i] * .76 : periods[i]
      const age = s % period
      const turn = Math.floor(s / period)
      const drift = phase + turn * 2.39
      const f = clamp(age / (7.5 + 1.3 * Math.sin(drift)))
      const air = ease(f * 7) * ease((1 - f) * 7)
      const excursion = Math.sin(f * Math.PI) ** 2
      const k = f * tau
      const reach = excursion * (0.94 + 0.10 * Math.sin(drift + k * 2))
      const start = tall ? (i ? Math.min(0.957, right - .055) : Math.max(0.178, left + .055)) : i ? 0.973 : 0.465
      const perch = tall ? (i ? 0.276 : 0.2705) : i ? 0.368 : 0.437
      const span = (tall ? 0.231 : i ? 0.173 : 0.116) * (i ? -1 : 1)
      const x = start + span * (reach + air * 0.071 * Math.sin(k * 3 + drift))
      // Wingbeats alternate with short glides. Rise comes from the power
      // stroke. At rest the two wings fold upright on the bloom.
      const beat = tau * (6.25 * time + 0.18 * Math.sin(time * 4.3 + phase)) + phase
      const flap = 1 - 0.87 * ease((Math.sin(3.7 * age + drift) - 0.49) * 2)
      const stroke = (tall ? .58 : .5) + (tall ? .42 : .5) * Math.sin(beat) * flap
      const folded = 0.96 - 0.13 * Math.sin(time * 1.32 + phase) ** 8
      const col = Math.round(7 * (folded + (stroke - folded) * air))
      const lift = 0.51 * Math.sin(2 * k) + 0.14 * Math.sin(5 * k + drift) + 0.04 * Math.cos(beat)
      const y = perch + (tall ? 0.053 : 0.111) * (air * (lift - 0.23) + (i ? 1.3 : 0.32) * reach)
      const heading = (f < 0.5 ? 1 : -1) * (i ? -1 : 1)
      const size = (tall ? 0.019 : 0.0195) * (0.91 + 0.15 * air)
      const tilt = air * (0.32 * Math.cos(k * 2) + 0.18 * Math.cos(5 * k + drift))
      const row = i * 2 + (Math.abs(f - 0.50) < 0.112 ? 0 : 1)
      pose(i, x, y, heading * size / aspect, size, tilt, 0.81 + 0.15 * air, col, row)
    }
    for (let i = 0; i < 3; i++) {
      const p = phases[i + 2]
      const t = time * (0.83 + 0.17 * i) + p
      // A long hover followed by a short dart to a new feeding station.
      const n = Math.floor(t)
      const u = ease((t - n - 0.68) / 0.32)
      const a = Math.sin(n * 2.41 + p)
      const dx = a + (Math.sin((n + 1) * 2.41 + p) - a) * u
      const x = (tall ? 0.29 + i * 0.254 : 0.47 + i * 0.174) +
        (tall ? 0.057 : 0.029) * (dx + 0.14 * Math.sin(t * 8))
      const surface = tall ? 0.409 + i * 0.018 : 0.675 + i * 0.052
      const lift = (tall ? 0.017 : 0.032) * (1 + 0.31 * Math.sin(t * 4.31) +
        0.12 * Math.cos(t * 9.7) + 0.53 * u * (1 - u))
      const size = tall ? 0.0135 : 0.007
      const opacity = (tall ? .67 : .36) + (tall ? .33 : .58) * ease(0.5 + 0.7 * Math.sin(t * 0.86 + p))
      const width = size / aspect * (Math.cos(n * 2.41 + p) < 0 ? -1 : 1)
      const col = Math.round(3.5 + 3.5 * Math.sin(73 * t))
      pose(2 + i, x, surface - lift, width, size, 0.2 * dx, opacity, col, 4)
      pose(5 + i, x, surface + lift + 0.001 * Math.sin(t * 6), width, -size, 0, opacity * 0.19, col, 4)
    }
    return data
  }
}

const vertex = `#version 300 es
precision highp float;
uniform vec4 flight[16];
uniform vec4 crop;
out vec2 uv;
out float opacity;
void main() {
  vec4 origin=flight[2*gl_InstanceID];
  vec4 pose=flight[2*gl_InstanceID+1];
  vec2 corner=vec2(gl_VertexID&1,gl_VertexID>>1);
  vec2 q=corner-.5;
  float c=cos(pose.x), s=sin(pose.x);
  vec2 point=origin.xy+origin.zw*(mat2(c,s,-s,c)*q);
  vec2 screen=(point-crop.zw)/crop.xy;
  gl_Position=vec4(screen*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
  uv=(pose.zw+corner)/vec2(8.,5.);
  opacity=pose.y;
}`

const fragment = `#version 300 es
precision highp float;
uniform sampler2D atlas;
in vec2 uv;
in float opacity;
out vec4 result;
void main() {
  vec4 wing=texture(atlas,uv);
  // Preserve sunlit wing edges as the tiny shapes shrink into mip levels.
  float glint=uv.y>.8 ? 1.55 : 1.14;
  result=vec4(min(wing.rgb*glint,vec3(wing.a)),wing.a)*opacity;
}`

// One instanced draw, no transparent full-screen layer or second context.
export function pollinators(gl, main, shader, sheet) {
  const program = gl.createProgram()
  gl.attachShader(program, shader(gl, gl.VERTEX_SHADER, vertex))
  gl.attachShader(program, shader(gl, gl.FRAGMENT_SHADER, fragment))
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program))
  const flight = gl.getUniformLocation(program, 'flight[0]')
  const crop = gl.getUniformLocation(program, 'crop')
  const vao = gl.createVertexArray()
  const position = gardenFlight()
  gl.useProgram(program)
  gl.activeTexture(gl.TEXTURE7)
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sheet)
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
  gl.generateMipmap(gl.TEXTURE_2D)
  gl.uniform1i(gl.getUniformLocation(program, 'atlas'), 7)
  gl.activeTexture(gl.TEXTURE1)
  gl.useProgram(main)
  return (time, camera, bounds) => {
    gl.useProgram(program)
    gl.bindVertexArray(vao)
    gl.uniform4fv(crop, bounds)
    gl.uniform4fv(flight, position(time, camera[0] < 1, camera[0], bounds))
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 8)
    gl.disable(gl.BLEND)
    gl.bindVertexArray(null)
    gl.useProgram(main)
  }
}
