import { lazy, Suspense, useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { HubProvider, useHub } from './lib/hub';
import { LocaleProvider, localizeCategory, localizeTool, useLocale } from './lib/locale';
import { getCategory, getTool, tools as toolCatalog } from './lib/tools';
import Layout from './components/Layout';
import Home from './components/Home';
import ToolWorkspace from './components/ToolWorkspace';
import { AllToolsPage, CategoriesPage, CategoryPage, FavoritesPage, NotFoundPage } from './components/Directory';
import { AboutPage, AccessibilityPage, ContactPage, FeedbackPage, PrivacyPage, TermsPage } from './components/InfoPages';

// Admin shell (incl. QRCode) stays out of the public bundle; it loads only on /admin.
const AdminApp = lazy(() => import('./admin/AdminApp'));

function currentPath() {
  const hash = window.location.hash;
  if (hash.startsWith('#/')) return hash.slice(1).split('?')[0].replace(/\/+$/, '') || '/';
  let pathname = window.location.pathname;
  if (pathname === '/fa' || pathname === '/fa/') return '/';
  if (pathname.startsWith('/fa/')) pathname = pathname.slice(3);
  return pathname.replace(/\/+$/, '') || '/';
}

function RoutedApp() {
  const [path, setPath] = useState(currentPath); const [, refreshCatalog] = useState(0); const { addRecent } = useHub(); const { language } = useLocale(); const reduced = useReducedMotion();
  // Apply owner-managed public config (tool name/description overrides + SEO settings)
  // served by the admin API. Failures are silent: local catalog/defaults remain.
  useEffect(() => {
    fetch('/api/public/config').then((r) => r.json()).then((data) => {
      for (const item of data.toolOverrides || []) {
        const tool = toolCatalog.find((t) => t.id === item.tool_id);
        if (tool) { if (item.name) tool.name = item.name; if (item.description) tool.description = item.description; }
      }
      const settings = data.siteSettings || {};
      const parse = (v: string) => { try { return JSON.parse(v); } catch { return v; } };
      const description = settings['seo.description'] ? String(parse(settings['seo.description'])) : '';
      if (description) {
        let meta = document.querySelector('meta[name="description"]');
        if (!meta) { meta = document.createElement('meta'); meta.setAttribute('name', 'description'); document.head.appendChild(meta); }
        meta.setAttribute('content', description);
      }
      const ogImage = settings['seo.og_image'] ? String(parse(settings['seo.og_image'])) : '';
      if (ogImage) {
        let meta = document.querySelector('meta[property="og:image"]');
        if (!meta) { meta = document.createElement('meta'); meta.setAttribute('property', 'og:image'); document.head.appendChild(meta); }
        meta.setAttribute('content', ogImage);
      }
      const homeTitle = settings['seo.title'] ? String(parse(settings['seo.title'])) : '';
      if (homeTitle && currentPath() === '/') document.title = homeTitle;
      refreshCatalog((v) => v + 1);
    }).catch(() => {});
  }, []);
  useEffect(() => {
    const change = () => { if (window.location.hash && !window.location.hash.startsWith('#/')) return; setPath(currentPath()); };
    window.addEventListener('hashchange', change);
    window.addEventListener('popstate', change);
    return () => {
      window.removeEventListener('hashchange', change);
      window.removeEventListener('popstate', change);
    };
  }, []);
  useEffect(() => {
    if (!path.startsWith('/admin')) {
      const send = (type: string, toolId?: string) => fetch('/api/track', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type, path, toolId }), keepalive: true }).catch(() => {});
      send('page_view');
      if (path.startsWith('/tool/')) send('tool_open', decodeURIComponent(path.slice(6)));
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
    const isFa = language === 'fa';
    const brand = isFa ? 'همه‌چیز هاب' : 'Everything Hub';
    const segments = path.split('/');
    let title = isFa ? 'همه‌چیز هاب — هر چیزی که نیاز دارید، همه در یک جا' : 'Everything Hub — Everything You Need. All in One Place.';
    let description = isFa
      ? 'مجموعه‌ای خصوصی و ساده از ابزارهای کاربردی برای فایل‌ها، تصاویر، نوشتن، محاسبات، بهره‌وری، آموزش و زندگی روزمره.'
      : 'Everything Hub is a private, easy-to-use collection of practical tools for files, images, writing, calculations, productivity, education, and everyday life.';
    if (segments[1] === 'tool') { const tool = getTool(segments[2]); if (tool) { const localized = localizeTool(tool, language); title = `${localized.name} — ${brand}`; description = localized.description; addRecent(tool.id); } }
    else if (segments[1] === 'category') { const category = getCategory(segments[2]); if (category) { const localized = localizeCategory(category, language); title = `${localized.name} — ${brand}`; description = localized.description; } }
    else if (path !== '/') {
      const names: Record<string, { en: string; fa: string }> = {
        '/tools': { en: 'All Tools', fa: 'همه ابزارها' }, '/categories': { en: 'Categories', fa: 'دسته‌بندی‌ها' }, '/favorites': { en: 'Your Favorites', fa: 'علاقه‌مندی‌های شما' },
        '/about': { en: 'About', fa: 'درباره' }, '/contact': { en: 'Contact', fa: 'تماس' }, '/feedback': { en: 'Feedback', fa: 'بازخورد' },
        '/privacy': { en: 'Privacy Policy', fa: 'سیاست حریم خصوصی' }, '/terms': { en: 'Terms of Service', fa: 'شرایط استفاده' }, '/accessibility': { en: 'Accessibility', fa: 'دسترس‌پذیری' },
      };
      if (names[path]) title = `${isFa ? names[path].fa : names[path].en} — ${brand}`;
    }
    document.title = title;
    document.querySelector('meta[name="description"]')?.setAttribute('content', description);
  }, [path, addRecent, language]);

  if (path.startsWith('/admin')) {
    return (
      <Suspense fallback={<div className="grid min-h-screen place-items-center bg-[#090b12] text-sm text-slate-400">{language === 'fa' ? 'در حال بارگذاری…' : 'Loading…'}</div>}>
        <AdminApp />
      </Suspense>
    );
  }

  let page: React.ReactNode;
  if (path === '/') page = <Home />;
  else if (path === '/tools') page = <AllToolsPage />;
  else if (path === '/categories') page = <CategoriesPage />;
  else if (path === '/favorites') page = <FavoritesPage />;
  else if (path.startsWith('/tool/')) page = <ToolWorkspace id={decodeURIComponent(path.slice(6))} />;
  else if (path.startsWith('/category/')) page = <CategoryPage id={decodeURIComponent(path.slice(10))} />;
  else if (path === '/about') page = <AboutPage />;
  else if (path === '/contact') page = <ContactPage />;
  else if (path === '/feedback') page = <FeedbackPage />;
  else if (path === '/privacy') page = <PrivacyPage />;
  else if (path === '/terms') page = <TermsPage />;
  else if (path === '/accessibility') page = <AccessibilityPage />;
  else page = <NotFoundPage />;

  return <Layout path={path}><AnimatePresence mode="wait" initial={false}><motion.div key={path} initial={reduced ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={reduced ? undefined : { opacity: 0, y: -5 }} transition={{ duration: .22, ease: 'easeOut' }}>{page}</motion.div></AnimatePresence></Layout>;
}

export default function App() { return <LocaleProvider><HubProvider><RoutedApp /></HubProvider></LocaleProvider>; }
