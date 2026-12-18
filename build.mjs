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
const output = new URL('./dist/', import.meta.url)
rmSync(output, { recursive: true, force: true })
cpSync('public', output, { recursive: true, filter: (path) => !path.endsWith('courtyard.mp3') })
cpSync('content/assets', 'dist/assets', { recursive: true })

function write(path, content) {
  const filename = join('dist', path, path.endsWith('/') ? 'index.html' : '')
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
  cpSync('node_modules/' + font + '/LICENSE', 'dist/licenses/' + font.split('/').at(-1) + '.txt')
}
await build({
  entryPoints: { style: 'screen.css', live: 'scene/live.js' },
  outdir: 'dist',
  format: 'esm',
  bundle: true,
  minify: true,
  assetNames: 'fonts/[name]',
  loader: { '.woff2': 'file', '.woff': 'file' },
  legalComments: 'eof',
})
buildBook(write)
write('/lotus.svg', icon)
write('/', home(false))
write('/live/', home(true))
write('/hybrid/', home(false, true))
write('/now/', current)
write('/archive/', archive())
write('/authors/', staff)
for (const [key, author] of Object.entries(authors))
  write('/authors/' + author.slug + '/', profile(key))
write('/about/', about)
write('/contact/', contact)
mkdirSync('dist/wedding', { recursive: true })
cpSync('content/invitation.html', 'dist/wedding/index.html')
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
    `<!doctype html><title>Katâlepsāra</title><meta http-equiv="refresh" content="0;url=${url}"><a href="${url}">Continue</a>`,
  )
}
console.log('Built ' + posts.length + ' posts and three courtyard previews.')
