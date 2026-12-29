import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { HubProvider, useHub } from './lib/hub';
import { LocaleProvider } from './lib/locale';
import { getCategory, getTool, tools as toolCatalog } from './lib/tools';
import AdminApp from './admin/AdminApp';
import Layout from './components/Layout';
import Home from './components/Home';
import ToolWorkspace from './components/ToolWorkspace';
import { AllToolsPage, CategoriesPage, CategoryPage, FavoritesPage, NotFoundPage } from './components/Directory';
import { AboutPage, AccessibilityPage, ContactPage, FeedbackPage, PrivacyPage, TermsPage } from './components/InfoPages';

function currentPath() {
  const hash = window.location.hash;
  if (hash.startsWith('#/')) return hash.slice(1).split('?')[0].replace(/\/+$/, '') || '/';
  let pathname = window.location.pathname;
  if (pathname === '/fa' || pathname === '/fa/') return '/';
  if (pathname.startsWith('/fa/')) pathname = pathname.slice(3);
  return pathname.replace(/\/+$/, '') || '/';
}

function RoutedApp() {
  const [path, setPath] = useState(currentPath); const [, refreshCatalog] = useState(0); const { addRecent } = useHub(); const reduced = useReducedMotion();
  useEffect(() => { fetch('/api/public/config').then(r => r.json()).then(data => { for (const item of data.toolOverrides || []) { const tool = toolCatalog.find(t => t.id === item.tool_id); if (tool) { if (item.name) tool.name = item.name; if (item.description) tool.description = item.description; } } const settings = data.siteSettings || {}; const parse = (v: string) => { try { return JSON.parse(v); } catch { return v; } }; const description = settings['seo.description'] ? String(parse(settings['seo.description'])) : ''; if (description) { let meta = document.querySelector('meta[name="description"]'); if (!meta) { meta = document.createElement('meta'); meta.setAttribute('name', 'description'); document.head.appendChild(meta); } meta.setAttribute('content', description); } const ogImage = settings['seo.og_image'] ? String(parse(settings['seo.og_image'])) : ''; if (ogImage) { let meta = document.querySelector('meta[property="og:image"]'); if (!meta) { meta = document.createElement('meta'); meta.setAttribute('property', 'og:image'); document.head.appendChild(meta); } meta.setAttribute('content', ogImage); } const homeTitle = settings['seo.title'] ? String(parse(settings['seo.title'])) : ''; if (homeTitle && currentPath() === '/') document.title = homeTitle; refreshCatalog(v => v + 1); }).catch(() => {}); }, []);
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
    const segments = path.split('/'); let title = 'Everything Hub — Everything You Need. All in One Place.';
    if (segments[1] === 'tool') { const tool = getTool(segments[2]); if (tool) { title = `${tool.name} — Everything Hub`; addRecent(tool.id); } }
    else if (segments[1] === 'category') { const category = getCategory(segments[2]); if (category) title = `${category.name} — Everything Hub`; }
    else if (path !== '/') { const names: Record<string, string> = { '/tools': 'All Tools', '/categories': 'Categories', '/favorites': 'Your Favorites', '/about': 'About', '/contact': 'Contact', '/feedback': 'Feedback', '/privacy': 'Privacy Policy', '/terms': 'Terms of Service', '/accessibility': 'Accessibility' }; if (names[path]) title = `${names[path]} — Everything Hub`; }
    document.title = title;
  }, [path, addRecent]);

  if (path.startsWith('/admin')) return <AdminApp />;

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

export default function App() { return <HubProvider><LocaleProvider><RoutedApp /></LocaleProvider></HubProvider>; }
