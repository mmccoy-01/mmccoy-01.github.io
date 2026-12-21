import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { posts, authors } from '../scripts/site/content.mjs'
import { home, archive, map, essay, profile, current, contact, escape } from '../scripts/site/templates.mjs'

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

test('the featured essay is the only hero action and there is no manual motion control', () => {
  for (const html of [home(false), home(false, true), home(true)]) {
    const hero = html.match(/<section class="hero"[^]*?<\/section>/)[0]
    assert.equal((hero.match(/<a /g) || []).length, 1)
    assert.match(hero, />Read the essay /)
    assert.doesNotMatch(hero, /<button|href="#recent"|Browse all writing/)
    assert.doesNotMatch(html, /class="motion"|Pause motion|Play motion/)
    assert.match(html, /<section id="recent"/)
    assert.match(html, /name="color-scheme" content="dark"/)
    assert.doesNotMatch(html, /reading-theme|class="theme"|data-theme=/)
  }
})

test('all chapters offer bounded inline images and preserve the originals', () => {
  const chapters = JSON.parse(readFileSync('content/book/contents.json', 'utf8'))
  const files = readdirSync('content/book/previews')
  for (const { file } of chapters) {
    const html = readFileSync('content/book/' + file, 'utf8')
    for (const [, src, width, height] of html.matchAll(/<img src="\.\.\/images\/([^"]+)" width="(\d+)" height="(\d+)"/g)) {
      const original = statSync('content/book/images/' + src)
      assert.ok(width > 0 && height > 0 && width < 20000 && height < 20000, src)
      if (original.size < 600000 && width * height < 1800000) continue
      const stem = src.match(/(rId\d+)\./)[1]
      const choices = files.filter((name) => name.startsWith(stem + '-'))
      assert.ok(choices.length, src)
      for (const name of choices) {
        const bytes = statSync('content/book/previews/' + name).size
        assert.ok(bytes > 0 && bytes < original.size, name)
      }
    }
  }
})

test('contact form retains the live field names and a keyboard-safe spam trap', () => {
  assert.ok(contact.includes('method="post" action="https://formspree.io/f/mleyzkqk"'))
  for (const field of ['name', 'email', 'message']) {
    const input = contact.match(new RegExp('<(?:input|textarea) [^>]*name="' + field + '"[^>]*>'))?.[0]
    assert.ok(input && /\brequired\b/.test(input), field + ' should be required')
  }
  assert.match(contact, /name="_gotcha" tabindex="-1" autocomplete="off" aria-hidden="true"/)
})

test('guest RSVP has a direct link to the same form as the embed', () => {
  const html = readFileSync('content/invitation.html', 'utf8')
  const url = html.match(/src="(https:\/\/docs\.google\.com\/forms\/[^"]+\/viewform)\?embedded=true"/)?.[1]
  assert.ok(url && html.includes('href="' + url + '"'))
})

test('the PhD dashboard and CV stay accessible without the Compass dialog', () => {
  for (const html of [map, home(false, true)]) {
    assert.ok(html.includes('href="/PhD_Dashboard/"'))
    assert.ok(html.includes('href="https://katalepsara.com/cv/cv-mfm.pdf"'))
    assert.ok(!html.includes('/dashboard.css'))
    assert.ok(!html.includes('api.github.com'))
  }
})
