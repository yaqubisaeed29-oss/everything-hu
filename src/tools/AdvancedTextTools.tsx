import { useEffect, useMemo, useState } from 'react';
import { Button, CopyButton, Field, Input, Notice, Panel, Select, Stat, Textarea, Toggle } from '../components/ui';
import { useHub } from '../lib/hub';
import { useLocale } from '../lib/locale';
import { cx, downloadText } from '../lib/utils';

/* ---------- 41. Text Diff Checker ---------- */
type DiffPart = { type: 'same' | 'add' | 'del'; text: string };
function diffTokens(a: string[], b: string[]): DiffPart[] {
  const n = a.length, m = b.length;
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i -= 1) for (let j = m - 1; j >= 0; j -= 1) {
    dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  }
  const parts: DiffPart[] = [];
  let i = 0, j = 0;
  const push = (type: DiffPart['type'], text: string) => {
    const last = parts[parts.length - 1];
    if (last?.type === type) last.text += text; else parts.push({ type, text });
  };
  while (i < n && j < m) {
    if (a[i] === b[j]) { push('same', a[i]); i += 1; j += 1; }
    else if (dp[i + 1][j] >= dp[i][j + 1]) { push('del', a[i]); i += 1; }
    else { push('add', b[j]); j += 1; }
  }
  while (i < n) { push('del', a[i]); i += 1; }
  while (j < m) { push('add', b[j]); j += 1; }
  return parts;
}
const tokenizeForDiff = (text: string) => text.match(/\s+|\S+/g) || [];

export function TextDiffChecker() {
  const [before, setBefore] = useState('');
  const [after, setAfter] = useState('');
  const [error, setError] = useState('');
  const { diff, stats, tooLong } = useMemo(() => {
    const a = tokenizeForDiff(before), b = tokenizeForDiff(after);
    if (a.length > 1500 || b.length > 1500) return { diff: null as DiffPart[] | null, stats: null, tooLong: true };
    if (!before && !after) return { diff: null as DiffPart[] | null, stats: null, tooLong: false };
    const parts = diffTokens(a, b);
    const words = (type: DiffPart['type']) => parts.filter((p) => p.type === type).join('').split(/\s+/).filter(Boolean).length;
    return { diff: parts, stats: { added: words('add'), removed: words('del'), same: words('same') }, tooLong: false };
  }, [before, after]);
  const loadSample = () => {
    setError('');
    setBefore('The quick brown fox jumps over the lazy dog near the river bank.');
    setAfter('The quick red fox leaps over the lazy dog near the wide river bank every morning.');
  };
  const checkSize = (value: string, setter: (v: string) => void) => {
    if (value.length > 20000) { setError('Each text is limited to 20,000 characters for comparison.'); return; }
    setError(''); setter(value);
  };
  return (
    <div className="space-y-5">
      <Panel className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" onClick={loadSample}>Load example</Button>
          <Button size="sm" variant="ghost" onClick={() => { setBefore(after); setAfter(before); }}>Swap texts</Button>
          <Button size="sm" variant="ghost" onClick={() => { setBefore(''); setAfter(''); setError(''); }}>Clear</Button>
        </div>
        {error && <Notice tone="error">{error}</Notice>}
        <div className="grid gap-4 lg:grid-cols-2">
          <Field label="Original text"><Textarea rows={9} value={before} onChange={(e) => checkSize(e.target.value, setBefore)} placeholder="Paste the original text…" /></Field>
          <Field label="Changed text"><Textarea rows={9} value={after} onChange={(e) => checkSize(e.target.value, setAfter)} placeholder="Paste the revised text…" /></Field>
        </div>
      </Panel>
      {stats && diff ? (
        <>
          <div className="grid grid-cols-3 gap-3">
            <Stat label="Added words" value={stats.added} />
            <Stat label="Removed words" value={stats.removed} />
            <Stat label="Unchanged words" value={stats.same} />
          </div>
          <Panel>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-semibold dark:text-white">Comparison result</h3>
              <div className="flex gap-2">
                <CopyButton text={diff.map((p) => p.type === 'del' ? '' : p.text).join('')} />
                <Button size="sm" variant="secondary" onClick={() => downloadText(diff.map((p) => p.type === 'add' ? `[+] ${p.text}` : p.type === 'del' ? `[-] ${p.text}` : p.text).join(''), 'text-diff.txt')}><span>Download diff</span></Button>
              </div>
            </div>
            <p className="whitespace-pre-wrap break-words rounded-2xl bg-slate-50 p-4 text-sm leading-7 dark:bg-white/[.04]" dir="auto">
              {diff.map((part, i) => (
                <span key={i} className={cx(part.type === 'add' && 'rounded bg-emerald-200/70 px-0.5 text-emerald-900 dark:bg-emerald-400/25 dark:text-emerald-100', part.type === 'del' && 'rounded bg-rose-200/70 px-0.5 text-rose-900 line-through dark:bg-rose-400/25 dark:text-rose-100')}>{part.text}</span>
              ))}
            </p>
            <p className="mt-3 text-xs text-slate-400">Green shows additions, rose strikethrough shows removals. Comparison is word-by-word (LCS) and runs only on this device.</p>
          </Panel>
        </>
      ) : tooLong ? (
        <Notice tone="warning">These texts are too long to compare word-by-word here (over 1,500 words on one side). Try comparing shorter excerpts.</Notice>
      ) : (
        <Panel><p className="text-sm text-slate-400">Enter both texts above to see a highlighted comparison.</p></Panel>
      )}
    </div>
  );
}

