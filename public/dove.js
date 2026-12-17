// A rock dove on the far step. Positions are in the same two cameras as
// the garden. The bird has no separate timer: pause, scroll and tab hiding
// all stop its clock along with the water.
const between = (lo, hi) => lo + Math.random() * (hi - lo)
const ease = (t) => t * t * (3 - 2 * t)
const tau = 2 * Math.PI

export function rockDove(hero) {
  const sprite = document.createElement('canvas')
  sprite.className = 'dove ready'
  sprite.setAttribute('aria-hidden', 'true')
  sprite.width = 320
  sprite.height = 200
  hero.append(sprite)
  const g = sprite.getContext('2d')
  const gradient = (...colors) => {
    const paint = g.createLinearGradient(0, -57, 0, -7)
    colors.forEach((color, i) => paint.addColorStop(i / (colors.length - 1), color))
    return paint
  }
  const feathers = gradient('#ffdfaa', '#988776', '#676361', '#342a25')
  const mantle = gradient('#ddbc8b', '#65574a', '#404644', '#2b211c')
  const head = g.createLinearGradient(0, -9, 0, 5)
  head.addColorStop(0, '#b59873')
  head.addColorStop(0.27, '#625852')
  head.addColorStop(1, '#413d38')
  const wing = g.createLinearGradient(0, -12, 0, 10)
  wing.addColorStop(0, '#cbb092')
  wing.addColorStop(0.44, '#817973')
  wing.addColorStop(1, '#413831')
  function oval(x, y, rx, ry, color, angle = 0) {
    g.beginPath()
    g.ellipse(x, y, rx, ry, angle, 0, tau)
    g.fillStyle = color
    g.fill()
  }
  function shape(data, color) {
    g.fillStyle = color
    g.fill(new Path2D(data))
  }

  let position = between(0.15, 0.84)
  let heading = Math.random() < 0.5 ? 0 : Math.PI
  let lane, left, unit
  let action = { kind: 'rest', start: 0, duration: between(1.7, 6) }
  function choose(time) {
    const roll = Math.random()
    const sign = Math.cos(heading)
    const space = heading ? position : 1 - position
    const next = { start: time, kind: 'rest', duration: between(2, 8) }
    if (roll < (action.kind === 'rest' ? 0.48 : 0.36)) {
      next.kind = 'look'
      next.angle = between(-0.34, 0.53)
      next.duration = between(0.55, 1.85)
    } else if (roll < 0.6) {
      next.kind = 'peck'
      next.duration = between(0.57, 0.83)
    } else if (roll < 0.87 && action.kind !== 'walk') {
      if (space < 0.18 || (action.kind !== 'turn' && Math.random() < 0.24)) {
        next.kind = 'turn'
        next.duration = between(0.6, 1.12)
        next.from = heading
        heading = Math.PI - heading
      } else {
        next.kind = 'walk'
        next.steps = Math.min(Math.floor(space / 0.052), Math.floor(between(2, 6)))
        next.duration = next.steps * between(0.33, 0.51)
        next.from = position
        position += sign * next.steps * between(0.034, 0.052)
      }
    } else if (Math.random() < 0.38) next.duration = between(9, 24)
    action = next
  }

  function draw(time) {
    if (time - action.start >= action.duration) choose(time)
    const { kind, start, duration, steps, from, angle } = action
    const t = (time - start) / duration
    const progress = kind === 'walk' ? t * steps : 0
    const yaw = kind === 'turn' ? from + (heading - from) * ease(t) : heading
    const face = Math.cos(yaw)
    const side = Math.abs(face)
    const walk = Math.sin(Math.PI * progress)
    const nod = kind === 'peck' ? Math.sin(Math.PI * t) ** 3 : 0
    const look = kind === 'look' ? angle * ease(Math.min(1, t * 6, (1 - t) * 4)) : 0
    const x = kind === 'walk' ? from + (position - from) * t : position
    sprite.style.left = left + lane * x + 'px'
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.clearRect(0, 0, 320, 200)
    g.setTransform(2, 0, 0, 2, 160, 160)
    oval(-15, 0, 46, 3, '#1a100c40')
    oval(-3, -1, 19, 2.5, '#190e08ac')
    g.scale(face < 0 ? -1 : 1, 1)
    // Hold the bearing foot on the step as the other foot swings through.
    const stride = steps ? (Math.abs(position - from) * lane) / (steps * unit) : 0
    const step = Math.floor(progress)
    const phase = progress - step
    for (const s of [-1, 1]) {
      const moving = s < 0 === (step % 2 === 0)
      const reach = (k) => (k === 0 || k === steps ? 5 : stride / 2)
      const slide = moving
        ? ease(phase) * (reach(step) + stride + reach(step + 1)) - reach(step)
        : reach(step)
      const foot = stride ? slide - stride * phase : s * 5
      const lift = moving ? Math.abs(walk) * 5.5 : 0
      g.strokeStyle = '#623720'
      g.lineWidth = 2.7
      g.beginPath()
      g.moveTo(s * 5, -16)
      g.lineTo(foot, -1 - lift)
      g.lineTo(foot + 6, -1 - lift)
      g.stroke()
    }
    g.translate(0, -1.3 * walk * walk - 0.36 * Math.sin(time * 2.1) + nod * 3)
    // Tail and folded barred wing foreshorten when the bird turns.
    g.save()
    g.translate(0, -21)
    g.scale(0.1 + 0.9 * side, 1)
    g.rotate(0.33 * nod)
    shape('M-9 -8 L-53 7 L-48 12 L-8 5Z', '#3a322c')
    g.restore()
    oval(0, -22, 16 + 9 * side, 15, feathers, -0.25 * side + 0.46 * nod)
    const bob = 3 * Math.sin(tau * progress)
    const hx = (19 + bob + 14 * nod - 4 * look) * side
    const hy = -47 + 31 * nod + look * 5
    g.save()
    g.translate(12 * side, -27)
    g.rotate(Math.atan2(hx - 12 * side, -27 - hy))
    shape('M-14 4 Q-10 -10 -7 -21 L7 -21 Q14 -3 9 8 Q-4 19 -14 4', mantle)
    g.restore()
    g.save()
    g.translate(hx, hy)
    g.rotate(look + nod * 0.78)
    g.scale(0.86 + 0.14 * side, 1)
    g.save()
    g.scale(side, 1)
    shape('M5 -2 Q15 -2 19 4 L4 3Z', '#302219')
    g.restore()
    oval(0, 0, 9.1, 8.8, head)
    oval(3, -1, 1.85, 1.85, '#c28446')
    oval(3, -1, 1.26, 1.26, '#160e09')
    g.restore()
    g.save()
    g.translate(0, -22)
    g.scale(Math.max(0.1, side), 1)
    g.rotate(0.32 * nod)
    shape('M12 -9 Q-4 -19 -24 -4 L-40 9 Q-13 9 6 4 Q16 0 12 -9', wing)
    shape('M-22 -6 L-15 7 L-20 7 L-26 -3Z M-15 -9 L-8 6 L-12 6 L-19 -8Z', '#463930')
    shape('M-26 -2 Q-4 -19 11 -9 Q-4 -15 -26 -2', '#edc18a')
    g.restore()
  }

  function fit(tall, crop) {
    const [sx, sy, ox, oy] = crop
    const scale = hero.clientWidth / sx
    lane = (tall ? 0.234 : 0.165) * scale
    left = ((tall ? 0.592 : 0.693) - ox) * scale
    const width = scale * (tall ? 0.083 : 0.042)
    unit = width / 160
    sprite.style.width = width + 'px'
    sprite.style.top = (((tall ? 0.331 : 0.542) - oy) / sy) * 100 + '%'
  }
  return { draw, fit }
}
