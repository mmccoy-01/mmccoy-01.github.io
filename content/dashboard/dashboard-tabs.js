// A reader can visit this route repeatedly without a document reload while sound is on.
export function mountDashboard(signal) {
  const list = document.querySelector('.research-dashboard-tabs')
  const tabs = [...list.querySelectorAll('[role="tab"]')]
  const panelFor = (tab) => document.getElementById(tab.getAttribute('aria-controls'))
  const fromHash = () => location.hash === '#chemosciences' ? 1 : 0
  const started = new Set()

  async function load(panel) {
    if (started.has(panel)) return
    started.add(panel)
    try {
      if (panel.dataset.panelUrl) {
        const [response, module] = await Promise.all([
          fetch(panel.dataset.panelUrl, { signal }),
          import('./chemosciences.js'),
        ])
        if (!response.ok) throw new Error('Dashboard panel unavailable')
        const markup = await response.text()
        if (signal.aborted) return
        panel.innerHTML = markup
        await module.mountChemosciences(signal)
      } else {
        const { mountPhd } = await import('./phd.js')
        if (!signal.aborted) mountPhd(signal)
      }
    } catch {
      if (signal.aborted) return
      started.delete(panel)
      const status = panel.querySelector('[role="status"]')
      const retry = document.createElement('button')
      retry.type = 'button'
      retry.textContent = 'Try again'
      retry.onclick = () => {
        status.textContent = 'Loading…'
        load(panel)
      }
      status.replaceChildren('The dashboard could not open. ', retry)
    }
  }
  function select(index, updateUrl = true) {
    tabs.forEach((tab, i) => {
      panelFor(tab).hidden = i !== index
      tab.setAttribute('aria-selected', String(i === index))
      tab.tabIndex = i === index ? 0 : -1
    })
    if (updateUrl) {
      const url = new URL(location.href)
      url.hash = index ? 'chemosciences' : ''
      history.replaceState(history.state, '', url)
    }
    load(panelFor(tabs[index]))
  }
  tabs.forEach((tab, i) => tab.addEventListener('click', () => select(i)))
  list.addEventListener('keydown', (event) => {
    const i = tabs.indexOf(event.target)
    if (i < 0) return
    const target = { ArrowLeft: 1 - i, ArrowRight: 1 - i, Home: 0, End: 1 }[event.key]
    if (target === undefined) return
    event.preventDefault()
    select(target)
    tabs[target].focus()
  })
  window.addEventListener('hashchange', () => select(fromHash(), false), { signal })
  select(fromHash(), false)
}
