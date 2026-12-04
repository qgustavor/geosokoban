/** A proven lower bound plus a completed run at that bound certifies optimality. */
export function moveLowerBound (result) {
  if (result?.objective !== 'moves') return null
  const bound = result.status === 'solved' && result.optimal === true
    ? result.cost
    : result.status === 'budget-exceeded' ? result.lowerBound : null

  return Number.isSafeInteger(bound) && bound >= 0 ? bound : null
}

export function isMinimumMoves (solved, moves, bound) {
  return solved && bound !== null && moves === bound
}
