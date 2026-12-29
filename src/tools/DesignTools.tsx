import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, Download, Eye, Layers, Lock, Monitor, Palette, Plus, Shuffle, Smartphone, Tablet, Trash2, Upload, Laptop, Image as ImageIcon } from 'lucide-react';
import { Button, CopyButton, Field, Input, Notice, Panel, Select } from '../components/ui';
import { canvasToBlob, downloadBlob } from '../lib/utils';

function rgbToHex(r: number, g: number, b: number) {
  return '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
}
function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean.padEnd(6, '0');
  return [parseInt(full.slice(0, 2), 16) || 0, parseInt(full.slice(2, 4), 16) || 0, parseInt(full.slice(4, 6), 16) || 0];
}
function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255, gn = g / 255, bn = b / 255;
  const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn);
  let h = 0, s = 0; const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn: h = ((gn - bn) / d + (gn < bn ? 6 : 0)) / 6; break;
      case gn: h = ((bn - rn) / d + 2) / 6; break;
      case bn: h = ((rn - gn) / d + 4) / 6; break;
    }
  }
  return [Math.round(h * 360), Math.round(s * 100), Math.round(l * 100)];
}
function hslToHex(h: number, s: number, l: number) {
  const sn = s / 100, ln = l / 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = sn * Math.min(ln, 1 - ln);
  const f = (n: number) => ln - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return rgbToHex(255 * f(0), 255 * f(8), 255 * f(4));
}

const MAX_IMAGE_BYTES = 25 * 1024 * 1024;
const tooLargeImage = (file: File) => file.size > MAX_IMAGE_BYTES;

// ctx.roundRect is unavailable in some older browsers; fall back to arcTo.
function traceRoundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') { ctx.roundRect(x, y, w, h, radius); return; }
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y); ctx.arcTo(x + w, y, x + w, y + radius, radius);
  ctx.lineTo(x + w, y + h - radius); ctx.arcTo(x + w, y + h, x + w - radius, y + h, radius);
  ctx.lineTo(x + radius, y + h); ctx.arcTo(x, y + h, x, y + h - radius, radius);
  ctx.lineTo(x, y + radius); ctx.arcTo(x, y, x + radius, y, radius);
  ctx.closePath();
}

/* Tool 30 — Background Remover (honest client-side color-key/thresholding) */
export function BackgroundRemover() {
  const [srcUrl, setSrcUrl] = useState('');
  const [outUrl, setOutUrl] = useState('');
  const [targetHex, setTargetHex] = useState('#ffffff');
  const [tolerance, setTolerance] = useState(40);
  const [feather, setFeather] = useState(12);
  const [processing, setProcessing] = useState(false);
  const [showOriginal, setShowOriginal] = useState(false);
  const [error, setError] = useState('');
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => () => { if (srcUrl) URL.revokeObjectURL(srcUrl); }, [srcUrl]);

  const onFile = (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) { setError('Please upload a valid image file (PNG, JPG, WebP).'); return; }
    if (tooLargeImage(file)) { setError('This image is too large. Choose one smaller than 25 MB.'); return; }
    setError('');
    if (srcUrl) URL.revokeObjectURL(srcUrl);
    const url = URL.createObjectURL(file);
    setSrcUrl(url);
    setOutUrl('');
    const img = new Image();
    img.onload = () => {
      imgRef.current = img;
      // Sample top-left pixel as default background color
      const c = document.createElement('canvas');
      c.width = 1; c.height = 1;
      const ctx = c.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0, 1, 1);
        const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
        setTargetHex(rgbToHex(r, g, b));
      }
    };
    img.src = url;
  };

  const process = () => {
    const img = imgRef.current;
    if (!img) return;
    setProcessing(true);
    setError('');
    window.setTimeout(() => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas unavailable');
        ctx.drawImage(img, 0, 0);
        const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const d = data.data;
        const [tr, tg, tb] = hexToRgb(targetHex);
        const tol = tolerance * 2.55;
        const soft = feather * 2.55;
        for (let i = 0; i < d.length; i += 4) {
          const dist = Math.hypot(d[i] - tr, d[i + 1] - tg, d[i + 2] - tb);
          if (dist <= tol) {
            d[i + 3] = 0;
          } else if (soft > 0 && dist < tol + soft) {
            d[i + 3] = Math.round(((dist - tol) / soft) * d[i + 3]);
          }
        }
        ctx.putImageData(data, 0, 0);
        setOutUrl(canvas.toDataURL('image/png'));
      } catch {
        setError('Could not process this image. Try a smaller file.');
      } finally {
        setProcessing(false);
      }
    }, 20);
  };

  const download = () => {
    if (!outUrl) return;
    const a = document.createElement('a');
    a.href = outUrl; a.download = 'everything-hub-nobg.png';
    document.body.appendChild(a); a.click(); a.remove();
  };

  return (
    <div className="space-y-5">
      <Notice tone="info">
        Runs <strong>100% locally in your browser</strong> using color-distance transparency (best for solid or studio backgrounds). It does <strong>not</strong> upload your image or run a remote AI model.
      </Notice>
      <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
        <Panel className="space-y-4">
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 p-6 text-center transition hover:border-indigo-400 dark:border-white/15">
            <Upload className="h-7 w-7 text-indigo-500" />
            <span className="mt-2 text-sm font-semibold dark:text-white">Upload an image</span>
            <span className="mt-1 text-xs text-slate-400">PNG, JPG, or WebP</span>
            <input type="file" accept="image/*" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
          </label>
          <Field label="Background color to remove">
            <div className="flex items-center gap-2">
              <input type="color" value={targetHex} onChange={(e) => setTargetHex(e.target.value)} className="h-10 w-12 cursor-pointer rounded-lg border border-slate-200 bg-transparent p-1 dark:border-white/15" />
              <Input value={targetHex} onChange={(e) => setTargetHex(e.target.value)} />
            </div>
          </Field>
          <Field label={`Tolerance (${tolerance})`}>
            <input type="range" min={5} max={90} value={tolerance} onChange={(e) => setTolerance(Number(e.target.value))} className="w-full accent-indigo-600" />
          </Field>
          <Field label={`Edge softness (${feather})`}>
            <input type="range" min={0} max={40} value={feather} onChange={(e) => setFeather(Number(e.target.value))} className="w-full accent-indigo-600" />
          </Field>
          <Button onClick={process} disabled={!srcUrl || processing} className="w-full">
            {processing ? 'Processing…' : 'Remove Background'}
          </Button>
          {outUrl && (
            <div className="flex gap-2">
              <Button variant="secondary" onClick={() => setShowOriginal((v) => !v)} className="flex-1"><Eye className="h-4 w-4" /> {showOriginal ? 'Show Result' : 'Show Original'}</Button>
              <Button variant="ghost" onClick={download}><Download className="h-4 w-4" /> PNG</Button>
            </div>
          )}
          {error && <Notice tone="error">{error}</Notice>}
        </Panel>
        <Panel className="flex min-h-[380px] items-center justify-center bg-[repeating-conic-gradient(#e2e8f0_0%_25%,#ffffff_0%_50%)] bg-[length:20px_20px] dark:bg-[repeating-conic-gradient(#1e293b_0%_25%,#0f172a_0%_50%)]">
          {srcUrl ? (
            <img src={showOriginal || !outUrl ? srcUrl : outUrl} alt="Background removal preview" className="max-h-[480px] max-w-full rounded-xl object-contain" />
          ) : (
            <div className="rounded-2xl bg-white/90 px-6 py-5 text-center dark:bg-slate-900/90">
              <ImageIcon className="mx-auto h-9 w-9 text-slate-400" />
              <p className="mt-2 text-sm font-medium text-slate-600 dark:text-slate-300">Upload an image to preview and remove its background.</p>
            </div>
          )}
        </Panel>
      </div>
    </div>
  );
}

