// House style for the copy: no em or en dashes, no accented letters (write "resume", not the accented form).
// Runs over everything in site/ that is text, plus the README.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
const files = [...walk(join(root, 'site')).filter((f) => /\.(html|css|js|svg)$/.test(f)), join(root, 'README.md')];

const rules = [
  ['em/en dash', /[\u2013\u2014\u2012\u2015]|&(mdash|ndash);|&#(8211|8212|x2013|x2014);/gi],
  ['accented letter', /[\u00c0-\u00ff]|&[a-z]+(acute|grave|circ|uml|tilde|cedil);/gi],
];

let failed = 0;
for (const f of files) {
  const lines = readFileSync(f, 'utf8').split('\n');
  for (const [name, re] of rules) {
    lines.forEach((line, i) => {
      const hits = line.match(re);
      if (hits) { failed++; console.log(`FAIL ${name} in ${relative(root, f)}:${i + 1}: ${hits.join(' ')}`); }
    });
  }
}
console.log(failed ? `\n${failed} copy check(s) failed` : `ok   ${files.length} files: no dashes, no accents\n\nall copy checks passed`);
process.exit(failed ? 1 : 0);
