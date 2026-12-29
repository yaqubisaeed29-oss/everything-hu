#!/usr/bin/env node
// Reproducible logic tests for the tool implementations (tools 41-100) plus
// registration-integrity checks. Pure helper functions are extracted from the
// TSX sources with the TypeScript AST, transpiled with esbuild, and exercised
// in Node. No browser, network, or extra packages are required.
// Run: npm test   (or: node scripts/test-tools.mjs)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { transformSync } from 'esbuild';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

let pass = 0;
let fail = 0;
function check(name, cond, extra = '') {
  if (cond) { pass += 1; return; }
  fail += 1;
  console.log(`FAIL: ${name}${extra ? ` — ${extra}` : ''}`);
}
const eq = (name, actual, expected) =>
  check(name, JSON.stringify(actual) === JSON.stringify(expected), `got ${JSON.stringify(actual)}, want ${JSON.stringify(expected)}`);

// Extract top-level functions/constants by name from a TSX file, following
// same-file dependencies, then transpile and evaluate them in isolation.
function loadHelpers(relFile, wanted) {
  const src = read(relFile);
  const sf = ts.createSourceFile(relFile, src, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const decls = new Map();
  let order = 0;
  for (const stmt of sf.statements) {
    if (ts.isFunctionDeclaration(stmt) && stmt.name) {
      decls.set(stmt.name.text, { text: stmt.getText(sf), order: order++ });
    } else if (ts.isVariableStatement(stmt)) {
      for (const d of stmt.declarationList.declarations) {
        if (ts.isIdentifier(d.name) && d.initializer) {
          // Whole statement text (keeps the leading const/let keyword).
          decls.set(d.name.text, { text: stmt.getText(sf), order: order++ });
        }
      }
    }
  }
  const needed = new Set();
  const queue = [...wanted];
  while (queue.length) {
    const name = queue.pop();
    if (needed.has(name)) continue;
    const decl = decls.get(name);
    if (!decl) { check(`extract ${name} from ${relFile}`, false, 'not found'); continue; }
    needed.add(name);
    for (const word of decl.text.match(/[A-Za-z_$][\w$]*/g) || []) {
      if (decls.has(word) && !needed.has(word)) queue.push(word);
    }
  }
  const seenTexts = new Set();
  const parts = [...needed]
    .map((n) => decls.get(n))
    .sort((a, b) => a.order - b.order)
    .map((d) => d.text.replace(/^\s*export\s+/, ''))
    .filter((t) => (seenTexts.has(t) ? false : (seenTexts.add(t), true)));
  const code = transformSync(parts.join('\n'), { loader: 'ts' }).code;
  const factory = new Function(`${code}\nreturn { ${wanted.join(', ')} };`);
  return factory();
}

/* ---------------- DeveloperTools (61-70) ---------------- */
{
  const h = loadHelpers('src/tools/DeveloperTools.tsx', [
    'formatHtml', 'formatCss', 'formatJs', 'bytesToBase64', 'base64ToBytes',
    'decodeJwtPart', 'claimValue', 'uuidV4', 'uuidV7', 'parseHexColor', 'luminance', 'normalizeHex',
  ]);

  eq('formatHtml indents nesting',
    h.formatHtml('<div><p>Hello</p></div>').text,
    '<div>\n  <p>\n    Hello\n  </p>\n</div>');
  eq('formatHtml void tags produce no warnings', h.formatHtml('<br><img src="x">').warnings, []);
  check('formatHtml reports mismatched close',
    h.formatHtml('<div></span>').warnings[0]?.startsWith('Mismatched closing tag </span>') === true);
  check('formatHtml reports unclosed tags',
    h.formatHtml('<div><p>x').warnings.some((w) => w.startsWith('Unclosed tags:')) === true);
  check('formatHtml keeps script body verbatim',
    h.formatHtml('<script>let   a = 1;</script>').text.includes('let   a = 1;') === true);

  eq('formatCss basic', h.formatCss('a{color:red;margin:0}'), 'a {\n  color: red;\n  margin: 0\n}');
  check('formatCss keeps comments', h.formatCss('/* hi */a{color:red}').startsWith('/* hi */') === true);

  eq('formatJs keeps braces inside strings', h.formatJs('const s="}";'), 'const s="}";');
  check('formatJs indents blocks', h.formatJs('function hi(){console.log(1);}').includes('  console.log(1);') === true);

  const utf8 = new TextEncoder().encode('سلام 🙂');
  const b64 = h.bytesToBase64(utf8);
  eq('base64 roundtrip (unicode)', new TextDecoder().decode(h.base64ToBytes(b64)), 'سلام 🙂');
  eq('base64 unpadded decode', new TextDecoder().decode(h.base64ToBytes('aGVsbG8')), 'hello');

  const b64url = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const token = `${b64url({ alg: 'HS256', typ: 'JWT' })}.${b64url({ sub: '42', exp: 1000000000 })}.sig`;
  const parts = token.split('.');
  eq('jwt header alg', h.decodeJwtPart(parts[0]).alg, 'HS256');
  eq('jwt payload sub', h.decodeJwtPart(parts[1]).sub, '42');
  const now = Date.now();
  eq('jwt expired claim', h.claimValue('exp', 1000000000, now).note, 'expired');
  eq('jwt valid claim', h.claimValue('exp', Math.floor(now / 1000) + 3600, now).note, 'still valid');
  eq('jwt iat claim', h.claimValue('iat', Math.floor(now / 1000), now).note, 'issued at');

  const v4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
  check('uuidV4 format', v4.test(h.uuidV4()) === true);
  const many = new Set(Array.from({ length: 200 }, () => h.uuidV4()));
  check('uuidV4 uniqueness (200)', many.size === 200);
  const v7at = h.uuidV7(1700000000000);
  const timeHex = Math.floor(1700000000000).toString(16).padStart(12, '0').slice(-12);
  check('uuidV7 format+timestamp', /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab]/.test(v7at) && v7at.replace(/-/g, '').startsWith(timeHex) === true, v7at);

  eq('parseHexColor #abc', h.parseHexColor('#abc'), [170, 187, 204]);
  eq('parseHexColor #aabbccdd drops alpha', h.parseHexColor('#aabbccdd'), [170, 187, 204]);
  eq('parseHexColor invalid', h.parseHexColor('#12345'), null);
  const ratio = (h.luminance([255, 255, 255]) + 0.05) / (h.luminance([0, 0, 0]) + 0.05);
  check('contrast black/white = 21', Math.abs(ratio - 21) < 1e-9, String(ratio));
  eq('normalizeHex expands', h.normalizeHex('#ABC'), '#aabbcc');
  eq('normalizeHex invalid passthrough', h.normalizeHex('nope'), 'nope');
}

