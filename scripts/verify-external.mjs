// Optional public GET/HEAD smoke tests. No browser state, authentication or submissions.
// Run after npm run release. The normal build and validator stay offline.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const page = (path) => readFileSync('release/' + path + '/index.html', 'utf8')
const map = page('map')
const wedding = page('wedding')
const now = page('now')
const dashboard = page('PhD_Dashboard')
const raw = 'https://raw.githubusercontent.com/mmccoy-01/pubmed/'
const dates = /^\d{4}-\d{2}-\d{2}$/

async function check(label, test) {
  try {
    const detail = await test()
    console.log('OK', label, detail || '')
  } catch (error) {
    console.error('FAIL', label, error.cause?.message || error.message)
    process.exitCode = 1
  }
}

async function request(url, method = 'GET') {
  const response = await fetch(url, { method, signal: AbortSignal.timeout(15000) })
  if (!response.ok) {
    await response.body?.cancel()
    throw new Error(response.status + ' ' + new URL(url).hostname)
  }
  return response
}

async function media(url, type, method = 'GET') {
  const response = await request(url, method)
  await response.body?.cancel()
  assert.match(response.headers.get('content-type') || '', type, new URL(url).pathname)
}

await check('CV', async () => {
  const url = 'https://katalepsara.com/cv/cv-mfm.pdf'
  assert.ok(map.includes('href="' + url + '"'))
  const pdf = await request(url)
  assert.match(pdf.headers.get('content-type') || '', /^application\/pdf/i)
  const bytes = Buffer.from(await pdf.arrayBuffer())
  assert.equal(bytes.subarray(0, 5).toString(), '%PDF-')
  assert.ok(bytes.subarray(-1024).includes('%%EOF'))
  return bytes.length + ' bytes'
})

await check('PhD dashboard', async () => {
  const listing = await request('https://api.github.com/repos/mmccoy-01/pubmed/contents/output?ref=main')
  const weeks = (await listing.json()).filter((entry) => entry.type === 'dir' && dates.test(entry.name))
  const week = weeks.map((entry) => entry.name).sort().at(-1)
  assert.ok(week, 'No published weeks')
  const digest = await request(raw + 'main/output/' + week + '/digest.json')
  assert.ok(Array.isArray((await digest.json()).records))
  const preview = dashboard.match(/<img src="(https:\/\/res\.cloudinary\.com\/[^"]+)"/)
  assert.ok(preview, 'Missing dashboard image')
  await media(preview[1], /^image\//, 'HEAD')
  return week
})

await check('Chemosciences', async () => {
  const source = raw + 'chemosciences-data/output/chemosciences/'
  const index = await request(source + 'index.json')
  const run = (await index.json()).runs[0]
  assert.match(run.id, dates)
  assert.equal(run.path, run.id + '/digest.json')
  const digest = await request(source + run.path)
  assert.ok(Array.isArray((await digest.json()).records))
  const graph = await request(source + 'network.json')
  assert.ok(Array.isArray((await graph.json()).nodes))
  return run.id
})

await check('Giscus and public discussion category', async () => {
  await media('https://giscus.app/client.js', /javascript/)
  await media('https://github.com/mmccoy-01/mmccoy-01.github.io/discussions/categories/comments', /text\/html/)
})

await check('Guest RSVP link', async () => {
  const link = wedding.match(/href="(https:\/\/docs\.google\.com\/forms\/d\/e\/[\w-]+\/viewform)"/)
  assert.ok(link && wedding.includes('src="' + link[1] + '?embedded=true"'), 'Missing matching fallback')
  const response = await request(link[1])
  assert.equal(new URL(response.url).hostname, 'docs.google.com')
  assert.match(await response.text(), /<title>[^<]*RSVP/i)
})

await check('Wedding trailer', async () => {
  const video = wedding.match(/src="(https:\/\/res\.cloudinary\.com\/[^"]+\.mp4)"/)
  assert.ok(video)
  await media(video[1], /^video\/mp4/, 'HEAD')
})

await check('Lulu print editions', async () => {
  const links = [...page('book').matchAll(/href="(https:\/\/www\.lulu\.com\/shop\/[^"]+)"/g)]
  assert.equal(links.length, 2)
  for (const [, url] of links) {
    const response = await request(url)
    assert.match(await response.text(), /<title[^>]*>Katâlepsāra/i)
  }
})

await check('Apple Music', async () => {
  const players = [...now.matchAll(/data-player="(https:\/\/embed\.music\.apple\.com\/[^"]+)"/g)]
  assert.ok(players.length && players.length === (now.match(/data-player=/g) || []).length)
  for (const [, url] of players) await media(url.replaceAll('&amp;', '&'), /text\/html/)
  return players.length + ' players'
})

console.log('Review Ko-fi in a regular browser. Login, message delivery, RSVP submission, playback and payment are untested.')
