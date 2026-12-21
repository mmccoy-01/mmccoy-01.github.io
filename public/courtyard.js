import { courtyardImages, sceneUrl } from './courtyard-assets.js'

export function courtyard(hero, signal) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const live = hero.dataset.scene === 'live'
  const hybrid = hero.dataset.scene === 'hybrid'
  const recent = document.querySelector('#recent')
  const foreground = recent.querySelector('.shallows canvas')
  const canvas = hero.querySelector('canvas')
  const connection = navigator.connection
  let paused = false, unavailable = false
  let sourcePhoto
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
        target.classList.add('ready')
        renderer.resume()
        return
      }
      const task = (pending = {})
      try {
        const images = !live && !water ? courtyardImages(hybrid) : undefined
        if (hybrid && !water && !sourcePhoto) {
          const picture = hero.querySelector('.scene-source').content.firstElementChild.cloneNode(true)
          sourcePhoto = picture.querySelector('img')
          hero.append(picture)
        }
        const module = live && !water ? await import('/live.js') : await import(sceneUrl('/light.js'))
        if (signal.aborted || task !== pending) return
        const scene = await module.mount(target, water, !water && hybrid, images, water ? undefined : sourcePhoto)
        if (signal.aborted || task !== pending) {
          scene.dispose(signal.aborted)
          return
        }
        renderer = scene
        if (!paused && attached && (!water || near)) {
          target.classList.add('ready')
          renderer.resume()
        }
      } catch (error) {
        if (signal.aborted || task !== pending) return
        failed = true
        console.warn('Courtyard still active', error)
        if (!water) {
          unavailable = true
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

  function syncPreferences() {
    paused = unavailable || reduced.matches || Boolean(connection?.saveData)
    scene.update()
    pool.update()
  }
  reduced.addEventListener('change', syncPreferences, { signal })
  connection?.addEventListener?.('change', syncPreferences, { signal })
  syncPreferences()
  return (active) => {
    attached = active
    scene.update()
    pool.update()
  }
}
