import { useEffect, useMemo, useState } from 'react';
import { Button, CopyButton, EmptyState, Field, Input, Notice, Panel, Select, Stat, Textarea, Toggle } from '../components/ui';
import { useLocalStorage } from '../lib/hooks';
import { downloadText } from '../lib/utils';

/* ---------- helpers ---------- */
function bytesToBase64(bytes: Uint8Array) {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  return btoa(binary);
}
function base64ToBytes(text: string) {
  const normalized = text.replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
  const binary = atob(padded);
  return Uint8Array.from(binary, (c) => c.charCodeAt(0));
}


/* ---------- 61. HTML Formatter ---------- */
const VOID_TAGS = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);
function formatHtml(source: string) {
  const tokens = source.match(/<!--[\s\S]*?-->|<![^>]*>|<\/?[a-zA-Z][^>]*>|[^<]+/g) || [];
  const lines: string[] = [];
  let depth = 0;
  const warnings: string[] = [];
  const stack: string[] = [];
  for (const token of tokens) {
    const trimmed = token.trim();
    if (!trimmed) continue;
    if (trimmed.startsWith('<!') || trimmed.startsWith('<!--')) {
      lines.push('  '.repeat(depth) + trimmed.replace(/\s+/g, ' '));
      continue;
    }
    if (trimmed.startsWith('<')) {
      const closeMatch = trimmed.match(/^<\/([a-zA-Z0-9-]+)/);
      const openMatch = trimmed.match(/^<([a-zA-Z0-9-]+)/);
      const selfClosing = /\/>\s*$/.test(trimmed);
      if (closeMatch) {
        const name = closeMatch[1].toLowerCase();
        depth = Math.max(0, depth - 1);
        const expected = stack.pop();
        if (expected && expected !== name) warnings.push(`Mismatched closing tag </${name}> (expected </${expected}>).`);
        lines.push('  '.repeat(depth) + trimmed.replace(/\s+/g, ' '));
      } else if (openMatch) {
        const name = openMatch[1].toLowerCase();
        lines.push('  '.repeat(depth) + trimmed.replace(/\s+/g, ' '));
        if (!VOID_TAGS.has(name) && !selfClosing) { stack.push(name); depth += 1; }
      } else {
        lines.push('  '.repeat(depth) + trimmed.replace(/\s+/g, ' '));
      }
      continue;
    }
    const parent = stack[stack.length - 1];
    if (parent === 'script' || parent === 'style' || parent === 'pre') {
      lines.push(token.replace(/^\n+/, '').replace(/\n+$/, ''));
    } else {
      lines.push('  '.repeat(depth) + trimmed.replace(/\s+/g, ' '));
    }
  }
  if (stack.length) warnings.push(`Unclosed tags: ${stack.join(', ')}.`);
  return { text: lines.join('\n'), warnings };
}

export function HtmlFormatter() {
  const [input, setInput] = useLocalStorage('tool:html-formatter:input', '');
  const [indentSpots, setIndentSpots] = useState(2);
  const [error, setError] = useState('');
  const formatted = useMemo(() => (input.trim() ? formatHtml(input) : null), [input]);
  const finalText = useMemo(() => {
    if (!formatted) return '';
    if (indentSpots === 4) return formatted.text.split('\n').map((l) => l.replace(/^ {2}/, '    ')).join('\n');
    return formatted.text;
  }, [formatted, indentSpots]);
  return (
    <div className="space-y-5">
      {error && <Notice tone="error">{error}</Notice>}
      <Panel className="space-y-4">
        <div className="flex flex-wrap items-end gap-3">
          <Field label="Indent size" className="w-40"><Select value={indentSpots} onChange={(e) => setIndentSpots(Number(e.target.value))}><option value={2}>2 spaces</option><option value={4}>4 spaces</option></Select></Field>
          <Button variant="secondary" onClick={() => { if (!input.trim()) { setError('Paste some HTML first.'); return; } setError(''); navigator.clipboard?.writeText(finalText).catch(() => undefined); }}>Copy formatted HTML</Button>
          <Button variant="secondary" disabled={!finalText} onClick={() => downloadText(finalText, 'formatted.html', 'text/html')}><span>Download .html</span></Button>
        </div>
        <Field label="HTML input"><Textarea rows={10} dir="ltr" value={input} onChange={(e) => setInput(e.target.value)} className="font-mono text-xs" placeholder="<div><p>Hello</p></div>" /></Field>
      </Panel>
      {formatted && (
        <>
          {formatted.warnings.length > 0 && <Notice tone="warning">{formatted.warnings.join(' ')}</Notice>}
          <Panel>
            <div className="mb-3 flex items-center justify-between"><h3 className="font-semibold dark:text-white">Formatted HTML</h3><CopyButton text={finalText} /></div>
            <Textarea rows={12} readOnly dir="ltr" value={finalText} className="font-mono text-xs" />
          </Panel>
        </>
      )}
    </div>
  );
}

