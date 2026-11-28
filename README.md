# Facet

A private, on-device face and style analysis that runs in the browser. Scan or upload one photo, add a few details, and get a measured read on proportions, skin, hair, outfits, a realistic 30-day plan.

Facet uses a dark copper system with a pitch-black homepage landing. It works without an account; a local account is optional and keeps each person's reads, profile and progress separate on the same device.

## What it does

- **Capture or upload** one front-facing photo. Camera permission is requested when a scan starts. A fixed orange shutter button sits at the bottom-right so you never have to scroll to take the picture.
- **Measure, not guess.** A tiny face detector finds the face, then the full 68-point landmark model maps the jaw, brows, eyes, nose, and mouth. The compact landmark model is kept as a fallback.
- **Read the whole face.** Eight axes: symmetry, facial thirds and fifths, jaw and gonial angle, canthal tilt and eye spacing, mouth and lip balance, nose balance, cheekbone support, and skin clarity.
- **Name the shape and palette.** Face shape, undertone, and contrast guide the hair, glasses, colour, and outfit sections.
- **Show outfits, not just words.** Each style capsule is a text-only card with a piece list, match chips, a styling note and palette swatches. Outfits are matched to body build, face shape and neckline, skin type and fabric, as well as the colour palette.
- **Show the read.** A 68-point feature map, a body-line diagram and a live skincare shelf with real product photos make the measurements and recommendations visible, not just written.
- **Explain every number.** Each feature card opens a detail view with the measurement, a plain-English interpretation, and one practical action.
- **Give a clear priority.** A ranked "where to start" list and a 30-day plan, not a pile of generic tips.
- **Score honestly.** Everyone gets a 1-100 harmony index built from eight quality-weighted axes. Under-18 users see the same score with an age-appropriate note: use it as a styling guide, not a verdict, and skip procedure-focused advice.
- **Save each read.** Signed-in users get a history, score trend, feature averages, deltas against the last saved read, and a custom printable report card.
- **Keep it.** Save or print the full report, print the one-page report card, copy a short summary, and tick off the plan. Plan ticks are per account.

## Local accounts

The account is deliberately local: there is no email, no account server, and no cloud sync.

- Create an account with a display name, username and password.
- Passwords are salted and hashed with PBKDF2-SHA-256 in the browser. The hash is stored in IndexedDB; the plain password is never stored.
- Each account has its own profile defaults, saved reports, report thumbnails and plan checkboxes.
- Reports are saved automatically after a scan when signed in. The original photo is not stored; the saved record contains the report data and a small JPEG thumbnail.
- The dashboard shows saved reads, average score, best score, change, a score trend, feature averages, history, and profile defaults.
- You can export the account as JSON, delete individual reads, log out, or delete the account and all of its data.

Because this is local-only, clearing site data removes the account. Anyone with access to the unlocked browser profile can open a local account, so use a device password as well. Local accounts are not a substitute for a server-backed authentication system.

## Privacy

- The photo is read into an in-memory `<canvas>`. It is not uploaded, stored in `localStorage`, or sent to an API.
- The face models and all artwork are served from this site's own files and run in the browser. No photo or generated visual is sent to an image API.
- Without an account, the report lives in the page. Closing or reloading the tab clears it.
- With an account, the report data and a small thumbnail are stored in this browser's IndexedDB. The original photo is not saved.
- The optional service worker caches only the app shell, the local account/store/visual modules and the face models. It does not cache photos or reports.
- The skincare shelf sends only generic step names, such as `gentle cleanser` or `niacinamide serum`, to the Open Beauty Facts search API. It never sends the photo, face data, account or report. Product photos load directly from `images.openbeautyfacts.org`; the last result for each step is cached locally as an offline fallback.
- Other third-party requests are the Google Fonts stylesheet and font files. If you want zero third-party requests, self-host the three fonts or remove the `<link>` in `index.html`; the app falls back to system serif and sans.

## Run it

Local development needs no build step. The included server starts the app with the right MIME types, cache headers, range requests for the video, and service-worker scope:

```bash
cd facet
./start.sh
```

Open `http://localhost:12000`. Use `./start.sh --open` to launch the browser too, or `PORT=8080 ./start.sh` to change the port. `npm start` is equivalent.

