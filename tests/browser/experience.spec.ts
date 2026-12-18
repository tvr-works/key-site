import { AxeBuilder } from "@axe-core/playwright"
import type { Locator } from "@playwright/test"
import { test, expect } from "./fixtures"
import { chapters, installCommand } from "../../src/content/chapters"
import {
  useExamples,
  runExamples,
  runCommand,
} from "../../src/content/command-walkthrough"

test("hydrates all articles and keeps chapter navigation and reading positions usable", async ({
  page,
}) => {
  const response = await page.goto("/")
  const html = await response!.text()
  for (const chapter of chapters)
    expect(html).toContain(`id="details-${chapter.id}"`)
  await expect(page).toHaveTitle(
    "Key — CLI password and secret manager for macOS"
  )
  await expect(
    page.getByRole("button", { name: "Play chapters" })
  ).toBeVisible()
  await expect(page.locator("vite-error-overlay")).toHaveCount(0)
  for (const chapter of chapters) {
    await page
      .getByRole("tab", {
        name: new RegExp(`${chapter.number}\\s*${chapter.label}`),
      })
      .click()
    await expect(page.locator(".chapter-panel:not([hidden])")).toHaveCount(1)
    await expect(page.locator("article")).toHaveCount(chapters.length)
    await expect(
      page.getByRole("article", { name: chapter.detail, exact: true })
    ).toBeVisible()
    await expect(
      page.locator(".command-demo, .auth-demo, .sync-demo, .recover-demo")
    ).toHaveCount(1)
    await page.getByRole("button", { name: "Go deeper" }).click()
    const article = page.getByRole("heading", {
      name: chapter.detail,
      exact: true,
    })
    await expect(article).toBeFocused()
    await expect(article).toBeInViewport()
    await page.getByRole("button", { name: "Back to overview" }).click()
    const overview = page.getByRole("heading", {
      name: chapter.title.replace("\n", " "),
      exact: true,
    })
    await expect(overview).toBeFocused()
    await expect(overview).toBeInViewport()
  }
  await page.getByRole("tab", { name: /01\s*Use/ }).click()
  for (const [index, command] of useExamples.entries()) {
    const button = page.getByRole("button", {
      name: `0${index + 1} ${command.label}`,
      exact: true,
    })
    await button.click()
    await expect(button).toHaveAttribute("aria-pressed", "true")
    await expect(page.locator(".demo-command code")).toHaveText(command.command)
  }
  await page.getByRole("button", { name: "Go deeper" }).click()
  await page.getByRole("button", { name: "Explore Run" }).click()
  await expect(page.getByRole("tab", { name: /02\s*Run/ })).toBeFocused()
  await expect(
    page.getByRole("heading", { name: chapters[1].title, exact: true })
  ).toBeInViewport()
  for (const [index, example] of runExamples.entries()) {
    const button = page.getByRole("button", {
      name: `0${index + 1} ${example.label}`,
      exact: true,
    })
    await button.click()
    await expect(button).toHaveAttribute("aria-pressed", "true")
    await expect(page.locator(".demo-command code")).toHaveText(
      runCommand(example)
    )
    await expect(page.getByRole("cell")).toHaveCount(
      example.mappings.length * 2
    )
  }
  await page.getByRole("tab", { name: /03\s*Authenticate/ }).click()
  await page.getByRole("tab", { name: /02\s*Run/ }).click()
  await expect(page.getByRole("button", { name: "01 Build" })).toHaveAttribute(
    "aria-pressed",
    "true"
  )
  await page.getByRole("tab", { name: /01\s*Use/ }).click()
  await expect(
    page.getByRole("button", { name: "01 Add", exact: true })
  ).toHaveAttribute("aria-pressed", "true")
  const pane = page.getByRole("region", {
    name: "Use overview and explanation",
  })
  if (await pane.count())
    expect(await pane.evaluate((element) => element.scrollTop)).toBe(0)
})

