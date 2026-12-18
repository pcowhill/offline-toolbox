# PDF Toolbox

A **private, self-contained PDF editor** that runs entirely in the browser as static files: no
backend, no Internet connection, no installation.

The whole app is built into one folder, [`dist/`](dist/), which is committed to this repository.
You can

1. use it on **GitHub Pages**,
2. download the repository as a ZIP,
3. copy it to an **isolated (air-gapped) Linux network**, and
4. serve `dist/` with any simple static web server. It works exactly the same everywhere.

**GitHub Pages:** <https://pcowhill.github.io/offline-toolbox/>

![PDF Toolbox editing a page](docs/screenshots/pdf-edit.png)

## What it does

PDFgear/Acrobat-style PDF utility:

- **Pages:** merge, split, extract, reorder (drag & drop), rotate, duplicate and delete pages.
- **Annotations:** text, freehand drawing, highlight, shapes, lines, arrows, stamps, images and
  signatures.
- **Forms:** fill AcroForm fields, optionally flattening them.
- **Conversion:** images → PDF, pages → PNG/JPEG, text and image extraction.
- **Privacy:** whiteout and **secure redaction**.
- **Optimisation:** reduce file size.

| Organising pages                                       | Form filling (dark theme)                                        |
| ------------------------------------------------------ | ---------------------------------------------------------------- |
| ![Organising pages](docs/screenshots/pdf-organize.png) | ![Form filling (dark theme)](docs/screenshots/pdf-form-dark.png) |

> **History:** this repository used to host a second tool, _API Workbench_ (an HTTP client), behind
> a launcher page. It was abandoned because of browser CORS limits. Its code is kept, unbuilt and
> undeployed, in [`archive/api-workbench/`](archive/api-workbench/).

## Privacy and offline philosophy

- **Everything runs locally in the browser.** Files are processed in the browser tab and are never
  uploaded. There is no server component, and documents are kept in memory only.
- **No external resources at runtime.** No CDNs, web fonts, analytics, telemetry or cloud APIs.
  All JavaScript, CSS, fonts (system fonts only), icons, the pdf.js worker, character maps,
  standard fonts and WebAssembly decoders are bundled into `dist/`.
- **Enforced, not just promised.** The page ships a strict `Content-Security-Policy`
  (`default-src 'self'`), so the browser itself refuses to load code, styles, fonts or images from
  other hosts, or to send data to them.
- **Tested as if the Internet did not exist.** The end-to-end tests abort and fail on any request
  to a non-local host.

## Repository architecture

```
offline-toolbox/
├── apps/pdf-toolbox/      ← the app (index.html, icon.svg, src/, tool.vite.mjs for pdf.js data)
├── shared/                ← design tokens/styles, React components (header, dialogs, tabs, toasts …)
├── scripts/
│   ├── build.mjs          ← builds the app into dist/ (dist/index.html is PDF Toolbox)
│   ├── dev.mjs            ← Vite dev server with hot reload
│   ├── serve.mjs          ← zero-dependency static server (also copied into dist/)
│   ├── verify-dist.mjs    ← structural/offline checks + "committed dist/ is up to date"
│   ├── generate-fixtures.mjs / screenshots.mjs
│   └── lib/               ← Vite config (CSP, theme bootstrap), paths, licence notices
├── tests/
│   ├── e2e/               ← Playwright tests against the built dist/ (root + subpath)
│   └── fixtures/          ← small self-made PDFs and images
├── archive/api-workbench/ ← abandoned API Workbench (reference only; not built or deployed)
├── dist/                  ← COMMITTED built site (serve this folder)
└── .github/workflows/ci.yml
```

**How it fits together**

- The app is a Vite build with a _relative_ base (`./`). That is what makes the same output work at
  `https://pcowhill.github.io/offline-toolbox/`, at `http://localhost:8080/` and inside any intranet
  sub-directory.
- The Vite configuration (`scripts/lib/vite-config.mjs`) injects the Content-Security-Policy, a
  no-flash theme bootstrap (light/dark/system) and `no-referrer`.
- `dist/pdf-toolbox/` is a tiny redirect page, so links to the app's old address keep working.
- Builds are deterministic, so CI can rebuild from scratch and compare with the committed `dist/`.

**Key libraries**