/* ---------- 42. Find and Replace ---------- */
export function FindAndReplace() {
  const [text, setText] = useState('');
  const [find, setFind] = useState('');
  const [replace, setReplace] = useState('');
  const [regex, setRegex] = useState(false);
  const [caseSensitive, setCaseSensitive] = useState(true);
  const [wholeWord, setWholeWord] = useState(false);
  const { toast } = useHub();

  const buildPattern = () => {
    if (!find) return null;
    let source = regex ? find : find.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    // \b is ASCII-only, so for non-Latin text (e.g. Persian) use Unicode-aware lookarounds instead.
    const needsUnicode = wholeWord && /[^\x00-\x7F]/.test(find);
    if (wholeWord) {
      source = needsUnicode
        ? `(?<![\\p{L}\\p{N}_])(?:${source})(?![\\p{L}\\p{N}_])`
        : `\\b(?:${source})\\b`;
    }
    return new RegExp(source, 'g' + (caseSensitive ? '' : 'i') + (needsUnicode ? 'u' : ''));
  };
  const { result, count, error } = useMemo(() => {
    if (!find) return { result: text, count: 0, error: '' };
    try {
      const pattern = buildPattern();
      if (!pattern) return { result: text, count: 0, error: '' };
      const matches = text.match(pattern);
      return { result: text.replace(pattern, replace), count: matches ? matches.length : 0, error: '' };
    } catch (caught) {
      return { result: text, count: 0, error: caught instanceof Error ? caught.message : 'Invalid regular expression.' };
    }
    // buildPattern is stable for the current inputs
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, find, replace, regex, caseSensitive, wholeWord]);

  return (
    <div className="space-y-5">
      <Panel className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Find"><Input value={find} onChange={(e) => setFind(e.target.value)} placeholder={regex ? 'Regular expression…' : 'Text to find…'} /></Field>
          <Field label="Replace with"><Input value={replace} onChange={(e) => setReplace(e.target.value)} placeholder="Replacement…" /></Field>
        </div>
        <div className="grid gap-1 sm:grid-cols-3">
          <Toggle checked={regex} onChange={setRegex} label="Regular expression" description="Use patterns such as \d+ or (a|b)" />
          <Toggle checked={caseSensitive} onChange={setCaseSensitive} label="Case sensitive" />
          <Toggle checked={wholeWord} onChange={setWholeWord} label="Whole words only" />
        </div>
        {error && <Notice tone="error">{error}</Notice>}
        <p className="text-sm font-semibold text-slate-600 dark:text-slate-300" aria-live="polite">{count} {count === 1 ? 'match' : 'matches'} found</p>
        <Field label="Text"><Textarea rows={10} value={text} onChange={(e) => setText(e.target.value)} placeholder="Paste or type the text to process…" /></Field>
      </Panel>
      <Panel>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-semibold dark:text-white">Preview</h3>
          <div className="flex gap-2">
            <CopyButton text={result} />
            <Button size="sm" variant="secondary" disabled={!count || !!error} onClick={() => { setText(result); toast('Replacement applied'); }}><span>Apply replacement</span></Button>
          </div>
        </div>
        <Textarea rows={10} readOnly value={result} placeholder="Result preview appears here…" />
      </Panel>
    </div>
  );
}