test("keyboard orientation follows the actual viewport and reduced motion starts paused", async ({
  page,
}) => {
  await page.goto("/")
  const compact = (page.viewportSize()?.width || 0) < 768
  const use = page.getByRole("tab", { name: /01\s*Use/ })
  await use.focus()
  await page.keyboard.press(compact ? "ArrowRight" : "ArrowDown")
  const next = page.getByRole("tab", { name: /02\s*Run/ })
  await expect(next).toBeFocused()
  await expect(next).toHaveAttribute("aria-selected", "true")
  await expect(
    page.getByRole("button", { name: "Play chapters" })
  ).toBeVisible()
  expect(
    await page.evaluate(
      () => matchMedia("(prefers-reduced-motion: reduce)").matches
    )
  ).toBe(true)
})

test("copies the real installation command through the browser clipboard", async ({
  page,
  context,
  browserName,
}) => {
  if (browserName === "chromium")
    await context.grantPermissions(["clipboard-read", "clipboard-write"])
  await page.goto("/")
  await page.getByRole("button", { name: "Copy install commands" }).click()
  await expect(page.getByRole("status")).toHaveText("Copied to clipboard.")
  if (browserName === "chromium")
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      installCommand
    )
})

test("clipboard denial leaves selectable commands and explains the fallback", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: () => Promise.reject(new Error("Denied")) },
    })
  })
  await page.goto("/")
  await page.getByRole("button", { name: "Copy install commands" }).click()
  await expect(page.getByRole("status")).toHaveText(
    "Select the commands above to copy them manually."
  )
  await expect(page.locator(".install-code")).toHaveText(installCommand)
})

test("chapters reflow across the mobile boundary without horizontal overflow", async ({
  page,
}) => {
  await page.goto("/")
  for (const width of [320, 390, 767, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    await page.evaluate(() => document.fonts.ready)
    for (const chapter of chapters) {
      await page
        .getByRole("tab", {
          name: new RegExp(`${chapter.number}\\s*${chapter.label}`),
        })
        .click()
      await expect(page.locator(".chapter-panel:not([hidden])")).toHaveCount(1)
      await expect(page.getByRole("tab", { selected: true })).toBeInViewport({
        ratio: 0.98,
      })
      if (chapter.id === "run") {
        await page.getByRole("button", { name: "03 Test" }).click()
        await expect(
          page.getByRole("cell", { name: "DATABASE_URL" })
        ).toBeVisible()
        expect(
          await page
            .locator(".demo-terminal")
            .evaluate(
              (el) =>
                el.scrollWidth <= el.clientWidth &&
                el.scrollHeight <= el.clientHeight
            )
        ).toBe(true)
      }
      await expect(
        page.getByRole("button", { name: "Go deeper" })
      ).toBeVisible()
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth
        ),
        `${width}px ${chapter.label}`
      ).toBe(true)
    }
  }
})

test("phone layouts keep both example rows and the sync explanation in view", async ({
  page,
}) => {
  await page.goto("/#explore")
  await page.evaluate(() => document.fonts.ready)
  for (const [width, height] of [
    [320, 740],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height })
    await page
      .locator("#explore")
      .evaluate((el) => el.scrollIntoView({ block: "start" }))
    for (const name of [/01\s*Use/, /02\s*Run/, /04\s*Sync/]) {
      await page.getByRole("tab", { name }).click()
      await expect(page.locator(".chapter-panel:not([hidden])")).toHaveCount(1)
      await expect(page.getByRole("figure")).toBeInViewport({ ratio: 1 })
    }
  }
})

test("rendered chapters and their articles pass accessibility rules including contrast", async ({
  page,
}) => {
  await page.goto("/")
  for (const chapter of chapters) {
    await page
      .getByRole("tab", {
        name: new RegExp(`${chapter.number}\\s*${chapter.label}`),
      })
      .click()
    await expect(page.locator(".chapter-panel:not([hidden])")).toHaveCount(1)
    const result = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "best-practice"])
      .analyze()
    expect(result.violations).toEqual([])
  }
})

function stepFill(step: Locator) {
  return step.evaluate(
    (el) => new DOMMatrix(getComputedStyle(el, "::after").transform).a
  )
}

