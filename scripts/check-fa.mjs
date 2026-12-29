#!/usr/bin/env node
// Persian-localization gate: simulates the runtime translator t() from
// src/lib/locale.tsx (exact dictionary + trimmed lookup + FA_PATTERNS +
// numeric conversion) over every user-visible string authored in the public
// UI (src/App.tsx, src/components/**, src/tools/**, src/lib/hub.tsx).
// Strings that would still render in English under fa are reported by file.
// Reviewed intentional leftovers:
//   - acronyms/symbols/numbers, math notation, charsets, mime types,
//     locale tags, file names/extensions, single characters
//   - ALLOWLIST / ALLOWLIST_PREFIXES: EN branches of language ternaries,
//     sample input contents (code snippets, pangrams, demo markup)
//   - NOISE_TOKENS: code enums / ids / key names compared in JS (not rendered)
//   - CONTENT_PROPS: English-learning example sentences (the lesson itself)
//   - Bilingual data containers: a const whose initializer contains Persian
//     strings (ELEMENTS nameFa, VOCAB meaningFa, PASSAGES.fa, invoice label
//     maps, *_FA name banks) — its English siblings are the EN variants the
//     code selects between. Completeness of ELEMENTS/VOCAB/PASSAGES is
//     verified below and reported as DATA failures when incomplete.
// Run: npm run check-fa
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { transformSync } from 'esbuild';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const PERSIAN = /[\u0600-\u06FF]/;