/* ---------- 43. Text Reverser ---------- */
export function TextReverser() {
  const [text, setText] = useState('');
  const [mode, setMode] = useState<'characters' | 'words' | 'lines'>('characters');
  const output = useMemo(() => {
    if (mode === 'words') return (text.match(/\s+|\S+/g) || []).filter((t) => t.trim()).reverse().join(' ');
    if (mode === 'lines') return text.split('\n').reverse().join('\n');
    return Array.from(text).reverse().join('');
  }, [text, mode]);
  return (
    <div className="space-y-5">
      <Panel className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          {([['characters', 'Characters'], ['words', 'Words'], ['lines', 'Lines']] as const).map(([value, label]) => (
            <Button key={value} size="sm" variant={mode === value ? 'primary' : 'secondary'} onClick={() => setMode(value)}>{label}</Button>
          ))}
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <Field label="Input text"><Textarea rows={10} value={text} onChange={(e) => setText(e.target.value)} placeholder="Type or paste text to reverse…" /></Field>
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">Reversed text</span>
              <CopyButton text={output} />
            </div>
            <Textarea rows={10} readOnly value={output} placeholder="Reversed text appears here…" />
          </div>
        </div>
        <p className="text-xs text-slate-400">Character mode reverses by Unicode code points, so most emoji stay intact. Word mode keeps words only, line mode reverses line order.</p>
      </Panel>
    </div>
  );
}

/* ---------- 44. Duplicate Word Remover ---------- */
export function DuplicateWordRemover() {
  const [text, setText] = useState('');
  const [allDuplicates, setAllDuplicates] = useState(false);
  const [caseSensitive, setCaseSensitive] = useState(false);
  const { output, removed } = useMemo(() => {
    const pairs: Array<{ word: string; sep: string }> = [];
    const tokens = text.match(/[^\s]+|\s+/g) || [];
    for (let i = 0; i < tokens.length; i += 1) {
      if (!/\s/.test(tokens[i])) pairs.push({ word: tokens[i], sep: tokens[i + 1] && /\s/.test(tokens[i + 1]) ? tokens[i + 1] : ' ' });
    }
    const seen = new Set<string>();
    let prev = '';
    let removedCount = 0;
    const kept: string[] = [];
    for (const pair of pairs) {
      const key = caseSensitive ? pair.word : pair.word.toLocaleLowerCase();
      const duplicate = allDuplicates ? seen.has(key) : key === prev;
      if (duplicate) { removedCount += 1; continue; }
      seen.add(key); prev = key; kept.push(pair.word + pair.sep);
    }
    return { output: kept.join('').trimEnd(), removed: removedCount };
  }, [text, allDuplicates, caseSensitive]);
  return (
    <div className="space-y-5">
      <Panel className="space-y-4">
        <div className="grid gap-1 sm:grid-cols-2">
          <Toggle checked={allDuplicates} onChange={setAllDuplicates} label="Remove every repeat" description="Keeps only the first occurrence of each word" />
          <Toggle checked={caseSensitive} onChange={setCaseSensitive} label="Case sensitive" description="Treat “Word” and “word” as different" />
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <Field label="Original text"><Textarea rows={10} value={text} onChange={(e) => setText(e.target.value)} placeholder="Paste text with repeated words…" /></Field>
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">Cleaned text</span>
              <CopyButton text={output} />
            </div>
            <Textarea rows={10} readOnly value={output} placeholder="Cleaned text appears here…" />
          </div>
        </div>
        <p className="text-sm text-slate-500 dark:text-slate-400" aria-live="polite">{removed} duplicate {removed === 1 ? 'word' : 'words'} removed</p>
      </Panel>
    </div>
  );
}

