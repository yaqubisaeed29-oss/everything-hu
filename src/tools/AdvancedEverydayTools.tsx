import { useEffect, useMemo, useState } from 'react';
import { Button, CopyButton, EmptyState, Field, Input, Notice, Panel, Select, Stat, Toggle } from '../components/ui';
import { useLocalStorage } from '../lib/hooks';
import { downloadBlob, downloadText } from '../lib/utils';
import { useLocale } from '../lib/locale';

/* ---------- shared timezone helpers ---------- */
function getTimeZoneList(): string[] {
  try {
    const list = (Intl as unknown as { supportedValuesOf?: (key: string) => string[] }).supportedValuesOf?.('timeZone');
    if (list?.length) return list;
  } catch { /* fall through */ }
  return ['UTC', 'Asia/Tehran', 'Europe/London', 'Europe/Paris', 'America/New_York', 'America/Los_Angeles', 'Asia/Dubai', 'Asia/Tokyo', 'Australia/Sydney'];
}
const TIME_ZONES = getTimeZoneList();
const LOCAL_ZONE = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

function zoneOffsetMs(zone: string, atMs: number) {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(atMs));
  const map: Record<string, number> = {};
  for (const p of parts) map[p.type] = Number(p.value);
  const asUTC = Date.UTC(map.year, map.month - 1, map.day, map.hour % 24, map.minute, map.second);
  return asUTC - Math.floor(atMs / 1000) * 1000;
}
function wallTimeToUtcMs(zone: string, localDateTime: string) {
  const naive = new Date(localDateTime).getTime();
  if (!Number.isFinite(naive)) return null;
  let utc = naive - zoneOffsetMs(zone, naive);
  utc = naive - zoneOffsetMs(zone, utc);
  return utc;
}
function formatInZone(zone: string, ms: number, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat('en-GB', { timeZone: zone, ...options }).format(new Date(ms));
}
function offsetLabel(zone: string, ms: number) {
  const mins = Math.round(zoneOffsetMs(zone, ms) / 60000);
  const sign = mins < 0 ? '-' : '+';
  const abs = Math.abs(mins);
  return `UTC${sign}${Math.floor(abs / 60)}:${String(abs % 60).padStart(2, '0')}`;
}

/* ---------- 91. Time Zone Converter ---------- */
export function TimeZoneConverter() {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const [input, setInput] = useState(`${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}`);
  const [fromZone, setFromZone] = useState(LOCAL_ZONE);
  const [toZone, setToZone] = useState('Asia/Tehran');
  const [error, setError] = useState('');

  const result = useMemo(() => {
    const utc = wallTimeToUtcMs(fromZone, input);
    if (utc === null) return null;
    const diffHours = (zoneOffsetMs(toZone, utc) - zoneOffsetMs(fromZone, utc)) / 3600000;
    return {
      utc,
      fromText: formatInZone(fromZone, utc, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }),
      toText: formatInZone(toZone, utc, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }),
      diffHours,
    };
  }, [input, fromZone, toZone]);

  useEffect(() => { setError(!result && input ? 'Enter a valid date and time.' : ''); }, [result, input]);

  return (
    <div className="space-y-5">
      {error && <Notice tone="error">{error}</Notice>}
      <Panel className="space-y-4">
        <div className="grid gap-4 md:grid-cols-3">
          <Field label="Date & time"><Input type="datetime-local" value={input} onChange={(e) => setInput(e.target.value)} /></Field>
          <Field label="From time zone"><Select value={fromZone} onChange={(e) => setFromZone(e.target.value)}>{TIME_ZONES.map((z) => <option key={z} value={z}>{z.replace(/_/g, ' ')}</option>)}</Select></Field>
          <Field label="To time zone"><Select value={toZone} onChange={(e) => setToZone(e.target.value)}>{TIME_ZONES.map((z) => <option key={z} value={z}>{z.replace(/_/g, ' ')}</option>)}</Select></Field>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => setFromZone(toZone)}><span>Swap zones</span></Button>
          <Button variant="ghost" onClick={() => { const d = new Date(); setInput(`${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`); }}>Now</Button>
        </div>
      </Panel>
      {result && (
        <div className="grid gap-3 md:grid-cols-3">
          <Panel><p className="text-xs font-bold uppercase tracking-wider text-slate-400">In {fromZone.replace(/_/g, ' ')}</p><p className="mt-1 text-lg font-bold dark:text-white">{result.fromText}</p><p className="text-xs text-slate-400">{offsetLabel(fromZone, result.utc)}</p></Panel>
          <Panel><p className="text-xs font-bold uppercase tracking-wider text-slate-400">In {toZone.replace(/_/g, ' ')}</p><p className="mt-1 text-lg font-bold text-indigo-600 dark:text-indigo-300">{result.toText}</p><p className="text-xs text-slate-400">{offsetLabel(toZone, result.utc)}</p></Panel>
          <Panel><p className="text-xs font-bold uppercase tracking-wider text-slate-400">Difference</p><p className="mt-1 text-lg font-bold dark:text-white" dir="ltr">{result.diffHours > 0 ? '+' : ''}{result.diffHours} hours</p><p className="text-xs text-slate-400">UTC: {new Date(result.utc).toISOString().slice(11, 16)}</p></Panel>
        </div>
      )}
    </div>
  );
}

