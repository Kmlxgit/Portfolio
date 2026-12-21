// Browser tests (headless Chromium via playwright-core).
import { chromium } from 'playwright-core';
import { homedir } from 'node:os';
import { startServer } from './serve.mjs';

const PORT = 5055;
const URL_ = `http://localhost:${PORT}/`;
const CHROME = `${homedir()}/.cache/ms-playwright/chromium-1148/chrome-linux/chrome`;
const BG = '#050505';

const server = await startServer(PORT);
const browser = await chromium.launch({ executablePath: CHROME });

// Opens the site in a fresh context, fails the test on any console error / page error.
async function withPage(opts, fn) {
  const { init, block, url, media, allowErrors, ...ctxOpts } = opts;
  const ctx = await browser.newContext(ctxOpts);
  if (init) await ctx.addInitScript(init);
  if (block) await ctx.route(block, (route) => route.abort());
  ctx.setDefaultTimeout(5000);
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  if (!block) page.on('requestfailed', (r) => errors.push(`request failed: ${r.url()}`));
  if (media) await page.emulateMedia({ media });
  try {
    await page.goto(url || URL_);
    await fn(page, ctx);
    const unexpected = allowErrors ? errors.filter((e) => !allowErrors.test(e)) : errors;
    if (unexpected.length) throw new Error(`console errors: ${unexpected.join(' | ')}`);
  } finally {
    await ctx.close();
  }
}

const bg = (page) => page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--bg').trim().toLowerCase());
const assert = (cond, msg) => { if (!cond) throw new Error(msg); };
// The boot screen counts as gone once it is not rendered or fully transparent and click-through.
const bootGone = (page) => page.evaluate(() => {
  const el = document.getElementById('boot');
  if (!el) return true;
  const s = getComputedStyle(el);
  return s.display === 'none' || s.visibility === 'hidden' || (s.opacity === '0' && s.pointerEvents === 'none');
});

