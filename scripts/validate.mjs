// Offline checks for the generated static site. Run from the project root after building.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { sep } from 'node:path'

const origin = 'https://katalepsara.com'
const root = process.argv.includes('--release') ? 'release' : 'dist'
const files = new Set()
const pages = new Map()
const failures = new Set()
const warnings = new Set()
function check(condition, detail) {
  if (!condition) failures.add(detail)
}
const read = (path) => readFileSync(root + path, 'utf8')
for (const name of readdirSync(root, { recursive: true })) {
  const path = '/' + name.split(sep).join('/')
  const stat = statSync(root + path)
  if (!stat.isFile()) continue
  check(stat.size > 0 || path === '/.nojekyll', 'Empty file ' + path)
  const source = /\/(?:\.env|\.git|node_modules\/|render\/|content\/|package(?:-lock)?\.json)|\.(?:mjs|map|py|blend|pem|key|md)$/i
  check(!source.test(path), 'Unexpected source file ' + path)
  files.add(path)
  if (path.endsWith('.html')) pages.set(path.replace(/index\.html$/, ''), read(path))
}
const seo = files.has('/sitemap.xml') || root === 'release'
const panel = '/phd_dashboard/chemosciences-panel.html'
const required = [
  '/licenses/jekflix-mit.txt', '/apple-touch-icon.png', '/assets/img/blog-image.png', '/dashboard.css', '/style.css', '/site.js',
  '/feed.xml', '/search.json', '/book/search.json', '/assets/data/chemosciences/index.json',
  '/assets/data/chemosciences/network.json',
]
if (seo) required.push('/sitemap.xml', '/robots.txt')
for (const path of required) check(files.has(path), 'Missing asset ' + path)
for (const path of ['/', '/404.html', '/book/', '/archive/', '/map/', '/contact/message-sent/', '/phd_dashboard/', '/wildlife/'])
  check(pages.has(path), 'Missing page ' + path)

if (root === 'release')
  check(pages.get('/')?.includes('data-scene="hybrid"'), 'Release home must be the hybrid courtyard')
