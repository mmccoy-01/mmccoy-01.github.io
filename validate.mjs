// Offline checks for the generated static site. Run from the project root after building.
import { readdirSync, readFileSync, statSync } from 'node:fs'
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
const required = ['/style.css', '/site.js', '/feed.xml', '/search.json', '/book/search.json']
if (seo) required.push('/sitemap.xml', '/robots.txt')
for (const path of required) check(files.has(path), 'Missing asset ' + path)
for (const path of ['/', '/404.html', '/book/', '/archive/', '/map/'])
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
  check(/<meta name="color-scheme" content="dark">/.test(html), 'Missing dark-only scheme ' + path)
  check(!/reading-theme|class="theme"|data-theme=/.test(html), 'Obsolete theme markup ' + path)
  check(title, 'Missing title ' + path)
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
    for (const value of [a.href, a.src, a.action, a.poster, a['data-original']])
      if (value != null) refs.push([path, value])
    // Commas inside Cloudinary transformation URLs are part of the URL.
    const candidate = /(?:^|,)\s*([^\s,]\S*?)(?:\s+[\d.]+[wx]\s*(?=,|$)|(?=,\s|$))/g
    for (const [, value] of (a.srcset || '').trim().matchAll(candidate)) refs.push([path, value])
  }
  if (redirects.has(path) || path === '/wedding/') continue
  check(description, 'Missing description ' + path)
  if (description?.length > 200 || title?.length > 85) warnings.add('Long metadata ' + path)
  if (!seo && !url) continue
  const alternate = path === '/hybrid/' || path === '/live/'
  if (alternate || path === '/404.html') check(hidden, 'Expected noindex ' + path)
  if (path === '/404.html') continue
  check(url === origin + (alternate ? '/' : path), 'Wrong canonical ' + path)
  if (!alternate) {
    check(!hidden, 'Unexpected noindex ' + path)
    canonical.add(origin + path)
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
    if (url.hostname === 'mmccoy-01.github.io' && url.pathname.startsWith('/cv/'))
      warnings.add('Check the legacy CV host before cutover')
    if (url.origin !== origin) continue
    const target = decodeURIComponent(url.pathname)
    if (/^\/(?:PhD_Dashboard|cv)\//.test(target) && !files.has(target) && !pages.has(target)) {
      warnings.add('Verify separately hosted route ' + target)
      continue
    }
    check(value && (files.has(target) || pages.has(target)), 'Broken reference ' + label)
    if (redirects.get(path) === value) check(!redirects.has(target), 'Redirect chain ' + label)
    const fragment = decodeURIComponent(url.hash.slice(1))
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
