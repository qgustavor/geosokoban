import { test } from 'node:test'
import assert from 'node:assert/strict'
import { solve } from '../src/core/solver.js'
import { initialState } from '../src/core/engine.js'
import { moveLowerBound, isMinimumMoves } from '../src/core/minimum-moves.js'

const board = {
  width: 5,
  height: 3,
  floors: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14],
  obstacles: [],
  player: 5,
  boxes: [{ id: 'a', country: 'A', position: 7 }],
  goals: [{ country: 'A', position: 9 }]
}

test('minimum moves includes walking, not just pushes', () => {
  const start = initialState(board)
  assert.equal(solve(board, start).cost, 2)
  const bound = moveLowerBound(solve(board, start, 100, { objective: 'moves' }))
  assert.equal(bound, 3)
  assert.equal(isMinimumMoves(true, 3, bound), true)
  assert.equal(isMinimumMoves(true, 4, bound), false)
  assert.equal(isMinimumMoves(false, 3, bound), false)
})

test('only a certified lower bound matching a finished run proves optimality', () => {
  assert.equal(moveLowerBound({ status: 'solved', cost: 2, objective: 'pushes', optimal: true }), null)
  assert.equal(moveLowerBound({ status: 'error' }), null)
  assert.equal(moveLowerBound({ status: 'budget-exceeded', objective: 'moves', lowerBound: 3 }), 3)
  assert.equal(isMinimumMoves(true, 3, null), false)
})