`start.sh` uses Node.js 18+ and `scripts/server.js`; if Node is missing it falls back to Python's static server. You can also run `python3 -m http.server 12000` directly, but the Node server is recommended.

A `/healthz` endpoint returns `{"ok":true}`. The server only reads files from this folder, denies dotfiles such as `.git`, and does not proxy or collect any data.

The camera requires a secure context. `localhost` counts as secure; on another device use HTTPS (or use the upload button, which works anywhere). Opening `index.html` as a `file://` URL will not load the models or the account module reliably, so use the server.

## Deploy to Vercel

The repository includes `vercel.json`. Vercel runs `npm run build`, and `build.js` copies the app shell, assets and local face models into `dist/`.

```bash
npm run build
```

Import the repository with the project root set to the repository root. Leave the output directory at the configured `dist`; do not point it at `public` or `build`. Vercel then serves the app at `/`, with unknown paths falling back to `index.html`.

The Node server is for local use only. On Vercel the same files are served statically, so `/healthz` is local-only.

## Camera and shutter

- Opening the capture step calls `getUserMedia` immediately and asks for camera permission. If permission is denied, the page explains how to retry and the upload path continues to work.
- The fixed orange shutter is only shown while the camera is live and the capture step is active. It is positioned at the bottom-right with safe-area padding and disappears after the photo is captured.
- The older "Take photo" button remains below the stage for keyboard and desktop users.
- Captured frames are mirrored for the preview, then passed through the same local analysis pipeline as uploaded images.

## How the analysis works

1. The uploaded image is drawn to a canvas capped at 1100px on the long edge.
2. `TinyFaceDetector` searches at several scales and thresholds. A geometry check rejects false positives: the landmark eyes, nose, and mouth must be in the right order, the jaw and mouth must be proportionate to the detector box, and the face must be large enough in frame.
3. The full `FaceLandmark68Net` places 68 points; the compact model is used only if the full model cannot load. Points are rotated to level using the eye line and scaled by interocular distance, so a slightly tilted head does not break the ratios.
4. Geometry produces symmetry, thirds, fifths, jaw/gonial angle, eye tilt and spacing, mouth/lip ratios, nose width and length, and cheekbone width. Skin is sampled from both cheeks, the forehead and the jaw for tone, evenness, redness, texture, and shine.
5. Eight axes are blended into the harmony index:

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

6. The raw weighted score is calibrated toward the middle of the scale by photo reliability, so a low-quality photo does not produce a falsely extreme number.
7. Confidence reflects detector score, face size, lighting, pose, roll and yaw. A broad smile or a close lens adds a photo note because both change mouth width and nose width.

The index is a styling and proportion guide. It is **not** an objective attractiveness test, a medical device, or a verdict on a person's worth. Beauty is subjective and changes with culture, light, and taste. Camera angle, lens, expression, makeup, and filters change the read.

## Printable report card

The **Report card** button builds a one-page A4 summary containing:

- account name (or "Private scan") and date,
- photo thumbnail, score and label,
- frame, palette, skin and confidence chips,
- all eight feature scores as bars,
- the top priorities,
- style direction with palette swatches,
- the 30-day plan,
- a short disclaimer.

The card is printed by a dedicated `@media print` layout. The full report keeps its own print layout. Scores are shown for minors as well; a minor sees the age-appropriate note in the live report and the card remains a styling summary. A fallback analysis is labelled "Photo-based estimate" and keeps its rough score.

## Install it as an app

Facet ships a web app manifest and a service worker, so it can be installed like a native app.

- **Chrome / Edge (desktop or Android):** use the install icon in the address bar, or the browser menu → *Install Facet*.
- **Safari (iOS/iPadOS):** Share → *Add to Home Screen*.
- **Offline:** after the first successful load, the shell, local modules, face models and generated artwork are cached. Analysis still runs locally. Google Fonts fall back to system fonts offline.

When you change app assets, bump the `CACHE` version string in `sw.js` so installed clients fetch the new files. During development, append `?nosw` to the URL to skip service-worker registration.

## Files

