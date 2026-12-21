# AI/ML Portfolio Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a one-page, typography-led AI/ML Engineer portfolio with warm light and dark themes, deployable as static files.

**Architecture:**
- `site/` holds the deployable page: `index.html`, one CSS file, one small JS file, self-hosted fonts and `resume.pdf`.
- `tests/` holds Node scripts that check colour contrast, the size budget and in-browser behaviour.
- Nothing in `tests/` ships.
- Vercel serves `site/` as-is, with no build step.

**Tech Stack:** HTML, CSS (custom properties), vanilla JS, WOFF2 fonts (Instrument Serif and Inter variable, Latin subset). For tests: Node 18 and `playwright-core` (dev only), using the Chromium already at `~/.cache/ms-playwright/chromium-1148`.

**Spec:** `docs/superpowers/specs/2026-12-21-portfolio-design.md`

## Global Constraints
- No pure white (`#fff`) and no pure black (`#000`) anywhere in `site/`.
- Every text and background pair in both themes is at least 4.5:1 contrast (WCAG AA body text).
- `site/` excluding `resume.pdf` stays at or under **250 KB** total.
- No frameworks and no third-party requests at runtime: no CDNs, no Google Fonts links, no analytics.
- No phone number anywhere in `site/`.
- Radius: cards `20px`, buttons and pills `999px`.
- Content is the resume (Dec 2026) and the GitHub repos named in the spec, with no invented facts or numbers.

## Review Focus
1. **JS disabled or failed:** all content is visible. The reveal animation only hides elements once JS has added `.js` to `<html>`. (Task 3 test: `noJsContentVisible`.)
2. **Narrow phone (320px):** no horizontal scroll. (Task 3 test: `noOverflow320`.)
3. **`localStorage` throws (private mode):** the toggle still switches the theme, with no console error. (Task 2 test: `toggleWithoutStorage`.)
4. **`prefers-reduced-motion: reduce`:** no transitions on reveal, and content is visible immediately. (Task 3 test: `reducedMotionVisible`.)
5. **Keyboard users:** the theme toggle and every button have a visible focus ring, and the toggle has an `aria-label` that names the theme it switches to. (Task 2 test: `toggleAccessible`.)

---

### Task 1: Scaffold, palette tokens, fonts, contrast test

**Files:**
- Create: `package.json` (private, `"type": "module"`, devDependency `playwright-core@1.48.2`, scripts `test`, `test:contrast`, `test:size`, `test:e2e`, `serve`)
- Create: `.gitignore` (`node_modules`)
- Create: `vercel.json` (`outputDirectory: "site"`, empty `buildCommand`, cache headers: `/fonts/(.*)` gets 1 year immutable; everything else gets `max-age=3600`)
- Create: `site/css/style.css`: tokens, base type and layout primitives
- Create: `site/fonts/instrument-serif-400.woff2`, `instrument-serif-400-italic.woff2`, `inter-var-latin.woff2` (from the `@fontsource/instrument-serif` and `@fontsource-variable/inter` npm tarballs; Latin subset only)
- Create: `site/resume.pdf` (copy of `~/Desktop/Kamal_Sagpariya_AI_ML_Engineer.pdf`)
- Test: `tests/contrast.mjs`, `tests/size.mjs`

**Interfaces:**
- Produces CSS custom properties on `:root` (light) and `:root[data-theme="dark"]` (dark): `--bg`, `--surface`, `--text`, `--muted`, `--accent`, `--line`. Later tasks use only these for colour.
- A `@media (prefers-color-scheme: dark)` block applies the dark values to `:root:not([data-theme="light"])`.
- Produces font families `--serif: "Instrument Serif"` and `--sans: "Inter"`.

- [ ] **Step 1: Write `tests/contrast.mjs`**
  - Parse both token blocks out of `site/css/style.css`.
  - Compute the WCAG relative-luminance ratio.
  - Assert at least 4.5 for `text/bg`, `text/surface`, `muted/bg`, `muted/surface`, `accent/bg` and `accent/surface` in both themes.
  - Assert no colour value in `site/` is `#fff`, `#ffffff`, `#000` or `#000000` (case-insensitive).
  - Exit non-zero on failure and print each pair with its ratio.