/* ---------------- AdvancedTextTools (41-50) ---------------- */
{
  const h = loadHelpers('src/tools/AdvancedTextTools.tsx', [
    'scriptOf', 'tokenizeForDiff', 'diffTokens', 'MORSE', 'MORSE_REVERSE',
  ]);
  eq('scriptOf Basic Latin', h.scriptOf(0x41, 'A'), 'Basic Latin');
  eq('scriptOf Digit', h.scriptOf(0x35, '5'), 'Digit (ASCII)');
  eq('scriptOf Space', h.scriptOf(0x20, ' '), 'Space');
  eq('scriptOf Arabic/Persian', h.scriptOf(0x627, 'ب'), 'Arabic / Persian');
  eq('scriptOf Cyrillic', h.scriptOf(0x444, 'Д'), 'Cyrillic');
  eq('scriptOf CJK', h.scriptOf(0x4e2d, '中'), 'CJK');
  eq('scriptOf Japanese', h.scriptOf(0x3042, 'あ'), 'Japanese');
  eq('scriptOf Korean', h.scriptOf(0xd55c, '한'), 'Korean');
  eq('scriptOf Symbol/Emoji', h.scriptOf(0x1f642, '🙂'), 'Symbol / Emoji');
  eq('scriptOf Other', h.scriptOf(0xe01, 'ก'), 'Other');

  eq('tokenizeForDiff keeps whitespace tokens', h.tokenizeForDiff('a b  c'), ['a', ' ', 'b', '  ', 'c']);
  const parts = h.diffTokens(['the', ' ', 'cat'], ['the', ' ', 'dog']);
  eq('diffTokens types', parts.map((p) => p.type), ['same', 'del', 'add']);
  eq('diffTokens text', parts.map((p) => p.text), ['the ', 'cat', 'dog']);

  const codes = Object.values(h.MORSE);
  check('morse codes unique', new Set(codes).size === codes.length);
  eq('morse A', h.MORSE.A, '.-');
  eq('morse 0', h.MORSE['0'], '-----');
  eq('morse reverse SOS', h.MORSE_REVERSE['...---...'.match(/.{1,3}/g).join(' ')], undefined); // sanity: no such key with spaces
  eq('morse reverse S', h.MORSE_REVERSE['...'], 'S');
}

