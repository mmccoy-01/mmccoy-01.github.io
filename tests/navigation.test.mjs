import assert from 'node:assert/strict'
import test from 'node:test'
import { readingNavigation } from '../public/navigation.js'

test('a link to the current page never reloads it while sound is on', (t) => {
  const names = ['document', 'window', 'location']
  const before = names.map((name) => Object.getOwnPropertyDescriptor(globalThis, name))
  t.after(() => {
    names.forEach((name, i) => {
      if (before[i]) Object.defineProperty(globalThis, name, before[i])
      else delete globalThis[name]
    })
  })
  let click
  const scrolls = []
  const stub = (name, value) =>
    Object.defineProperty(globalThis, name, { value, configurable: true })
  stub('location', new URL('https://katalepsara.com/about/'))
  stub('window', { addEventListener() {}, scrollTo: (to) => scrolls.push(to) })
  stub('document', {
    body: { classList: { contains: () => false } },
    addEventListener: (type, listener) => (click = listener),
  })
  const sound = { active: true }
  readingNavigation(sound, () => {})

  function follow(href) {
    let prevented = false
    const link = { href, hasAttribute: () => false }
    click({ button: 0, target: { closest: () => link }, preventDefault: () => (prevented = true) })
    return prevented
  }
  assert.equal(follow('https://katalepsara.com/about/'), true)
  assert.deepEqual(scrolls, [{ top: 0 }])
  assert.equal(follow('https://katalepsara.com/about/#comments'), false, 'the browser jumps there')
  sound.active = false
  assert.equal(follow('https://katalepsara.com/about/'), false, 'silent pages reload as usual')
})
