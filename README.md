# Doc Viewer

A lightweight, in-browser **.docx** viewer. Drop a Word document and read it instantly — nothing is uploaded, nothing is installed.

Built to be hosted on GitHub Pages: pure static files, all parsing happens client-side.

## Why

- **Privacy by default** — files never leave your device.
- **Fast** — ~10 KB app shell; the DOCX parser (mammoth.js) is lazy-loaded only when you open a file.
- **Beautiful** — editorial, paper-like reading surface with a serif body and generous margins.

## Stack

| Layer | Choice | Reason |
|---|---|---|
| Build | Vite + TypeScript | Smallest viable toolchain, zero runtime framework |
| Parsing | [mammoth.js](https://github.com/mwilliamson/mammoth.js) | Maps DOCX → semantic HTML |
| Sanitization | DOMPurify | Strips any scripts/event handlers from the converted HTML |
| Styling | Hand-written CSS variables | No utility framework needed for a one-screen app |

## Run locally

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
npm run preview   # serve dist/ locally
```

## Deploy to GitHub Pages

The repo is intended to be served from the custom domain `https://docs.daksh.be/`, so the build should use the root base path:

```bash
npm run build:pages
npm run deploy           # pushes dist/ to the gh-pages branch
```

Deployment is automated on pushes to `main` via [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml), which runs the same `npm run deploy` flow.

The repo includes a [`public/CNAME`](public/CNAME) file so the published Pages branch carries the custom domain automatically.

If you want to publish manually instead, keep the source in **Settings → Pages** pointed at the `gh-pages` branch and make sure the custom domain stays set to `docs.daksh.be`.

## Architecture

```
src/
├── main.ts                 # entry — mounts the app
├── ui/
│   ├── app.ts              # state machine: idle → loading → ready/error
│   ├── topbar.ts           # branding + actions
│   ├── dropzone.ts         # empty state + drag/drop
│   └── reader.ts           # renders the parsed document
├── parsers/
│   └── docx.ts             # lazy-imports mammoth + DOMPurify
└── styles/
    ├── app.css             # design tokens + shell
    └── document.css        # styles applied to the rendered .doc body
```

### Data flow

1. User drops a file → `dropzone` calls `onFile`.
2. `app` validates extension, transitions to `loading`.
3. `parsers/docx` dynamically imports mammoth (cached after first use), converts the ArrayBuffer, sanitizes the HTML.
4. `reader` renders the sanitized HTML inside `.doc`, picking up the editorial styling.

## Roadmap

- Add Markdown (`marked`) and plain-text support — cheap wins.
- PDF support via pdf.js — heavier, gated behind a separate route.
- Dark-mode toggle (currently follows system preference).
- Print-friendly stylesheet.
- Outline/sidebar generated from headings.
