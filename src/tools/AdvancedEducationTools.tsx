import { useEffect, useMemo, useState } from 'react';
import { Button, CopyButton, Field, Input, Notice, Panel, Select, Stat } from '../components/ui';
import { useLocalStorage } from '../lib/hooks';
import { downloadText, uid } from '../lib/utils';
import { useLocale } from '../lib/locale';

/* ---------- 81. Vocabulary Trainer ---------- */
type VocabWord = { word: string; pos: string; meaningEn: string; meaningFa: string; example: string };
const VOCAB: VocabWord[] = [
  { word: 'conclude', pos: 'verb', meaningEn: 'to finish; to decide after thinking', meaningFa: 'نتیجه گرفتن؛ به پایان رساندن', example: 'After the evidence, the jury concluded he was innocent.' },
  { word: 'significant', pos: 'adjective', meaningEn: 'important; large enough to notice', meaningFa: 'مهم؛ قابل توجه', example: 'There was a significant rise in prices.' },
  { word: 'approach', pos: 'verb', meaningEn: 'to come near; a way of doing something', meaningFa: 'نزدیک شدن؛ روش', example: 'Winter is approaching fast.' },
  { word: 'damage', pos: 'noun/verb', meaningEn: 'harm or injury to something', meaningFa: 'آسیب؛ خسارت', example: 'The storm caused serious damage.' },
  { word: 'evidence', pos: 'noun', meaningEn: 'facts that prove something', meaningFa: 'مدرک؛ سند؛ شاهد', example: 'Police found no evidence at the scene.' },
  { word: 'resource', pos: 'noun', meaningEn: 'something useful that is available', meaningFa: 'منبع؛ امکانات', example: 'Water is a precious resource.' },
  { word: 'prevent', pos: 'verb', meaningEn: 'to stop something from happening', meaningFa: 'جلوگیری کردن؛ مانع شدن', example: 'Vaccines prevent many diseases.' },
  { word: 'policy', pos: 'noun', meaningEn: 'a plan or rule agreed by a government or group', meaningFa: 'سیاست؛ خط‌مشی', example: 'The new policy starts next month.' },
  { word: 'method', pos: 'noun', meaningEn: 'a way of doing something', meaningFa: 'روش؛ شیوه', example: 'We need a better method.' },
  { word: 'require', pos: 'verb', meaningEn: 'to need something', meaningFa: 'نیاز داشتن؛ لازم داشتن', example: 'This job requires patience.' },
  { word: 'available', pos: 'adjective', meaningEn: 'able to be used or reached', meaningFa: 'در دسترس؛ موجود', example: 'Tickets are available online.' },
  { word: 'efficient', pos: 'adjective', meaningEn: 'working well without wasting time or energy', meaningFa: 'کارآمد؛ بهینه', example: 'The new engine is more efficient.' },
  { word: 'suggest', pos: 'verb', meaningEn: 'to propose an idea', meaningFa: 'پیشنهاد دادن؛ حاکی بودن', example: 'I suggest we leave early.' },
  { word: 'environment', pos: 'noun', meaningEn: 'the natural world around us', meaningFa: 'محیط زیست', example: 'We must protect the environment.' },
  { word: 'increase', pos: 'verb/noun', meaningEn: 'to become larger in amount', meaningFa: 'افزایش یافتن؛ زیاد شدن', example: 'Prices increased by 5%.' },
  { word: 'reduce', pos: 'verb', meaningEn: 'to make something smaller or less', meaningFa: 'کاهش دادن؛ کم کردن', example: 'Exercise reduces stress.' },
  { word: 'include', pos: 'verb', meaningEn: 'to contain as part of a whole', meaningFa: 'شامل شدن؛ دربرگرفتن', example: 'The price includes breakfast.' },
  { word: 'effect', pos: 'noun', meaningEn: 'a result or consequence', meaningFa: 'اثر؛ نتیجه', example: 'The medicine had a strong effect.' },
  { word: 'compare', pos: 'verb', meaningEn: 'to say how things are similar or different', meaningFa: 'مقایسه کردن', example: 'Compare the two photos.' },
  { word: 'specific', pos: 'adjective', meaningEn: 'exact and definite', meaningFa: 'مشخص؛ خاص', example: 'Give a specific example.' },
  { word: 'structure', pos: 'noun', meaningEn: 'the way parts are arranged', meaningFa: 'ساختار', example: 'Study the structure of the essay.' },
  { word: 'argue', pos: 'verb', meaningEn: 'to give reasons for or against something', meaningFa: 'بحث کردن؛ استدلال کردن', example: 'They argued for hours.' },
  { word: 'benefit', pos: 'noun/verb', meaningEn: 'an advantage', meaningFa: 'مزیت؛ فایده', example: 'Exercise has many benefits.' },
  { word: 'occur', pos: 'verb', meaningEn: 'to happen', meaningFa: 'اتفاق افتادن؛ رخ دادن', example: 'Earthquakes occur rarely here.' },
  { word: 'process', pos: 'noun/verb', meaningEn: 'a series of actions to achieve something', meaningFa: 'فرایند؛ پردازش', example: 'The process takes three weeks.' },
  { word: 'support', pos: 'verb/noun', meaningEn: 'help; to hold up', meaningFa: 'حمایت کردن؛ پشتیبانی', example: 'Friends supported her decision.' },
  { word: 'achieve', pos: 'verb', meaningEn: 'to succeed in reaching a goal', meaningFa: 'دست یافتن؛ به دست آوردن', example: 'You can achieve anything with practice.' },
  { word: 'consider', pos: 'verb', meaningEn: 'to think carefully about', meaningFa: 'در نظر گرفتن؛ بررسی کردن', example: 'Consider all the options.' },
  { word: 'develop', pos: 'verb', meaningEn: 'to grow or create something new', meaningFa: 'توسعه دادن؛ رشد کردن', example: 'The app is still in development.' },
  { word: 'provide', pos: 'verb', meaningEn: 'to give or supply something', meaningFa: 'فراهم کردن؛ ارائه دادن', example: 'The hotel provides towels.' },
];

