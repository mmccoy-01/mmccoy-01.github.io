import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync, cpSync, rmSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { createHash } from 'node:crypto'
import { build } from 'esbuild'
import { authors, posts, themeHistory } from './site/content.mjs'
import {
  contact,
  page,
  home,
  archive,
  current,
  about,
  staff,
  profile,
  map,
  icon,
  essay,
  escape,
  redirect,
} from './site/templates.mjs'

import { buildBook } from './site/book.mjs'

const origin = 'https://katalepsara.com'
const release = process.argv.includes('--release')
const root = release ? 'release' : 'dist'
const output = new URL('../' + root + '/', import.meta.url)
rmSync(output, { recursive: true, force: true })
cpSync('public', output, {
  recursive: true,
  filter: (path) => !path.endsWith('courtyard.mp3') && !path.endsWith('.js'),
})
cpSync('content/assets', root + '/assets', {
  recursive: true,
  filter: (path) => !path.endsWith('readings.js'),
})

// Keep the placeholder, renderer and registered textures from the same release.
const sceneHash = createHash('sha256')
for (const dir of ['public', 'scene']) {
  for (const file of readdirSync(dir).filter((name) => /\.(?:webp|js)$/.test(name)).sort()) {
    sceneHash.update(dir + '/' + file + '\0').update(readFileSync(join(dir, file)))
  }
}
const sceneRevision = sceneHash.digest('hex').slice(0, 12)
const sitemap = []
function metadata(path, html) {
  const comparison = path === '/hybrid/' || path === '/live/'
  const missing = path === '/404.html'
  const noindex = comparison || missing || path === '/contact/message-sent/' || path === '/CHANGELOG/' || path === '/wildlife/'
  const url = origin + (comparison ? '/' : path)
  if (!noindex) sitemap.push(url)
  const title = html.match(/<title>(.*?)<\/title>/s)[1]
  const description = html.match(/<meta name="description" content="([^"]*)"/)[1]
  const post = posts.find((item) => item.url === path)
  const picture = post?.image || (path.startsWith('/book/') ? '/clothbound.webp' : '/assets/img/blog-image.png')
  const tags = [
    noindex ? '<meta name="robots" content="noindex,follow">' : '',
    missing ? '' : '<link rel="canonical" href="' + url + '">',
    '<meta property="og:title" content="' + title + '">',
    path === '/' || comparison ? '' : '<meta property="og:description" content="' + description + '">',
    '<meta property="og:type" content="' + (post ? 'article' : 'website') + '">',
    '<meta property="og:url" content="' + url + '">',
    '<meta property="og:image" content="' + escape(new URL(picture, origin).href) + '">',
    ...(picture === '/assets/img/blog-image.png' ? [
      '<meta property="og:image:type" content="image/png">',
      '<meta property="og:image:width" content="768">',
      '<meta property="og:image:height" content="512">',
      '<meta property="og:image:alt" content="Pink lotus flower">',
    ] : []),
    '<meta name="twitter:card" content="summary_large_image">',
    '<meta name="twitter:title" content="' + title + '">',
    '<meta name="twitter:image" content="' + escape(new URL(picture, origin).href) + '">',
  ]
  return html.replace('</head>', () => tags.filter(Boolean).join('\n') + '\n</head>')
}


function write(path, content) {
  if (content.startsWith('<!doctype html>') && content.includes('name="description"'))
    content = metadata(path, content)
  if (content.includes('data-scene="hybrid"') || content.includes('data-scene="cinematic"')) {
    content = content.replace(/"(\/(?:portrait|courtyard|courtyard-first-tall|courtyard-first-wide|shallows|shallows-small)\.webp)(?=[" ,])/g,
      (_, asset) => '"' + asset + '?v=' + sceneRevision)
    // A srcset contains two independent URLs.
    content = content.replace(', /shallows.webp 1536w', ', /shallows.webp?v=' + sceneRevision + ' 1536w')
  }
  if (content.includes('<script src="/site.js"')) {
    content = content.replace('src="/site.js"', 'src="/site.js?v=' + sceneRevision + '"')
  }
  const filename = join(root, path, path.endsWith('/') ? 'index.html' : '')
  mkdirSync(dirname(filename), { recursive: true })
  writeFileSync(filename, content)
}

for (const font of [
  '@fontsource-variable/dancing-script',
  '@fontsource-variable/dm-sans',
  '@fontsource-variable/cormorant-garamond',
  '@fontsource/eb-garamond',
  'three',
]) {
  cpSync('node_modules/' + font + '/LICENSE', root + '/licenses/' + font.split('/').at(-1) + '.txt')
}
await build({
  entryPoints: { style: 'styles/screen.css', live: 'scene/live.js', dashboard: 'content/dashboard/dashboard.css' },
  outdir: root,
  format: 'esm',
  bundle: true,
  minify: true,
  assetNames: 'fonts/[name]',
  external: ['/columba.webp'],
  loader: { '.woff2': 'file', '.woff': 'file' },
  legalComments: 'eof',
})
// Keep Three.js on the live comparison page. Each page requests only
// the reader or renderer modules it uses, without a chain of imports.
await build({
  entryPoints: { site: 'public/site.js', light: 'public/light.js' },
  outdir: root,
  format: 'esm',
  bundle: true,
  splitting: true,
  external: ['/live.js'],
  define: { __SCENE_REVISION__: JSON.stringify(sceneRevision) },
  chunkNames: 'modules/[name]-[hash]',
  minify: true,
  legalComments: 'eof',
})
buildBook(write, root)
write('/lotus.svg', icon)
write('/', home(false, release))
write('/live/', home(true))
write('/hybrid/', home(false, true))
write('/now/', current)
write('/archive/', archive())
write('/authors/', staff)
for (const [key, author] of Object.entries(authors))
  write('/authors/' + author.slug + '/', profile(key))
