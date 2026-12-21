export function bookTools(signal) {
  const chapter = document.querySelector('.chapter')
  const storageKey = 'katalepsara:bookmark'
  function save(key, value) {
    try {
      localStorage.setItem(key, value)
    } catch {
      /* Private browsing can disable storage. */
    }
  }
  function read(key) {
    try {
      return localStorage.getItem(key)
    } catch {
      return null
    }
  }

  if (chapter) {
    const chapterPath = location.pathname
    const controls = document.querySelector('.type-tools')
    const sizeKey = 'katalepsara:type'
    const buttons = controls.querySelectorAll('button')
    let size = Math.min(30, Math.max(18, Number(read(sizeKey)) || 22))
    function applySize() {
      chapter.querySelector('.prose').style.fontSize = size + 'px'
      buttons[0].disabled = size <= 18
      buttons[1].disabled = size >= 30
    }
    controls.hidden = false
    buttons.forEach(
      (button, i) =>
        (button.onclick = () => {
          size += i ? 2 : -2
          applySize()
          save(sizeKey, size)
        }),
    )
    applySize()
    const progress = document.querySelector('.progress')
    const passages = Array.from(chapter.querySelectorAll('[id^="passage-"]'))
    let timer
    function savePlace() {
      const here = passages.find((p) => p.getBoundingClientRect().bottom > 155)
      save(storageKey, chapterPath + (scrollY > 90 && here ? '#' + here.id : ''))
    }
    function track() {
      const length = chapter.offsetTop + chapter.offsetHeight - window.innerHeight
      progress.style.transform = 'scaleX(' + (length <= 0 ? 1 : Math.min(1, scrollY / length)) + ')'
      clearTimeout(timer)
      timer = setTimeout(savePlace, 250)
    }
    window.addEventListener('scroll', track, { passive: true, signal })
    window.addEventListener('resize', track, { signal })
    window.addEventListener('pagehide', savePlace, { signal })
    signal.addEventListener(
      'abort',
      () => {
        clearTimeout(timer)
        savePlace()
      },
      { once: true },
    )
    track()
  } else {
    const contents = document.querySelector('.chapters')
    const links = Array.from(contents.querySelectorAll('a'))
    const resume = document.querySelector('.jacket .primary')
    function restore() {
      const url = read(storageKey)
      const found = links.find((a) => a.pathname === url?.split('#')[0])
      if (found) {
        resume.href = url
        resume.querySelector('span').textContent = 'Resume reading'
        resume.title = found.textContent.trim()
      }
    }
    window.addEventListener('pageshow', restore, { signal })
    restore()

    const input = document.querySelector('#book-search')
    const output = document.querySelector('#book-results')
    input.hidden = false
    let index
    const normalize = (text) => text.toLowerCase().replaceAll('’', "'")
    async function search() {
      const query = normalize(input.value.trim())
      output.hidden = !query
      contents.hidden = !!query
      if (!query) return
      output.textContent = 'Searching…'
      index ??= fetch('/book/search.json', { signal })
        .then((response) => response.json())
        .then((items) => items.map((item) => ({ ...item, normalized: normalize(item.text) })))
      let passages
      try {
        passages = await index
      } catch {
        index = null
        contents.hidden = false
        output.textContent = 'Search unavailable. Choose a chapter below.'
        return
      }
      if (signal.aborted || normalize(input.value.trim()) !== query) return
      const matches = links.map(() => [])
      for (const passage of passages) {
        const at = passage.normalized.indexOf(query)
        if (at >= 0) matches[passage.index].push({ ...passage, at })
      }
      output.replaceChildren()
      links.forEach((link, i) => {
        const results = matches[i]
        if (!results.length && !normalize(link.textContent).includes(query)) return
        const group = document.createElement('section')
        group.append(link.cloneNode(true))
        if (results.length) {
          const hits = document.createElement('details')
          const label = document.createElement('summary')
          label.textContent = results.length + (results.length === 1 ? ' passage' : ' passages')
          hits.append(label)
          hits.open = results.length <= 4
          function fill() {
            if (!hits.open || hits.childElementCount > 1) return
            for (const { id, text, at } of results) {
              const result = document.createElement('a')
              result.href = link.pathname + '#' + id
              const mark = document.createElement('mark')
              mark.textContent = text.slice(at, at + query.length)
              result.append(
                (at > 60 ? '…' : '') + text.slice(Math.max(0, at - 60), at),
                mark,
                text.slice(at + query.length, at + query.length + 100) +
                  (text.length > at + query.length + 100 ? '…' : ''),
              )
              hits.append(result)
            }
          }
          if (hits.open) fill()
          else hits.addEventListener('toggle', fill)
          group.append(hits)
        }
        output.append(group)
      })
      if (!output.children.length) output.textContent = 'No passages found. Try another phrase.'
    }
    input.addEventListener('input', search)
  }
}
