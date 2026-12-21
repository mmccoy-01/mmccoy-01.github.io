import { animateTerrace } from './terrace.js'

// The artwork, fallback and shader share one projective map from the
// unit square to the board. Leave the rounded hinge and board lip exposed.
export function coverProjection() {
  const a = [584, 127], b = [825, 83], c = [998, 346], d = [714, 407]
  const dx = b[0] - c[0], dy = b[1] - c[1]
  const ex = d[0] - c[0], ey = d[1] - c[1]
  const tx = a[0] - b[0] + c[0] - d[0], ty = a[1] - b[1] + c[1] - d[1]
  const det = dx * ey - ex * dy
  const g = (tx * ey - ex * ty) / det, h = (dx * ty - tx * dy) / det
  return [
    (1 + g) * b[0] - a[0], (1 + g) * b[1] - a[1], g,
    (1 + h) * d[0] - a[0], (1 + h) * d[1] - a[1], h,
    a[0], a[1], 1,
  ]
}

// The right half of the 2:1 terrace contains every moving element.
export function terraceFit(width, height, anchor) {
  const side = Math.max(width * 0.5, height)
  return { side, left: (width - 2 * side) * anchor, top: (height - side) * 0.5 }
}

export function bindCover(stage, signal) {
  const face = stage.querySelector('.book-face')
  const board = coverProjection()
  const [x, y, g, u, v, h, px, py] = board
  function fit() {
    const { width, height } = stage.getBoundingClientRect()
    if (!width || !height) return
    const anchor = Number(getComputedStyle(stage).getPropertyValue('--anchor'))
    const { side, left, top } = terraceFit(width, height, anchor)
    const scale = side / 550
    stage.style.setProperty('--terrace-left', left + side + 'px')
    stage.style.setProperty('--terrace-top', top + 'px')
    stage.style.setProperty('--terrace-side', side + 'px')
    const matrix = [
      x / 384, y / 384, 0, g / 384,
      u / 576, v / 576, 0, h / 576,
      0, 0, 1, 0,
      px, py, 0, 1,
    ]
    face.style.transform =
      'translate(' + left + 'px,' + top + 'px) scale(' + scale + ') matrix3d(' + matrix.join(',') + ')'
    face.hidden = false
  }
  const observer = new ResizeObserver(fit)
  observer.observe(stage)
  signal.addEventListener('abort', () => observer.disconnect(), { once: true })
  fit()
  animateTerrace(stage, board, signal).catch((error) => console.warn('Still terrace', error))
}