/* ---------- 45. Lorem Ipsum Generator ---------- */
const LOREM_EN = 'lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua enim ad minim veniam quis nostrud exercitation ullamco laboris nisi aliquip ex ea commodo consequat duis aute irure in reprehenderit voluptate velit esse cillum fugiat nulla pariatur excepteur sint occaecat cupidatat non proident sunt culpa qui officia deserunt mollit anim id est laborum'.split(' ');
const LOREM_FA = 'لورم ایپسوم متن ساختگی برای طراحی و صفحه‌آرایی است و خوانایی فرم کلی نوشته را نشان می‌دهد مدیر نمونه در چاپ و نشر به کار می‌رود تا جای متن واقعی را بگیرد و چیدمان صفحه بررسی شود این متن صرفاً برای پر کردن فضا و ارزیابی ظاهر حروف و فاصله‌هاست'.split(' ');
const pickWords = (bank: string[], count: number) => Array.from({ length: count }, () => bank[Math.floor(Math.random() * bank.length)]);

export function LoremIpsumGenerator() {
  const { language } = useLocale();
  const [unit, setUnit] = useState<'paragraphs' | 'sentences' | 'words'>('paragraphs');
  const [count, setCount] = useState(3);
  const [startWithLorem, setStartWithLorem] = useState(true);
  const [output, setOutput] = useState('');

  const generate = () => {
    const bank = language === 'fa' ? LOREM_FA : LOREM_EN;
    const isFa = language === 'fa';
    const sentence = (words: number, first: boolean) => {
      let chosen = pickWords(bank, words);
      if (first && startWithLorem) chosen = isFa ? ['لورم', 'ایپسوم', ...chosen.slice(2)] : ['Lorem', 'ipsum', ...chosen.slice(2)];
      const text = chosen.join(' ');
      return isFa ? `${text[0].toLocaleUpperCase('fa-IR')}${text.slice(1)}.` : `${text[0].toUpperCase()}${text.slice(1)}.`;
    };
    if (unit === 'words') { setOutput(pickWords(bank, count).join(' ')); return; }
    if (unit === 'sentences') { setOutput(Array.from({ length: count }, (_, i) => sentence(6 + Math.floor(Math.random() * 9), i === 0)).join(' ')); return; }
    setOutput(Array.from({ length: count }, (_, p) => Array.from({ length: 3 + Math.floor(Math.random() * 3) }, (_, s) => sentence(7 + Math.floor(Math.random() * 10), p === 0 && s === 0)).join(' ')).join('\n\n'));
  };
  useEffect(() => { generate(); /* initial content on first mount */ }, []);
  return (
    <div className="space-y-5">
      <Panel className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Generate"><Select value={unit} onChange={(e) => setUnit(e.target.value as typeof unit)}><option value="paragraphs">Paragraphs</option><option value="sentences">Sentences</option><option value="words">Words</option></Select></Field>
          <Field label="Count"><Input type="number" min={1} max={50} value={count} onChange={(e) => setCount(Math.min(50, Math.max(1, Number(e.target.value) || 1)))} /></Field>
          <div><Toggle checked={startWithLorem} onChange={setStartWithLorem} label="Start with “Lorem ipsum”" /></div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={generate}>Generate placeholder text</Button>
          <CopyButton text={output} />
          <Button variant="secondary" disabled={!output} onClick={() => downloadText(output, 'lorem-ipsum.txt')}><span>Download text</span></Button>
        </div>
        <p className="text-xs text-slate-400">{`Language follows the site language (${language === 'fa' ? 'فارسی' : 'English'}). Generated locally — refresh the page to load fresh text.`}</p>
      </Panel>
      <Panel>
        <Textarea rows={14} value={output} onChange={(e) => setOutput(e.target.value)} placeholder="Generated placeholder text appears here…" />
      </Panel>
    </div>
  );
}

