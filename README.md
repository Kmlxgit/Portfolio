# Kamal Sagpariya // AI/ML Engineer portfolio

A single static page: hand-written HTML, CSS and a little JavaScript. No framework, no build step, no trackers.
The whole site is about 250 KB (a third of it the portrait photo), plus the 100 KB resume PDF.

The look is a dark HUD style: wide display type, small monospace labels with `//` separators, numbered
project sheets, a section menu docked to the bottom of a framed screen, a scrolling ticker, a short boot screen, and a portrait in the hero drawn as live ASCII with green code rain
(a finer grid of characters on the face keeps it recognisable).

```
site/            everything that gets deployed
  index.html     all content lives here
  css/style.css  colour tokens at the top, then type and layout
  js/portrait.js the hero portrait as ASCII on a canvas (the photo stays for screen readers, no-JS and print)
  kamal.webp     the portrait: cut out, toned to the site's black and white, 741 x 820
  js/main.js     boot screen, letter reveal, HUD and bottom menu, project view toggle, clocks
  fonts/         Unbounded, JetBrains Mono, Inter (self-hosted, SIL Open Font License)
  resume.pdf     the "Download resume" file
  favicon.svg
tests/           checks; not deployed
```

## Preview locally

```bash
npm install          # only needed for the browser tests
npm run serve        # then open http://localhost:5055
```

You can also just open `site/index.html` in a browser.

## Run the checks

```bash
npm test
```

- **contrast**: every text colour passes WCAG AA on its background; no pure white or black.
- **size**: `site/` (without the PDF) stays under 250 KB.
- **content**: nav links resolve, key facts are present (Bosc Tech Labs in Gandhinagar),
  no phone number, safe external links, meta tags.
- **copy**: no em or en dashes and no accented letters anywhere in the site or this README.
- **e2e**: headless Chromium. The boot screen shows once per session, gets out of the way by itself even
  if the script fails, and is skipped with reduced motion. The HUD and the bottom menu follow the scroll, the
  menu works on phones, the project grid/list toggle works, the projects sit in equal columns, the portrait renders as ASCII (and as a
  plain photo without JS) without covering the intro, keyboard focus is visible, there is no sideways
  scroll at 320px, and content stays visible with JS off, with reduced motion and in print.

The browser tests use the Chromium that Playwright installs at `~/.cache/ms-playwright/chromium-1148`
(run `npx playwright@1.48.2 install chromium` once if it's missing). Stop `npm run serve` first, because
the tests start their own server on port 5055.

## Deploy

`vercel.json` (Vercel) and `netlify.toml` (Netlify) both serve `site/` as is, with no build step.
Any static host works: upload the contents of `site/`.
