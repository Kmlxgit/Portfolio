// Checks WCAG AA contrast for the text/background tokens of the (single, dark) theme,
// and that no pure white or pure black is used anywhere in site/.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const css = readFileSync(new URL('../site/css/style.css', import.meta.url), 'utf8');
const block = css.match(/:root\s*\{([^}]*)\}/);
if (!block) throw new Error(':root token block not found');
const t = {};
for (const [, k, v] of block[1].matchAll(/--(bg|surface|text|muted|accent|signal|dim):\s*(#[0-9a-fA-F]{6})/g)) t[k] = v;

const lum = (hex) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

let failed = 0;
// Body-size text needs 4.5:1. --dim is only used for display type (large text), which needs 3:1.
const pairs = [['text', 4.5], ['muted', 4.5], ['accent', 4.5], ['signal', 4.5], ['dim', 3]];
for (const [fg, min] of pairs) {
  for (const bg of ['bg', 'surface']) {
    if (!t[fg] || !t[bg]) { console.log(`FAIL missing --${fg} or --${bg}`); failed++; continue; }
    const r = ratio(t[fg], t[bg]);
    const ok = r >= min;
    if (!ok) failed++;
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${fg.padEnd(6)} on ${bg.padEnd(7)} ${r.toFixed(2)}:1 (min ${min})`);
  }
}

const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
for (const f of walk(new URL('../site', import.meta.url).pathname).filter((f) => /\.(css|html|js|svg)$/.test(f))) {
  const bad = readFileSync(f, 'utf8').match(/#(fff|ffffff|000|000000)\b|\b(white|black)\b(?=\s*[;,)])/gi);
  if (bad) { console.log(`FAIL pure white/black in ${f}: ${bad.join(', ')}`); failed++; }
}

if (failed) { console.log(`\n${failed} contrast check(s) failed`); process.exit(1); }
console.log('\nall contrast checks passed');