| Library                                                                  | Used for                                                                           | Licence    | Why                                                                                                               |
| ------------------------------------------------------------------------ | ---------------------------------------------------------------------------------- | ---------- | ----------------------------------------------------------------------------------------------------------------- |
| React 19 + zustand                                                       | UI and state                                                                       | MIT        | Mature, small state library, no runtime network needs                                                             |
| Vite (Rolldown) + TypeScript                                             | Build                                                                              | MIT        | Fast static builds with relative paths                                                                            |
| [PDF.js](https://mozilla.github.io/pdf.js/) (`pdfjs-dist`, legacy build) | Rendering, thumbnails, text extraction, rasterising                                | Apache-2.0 | The reference open-source PDF renderer; the legacy build supports older browsers often found on isolated networks |
| [pdf-lib](https://pdf-lib.js.org/)                                       | Creating/modifying PDFs: merge, split, rotate, annotations, forms, image embedding | MIT        | Pure JavaScript, works in the browser, robust AcroForm support                                                    |
| lucide-react                                                             | Icons (bundled SVG)                                                                | ISC        | Tree-shaken, no icon font download                                                                                |

The build writes `dist/THIRD-PARTY-NOTICES.txt` with the licence text of every bundled package;
pdf.js data files keep their licence files under `dist/pdfjs/`.

## Local development

Requirements: **Node.js 22+** (only for development — not needed to _use_ the built site).

```bash
npm ci                          # install exact dependency versions
npm run dev                     # hot-reloading dev server (http://localhost:5173)
npm run check                   # lint + typecheck + format check + unit tests
npm run test:e2e                # browser tests against dist/ (run `npm run build` first)
```

First-time Playwright setup (outside this sandbox): `npx playwright install chromium`.

## Production build

```bash
npm run build                   # cleans and rebuilds dist/
npm run verify:dist             # structural + offline checks of dist/
npm run verify:dist -- --git    # additionally fail if dist/ differs from what is committed
```

**`dist/` must be committed.** Whenever you change anything under `apps/`, `shared/`,
`scripts/` or dependencies, run `npm run build` and commit the resulting `dist/` changes together
with the source. CI rebuilds from scratch and fails if they differ.

## Serving `dist/` locally

Any static web server works; serve the `dist/` folder and open the printed address:

```bash
cd dist
python3 -m http.server 8080       # → http://localhost:8080/
# or, with Node.js:
node serve.mjs --port 8080        # bundled zero-dependency server
node serve.mjs --base /offline-toolbox/   # mimic the GitHub Pages sub-path
```

Use a web server rather than opening `index.html` from disk: browsers restrict module scripts and
web workers (used for PDF rendering) on `file://` pages.

## Transferring to an isolated network

1. On a connected computer, download the repository (GitHub → _Code_ → _Download ZIP_) or a
   `git clone`. Only the `dist/` folder is needed — no Node.js or npm on the target.
2. Copy it to the isolated machine (USB drive, file transfer, …).
3. Serve it, e.g. `cd dist && python3 -m http.server 8080 --bind 0.0.0.0`, or place it in an
   existing nginx/Apache document root (any sub-directory is fine).
4. Open `http://<host>:8080/` in a browser.

Notes for the isolated network:

- Plain `http://` intranet hosts are not "secure contexts"; the app accounts for that (e.g. the
  clipboard falls back to a compatible method).
- PDF Toolbox uses the pdf.js _legacy_ build for compatibility with older browsers; current
  Firefox ESR, Chrome/Chromium and Edge are recommended.

## Deployment (GitHub Pages)

`.github/workflows/ci.yml` runs on every pull request and on `main`:

1. `npm ci` → lint → typecheck → format check → unit tests
2. clean `npm run build`
3. verify that the committed `dist/` equals the clean build
4. Playwright end-to-end tests (root and `/offline-toolbox/` sub-path, Internet blocked)
5. on `main` only: publish the verified `dist/` to GitHub Pages

**One-time repository setting:** _Settings → Pages → Build and deployment → Source:_ select
**GitHub Actions**.

## Testing

- **Unit tests (Vitest, `npm test`)**: loading, merge, reorder, delete/extract (verifies removed
  pages are not left in the file), duplicates, rotation, split plans, annotation drawing and
  serialisation, image embedding, form detection/filling/flattening, redaction pipeline,
  images → PDF, image extraction, optimisation, ZIP writer, geometry and text layout.
- **End-to-end tests (Playwright, `npm run test:e2e`)** run against the built `dist/` served both at
  `/` and at `/offline-toolbox/`, with every non-local request aborted and console/CSP errors
  failing the test. They cover the site layout (the app opens at the root, old links redirect) and
  the user acceptance scenarios: PDF open/thumbnails/drag-reorder/rotate/delete/undo/merge/export,
  annotations and signatures, AcroForm filling (interactive and flattened), redaction verified by
  text extraction and stream inspection, images → PDF, page → PNG, split to ZIP, extraction of
  selected pages, scanned-page detection and file-size reduction.
- Fixtures in `tests/fixtures/` are generated by `npm run fixtures` (no third-party documents).

## Known limitations

- Existing PDF text cannot be edited (cover with whiteout and add new text instead).
- No OCR; no Word/Excel/PowerPoint conversion; no cryptographic digital signatures (signatures are
  visual marks); encrypted/password-protected PDFs cannot be edited; XFA forms unsupported; PDF
  JavaScript is never executed.
- Added text uses the standard PDF fonts (Western European characters only).
- Redacted pages become images (not searchable/selectable); forms are flattened when redacting.
- Merging keeps pages, links and form fields but not bookmarks/outlines.
- Image extraction and size optimisation support common encodings (JPEG, 8-bit RGB/grey/indexed
  lossless images); JPEG 2000, JBIG2, CCITT and CMYK images are reported as unsupported.
- Very large documents are limited by the memory of one browser tab.
- Only Chromium is exercised by the automated tests; Firefox and Edge are expected to work.
