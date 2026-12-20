import { readFileSync } from 'node:fs'
import { authors, posts, now, aboutHtml } from './content.mjs'

const site = 'Katâlepsāra'
const support = 'https://ko-fi.com/katalepsara'
const feature = posts.find((post) => post.url === '/the-world-we-forget-to-feel/')
export const escape = (value) =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
const date = (value) =>
  new Date(value).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  })
const svg = (content, viewBox = '0 0 24 24') =>
  `<svg aria-hidden="true" viewBox="${viewBox}" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round">${content}</svg>`
export const arrow = svg('<path d="M3 12h18m-7-7 7 7-7 7"/>')
const compass = svg(
  '<circle cx="12" cy="12" r="10"/><path d="m17 7-3 7-7 3 3-7z"/><path fill="currentColor" d="M17 7l-7 3 4 4z"/>',
)
const lotus = svg(
  `<path d="M26 39C15 28 17 16 26 5c9 11 11 23 0 34Z"/>
  <path d="M18 18Q14 14 7 12c0 15 5 24 19 27m8-21q4-4 11-6c0 15-5 24-19 27"/>
  <path d="M9 24 1 22q6 19 25 17m17-15 8-2Q45 41 26 39M12 42q7 3 14-3 7 6 14 3"/>`,
  '0 0 52 48',
)
const wordmark = readFileSync('wordmark.svg', 'utf8')
const brand = `<a class="brand" href="/" aria-label="${site} home">${lotus}${wordmark}</a>`
const winds = [
  ['/', 'Home', 'Septentrio', 50, 7],
  ['/archive/', 'Writing', 'Aquilo', 81, 20],
  ['/book/', 'Book', 'Solanus', 86, 50],
  ['/now/', 'Now', 'Eurus', 81, 80],
  ['/wedding/', 'Wedding', 'Auster', 50, 93],
  ['/about/', 'About', 'Africus', 19, 80],
  ['/PhD_Dashboard/', 'PhD dashboard', 'Favonius', 14, 50],
  ['/contact/', 'Contact', 'Caurus', 19, 20],
]
const links = [winds[2], winds[3], winds[5]]
const extras = [
  ['/authors/', 'Authors'],
  ['https://katalepsara.com/cv/cv-mfm.pdf', 'CV (PDF)'],
  ['/feed.xml', 'RSS feed'],
  [support, 'Ko-fi'],
]

