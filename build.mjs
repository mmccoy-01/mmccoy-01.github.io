import { mkdirSync, writeFileSync, cpSync, rmSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { build } from 'esbuild'
import { authors, posts } from './content.mjs'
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
} from './templates.mjs'

import { buildBook } from './book.mjs'

const origin = 'https://katalepsara.com'
const release = process.argv.includes('--release')
const root = release ? 'release' : 'dist'
const output = new URL('./' + root + '/', import.meta.url)
rmSync(output, { recursive: true, force: true })
cpSync('public', output, {
  recursive: true,
  filter: (path) => !path.endsWith('courtyard.mp3') && !path.endsWith('.js'),
})
cpSync('content/assets', root + '/assets', {
  recursive: true,
  filter: (path) => !path.endsWith('readings.js'),
})

const sitemap = []
function metadata(path, html) {
  const comparison = path === '/hybrid/' || path === '/live/'
  const missing = path === '/404.html'
  const url = origin + (comparison ? '/' : path)
  if (!comparison && !missing) sitemap.push(url)
  const title = html.match(/<title>(.*?)<\/title>/s)[1]
  const description = html.match(/<meta name="description" content="([^"]*)"/)[1]
  const post = posts.find((item) => item.url === path)
  const picture = post?.image || (path.startsWith('/book/') ? '/clothbound.webp' : '/courtyard.webp')
  const tags = [
    comparison || missing ? '<meta name="robots" content="noindex,follow">' : '',
    missing ? '' : '<link rel="canonical" href="' + url + '">',
    '<meta property="og:title" content="' + title + '">',
    '<meta property="og:description" content="' + description + '">',
    '<meta property="og:type" content="' + (post ? 'article' : 'website') + '">',
    '<meta property="og:url" content="' + url + '">',
    '<meta property="og:image" content="' + escape(new URL(picture, origin).href) + '">',
    '<meta name="twitter:card" content="summary_large_image">',
  ]
  return html.replace('</head>', () => tags.filter(Boolean).join('\n') + '\n</head>')
}


function write(path, content) {
  if (content.startsWith('<!doctype html>') && content.includes('name="description"'))
    content = metadata(path, content)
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
  entryPoints: { style: 'screen.css', live: 'scene/live.js' },
  outdir: root,
  format: 'esm',
  bundle: true,
  minify: true,
  assetNames: 'fonts/[name]',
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
  external: ['/live.js', '/light.js'],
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
  '/Chemosciences/': 'https://katalepsara.com/PhD_Dashboard/#chemosciences',
  ...Object.fromEntries(
    Object.values(authors).map((a) => ['/authors/' + a.slug + '.html', '/authors/' + a.slug + '/']),
  ),
  '/writing/': '/archive/',
  '/what-40-books-taught-me-about-doing-a-phd/': '/what-50-books-taught-me-about-doing-a-phd/',
}
for (const [path, url] of Object.entries(aliases)) {
  write(
    path,
    `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="color-scheme" content="dark"><meta name="robots" content="noindex,follow"><title>Katâlepsāra</title><meta http-equiv="refresh" content="0;url=${url}"><a href="${url}">Continue</a>`,
  )
}
write('/robots.txt', 'User-agent: *\nAllow: /\nSitemap: ' + origin + '/sitemap.xml\n')
write('/sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n' +
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  sitemap.map((url) => '  <url><loc>' + escape(url) + '</loc></url>').join('\n') +
  '\n</urlset>\n')
if (release) write('/.nojekyll', '')
console.log('Built ' + root + ' with ' + posts.length + ' posts and ' + sitemap.length + ' sitemap entries.')
