// Installed beside the existing issue parser on main. Only the generated Now page changes.
import { readFileSync, writeFileSync, lstatSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { renderNow, escape } from './render-now.mjs'

export function updatePage(html, data) {
  const main = /(<main id="main">)[\s\S]*?(<\/main>)/g
  if (Array.from(html.matchAll(main)).length !== 1 ||
      !html.includes('<article class="journal">') ||
      !html.includes('href="https://katalepsara.com/now/"'))
    throw Error('Unexpected Now page shell. Rebuild the full release.')
  const description = data.intro.length > 165
    ? data.intro.slice(0, 163).replace(/\s+\S*$/, '') + '…' : data.intro
  return html.replace(main, (_, open, close) => open + renderNow(data) + close)
    .replace(/(<meta (?:name="description"|property="og:description") content=")[^"]*"/g,
      (_, prefix) => prefix + escape(description) + '"')
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const { validateNowData } = await import('./apply-now-issue.mjs')
  const data = validateNowData(JSON.parse(readFileSync(new URL('../_data/now.json', import.meta.url), 'utf8')))
  const root = resolve(process.argv[2])
  const file = resolve(root, 'now/index.html')
  if (!lstatSync(resolve(root, 'now')).isDirectory() || !lstatSync(file).isFile() ||
      !lstatSync(resolve(root, '.nojekyll')).isFile() ||
      readFileSync(resolve(root, 'CNAME'), 'utf8').trim() !== 'katalepsara.com')
    throw Error('Expected a Katâlepsāra Pages checkout')
  const before = readFileSync(file, 'utf8')
  const next = updatePage(before, data)
  if (next !== before) writeFileSync(file, next)
}