function directory() {
  const ticks = Array.from(
    { length: 96 },
    (_, i) =>
      `<path transform="rotate(${i * 3.75})" d="M0 -139v${i % 12 === 0 ? 14 : i % 3 === 0 ? 8 : 3}"/>`,
  ).join('')
  return `<div class="rose">
    <svg class="engraving" viewBox="-225 -225 450 450" fill="none" stroke="currentColor" aria-hidden="true">
      <circle r="151" opacity=".32"/><circle r="142"/><circle r="119" opacity=".52"/>
      <circle r="105" stroke-dasharray="1 5" opacity=".64"/>
      <circle r="69" opacity=".56"/><g opacity=".75">${ticks}</g>
      ${winds
        .map(
          (_, i) => `<g transform="rotate(${45 * i})">
       <path d="M0 -146v-21m-3 4 3-6 3 6" opacity=".82"/>
       <path d="M0 -${i % 2 ? 99 : 132} 19 -20 0 0Z" fill="#b38a4d" fill-opacity=".62"/>
       <path d="M0 -${i % 2 ? 99 : 132} -19 -20 0 0Z" fill="#172c24"/>
      </g>`,
        )
        .join('')}
      <circle r="36" fill="#11241e"/><circle r="31" opacity=".55"/>
    </svg>
    <div class="north-star">${lotus}</div>
    ${winds.map(([url, label, name, x, y], i) => `<a href="${url}" style="left:${x}%;top:${y}%" data-direction="${i}" aria-label="${label}"><span>${label}</span><small>${name}</small></a>`).join('')}
  </div>
  <div class="extras">${extras.map(([href, label]) => `<a href="${href}">${label}</a>`).join('')}</div>`
}
export function page(title, active, body, description = 'Essays and notes by Michael McCoy.') {
  const summaries = {
    Writing: 'Browse Michael McCoy’s essays by year, search the archive or explore the writing timeline.',
    Authors: 'Meet the contributors to Katâlepsāra and browse the essays by each author.',
    About: 'About Michael McCoy, the researcher and philosopher behind Katâlepsāra.',
    Contact: 'Send Michael McCoy a message about Katâlepsāra, the book or an essay.',
    Compass: 'Find the writing archive, the book, current projects and other destinations on Katâlepsāra.',
  }
  if (description === 'Essays and notes by Michael McCoy.') {
    description = active === 'Authors' && title !== 'Authors'
      ? 'Read essays by ' + title + ' and explore their profile on Katâlepsāra.'
      : summaries[active] || description
  }
  if (description.length > 165) description = description.slice(0, 163).replace(/\s+\S*$/, '') + '…'
  const home = active === 'Home'
  return `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${home ? site : escape(title) + ' · ' + site}</title>
<meta name="description" content="${escape(description)}">
<meta name="theme-color" content="#101e19">
<link rel="icon" type="image/png" sizes="32x32" href="/lotus-32.png">
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">
<meta name="apple-mobile-web-app-title" content="${site}">
<meta name="application-name" content="${site}">
<link rel="alternate" type="application/rss+xml" href="/feed.xml" title="${site}">
<meta name="color-scheme" content="dark">
<link rel="stylesheet" href="/style.css"><script src="/site.js" type="module"></script>
</head>
<body class="${home ? 'home' : ''}" data-section="${active}">
<a class="skip" href="#main">Skip to content</a>
<header><div class="bar">${brand}
  <nav aria-label="Main">${links.map(([href, label]) => `<a href="${href}" ${label === active ? 'aria-current="page"' : ''}>${label}</a>`).join('')}</nav>
  <a class="menu" href="/map/">${compass}Compass</a>
  <button type="button" class="audio" aria-label="Sound" aria-pressed="false" title="Play sound" hidden>
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">
      <path d="M3 9h4l5-4v14l-5-4H3z"/>
      <path class="off" d="m16 10 5 5m0-5-5 5"/>
      <path class="on" d="M16 8.5q3 3.5 0 7m3-10q5.6 6.5 0 13"/>
    </svg>
  </button>
</div></header>
<main id="main">${body}</main>
<footer><div class="foot">${brand}<div><a href="/contact/">Contact</a><a href="/feed.xml">RSS</a><a href="${support}">Support</a></div>
<small>© Michael McCoy</small></div></footer>
${
  active === 'Compass'
    ? ''
    : `<dialog aria-labelledby="map-title">
<button class="close" aria-label="Close compass">${svg('<path d="m6 6 12 12M6 18 18 6"/>')}</button>
<h2 id="map-title">Compass</h2>${directory()}
${home ? '<button class="motion" type="button" hidden>Pause motion</button>' : ''}</dialog>`
}
</body></html>`
}

export const icon = lotus
  .replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')
  .replace('currentColor', '#c29859')
function cover(post, small = false) {
  if (!post.image) return ''
  const url = escape(post.image)
  const transform = small ? 'c_fill,w_208,h_144,q_auto,f_auto' : 'c_limit,w_1440,q_auto,f_auto'
  const optimized = url.includes('res.cloudinary.com/')
    ? url.replace('/upload/', '/upload/' + transform + '/')
    : url
  const image =
    '<img alt="" src="' +
    optimized +
    '" data-original="' +
    url +
    '" ' +
    (small ? 'loading="lazy" width="104" height="72"' : 'class="front" fetchpriority="high"' + (optimized !== url
      ? ' srcset="' + [640, 960, 1440].map((w) =>
          optimized.replace('w_1440,', 'w_' + w + ',') + ' ' + w + 'w'
        ).join(', ') + '" sizes="(max-width: 810px) 88vw, 713px"'
      : '')) +
    '>'
  return small
    ? image
    : '<a class="cover" href="' +
        url +
        '" aria-label="Open full-size cover image">' +
        image +
        '</a>'
}

function entry(post) {
  return `<li data-year="${post.date.slice(0, 4)}"><a href="${post.url}">${cover(post, true)}<time datetime="${post.date}">${date(post.date)}</time>
    <span>${escape(post.title)}</span><small>${post.minutes} min read</small>${arrow}</a></li>`
}

export function home(live, hybrid = false) {
  const title = escape(feature.title).replace('Forget to Feel', '<br><em>Forget to Feel</em>')
  return page(
    site,
    'Home',
    `
  <section class="hero" data-scene="${live ? 'live' : hybrid ? 'hybrid' : 'cinematic'}">
    <picture><source media="(max-aspect-ratio: 9/10)" srcset="/portrait.webp">
      <img fetchpriority="high" src="/courtyard.webp" alt="Evening light falls across a pink lotus, a marble bust of Marcus Aurelius and a distant aqueduct beyond the colonnade.">
    </picture>
    <canvas aria-hidden="true"></canvas>
    <div class="intro">
      <div class="label"><i></i>Featured essay</div>
      <h1>${title}</h1>
      <p>${escape(feature.excerpt)}</p>
      <div class="actions"><a href="${feature.url}" class="primary">Read the essay ${arrow}</a>
      </div>
    </div>
  </section>
  <section id="recent" aria-labelledby="recent-title">
    <div class="shallows" aria-hidden="true">
      <img src="/shallows.webp" srcset="/shallows-small.webp 1080w, /shallows.webp 1536w" sizes="(max-width: 600px) 350px, 100vw" alt="" fetchpriority="low" loading="lazy">
      <canvas></canvas>
    </div>
    <div class="wrap">
      <h2 id="recent-title">Recent <em>writing</em></h2>
      <ul class="entries">${posts.slice(0, 4).map(entry).join('')}</ul>
      <a class="secondary" href="/archive/">All writing ${arrow}</a>
    </div>
  </section>`,
    site,
  )
}

