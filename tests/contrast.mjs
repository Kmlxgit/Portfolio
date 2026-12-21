// Checks WCAG AA contrast for every text/background token pair in both themes,
// and that no pure white or pure black is used anywhere in site/.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const css = readFileSync(new URL('../site/css/style.css', import.meta.url), 'utf8');

function tokens(selectorRe) {
  const m = css.match(selectorRe);
  if (!m) throw new Error(`token block not found: ${selectorRe}`);
  const out = {};
  for (const [, k, v] of m[1].matchAll(/--(bg|surface|text|muted|accent|line):\s*(#[0-9a-fA-F]{6})/g)) out[k] = v;
  return out;
}

const lum = (hex) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

const themes = {
  light: tokens(/:root\s*\{([^}]*)\}/),
  dark: tokens(/:root\[data-theme="dark"\]\s*\{([^}]*)\}/),
};

let failed = 0;
// The system-dark block must stay identical to the toggled dark theme.
const sysDark = tokens(/:root:not\(\[data-theme="light"\]\)\s*\{([^}]*)\}/);
for (const k of Object.keys(themes.dark)) {
  if (sysDark[k] !== themes.dark[k]) { console.log(`FAIL system-dark --${k} ${sysDark[k]} != ${themes.dark[k]}`); failed++; }
}
for (const [name, t] of Object.entries(themes)) {
  for (const fg of ['text', 'muted', 'accent']) {
    for (const bg of ['bg', 'surface']) {
      if (!t[fg] || !t[bg]) { console.log(`FAIL ${name}: missing --${fg} or --${bg}`); failed++; continue; }
      const r = ratio(t[fg], t[bg]);
      const ok = r >= 4.5;
      if (!ok) failed++;
      console.log(`${ok ? 'ok  ' : 'FAIL'} ${name.padEnd(5)} ${fg.padEnd(6)} on ${bg.padEnd(7)} ${r.toFixed(2)}:1`);
    }
  }
}

const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
for (const f of walk(new URL('../site', import.meta.url).pathname).filter((f) => /\.(css|html|js|svg)$/.test(f))) {
  const bad = readFileSync(f, 'utf8').match(/#(fff|ffffff|000|000000)\b|\b(white|black)\b(?=\s*[;,)])/gi);
  if (bad) { console.log(`FAIL pure white/black in ${f}: ${bad.join(', ')}`); failed++; }
}

if (failed) { console.log(`\n${failed} contrast check(s) failed`); process.exit(1); }
console.log('\nall contrast checks passed');
