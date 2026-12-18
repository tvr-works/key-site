import { chapters } from "@/content/chapters"
import { runExamples, useExamples } from "@/content/command-walkthrough"

function chapterTiming(durations: number[]) {
  let totalMs = 0
  const steps = durations.map((durationMs) => {
    const startMs = totalMs
    totalMs += durationMs
    return { startMs, durationMs }
  })
  return { steps, totalMs }
}

const timing = {
  use: chapterTiming(useExamples.map((example) => example.durationMs)),
  run: chapterTiming(runExamples.map((example) => example.durationMs)),
  authenticate: chapterTiming([12_000]),
  sync: chapterTiming([20_000]),
  recover: chapterTiming([24_000]),
}

export interface PlaybackState {
  index: number
  step: number
  elapsedMs: number
  paused: boolean
}

export type PlaybackEvent =
  | { type: "select"; index: number }
  | { type: "selectStep"; step: number }
  | { type: "pause" }
  | { type: "play" }
  | { type: "tick"; deltaMs: number }

export const initialPlayback: PlaybackState = {
  index: 0,
  step: 0,
  elapsedMs: 0,
  paused: false,
}

export function stepProgress(state: PlaybackState) {
  const { steps } = timing[chapters[state.index].id]
  return state.elapsedMs / steps[state.step].durationMs
}

export function chapterProgress(state: PlaybackState) {
  const { steps, totalMs } = timing[chapters[state.index].id]
  return (steps[state.step].startMs + state.elapsedMs) / totalMs
}

// The hook only delivers ticks while the experience is visible and running.
export function advancePlayback(
  state: PlaybackState,
  event: PlaybackEvent
): PlaybackState {
  const { steps } = timing[chapters[state.index].id]
  switch (event.type) {
    case "select":
      if (!Number.isInteger(event.index) || !chapters[event.index]) return state
      return { ...initialPlayback, index: event.index, paused: true }
    case "selectStep":
      if (
        !Number.isInteger(event.step) ||
        event.step < 0 ||
        event.step >= steps.length
      )
        return state
      return { ...state, step: event.step, elapsedMs: 0, paused: true }
    case "pause":
      return state.paused ? state : { ...state, paused: true }
    case "play":
      return state.paused ? { ...state, paused: false } : state
    case "tick": {
      if (
        state.paused ||
        !Number.isFinite(event.deltaMs) ||
        event.deltaMs <= 0
      ) {
        return state
      }
      const elapsedMs = state.elapsedMs + event.deltaMs
      if (elapsedMs < steps[state.step].durationMs)
        return { ...state, elapsedMs }

      // Start each example with its full reading time, even after a late frame.
      if (state.step + 1 < steps.length)
        return { ...state, step: state.step + 1, elapsedMs: 0 }
      return { ...initialPlayback, index: (state.index + 1) % chapters.length }
    }
  }
}