/* ---------- 46. Text to Slug Converter ---------- */
export function TextToSlug() {
  const [text, setText] = useState('');
  const [separator, setSeparator] = useState<'-' | '_'>('-');
  const slug = useMemo(() => text.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, separator).replace(new RegExp(`^\\${separator}+|\\${separator}+$`, 'g'), '')
    .replace(separator === '-' ? /-{2,}/g : /_{2,}/g, separator), [text, separator]);
  return (
    <div className="space-y-5">
      <Panel className="space-y-4">
        <Field label="Title or text"><Input value={text} onChange={(e) => setText(e.target.value)} placeholder="e.g. My First Blog Post: Tips & Tricks!" /></Field>
        <Field label="Separator"><Select value={separator} onChange={(e) => setSeparator(e.target.value as '-' | '_')}><option value="-">Hyphen (-)</option><option value="_">Underscore (_)</option></Select></Field>
      </Panel>
      <Panel>
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-semibold dark:text-white">URL slug</h3><CopyButton text={slug} />
        </div>
        <p dir="ltr" className="mt-3 break-all rounded-2xl bg-slate-950 p-4 text-left font-mono text-sm text-cyan-200">{slug || 'your-url-slug-here'}</p>
        <p className="mt-3 text-xs text-slate-400">Accents are removed, letters are lowercased and everything except letters/numbers becomes the separator. Persian and other Unicode letters are preserved.</p>
      </Panel>
    </div>
  );
}