/* ---------------- AdvancedEducationTools (81-90) ---------------- */
{
  const h = loadHelpers('src/tools/AdvancedEducationTools.tsx', [
    'parseNumberToken', 'parseSide', 'gcd', 'simplifyFraction', 'isPrimeBig', 'factorize',
    'sievePi', 'convertBase', 'toScientific', 'engineeringNotation', 'niceNumber', 'ELEMENTS',
  ]);
  eq('parseNumberToken fraction', h.parseNumberToken('1/2'), 0.5);
  eq('parseNumberToken negative fraction', h.parseNumberToken('-3/4'), -0.75);
  eq('parseNumberToken decimal', h.parseNumberToken('2.5'), 2.5);
  eq('parseNumberToken rejects junk', h.parseNumberToken('x'), null);
  eq('parseNumberToken rejects /0', h.parseNumberToken('1/0'), null);

  const poly = { a: 0, b: 0, c: 0 };
  h.parseSide('2x^2+3x-5', poly);
  eq('parseSide quadratic', poly, { a: 2, b: 3, c: -5 });
  const poly2 = { a: 0, b: 0, c: 0 };
  h.parseSide('-x+7', poly2);
  eq('parseSide implicit coef', poly2, { a: 0, b: -1, c: 7 });

  eq('gcd', h.gcd(12, 18), 6);
  eq('simplifyFraction', h.simplifyFraction(12, 18), { n: 2, d: 3 });
  eq('simplifyFraction sign to numerator', h.simplifyFraction(2, -4), { n: -1, d: 2 });
  eq('simplifyFraction zero denominator', h.simplifyFraction(1, 0), null);

  eq('97 is prime', h.isPrimeBig(97n), true);
  eq('91 is composite', h.isPrimeBig(91n), false);
  eq('2 is prime', h.isPrimeBig(2n), true);
  eq('1 is not prime', h.isPrimeBig(1n), false);
  eq('2^61-1 is prime (Mersenne)', h.isPrimeBig(2305843009213693951n), true);
  eq('factorize 91', h.factorize(91n).map(String).sort(), ['13', '7']);
  eq('factorize prime', h.factorize(97n).map(String), ['97']);

  eq('pi(100)', h.sievePi(100), 25);
  eq('pi(10)', h.sievePi(10), 4);
  eq('pi(0)', h.sievePi(0), 0);

  eq('convertBase 255 dec->bin', h.convertBase('255', 10, 2), '11111111');
  eq('convertBase FF hex->dec', h.convertBase('FF', 16, 10), '255');
  eq('convertBase fraction 0.5 dec->bin', h.convertBase('0.5', 10, 2), '0.1');
  eq('convertBase negative', h.convertBase('-12', 10, 16), '-c');
  eq('convertBase rejects digit >= base', h.convertBase('2', 2, 10), null);
  eq('convertBase base36 zz', h.convertBase('zz', 36, 10), '1295');

  eq('toScientific large', h.toScientific('4500000').text, '4.5 × 10^6');
  eq('toScientific small', h.toScientific('0.0000452').text, '4.52 × 10^-5');
  eq('toScientific 1000', h.toScientific('1000').text, '1 × 10^3');
  eq('toScientific negative', h.toScientific('-0.5').text, '-5 × 10^-1');
  eq('toScientific zero', h.toScientific('0').text, '0');
  eq('toScientific junk', h.toScientific('abc'), null);

  eq('engineering 4.5e6', h.engineeringNotation(6, '4.5'), '4.5 × 10^6');
  eq('engineering 4.52e5', h.engineeringNotation(5, '4.52'), '452 × 10^3');
  eq('engineering 4.52e-5', h.engineeringNotation(-5, '4.52'), '45.2 × 10^-6');

  eq('niceNumber large', h.niceNumber(1500), '1500');
  eq('niceNumber decimal', h.niceNumber(1.2345), '1.23');

  eq('periodic table has 118 elements', h.ELEMENTS.length, 118);
  eq('atomic numbers sequential 1..118', h.ELEMENTS.map((e) => e[0]), Array.from({ length: 118 }, (_, i) => i + 1));
  check('element symbols unique', new Set(h.ELEMENTS.map((e) => e[1])).size === 118);
}

