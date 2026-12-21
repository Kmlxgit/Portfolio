// Layout / content browser tests (registered into tests/e2e.mjs).
export default ({ withPage, assert, URL_ }) => ({
  async noOverflow320() {
    await withPage({ viewport: { width: 320, height: 700 } }, async (page) => {
      const { sw, cw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
      assert(sw <= cw, `horizontal overflow at 320px: scrollWidth ${sw} > clientWidth ${cw}`);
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

  async resumeServed() {
    const res = await fetch(new URL('/resume.pdf', URL_));
    assert(res.status === 200, `resume.pdf status ${res.status}`);
    assert((res.headers.get('content-type') || '').includes('application/pdf'), 'resume.pdf wrong content-type');
  },
});
