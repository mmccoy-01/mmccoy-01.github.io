const header = document.querySelector('header')
try {
  if (location.pathname === '/live/') sessionStorage.setItem('home', '/live/')
  if (location.pathname === '/') sessionStorage.removeItem('home')
  if (sessionStorage.getItem('home') === '/live/') {
    document.querySelectorAll('a[href="/"]').forEach((link) => (link.href = '/live/'))
  }
} catch {
  /* Direct home links still work when storage is disabled. */
}
const dialog = document.querySelector('dialog')
if (dialog) {
  const here = Array.from(dialog.querySelectorAll('.plan a')).find(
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
    history.replaceState(null, '', location.pathname + (values.size ? '?' + values : ''))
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
  window.addEventListener('scroll', alignHeader, { passive: true })
  alignHeader()
  const motion = hero.querySelector('.motion')
  const canvas = hero.querySelector('canvas')
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  const live = hero.dataset.scene === 'live'
  const audio = hero.querySelector('.audio')
  if (!window.AudioContext) audio.hidden = true
  let sound
  audio.onclick = async () => {
    audio.disabled = true
    try {
      sound ??= (await import('/ambience.js')).createAmbience()
      const enabled = audio.getAttribute('aria-pressed') !== 'true'
      await sound.toggle(enabled)
      audio.setAttribute('aria-pressed', String(enabled))
      audio.querySelector('span').textContent = enabled ? 'Sound on' : 'Sound off'
    } catch {
      audio.querySelector('span').textContent = 'Sound unavailable'
    } finally {
      audio.disabled = false
    }
  }
  let scene
  let paused = reduce.matches || Boolean(navigator.connection?.saveData)
  async function setPaused(value) {
    paused = value
    motion.disabled = true
    try {
      if (paused) {
        scene?.pause()
      } else {
        if (!scene) {
          const module = await import(live ? '/live.js' : '/light.js')
          scene = await module.mount(canvas)
          canvas.classList.add('ready')
        }
        if (paused) scene.pause()
        else scene.resume()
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