```
index.html                  landing, capture flow, details form, results, account overlay, print card
assets/app.css              dark copper design system, responsive layout, account UI, print rules
assets/app.js               camera/upload flow, accounts, report assembly, progress, report card
assets/engine.js            face detection, landmark geometry, skin sampling, scoring
assets/data.js              all copy, feature notes, palettes, outfits, routines, plan
assets/store.js             IndexedDB accounts, password hashing, saved reports, export/delete
assets/lineart.js           thin-line outfit icons and body outline generator
assets/hero-orbit.mp4        looping globe motion used in the landing hero
assets/visuals.js           local 68-point face map
assets/products.js          live skincare shelf and Open Beauty Facts lookups
assets/icon.svg             app mark
assets/icon-180/192/512.png install icons
vendor/face-api.js          face-api build (vladmandic fork)
vendor/models/              TinyFaceDetector + full and compact 68-point landmark weights
manifest.webmanifest        PWA metadata
sw.js                       app-shell cache
scripts/server.js           zero-dependency local static server
start.sh                    one-command launcher, Node with Python fallback
build.js                    copies the static app into dist/ for Vercel
vercel.json                 Vercel build, output directory and fallback
package.json                npm build and start scripts
ARCHITECTURE.md             detailed runtime, data model and state notes
```

## Customise

- **Copy and recommendations:** `assets/data.js`. Feature notes, shape and palette names, outfit capsules, fit rules, skincare routines, foods, habits, and the plan all live there.
- **Outfit cards:** `renderStyle()` in `assets/app.js` renders text-only cards with a thin single-line garment icon from `assets/lineart.js`. There are no outfit photos or heavy illustrations; the cards use copy, match chips, palette swatches and a 0.9px line icon.
- **Feature and skincare visuals:** `assets/visuals.js` draws the 68-point map. The body line is drawn by `bodyOutlineSvg()` in `assets/lineart.js`. The skincare shelf is built by `assets/products.js`, which fetches matching product examples and images from Open Beauty Facts when the results open.
- **Hero artwork:** `assets/hero-orbit.mp4` is a local looping globe animation. The homepage landing is pure black behind it, and the video blends straight into the page without a frame. No network video is requested.
- **Weights and thresholds:** `assets/engine.js` (detection attempts, plausibility bounds, skin calibration, score weights).
- **Design tokens:** the `:root` block at the top of `assets/app.css`. `--paper` is the near-black copper page, `--accent` is the signal orange, and `--ink` is the warm cream text.
- **Report card layout:** `.pc-*` rules at the end of `assets/app.css` and `renderPrintCard()` in `assets/app.js`.
- **Cache version:** `CACHE` in `sw.js`.

## Troubleshooting

- **"No camera was found."** Another app may hold the camera, or the browser may need permission. Use *Upload a photo*; it uses the same pipeline. The orange shutter only appears while the camera is live.
- **"Camera access needs localhost or HTTPS."** Use a local server or HTTPS. The upload path works without a camera.
- **"I could not find a clear face."** Use a straight-on photo with soft, even light, hair back, glasses off, and a neutral expression. The detector is deliberately strict about false positives.
- **"The detailed landmark model could not run."** The model files or WebGL failed. Serve over HTTP rather than `file://`, check `vendor/models/` for both full and compact landmark weights, and retry. The fallback still gives a photo-based estimate plus the styling, routine, and plan sections.
- **Accounts will not create.** Local accounts need HTTPS or `localhost` and a browser with IndexedDB and Web Crypto. Use the preview server, not `file://`.
- **Forgot the local password.** There is no reset link because there is no email. Delete the account and create a new one if you cannot sign in; the local data cannot be recovered without the password.
- **Stale page after an edit.** Hard reload, bump the `CACHE` name in `sw.js`, or open with `?nosw`.
- **Fonts look different offline.** Expected; the app falls back to Georgia/system sans.

## Credits

- [face-api.js](https://github.com/vladmandic/face-api) by Vladimir Mandic, MIT.
- The TinyFaceDetector and full/compact 68-point landmark models originate from [justadudewhohacks/face-api.js](https://github.com/justadudewhohacks/face-api.js), MIT. See `vendor/README.md` and `vendor/LICENSE.face-api.md`.
- Instrument Serif, Manrope, and IBM Plex Mono are served by Google Fonts under the SIL Open Font License.

The application code in this folder is yours to use and modify.