- [ ] **Step 2: Write `tests/size.mjs`**
  - Sum the bytes of every file under `site/` except `resume.pdf`.
  - Assert the total is at most 256000. Print a per-file table.
- [ ] **Step 3: Run `npm run test:contrast`.** Expected: FAIL (no stylesheet yet).
- [ ] **Step 4: Write the tokens, `@font-face` rules and base styles in `site/css/style.css`.**
  - Starting palette (adjust until the contrast test passes):
    - Light: bg `#F3EDE2`, surface `#EAE2D3`, text `#231D17`, muted `#5E5447`, accent `#7A5326`, line `#D8CDB9`.
    - Dark: bg `#17140F`, surface `#211C16`, text `#EDE5D6`, muted `#A89D8B`, accent `#D2AE72`, line `#332B22`.
  - `font-display: swap` on every `@font-face`.
- [ ] **Step 5: Fetch the fonts and copy the resume into `site/`.**
  - Run `npm i` (installs `playwright-core`).
  - Fonts via `npm pack`, unpacked in a temp dir.
- [ ] **Step 6: Run `npm run test:contrast && npm run test:size`.** Expected: PASS.
- [ ] **Step 7: Commit.** `git add -A && git commit -m "Scaffold site, palette tokens, fonts, tests"`

### Task 2: Theme handling (no flash, toggle, persistence)

**Files:**
- Create: `site/index.html` skeleton: `<head>` meta, the inline theme bootstrap script, header with name and toggle, empty `<main>`, footer
- Create: `site/js/main.js`
- Create: `tests/serve.mjs`: a static file server for `site/` on a port given as argument (Node `http`, correct MIME types for `.html .css .js .woff2 .pdf .svg`)
- Test: `tests/e2e.mjs`, using a shared `withPage(opts, fn)` helper. It launches Chromium from `~/.cache/ms-playwright/chromium-1148/chrome-linux/chrome`, starts `serve.mjs` on port 5055, collects console errors, and fails the test if there are any.

**Interfaces:**
- Inline `<head>` script. Before first paint, it reads `localStorage.getItem('theme')` inside a try/catch; when the stored value is `light` or `dark`, it sets `document.documentElement.dataset.theme` to it. It always adds class `js` to `<html>`.
- `main.js` exports nothing.
  - It wires `button#theme-toggle`. A click switches to the opposite of the effective theme: `data-theme` if set, otherwise from `matchMedia('(prefers-color-scheme: dark)')`.
  - It stores the choice in a try/catch.
  - It sets `aria-label` to `"Switch to dark theme"` or `"Switch to light theme"`.

- [ ] **Step 1: Write the e2e tests.**
  - `systemDarkRespected`: with `colorScheme: 'dark'` and no stored value, the computed `--bg` on `<html>` equals the dark bg.
  - `togglePersists`: click the toggle, reload, `data-theme` is unchanged.
  - `toggleWithoutStorage`: an init script makes `localStorage` getters throw; clicking the toggle still flips `data-theme`, with no console errors.
  - `toggleAccessible`: the toggle's `aria-label` matches `/Switch to (dark|light) theme/`; after `keyboard.press('Tab')` until it is focused, its computed `outline-style` is not `none`.
- [ ] **Step 2: Run `npm run test:e2e`.** Expected: FAIL (no toggle).
- [ ] **Step 3: Implement the skeleton, the bootstrap script, `main.js` and the toggle styles.**
  - The toggle is a 40px round button with an inline SVG sun and moon; the icon swaps with CSS on `data-theme` and the media query.
  - Focus ring: `outline: 2px solid var(--accent); outline-offset: 3px` on `:focus-visible`.
- [ ] **Step 4: Run `npm run test:e2e`.** Expected: PASS.
- [ ] **Step 5: Commit.** `git commit -am "Theme toggle with no-flash bootstrap"` (add the new files first).

### Task 3: Content sections, layout and reveal motion

**Files:**
- Modify: `site/index.html` (all sections), `site/css/style.css` (section styles), `site/js/main.js` (reveal)
- Test: `tests/e2e.mjs` (new cases), `tests/content.mjs`

