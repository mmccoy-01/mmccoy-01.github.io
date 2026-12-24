// Keep one audio context alive while following links in the same tab.
// Visitors who have not enabled sound use ordinary document navigation.
export function readingNavigation(sound, mount) {
  let current = location.pathname
  let navigation
  let subscription
  let home
  let enhanced = false
  const metadata = 'meta[name="description"], meta[name="robots"], link[rel="canonical"], meta[property^="og:"], meta[name^="twitter:"]'
  const snapshot = (doc) => ({
    body: doc.body,
    title: doc.title,
    tags: [...doc.head.querySelectorAll(metadata)],
  })
  function start() {
    subscription = new AbortController()
    const setActive = mount(subscription.signal)
    if (document.body.classList.contains('home')) {
      home?.subscription.abort()
      home = { ...snapshot(document), subscription, setActive, path: location.pathname }
    }
  }
  start()

  async function open(url, back) {
    navigation?.abort()
    const task = (navigation = new AbortController())
    const restore = home && home.path === url.pathname
    const scroll = back ? history.state?.readingY : 0
    try {
      let next = home
      if (!restore) {
        const response = await fetch(url, { signal: task.signal })
        if (
          !response.ok ||
          response.redirected ||
          !response.headers.get('content-type')?.includes('text/html')
        )
          throw Error()
        const page = new DOMParser().parseFromString(await response.text(), 'text/html')
        if (!page.querySelector('body[data-section] > main#main') || task.signal.aborted)
          throw Error()
        next = snapshot(page)
      }
      if (!enhanced) {
        enhanced = true
        history.scrollRestoration = 'manual'
      }
      if (!back) history.replaceState({ ...history.state, readingY: scrollY }, '')
      document.querySelector('dialog[open]')?.close()
      if (subscription === home?.subscription) home.setActive?.(false)
      else subscription.abort()
      if (!back) history.pushState({ readingY: 0 }, '', url)
      current = location.pathname
      document.title = next.title
      for (const tag of document.head.querySelectorAll(metadata)) tag.remove()
      document.head.append(...next.tags)
      document.body.replaceWith(next.body)
      if (restore) {
        subscription = home.subscription
        home.setActive?.(true)
      } else start()
      sound.enter()
      const target = url.hash && document.getElementById(decodeURIComponent(url.hash.slice(1)))
      const main = document.querySelector('main')
      main.tabIndex = -1
      main.focus({ preventScroll: true })
      if (target && !scroll) target.scrollIntoView({ behavior: 'instant' })
      else window.scrollTo({ top: scroll || 0, behavior: 'instant' })
    } catch {
      if (task.signal.aborted) return
      if (back || url.href === location.href) location.reload()
      else location.assign(url)
    }
  }
  document.addEventListener('click', (event) => {
    if (
      !sound.active ||
      event.defaultPrevented ||
      event.button !== 0 ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey
    )
      return
    const link = event.target.closest('a[href]')
    if (!link || link.target || link.hasAttribute('download')) return
    const url = new URL(link.href)
    if (
      url.origin !== location.origin ||
      url.pathname === '/wedding/' ||
      !(
        url.pathname.endsWith('/') ||
        (url.pathname.startsWith('/book/') && url.pathname.endsWith('.html'))
      )
    )
      return
    if (url.pathname === location.pathname && url.search === location.search) {
      // A link to this same page would reload it and cut the sound off.
      if (url.hash) return
      event.preventDefault()
      window.scrollTo({ top: 0 })
      return
    }
    event.preventDefault()
    open(url, false)
  })
  window.addEventListener('popstate', () => {
    navigation?.abort()
    if (!enhanced || location.pathname === current) return
    open(new URL(location.href), true)
  })
}
