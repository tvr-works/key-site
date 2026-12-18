import { Pause, Play } from "lucide-react"
import { useEffect, useRef, type CSSProperties } from "react"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { chapters } from "@/content/chapters"
import { useChapterPlayback } from "@/hooks/use-chapter-playback"
import { useMediaQuery } from "@/hooks/use-media-query"
import { ChapterReader } from "@/components/chapter-reader"

export function ChapterExplorer() {
  const { demoRef, state, pause, play, select, selectStep, progress } =
    useChapterPlayback()
  const compact = useMediaQuery("(max-width: 767px)")
  const current = chapters[state.index]
  const railRef = useRef<HTMLDivElement>(null)
  const tabList = useRef<HTMLDivElement>(null)
  const runTab = useRef<HTMLButtonElement>(null)

  // Keep playback and keyboard selection visible without scrolling the page.
  useEffect(() => {
    const list = tabList.current
    if (!compact || !list) return
    const tab = list.children[state.index]
    const reveal = () => {
      const bounds = list.getBoundingClientRect()
      const selected = tab.getBoundingClientRect()
      if (selected.left < bounds.left)
        list.scrollLeft += selected.left - bounds.left
      if (selected.right > bounds.right)
        list.scrollLeft += selected.right - bounds.right
    }
    reveal()
    const observer = new ResizeObserver(reveal)
    observer.observe(list)
    return () => observer.disconnect()
  }, [compact, state.index])

  function exploreRun() {
    select(chapters.findIndex((chapter) => chapter.id === "run"))
    runTab.current?.focus({ preventScroll: true })
    railRef.current?.scrollIntoView({ block: "start" })
  }

  return (
    <section
      id="explore"
      className="chapter-section border-y border-border"
      aria-label="Explore Key"
      aria-roledescription="carousel"
      onFocusCapture={(event) => {
        // The explicit playback control remains operable while focused.
        if (!(event.target as HTMLElement).closest("[data-playback-toggle]"))
          pause()
      }}
    >
      <Tabs
        value={current.id}
        orientation={compact ? "horizontal" : "vertical"}
        onValueChange={(value) =>
          select(chapters.findIndex((chapter) => chapter.id === value))
        }
        variant="chapter"
      >
        <div className="chapter-rail" ref={railRef}>
          <TabsList
            ref={tabList}
            activateOnFocus
            variant="chapter"
            aria-label="Feature chapters"
          >
            {chapters.map((chapter, index) => (
              <TabsTrigger
                ref={chapter.id === "run" ? runTab : undefined}
                key={chapter.id}
                value={chapter.id}
                variant="chapter"
                onClick={() => select(index)}
              >
                <span className="chapter-tab-number">{chapter.number}</span>
                <span>{chapter.label}</span>
                <span className="chapter-progress" aria-hidden="true">
                  <span
                    style={
                      {
                        "--chapter-progress":
                          index === state.index ? progress : 0,
                      } as CSSProperties
                    }
                  />
                </span>
              </TabsTrigger>
            ))}
          </TabsList>
          <div className="playback-controls">
            <Button
              data-playback-toggle=""
              variant="playback"
              onClick={state.paused ? play : pause}
              aria-label={state.paused ? "Play chapters" : "Pause chapters"}
            >
              <span className="playback-icon">
                {state.paused ? (
                  <Play aria-hidden="true" />
                ) : (
                  <Pause aria-hidden="true" />
                )}
              </span>
              {state.paused ? "Play" : "Pause"}
            </Button>
            <span
              className="mobile-page-count eyebrow text-muted-foreground"
              aria-hidden="true"
            >
              {current.number} / {String(chapters.length).padStart(2, "0")}
            </span>
          </div>
        </div>
        <div className="chapter-stage">
          {chapters.map((chapter) => (
            <TabsContent
              key={chapter.id}
              value={chapter.id}
              variant="chapter"
              keepMounted
            >
              <ChapterReader
                chapter={chapter}
                active={current.id === chapter.id}
                compact={compact}
                demoRef={demoRef}
                playback={state}
                onSelectStep={selectStep}
                onRead={pause}
                onExploreRun={chapter.id === "use" ? exploreRun : undefined}
              />
            </TabsContent>
          ))}
        </div>
      </Tabs>
    </section>
  )
}
