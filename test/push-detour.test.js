import { test } from 'node:test'
import assert from 'node:assert/strict'
import { certifiedPushCost, createDetourFeedback } from '../src/core/push-detour.js'

test('detour needs proven push costs, not an exhausted or move-optimal search', () => {
  assert.equal(certifiedPushCost({ status: 'solved', objective: 'pushes', cost: 12, optimal: true }), 12)
  assert.equal(certifiedPushCost({ status: 'solved', objective: 'moves', cost: 12, optimal: true }), null)
  assert.equal(certifiedPushCost({ status: 'budget-exceeded', objective: 'pushes', lowerBound: 20 }), null)
  assert.equal(certifiedPushCost({ status: 'unsolvable', objective: 'pushes' }), null)
})

test('detour threshold, warning priority, cooldown, and muted playback', () => {
  let clock = 0
  let count = 0
  let enabled = false
  const feedback = createDetourFeedback(() => {
    if (!enabled) return false
    count++
    return true
  }, () => clock)
  assert.equal(feedback.consider(2, 12, false), false)
  enabled = true
  assert.equal(feedback.consider(2, 11, false), false)
  assert.equal(feedback.consider(2, 12, true), false)
  assert.equal(feedback.consider(null, 12, false), false)
  assert.equal(feedback.consider(2, 12, false), true)
  clock = 9999
  assert.equal(feedback.consider(2, 20, false), false)
  clock = 10000
  assert.equal(feedback.consider(2, 12, false), true)
  feedback.reset()
  assert.equal(feedback.consider(2, 12, false), true)
  assert.equal(count, 3)
})
