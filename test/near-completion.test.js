import { test } from 'node:test'
import assert from 'node:assert/strict'
import { nearCompletion } from '../src/core/near-completion.js'
import { initialState, move } from '../src/core/engine.js'

const board = {
  width: 6,
  height: 3,
  floors: Array.from({ length: 18 }, (_, index) => index),
  obstacles: [],
  player: 6,
  boxes: [{ id: 'a', country: 'A', position: 9 }],
  goals: [{ country: 'A', position: 11 }]
}

test('preview uses actual legal moves including the approach walk', () => {
  const start = initialState(board)
  assert.equal(nearCompletion(board, start), false)
  assert.equal(nearCompletion(board, move(board, start, 'right')), true)
  assert.equal(nearCompletion({ ...board, obstacles: [8, 14, 2] }, start), false)
})