/* Tool 31 — Color Palette Generator */
export function ColorPaletteGenerator() {
  const [colors, setColors] = useState<string[]>(['#4f46e5', '#06b6d4', '#10b981', '#f59e0b', '#ec4899']);
  const [locked, setLocked] = useState<boolean[]>([false, false, false, false, false]);
  const [harmony, setHarmony] = useState<'random' | 'analogous' | 'complementary' | 'triadic' | 'mono'>('analogous');
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const [fileError, setFileError] = useState('');

  const generate = () => {
    const baseHue = Math.floor(Math.random() * 360);
    setColors((prev) =>
      prev.map((hex, i) => {
        if (locked[i]) return hex;
        if (harmony === 'analogous') return hslToHex((baseHue + i * 28) % 360, 72, 52);
        if (harmony === 'complementary') return hslToHex((baseHue + (i % 2 === 0 ? 0 : 180) + i * 8) % 360, 70, 48 + (i % 3) * 8);
        if (harmony === 'triadic') return hslToHex((baseHue + (i % 3) * 120) % 360, 74, 52 + (i > 2 ? 12 : 0));
        if (harmony === 'mono') return hslToHex(baseHue, 68, 28 + i * 14);
        return hslToHex(Math.floor(Math.random() * 360), 65 + Math.floor(Math.random() * 25), 42 + Math.floor(Math.random() * 28));
      }),
    );
  };

  const extractFromImage = (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) { setFileError('Please choose a valid image file.'); return; }
    if (tooLargeImage(file)) { setFileError('This image is too large. Choose one smaller than 25 MB.'); return; }
    setFileError('');
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = 40; c.height = 40;
      const ctx = c.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0, 40, 40);
        const data = ctx.getImageData(0, 0, 40, 40).data;
        const buckets = new Map<string, number>();
        for (let i = 0; i < data.length; i += 4) {
          if (data[i + 3] < 128) continue;
          const r = Math.round(data[i] / 32) * 32;
          const g = Math.round(data[i + 1] / 32) * 32;
          const b = Math.round(data[i + 2] / 32) * 32;
          const hex = rgbToHex(r, g, b);
          buckets.set(hex, (buckets.get(hex) || 0) + 1);
        }
        const top = [...buckets.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([h]) => h);
        if (top.length) setColors((prev) => prev.map((old, idx) => (locked[idx] ? old : top[idx] || old)));
      }
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  const copyColor = async (hex: string, i: number) => {
    try { await navigator.clipboard.writeText(hex); }
    catch {
      const area = document.createElement('textarea');
      area.value = hex; area.style.position = 'fixed'; area.style.opacity = '0';
      document.body.appendChild(area); area.select(); document.execCommand('copy'); area.remove();
    }
    setCopiedIdx(i); window.setTimeout(() => setCopiedIdx(null), 1200);
  };

  const cssVars = `:root {\n${colors.map((c, i) => `  --color-${i + 1}: ${c};`).join('\n')}\n}`;

  const exportPng = () => {
    const c = document.createElement('canvas');
    c.width = 1000; c.height = 300;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    colors.forEach((hex, i) => {
      ctx.fillStyle = hex;
      ctx.fillRect(i * 200, 0, 200, 300);
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(i * 200, 240, 200, 60);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 20px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(hex.toUpperCase(), i * 200 + 100, 277);
    });
    c.toBlob((blob) => blob && downloadBlob(blob, 'everything-hub-palette.png'));
  };

  return (
    <div className="space-y-5">
      {fileError && <Notice tone="error">{fileError}</Notice>}
      <Panel className="flex flex-wrap items-end gap-3">
        <Field label="Harmony rule">
          <Select value={harmony} onChange={(e) => setHarmony(e.target.value as typeof harmony)}>
            <option value="analogous">Analogous</option>
            <option value="complementary">Complementary</option>
            <option value="triadic">Triadic</option>
            <option value="mono">Monochromatic</option>
            <option value="random">Random</option>
          </Select>
        </Field>
        <Button onClick={generate}><Shuffle className="h-4 w-4" /> Generate</Button>
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-white/15 dark:text-slate-200 dark:hover:bg-white/[.06]">
          <Upload className="h-4 w-4" /> Extract from image
          <input type="file" accept="image/*" className="hidden" onChange={(e) => extractFromImage(e.target.files?.[0])} />
        </label>
        <Button variant="secondary" onClick={exportPng}><Download className="h-4 w-4" /> Export PNG</Button>
      </Panel>
      <div className="grid gap-3 sm:grid-cols-5">
        {colors.map((hex, i) => {
          const [r, g, b] = hexToRgb(hex);
          const [h, s, l] = rgbToHsl(r, g, b);
          return (
            <div key={i} className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-white/10 dark:bg-white/[.03]">
              <div className="flex h-36 items-start justify-end p-2.5" style={{ backgroundColor: hex }}>
                <button onClick={() => setLocked((prev) => prev.map((v, idx) => (idx === i ? !v : v)))} className="rounded-lg bg-black/40 p-1.5 text-white backdrop-blur hover:bg-black/60" title={locked[i] ? 'Unlock color' : 'Lock color'}>
                  <Lock className={`h-3.5 w-3.5 ${locked[i] ? 'opacity-100' : 'opacity-50'}`} />
                </button>
              </div>
              <div className="space-y-1.5 p-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold uppercase dark:text-white">{hex}</span>
                  <button onClick={() => void copyColor(hex, i)} className="text-indigo-600 dark:text-indigo-400" aria-label="Copy">
                    {copiedIdx === i ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  </button>
                </div>
                <p className="font-mono text-[11px] text-slate-400">rgb({r}, {g}, {b})</p>
                <p className="font-mono text-[11px] text-slate-400">hsl({h}, {s}%, {l}%)</p>
              </div>
            </div>
          );
        })}
      </div>
      <Panel>
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold dark:text-white">CSS Variables</h3>
          <CopyButton text={cssVars} />
        </div>
        <pre className="mt-3 overflow-x-auto rounded-xl bg-slate-950 p-4 font-mono text-xs text-indigo-200">{cssVars}</pre>
      </Panel>
    </div>
  );
}