/* ---------- 47. Unicode Inspector ---------- */
function scriptOf(code: number, ch: string) {
  if (code < 128) return /[0-9]/.test(ch) ? 'Digit (ASCII)' : /\s/.test(ch) ? 'Space' : 'Basic Latin';
  if (code >= 0x0600 && code <= 0x06ff) return 'Arabic / Persian';
  if (code >= 0x0400 && code <= 0x04ff) return 'Cyrillic';
  if (code >= 0x4e00 && code <= 0x9fff) return 'CJK';
  if (code >= 0x3040 && code <= 0x30ff) return 'Japanese';
  if (code >= 0xac00 && code <= 0xd7af) return 'Korean';
  if (code >= 0x1f300 || code >= 0x2600) return 'Symbol / Emoji';
  return 'Other';
}
export function UnicodeInspector() {
  const [text, setText] = useState('Hello سلام 🙂');
  const encoder = useMemo(() => new TextEncoder(), []);
  const rows = useMemo(() => Array.from(text).slice(0, 200).map((ch) => {
    const code = ch.codePointAt(0) || 0;
    const utf8 = Array.from(encoder.encode(ch)).map((b) => b.toString(16).padStart(2, '0')).join(' ');
    return { ch: ch === ' ' ? '␣' : ch, hex: `U+${code.toString(16).toUpperCase().padStart(4, '0')}`, dec: code, utf8, entity: `&#${code};`, script: scriptOf(code, ch) };
  }), [text]);
  return (
    <div className="space-y-5">
      <Panel className="space-y-4">
        <Field label="Text to inspect"><Textarea rows={4} value={text} onChange={(e) => setText(e.target.value)} maxLength={500} placeholder="Type or paste characters…" /></Field>
        <p className="text-xs text-slate-400">Showing the first 200 characters. Each character is inspected locally by code point.</p>
      </Panel>
      {rows.length > 0 && (
        <Panel className="overflow-x-auto p-0 sm:p-0">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead><tr className="border-b border-slate-100 text-xs text-slate-400 dark:border-white/10">{['Character', 'Code point', 'Decimal', 'UTF-8 bytes', 'HTML entity', 'Script'].map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr></thead>
            <tbody>{rows.map((row, i) => (
              <tr key={i} className="border-b border-slate-50 dark:border-white/[.04]">
                <td className="px-4 py-2 text-base">{row.ch}</td><td dir="ltr" className="px-4 py-2 font-mono">{row.hex}</td><td dir="ltr" className="px-4 py-2 font-mono">{row.dec}</td><td dir="ltr" className="px-4 py-2 font-mono text-xs">{row.utf8}</td><td dir="ltr" className="px-4 py-2 font-mono">{row.entity}</td><td className="px-4 py-2 text-slate-500">{row.script}</td>
              </tr>
            ))}</tbody>
          </table>
        </Panel>
      )}
    </div>
  );
}

/* ---------- 48. Text to Binary Converter ---------- */
export function TextBinaryConverter() {
  const [input, setInput] = useState('');
  const [mode, setMode] = useState<'encode' | 'decode'>('encode');
  const { output, error } = useMemo(() => {
    if (!input) return { output: '', error: '' };
    try {
      if (mode === 'encode') {
        return { output: Array.from(new TextEncoder().encode(input)).map((b) => b.toString(2).padStart(8, '0')).join(' '), error: '' };
      }
      const cleaned = input.replace(/\s+/g, '');
      if (!/^[01]*$/.test(cleaned)) return { output: '', error: 'Binary input may contain only 0 and 1.' };
      if (cleaned.length % 8 !== 0) return { output: '', error: 'Binary length must be a multiple of 8 bits.' };
      const bytes = new Uint8Array(cleaned.length / 8);
      for (let i = 0; i < bytes.length; i += 1) bytes[i] = parseInt(cleaned.slice(i * 8, i * 8 + 8), 2);
      return { output: new TextDecoder('utf-8', { fatal: true }).decode(bytes), error: '' };
    } catch { return { output: '', error: 'Those bytes are not valid UTF-8 text.' }; }
  }, [input, mode]);
  return (
    <div className="space-y-5">
      <Panel className="flex flex-wrap items-center gap-2">
        <Button size="sm" variant={mode === 'encode' ? 'primary' : 'secondary'} onClick={() => setMode('encode')}>Text to binary</Button>
        <Button size="sm" variant={mode === 'decode' ? 'primary' : 'secondary'} onClick={() => setMode('decode')}>Binary to text</Button>
        <Button size="sm" variant="ghost" disabled={!output} onClick={() => { setInput(output); setMode((m) => m === 'encode' ? 'decode' : 'encode'); }}>Swap</Button>
      </Panel>
      <div className="grid gap-5 lg:grid-cols-2">
        <Panel><Field label={mode === 'encode' ? 'Text' : 'Binary'}><Textarea rows={9} dir={mode === 'decode' ? 'ltr' : undefined} value={input} onChange={(e) => setInput(e.target.value)} className="font-mono text-xs" placeholder={mode === 'encode' ? 'Enter text…' : '01001000 01101001…'} /></Field></Panel>
        <Panel>
          <div className="mb-2 flex items-center justify-between"><span className="text-sm font-semibold text-slate-700 dark:text-slate-300">{mode === 'encode' ? 'Binary' : 'Text'}</span><CopyButton text={output} /></div>
          <Textarea rows={9} readOnly dir={mode === 'encode' ? 'ltr' : undefined} value={output} className="font-mono text-xs" placeholder="Result appears here…" />
          {error && <Notice tone="error" className="mt-3">{error}</Notice>}
        </Panel>
      </div>
      <p className="text-xs text-slate-400">Encoding uses UTF-8 bytes (8 bits each), so Persian and emoji work too.</p>
    </div>
  );
}

/* ---------- 49. Morse Code Converter ---------- */
const MORSE: Record<string, string> = {
  A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..', J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..',
  '1': '.----', '2': '..---', '3': '...--', '4': '....-', '5': '.....', '6': '-....', '7': '--...', '8': '---..', '9': '----.', '0': '-----',
  '.': '.-.-.-', ',': '--..--', '?': '..--..', "'": '.----.', '!': '-.-.--', '/': '-..-.', '(': '-.--.', ')': '-.--.-', '&': '.-...', ':': '---...', ';': '-.-.-.', '=': '-...-', '+': '.-.-.', '-': '-....-', '_': '..--.-', '"': '.-..-.', '$': '...-..-', '@': '.--.-.',
};
const MORSE_REVERSE: Record<string, string> = Object.fromEntries(Object.entries(MORSE).map(([k, v]) => [v, k]));

export function MorseCodeConverter() {
  const [input, setInput] = useState('');
  const [mode, setMode] = useState<'encode' | 'decode'>('encode');
  const [playing, setPlaying] = useState(false);
  const { output, skipped } = useMemo(() => {
    if (mode === 'encode') {
      const unknown = new Set<string>();
      const encoded = Array.from(input.toUpperCase()).map((ch) => {
        if (ch === ' ') return '/';
        if (MORSE[ch]) return MORSE[ch];
        unknown.add(ch); return '';
      }).filter(Boolean).join(' ');
      return { output: encoded, skipped: [...unknown] };
    }
    const decoded = input.trim().split(/\s+/).filter(Boolean).map((token) => token === '/' ? ' ' : (MORSE_REVERSE[token] || '�')).join('');
    return { output: decoded, skipped: [] as string[] };
  }, [input, mode]);

  const play = () => {
    if (!output || playing) return;
    setPlaying(true);
    try {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) { setPlaying(false); return; }
      const ctx = new Ctx();
      void ctx.resume().catch(() => undefined);
      const dot = 0.12;
      let at = ctx.currentTime + 0.05;
      const beep = (dur: number) => {
        const osc = ctx.createOscillator(); const gain = ctx.createGain();
        osc.frequency.value = 700; gain.gain.value = 0.12;
        osc.connect(gain); gain.connect(ctx.destination);
        osc.start(at); osc.stop(at + dur); at += dur + dot;
      };
      for (const ch of output) {
        if (ch === '/') at += dot * 4;
        else if (ch === '.') beep(dot);
        else if (ch === '-') beep(dot * 3);
        else at += dot * 2;
      }
      window.setTimeout(() => { void ctx.close(); setPlaying(false); }, Math.max(300, (at - ctx.currentTime) * 1000 + 200));
    } catch { setPlaying(false); }
  };

  return (
    <div className="space-y-5">
      <Panel className="flex flex-wrap items-center gap-2">
        <Button size="sm" variant={mode === 'encode' ? 'primary' : 'secondary'} onClick={() => setMode('encode')}>Text to Morse</Button>
        <Button size="sm" variant={mode === 'decode' ? 'primary' : 'secondary'} onClick={() => setMode('decode')}>Morse to text</Button>
        <Button size="sm" variant="ghost" disabled={!output} onClick={() => { setInput(output); setMode((m) => m === 'encode' ? 'decode' : 'encode'); }}>Swap</Button>
        {mode === 'encode' && <Button size="sm" variant="secondary" disabled={!output || playing} onClick={play}>{playing ? 'Playing…' : 'Play sound'}</Button>}
      </Panel>
      <div className="grid gap-5 lg:grid-cols-2">
        <Panel><Field label={mode === 'encode' ? 'Text (Latin letters)' : 'Morse code'}><Textarea rows={8} dir="ltr" value={input} onChange={(e) => setInput(e.target.value)} className="font-mono" placeholder={mode === 'encode' ? 'SOS …' : '... --- ...'} /></Field></Panel>
        <Panel>
          <div className="mb-2 flex items-center justify-between"><span className="text-sm font-semibold text-slate-700 dark:text-slate-300">{mode === 'encode' ? 'Morse code' : 'Decoded text'}</span><CopyButton text={output} /></div>
          <Textarea rows={8} readOnly dir="ltr" value={output} className="font-mono" placeholder="Result appears here…" />
          {skipped.length > 0 && <Notice tone="warning" className="mt-3">Unsupported characters skipped: {skipped.join(' ')}</Notice>}
        </Panel>
      </div>
      <p className="text-xs text-slate-400">International Morse for Latin letters, digits and common punctuation. Words are separated by “ / ” when encoding.</p>
    </div>
  );
}

