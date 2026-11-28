# Facet architecture and current state

This file records how the app works as of the current build: the runtime flow, the local account schema, the report model, the camera/shutter flow, the dark copper theme, the text-only outfit cards and the print card.

## Runtime shape

Facet is a static browser app with no build step and no server-side application logic. A small zero-dependency Node server, `scripts/server.js`, serves the files locally with correct MIME types, range requests and service-worker scope. `start.sh` launches it and falls back to Python's static server if Node is unavailable.

```
index.html
  -> assets/app.css           visual system, responsive rules, account UI, print layouts
  -> vendor/face-api.js       global face-api runtime
  -> assets/app.js            UI controller (ES module)
       -> assets/engine.js    face detection, landmark geometry, skin sampling, scoring
       -> assets/data.js      copy and recommendation data
       -> assets/store.js     IndexedDB accounts, reports, export/delete
       -> assets/lineart.js   thin-line outfit icons and body outline
       -> assets/visuals.js   local face map
       -> assets/products.js  live skincare shelf and product lookups
       -> assets/hero-orbit.mp4  looping globe motion for the landing hero
```

After install, same-origin app files and the optional Google Fonts are the only required requests. The face models are served locally from `vendor/models/`. The skincare shelf additionally calls Open Beauty Facts for generic product-step queries and loads the returned product images; failure leaves the local bottle fallback in place.

## Local server

`scripts/server.js` is a dependency-free Node HTTP server. It serves only files under the project root, denies dotfiles, supports `GET` and `HEAD`, handles byte ranges for the hero video, sets `no-cache` on `index.html`, `sw.js` and the manifest, and returns `/healthz` as JSON. It listens on `0.0.0.0:12000` by default; override with `PORT` or `--port`.

`start.sh` is the normal entry point. It runs the Node server, or falls back to `python3 -m http.server` when Node is not installed. `package.json` exposes `npm start` and `npm run start:open`.

## Static build and Vercel

Vercel does not run `scripts/server.js`. `npm run build` runs `build.js`, which copies `index.html`, `manifest.webmanifest`, `sw.js`, `assets/` and `vendor/` into `dist/` and duplicates `index.html` as `404.html`. `vercel.json` sets `dist` as the output directory and falls back to `index.html` for unknown paths after checking the filesystem. This keeps the local face models and service worker on the same origin without a serverless function.

The local server must stay outside the repository root. Vercel treats a root `server.js` as an application entrypoint and can run it instead of the static output; the server then cannot see the static files and answers every path with its own `Not found`, which looks like a missing deployment.

## Main user flow

1. Landing page (`#landing`) with account entry, method, preview, privacy and account CTA.
2. `start` action opens `#flow` in the capture step.
3. `openFlow("capture")` calls `startCamera()` immediately, which calls `getUserMedia` and triggers the browser permission prompt.
4. A live camera shows the mirrored video. The fixed orange `#shutter` button appears at the bottom-right; the in-card "Take photo" button also works.
5. The user can upload or drop an image instead. The upload path uses the same `usePhoto()` and analysis pipeline.
6. `to-details` moves to the details step. Age, height and chip groups feed `state.details`.
7. Submitting the form runs `runAnalysis()`.
8. `analyzeImage()` returns landmarks, scores, shape, skin metrics, quality and warnings.
9. `buildReport()` combines the result with `assets/data.js` to create the report model.
10. If signed in, `persistCurrentReport()` saves the report and thumbnail to IndexedDB, updates the profile defaults and computes the delta against the previous saved read.
11. Results render into `#results-inner`. A save strip shows either "Saved to @user", a retry button, or a local account CTA.
12. Report actions: New scan, Report card, Full report, Share summary, Why this score.

## Camera and shutter details

- `startCamera()` is called from `openFlow("capture")` and from the "Enable camera" button.
- A camera token (`state.cameraToken`) invalidates a pending `getUserMedia` promise if the user uploads a photo, changes step or closes the flow. The resolved stream is stopped if the token is stale, preventing a late camera stream from replacing an uploaded photo.
- `syncShutter()` shows `#shutter` only when the capture step is active, the flow is open, a stream exists and no photo is staged.
- The shutter calls `startCountdown()` and then `capturePhoto()`; it hides after capture.
- `capturePhoto()` uses the `#capture-canvas`, draws the mirrored video frame and produces a JPEG blob.
- Camera errors map to human messages: denied, missing, busy, insecure context. Upload remains available.

