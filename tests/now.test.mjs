import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { parse } from 'yaml'
import { now } from '../scripts/site/content.mjs'
import { current } from '../scripts/site/templates.mjs'
import { updatePage } from '../automation/sync-now.mjs'

const shell = current.replace('</head>', '<link rel="canonical" href="https://katalepsara.com/now/"></head>')

test('Now refresh preserves the shell, escapes form input and is idempotent', () => {
  assert.equal(updatePage(shell, now), shell)
  const edited = structuredClone(now)
  edited.presently[0].text = 'Test $& <b> [A & B](https://example.com/books)'
  edited.screen[0].poster = '/assets/img/placeholder.png'
  edited.music.note = ''
  const page = updatePage(shell, edited)
  assert.ok(page.includes('Test $&amp; &lt;b&gt; <a href="https://example.com/books">A &amp; B</a>'))
  assert.ok(page.includes('src="/lotus.svg"'))
  assert.ok(!page.includes('<blockquote></blockquote>'))
  assert.equal(updatePage(page, edited), page)
  assert.equal(updatePage(page, now), shell)
  assert.throws(() => updatePage('<main>Not the Now page</main>', now))
})

test('Now data cannot redirect the Apple player or introduce an unsafe link', () => {
  const edited = structuredClone(now)
  edited.playlists[0].embed_url = 'https://example.com/'
  assert.throws(() => updatePage(shell, edited))
  const bad = structuredClone(now)
  bad.presently[0].url = 'javascript:void(0)'
  assert.throws(() => updatePage(shell, bad))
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
