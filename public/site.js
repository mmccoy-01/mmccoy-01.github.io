import { connectCompass, readingTools } from './reading.js'
import { soundtrack } from './soundtrack.js'
import { readingNavigation } from './navigation.js'
import { courtyard } from './courtyard.js'

readingNavigation(soundtrack(), mountPage)
function mountPage(signal) {
  let setActive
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
  connectCompass(document.querySelector('dialog'))
  readingTools()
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
    const views = document.querySelector('.views')
    const library = document.querySelector('.library')
    const volumes = Array.from(library.querySelectorAll('.volume'))
    let timeline = params.get('view') === 'timeline'
    views.hidden = form.hidden = false
    for (const control of views.querySelectorAll('button')) {
      control.onclick = () => {
        timeline = control.dataset.view === 'timeline'
        filter()
      }
    }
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
      library.classList.toggle('chronology', timeline)
      for (const volume of volumes) volume.hidden = !volume.querySelector('li:not([hidden])')
      for (const control of views.querySelectorAll('button'))
        control.setAttribute(
          'aria-pressed',
          String((control.dataset.view === 'timeline') === timeline),
        )
      results.textContent = count
        ? count + (count === 1 ? ' post' : ' posts')
        : 'No posts found. Try another term or reset the filters.'
      const values = new URLSearchParams(new FormData(form))
      for (const key of ['q', 'year']) if (!values.get(key)) values.delete(key)
      if (timeline) values.set('view', 'timeline')
      history.replaceState(history.state, '', location.pathname + (values.size ? '?' + values : ''))
    }
    form.addEventListener('input', filter)
    form.onsubmit = (event) => event.preventDefault()
    form.onreset = () => requestAnimationFrame(filter)
    filter()
    let loading
    function loadIndex() {
      if (loading) return
      loading = fetch('/search.json', { signal })
        .then((response) => response.json())
        .then((index) => {
          for (const entry of index) search.set(entry.url, normalize(entry.body))
          filter()
        })
        .catch(() => {
          loading = null
          query.placeholder = 'Search titles'
        })
    }
    query.addEventListener('focus', loadIndex)
    query.addEventListener('input', loadIndex)
    if (query.value.trim()) loadIndex()
  }

  const hero = document.querySelector('.hero')
  if (hero) {
    function alignHeader() {
      if (!header.isConnected) return
      header.classList.toggle('solid', window.scrollY > 32)
    }
    window.addEventListener('scroll', alignHeader, { passive: true, signal })
    alignHeader()
    const onAttach = courtyard(hero, signal)
    setActive = (value) => {
      onAttach(value)
      if (value) alignHeader()
    }
  }

  for (const image of document.querySelectorAll('img[data-original]')) {
    function fallback() {
      const original = new URL(image.dataset.original, document.baseURI).href
      if (image.src !== original || image.hasAttribute('srcset')) {
        image.removeAttribute('srcset')
        image.src = original
      } else image.hidden = true
    }
    image.addEventListener('error', fallback)
    if (image.complete && !image.naturalWidth) fallback()
  }

  // The book title and author remain in the adjacent cells if a remote cover disappears.
  for (const image of document.querySelectorAll('.prose td img[alt^="Cover of "]')) {
    const placeholder = () => {
      image.alt = ''
      image.src = '/lotus.svg'
    }
    if (image.complete && !image.naturalWidth) placeholder()
    else image.addEventListener('error', placeholder, { once: true })
  }

  const comments = document.querySelector('.giscus')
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
        theme: 'dark_dimmed',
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

  if (document.querySelector('.research-dashboard-tabs')) {
    import('../content/dashboard/dashboard-tabs.js').then(({ mountDashboard }) => {
      if (!signal.aborted) mountDashboard(signal)
    }).catch(() => {
      if (!signal.aborted) document.querySelector('#status').textContent = 'Dashboard unavailable. Reload to try again.'
    })
  }
  const art = document.querySelector('.jacket-art')
  if (art) import('./jacket.js').then(({ bindCover }) => {
    if (!signal.aborted) bindCover(art, signal)
  })
  if (document.body.dataset.section === 'Book') {
    import('./book.js').then(({ bookTools }) => {
      if (!signal.aborted) bookTools(signal)
    })
  }
  if (comments && document.querySelector('details .table-scroll')) {
    import('../content/assets/readings.js').then(({ sortTables }) => {
      if (!signal.aborted) sortTables()
    })
  }
  return setActive
}
