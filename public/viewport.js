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

// Sample displayed frames. A 90 Hz panel naturally delivers ~22 ms
// intervals at this scene's 60 fps ceiling. Keep those in the fast band.
// Slow phones step down within 24 frames. Require a sustained recovery
// before reallocating a larger buffer, especially after a slowdown.
export function frameBudget(touch) {
  const full = 2100000
  let pixels = touch ? 1450000 : full
  let samples = 0, cost = 0, fast = 0, recovery = 4
  return {
    get pixels() {
      return pixels
    },
    sample(ms) {
      cost += Math.min(ms, 80)
      if (++samples < 24 && cost < 900) return false
      const mean = cost / samples
      const previous = pixels
      samples = cost = 0
      if (mean > 29) {
        pixels = Math.max(950000, Math.round(pixels * 0.76))
        recovery = 12
      } else if (mean < 24 && pixels < full) {
        if (++fast < recovery) return false
        pixels = Math.min(full, Math.round(pixels * 1.21))
      }
      fast = 0
      return pixels !== previous
    },
  }
}
