# CI and Cloudflare deployment

Cloudflare Pages publishes `main` to `https://key.tvr.works` and creates
previews for other branches through its Git integration with `tvr-works/key-site`.
GitHub Actions validates each push and retains a build for inspection. Pages
builds the same commit independently after CI passes. GitHub needs no
Cloudflare API token or deploy-hook secret.

## Hosting settings

The `key-site` Pages project runs the following command from the repository
root for both production and previews.

```sh
npm run ci:gate && npm run build
```

Leave the root directory field empty and publish `dist/`. Both environments
set `NODE_VERSION=26.13.0` and `NPM_VERSION=11.20.0`. When changing the
runtime, keep these settings in sync with [`.node-version`](../.node-version)
and `packageManager` in [`package.json`](../package.json). Run
`npm run check:runtime` locally to verify both pins.

## Validation

The [Site checks workflow](../.github/workflows/ci.yml) labels each run by what it validates.

- **PR merge validation** tests the proposed merge into the target branch.
- **Pages deployment gate** tests the pushed commit. Cloudflare waits for this
  run to pass on the exact branch and commit before publishing.
- **Manual validation** tests the selected ref on demand. It cannot authorize
  a deployment.

The workflow uses read-only repository permissions, disables persisted checkout
credentials, pins actions by commit SHA, and cancels superseded runs per workflow/ref.
The 12-minute job limit leaves queue allowance within the publication gate.

Blacksmith's `blacksmith-4vcpu-ubuntu-2404` runner uses the digest-pinned
Playwright 1.66.1 Noble image. `@playwright/test` and `playwright-core` are pinned
to that version; the workflow checks compatibility before installing packages.
Update package pins, image tag, digest, and compatibility check together.
The image already contains browser binaries and Linux dependencies. Cache npm
downloads using the lockfile; do not add apt installation or browser caching.
Local development can install Chromium and WebKit with `npx playwright install`.

Checks include runtime/formatting, existing Oxlint and TypeScript checks, Vitest,
`npm audit --audit-level=high`, real-browser interaction and accessibility checks,
and public/preview artifact delivery. Vitest and Playwright reject focused tests
in CI. React/Vite SSR and the existing component tests remain in place.

The browser suite covers hydration, all five chapters, keyboard orientation,
article headings in view, pane/demo resets, clipboard success/failure, layout
across the mobile breakpoint, contrast, reduced motion, and real observer-driven
playback with normal motion. It uses desktop Chromium and narrow WebKit.
It is not a complete physical-device or assistive-technology certification.

Both browser commands build first and enforce `build-budgets.json`. Budgets are
calibrated to Key's existing assets, including the large touch icon. The shared
CSS retains its 64 KiB raw and 16 KiB gzip limits. Styles linked exclusively by
the privacy notice have a separate 20 KiB raw and 3 KiB gzip budget for Typeset.
Failed browser checks retain HTML reports, screenshots, and traces for seven
days. Successful non-PR runs retain the tested `dist/` for seven days.

## Publication gate

`scripts/wait-for-ci.ts` reads `CF_PAGES_COMMIT_SHA` and `CF_PAGES_BRANCH` and
queries the public GitHub Actions API without credentials. Only completed,
successful `ci.yml` push CI for that exact SHA and branch is accepted. It selects
the greatest run number and then rerun attempt, so an older success cannot hide
a newer failed or active run. Contract tests cover context, mismatches, failures,
reruns, malformed responses, network errors, and deadlines.

The gate has a 16-minute overall deadline, requests bounded to 15 seconds or
the remaining time, and polling intervals of 15, 30, then at most 60 seconds.
Failure, cancellation, skipped CI, unreadable status, rate limits, or timeout
stop publication. The gate relies on the repository being public. Requests
from the same IP address share the unauthenticated rate limit.

If Pages reports a GitHub API 403 or 429, save the diagnostic and check
repository access and rate limits. Once access recovers, confirm that the
latest push run passed for the same branch and commit, then retry the failed
build in Pages. Rerunning CI alone does not restart a failed Pages build.

## Static delivery and indexing

The public HTML, canonical URL, robots.txt, and sitemap retain the current
production indexing policy. Cloudflare supplies preview `X-Robots-Tag: noindex`.
The local static-preview harness models that edge header only when
`SITE_DEPLOYMENT_MODE=preview`; it does not bake noindex into the artifact.
`production` artifact checks confirm the public response does not add noindex.
This harness is intentionally limited to a single global `_headers` block and
does not establish Cloudflare routing or edge behavior on its own.

`public/_headers` restricts scripts to same-origin external scripts and disables
embedding, objects, forms, camera, microphone, and geolocation. Inline styles are
deliberately allowed for existing React progress styles, Base UI, and the static
404 page. No inline script or eval permission is added. Build checks reject
unexpected inline scripts and `_headers` lines over Cloudflare's 2,000-character
limit. Browser tests exercise the application with these headers active.

## Deployment smoke check and recovery

The build records repository, commit, branch, dirty state, and runtime in
`build-info.json`. Platform builds use `CF_PAGES_COMMIT_SHA` before `GITHUB_SHA`
and the platform branch context, recording the immutable checkout as clean
without invoking Git. Local builds fall back to Git and inspect dirty state.
This avoids container ownership exceptions; contract tests run with Git absent
from `PATH` to check the platform boundary.
Verification requires the exact expected identity before
checking content. It checks only the supplied origin and never silently accepts
an older healthy production alias:

