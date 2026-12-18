import { useCallback, useEffect, useRef } from "react"
import { ArrowDown, ArrowRight, ArrowUp } from "lucide-react"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { FeatureDetails } from "@/components/feature-details"
import { AuthenticateDemo } from "@/components/authenticate-demo"
import { SyncDemo } from "@/components/sync-demo"
import { CommandDemo } from "@/components/command-demo"
import { RecoverDemo } from "@/components/recover-demo"
import { useMediaQuery } from "@/hooks/use-media-query"
import { stepProgress, type PlaybackState } from "@/lib/playback"
import type { Chapter } from "@/content/chapters"

export function ChapterReader({
  chapter,
  active,
  compact,
  demoRef,
  playback,
  onSelectStep,
  onRead,
  onExploreRun,
}: {
  chapter: Chapter
  active: boolean
  compact: boolean
  demoRef: (node: HTMLDivElement | null) => void
  playback: PlaybackState
  onSelectStep: (step: number) => void
  onRead: () => void
  onExploreRun?: () => void
}) {
  const viewport = useRef<HTMLDivElement>(null)
  const returningToDemo = useRef(false)
  const wasPaused = useRef(playback.paused)
  const demo = useRef<HTMLDivElement>(null)
  const trackDemo = useCallback(
    (node: HTMLDivElement | null) => {
      demo.current = node
      demoRef(node)
    },
    [demoRef]
  )
  const overview = useRef<HTMLDivElement>(null)
  const overviewHeading = useRef<HTMLHeadingElement>(null)
  const article = useRef<HTMLElement>(null)
  const articleHeading = useRef<HTMLHeadingElement>(null)
  const reducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)")

  // Retained panels start at their overview whenever they become active.
  useEffect(() => {
    if (active && viewport.current) viewport.current.scrollTop = 0
  }, [active])

  // Only explicit Play should move the page. Reset the inner reader before
  // revealing the demo, since the page can also have scrolled past it.
  useEffect(() => {
    const resuming = wasPaused.current && !playback.paused
    wasPaused.current = playback.paused
    returningToDemo.current = false
    if (!active || !resuming) return
    const pane = viewport.current
    if (pane?.scrollTop) {
      returningToDemo.current = true
      pane.scrollTo({ top: 0, behavior: "instant" })
    }
    demo.current?.scrollIntoView({ block: "nearest", behavior: "instant" })
  }, [active, playback.paused])

  // On mobile the document owns scrolling. Pause when the article enters view,
  // including readers who reach it without using the jump control.
  useEffect(() => {
    if (!active || !compact) return
    const checkReading = () => {
      const bounds = article.current?.getBoundingClientRect()
      if (bounds && bounds.top < window.innerHeight * 0.65 && bounds.bottom > 0)
        onRead()
    }
    checkReading()
    window.addEventListener("scroll", checkReading, { passive: true })
    return () => window.removeEventListener("scroll", checkReading)
  }, [active, compact, onRead])

  function jump(toArticle: boolean) {
    onRead()
    const target = toArticle ? article.current : overview.current
    const heading = toArticle ? articleHeading.current : overviewHeading.current
    if (!target) return
    heading?.focus({ preventScroll: true })
    const behavior = reducedMotion ? "instant" : "smooth"
    if (compact) {
      window.scrollTo({
        top: window.scrollY + target.getBoundingClientRect().top,
        behavior,
      })
    } else if (viewport.current) {
      viewport.current.scrollTo({
        top:
          viewport.current.scrollTop +
          target.getBoundingClientRect().top -
          viewport.current.getBoundingClientRect().top,
        behavior,
      })
      viewport.current.scrollIntoView({ block: "start", behavior })
    }
  }

  const content = (
    <>
      <div
        className="chapter-overview"
        ref={overview}
        onPointerDown={(event) => {
          if (event.pointerType !== "touch") onRead()
        }}
        onPointerUp={(event) => {
          // Native scrolling cancels a touch pointer before pointerup.
          if (event.pointerType === "touch") onRead()
        }}
        onContextMenu={onRead}
      >
        <div className="chapter-heading">
          <p className="eyebrow text-muted-foreground">
            {chapter.number} / {chapter.label}
          </p>
          <h2 className="chapter-title" ref={overviewHeading} tabIndex={-1}>
            {chapter.title}
          </h2>
          <p className="chapter-description text-muted-foreground">
            {chapter.description}
          </p>
        </div>
        {active && (
          <div ref={trackDemo}>
            {chapter.id === "use" || chapter.id === "run" ? (
              <CommandDemo
                mode={chapter.id}
                index={playback.step}
                progress={stepProgress(playback)}
                onSelect={onSelectStep}
                paused={playback.paused}
              />
            ) : chapter.id === "authenticate" ? (
              <AuthenticateDemo />
            ) : chapter.id === "sync" ? (
              <SyncDemo />
            ) : (
              <RecoverDemo />
            )}
          </div>
        )}
        <div className="chapter-footer">
          <Button
            variant="detail"
            onClick={() => jump(true)}
            aria-controls={`details-${chapter.id}`}
          >
            <span className="inline-link">
              Go deeper <ArrowDown aria-hidden="true" />
            </span>
          </Button>
        </div>
      </div>
      <article
        className="chapter-article"
        id={`details-${chapter.id}`}
        ref={article}
        aria-labelledby={`details-heading-${chapter.id}`}
      >
        <div className="reading-toolbar">
          <Button variant="reading" onClick={() => jump(false)}>
            <ArrowUp aria-hidden="true" /> Back to overview
          </Button>
          <span className="eyebrow text-muted-foreground">
            {chapter.number} / {chapter.label}
          </span>
        </div>
        <div className="detail-copy">
          <h3
            className="detail-title"
            id={`details-heading-${chapter.id}`}
            ref={articleHeading}
            tabIndex={-1}
          >
            {chapter.detail}
          </h3>
          <FeatureDetails chapter={chapter} />
          {onExploreRun && (
            <Button variant="detail" onClick={onExploreRun} className="mt-6">
              <span className="inline-link">
                Explore Run <ArrowRight aria-hidden="true" />
              </span>
            </Button>
          )}
        </div>
      </article>
    </>
  )

  if (compact) return <div>{content}</div>
  return (
    <ScrollArea
      variant="chapter"
      viewportProps={{
        ref: viewport,
        "aria-label": `${chapter.label} overview and explanation`,
        role: "region",
        onScroll: (event) => {
          const pane = event.currentTarget
          if (!active) return
          if (returningToDemo.current) {
            // Chromium can deliver a final smooth-scroll delta after Play.
            if (pane.scrollTop > 0)
              pane.scrollTo({ top: 0, behavior: "instant" })
            else returningToDemo.current = false
          } else if (pane.scrollTop > 0) onRead()
        },
      }}
    >
      {content}
    </ScrollArea>
  )
}