export function archive() {
  const years = [...new Set(posts.map((post) => post.date.slice(0, 4)))]
  return page(
    'Writing',
    'Writing',
    `
    <section class="wrap library">
      <div class="section-heading"><h1>Writing</h1>
      <div class="views" role="group" aria-label="Writing view" hidden>
        <button type="button" data-view="list" aria-pressed="true">${svg('<path d="M3 6h18M3 12h18M3 18h18"/>')}List</button>
        <button type="button" data-view="timeline" aria-pressed="false">${svg('<path d="M6 2v20m6-15h9m-9 10h9"/><circle cx="6" cy="7" r="2.5"/><circle cx="6" cy="17" r="2.5"/>')}Timeline</button>
      </div></div>
      <form role="search" class="search" hidden>
        <input type="search" name="q" placeholder="Search essays" aria-label="Search essays">
        <select name="year" aria-label="Filter by year"><option value="">All years</option>${years.map((year) => `<option>${year}</option>`).join('')}</select>
        <button type="reset" class="reset">Reset</button>
      </form>
      <div aria-live="polite" id="results"></div>
      <div class="shelves">${years
        .map(
          (year) =>
            `<section class="volume"><h2>${year}</h2><ul class="entries">${posts
              .filter((p) => p.date.startsWith(year))
              .map(entry)
              .join('')}</ul></section>`,
        )
        .join('')}</div>
    </section>`,
  )
}

const authorUrl = (author) => '/authors/' + author.slug + '/'
const portrait = (author) =>
  author.photo ? `<img src="${escape(author.photo)}" alt="" width="112" height="112">` : ''
export const staff = page(
  'Authors',
  'Authors',
  `<section class="reader people"><h1>Authors</h1>
  ${Object.values(authors)
    .map(
      (a) =>
        `<a class="person" href="${authorUrl(a)}">${portrait(a)}<div><h2>${escape(a.name)}</h2>${escape(a.position || '')}</div>${arrow}</a>`,
    )
    .join('')}
</section>`,
)
export function profile(key) {
  const a = authors[key]
  const titles = posts.filter((p) => p.author === key)
  return page(
    a.name,
    'Authors',
    `<section class="wrap people">
  <a class="secondary" href="/authors/">Authors</a>
  <div class="person">${portrait(a)}<div><h1>${escape(a.name)}</h1>${escape(a.position || '')}</div></div>
  <div class="profiles">${Object.entries(a.links || {})
    .map(([name, href]) => `<a class="secondary" href="${escape(href)}">${escape(name)}</a>`)
    .join('')}</div>
  <h2>Writing by ${escape(a.name)}</h2>
  <ul class="entries">${titles.map(entry).join('')}</ul></section>`,
  )
}

export function essay(post, index) {
  const next = posts[(index + 1) % posts.length]
  const author = authors[post.author]
  return page(
    post.title,
    'Writing',
    `<article class="reader essay"><div class="meta"><a href="/archive/">Writing</a> · ${date(post.date)} · ${post.minutes} min read</div>
    <h1>${escape(post.title)}</h1>
    ${post.subtitle ? `<p class="dek">${escape(post.subtitle)}</p>` : ''}
    <div class="author"><a class="byline-link" href="${authorUrl(author)}">${escape(author.name)}</a> <a href="#comments">Comments ↓</a></div>
    ${cover(post)}
    <div class="prose">${post.html}</div>
    <div class="essay-tools"><button hidden class="share" type="button">Copy link</button><a href="#main">Back to top ↑</a></div>
    <section id="comments">
      <h2>Comments</h2>
      <div class="giscus"></div>
      <a class="discussion-link" href="https://github.com/mmccoy-01/mmccoy-01.github.io/discussions/categories/comments">Open discussions on GitHub ↗</a>
    </section>
    <aside><div class="label">Read next</div>
    <h2><a href="${next.url}">${escape(next.title)}</a></h2>
    <a class="secondary" href="/archive/">All writing ${arrow}</a></aside>
    </article>`,
    post.excerpt,
  )
}

