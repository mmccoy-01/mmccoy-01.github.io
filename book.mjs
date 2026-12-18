import { cpSync, readFileSync } from 'node:fs'
import { arrow, escape, page } from './templates.mjs'

const read = (file) => readFileSync('content/book/' + file, 'utf8')
const sections = JSON.parse(read('contents.json')).map((entry) => ({
  ...entry,
  url: '/book/' + entry.file,
}))
const partLabels = new Map([
  ['Copyright', 'Opening pages'],
  ['Navigating Self and Circumstance', 'Part I'],
  ['The Struggle Against Disruption', 'Part II'],
  ['Integration and Transcendence', 'Part III'],
  ['Conclusion', 'Closing pages'],
])
function introduction() {
  const store = 'https://www.lulu.com/shop/michael-mccoy/kat%C3%A2leps%C4%81ra/'
  return page(
    'The book',
    'Book',
    `<section class="jacket" id="katâlepsāra">
    <div class="jacket-art">
      <img class="terrace" src="/clothbound.webp" alt="A book rests on a sunlit stone terrace beside an olive branch.">
      <div class="book-face" hidden>
        <img src="/katalepsara-cover.jpg" alt="Katâlepsāra. A pink lotus above a draped Ionic column on the gold-bordered cover.">
        <svg class="olive-shade" viewBox="0 0 384 576" aria-hidden="true">
          <defs>
            <path id="olive-leaf" d="M0 0 Q31 -20 87 -6 Q42 12 0 0"/>
            <g id="olive-spray">
              <path d="M-55 0 Q87 6 209 -3" fill="none" stroke="currentColor" stroke-width="3"/>
              <use href="#olive-leaf" transform="translate(5 0) rotate(38)"/>
              <use href="#olive-leaf" transform="translate(18 0) rotate(-26)"/>
              <use href="#olive-leaf" transform="translate(50 0) rotate(28)"/>
              <use href="#olive-leaf" transform="translate(70 0) rotate(-32)"/>
              <use href="#olive-leaf" transform="translate(110 0) rotate(24)"/>
              <use href="#olive-leaf" transform="translate(126 0) rotate(-15)"/>
              <use href="#olive-leaf" transform="translate(168 0) rotate(6)"/>
            </g>
          </defs>
          <use href="#olive-spray" transform="translate(510 45) rotate(164)"/>
          <use href="#olive-spray" transform="translate(510 164) rotate(157) scale(1.1)"/>
          <use href="#olive-spray" transform="translate(566 395) rotate(169) scale(1.25)"/>
        </svg>
      </div>
      <svg class="cast-light" aria-hidden="true" viewBox="0 0 1100 550" preserveAspectRatio="none">
        <g fill="#110c04" color="#110c04">
          <g class="sun-shadow">
            <use href="#olive-spray" transform="translate(1140 360) rotate(154) scale(1.25)"/>
            <use href="#olive-spray" transform="translate(1030 310) rotate(165) scale(1.1)"/>
            <use href="#olive-spray" transform="translate(920 197) rotate(161) scale(.85)"/>
          </g>
          <g class="bough-shadow">
            <use href="#olive-spray" transform="translate(1144 54) rotate(160) scale(1.65)"/>
            <use href="#olive-spray" transform="translate(1120 527) rotate(183) scale(1.4)"/>
            <use href="#olive-spray" transform="translate(496 89) rotate(10) scale(.99)"/>
          </g>
        </g>
      </svg>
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
    <div class="chapters">${sections
      .map(
        (section) => `
      ${section.part ? `<h3 class="label">${section.part}</h3>` : ''}
      <a href="${section.url}">${escape(section.title)} ${arrow}</a>`,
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
  return page(
    section.title,
    'Book',
    `<div class="reading-bar">
    <a href="/book/">Katâlepsāra</a>
    <a href="/book/#contents">Contents</a>
    <span hidden class="type-tools">
      <button aria-label="Decrease text size">A−</button>
      <button aria-label="Increase text size">A+</button>
    </span>
    <div class="progress"></div>
  </div>
  <article class="reader chapter">
    <div class="label">${section.group}</div>
    <h1>${escape(section.title)}</h1>
    ${contents}<div class="prose">${body}</div>
    <aside>
      <div class="label">${next ? 'Next' : 'Return to'}</div>
      <h2><a href="${next?.url ?? '/book/'}">${escape(next?.title ?? 'Katâlepsāra')} ${arrow}</a></h2>
      <a class="secondary" href="${previous?.url ?? '/book/'}">← ${escape(previous?.title ?? 'Book cover')}</a>
    </aside>
  </article>`,
  )
}

export function buildBook(write) {
  cpSync('content/book/images', 'dist/book/images', { recursive: true })
  const search = []
  let group
  sections.forEach((section, index) => {
    section.part = partLabels.get(section.title)
    group = section.part || group
    section.group = group
    let number = 0
    const body = read(section.file)
      .replace(
        /<img src="([^"]+)"[^>]*>/g,
        (image, url) =>
          '<a href="' + url + '" aria-label="Open full-size illustration">' + image + '</a>',
      )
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
  write('/book/search.json', JSON.stringify(search))
}
