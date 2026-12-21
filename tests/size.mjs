// Size budget: everything in site/ except resume.pdf must be <= 250 KB.
import { readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const root = new URL('../site', import.meta.url).pathname;
const BUDGET = 256000;
const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
const files = walk(root).map((f) => [relative(root, f), statSync(f).size]).sort((a, b) => b[1] - a[1]);
let total = 0;
for (const [f, s] of files) {
  console.log(`${(s / 1024).toFixed(1).padStart(8)} KB  ${f}`);
  if (f !== 'resume.pdf') total += s;
}
console.log(`\ntotal (excluding resume.pdf): ${(total / 1024).toFixed(1)} KB / ${(BUDGET / 1024).toFixed(0)} KB`);
if (total > BUDGET) { console.log('FAIL: over budget'); process.exit(1); }
console.log('size budget ok');