write('/about/', about)
write('/contact/', contact)
write('/CHANGELOG/', page(
  'Theme changelog', '', '<article class="reader prose">' + themeHistory +
    '<p>From the <a href="https://github.com/thiagorossener/jekflix-template">Jekflix theme</a> by Thiago Rossener. ' +
    'The archive adapts the original changelog. <a href="/licenses/jekflix-mit.txt">MIT license and copyright notice</a>.</p></article>',
  'Archived release notes for the previous Katâlepsāra theme.',
))
write(
  '/contact/message-sent/',
  page('Message sent', 'Contact', '<article class="reader"><h1>Message sent</h1><p>Thank you for getting in touch.</p><a class="secondary" href="/">Return home</a></article>'),
)
const dashboard = (file) => readFileSync('content/dashboard/' + file, 'utf8')
write('/phd_dashboard/', page(
  'PhD dashboard', 'PhD dashboard', dashboard('dashboard.html'),
  'Explore the weekly PhD literature digest and Chemosciences Observatory, including past editions and interactive connection maps.',
))
write('/phd_dashboard/chemosciences-panel.html', dashboard('chemosciences-panel.html'))
mkdirSync(root + '/wedding', { recursive: true })
cpSync('content/invitation.html', root + '/wedding/index.html')
write('/map/', map)
write(
  '/404.html',
  page(
    'Page missing',
    '',
    '<section class="reader"><h1>Page missing</h1><a class="secondary" href="/archive/">Browse all writing</a></section>',
  ),
)
// The courtyard sends visitors here after they poke the pigeon three times.
write('/wildlife/', page(
  'Don’t mess with the wildlife', '',
  '<section class="reader wildlife"><div class="pigeon" role="img" aria-label="An unimpressed pigeon"></div>' +
    '<div class="label">404 · Pigeon not found</div><h1>Don’t mess with the wildlife</h1>' +
    '<p>You poked the same pigeon three times. It would like you to think about what you’ve done.</p>' +
    '<a class="primary" href="/">Apologize and go home</a></section>',
  'You poked the pigeon three times.',
))
posts.forEach((post, index) => write(post.url, essay(post, index)))
write(
  '/search.json',
  JSON.stringify(
    posts.map(({ title, text, url, author }) => ({
      url,
      body: [title, authors[author].name, text].join(' '),
    })),
  ),
)
write(
  '/feed.xml',
  `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel><title>Katâlepsāra</title><link>${origin}/</link>
<description>Writing by Michael McCoy</description>
${posts
  .map(
    (post) => `<item><title>${escape(post.title)}</title><link>${origin}${post.url}</link>
<guid>${origin}${post.url}</guid><pubDate>${new Date(post.date).toUTCString()}</pubDate>
<description>${escape((post.image ? '<img src="' + escape(post.image) + '" alt="">' : '') + post.html.replaceAll('href="/', 'href="' + origin + '/').replaceAll('src="/', 'src="' + origin + '/'))}</description></item>`,
  )
  .join('\n')}
</channel></rss>`,
)
const aliases = {
  '/timeline/': '/archive/?view=timeline',
  '/staff/': '/authors/',
  '/staff.html': '/authors/',
  '/chemosciences/': '/phd_dashboard/#chemosciences',
  '/tags/': '/archive/',
  ...Object.fromEntries(
    ['blog', 'consciousness', 'life', 'philosophy', 'tips', 'tutorial', 'work']
      .map((slug) => ['/category/' + slug + '/', '/archive/']),
  ),
  ...Object.fromEntries(
    JSON.parse(readFileSync('content/assets/data/chemosciences/index.json', 'utf8')).runs.map(({ id }) => [
      '/assets/data/chemosciences/' + id + '/digest/',
      '/phd_dashboard/?week=' + id + '#chemosciences',
    ]),
  ),
  ...Object.fromEntries(
    Object.values(authors).map((a) => ['/authors/' + a.slug + '.html', '/authors/' + a.slug + '/']),
  ),
  '/writing/': '/archive/',
  '/what-40-books-taught-me-about-doing-a-phd/': '/what-50-books-taught-me-about-doing-a-phd/',
}
for (const [path, url] of Object.entries(aliases)) write(path, redirect(url))
// Keep the former mixed-case addresses working, including ?week= and tab links to the dashboard.
// On case-insensitive filesystems (Windows, macOS) each is the same folder as its new address, so skip it there.
const moved = {
  '/PhD_Dashboard/':
    '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="color-scheme" content="dark"><meta name="robots" content="noindex,follow"><title>Katâlepsāra</title>' +
    '<script>location.replace("/phd_dashboard/" + location.search + location.hash)</script>' +
    '<noscript><meta http-equiv="refresh" content="0;url=/phd_dashboard/"></noscript><a href="/phd_dashboard/">Continue</a>',
  '/Chemosciences/': redirect('/phd_dashboard/#chemosciences'),
}
for (const [path, html] of Object.entries(moved)) if (!existsSync(root + path)) write(path, html)
write('/robots.txt', 'User-agent: *\nAllow: /\nSitemap: ' + origin + '/sitemap.xml\n')
write('/sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n' +
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  sitemap.map((url) => '  <url><loc>' + escape(url) + '</loc></url>').join('\n') +
  '\n</urlset>\n')
if (release) write('/.nojekyll', '')
console.log('Built ' + root + ' with ' + posts.length + ' posts and ' + sitemap.length + ' sitemap entries.')
