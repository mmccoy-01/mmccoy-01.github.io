import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, resolve, sep } from 'node:path'

const root = resolve('dist')
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.woff2': 'font/woff2',
  '.xml': 'application/rss+xml',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.json': 'application/json',
  '.zip': 'application/zip',
}
const server = createServer(async (request, response) => {
  try {
    const url = new URL(request.url, 'http://localhost')
    const file = resolve(root, '.' + decodeURIComponent(url.pathname))
    if (!file.startsWith(root + sep) && file !== root) throw Error()
    if (!extname(file) && !url.pathname.endsWith('/')) {
      response.writeHead(308, { Location: url.pathname + '/' + url.search }).end()
      return
    }
    const target = extname(file) ? file : resolve(file, 'index.html')
    const content = await readFile(target)
    response
      .writeHead(200, { 'Content-Type': types[extname(target)] || 'application/octet-stream' })
      .end(content)
  } catch {
    response
      .writeHead(404, { 'Content-Type': types['.html'] })
      .end(await readFile('dist/404.html').catch(() => 'Run npm run build first.'))
  }
})
server.listen(Number(process.env.PORT || 4193), '127.0.0.1', () =>
  console.log('Preview http://127.0.0.1:' + server.address().port),
)
