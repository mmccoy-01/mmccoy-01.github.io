// Overlay glints from the sun's reflection and dust suspended in the shafts of light.
export function mount(canvas) {
  const ctx = canvas.getContext('2d')
  const portrait = matchMedia('(max-aspect-ratio: 9/10)')
  const motes = Array.from({ length: 105 }, () => ({
    x: Math.random(),
    y: Math.random(),
    phase: Math.random() * Math.PI * 2,
    size: 0.4 + Math.random(),
    rate: 0.5 + Math.random(),
  }))
  let width,
    height,
    playing,
    frame,
    last = 0,
    elapsed = 0,
    inView = true
  function render() {
    const tall = portrait.matches
    const scale = tall ? Math.max(width, (height * 864) / 1824) : Math.max(width, 2 * height)
    const x = (t) => (t - 0.63) * scale + 0.63 * width
    const y = (t) =>
      tall ? ((t - 0.4) * scale * 1824) / 864 + 0.4 * height : (t - 0.5) * scale * 0.5 + 0.5 * height
    const source = tall ? 0.764 : 0.836
    ctx.clearRect(0, 0, width, height)
    ctx.globalCompositeOperation = 'lighter'
    for (const mote of motes) {
      const phase = mote.phase + elapsed * mote.rate
      const cx = x(0.37 + mote.x * 0.5) + Math.cos(phase * 0.25) * 24
      const cy = y((tall ? 0.16 : 0.2) + mote.y * (tall ? 0.19 : 0.34)) + Math.sin(phase * 0.33) * 13
      ctx.fillStyle = 'rgba(255,209,118,' + (0.12 + 0.26 * Math.sin(phase * 0.8) ** 4) + ')'
      ctx.beginPath()
      ctx.arc(cx, cy, mote.size, 0, Math.PI * 2)
      ctx.fill()
      const depth = mote.y
      const px = x(source + (mote.x - 0.5) * (0.04 + 0.13 * depth) + Math.sin(phase) * 0.005)
      const py = y(tall ? 0.45 + 0.22 * depth : 0.632 + 0.36 * depth)
      const intensity = Math.max(0, Math.sin(phase * 1.8)) ** 9
      if (intensity < 0.03) continue
      const size = (1 + depth * 4) * mote.size
      ctx.fillStyle = 'rgba(255,201,115,' + intensity * 0.82 + ')'
      ctx.beginPath()
      ctx.ellipse(px, py, size * 1.6, 0.4 + depth * 0.88, 0, 0, Math.PI * 2)
      ctx.fill()
    }
    const glow = ctx.createRadialGradient(x(source), y(0.215), 0, x(source), y(0.215), scale * 0.15)
    glow.addColorStop(0, 'rgba(255,178,76,' + (0.08 + 0.05 * Math.sin(0.7 * elapsed)) + ')')
    glow.addColorStop(1, 'rgba(255,183,83,0)')
    ctx.fillStyle = glow
    ctx.fillRect(0, 0, width, height)
  }
  function resize() {
    width = canvas.clientWidth
    height = canvas.clientHeight
    const density = Math.min(1.5, devicePixelRatio)
    canvas.width = width * density
    canvas.height = height * density
    ctx.scale(density, density)
    render()
  }
  function tick(time) {
    frame = requestAnimationFrame(tick)
    if (time - last < 40) return
    elapsed += Math.min(0.1, (time - last) / 1000)
    last = time
    render()
  }
  function schedule() {
    cancelAnimationFrame(frame)
    if (inView && playing && !document.hidden) frame = requestAnimationFrame(tick)
  }
  new ResizeObserver(resize).observe(canvas)
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting
    schedule()
  }).observe(canvas)
  document.addEventListener('visibilitychange', schedule)
  resize()
  return {
    resume() {
      playing = true
      schedule()
    },
    pause() {
      playing = false
      schedule()
    },
  }
}
