// Optional offline book bake. Run from the project root after changing source art.
// The normal build uses checked-in previews and needs no FFmpeg installation.
import { execFileSync } from 'node:child_process'
import { mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { basename, extname, join } from 'node:path'

const source = 'content/book/images/media'
const output = 'content/book/previews'
mkdirSync(output, { recursive: true })
let original = 0, inline = 0, count = 0
for (const file of readdirSync(source).sort()) {
  if (!/^rId\d+\.(png|jpg)$/i.test(file)) continue
  const path = join(source, file)
  const bytes = statSync(path).size
  const [w, h] = execFileSync('ffprobe', [
    '-v', 'error', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', path,
  ], { encoding: 'utf8' }).trim().split(',').map(Number)
  const stem = basename(file, extname(file))
  let largest = bytes
  if (bytes > 48000 || w * h > 1800000) {
    const max = Math.min(w, 1440, Math.round(w * 2600 / h))
    for (const width of max > 950 ? [720, max] : [max]) {
      const webp = execFileSync('ffmpeg', [
        '-v', 'error', '-i', path, '-frames:v', '1',
        '-vf', 'scale=' + width + ':-1:flags=lanczos',
        '-c:v', 'libwebp', '-quality', '87', '-compression_level', '5',
        '-f', 'webp', 'pipe:1',
      ], { maxBuffer: 16 * 1024 * 1024 })
      if (webp.length >= bytes && w === width) continue
      writeFileSync(join(output, stem + '-' + width + '.webp'), webp)
      largest = webp.length
      count++
    }
  }
  original += bytes
  inline += largest
}
console.log({ count, original, inline })