const refs = []
const ids = new Map()
const redirects = new Map()
const essays = new Set()
const canonical = new Set()
// Generated attributes are quoted. Read whole tags so code examples and script bodies stay inert.
for (const [path, html] of pages) {
  const markup = html.replace(/<!--.*?-->|(<(?:script|style)\b[^>]*>).*?<\/(?:script|style)>/gis, '$1')
  const anchors = new Set()
  ids.set(path, anchors)
  const title = markup.match(/<title>(.*?)<\/title>/is)?.[1].trim()
  let description, url, hidden
  if (path !== panel) {
    check(/<meta name="color-scheme" content="dark">/.test(html), 'Missing dark-only scheme ' + path)
    check(title, 'Missing title ' + path)
    if (!markup.includes('http-equiv="refresh"'))
      check(markup.includes('rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png"'), 'Missing Apple icon ' + path)
  }
  check(!/reading-theme|class="theme"|data-theme=/.test(html), 'Obsolete theme markup ' + path)
  for (const [tag, name] of markup.matchAll(/<([a-z][\w:-]*)(?:[^>"']|"[^"]*"|'[^']*')*>/gi)) {
    const a = {}
    for (const [, key, , value] of tag.matchAll(/\s([\w:-]+)\s*=\s*(["'])(.*?)\2/gs))
      a[key.toLowerCase()] = value.replaceAll('&amp;', '&')
    if (a.id) {
      check(!anchors.has(a.id), 'Duplicate ID ' + path + '#' + a.id)
      anchors.add(a.id)
    }
    if (name === 'article' && a.class?.split(' ').includes('essay')) essays.add(path)
    if (a.name === 'description') description = a.content?.trim()
    if (a.name === 'robots') hidden = /noindex/i.test(a.content)
    if (a.rel === 'canonical') url = a.href
    if (a['http-equiv']?.toLowerCase() === 'refresh') {
      const target = a.content?.match(/^\s*0\s*;\s*url=(.+)$/i)?.[1]
      check(target, 'Malformed redirect ' + path)
      if (target) redirects.set(path, target)
    }
    for (const value of [a.href, a.src, a.action, a.poster, a['data-original'], a['data-panel-url'], a['data-player']])
      if (value != null) refs.push([path, value])
    // Commas inside Cloudinary transformation URLs are part of the URL.
    const candidate = /(?:^|,)\s*([^\s,]\S*?)(?:\s+[\d.]+[wx]\s*(?=,|$)|(?=,\s|$))/g
    for (const [, value] of (a.srcset || '').trim().matchAll(candidate)) refs.push([path, value])
  }
  if (redirects.has(path) || path === '/wedding/' || path === panel) continue
  check(description, 'Missing description ' + path)
  if (description?.length > 200 || title?.length > 85) warnings.add('Long metadata ' + path)
  if (!seo && !url) continue
  const alternate = path === '/hybrid/' || path === '/live/'
  const unlisted = path === '/contact/message-sent/' || path === '/CHANGELOG/' || path === '/wildlife/'
  if (alternate || unlisted || path === '/404.html') check(hidden, 'Expected noindex ' + path)
  if (path === '/404.html') continue
  check(url === origin + (alternate ? '/' : path), 'Wrong canonical ' + path)
  if (!alternate && !unlisted) {
    check(!hidden, 'Unexpected noindex ' + path)
    canonical.add(origin + path)
  }
}

const homeTitle = 'Katâlepsāra'
for (const path of ['/', '/hybrid/', '/live/']) {
  const html = pages.get(path) || ''
  check(html.includes('<meta name="apple-mobile-web-app-title" content="' + homeTitle + '">') &&
    html.includes('<meta name="twitter:title" content="' + homeTitle + '">') &&
    html.includes('<title>' + homeTitle + '</title>') &&
    html.includes('<meta property="og:title" content="' + homeTitle + '">') &&
    html.includes('<meta property="og:image" content="' + origin + '/assets/img/blog-image.png">'),
    'Unexpected homepage preview ' + path)
}
const touchIcon = files.has('/apple-touch-icon.png') ? readFileSync(root + '/apple-touch-icon.png') : Buffer.alloc(0)
check(touchIcon.toString('hex', 0, 8) === '89504e470d0a1a0a' &&
  touchIcon.readUInt32BE(16) === 180 && touchIcon.readUInt32BE(20) === 180, 'Invalid Apple touch icon')

const dashboard = pages.get('/phd_dashboard/') || ''
const map = pages.get('/map/') || ''
check(map.includes('href="/phd_dashboard/"'), 'Compass must open the local dashboard')
check(map.includes('href="' + origin + '/cv/cv-mfm.pdf"'), 'Compass must link to the independently published CV')
check(![...files].some((path) => path.startsWith('/cv/')), 'The CV project owns the /cv/ prefix')
check(redirects.get('/chemosciences/') === '/phd_dashboard/#chemosciences', 'Missing dashboard shortcut')
check(dashboard.includes('data-panel-url="' + panel + '"') && pages.get(panel)?.includes('id="chemo-dashboard"'),
  'Missing Chemosciences panel')
check(![dashboard, pages.get(panel)].some((html) => /\{[{%]/.test(html)), 'Unrendered dashboard template')
// The old addresses can only be built where folder names are case-sensitive, as on the deploy runner.
if (!existsSync(root + '/PHD_DASHBOARD/')) {
  check(redirects.get('/PhD_Dashboard/') === '/phd_dashboard/', 'Missing old dashboard address')
  check(redirects.get('/Chemosciences/') === '/phd_dashboard/#chemosciences', 'Missing old Chemosciences address')
}
const snapshots = '/assets/data/chemosciences/'
if (files.has(snapshots + 'index.json')) {
  const { runs } = JSON.parse(read(snapshots + 'index.json'))
  check(runs.length > 0, 'Empty dashboard fallback index')
  for (const run of runs) {
    const path = snapshots + run.path
    const records = files.has(path) && JSON.parse(read(path)).records
    check(Array.isArray(records) && records.length === run.candidates &&
      records.filter((r) => r.reading_list).length === run.count, 'Incomplete snapshot ' + path)
  }
}

for (const [path, target] of redirects) refs.push([path, target])
for (const path of files) {
  if (path.endsWith('.css'))
    for (const [, value] of read(path).matchAll(/url\(["']?([^'")]+)["']?\)/g)) refs.push([path, value])
  if (path.endsWith('.js')) {
    const dependency = /(?:from\s*|import\s*\(\s*|fetch\s*\(\s*)['"]([./][^'"]+)['"]/g
    for (const [, value] of read(path).matchAll(dependency)) refs.push([path, value])
  }
}
for (const [path, value] of refs) {
  const label = path + ' → ' + value
  try {
    const url = new URL(value, origin + path)
    if (url.origin !== origin || value === origin + '/cv/cv-mfm.pdf') continue
    const target = decodeURIComponent(url.pathname)
    check(value && (files.has(target) || pages.has(target)), 'Broken reference ' + label)
    if (redirects.get(path) === value) check(!redirects.has(target), 'Redirect chain ' + label)
    const fragment = decodeURIComponent(url.hash.slice(1))
    // The tab controller handles these hashes without scrolling the page.
    if (target === '/phd_dashboard/' && ['phd', 'chemosciences'].includes(fragment)) {
      check(ids.get(target)?.has(fragment + '-research-tab'), 'Missing research tab ' + label)
      continue
    }
    if (fragment && ids.has(target)) check(ids.get(target).has(fragment), 'Missing fragment ' + label)
  } catch {
    failures.add('Invalid URL ' + label)
  }
}

if (files.has('/feed.xml') && files.has('/search.json')) {
  const feed = read('/feed.xml')
  const posts = JSON.parse(read('/search.json'))
  const links = [...feed.matchAll(/<item>.*?<link>(.*?)<\/link>.*?<\/item>/gs)].map((m) => m[1])
  check(feed.trimEnd().endsWith('</rss>') && essays.size > 0, 'Empty or incomplete feed')
  check(links.length === essays.size && posts.length === essays.size, 'Feed/search count mismatch')
  for (const path of essays) {
    check(links.includes(origin + path), 'Missing RSS item ' + path)
    check(posts.some((post) => post.url === path && post.body), 'Missing search entry ' + path)
  }
}
if (files.has('/book/search.json') && pages.has('/book/')) {
  const contents = pages.get('/book/').split('class="chapters"')[1] || ''
  const chapters = [...contents.matchAll(/href="(\/book\/[^"]+\.html)"/g)].map((m) => m[1])
  const passages = JSON.parse(read('/book/search.json'))
  check(chapters.length && passages.length, 'Missing chapters or passages')
  for (const { index, id } of passages)
    check(ids.get(chapters[index])?.has(id), 'Broken search target ' + chapters[index] + '#' + id)
}
if (files.has('/sitemap.xml')) {
  const links = [...read('/sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1].trim())
  check(new Set(links).size === links.length, 'Duplicate sitemap URL')
  check(links.includes(origin + '/'), 'Missing sitemap root')
  for (const url of canonical) check(links.includes(url), 'Missing sitemap URL ' + url)
  for (const url of links)
    check(canonical.has(url) || url === origin + '/wedding/', 'Unexpected sitemap URL ' + url)
}
console.log('Checked ' + root + ' with ' + pages.size + ' pages, ' + refs.length + ' links and assets, ' + essays.size + ' essays.')
for (const message of warnings) console.warn('Warning:', message)
for (const message of failures) console.error('Error:', message)
if (failures.size) process.exitCode = 1
