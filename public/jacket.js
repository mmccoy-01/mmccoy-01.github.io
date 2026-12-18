import { animateTerrace } from './terrace.js'
// Project the unmodified artwork onto the four corners of the front board.
// The spine, ribbon, cut pages, olive branch and terrace stay in the backdrop.
export function bindCover(stage, signal) {
  const face = stage.querySelector('.book-face')
  const cast = stage.querySelector('.cast-light')
  function fit() {
    const width = stage.clientWidth,
      height = stage.clientHeight
    if (!width || !height) return
    const scale = Math.max(width / 1100, height / 550)
    const left =
      (width - scale * 1100) * Number(getComputedStyle(stage).getPropertyValue('--anchor'))
    const top = (height - scale * 550) * 0.5
    Object.assign(cast.style, {
      left: left + 'px',
      top: top + 'px',
      width: 1100 * scale + 'px',
      height: 550 * scale + 'px',
    })
    const [a, b, c, d] = [
      [581, 126],
      [825, 82],
      [999, 348],
      [712, 409],
    ].map(([x, y]) => [left + x * scale, top + y * scale])
    const dx = b[0] - c[0],
      dy = b[1] - c[1],
      ex = d[0] - c[0],
      ey = d[1] - c[1]
    const tx = a[0] - b[0] + c[0] - d[0],
      ty = a[1] - b[1] + c[1] - d[1]
    const det = dx * ey - ex * dy
    const g = (tx * ey - ex * ty) / det,
      h = (dx * ty - tx * dy) / det
    const matrix = [
      ((1 + g) * b[0] - a[0]) / 384,
      ((1 + g) * b[1] - a[1]) / 384,
      0,
      g / 384,
      ((1 + h) * d[0] - a[0]) / 576,
      ((1 + h) * d[1] - a[1]) / 576,
      0,
      h / 576,
      0,
      0,
      1,
      0,
      a[0],
      a[1],
      0,
      1,
    ]
    face.style.transform = 'matrix3d(' + matrix.join(',') + ')'
    face.hidden = false
  }
  const observer = new ResizeObserver(fit)
  observer.observe(stage)
  signal.addEventListener('abort', () => observer.disconnect(), { once: true })
  fit()
  animateTerrace(stage, signal).catch((error) => console.warn('Still terrace', error))
}
