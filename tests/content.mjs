// Static checks on site/index.html content.
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../site/index.html', import.meta.url), 'utf8');
const text = html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '').replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, ' ');
let failed = 0;
const check = (ok, msg) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${msg}`); if (!ok) failed++; };

const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
for (const [, target] of html.matchAll(/href="#([^"]+)"/g)) check(ids.has(target), `anchor #${target} has a matching id`);

for (const s of ['CricVision', 'Blog Interlinker', 'Recipe Scraper', 'Bosc Tech Labs', 'Darshan University', '8.41', 'AI/ML Engineer'])
  check(text.includes(s), `mentions "${s}"`);

for (const id of ['work', 'experience', 'skills', 'projects', 'about', 'contact']) check(ids.has(id), `section #${id} exists`);

// A phone number = 10+ digits separated by at most single spaces/dashes.
const phone = text.replace(/\s+/g, ' ').match(/(?:\+?\d[ -]?){10,}/);
check(!phone, `no phone-like number in visible text${phone ? ` (found "${phone[0]}")` : ''}`);

for (const [tag] of html.matchAll(/<a\b[^>]*target="_blank"[^>]*>/g))
  check(/rel="[^"]*noopener/.test(tag), `target=_blank link has rel=noopener: ${tag.slice(0, 70)}`);

check(/href="resume\.pdf"[^>]*download/.test(html), 'resume link points to resume.pdf (relative) with download');
check(/href="mailto:kamal07\.work@gmail\.com"/.test(html), 'email link present');
check(!/https?:\/\/(fonts\.googleapis|fonts\.gstatic|cdn\.|unpkg|cdnjs)/.test(html), 'no third-party runtime requests');

check(/<title>Kamal Sagpariya — AI\/ML Engineer<\/title>/.test(html), 'page title');
check(/<meta name="description" content="[^"]{50,}"/.test(html), 'meta description');
for (const prop of ['og:title', 'og:description', 'og:type']) check(html.includes(`property="${prop}"`), `meta ${prop}`);
check(/<link rel="icon" href="favicon\.svg" type="image\/svg\+xml"/.test(html), 'svg favicon linked');
check(/<meta name="theme-color" content="#[0-9a-f]{6}" media="\(prefers-color-scheme: light\)"/.test(html), 'theme-color for light');
check(/<link rel="preload" href="fonts\/inter-var-latin\.woff2" as="font" type="font\/woff2" crossorigin/.test(html), 'body font preloaded');

// Claims must come from the résumé: no job-preference claims, and don't place the company in a city.
check(!/remote/i.test(text), 'no unsupported "remote work" claim');
check(!/Bosc Tech Labs in /.test(text.replace(/\s+/g, ' ')), 'company not placed in a city');

if (failed) { console.log(`\n${failed} content check(s) failed`); process.exit(1); }
console.log('\nall content checks passed');