/* ---------- 62. CSS Formatter ---------- */
function formatCss(source: string): string {
  let out = '';
  let depth = 0;
  let state: 'normal' | 'single' | 'double' | 'comment' = 'normal';
  let pendingSpace = false;
  const pushIndent = () => { out += '\n' + '  '.repeat(Math.max(0, depth)); };
  for (let i = 0; i < source.length; i += 1) {
    const ch = source[i];
    const next = source[i + 1] || '';
    if (state === 'comment') {
      out += ch;
      if (ch === '*' && next === '/') { out += '/'; i += 1; state = 'normal'; }
      continue;
    }
    if (state === 'single' || state === 'double') {
      out += ch;
      if (ch === '\\') { out += next; i += 1; }
      else if ((state === 'single' && ch === "'") || (state === 'double' && ch === '"')) state = 'normal';
      continue;
    }
    if (ch === '/' && next === '*') { if (pendingSpace && out && !out.endsWith('\n')) out += ' '; pendingSpace = false; out += '/*'; i += 1; state = 'comment'; continue; }
    if (ch === "'") { state = 'single'; out += ch; continue; }
    if (ch === '"') { state = 'double'; out += ch; continue; }
    if (ch === '{') {
      out = out.replace(/ +$/, '');
      out += ' {'; depth += 1; pushIndent(); continue;
    }
    if (ch === '}') {
      out = out.replace(/ +$/, '').replace(/\n\s*$/, '');
      depth = Math.max(0, depth - 1);
      if (out && !out.endsWith('\n')) pushIndent();
      out += '}';
      if (next.trim()) pushIndent();
      continue;
    }
    if (ch === ';') {
      out = out.replace(/ +$/, '') + ';';
      const rest = source.slice(i + 1).trim();
      if (rest && rest !== '}') pushIndent();
      continue;
    }
    if (ch === ':') { out = out.replace(/ +$/, '') + ': '; continue; }
    if (/\s/.test(ch)) { pendingSpace = true; continue; }
    if (pendingSpace) {
      if (out && !out.endsWith('\n') && !out.endsWith(' ')) out += ' ';
      pendingSpace = false;
    }
    out += ch;
  }
  return out.trim();
}

export function CssFormatter() {
  const [input, setInput] = useLocalStorage('tool:css-formatter:input', '');
  const formatted = useMemo(() => (input.trim() ? formatCss(input) : ''), [input]);
  return (
    <div className="space-y-5">
      <Panel className="space-y-4">
        <Field label="CSS input"><Textarea rows={10} dir="ltr" value={input} onChange={(e) => setInput(e.target.value)} className="font-mono text-xs" placeholder="a{color:red;margin:0}" /></Field>
      </Panel>
      {formatted && (
        <Panel>
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-semibold dark:text-white">Formatted CSS</h3>
            <div className="flex gap-2"><CopyButton text={formatted} /><Button size="sm" variant="secondary" onClick={() => downloadText(formatted, 'formatted.css', 'text/css')}><span>Download .css</span></Button></div>
          </div>
          <Textarea rows={12} readOnly dir="ltr" value={formatted} className="font-mono text-xs" />
        </Panel>
      )}
      {!formatted && <EmptyState title="No CSS yet" description="Paste CSS to format it with readable indentation." />}
    </div>
  );
}

/* ---------- 63. JavaScript Formatter ---------- */
function formatJs(source: string): string {
  let out = '';
  let depth = 0;
  let paren = 0;
  let state: 'normal' | 'single' | 'double' | 'template' | 'line' | 'block' = 'normal';
  let pendingSpace = false;
  const indent = () => '  '.repeat(Math.max(0, depth));
  const newline = () => { out = out.replace(/ +$/, ''); out += '\n' + indent(); };
  const wordChar = (c: string) => /[A-Za-z0-9_$]/.test(c);
  for (let i = 0; i < source.length; i += 1) {
    const ch = source[i];
    const next = source[i + 1] || '';
    if (state === 'line') { out += ch; if (ch === '\n') { state = 'normal'; depth = Math.max(0, depth); } continue; }
    if (state === 'block') { out += ch; if (ch === '*' && next === '/') { out += '/'; i += 1; state = 'normal'; } continue; }
    if (state !== 'normal') {
      out += ch;
      if (ch === '\\') { out += next; i += 1; }
      else if (state === 'single' && ch === "'") state = 'normal';
      else if (state === 'double' && ch === '"') state = 'normal';
      else if (state === 'template' && ch === '`') state = 'normal';
      continue;
    }
    if (ch === '/' && next === '/') { if (pendingSpace && out && !out.endsWith('\n')) out += ' '; out += '//'; i += 1; state = 'line'; pendingSpace = false; continue; }
    if (ch === '/' && next === '*') { if (pendingSpace && out && !out.endsWith('\n')) out += ' '; out += '/*'; i += 1; state = 'block'; pendingSpace = false; continue; }
    if (ch === "'") { state = 'single'; out += ch; continue; }
    if (ch === '"') { state = 'double'; out += ch; continue; }
    if (ch === '`') { state = 'template'; out += ch; continue; }
    if (ch === '{') { out = out.replace(/ +$/, '') + ' {'; depth += 1; newline(); continue; }
    if (ch === '}') {
      out = out.replace(/ +$/, '').replace(/\n\s*$/, '');
      depth = Math.max(0, depth - 1);
      if (out && !out.endsWith('\n')) out += '\n';
      out += indent() + '}';
      continue;
    }
    if (ch === '(' || ch === '[') { paren += 1; out += ch; continue; }
    if (ch === ')' || ch === ']') { paren = Math.max(0, paren - 1); out = out.replace(/ +$/, '') + ch; continue; }
    if (ch === ';') {
      out = out.replace(/ +$/, '') + ';';
      if (paren === 0) newline();
      continue;
    }
    if (ch === ',' ) { out = out.replace(/ +$/, '') + ', '; continue; }
    if (/\s/.test(ch)) { pendingSpace = true; continue; }
    if (pendingSpace) {
      const last = out[out.length - 1] || '';
      if (out && !out.endsWith('\n') && !out.endsWith(' ') && !out.endsWith('(') && !out.endsWith('[') && (wordChar(last) || wordChar(ch))) out += ' ';
      pendingSpace = false;
    }
    out += ch;
  }
  return out.trim();
}

