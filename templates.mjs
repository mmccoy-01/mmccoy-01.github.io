import { readFileSync } from 'node:fs'
import { posts, now, aboutHtml } from './content.mjs'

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
const links = [
  ['/archive/', 'Writing'],
  ['/book/', 'Book'],
  ['/now/', 'Now'],
  ['/about/', 'About'],
  ['/map/', 'Map'],
]
const destinations = [
  ['/', 'Home'],
  links[0],
  links[2],
  links[3],
  ['/timeline/', 'Timeline'],
  ['/wedding/', 'Wedding'],
]
const extras = [
  links[1],
  ['https://katalepsara.com/PhD_Dashboard/', 'PhD dashboard'],
  ['https://mmccoy-01.github.io/cv/cv-mfm.pdf', 'CV (PDF)'],
  ['/contact/', 'Contact'],
  ['/feed.xml', 'RSS feed'],
]

function directory() {
  return `<div class="plan">
    <div class="basin" aria-hidden="true">${lotus}</div>
    ${destinations.map(([href, label]) => `<a href="${href}">${label}</a>`).join('')}
  </div>
  <div class="extras">${extras.map(([href, label]) => `<a href="${href}">${label}</a>`).join('')}</div>`
}

export function page(title, active, body, description = 'Essays and notes by Michael McCoy.') {
  const home = active === 'Home'
  return `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(title)} · ${site}</title>
<meta name="description" content="${escape(description)}">
<meta name="theme-color" content="#101e19">
<link rel="icon" href="/lotus.svg">
<link rel="alternate" type="application/rss+xml" href="/feed.xml" title="${site}">
<script>try { if(localStorage.getItem('reading-theme')==='light')document.documentElement.dataset.theme='light' } catch {}</script>
<link rel="stylesheet" href="/style.css"><script src="/site.js" type="module"></script>
</head>
<body class="${home ? 'home' : ''}" data-section="${active}">
<a class="skip" href="#main">Skip to content</a>
<header><div class="bar">${brand}
  <nav aria-label="Main">${links.map(([href, label]) => `<a href="${href}" ${label === active ? 'aria-current="page"' : ''}>${label === 'Map' ? compass : ''}${label}</a>`).join('')}</nav>
  <a class="menu" href="/map/">${compass}Menu</a>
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
<small>© Michael McCoy</small>${themeControl}</div></footer>
${
  active === 'Map'
    ? ''
    : `<dialog aria-labelledby="map-title">
<button class="close" aria-label="Close map">${svg('<path d="m6 6 12 12M6 18 18 6"/>')}</button>
<h2 id="map-title">Site map</h2>${directory()}</dialog>`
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
    (small ? 'loading="lazy" width="104" height="72"' : 'class="front" fetchpriority="high"') +
    '>'
  return small
    ? image
    : '<a class="cover" href="' + url + '" aria-label="Open full-size cover image">' + image + '</a>'
}

const themeControl = '<button type="button" class="theme" hidden>Light mode</button>'

function entry(post) {
  return `<li data-year="${post.date.slice(0, 4)}"><a href="${post.url}">${cover(post, true)}<time datetime="${post.date}">${date(post.date)}</time>
    <span>${escape(post.title)}</span><small>${post.minutes} min read</small>${arrow}</a></li>`
}

export function home(live, hybrid = false) {
  const title = escape(feature.title).replace('Forget to Feel', '<br><em>Forget to Feel</em>')
  return page(
    'Michael McCoy',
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
      <a href="/archive/" class="secondary">Browse all writing</a></div>
    </div>
    <div class="base">
      <a href="#recent">${arrow} Recent writing</a>
      <div class="controls">
        <button class="motion" hidden aria-label="Pause motion">${svg('<path d="M9 6v12m6-12v12"/>')}${svg('<path d="m8 5 11 7-11 7z"/>')}</button>
      </div>
    </div>
  </section>
  <section id="recent" aria-labelledby="recent-title">
    <div class="shallows" aria-hidden="true">
      <img src="/shallows.webp" alt="" fetchpriority="low" loading="lazy">
      <canvas></canvas>
    </div>
    <div class="wrap">
      <h2 id="recent-title">Recent <em>writing</em></h2>
      <ul class="entries">${posts.slice(0, 4).map(entry).join('')}</ul>
      <a class="secondary" href="/archive/">All writing ${arrow}</a>
    </div>
  </section>`,
    feature.excerpt,
  )
}

