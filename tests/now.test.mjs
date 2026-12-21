import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { parse } from 'yaml'
import { now } from '../scripts/site/content.mjs'
import { current } from '../scripts/site/templates.mjs'
import { renderNow } from '../scripts/site/render-now.mjs'

test('the full Now page includes the renderer and safely displays edited form input', () => {
  assert.ok(current.includes(renderNow(now)))
  const edited = structuredClone(now)
  edited.presently[0].text = 'Test $& <b> [A & B](https://example.com/books)'
  edited.screen[0].poster = '/assets/img/placeholder.png'
  edited.music.note = ''
  const page = renderNow(edited)
  assert.ok(page.includes('Test $&amp; &lt;b&gt; <a href="https://example.com/books">A &amp; B</a>'))
  assert.ok(page.includes('src="/lotus.svg"'))
  assert.ok(!page.includes('<blockquote></blockquote>'))
})

test('Now data cannot redirect the Apple player or introduce an unsafe link', () => {
  const edited = structuredClone(now)
  edited.playlists[0].embed_url = 'https://example.com/'
  assert.throws(() => renderNow(edited))
  const bad = structuredClone(now)
  bad.presently[0].url = 'javascript:void(0)'
  assert.throws(() => renderNow(bad))
})

test('the form opens a draft and publishing builds only main', () => {
  const form = parse(readFileSync('.github/workflows/apply-now-update.yml', 'utf8'))
  const draft = form.jobs.update.steps.find((step) => step.id === 'pull-request').run
  assert.match(draft, /gh pr create --draft/)
  assert.match(draft, /--assignee/)
  assert.doesNotMatch(draft, /gh pr merge/)
  const pages = parse(readFileSync('.github/workflows/deploy-pages.yml', 'utf8'))
  assert.deepEqual(pages.on.push.branches, ['main'])
  assert.equal(pages.jobs.build.steps.at(-1).with.path, 'release')
  assert.equal(pages.jobs.deploy.needs, 'build')
})