## Report model

`buildReport(result, details)` in `assets/app.js` returns:

- `shape`, `shapeKey`
- `palette`, `paletteKey`
- `skin`, `skinSubs`, `skinKey`
- `body`, `bodyKey`, `neckline`, `fabric`
- `outfits` (pieces and match chips from palette, body, neckline and fabric), `fit`
- `features` (eight axes with scores and bands)
- `strengths`, `focus`
- `improvements`
- `minor`, `usedFallback`
- `label`, `summary`
- `styleKey`
- `hairCare`, `facialHair`, `wearsGlasses`, `gender`

The eight score weights are in `assets/engine.js`:

| Axis | Weight |
| --- | --- |
| Symmetry | 16% |
| Proportions | 21% |
| Jaw & chin | 15% |
| Eye area | 14% |
| Mouth & lips | 7% |
| Nose balance | 7% |
| Cheekbones | 6% |
| Skin clarity | 14% |

The weighted score is calibrated by photo reliability, so poor light or pose pulls the result toward the middle instead of producing an extreme number. Everyone receives `report.overall`. Under-18 users see the same score plus an age-appropriate note; they are not shown procedure-focused advice. Fallback analyses keep a rough score and are labelled "Photo-based estimate".

## Local accounts and IndexedDB

Database: `facet-db`, version 1. Two object stores.

### `users`

Key path: `id`.

```js
{
  id,
  username,          // lower-case handle
  usernameLower,
  displayName,
  salt,              // base64 random 16 bytes
  passHash,          // PBKDF2-SHA-256, 150000 iterations, 256 bits, base64
  createdAt,
  profile: {
    age, height, gender, build, skinType, hairType,
    facialHair, glasses, style, goals, time
  }
}
```

`cleanUser()` strips `salt` and `passHash` before returning a user to the UI.

### `reports`

Key path: `id`; index `userId`.

```js
{
  id,
  userId,
  createdAt,
  overall,           // numeric harmony index
  label,
  confidence,
  shape,
  palette,
  paletteKey,
  paletteColors,
  skin,
  style,
  summary,
  features: [{ key, label, score }],
  improvements: [{ title, why, impact, effort }],
  details,           // snapshot of the details used for the scan
  minor,
  usedFallback,
  thumb              // 240x300 JPEG data URL, no original photo
}
```

`assets/store.js` exposes `createAccount`, `login`, `getUser`, `updateAccount`, `saveReport`, `listReports`, `deleteReport`, `deleteAccount` and `exportAccount`.

Session: `localStorage["facet-session-v1"]` stores only the user id. `restoreSession()` loads the user and report list at startup.

Account UI lives in `#account-overlay` and is rendered by `renderAccount()`. Signed out it shows sign-in and create-account panels; signed in it shows:

- identity card,
- saved reads, average, best and change,
- SVG score trend,
- feature averages,
- saved history with thumbnails and delete buttons,
- profile defaults,
- export, logout and delete-account actions.

## Per-user data

- Reports are keyed by `userId` and listed newest first.
- Plan checkboxes use `facet-plan-v2:<userId>`; guests use `facet-plan-v2:guest` with a read fallback to the old `facet-plan-v1` key.
- Profile defaults are loaded into the details form on sign-in (`applyProfile`), and are updated after a saved scan.
- Logging out keeps the IndexedDB data; it only clears the session and detaches the current report from the account.
- Deleting an account removes the user and all report records and clears the session.

## Progress and deltas

`renderProgressChart(reports)` plots up to ten scored reports oldest to newest. Reports with a numeric `overall` are included, including reads from minors and photo-based estimates.

`persistCurrentReport()` finds the latest scored report before inserting the new record and sets `state.reportDelta`. `state.reportOrigin` records whether the live read was produced by a guest or a specific account; a read is never auto-saved into a different account that happens to log in later. The results hero shows the delta in the save strip. `renderAccountDashboard()` shows average, best and first-to-latest change.

## Saved report modal

`openSavedReport(id)` renders a saved snapshot into the global detail modal:

- date, score or dashes, summary,
- frame, palette and skin chips,
- feature scores,
- first moves,
- Print report card, Delete this read, Close.

The detail modal uses `z-index: 180` so it sits above the account overlay (`z-index: 150`).

## Printable report card

`printReportCard(snapshot)`:

