import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { posts, authors } from './content.mjs'
import { archive, map, essay, profile, current, escape } from './templates.mjs'

test('eight distinct Compass headings and direct invitation', () => {
  assert.equal((map.match(/data-direction=/g) || []).length, 8)
  assert.equal(new Set([...map.matchAll(/href="([^"]+)" style="left:/g)].map((m) => m[1])).size, 8)
  assert.match(map, /href="\/wedding\/"/)
  assert.doesNotMatch(map.match(/<header>[^]*?<\/header>/)[0], />Writing</)
  assert.match(readFileSync('content/invitation.html', 'utf8'), /id="welcome-section"/)
})
test('each essay links back to the correct author and each profile has their writing', () => {
  const library = archive()
  for (const [i, p] of posts.entries()) {
    const page = essay(p, i)
    assert.ok(page.includes('href="/authors/' + authors[p.author].slug + '/"'))
    assert.ok(profile(p.author).includes('href="' + p.url + '"'))
    assert.ok(library.includes('href="' + p.url + '"'))
    if (p.subtitle) assert.ok(page.includes(escape(p.subtitle)))
    assert.ok(!('tags' in p) && !('category' in p))
    assert.match(page, /class="giscus"/)
    assert.doesNotMatch(page, /giscus\.app\/client\.js/)
  }
})
test('Now has in-page navigation and loads music players on demand', () => {
  for (const id of ['workshop', 'on-screen', 'rotation']) {
    assert.ok(current.includes('href="#' + id + '"'))
    assert.ok(current.includes('id="' + id + '"'))
  }
  assert.match(current, /data-player=/)
  assert.doesNotMatch(current, /<iframe/)
})