/* ---------- 92. World Clock ---------- */
const CLOCK_DEFAULTS = ['Asia/Tehran', 'Europe/London', 'America/New_York', 'Asia/Tokyo', 'Australia/Sydney', 'Asia/Dubai'];

export function WorldClock() {
  const [zones, setZones] = useLocalStorage<string[]>('tool:world-clock:zones', CLOCK_DEFAULTS);
  const [addZone, setAddZone] = useState('Europe/Paris');
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const add = () => {
    if (zones.includes(addZone)) return;
    setZones((p) => [...p, addZone]);
  };

  return (
    <div className="space-y-5">
      <Panel className="space-y-4">
        <div className="flex flex-wrap items-end gap-3">
          <Field label="Add a city time zone" className="min-w-56 flex-1"><Select value={addZone} onChange={(e) => setAddZone(e.target.value)}>{TIME_ZONES.filter((z) => !zones.includes(z)).map((z) => <option key={z} value={z}>{z.replace(/_/g, ' ')}</option>)}</Select></Field>
          <Button onClick={add}>Add clock</Button>
        </div>
        <p className="text-xs text-slate-400">{`Your local zone: ${LOCAL_ZONE.replace(/_/g, ' ')} · updates every second.`}</p>
      </Panel>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {zones.map((zone) => {
          const isLocal = zone === LOCAL_ZONE;
          let dayShift = 0;
          try {
            const localDay = Number(formatInZone(zone, now, { day: 'numeric' }));
            const utcDay = Number(formatInZone('UTC', now, { day: 'numeric' }));
            dayShift = localDay - utcDay;
            if (Math.abs(dayShift) > 15) dayShift = dayShift > 0 ? 1 : -1;
          } catch { dayShift = 0; }
          return (
            <Panel key={zone} className={isLocal ? 'border-indigo-200 dark:border-indigo-400/30' : ''}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-bold dark:text-white">{zone.replace(/_/g, ' ').split('/').pop()}{isLocal && <span className="ms-1.5 rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-bold text-indigo-700 dark:bg-indigo-400/10 dark:text-indigo-300">YOU</span>}</p>
                  <p className="text-xs text-slate-400">{zone.replace(/_/g, ' ')} · {offsetLabel(zone, now)}</p>
                </div>
                <Button size="sm" variant="ghost" disabled={isLocal} onClick={() => setZones((p) => p.filter((z) => z !== zone))}>Remove</Button>
              </div>
              <p className="mt-2 font-mono text-3xl font-extrabold tabular-nums dark:text-white" dir="ltr">{formatInZone(zone, now, { hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' })}</p>
              <p className="text-xs text-slate-400">
                {formatInZone(zone, now, { weekday: 'short', day: 'numeric', month: 'short' })}
                {dayShift === 1 ? ' · tomorrow there' : dayShift === -1 ? ' · yesterday there' : ''}
              </p>
            </Panel>
          );
        })}
      </div>
      {zones.length === 0 && <EmptyState title="No clocks" description="Add a time zone above to create a world clock." />}
    </div>
  );
}

/* ---------- 93. Calendar Generator ---------- */
type CalParts = { year: number; month: number };
function intlParts(locale: string, date: Date): CalParts {
  const parts = new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'numeric', numberingSystem: 'latn' }).formatToParts(date);
  let year = 0; let month = 0;
  for (const p of parts) { if (p.type === 'year') year = Number(p.value); if (p.type === 'month') month = Number(p.value); }
  return { year, month };
}
function buildCalendar(locale: string, target: CalParts) {
  // Find a Gregorian date that falls in the target calendar month.
  const rough = new Date(Date.UTC(target.year + (locale.startsWith('fa') ? 621 : 0), target.month - 1, 15));
  let cursor = new Date(rough);
  for (let step = 0; step < 36; step += 1) {
    const parts = intlParts(locale, cursor);
    const diff = (parts.year - target.year) * 12 + (parts.month - target.month);
    if (diff === 0) break;
    cursor = new Date(Date.UTC(cursor.getUTCFullYear(), cursor.getUTCMonth() - Math.sign(diff), 15));
  }
  // Walk back to the first day of the month.
  let first = new Date(cursor);
  for (let i = 0; i < 35; i += 1) {
    const prev = new Date(first.getTime() - 86400000);
    const p = intlParts(locale, prev);
    if (p.year === target.year && p.month === target.month) first = prev;
    else break;
  }
  const days: Date[] = [];
  for (let i = 0; i < 42; i += 1) {
    const d = new Date(first.getTime() + i * 86400000);
    const p = intlParts(locale, d);
    if (p.year !== target.year || p.month !== target.month) break;
    days.push(d);
  }
  const monthName = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(first);
  const weekdayNames = Array.from({ length: 7 }, (_, i) => {
    // 2024-01-07 was a Sunday
    const d = new Date(Date.UTC(2024, 0, 7 + i));
    return new Intl.DateTimeFormat(locale, { weekday: 'short' }).format(d);
  });
  const dayLabels = days.map((d) => new Intl.DateTimeFormat(locale, { day: 'numeric' }).format(d));
  const todayParts = intlParts(locale, new Date());
  const isCurrentMonth = todayParts.year === target.year && todayParts.month === target.month;
  return { firstWeekday: first.getUTCDay(), days: dayLabels, count: days.length, monthName, weekdayNames, isCurrentMonth, todayIndex: isCurrentMonth ? days.findIndex((d) => d.toDateString() === new Date().toDateString()) : -1 };
}

export function CalendarGenerator() {
  const { language } = useLocale();
  const locale = language === 'fa' ? 'fa-IR' : 'en-US';
  const [current, setCurrent] = useState<CalParts>(() => intlParts(locale, new Date()));
  useEffect(() => { setCurrent(intlParts(locale, new Date())); }, [language]); // reset to the current month in the active calendar
  const [yearInput, setYearInput] = useState(String(current.year));
  const [error, setError] = useState('');

  const calendar = useMemo(() => buildCalendar(locale, current), [current]);

  const shift = (months: number) => {
    setCurrent((p) => {
      const total = p.year * 12 + (p.month - 1) + months;
      return { year: Math.floor(total / 12), month: (total % 12) + 1 };
    });
  };
  const jump = () => {
    const y = Number(yearInput);
    if (!Number.isInteger(y) || y < 100 || y > 9999) { setError('Enter a four-digit year.'); return; }
    setError('');
    setCurrent((p) => ({ year: y, month: p.month }));
  };

  const downloadHtml = () => {
    const allCells = [
      ...Array.from({ length: calendar.firstWeekday }, () => '<td></td>'),
      ...calendar.days.map((d, i) => i === calendar.todayIndex ? `<td style="background:#4f46e5;color:#fff;border-radius:999px;font-weight:700">${d}</td>` : `<td>${d}</td>`),
    ];
    const cells = Array.from({ length: Math.ceil(allCells.length / 7) }, (_, i) => `<tr>${allCells.slice(i * 7, i * 7 + 7).join('')}</tr>`).join('');
    const head = calendar.weekdayNames.map((w) => `<th>${w}</th>`).join('');
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>${calendar.monthName}</title><style>body{font-family:Inter,Arial,sans-serif;text-align:center;color:#0f172a}table{margin:16px auto;border-collapse:separate;border-spacing:4px}td,th{width:44px;height:44px;font-size:16px}th{color:#64748b}</style></head><body><h1>${calendar.monthName}</h1><table><thead><tr>${head}</tr></thead><tbody>${cells}</tbody></table></body></html>`;
    downloadText(html, `calendar-${current.year}-${String(current.month).padStart(2, '0')}.html`, 'text/html');
  };

  return (
    <div className="space-y-5">
      {error && <Notice tone="error">{error}</Notice>}
      <Panel className="space-y-4">
        <div className="flex flex-wrap items-end gap-3">
          <Field label="Go to year" className="w-36"><Input type="number" dir="ltr" value={yearInput} onChange={(e) => setYearInput(e.target.value)} /></Field>
          <Button variant="secondary" onClick={jump}><span>Jump</span></Button>
          <Button variant="secondary" onClick={() => setCurrent(intlParts(locale, new Date()))}><span>This month</span></Button>
          <div className="ms-auto flex gap-2">
            <Button variant="secondary" onClick={() => shift(-1)}><span>← Prev</span></Button>
            <Button variant="secondary" onClick={() => shift(1)}><span>Next →</span></Button>
          </div>
        </div>
      </Panel>
      <Panel>
        <h3 className="mb-4 text-center text-xl font-extrabold dark:text-white">{calendar.monthName}</h3>
        <div className="grid grid-cols-7 gap-1 text-center" dir="auto">
          {calendar.weekdayNames.map((w) => <div key={w} className="py-1 text-xs font-bold uppercase text-slate-400">{w}</div>)}
          {Array.from({ length: calendar.firstWeekday }).map((_, i) => <div key={`pad${i}`} />)}
          {calendar.days.map((day, i) => (
            <div key={i} className={`grid aspect-square place-items-center rounded-full text-sm font-semibold ${i === calendar.todayIndex ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/30' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/[.06]'}`}>{day}</div>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-slate-400">{calendar.count} days · highlighted day is today (in the current month)</p>
          <div className="flex gap-2">
            <CopyButton text={`${calendar.monthName}\n${calendar.weekdayNames.join(' ')}\n${calendar.days.join(' ')}`} label="Copy month" />
            <Button size="sm" variant="secondary" onClick={downloadHtml}><span>Download .html</span></Button>
          </div>
        </div>
      </Panel>
    </div>
  );
}

/* ---------- 94. Date to Timestamp Converter ---------- */
export function TimestampConverter() {
  const [zone, setZone] = useState(LOCAL_ZONE);
  const [dateTime, setDateTime] = useState(() => {
    const d = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  });
  const [timestamp, setTimestamp] = useState(String(Math.floor(Date.now() / 1000)));
  const [error, setError] = useState('');

  const fromDate = useMemo(() => wallTimeToUtcMs(zone, dateTime), [dateTime, zone]);
  const fromTimestamp = useMemo(() => {
    const t = timestamp.trim();
    if (!/^-?\d+(\.\d+)?$/.test(t)) return null;
    const value = Number(t);
    if (!Number.isFinite(value)) return null;
    // heuristic: > 1e11 behaves like milliseconds, < 1e11 like seconds
    return Math.abs(value) >= 1e11 ? value : value * 1000;
  }, [timestamp]);

  useEffect(() => { setError((dateTime && fromDate === null) || (timestamp.trim() && fromTimestamp === null) ? 'Check the date/time and timestamp formats.' : ''); }, [dateTime, timestamp, fromDate, fromTimestamp]);

  const renderDate = (ms: number) => (
    <div className="grid gap-3 sm:grid-cols-3">
      <Stat label="In selected zone" value={formatInZone(zone, ms, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' })} />
      <Stat label="UTC" value={formatInZone('UTC', ms, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' })} />
      <Stat label="ISO 8601" value={new Date(ms).toISOString()} />
    </div>
  );

  return (
    <div className="space-y-5">
      {error && <Notice tone="error">{error}</Notice>}
      <Panel className="space-y-4">
        <Field label="Time zone for interpretation" className="max-w-sm"><Select value={zone} onChange={(e) => setZone(e.target.value)}>{TIME_ZONES.map((z) => <option key={z} value={z}>{z.replace(/_/g, ' ')}</option>)}</Select></Field>
        <Field label="Date & time"><Input type="datetime-local" step="1" value={dateTime} onChange={(e) => setDateTime(e.target.value)} /></Field>
        <Field label="Unix timestamp (seconds or milliseconds)"><Input dir="ltr" value={timestamp} onChange={(e) => setTimestamp(e.target.value)} className="font-mono" /></Field>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" disabled={fromTimestamp === null} onClick={() => { if (fromTimestamp !== null) setDateTime(new Date(fromTimestamp - zoneOffsetMs(zone, fromTimestamp)).toISOString().slice(0, 19)); }}><span>Timestamp → date fields</span></Button>
          <Button variant="ghost" onClick={() => setTimestamp(String(Math.floor(Date.now() / 1000)))}>Now</Button>
        </div>
      </Panel>
      {fromDate !== null && (
        <Panel className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-semibold dark:text-white">From date & time</h3>
            <span className="flex gap-2">
              <CopyButton text={String(Math.floor(fromDate / 1000))} label="Copy seconds" />
              <CopyButton text={String(fromDate)} label="Copy ms" />
            </span>
          </div>
          <p className="font-mono text-xl font-extrabold text-indigo-600 dark:text-indigo-300" dir="ltr">{Math.floor(fromDate / 1000)} <span className="text-sm font-semibold text-slate-400">s · {fromDate} ms</span></p>
          {renderDate(fromDate)}
        </Panel>
      )}
      {fromTimestamp !== null && (
        <Panel className="space-y-3">
          <h3 className="font-semibold dark:text-white">From timestamp</h3>
          {renderDate(fromTimestamp)}
        </Panel>
      )}
    </div>
  );
}

/* ---------- 95. Tip Calculator ---------- */
export function TipCalculator() {
  const [bill, setBill] = useState('86.40');
  const [tipPct, setTipPct] = useState(15);
  const [customTip, setCustomTip] = useState('');
  const [people, setPeople] = useState(2);
  const [currency, setCurrency] = useState('$');
  const [error, setError] = useState('');

  const billNum = Number(bill);
  const pct = customTip.trim() ? Number(customTip) : tipPct;
  const valid = Number.isFinite(billNum) && billNum >= 0 && Number.isFinite(pct) && pct >= 0 && Number.isInteger(people) && people >= 1;
  useEffect(() => { setError(valid ? '' : 'Bill and tip must be 0 or more, and people at least 1.'); }, [valid]);

  const tip = valid ? billNum * (pct / 100) : 0;
  const total = billNum + tip;
  const money = (v: number) => `${v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currency}`.trim();

  return (
    <div className="space-y-5">
      {error && <Notice tone="error">{error}</Notice>}
      <Panel className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Bill amount"><Input type="number" min="0" step="any" dir="ltr" value={bill} onChange={(e) => setBill(e.target.value)} className="font-mono" /></Field>
          <Field label="Split between"><Input type="number" min="1" step="1" dir="ltr" value={people} onChange={(e) => setPeople(Math.max(1, Math.floor(Number(e.target.value)) || 1))} className="font-mono" /></Field>
          <Field label="Currency symbol"><Input value={currency} onChange={(e) => setCurrency(e.target.value.slice(0, 4))} /></Field>
        </div>
        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">Tip percentage</p>
          <div className="flex flex-wrap items-center gap-2">
            {[5, 10, 15, 20, 25].map((p) => (
              <button key={p} onClick={() => { setTipPct(p); setCustomTip(''); }} className={`rounded-full px-4 py-2 text-sm font-bold transition ${!customTip && tipPct === p ? 'bg-indigo-600 text-white' : 'bg-slate-100 hover:bg-slate-200 dark:bg-white/[.06] dark:hover:bg-white/10'}`} dir="ltr">{p}%</button>
            ))}
            <span className="flex items-center gap-1.5">
              <Input type="number" min="0" step="any" dir="ltr" value={customTip} onChange={(e) => setCustomTip(e.target.value)} className="w-24 font-mono" placeholder="Custom" aria-label="Custom tip percent" />
              <span className="font-bold">%</span>
            </span>
          </div>
        </div>
      </Panel>
      {valid && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat label="Tip amount" value={money(tip)} />
          <Stat label="Total with tip" value={money(total)} />
          <Stat label="Tip per person" value={money(tip / people)} />
          <Stat label="Total per person" value={money(total / people)} />
        </div>
      )}
    </div>
  );
}

/* ---------- 96. Percentage Calculator ---------- */
type PctMode = 'of' | 'isWhat' | 'increase' | 'diff';
export function PercentageCalculator() {
  const [mode, setMode] = useState<PctMode>('of');
  const [x, setX] = useState('20');
  const [y, setY] = useState('150');
  const [error, setError] = useState('');

  const result = useMemo(() => {
    const xv = Number(x); const yv = Number(y);
    if (!Number.isFinite(xv) || !Number.isFinite(yv)) return null;
    switch (mode) {
      case 'of': return { value: (xv / 100) * yv, text: `${x}% of ${y}` };
      case 'isWhat': return yv === 0 ? null : { value: (xv / yv) * 100, text: `${x} is what % of ${y}`, suffix: '%' };
      case 'increase': return { value: yv + (yv * xv) / 100, text: `${x}% increase on ${y}`, extra: `Change: ${(yv * xv) / 100 >= 0 ? '+' : ''}${(yv * xv) / 100}` };
      case 'diff': return yv === 0 ? null : { value: ((xv - yv) / Math.abs(yv)) * 100, text: `Percentage change from ${y} to ${x}`, suffix: '%' };
      default: return null;
    }
  }, [mode, x, y]);

  useEffect(() => { setError(result === null ? 'Enter valid numbers (the “of/from” value cannot be zero for ratio modes).' : ''); }, [result]);

  const fmt = (v: number) => String(Math.round(v * 10000) / 10000);
  const labels: Record<PctMode, [string, string]> = {
    of: ['Percent (%)', 'Of value'],
    isWhat: ['Part value', 'Whole value'],
    increase: ['Change (%)', 'Starting value'],
    diff: ['New value', 'Original value'],
  };

  return (
    <div className="space-y-5">
      {error && <Notice tone="error">{error}</Notice>}
      <Panel className="space-y-4">
        <div className="grid gap-2 sm:grid-cols-4">
          {([['of', 'X% of Y'], ['isWhat', 'X is what % of Y?'], ['increase', 'Increase / decrease by %'], ['diff', '% change between'] ] as Array<[PctMode, string]>).map(([id, label]) => (
            <button key={id} onClick={() => setMode(id)} className={`rounded-xl px-3 py-2.5 text-sm font-bold transition ${mode === id ? 'bg-indigo-600 text-white' : 'bg-slate-100 hover:bg-slate-200 dark:bg-white/[.06] dark:hover:bg-white/10'}`}>{label}</button>
          ))}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={labels[mode][0]}><Input type="number" step="any" dir="ltr" value={x} onChange={(e) => setX(e.target.value)} className="font-mono" /></Field>
          <Field label={labels[mode][1]}><Input type="number" step="any" dir="ltr" value={y} onChange={(e) => setY(e.target.value)} className="font-mono" /></Field>
        </div>
      </Panel>
      {result && (
        <Panel className="text-center">
          <p className="text-sm text-slate-400">{result.text}</p>
          <p className="mt-1 font-mono text-4xl font-extrabold text-indigo-600 dark:text-indigo-300" dir="ltr">{fmt(result.value)}{result.suffix || ''}</p>
          {result.extra && <p className="mt-1 text-sm font-semibold" dir="ltr">{result.extra}</p>}
        </Panel>
      )}
    </div>
  );
}

/* ---------- 97. Fuel Cost Calculator ---------- */
export function FuelCostCalculator() {
  const [distance, setDistance] = useState('300');
  const [consumptionMode, setConsumptionMode] = useState<'per100' | 'perLitre'>('per100');
  const [consumption, setConsumption] = useState('7.5');
  const [price, setPrice] = useState('1.60');
  const [roundTrip, setRoundTrip] = useState(false);
  const [error, setError] = useState('');

  const dist = Number(distance);
  const cons = Number(consumption);
  const prc = Number(price);
  const valid = Number.isFinite(dist) && dist >= 0 && Number.isFinite(cons) && cons > 0 && Number.isFinite(prc) && prc >= 0;
  useEffect(() => { setError(valid ? '' : 'Distance and price must be 0 or more; consumption must be above 0.'); }, [valid]);

  const effectiveDist = roundTrip ? dist * 2 : dist;
  const litres = valid ? (consumptionMode === 'per100' ? (effectiveDist / 100) * cons : effectiveDist / cons) : 0;
  const cost = litres * prc;
  const money = (v: number) => v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  return (
    <div className="space-y-5">
      {error && <Notice tone="error">{error}</Notice>}
      <Panel className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="One-way distance (km)"><Input type="number" min="0" step="any" dir="ltr" value={distance} onChange={(e) => setDistance(e.target.value)} className="font-mono" /></Field>
          <Field label="Fuel price (per litre)"><Input type="number" min="0" step="any" dir="ltr" value={price} onChange={(e) => setPrice(e.target.value)} className="font-mono" /></Field>
        </div>
        <div className="flex flex-wrap items-end gap-4">
          <Field label="Consumption" className="w-64">
            <Select value={consumptionMode} onChange={(e) => setConsumptionMode(e.target.value as typeof consumptionMode)}>
              <option value="per100">Litres per 100 km</option>
              <option value="perLitre">Kilometres per litre</option>
            </Select>
          </Field>
          <Field label={consumptionMode === 'per100' ? 'Litres / 100 km' : 'km per litre'} className="w-40"><Input type="number" min="0" step="any" dir="ltr" value={consumption} onChange={(e) => setConsumption(e.target.value)} className="font-mono" /></Field>
          <Toggle checked={roundTrip} onChange={setRoundTrip} label="Round trip (×2 distance)" />
        </div>
      </Panel>
      {valid && (
        <div className="grid gap-3 sm:grid-cols-3">
          <Stat label="Fuel needed" value={`${Math.round(litres * 100) / 100} L`} />
          <Stat label="Estimated trip cost" value={money(cost)} />
          <Stat label="Cost per km" value={effectiveDist ? money(cost / effectiveDist) : '—'} />
        </div>
      )}
      <Notice tone="info">Estimates only — real consumption varies with driving style, load, terrain and weather.</Notice>
    </div>
  );
}

/* ---------- 98. Network Information Checker ---------- */
type NetInfo = { online: boolean; effectiveType?: string; downlink?: number; rtt?: number; saveData?: boolean; type?: string };
function readNetInfo(): NetInfo {
  const nav = navigator as Navigator & { connection?: { effectiveType?: string; downlink?: number; rtt?: number; saveData?: boolean; type?: string } };
  const c = nav.connection;
  return { online: navigator.onLine, effectiveType: c?.effectiveType, downlink: c?.downlink, rtt: c?.rtt, saveData: c?.saveData, type: c?.type };
}

export function NetworkInfoChecker() {
  const [info, setInfo] = useState<NetInfo>(() => readNetInfo());
  const [pingMs, setPingMs] = useState<number | null>(null);
  const [pinging, setPinging] = useState(false);
  const [pingError, setPingError] = useState('');
  const [localIps, setLocalIps] = useState<string[]>([]);

  useEffect(() => {
    const update = () => setInfo(readNetInfo());
    const nav = navigator as Navigator & { connection?: EventTarget & { addEventListener: (t: string, fn: () => void) => void; removeEventListener: (t: string, fn: () => void) => void } };
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    nav.connection?.addEventListener?.('change', update);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
      nav.connection?.removeEventListener?.('change', update);
    };
  }, []);

  const measurePing = async () => {
    setPinging(true); setPingError(''); setPingMs(null);
    const start = performance.now();
    try {
      await fetch(`${window.location.origin}/favicon.ico?ping=${Date.now()}`, { mode: 'no-cors', cache: 'no-store' });
      setPingMs(Math.round(performance.now() - start));
    } catch { setPingError('Ping failed — the origin could not be reached.'); }
    setPinging(false);
  };

  const detectLocalIp = () => {
    setLocalIps([]);
    const found = new Set<string>();
    try {
      const RTC = window.RTCPeerConnection;
      if (!RTC) { setPingError('WebRTC is unavailable in this browser, so local IP detection is not possible.'); return; }
      const pc = new RTC({ iceServers: [] });
      pc.createDataChannel('');
      pc.onicecandidate = (event) => {
        const candidate = event.candidate?.candidate || '';
        const match = candidate.match(/(\d{1,3}(?:\.\d{1,3}){3}|[a-f0-9:]+:[a-f0-9:]+%?\w*)/i);
        if (match) {
          let ip = match[1].split('%')[0];
          if (ip.endsWith('.local') || ip.includes('.local')) ip = 'masked by browser (mDNS)';
          found.add(ip);
          setLocalIps([...found]);
        }
        if (!event.candidate) pc.close();
      };
      pc.createOffer().then((offer) => pc.setLocalDescription(offer)).catch(() => setPingError('Local IP detection was blocked by the browser.'));
    } catch { setPingError('Local IP detection failed in this browser.'); }
  };

  const rows: Array<[string, string]> = [
    ['Connection status', info.online ? 'Online' : 'Offline'],
    ['Effective type', info.effectiveType ? info.effectiveType.toUpperCase() : '— (not exposed)'],
    ['Estimated downlink', info.downlink !== undefined ? `≈ ${info.downlink} Mbit/s (browser estimate)` : '— (not exposed)'],
    ['Round-trip (API)', info.rtt !== undefined ? `${info.rtt} ms` : '— (not exposed)'],
    ['Connection type', info.type || '— (not exposed)'],
    ['Data saver', info.saveData === undefined ? '—' : info.saveData ? 'On' : 'Off'],
    ['Measured latency to this site', pingMs !== null ? `${pingMs} ms` : '— (run the ping test)'],
  ];

  return (
    <div className="space-y-5">
      <Notice tone={info.online ? 'success' : 'error'}>{info.online ? 'You are currently online.' : 'You appear to be offline. Changes may not sync until you reconnect.'}</Notice>
      {pingError && <Notice tone="warning">{pingError}</Notice>}
      <Panel>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[420px] text-left text-sm">
            <tbody>
              {rows.map(([label, value]) => (
                <tr key={label} className="border-b border-slate-50 dark:border-white/[.04]">
                  <td className="w-52 px-3 py-2.5 font-semibold text-slate-500 dark:text-slate-400">{label}</td>
                  <td className="px-3 py-2.5 font-mono" dir="auto">{value}</td>
                </tr>
              ))}
              {localIps.length > 0 && (
                <tr className="border-b border-slate-50 dark:border-white/[.04]">
                  <td className="px-3 py-2.5 font-semibold text-slate-500 dark:text-slate-400">Local IP (WebRTC)</td>
                  <td className="px-3 py-2.5 font-mono" dir="ltr">{localIps.join(', ')}</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Panel>
      <Panel className="space-y-3">
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => void measurePing()} disabled={pinging}>{pinging ? 'Pinging…' : 'Measure latency to this site'}</Button>
          <Button variant="secondary" onClick={detectLocalIp}><span>Detect local IP</span></Button>
          <Button variant="ghost" onClick={() => setInfo(readNetInfo())}>Refresh info</Button>
        </div>
        <p className="text-xs text-slate-400">Browsers only expose limited network details (no router, DNS or public-IP lookup). Downlink/RTT values from the API are estimates. The latency test times a no-cors request to this site’s origin; your public IP is never fetched or stored.</p>
      </Panel>
    </div>
  );
}

/* ---------- 99. File Checksum Verifier ---------- */
const CHECKSUM_ALGOS = ['SHA-256', 'SHA-1', 'SHA-512', 'SHA-384'] as const;

export function FileChecksumVerifier() {
  const [fileName, setFileName] = useState('');
  const [fileSize, setFileSize] = useState(0);
  const [results, setResults] = useState<Array<{ algo: string; hash: string }>>([]);
  const [expected, setExpected] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const compute = async (file?: File) => {
    if (!file) return;
    if (file.size > 500 * 1024 * 1024) { setError('That file is larger than 500 MB and was skipped for safety.'); return; }
    setError(''); setBusy(true); setResults([]);
    setFileName(file.name); setFileSize(file.size);
    try {
      if (!crypto?.subtle) throw new Error('Web Crypto is unavailable (secure context required: HTTPS or localhost).');
      const buffer = await file.arrayBuffer();
      const made: Array<{ algo: string; hash: string }> = [];
      for (const algo of CHECKSUM_ALGOS) {
        const digest = await crypto.subtle.digest(algo, buffer);
        made.push({ algo, hash: [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('') });
      }
      setResults(made);
    } catch (e) { setError(e instanceof Error ? e.message : 'Hashing failed.'); }
    setBusy(false);
  };

  const normalizedExpected = expected.trim().toLowerCase().replace(/\s+/g, '');
  const verdictFor = (hash: string) => {
    if (!normalizedExpected) return null;
    return normalizedExpected === hash ? 'match' : 'mismatch';
  };

  const downloadReport = () => {
    const text = [`File: ${fileName}`, `Size: ${fileSize} bytes`, '', ...results.map((r) => `${r.algo}: ${r.hash}${verdictFor(r.hash) ? ` (${verdictFor(r.hash) === 'match' ? 'MATCHES expected' : 'differs from expected'})` : ''}`)].join('\n');
    downloadText(text, 'checksums.txt');
  };

  return (
    <div className="space-y-5">
      {error && <Notice tone="error">{error}</Notice>}
      <Panel className="space-y-4">
        <label className="flex cursor-pointer flex-col items-center rounded-2xl border-2 border-dashed border-slate-200 p-8 text-center hover:border-indigo-400 dark:border-white/15">
          <span className="text-sm font-semibold dark:text-white">{busy ? 'Hashing file…' : fileName || 'Choose a file to hash'}</span>
          <span className="mt-1 text-xs text-slate-400">Read locally · up to 500 MB · never uploaded</span>
          <input type="file" className="hidden" onChange={(e) => void compute(e.target.files?.[0])} />
        </label>
        <Field label="Expected hash (optional, for verification)"><Input dir="ltr" value={expected} onChange={(e) => setExpected(e.target.value)} className="font-mono text-xs" placeholder="Paste a known SHA-256…" /></Field>
      </Panel>
      {results.length > 0 && (
        <Panel className="space-y-3">
          {results.map((r) => {
            const verdict = verdictFor(r.hash);
            return (
              <div key={r.algo} className={`flex flex-wrap items-center gap-3 rounded-xl border p-3 ${verdict === 'match' ? 'border-emerald-300 bg-emerald-50 dark:border-emerald-400/30 dark:bg-emerald-400/5' : verdict === 'mismatch' ? 'border-rose-300 bg-rose-50 dark:border-rose-400/30 dark:bg-rose-400/5' : 'border-slate-100 dark:border-white/[.06]'}`}>
                <span className="w-20 shrink-0 font-mono text-sm font-bold text-indigo-600 dark:text-indigo-300">{r.algo}</span>
                <span className="min-w-0 flex-1 break-all font-mono text-xs" dir="ltr">{r.hash}</span>
                {verdict && <span className={`rounded-full px-2.5 py-1 text-[11px] font-extrabold ${verdict === 'match' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300' : 'bg-rose-100 text-rose-700 dark:bg-rose-400/10 dark:text-rose-300'}`}>{verdict === 'match' ? 'MATCH ✓' : 'MISMATCH ✗'}</span>}
                <CopyButton text={r.hash} label="Copy" />
              </div>
            );
          })}
          <Button size="sm" variant="secondary" onClick={downloadReport}><span>Download checksum report</span></Button>
        </Panel>
      )}
      <Notice tone="info">MD5 is not computed: browsers do not expose it, and it is cryptographically broken. Use SHA-256 for integrity checks.</Notice>
    </div>
  );
}

/* ---------- 100. Barcode Generator (Code 39) ---------- */
const CODE39: Record<string, string> = {
  '0': '000110100', '1': '100100001', '2': '001100001', '3': '101100000', '4': '000110001',
  '5': '100110000', '6': '001110000', '7': '000100101', '8': '100100100', '9': '001100100',
  'A': '100001001', 'B': '001001001', 'C': '101001000', 'D': '000011001', 'E': '100011000',
  'F': '001011000', 'G': '000001101', 'H': '100001100', 'I': '001001100', 'J': '000011100',
  'K': '100000011', 'L': '001000011', 'M': '101000010', 'N': '000010011', 'O': '100010010',
  'P': '001010010', 'Q': '000000111', 'R': '100000110', 'S': '001000110', 'T': '000010110',
  'U': '110000001', 'V': '011000001', 'W': '111000000', 'X': '010010001', 'Y': '110010000',
  'Z': '011010000', '-': '010000101', '.': '110000100', ' ': '011000100', '*': '010010100',
};
const CODE39_ALPHABET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ-. ';
const CODE39_VALUES: Record<string, number> = Object.fromEntries(CODE39_ALPHABET.split('').map((c, i) => [c, i]));

export function BarcodeGenerator() {
  const [text, setText] = useState('EVERYTHING-2026');
  const [narrow, setNarrow] = useState(2);
  const [height, setHeight] = useState(90);
  const [showText, setShowText] = useState(true);
  const [checksum, setChecksum] = useState(false);
  const [error, setError] = useState('');

  const encoded = useMemo(() => {
    const upper = text.toUpperCase();
    if (!upper.trim()) return null;
    if ([...upper].some((c) => !(c in CODE39))) return null;
    let payload = upper;
    if (checksum) {
      const sum = [...upper].reduce((s, c) => s + (CODE39_VALUES[c] ?? 0), 0);
      payload += CODE39_ALPHABET[sum % 43];
    }
    return { display: payload, full: `*${payload}*` };
  }, [text, checksum]);

  useEffect(() => { setError(text.trim() && !encoded ? 'Code 39 supports letters A–Z, digits 0–9, space, dash and dot only.' : ''); }, [text, encoded]);

  const draw = (ctx: CanvasRenderingContext2D) => {
    if (!encoded) return;
    const wide = narrow * 3;
    const quiet = narrow * 10;
    const textHeight = showText ? 24 : 0;
    let width = quiet * 2;
    for (const ch of encoded.full) {
      for (const el of CODE39[ch] || '') width += (el === '1' ? wide : narrow);
      width += narrow; // inter-character gap
    }
    ctx.canvas.width = width;
    ctx.canvas.height = height + textHeight + 16;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.fillStyle = '#111827';
    let x = quiet;
    const y = 8;
    for (const ch of encoded.full) {
      const pattern = CODE39[ch] || '';
      for (let i = 0; i < pattern.length; i += 1) {
        const w = pattern[i] === '1' ? wide : narrow;
        if (i % 2 === 0) ctx.fillRect(x, y, w, height);
        x += w;
      }
      x += narrow;
    }
    if (showText) {
      ctx.font = '600 16px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(encoded.display, ctx.canvas.width / 2, y + height + 20);
    }
  };

  const canvasRef = (canvas: HTMLCanvasElement | null) => {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (ctx) draw(ctx);
  };

  const downloadPng = async () => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx || !encoded) return;
    draw(ctx);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (blob) downloadBlob(blob, `barcode-${encoded.display.replace(/\s+/g, '-').toLowerCase()}.png`);
  };

  return (
    <div className="space-y-5">
      {error && <Notice tone="error">{error}</Notice>}
      <Panel className="space-y-4">
        <Field label="Barcode text (letters, digits, space, - and .)"><Input dir="ltr" value={text} onChange={(e) => setText(e.target.value.toUpperCase())} className="font-mono" maxLength={48} /></Field>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label={`Bar width · ${narrow}px`}><input type="range" min={1} max={5} value={narrow} onChange={(e) => setNarrow(Number(e.target.value))} className="mt-3 w-full accent-indigo-600" /></Field>
          <Field label={`Barcode height · ${height}px`}><input type="range" min={40} max={160} value={height} onChange={(e) => setHeight(Number(e.target.value))} className="mt-3 w-full accent-indigo-600" /></Field>
          <div className="flex flex-col gap-2 pt-1">
            <Toggle checked={showText} onChange={setShowText} label="Show text under bars" />
            <Toggle checked={checksum} onChange={setChecksum} label="Add mod-43 check character" />
          </div>
        </div>
      </Panel>
      {encoded ? (
        <Panel className="space-y-4 text-center">
          <div className="overflow-x-auto"><canvas ref={canvasRef} className="mx-auto max-w-full rounded-xl" /></div>
          <div className="flex flex-wrap justify-center gap-2">
            <Button onClick={() => void downloadPng()}>Download PNG</Button>
            <CopyButton text={encoded.display} label="Copy text" />
          </div>
          <p className="text-xs text-slate-400" dir="ltr">Code 39 · start/stop * · {encoded.full.length} characters</p>
        </Panel>
      ) : (
        <EmptyState title="No barcode yet" description="Enter supported text to draw a Code 39 barcode." />
      )}
    </div>
  );
}
