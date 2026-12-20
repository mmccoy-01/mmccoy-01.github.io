// The hero and foreground share a pause control, but only the visible
// section needs a drawing buffer or a running clock.
export function courtyard(hero, signal) {
  const motion = document.querySelector('dialog .motion')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const live = hero.dataset.scene === 'live'
  const hybrid = hero.dataset.scene === 'hybrid'
  const recent = document.querySelector('#recent')
  const foreground = recent.querySelector('.shallows canvas')
  const canvas = hero.querySelector('canvas')
  let paused = reduced.matches || Boolean(navigator.connection?.saveData)
  let attached = true
  let near = false

  function layer(target, water) {
    let renderer, pending, lost = false, failed = false
    async function update() {
      if (signal.aborted || lost || failed || pending) return
      if (!attached || paused || (water && !near)) {
        renderer?.pause()
        return
      }
      if (renderer) {
        renderer.resume()
        return
      }
      const task = (pending = {})
      try {
        const module = live && !water ? await import('/live.js') : await import('/light.js')
        if (signal.aborted || task !== pending) return
        const scene = await module.mount(target, water, !water && hybrid)
        if (signal.aborted || task !== pending) {
          scene.dispose(signal.aborted)
          return
        }
        renderer = scene
        target.classList.add('ready')
        if (!paused && attached && (!water || near)) renderer.resume()
      } catch (error) {
        if (signal.aborted || task !== pending) return
        failed = true
        console.warn('Courtyard still active', error)
        if (!water) {
          motion.hidden = true
          paused = true
          pool.update()
        }
      } finally {
        if (pending === task) pending = null
      }
    }
    target.addEventListener('webglcontextlost', (event) => {
      event.preventDefault()
      lost = true
      pending = null
      target.classList.remove('ready')
      renderer?.dispose(false)
      renderer = null
    }, { signal })
    target.addEventListener('webglcontextrestored', () => {
      lost = failed = false
      update()
    }, { signal })
    signal.addEventListener('abort', () => renderer?.dispose(), { once: true })
    return { update }
  }

  const scene = layer(canvas, false)
  const pool = layer(foreground, true)
  const watch = new IntersectionObserver(([entry]) => {
    near = entry.isIntersecting && entry.intersectionRatio > 0
    pool.update()
  }, { threshold: 0.001 })
  watch.observe(recent)
  signal.addEventListener('abort', () => watch.disconnect(), { once: true })

  function setPaused(value) {
    paused = value
    motion.classList.toggle('paused', paused)
    motion.setAttribute('aria-label', paused ? 'Play motion' : 'Pause motion')
    motion.textContent = motion.getAttribute('aria-label')
    scene.update()
    pool.update()
  }
  motion.hidden = false
  motion.onclick = () => setPaused(!paused)
  reduced.addEventListener('change', (event) => setPaused(event.matches), { signal })
  setPaused(paused)
  return (active) => {
    attached = active
    scene.update()
    pool.update()
  }
}
