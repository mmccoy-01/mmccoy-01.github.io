export function connectCompass(dialog) {
  const rose = document.querySelector('.rose')
  if (!rose) return
  const points = [...rose.querySelectorAll('[data-direction]')]
  const active = document.body.dataset.section
  const here = points.find((point) => point.getAttribute('aria-label') === active)
  here?.setAttribute('aria-current', 'location')
  const indicate = (point) => {
    const target = Number(point?.dataset.direction || 0) * 45
    const angle = Number.parseFloat(rose.style.getPropertyValue('--bearing')) || 0
    rose.style.setProperty(
      '--bearing',
      angle + ((((target - angle) % 360) + 540) % 360) - 180 + 'deg',
    )
  }
  indicate(here)
  for (const [i, point] of points.entries()) {
    point.addEventListener('focus', () => indicate(point))
    point.addEventListener('pointerenter', () => indicate(point))
    point.addEventListener('keydown', (event) => {
      const step = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[event.key]
      if (!step) return
      event.preventDefault()
      points[(i + step + points.length) % points.length].focus()
    })
  }
  rose.addEventListener('pointerleave', () =>
    indicate(rose.contains(document.activeElement) ? document.activeElement : here),
  )
  if (!dialog) return
  const opener = document.querySelector('.menu')
  const close = dialog.querySelector('.close')
  opener.setAttribute('aria-haspopup', 'dialog')
  opener.addEventListener('click', (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    const bounds = opener.querySelector('svg').getBoundingClientRect()
    // A tap in WebKit may leave the old focus outside the opener.
    opener.focus({ preventScroll: true })
    dialog.showModal()
    const panel = dialog.getBoundingClientRect()
    dialog.style.transformOrigin =
      bounds.left +
      bounds.width / 2 -
      panel.left +
      'px ' +
      (bounds.top + bounds.height / 2 - panel.top) +
      'px'
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      dialog.animate(
        [
          { transform: 'scale(.54)', opacity: 0.01 },
          { transform: 'scale(1)', opacity: 1 },
        ],
        { duration: 320, easing: 'cubic-bezier(.19,.8,.25,1)' },
      )
    }
  })
  close.onclick = () => dialog.close()
  dialog.addEventListener('click', (event) => {
    const rect = dialog.getBoundingClientRect()
    if (
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    )
      dialog.close()
    else if (event.target.closest('a')?.pathname === location.pathname) dialog.close()
  })
}

export function readingTools() {
  const share = document.querySelector('.share')
  if (share && navigator.clipboard?.writeText) {
    share.hidden = false
    share.setAttribute('aria-live', 'polite')
    share.onclick = async () => {
      try {
        await navigator.clipboard.writeText(location.origin + location.pathname)
        share.textContent = 'Link copied'
        setTimeout(() => (share.textContent = 'Copy link'), 2000)
      } catch {
        const url = document.createElement('input')
        url.value = location.origin + location.pathname
        url.readOnly = true
        url.setAttribute('aria-label', 'Link to this essay')
        share.replaceWith(url)
        url.select()
      }
    }
  }
  for (const item of document.querySelectorAll('[data-player]')) {
    item.onclick = (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return
      event.preventDefault()
      document.querySelector('.audio[aria-pressed=true]')?.click()
      const selected = item.getAttribute('aria-expanded') === 'true'
      document.querySelector('.now-player')?.remove()
      document
        .querySelector('[data-player][aria-expanded=true]')
        ?.setAttribute('aria-expanded', 'false')
      if (selected) return
      const frame = document.createElement('iframe')
      frame.className = 'now-player'
      frame.allow = 'autoplay; encrypted-media'
      frame.title = 'Apple Music · ' + item.textContent
      frame.height = item.closest('.playlists') ? 420 : 176
      frame.src = item.dataset.player
      item.setAttribute('aria-expanded', 'true')
      ;(item.closest('.playlists') || item.nextElementSibling).after(frame)
    }
  }
}
