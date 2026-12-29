import { useEffect, useMemo, useRef, useState } from 'react';
import { Button, CopyButton, EmptyState, Field, Input, Notice, Panel, Select, Stat, Textarea } from '../components/ui';
import { useLocalStorage } from '../lib/hooks';
import { downloadText, todayISO, uid } from '../lib/utils';
import { useLocale } from '../lib/locale';

/* ---------- 71. Habit Tracker ---------- */
type Habit = { id: string; name: string; color: string; createdAt: string; days: Record<string, boolean> };
const HABIT_COLORS = ['#4f46e5', '#059669', '#d97706', '#dc2626', '#0891b2', '#7c3aed'];
function dateISOOffset(offset: number) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
function habitStreak(habit: Habit) {
  let streak = 0;
  let cursor = 0;
  // today's unchecked doesn't break the streak yet
  if (!habit.days[dateISOOffset(0)]) cursor = -1;
  while (habit.days[dateISOOffset(cursor)]) { streak += 1; cursor -= 1; }
  return streak;
}

export function HabitTracker() {
  const [habits, setHabits] = useLocalStorage<Habit[]>('tool:habit-tracker:habits', []);
  const [name, setName] = useState('');
  const [color, setColor] = useState(HABIT_COLORS[0]);
  const [rangeDays, setRangeDays] = useState<14 | 28>(14);

  const days = useMemo(() => Array.from({ length: rangeDays }, (_, i) => dateISOOffset(i - (rangeDays - 1))), [rangeDays]);

  const addHabit = () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setHabits((prev) => [...prev, { id: uid(), name: trimmed, color, createdAt: todayISO(), days: {} }]);
    setName('');
  };
  const toggleDay = (habitId: string, iso: string) => {
    setHabits((prev) => prev.map((h) => {
      if (h.id !== habitId) return h;
      const days = { ...h.days };
      if (days[iso]) delete days[iso]; else days[iso] = true;
      return { ...h, days };
    }));
  };
  const removeHabit = (id: string) => setHabits((prev) => prev.filter((h) => h.id !== id));

  return (
    <div className="space-y-5">
      <Panel className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-[1fr_auto_auto]">
          <Field label="New habit"><Input value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') addHabit(); }} placeholder="e.g. Read 20 minutes" /></Field>
          <Field label="Color">
            <div className="flex h-[42px] items-center gap-1.5">
              {HABIT_COLORS.map((c) => (
                <button key={c} aria-label={`Color ${c}`} onClick={() => setColor(c)} className={`h-6 w-6 rounded-full border-2 ${color === c ? 'border-slate-800 dark:border-white' : 'border-transparent'}`} style={{ backgroundColor: c }} />
              ))}
            </div>
          </Field>
          <div className="flex items-end gap-2">
            <Button onClick={addHabit}>Add habit</Button>
            <Button variant="secondary" onClick={() => setRangeDays(rangeDays === 14 ? 28 : 14)}><span>{rangeDays === 14 ? 'Show 28 days' : 'Show 14 days'}</span></Button>
          </div>
        </div>
        <p className="text-xs text-slate-400">Tap a day to mark it done. Tap again to undo. Everything is stored only in this browser.</p>
      </Panel>
      {habits.length === 0 ? (
        <EmptyState title="No habits yet" description="Add your first habit above and start checking off days." />
      ) : (
        <div className="space-y-4">
          {habits.map((habit) => {
            const doneCount = Object.values(habit.days).filter(Boolean).length;
            const totalPossible = Math.max(1, Math.min(rangeDays, days.filter((d) => d >= habit.createdAt).length));
            const inRange = days.filter((d) => habit.days[d] && d >= habit.createdAt).length;
            const pct = Math.round((inRange / totalPossible) * 100);
            return (
              <Panel key={habit.id} className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="h-3.5 w-3.5 rounded-full" style={{ backgroundColor: habit.color }} />
                    <span className="font-bold dark:text-white">{habit.name}</span>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold dark:bg-white/[.06]">{`Streak: ${habitStreak(habit)} days`}</span>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold dark:bg-white/[.06]">{`${pct}% · ${doneCount} total`}</span>
                  </div>
                  <Button size="sm" variant="ghost" onClick={() => removeHabit(habit.id)}>Remove</Button>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-white/[.06]">
                  <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, backgroundColor: habit.color }} />
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {days.map((iso) => {
                    const disabled = iso < habit.createdAt;
                    const done = !!habit.days[iso];
                    const isToday = iso === todayISO();
                    return (
                      <button key={iso} disabled={disabled} onClick={() => toggleDay(habit.id, iso)}
                        title={`${iso}${isToday ? ' (today)' : ''}`}
                        aria-label={`${iso}${done ? ' done' : ''}`}
                        className={`grid h-8 w-8 place-items-center rounded-lg text-[10px] font-bold transition ${disabled ? 'cursor-not-allowed opacity-30' : 'hover:scale-110'} ${isToday ? 'ring-2 ring-slate-400 dark:ring-white/60' : ''}`}
                        style={{ backgroundColor: done ? habit.color : undefined, color: done ? '#fff' : undefined, border: done ? undefined : '1.5px solid #e2e8f0' }}>
                        {done ? '✓' : iso.slice(8)}
                      </button>
                    );
                  })}
                </div>
                <p className="text-[11px] text-slate-400">{`Started ${habit.createdAt} · day numbers shown; hover for the full date.`}</p>
              </Panel>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ---------- 72. Expense Tracker ---------- */
type Tx = { id: string; title: string; amount: number; type: 'income' | 'expense'; category: string; date: string; note: string };
const TX_CATEGORIES = ['Food', 'Transport', 'Housing', 'Shopping', 'Bills', 'Health', 'Entertainment', 'Salary', 'Freelance', 'Other'];

export function ExpenseTracker() {
  const [txs, setTxs] = useLocalStorage<Tx[]>('tool:expense-tracker:txs', []);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [type, setType] = useState<'income' | 'expense'>('expense');
  const [category, setCategory] = useState('Food');
  const [date, setDate] = useState(todayISO());
  const [note, setNote] = useState('');
  const [filter, setFilter] = useState('all');
  const [error, setError] = useState('');

  const totals = useMemo(() => {
    const income = txs.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const expense = txs.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    return { income, expense, balance: income - expense };
  }, [txs]);

  const byCategory = useMemo(() => {
    const map = new Map<string, number>();
    for (const t of txs.filter((x) => x.type === 'expense')) map.set(t.category, (map.get(t.category) || 0) + t.amount);
    return [...map.entries()].sort((a, b) => b[1] - a[1]);
  }, [txs]);
  const maxCat = byCategory[0]?.[1] || 1;

  const add = () => {
    const value = Number(amount);
    if (!title.trim()) { setError('Give the entry a title.'); return; }
    if (!Number.isFinite(value) || value <= 0) { setError('Enter an amount greater than zero.'); return; }
    if (!date) { setError('Choose a date.'); return; }
    setError('');
    setTxs((prev) => [{ id: uid(), title: title.trim(), amount: value, type, category, date, note: note.trim() }, ...prev]);
    setTitle(''); setAmount(''); setNote('');
  };

  const visible = txs.filter((t) => filter === 'all' || t.type === filter || t.category === filter);

  const exportCsv = () => {
    // Quote-escape, and neutralize spreadsheet formula injection (leading =, +, -, @) by prefixing a text marker.
    const escape = (v: string | number) => { const s = String(v); const safe = /^\s*[=+\-@]/.test(s) ? `'${s}` : s; return `"${safe.replace(/"/g, '""')}"`; };
    const rows = [['Date', 'Title', 'Type', 'Category', 'Amount', 'Note'], ...[...txs].reverse().map((t) => [t.date, t.title, t.type, t.category, String(t.amount), t.note])];
    downloadText(rows.map((r) => r.map(escape).join(',')).join('\n'), 'expenses.csv', 'text/csv');
  };

  return (
    <div className="space-y-5">
      {error && <Notice tone="error">{error}</Notice>}
      <div className="grid grid-cols-3 gap-3">
        <Stat label="Income" value={totals.income.toLocaleString()} />
        <Stat label="Expenses" value={totals.expense.toLocaleString()} />
        <Stat label="Balance" value={totals.balance.toLocaleString()} />
      </div>
      <Panel className="space-y-4">
        <div className="flex gap-2">
          <Button size="sm" variant={type === 'expense' ? 'primary' : 'secondary'} onClick={() => setType('expense')}>Expense</Button>
          <Button size="sm" variant={type === 'income' ? 'primary' : 'secondary'} onClick={() => setType('income')}>Income</Button>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Title"><Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Groceries" /></Field>
          <Field label="Amount"><Input type="number" min="0" step="any" value={amount} onChange={(e) => setAmount(e.target.value)} /></Field>
          <Field label="Category"><Select value={category} onChange={(e) => setCategory(e.target.value)}>{TX_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</Select></Field>
          <Field label="Date"><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
          <Field label="Note (optional)" className="sm:col-span-2 lg:col-span-3"><Input value={note} onChange={(e) => setNote(e.target.value)} /></Field>
          <div className="flex items-end"><Button className="w-full" onClick={add}>Add entry</Button></div>
        </div>
      </Panel>
      <div className="grid gap-5 lg:grid-cols-[1fr_300px]">
        <Panel className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-semibold dark:text-white">Entries</h3>
            <div className="flex items-center gap-2">
              <Select value={filter} onChange={(e) => setFilter(e.target.value)} className="w-40">
                <option value="all">All entries</option>
                <option value="income">Income only</option>
                <option value="expense">Expenses only</option>
                {TX_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </Select>
              {txs.length > 0 && <Button size="sm" variant="secondary" onClick={exportCsv}><span>Export CSV</span></Button>}
            </div>
          </div>
          {visible.length === 0 ? <EmptyState title="No entries" description={txs.length ? 'Nothing matches this filter.' : 'Add your first income or expense above.'} /> : (
            <ul className="divide-y divide-slate-50 dark:divide-white/[.04]">
              {visible.map((t) => (
                <li key={t.id} className="flex items-center gap-3 py-2.5">
                  <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full text-sm font-extrabold ${t.type === 'income' ? 'bg-emerald-100 text-emerald-600 dark:bg-emerald-400/10' : 'bg-rose-100 text-rose-600 dark:bg-rose-400/10'}`}>{t.type === 'income' ? '↓' : '↑'}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold dark:text-white">{t.title}</p>
                    <p className="text-xs text-slate-400">{t.date} · {t.category}{t.note ? ` · ${t.note}` : ''}</p>
                  </div>
                  <span className={`font-mono text-sm font-bold ${t.type === 'income' ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`} dir="ltr">{t.type === 'income' ? '+' : '−'}{t.amount.toLocaleString()}</span>
                  <Button size="sm" variant="ghost" onClick={() => setTxs((prev) => prev.filter((x) => x.id !== t.id))}>Delete</Button>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel className="space-y-3">
          <h3 className="font-semibold dark:text-white">Expenses by category</h3>
          {byCategory.length === 0 ? <p className="text-sm text-slate-400">No expenses recorded yet.</p> : byCategory.map(([cat, value]) => (
            <div key={cat}>
              <div className="mb-1 flex justify-between text-xs"><span className="font-semibold">{cat}</span><span dir="ltr">{value.toLocaleString()}</span></div>
              <div className="h-2 rounded-full bg-slate-100 dark:bg-white/[.06]"><div className="h-full rounded-full bg-rose-500" style={{ width: `${Math.round((value / maxCat) * 100)}%` }} /></div>
            </div>
          ))}
        </Panel>
      </div>
    </div>
  );
}

/* ---------- 73. Invoice Generator ---------- */
type InvoiceItem = { id: string; desc: string; qty: number; rate: number };
function escapeHtml(text: string) {
  return text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));
}

export function InvoiceGenerator() {
  const { isFa } = useLocale();
  const [seller, setSeller] = useLocalStorage('tool:invoice:seller', '');
  const [sellerAddr, setSellerAddr] = useLocalStorage('tool:invoice:sellerAddr', '');
  const [client, setClient] = useLocalStorage('tool:invoice:client', '');
  const [clientAddr, setClientAddr] = useLocalStorage('tool:invoice:clientAddr', '');
  const [number, setNumber] = useLocalStorage('tool:invoice:number', 'INV-001');
  const [issueDate, setIssueDate] = useLocalStorage('tool:invoice:issue', todayISO());
  const [dueDate, setDueDate] = useLocalStorage('tool:invoice:due', todayISO());
  const [taxPct, setTaxPct] = useState(0);
  const [items, setItems] = useLocalStorage<InvoiceItem[]>('tool:invoice:items', [{ id: uid(), desc: '', qty: 1, rate: 0 }]);
  const [error, setError] = useState('');

  const subtotal = items.reduce((s, i) => s + (Number(i.qty) || 0) * (Number(i.rate) || 0), 0);
  const tax = subtotal * (taxPct / 100);
  const total = subtotal + tax;
  const money = (v: number) => v.toFixed(2);

  const downloadHtml = () => {
    const missingSeller = !seller.trim();
    const missingClient = !client.trim();
    if (missingSeller || missingClient) { setError('Fill in your business name and the client name before exporting.'); return; }
    if (!items.some((i) => i.desc.trim())) { setError('Add at least one line item with a description.'); return; }
    setError('');
    const L = isFa
      ? { invoice: 'فاکتور', issued: 'تاریخ صدور', due: 'سررسید', from: 'از طرف', billedTo: 'صورتحساب برای', desc: 'شرح', qty: 'تعداد', rate: 'نرخ', amount: 'مبلغ', subtotal: 'جمع جز', tax: 'مالیات', total: 'مبلغ کل', thanks: 'از همکاری شما سپاسگزاریم.' }
      : { invoice: 'Invoice', issued: 'Issued', due: 'Due', from: 'From', billedTo: 'Billed to', desc: 'Description', qty: 'Qty', rate: 'Rate', amount: 'Amount', subtotal: 'Subtotal', tax: 'Tax', total: 'Total', thanks: 'Thank you for your business.' };
    const align = isFa ? 'left' : 'right';
    const rows = items.filter((i) => i.desc.trim()).map((i) => `<tr><td>${escapeHtml(i.desc)}</td><td style="text-align:${align}">${i.qty}</td><td style="text-align:${align}">${money(Number(i.rate) || 0)}</td><td style="text-align:${align}">${money((Number(i.qty) || 0) * (Number(i.rate) || 0))}</td></tr>`).join('');
    const html = `<!doctype html><html lang="${isFa ? 'fa' : 'en'}" dir="${isFa ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"><title>${L.invoice} ${escapeHtml(number)}</title><style>body{font-family:Inter,Arial,sans-serif;color:#0f172a;max-width:800px;margin:40px auto;padding:0 20px}table{width:100%;border-collapse:collapse;margin-top:24px}th,td{padding:10px;border-bottom:1px solid #e2e8f0;text-align:${isFa ? 'right' : 'left'}}h1{margin:0}.totals{text-align:${isFa ? 'left' : 'right'};margin-top:16px;line-height:1.8}</style></head><body><h1>${L.invoice} ${escapeHtml(number)}</h1><p>${L.issued}: ${escapeHtml(issueDate)} · ${L.due}: ${escapeHtml(dueDate)}</p><p><strong>${L.from}:</strong> ${escapeHtml(seller)}<br>${escapeHtml(sellerAddr).replace(/\n/g, '<br>')}</p><p><strong>${L.billedTo}:</strong> ${escapeHtml(client)}<br>${escapeHtml(clientAddr).replace(/\n/g, '<br>')}</p><table><thead><tr><th>${L.desc}</th><th style="text-align:${align}">${L.qty}</th><th style="text-align:${align}">${L.rate}</th><th style="text-align:${align}">${L.amount}</th></tr></thead><tbody>${rows}</tbody></table><div class="totals"><div>${L.subtotal}: ${money(subtotal)}</div>${taxPct ? `<div>${L.tax} (${taxPct}%): ${money(tax)}</div>` : ''}<div><strong>${L.total}: ${money(total)}</strong></div></div><p style="margin-top:32px;color:#64748b">${L.thanks}</p></body></html>`;
    downloadText(html, `invoice-${number || 'invoice'}.html`, 'text/html');
  };

  const updateItem = (id: string, patch: Partial<InvoiceItem>) => setItems((prev) => prev.map((i) => i.id === id ? { ...i, ...patch } : i));

  return (
    <div className="space-y-5">
      {error && <Notice tone="error">{error}</Notice>}
      <Panel className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Your name / business"><Input value={seller} onChange={(e) => setSeller(e.target.value)} /></Field>
          <Field label="Client name"><Input value={client} onChange={(e) => setClient(e.target.value)} /></Field>
          <Field label="Your address"><Textarea rows={2} value={sellerAddr} onChange={(e) => setSellerAddr(e.target.value)} /></Field>
          <Field label="Client address"><Textarea rows={2} value={clientAddr} onChange={(e) => setClientAddr(e.target.value)} /></Field>
          <Field label="Invoice number"><Input value={number} onChange={(e) => setNumber(e.target.value)} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Issued"><Input type="date" value={issueDate} onChange={(e) => setIssueDate(e.target.value)} /></Field>
            <Field label="Due"><Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} /></Field>
          </div>
        </div>
      </Panel>
      <Panel className="space-y-4">
        <h3 className="font-semibold dark:text-white">Items</h3>
        {items.map((item) => (
          <div key={item.id} className="grid gap-3 sm:grid-cols-[1fr_90px_130px_auto]">
            <Input value={item.desc} placeholder="Description" onChange={(e) => updateItem(item.id, { desc: e.target.value })} />
            <Input type="number" min="0" step="any" value={item.qty} aria-label="Quantity" onChange={(e) => updateItem(item.id, { qty: Math.max(0, Number(e.target.value)) })} />
            <Input type="number" min="0" step="any" value={item.rate} aria-label="Rate" onChange={(e) => updateItem(item.id, { rate: Math.max(0, Number(e.target.value)) })} />
            <Button size="sm" variant="ghost" disabled={items.length === 1} onClick={() => setItems((prev) => prev.filter((x) => x.id !== item.id))}>Remove</Button>
          </div>
        ))}
        <div className="flex flex-wrap items-end justify-between gap-3">
          <Button variant="secondary" onClick={() => setItems((prev) => [...prev, { id: uid(), desc: '', qty: 1, rate: 0 }])}><span>Add item</span></Button>
          <Field label="Tax (%)" className="w-28"><Input type="number" min="0" max="100" step="any" value={taxPct} onChange={(e) => setTaxPct(Math.max(0, Number(e.target.value)))} /></Field>
        </div>
        <div className="space-y-1 text-end text-sm" dir="ltr">
          <p>Subtotal: <strong>{money(subtotal)}</strong></p>
          <p>Tax: <strong>{money(tax)}</strong></p>
          <p className="text-base">Total: <strong>{money(total)}</strong></p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={downloadHtml}>Download invoice (.html)</Button>
          <CopyButton text={`${isFa ? 'فاکتور' : 'Invoice'} ${number}\n${isFa ? 'از طرف' : 'From'}: ${seller}\n${isFa ? 'صورتحساب برای' : 'To'}: ${client}\n${items.filter((i) => i.desc.trim()).map((i) => `${i.desc} × ${i.qty} = ${money((Number(i.qty) || 0) * (Number(i.rate) || 0))}`).join('\n')}\n${isFa ? 'مجموع' : 'Total'}: ${money(total)}`} label="Copy summary" />
        </div>
        <p className="text-xs text-slate-400">The download is a self-contained HTML invoice you can open in any browser and print to PDF (Ctrl/Cmd+P).</p>
      </Panel>
    </div>
  );
}

/* ---------- 74. Resume Builder ---------- */
type ResumeJob = { id: string; role: string; company: string; period: string; desc: string };
type ResumeEdu = { id: string; school: string; degree: string; period: string };
function resumePlainText(data: { name: string; title: string; email: string; phone: string; location: string; website: string; summary: string; jobs: ResumeJob[]; edus: ResumeEdu[]; skills: string }, labels: { summary: string; experience: string; education: string; skills: string } = { summary: 'SUMMARY', experience: 'EXPERIENCE', education: 'EDUCATION', skills: 'SKILLS' }) {
  const lines: string[] = [];
  if (data.name) lines.push(data.name);
  if (data.title) lines.push(data.title);
  const contact = [data.email, data.phone, data.location, data.website].filter(Boolean).join(' · ');
  if (contact) lines.push(contact);
  if (data.summary) lines.push('', labels.summary, data.summary);
  const jobs = data.jobs.filter((j) => j.role || j.company);
  if (jobs.length) { lines.push('', labels.experience); for (const j of jobs) { lines.push(`${j.role}${j.company ? ` — ${j.company}` : ''} (${j.period})`); if (j.desc) lines.push(j.desc); } }
  const edus = data.edus.filter((e) => e.school || e.degree);
  if (edus.length) { lines.push('', labels.education); for (const e of edus) lines.push(`${e.degree}${e.school ? ` — ${e.school}` : ''} (${e.period})`); }
  if (data.skills.trim()) lines.push('', labels.skills, data.skills.split(',').map((s) => s.trim()).filter(Boolean).join(' · '));
  return lines.join('\n');
}

export function ResumeBuilder() {
  const { isFa } = useLocale();
  const [name, setName] = useLocalStorage('tool:resume:name', '');
  const [title, setTitle] = useLocalStorage('tool:resume:title', '');
  const [email, setEmail] = useLocalStorage('tool:resume:email', '');
  const [phone, setPhone] = useLocalStorage('tool:resume:phone', '');
  const [location, setLocation] = useLocalStorage('tool:resume:location', '');
  const [website, setWebsite] = useLocalStorage('tool:resume:website', '');
  const [summary, setSummary] = useLocalStorage('tool:resume:summary', '');
  const [skills, setSkills] = useLocalStorage('tool:resume:skills', '');
  const [jobs, setJobs] = useLocalStorage<ResumeJob[]>('tool:resume:jobs', [{ id: uid(), role: '', company: '', period: '', desc: '' }]);
  const [edus, setEdus] = useLocalStorage<ResumeEdu[]>('tool:resume:edus', [{ id: uid(), school: '', degree: '', period: '' }]);
  const [error, setError] = useState('');

  const data = { name, title, email, phone, location, website, summary, jobs, edus, skills };
  const skillList = skills.split(',').map((s) => s.trim()).filter(Boolean);

  const downloadHtml = () => {
    if (!name.trim()) { setError('Add your name at the top before exporting.'); return; }
    setError('');
    const jobsHtml = jobs.filter((j) => j.role || j.company).map((j) => `<h3>${escapeHtml(j.role)} ${j.company ? `— ${escapeHtml(j.company)}` : ''}</h3><p class="muted">${escapeHtml(j.period)}</p><p>${escapeHtml(j.desc).replace(/\n/g, '<br>')}</p>`).join('');
    const edusHtml = edus.filter((e) => e.school || e.degree).map((e) => `<p><strong>${escapeHtml(e.degree)}</strong> — ${escapeHtml(e.school)} <span class="muted">(${escapeHtml(e.period)})</span></p>`).join('');
    const L = isFa ? { summary: 'خلاصه', experience: 'تجربهٔ کاری', education: 'تحصیلات', skills: 'مهارت‌ها' } : { summary: 'Summary', experience: 'Experience', education: 'Education', skills: 'Skills' };
    const html = `<!doctype html><html lang="${isFa ? 'fa' : 'en'}" dir="${isFa ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"><title>Resume — ${escapeHtml(name)}</title><style>body{font-family:Inter,Arial,sans-serif;max-width:760px;margin:40px auto;padding:0 24px;color:#0f172a;line-height:1.6}h1{margin:0;font-size:32px}h2{border-bottom:2px solid #4f46e5;padding-bottom:4px;margin-top:28px;font-size:18px;text-transform:uppercase;letter-spacing:.05em}h3{margin-bottom:2px}.muted{color:#64748b;margin-top:0}.skills span{display:inline-block;background:#eef2ff;color:#3730a3;border-radius:999px;padding:2px 10px;margin:2px;font-size:13px}</style></head><body><h1>${escapeHtml(name)}</h1><p class="muted">${escapeHtml(title)} · ${escapeHtml([email, phone, location, website].filter(Boolean).join(' · '))}</p>${summary ? `<h2>${L.summary}</h2><p>${escapeHtml(summary)}</p>` : ''}${jobsHtml ? `<h2>${L.experience}</h2>${jobsHtml}` : ''}${edusHtml ? `<h2>${L.education}</h2>${edusHtml}` : ''}${skillList.length ? `<h2>${L.skills}</h2><p class="skills">${skillList.map((s) => `<span>${escapeHtml(s)}</span>`).join('')}</p>` : ''}</body></html>`;
    downloadText(html, `resume-${name.trim().replace(/\s+/g, '-').toLowerCase()}.html`, 'text/html');
  };

  return (
    <div className="space-y-5">
      {error && <Notice tone="error">{error}</Notice>}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-5">
          <Panel className="space-y-4">
            <h3 className="font-semibold dark:text-white">Personal details</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Full name"><Input value={name} onChange={(e) => setName(e.target.value)} /></Field>
              <Field label="Job title"><Input value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
              <Field label="Email"><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
              <Field label="Phone"><Input value={phone} onChange={(e) => setPhone(e.target.value)} /></Field>
              <Field label="Location"><Input value={location} onChange={(e) => setLocation(e.target.value)} /></Field>
              <Field label="Website / LinkedIn"><Input value={website} onChange={(e) => setWebsite(e.target.value)} /></Field>
            </div>
            <Field label="Professional summary"><Textarea rows={3} value={summary} onChange={(e) => setSummary(e.target.value)} /></Field>
            <Field label="Skills (comma separated)"><Input value={skills} onChange={(e) => setSkills(e.target.value)} placeholder="React, TypeScript, Figma…" /></Field>
          </Panel>
          <Panel className="space-y-4">
            <div className="flex items-center justify-between"><h3 className="font-semibold dark:text-white">Experience</h3><Button size="sm" variant="secondary" onClick={() => setJobs((p) => [...p, { id: uid(), role: '', company: '', period: '', desc: '' }])}><span>Add role</span></Button></div>
            {jobs.map((job) => (
              <div key={job.id} className="space-y-2 rounded-xl border border-slate-100 p-3 dark:border-white/[.06]">
                <div className="grid gap-2 sm:grid-cols-3">
                  <Input value={job.role} placeholder="Role" onChange={(e) => setJobs((p) => p.map((j) => j.id === job.id ? { ...j, role: e.target.value } : j))} />
                  <Input value={job.company} placeholder="Company" onChange={(e) => setJobs((p) => p.map((j) => j.id === job.id ? { ...j, company: e.target.value } : j))} />
                  <Input value={job.period} placeholder="2022 — Present" onChange={(e) => setJobs((p) => p.map((j) => j.id === job.id ? { ...j, period: e.target.value } : j))} />
                </div>
                <Textarea rows={2} value={job.desc} placeholder="Key achievements…" onChange={(e) => setJobs((p) => p.map((j) => j.id === job.id ? { ...j, desc: e.target.value } : j))} />
                <Button size="sm" variant="ghost" disabled={jobs.length === 1} onClick={() => setJobs((p) => p.filter((j) => j.id !== job.id))}>Remove role</Button>
              </div>
            ))}
          </Panel>
          <Panel className="space-y-4">
            <div className="flex items-center justify-between"><h3 className="font-semibold dark:text-white">Education</h3><Button size="sm" variant="secondary" onClick={() => setEdus((p) => [...p, { id: uid(), school: '', degree: '', period: '' }])}><span>Add education</span></Button></div>
            {edus.map((edu) => (
              <div key={edu.id} className="space-y-2 rounded-xl border border-slate-100 p-3 dark:border-white/[.06]">
                <div className="grid gap-2 sm:grid-cols-3">
                  <Input value={edu.degree} placeholder="Degree" onChange={(e) => setEdus((p) => p.map((x) => x.id === edu.id ? { ...x, degree: e.target.value } : x))} />
                  <Input value={edu.school} placeholder="School" onChange={(e) => setEdus((p) => p.map((x) => x.id === edu.id ? { ...x, school: e.target.value } : x))} />
                  <Input value={edu.period} placeholder="2018 — 2022" onChange={(e) => setEdus((p) => p.map((x) => x.id === edu.id ? { ...x, period: e.target.value } : x))} />
                </div>
                <Button size="sm" variant="ghost" disabled={edus.length === 1} onClick={() => setEdus((p) => p.filter((x) => x.id !== edu.id))}>Remove</Button>
              </div>
            ))}
          </Panel>
        </div>
        <Panel>
          <div className="mb-3 flex flex-wrap gap-2">
            <Button onClick={downloadHtml}>Download résumé (.html)</Button>
            <CopyButton text={resumePlainText(data, isFa ? { summary: 'خلاصه', experience: 'تجربه کاری', education: 'تحصیلات', skills: 'مهارت‌ها' } : { summary: 'SUMMARY', experience: 'EXPERIENCE', education: 'EDUCATION', skills: 'SKILLS' })} label="Copy plain text" />
          </div>
          <div className="rounded-2xl bg-white p-6 text-slate-800 shadow-sm ring-1 ring-slate-100 dark:bg-slate-900 dark:text-slate-100 dark:ring-white/10" dir="auto">
            <h2 className="text-2xl font-extrabold">{name || 'Your name'}</h2>
            <p className="text-sm text-indigo-600 dark:text-indigo-300">{title}{title && (email || phone || location) ? ' · ' : ''}{[email, phone, location, website].filter(Boolean).join(' · ')}</p>
            {summary && (<><h3 className="mt-5 border-b-2 border-indigo-500 pb-1 text-xs font-extrabold uppercase tracking-wider">Summary</h3><p className="mt-2 text-sm">{summary}</p></>)}
            {jobs.some((j) => j.role || j.company) && (<><h3 className="mt-5 border-b-2 border-indigo-500 pb-1 text-xs font-extrabold uppercase tracking-wider">Experience</h3>{jobs.filter((j) => j.role || j.company).map((j) => (<div key={j.id} className="mt-2"><p className="text-sm font-bold">{j.role}{j.company ? ` — ${j.company}` : ''} <span className="font-normal text-slate-400">({j.period})</span></p>{j.desc && <p className="whitespace-pre-wrap text-sm">{j.desc}</p>}</div>))}</>)}
            {edus.some((e) => e.school || e.degree) && (<><h3 className="mt-5 border-b-2 border-indigo-500 pb-1 text-xs font-extrabold uppercase tracking-wider">Education</h3>{edus.filter((e) => e.school || e.degree).map((e) => (<p key={e.id} className="mt-1 text-sm"><strong>{e.degree}</strong> — {e.school} <span className="text-slate-400">({e.period})</span></p>))}</>)}
            {skillList.length > 0 && (<><h3 className="mt-5 border-b-2 border-indigo-500 pb-1 text-xs font-extrabold uppercase tracking-wider">Skills</h3><p className="mt-2 flex flex-wrap gap-1.5">{skillList.map((s) => <span key={s} className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-400/10 dark:text-indigo-300">{s}</span>)}</p></>)}
          </div>
          <p className="mt-3 text-xs text-slate-400">Downloaded HTML opens in any browser — print it to PDF for sharing. Data stays in this browser only.</p>
        </Panel>
      </div>
    </div>
  );
}

/* ---------- 75. Daily Journal ---------- */
type JournalEntry = { date: string; text: string; mood: string };
const MOODS = [
  { id: 'great', label: 'Great', color: '#059669' },
  { id: 'good', label: 'Good', color: '#4f46e5' },
  { id: 'okay', label: 'Okay', color: '#d97706' },
  { id: 'low', label: 'Low', color: '#dc2626' },
];

export function DailyJournal() {
  const { isFa } = useLocale();
  const [entries, setEntries] = useLocalStorage<Record<string, JournalEntry>>('tool:journal:entries', {});
  const [selectedDate, setSelectedDate] = useState(todayISO());
  const [text, setText] = useState('');
  const [mood, setMood] = useState('good');
  const [loadedFor, setLoadedFor] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (loadedFor === selectedDate) return;
    const entry = entries[selectedDate];
    setText(entry?.text || '');
    setMood(entry?.mood || 'good');
    setLoadedFor(selectedDate);
    setConfirmDelete(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDate]);

  const save = () => {
    setEntries((prev) => {
      const next = { ...prev };
      if (!text.trim()) delete next[selectedDate];
      else next[selectedDate] = { date: selectedDate, text: text.trim(), mood };
      return next;
    });
  };

  const sorted = Object.values(entries).sort((a, b) => b.date.localeCompare(a.date));
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const moodOf = (id: string) => MOODS.find((m) => m.id === id) || MOODS[1];

  const exportAll = (format: 'md' | 'txt') => {
    const moodLabel = (id: string) => {
      if (!isFa) return moodOf(id).label;
      return ({ great: 'عالی', good: 'خوب', okay: 'معمولی', low: 'پایین' } as Record<string, string>)[id] || moodOf(id).label;
    };
    const body = sorted.map((e) => format === 'md' ? `# ${e.date} — ${moodLabel(e.mood)}\n\n${e.text}` : `${e.date} (${moodLabel(e.mood)})\n${e.text}`).join(format === 'md' ? '\n\n---\n\n' : '\n\n');
    downloadText(body, `journal.${format}`, format === 'md' ? 'text/markdown' : 'text/plain');
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <Panel className="space-y-4">
          <div className="flex flex-wrap items-end gap-3">
            <Field label="Journal date" className="w-44"><Input type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value || todayISO())} /></Field>
            <Field label="Mood">
              <div className="flex h-[42px] items-center gap-2">
                {MOODS.map((m) => (
                  <button key={m.id} onClick={() => setMood(m.id)} className={`rounded-full px-3 py-1.5 text-xs font-bold ${mood === m.id ? 'text-white' : 'bg-slate-100 text-slate-600 dark:bg-white/[.06] dark:text-slate-300'}`} style={mood === m.id ? { backgroundColor: m.color } : undefined}>{m.label}</button>
                ))}
              </div>
            </Field>
          </div>
          <Field label={selectedDate === todayISO() ? "Today's entry" : `Entry for ${selectedDate}`}>
            <Textarea rows={10} value={text} onChange={(e) => setText(e.target.value)} placeholder="Write freely — this stays in your browser…" />
          </Field>
          <div className="flex flex-wrap items-center gap-3">
            <Button onClick={save}>Save entry</Button>
            <span className="text-xs text-slate-400">{words} words</span>
            {entries[selectedDate] && (
              confirmDelete
                ? <span className="flex items-center gap-2 text-sm"><span className="font-semibold text-rose-500">Delete this entry?</span><Button size="sm" onClick={() => { setEntries((p) => { const n = { ...p }; delete n[selectedDate]; return n; }); setText(''); setConfirmDelete(false); }}>Yes, delete</Button><Button size="sm" variant="ghost" onClick={() => setConfirmDelete(false)}>Cancel</Button></span>
                : <Button size="sm" variant="ghost" onClick={() => setConfirmDelete(true)}>Delete entry</Button>
            )}
          </div>
        </Panel>
        <Panel className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold dark:text-white">{`Past entries (${sorted.length})`}</h3>
            {sorted.length > 0 && (
              <div className="flex gap-1.5">
                <Button size="sm" variant="secondary" onClick={() => exportAll('md')}><span>MD</span></Button>
                <Button size="sm" variant="secondary" onClick={() => exportAll('txt')}><span>TXT</span></Button>
              </div>
            )}
          </div>
          {sorted.length === 0 ? <EmptyState title="No entries yet" description="Write your first entry on the left." /> : (
            <ul className="max-h-[480px] space-y-2 overflow-y-auto pe-1">
              {sorted.map((entry) => (
                <li key={entry.date}>
                  <button onClick={() => setSelectedDate(entry.date)} className={`w-full rounded-xl border p-3 text-start transition ${entry.date === selectedDate ? 'border-indigo-300 bg-indigo-50 dark:border-indigo-400/40 dark:bg-indigo-400/10' : 'border-slate-100 hover:bg-slate-50 dark:border-white/[.06] dark:hover:bg-white/[.04]'}`}>
                    <span className="flex items-center justify-between">
                      <span className="text-sm font-bold dark:text-white">{entry.date}</span>
                      <span className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: moodOf(entry.mood).color }}><span className="h-2 w-2 rounded-full" style={{ backgroundColor: moodOf(entry.mood).color }} />{moodOf(entry.mood).label}</span>
                    </span>
                    <span className="mt-1 line-clamp-2 block text-xs text-slate-500 dark:text-slate-400">{entry.text}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}

/* ---------- 76. Decision Maker ---------- */
export function DecisionMaker() {
  const [options, setOptions] = useState<string[]>(['Option A', 'Option B']);
  const [draft, setDraft] = useState('');
  const [picked, setPicked] = useState<string | null>(null);
  const [highlight, setHighlight] = useState(-1);
  const [history, setHistory] = useLocalStorage<Array<{ id: string; choice: string; at: string; total: number }>>('tool:decision:history', []);
  const timerRef = useRef<number | null>(null);

  const pick = () => {
    if (timerRef.current) return; // already spinning
    const valid = options.map((o) => o.trim()).filter(Boolean);
    if (valid.length < 2) return;
    setPicked(null);
    let ticks = 0;
    const totalTicks = 18 + Math.floor(Math.random() * 12);
    timerRef.current = window.setInterval(() => {
      ticks += 1;
      setHighlight(Math.floor(Math.random() * valid.length));
      if (ticks >= totalTicks) {
        if (timerRef.current) window.clearInterval(timerRef.current);
        timerRef.current = null;
        const winner = valid[Math.floor(Math.random() * valid.length)];
        setPicked(winner);
        setHighlight(-1);
        const stamp = new Date();
        setHistory((prev) => [{ id: uid(), choice: winner, at: stamp.toISOString(), total: valid.length }, ...prev].slice(0, 30));
      }
    }, 90);
  };

  useEffect(() => () => { if (timerRef.current) window.clearInterval(timerRef.current); }, []);

  const addOption = () => {
    const t = draft.trim();
    if (!t) return;
    setOptions((p) => [...p, t]); setDraft(''); setPicked(null);
  };

  return (
    <div className="space-y-5">
      <Panel className="space-y-4">
        <div className="flex gap-2">
          <Input value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') addOption(); }} placeholder="Type an option and press Enter…" />
          <Button variant="secondary" onClick={addOption}>Add</Button>
        </div>
        <div className="flex flex-wrap gap-2">
          {options.map((option, i) => (
            <span key={i} className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-semibold transition-all ${highlight === i ? 'scale-110 border-amber-400 bg-amber-100 dark:bg-amber-400/20' : picked === option ? 'border-emerald-400 bg-emerald-100 dark:bg-emerald-400/15' : 'border-slate-200 bg-slate-50 dark:border-white/10 dark:bg-white/[.04]'}`}>
              <span>{option}</span>
              <button aria-label={`Remove ${option}`} className="text-slate-400 hover:text-rose-500" onClick={() => { setOptions((p) => p.filter((_, x) => x !== i)); if (picked === option) setPicked(null); }}>×</button>
            </span>
          ))}
          {options.length === 0 && <p className="text-sm text-slate-400">No options yet — add at least two.</p>}
        </div>
        <Button disabled={options.filter((o) => o.trim()).length < 2} onClick={pick}>Decide for me</Button>
        {picked && (
          <Notice tone="success">The choice is: <strong>{picked}</strong></Notice>
        )}
        <p className="text-xs text-slate-400">Uses a fair random draw. Your decision history is saved in this browser.</p>
      </Panel>
      {history.length > 0 && (
        <Panel>
          <div className="mb-3 flex items-center justify-between"><h3 className="font-semibold dark:text-white">Recent decisions</h3><Button size="sm" variant="ghost" onClick={() => setHistory([])}>Clear history</Button></div>
          <ul className="divide-y divide-slate-50 dark:divide-white/[.04]">
            {history.slice(0, 10).map((h) => (
              <li key={h.id} className="flex items-center justify-between py-2 text-sm">
                <span className="font-semibold dark:text-white">{h.choice}</span>
                <span className="text-xs text-slate-400">{new Date(h.at).toLocaleString()} · from {h.total} options</span>
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </div>
  );
}

/* ---------- 77. Kanban Board ---------- */
type KanbanCard = { id: string; title: string; desc: string; column: 'todo' | 'doing' | 'done'; priority: 'low' | 'normal' | 'high' };
const KANBAN_COLUMNS: Array<{ id: KanbanCard['column']; label: string; accent: string }> = [
  { id: 'todo', label: 'To do', accent: '#64748b' },
  { id: 'doing', label: 'In progress', accent: '#d97706' },
  { id: 'done', label: 'Done', accent: '#059669' },
];
const PRIORITY_STYLE: Record<KanbanCard['priority'], string> = {
  low: 'bg-slate-100 text-slate-500 dark:bg-white/[.06] dark:text-slate-400',
  normal: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-400/10 dark:text-indigo-300',
  high: 'bg-rose-100 text-rose-700 dark:bg-rose-400/10 dark:text-rose-300',
};

export function KanbanBoard() {
  const [cards, setCards] = useLocalStorage<KanbanCard[]>('tool:kanban:cards', []);
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [column, setColumn] = useState<KanbanCard['column']>('todo');
  const [priority, setPriority] = useState<KanbanCard['priority']>('normal');
  const [error, setError] = useState('');

  const add = () => {
    if (!title.trim()) { setError('Give the card a title.'); return; }
    setError('');
    setCards((p) => [...p, { id: uid(), title: title.trim(), desc: desc.trim(), column, priority }]);
    setTitle(''); setDesc('');
  };
  const move = (id: string, dir: 1 | -1) => setCards((p) => p.map((c) => {
    if (c.id !== id) return c;
    const idx = KANBAN_COLUMNS.findIndex((x) => x.id === c.column);
    const next = Math.min(2, Math.max(0, idx + dir));
    return { ...c, column: KANBAN_COLUMNS[next].id };
  }));

  return (
    <div className="space-y-5">
      {error && <Notice tone="error">{error}</Notice>}
      <Panel className="space-y-4">
        <div className="grid gap-4 md:grid-cols-[1fr_240px_auto_auto]">
          <Field label="Card title"><Input value={title} onChange={(e) => setTitle(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') add(); }} placeholder="e.g. Finish report draft" /></Field>
          <Field label="Details (optional)"><Input value={desc} onChange={(e) => setDesc(e.target.value)} /></Field>
          <Field label="Column"><Select value={column} onChange={(e) => setColumn(e.target.value as KanbanCard['column'])}>{KANBAN_COLUMNS.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</Select></Field>
          <Field label="Priority"><Select value={priority} onChange={(e) => setPriority(e.target.value as KanbanCard['priority'])}><option value="low">Low</option><option value="normal">Normal</option><option value="high">High</option></Select></Field>
        </div>
        <Button onClick={add}>Add card</Button>
      </Panel>
      <div className="grid gap-4 md:grid-cols-3">
        {KANBAN_COLUMNS.map((col) => {
          const colCards = cards.filter((c) => c.column === col.id);
          return (
            <div key={col.id} className="rounded-3xl border border-slate-100 bg-slate-50/70 p-3 dark:border-white/[.06] dark:bg-white/[.02]">
              <h3 className="mb-3 flex items-center gap-2 px-1 text-sm font-extrabold" style={{ color: col.accent }}>
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: col.accent }} />
                {col.label} <span className="text-xs text-slate-400">({colCards.length})</span>
              </h3>
              <div className="space-y-2.5">
                {colCards.length === 0 && <p className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-400 dark:border-white/10">No cards here</p>}
                {colCards.map((card) => (
                  <div key={card.id} className="rounded-2xl border border-slate-100 bg-white p-3 shadow-sm dark:border-white/[.06] dark:bg-white/[.04]">
                    <p className="text-sm font-bold dark:text-white">{card.title}</p>
                    {card.desc && <p className="mt-1 whitespace-pre-wrap text-xs text-slate-500 dark:text-slate-400">{card.desc}</p>}
                    <div className="mt-2.5 flex items-center justify-between">
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${PRIORITY_STYLE[card.priority]}`}>{card.priority}</span>
                      <span className="flex items-center gap-1">
                        <button aria-label="Move left" disabled={col.id === 'todo'} className="rounded-lg bg-slate-100 px-2 py-1 text-xs font-bold disabled:opacity-30 dark:bg-white/[.06]" onClick={() => move(card.id, -1)}>←</button>
                        <button aria-label="Move right" disabled={col.id === 'done'} className="rounded-lg bg-slate-100 px-2 py-1 text-xs font-bold disabled:opacity-30 dark:bg-white/[.06]" onClick={() => move(card.id, 1)}>→</button>
                        <button aria-label="Delete card" className="rounded-lg px-2 py-1 text-xs font-bold text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-400/10" onClick={() => setCards((p) => p.filter((x) => x.id !== card.id))}>✕</button>
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ---------- 78. Goal Tracker ---------- */
type Goal = { id: string; title: string; target: number; current: number; unit: string; deadline: string; createdAt: string };

export function GoalTracker() {
  const [goals, setGoals] = useLocalStorage<Goal[]>('tool:goals:goals', []);
  const [title, setTitle] = useState('');
  const [target, setTarget] = useState('');
  const [unit, setUnit] = useState('');
  const [deadline, setDeadline] = useState('');
  const [error, setError] = useState('');

  const add = () => {
    const t = Number(target);
    if (!title.trim()) { setError('Name your goal.'); return; }
    if (!Number.isFinite(t) || t <= 0) { setError('Set a target greater than zero.'); return; }
    setError('');
    setGoals((p) => [{ id: uid(), title: title.trim(), target: t, current: 0, unit: unit.trim(), deadline, createdAt: todayISO() }, ...p]);
    setTitle(''); setTarget(''); setUnit(''); setDeadline('');
  };
  const adjust = (id: string, value: number) => setGoals((p) => p.map((g) => g.id === id ? { ...g, current: Math.max(0, value) } : g));
  const pctOf = (g: Goal) => Math.min(100, Math.round((g.current / g.target) * 100));

  const completed = goals.filter((g) => g.current >= g.target).length;

  return (
    <div className="space-y-5">
      {error && <Notice tone="error">{error}</Notice>}
      <div className="grid grid-cols-2 gap-3">
        <Stat label="Active goals" value={String(goals.length - completed)} />
        <Stat label="Completed goals" value={String(completed)} />
      </div>
      <Panel className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Goal"><Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Read 12 books" /></Field>
          <Field label="Target"><Input type="number" min="0" step="any" value={target} onChange={(e) => setTarget(e.target.value)} /></Field>
          <Field label="Unit"><Input value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="books, km, hours…" /></Field>
          <Field label="Deadline (optional)"><Input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} /></Field>
        </div>
        <Button onClick={add}>Add goal</Button>
      </Panel>
      {goals.length === 0 ? <EmptyState title="No goals yet" description="Create a measurable goal above and track progress toward it." /> : (
        <div className="space-y-4">
          {goals.map((goal) => {
            const pct = pctOf(goal);
            const done = goal.current >= goal.target;
            const remaining = Math.max(0, goal.target - goal.current);
            return (
              <Panel key={goal.id} className="space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-bold dark:text-white">{goal.title} {done && <span className="ms-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300">Achieved</span>}</p>
                    <p className="text-xs text-slate-400">
                      {goal.current.toLocaleString()} / {goal.target.toLocaleString()} {goal.unit}
                      {goal.deadline ? ` · by ${goal.deadline}` : ''} · {done ? 'goal reached — well done' : `${remaining.toLocaleString()} ${goal.unit} to go`}
                    </p>
                  </div>
                  <span className="text-xl font-extrabold text-indigo-600 dark:text-indigo-300" dir="ltr">{pct}%</span>
                </div>
                <div className="h-3 overflow-hidden rounded-full bg-slate-100 dark:bg-white/[.06]">
                  <div className={`h-full rounded-full transition-all ${done ? 'bg-emerald-500' : 'bg-indigo-500'}`} style={{ width: `${pct}%` }} />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-slate-400">Quick add:</span>
                  {[1, 5, 10].map((step) => (
                    <Button key={step} size="sm" variant="secondary" onClick={() => adjust(goal.id, goal.current + step)}><span>+{step}</span></Button>
                  ))}
                  <Field label="Set progress" className="w-32"><Input type="number" min="0" step="any" value={goal.current} onChange={(e) => adjust(goal.id, Number(e.target.value))} /></Field>
                  <Button size="sm" variant="ghost" onClick={() => setGoals((p) => p.filter((x) => x.id !== goal.id))}>Delete goal</Button>
                </div>
              </Panel>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ---------- 79. Meeting Notes ---------- */
type Meeting = { id: string; title: string; date: string; attendees: string; agenda: string; decisions: string; actions: string };
function meetingMarkdown(m: Meeting, lang: 'en' | 'fa' = 'en') {
  const fa = lang === 'fa';
  const lines = [fa ? `# جلسه: ${m.title}` : `# Meeting: ${m.title}`, fa ? `تاریخ: ${m.date}` : `Date: ${m.date}`];
  if (m.attendees.trim()) lines.push(fa ? `حاضران: ${m.attendees}` : `Attendees: ${m.attendees}`);
  if (m.agenda.trim()) lines.push('', fa ? '## دستور جلسه' : '## Agenda', m.agenda);
  if (m.decisions.trim()) lines.push('', fa ? '## تصمیم‌ها' : '## Decisions', m.decisions);
  if (m.actions.trim()) lines.push('', fa ? '## کارهای عملی' : '## Action items', m.actions);
  return lines.join('\n');
}

export function MeetingNotes() {
  const { language } = useLocale();
  const [meetings, setMeetings] = useLocalStorage<Meeting[]>('tool:meeting-notes:meetings', []);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(todayISO());
  const [attendees, setAttendees] = useState('');
  const [agenda, setAgenda] = useState('');
  const [decisions, setDecisions] = useState('');
  const [actions, setActions] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [error, setError] = useState('');

  const save = () => {
    if (!title.trim()) { setError('Give the meeting a title.'); return; }
    setError('');
    const meeting: Meeting = { id: selectedId || uid(), title: title.trim(), date, attendees, agenda, decisions, actions };
    setMeetings((p) => selectedId ? p.map((m) => m.id === selectedId ? meeting : m) : [meeting, ...p]);
    setSelectedId(meeting.id);
  };
  const reset = () => { setTitle(''); setAttendees(''); setAgenda(''); setDecisions(''); setActions(''); setSelectedId(null); setDate(todayISO()); };
  const open = (m: Meeting) => { setTitle(m.title); setDate(m.date); setAttendees(m.attendees); setAgenda(m.agenda); setDecisions(m.decisions); setActions(m.actions); setSelectedId(m.id); };

  return (
    <div className="space-y-5">
      {error && <Notice tone="error">{error}</Notice>}
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <Panel className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-[1fr_180px]">
            <Field label="Meeting title"><Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Weekly product sync" /></Field>
            <Field label="Date"><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
          </div>
          <Field label="Attendees (comma separated)"><Input value={attendees} onChange={(e) => setAttendees(e.target.value)} /></Field>
          <Field label="Agenda"><Textarea rows={3} value={agenda} onChange={(e) => setAgenda(e.target.value)} /></Field>
          <Field label="Decisions"><Textarea rows={3} value={decisions} onChange={(e) => setDecisions(e.target.value)} /></Field>
          <Field label="Action items (one per line)"><Textarea rows={3} value={actions} onChange={(e) => setActions(e.target.value)} placeholder={'Sara: draft proposal by Friday'} /></Field>
          <div className="flex flex-wrap gap-2">
            <Button onClick={save}>{selectedId ? 'Save changes' : 'Save meeting notes'}</Button>
            {selectedId && <Button variant="ghost" onClick={reset}>New meeting</Button>}
            {selectedId && (
              <>
                <CopyButton text={meetingMarkdown(meetings.find((m) => m.id === selectedId) || { id: selectedId, title, date, attendees, agenda, decisions, actions }, language)} label="Copy as Markdown" />
                <Button variant="secondary" onClick={() => downloadText(meetingMarkdown(meetings.find((m) => m.id === selectedId) || { id: selectedId, title, date, attendees, agenda, decisions, actions }, language), `meeting-${date}.md`, 'text/markdown')}><span>Download .md</span></Button>
              </>
            )}
          </div>
        </Panel>
        <Panel className="space-y-3">
          <h3 className="font-semibold dark:text-white">{`Saved meetings (${meetings.length})`}</h3>
          {meetings.length === 0 ? <EmptyState title="No meetings saved" description="Fill the form to save your first meeting notes." /> : (
            <ul className="max-h-[480px] space-y-2 overflow-y-auto pe-1">
              {meetings.map((m) => (
                <li key={m.id}>
                  <div className={`rounded-xl border p-3 transition ${m.id === selectedId ? 'border-indigo-300 bg-indigo-50 dark:border-indigo-400/40 dark:bg-indigo-400/10' : 'border-slate-100 dark:border-white/[.06]'}`}>
                    <button className="w-full text-start" onClick={() => open(m)}>
                      <span className="block text-sm font-bold dark:text-white">{m.title}</span>
                      <span className="text-xs text-slate-400">{m.date}{m.attendees ? ` · ${m.attendees}` : ''}</span>
                    </button>
                    <div className="mt-1.5 flex gap-1.5">
                      <CopyButton text={meetingMarkdown(m, language)} label="Copy MD" />
                      <Button size="sm" variant="ghost" onClick={() => setMeetings((p) => p.filter((x) => x.id !== m.id))}>Delete</Button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}

/* ---------- 80. Clipboard Manager ---------- */
type ClipItem = { id: string; text: string; at: number; source: 'copy' | 'paste' | 'manual' };

export function ClipboardManager() {
  const [items, setItems] = useLocalStorage<ClipItem[]>('tool:clipboard:items', []);
  const [manual, setManual] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const pushItem = (text: string, source: ClipItem['source']) => {
    const trimmed = text;
    if (!trimmed.trim()) return;
    setItems((prev) => {
      if (prev[0]?.text === trimmed) return prev;
      return [{ id: uid(), text: trimmed, at: Date.now(), source }, ...prev.filter((x) => x.text !== trimmed)].slice(0, 100);
    });
  };

  // Capture text copied anywhere on this page (copy event carries clipboardData in Chromium/Firefox).
  useEffect(() => {
    const onCopy = (event: ClipboardEvent) => {
      const text = event.clipboardData?.getData('text/plain');
      if (text) pushItem(text, 'copy');
    };
    document.addEventListener('copy', onCopy);
    return () => document.removeEventListener('copy', onCopy);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pasteFromClipboard = async () => {
    setError(''); setNotice('');
    try {
      const text = await navigator.clipboard.readText();
      if (!text.trim()) { setError('The clipboard appears to be empty.'); return; }
      pushItem(text, 'paste');
      setNotice('Clipboard content saved below.');
    } catch { setError('Browser blocked clipboard read. Grant permission, or paste the text manually below.'); }
  };

  const saveManual = () => {
    if (!manual.trim()) { setError('Paste or type some text first.'); return; }
    setError('');
    pushItem(manual, 'manual');
    setManual('');
  };

  return (
    <div className="space-y-5">
      <Notice tone="info">Browsers cannot watch your clipboard in the background. This tool saves text you copy on this page, anything you paste with the button below (permission required), or text you add manually.</Notice>
      {error && <Notice tone="error">{error}</Notice>}
      {notice && <Notice tone="success">{notice}</Notice>}
      <Panel className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => void pasteFromClipboard()}>Read clipboard</Button>
          <Button variant="secondary" disabled={!items.length} onClick={() => setItems([])}><span>Clear all</span></Button>
        </div>
        <Field label="Or paste / type text to save"><Textarea rows={3} value={manual} onChange={(e) => setManual(e.target.value)} placeholder="Ctrl/Cmd+V here, then save…" /></Field>
        <Button variant="secondary" onClick={saveManual}>Save to history</Button>
      </Panel>
      {items.length === 0 ? <EmptyState title="Clipboard history is empty" description="Copy something on this page, read your clipboard, or save text manually." /> : (
        <div className="space-y-3">
          {items.map((item) => (
            <Panel key={item.id} className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-400">
                  {new Date(item.at).toLocaleString()} · {item.source} · {item.text.trim() ? item.text.trim().split(/\s+/).length : 0} words · {item.text.length} chars
                </span>
                <span className="flex items-center gap-1.5">
                  <CopyButton text={item.text} label="Copy back" />
                  <Button size="sm" variant="ghost" onClick={() => setItems((p) => p.filter((x) => x.id !== item.id))}>Delete</Button>
                </span>
              </div>
              <p className="whitespace-pre-wrap break-words rounded-xl bg-slate-50 p-3 text-sm dark:bg-white/[.04]" dir="auto">{item.text}</p>
            </Panel>
          ))}
        </div>
      )}
    </div>
  );
}
