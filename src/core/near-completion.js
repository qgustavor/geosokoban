import { DIRECTIONS, isSolved, move, walkable } from './engine.js'

export const NEAR_COMPLETE_MOVES = 3

/** A tiny depth-bounded search proves a short legal finish, without a worker race. */
export function nearCompletion (level, state, limit = NEAR_COMPLETE_MOVES) {
  // A flag must travel at least its Manhattan distance; skip even the tiny
  // search on boards that still need more than the allowed number of pushes.
  const minimumPushes = level.goals.reduce((sum, goal) => {
    const box = state.boxes.find(box => box.country === goal.country)
    if (!box) return Infinity
    return sum + Math.abs(box.position % level.width - goal.position % level.width) +
      Math.abs(Math.floor(box.position / level.width) - Math.floor(goal.position / level.width))
  }, 0)
  if (minimumPushes > limit) return false

  const floor = walkable(level)
  const seen = new Set()
  const queue = [{ state, depth: 0 }]

  for (let index = 0; index < queue.length; index++) {
    const { state: current, depth } = queue[index]
    const key = `${current.player}|${current.boxes.map(box => box.position).join(',')}`
    if (seen.has(key)) continue
    seen.add(key)
    if (isSolved(level, current)) return true
    if (depth >= limit) continue

    for (const direction of DIRECTIONS) {
      const next = move(level, current, direction, floor)
      if (next !== current) queue.push({ state: next, depth: depth + 1 })
    }
  }

  return false
}