1. builds the card with `renderPrintCard(snapshot)`,
2. writes it into `#print-card`,
3. adds `body.print-card-mode`,
4. calls `window.print()`,
5. `afterprint` calls `clearPrintCard()`.

`currentSnapshot()` builds from the live result/report; `savedSnapshot(id)` builds from a saved record. Both snapshots contain name, date, score, label, confidence, shape, palette, colours, skin, summary, features, priorities, thumbnail, minor/fallback flags and style.

The card is A4 with a white paper background, copper rule, thumbnail, score, chips, feature bars, priorities, style/swatches, skin, 30-day plan and disclaimer. In `print-card-mode`, the landing page, results, nav, overlays and other chrome are hidden. The full-report print layout is separate and still works through the "Full report" button.

## Outfit cards

Outfit recommendations are text-only cards with a small generated line icon. There are no outfit photos, no heavy illustrations and no external image requests.

- `renderStyle()` renders each look with a `Look 01` badge, a thin garment icon, occasion, match chips, piece list, styling note and palette swatches.
- `assets/lineart.js` exports `outfitIcon(styleKey, index)` for thin single-line garment icons and `bodyOutlineSvg(gender, build)` for the body-line study.
- Shoulder and hip widths follow the selected build (slim, average, athletic, broad).
- The body line is local, deterministic and available offline.

## Feature, body and skincare visuals

`assets/visuals.js` exports the local face-map builder:

- `faceMapSvg(result, report)` draws the 68 landmarks, symmetry axis, cheek points, nose, mouth and jaw.

The skincare shelf lives in `assets/products.js`:

- `skinShelfHTML(skinKey, skin, phase)` renders the AM/PM shelf cards and their step labels.
- `hydrateSkinShelves(root)` fetches matching product examples from Open Beauty Facts, inserts the product photo, name and product link, and falls back to the local bottle shape if no image is available. A generic step query is sent; no photo or report data leaves the browser.

`renderFeatures()` inserts the face map above the eight feature cards. `renderStyle()` adds the body outline and match chips. `renderRoutineHTML()` inserts the skincare shelf inside the AM/PM panel, so switching tabs replaces both the shelf and the routine steps. `renderResults()` and `switchRoutine()` call `hydrateSkinShelves()` after the markup is inserted.

## Dark copper theme

Tokens at the top of `assets/app.css`:

- `--paper: #0d0704`
- `--paper-2: #1a0d07`
- `--ink: #fff1df`
- `--accent: #ff5a1f`
- `--accent-2: #ff8a4d`
- `--accent-ink: #180b05`
- `--sage` / `--sage-2`: copper secondary accents

Surface overrides at the start of the component block re-map the old editorial light surfaces: nav, buttons, tabs, checkboxes, overlays, flow shell and account shell. The homepage landing is pure black and uses the local `hero-orbit.mp4` loop without a containing frame or floating readout tags; cards and accents keep the copper system. The print card intentionally stays white-on-paper for printing.

## PWA and offline

`sw.js` uses `CACHE = "facet-v17"` and caches:

- app shell and manifest,
- `app.js`, `app.css`, `engine.js`, `data.js`, `store.js`, `lineart.js`, `visuals.js`, `products.js`, `hero-orbit.mp4`,
- icons,
- `vendor/face-api.js`, the full 68-point model and the compact fallback model.

Navigation requests are network-first with an `index.html` fallback; other same-origin GETs are cache-first. The cache cleanup is limited to keys beginning with `facet-`.

## Known limits

- Local accounts are not server authentication. Anyone with the unlocked browser profile can open them; the password hash only protects against casual access and does not encrypt the IndexedDB data.
- The harmony index is a photo-reading and styling guide, not an objective attractiveness test, a medical device, or a prediction of how anyone else will see you.
- Face landmarks are sensitive to camera lens, expression, makeup, light and pose. The app adds photo notes when it detects a broad smile or a close-lens nose width.
- The face score is a heuristic harmony index, not an objective attractiveness or medical measure. Camera angle, lens, light, makeup and filters change the read.
- Skin metrics are tone/texture samples, not dermatology.
- Outfit recommendations are text-only; only a small 0.9px line icon is generated.
- Product photos come from Open Beauty Facts and are community-submitted, so framing and availability vary by region. The shelf falls back to the local bottle shape when the API or an image is unavailable. Google Fonts is the only other third-party request.
- The report card is one A4 page by design; long summaries or unusually long priority titles can wrap but are kept compact.
