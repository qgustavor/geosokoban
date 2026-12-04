import { computed, onUnmounted, ref, watch } from 'vue'
import { isSolved, initialState, replay } from '../core/engine.js'
import { isDefinitelyStuck } from '../core/solver.js'
import { makeHintPlan, hintOverlay, advanceHintPlan } from '../core/hints.js'
import { createHintCooldown } from '../core/hint-cooldown.js'
import { createWalkingSearch } from '../core/walking-search.js'
import { certifiedPushCost, createDetourFeedback } from '../core/push-detour.js'

function signature (level, state, search) {
  // Walking without moving a flag does not require another solvability search.
  // Keep flag identities as well as positions because each has its own destination.
  const levelId = level.id
  const flagPositions = state.boxes.map(box => `${box.id}:${box.position}`).join('|')

  return `${levelId}|${flagPositions}|${search(state, false).minimum}`
}

export function useAssistance (level, state, onAssisted, onDetour = () => false) {
  const stage = ref(0)
  const plan = ref(null)
  const busy = ref(false)
  const warning = ref(false)
  // Keep the episode across pending/limited rechecks, which do not prove recovery.
  const confirmedDeadlock = ref(false)
  const unavailable = ref(false)

  const cooldownSeconds = ref(0)
  const cooldown = createHintCooldown(seconds => {
    cooldownSeconds.value = seconds
  })

  // Explicit hints and silent deadlock checks have separate workers and budgets;
  // cancelling one must not cancel the other.
  let hintWorker = null
  let checkWorker = null
  let hintDeadline = null
  let checkDeadline = null
  let hintRevision = 0
  let checkRevision = 0
  let checksEnabled = false
  let walkingSearch = null
  let pushCost = null
  let detourRevision = 0
  let recovering = false
  const detour = createDetourFeedback(onDetour)

  function cancelHint () {
    // A queued worker reply may outlive termination. Invalidate its request first.
    hintRevision++
    hintWorker?.terminate()
    hintWorker = null
    clearTimeout(hintDeadline)
    busy.value = false
  }

  function clearHint () {
    // Hiding, moving, undoing and restarting clear the overlay, not the cooldown.
    cancelHint()
    stage.value = 0
    plan.value = null
    unavailable.value = false
  }

  function cancelCheck () {
    checkRevision++
    checkWorker?.terminate()
    checkWorker = null
    clearTimeout(checkDeadline)
  }

  function reveal () {
    if (!plan.value || stage.value >= 4) return

    // Revealing a clue counts as assistance; merely requesting a failed search does not.
    stage.value++
    onAssisted()
  }

  function reportCheck (status) {
    warning.value = status === 'unsolvable'
    if (status === 'unsolvable') confirmedDeadlock.value = true
    else if (status === 'solved') confirmedDeadlock.value = false
  }

  function acceptSolution (moves) {
    reportCheck('solved')
    plan.value = makeHintPlan(level.value, state.value, moves)
    busy.value = false

    if (plan.value) reveal()
    else unavailable.value = true
  }

  function request () {
    if (isSolved(level.value, state.value) || busy.value || stage.value >= 4) return
    if (!cooldown.tryStart()) return

    // Escalating an existing clue consumes the same cooldown as finding a new one.
    if (plan.value) {
      reveal()
      return
    }

    unavailable.value = false

    // A stored certificate is valid only for its exact starting position.
    // A different player position would change the walking steps even with identical flags.
    const initial = initialState(level.value)
    const isStartingPosition = state.value.player === initial.player &&
      state.value.boxes.every((box, index) => box.position === initial.boxes[index].position)

    if (isStartingPosition) {
      const verified = replay(level.value, level.value.solution)

      if (verified.valid && isSolved(level.value, verified.state)) {
        acceptSolution(level.value.solution)
        return
      }
    }

    cancelHint()
    busy.value = true
    const revision = hintRevision

    try {
      hintWorker = new Worker(new URL('../core/hint.worker.js', import.meta.url), { type: 'module' })
      hintWorker.onmessage = ({ data }) => {
        if (revision !== hintRevision) return

        cancelHint()

        // Only a completed unsolvability search warrants a deadlock warning.
        // Running out of work or time means a hint is unavailable, not that the puzzle is lost.
        if (data.status === 'solved') acceptSolution(data.moves)
        else if (data.status === 'unsolvable') reportCheck(data.status)
        else unavailable.value = true
      }
      hintWorker.onerror = () => {
        cancelHint()
        unavailable.value = true
      }

      // The state budget bounds search work; the separate timer bounds how long the UI waits.
      hintWorker.postMessage({ level: level.value, state: state.value, budget: 15000 })
      hintDeadline = setTimeout(() => {
        cancelHint()
        unavailable.value = true
      }, 5000)
    } catch {
      cancelHint()
      unavailable.value = true
    }
  }

  function recover (action) {
    // An undo of a restart can increase the counters, but is not a forward push.
    // Also suppress a pending cue if recovery happens before its worker replies.
    detourRevision++
    recovering = true
    try {
      return action()
    } finally {
      recovering = false
    }
  }

  function stopChecks () {
    checksEnabled = false
    cancelCheck()
    warning.value = false
    confirmedDeadlock.value = false
    pushCost = null
    walkingSearch = null
    detour.reset()
  }

  function beginChecks () {
    stopChecks()
    checksEnabled = true
    walkingSearch = createWalkingSearch(level.value, undefined, { reuseBuffers: true })
    checkSilently()
  }

  function checkSilently (previousCost = null) {
    cancelCheck()
    warning.value = false
    pushCost = null

    if (isSolved(level.value, state.value)) {
      reportCheck('solved')
      return
    }

    // Cheap, definite deadlocks need no worker; uncertain positions get a bounded search.
    if (isDefinitelyStuck(level.value, state.value)) {
      reportCheck('unsolvable')
      return
    }

    const revision = checkRevision
    const cueRevision = detourRevision
    const current = signature(level.value, state.value, walkingSearch)

    try {
      checkWorker = new Worker(new URL('../core/hint.worker.js', import.meta.url), { type: 'module' })
      checkWorker.onmessage = ({ data }) => {
        if (revision !== checkRevision) return
        if (current !== signature(level.value, state.value, walkingSearch)) return

        reportCheck(data.status)
        pushCost = certifiedPushCost(data)
        // Unknown/budget-limited positions cannot establish either a detour or solvability.
        if (cueRevision === detourRevision) detour.consider(previousCost, pushCost, warning.value)
        cancelCheck()
      }
      checkWorker.onerror = () => {
        if (revision === checkRevision) cancelCheck()
      }

      // Background checks get less work and time than requested hints, and fail silently.
      checkWorker.postMessage({ level: level.value, state: state.value, budget: 5000 })
      checkDeadline = setTimeout(cancelCheck, 2500)
    } catch {
      cancelCheck()
    }
  }

  // Observe each state replacement so multiple moves cannot skip a clue's next-step check.
  watch([level, state], ([nextLevel, next], [previousLevel, previous]) => {
    // Keep a clue only while the player follows its exact next move on the same board.
    // Undo, restart and deviations invalidate its remaining route.
    const advanced = nextLevel === previousLevel && plan.value
      ? advanceHintPlan(nextLevel, plan.value, stage.value, previous, next)
      : null

    if (advanced && !advanced.complete) plan.value = advanced
    else clearHint()

    if (nextLevel !== previousLevel) {
      // The session publishes the new level before its new state. The controller starts
      // the first check after both are ready, never against a half-replaced board.
      stopChecks()
    } else if (checksEnabled && next.boxes !== previous.boxes &&
      signature(nextLevel, next, walkingSearch) !== signature(previousLevel, previous, walkingSearch)) {
      const forwardPush = !recovering && next.moves === previous.moves + 1 && next.pushes === previous.pushes + 1
      checkSilently(forwardPush ? pushCost : null)
    }
  }, { flush: 'sync' })

  onUnmounted(() => {
    cooldown.dispose()
    cancelHint()
    stopChecks()
  })

  return {
    stage,
    plan,
    busy,
    warning,
    confirmedDeadlock,
    unavailable,
    cooldownSeconds,
    request,
    clearHint,
    beginChecks,
    recover,
    resumeChecks: () => {
      if (!checksEnabled) beginChecks()
    },
    stopChecks,
    overlay: computed(() => hintOverlay(plan.value, stage.value, state.value))
  }
}
