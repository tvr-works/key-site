import { useCallback, useEffect, useReducer, useState } from "react"
import {
  advancePlayback,
  initialPlayback,
  chapterProgress,
} from "@/lib/playback"
import { useMediaQuery } from "@/hooks/use-media-query"

const visibleFraction = 0.5

export function useChapterPlayback() {
  const [demo, setDemo] = useState<HTMLDivElement | null>(null)
  const reducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)")
  const [inView, setInView] = useState(false)
  const [documentVisible, setDocumentVisible] = useState(false)
  const [state, dispatch] = useReducer(advancePlayback, initialPlayback)
  const pause = useCallback(() => dispatch({ type: "pause" }), [])
  const running = !state.paused && inView && documentVisible

  useEffect(() => {
    if (reducedMotion) pause()
  }, [reducedMotion, pause])

  useEffect(() => {
    const update = () =>
      setDocumentVisible(document.visibilityState === "visible")
    update()
    document.addEventListener("visibilitychange", update)
    return () => document.removeEventListener("visibilitychange", update)
  }, [])

  useEffect(() => {
    if (!demo) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        setInView(
          entry.isIntersecting && entry.intersectionRatio >= visibleFraction
        )
      },
      { threshold: visibleFraction }
    )
    observer.observe(demo)
    return () => {
      observer.disconnect()
      setInView(false)
    }
  }, [demo])

  useEffect(() => {
    if (!running) return
    let frame = 0
    let previous = performance.now()
    const tick = (now: number) => {
      const deltaMs = now - previous
      if (deltaMs >= 80) {
        // A blocked main thread must not fast-forward unseen chapters.
        dispatch({ type: "tick", deltaMs: Math.min(deltaMs, 250) })
        previous = now
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [running])

  return {
    demoRef: setDemo,
    state,
    running,
    pause,
    play: () => dispatch({ type: "play" }),
    select: (index: number) => dispatch({ type: "select", index }),
    selectStep: (step: number) => dispatch({ type: "selectStep", step }),
    progress: chapterProgress(state),
  }
}
