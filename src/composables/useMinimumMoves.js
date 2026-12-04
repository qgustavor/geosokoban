import { computed, onUnmounted, ref } from 'vue'
import { initialState } from '../core/engine.js'
import { moveLowerBound, isMinimumMoves } from '../core/minimum-moves.js'

// A start-position search is independent of hints and deadlock checks. It is
// never cancelled just because the player moves, and never counts as assistance.
export function useMinimumMoves (level, state, solved) {
  const bound = ref(null)
  let worker = null
  let deadline = null
  let revision = 0

  function stop () {
    revision++
    worker?.terminate()
    worker = null
    clearTimeout(deadline)
  }

  function start () {
    stop()
    bound.value = null
    const token = revision
    const board = level.value

    try {
      worker = new Worker(new URL('../core/hint.worker.js', import.meta.url), { type: 'module' })
      worker.onmessage = ({ data }) => {
        if (token !== revision || level.value !== board) return
        bound.value = moveLowerBound(data)
        stop()
      }
      worker.onerror = () => {
        if (token === revision) stop()
      }
      // Larger than a live check, but bounded in both memory/work and wall time.
      worker.postMessage({ level: board, state: initialState(board), budget: 80000, objective: 'moves' })
      deadline = setTimeout(stop, 5000)
    } catch {
      stop()
    }
  }

  onUnmounted(stop)

  return {
    start,
    stop,
    resume: () => {
      if (bound.value === null && !worker) start()
    },
    minimum: computed(() => isMinimumMoves(solved.value, state.value.moves, bound.value))
  }
}
