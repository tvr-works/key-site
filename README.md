# key marketing site

A static marketing page built with React, Tailwind CSS, and shadcn components
backed by Base UI. The visual design follows the approved dark Touch ID concept.

The five chapters cover shell workflows, running commands with secrets,
Mac authentication, verified folder sync, and recovery. Each has an overview illustration or walkthrough and an inline
Go deeper article grounded in the Key implementation.

## Production hosting

The repository is maintained at [tvr-works/key-site](https://github.com/tvr-works/key-site).
Cloudflare Pages serves `key.tvr.works` from this repository’s `main` branch.
The existing `key-site` Pages project runs `npm run build` and publishes `dist/`.
Its GitHub integration must have access to the organization repository.

## Local development

Use the pinned Node.js 26.13.0 (`.node-version`) and npm 11.20.0 (`packageManager`).
Build and CI check the runtime versions before validation.

```sh
npm ci
npm run dev
```

For the production page:

```sh
npm run build
npm run preview
```

The build generates a static `dist/` directory. It renders the React page into
HTML at build time, then hydrates its controls in the browser. No application
server is needed for hosting. The normal development server uses client rendering.
Canonical and social URLs in `index.html` continue to target `key.tvr.works`.

All five chapter overviews and articles are included in the initial HTML.
Inactive tab panels remain hidden and inert, and only the selected chapter
mounts its demo. Selecting a chapter resets its reading pane to the overview.

`public/404.html` is copied to the build root. Cloudflare Pages uses it for
missing URLs, returning HTTP 404 instead of falling back to the homepage.
Vite's development and preview servers use their own routing behavior; verify
the HTTP status on Cloudflare Pages after deployment.

## Editing the page

| Change                                                        | Location                                                                  |
| ------------------------------------------------------------- | ------------------------------------------------------------------------- |
| Chapter labels, headlines, summaries, links, install commands | `src/content/chapters.ts`                                                 |
| Hero copy and image composition                               | `src/components/hero.tsx`, `src/index.css`                                |
| Colors, type, spacing, responsive layouts                     | `src/index.css`                                                           |
| Feature demonstrations                                        | `src/components/{command,authenticate,sync,recover}-demo.tsx`                 |
| Deeper chapter content                                        | `src/content/chapter-details.ts`                                          |
| Inline reading and scroll navigation                          | `src/components/chapter-reader.tsx`, `src/components/feature-details.tsx` |
| Chapter duration and state transitions                        | `src/lib/playback.ts`                                                     |
| Visibility and reduced-motion playback behavior               | `src/hooks/use-chapter-playback.ts`                                       |
| Static HTML and social metadata                               | `index.html`, `scripts/prerender.mjs`                                     |

Update the technical copy against the evidence and release boundaries in
`docs/chapter-content.md`. Keep chapter IDs stable. The hero is independent of selection, and each chapter uses
the same overview and inline-article composition. Review product claims against the
actual Key release before publishing.

The approved photographic source is `assets/source/touch-id.png`. Run
`npm run images` to regenerate responsive WebP variants and the social image.
The social card uses its own source, `assets/source/og-card.png`, so regeneration
preserves its wordmark and headline. Its brief is in `docs/og-card.md`;
the photographic hero brief is in `docs/hero-asset.md`. Earlier assets remain under
`assets/` as design references; only `public/` is copied to the built site.

Command examples and their explanations live in `src/content/command-walkthrough.ts`.
Use and Run share a terminal. Playback visits each example before advancing
to the next chapter. Selecting an example pauses playback there.
Run generates its command and
mapping table from the same entries. The examples are illustrative and never execute.

## Component foundation

The official shadcn Vite scaffold used `--base base --preset nova`. Its
`base-nova` registry supplied Button, Tabs, Dialog, Skeleton, and Scroll Area. Shared primitive
files live in `src/components/ui`; branded compositions live alongside them.

Add future components with the official CLI:

```sh
npx shadcn@latest add <component>
```

Review generated changes, especially if overwriting existing primitives. The
Tabs wrapper forwards `orientation` to Base UI as well as its data attribute so
the keyboard direction matches the responsive layout. The Scroll Area wrapper exposes viewport props for scrolling and focus. Desktop
chapters share a contained overview/article surface; mobile articles use document
scrolling. Playback runs only while at least half of the active demo is visible,
independently of the chapter navigation and article length.

Dependencies are pinned to current stable releases as of September 6, 2026.
Oxlint provides React, TypeScript, and accessibility linting. The scaffold's
TypeScript ESLint version did not support the current TypeScript 7 release;
Oxlint avoids forcing incompatible peer dependencies.

## Checks

```sh
npm run typecheck
npm run lint
npm test
npm run build
```

The tests cover playback transitions, browser visibility signals, reduced-motion
startup, responsive keyboard navigation, inline reading focus and scroll navigation, clipboard
success/failure, and automated accessibility rules. DOM tests use jsdom; they do
not prove rendered layout, color contrast, or assistive-technology behavior.
See `docs/overhaul.md` for the browser review and remaining verification limits.

Run `npm run check` for formatting, lint, types, and unit checks. Run
`npm run test:browser` for the focused Chromium/WebKit suite, or
`SITE_DEPLOYMENT_MODE=preview npm run test:browser` to exercise preview edge
indexing. `npm run test:artifact` checks the public static artifact. See
`docs/ci-deployment.md` for CI, the pending Cloudflare gate cutover, runtime
pins, delivery/security policies, deployment identity checks, and recovery.

Production and branch previews now wait for successful CI for their exact commit before Cloudflare publication. The existing Pages project, public production content, and preview exclusion policy remain in place; see [the deployment runbook](docs/ci-deployment.md).
