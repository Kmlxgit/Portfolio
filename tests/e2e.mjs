// Browser tests (headless Chromium via playwright-core).
import { chromium } from 'playwright-core';
import { homedir } from 'node:os';
import { startServer } from './serve.mjs';

const PORT = 5055;
const URL_ = `http://localhost:${PORT}/`;
const CHROME = `${homedir()}/.cache/ms-playwright/chromium-1148/chrome-linux/chrome`;
const DARK_BG = '#17140f';
const LIGHT_BG = '#f3ede2';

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
const theme = (page) => page.evaluate(() => document.documentElement.dataset.theme || null);
const assert = (cond, msg) => { if (!cond) throw new Error(msg); };

const tests = {
  async systemDarkRespected() {
    await withPage({ colorScheme: 'dark' }, async (page) => {
      assert((await bg(page)) === DARK_BG, `expected dark bg, got ${await bg(page)}`);
    });
    await withPage({ colorScheme: 'light' }, async (page) => {
      assert((await bg(page)) === LIGHT_BG, `expected light bg, got ${await bg(page)}`);
    });
  },

  async togglePersists() {
    await withPage({ colorScheme: 'light' }, async (page) => {
      await page.click('#theme-toggle');
      assert((await theme(page)) === 'dark', 'toggle did not switch to dark');
      assert((await bg(page)) === DARK_BG, 'dark bg not applied after toggle');
      await page.reload();
      assert((await theme(page)) === 'dark', 'theme not persisted across reload');
      await page.click('#theme-toggle');
      assert((await theme(page)) === 'light', 'toggle did not switch back to light');
    });
  },

  async toggleWithoutStorage() {
    const init = () => {
      Object.defineProperty(window, 'localStorage', { get() { throw new Error('storage blocked'); } });
    };
    await withPage({ colorScheme: 'dark', init }, async (page) => {
      await page.click('#theme-toggle');
      assert((await theme(page)) === 'light', 'toggle failed when storage is blocked');
    });
  },

  async toggleAccessible() {
    await withPage({ colorScheme: 'light' }, async (page) => {
      const label = await page.getAttribute('#theme-toggle', 'aria-label');
      assert(/^Switch to dark theme$/.test(label || ''), `bad aria-label: ${label}`);
      await page.click('#theme-toggle');
      const label2 = await page.getAttribute('#theme-toggle', 'aria-label');
      assert(label2 === 'Switch to light theme', `aria-label not updated: ${label2}`);
      for (let i = 0; i < 30; i++) {
        await page.keyboard.press('Tab');
        if (await page.evaluate(() => document.activeElement?.id === 'theme-toggle')) break;
      }
      const outline = await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle);
      assert(outline !== 'none', 'no visible focus ring on theme toggle');
    });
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