const tests = {
  async darkTheme() {
    for (const colorScheme of ['dark', 'light']) {
      await withPage({ colorScheme }, async (page) => {
        assert((await bg(page)) === BG, `expected ${BG} with ${colorScheme} system theme, got ${await bg(page)}`);
      });
    }
  },

  async bootScreenDismissesItself() {
    await withPage({ viewport: { width: 1280, height: 800 } }, async (page) => {
      assert(!(await bootGone(page)), 'boot screen did not show on a first visit');
      await page.waitForFunction(() => {
        const el = document.getElementById('boot');
        return !el || getComputedStyle(el).display === 'none';
      }, null, { timeout: 4000 });
      await page.click('.nav a[href="#work"]');
      await page.waitForTimeout(1600);
      const top = await page.evaluate(() => document.getElementById('work').getBoundingClientRect().top);
      assert(Math.abs(top) < 200, `nav click did not scroll to #work after boot (top ${top})`);
      await page.reload();
      assert(await bootGone(page), 'boot screen shown again on a repeat visit in the same session');
    });
  },

  async bootScreenSkippedForReducedMotion() {
    await withPage({ reducedMotion: 'reduce' }, async (page) => {
      assert(await bootGone(page), 'boot screen shown despite reduced motion');
    });
  },

  async bootScreenHidesEvenIfScriptFails() {
    await withPage({ block: '**/js/main.js', allowErrors: /^Failed to load resource: net::ERR_FAILED$/ }, async (page) => {
      await page.waitForTimeout(3600);
      assert(await bootGone(page), 'boot screen still covering the page when main.js fails');
    });
  },

  async hudTracksScroll() {
    await withPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' }, async (page) => {
      await page.evaluate(() => document.getElementById('experience').scrollIntoView());
      await page.waitForTimeout(400);
      const chapter = (await page.textContent('#hud-chapter')).replace(/\s+/g, ' ');
      assert(/experience/i.test(chapter), `HUD chapter did not follow scroll: "${chapter}"`);
      const pct = await page.textContent('#hud-pct');
      assert(/^\d{3}$/.test(pct.trim()) && pct.trim() !== '000', `HUD scroll percent not updated: "${pct}"`);
      const cur = await page.getAttribute('.dock a[aria-current]', 'href');
      assert(cur === '#experience', `menu marks ${cur} instead of #experience`);
    });
  },

  async navFocusVisible() {
    await withPage({ reducedMotion: 'reduce' }, async (page) => {
      for (let i = 0; i < 12; i++) {
        await page.keyboard.press('Tab');
        if (await page.evaluate(() => document.activeElement?.matches('.nav a'))) break;
      }
      assert(await page.evaluate(() => document.activeElement?.matches('.nav a')), 'could not tab to a nav link');
      const outline = await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle);
      assert(outline !== 'none', 'no visible focus ring on nav link');
    });
  },

  async bottomDockMarksSection() {
    await withPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' }, async (page) => {
      const box = await page.locator('.dock').boundingBox();
      assert(box && box.y + box.height >= 900 - 20, `menu is not docked to the bottom (bottom edge at ${box && box.y + box.height})`);
      assert((await page.getAttribute('.dock a[href="#top"]', 'aria-current')) === 'true', 'Home not marked current at the top');
      await page.click('.dock a[href="#skills"]');
      await page.waitForFunction(() => document.querySelector('.dock a[aria-current]')?.getAttribute('href') === '#skills', null, { timeout: 3000 });
      assert((await page.locator('.dock a[aria-current]').count()) === 1, 'more than one menu item marked current');
    });
  },

  async mobileDock() {
    await withPage({ viewport: { width: 390, height: 800 }, reducedMotion: 'reduce' }, async (page) => {
      const box = await page.locator('.dock').boundingBox();
      assert(box && box.width <= 390 && box.y + box.height >= 790, `dock not along the bottom of a phone screen (${JSON.stringify(box)})`);
      await page.click('.dock a[href="#contact"]');
      await page.waitForTimeout(400);
      const top = await page.evaluate(() => document.getElementById('contact').getBoundingClientRect().top);
      assert(Math.abs(top) < 200, `tapping Contact in the dock did not scroll there (top ${top})`);
      const cur = await page.getAttribute('.dock a[aria-current]', 'href');
      assert(cur === '#contact', `dock marks ${cur} instead of #contact`);
    });
  },

  async projectViewToggle() {
    await withPage({ reducedMotion: 'reduce' }, async (page) => {
      await page.click('[data-view="list"]');
      assert((await page.getAttribute('#project-list', 'data-view')) === 'list', 'list view not applied');
      assert((await page.getAttribute('[data-view="list"]', 'aria-pressed')) === 'true', 'list button not pressed');
      await page.click('[data-view="grid"]');
      assert((await page.getAttribute('#project-list', 'data-view')) === 'grid', 'grid view not restored');
    });
  },

  async portraitRendersAsAscii() {
    await withPage({ viewport: { width: 1440, height: 900 } }, async (page) => {
      await page.waitForFunction(() => Number(document.querySelector('.portrait-ascii')?.dataset.frames) > 2, null, { timeout: 8000 });
      assert(await page.evaluate(() => document.querySelector('.portrait').classList.contains('ascii-on')), 'ASCII mode not switched on');
      const lit = await page.evaluate(() => {
        const c = document.querySelector('.portrait-ascii');
        const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
        let n = 0;
        for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 0 && d[i] > 60) n++;
        return n;
      });
      assert(lit > 5000, `ASCII portrait looks empty (${lit} lit pixels)`);
      const alt = await page.getAttribute('.portrait img', 'alt');
      assert(alt && /Kamal/.test(alt), 'portrait photo lost its alt text');
      const stage = await page.evaluate(() => {
        const p = document.querySelector('.portrait').getBoundingClientRect();
        const foot = document.querySelector('.hero-foot').getBoundingClientRect();
        return { bottom: p.bottom, footTop: foot.top };
      });
      assert(stage.bottom <= stage.footTop + 1, `portrait overlaps the intro text (${Math.round(stage.bottom)} > ${Math.round(stage.footTop)})`);
    });
  },

  async portraitPhotoWithoutJs() {
    await withPage({ javaScriptEnabled: false }, async (page) => {
      const ok = await page.evaluate(async () => {
        const img = document.querySelector('.portrait img');
        if (!img.complete) await new Promise((r) => img.addEventListener('load', r));
        return img.naturalWidth > 0 && getComputedStyle(img).opacity === '1';
      });
      assert(ok, 'portrait photo not shown without JavaScript');
    });
  },

  async projectColumnsEqual() {
    // Six projects: 3 equal columns on desktop (two full rows), 2 on tablets, 1 on phones.
    for (const [width, cols] of [[1440, 3], [900, 2], [390, 1]]) {
      await withPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce' }, async (page) => {
        const boxes = await page.$$eval('#project-list > li', (els) => els.map((el) => { const r = el.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.width)]; }));
        const lefts = [...new Set(boxes.map((b) => b[0]))];
        const widths = [...new Set(boxes.map((b) => b[1]))];
        assert(lefts.length === cols, `${width}px: expected ${cols} columns, got ${lefts.length}`);
        assert(Math.max(...widths) - Math.min(...widths) <= 1, `${width}px: columns are not equal width (${widths.join(', ')})`);
      });
    }
  },
};

// Content/layout tests are registered from Task 3 onward.
const extra = await import('./e2e-content.mjs').then((m) => m.default({ withPage, assert, URL_ }), () => ({}));
Object.assign(tests, extra);

let failed = 0;
const only = process.argv[2];
for (const [name, fn] of Object.entries(tests)) {
  if (only && name !== only) continue;
  try { await fn(); console.log(`ok   ${name}`); }
  catch (e) { failed++; console.log(`FAIL ${name}: ${e.message.split('\n')[0]}`); }
}
await browser.close();
server.close();
console.log(failed ? `\n${failed} browser test(s) failed` : '\nall browser tests passed');
process.exit(failed ? 1 : 0);
