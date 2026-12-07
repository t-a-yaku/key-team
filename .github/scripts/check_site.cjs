// Перевірка сторінок курсу: внутрішні посилання і ширина 320 px.
// Запуск: node .github/scripts/check_site.cjs
const { readFileSync, readdirSync, existsSync } = require('node:fs');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');

const root = process.cwd();
const pages = readdirSync(root).filter(f => f.endsWith('.html')).sort();
const errors = [];
const ids = Object.fromEntries(pages.map(p => {
  const html = readFileSync(resolve(root, p), 'utf8');
  return [p, new Set([...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]))];
}));

// 1. Внутрішні посилання: файл існує, якір існує
for (const p of pages) {
  const html = readFileSync(resolve(root, p), 'utf8').replace(/<script[\s\S]*?<\/script>/gi, '');
  for (const [, href] of html.matchAll(/href="([^"]+)"/g)) {
    if (/^(https?:|mailto:|tel:|javascript:|data:)/.test(href) || href.startsWith('//')) continue;
    const [file, anchor] = href.split('#');
    const target = file === '' ? p : file;
    if (!target.endsWith('.html')) continue;
    if (!existsSync(resolve(root, target))) { errors.push(`${p}: посилання на відсутній файл «${href}»`); continue; }
    if (anchor && !ids[target]?.has(anchor)) errors.push(`${p}: у ${target} немає якоря #${anchor}`);
  }
}

// 2. Ширина 320 px: без горизонтальної прокрутки
(async () => {
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 320, height: 800 } });
for (const p of pages) {
  await page.goto(pathToFileURL(resolve(root, p)).href, { waitUntil: 'domcontentloaded' });
  const w = await page.evaluate(() => document.documentElement.scrollWidth);
  if (w > 321) errors.push(`${p}: на ширині 320 px сторінка ширша за екран (${w} px)`);
}
await browser.close();

// Відомі проблеми (known_issues.txt) не валять перевірку, лише нагадують про себе.
const knownPath = resolve(__dirname, 'known_issues.txt');
const known = new Set(existsSync(knownPath)
  ? readFileSync(knownPath, 'utf8').split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('#'))
  : []);
const key = e => e.replace(/ \(\d+ px\)$/, '');
const fresh = errors.filter(e => !known.has(key(e)));
const old = errors.filter(e => known.has(key(e)));
const fixed = [...known].filter(k => !errors.some(e => key(e) === k));
console.log(`Перевірено сторінок: ${pages.length}.`);
if (old.length) console.log(`\nВідомі проблеми, ще не виправлені (${old.length}):\n` + old.map(e => '- ' + e).join('\n'));
if (fixed.length) console.log(`\nВиправлено – приберіть із known_issues.txt:\n` + fixed.map(e => '- ' + e).join('\n'));
if (fresh.length) {
  console.log(`\nНОВІ ПРОБЛЕМИ (${fresh.length}):\n` + fresh.map(e => '- ' + e).join('\n'));
  process.exit(1);
}
console.log('\nНових проблем немає.');
})();