```sh
DEPLOYMENT_URL=https://DEPLOYMENT_ID.key-site.pages.dev \
DEPLOYMENT_MODE=preview \
EXPECTED_COMMIT_SHA=FULL_COMMIT_SHA \
EXPECTED_BRANCH=codex/your-branch \
npm run verify:deployment
```

Use `DEPLOYMENT_MODE=production` and `EXPECTED_BRANCH=main` for production.
Verify the immutable deployment first, then run the same command separately
with `DEPLOYMENT_URL=https://key.tvr.works` and the same expected identity.
The checker validates indexing, canonical and social metadata, all five
articles, the privacy notice, security headers, the social image, crawler
files, and a real 404 response. Cloudflare must send `X-Robots-Tag: noindex`
on the immutable deployment URL even for a production build. The public
domain must remain indexable. The checker makes up to three attempts to
allow for propagation and fails if it cannot verify the build identity.

A CI failure leaves the last successful production deployment in place.
If a published change needs to be undone, prefer a revert commit through the gate.
An emergency native Pages rollback must be recorded and reconciled with main.
Do not weaken the gate or add stored deployment credentials to recover.

## Dependency audit

Use `npm outdated` to review direct package pins and `npm audit` to check the
entire lockfile. CI blocks high and critical findings. Review lower-severity
findings against the build, test and browser code paths before merging.
After refreshing the lockfile, run a clean `npm ci` and both browser suites.

The axe accessibility checks in jsdom use `@napi-rs/canvas` to measure text
when identifying icon ligatures. Keep it as a development dependency.
Chromium and WebKit cover layout and contrast in the rendered site.

## shadcn lint enforcement

`npm run lint` loads pinned `@shadcn/lint` 0.2.5 through Oxlint 1.98's JS-plugin
bridge. The app pins `cn` 0.5.2, so the plugin reads the same project grammar
used for class merging instead of falling back to its bundled grammar. Node
26.13.0 and npm 11.20.0 remain pinned. The CLI's transitive copies of `cn` are
tooling dependencies, not the app's class-merging engine.

All six rules run at error severity through the existing `npm run check` and
Blacksmith workflow:

- `no-restyle`, allowing layout classes at component call sites.
- `no-raw-colors`.
- `no-arbitrary-values`.
- `no-inline-styles`.
- `no-unknown-classes`.
- `require-static-classes`.

All six rules remain enabled. The privacy page lists the classes supplied by
its route stylesheet, which is outside Tailwind's shared import graph.
Button variants own playback, reading, detail, command, and copy treatments,
including their established dimensions. Chapter variants on Tabs, its parts,
and ScrollArea own the existing chapter CSS classes. Pages supply behavior and
layout instead of repeating appearance overrides. The existing theme and
Base UI primitives are retained.

`inline-link` replaces the ambiguous `text-link` class without changing its CSS.
Two unused marker classes were removed after checking all source references.
Playback supplies `--chapter-progress` and `--step-progress`. The stylesheet owns their transforms.
This uses the inline-style rule's standard custom-property support, not an
exception. Existing primitive values use scale values or named theme tokens
for control radii, small text, secondary hover color, tab height, and dialog
width. The scrolling viewport uses a named transition property. Typed token references
keep custom font sizes distinct from colors in the runtime merge grammar.

The plugin checks classes and JSX styles. It does not enforce token usage in
raw CSS declarations; existing CSS and theme colors remain subject to code and
visual review. Future changes must run `npm run lint` and fix all errors, then
run the applicable build/browser checks when rendering or merge semantics
change.

## References

- https://developers.cloudflare.com/pages/configuration/headers/
- https://developers.cloudflare.com/pages/configuration/branch-build-controls/
- https://docs.github.com/en/rest/actions/workflow-runs
- https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api
- https://playwright.dev/docs/docker

## Historical verification

On 2026-11-09, [push run 42661717895](https://github.com/tvr-works/key-site/actions/runs/42661717895)
passed on Blacksmith after the build stopped querying local Git state in CI.
The [deployment identity checks](#deployment-smoke-check-and-recovery) still
use Git for local builds.

### Coordinator cutover record

The gate went live after `1b2f51ab9d466c9b90219f46c78b6fc58689a4ea`
passed [push CI](https://github.com/tvr-works/key-site/actions/runs/42662814953).
The cutover kept the existing Pages project `facf5bd3-0cbf-4aa0-b42f-26ccb4d980c0`,
repository connection, branch settings, domains, output directory, and indexing policy.

An intentional failure on `codex/ci-publication-verification` at commit
`0e49ded88d41c803abd6625ff26a0aa619494215` confirmed that the gate worked.
When [CI run 42663376751](https://github.com/tvr-works/key-site/actions/runs/42663376751)
failed, Pages stopped deployment `96f6a4a1-1cb4-4aae-8327-f4a206e71ff7`
before the site build. Production stayed on `53ae3de` at deployment
`fb763869-ac21-4567-bf8d-8b3a07960a6e`. The failing test never reached `main`.

### Lint and dependency updates

When the six shadcn rules were enabled, a temporary test confirmed that
each rule rejected its corresponding violation. All 88 Chromium and WebKit
captures matched the four-chapter site published at the time.

The [dependency refresh](https://github.com/tvr-works/key-site/pull/8)
cleared the previous tooling findings. Run `npm audit` against the current
lockfile for an up-to-date result.