export function VocabularyTrainer() {
  const [mode, setMode] = useState<'cards' | 'quiz'>('cards');
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [known, setKnown] = useLocalStorage<string[]>('tool:vocab:known', []);
  const [quiz, setQuiz] = useState<{ word: VocabWord; options: string[]; answer: string; picked: string | null } | null>(null);
  const [score, setScore] = useLocalStorage<{ right: number; total: number; streak: number; best: number }>('tool:vocab:score', { right: 0, total: 0, streak: 0, best: 0 });

  const current = VOCAB[index % VOCAB.length];
  const nextCard = () => { setFlipped(false); setIndex((i) => (i + 1) % VOCAB.length); };
  const prevCard = () => { setFlipped(false); setIndex((i) => (i - 1 + VOCAB.length) % VOCAB.length); };
  const shuffleCard = () => { setFlipped(false); setIndex(Math.floor(Math.random() * VOCAB.length)); };
  const toggleKnown = (word: string) => setKnown((prev) => prev.includes(word) ? prev.filter((w) => w !== word) : [...prev, word]);

  const newQuestion = () => {
    const word = VOCAB[Math.floor(Math.random() * VOCAB.length)];
    const pool = VOCAB.filter((w) => w !== word).sort(() => Math.random() - 0.5).slice(0, 3);
    const options = [word.meaningEn, ...pool.map((w) => w.meaningEn)].sort(() => Math.random() - 0.5);
    setQuiz({ word, options, answer: word.meaningEn, picked: null });
  };
  useEffect(() => { newQuestion(); }, []);

  const answerQuiz = (option: string) => {
    if (!quiz || quiz.picked) return;
    const right = option === quiz.answer;
    setQuiz({ ...quiz, picked: option });
    setScore((s) => {
      const streak = right ? s.streak + 1 : 0;
      return { right: s.right + (right ? 1 : 0), total: s.total + 1, streak, best: Math.max(s.best, streak) };
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <Button size="sm" variant={mode === 'cards' ? 'primary' : 'secondary'} onClick={() => setMode('cards')}>Flashcards</Button>
          <Button size="sm" variant={mode === 'quiz' ? 'primary' : 'secondary'} onClick={() => setMode('quiz')}>Quiz</Button>
        </div>
        <p className="text-xs font-semibold text-slate-400">{`Known: ${known.length}/${VOCAB.length} · Quiz score: ${score.right}/${score.total} · Best streak: ${score.best}`}</p>
      </div>
      {mode === 'cards' ? (
        <div className="space-y-4">
          <Panel className="mx-auto max-w-xl">
            <button onClick={() => setFlipped(!flipped)} className="flex min-h-56 w-full flex-col items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-50 to-violet-50 p-8 text-center transition hover:from-indigo-100 hover:to-violet-100 dark:from-indigo-400/10 dark:to-violet-400/10 dark:hover:from-indigo-400/20" aria-label="Flip card">
              {!flipped ? (
                <>
                  <span className="text-xs font-bold uppercase tracking-widest text-indigo-500">{current.pos}</span>
                  <span className="mt-2 text-4xl font-extrabold dark:text-white" dir="ltr">{current.word}</span>
                  <span className="mt-4 text-xs font-semibold text-slate-400">Tap to reveal the meaning</span>
                </>
              ) : (
                <>
                  <span className="text-2xl font-extrabold text-indigo-700 dark:text-indigo-200" dir="ltr">{current.word}</span>
                  <p className="mt-3 text-slate-700 dark:text-slate-200" dir="ltr">{current.meaningEn}</p>
                  <p className="mt-2 font-semibold text-teal-700 dark:text-teal-300">{current.meaningFa}</p>
                  <p className="mt-3 text-sm italic text-slate-500 dark:text-slate-400" dir="ltr">“{current.example}”</p>
                </>
              )}
            </button>
          </Panel>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <Button variant="secondary" onClick={prevCard}><span>Previous</span></Button>
            <Button variant={known.includes(current.word) ? 'primary' : 'secondary'} onClick={() => toggleKnown(current.word)}><span>{known.includes(current.word) ? 'Marked as known ✓' : 'Mark as known'}</span></Button>
            <Button variant="secondary" onClick={nextCard}><span>Next</span></Button>
            <Button variant="ghost" onClick={shuffleCard}>Shuffle</Button>
          </div>
          <p className="text-center text-xs text-slate-400">{`Card ${index + 1} of ${VOCAB.length}. Your known words are saved in this browser.`}</p>
        </div>
      ) : quiz ? (
        <div className="space-y-4">
          <Panel className="mx-auto max-w-xl space-y-4">
            <p className="text-center text-sm text-slate-400">What does this word mean?</p>
            <p className="text-center text-3xl font-extrabold dark:text-white" dir="ltr">{quiz.word.word} <span className="text-sm font-semibold text-slate-400">({quiz.word.pos})</span></p>
            <div className="space-y-2">
              {quiz.options.map((option) => {
                const isAnswer = option === quiz.answer;
                const isPicked = quiz.picked === option;
                const cls = !quiz.picked ? 'border-slate-200 hover:border-indigo-400 hover:bg-indigo-50 dark:border-white/10 dark:hover:bg-indigo-400/10'
                  : isAnswer ? 'border-emerald-400 bg-emerald-50 text-emerald-800 dark:bg-emerald-400/10 dark:text-emerald-200'
                  : isPicked ? 'border-rose-400 bg-rose-50 text-rose-800 dark:bg-rose-400/10 dark:text-rose-200' : 'border-slate-200 opacity-60 dark:border-white/10';
                return (
                  <button key={option} disabled={!!quiz.picked} onClick={() => answerQuiz(option)} className={`w-full rounded-xl border-2 px-4 py-3 text-start text-sm font-medium transition ${cls}`} dir="ltr">{option}</button>
                );
              })}
            </div>
            {quiz.picked && (
              <Notice tone={quiz.picked === quiz.answer ? 'success' : 'error'}>
                {quiz.picked === quiz.answer ? 'Correct! ' : `Not quite — the answer is “${quiz.answer}”. `}
                <span dir="ltr">Example: {quiz.word.example}</span> · <span>{quiz.word.meaningFa}</span>
              </Notice>
            )}
            <div className="text-center"><Button onClick={newQuestion}>Next question</Button></div>
          </Panel>
        </div>
      ) : null}
    </div>
  );
}

/* ---------- 82. Equation Solver ---------- */
function parseNumberToken(token: string): number | null {
  const t = token.trim();
  if (!t) return null;
  if (/^-?\d+$/.test(t)) return Number(t);
  if (/^-?\d*\.\d+$/.test(t) || /^-?\.\d+$/.test(t)) return Number(t);
  const frac = t.match(/^(-?\d+)\/(\d+)$/);
  if (frac) { const d = Number(frac[2]); return d === 0 ? null : Number(frac[1]) / d; }
  return null;
}
type Poly = { a: number; b: number; c: number }; // ax² + bx + c
function parseSide(text: string, poly: Poly) {
  const cleaned = text.replace(/\s+/g, '').replace(/−/g, '-').replace(/\*/g, '');
  if (!cleaned) throw new Error('empty');
  // split keeping signs
  const terms = cleaned.match(/[+-]?[^+-]+/g) || [];
  for (const term of terms) {
    let t = term;
    let sign = 1;
    if (t.startsWith('+')) t = t.slice(1);
    else if (t.startsWith('-')) { sign = -1; t = t.slice(1); }
    if (!t) continue;
    const squared = /x\^2$/i.test(t) || /x²$/.test(t);
    if (squared) {
      const coefText = t.replace(/x\^2$/i, '').replace(/x²$/, '').replace(/x$/i, '');
      const coef = coefText === '' ? 1 : parseNumberToken(coefText);
      if (coef === null) throw new Error('term');
      poly.a += sign * coef;
      continue;
    }
    if (/x$/i.test(t)) {
      const coefText = t.slice(0, -1);
      const coef = coefText === '' ? 1 : parseNumberToken(coefText);
      if (coef === null) throw new Error('term');
      poly.b += sign * coef;
      continue;
    }
    const value = parseNumberToken(t);
    if (value === null) throw new Error('term');
    poly.c += sign * value;
  }
}
function fmtNum(n: number) {
  if (!Number.isFinite(n)) return '∞';
  const rounded = Math.round(n * 10000) / 10000;
  return String(Object.is(rounded, -0) ? 0 : rounded);
}

export function EquationSolver() {
  const [equation, setEquation] = useState('2x + 3 = 7');
  const [result, setResult] = useState<null | { kind: string; lines: string[] }>(null);
  const [error, setError] = useState('');

  const solve = () => {
    setError(''); setResult(null);
    const parts = equation.split('=');
    if (parts.length !== 2) { setError('An equation needs exactly one “=” sign, like 2x + 3 = 7.'); return; }
    try {
      const left: Poly = { a: 0, b: 0, c: 0 };
      const right: Poly = { a: 0, b: 0, c: 0 };
      parseSide(parts[0], left);
      parseSide(parts[1], right);
      const A = left.a - right.a, B = left.b - right.b, C = left.c - right.c;
      const lines: string[] = [];
      if (A === 0 && B === 0) {
        lines.push(C === 0 ? 'Every x satisfies this equation (identity).' : 'No solution: the equation reduces to a contradiction.');
        setResult({ kind: C === 0 ? 'identity' : 'none', lines });
        return;
      }
      if (A === 0) {
        const x = -C / B;
        lines.push(`${fmtNum(B)}x = ${fmtNum(-C)}`, `x = ${fmtNum(x)}`);
        setResult({ kind: 'linear', lines });
        return;
      }
      const d = B * B - 4 * A * C;
      lines.push(`a = ${fmtNum(A)}, b = ${fmtNum(B)}, c = ${fmtNum(C)}`, `Δ = b² − 4ac = ${fmtNum(d)}`);
      if (d < 0) {
        lines.push('Δ < 0, so there are no real solutions. Over complex numbers:');
        const re = -B / (2 * A);
        const im = Math.sqrt(-d) / (2 * Math.abs(A));
        lines.push(`x = ${fmtNum(re)} ± ${fmtNum(im)}i`);
        setResult({ kind: 'quadratic-complex', lines });
        return;
      }
      const sqrtD = Math.sqrt(d);
      const x1 = (-B + sqrtD) / (2 * A);
      const x2 = (-B - sqrtD) / (2 * A);
      lines.push(`x₁ = ${fmtNum(x1)}`, `x₂ = ${fmtNum(x2)}`);
      setResult({ kind: 'quadratic', lines });
    } catch {
      setError('Could not parse this equation. Use x, x^2, numbers and + − signs, e.g. 2x^2 + 3x - 5 = 0.');
    }
  };

  const examples = ['2x + 3 = 7', 'x^2 - 5x + 6 = 0', '3x - 4 = 2x + 5', 'x^2 + 4x + 4 = 0', '5x = 20'];
  return (
    <div className="space-y-5">
      <Panel className="space-y-4">
        <Field label="Equation (supports x and x^2)"><Input dir="ltr" value={equation} onChange={(e) => setEquation(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') solve(); }} className="font-mono text-lg" /></Field>
        <div className="flex flex-wrap gap-2">
          <Button onClick={solve}>Solve equation</Button>
          {examples.map((ex) => <Button key={ex} size="sm" variant="secondary" onClick={() => setEquation(ex)}><span dir="ltr">{ex}</span></Button>)}
        </div>
        {error && <Notice tone="error">{error}</Notice>}
      </Panel>
      {result && (
        <Panel>
          <h3 className="mb-2 font-semibold dark:text-white">Solution steps</h3>
          <div className="space-y-1.5 font-mono text-base" dir="ltr">
            {result.lines.map((line, i) => <p key={i} className={i === result.lines.length - 1 ? 'font-extrabold text-indigo-600 dark:text-indigo-300' : 'text-slate-600 dark:text-slate-300'}>{line}</p>)}
          </div>
          <div className="mt-3"><CopyButton text={result.lines.join('\n')} label="Copy steps" /></div>
        </Panel>
      )}
      <Notice tone="info">Handles linear and quadratic equations in one variable x, with decimal or fraction coefficients like 1/2x.</Notice>
    </div>
  );
}

/* ---------- 83. Periodic Table ---------- */
// [number, symbol, nameEn, nameFa, atomicMass, category, period, group(0 = f-block)]
const ELEMENTS: Array<[number, string, string, string, string, string, number, number]> = [
  [1,'H','Hydrogen','هیدروژن','1.008','nonmetal',1,1],[2,'He','Helium','هلیوم','4.003','noble',1,18],
  [3,'Li','Lithium','لیتیم','6.94','alkali',2,1],[4,'Be','Beryllium','بریلیوم','9.012','alkaline',2,2],
  [5,'B','Boron','بور','10.81','metalloid',2,13],[6,'C','Carbon','کربن','12.011','nonmetal',2,14],
  [7,'N','Nitrogen','نیتروژن','14.007','nonmetal',2,15],[8,'O','Oxygen','اکسیژن','15.999','nonmetal',2,16],
  [9,'F','Fluorine','فلوئور','18.998','halogen',2,17],[10,'Ne','Neon','نئون','20.180','noble',2,18],
  [11,'Na','Sodium','سدیم','22.990','alkali',3,1],[12,'Mg','Magnesium','منیزیم','24.305','alkaline',3,2],
  [13,'Al','Aluminium','آلومینیوم','26.982','post',3,13],[14,'Si','Silicon','سیلیسیم','28.085','metalloid',3,14],
  [15,'P','Phosphorus','فسفر','30.974','nonmetal',3,15],[16,'S','Sulfur','گوگرد','32.06','nonmetal',3,16],
  [17,'Cl','Chlorine','کلر','35.45','halogen',3,17],[18,'Ar','Argon','آرگون','39.948','noble',3,18],
  [19,'K','Potassium','پتاسیم','39.098','alkali',4,1],[20,'Ca','Calcium','کلسیم','40.078','alkaline',4,2],
  [21,'Sc','Scandium','اسکاندیم','44.956','transition',4,3],[22,'Ti','Titanium','تیتانیم','47.867','transition',4,4],
  [23,'V','Vanadium','وانادیم','50.942','transition',4,5],[24,'Cr','Chromium','کروم','51.996','transition',4,6],
  [25,'Mn','Manganese','منگنز','54.938','transition',4,7],[26,'Fe','Iron','آهن','55.845','transition',4,8],
  [27,'Co','Cobalt','کبالت','58.933','transition',4,9],[28,'Ni','Nickel','نیکل','58.693','transition',4,10],
  [29,'Cu','Copper','مس','63.546','transition',4,11],[30,'Zn','Zinc','روی','65.38','transition',4,12],
  [31,'Ga','Gallium','گالیم','69.723','post',4,13],[32,'Ge','Germanium','ژرمانیم','72.630','metalloid',4,14],
  [33,'As','Arsenic','آرسنیک','74.922','metalloid',4,15],[34,'Se','Selenium','سلنیم','78.971','nonmetal',4,16],
  [35,'Br','Bromine','برم','79.904','halogen',4,17],[36,'Kr','Krypton','کریپتون','83.798','noble',4,18],
  [37,'Rb','Rubidium','روبیدیم','85.468','alkali',5,1],[38,'Sr','Strontium','استرانسیم','87.62','alkaline',5,2],
  [39,'Y','Yttrium','ایتریم','88.906','transition',5,3],[40,'Zr','Zirconium','زیرکونیم','91.224','transition',5,4],
  [41,'Nb','Niobium','نیوبیم','92.906','transition',5,5],[42,'Mo','Molybdenum','مولیبدن','95.95','transition',5,6],
  [43,'Tc','Technetium','تکنسیم','[98]','transition',5,7],[44,'Ru','Ruthenium','روتنیم','101.07','transition',5,8],
  [45,'Rh','Rhodium','رودیم','102.91','transition',5,9],[46,'Pd','Palladium','پالادیم','106.42','transition',5,10],
  [47,'Ag','Silver','نقره','107.87','transition',5,11],[48,'Cd','Cadmium','کادمیم','112.41','transition',5,12],
  [49,'In','Indium','ایندیم','114.82','post',5,13],[50,'Sn','Tin','قلع','118.71','post',5,14],
  [51,'Sb','Antimony','آنتیموان','121.76','metalloid',5,15],[52,'Te','Tellurium','تلوریم','127.60','metalloid',5,16],
  [53,'I','Iodine','ید','126.90','halogen',5,17],[54,'Xe','Xenon','زنون','131.29','noble',5,18],
  [55,'Cs','Caesium','سزیم','132.91','alkali',6,1],[56,'Ba','Barium','باریم','137.33','alkaline',6,2],
  [57,'La','Lanthanum','لانتان','138.91','lanthanide',6,0],[58,'Ce','Cerium','سریم','140.12','lanthanide',6,0],
  [59,'Pr','Praseodymium','پرازئودیمیم','140.91','lanthanide',6,0],[60,'Nd','Neodymium','نئودیمیم','144.24','lanthanide',6,0],
  [61,'Pm','Promethium','پرومتیوم','[145]','lanthanide',6,0],[62,'Sm','Samarium','ساماریم','150.36','lanthanide',6,0],
  [63,'Eu','Europium','یوروپیم','151.96','lanthanide',6,0],[64,'Gd','Gadolinium','گادولینیم','157.25','lanthanide',6,0],
  [65,'Tb','Terbium','تربیم','158.93','lanthanide',6,0],[66,'Dy','Dysprosium','دیسپروزیم','162.50','lanthanide',6,0],
  [67,'Ho','Holmium','هولمیم','164.93','lanthanide',6,0],[68,'Er','Erbium','اربیوم','167.26','lanthanide',6,0],
  [69,'Tm','Thulium','تولیم','168.93','lanthanide',6,0],[70,'Yb','Ytterbium','ایتربیم','173.05','lanthanide',6,0],
  [71,'Lu','Lutetium','لوتسیم','174.97','lanthanide',6,0],
  [72,'Hf','Hafnium','هافنیم','178.49','transition',6,4],[73,'Ta','Tantalum','تانتال','180.95','transition',6,5],
  [74,'W','Tungsten','تنگستن','183.84','transition',6,6],[75,'Re','Rhenium','رنیم','186.21','transition',6,7],
  [76,'Os','Osmium','اسمیم','190.23','transition',6,8],[77,'Ir','Iridium','ایریدیم','192.22','transition',6,9],
  [78,'Pt','Platinum','پلاتین','195.08','transition',6,10],[79,'Au','Gold','طلا','196.97','transition',6,11],
  [80,'Hg','Mercury','جیوه','200.59','transition',6,12],[81,'Tl','Thallium','تالیم','204.38','post',6,13],
  [82,'Pb','Lead','سرب','207.2','post',6,14],[83,'Bi','Bismuth','بیسموت','208.98','post',6,15],
  [84,'Po','Polonium','پولونیم','[209]','post',6,16],[85,'At','Astatine','استاتین','[210]','halogen',6,17],
  [86,'Rn','Radon','رادون','[222]','noble',6,18],
  [87,'Fr','Francium','فرانسیم','[223]','alkali',7,1],[88,'Ra','Radium','رادیم','[226]','alkaline',7,2],
  [89,'Ac','Actinium','اکتینیم','[227]','actinide',7,0],[90,'Th','Thorium','توریم','232.04','actinide',7,0],
  [91,'Pa','Protactinium','پروتکتینیم','231.04','actinide',7,0],[92,'U','Uranium','اورانیم','238.03','actinide',7,0],
  [93,'Np','Neptunium','نپتونیم','[237]','actinide',7,0],[94,'Pu','Plutonium','پلوتونیم','[244]','actinide',7,0],
  [95,'Am','Americium','آمریسیم','[243]','actinide',7,0],[96,'Cm','Curium','کوریم','[247]','actinide',7,0],
  [97,'Bk','Berkelium','برکلیم','[247]','actinide',7,0],[98,'Cf','Californium','کالیفرنیم','[251]','actinide',7,0],
  [99,'Es','Einsteinium','اینشتینیم','[252]','actinide',7,0],[100,'Fm','Fermium','فرمیم','[257]','actinide',7,0],
  [101,'Md','Mendelevium','مندلیف','[258]','actinide',7,0],[102,'No','Nobelium','نوبلیم','[259]','actinide',7,0],
  [103,'Lr','Lawrencium','لورنسیم','[266]','actinide',7,0],
  [104,'Rf','Rutherfordium','رادرفوردیم','[267]','transition',7,4],[105,'Db','Dubnium','دابنیم','[268]','transition',7,5],
  [106,'Sg','Seaborgium','سیبورگیم','[269]','transition',7,6],[107,'Bh','Bohrium','بوریم','[270]','transition',7,7],
  [108,'Hs','Hassium','هاسیم','[277]','transition',7,8],[109,'Mt','Meitnerium','مایتنر','[278]','transition',7,9],
  [110,'Ds','Darmstadtium','دارمشتاتیم','[281]','transition',7,10],[111,'Rg','Roentgenium','رونتگنیم','[282]','transition',7,11],
  [112,'Cn','Copernicium','کوپرنیسیم','[285]','transition',7,12],[113,'Nh','Nihonium','نیهونیم','[286]','unknown',7,13],
  [114,'Fl','Flerovium','فلروویم','[289]','unknown',7,14],[115,'Mc','Moscovium','مسکوویم','[290]','unknown',7,15],
  [116,'Lv','Livermorium','لیورموریم','[293]','unknown',7,16],[117,'Ts','Tennessine','تنسین','[294]','unknown',7,17],
  [118,'Og','Oganesson','اوگانسون','[294]','unknown',7,18],
];
const CAT_LABELS: Record<string, string> = {
  alkali: 'Alkali metal', alkaline: 'Alkaline earth metal', transition: 'Transition metal', post: 'Post-transition metal',
  metalloid: 'Metalloid', nonmetal: 'Reactive nonmetal', halogen: 'Halogen', noble: 'Noble gas',
  lanthanide: 'Lanthanide', actinide: 'Actinide', unknown: 'Unknown properties',
};
const CAT_COLORS: Record<string, string> = {
  alkali: '#fda4af', alkaline: '#fdba74', transition: '#fde68a', post: '#a5b4fc', metalloid: '#6ee7b7',
  nonmetal: '#7dd3fc', halogen: '#c4b5fd', noble: '#f9a8d4', lanthanide: '#fca5a5', actinide: '#fda4af', unknown: '#cbd5e1',
};
type ElementRow = (typeof ELEMENTS)[number];

export function PeriodicTable() {
  const { isFa } = useLocale();
  const [query, setQuery] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [selected, setSelected] = useState<ElementRow | null>(null);
  const faNames = useMemo(() => new Set(ELEMENTS.filter((e) => e[3].toLowerCase().includes(query.trim().toLowerCase())).map((e) => e[0])), [query]);

  const matches = (e: ElementRow) => {
    if (catFilter !== 'all' && e[5] !== catFilter) return false;
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return String(e[0]) === q || e[1].toLowerCase() === q || e[2].toLowerCase().includes(q) || e[3].includes(query.trim()) || faNames.has(e[0]);
  };

  const cell = (e: ElementRow, small = false) => {
    const active = matches(e);
    const isSel = selected?.[0] === e[0];
    return (
      <button key={e[0]} onClick={() => setSelected(e)} title={isFa ? e[3] : e[2]}
        className={`${small ? 'h-9 w-9 text-[10px]' : 'aspect-square w-full min-w-9 text-[11px]'} relative rounded-md font-bold transition hover:scale-110 ${isSel ? 'ring-2 ring-slate-800 dark:ring-white' : ''} ${active ? '' : 'opacity-25 saturate-0'}`}
        style={{ backgroundColor: CAT_COLORS[e[5]], color: '#1e293b' }}>
        <span className="absolute left-0.5 top-0 text-[8px] font-semibold opacity-70" dir="ltr">{e[0]}</span>
        <span dir="ltr">{e[1]}</span>
      </button>
    );
  };

  const placeholder = (label: string, cat: string) => (
    <div className="flex aspect-square w-full min-w-9 items-center justify-center rounded-md text-[9px] font-extrabold text-slate-700" style={{ backgroundColor: CAT_COLORS[cat] }}>{label}</div>
  );

  return (
    <div className="space-y-5">
      <Panel className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-[1fr_220px]">
          <Field label="Search element (number, symbol or name)"><Input dir="auto" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Fe, 26, iron, آهن…" /></Field>
          <Field label="Category"><Select value={catFilter} onChange={(e) => setCatFilter(e.target.value)}><option value="all">All categories</option>{Object.entries(CAT_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select></Field>
        </div>
        <div className="flex flex-wrap gap-3 text-xs font-semibold">
          {Object.entries(CAT_LABELS).map(([k, v]) => (
            <span key={k} className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded" style={{ backgroundColor: CAT_COLORS[k] }} />{v}</span>
          ))}
        </div>
      </Panel>

      {selected && (
        <Panel className="border-indigo-200 dark:border-indigo-400/30">
          <div className="flex flex-wrap items-center gap-5">
            <div className="grid h-24 w-24 shrink-0 place-items-center rounded-2xl text-center" style={{ backgroundColor: CAT_COLORS[selected[5]], color: '#1e293b' }}>
              <div><div className="text-xs font-bold" dir="ltr">{selected[0]}</div><div className="text-3xl font-extrabold" dir="ltr">{selected[1]}</div><div className="text-[10px]" dir="ltr">{selected[4]}</div></div>
            </div>
            <div className="min-w-52 flex-1">
              <h3 className="text-xl font-extrabold dark:text-white">{isFa ? selected[3] : selected[2]}</h3>
              <div className="mt-2 grid grid-cols-2 gap-x-6 gap-y-1 text-sm sm:grid-cols-3">
                <p><span className="text-slate-400">Atomic number:</span> <strong dir="ltr">{selected[0]}</strong></p>
                <p><span className="text-slate-400">Atomic mass:</span> <strong dir="ltr">{selected[4]}</strong></p>
                <p><span className="text-slate-400">Category:</span> <strong>{CAT_LABELS[selected[5]]}</strong></p>
                <p><span className="text-slate-400">Period:</span> <strong dir="ltr">{selected[6]}</strong></p>
                <p><span className="text-slate-400">Group:</span> <strong dir="ltr">{selected[7] === 0 ? 'f-block' : selected[7]}</strong></p>
              </div>
            </div>
            <Button variant="ghost" onClick={() => setSelected(null)}>Close</Button>
          </div>
        </Panel>
      )}

      <Panel className="overflow-x-auto">
        <div className="min-w-[760px]" dir="ltr">
          {[1, 2, 3, 4, 5, 6, 7].map((period) => (
            <div key={period} className="mb-1 grid grid-cols-[repeat(18,minmax(0,1fr))] gap-1">
              {Array.from({ length: 18 }, (_, gi) => {
                const group = gi + 1;
                if (period === 6 && group === 3) return placeholder('57–71', 'lanthanide');
                if (period === 7 && group === 3) return placeholder('89–103', 'actinide');
                const el = ELEMENTS.find((e) => e[6] === period && e[7] === group);
                return el ? cell(el) : <span key={`e-${period}-${group}`} />;
              })}
            </div>
          ))}
          <div className="mt-3 grid grid-cols-[repeat(18,minmax(0,1fr))] gap-1">
            <span />
            <span />
            {ELEMENTS.filter((e) => e[5] === 'lanthanide').map((e) => cell(e))}
          </div>
          <div className="mt-1 grid grid-cols-[repeat(18,minmax(0,1fr))] gap-1">
            <span />
            <span />
            {ELEMENTS.filter((e) => e[5] === 'actinide').map((e) => cell(e))}
          </div>
        </div>
        <p className="mt-3 text-xs text-slate-400">Tap any element for details. On small screens, scroll sideways to explore the full table. Masses in [brackets] are the mass of the most stable isotope.</p>
      </Panel>
    </div>
  );
}

/* ---------- 84. Scientific Notation Converter ---------- */
function toScientific(value: string): { text: string; mantissa: string; exponent: number } | null {
  const t = value.trim().replace(/,/g, '');
  if (!/^-?\d*\.?\d+(e[+-]?\d+)?$/i.test(t)) return null;
  let [coefficient, expPart] = t.split(/[eE]/);
  const baseExp = expPart ? Number(expPart) : 0;
  const negative = coefficient.startsWith('-');
  coefficient = coefficient.replace(/^-/, '').replace(/^\+/, '');
  const dotIndex = coefficient.indexOf('.');
  const digits = coefficient.replace('.', '');
  const pointPos = dotIndex === -1 ? coefficient.length : dotIndex;
  let firstSignificant = 0;
  while (firstSignificant < digits.length && digits[firstSignificant] === '0') firstSignificant += 1;
  if (firstSignificant >= digits.length) return { text: '0', mantissa: '0', exponent: 0 };
  const exponent = pointPos - firstSignificant - 1 + baseExp;
  let mantissaDigits = digits.slice(firstSignificant).replace(/0+$/, '');
  if (!mantissaDigits) mantissaDigits = '0';
  const mantissa = mantissaDigits.length === 1 ? mantissaDigits : `${mantissaDigits[0]}.${mantissaDigits.slice(1)}`;
  const signed = (negative ? '-' : '') + mantissa;
  return { text: `${signed} × 10^${exponent}`, mantissa: signed, exponent };
}
function engineeringNotation(exponent: number, mantissa: string) {
  const engExp = Math.floor(exponent / 3) * 3;
  const shift = exponent - engExp;
  const negative = mantissa.startsWith('-');
  const abs = mantissa.replace('-', '');
  const [intPart, fracPart = ''] = abs.split('.');
  const digits = intPart + fracPart;
  const pointIndex = intPart.length + shift;
  let display: string;
  if (pointIndex >= digits.length) display = digits.padEnd(pointIndex, '0');
  else if (pointIndex <= 0) display = `0.${'0'.repeat(-pointIndex)}${digits}`;
  else display = `${digits.slice(0, pointIndex)}.${digits.slice(pointIndex)}`;
  display = display.replace(/\.?0+$/, '');
  return `${negative ? '-' : ''}${display} × 10^${engExp}`;
}

export function ScientificNotationConverter() {
  const [decimal, setDecimal] = useState('0.0000452');
  const [mantissa, setMantissa] = useState('4.52');
  const [exponent, setExponent] = useState('-5');
  const [error, setError] = useState('');

  const sci = useMemo(() => toScientific(decimal), [decimal]);
  const standard = useMemo(() => {
    const text = `${mantissa.trim()}e${exponent.trim()}`;
    const converted = toScientific(text);
    if (!converted) return null;
    const num = Number(text);
    return Number.isFinite(num) ? num.toLocaleString('en-US', { maximumFractionDigits: 10 }) : converted.text;
  }, [mantissa, exponent]);

  useEffect(() => { setError(decimal.trim() && !sci ? 'Enter a valid decimal number.' : ''); }, [decimal, sci]);

  const eng = sci ? engineeringNotation(sci.exponent, sci.mantissa) : '';

  return (
    <div className="space-y-5">
      {error && <Notice tone="error">{error}</Notice>}
      <Panel className="space-y-4">
        <Field label="Decimal number"><Input dir="ltr" value={decimal} onChange={(e) => setDecimal(e.target.value)} className="font-mono" placeholder="e.g. 0.0000452 or 4500000" /></Field>
      </Panel>
      {sci && (
        <div className="grid gap-3 sm:grid-cols-3">
          <Stat label="Scientific notation" value={sci.text} />
          <Stat label="Engineering notation" value={eng} />
          <Stat label="Exponent" value={`10^${sci.exponent}`} />
        </div>
      )}
      {sci && <Panel><div className="flex items-center justify-between"><p className="font-mono text-lg font-bold" dir="ltr">{sci.text}</p><CopyButton text={sci.text.replace(' × 10^', 'e')} label="Copy as e-notation" /></div></Panel>}
      <Panel className="space-y-4">
        <h3 className="font-semibold dark:text-white">Scientific → standard form</h3>
        <div className="grid gap-4 sm:grid-cols-[1fr_140px]">
          <Field label="Mantissa"><Input dir="ltr" value={mantissa} onChange={(e) => setMantissa(e.target.value)} className="font-mono" /></Field>
          <Field label="Exponent"><Input dir="ltr" value={exponent} onChange={(e) => setExponent(e.target.value)} className="font-mono" /></Field>
        </div>
        {standard && <p className="rounded-xl bg-slate-50 p-4 font-mono text-lg font-bold dark:bg-white/[.04]" dir="ltr">{standard}</p>}
      </Panel>
    </div>
  );
}

/* ---------- 85. Fraction Calculator ---------- */
function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a)); let y = Math.abs(Math.round(b));
  while (y) { const t = y; y = x % y; x = t; }
  return x || 1;
}
function simplifyFraction(num: number, den: number) {
  if (den === 0) return null;
  let n = num; let d = den;
  if (d < 0) { d = -d; n = -n; }
  const g = gcd(n, d);
  return { n: n / g, d: d / g };
}

export function FractionCalculator() {
  const [n1, setN1] = useState('1'); const [d1, setD1] = useState('2');
  const [op, setOp] = useState<'+' | '-' | '×' | '÷'>('+');
  const [n2, setN2] = useState('1'); const [d2, setD2] = useState('3');
  const [simpleN, setSimpleN] = useState('12'); const [simpleD, setSimpleD] = useState('18');
  const [error, setError] = useState('');

  const result = useMemo(() => {
    const a = Number(n1), b = Number(d1), c = Number(n2), d = Number(d2);
    if (![a, b, c, d].every((v) => Number.isFinite(v)) || b === 0 || d === 0) return null;
    let num = 0; let den = 1;
    if (op === '+') { num = a * d + c * b; den = b * d; }
    else if (op === '-') { num = a * d - c * b; den = b * d; }
    else if (op === '×') { num = a * c; den = b * d; }
    else { if (c === 0) return null; num = a * d; den = b * c; }
    return simplifyFraction(num, den);
  }, [n1, d1, n2, d2, op]);

  useEffect(() => { setError(result === null ? 'Check denominators (not zero) and that division by a zero fraction is avoided.' : ''); }, [result]);

  const simplified = simplifyFraction(Number(simpleN) || 0, Number(simpleD) || 0);
  const fracInput = [n1, d1, n2, d2].map((v, i) => (
    <Input key={i} type="number" value={v} onChange={(e) => [setN1, setD1, setN2, setD2][i](e.target.value)} className="w-20 text-center font-mono" aria-label={`Fraction part ${i + 1}`} />
  ));
  const mixedText = result ? (() => {
    const sign = result.n < 0 ? '-' : '';
    const abs = Math.abs(result.n);
    const whole = Math.floor(abs / result.d);
    const rem = abs % result.d;
    return rem === 0 ? `${sign}${whole}` : whole === 0 ? `${sign}${rem}/${result.d}` : `${sign}${whole} ${rem}/${result.d}`;
  })() : '';

  return (
    <div className="space-y-5">
      {error && <Notice tone="error">{error}</Notice>}
      <Panel className="space-y-4">
        <div className="flex flex-wrap items-center justify-center gap-3" dir="ltr">
          <span className="flex flex-col items-center gap-1">{fracInput[0]}<span className="h-0.5 w-16 bg-slate-300 dark:bg-white/20" />{fracInput[1]}</span>
          <Select value={op} onChange={(e) => setOp(e.target.value as typeof op)} className="w-20 text-center text-lg font-bold">
            <option value="+">+</option><option value="-">−</option><option value="×">×</option><option value="÷">÷</option>
          </Select>
          <span className="flex flex-col items-center gap-1">{fracInput[2]}<span className="h-0.5 w-16 bg-slate-300 dark:bg-white/20" />{fracInput[3]}</span>
        </div>
        <div className="flex justify-center"><span className="text-2xl font-extrabold text-slate-300">=</span></div>
      </Panel>
      {result && (
        <div className="grid gap-3 sm:grid-cols-3">
          <Stat label="Simplified fraction" value={`${result.n}/${result.d}`} />
          <Stat label="Mixed number" value={mixedText} />
          <Stat label="Decimal" value={String(Math.round((result.n / result.d) * 1000000) / 1000000)} />
        </div>
      )}
      <Panel className="space-y-4">
        <h3 className="font-semibold dark:text-white">Simplify a fraction</h3>
        <div className="flex items-center gap-3" dir="ltr">
          <span className="flex flex-col items-center gap-1">
            <Input type="number" value={simpleN} onChange={(e) => setSimpleN(e.target.value)} className="w-24 text-center font-mono" />
            <span className="h-0.5 w-20 bg-slate-300 dark:bg-white/20" />
            <Input type="number" value={simpleD} onChange={(e) => setSimpleD(e.target.value)} className="w-24 text-center font-mono" />
          </span>
          <span className="text-xl font-slate-300">=</span>
          {simplified && <span className="font-mono text-2xl font-extrabold text-indigo-600 dark:text-indigo-300">{simplified.n}/{simplified.d}</span>}
        </div>
      </Panel>
    </div>
  );
}

/* ---------- 86. Prime Number Checker ---------- */
function modPow(base: bigint, exp: bigint, mod: bigint) {
  let result = 1n;
  let b = base % mod;
  let e = exp;
  while (e > 0n) { if (e & 1n) result = (result * b) % mod; b = (b * b) % mod; e >>= 1n; }
  return result;
}
function isPrimeBig(n: bigint): boolean {
  if (n < 2n) return false;
  const small = [2n, 3n, 5n, 7n, 11n, 13n, 17n, 19n, 23n, 29n, 31n, 37n];
  for (const p of small) { if (n === p) return true; if (n % p === 0n) return false; }
  let d = n - 1n; let r = 0n;
  while ((d & 1n) === 0n) { d >>= 1n; r += 1n; }
  // Deterministic for n < 3.3e24 with these bases; a strong probable-prime test beyond that.
  for (const a of [2n, 3n, 5n, 7n, 11n, 13n, 17n, 19n, 23n, 29n, 31n, 37n]) {
    if (a % n === 0n) continue;
    let x = modPow(a, d, n);
    if (x === 1n || x === n - 1n) continue;
    let composite = true;
    for (let i = 1n; i < r; i += 1n) { x = (x * x) % n; if (x === n - 1n) { composite = false; break; } }
    if (composite) return false;
  }
  return true;
}
function pollardRho(n: bigint): bigint {
  if (n % 2n === 0n) return 2n;
  if (n % 3n === 0n) return 3n;
  let x = 2n; let y = 2n; let c = 1n;
  const f = (v: bigint) => (v * v + c) % n;
  for (let iter = 0; iter < 100000; iter += 1) {
    x = f(x); y = f(f(y));
    let diff = x > y ? x - y : y - x;
    if (diff === 0n) { c += 1n; x = 2n; y = 2n; continue; }
    let g = 1n;
    let a = diff; let b = n;
    while (b !== 0n) { const t = b; b = a % b; a = t; }
    g = a;
    if (g === n) { c += 1n; x = 2n; y = 2n; continue; }
    if (g > 1n) return g;
  }
  return n;
}
function factorize(n: bigint, out: bigint[] = []): bigint[] {
  if (n === 1n) return out;
  if (isPrimeBig(n)) { out.push(n); return out; }
  const divisor = pollardRho(n);
  if (divisor === n) { out.push(n); return out; }
  factorize(divisor, out);
  factorize(n / divisor, out);
  return out;
}
function sievePi(limit: number) {
  const sieve = new Uint8Array(limit + 1).fill(1);
  sieve[0] = 0; if (limit >= 1) sieve[1] = 0;
  for (let i = 2; i * i <= limit; i += 1) if (sieve[i]) for (let j = i * i; j <= limit; j += i) sieve[j] = 0;
  let count = 0;
  for (let i = 2; i <= limit; i += 1) if (sieve[i]) count += 1;
  return count;
}

export function PrimeNumberChecker() {
  const [value, setValue] = useState('97');
  const [piValue, setPiValue] = useState('100');
  const [error, setError] = useState('');
  const [report, setReport] = useState<null | { prime: boolean; factors: string | null; next: string; prev: string | null }>(null);
  const [pi, setPi] = useState<number | null>(null);

  const check = () => {
    setError(''); setReport(null);
    const cleaned = value.trim().replace(/,/g, '');
    if (!/^\d+$/.test(cleaned)) { setError('Enter a non-negative whole number (digits only).'); return; }
    try {
      const n = BigInt(cleaned);
      if (n > 10n ** 30n) { setError('That number is larger than 10^30 — the supported range for exact factoring here.'); return; }
      const prime = isPrimeBig(n);
      let factors: string | null = null;
      if (!prime && n > 1n) {
        const list = factorize(n).sort((a, b) => a < b ? -1 : 1);
        const counts = new Map<string, number>();
        for (const f of list) counts.set(f.toString(), (counts.get(f.toString()) || 0) + 1);
        factors = [...counts.entries()].map(([p, c]) => c > 1 ? `${p}^${c}` : p).join(' × ');
      }
      let next = n + 1n;
      while (!isPrimeBig(next)) next += 1n;
      let prev: bigint | null = n - 1n;
      while (prev !== null && prev >= 2n && !isPrimeBig(prev)) prev -= 1n;
      if (prev !== null && prev < 2n) prev = null;
      setReport({ prime, factors, next: next.toString(), prev: prev?.toString() ?? null });
    } catch { setError('Calculation failed for that value.'); }
  };

  const countPrimes = () => {
    const n = Number(piValue);
    if (!Number.isInteger(n) || n < 0) { setError('π(x) needs a whole number of 0 or more.'); return; }
    if (n > 10000000) { setError('π(x) here supports x up to 10,000,000.'); return; }
    setError('');
    setPi(sievePi(n));
  };

  return (
    <div className="space-y-5">
      {error && <Notice tone="error">{error}</Notice>}
      <Panel className="space-y-4">
        <Field label="Number to check (0 to 10^30)"><Input dir="ltr" value={value} onChange={(e) => setValue(e.target.value)} className="font-mono" /></Field>
        <Button onClick={check}>Check primality</Button>
      </Panel>
      {report && (
        <div className="space-y-4">
          <Notice tone={report.prime ? 'success' : 'warning'}>
            {report.prime ? 'This number is prime.' : 'This number is composite.'}
            {report.factors && <> Prime factorisation: <strong dir="ltr">{report.factors}</strong></>}
          </Notice>
          <div className="grid gap-3 sm:grid-cols-2">
            <Stat label="Next prime" value={report.next} />
            <Stat label="Previous prime" value={report.prev || '—'} />
          </div>
        </div>
      )}
      <Panel className="space-y-4">
        <h3 className="font-semibold dark:text-white">Count primes — π(x)</h3>
        <div className="flex flex-wrap items-end gap-3">
          <Field label="x (max 10,000,000)" className="w-56"><Input dir="ltr" value={piValue} onChange={(e) => setPiValue(e.target.value)} className="font-mono" /></Field>
          <Button variant="secondary" onClick={countPrimes}>Count primes ≤ x</Button>
        </div>
        {pi !== null && <p className="text-lg">{`There are ${pi.toLocaleString('en-US')} primes up to ${Number(piValue).toLocaleString('en-US')}.`}</p>}
      </Panel>
      <Notice tone="info">Primality uses a deterministic Miller–Rabin test (exact below 3.3×10²⁴). Factorisation uses Pollard’s Rho and may take a moment for hard semiprimes.</Notice>
    </div>
  );
}

/* ---------- 87. Number System Converter ---------- */
function convertBase(value: string, fromBase: number, toBase: number) {
  const text = value.trim();
  if (!text) return null;
  const negative = text.startsWith('-');
  const unsigned = text.replace(/^[+-]/, '');
  const [intPart, fracPart = ''] = unsigned.split('.');
  if (!intPart || !/^[0-9a-z]+$/i.test(intPart) || (fracPart && !/^[0-9a-z]+$/i.test(fracPart))) return null;
  const from = BigInt(fromBase);
  let intValue = 0n;
  for (const ch of intPart) {
    const digit = parseInt(ch, 36);
    if (Number.isNaN(digit) || digit >= fromBase) return null;
    intValue = intValue * from + BigInt(digit);
  }
  let fracValue = 0;
  let place = 1 / fromBase;
  for (const ch of fracPart) {
    const digit = parseInt(ch, 36);
    if (Number.isNaN(digit) || digit >= fromBase) return null;
    fracValue += digit * place;
    place /= fromBase;
  }
  let intText = intValue.toString(toBase);
  let fracText = '';
  if (fracValue > 0) {
    let remainder = fracValue;
    const digits: string[] = [];
    for (let i = 0; i < 16 && remainder > 1e-12; i += 1) {
      remainder *= toBase;
      const digit = Math.floor(remainder + 1e-9);
      digits.push(digit.toString(toBase));
      remainder -= digit;
    }
    fracText = '.' + digits.join('');
  }
  return (negative ? '-' : '') + intText + fracText;
}

export function NumberSystemConverter() {
  const [value, setValue] = useState('255');
  const [base, setBase] = useState(10);
  const [error, setError] = useState('');
  const targets = [2, 8, 10, 16, 36];
  const outputs = useMemo(() => targets.map((t) => ({ base: t, label: t === 2 ? 'Binary' : t === 8 ? 'Octal' : t === 10 ? 'Decimal' : t === 16 ? 'Hexadecimal' : 'Base 36', text: convertBase(value, base, t) })), [value, base]);
  useEffect(() => { setError(value.trim() && outputs.every((o) => o.text === null) ? `“${value}” is not a valid base-${base} number.` : ''); }, [value, base, outputs]);

  return (
    <div className="space-y-5">
      {error && <Notice tone="error">{error}</Notice>}
      <Panel className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-[1fr_180px]">
          <Field label="Number"><Input dir="ltr" value={value} onChange={(e) => setValue(e.target.value)} className="font-mono text-lg" /></Field>
          <Field label="Input is base"><Select value={base} onChange={(e) => setBase(Number(e.target.value))}>{[2, 8, 10, 16, 36].map((b) => <option key={b} value={b}>Base {b}{b === 2 ? ' · Binary' : b === 8 ? ' · Octal' : b === 10 ? ' · Decimal' : b === 16 ? ' · Hexadecimal' : ''}</option>)}</Select></Field>
        </div>
      </Panel>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {outputs.map((o) => (
          <Panel key={o.base} className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold dark:text-white">{o.label} <span className="text-slate-400">{`(base ${o.base})`}</span></span>
              {o.text !== null && <CopyButton text={o.text} />}
            </div>
            <p className="break-all font-mono text-lg font-bold text-indigo-600 dark:text-indigo-300" dir="ltr">{o.text ?? '—'}</p>
          </Panel>
        ))}
      </div>
      <Notice tone="info">Whole-number parts use exact BigInt arithmetic, so very large integers convert precisely. Fractional parts are shown to about 16 digits.</Notice>
    </div>
  );
}

/* ---------- 88. Geometry Calculator ---------- */
const SHAPES = [
  { id: 'circle', label: 'Circle' },
  { id: 'rectangle', label: 'Rectangle' },
  { id: 'triangle', label: 'Triangle' },
  { id: 'square', label: 'Square' },
  { id: 'sphere', label: 'Sphere' },
  { id: 'cylinder', label: 'Cylinder' },
  { id: 'cube', label: 'Cube' },
  { id: 'box', label: 'Rectangular box' },
] as const;
type ShapeId = (typeof SHAPES)[number]['id'];
const SHAPE_FIELDS: Record<ShapeId, Array<{ key: string; label: string }>> = {
  circle: [{ key: 'r', label: 'Radius (r)' }],
  rectangle: [{ key: 'l', label: 'Length (l)' }, { key: 'w', label: 'Width (w)' }],
  triangle: [{ key: 'b', label: 'Base (b)' }, { key: 'h', label: 'Height (h)' }],
  square: [{ key: 's', label: 'Side (s)' }],
  sphere: [{ key: 'r', label: 'Radius (r)' }],
  cylinder: [{ key: 'r', label: 'Radius (r)' }, { key: 'h', label: 'Height (h)' }],
  cube: [{ key: 's', label: 'Edge (s)' }],
  box: [{ key: 'l', label: 'Length (l)' }, { key: 'w', label: 'Width (w)' }, { key: 'h', label: 'Height (h)' }],
};

export function GeometryCalculator() {
  const [shape, setShape] = useState<ShapeId>('circle');
  const [values, setValues] = useState<Record<string, string>>({ r: '5', l: '8', w: '6', b: '6', h: '4', s: '4' });
  const [error, setError] = useState('');

  const results = useMemo(() => {
    const v = (key: string) => Number(values[key]);
    const fields = SHAPE_FIELDS[shape];
    if (fields.some((f) => !(v(f.key) > 0))) return null;
    switch (shape) {
      case 'circle': return [{ label: 'Area', value: Math.PI * v('r') ** 2, formula: 'πr²' }, { label: 'Circumference', value: 2 * Math.PI * v('r'), formula: '2πr' }];
      case 'rectangle': return [{ label: 'Area', value: v('l') * v('w'), formula: 'l × w' }, { label: 'Perimeter', value: 2 * (v('l') + v('w')), formula: '2(l + w)' }];
      case 'triangle': return [{ label: 'Area', value: (v('b') * v('h')) / 2, formula: 'b × h / 2' }];
      case 'square': return [{ label: 'Area', value: v('s') ** 2, formula: 's²' }, { label: 'Perimeter', value: 4 * v('s'), formula: '4s' }];
      case 'sphere': return [{ label: 'Surface area', value: 4 * Math.PI * v('r') ** 2, formula: '4πr²' }, { label: 'Volume', value: (4 / 3) * Math.PI * v('r') ** 3, formula: '4/3 πr³' }];
      case 'cylinder': return [{ label: 'Volume', value: Math.PI * v('r') ** 2 * v('h'), formula: 'πr²h' }, { label: 'Surface area', value: 2 * Math.PI * v('r') * (v('r') + v('h')), formula: '2πr(r + h)' }];
      case 'cube': return [{ label: 'Volume', value: v('s') ** 3, formula: 's³' }, { label: 'Surface area', value: 6 * v('s') ** 2, formula: '6s²' }];
      case 'box': return [{ label: 'Volume', value: v('l') * v('w') * v('h'), formula: 'l × w × h' }, { label: 'Surface area', value: 2 * (v('l') * v('w') + v('l') * v('h') + v('w') * v('h')), formula: '2(lw + lh + wh)' }];
      default: return null;
    }
  }, [shape, values]);

  useEffect(() => { setError(results === null ? 'All dimensions must be greater than zero.' : ''); }, [results]);

  return (
    <div className="space-y-5">
      {error && <Notice tone="error">{error}</Notice>}
      <Panel className="space-y-4">
        <Field label="Shape" className="max-w-xs"><Select value={shape} onChange={(e) => setShape(e.target.value as ShapeId)}>{SHAPES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</Select></Field>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {SHAPE_FIELDS[shape].map((f) => (
            <Field key={f.key} label={f.label}>
              <Input type="number" min="0" step="any" dir="ltr" value={values[f.key] ?? ''} onChange={(e) => setValues((p) => ({ ...p, [f.key]: e.target.value }))} className="font-mono" />
            </Field>
          ))}
        </div>
      </Panel>
      {results && (
        <div className={`grid gap-3 ${results.length > 1 ? 'sm:grid-cols-2' : ''} max-w-2xl`}>
          {results.map((r) => (
            <Panel key={r.label} className="space-y-1">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">{r.label} · <span dir="ltr">{r.formula}</span></p>
              <p className="font-mono text-2xl font-extrabold text-indigo-600 dark:text-indigo-300" dir="ltr">{Math.round(r.value * 10000) / 10000}</p>
            </Panel>
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------- 89. Unit Quiz Generator ---------- */
const QUIZ_DIMENSIONS: Array<{ id: string; label: string; units: Array<{ name: string; toBase: number }> }> = [
  { id: 'length', label: 'Length', units: [{ name: 'mm', toBase: 0.001 }, { name: 'cm', toBase: 0.01 }, { name: 'm', toBase: 1 }, { name: 'km', toBase: 1000 }] },
  { id: 'mass', label: 'Mass', units: [{ name: 'g', toBase: 1 }, { name: 'kg', toBase: 1000 }, { name: 't', toBase: 1000000 }] },
  { id: 'volume', label: 'Volume', units: [{ name: 'ml', toBase: 1 }, { name: 'l', toBase: 1000 }] },
  { id: 'time', label: 'Time', units: [{ name: 's', toBase: 1 }, { name: 'min', toBase: 60 }, { name: 'h', toBase: 3600 }] },
];
function niceNumber(n: number) {
  if (n >= 1000) return String(Math.round(n));
  if (n >= 1) return String(Math.round(n * 100) / 100);
  return String(Math.round(n * 10000) / 10000);
}
type QuizQuestion = { text: string; options: string[]; answer: string; explanation: string };

export function UnitQuizGenerator() {
  const [dimension, setDimension] = useState('length');
  const [question, setQuestion] = useState<QuizQuestion | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useLocalStorage<{ right: number; total: number }>('tool:unit-quiz:score', { right: 0, total: 0 });

  const generate = (dimId: string = dimension) => {
    const dim = QUIZ_DIMENSIONS.find((d) => d.id === dimId) || QUIZ_DIMENSIONS[0];
    const from = dim.units[Math.floor(Math.random() * dim.units.length)];
    let to = dim.units[Math.floor(Math.random() * dim.units.length)];
    if (to.name === from.name) to = dim.units[(dim.units.indexOf(from) + 1) % dim.units.length];
    const value = [2, 3, 4, 5, 8, 10, 12, 15, 20, 25, 50, 100, 250][Math.floor(Math.random() * 13)];
    const answerValue = (value * from.toBase) / to.toBase;
    const distractors = new Set<string>();
    for (const factor of [10, 0.1, 2, 0.5, 100, 0.01]) {
      const candidate = niceNumber(answerValue * factor);
      if (candidate !== niceNumber(answerValue)) distractors.add(candidate);
      if (distractors.size >= 3) break;
    }
    distractors.add(niceNumber(answerValue + 1));
    const options = [...new Set([niceNumber(answerValue), ...[...distractors].slice(0, 3)])].sort(() => Math.random() - 0.5);
    setQuestion({
      text: `${value} ${from.name} = ? ${to.name}`,
      options,
      answer: niceNumber(answerValue),
      explanation: `1 ${from.name} = ${niceNumber(from.toBase / to.toBase)} ${to.name}, so ${value} ${from.name} = ${niceNumber(answerValue)} ${to.name}.`,
    });
    setPicked(null);
  };
  useEffect(() => { generate(); /* initial question */ // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const answer = (option: string) => {
    if (!question || picked) return;
    setPicked(option);
    const right = option === question.answer;
    setScore((s) => ({ right: s.right + (right ? 1 : 0), total: s.total + 1 }));
  };

  return (
    <div className="space-y-5">
      <Panel className="space-y-4">
        <div className="flex flex-wrap items-end gap-3">
          <Field label="Dimension" className="w-48"><Select value={dimension} onChange={(e) => { setDimension(e.target.value); generate(e.target.value); }}>{QUIZ_DIMENSIONS.map((d) => <option key={d.id} value={d.id}>{d.label}</option>)}</Select></Field>
          <Button onClick={() => { generate(); }}>New question</Button>
          <span className="pb-2.5 text-sm font-semibold text-slate-400">{`Score: ${score.right}/${score.total}`}</span>
        </div>
      </Panel>
      {question && (
        <Panel className="mx-auto max-w-xl space-y-4">
          <p className="text-center font-mono text-2xl font-extrabold dark:text-white" dir="ltr">{question.text}</p>
          <div className="grid grid-cols-2 gap-2.5">
            {question.options.map((option) => {
              const isAnswer = option === question.answer;
              const isPicked = picked === option;
              const cls = !picked ? 'border-slate-200 hover:border-indigo-400 hover:bg-indigo-50 dark:border-white/10 dark:hover:bg-indigo-400/10'
                : isAnswer ? 'border-emerald-400 bg-emerald-50 text-emerald-800 dark:bg-emerald-400/10 dark:text-emerald-200'
                : isPicked ? 'border-rose-400 bg-rose-50 text-rose-800 dark:bg-rose-400/10 dark:text-rose-200' : 'border-slate-200 opacity-60 dark:border-white/10';
              return <button key={option} disabled={!!picked} onClick={() => answer(option)} className={`rounded-xl border-2 px-4 py-3.5 font-mono text-lg font-bold transition ${cls}`} dir="ltr">{option}</button>;
            })}
          </div>
          {picked && (
            <Notice tone={picked === question.answer ? 'success' : 'error'}>
              {picked === question.answer ? 'Correct! ' : 'Not quite. '}<span dir="ltr">{question.explanation}</span>
            </Notice>
          )}
          {picked && <div className="text-center"><Button onClick={() => generate()}>Next question</Button></div>}
        </Panel>
      )}
    </div>
  );
}

/* ---------- 90. Citation Generator ---------- */
type Citation = { id: string; text: string; style: string; at: string };
const CIT_STYLES = ['APA', 'MLA', 'Chicago', 'IEEE'] as const;

export function CitationGenerator() {
  const [style, setStyle] = useState<(typeof CIT_STYLES)[number]>('APA');
  const [type, setType] = useState<'book' | 'article' | 'website'>('book');
  const [authors, setAuthors] = useState('');
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [title, setTitle] = useState('');
  const [container, setContainer] = useState(''); // publisher or journal
  const [volume, setVolume] = useState('');
  const [pages, setPages] = useState('');
  const [doi, setDoi] = useState('');
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');
  const [saved, setSaved] = useLocalStorage<Citation[]>('tool:citation:saved', []);
  const [result, setResult] = useState('');

  const authorList = authors.split(';').map((a) => a.trim()).filter(Boolean).map((a) => {
    const parts = a.split(',').map((p) => p.trim());
    if (parts.length >= 2) return { last: parts[0], initials: parts[1] };
    const words = a.split(/\s+/);
    if (words.length >= 2) return { last: words[words.length - 1], initials: words.slice(0, -1).map((w) => w[0]?.toUpperCase()).join('.') + '.' };
    return { last: a, initials: '' };
  });

  const build = () => {
    if (!title.trim()) { setError('Add a title to build the citation.'); return; }
    setError('');
    const titleText = title.trim().replace(/\.$/, '');
    let text = '';
    if (style === 'APA') {
      const auth = authorList.length ? authorList.map((a) => a.initials ? `${a.last}, ${a.initials}` : a.last).join(', ') : 'Unknown author';
      const yearPart = year.trim() ? ` (${year.trim()})` : ' (n.d.)';
      if (type === 'book') text = `${auth}${yearPart}. ${titleText}. ${container.trim() ? `${container.trim()}.` : ''}`;
      else if (type === 'article') text = `${auth}${yearPart}. ${titleText}. ${container.trim() ? `${container.trim()}` : ''}${volume.trim() ? `, ${volume.trim()}` : ''}${pages.trim() ? `, ${pages.trim()}` : ''}. ${doi.trim() ? `https://doi.org/${doi.trim().replace(/^https?:\/\/(dx\.)?doi\.org\//, '')}` : ''}`.replace(/\.\s*\./g, '.').trim();
      else text = `${auth}${yearPart}. ${titleText}. ${container.trim() ? `${container.trim()}. ` : ''}${url.trim()}`;
    } else if (style === 'MLA') {
      const auth = authorList.length ? authorList.map((a) => a.last).join(', ') + (authorList.length > 1 ? ', et al.' : '') : 'Unknown author';
      if (type === 'book') text = `${auth}. ${titleText}. ${container.trim() ? `${container.trim()}, ` : ''}${year.trim()}.`;
      else if (type === 'article') text = `${auth}. “${titleText}.” ${container.trim()}, vol. ${volume.trim() || '—'}, ${year.trim()}, pp. ${pages.trim() || '—'}.`;
      else text = `${auth}. “${titleText}.” ${container.trim() ? `${container.trim()}, ` : ''}${year.trim()}, ${url.trim()}.`;
    } else if (style === 'Chicago') {
      const auth = authorList.length ? authorList.map((a, i) => i === 0 && a.initials ? `${a.last}, ${a.initials}` : a.initials ? `${a.initials} ${a.last}` : a.last).join(', ') : 'Unknown author';
      if (type === 'book') text = `${auth}. ${year.trim()}. ${titleText}. ${container.trim() ? `${container.trim()}.` : ''}`;
      else if (type === 'article') text = `${auth}. ${year.trim()}. “${titleText}.” ${container.trim() ? `${container.trim()} ` : ''}${volume.trim() ? `${volume.trim()}` : ''}${pages.trim() ? `: ${pages.trim()}` : ''}.`;
      else text = `${auth}. ${year.trim()}. “${titleText}.” ${container.trim() ? `${container.trim()}. ` : ''}${url.trim()}.`;
    } else {
      const auth = authorList.length ? authorList.map((a) => a.initials ? `${a.initials} ${a.last}` : a.last).join(', ') : 'Unknown author';
      if (type === 'book') text = `[1] ${auth}, ${titleText}, ${container.trim() ? `${container.trim()}, ` : ''}${year.trim()}.`;
      else if (type === 'article') text = `[1] ${auth}, “${titleText},” ${container.trim()}, ${volume.trim() ? `vol. ${volume.trim()}, ` : ''}${pages.trim() ? `pp. ${pages.trim()}, ` : ''}${year.trim()}.`;
      else text = `[1] ${auth}, “${titleText},” ${container.trim() ? `${container.trim()}, ` : ''}${year.trim()}. [Online]. Available: ${url.trim()}`;
      text = text.replace('[1]', `[${saved.length + 1}]`);
    }
    setResult(text);
  };

  const saveCitation = () => {
    if (!result) return;
    setSaved((p) => [{ id: uid(), text: result, style, at: new Date().toISOString() }, ...p]);
  };

  return (
    <div className="space-y-5">
      {error && <Notice tone="error">{error}</Notice>}
      <Panel className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Style"><Select value={style} onChange={(e) => setStyle(e.target.value as typeof style)}>{CIT_STYLES.map((s) => <option key={s}>{s}</option>)}</Select></Field>
          <Field label="Source type"><Select value={type} onChange={(e) => setType(e.target.value as typeof type)}><option value="book">Book</option><option value="article">Journal article</option><option value="website">Website</option></Select></Field>
          <Field label="Year"><Input dir="ltr" value={year} onChange={(e) => setYear(e.target.value)} /></Field>
        </div>
        <Field label="Authors (one per entry, use ; between) — e.g. Smith, J.; Doe, A."><Input value={authors} onChange={(e) => setAuthors(e.target.value)} placeholder="Lastname, Initials; Lastname, Initials" /></Field>
        <Field label="Title"><Input value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={type === 'book' ? 'Publisher' : type === 'article' ? 'Journal' : 'Site name'}><Input value={container} onChange={(e) => setContainer(e.target.value)} /></Field>
          {type === 'article' && (
            <>
              <Field label="Volume"><Input value={volume} onChange={(e) => setVolume(e.target.value)} /></Field>
              <Field label="Pages"><Input value={pages} onChange={(e) => setPages(e.target.value)} placeholder="12–25" /></Field>
              <Field label="DOI"><Input dir="ltr" value={doi} onChange={(e) => setDoi(e.target.value)} /></Field>
            </>
          )}
          {type === 'website' && <Field label="URL"><Input dir="ltr" value={url} onChange={(e) => setUrl(e.target.value)} /></Field>}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={build}>Build citation</Button>
          {result && <Button variant="secondary" onClick={saveCitation}><span>Save to bibliography</span></Button>}
        </div>
      </Panel>
      {result && (
        <Panel className="space-y-3">
          <div className="flex items-center justify-between"><h3 className="font-semibold dark:text-white">{style} citation</h3><CopyButton text={result} /></div>
          <p className="rounded-xl bg-slate-50 p-4 leading-relaxed dark:bg-white/[.04]" dir="auto">{result}</p>
          <p className="text-xs text-slate-400">{`Generated following the standard ${style} pattern. Always double-check against your institution’s exact guide (edition details, italics) before submission.`}</p>
        </Panel>
      )}
      {saved.length > 0 && (
        <Panel className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold dark:text-white">{`Bibliography (${saved.length})`}</h3>
            <div className="flex gap-2">
              <CopyButton text={saved.map((s) => s.text).join('\n')} label="Copy all" />
              <Button size="sm" variant="secondary" onClick={() => downloadText(saved.map((s) => s.text).join('\n'), 'bibliography.txt')}><span>Download .txt</span></Button>
            </div>
          </div>
          <ol className="space-y-2">
            {saved.map((s) => (
              <li key={s.id} className="flex items-start justify-between gap-3 rounded-xl border border-slate-100 p-3 dark:border-white/[.06]">
                <p className="text-sm" dir="auto"><span className="me-1.5 rounded bg-indigo-100 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700 dark:bg-indigo-400/10 dark:text-indigo-300">{s.style}</span>{s.text}</p>
                <Button size="sm" variant="ghost" onClick={() => setSaved((p) => p.filter((x) => x.id !== s.id))}>Remove</Button>
              </li>
            ))}
          </ol>
        </Panel>
      )}
    </div>
  );
}
