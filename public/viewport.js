// Keep every layer registered to its entire section. The browser handles
// pinch and pan. Only the resolution of the backing store can change.
export function frameSize(width, height, dpr, zoom, budget) {
  const scale = Math.max(1, zoom || 1)
  const pixels = scale > 1.01 ? Math.min(4800000, budget * 2.4) : budget
  const density = Math.min(
    dpr * scale,
    Math.sqrt(pixels / (width * height)),
    4096 / Math.max(width, height),
  )
  return {
    pixelsX: Math.max(1, Math.round(width * density)),
    pixelsY: Math.max(1, Math.round(height * density)),
  }
}
