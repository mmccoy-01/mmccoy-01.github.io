// Keep one audio context alive while following links in the same tab.
// Visitors who have not enabled sound use ordinary document navigation.
export function readingNavigation(sound, mount) {
  let current = location.pathname
  let navigation
  let subscription
  let home
  let enhanced = false
  const describe = () => document.querySelector('meta[name="description"]')
  function start() {
    subscription = new AbortController()
    if (document.body.classList.contains('home'))
      home = { body: document.body, subscription, path: location.pathname }
    mount(subscription.signal)
  }
  start()

  async function open(url, back) {
    navigation?.abort()
    const task = (navigation = new AbortController())
    const restore = home && home.path === url.pathname
    const scroll = back ? history.state?.readingY : 0
    try {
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
      if (!enhanced) {
        enhanced = true
        history.scrollRestoration = 'manual'
      }
      if (!back) history.replaceState({ ...history.state, readingY: scrollY }, '')
      document.querySelector('dialog[open]')?.close()
      if (subscription !== home?.subscription) subscription.abort()
      if (!back) history.pushState({ readingY: 0 }, '', url)
      current = location.pathname
      document.title = page.title
      describe().content = page.querySelector('meta[name="description"]').content
      document.body.replaceWith(restore ? home.body : page.body)
      if (restore) subscription = home.subscription
      else start()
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
      ) ||
      (url.pathname === location.pathname && url.search === location.search)
    )
      return
    event.preventDefault()
    open(url, false)
  })
  window.addEventListener('popstate', () => {
    navigation?.abort()
    if (!enhanced || location.pathname === current) return
    open(new URL(location.href), true)
  })
}
