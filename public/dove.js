// Bounds and anatomical registration points in the 752px plumage atlas.
// On foot the origin is the toes. In flight it follows the breastbone,
// so the changing wingspan doesn't pull the body up and down.
const poses = [
  [13, 16, 170, 168, 122, 179, 1],
  [200, 34, 162, 149, 307, 178, 1],
  [426, 16, 98, 170, 475, 180, 1],
  [588, 15, 125, 168, 649, 178, 1],
  [7, 206, 176, 155, 123, 357, 1],
  [191, 209, 180, 153, 304, 357, 1],
  [377, 212, 179, 148, 480, 355, 1],
  [565, 245, 177, 114, 677, 354, 1],
  [6, 433, 180, 120, 114, 545, 1],
  [196, 376, 162, 177, 286, 495, 1.22],
  [375, 420, 185, 67, 472, 454, 1.24],
  [572, 410, 172, 140, 670, 445, 1.25],
  [11, 567, 159, 165, 97, 689, 1.29],
  [189, 609, 182, 99, 291, 641, 1.22],
  [382, 609, 170, 127, 473, 641, 1.24],
  [570, 566, 166, 181, 659, 688, 1.27],
]
const range = (a, b) => a + Math.random() * (b - a)
const smooth = (t) => t * t * (3 - 2 * t)
const clamp = (t) => Math.max(0, Math.min(1, t))
const lerp = (a, b, t) => a + (b - a) * t

// Outlines follow the actual shaft, moulding and plinth in each view.
const masonry = [
  [
    [-0.019, 0],
    [-0.019, 0.496],
    [-0.022, 0.501],
    [-0.02, 0.511],
    [-0.024, 0.519],
    [-0.024, 0.526],
    [-0.031, 0.526],
    [-0.031, 0.543],
    [0.031, 0.543],
    [0.031, 0.526],
    [0.025, 0.526],
    [0.025, 0.518],
    [0.021, 0.512],
    [0.023, 0.5],
    [0.019, 0.495],
    [0.019, 0],
  ],
  [
    [-0.025, 0],
    [-0.025, 0.316],
    [-0.031, 0.321],
    [-0.028, 0.324],
    [-0.035, 0.327],
    [-0.04, 0.328],
    [-0.04, 0.335],
    [0.04, 0.335],
    [0.04, 0.328],
    [0.035, 0.327],
    [0.028, 0.324],
    [0.03, 0.321],
    [0.025, 0.317],
    [0.025, 0],
  ],
]

// Paired with render/wildlife.py. Launch and landing meet the cyclic
// stroke at its top reversal. Count backwards from touchdown on approach.
export function exposure(kind, t, duration, steps, arc, time) {
  const reach = smooth(clamp(Math.min(t, 1 - t) * duration * 5.5))
  switch (kind) {
    case 'walk':
      return 1 + (Math.round(t * steps * 6) % 12)
    case 'turn':
      return 12 + Math.max(1, Math.round(8 * smooth(2 * Math.min(t, 1 - t))))
    case 'peck':
      return 20 + Math.max(1, Math.round(8 * reach))
    case 'preen':
      return 28 + Math.max(1, Math.round((7.4 + 0.6 * Math.sin(time * 12)) * reach))
    case 'look':
      return 36 + Math.max(1, Math.round(8 * reach))
    case 'hop': {
      const bend = Math.round(4 * smooth(1 - clamp(Math.abs(t - 0.5) * 2)))
      return bend ? 44 + bend : 0
    }
    case 'land':
    case 'leave': {
      const arriving = kind === 'land'
      const u = arriving ? 1 - t : t
      if (u < 0.085) {
        const bend = Math.round((4 * u) / 0.085)
        return bend ? 44 + bend : 0
      }
      if (u < 0.19) {
        const frame = Math.floor((8 * (u - 0.085)) / 0.105)
        return arriving ? 80 - frame : 65 + frame
      }
      const phase = Math.round((u - 0.19) * duration * 2 * wingRate(arc))
      return 49 + ((arriving ? -phase : phase) & 15)
    }
    default:
      return 0
  }
}

