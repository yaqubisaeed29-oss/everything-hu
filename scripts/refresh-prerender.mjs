// Static SEO prerender & sitemap generator for Everything Hub.
// Runs automatically after `vite build` with zero browser dependencies so it
// works reliably on Cloudflare Pages CI.
//
// Outputs:
//   - dist/tool/<id>/index.html          (English tool pages)
//   - dist/fa/tool/<id>/index.html       (Persian tool pages)
//   - dist/category/<id>/index.html      (10 English category pages)
//   - dist/fa/category/<id>/index.html   (10 Persian category pages)
//   - dist/fa/index.html                 (Persian homepage)
//   - dist/<page>/index.html             (tools, categories, about, contact, privacy, terms, accessibility, feedback)
//   - public/sitemap.xml & dist/sitemap.xml
import fs from 'node:fs';
import path from 'node:path';

const SITE = 'https://everything-hub.pages.dev';
const DIST = path.resolve('dist');
const TODAY = new Date().toISOString().slice(0, 10);

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function parseTools() {
  const src = fs.readFileSync('src/lib/tools.ts', 'utf8');
  const tools = [];
  const toolBlock = src.match(/export const tools: ToolMeta\[\] = \[([\s\S]*?)\];/);
  if (!toolBlock) throw new Error('Could not find tools array in src/lib/tools.ts');

  const re = /\{\s*id:\s*'([^']+)',\s*name:\s*'([^']+)',\s*description:\s*'([^']+)',\s*category:\s*'([^']+)'/g;
  let m;
  while ((m = re.exec(toolBlock[1])) !== null) {
    tools.push({ id: m[1], name: m[2], description: m[3], category: m[4] });
  }
  return tools;
}

function parseCategories() {
  const src = fs.readFileSync('src/lib/tools.ts', 'utf8');
  const categories = [];
  const block = src.match(/export const categories: Category\[\] = \[([\s\S]*?)\];/);
  if (!block) throw new Error('Could not find categories array in src/lib/tools.ts');

  const re = /\{\s*id:\s*'([^']+)',\s*name:\s*'([^']+)',\s*description:\s*'([^']+)'/g;
  let m;
  while ((m = re.exec(block[1])) !== null) {
    categories.push({ id: m[1], name: m[2], description: m[3] });
  }
  return categories;
}

function parsePersianMap(varName) {
  const src = fs.readFileSync('src/lib/persian.ts', 'utf8');
  const block = src.match(new RegExp(`export const ${varName}[^=]*= \\{([\\s\\S]*?)\\n\\};`));
  const map = {};
  if (!block) return map;
  // Inline object entries:  key: { name: '...', description: '...' }
  // Keys may be quoted ('pdf-merger') or bare (productivity).
  const reInline = /(?:'([^']+)'|([A-Za-z][\w-]*))\s*:\s*\{\s*name:\s*'([^']+)',\s*description:\s*'([^']+)'/g;
  let m;
  while ((m = reInline.exec(block[1])) !== null) {
    map[m[1] || m[2]] = { name: m[3], description: m[4] };
  }
  // Helper entries:  key: nameDesc('...', '...', '...')
  const reHelper = /(?:'([^']+)'|([A-Za-z][\w-]*))\s*:\s*nameDesc\(\s*'([^']+)',\s*'([^']+)'/g;
  while ((m = reHelper.exec(block[1])) !== null) {
    map[m[1] || m[2]] = { name: m[3], description: m[4] };
  }
  return map;
}

