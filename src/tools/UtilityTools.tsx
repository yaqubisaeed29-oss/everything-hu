import { useEffect, useMemo, useState } from 'react';
import { ArrowLeftRight, CheckCircle2, Globe, RefreshCw, Search, Trash2, XCircle } from 'lucide-react';
import { Button, CopyButton, Field, Input, Notice, Panel, Select, Stat, Textarea } from '../components/ui';
import { useLocale } from '../lib/locale';

/* Tool 36 — SEO Meta Checker */
interface SeoCheck { label: string; ok: boolean; detail: string }
export function SEOMetaChecker() {
  const [url, setUrl] = useState('');
  const [html, setHtml] = useState('');
  const [error, setError] = useState('');
  const [checks, setChecks] = useState<SeoCheck[] | null>(null);
  const [loading, setLoading] = useState(false);

  const analyzeHtml = (raw: string) => {
    const doc = new DOMParser().parseFromString(raw, 'text/html');
    const title = doc.querySelector('title')?.textContent?.trim() || '';
    const desc = doc.querySelector('meta[name="description"]')?.getAttribute('content')?.trim() || '';
    const canonical = doc.querySelector('link[rel="canonical"]')?.getAttribute('href')?.trim() || '';
    const ogTitle = doc.querySelector('meta[property="og:title"]')?.getAttribute('content')?.trim() || '';
    const ogDesc = doc.querySelector('meta[property="og:description"]')?.getAttribute('content')?.trim() || '';
    const ogImage = doc.querySelector('meta[property="og:image"]')?.getAttribute('content')?.trim() || '';
    const h1Count = doc.querySelectorAll('h1').length;
    const viewport = doc.querySelector('meta[name="viewport"]')?.getAttribute('content')?.trim() || '';

    setChecks([
      { label: 'Page Title', ok: title.length >= 15 && title.length <= 65, detail: title ? `"${title}" (${title.length} chars)` : 'Missing <title> tag' },
      { label: 'Meta Description', ok: desc.length >= 50 && desc.length <= 165, detail: desc ? `${desc.length} chars` : 'Missing meta description' },
      { label: 'Canonical URL', ok: Boolean(canonical), detail: canonical || 'Missing <link rel="canonical">' },
      { label: 'Open Graph Title', ok: Boolean(ogTitle), detail: ogTitle || 'Missing og:title' },
      { label: 'Open Graph Description', ok: Boolean(ogDesc), detail: ogDesc || 'Missing og:description' },
      { label: 'Open Graph Image', ok: Boolean(ogImage), detail: ogImage || 'Missing og:image' },
      { label: 'H1 Heading', ok: h1Count === 1, detail: `Found ${h1Count} <h1> tag${h1Count === 1 ? '' : 's'} (recommended: 1)` },
      { label: 'Mobile Viewport', ok: Boolean(viewport), detail: viewport || 'Missing viewport meta tag' },
    ]);
  };

  const fetchUrl = async () => {
    const trimmed = url.trim();
    if (!trimmed) return;
    const target = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    try { new URL(target); } catch { setError('Enter a valid website URL, for example https://example.com.'); return; }
    setLoading(true); setError(''); setChecks(null);
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 12000);
    try {
      const res = await fetch(target, { signal: controller.signal, credentials: 'omit', redirect: 'follow' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const text = await res.text();
      setHtml(text);
      analyzeHtml(text);
    } catch (caught) {
      if (caught instanceof DOMException && caught.name === 'AbortError') setError('The request timed out after 12 seconds. Try pasting the page HTML instead.');
      else if (caught instanceof Error && caught.message.startsWith('HTTP ')) setError('The server returned an error. Try pasting the page HTML instead.');
      else setError('Direct browser fetch was blocked by CORS on the target site. Paste the page HTML below to run a complete local SEO check.');
    } finally {
      window.clearTimeout(timeout);
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <Notice tone="info">
        Runs locally in your browser. Due to browser CORS policies, some external websites cannot be fetched directly—you can always paste raw HTML below for instant, private analysis.
      </Notice>
      <Panel className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <Input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://example.com" className="flex-1" />
          <Button onClick={fetchUrl} disabled={loading || !url.trim()}><Globe className="h-4 w-4" /> {loading ? 'Checking…' : 'Check URL'}</Button>
        </div>
        <Field label="Or paste page HTML directly">
          <Textarea rows={6} value={html} onChange={(e) => setHtml(e.target.value)} placeholder="<!doctype html><html><head><title>...</title>..." />
        </Field>
        <Button variant="secondary" onClick={() => analyzeHtml(html)} disabled={!html.trim()}><Search className="h-4 w-4" /> Analyze HTML</Button>
        {error && <Notice tone="warning">{error}</Notice>}
      </Panel>
      {checks && (
        <Panel className="space-y-3">
          <h3 className="font-semibold dark:text-white">SEO Checklist ({checks.filter((c) => c.ok).length}/{checks.length} passed)</h3>
          <div className="space-y-2">
            {checks.map((c) => (
              <div key={c.label} className="flex items-start gap-3 rounded-xl bg-slate-50 p-3 dark:bg-white/[.04]">
                {c.ok ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" /> : <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />}
                <div className="min-w-0">
                  <p className="text-sm font-semibold dark:text-white">{c.label}</p>
                  <p className="break-all text-xs text-slate-500 dark:text-slate-400">{c.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </Panel>
      )}
    </div>
  );
}

/* Tool 37 — URL Encoder / Decoder */
export function URLEncoderDecoder() {
  const [input, setInput] = useState('');
  const [mode, setMode] = useState<'encode' | 'decode'>('encode');
  const [fullUrl, setFullUrl] = useState(false);

  const { output, error } = useMemo(() => {
    if (!input) return { output: '', error: '' };
    try {
      if (mode === 'encode') return { output: fullUrl ? encodeURI(input) : encodeURIComponent(input), error: '' };
      return { output: fullUrl ? decodeURI(input) : decodeURIComponent(input), error: '' };
    } catch {
      return { output: '', error: 'Invalid percent-encoded sequence. Check for stray "%" characters.' };
    }
  }, [input, mode, fullUrl]);

  return (
    <div className="space-y-5">
      <Panel className="flex flex-wrap items-center gap-3">
        <Button size="sm" variant={mode === 'encode' ? 'primary' : 'secondary'} onClick={() => setMode('encode')}>Encode</Button>
        <Button size="sm" variant={mode === 'decode' ? 'primary' : 'secondary'} onClick={() => setMode('decode')}>Decode</Button>
        <Button size="sm" variant="ghost" onClick={() => { setInput(output); setMode((m) => (m === 'encode' ? 'decode' : 'encode')); }} disabled={!output}>
          <ArrowLeftRight className="h-3.5 w-3.5" /> Swap
        </Button>
        <label className="ml-auto flex cursor-pointer items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
          <input type="checkbox" checked={fullUrl} onChange={(e) => setFullUrl(e.target.checked)} className="accent-indigo-600" />
          Preserve URL structure (encodeURI)
        </label>
      </Panel>
      <div className="grid gap-5 lg:grid-cols-2">
        <Panel>
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold dark:text-white">Input</h3>
            <Button size="sm" variant="ghost" onClick={() => setInput('')}><Trash2 className="h-3.5 w-3.5" /> Clear</Button>
          </div>
          <Textarea rows={10} value={input} onChange={(e) => setInput(e.target.value)} className="mt-3 font-mono text-xs" placeholder={mode === 'encode' ? 'Enter text or URL to encode…' : 'Paste percent-encoded URL to decode…'} />
        </Panel>
        <Panel>
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold dark:text-white">Output</h3>
            <CopyButton text={output} />
          </div>
          <Textarea rows={10} readOnly value={output} className="mt-3 font-mono text-xs" placeholder="Result appears live here…" />
          {error && <Notice tone="error" className="mt-3">{error}</Notice>}
        </Panel>
      </div>
    </div>
  );
}

/* Tool 38 — Random Name Generator */
const NAME_BANKS: Record<string, [string[], string[]]> = {
  character: [['Aria', 'Liam', 'Nora', 'Soren', 'Maya', 'Julian', 'Elena', 'Kian', 'Zara', 'Leo'], ['Vance', 'Mercer', 'Lin', 'Hayes', 'Solis', 'Rowan', 'Quinn', 'Kerr', 'Mori', 'Cruz']],
  fantasy: [['Aeloria', 'Theron', 'Sylph', 'Kael', 'Lyra', 'Dorian', 'Veyra', 'Orin', 'Faelan', 'Nyssa'], ['Stormborn', 'Silverleaf', 'Ashwood', 'Nightvale', 'Dawncrest', 'Frostweaver', 'Starfall', 'Ironbark']],
  game: [['Shadow', 'Neon', 'Apex', 'Nova', 'Pulse', 'Frost', 'Cyber', 'Echo', 'Vortex', 'Rogue'], ['Vanguard', 'Drift', 'Byte', 'Blade', 'Strike', 'Core', 'Forge', 'Spark', 'Phantom', 'Zero']],
  project: [['Atlas', 'Beacon', 'Prism', 'Vector', 'Loom', 'Spark', 'Orbit', 'Harbor', 'Canvas', 'Helix'], ['Hub', 'Flow', 'Lab', 'Kit', 'Dock', 'Base', 'Sync', 'Grid', 'Deck', 'Cloud']],
  brand: [['Velo', 'Kino', 'Zest', 'Aura', 'Nexo', 'Lumi', 'Solv', 'Trio', 'Kora', 'Fino'], ['ly', 'io', 'ify', 'ra', 'xa', 'is', 'os', 'um']],
};
const NAME_BANKS_FA: Record<string, [string[], string[]]> = {
  character: [['آریا', 'سارا', 'آرش', 'نیلوفر', 'کیان', 'مهراد', 'النا', 'درسا', 'رادین', 'شیدا'], ['محمدی', 'کریمی', 'رضایی', 'حسینی', 'احمدی', 'موسوی', 'نجفی', 'هاشمی', 'عزیزی', 'صادقی']],
  fantasy: [['آئلوریا', 'ترون', 'سیلف', 'کائل', 'لیرا', 'دوریان', 'ویرا', 'اورین', 'فائلان', 'نیسا'], ['استورم‌بورن', 'سیلورلیف', 'اشوود', 'نایت‌ویل', 'دان‌کرست', 'فروست‌ویور', 'استارفال', 'آیرون‌بارک']],
  game: [['شدو', 'نئون', 'آپکس', 'نوا', 'پالس', 'فروست', 'سایبر', 'اکو', 'ورتکس', 'روگ'], ['ونگارد', 'دریفت', 'بایت', 'بلید', 'استرایک', 'کور', 'فورج', 'اسپارک', 'فانتوم', 'زیرو']],
  project: [['اطلس', 'بیکن', 'پریسم', 'وکتور', 'لوم', 'اسپارک', 'اوربیت', 'هاربر', 'کانواس', 'هلیکس'], ['هاب', 'فلو', 'لب', 'کیت', 'داک', 'بیس', 'سینک', 'گرید', 'دک', 'کلاد']],
  brand: [['ولو', 'کینو', 'زست', 'آئورا', 'نکسو', 'لومی', 'سولو', 'تریو', 'کورا', 'فینو'], ['لی', 'ایو', 'یفای', 'را', 'کسا', 'یس', 'ون', 'وم']],
};

export function RandomNameGenerator() {
  const { language } = useLocale();
  const [category, setCategory] = useState('character');
  const [count, setCount] = useState(8);
  const [names, setNames] = useState<string[]>([]);

  const generate = () => {
    const banks = language === 'fa' ? NAME_BANKS_FA : NAME_BANKS;
    const [firsts, seconds] = banks[category] || banks.character;
    const pool = new Set<string>();
    let attempts = 0;
    while (pool.size < Math.min(count, firsts.length * seconds.length) && attempts < 200) {
      attempts++;
      const a = firsts[Math.floor(Math.random() * firsts.length)];
      const b = seconds[Math.floor(Math.random() * seconds.length)];
      pool.add(category === 'brand' ? `${a}${b}` : `${a} ${b}`);
    }
    setNames([...pool]);
  };

  useEffect(() => { generate(); }, [category, count, language]);

  return (
    <div className="space-y-5">
      <Panel className="flex flex-wrap items-end gap-3">
        <Field label="Category">
          <Select value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="character">Character names</option>
            <option value="fantasy">Fantasy worlds</option>
            <option value="game">Gaming / Clan tags</option>
            <option value="project">Project / App names</option>
            <option value="brand">Brand / Startup names</option>
          </Select>
        </Field>
        <Field label="Count">
          <Select value={count} onChange={(e) => setCount(Number(e.target.value))}>
            {[5, 8, 12, 20, 30].map((n) => <option key={n} value={n}>{n} names</option>)}
          </Select>
        </Field>
        <Button onClick={generate}><RefreshCw className="h-4 w-4" /> Regenerate</Button>
        {names.length > 0 && <CopyButton text={names.join('\n')} />}
      </Panel>
      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        {names.map((name) => (
          <div key={name} className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 dark:border-white/10 dark:bg-white/[.03]">
            <span className="font-semibold dark:text-white">{name}</span>
            <CopyButton text={name} />
          </div>
        ))}
      </div>
    </div>
  );
}

/* Tool 39 — Typing Speed Test */
const PASSAGES: Record<string, Record<string, string>> = {
  en: {
    easy: 'The quick brown fox jumps over the lazy dog. Practice every day to build speed and steady accuracy on your keyboard.',
    medium: 'Good tools remove friction and let you focus on what matters. Fast, private software respects your time and keeps your work right where it belongs.',
    hard: 'Optimization requires measuring before guessing: analyze latency, eliminate redundant allocations, validate assumptions, and iterate with discipline.',
  },
  fa: {
    easy: 'تمرین روزانه تایپ به شما کمک می‌کند سریع‌تر و با دقت بیشتری بنویسید. آرام شروع کنید و روی درستی کلمات تمرکز داشته باشید.',
    medium: 'ابزارهای کاربردی باید ساده، سریع و قابل اعتماد باشند تا بدون حواس‌پرتی بتوانید کارهای روزمره خود را با کیفیت بالا انجام دهید.',
    hard: 'بهینه‌سازی نرم‌افزار نیازمند اندازه‌گیری دقیق، حذف محاسبات تکراری، مدیریت صحیح حافظه و بررسی مداوم تجربه کاربری در دستگاه‌های مختلف است.',
  },
};

export function TypingSpeedTest() {
  const { language } = useLocale();
  const [lang, setLang] = useState<'en' | 'fa'>(() => (language === 'fa' ? 'fa' : 'en'));
  const [diff, setDiff] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [duration, setDuration] = useState(60);
  const [timeLeft, setTimeLeft] = useState(60);
  const [running, setRunning] = useState(false);
  const [finished, setFinished] = useState(false);
  const [typed, setTyped] = useState('');
  const target = PASSAGES[lang][diff];

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setTimeLeft((prev) => Math.max(0, prev - 1)), 1000);
    return () => window.clearInterval(id);
  }, [running]);

  useEffect(() => {
    if (running && timeLeft === 0) { setRunning(false); setFinished(true); }
  }, [running, timeLeft]);

  const reset = (newDur = duration) => {
    setRunning(false); setFinished(false); setTyped(''); setTimeLeft(newDur);
  };

  const handleChange = (val: string) => {
    if (finished) return;
    if (!running && val.length > 0) setRunning(true);
    setTyped(val);
    if (val.length >= target.length) {
      setRunning(false); setFinished(true);
    }
  };

  const elapsed = Math.max(1, duration - timeLeft);
  const errors = [...typed].filter((ch, i) => ch !== target[i]).length;
  const correct = typed.length - errors;
  const accuracy = typed.length ? Math.round((correct / typed.length) * 100) : 100;
  const wpm = Math.round((correct / 5) / (elapsed / 60));

  return (
    <div className="space-y-5">
      <Panel className="flex flex-wrap items-end gap-3">
        <Field label="Language">
          <Select value={lang} onChange={(e) => { setLang(e.target.value as 'en' | 'fa'); reset(); }}>
            <option value="en">English</option>
            <option value="fa">فارسی (Persian)</option>
          </Select>
        </Field>
        <Field label="Difficulty">
          <Select value={diff} onChange={(e) => { setDiff(e.target.value as typeof diff); reset(); }}>
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </Select>
        </Field>
        <Field label="Duration">
          <Select value={duration} onChange={(e) => { const d = Number(e.target.value); setDuration(d); reset(d); }}>
            <option value={30}>30 seconds</option>
            <option value={60}>60 seconds</option>
            <option value={120}>120 seconds</option>
          </Select>
        </Field>
        <Button variant="secondary" onClick={() => reset()}><RefreshCw className="h-4 w-4" /> Restart</Button>
      </Panel>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Time left" value={`${timeLeft}s`} />
        <Stat label="WPM" value={String(wpm)} />
        <Stat label="Accuracy" value={`${accuracy}%`} />
        <Stat label="Errors" value={String(errors)} />
      </div>
      <Panel className="space-y-4">
        <p dir={lang === 'fa' ? 'rtl' : 'ltr'} className="select-none rounded-2xl bg-slate-50 p-5 text-base leading-8 dark:bg-white/[.04]">
          {[...target].map((ch, i) => {
            const cls = i >= typed.length ? 'text-slate-400' : typed[i] === ch ? 'text-emerald-600 dark:text-emerald-400' : 'bg-rose-100 text-rose-600 dark:bg-rose-500/20 dark:text-rose-300';
            return <span key={i} className={cls}>{ch}</span>;
          })}
        </p>
        <Textarea dir={lang === 'fa' ? 'rtl' : 'ltr'} rows={4} value={typed} onChange={(e) => handleChange(e.target.value)} disabled={finished} placeholder={lang === 'fa' ? 'شروع به تایپ کنید…' : 'Start typing here to begin the timer…'} />
        {finished && (
          <Notice tone="success">
            Test complete! You typed at <strong>{wpm} WPM</strong> with <strong>{accuracy}% accuracy</strong> and <strong>{errors} error{errors === 1 ? '' : 's'}</strong>.
          </Notice>
        )}
      </Panel>
    </div>
  );
}
