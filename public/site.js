import { soundtrack } from './soundtrack.js'
import { readingNavigation } from './navigation.js'
import { bindCover } from './jacket.js'
import { bookTools } from './book.js'
import { sortTables } from './assets/readings.js'

readingNavigation(soundtrack(), mountPage)
function mountPage(signal) {
  const header = document.querySelector('header')
  try {
    const homes = ['/live/', '/hybrid/']
    if (homes.includes(location.pathname)) sessionStorage.setItem('home', location.pathname)
    if (location.pathname === '/') sessionStorage.removeItem('home')
    const preview = sessionStorage.getItem('home')
    if (homes.includes(preview)) {
      document.querySelectorAll('a[href="/"]').forEach((link) => (link.href = preview))
    }
  } catch {
    /* Direct home links still work when storage is disabled. */
  }
  const dialog = document.querySelector('dialog')
  if (dialog) {
    const here = Array.from(dialog.querySelectorAll('a')).find(
      (link) => link.textContent === document.body.dataset.section,
    )
    here?.setAttribute('aria-current', 'location')
    document.querySelectorAll('header a[href="/map/"]').forEach((link) => {
      link.setAttribute('aria-haspopup', 'dialog')
      link.addEventListener('click', (event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
        event.preventDefault()
        dialog.showModal()
      })
    })
    dialog.querySelector('.close').onclick = () => dialog.close()
    dialog.addEventListener('click', (event) => {
      const bounds = dialog.getBoundingClientRect()
      if (
        event.clientX < bounds.left ||
        event.clientX > bounds.right ||
        event.clientY < bounds.top ||
        event.clientY > bounds.bottom
      )
        dialog.close()
    })
  }

  const form = document.querySelector('.search')
  if (form) {
    const rows = Array.from(document.querySelectorAll('.entries li'))
    const results = document.querySelector('#results')
    const query = form.elements.q
    const year = form.elements.year
    const normalize = (text) =>
      text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replaceAll('’', "'")
    const search = new Map(
      rows.map((row) => [row.querySelector('a').pathname, normalize(row.textContent)]),
    )
    const params = new URLSearchParams(location.search)
    query.value = params.get('q') || ''
    year.value = params.get('year') || ''
    form.hidden = false
    function filter() {
      if (signal.aborted) return
      const words = normalize(query.value.trim()).split(/\s+/)
      let count = 0
      for (const row of rows) {
        const body = search.get(row.querySelector('a').pathname)
        row.hidden =
          Boolean(year.value && year.value !== row.dataset.year) ||
          words.some((word) => !body.includes(word))
        if (!row.hidden) count++
      }
      results.textContent = count
        ? count + (count === 1 ? ' post' : ' posts')
        : 'No posts found. Try another term or reset the filters.'
      const values = new URLSearchParams(new FormData(form))
      for (const key of ['q', 'year']) if (!values.get(key)) values.delete(key)
      history.replaceState(history.state, '', location.pathname + (values.size ? '?' + values : ''))
    }
    form.addEventListener('input', filter)
    form.onsubmit = (event) => event.preventDefault()
    form.onreset = () => requestAnimationFrame(filter)
    filter()
    fetch('/search.json')
      .then((response) => response.json())
      .then((index) => {
        for (const entry of index) search.set(entry.url, normalize(entry.body))
        filter()
      })
      .catch(() => {
        query.placeholder = 'Search titles'
      })
  }

  const hero = document.querySelector('.hero')
  if (hero) {
    function alignHeader() {
      header.classList.toggle('solid', window.scrollY > 32)
    }
    window.addEventListener('scroll', alignHeader, { passive: true, signal })
    alignHeader()
    const motion = hero.querySelector('.motion')
    const canvas = hero.querySelector('canvas')
    const reduce = matchMedia('(prefers-reduced-motion: reduce)')
    const live = hero.dataset.scene === 'live'
    let scene, shallows, loadingWater
    const foreground = document.querySelector('.shallows canvas')
    const approach = new IntersectionObserver(async ([entry]) => {
      if (!entry.isIntersecting || paused || loadingWater) return
      loadingWater = true
      approach.disconnect()
      try {
        const { mount } = await import('/light.js')
        shallows = await mount(foreground, true)
        if (!paused) shallows.resume()
      } catch {
        // Leave the full-resolution water photograph in place without WebGL.
      } finally {
        loadingWater = false
      }
    })
    let paused = reduce.matches || Boolean(navigator.connection?.saveData)
    async function setPaused(value) {
      paused = value
      motion.disabled = true
      try {
        if (paused) {
          scene?.pause()
          shallows?.pause()
          approach.disconnect()
        } else {
          if (!scene) {
            const module = await import(live ? '/live.js' : '/light.js')
            scene = await module.mount(canvas, false, hero.dataset.scene === 'hybrid')
            canvas.classList.add('ready')
          }
          if (paused) scene.pause()
          else {
            scene.resume()
            if (shallows) shallows.resume()
            else if (foreground) approach.observe(foreground)
          }
        }
        motion.classList.toggle('paused', paused)
        motion.setAttribute('aria-label', paused ? 'Play motion' : 'Pause motion')
        motion.title = motion.getAttribute('aria-label')
        motion.hidden = false
      } catch (error) {
        console.warn('Courtyard still active', error)
        motion.hidden = true
        canvas.classList.remove('ready')
        if (live) {
          const message = document.createElement('span')
          message.textContent = '3D unavailable · Still view'
          message.className = 'fallback'
          hero.querySelector('.controls').append(message)
        }
      } finally {
        motion.disabled = false
      }
    }
    motion.onclick = () => setPaused(!paused)
    reduce.addEventListener('change', (event) => setPaused(event.matches))
    canvas.addEventListener('webglcontextlost', () => {
      canvas.classList.remove('ready')
      setPaused(true)
    })
    canvas.addEventListener('webglcontextrestored', () => canvas.classList.add('ready'))
    setPaused(paused)
  }

  for (const image of document.querySelectorAll('img[data-original]')) {
    function fallback() {
      if (image.src !== image.dataset.original) image.src = image.dataset.original
      else image.hidden = true
    }
    image.addEventListener('error', fallback)
    if (image.complete && !image.naturalWidth) fallback()
  }

  const pageTheme = document.documentElement
  const controls = document.querySelectorAll('.theme')
  const comments = document.querySelector('.giscus')
  function giscusTheme() {
    return pageTheme.dataset.theme === 'light' ? 'light' : 'dark_dimmed'
  }
  function updateControls() {
    for (const button of controls) {
      button.hidden = false
      button.textContent = pageTheme.dataset.theme === 'light' ? 'Dark mode' : 'Light mode'
    }
    comments
      ?.querySelector('iframe')
      ?.contentWindow.postMessage(
        { giscus: { setConfig: { theme: giscusTheme() } } },
        'https://giscus.app',
      )
  }
  for (const button of controls) {
    button.onclick = () => {
      pageTheme.dataset.theme = pageTheme.dataset.theme === 'light' ? 'dark' : 'light'
      try {
        localStorage.setItem('reading-theme', pageTheme.dataset.theme)
      } catch {}
      updateControls()
    }
  }
  window.addEventListener(
    'pageshow',
    () => {
      try {
        pageTheme.dataset.theme =
          localStorage.getItem('reading-theme') === 'light' ? 'light' : 'dark'
      } catch {}
      updateControls()
    },
    { signal },
  )
  updateControls()
  if (comments) {
    const showComments = () => {
      if (signal.aborted) return
      const client = document.createElement('script')
      client.src = 'https://giscus.app/client.js'
      client.crossOrigin = 'anonymous'
      client.async = true
      Object.assign(client.dataset, {
        repo: 'mmccoy-01/mmccoy-01.github.io',
        repoId: 'R_kgDOKlJ4Yw',
        category: 'Comments',
        categoryId: 'DIC_kwDOKlJ4Y84Caq_x',
        mapping: 'pathname',
        strict: '0',
        reactionsEnabled: '1',
        inputPosition: 'top',
        emitMetadata: '0',
        lang: 'en',
        theme: giscusTheme(),
      })
      client.onerror = () => {
        comments.textContent = 'Comments could not load. You can open the discussion on GitHub.'
      }
      comments.append(client)
    }
    // Giscus returns from GitHub sign-in with a session in the page URL.
    if (new URLSearchParams(location.search).has('giscus')) showComments()
    else {
      const watcher = new IntersectionObserver(
        ([entry]) => {
          if (!entry.isIntersecting) return
          watcher.disconnect()
          showComments()
        },
        { rootMargin: '650px' },
      )
      signal.addEventListener('abort', () => watcher.disconnect(), { once: true })
      watcher.observe(comments)
    }
  }

  const art = document.querySelector('.jacket-art')
  if (art) bindCover(art, signal)
  if (document.body.dataset.section === 'Book') bookTools(signal)
  if (comments) sortTables()
}
