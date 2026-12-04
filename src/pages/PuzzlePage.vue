<script setup>
import { useGameContext } from '../ui/game-context.js'
import PlayView from '../ui/PlayView.vue'

// The controller owns route loading; keep the pending page separate from a ready board.
const app = useGameContext()
</script>

<template>
  <PlayView
    v-if="app.activeCode && !app.failure"
    :game="app.session"
    :minimum-moves="app.minimumMoves"
    :help="app.help"
    :t="app.t"
    :name="app.name"
    :guidance="app.guidance"
    :revealed="app.revealed"
    :requested="app.requested"
    :panel-open="!!app.panel || !!app.storyScene"
    :reduced-motion="app.reducedMotion"
    :notice="app.notice"
    :fallback-text="app.fallbackText"
    :timer-text="app.timerText"
    :totals="app.totals"
    :story-finished="app.storyFinished"
    @transition="app.setBoardTransitioning"
    @home="app.home"
    @panel="app.showPanel"
    @key="app.key"
    @step="app.step"
    @input-mode="app.noteBoardInput"
    @undo="app.undo"
    @restart="app.restart"
    @inspect="app.inspect"
    @destination="app.selectDestination"
    @reveal="app.reveal"
    @next="app.nextPuzzle"
    @retry-puzzle="app.retryPuzzle"
    @share="app.share"
    @copy="app.copyText($event)"
    @dismiss-share="app.dismissShare"
  />
  <main v-else-if="!app.failure" class="route-pending" aria-live="polite">
    {{ app.t('preparing') }}
  </main>
</template>

<style scoped>
.route-pending {
  text-align: center;
  padding: 30px;
}
</style>
