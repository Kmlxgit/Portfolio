# Kamal Sagpariya — AI/ML Engineer portfolio (design)

## Intent
Replace the 2-year-old SDE portfolio (3D, ~8 MB) with one that presents Kamal as an
**AI/ML Engineer**. Audience: recruiters and hiring managers who skim for about a minute, then
download the resume or send an email. Look: elegant, rich, minimal.

## Goals
- Content from the resume (Dec 2026) and public GitHub (`Kmlxgit`).
- Light and dark mode: follows the system setting, has a toggle, remembers the choice, and
  never flashes the wrong theme on load.
- Warm palette: beige instead of white, warm near-black instead of black. Every text and
  background pair passes WCAG AA contrast.
- Rounded corners: 20px on cards, pill-shaped buttons.
- Very light: a few hundred KB total including fonts and the resume PDF. No framework, no 3D.

## Non-goals
- No screenshots or videos (the user has none). Visual interest comes from typography, metrics
  and small inline SVG diagrams.
- No CMS, blog or contact form backend.

## Anti-goals
- Anything that feels like a template or a "dev portfolio".
- Pure white or pure black.
- Heavy JavaScript.
- A phone number on the public page.

## Approaches
1. **Plain HTML + CSS + a little vanilla JS (chosen).** Smallest possible, no build step, easy to
   host anywhere (Vercel or static hosting).
2. Vite + React. Familiar from the old site, but adds a bundle and a build for a single static page.
3. Astro or another static site generator. Ships zero JS too, but adds tooling for no gain at this size.

## Decisions (approved)
- New project at `~/Desktop/kamal-portfolio`. The old `Portfolio` repo stays untouched.
- Typography-only design: no screenshots.
- Self-hosted fonts. Headings: an elegant serif (Fraunces or Instrument Serif). Body:
  Inter or a similar sans-serif. Subset to Latin, WOFF2.
- Palette:
  - Light: beige paper background, ink-brown text, muted bronze accent.
  - Dark: warm charcoal background, cream text, soft gold accent.
- Contact: email, LinkedIn and GitHub. No phone number.
- Page sections, in order:
  1. Hero: name, role line, short intro; buttons for Resume, Email and GitHub.
  2. Selected work: 3 case studies (CricVision API, Blog Interlinker, Recipe Scraper API), each
     with its problem, key numbers, approach and tech. These are company work, so there are
     no code links.
  3. Experience timeline: Bosc Tech Labs, AI/ML Engineer (May 2026 – present) and AI/ML Intern
     (Nov 2025 – Apr 2026).
  4. Skills in 3 groups: ML & Computer Vision; Python, LLM & Backend; Cloud & DevOps.
  5. More projects from GitHub, linked: QA Platform (live), Heart disease predictor, BigMart
     sales model, Email spam model, TensorTonic solutions, OpenCV experiments.
  6. Certifications and education.
  7. Contact and footer.
- Gentle reveal-on-scroll, turned off for visitors who prefer reduced motion.

## Left to the builder
- Exact hex values, checked against WCAG AA.
- Type scale and spacing.
- Small SVG diagram per case study.
- SEO and OG meta tags.
- Favicon.
- The resume PDF is copied into the site as `/resume.pdf`.
