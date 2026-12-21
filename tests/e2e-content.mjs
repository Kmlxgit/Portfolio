// Layout / content browser tests (registered into tests/e2e.mjs).
export default ({ withPage, assert, URL_ }) => ({
  async noOverflow320() {
    await withPage({ viewport: { width: 320, height: 700 } }, async (page) => {
      const { sw, cw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
      assert(sw <= cw, `horizontal overflow at 320px: scrollWidth ${sw} > clientWidth ${cw}`);
    });
  },

  async noClippedTextAt320() {
    // body clips horizontal overflow, so measure the text itself: big nowrap headings must fit the screen.
    await withPage({ viewport: { width: 320, height: 700 }, reducedMotion: 'reduce' }, async (page) => {
      const clipped = await page.evaluate(() => [...document.querySelectorAll('.giant, .hero-line, .contact-mail, .case-title, .statement span')]
        .map((el) => { const r = document.createRange(); r.selectNodeContents(el); return [el.textContent.trim(), r.getBoundingClientRect().right]; })
        .filter(([, right]) => right > innerWidth + 0.5));
      assert(clipped.length === 0, `text runs off a 320px screen: ${clipped.map(([t, r]) => `${t} (${Math.round(r)}px)`).join(', ')}`);
    });
  },

  async noJsContentVisible() {
    await withPage({ javaScriptEnabled: false }, async (page) => {
      const n = await page.locator('[data-reveal]').count();
      assert(n > 0, 'no [data-reveal] elements found');
      const op = await page.locator('[data-reveal]').last().evaluate((el) => getComputedStyle(el).opacity);
      assert(op === '1', `content hidden without JS (opacity ${op})`);
    });
  },

  async reducedMotionVisible() {
    await withPage({ reducedMotion: 'reduce' }, async (page) => {
      const ops = await page.$$eval('[data-reveal]', (els) => els.map((el) => getComputedStyle(el).opacity));
      assert(ops.length > 0, 'no [data-reveal] elements found');
      assert(ops.every((o) => o === '1'), `some content hidden with reduced motion: ${ops.join(',')}`);
    });
  },

  async revealOnScroll() {
    await withPage({ viewport: { width: 1280, height: 800 } }, async (page) => {
      const last = page.locator('[data-reveal]').last();
      await last.scrollIntoViewIfNeeded();
      await page.waitForTimeout(1200);
      const op = await last.evaluate((el) => getComputedStyle(el).opacity);
      assert(op === '1', `revealed element not visible after scrolling (opacity ${op})`);
    });
  },

  async faviconServed() {
    const res = await fetch(new URL('/favicon.svg', URL_));
    assert(res.status === 200, `favicon.svg status ${res.status}`);
  },

  async mainJsFailedContentVisible() {
    // The blocked script's own load failure is the only console error allowed.
    await withPage({ block: '**/js/main.js', allowErrors: /^Failed to load resource: net::ERR_FAILED$/ }, async (page) => {
      await page.waitForTimeout(1500);
      const ops = await page.$$eval('[data-reveal]', (els) => els.map((el) => getComputedStyle(el).opacity));
      assert(ops.length > 0 && ops.every((o) => o === '1'), `content hidden when main.js fails: ${ops.filter((o) => o !== '1').length}/${ops.length} hidden`);
    });
  },

  async printShowsAllContent() {
    await withPage({ media: 'print' }, async (page) => {
      const ops = await page.$$eval('[data-reveal]', (els) => els.map((el) => getComputedStyle(el).opacity));
      assert(ops.length > 0 && ops.every((o) => o === '1'), `content hidden in print: ${ops.filter((o) => o !== '1').length}/${ops.length} hidden`);
    });
  },

  async worksFromDisk() {
    const file = 'file://' + new URL('../site/index.html', import.meta.url).pathname;
    // Chrome blocks <link rel=preload crossorigin> fonts over file:// (browser rule); the @font-face loads still work.
    const preloadCors = /fonts\/(inter-var-latin|unbounded-var-latin)\.woff2|^Failed to load resource: net::ERR_FAILED$/;
    await withPage({ url: file, allowErrors: preloadCors }, async (page) => {
      await page.waitForTimeout(300);
      const bg = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--bg').trim());
      assert(bg !== '', 'stylesheet not applied when opened from disk');
      const fontOk = await page.evaluate(async () => { await document.fonts.ready; return document.fonts.check('16px Inter'); });
      assert(fontOk, 'Inter font not loaded when opened from disk');
      const resume = await page.getAttribute('a[download]', 'href');
      assert(!resume.startsWith('/'), `resume link is root-absolute (${resume}); breaks from disk`);
    });
  },

  async resumeServed() {
    const res = await fetch(new URL('/resume.pdf', URL_));
    assert(res.status === 200, `resume.pdf status ${res.status}`);
    assert((res.headers.get('content-type') || '').includes('application/pdf'), 'resume.pdf wrong content-type');
  },
});