test.describe("normal motion and real observers", () => {
  test.use({ reducedMotion: "no-preference" })
  test("Play returns from a desktop article and resumes the selected example", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto("/#explore")
    const pipe = page.getByRole("button", { name: "04 Pipe" })
    const progress = () => stepFill(pipe)
    const play = page.getByRole("button", { name: "Play chapters" })
    await pipe.click()
    await play.click()
    await expect.poll(progress).toBeGreaterThan(0.08)
    await page.getByRole("button", { name: "Go deeper" }).click()
    const demo = page.getByRole("figure")
    await expect(demo).not.toBeInViewport()
    const paused = await progress()
    await play.click()
    await expect(demo).toBeInViewport({ ratio: 1 })
    await expect(pipe).toHaveAttribute("aria-pressed", "true")
    expect(await progress()).toBeGreaterThanOrEqual(paused)
    await expect.poll(progress).toBeGreaterThan(paused)

    // Reading manually must still pause after Play interrupts a jump.
    const pane = page.getByRole("region", {
      name: "Use overview and explanation",
    })
    await pane.evaluate((el) =>
      el.scrollTo({ top: el.scrollHeight, behavior: "instant" })
    )
    await expect(play).toBeVisible()
    const atEnd = await progress()
    await play.click()
    await expect(pane).toHaveJSProperty("scrollTop", 0)
    await expect.poll(progress).toBeGreaterThan(atEnd)
  })

  for (const viewport of [
    { width: 844, height: 390 },
    { width: 1280, height: 720 },
  ]) {
    test(`Play reveals Run after the page and article both scroll at ${viewport.width}px`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport)
      await page.goto("/#explore")
      await page.getByRole("tab", { name: /02\s*Run/ }).click()
      const example = page.getByRole("button", { name: "03 Test" })
      const play = page.getByRole("button", { name: "Play chapters" })
      const demo = page.getByRole("figure")
      await example.click()
      await page.getByRole("button", { name: "Go deeper" }).click()
      await expect(
        page.getByRole("heading", { name: chapters[1].detail, exact: true })
      ).toBeInViewport()

      // Leave Play visible near the top, with the overview above the window.
      await play.evaluate((el) =>
        window.scrollBy({
          top: el.getBoundingClientRect().top - 90,
          behavior: "instant",
        })
      )
      await expect(play).toBeInViewport({ ratio: 1 })
      await expect(demo).not.toBeInViewport()
      await play.click()
      await expect(demo).toBeInViewport({ ratio: 1 })
      await expect(example).toHaveAttribute("aria-pressed", "true")
      await expect.poll(() => stepFill(example)).toBeGreaterThan(0)
    })
  }

  test("on phones Add waits for the demo and keeps playing past the chapter tabs", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto("/")
    const rail = page.locator(".chapter-rail")
    const demo = page.getByRole("figure")
    const add = page.getByRole("button", { name: "01 Add" })
    const fill = () => stepFill(add)
    await expect(rail).toBeInViewport({ ratio: 0.25 })
    await expect(demo).not.toBeInViewport()
    // Give the real observer and animation clock time to run on the hero.
    await page.waitForTimeout(400)
    expect(await fill()).toBe(0)
    await rail.evaluate((el) =>
      window.scrollBy({
        top: el.getBoundingClientRect().bottom + 1,
        behavior: "instant",
      })
    )
    await expect(rail).not.toBeInViewport()
    await expect(demo).toBeInViewport({ ratio: 1 })
    await expect.poll(fill).toBeGreaterThan(0.05)
    await expect(add).toHaveAttribute("aria-pressed", "true")
  })

  test("plays only with the demo in view and brings a smooth-scrolled article onscreen", async ({
    page,
  }) => {
    await page.goto("/")
    const use = page.getByRole("tab", { name: /01\s*Use/ })
    const demo = page.getByRole("figure")
    await expect(use).toHaveAttribute("aria-selected", "true")
    await page
      .locator("#explore")
      .evaluate((el) =>
        el.scrollIntoView({ block: "start", behavior: "instant" })
      )
    const activeStep = page.locator('.demo-step[aria-pressed="true"]')
    const fill = () => stepFill(activeStep)
    await expect.poll(fill).toBeGreaterThan(0.05)
    await page.getByRole("button", { name: "Pause chapters" }).click()
    const paused = await fill()
    expect(paused).toBeLessThan(1)
    await page.waitForTimeout(300)
    expect(await fill()).toBe(paused)
    await page.getByRole("button", { name: "Play chapters" }).click()
    await expect(page.getByRole("button", { name: "02 Copy" })).toHaveAttribute(
      "aria-pressed",
      "true",
      { timeout: 14_000 }
    )
    await expect(use).toHaveAttribute("aria-selected", "true")
    await page.getByRole("button", { name: "06 Get" }).click()
    await expect(page.getByRole("button", { name: "06 Get" })).toHaveAttribute(
      "aria-pressed",
      "true"
    )
    await expect(page.locator(".demo-command code")).toHaveText(
      "key get github/token"
    )
    expect(await fill()).toBe(0)
    await page.getByRole("button", { name: "Play chapters" }).click()
    await expect(page.getByRole("tab", { name: /02\s*Run/ })).toHaveAttribute(
      "aria-selected",
      "true",
      { timeout: 18_000 }
    )
    await expect(
      page.getByRole("button", { name: "01 Build" })
    ).toHaveAttribute("aria-pressed", "true")
    await expect(page.locator(".demo-command code")).toHaveText(
      "key run --env GITHUB_TOKEN=github/token -- ./build.sh"
    )
    await expect.poll(fill).toBeGreaterThan(0)
    if ((page.viewportSize()?.width || 0) < 768)
      await page.locator("#install").scrollIntoViewIfNeeded()
    else
      await page.evaluate(() =>
        window.scrollTo({ top: 0, behavior: "instant" })
      )
    await expect(demo).not.toBeInViewport()
    // Allow the real IntersectionObserver to report that the demo left the viewport.
    await page.waitForTimeout(300)
    const runProgress = page
      .getByRole("tab", { name: /02\s*Run/ })
      .locator(".chapter-progress span")
    const stopped = await runProgress.getAttribute("style")
    await page.waitForTimeout(400)
    expect(await runProgress.getAttribute("style")).toBe(stopped)
    await demo.scrollIntoViewIfNeeded()
    await page.getByRole("button", { name: "Go deeper" }).click()
    await expect(
      page.getByRole("heading", { name: chapters[1].detail, exact: true })
    ).toBeFocused()
    await expect(
      page.getByRole("heading", { name: chapters[1].detail, exact: true })
    ).toBeInViewport()
    await expect(
      page.getByRole("button", { name: "Play chapters" })
    ).toBeVisible()
  })
})