export function archive(timeline) {
  const years = [...new Set(posts.map((post) => post.date.slice(0, 4)))]
  const title = timeline ? 'Timeline' : 'All writing'
  const content = timeline
    ? years
        .map(
          (year) =>
            `<section class="year"><h2>${year}</h2><ul class="entries">${posts
              .filter((p) => p.date.startsWith(year))
              .map(entry)
              .join('')}</ul></section>`,
        )
        .join('')
    : `<form role="search" class="search" hidden>
      <input type="search" name="q" placeholder="Search essays" aria-label="Search essays">
      <select name="year" aria-label="Filter by year"><option value="">All years</option>${years.map((year) => `<option>${year}</option>`).join('')}</select>
      <button type="reset" class="reset">Reset</button>
    </form>
    <div aria-live="polite" id="results"></div>
    <ul class="entries">${posts.map(entry).join('')}</ul>`
  return page(
    title,
    timeline ? 'Timeline' : 'Writing',
    `<section class="wrap">
    <div class="section-heading"><h1>${title}</h1><a class="secondary" href="${timeline ? '/archive/' : '/timeline/'}">${timeline ? 'All writing' : 'Timeline'} ${arrow}</a></div>${content}</section>`,
  )
}

export function essay(post, index) {
  const next =
    posts.find((p) => p.category === post.category && p !== post) ?? posts[(index + 1) % posts.length]
  return page(
    post.title,
    'Writing',
    `<article class="reader essay"><div class="meta"><a href="/archive/">Writing</a> · ${date(post.date)} · ${post.minutes} min read</div>
    <h1>${escape(post.title)}</h1>
    <div class="author">Michael McCoy ${themeControl} <a href="#comments">Comments ↓</a></div>
    ${cover(post)}
    <div class="prose">${post.html}</div>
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
  <h1>About</h1><div class="prose">${aboutHtml}</div>
  <a class="primary" href="${support}">Support on Ko-fi ${arrow}</a></article>`,
)
export const map = page(
  'Site map',
  'Map',
  `<section class="reader directory"><h1>Site map</h1>${directory()}</section>`,
)
const paragraphs = (lines) => lines.map((line) => `<p>${escape(line)}</p>`).join('')
export const current = page(
  'Now',
  'Now',
  `<article class="reader">
  <div class="meta">Updated ${escape(now.last_updated)}</div>
  <h1>Now</h1><div class="prose"><p><em>${escape(now.intro)}</em></p>
  ${now.presently.map((item) => `<h2>${escape(item.label)}</h2><p>${escape(item.text)}</p>`).join('')}
  <h2>Listening</h2>
  <a href="${now.music.apple_url}">${escape(now.music.title)} — ${escape(now.music.artist)}</a>
  <blockquote>${escape(now.music.note)}</blockquote>${paragraphs(now.music.interest)}
  <details><summary>Playlists</summary><ul>${now.playlists.map((item) => `<li><a href="${item.url}">${escape(item.title)}</a></li>`).join('')}</ul></details>
  ${now.screen.map((item) => `<h2>Watching</h2><a href="https://www.imdb.com/title/${item.imdb_id}/">${escape(item.title)}</a>${paragraphs(item.notes)}`).join('')}
  </div></article>`,
)
export const wedding = page(
  'Wedding',
  'Wedding',
  `<article class="reader">
  <div class="meta">September 23, 2028</div><h1>Michael &amp; Mackenzie</h1>
  <div class="prose">
  <p><em>She’s the bride. He's the plot twist.</em></p>
  <h2>How They Met</h2>
  <p>On a summer afternoon in 2022, Mackenzie pool-hopped to Michael's house then asked him to Applebee's.</p>
  <p>He swooned her with his mellifluous kazoo tunes, and they've been insufferably inseparable ever since.</p>
  <h2>The Journey</h2>
  <p>Love is compromise: He compromises her personal space; she compromises her standards.</p>
  <p>Together, they transcend sanity and approach eternity.</p>
  <h2>The Proposal</h2>
  <p>Three years later in Scotland, Michael got down on one knee and proposed to Mackenzie at the top of the Wallace monument.</p>
  <p>William Wallace fought for freedom there and Michael surrendered his.</p>
  <h2>Looking Forward</h2><p>Now, they're thrilled to celebrate their love with the people who mean the most to them.</p>
  <p>Join them as they say "I do" and begin this beautiful new chapter together.</p>
  </div><a class="secondary" href="https://katalepsara.com/wedding/">Full wedding invitation ${arrow}</a></article>`,
)
