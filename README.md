# Kamal Sagpariya — AI/ML Engineer portfolio

A single static page: hand-written HTML, CSS and a little JavaScript. No framework, no build step, no trackers.
The whole site is about 130 KB, plus the 100 KB résumé PDF.

```
site/            ← everything that gets deployed
  index.html     ← all content lives here
  css/style.css  ← colours (light + dark tokens at the top), type and layout
  js/main.js     ← theme toggle + scroll reveal
  fonts/         ← Instrument Serif + Inter (self-hosted, SIL Open Font License)
  resume.pdf     ← the "Download résumé" file
  favicon.svg
tests/           ← checks; not deployed
```

## Preview locally

```bash
npm install          # only needed for the browser tests
npm run serve        # → http://localhost:5055
```

You can also just open `site/index.html` in a browser.

## Run the checks

```bash
npm test
```

- **contrast** — every text colour passes WCAG AA on its background in both themes; no pure white or black.
- **size** — `site/` (without the PDF) stays under 250 KB.
- **content** — nav links resolve, key facts are present, no phone number, safe external links, meta tags.
- **e2e** — headless Chromium: theme follows the system, toggle works and persists (even with storage
  blocked), keyboard focus is visible, no sideways scroll at 320px, content visible with JS off or
  reduced motion.

The browser tests use the Chromium that Playwright installs at `~/.cache/ms-playwright/chromium-1148`
(run `npx playwright@1.48.2 install chromium` once if it's missing).

## Update content

- Text: edit `site/index.html`.
- Résumé: replace `site/resume.pdf` (keep the name).
- Colours: the `--bg / --surface / --text / --muted / --accent / --line` tokens at the top of
  `site/css/style.css`. Keep the three dark blocks identical. `npm run test:contrast` checks both.

## Deploy (Vercel)

`vercel.json` serves `site/` as-is with no build. Import the repo in Vercel (framework: "Other"), or run
`npx vercel --prod` from this folder. Any static host works — just upload the `site/` folder.