**Interfaces:**
- Section ids, used by the header nav: `#work`, `#experience`, `#skills`, `#projects`, `#about` (certifications and education), `#contact`.
- Reveal: elements with `[data-reveal]` start at `opacity:0; translateY(12px)` only under `.js` and only without reduced motion. An `IntersectionObserver` adds `.in`.

**Exact content:** taken verbatim from the resume. The headline is `AI/ML Engineer` with the line `Computer vision & LLM systems, from model to production API.` Case studies:
- **CricVision API.** Metrics: `65% → 90%` ball-tracking accuracy, `5` custom YOLO models, `12` body keypoints.
- **Blog Interlinker.** Metrics: `~170` blogs, `9`-step resumable pipeline, similarity `≥ 0.80`.
- **Recipe Scraper API.** Metrics: `4` platforms, `100 req/hr` per key, SHA-256 hashed keys.

Each case study gets a small inline SVG diagram (pipeline boxes and arrows drawn with `currentColor` and `var(--accent)`, under 2 KB each).

GitHub projects with links (`https://github.com/Kmlxgit/<repo>`):
- QA Platform (live: `https://qa-system-orpin.vercel.app`)
- ML-heart-disease-predictor
- bigMart-sales-prediction-model
- Email-spam-model
- TensorTonic-Solutions
- OpenCV-Learn

Contact:
- `mailto:kamal07.work@gmail.com`
- LinkedIn `https://www.linkedin.com/in/kamal-sagpariya-00461226b/`
- GitHub `https://github.com/Kmlxgit`
- Resume `/resume.pdf` (with the `download` attribute)

- [ ] **Step 1: Write `tests/content.mjs`.**
  - It reads `site/index.html`.
  - Every `href="#x"` must have a matching `id="x"`.
  - The strings `CricVision`, `Blog Interlinker`, `Recipe Scraper`, `Bosc Tech Labs`, `Darshan University` and `8.41` must be present.
  - No phone-like pattern `/\+?\d[\d\s-]{9,}\d/` in visible text.
  - Each `target="_blank"` link must have `rel` containing `noopener`.
- [ ] **Step 2: Add the e2e cases.**
  - `noOverflow320`: at viewport 320×700, `scrollWidth <= clientWidth`.
  - `noJsContentVisible`: with `javaScriptEnabled: false`, the first `[data-reveal]` has computed opacity `1`.
  - `reducedMotionVisible`: with `reducedMotion: 'reduce'`, every `[data-reveal]` has opacity `1` without scrolling.
  - `resumeServed`: GET `/resume.pdf` returns 200 with `application/pdf`.
- [ ] **Step 3: Run `npm test`.** Expected: the new tests FAIL.
- [ ] **Step 4: Implement the sections, styles and reveal.**
  - Max content width `68rem`; serif display headings via `clamp()`.
  - Case-study cards: `--surface` with a `1px var(--line)` border, radius 20px; metrics set in large serif.
  - Experience is a vertical timeline.
  - Skills are pill tags.
  - The project grid is 1, 2 or 3 columns, auto-fit, `minmax(18rem, 1fr)`.
- [ ] **Step 5: Run `npm test`.** Expected: all PASS, size at most 250 KB.
- [ ] **Step 6: Commit.** `git commit -am "Portfolio content, layout and reveal motion"`

### Task 4: Meta, favicon, final verification

**Files:**
- Modify: `site/index.html`, adding:
  - `<title>Kamal Sagpariya — AI/ML Engineer</title>`
  - a description
  - OG and Twitter tags (text only, no image)
  - `theme-color` per scheme
  - `<link rel="preload">` for the Inter and Instrument Serif regular files
- Create: `site/favicon.svg` (the monogram "KS" in serif, accent on bg, under 1 KB)
- Create: `README.md` (how to preview, test and deploy)

- [ ] **Step 1: Add the meta tags, the favicon and the README.**
- [ ] **Step 2: Run `npm test`.** Expected: PASS.
- [ ] **Step 3: Take screenshots** of light and dark themes at 1440×900 and 390×844 (full page) into the scratchpad. Inspect them for spacing, hierarchy and contrast, and fix anything off.
- [ ] **Step 4: Commit.** `git commit -am "Meta, favicon, README"`
