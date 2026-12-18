// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest"
import { cleanup, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { ChapterExplorer } from "./chapter-explorer"
import { installBrowserEnvironment } from "@/test/browser-environment"

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

it("pauses on a shell example and preserves pipelines and TOTP flags", async () => {
  installBrowserEnvironment()
  const user = userEvent.setup()
  render(<ChapterExplorer />)
  expect(within(screen.getByRole("figure")).getByRole("code").textContent).toBe(
    "key add github/token"
  )
  await user.click(screen.getByRole("button", { name: "04 Pipe" }))
  expect(screen.getByRole("button", { name: "Play chapters" })).toBeTruthy()
  expect(
    screen.getByRole("button", { name: "04 Pipe", pressed: true })
  ).toBeTruthy()
  expect(within(screen.getByRole("figure")).getByRole("code").textContent).toBe(
    "openssl rand -base64 32 | key add app/secret"
  )
  await user.click(screen.getByRole("button", { name: "03 Codes" }))
  expect(within(screen.getByRole("figure")).getByRole("code").textContent).toBe(
    "key add --totp-secret github/mfa\nkey copy github/mfa"
  )
  expect(
    within(screen.getByRole("figure")).getByText(/one-time code/)
  ).toBeTruthy()
})

it("shows both mappings for Test and replaces them on the next selection", async () => {
  const user = userEvent.setup()
  installBrowserEnvironment()
  render(<ChapterExplorer />)
  await user.click(screen.getByRole("tab", { name: /02\s*Run/ }))
  await user.click(screen.getByRole("button", { name: "Play chapters" }))
  expect(within(screen.getByRole("figure")).getByRole("code").textContent).toBe(
    "key run --env GITHUB_TOKEN=github/token -- ./build.sh"
  )
  await user.click(screen.getByRole("button", { name: "03 Test" }))
  expect(screen.getByRole("button", { name: "Play chapters" })).toBeTruthy()
  expect(within(screen.getByRole("figure")).getByRole("code").textContent).toBe(
    "key run \\\n  --env DATABASE_URL=app/test-db \\\n  --env API_KEY=app/test-api \\\n  -- npm test"
  )
  const rows = screen.getAllByRole("row")
  expect(
    rows.map((row) =>
      within(row)
        .queryAllByRole("cell")
        .map((cell) => cell.textContent)
    )
  ).toEqual([[], ["app/test-db", "DATABASE_URL"], ["app/test-api", "API_KEY"]])
  expect(screen.getByText(/tests won’t start/)).toBeTruthy()
  await user.click(screen.getByRole("button", { name: "04 Automate" }))
  expect(screen.queryByRole("cell", { name: "DATABASE_URL" })).toBeNull()
  expect(screen.getByRole("cell", { name: "API_TOKEN" })).toBeTruthy()
})

it("pauses when a reader presses the terminal to select text", async () => {
  installBrowserEnvironment()
  const user = userEvent.setup()
  render(<ChapterExplorer />)
  const command = within(screen.getByRole("figure")).getByRole("code")
  const screenRegion = command.closest("[aria-live]")
  expect(screenRegion?.getAttribute("aria-live")).toBe("off")
  await user.pointer({ target: command, keys: "[MouseLeft>]" })
  expect(screenRegion?.getAttribute("aria-live")).toBe("polite")
  expect(screen.getByRole("button", { name: "Play chapters" })).toBeTruthy()
})
