import { describe, expect, it } from "vitest"
import {
  advancePlayback,
  chapterProgress,
  stepProgress,
  initialPlayback,
  type PlaybackState,
} from "./playback"

function tick(state: PlaybackState, deltaMs: number) {
  return advancePlayback(state, { type: "tick", deltaMs })
}

describe("chapter playback", () => {
  it("gives each example its reading time before advancing and wrapping", () => {
    let state = initialPlayback
    const schedule = [[10, 6, 8, 8, 6, 6], [12, 8, 12, 8], [12], [20], [24]]
    for (const [index, seconds] of schedule.entries()) {
      const total = seconds.reduce((sum, duration) => sum + duration, 0)
      let elapsed = 0
      for (const [step, duration] of seconds.entries()) {
        const stepMs = duration * 1000
        expect(state).toEqual({ index, step, elapsedMs: 0, paused: false })
        expect(chapterProgress(state)).toBeCloseTo(elapsed / total)
        expect(stepProgress(state)).toBe(0)
        state = tick(state, stepMs / 2)
        expect(stepProgress(state)).toBe(0.5)
        expect(chapterProgress(state)).toBeCloseTo(
          (elapsed + duration / 2) / total
        )
        state = tick(state, stepMs / 2 - 1)
        expect(state).toMatchObject({ index, step })
        elapsed += duration
        expect(chapterProgress(state)).toBeCloseTo(elapsed / total)
        state = tick(state, 1)
      }
    }
    expect(state).toEqual(initialPlayback)
  })

  it("never skips an example after a blocked frame", () => {
    expect(tick(initialPlayback, 100_000)).toEqual({
      ...initialPlayback,
      step: 1,
    })
  })

  it("preserves the current example and its remaining time when paused", () => {
    const timed = tick(tick(initialPlayback, 10_000), 4000)
    const paused = advancePlayback(timed, { type: "pause" })
    expect(tick(paused, 20_000)).toBe(paused)
    const resumed = advancePlayback(paused, { type: "play" })
    expect(tick(resumed, 1999).step).toBe(1)
    expect(tick(resumed, 2000).step).toBe(2)
  })

  it("pauses on a manual example and gives it a full interval on Play", () => {
    const selected = advancePlayback(tick(initialPlayback, 6000), {
      type: "selectStep",
      step: 5,
    })
    expect(selected).toEqual({ index: 0, step: 5, elapsedMs: 0, paused: true })
    expect(chapterProgress(selected)).toBeCloseTo(38 / 44)
    expect(tick(selected, 20_000)).toBe(selected)
    const resumed = advancePlayback(selected, { type: "play" })
    expect(tick(resumed, 5999).step).toBe(5)
    expect(tick(resumed, 6000)).toEqual({ ...initialPlayback, index: 1 })
  })

  it.each([0, 1, 2])(
    "selecting chapter %i resets its presentation and pauses",
    (index) => {
      const timed = tick(tick(initialPlayback, 10_000), 4000)
      expect(advancePlayback(timed, { type: "select", index })).toEqual({
        ...initialPlayback,
        index,
        paused: true,
      })
    }
  )

  it("rejects invalid selections and clock values", () => {
    for (const index of [-1, 5, 1.5, NaN]) {
      expect(advancePlayback(initialPlayback, { type: "select", index })).toBe(
        initialPlayback
      )
    }
    for (const step of [-1, 6, 1.5, NaN]) {
      expect(
        advancePlayback(initialPlayback, { type: "selectStep", step })
      ).toBe(initialPlayback)
    }
    for (const deltaMs of [-1, 0, Infinity, NaN]) {
      expect(tick(initialPlayback, deltaMs)).toBe(initialPlayback)
    }
  })
})