export function rockDove(hero, atlas, modeled = false) {
  const sprite = document.createElement('canvas')
  sprite.className = 'dove ready'
  sprite.setAttribute('aria-hidden', 'true')
  sprite.style.left = '0'
  sprite.style.top = '0'
  sprite.width = 384
  sprite.height = 320
  hero.append(sprite)
  const g = sprite.getContext('2d')
  g.imageSmoothingQuality = 'high'
  const shadow = g.createRadialGradient(0, 0, 0, 0, 0, 1)
  shadow.addColorStop(0, '#160d05e0')
  shadow.addColorStop(1, '#26140200')

  // In full-scene coordinates, independent of the device crop. Two vec4s
  // carry the reflected centre, extent, atlas cell, visibility and depth.
  const reflection = modeled ? new Float32Array(8) : null
  let tall, width, height, originX, originY, centre, extent, bird
  let track = (Math.random() < 0.5 ? -1 : 1) * range(0.64, 0.84)
  let face = -Math.sign(track)
  let near = Math.random() < 0.42 ? 1 : 0
  let lastFlight = 0
  let drawnRest = false
  let action = { kind: 'rest', start: 0, duration: range(1.8, 4.5) }
  let nextWalk = range(3, 7)
  let departure = range(19, 42)
  let clock = 0
  let alarmed = false
  let shown = null
  let stepsBeforeHop = Math.random() < 0.56 ? 1 : 2
  function fit(portrait, crop) {
    drawnRest = false
    tall = portrait
    width = hero.clientWidth / crop[0]
    height = hero.clientHeight / crop[1]
    originX = width * crop[2]
    originY = height * crop[3]
    centre = tall ? 0.702 : 0.783
    extent = tall ? 0.096 : 0.074
    bird = width * (tall ? 0.042 : 0.0168) * (modeled ? 1.18 : 1)
    sprite.style.width = bird * 3.4 + 'px'
  }
  function choose(time) {
    const previous = action.kind
    if (alarmed) return flee(time)
    function start(kind, duration, props) {
      action = { kind, duration, start: time, ...props }
    }
    if (previous === 'leave') {
      lastFlight = time
      return start('away', range(8, 24))
    }
    if (previous === 'away') {
      track = (Math.random() < 0.5 ? -1 : 1) * range(0.65, 0.86)
      near = Math.random() < 0.5 ? 0 : 1
      face = -Math.sign(track)
      departure = time + range(32, 72)
      nextWalk = time + range(5, 10)
      return start('land', range(1.45, 2.14), { arc: range(0.75, 1.1) })
    }
    if (previous === 'land' || previous === 'hop' || previous === 'walk') {
      return start('rest', range(1.35, 4.25))
    }
    if (previous === 'turn') face = -face
    if (time > departure && time - lastFlight > 15) {
      if (face !== Math.sign(track)) return start('turn', range(0.38, 0.65))
      return start('leave', range(1.34, 2.06), { arc: range(0.78, 1.18) })
    }
    if (time >= nextWalk) {
      if (face === Math.sign(track)) return start('turn', range(0.47, 0.75))
      if (stepsBeforeHop <= 0) {
        stepsBeforeHop = 1 + Math.floor(Math.random() * 3)
        const from = near
        near = 1 - near
        nextWalk = time + range(3, 9)
        return start('hop', 0.62, { from })
      }
      // Never stop inside the stone. Alternate the upper terrace with
      // the step in front, preserving the correct occlusion on each pass.
      const from = track
      track = face * range(0.66, 0.94)
      const stride = modeled ? 0.3 * (0.92 + 0.16 * near) : 0.36
      const distance = (bird * stride) / (extent * width)
      let steps = Math.max(4, Math.round(Math.abs(track - from) / distance))
      if (modeled && steps * distance - Math.abs(from) < 0.66) steps++
      // One stance moves the toes back by exactly 0.3 body lengths.
      // Snap the destination to the stride so the planted foot stays put.
      if (modeled) track = from + face * steps * distance
      const duration = steps * range(0.2, 0.29)
      nextWalk = time + duration + range(7, 19)
      stepsBeforeHop--
      return start('walk', duration, { from, steps })
    }
    if (previous !== 'rest') return start('rest', range(1.8, 5.4))
    const pick = Math.random()
    if (pick < 0.36) return start('peck', range(0.58, 0.86))
    if (pick < 0.55) return start('preen', range(1.7, 3.6))
    return start('look', range(0.73, 1.75))
  }

  function flee(time) {
    alarmed = false
    face = Math.sign(track) || face
    action = { kind: 'leave', start: time, duration: 1.2, arc: 1.15 }
  }

  // Startle the bird if a tap, in the hero's own pixels, lands on it.
  // It's tiny on wide screens, so accept a comfortable fingertip.
  function poke(x, y) {
    const { kind } = action
    if (!shown || alarmed || kind === 'away' || kind === 'leave' || kind === 'land') return false
    // Leave it alone while it passes behind the column.
    if (shown.z < 0.46 && Math.abs(shown.x) < 0.62) return false
    if (Math.hypot(x - shown.left, y - shown.top + 0.29 * bird) > Math.max(26, 0.65 * bird)) return false
    // A hop lasts half a second. Let it touch down before taking off.
    if (kind === 'hop') alarmed = true
    else {
      track = shown.x
      flee(clock)
    }
    return true
  }

  function draw(time) {
    clock = time
    if (time >= action.start + action.duration) choose(time)
    const { kind, duration, start, from, steps, arc } = action
    const t = clamp((time - start) / duration)
    // Most of the time the bird is either perched or out of frame.
    // Reuse the previous exposure in both cases.
    const still = kind === 'rest' || kind === 'away'
    if (still && drawnRest === action) return
    drawnRest = still ? action : null
    const ctx = g
    if (kind === 'away') {
      if (reflection) reflection[6] = 0
      ctx.clearRect(0, 0, 384, 320)
      return
    }
    let x = track,
      z = near,
      lift = 0,
      heading = face,
      size = 1,
      opacity = 1
    let frame = 0,
      alt = 0,
      blend = 0
    function posesAt(sequence, phase, wrapping = false) {
      if (modeled) return
      const k = Math.floor(phase)
      const index = (i) => (wrapping ? i % sequence.length : Math.min(i, sequence.length - 1))
      frame = sequence[index(k)]
      alt = sequence[index(k + 1)]
      blend = smooth(clamp((phase - k - 0.48) / 0.52))
    }
    if (kind === 'walk') {
      const phase = t * steps
      x = lerp(from, track, t)
      if (modeled) {
        // Match translation to the planted foot of each sampled stance.
        x = lerp(from, track, Math.round(phase * 6) / (steps * 6))
      } else lift = 0.018 * Math.abs(Math.sin(phase * Math.PI))
      posesAt([5, 4, 5, 6], phase * 2, true)
    } else if (kind === 'turn') {
      heading = t < 0.5 ? face : -face
      posesAt([0, 5, 2, 2, 5, 0], t * 5)
    } else if (kind === 'hop') {
      z = lerp(from, near, smooth(t))
      lift = 0.68 * 4 * t * (1 - t)
      posesAt([0, 8, 8, 8, 5, 0], t * 5)
    } else if (kind === 'peck' || kind === 'look' || kind === 'preen') {
      const middle = kind === 'look' ? 2 : kind === 'preen' ? 1 : 7
      frame = 0
      alt = middle
      blend = smooth(clamp(Math.min(t, 1 - t) * duration * 6))
    }
    const flight = kind === 'land' || kind === 'leave'
    let air = 0
    if (flight) {
      const u = kind === 'land' ? 1 - t : t
      const f = modeled ? clamp((u - 0.105) / 0.895) : clamp((u - 0.12) / 0.88)
      air = smooth(clamp((u - 0.09) / 0.13))
      x +=
        Math.sign(track) *
        (track < 0 ? (tall ? 8.4 : 9.2) : tall ? 4.4 : 3.5) *
        f *
        f *
        (1.38 - 0.38 * f)
      size = 1 + 0.15 * Math.sin(f * Math.PI) - 0.55 * f * f
      lift = (tall ? 6.5 : 8.2) * arc * f * (1.28 - 0.28 * f)
      if (modeled) {
        const beat = (u - 0.19) * duration * wingRate(arc) * Math.PI / 4
        lift += 0.045 * Math.sin(beat) * smooth(clamp((u - 0.19) / 0.1))
      } else if (u < 0.19) posesAt([0, 8, 8, kind === 'land' ? 15 : 9], (u / 0.19) * 3)
      else if (kind === 'land' && u < 0.33) frame = 15
      else {
        const phase = (time - start) * wingRate(arc)
        posesAt([12, 9, 10, 14, 11, 13, 10, 9], phase, true)
        lift += 0.044 * Math.sin((phase * Math.PI) / 4)
      }
      opacity = 1 - smooth(clamp((f - 0.9) / 0.1))
    }
    const px = centre + extent * x
    const floor = tall
      ? lerp(0.333 - 0.00065 * x, 0.3428 - 0.00035 * x, z)
      : lerp(0.5405 - 0.002 * x, 0.5695 - 0.00065 * x, z)
    const scale = (0.92 + 0.16 * z) * size
    const left = px * width - originX
    const top = floor * height - originY - lift * bird
    shown = { x, z, left, top }
    // Move a small, high-density drawing surface, keeping its texture
    // at native device resolution even during takeoff.
    const unit = 384 / (bird * 3.4)
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.clearRect(0, 0, 384, 320)
    sprite.style.transform = `translate(${left}px, ${top}px) translate(-50%, -80%)`
    ctx.save()
    ctx.translate(192, 256)
    if (z < 0.46 && !flight && Math.abs(x) < 0.98) {
      ctx.beginPath()
      ctx.rect(-192, -256, 384, 320)
      for (const [i, [cx, cy]] of masonry[Number(tall)].entries()) {
        const dx = (centre + cx * (modeled ? (tall ? 1.22 : 1.1) : 1) - px) * width * unit
        const dy = (cy * height - originY - top) * unit
        if (i === 0) ctx.moveTo(dx, dy)
        else ctx.lineTo(dx, dy)
      }
      ctx.closePath()
      ctx.clip('evenodd')
    }
    const tile = modeled ? exposure(kind, t, duration, steps, arc, time) : 0
    const pitch = atlas.naturalWidth / 9
    const gate = 1.2 / (tile >= 49 ? 0.493 : 1)
    if (modeled) {
      const waterline = tall ? 0.365 + 0.004 * px : 0.611 + 0.018 * px
      const span = scale * bird * gate
      reflection[0] = px
      reflection[1] = 2 * waterline - floor + (lift + 0.29 * scale) * bird / height
      reflection[2] = (heading * span) / width
      reflection[3] = span / height
      reflection[4] = tile % 9
      reflection[5] = Math.floor(tile / 9)
      reflection[6] = opacity * (1 - smooth(clamp(lift / 1.8)))
      reflection[7] = z
    }
    if (modeled && lift < 0.55) {
      // Project this exposure onto the tread. Only the bird is mirrored
      // when it turns. Shadows continue to fall away from the sun.
      const side = (px - (tall ? 0.764 : 0.836)) * (tall ? 3.4 : 6.8)
      const span = scale * bird * unit
      const size = gate * span
      ctx.save()
      ctx.translate(side * lift * bird * unit, lift * bird * unit)
      ctx.transform(heading, 0, -side, -0.105, 0, 0)
      ctx.drawImage(atlas, (tile % 9) * pitch, Math.floor(tile / 9) * pitch, pitch, pitch,
        -size / 2, -size / 2 - 0.29 * span, size, size)
      ctx.globalCompositeOperation = 'source-in'
      ctx.fillStyle = '#291508'
      ctx.globalAlpha = 0.45 * (1 - lift / 0.55)
      ctx.fillRect(-size, -size, 2 * size, 2 * size)
      ctx.restore()
    }
    if (modeled && lift < 0.15) {
      ctx.save()
      ctx.translate(-1, lift * bird * unit)
      ctx.scale(23 * scale, 3.7 * scale)
      ctx.globalAlpha = 1 - lift / 0.15
      ctx.fillStyle = shadow
      ctx.fillRect(-1, -1, 2, 2)
      ctx.restore()
    }
    if (lift < 0.9) {
      ctx.save()
      ctx.translate(modeled ? -23 - lift * 35 : -21, lift * bird * unit)
      ctx.scale((modeled ? 66 : 88) * scale, (modeled ? 5 + 7 * lift : 7) * scale)
      ctx.globalAlpha = (1 - lift / 0.9) * (modeled ? 0.64 : 0.92)
      ctx.fillStyle = shadow
      ctx.fillRect(-1, -1, 2, 2)
      ctx.restore()
    }
    ctx.scale((heading * scale * 384) / (3.4 * 162), (scale * 384) / (3.4 * 162))

    if (modeled) {
      // Both cameras centre the same bone. Invert the scale about that
      // point, keeping the toes 0.29 body lengths below it in both gates.
      const size = 162 * gate
      ctx.globalAlpha = opacity
      ctx.drawImage(
        atlas, (tile % 9) * pitch, Math.floor(tile / 9) * pitch, pitch, pitch,
        -size / 2, -size / 2 - 162 * 0.29, size, size,
      )
      ctx.restore()
      return
    }

    // Blend only adjacent photographic exposures; no body stretching.
    sprite.style.filter =
      'sepia(51%) saturate(94%) contrast(87%) brightness(' +
      (0.79 + 0.1 * z + 0.14 * air) +
      ') blur(' +
      Math.max(0.24, bird * 0.017) +
      'px)'
    function expose(index, weight) {
      if (weight <= 0) return
      const [sx, sy, w, h, ax, ay, m] = poses[index]
      ctx.globalAlpha = opacity * weight
      ctx.drawImage(
        atlas,
        sx,
        sy,
        w,
        h,
        (sx - ax) * m,
        (sy - ay) * m - (index >= 9 ? 81 : 0),
        w * m,
        h * m,
      )
    }
    expose(frame, 1 - blend)
    if (blend > 0) {
      ctx.globalCompositeOperation = 'lighter'
      expose(alt, blend)
    }
    ctx.restore()
  }
  return { draw, fit, poke, reflection }
}

// About four wingbeats per second, varying with the flight path.
function wingRate(arc) {
  return 30 + 6 * (arc - 1)
}
