// Refreshes the static prerendered content embedded in index.html.
//
// Why: Everything Hub is a client-rendered React app with hash routing, so
// crawlers (search engines, AI bots) and users with JavaScript disabled would
// otherwise only see an empty/loading page. This script captures the fully
// rendered home page from a real browser and embeds it as static HTML inside
// <div id="root"> (and a <noscript> tool directory), so the content ships in
// index.html itself. React replaces it with the interactive app on mount.
//
// Usage:
//   1) npm run build
//   2) npx vite preview --port 4173 --strictPort   (leave running)
//   3) node scripts/refresh-prerender.mjs
//   4) npm run build   (re-inline the updated prerender into dist/index.html)
import { chromium } from 'playwright';
import fs from 'node:fs';

const BASE = process.env.PRERENDER_BASE_URL || 'http://localhost:4173/';
const TEMPLATE = 'index.html';

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const consoleErrors = [];
page.on('pageerror', (err) => consoleErrors.push(err.message));

await page.goto(BASE, { waitUntil: 'networkidle', timeout: 60000 });
await page.evaluate(async () => {
  const step = 700;
  for (let y = 0; y <= document.body.scrollHeight; y += step) {
    window.scrollTo(0, y);
    await new Promise((resolve) => setTimeout(resolve, 90));
  }
  window.scrollTo(0, 0);
});
await page.waitForTimeout(1800);

const mounted = await page.evaluate(() => Boolean(document.querySelector('header')));
if (!mounted) throw new Error('The app did not mount — is the preview server serving a fresh build?');
const homeHtml = await page.evaluate(() => document.querySelector('#root').innerHTML.trim());

await page.evaluate(() => { window.location.hash = '#/tools'; });
await page.waitForTimeout(1200);
const toolLinks = await page.evaluate(() => {
  const out = [];
  document.querySelectorAll('a[href*="#/tool/"]').forEach((a) => {
    const href = a.getAttribute('href');
    const title = (a.textContent || '').trim();
    if (href && title && !out.some((item) => item.href === href)) out.push({ href, title });
  });
  return out;
});
await browser.close();

if (consoleErrors.length) throw new Error('Page raised console errors: ' + consoleErrors.join(' | '));

// The decorative floating shapes intentionally use low opacity; everything else
// captured here has already settled into its final animated state, so the
// static markup matches what users see once animations complete.
const toolCount = toolLinks.length;
const listItems = toolLinks
  .map((tool) => `          <li><a href="${tool.href}">${tool.title}</a></li>`)
  .join('\n');
const noscript = `<noscript>
        <section style="max-width: 780px; margin: 0 auto; padding: 40px 20px; font-family: Inter, system-ui, sans-serif; color: #0f172a;">
          <h2 style="font-size: 24px; margin: 0 0 8px;">Everything Hub — all ${toolCount} tools</h2>
          <p style="margin: 0 0 16px; color: #475569;">JavaScript is disabled, so the interactive workspace is unavailable. Every tool is still listed below; open any link to see its page.</p>
          <ul style="columns: 2; line-height: 2;">
${listItems}
          </ul>
          <p style="margin: 16px 0 0;"><a href="#/tools">All tools</a> · <a href="#/categories">Categories</a> · <a href="#/about">About</a> · <a href="#/contact">Contact</a> · <a href="#/privacy">Privacy Policy</a> · <a href="#/terms">Terms</a></p>
        </section>
      </noscript>`;

let html = fs.readFileSync(TEMPLATE, 'utf8');
html = html.replace(/<!-- prerender:start -->[\s\S]*?<!-- prerender:end -->/, `<!-- prerender:start -->\n      ${homeHtml}\n      <!-- prerender:end -->`);
html = html.replace(/<!-- noscript:start -->[\s\S]*?<!-- noscript:end -->/, `<!-- noscript:start -->\n      ${noscript}\n      <!-- noscript:end -->`);

if (!html.includes('prerender:start') || !html.includes('noscript:start')) {
  throw new Error('index.html is missing the prerender/noscript markers.');
}
fs.writeFileSync(TEMPLATE, html);
console.log(`Prerender refreshed: home ${(homeHtml.length / 1024).toFixed(1)} KB, ${toolCount} tools listed in <noscript>.`);
