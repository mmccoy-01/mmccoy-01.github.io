import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, resolve, sep } from 'node:path'

const release = process.argv.includes('--release')
const root = resolve(release ? 'release' : 'dist')
const types = {
  '.txt': 'text/plain; charset=utf-8',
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
  '.mp3': 'audio/mpeg',
  '.zip': 'application/zip',
}
const server = createServer(async (request, response) => {
  response.setHeader('Cache-Control', 'no-cache')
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
    if (extname(target) === '.mp3') {
      response.setHeader('Accept-Ranges', 'bytes')
      const range = request.headers.range?.match(/^bytes=(\d*)-(\d*)$/)
      if (range && (range[1] || range[2])) {
        const start = range[1] ? Number(range[1]) : Math.max(0, content.length - Number(range[2]))
        const end =
          range[1] && range[2] ? Math.min(Number(range[2]), content.length - 1) : content.length - 1
        if (start > end) {
          response.writeHead(416, { 'Content-Range': 'bytes */' + content.length }).end()
          return
        }
        response
          .writeHead(206, {
            'Content-Type': 'audio/mpeg',
            'Content-Range': 'bytes ' + start + '-' + end + '/' + content.length,
            'Content-Length': end - start + 1,
          })
          .end(content.subarray(start, end + 1))
        return
      }
    }
    response
      .writeHead(200, { 'Content-Type': types[extname(target)] || 'application/octet-stream' })
      .end(content)
  } catch {
    response
      .writeHead(404, { 'Content-Type': types['.html'] })
      .end(await readFile(resolve(root, '404.html')).catch(() => 'Run npm run build first.'))
  }
})
server.listen(Number(process.env.PORT || (release ? 4194 : 4193)), '127.0.0.1', () =>
  console.log('Preview http://127.0.0.1:' + server.address().port),
)