/* ---------------- AdvancedEverydayTools (91-100) ---------------- */
{
  const h = loadHelpers('src/tools/AdvancedEverydayTools.tsx', [
    'intlParts', 'buildCalendar', 'zoneOffsetMs', 'offsetLabel', 'CODE39', 'CODE39_VALUES', 'CODE39_ALPHABET',
  ]);
  eq('intlParts fa-IR Jalali', h.intlParts('fa-IR', new Date(Date.UTC(2024, 0, 1))), { year: 1402, month: 10 });
  eq('Feb 2024 has 29 days', h.buildCalendar('en-US', { year: 2024, month: 2 }).count, 29);
  eq('Feb 2023 has 28 days', h.buildCalendar('en-US', { year: 2023, month: 2 }).count, 28);
  eq('Esfand 1403 (leap) has 30 days', h.buildCalendar('fa-IR', { year: 1403, month: 12 }).count, 30);
  eq('Esfand 1402 has 29 days', h.buildCalendar('fa-IR', { year: 1402, month: 12 }).count, 29);

  const winter = Date.UTC(2024, 0, 15, 12);
  eq('Tehran winter offset +3:30', h.zoneOffsetMs('Asia/Tehran', winter), 3.5 * 3600 * 1000);
  eq('Tehran summer offset +3:30 (no DST)', h.zoneOffsetMs('Asia/Tehran', Date.UTC(2024, 6, 15, 12)), 3.5 * 3600 * 1000);
  eq('UTC offset 0', h.zoneOffsetMs('UTC', winter), 0);
  eq('offsetLabel Tehran', h.offsetLabel('Asia/Tehran', winter), 'UTC+3:30');

  const patterns = Object.values(h.CODE39);
  check('code39 has 40 symbols', patterns.length === 40, String(patterns.length));
  check('code39 patterns are 9-bit', patterns.every((p) => /^[01]{9}$/.test(p)));
  check('code39 patterns unique', new Set(patterns).size === patterns.length);
  eq('code39 value A=10', h.CODE39_VALUES.A, 10);
  eq('code39 value space=38', h.CODE39_VALUES[' '], 38);
  eq('code39 mod43 alphabet length 39', h.CODE39_ALPHABET.length, 39);
}

