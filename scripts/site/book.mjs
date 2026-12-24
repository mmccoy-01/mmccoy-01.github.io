import { cpSync, readdirSync, readFileSync } from 'node:fs'
import { arrow, escape, page, redirect } from './templates.mjs'

const read = (file) => readFileSync('content/book/' + file, 'utf8')
// Entries with a part name open a collection of chapters. Their file holds its short blurb.
const groups = []
const sections = []
for (const entry of JSON.parse(read('contents.json'))) {
  const url = '/book/' + entry.file
  if (entry.part) {
    const id = entry.part.toLowerCase().replace(' ', '-')
    groups.push({ ...entry, url, id, label: entry.part, blurb: read(entry.file), chapters: [] })
    continue
  }
  if (!groups.length) groups.push({ label: 'Opening pages', chapters: [] })
  if (entry.title === 'Conclusion') groups.push({ label: 'Closing pages', chapters: [] })
  const group = groups.at(-1)
  const section = { ...entry, url, group }
  group.chapters.push(section)
  sections.push(section)
}
function introduction() {
  const store = 'https://www.lulu.com/shop/michael-mccoy/kat%C3%A2leps%C4%81ra/'
  return page(
    'The book',
    'Book',
    `<section class="jacket" id="katâlepsāra">
    <div class="jacket-art">
      <img class="terrace" fetchpriority="high" src="/clothbound.webp" alt="A book rests on a sunlit stone terrace beside an olive branch.">
      <div class="book-face" hidden>
        <img src="/katalepsara-cover.jpg" alt="Katâlepsāra. A pink lotus above a draped Ionic column on the gold-bordered cover.">
      </div>
    </div>
    <div class="book-copy">
      <div class="label"><i></i>Ninth edition</div>
      <h1>Katâlepsāra</h1>
      <div class="byline">Michael F. McCoy III</div>
      <p>A modern philosophical treatise on purpose, resilience, and self-mastery.</p>
      <div class="actions" id="read-online">
        <a class="primary" href="${sections[0].url}"><span>Read for free</span> ${arrow}</a>
        <a href="#contents" class="secondary">Contents</a>
      </div>
      <div class="print-links">In print <a id="hardcover" href="${store}hardcover/product-e7q45vn.html">Hardcover ↗</a>
      <a id="paperback" href="${store}paperback/product-579gnqw.html">Paperback ↗</a></div>
    </div>
  </section>
  <section class="wrap" id="contents">
    <div class="section-heading"><h2>Contents</h2><input type="search" id="book-search" aria-label="Search the book" placeholder="Search the book" hidden></div>
    <div id="book-results" aria-live="polite" hidden></div>
    <div class="chapters">${groups
      .map(
        (group) => `
      ${
        group.part
          ? `<div class="part" id="${group.id}"><h3><span class="label">${group.part}</span> ${escape(group.title)}</h3>${group.blurb}</div>`
          : `<h3 class="label">${group.label}</h3>`
      }
      ${group.chapters.map((section) => `<a href="${section.url}">${escape(section.title)} ${arrow}</a>`).join('\n      ')}`,
      )
      .join('')}
    </div>
  </section>`,
    'A modern philosophical treatise on purpose, resilience, and self-mastery. Read the complete book online for free.',
  )
}

function chapter(section, index, body) {
  const headings = Array.from(
    body.matchAll(/<section id="([^"]+)">\s*<h[23][^>]*>(.*?)<\/h[23]>/gs),
    (match) => ({ id: match[1], title: match[2].replace(/<[^>]+>/g, '') }),
  )
  const contents =
    headings.length > 1
      ? '<details class="subcontents"><summary>In this chapter</summary>' +
        headings
          .map(({ id, title }) => '<a href="#' + id + '">' + escape(title) + '</a>')
          .join('') +
        '</details>'
      : ''
  const previous = sections[index - 1]
  const next = sections[index + 1]
  const { group } = section
  return page(
    section.title,
    'Book',
    `<div class="reading-bar">
    <a href="/book/">Katâlepsāra</a>
    <span class="place">${group.part ? '<b>' + group.part + '</b> – ' : ''}${escape(section.title)}</span>
    <a href="/book/#contents">Contents</a>
    <span hidden class="type-tools">
      <button aria-label="Decrease text size">A−</button>
      <button aria-label="Increase text size">A+</button>
    </span>
    <div class="progress"></div>
  </div>
  <article class="reader chapter">
    ${
      group.part
        ? `<details class="part"><summary class="label">${group.part} · ${escape(group.title)}</summary>${group.blurb}</details>`
        : `<div class="label">${group.label}</div>`
    }
    <h1>${escape(section.title)}</h1>
    ${contents}<div class="prose">${body}</div>
    <aside>
      <div class="label">${next ? 'Next' : 'Return to'}</div>
      <h2><a href="${next?.url ?? '/book/'}">${escape(next?.title ?? 'Katâlepsāra')} ${arrow}</a></h2>
      <a class="secondary" href="${previous?.url ?? '/book/'}">← ${escape(previous?.title ?? 'Book cover')}</a>
    </aside>
  </article>`,
    section.title + ' · ' + group.label + ' of Katâlepsāra. Read the ninth edition of Michael F. McCoy III’s philosophical treatise online.',
  )
}

// Match the reading column on both small screens and high-density displays.
// Always keep the original behind the full-size link.
function bookImages(root) {
  cpSync('content/book/images', root + '/book/images', { recursive: true })
  const previews = new Map()
  for (const file of readdirSync('content/book/previews')) {
    const match = file.match(/^(rId\d+)-(\d+)\.webp$/)
    if (!match) continue
    const [, key, width] = match
    if (!previews.has(key)) previews.set(key, [])
    previews.get(key).push({ url: '../previews/' + file, width: Number(width) })
  }
  cpSync('content/book/previews', root + '/book/previews', { recursive: true })
  return (image, url) => {
    const key = url.match(/\/(rId\d+)\./)?.[1]
    const choices = previews.get(key)?.sort((a, b) => a.width - b.width)
    if (choices) {
      const srcset = choices.map((item) => item.url + ' ' + item.width + 'w').join(', ')
      image = image.replace(
        'src="' + url + '"',
        'src="' + choices.at(-1).url + '" srcset="' + srcset +
          '" sizes="auto, (max-width: 810px) 88vw, 713px" decoding="async" data-original="' + url + '"',
      )
    }
    return '<a href="' + url + '" aria-label="Open full-size illustration">' + image + '</a>'
  }
}

export function buildBook(write, root) {
  const illustration = bookImages(root)
  const search = []
  sections.forEach((section, index) => {
    let number = 0
    const body = read(section.file)
      .replace(/<img src="([^"]+)"[^>]*>/g, illustration)
      .replace(/<(p|h[23]|li|dt|dd)>(.*?)<\/\1>/gs, (block, tag, content) => {
        const text = content
          .replace(/<[^>]*>/g, '')
          .replaceAll('&amp;', '&')
          .replace(/\s+/g, ' ')
          .trim()
        if (!text) return block
        const id = 'passage-' + ++number
        search.push({ index, id, text })
        return `<${tag} id="${id}">${content}</${tag}>`
      })
    write(section.url, chapter(section, index, body))
  })
  write('/book/', introduction())
  // Parts were once separate pages. Send those addresses to the part in the contents.
  for (const { part, url, id } of groups) if (part) write(url, redirect('/book/#' + id))
  write('/book/search.json', JSON.stringify(search))
}