test.describe("touch playback", () => {
  test.use({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    reducedMotion: "no-preference",
  })

  test("a swipe into the demo lets it play and a tap pauses it", async ({
    page,
    browserName,
  }) => {
    await page.goto("/")
    const demo = page.getByRole("figure")
    // Playwright supports native swipes on desktop Chromium through CDP.
    if (browserName === "chromium") {
      await page.evaluate(() =>
        window.scrollTo({ top: 400, behavior: "instant" })
      )
      const start = await page
        .locator(".chapter-panel:not([hidden]) .chapter-description")
        .evaluate((el) => el.getBoundingClientRect().top + 10)
      const session = await page.context().newCDPSession(page)
      await session.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [{ x: 180, y: start }],
      })
      for (let offset = 20; offset <= 340; offset += 20) {
        await session.send("Input.dispatchTouchEvent", {
          type: "touchMove",
          touchPoints: [{ x: 180, y: start - offset }],
        })
      }
      // End the drag at rest so momentum doesn't carry it into the article.
      await page.waitForTimeout(200)
      await session.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      })
      await session.detach()
    } else {
      await page
        .locator("#explore")
        .evaluate((el) => el.scrollIntoView({ behavior: "instant" }))
    }
    await expect(demo).toBeInViewport({ ratio: 1 })
    const progress = () =>
      stepFill(page.getByRole("button", { name: "01 Add" }))
    await expect.poll(progress).toBeGreaterThan(0.05)
    await demo.getByRole("code").tap()
    await expect(
      page.getByRole("button", { name: "Play chapters" })
    ).toBeVisible()
    const paused = await progress()
    await page.waitForTimeout(300)
    expect(await progress()).toBe(paused)
  })
})
