export const DETOUR_PUSHES = 10
export const DETOUR_COOLDOWN_MS = 10000

export function certifiedPushCost (result) {
  return result?.status === 'solved' && result.objective === 'pushes' && result.optimal === true &&
    Number.isSafeInteger(result.cost) && result.cost >= 0
    ? result.cost
    : null
}

export function isLargePushDetour (before, after) {
  return before !== null && after !== null && after - before >= DETOUR_PUSHES
}

/** Start the cooldown only if a cue really played (e.g. not muted or hidden). */
export function createDetourFeedback (play, now = () => performance.now()) {
  let last = -Infinity
  return {
    consider (before, after, warning) {
      const time = now()
      if (warning || !isLargePushDetour(before, after) || time - last < DETOUR_COOLDOWN_MS) return false
      if (!play()) return false
      last = time
      return true
    },
    reset () {
      last = -Infinity
    }
  }
}