export const contact = page(
  'Contact',
  'Contact',
  `<article class="reader">
  <h1>Contact</h1>
  <form class="contact" method="post" action="https://formspree.io/f/mleyzkqk">
    <input type="hidden" name="_subject" value="Katâlepsāra · Contact">
    <input class="trap" type="text" name="_gotcha" tabindex="-1" autocomplete="off" aria-hidden="true">
    <label>Your name<input name="name" required maxlength="120" autocomplete="name"></label>
    <label>Email address<input type="email" name="email" required maxlength="254" autocomplete="email"></label>
    <label>Message<textarea name="message" rows="7" required maxlength="8000"></textarea></label>
    <button class="primary" type="submit">Send message ${arrow}</button>
  </form>
</article>`,
)

export const about = page(
  'About',
  'About',
  `<article class="reader">
  <div class="about-title"><h1>About</h1><a href="${authorUrl(authors.Michael)}" aria-label="Michael McCoy’s author page">${portrait(authors.Michael)}</a></div><div class="prose">${aboutHtml}</div>
  <a class="primary" href="${support}">Support on Ko-fi ${arrow}</a></article>`,
)
export const map = page(
  'Compass',
  'Compass',
  `<section class="reader directory"><h1>Compass</h1>${directory()}</section>`,
)
const paragraphs = (lines) => (lines || []).map((line) => `<p>${escape(line)}</p>`).join('')
const music = now.music
const player = (item, label) =>
  `<a class="listen" data-player="${escape(item.embed_url)}" href="${escape(item.apple_url || item.url)}">${svg('<path fill="currentColor" d="M7 4L19 12 7 20z"/>')}${escape(label)}</a>`
export const current = page(
  'Now',
  'Now',
  `
  <article class="journal">
    <div class="study">
      <div class="study-light" aria-hidden="true"><img src="/study.webp" alt="" fetchpriority="high"><i></i></div>
      <div class="study-copy"><div class="label">Updated ${escape(now.last_updated)}</div>
      <h1>Now</h1><p>${escape(now.intro)}</p></div>
    </div>
    <div class="meander" aria-hidden="true"></div>
    <div class="journal-body">
      <div class="journal-index" aria-label="On this page" role="navigation">
        <a href="#workshop"><i>I</i> The Workshop</a>
        <a href="#on-screen"><i>II</i> On Screen</a>
        <a href="#rotation"><i>III</i> Heavy Rotation</a>
      </div>
      <div class="leaves">
        <section id="workshop"><h2>The <em>Workshop</em></h2>
          ${now.presently
            .map(
              (
                item,
              ) => `<section class="dispatch"><h3><span>${escape(item.roman)}</span>${escape(item.label)}</h3>
          <p>${item.url ? `<a href="${escape(item.url)}">${escape(item.text)}</a>` : escape(item.text)}</p></section>`,
            )
            .join('')}
        </section>
        <section id="on-screen"><h2>On <em>Screen</em></h2>
          ${now.screen
            .map(
              (item) => `<section class="screen-entry">
            <div class="film"><img loading="lazy" src="${escape(item.poster)}" alt="${escape(item.title)} poster">
              <div><div class="meta">${escape(item.date_label || item.status)}</div>
              <h3>${escape(item.title)}</h3><div>${escape(item.year)} · ${escape(item.type)}</div>
              <p>${escape(item.genres.join(' · '))}</p>
              <a class="secondary" href="https://www.imdb.com/title/${escape(item.imdb_id)}/">IMDb ${escape(item.imdb_score)} ↗</a>
              <p>My rating &nbsp; ${escape(item.personal_score)}</p></div></div>
              ${paragraphs(item.notes)}
              <details><summary>About ${escape(item.title)}</summary><p>${escape(item.plot)}</p>
              <p>Starring ${escape(item.cast.join(', '))}</p><p>${escape(item.awards)}</p></details>
          </section>`,
            )
            .join('')}
        </section>
        <section id="rotation"><h2>Heavy <em>Rotation</em></h2>
          <div class="song"><div class="meta">${escape(music.release_date)}</div><h3>${escape(music.title)}</h3>
          <p>${escape(music.artist)} · <em>${escape(music.album)}</em></p>
          ${player(music, 'Listen to ' + music.title)}<a class="secondary" href="${escape(music.apple_url)}">Apple Music ↗</a>
          <blockquote>${escape(music.note)}</blockquote>${paragraphs(music.interest)}</div>
          <h3>Playlists</h3>
          <div class="playlists">${now.playlists.map((item) => player(item, item.title)).join('')}</div>
        </section>
        <a class="secondary" href="https://nownownow.com/about">What is a Now page? ↗</a>
      </div>
    </div>
  </article>`,
  now.intro,
)