/* ---------------- AdvancedProductivityTools (71-80) ---------------- */
{
  const h = loadHelpers('src/tools/AdvancedProductivityTools.tsx', [
    'escapeHtml', 'meetingMarkdown', 'dateISOOffset', 'habitStreak', 'resumePlainText',
  ]);
  eq('escapeHtml escapes all five', h.escapeHtml('<a href="x">&\''), '&lt;a href=&quot;x&quot;&gt;&amp;&#39;');
  check('meetingMarkdown EN', h.meetingMarkdown({ id: '1', title: 'Sync', date: '2026-01-01', attendees: 'A, B', agenda: 'Plan', decisions: '', actions: '' }, 'en').includes('# Meeting: Sync'));
  check('meetingMarkdown FA', h.meetingMarkdown({ id: '1', title: 'Sync', date: '2026-01-01', attendees: '', agenda: 'Plan', decisions: '', actions: '' }, 'fa').includes('## دستور جلسه'));

  const iso = h.dateISOOffset(0);
  check('dateISOOffset format', /^\d{4}-\d{2}-\d{2}$/.test(iso) === true, iso);
  const days = {};
  days[h.dateISOOffset(0)] = true; days[h.dateISOOffset(-1)] = true; days[h.dateISOOffset(-2)] = true;
  eq('habitStreak 3 with today done', h.habitStreak({ id: '1', name: 'x', color: '#000', createdAt: iso, days }), 3);
  const days2 = { ...days }; delete days2[h.dateISOOffset(0)];
  eq('habitStreak survives unchecked today', h.habitStreak({ id: '1', name: 'x', color: '#000', createdAt: iso, days: days2 }), 2);

  const resume = h.resumePlainText({
    name: 'Sara Ahmadi', title: '', email: 's@x.ir', phone: '', location: '', website: '', summary: '',
    jobs: [{ id: '1', role: 'Dev', company: 'ACME', period: '2024', desc: 'Built things' }],
    edus: [], skills: 'React, TypeScript',
  });
  check('resumePlainText sections', resume.includes('Sara Ahmadi') && resume.includes('EXPERIENCE') && resume.includes('React · TypeScript'));
}