/* ---------- 50. Reading Time Calculator ---------- */
const formatClock = (minutes: number) => {
  const totalSeconds = Math.round(minutes * 60);
  const m = Math.floor(totalSeconds / 60); const s = totalSeconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
};
export function ReadingTimeCalculator() {
  const { language } = useLocale();
  const [text, setText] = useState('');
  const [readingWpm, setReadingWpm] = useState(200);
  const [speakingWpm, setSpeakingWpm] = useState(130);
  const stats = useMemo(() => {
    const words = text.match(/[\p{L}\p{N}]+(?:['’\-][\p{L}\p{N}]+)*/gu) || [];
    const sentences = text.trim() ? (text.match(/[^.!?؟۔]+[.!?؟۔]+|[^.!?؟۔]+$/g)?.filter((s) => s.trim()).length || 0) : 0;
    const paragraphs = text.trim() ? text.split(/\n\s*\n/).filter((p) => p.trim()).length : 0;
    return { words: words.length, chars: [...text].length, sentences, paragraphs };
  }, [text]);
  const readingMinutes = stats.words / Math.max(1, readingWpm);
  const speakingMinutes = stats.words / Math.max(1, speakingWpm);
  const breaks = Math.max(0, Math.floor(readingMinutes / 25));
  const summary = `Reading time: ${formatClock(readingMinutes)} · Speaking time: ${formatClock(speakingMinutes)} · Words: ${stats.words.toLocaleString(language === 'fa' ? 'fa-IR' : 'en-US')}`;
  return (
    <div className="space-y-5">
      <Panel className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Reading speed (words/min)"><Input type="number" min={30} max={600} value={readingWpm} onChange={(e) => setReadingWpm(Math.min(600, Math.max(30, Number(e.target.value) || 200)))} /></Field>
          <Field label="Speaking speed (words/min)"><Input type="number" min={30} max={400} value={speakingWpm} onChange={(e) => setSpeakingWpm(Math.min(400, Math.max(30, Number(e.target.value) || 130)))} /></Field>
        </div>
        <Field label="Text"><Textarea rows={12} value={text} onChange={(e) => setText(e.target.value)} placeholder="Paste your article, essay or speech…" /></Field>
      </Panel>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Stat label="Reading time" value={formatClock(readingMinutes)} detail={`${readingWpm} wpm`} />
        <Stat label="Speaking time" value={formatClock(speakingMinutes)} detail={`${speakingWpm} wpm`} />
        <Stat label="Words" value={stats.words.toLocaleString(language === 'fa' ? 'fa-IR' : 'en-US')} />
        <Stat label="Sentences" value={stats.sentences.toLocaleString(language === 'fa' ? 'fa-IR' : 'en-US')} />
        <Stat label="Paragraphs" value={stats.paragraphs.toLocaleString(language === 'fa' ? 'fa-IR' : 'en-US')} />
        <Stat label="Suggested breaks" value={breaks} detail="every 25 min" />
      </div>
      <Panel className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-500 dark:text-slate-400">{stats.words ? `About ${formatClock(readingMinutes)} to read aloud silently at ${readingWpm} wpm.` : 'Add text to estimate durations.'}</p>
        <CopyButton text={stats.words ? summary : ''} label="Copy summary" />
      </Panel>
      <p className="text-xs text-slate-400">Average adult silent reading is roughly 200–250 wpm; presentation speaking is usually 120–150 wpm. Persian/Arabic script is counted by words, like English.</p>
    </div>
  );
}
