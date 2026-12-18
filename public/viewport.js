// Restrict the drawing buffer to the visible part of a pinched page.
// The overscan covers small panning increments between browser events.
export function frameWindow(width, height, bounds, viewport, dpr, budget) {
  const zoom = Math.max(1, viewport?.scale || 1)
  let x = 0,
    y = 0,
    w = width,
    h = height
  if (zoom > 1.01) {
    w = Math.min(width, Math.ceil(viewport.width * 1.14))
    h = Math.min(height, Math.ceil(viewport.height * 1.14))
    x = Math.max(
      0,
      Math.min(width - w, Math.floor(viewport.offsetLeft - bounds.left - 0.07 * viewport.width)),
    )
    y = Math.max(
      0,
      Math.min(height - h, Math.floor(viewport.offsetTop - bounds.top - 0.07 * viewport.height)),
    )
  }
  const density = Math.min(dpr * zoom, Math.sqrt(budget / (w * h)), 4096 / Math.max(w, h))
  return { x, y, w, h, pixelsX: Math.round(w * density), pixelsY: Math.round(h * density), zoom }
}

export function visibleCrop([sx, sy, ox, oy], width, height, { x, y, w, h }) {
  return [(sx * w) / width, (sy * h) / height, ox + (sx * x) / width, oy + (sy * y) / height]
}