// ---- load the real fa dictionary + FA_PATTERNS from locale.tsx ----
function extractConst(relFile, name) {
  const src = read(relFile);
  const sf = ts.createSourceFile(relFile, src, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  for (const stmt of sf.statements) {
    if (ts.isVariableStatement(stmt)) {
      for (const d of stmt.declarationList.declarations) {
        if (ts.isIdentifier(d.name) && d.name.text === name) return stmt.getText(sf);
      }
    }
  }
  throw new Error(`const ${name} not found in ${relFile}`);
}
const toolFaCode = transformSync(extractConst('src/lib/toolPersian.ts', 'toolFa').replace(/^\s*export\s+/, ''), { loader: 'ts' }).code;
const toolFa = new Function(`${toolFaCode}\nreturn toolFa;`)();
const localeCode = [
  extractConst('src/lib/locale.tsx', 'fa'),
  extractConst('src/lib/locale.tsx', 'FA_PATTERNS'),
].join('\n');
const { fa, FA_PATTERNS } = new Function('toolFa', `${transformSync(localeCode, { loader: 'ts' }).code}\nreturn { fa, FA_PATTERNS };`)(toolFa);

// Reviewed false positives: EN branches of ternaries/maps whose FA branch is
// selected in code, suffix-strips that no-op on Persian names, and content
// (email addresses, sample URLs) that is not UI chrome.
const ALLOWLIST = new Set([
  'Everything Hub — Everything You Need. All in One Place.',
  'Everything Hub is a private, easy-to-use collection of practical tools for files, images, writing, calculations, productivity, education, and everyday life.',
  'All Tools',
  'Your Favorites',
  ' Generator',
  ' Converter',
  'somed1313@gmail.com',
  'you@example.com',
  'https://example.com',
  'https://yourwebsite.com',
  'useHub must be used inside HubProvider',
  '<!doctype html><html><head><title>...</title>...',
]);
const ALLOWLIST_PREFIXES = [
  'Photosynthesis is the process',
  'The quick brown fox jumps over the lazy dog near the river bank',
  'The quick red fox leaps',
  '<div><p>Hello',
  'a{color:red',
  'function hi(',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9',
  'Order 42 contains',
  '<svg xmlns',
  'Sara: draft proposal',
  'SOS …',
];

// Code tokens that are compared/enums/ids, never rendered as UI copy.
const NOISE_TOKENS = new Set([
  'Escape', 'ArrowDown', 'ArrowUp', 'Enter', 'Esc',
  'spring', 'easeOut', 'easeInOut',
  'error', 'alert', 'status', 'success', 'warning', 'info', 'danger',
  'dark', 'auto', 'smooth', 'fa', 'en', 'rtl', 'ltr',
  'primary', 'secondary', 'format', 'minify', 'sort',
  'encode', 'decode', 'expense', 'income', 'column', 'todo', 'done',
  'priority', 'short', 'numeric', 'long', 'focus', 'target',
  'url', 'wifi', 'text', 'image', 'png', 'jpeg', 'md', 'txt',
  'linear', 'radial', 'laptop', 'desktop', 'tablet', 'phone',
  'pixelated', 'tEXt', '+xml', 'WebP', 'AbortError',
  'del', 'add', 'increase', 'diff', 'cards', 'quiz',
  'multiple', 'truefalse', 'build', 'take', 'results',
  'write', 'preview',
  '⌘ K',
]);

function covered(text) {
  const trimmed = text.trim();
  if (!trimmed) return true;
  if (ALLOWLIST.has(text) || ALLOWLIST.has(trimmed) || NOISE_TOKENS.has(trimmed)) return true;
  if (ALLOWLIST_PREFIXES.some((p) => trimmed.startsWith(p))) return true;
  if (PERSIAN.test(text)) return true; // already Persian
  if (trimmed.length < 2) return true; // single letters/symbols (x, y, s...)
  if (!/[A-Za-z]/.test(text)) return true; // numbers/symbols only
  if (/^[a-z]{2}-[A-Z]{2}$/.test(trimmed)) return true; // locale tags: fa-IR, en-US
  if (/^\.[a-z0-9]+$/i.test(trimmed)) return true; // extensions: .pdf, .local
  if (/^[a-z]+\($/.test(trimmed)) return true; // function notation: sin(, rgb(
  if (/^[a-z]+\/$/.test(trimmed)) return true; // mime prefixes: image/
  const mime = trimmed.match(/^[a-z][a-z0-9.+-]*\/([a-z0-9][a-z0-9.+-]*)$/i);
  if (mime && mime[1].length >= 3) return true; // mime types: image/png, text/css
  if (!/[a-z]/.test(trimmed) && /[A-Z0-9]/.test(trimmed)) return true; // acronyms/symbols: UTC:, °C, COMPLETED
  if (/^[A-Za-z0-9.\- ]+$/.test(trimmed) && /\d/.test(trimmed) && /[A-Z]/.test(trimmed) && /[a-z]/.test(trimmed)) return true; // charsets: Il1O0o
  if (/[π²³×÷√Δ∞≤≥°]/.test(trimmed) && !/[a-z]{3,}/i.test(trimmed)) return true; // math notation
  if (/^[0-9a-z\s()+\-*/=×÷^.π²³√Δ]+$/i.test(trimmed) && /\d/.test(trimmed) && !/[a-z]{3,}/i.test(trimmed)) return true; // equations: 2x + 3 = 7
  if (/^[a-z\- ]+$/.test(trimmed) && trimmed.split(/\s+/).length >= 15) return true; // wordlists (stopwords, lorem)
  if (/^\\/.test(trimmed) && !/\s/.test(trimmed)) return true; // regex/escape sources: \d+, \n
  if (fa[text] || fa[trimmed]) return true;
  for (const [pattern] of FA_PATTERNS) if (pattern.test(trimmed)) return true;
  if (/[\d][\d,.\s]*$/.test(trimmed) && /^[\d][\d,.\s]*$/.test(trimmed)) return true; // numeric (digits converted at runtime)
  return false;
}

const isClassLike = (s) => {
  const tokens = s.trim().split(/\s+/).filter(Boolean);
  if (tokens.length < 2) return false;
  const cls = /^[a-z0-9\-:\[\]\/.%#()<>_!@]+$/;
  if (!tokens.every((t) => cls.test(t))) return false;
  const fancy = tokens.filter((t) => /[-:\[\]]/.test(t)).length;
  return fancy / tokens.length >= 0.4;
};

// Non-copy literals that surface inside JSX expressions (style values,
// routes, viewport options, class tokens). JSX text nodes never pass here.
const isNoiseLiteral = (t) => {
  const s = t.trim();
  if (/^(inset|calc|var|rgb|rgba|translate|scale|rotate|url)\(/.test(s)) return true;
  if (/^-?[\d.]+(px|%|s|ms|fr|rem|em|vh|vw|deg)$/.test(s)) return true;
  if (s.startsWith('#') || s.startsWith('/') || s.includes('://')) return true;
  if (/^(start|end|center|top|bottom|left|right)(\s+(start|end|center|top|bottom|left|right))+$/i.test(s)) return true;
  if (!/\s/.test(s) && /^[a-z0-9\-:!]+$/.test(s) && /[-!:\d]/.test(s)) return true; // class/enum token
  if (!/\s/.test(s) && /^[a-z]+([A-Z][a-z]*)+$/.test(s)) return true; // camelCase identifiers
  if (/\.(png|jpe?g|svg|txt|html|json|md|csv|css|js|webp|ico|ics|pdf)$/i.test(s) && !/\s/.test(s)) return true; // file names
  if (/^(linear|radial|conic)-gradient\(/.test(s)) return true; // gradient values
  if (/sans-serif/.test(s) && /\dpx/.test(s)) return true; // font shorthands
  if (/^\d*\.?\d+px\s+solid\b/.test(s)) return true; // border shorthands
  if (/^<\/?[a-z][a-z0-9]*>$/.test(s)) return true; // lone tags: <br>
  if (isClassLike(s)) return true;
  return false;
};

const UI_ATTRS = new Set([
  'label', 'hint', 'placeholder', 'aria-label', 'title', 'description',
  'detail', 'eyebrow', 'alt', 'caption', 'heading', 'subtitle', 'message',
]);
const SKIP_CALLS = new Set(['cx', 'clsx', 'fetch', 'setAttribute', 'querySelector', 'querySelectorAll', 'getElementById', 'addEventListener', 'removeEventListener']);
const SKIP_PROP_NAMES = new Set(['id', 'key', 'type', 'variant', 'tone', 'href', 'icon', 'name', 'value', 'behavior', 'section', 'path', 'route', 'mime', 'format', 'lang', 'dir']);
// Values of these props are lesson content (English example sentences),
// intentionally English in both modes.
const CONTENT_PROPS = new Set(['example', 'examples']);

function collectCandidates(relFile, dataFailures) {
  const src = read(relFile);
  const sf = ts.createSourceFile(relFile, src, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const statics = new Map();
  const dynamics = new Map();
  const lineOf = (node) => sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1;

  // --- bilingual data containers: skip ranges + completeness checks ---
  const skipRanges = [];
  const containsPersian = (node) => {
    let found = false;
    const walk = (n) => {
      if (found) return;
      if (ts.isStringLiteral(n) && PERSIAN.test(n.text)) { found = true; return; }
      ts.forEachChild(n, walk);
    };
    walk(node);
    return found;
  };
  const declarations = new Map();
  const gatherDecls = (node) => {
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.initializer) {
      declarations.set(node.name.text, node);
    }
    ts.forEachChild(node, gatherDecls);
  };
  gatherDecls(sf);
  for (const [name, decl] of declarations) {
    const init = decl.initializer;
    if (containsPersian(init)) skipRanges.push([init.getStart(sf), init.end]);
    if (name.endsWith('_FA')) {
      const base = declarations.get(name.slice(0, -3));
      if (base && containsPersian(init)) skipRanges.push([base.initializer.getStart(sf), base.initializer.end]);
    }
  }
  const inSkipRange = (node) => {
    const start = node.getStart(sf);
    return skipRanges.some(([a, b]) => start >= a && start <= b);
  };

  // ELEMENTS rows: [number, symbol, nameEn, nameFa, ...] — nameFa must exist.
  const elementsDecl = declarations.get('ELEMENTS');
  if (elementsDecl && ts.isArrayLiteralExpression(elementsDecl.initializer)) {
    for (const row of elementsDecl.initializer.elements) {
      if (!ts.isArrayLiteralExpression(row)) continue;
      const faCell = row.elements[3];
      if (!faCell || !ts.isStringLiteral(faCell) || !PERSIAN.test(faCell.text)) {
        dataFailures.push(`${relFile}:${lineOf(row)} ELEMENTS row missing Persian name (index 3)`);
      }
    }
  }
  // VOCAB objects: meaningFa must exist alongside meaningEn.
  const vocabDecl = declarations.get('VOCAB');
  if (vocabDecl && ts.isArrayLiteralExpression(vocabDecl.initializer)) {
    for (const entry of vocabDecl.initializer.elements) {
      if (!ts.isObjectLiteralExpression(entry)) continue;
      let hasEn = false;
      let hasFa = false;
      for (const prop of entry.properties) {
        if (ts.isPropertyAssignment(prop) && ts.isIdentifier(prop.name)) {
          if (prop.name.text === 'meaningEn' && ts.isStringLiteral(prop.initializer)) hasEn = true;
          if (prop.name.text === 'meaningFa' && ts.isStringLiteral(prop.initializer) && PERSIAN.test(prop.initializer.text)) hasFa = true;
        }
      }
      if (hasEn && !hasFa) dataFailures.push(`${relFile}:${lineOf(entry)} VOCAB entry missing meaningFa`);
    }
  }
  // PASSAGES record: every en key must have a Persian fa value.
  const passagesDecl = declarations.get('PASSAGES');
  if (passagesDecl && ts.isObjectLiteralExpression(passagesDecl.initializer)) {
    const byLang = new Map();
    for (const prop of passagesDecl.initializer.properties) {
      if (ts.isPropertyAssignment(prop) && ts.isIdentifier(prop.name) && ts.isObjectLiteralExpression(prop.initializer)) {
        const keys = new Map();
        for (const inner of prop.initializer.properties) {
          if (ts.isPropertyAssignment(inner) && ts.isIdentifier(inner.name) && ts.isStringLiteral(inner.initializer)) {
            keys.set(inner.name.text, inner.initializer.text);
          }
        }
        byLang.set(prop.name.text, keys);
      }
    }
    const en = byLang.get('en');
    const faRec = byLang.get('fa');
    if (en && faRec) {
      for (const k of en.keys()) {
        if (!faRec.get(k) || !PERSIAN.test(faRec.get(k))) dataFailures.push(`${relFile} PASSAGES.fa.${k} missing Persian text`);
      }
    } else if (en && !faRec) {
      dataFailures.push(`${relFile} PASSAGES has en but no fa record`);
    }
  }

  const addStatic = (text, node, fromExpression = false) => {
    const t = text.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'");
    if (!t.trim()) return;
    if (inSkipRange(node)) return; // bilingual data (EN variant of a FA-backed const)
    if (fromExpression && isNoiseLiteral(t)) return;
    if (!statics.has(t)) statics.set(t, lineOf(node));
  };
  const skeleton = (node) => {
    let out = node.head.text;
    node.templateSpans.forEach((span) => { out += '{}' + span.literal.text; });
    return out;
  };
  const addDynamic = (node) => {
    if (inSkipRange(node)) return;
    const sk = skeleton(node);
    if (!dynamics.has(sk)) dynamics.set(sk, lineOf(node));
  };

  function visit(node) {
    if (ts.isJsxAttribute(node) && node.name.text === 'className') return; // never UI copy
    if (ts.isJsxText(node)) {
      addStatic(node.text, node);
    } else if (ts.isJsxAttribute(node)) {
      const init = node.initializer;
      if (init && UI_ATTRS.has(node.name.text)) {
        if (ts.isStringLiteral(init)) addStatic(init.text, init);
        else if (ts.isJsxExpression(init) && init.expression) {
          if (ts.isStringLiteral(init.expression)) addStatic(init.expression.text, init.expression, true);
          else if (ts.isTemplateExpression(init.expression)) addDynamic(init.expression);
        }
      }
    } else if (ts.isJsxExpression(node) && node.expression) {
      const harvest = (n) => {
        if (ts.isStringLiteral(n)) addStatic(n.text, n, true);
        else if (ts.isTemplateExpression(n)) addDynamic(n);
        else if (ts.isCallExpression(n) && n.expression.getText(sf).endsWith('cx')) return;
        else if (ts.isJsxAttribute(n)) {
          // Only harvest UI-text attributes; skip className & friends entirely.
          if (UI_ATTRS.has(n.name.text) && n.initializer) ts.forEachChild(n.initializer, harvest);
          return;
        }
        else ts.forEachChild(n, harvest);
      };
      harvest(node.expression);
    }
    ts.forEachChild(node, visit);
  }
  visit(sf);

  // Superset pass: string literals that look like UI copy but are authored
  // away from JSX (data arrays, variables rendered later, switch returns).
  const calleeName = (n) => {
    if (!ts.isCallExpression(n)) return '';
    const e = n.expression;
    if (ts.isIdentifier(e)) return e.text;
    if (ts.isPropertyAccessExpression(e)) return e.name.text;
    return '';
  };
  const harvestAll = (node) => {
    if (ts.isStringLiteral(node)) {
      const parent = node.parent;
      let skip = false;
      if (!parent || ts.isImportDeclaration(parent) || ts.isExportDeclaration(parent)) skip = true;
      else if (ts.isJsxAttribute(parent) && !UI_ATTRS.has(parent.name.text)) skip = true;
      else if (ts.isPropertyAssignment(parent)) {
        if (parent.name === node) skip = true; // object key
        else if (ts.isIdentifier(parent.name) && (SKIP_PROP_NAMES.has(parent.name.text) || CONTENT_PROPS.has(parent.name.text))) skip = true;
      }
      else if (ts.isCallExpression(parent) && SKIP_CALLS.has(calleeName(parent))) skip = true;
      const t = node.text;
      if (!skip) {
        skip =
          t.length < 2 ||
          inSkipRange(node) ||
          (/["\[\]]/.test(t) && !/\s/.test(t)) || // selectors like meta[name="x"]
          (!/\s/.test(t) && /[:/]/.test(t)) || // routes, storage keys, mime types
          (/^[a-z0-9]+(-[a-z0-9]+)+$/.test(t)) || // kebab ids: tool ids, variants
          (/^[a-z]+(_[a-z]+)+$/.test(t)) || // snake_case identifiers/events
          (/^[a-z][a-zA-Z0-9]*(\.[a-zA-Z0-9_]+)+$/.test(t)) || // dotted config keys
          isNoiseLiteral(t) ||
          (!/\s/.test(t) && /^[a-z]+$/.test(t)) || // single lowercase token: enums/block words
          isClassLike(t);
      }
      if (!skip) addStatic(t, node, true);
    } else if (ts.isTemplateExpression(node)) {
      const sk = skeleton(node);
      if (/[A-Za-z]{2,}\s/.test(sk) && !/class=|style=/.test(sk) && !isClassLike(sk.replace(/\{\}/g, 'x'))) {
        addDynamic(node);
      }
    }
    ts.forEachChild(node, harvestAll);
  };
  harvestAll(sf);

  return { statics, dynamics };
}

function dynamicCovered(sk) {
  if (!/[A-Za-z]/.test(sk)) return true;
  // Class-name templates: judge by their static tokens.
  if (isClassLike(sk.replace(/\{\}/g, ' '))) return true;
  // File scaffolding / formats are not UI copy.
  if (/<!doctype/i.test(sk) || sk.includes('BEGIN:') || sk.includes(':root')) return true;
  if (/gradient\(/.test(sk) || /(rgba?|hsla?)\(/.test(sk) || (/sans-serif/.test(sk) && /px/.test(sk))) return true;
  // Single-token templates are values/ids/filenames, not sentences.
  if (!/\s/.test(sk)) return true;
  // File-name templates: {}-compressed.{} , meeting-{}.md
  const staticOnly = sk.replace(/\{\}/g, '');
  if (/^[a-zA-Z0-9.\-_]+$/.test(staticOnly) && /\.[a-z]{2,5}$/i.test(staticOnly)) return true;
  // Date/time builders: {}T12:00:00, {}-{}-{}T{}:{}
  if (/^[\dT:.\-]+$/.test(staticOnly)) return true;
  // Mailto body content is user-authored email text, not UI chrome.
  if (sk.includes('Topic:') && sk.includes('Sent from')) return true;
  if (sk.includes('Reply to:')) return true;
  // Try sample substitutions for placeholders (digits, plural s, empty).
  const slots = sk.split('{}').length - 1;
  const fill = (vals) => {
    let i = 0;
    return sk.replace(/\{\}/g, () => vals[i++] ?? '1');
  };
  const tries = [];
  if (slots <= 4) {
    const choices = ['1', '', 's'];
    const build = (prefix, depth) => {
      if (depth === slots) { tries.push(prefix); return; }
      for (const c of choices) build([...prefix, c], depth + 1);
    };
    build([], 0);
  } else {
    tries.push(Array(slots).fill('1'));
  }
  return tries.some((vals) => covered(fill(vals)));
}

const FILES = [
  'src/App.tsx',
  ...fs.readdirSync(path.join(ROOT, 'src/components')).filter((f) => f.endsWith('.tsx')).map((f) => `src/components/${f}`),
  ...fs.readdirSync(path.join(ROOT, 'src/tools')).filter((f) => f.endsWith('.tsx')).map((f) => `src/tools/${f}`),
  'src/lib/hub.tsx',
];

let missStatic = 0;
let missDynamic = 0;
const dataFailures = [];
for (const file of FILES) {
  const { statics, dynamics } = collectCandidates(file, dataFailures);
  const badS = [...statics.entries()].filter(([text]) => !covered(text));
  const badD = [...dynamics.entries()].filter(([sk]) => !dynamicCovered(sk));
  if (badS.length || badD.length) {
    console.log(`\n== ${file} ==`);
    for (const [text, line] of badS) { console.log(`  [${line}] S ${JSON.stringify(text)}`); missStatic += 1; }
    for (const [sk, line] of badD) { console.log(`  [${line}] D ${JSON.stringify(sk)}`); missDynamic += 1; }
  }
}
if (dataFailures.length) {
  console.log('\n== DATA COMPLETENESS ==');
  for (const f of dataFailures) console.log(`  ${f}`);
}
console.log(`\nTOTAL uncovered: ${missStatic} static, ${missDynamic} dynamic, ${dataFailures.length} data failures`);
process.exit(missStatic + missDynamic + dataFailures.length === 0 ? 0 : 1);
