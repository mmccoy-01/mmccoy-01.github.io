import { test } from 'node:test'
import assert from 'node:assert/strict'
import { frameBudget } from '../public/viewport.js'

test('touch screens start lighter and healthy 60 and 90 Hz displays both reach full detail', () => {
  for (const interval of [1000 / 60, 2000 / 90]) {
    const budget = frameBudget(true)
    assert.equal(budget.pixels, 1450000)
    for (let i = 0; i < 192; i++) budget.sample(interval)
    assert.equal(budget.pixels, 2100000)
  }
})

test('sustained slow frames reduce resolution promptly and require a steady recovery', () => {
  const budget = frameBudget(false)
  assert.equal(budget.pixels, 2100000)
  budget.sample(350)
  for (let i = 1; i < 24; i++) budget.sample(17)
  assert.equal(budget.pixels, 2100000)
  for (let i = 0; i < 24; i++) budget.sample(34)
  assert.ok(budget.pixels < 2100000)
  for (let i = 0; i < 24; i++) budget.sample(300)
  assert.equal(budget.pixels, 950000)
  for (let i = 0; i < 287; i++) assert.equal(budget.sample(17), false)
  assert.equal(budget.sample(17), true)
  assert.ok(budget.pixels > 950000)
})