export function JsFormatter() {
  const [input, setInput] = useLocalStorage('tool:js-formatter:input', '');
  const formatted = useMemo(() => (input.trim() ? formatJs(input) : ''), [input]);
  return (
    <div className="space-y-5">
      <Notice tone="info">This lightweight formatter indents blocks and statements. For production code, consider a full parser-based formatter such as Prettier.</Notice>
      <Panel className="space-y-4">
        <Field label="JavaScript input"><Textarea rows={10} dir="ltr" value={input} onChange={(e) => setInput(e.target.value)} className="font-mono text-xs" placeholder="function hi(){console.log('hi');}" /></Field>
      </Panel>
      {formatted && (
        <Panel>
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-semibold dark:text-white">Formatted JavaScript</h3>
            <div className="flex gap-2"><CopyButton text={formatted} /><Button size="sm" variant="secondary" onClick={() => downloadText(formatted, 'formatted.js', 'text/javascript')}><span>Download .js</span></Button></div>
          </div>
          <Textarea rows={12} readOnly dir="ltr" value={formatted} className="font-mono text-xs" />
        </Panel>
      )}
      {!formatted && <EmptyState title="No JavaScript yet" description="Paste JavaScript to format it locally." />}
    </div>
  );
}

/* ---------- 64. Regex Tester ---------- */
type RegexMatch = { text: string; index: number; groups: string[]; named: Record<string, string> };
export function RegexTester() {
  const [pattern, setPattern] = useState('\\d+');
  const [flags, setFlags] = useState({ g: true, i: false, m: false, s: false, u: true });
  const [testText, setTestText] = useState('Order 42 contains 3 items.');
  const [replacement, setReplacement] = useState('[number]');
  const [error, setError] = useState('');

  const flagString = Object.entries(flags).filter(([, v]) => v).map(([k]) => k).join('');
  const result = useMemo(() => {
    setError('');
    if (!pattern) return null;
    let regex: RegExp;
    try { regex = new RegExp(pattern, [...new Set(flagString.split(''))].join('')); }
    catch (e) { setError(e instanceof Error ? e.message : 'Invalid regular expression.'); return null; }
    const listRegex = new RegExp(pattern, [...new Set((flagString + 'g').split(''))].join(''));
    const matches: RegexMatch[] = [];
    let m: RegExpExecArray | null;
    let guard = 0;
    while ((m = listRegex.exec(testText)) && guard < 1000) {
      matches.push({ text: m[0], index: m.index, groups: m.slice(1).map((g) => g ?? ''), named: (m.groups || {}) as Record<string, string> });
      if (m.index === listRegex.lastIndex) listRegex.lastIndex += 1;
      guard += 1;
    }
    let replaced = '';
    try { replaced = testText.replace(flags.g ? regex : new RegExp(pattern, flagString), replacement); } catch { replaced = ''; }
    return { matches, replaced };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pattern, flagString, testText, replacement]);

  const toggleFlag = (key: keyof typeof flags) => setFlags((prev) => ({ ...prev, [key]: !prev[key] }));

  const highlighted = useMemo(() => {
    if (!result?.matches.length) return testText;
    const parts: Array<{ text: string; hit: boolean }> = [];
    let cursor = 0;
    for (const match of result.matches) {
      if (match.index > cursor) parts.push({ text: testText.slice(cursor, match.index), hit: false });
      parts.push({ text: match.text || '', hit: true });
      cursor = match.index + match.text.length;
    }
    if (cursor < testText.length) parts.push({ text: testText.slice(cursor), hit: false });
    return parts;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result, testText]);

  return (
    <div className="space-y-5">
      {error && <Notice tone="error">Invalid pattern: {error}</Notice>}
      <Panel className="space-y-4">
        <div className="grid gap-4 md:grid-cols-[1fr_auto]">
          <Field label="Pattern"><Input dir="ltr" value={pattern} onChange={(e) => setPattern(e.target.value)} className="font-mono" /></Field>
          <Field label="Flags">
            <div className="flex h-[42px] items-center gap-2 px-1 font-mono font-bold">
              {(['g', 'i', 'm', 's', 'u'] as const).map((f) => (
                <label key={f} className="flex cursor-pointer items-center gap-1 text-sm">
                  <input type="checkbox" checked={flags[f]} onChange={() => toggleFlag(f)} className="accent-indigo-600" />{f}
                </label>
              ))}
            </div>
          </Field>
        </div>
        <Field label="Replacement (supports $1, $<name>, $$)"><Input dir="ltr" value={replacement} onChange={(e) => setReplacement(e.target.value)} className="font-mono" /></Field>
        <Field label="Test text"><Textarea rows={6} value={testText} onChange={(e) => setTestText(e.target.value)} /></Field>
      </Panel>
      {result && (
        <>
          <Panel>
            <h3 className="mb-2 font-semibold dark:text-white">{`Highlighted matches (${result.matches.length})`}</h3>
            <p className="whitespace-pre-wrap break-words rounded-xl bg-slate-50 p-4 text-sm leading-7 dark:bg-white/[.04]" dir="auto">
              {Array.isArray(highlighted) && highlighted.length && typeof highlighted !== 'string'
                ? highlighted.map((part, i) => part.hit ? <mark key={i} className="rounded bg-amber-200 px-0.5 dark:bg-amber-400/40">{part.text}</mark> : <span key={i}>{part.text}</span>)
                : testText || '—'}
            </p>
          </Panel>
          <Panel>
            <h3 className="mb-3 font-semibold dark:text-white">Replaced result</h3>
            <Textarea rows={4} readOnly value={result.replaced} />
            <div className="mt-3"><CopyButton text={result.replaced} label="Copy replaced text" /></div>
          </Panel>
          {result.matches.length > 0 && (
            <Panel className="overflow-x-auto p-0 sm:p-0">
              <table className="w-full min-w-[520px] text-left text-sm">
                <thead><tr className="border-b border-slate-100 text-xs uppercase text-slate-400 dark:border-white/[.06]"><th className="px-4 py-3">#</th><th className="px-4 py-3">Match</th><th className="px-4 py-3">Index</th><th className="px-4 py-3">Groups</th></tr></thead>
                <tbody>
                  {result.matches.map((match, i) => (
                    <tr key={i} className="border-b border-slate-50 dark:border-white/[.04]">
                      <td className="px-4 py-2.5">{i + 1}</td>
                      <td className="px-4 py-2.5 font-mono" dir="auto">{match.text}</td>
                      <td className="px-4 py-2.5">{match.index}</td>
                      <td className="px-4 py-2.5 font-mono" dir="ltr">{match.groups.length ? match.groups.map((g, gi) => `$${gi + 1}=${g}`).join(' · ') : '—'}{Object.keys(match.named).filter((k) => match.named[k] !== undefined).length ? ` · ${Object.entries(match.named).map(([k, v]) => `${k}=${v ?? ''}`).join(' · ')}` : ''}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Panel>
          )}
        </>
      )}
    </div>
  );
}

/* ---------- 65. Base64 Encoder/Decoder ---------- */
export function Base64Tool() {
  const [mode, setMode] = useState<'encode' | 'decode'>('encode');
  const [input, setInput] = useState('');
  const [urlSafe, setUrlSafe] = useState(false);
  const [error, setError] = useState('');
  const output = useMemo(() => {
    if (!input) return '';
    try {
      if (mode === 'encode') {
        let b64 = bytesToBase64(new TextEncoder().encode(input));
        if (urlSafe) b64 = b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
        return b64;
      }
      return new TextDecoder('utf-8', { fatal: true }).decode(base64ToBytes(input));
    } catch { return ''; }
  }, [input, mode, urlSafe]);
  useEffect(() => {
    if (!input) { setError(''); return; }
    if (mode === 'decode' && !output && input.trim()) setError('Invalid Base64 or the decoded bytes are not valid UTF-8 text.');
    else setError('');
  }, [input, mode, output]);

  return (
    <div className="space-y-5">
      {error && <Notice tone="error">{error}</Notice>}
      <Panel className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant={mode === 'encode' ? 'primary' : 'secondary'} onClick={() => setMode('encode')}>Encode text → Base64</Button>
          <Button size="sm" variant={mode === 'decode' ? 'primary' : 'secondary'} onClick={() => setMode('decode')}>Decode Base64 → text</Button>
          <Button size="sm" variant="secondary" disabled={!output} onClick={() => { setInput(output); setMode(mode === 'encode' ? 'decode' : 'encode'); }}><span>Swap</span></Button>
        </div>
        {mode === 'encode' && <Toggle checked={urlSafe} onChange={setUrlSafe} label="URL-safe alphabet (no +, /, or padding)" />}
        <Field label={mode === 'encode' ? 'Plain text' : 'Base64 input'}>
          <Textarea rows={8} dir="ltr" value={input} onChange={(e) => setInput(e.target.value)} className="font-mono text-xs" placeholder={mode === 'encode' ? 'Type or paste text…' : 'Paste Base64…'} />
        </Field>
      </Panel>
      {output && (
        <Panel>
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-semibold dark:text-white">{mode === 'encode' ? 'Base64 output' : 'Decoded text'}</h3>
            <div className="flex gap-2"><CopyButton text={output} /><Button size="sm" variant="secondary" onClick={() => downloadText(output, mode === 'encode' ? 'encoded.txt' : 'decoded.txt')}><span>Download .txt</span></Button></div>
          </div>
          <Textarea rows={8} readOnly dir="ltr" value={output} className="font-mono text-xs" />
        </Panel>
      )}
    </div>
  );
}

/* ---------- 66. JWT Decoder ---------- */
type JwtClaim = { key: string; value: string; note?: string };
function decodeJwtPart(part: string): Record<string, unknown> {
  const bytes = base64ToBytes(part);
  const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  const parsed: unknown = JSON.parse(text);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('Part is not a JSON object');
  return parsed as Record<string, unknown>;
}
function claimValue(key: string, value: unknown, now: number): JwtClaim {
  const text = typeof value === 'object' ? JSON.stringify(value) : String(value);
  if ((key === 'exp' || key === 'iat' || key === 'nbf') && typeof value === 'number') {
    const date = new Date(value * 1000);
    const human = Number.isFinite(date.getTime()) ? date.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'medium' }) : '';
    const relation = key === 'exp' ? (value * 1000 < now ? 'expired' : 'still valid') : key === 'iat' ? 'issued at' : (value * 1000 <= now ? 'already active' : 'not yet active');
    return { key, value: `${value} (${human})`, note: relation };
  }
  return { key, value: text };
}

export function JwtDecoder() {
  const [token, setToken] = useState('');
  const [error, setError] = useState('');
  const [decoded, setDecoded] = useState<{ header: JwtClaim[]; payload: JwtClaim[]; signature: string; headerJson: string; payloadJson: string } | null>(null);

  const decode = () => {
    setError(''); setDecoded(null);
    const parts = token.trim().split('.');
    if (parts.length !== 3 || parts.some((p) => !p)) { setError('A JWT needs three dot-separated parts: header.payload.signature.'); return; }
    try {
      const headerObj = decodeJwtPart(parts[0]);
      const payloadObj = decodeJwtPart(parts[1]);
      const now = Date.now();
      setDecoded({
        header: Object.entries(headerObj).map(([k, v]) => claimValue(k, v, now)),
        payload: Object.entries(payloadObj).map(([k, v]) => claimValue(k, v, now)),
        signature: parts[2],
        headerJson: JSON.stringify(headerObj, null, 2),
        payloadJson: JSON.stringify(payloadObj, null, 2),
      });
    } catch { setError('Could not decode this token. Check that header and payload are valid Base64URL JSON.'); }
  };

  const renderClaims = (claims: JwtClaim[]) => (
    <div className="overflow-x-auto rounded-xl border border-slate-100 dark:border-white/[.06]">
      <table className="w-full min-w-[420px] text-left text-sm">
        <tbody>
          {claims.map((claim) => (
            <tr key={claim.key} className="border-b border-slate-50 dark:border-white/[.04]">
              <td className="w-40 px-3 py-2 font-mono font-semibold text-indigo-600 dark:text-indigo-300" dir="ltr">{claim.key}</td>
              <td className="break-all px-3 py-2" dir="auto">{claim.value}{claim.note && <span className="mt-0.5 block text-xs text-slate-400">{claim.note}</span>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  return (
    <div className="space-y-5">
      {error && <Notice tone="error">{error}</Notice>}
      <Notice tone="info">Decoding only inspects the token locally. It does not verify the signature — never trust unverified claims for security decisions.</Notice>
      <Panel className="space-y-4">
        <Field label="JWT token"><Textarea rows={5} dir="ltr" value={token} onChange={(e) => setToken(e.target.value)} className="font-mono text-xs" placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9…" /></Field>
        <Button onClick={decode}>Decode token</Button>
      </Panel>
      {decoded && (
        <>
          <Panel className="space-y-3">
            <div className="flex items-center justify-between"><h3 className="font-semibold dark:text-white">Header</h3><CopyButton text={decoded.headerJson} label="Copy JSON" /></div>
            {renderClaims(decoded.header)}
          </Panel>
          <Panel className="space-y-3">
            <div className="flex items-center justify-between"><h3 className="font-semibold dark:text-white">Payload</h3><CopyButton text={decoded.payloadJson} label="Copy JSON" /></div>
            {renderClaims(decoded.payload)}
          </Panel>
          <Panel className="space-y-3">
            <h3 className="font-semibold dark:text-white">Signature (not verified)</h3>
            <p className="break-all rounded-xl bg-slate-50 p-3 font-mono text-xs dark:bg-white/[.04]" dir="ltr">{decoded.signature}</p>
          </Panel>
        </>
      )}
    </div>
  );
}

/* ---------- 67. UUID Generator ---------- */
function uuidV4(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
function uuidV7(at = Date.now()): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  bytes[6] = (bytes[6] & 0x0f) | 0x70; // version 7
  bytes[8] = (bytes[8] & 0x3f) | 0x80; // variant 10xx
  const timeHex = Math.floor(at).toString(16).padStart(12, '0').slice(-12); // 48-bit ms timestamp
  const hex = timeHex + [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('').slice(12);
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export function UuidGenerator() {
  const [version, setVersion] = useState<'v4' | 'v7'>('v4');
  const [count, setCount] = useState(5);
  const [uppercase, setUppercase] = useState(false);
  const [hyphens, setHyphens] = useState(true);
  const [list, setList] = useState<string[]>([]);
  const [error, setError] = useState('');
  const generate = () => {
    try {
      const n = Math.min(500, Math.max(1, count || 1));
      const made: string[] = [];
      for (let i = 0; i < n; i += 1) {
        let id = version === 'v4' ? (crypto.randomUUID ? crypto.randomUUID() : uuidV4()) : uuidV7();
        if (!hyphens) id = id.replace(/-/g, '');
        if (uppercase) id = id.toUpperCase();
        made.push(id);
      }
      setList(made);
      setError('');
    } catch {
      setError('Secure random generation is unavailable in this browser/context. UUIDs require Web Crypto (HTTPS or localhost).');
    }
  };
  useEffect(() => { generate(); /* initial list */ // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div className="space-y-5">
      {error && <Notice tone="error">{error}</Notice>}
      <Panel className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Version"><Select value={version} onChange={(e) => setVersion(e.target.value as 'v4' | 'v7')}><option value="v4">v4 · random</option><option value="v7">v7 · time-ordered</option></Select></Field>
          <Field label="How many (1–500)"><Input type="number" min={1} max={500} value={count} onChange={(e) => setCount(Number(e.target.value))} /></Field>
          <div className="flex items-end gap-4 pb-1">
            <Toggle checked={uppercase} onChange={setUppercase} label="Uppercase" />
            <Toggle checked={hyphens} onChange={setHyphens} label="Hyphens" />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={generate}>Generate UUIDs</Button>
          {list.length > 0 && <CopyButton text={list.join('\n')} label="Copy all" />}
          {list.length > 0 && <Button variant="secondary" onClick={() => downloadText(list.join('\n'), 'uuids.txt')}><span>Download .txt</span></Button>}
        </div>
      </Panel>
      {list.length > 0 && (
        <Panel>
          <Textarea rows={Math.min(14, Math.max(4, list.length))} readOnly dir="ltr" value={list.join('\n')} className="font-mono text-sm" />
          <p className="mt-2 text-xs text-slate-400">{list.length} UUIDs generated locally with the Web Crypto API.</p>
        </Panel>
      )}
    </div>
  );
}

/* ---------- 68. Hash Generator ---------- */
const HASH_ALGOS = [
  { id: 'SHA-1', label: 'SHA-1' },
  { id: 'SHA-256', label: 'SHA-256' },
  { id: 'SHA-384', label: 'SHA-384' },
  { id: 'SHA-512', label: 'SHA-512' },
] as const;
async function digestText(algo: string, data: ArrayBuffer) {
  const hash = await crypto.subtle.digest(algo, data);
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function HashGenerator() {
  const [text, setText] = useState('');
  const [selected, setSelected] = useState<string[]>(['SHA-256']);
  const [uppercase, setUppercase] = useState(false);
  const [results, setResults] = useState<Array<{ algo: string; hash: string }>>([]);
  const [fileName, setFileName] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const run = async (data: ArrayBuffer) => {
    if (!selected.length) { setError('Choose at least one algorithm.'); return; }
    if (!crypto?.subtle) { setError('Web Crypto is unavailable in this browser/context. Hashing requires a secure context (HTTPS or localhost).'); return; }
    setError(''); setBusy(true);
    try {
      const made: Array<{ algo: string; hash: string }> = [];
      for (const algo of selected) {
        const hash = await digestText(algo, data);
        made.push({ algo, hash: uppercase ? hash.toUpperCase() : hash });
      }
      setResults(made);
    } catch { setError('Hashing failed.'); }
    setBusy(false);
  };

  const hashText = () => { setFileName(''); void run(new TextEncoder().encode(text).buffer as ArrayBuffer); };
  const hashFile = async (file?: File) => {
    if (!file) return;
    if (file.size > 100 * 1024 * 1024) { setError('That file is larger than 100 MB.'); return; }
    setFileName(file.name);
    void run(await file.arrayBuffer());
  };

  const toggleAlgo = (id: string) => setSelected((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]);

  return (
    <div className="space-y-5">
      {error && <Notice tone="error">{error}</Notice>}
      <Panel className="space-y-4">
        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">Algorithms</p>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            {HASH_ALGOS.map((a) => (
              <label key={a.id} className="flex cursor-pointer items-center gap-2 text-sm font-medium">
                <input type="checkbox" checked={selected.includes(a.id)} onChange={() => toggleAlgo(a.id)} className="accent-indigo-600" />{a.label}
              </label>
            ))}
            <span className="flex items-center gap-2 text-sm"><Toggle checked={uppercase} onChange={setUppercase} label="Uppercase" /></span>
          </div>
          <p className="mt-2 text-xs text-slate-400">MD5 is not offered because browsers do not expose it via Web Crypto, and MD5 is broken for security use anyway.</p>
        </div>
        <Field label="Text to hash"><Textarea rows={5} value={text} onChange={(e) => setText(e.target.value)} placeholder="Type text to hash…" /></Field>
        <div className="flex flex-wrap items-center gap-3">
          <Button disabled={busy || !text} onClick={hashText}>Hash text</Button>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold hover:bg-slate-50 dark:border-white/15 dark:hover:bg-white/[.06]">
            {fileName ? `Hash: ${fileName}` : 'Hash a file'}
            <input type="file" className="hidden" onChange={(e) => void hashFile(e.target.files?.[0])} />
          </label>
        </div>
      </Panel>
      {results.length > 0 && (
        <Panel className="space-y-3">
          {results.map((r) => (
            <div key={r.algo} className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-100 p-3 dark:border-white/[.06]">
              <span className="w-20 shrink-0 font-mono text-sm font-bold text-indigo-600 dark:text-indigo-300">{r.algo}</span>
              <span className="min-w-0 flex-1 break-all font-mono text-xs" dir="ltr">{r.hash}</span>
              <CopyButton text={r.hash} label="Copy" />
            </div>
          ))}
          <div><Button size="sm" variant="secondary" onClick={() => downloadText(results.map((r) => `${r.algo}: ${r.hash}`).join('\n'), 'hashes.txt')}><span>Download hashes.txt</span></Button></div>
        </Panel>
      )}
    </div>
  );
}

/* ---------- 69. Color Contrast Checker ---------- */
function parseHexColor(hex: string): [number, number, number] | null {
  let digits = hex.trim().replace(/^#/, '');
  if (digits.length === 3) digits = digits.split('').map((c) => c + c).join('');
  if (digits.length === 8) digits = digits.slice(0, 6);
  if (!/^[0-9a-fA-F]{6}$/.test(digits)) return null;
  return [parseInt(digits.slice(0, 2), 16), parseInt(digits.slice(2, 4), 16), parseInt(digits.slice(4, 6), 16)];
}
function luminance([r, g, b]: [number, number, number]) {
  const channel = (v: number) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}
function normalizeHex(hex: string) {
  const parsed = parseHexColor(hex);
  if (!parsed) return hex;
  return '#' + parsed.map((v) => v.toString(16).padStart(2, '0')).join('');
}

export function ColorContrastChecker() {
  const [fg, setFg] = useState('#1e293b');
  const [bg, setBg] = useState('#ffffff');
  const [error, setError] = useState('');
  const ratio = useMemo(() => {
    const f = parseHexColor(fg); const b = parseHexColor(bg);
    if (!f || !b) return null;
    const l1 = luminance(f); const l2 = luminance(b);
    const light = Math.max(l1, l2); const dark = Math.min(l1, l2);
    return (light + 0.05) / (dark + 0.05);
  }, [fg, bg]);
  useEffect(() => { setError(ratio === null ? 'Enter valid hex colors like #1e293b.' : ''); }, [ratio]);
  const checks = ratio === null ? [] : [
    { label: 'AA · normal text', pass: ratio >= 4.5 },
    { label: 'AA · large text', pass: ratio >= 3 },
    { label: 'AAA · normal text', pass: ratio >= 7 },
    { label: 'AAA · large text', pass: ratio >= 4.5 },
  ];
  return (
    <div className="space-y-5">
      {error && <Notice tone="error">{error}</Notice>}
      <Panel className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-[1fr_1fr_auto]">
          <Field label="Text color"><div className="flex gap-2"><Input type="color" value={normalizeHex(fg)} onChange={(e) => setFg(e.target.value)} className="w-16 p-1.5" /><Input dir="ltr" value={fg} onChange={(e) => setFg(e.target.value)} className="font-mono" /></div></Field>
          <Field label="Background color"><div className="flex gap-2"><Input type="color" value={normalizeHex(bg)} onChange={(e) => setBg(e.target.value)} className="w-16 p-1.5" /><Input dir="ltr" value={bg} onChange={(e) => setBg(e.target.value)} className="font-mono" /></div></Field>
          <div className="flex items-end"><Button variant="secondary" onClick={() => { setFg(bg); setBg(fg); }}><span>Swap</span></Button></div>
        </div>
      </Panel>
      {ratio !== null && (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat label="Contrast ratio" value={`${ratio.toFixed(2)} : 1`} />
            {checks.map((check) => (
              <div key={check.label} className="rounded-2xl border border-slate-100 bg-white p-4 dark:border-white/[.06] dark:bg-white/[.03]">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">{check.label}</p>
                <p className={`mt-1 text-xl font-extrabold ${check.pass ? 'text-emerald-500' : 'text-rose-500'}`}>{check.pass ? 'Pass ✓' : 'Fail ✗'}</p>
              </div>
            ))}
          </div>
          <Panel>
            <div className="rounded-2xl p-6" style={{ backgroundColor: normalizeHex(bg), color: normalizeHex(fg) }}>
              <p className="text-2xl font-extrabold">Large headline text</p>
              <p className="mt-2 text-base">Normal body text — the quick brown fox jumps over the lazy dog.</p>
              <p className="text-xs">Small text (12px equivalent) for fine print checks.</p>
            </div>
          </Panel>
        </>
      )}
    </div>
  );
}

/* ---------- 70. HTTP Status Code Reference ---------- */
const HTTP_CODES: Array<{ code: number; name: string; meaning: string; group: string }> = [
  { code: 100, name: 'Continue', meaning: 'The server received the request headers; the client should proceed.', group: '1xx Informational' },
  { code: 101, name: 'Switching Protocols', meaning: 'The server agrees to switch protocols (e.g. to WebSocket).', group: '1xx Informational' },
  { code: 102, name: 'Processing', meaning: 'The server is processing the request (WebDAV).', group: '1xx Informational' },
  { code: 103, name: 'Early Hints', meaning: 'Preliminary headers hint resources the browser can preload.', group: '1xx Informational' },
  { code: 200, name: 'OK', meaning: 'The request succeeded.', group: '2xx Success' },
  { code: 201, name: 'Created', meaning: 'A new resource was created (common after POST).', group: '2xx Success' },
  { code: 202, name: 'Accepted', meaning: 'Accepted for processing, but not completed yet.', group: '2xx Success' },
  { code: 204, name: 'No Content', meaning: 'Success with no response body.', group: '2xx Success' },
  { code: 206, name: 'Partial Content', meaning: 'Only part of the resource is returned (range requests).', group: '2xx Success' },
  { code: 301, name: 'Moved Permanently', meaning: 'The resource moved; future requests should use the new URL.', group: '3xx Redirection' },
  { code: 302, name: 'Found', meaning: 'Temporary redirect to another URL.', group: '3xx Redirection' },
  { code: 304, name: 'Not Modified', meaning: 'Cached copy is still valid; no body is sent.', group: '3xx Redirection' },
  { code: 307, name: 'Temporary Redirect', meaning: 'Temporary redirect that preserves method and body.', group: '3xx Redirection' },
  { code: 308, name: 'Permanent Redirect', meaning: 'Permanent redirect that preserves method and body.', group: '3xx Redirection' },
  { code: 400, name: 'Bad Request', meaning: 'Malformed or invalid request syntax/semantics.', group: '4xx Client Error' },
  { code: 401, name: 'Unauthorized', meaning: 'Authentication is required or has failed.', group: '4xx Client Error' },
  { code: 403, name: 'Forbidden', meaning: 'Authenticated (or not) but not allowed to access.', group: '4xx Client Error' },
  { code: 404, name: 'Not Found', meaning: 'No resource matches the URL.', group: '4xx Client Error' },
  { code: 405, name: 'Method Not Allowed', meaning: 'The HTTP method is not supported for this resource.', group: '4xx Client Error' },
  { code: 408, name: 'Request Timeout', meaning: 'The server timed out waiting for the request.', group: '4xx Client Error' },
  { code: 409, name: 'Conflict', meaning: 'The request conflicts with the current state of the resource.', group: '4xx Client Error' },
  { code: 410, name: 'Gone', meaning: 'The resource existed but is permanently removed.', group: '4xx Client Error' },
  { code: 422, name: 'Unprocessable Entity', meaning: 'Well-formed, but semantically invalid data.', group: '4xx Client Error' },
  { code: 429, name: 'Too Many Requests', meaning: 'Rate limit exceeded; slow down.', group: '4xx Client Error' },
  { code: 500, name: 'Internal Server Error', meaning: 'Generic server failure.', group: '5xx Server Error' },
  { code: 501, name: 'Not Implemented', meaning: 'The server does not support the required functionality.', group: '5xx Server Error' },
  { code: 502, name: 'Bad Gateway', meaning: 'An upstream server returned an invalid response.', group: '5xx Server Error' },
  { code: 503, name: 'Service Unavailable', meaning: 'Temporarily overloaded or down for maintenance.', group: '5xx Server Error' },
  { code: 504, name: 'Gateway Timeout', meaning: 'An upstream server did not respond in time.', group: '5xx Server Error' },
];
const HTTP_GROUPS = ['All', '1xx Informational', '2xx Success', '3xx Redirection', '4xx Client Error', '5xx Server Error'];

export function HttpStatusReference() {
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState('All');
  const [selected, setSelected] = useState<(typeof HTTP_CODES)[number] | null>(null);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return HTTP_CODES.filter((item) =>
      (group === 'All' || item.group === group) &&
      (!q || String(item.code).includes(q) || item.name.toLowerCase().includes(q) || item.meaning.toLowerCase().includes(q)));
  }, [query, group]);
  const groupColor = (g: string) => g.startsWith('2') ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300' : g.startsWith('4') || g.startsWith('5') ? 'bg-rose-100 text-rose-700 dark:bg-rose-400/10 dark:text-rose-300' : g.startsWith('3') ? 'bg-amber-100 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300' : 'bg-sky-100 text-sky-700 dark:bg-sky-400/10 dark:text-sky-300';
  const copyRow = (item: (typeof HTTP_CODES)[number]) => `${item.code} ${item.name} — ${item.meaning}`;

  return (
    <div className="space-y-5">
      <Panel className="space-y-3">
        <div className="flex flex-wrap gap-2">
          {HTTP_GROUPS.map((g) => (
            <button key={g} onClick={() => setGroup(g)} className={`rounded-full px-3.5 py-1.5 text-xs font-bold ${group === g ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-white/[.06] dark:text-slate-300 dark:hover:bg-white/10'}`}>{g}</button>
          ))}
        </div>
        <Field label="Search code or name"><Input dir="ltr" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="e.g. 404 or Too Many…" /></Field>
      </Panel>
      {selected && (
        <Panel className="border-indigo-200 dark:border-indigo-400/30">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="font-mono text-2xl font-extrabold" dir="ltr">{selected.code} <span className="text-base">{selected.name}</span></p>
              <p className="mt-1 max-w-2xl text-sm text-slate-500 dark:text-slate-400">{selected.meaning}</p>
              <p className="mt-2"><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${groupColor(selected.group)}`}>{selected.group}</span></p>
            </div>
            <div className="flex gap-2"><CopyButton text={copyRow(selected)} /><Button size="sm" variant="ghost" onClick={() => setSelected(null)}>Close</Button></div>
          </div>
        </Panel>
      )}
      {filtered.length ? (
        <Panel className="overflow-x-auto p-0 sm:p-0">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead><tr className="border-b border-slate-100 text-xs uppercase text-slate-400 dark:border-white/[.06]"><th className="px-4 py-3">Code</th><th className="px-4 py-3">Name</th><th className="px-4 py-3">Meaning</th><th className="px-4 py-3">Group</th><th className="px-4 py-3" /></tr></thead>
            <tbody>
              {filtered.map((item) => (
                <tr key={item.code} onClick={() => setSelected(item)} className={`cursor-pointer border-b border-slate-50 hover:bg-indigo-50/60 dark:border-white/[.04] dark:hover:bg-indigo-400/10 ${selected?.code === item.code ? 'bg-indigo-50 dark:bg-indigo-400/10' : ''}`}>
                  <td className="px-4 py-3 font-mono font-extrabold" dir="ltr">{item.code}</td>
                  <td className="px-4 py-3 font-semibold">{item.name}</td>
                  <td className="max-w-xs truncate px-4 py-3 text-slate-500 dark:text-slate-400">{item.meaning}</td>
                  <td className="px-4 py-3"><span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${groupColor(item.group)}`}>{item.group.split(' ')[0]}</span></td>
                  <td className="px-4 py-3"><CopyButton text={copyRow(item)} label="" /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      ) : (
        <EmptyState title="No status codes match" description="Try a different search or group filter." />
      )}
    </div>
  );
}