/* ---------------- AdvancedImageTools (51-60) ---------------- */
{
  const h = loadHelpers('src/tools/AdvancedImageTools.tsx', [
    'sniffImageType', 'anchorFor', 'traceRoundRect', 'parsePngText', 'parseJpegExif', 'bytesToBase64',
  ]);
  eq('sniff png', h.sniffImageType(new Uint8Array([0x89, 0x50])), 'image/png');
  eq('sniff jpeg', h.sniffImageType(new Uint8Array([0xff, 0xd8])), 'image/jpeg');
  eq('sniff gif', h.sniffImageType(new Uint8Array([0x47, 0x49])), 'image/gif');
  eq('sniff webp', h.sniffImageType(new Uint8Array([0x52, 0x49, 0, 0, 0, 0, 0, 0, 0x57])), 'image/webp');
  eq('sniff svg', h.sniffImageType(new Uint8Array([0x3c])), 'image/svg+xml');
  eq('sniff unknown', h.sniffImageType(new Uint8Array([0x00])), 'application/octet-stream');
  eq('image base64 hello', h.bytesToBase64(new TextEncoder().encode('hello')), 'aGVsbG8=');

  eq('anchor bottom-right', h.anchorFor('bottom-right', 100, 100, 20, 10, 5), [75, 85]);
  eq('anchor top-left', h.anchorFor('top-left', 100, 100, 20, 10, 5), [5, 5]);
  eq('anchor center', h.anchorFor('center', 100, 100, 20, 10, 5), [40, 45]);

  let arcCalls = 0;
  const mockCtx = { beginPath() {}, moveTo() {}, lineTo() {}, arcTo() { arcCalls += 1; }, closePath() {} };
  h.traceRoundRect(mockCtx, 0, 0, 100, 50, 10);
  eq('traceRoundRect fallback uses arcTo x4', arcCalls, 4);

  // Build a minimal PNG: signature + IHDR (800x600) + tEXt + IEND.
  const chunk = (type, data) => {
    const out = new Uint8Array(12 + data.length);
    const dv = new DataView(out.buffer);
    dv.setUint32(0, data.length);
    out.set(new TextEncoder().encode(type), 4);
    out.set(data, 8);
    return out;
  };
  const ihdr = new Uint8Array(13);
  new DataView(ihdr.buffer).setUint32(0, 800); new DataView(ihdr.buffer).setUint32(4, 600);
  const textData = new Uint8Array([...new TextEncoder().encode('Title'), 0, ...new TextEncoder().encode('My Photo')]);
  const pngParts = [new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ihdr), chunk('tEXt', textData), chunk('IEND', new Uint8Array(0))];
  const pngBuf = new Uint8Array(pngParts.reduce((s, p) => s + p.length, 0));
  let off = 0; for (const p of pngParts) { pngBuf.set(p, off); off += p.length; }
  const pngRows = h.parsePngText(pngBuf.buffer);
  check('parsePngText reads IHDR', pngRows.some((r) => r.label === 'PNG width' && r.value === '800'));
  check('parsePngText reads tEXt', pngRows.some((r) => r.label === 'Title' && r.value === 'My Photo'), JSON.stringify(pngRows));

  // Build a minimal JPEG with an EXIF APP1 segment (Make = "Canon").
  const tiff = new Uint8Array(8 + 2 + 12 + 4 + 6);
  const tv = new DataView(tiff.buffer);
  tiff.set(new TextEncoder().encode('II'), 0);
  tv.setUint16(2, 42, true);
  tv.setUint32(4, 8, true);
  tv.setUint16(8, 1, true);
  tv.setUint16(10, 0x010f, true); // Make
  tv.setUint16(12, 2, true); // ASCII
  tv.setUint32(14, 6, true); // count
  tv.setUint32(18, 26, true); // offset of string (8+2+12+4)
  tv.setUint32(22, 0, true); // next IFD
  tiff.set(new TextEncoder().encode('Canon\0'), 26);
  const app1 = new Uint8Array(2 + 2 + 2 + 6 + tiff.length);
  app1.set([0xff, 0xd8], 0);
  app1.set([0xff, 0xe1], 2);
  new DataView(app1.buffer).setUint16(4, 2 + 6 + tiff.length);
  app1.set(new TextEncoder().encode('Exif\0\0'), 6);
  app1.set(tiff, 12);
  const exifRows = h.parseJpegExif(app1.buffer);
  check('parseJpegExif reads Camera make', exifRows.some((r) => r.label === 'Camera make' && r.value === 'Canon'), JSON.stringify(exifRows));
  eq('parseJpegExif garbage returns []', h.parseJpegExif(new ArrayBuffer(4)), []);
}

/* ---------------- Registration integrity ---------------- */
{
  const toolsSrc = read('src/lib/tools.ts');
  const block = toolsSrc.match(/export const tools: ToolMeta\[\] = \[([\s\S]*?)\];/)?.[1] || '';
  const ids = [...block.matchAll(/id:\s*'([^']+)'/g)].map((m) => m[1]);
  eq('exactly 100 tools registered', ids.length, 100);
  eq('tool ids are unique', new Set(ids).size, 100);

  const workspace = read('src/components/ToolWorkspace.tsx');
  const unmapped = ids.filter((id) => !workspace.includes(id));
  eq('every tool mapped in ToolWorkspace', unmapped, []);
  const lazyCount = (workspace.match(/lazy\(\(\) => import\(/g) || []).length;
  check('100 lazy imports in ToolWorkspace', lazyCount === 100, String(lazyCount));

  const persian = read('src/lib/persian.ts');
  // persian.ts keys are bare identifiers for simple ids (notes:) and quoted otherwise ('word-counter':)
  const hasFaKey = (id) => new RegExp(`(^|[^\\w-])${id.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&')}['"]?\\s*:`).test(persian);
  const missingFa = ids.filter((id) => !hasFaKey(id));
  eq('every tool has Persian metadata', missingFa, []);
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail === 0 ? 0 : 1);