/* Tool 32 — Screenshot Mockup Generator */
export function ScreenshotMockup() {
  const [imgUrl, setImgUrl] = useState('');
  const [device, setDevice] = useState<'laptop' | 'desktop' | 'tablet' | 'phone'>('laptop');
  const [bg, setBg] = useState('linear-gradient(135deg, #4f46e5 0%, #06b6d4 100%)');
  const [padding, setPadding] = useState(48);
  const [radius, setRadius] = useState(14);
  const [shadow, setShadow] = useState(30);
  const [fileError, setFileError] = useState('');
  const previewRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => () => { if (imgUrl) URL.revokeObjectURL(imgUrl); }, [imgUrl]);

  const onFile = (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) { setFileError('Please choose a valid image file.'); return; }
    if (tooLargeImage(file)) { setFileError('This image is too large. Choose one smaller than 25 MB.'); return; }
    setFileError('');
    if (imgUrl) URL.revokeObjectURL(imgUrl);
    setImgUrl(URL.createObjectURL(file));
  };

  const exportPng = () => {
    const c = document.createElement('canvas');
    c.width = 1400; c.height = 900;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const g = ctx.createLinearGradient(0, 0, c.width, c.height);
    if (bg.includes('#4f46e5')) { g.addColorStop(0, '#4f46e5'); g.addColorStop(1, '#06b6d4'); }
    else if (bg.includes('#ec4899')) { g.addColorStop(0, '#ec4899'); g.addColorStop(1, '#8b5cf6'); }
    else { g.addColorStop(0, '#0f172a'); g.addColorStop(1, '#334155'); }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, c.width, c.height);

    const drawFrame = (img?: HTMLImageElement) => {
      const w = device === 'phone' ? 380 : device === 'tablet' ? 680 : 1080;
      const h = device === 'phone' ? 700 : device === 'tablet' ? 520 : 620;
      const x = (c.width - w) / 2;
      const y = (c.height - h) / 2;
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.45)';
      ctx.shadowBlur = shadow * 1.5;
      ctx.shadowOffsetY = 24;
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.roundRect(x - 14, y - 34, w + 28, h + 48, radius + 8);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, radius);
      ctx.fill();
      if (img) {
        ctx.save();
        traceRoundRect(ctx, x, y, w, h, radius);
        ctx.clip();
        const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
        const dw = img.naturalWidth * scale;
        const dh = img.naturalHeight * scale;
        ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
        ctx.restore();
      }
      c.toBlob((blob) => blob && downloadBlob(blob, `mockup-${device}.png`));
    };

    if (imgUrl) {
      const img = new Image();
      img.onload = () => drawFrame(img);
      img.src = imgUrl;
    } else drawFrame();
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
      <Panel className="space-y-4">
        {fileError && <Notice tone="error">{fileError}</Notice>}
        <label className="flex cursor-pointer flex-col items-center rounded-2xl border-2 border-dashed border-slate-200 p-5 text-center hover:border-indigo-400 dark:border-white/15">
          <Upload className="h-6 w-6 text-indigo-500" />
          <span className="mt-2 text-sm font-semibold dark:text-white">Upload screenshot</span>
          <input type="file" accept="image/*" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
        </label>
        <Field label="Device frame">
          <div className="grid grid-cols-2 gap-2">
            {([['laptop', Laptop, 'Laptop'], ['desktop', Monitor, 'Desktop'], ['tablet', Tablet, 'Tablet'], ['phone', Smartphone, 'Phone']] as const).map(([id, Icon, label]) => (
              <button key={id} onClick={() => setDevice(id)} className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${device === id ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-200 text-slate-600 dark:border-white/10 dark:text-slate-300'}`}>
                <Icon className="h-3.5 w-3.5" /> {label}
              </button>
            ))}
          </div>
        </Field>
        <Field label="Background">
          <div className="flex gap-2">
            {['linear-gradient(135deg, #4f46e5 0%, #06b6d4 100%)', 'linear-gradient(135deg, #ec4899 0%, #8b5cf6 100%)', 'linear-gradient(135deg, #0f172a 0%, #334155 100%)'].map((grad) => (
              <button key={grad} onClick={() => setBg(grad)} className={`h-9 flex-1 rounded-xl border-2 ${bg === grad ? 'border-white ring-2 ring-indigo-500' : 'border-transparent'}`} style={{ background: grad }} />
            ))}
          </div>
        </Field>
        <Field label={`Spacing (${padding}px)`}><input type="range" min={16} max={80} value={padding} onChange={(e) => setPadding(Number(e.target.value))} className="w-full accent-indigo-600" /></Field>
        <Field label={`Corner radius (${radius}px)`}><input type="range" min={0} max={28} value={radius} onChange={(e) => setRadius(Number(e.target.value))} className="w-full accent-indigo-600" /></Field>
        <Field label={`Shadow (${shadow})`}><input type="range" min={0} max={60} value={shadow} onChange={(e) => setShadow(Number(e.target.value))} className="w-full accent-indigo-600" /></Field>
        <Button onClick={exportPng} className="w-full"><Download className="h-4 w-4" /> Export PNG</Button>
      </Panel>
      <div ref={previewRef} className="flex min-h-[420px] items-center justify-center rounded-3xl transition-all" style={{ background: bg, padding }}>
        <div className={`overflow-hidden bg-slate-950 p-3 ${device === 'phone' ? 'w-[240px]' : device === 'tablet' ? 'w-[420px]' : 'w-full max-w-[680px]'}`} style={{ borderRadius: radius + 8, boxShadow: `0 25px ${shadow + 20}px -15px rgba(0,0,0,0.55)` }}>
          <div className="mb-2 flex gap-1.5 px-1">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
          </div>
          <div className="overflow-hidden bg-slate-900" style={{ borderRadius: radius }}>
            {imgUrl ? (
              <img src={imgUrl} alt="Mockup preview" className={`w-full object-cover ${device === 'phone' ? 'h-[400px]' : device === 'tablet' ? 'h-[300px]' : 'h-[340px]'}`} />
            ) : (
              <div className={`flex items-center justify-center text-xs text-slate-400 ${device === 'phone' ? 'h-[400px]' : 'h-[300px]'}`}>Upload a screenshot to preview</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* Tool 33 — PDF to Image Converter (real client-side rendering via PDF.js) */
interface PdfPageView { page: number; blob: Blob; url: string }
interface PdfViewportLike { width: number; height: number }
interface PdfPageLike {
  getViewport: (args: { scale: number }) => PdfViewportLike;
  render: (args: { canvasContext: CanvasRenderingContext2D; viewport: PdfViewportLike }) => { promise: Promise<void> };
}
interface PdfDocumentLike { numPages: number; getPage: (pageNumber: number) => Promise<PdfPageLike> }
interface PdfJsLike {
  GlobalWorkerOptions: { workerSrc: string };
  getDocument: (args: { data: ArrayBuffer }) => { promise: Promise<PdfDocumentLike> };
}
const PDFJS_MODULE_URL = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.mjs';
const PDFJS_WORKER_URL = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.mjs';
const MAX_PDF_BYTES = 50 * 1024 * 1024;
const MAX_PDF_PAGES = 50;

async function loadPdfJs(): Promise<PdfJsLike> {
  // CDN module is resolved in the browser at runtime (loaded only for this tool).
  // @ts-ignore - variable dynamic import is intentional for the CDN build
  const mod = (await import(/* @vite-ignore */ PDFJS_MODULE_URL)) as PdfJsLike;
  if (!mod.GlobalWorkerOptions.workerSrc) {
    const workerResponse = await fetch(PDFJS_WORKER_URL);
    if (!workerResponse.ok) throw new Error('PDF worker unavailable');
    const workerCode = await workerResponse.text();
    const workerBlob = new Blob([workerCode], { type: 'text/javascript' });
    mod.GlobalWorkerOptions.workerSrc = URL.createObjectURL(workerBlob);
  }
  return mod;
}

export function PDFToImage() {
  const [file, setFile] = useState<File | null>(null);
  const [format, setFormat] = useState<'png' | 'jpeg'>('png');
  const [quality, setQuality] = useState(0.92);
  const [pages, setPages] = useState<PdfPageView[]>([]);
  const [pageCount, setPageCount] = useState(0);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState('');
  const [error, setError] = useState('');
  const pagesRef = useRef<PdfPageView[]>([]);
  pagesRef.current = pages;

  useEffect(() => () => { pagesRef.current.forEach((view) => URL.revokeObjectURL(view.url)); }, []);

  const clearPages = () => { pages.forEach((view) => URL.revokeObjectURL(view.url)); setPages([]); setPageCount(0); };

  const onFile = (next?: File) => {
    clearPages();
    setError('');
    setProgress('');
    if (!next) { setFile(null); return; }
    if (next.type !== 'application/pdf' && !next.name.toLowerCase().endsWith('.pdf')) { setError('This file is not a readable PDF.'); setFile(null); return; }
    if (next.size > MAX_PDF_BYTES) { setError('This PDF is too large. Choose a file smaller than 50 MB.'); setFile(null); return; }
    setFile(next);
  };

  const convert = async () => {
    if (!file || busy) return;
    clearPages();
    setError('');
    setBusy(true);
    setProgress('');
    try {
      let pdfjs: PdfJsLike;
      try { pdfjs = await loadPdfJs(); }
      catch { throw new Error('The PDF engine could not be loaded. Check your connection and try again.'); }
      let pdf: PdfDocumentLike;
      try {
        const data = await file.arrayBuffer();
        pdf = await pdfjs.getDocument({ data }).promise;
      } catch { throw new Error('This PDF appears to be encrypted and cannot be opened in the browser.'); }
      setPageCount(pdf.numPages);
      const total = Math.min(pdf.numPages, MAX_PDF_PAGES);
      const rendered: PdfPageView[] = [];
      for (let pageNumber = 1; pageNumber <= total; pageNumber += 1) {
        setProgress(`Rendering page ${pageNumber} of ${pdf.numPages}`);
        const page = await pdf.getPage(pageNumber);
        const base = page.getViewport({ scale: 1 });
        const scale = Math.min(2.5, 1800 / Math.max(1, Math.max(base.width, base.height)));
        const viewport = page.getViewport({ scale });
        const canvas = document.createElement('canvas');
        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas unavailable');
        if (format === 'jpeg') { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, canvas.width, canvas.height); }
        await page.render({ canvasContext: ctx, viewport }).promise;
        const blob = await canvasToBlob(canvas, format === 'png' ? 'image/png' : 'image/jpeg', quality);
        rendered.push({ page: pageNumber, blob, url: URL.createObjectURL(blob) });
        setPages([...rendered]);
      }
      if (!rendered.length) setError('No pages could be rendered from this PDF.');
      else setProgress(`${rendered.length} pages rendered`);
    } catch (caught) {
      setError(caught instanceof Error && caught.message ? caught.message : 'No pages could be rendered from this PDF.');
    } finally {
      setBusy(false);
    }
  };

  const downloadPage = (view: PdfPageView) => {
    const base = (file?.name.replace(/\.pdf$/i, '') || 'pdf').replace(/[^\w-]+/g, '-');
    downloadBlob(view.blob, `${base}-page-${view.page}.${format === 'png' ? 'png' : 'jpg'}`);
  };

  return (
    <div className="space-y-5">
      <Notice tone="info">
        PDF pages are rendered locally in your browser using PDF.js. Only the PDF.js library code is fetched from a CDN; your PDF file never leaves your device.
      </Notice>
      <Panel className="space-y-4">
        <label className="flex cursor-pointer flex-col items-center rounded-2xl border-2 border-dashed border-slate-200 p-8 text-center hover:border-indigo-400 dark:border-white/15">
          <Upload className="h-7 w-7 text-indigo-500" />
          <span className="mt-2 text-sm font-semibold dark:text-white">{file ? file.name : 'Choose a PDF file'}</span>
          <span className="mt-1 text-xs text-slate-400">{file ? `${(file.size / 1024).toFixed(1)} KB` : 'Files stay on your device'}</span>
          <input type="file" accept="application/pdf" className="hidden" onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ''; }} />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Output format">
            <Select value={format} onChange={(e) => setFormat(e.target.value as 'png' | 'jpeg')}>
              <option value="png">PNG (lossless)</option>
              <option value="jpeg">JPG (smaller size)</option>
            </Select>
          </Field>
          <Field label={`Quality (${Math.round(quality * 100)}%)`}>
            <input type="range" min={0.5} max={1} step={0.02} value={quality} onChange={(e) => setQuality(Number(e.target.value))} className="mt-2 w-full accent-indigo-600" />
          </Field>
        </div>
        <Button disabled={!file || busy} loading={busy} onClick={() => void convert()}>
          <Layers className="h-4 w-4" /> {busy ? 'Converting pages…' : 'Convert Pages'}
        </Button>
        {progress && <p className="text-sm text-slate-500 dark:text-slate-400" aria-live="polite">{progress}</p>}
        {error && <Notice tone="error">{error}</Notice>}
        {pageCount > MAX_PDF_PAGES && <Notice tone="warning">Only the first 50 pages are rendered here.</Notice>}
      </Panel>
      {pages.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {pages.map((view) => (
            <div key={view.page} className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-white/10 dark:bg-white/[.03]">
              <img src={view.url} alt={`Page ${view.page}`} className="h-56 w-full bg-white object-contain" />
              <div className="flex items-center justify-between gap-2 p-3">
                <span className="text-sm font-semibold dark:text-white">Page {view.page}</span>
                <Button size="sm" variant="secondary" onClick={() => downloadPage(view)}><Download className="h-3.5 w-3.5" /> Download page</Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* Tool 34 — Image Color Picker */
export function ImageColorPicker() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hasImage, setHasImage] = useState(false);
  const [picked, setPicked] = useState('#4f46e5');
  const [history, setHistory] = useState<string[]>(['#4f46e5', '#06b6d4', '#10b981']);
  const [fileError, setFileError] = useState('');

  const onFile = (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) { setFileError('Please choose a valid image file.'); return; }
    if (tooLargeImage(file)) { setFileError('This image is too large. Choose one smaller than 25 MB.'); return; }
    setFileError('');
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const c = canvasRef.current;
      if (!c) return;
      const maxW = 900;
      const scale = Math.min(1, maxW / img.naturalWidth);
      c.width = Math.round(img.naturalWidth * scale);
      c.height = Math.round(img.naturalHeight * scale);
      const ctx = c.getContext('2d');
      ctx?.drawImage(img, 0, 0, c.width, c.height);
      setHasImage(true);
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const c = canvasRef.current;
    if (!c) return;
    const rect = c.getBoundingClientRect();
    const x = Math.floor(((e.clientX - rect.left) / rect.width) * c.width);
    const y = Math.floor(((e.clientY - rect.top) / rect.height) * c.height);
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const [r, g, b] = ctx.getImageData(x, y, 1, 1).data;
    const hex = rgbToHex(r, g, b);
    setPicked(hex);
    setHistory((prev) => [hex, ...prev.filter((h) => h !== hex)].slice(0, 12));
  };

  const [r, g, b] = hexToRgb(picked);
  const [h, s, l] = rgbToHsl(r, g, b);

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <Panel className="space-y-4">
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500">
          <Upload className="h-4 w-4" /> Upload image
          <input type="file" accept="image/*" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
        </label>
        {fileError && <Notice tone="error">{fileError}</Notice>}
        <div className="flex min-h-[340px] items-center justify-center overflow-auto rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-white/10 dark:bg-white/[.02]">
          <canvas ref={canvasRef} onClick={handleClick} className={`max-w-full cursor-crosshair rounded-xl ${hasImage ? 'block' : 'hidden'}`} />
          {!hasImage && <p className="text-sm text-slate-400">Upload an image and click any pixel to inspect its color.</p>}
        </div>
      </Panel>
      <Panel className="space-y-4">
        <div className="h-28 rounded-2xl border border-slate-200 shadow-inner dark:border-white/10" style={{ backgroundColor: picked }} />
        <div className="space-y-2 text-sm">
          {([['HEX', picked.toUpperCase()], ['RGB', `rgb(${r}, ${g}, ${b})`], ['HSL', `hsl(${h}, ${s}%, ${l}%)`]] as const).map(([label, val]) => (
            <div key={label} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 dark:bg-white/[.04]">
              <span className="text-xs font-semibold text-slate-400">{label}</span>
              <span className="font-mono text-xs font-semibold dark:text-white">{val}</span>
              <CopyButton text={val} />
            </div>
          ))}
        </div>
        <div>
          <p className="mb-2 text-xs font-semibold text-slate-400">Recent colors</p>
          <div className="flex flex-wrap gap-2">
            {history.map((hex) => (
              <button key={hex} onClick={() => setPicked(hex)} className="h-8 w-8 rounded-lg border border-slate-200 dark:border-white/15" style={{ backgroundColor: hex }} title={hex} />
            ))}
          </div>
        </div>
      </Panel>
    </div>
  );
}

/* Tool 35 — CSS Gradient Generator */
interface Stop { color: string; pos: number }
const PRESETS = [
  { name: 'Everything Hub', angle: 135, stops: [{ color: '#4f46e5', pos: 0 }, { color: '#06b6d4', pos: 100 }] },
  { name: 'Sunset', angle: 120, stops: [{ color: '#f97316', pos: 0 }, { color: '#ec4899', pos: 100 }] },
  { name: 'Aurora', angle: 135, stops: [{ color: '#10b981', pos: 0 }, { color: '#3b82f6', pos: 50 }, { color: '#8b5cf6', pos: 100 }] },
  { name: 'Midnight', angle: 180, stops: [{ color: '#0f172a', pos: 0 }, { color: '#1e293b', pos: 100 }] },
];

export function CSSGradientGenerator() {
  const [type, setType] = useState<'linear' | 'radial' | 'conic'>('linear');
  const [angle, setAngle] = useState(135);
  const [stops, setStops] = useState<Stop[]>(PRESETS[0].stops);

  const cssValue = useMemo(() => {
    const list = [...stops].sort((a, b) => a.pos - b.pos).map((s) => `${s.color} ${s.pos}%`).join(', ');
    if (type === 'radial') return `radial-gradient(circle, ${list})`;
    if (type === 'conic') return `conic-gradient(from ${angle}deg, ${list})`;
    return `linear-gradient(${angle}deg, ${list})`;
  }, [type, angle, stops]);

  const cssCode = `background: ${cssValue};`;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
      <div className="space-y-4">
        <div className="h-72 rounded-3xl border border-slate-200 shadow-inner dark:border-white/10" style={{ background: cssValue }} />
        <Panel>
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold dark:text-white">CSS Code</h3>
            <CopyButton text={cssCode} />
          </div>
          <pre className="mt-3 overflow-x-auto rounded-xl bg-slate-950 p-4 font-mono text-xs text-cyan-200">{cssCode}</pre>
        </Panel>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <button key={p.name} onClick={() => { setType('linear'); setAngle(p.angle); setStops(p.stops); }} className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold hover:border-indigo-400 dark:border-white/10 dark:bg-white/[.04] dark:text-white">
              <span className="h-4 w-4 rounded-full" style={{ background: `linear-gradient(${p.angle}deg, ${p.stops.map((s) => s.color).join(', ')})` }} />
              {p.name}
            </button>
          ))}
        </div>
      </div>
      <Panel className="space-y-4">
        <Field label="Gradient type">
          <Select value={type} onChange={(e) => setType(e.target.value as typeof type)}>
            <option value="linear">Linear</option>
            <option value="radial">Radial</option>
            <option value="conic">Conic</option>
          </Select>
        </Field>
        {type !== 'radial' && (
          <Field label={`Angle (${angle}°)`}>
            <input type="range" min={0} max={360} value={angle} onChange={(e) => setAngle(Number(e.target.value))} className="w-full accent-indigo-600" />
          </Field>
        )}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Color stops</span>
            <Button size="sm" variant="ghost" onClick={() => setStops((prev) => [...prev, { color: '#ec4899', pos: 50 }])}>
              <Plus className="h-3.5 w-3.5" /> Add
            </Button>
          </div>
          {stops.map((stop, i) => (
            <div key={i} className="flex items-center gap-2">
              <input type="color" value={stop.color} onChange={(e) => setStops((prev) => prev.map((s, idx) => (idx === i ? { ...s, color: e.target.value } : s)))} className="h-9 w-10 cursor-pointer rounded-lg border border-slate-200 p-0.5 dark:border-white/15" />
              <input type="range" min={0} max={100} value={stop.pos} onChange={(e) => setStops((prev) => prev.map((s, idx) => (idx === i ? { ...s, pos: Number(e.target.value) } : s)))} className="flex-1 accent-indigo-600" />
              <span className="w-9 text-right font-mono text-xs text-slate-500">{stop.pos}%</span>
              {stops.length > 2 && (
                <button onClick={() => setStops((prev) => prev.filter((_, idx) => idx !== i))} className="text-slate-400 hover:text-rose-500">
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}

/* Tool 40 — Favicon Generator */
export function FaviconGenerator() {
  const [mode, setMode] = useState<'text' | 'image'>('text');
  const [text, setText] = useState('EH');
  const [bg, setBg] = useState('#4f46e5');
  const [fg, setFg] = useState('#ffffff');
  const [radius, setRadius] = useState(22);
  const [imgUrl, setImgUrl] = useState('');
  const [fileError, setFileError] = useState('');

  const drawIcon = (size: number, cb: (canvas: HTMLCanvasElement) => void) => {
    const c = document.createElement('canvas');
    c.width = size; c.height = size;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const r = (radius / 100) * size;
    traceRoundRect(ctx, 0, 0, size, size, r);
    ctx.clip();
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, size, size);
    if (mode === 'image' && imgUrl) {
      const img = new Image();
      img.onload = () => {
        ctx.drawImage(img, 0, 0, size, size);
        cb(c);
      };
      img.src = imgUrl;
      return;
    }
    ctx.fillStyle = fg;
    ctx.font = `800 ${Math.round(size * 0.46)}px Inter, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText((text || 'EH').slice(0, 2).toUpperCase(), size / 2, size / 2 + size * 0.03);
    cb(c);
  };

  const downloadSize = (size: number) => {
    drawIcon(size, (c) => c.toBlob((blob) => blob && downloadBlob(blob, `favicon-${size}x${size}.png`)));
  };

  const snippet = `<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png" />\n<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png" />\n<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />`;

  return (
    <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
      <Panel className="space-y-4">
        <div className="flex gap-2">
          <Button variant={mode === 'text' ? 'primary' : 'secondary'} size="sm" onClick={() => setMode('text')} className="flex-1"><Palette className="h-3.5 w-3.5" /> Text</Button>
          <Button variant={mode === 'image' ? 'primary' : 'secondary'} size="sm" onClick={() => setMode('image')} className="flex-1"><ImageIcon className="h-3.5 w-3.5" /> Image</Button>
        </div>
        {mode === 'text' ? (
          <>
            <Field label="Short text (1–2 chars)"><Input maxLength={2} value={text} onChange={(e) => setText(e.target.value)} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Background"><input type="color" value={bg} onChange={(e) => setBg(e.target.value)} className="h-10 w-full cursor-pointer rounded-lg border border-slate-200 p-1 dark:border-white/15" /></Field>
              <Field label="Text color"><input type="color" value={fg} onChange={(e) => setFg(e.target.value)} className="h-10 w-full cursor-pointer rounded-lg border border-slate-200 p-1 dark:border-white/15" /></Field>
            </div>
          </>
        ) : (
          <label className="flex cursor-pointer flex-col items-center rounded-2xl border-2 border-dashed border-slate-200 p-6 text-center hover:border-indigo-400 dark:border-white/15">
            <Upload className="h-6 w-6 text-indigo-500" />
            <span className="mt-2 text-xs font-semibold dark:text-white">Upload square image</span>
            <input type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (!f) return; if (!f.type.startsWith('image/')) { setFileError('Please choose a valid image file.'); return; } if (tooLargeImage(f)) { setFileError('This image is too large. Choose one smaller than 25 MB.'); return; } setFileError(''); if (imgUrl) URL.revokeObjectURL(imgUrl); setImgUrl(URL.createObjectURL(f)); e.target.value = ''; }} />
          </label>
        )}
        {fileError && <Notice tone="error">{fileError}</Notice>}
        <Field label={`Corner radius (${radius}%)`}><input type="range" min={0} max={50} value={radius} onChange={(e) => setRadius(Number(e.target.value))} className="w-full accent-indigo-600" /></Field>
        <div className="grid grid-cols-3 gap-2">
          {[16, 32, 48, 180, 192, 512].map((s) => (
            <Button key={s} variant="secondary" size="sm" onClick={() => downloadSize(s)}>{s}×{s}</Button>
          ))}
        </div>
      </Panel>
      <div className="space-y-4">
        <Panel className="space-y-4">
          <p className="text-xs font-semibold text-slate-400">Browser tab preview</p>
          <div className="inline-flex items-center gap-2.5 rounded-t-xl border border-b-0 border-slate-200 bg-slate-100 px-4 py-2.5 dark:border-white/10 dark:bg-slate-800">
            <span className="flex h-5 w-5 items-center justify-center overflow-hidden text-[9px] font-extrabold" style={{ background: bg, color: fg, borderRadius: `${radius}%` }}>
              {mode === 'image' && imgUrl ? <img src={imgUrl} alt="" className="h-full w-full object-cover" /> : (text || 'EH').slice(0, 2).toUpperCase()}
            </span>
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">Everything Hub</span>
          </div>
          <div className="flex items-end gap-4 pt-2">
            {[96, 64, 32, 16].map((s) => (
              <div key={s} className="text-center">
                <div className="mx-auto flex items-center justify-center overflow-hidden font-extrabold shadow" style={{ width: s, height: s, background: bg, color: fg, borderRadius: `${radius}%`, fontSize: Math.max(8, Math.round(s * 0.44)) }}>
                  {mode === 'image' && imgUrl ? <img src={imgUrl} alt="" className="h-full w-full object-cover" /> : (text || 'EH').slice(0, 2).toUpperCase()}
                </div>
                <span className="mt-1 block text-[10px] text-slate-400">{s}px</span>
              </div>
            ))}
          </div>
        </Panel>
        <Panel>
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold dark:text-white">HTML snippet</h3>
            <CopyButton text={snippet} />
          </div>
          <pre className="mt-3 overflow-x-auto rounded-xl bg-slate-950 p-4 font-mono text-xs text-indigo-200">{snippet}</pre>
        </Panel>
      </div>
    </div>
  );
}