function buildPage(template, opts) {
  const { title, description, canonicalPath, altEnPath, altFaPath, lang, dir, noscriptHtml, hashRoute } = opts;
  const canonical = `${SITE}${canonicalPath}`;
  const altEn = `${SITE}${altEnPath}`;
  const altFa = `${SITE}${altFaPath}`;

  let html = template;
  html = html.replace(/<html lang="[^"]*"/, `<html lang="${lang}" dir="${dir}"`);
  html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(title)}</title>`);
  html = html.replace(/<meta name="description" content="[^"]*"\s*\/?>/, `<meta name="description" content="${escapeHtml(description)}" />`);
  html = html.replace(/<link rel="canonical" href="[^"]*"\s*\/?>/, `<link rel="canonical" href="${canonical}" />`);
  html = html.replace(/<meta property="og:url" content="[^"]*"\s*\/?>/, `<meta property="og:url" content="${canonical}" />`);
  html = html.replace(/<meta property="og:title" content="[^"]*"\s*\/?>/, `<meta property="og:title" content="${escapeHtml(title)}" />`);
  html = html.replace(/<meta property="og:description" content="[^"]*"\s*\/?>/, `<meta property="og:description" content="${escapeHtml(description)}" />`);
  html = html.replace(/<meta name="twitter:title" content="[^"]*"\s*\/?>/, `<meta name="twitter:title" content="${escapeHtml(title)}" />`);
  html = html.replace(/<meta name="twitter:description" content="[^"]*"\s*\/?>/, `<meta name="twitter:description" content="${escapeHtml(description)}" />`);

  const hreflangLinks = `\n    <link rel="alternate" hreflang="en" href="${altEn}" />\n    <link rel="alternate" hreflang="fa" href="${altFa}" />\n    <link rel="alternate" hreflang="x-default" href="${altEn}" />`;
  html = html.replace('</head>', `${hreflangLinks}\n  </head>`);

  if (noscriptHtml) {
    html = html.replace(/<!-- noscript:start -->[\s\S]*?<!-- noscript:end -->/, `<!-- noscript:start -->\n    <noscript>${noscriptHtml}</noscript>\n    <!-- noscript:end -->`);
  }

  return html;
}

function writeRoute(routePath, html) {
  const dir = path.join(DIST, routePath.replace(/^\/+/, ''));
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), html, 'utf8');
}

const templatePath = path.join(DIST, 'index.html');
if (!fs.existsSync(templatePath)) {
  throw new Error('dist/index.html not found — run `vite build` first.');
}
const template = fs.readFileSync(templatePath, 'utf8');

const tools = parseTools();
const categories = parseCategories();
const faTools = parsePersianMap('persianTools');
const faCategories = parsePersianMap('persianCategories');

const sitemapUrls = [];
const addUrl = (loc, priority, changefreq = 'weekly') => {
  sitemapUrls.push({ loc: `${SITE}${loc}`, lastmod: TODAY, changefreq, priority });
};

// Homepage (EN + FA)
addUrl('/', '1.0', 'weekly');
writeRoute('/fa', buildPage(template, {
  title: 'همه‌چیز هاب — هر چیزی که نیاز دارید، همه در یک جا',
  description: 'مجموعه‌ای خصوصی و ساده از ابزارهای کاربردی برای فایل‌ها، تصاویر، نوشتن، محاسبات، بهره‌وری، آموزش و زندگی روزمره.',
  canonicalPath: '/fa/',
  altEnPath: '/',
  altFaPath: '/fa/',
  lang: 'fa',
  dir: 'rtl',
  hashRoute: '/',
  noscriptHtml: `<main style="max-width:780px;margin:0 auto;padding:40px 20px;font-family:Vazirmatn,sans-serif;direction:rtl;"><h1>همه‌چیز هاب</h1><p>${String(tools.length).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)])} ابزار رایگان برای کار، تحصیل و زندگی روزمره بدون نیاز به حساب کاربری.</p></main>`,
}));
addUrl('/fa/', '0.9', 'weekly');

// Static pages
const staticPages = [
  { path: '/tools/', title: 'All Tools — Everything Hub', desc: `Browse all ${tools.length} free, privacy-first tools for files, images, writing, math, coding, and daily productivity.`, hash: '/tools', priority: '0.9' },
  { path: '/categories/', title: 'Categories — Everything Hub', desc: `Explore ${categories.length} organized categories of free browser-based tools on Everything Hub.`, hash: '/categories', priority: '0.8' },
  { path: '/about/', title: 'About — Everything Hub', desc: 'Learn about Everything Hub: a fast, private, local-first toolbox built for everyone.', hash: '/about', priority: '0.6' },
  { path: '/contact/', title: 'Contact — Everything Hub', desc: 'Get in touch with Everything Hub for questions, feedback, and collaboration.', hash: '/contact', priority: '0.5' },
  { path: '/privacy/', title: 'Privacy Policy — Everything Hub', desc: 'How Everything Hub protects your privacy by processing files and text locally in your browser.', hash: '/privacy', priority: '0.5' },
  { path: '/terms/', title: 'Terms of Service — Everything Hub', desc: 'Terms of Service for using Everything Hub tools.', hash: '/terms', priority: '0.4' },
  { path: '/accessibility/', title: 'Accessibility — Everything Hub', desc: 'Accessibility standards and keyboard support across Everything Hub.', hash: '/accessibility', priority: '0.4' },
  { path: '/feedback/', title: 'Feedback — Everything Hub', desc: 'Share suggestions or report an issue with Everything Hub.', hash: '/feedback', priority: '0.4' },
];

const FA_STATIC_PAGES = {
  '/tools/': { title: 'همه ابزارها — همه‌چیز هاب', desc: `همهٔ ${tools.length} ابزار رایگان مرورگری برای فایل، تصویر، نوشتن، ریاضی، برنامه‌نویسی و بهره‌وری روزانه؛ بدون نیاز به حساب کاربری.` },
  '/categories/': { title: 'دسته‌بندی‌ها — همه‌چیز هاب', desc: `${categories.length} دسته‌بندی منظم از ابزارهای رایگان مرورگری در همه‌چیز هاب.` },
  '/about/': { title: 'درباره — همه‌چیز هاب', desc: 'دربارهٔ همه‌چیز هاب: یک جعبه‌ابزار سریع، خصوصی و محلی برای همه.' },
  '/contact/': { title: 'تماس — همه‌چیز هاب', desc: 'با همه‌چیز هاب در تماس باشید؛ پیشنهادها و گزارش‌های شما را می‌شنویم.' },
  '/privacy/': { title: 'حریم خصوصی — همه‌چیز هاب', desc: 'سیاست حریم خصوصی همه‌چیز هاب؛ داده‌های شما هرگز بارگذاری نمی‌شوند.' },
  '/terms/': { title: 'شرایط استفاده — همه‌چیز هاب', desc: 'شرایط استفاده از ابزارهای همه‌چیز هاب.' },
  '/accessibility/': { title: 'دسترس‌پذیری — همه‌چیز هاب', desc: 'استانداردهای دسترس‌پذیری و پشتیبانی صفحه‌کلید در همه‌چیز هاب.' },
  '/feedback/': { title: 'بازخورد — همه‌چیز هاب', desc: 'پیشنهاد یا گزارش مشکل برای همه‌چیز هاب ارسال کنید.' },
};

for (const page of staticPages) {
  writeRoute(page.path, buildPage(template, {
    title: page.title,
    description: page.desc,
    canonicalPath: page.path,
    altEnPath: page.path,
    altFaPath: `/fa${page.path}`,
    lang: 'en',
    dir: 'ltr',
    hashRoute: page.hash,
    noscriptHtml: `<main style="max-width:780px;margin:0 auto;padding:40px 20px;font-family:Inter,sans-serif;"><h1>${escapeHtml(page.title)}</h1><p>${escapeHtml(page.desc)}</p><p><a href="/">Back to Everything Hub</a></p></main>`,
  }));
  addUrl(page.path, page.priority, 'monthly');

  const faPage = FA_STATIC_PAGES[page.path];
  if (faPage) {
    const faPath = `/fa${page.path}`;
    writeRoute(faPath, buildPage(template, {
      title: faPage.title,
      description: faPage.desc,
      canonicalPath: faPath,
      altEnPath: page.path,
      altFaPath: faPath,
      lang: 'fa',
      dir: 'rtl',
      hashRoute: page.hash,
      noscriptHtml: `<main style="max-width:780px;margin:0 auto;padding:40px 20px;font-family:Vazirmatn,sans-serif;direction:rtl;"><h1>${escapeHtml(faPage.title)}</h1><p>${escapeHtml(faPage.desc)}</p><p><a href="/fa/">بازگشت به همه‌چیز هاب</a></p></main>`,
    }));
    addUrl(faPath, Math.max(0.1, parseFloat(page.priority) - 0.1).toFixed(1), 'monthly');
  }
}

// Categories (EN + FA)
for (const cat of categories) {
  const enPath = `/category/${cat.id}/`;
  const faPath = `/fa/category/${cat.id}/`;
  const faCat = faCategories[cat.id];

  writeRoute(enPath, buildPage(template, {
    title: `${cat.name} Tools — Everything Hub`,
    description: cat.description,
    canonicalPath: enPath,
    altEnPath: enPath,
    altFaPath: faPath,
    lang: 'en',
    dir: 'ltr',
    hashRoute: `/category/${cat.id}`,
    noscriptHtml: `<main style="max-width:780px;margin:0 auto;padding:40px 20px;font-family:Inter,sans-serif;"><h1>${escapeHtml(cat.name)} — Everything Hub</h1><p>${escapeHtml(cat.description)}</p><p><a href="/tools/">Browse all ${tools.length} tools</a></p></main>`,
  }));
  addUrl(enPath, '0.8', 'weekly');

  if (faCat) {
    writeRoute(faPath, buildPage(template, {
      title: `${faCat.name} — همه‌چیز هاب`,
      description: faCat.description,
      canonicalPath: faPath,
      altEnPath: enPath,
      altFaPath: faPath,
      lang: 'fa',
      dir: 'rtl',
      hashRoute: `/category/${cat.id}`,
      noscriptHtml: `<main style="max-width:780px;margin:0 auto;padding:40px 20px;font-family:Vazirmatn,sans-serif;direction:rtl;"><h1>${escapeHtml(faCat.name)} — همه‌چیز هاب</h1><p>${escapeHtml(faCat.description)}</p></main>`,
    }));
    addUrl(faPath, '0.7', 'weekly');
  }
}

// Tools (EN + FA)
for (const tool of tools) {
  const enPath = `/tool/${tool.id}/`;
  const faPath = `/fa/tool/${tool.id}/`;
  const faTool = faTools[tool.id];

  writeRoute(enPath, buildPage(template, {
    title: `${tool.name} — Everything Hub`,
    description: tool.description,
    canonicalPath: enPath,
    altEnPath: enPath,
    altFaPath: faPath,
    lang: 'en',
    dir: 'ltr',
    hashRoute: `/tool/${tool.id}`,
    noscriptHtml: `<main style="max-width:780px;margin:0 auto;padding:40px 20px;font-family:Inter,sans-serif;"><h1>${escapeHtml(tool.name)}</h1><p>${escapeHtml(tool.description)}</p><p>Free, private, browser-based tool by <a href="/">Everything Hub</a>.</p></main>`,
  }));
  addUrl(enPath, '0.9', 'monthly');

  if (faTool) {
    writeRoute(faPath, buildPage(template, {
      title: `${faTool.name} — همه‌چیز هاب`,
      description: faTool.description,
      canonicalPath: faPath,
      altEnPath: enPath,
      altFaPath: faPath,
      lang: 'fa',
      dir: 'rtl',
      hashRoute: `/tool/${tool.id}`,
      noscriptHtml: `<main style="max-width:780px;margin:0 auto;padding:40px 20px;font-family:Vazirmatn,sans-serif;direction:rtl;"><h1>${escapeHtml(faTool.name)}</h1><p>${escapeHtml(faTool.description)}</p><p>ابزار رایگان و خصوصی در <a href="/fa/">همه‌چیز هاب</a>.</p></main>`,
    }));
    addUrl(faPath, '0.8', 'monthly');
  }
}

// Write complete sitemap.xml to both public/ and dist/
const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapUrls
  .map(
    (u) => `  <url>
    <loc>${u.loc}</loc>
    <lastmod>${u.lastmod}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`,
  )
  .join('\n')}
</urlset>
`.trimStart();
if (!sitemapXml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')) {
  throw new Error('Invalid sitemap.xml header');
}
for (const u of sitemapUrls) {
  if (!u.loc.startsWith(`${SITE}/`)) {
    throw new Error(`Invalid sitemap URL: ${u.loc}`);
  }
}
fs.writeFileSync('public/sitemap.xml', sitemapXml, 'utf8');
fs.writeFileSync(path.join(DIST, 'sitemap.xml'), sitemapXml, 'utf8');

console.log(
  `Prerendered ${tools.length} tools (EN+FA), ${categories.length} categories (EN+FA), ${staticPages.length} static pages, and generated sitemap.xml with ${sitemapUrls.length} URLs.`,
);
