import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createAudioPlayer } from '../src/audio/player.js'

class FakeAudioContext {
  static current
  currentTime = 0
  state = 'running'
  destination = {}
  notes = []
  constructor () {
    FakeAudioContext.current = this
  }

  addEventListener () {}
  removeEventListener () {}
  close () {}
  createGain () {
    return {
      connect () {},
      disconnect () {},
      gain: {
        setValueAtTime () {},
        linearRampToValueAtTime () {},
        exponentialRampToValueAtTime () {},
        cancelScheduledValues () {},
        setTargetAtTime () {}
      }
    }
  }

  createOscillator () {
    const record = { starts: [], stops: [] }
    this.notes.push(record)
    return {
      connect () {},
      disconnect () {},
      frequency: { setValueAtTime () {}, exponentialRampToValueAtTime () {} },
      start (at) {
        record.starts.push(at)
      },
      stop (at) {
        record.stops.push(at)
      }
    }
  }
}

test('fast and slow wins play only the remaining notes; cancellation restores the full cue', async () => {
  const previous = globalThis.AudioContext
  globalThis.AudioContext = FakeAudioContext
  const player = createAudioPlayer({ music: false, sfx: true })
  try {
    await player.unlock()
    const context = FakeAudioContext.current
    assert.equal(player.play('near-complete'), true)
    assert.equal(player.play('near-complete'), false)
    context.currentTime = 0.05
    assert.equal(player.play('complete'), true)
    assert.equal(context.notes.length, 4)
    assert.deepEqual(context.notes.map(note => Number(note.starts[0].toFixed(3))), [0, 0.13, 0.26, 0.43])
    assert.equal(context.notes[0].stops.length, 1)
    player.stopEffects()
    context.notes = []
    context.currentTime = 2
    player.play('near-complete')
    context.currentTime = 4
    player.play('complete')
    assert.equal(context.notes[2].starts[0], 4)
    assert.equal(context.notes.length, 4)
    player.stopEffects()
    context.notes = []
    context.currentTime = 6
    player.play('near-complete')
    player.cancelPreview()
    player.play('complete')
    assert.equal(context.notes.length, 6)
    assert.equal(context.notes[0].stops.length, 2)
  } finally {
    player.dispose()
    globalThis.AudioContext = previous
  }
})

test('deadlock cue schedules two notes and respects the SFX toggle', async () => {
  const previous = globalThis.AudioContext
  globalThis.AudioContext = FakeAudioContext
  const player = createAudioPlayer({ music: false, sfx: true })
  try {
    await player.unlock()
    const context = FakeAudioContext.current
    assert.equal(player.play('deadlock'), true)
    assert.deepEqual(context.notes.map(note => note.starts[0]), [0, 0.13])
    player.configure({ sfx: false })
    assert.equal(player.play('deadlock'), false)
    assert.equal(context.notes.length, 2)
  } finally {
    player.dispose()
    globalThis.AudioContext = previous
  }
})
