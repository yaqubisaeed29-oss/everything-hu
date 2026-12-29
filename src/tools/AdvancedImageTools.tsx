import { useEffect, useMemo, useRef, useState } from 'react';
import DOMPurify from 'dompurify';
import { Button, CopyButton, EmptyState, Field, Input, Notice, Panel, Select, Stat, Textarea, Toggle } from '../components/ui';
import { useHub } from '../lib/hub';
import { canvasToBlob, downloadBlob, downloadText, formatBytes, loadImage, uid } from '../lib/utils';

const MAX_IMAGE_BYTES = 25 * 1024 * 1024;
type LoadedImage = { file: File; img: HTMLImageElement; url: string };

function useLoadedImage() {
  const [loaded, setLoaded] = useState<LoadedImage | null>(null);
  const loadedRef = useRef<LoadedImage | null>(null);
  const [error, setError] = useState('');
  const select = async (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) { setError('Please choose a valid image file.'); return; }
    if (file.size > MAX_IMAGE_BYTES) { setError('This image is too large. Choose one smaller than 25 MB.'); return; }
    setError('');
    try {
      const img = await loadImage(file);
      setLoaded((prev) => { if (prev) URL.revokeObjectURL(prev.url); return { file, img, url: URL.createObjectURL(file) }; });
    } catch (caught) { setError(caught instanceof Error ? caught.message : 'Could not read this image.'); }
  };
  const clear = () => { setLoaded((prev) => { if (prev) URL.revokeObjectURL(prev.url); return null; }); setError(''); };
  useEffect(() => { loadedRef.current = loaded; }, [loaded]);
  useEffect(() => () => { if (loadedRef.current) URL.revokeObjectURL(loadedRef.current.url); }, []); // revoke latest url on unmount
  return { loaded, error, setError, select, clear };
}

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

async function downloadCanvas(canvas: HTMLCanvasElement, filename: string) {
  const blob = await canvasToBlob(canvas, 'image/png');
  downloadBlob(blob, filename);
}

/* ---------- 51. Image Cropper ---------- */
const CROP_ASPECTS: Array<{ id: string; label: string; ratio: number | null }> = [
  { id: 'free', label: 'Free', ratio: null },
  { id: '1:1', label: '1 : 1', ratio: 1 },
  { id: '4:3', label: '4 : 3', ratio: 4 / 3 },
  { id: '3:2', label: '3 : 2', ratio: 3 / 2 },
  { id: '16:9', label: '16 : 9', ratio: 16 / 9 },
  { id: '3:4', label: '3 : 4', ratio: 3 / 4 },
  { id: '9:16', label: '9 : 16', ratio: 9 / 16 },
];
type CropRect = { x: number; y: number; w: number; h: number };

export function ImageCropper() {
  const source = useLoadedImage();
  const [rect, setRect] = useState<CropRect>({ x: 0.1, y: 0.1, w: 0.8, h: 0.8 });
  const [aspect, setAspect] = useState('free');
  const dragRef = useRef<{ startX: number; startY: number; rect: CropRect } | null>(null);
  const boxRef = useRef<HTMLDivElement | null>(null);
  const { toast } = useHub();

  useEffect(() => { if (source.loaded) setRect({ x: 0.1, y: 0.1, w: 0.8, h: 0.8 }); }, [source.loaded]);

  const applyAspect = (id: string) => {
    setAspect(id);
    const found = CROP_ASPECTS.find((a) => a.id === id);
    const ratio = found?.ratio;
    if (!ratio || !source.loaded) return;
    const imgAspect = source.loaded.img.naturalWidth / source.loaded.img.naturalHeight;
    setRect((prev) => {
      let w = Math.min(prev.w, ratio / imgAspect);
      let h = w / (ratio / imgAspect);
      if (h > 0.95) { h = 0.95; w = h * (ratio / imgAspect); }
      return { x: Math.min(prev.x, 1 - w), y: Math.min(prev.y, 1 - h), w, h };
    });
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (!boxRef.current) return;
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    dragRef.current = { startX: e.clientX, startY: e.clientY, rect };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const drag = dragRef.current; const box = boxRef.current;
    if (!drag || !box) return;
    const bounds = box.getBoundingClientRect();
    const dx = (e.clientX - drag.startX) / bounds.width;
    const dy = (e.clientY - drag.startY) / bounds.height;
    setRect({
      ...drag.rect,
      x: Math.min(1 - drag.rect.w, Math.max(0, drag.rect.x + dx)),
      y: Math.min(1 - drag.rect.h, Math.max(0, drag.rect.y + dy)),
    });
  };

  const cropDownload = async () => {
    if (!source.loaded) return;
    try {
      const { img } = source.loaded;
      const canvas = document.createElement('canvas');
      const sx = Math.round(rect.x * img.naturalWidth), sy = Math.round(rect.y * img.naturalHeight);
      canvas.width = Math.max(1, Math.round(rect.w * img.naturalWidth));
      canvas.height = Math.max(1, Math.round(rect.h * img.naturalHeight));
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable');
      ctx.drawImage(img, sx, sy, canvas.width, canvas.height, 0, 0, canvas.width, canvas.height);
      await downloadCanvas(canvas, 'cropped-image.png');
      toast('Cropped image downloaded');
    } catch { source.setError('Cropping failed. Try a smaller image.'); }
  };

  if (!source.loaded) {
    return (
      <div className="space-y-4">
        <Panel className="space-y-4 text-center">
          <label className="flex cursor-pointer flex-col items-center rounded-2xl border-2 border-dashed border-slate-200 p-10 hover:border-indigo-400 dark:border-white/15">
            <span className="text-sm font-semibold dark:text-white">Choose an image to crop</span>
            <span className="mt-1 text-xs text-slate-400">PNG, JPG or WebP · processed locally</span>
            <input type="file" accept="image/*" className="hidden" onChange={(e) => void source.select(e.target.files?.[0])} />
          </label>
          {source.error && <Notice tone="error">{source.error}</Notice>}
        </Panel>
      </div>
    );
  }
  const { img } = source.loaded;
  const outW = Math.round(rect.w * img.naturalWidth), outH = Math.round(rect.h * img.naturalHeight);
  return (
    <div className="space-y-5">
      {source.error && <Notice tone="error">{source.error}</Notice>}
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <Panel>
          <div ref={boxRef} className="relative inline-block max-w-full touch-none select-none overflow-hidden rounded-2xl bg-slate-100 dark:bg-white/[.04]"
            onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={() => { dragRef.current = null; }} onPointerLeave={() => { dragRef.current = null; }}>
            <img src={source.loaded.url} alt="Image to crop" className="block max-h-[520px] max-w-full" draggable={false} />
            <div className="absolute cursor-move border-2 border-indigo-500 shadow-[0_0_0_9999px_rgba(2,6,23,0.45)]"
              style={{ left: `${rect.x * 100}%`, top: `${rect.y * 100}%`, width: `${rect.w * 100}%`, height: `${rect.h * 100}%` }}>
              <span className="absolute inset-0 grid place-items-center text-[10px] font-bold uppercase tracking-wider text-white/90">Drag to move</span>
            </div>
          </div>
          <p className="mt-3 text-xs text-slate-400">Drag the highlighted area to reposition it. Use the sliders for exact placement.</p>
        </Panel>
        <Panel className="space-y-4">
          <Field label="Aspect ratio preset">
            <Select value={aspect} onChange={(e) => applyAspect(e.target.value)}>
              {CROP_ASPECTS.map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}
            </Select>
          </Field>
          {([['x', 'Left (%)'], ['y', 'Top (%)'], ['w', 'Width (%)'], ['h', 'Height (%)']] as const).map(([key, label]) => (
            <Field key={key} label={`${label} · ${Math.round(rect[key] * 100)}`}>
              <input type="range" min={2} max={98} value={Math.round(rect[key] * 100)} className="w-full accent-indigo-600"
                onChange={(e) => {
                  const v = Number(e.target.value) / 100;
                  setRect((prev) => {
                    const next = { ...prev, [key]: v };
                    if (key === 'w') next.w = Math.min(v, 1 - next.x);
                    if (key === 'h') next.h = Math.min(v, 1 - next.y);
                    if (key === 'x') next.x = Math.min(v, 1 - next.w);
                    if (key === 'y') next.y = Math.min(v, 1 - next.h);
                    return next;
                  });
                }} />
            </Field>
          ))}
          <div className="grid grid-cols-2 gap-3">
            <Stat label="Output width" value={`${outW}px`} />
            <Stat label="Output height" value={`${outH}px`} />
          </div>
          <Button className="w-full" onClick={() => void cropDownload()}>Download cropped PNG</Button>
          <Button variant="ghost" className="w-full" onClick={source.clear}>Choose another image</Button>
        </Panel>
      </div>
    </div>
  );
}

/* ---------- 52. Image Watermark ---------- */
const POSITIONS = [
  ['top-left', 'Top left'], ['top-center', 'Top center'], ['top-right', 'Top right'],
  ['middle-left', 'Middle left'], ['center', 'Center'], ['middle-right', 'Middle right'],
  ['bottom-left', 'Bottom left'], ['bottom-center', 'Bottom center'], ['bottom-right', 'Bottom right'],
] as const;
type WmPosition = (typeof POSITIONS)[number][0];
function anchorFor(pos: WmPosition, W: number, H: number, w: number, h: number, pad: number): [number, number] {
  const x = pos.includes('left') ? pad : pos.includes('right') ? W - w - pad : (W - w) / 2;
  const y = pos.startsWith('top') ? pad : pos.startsWith('bottom') ? H - h - pad : (H - h) / 2;
  return [x, y];
}

export function ImageWatermark() {
  const source = useLoadedImage();
  const [wmType, setWmType] = useState<'text' | 'image'>('text');
  const [text, setText] = useState('Everything Hub');
  const [fontSize, setFontSize] = useState(5);
  const [opacity, setOpacity] = useState(60);
  const [color, setColor] = useState('#ffffff');
  const [position, setPosition] = useState<WmPosition>('bottom-right');
  const [wmLoaded, setWmLoaded] = useState<LoadedImage | null>(null);
  const [wmScale, setWmScale] = useState(30);
  const previewRef = useRef<HTMLCanvasElement | null>(null);
  const { toast } = useHub();

  const draw = (target: CanvasRenderingContext2D, W: number, H: number) => {
    if (!source.loaded) return;
    target.drawImage(source.loaded.img, 0, 0, W, H);
    target.save();
    target.globalAlpha = opacity / 100;
    if (wmType === 'text') {
      const size = Math.max(10, (fontSize / 100) * W);
      target.font = `700 ${size}px Inter, sans-serif`;
      target.fillStyle = color;
      const tw = target.measureText(text).width;
      const [x, y] = anchorFor(position, W, H, tw, size, size * 0.6);
      target.textBaseline = 'top';
      target.shadowColor = 'rgba(0,0,0,0.35)'; target.shadowBlur = size * 0.08; target.shadowOffsetY = 2;
      target.fillText(text, x, y);
    } else if (wmLoaded) {
      const w = (wmScale / 100) * W;
      const h = w * (wmLoaded.img.naturalHeight / wmLoaded.img.naturalWidth);
      const [x, y] = anchorFor(position, W, H, w, h, 16);
      target.drawImage(wmLoaded.img, x, y, w, h);
    }
    target.restore();
  };

  useEffect(() => {
    const canvas = previewRef.current;
    if (!canvas || !source.loaded) return;
    canvas.width = source.loaded.img.naturalWidth; canvas.height = source.loaded.img.naturalHeight;
    const ctx = canvas.getContext('2d');
    if (ctx) draw(ctx, canvas.width, canvas.height);
    // draw reads current settings each render
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source.loaded, wmLoaded, wmType, text, fontSize, opacity, color, position, wmScale]);

  const download = async () => {
    if (!source.loaded || !previewRef.current) return;
    await downloadCanvas(previewRef.current, 'watermarked-image.png');
    toast('Watermarked image downloaded');
  };

  const pickWatermark = async (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) { source.setError('Watermark must be an image file.'); return; }
    try { const img = await loadImage(file); setWmLoaded((prev) => { if (prev) URL.revokeObjectURL(prev.url); return { file, img, url: URL.createObjectURL(file) }; }); }
    catch { source.setError('Could not read the watermark image.'); }
  };

  if (!source.loaded) {
    return (
      <Panel className="space-y-4 text-center">
        <label className="flex cursor-pointer flex-col items-center rounded-2xl border-2 border-dashed border-slate-200 p-10 hover:border-indigo-400 dark:border-white/15">
          <span className="text-sm font-semibold dark:text-white">Choose a base image</span>
          <span className="mt-1 text-xs text-slate-400">PNG, JPG or WebP · marked locally</span>
          <input type="file" accept="image/*" className="hidden" onChange={(e) => void source.select(e.target.files?.[0])} />
        </label>
        {source.error && <Notice tone="error">{source.error}</Notice>}
      </Panel>
    );
  }
  return (
    <div className="space-y-5">
      {source.error && <Notice tone="error">{source.error}</Notice>}
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <Panel>
          <canvas ref={previewRef} className="max-h-[540px] w-full rounded-2xl bg-slate-100 object-contain dark:bg-white/[.04]" />
          <p className="mt-3 truncate text-xs text-slate-400">{source.loaded.file.name} · {source.loaded.img.naturalWidth} × {source.loaded.img.naturalHeight}</p>
        </Panel>
        <Panel className="space-y-4">
          <div className="flex gap-2">
            <Button size="sm" className="flex-1" variant={wmType === 'text' ? 'primary' : 'secondary'} onClick={() => setWmType('text')}>Text watermark</Button>
            <Button size="sm" className="flex-1" variant={wmType === 'image' ? 'primary' : 'secondary'} onClick={() => setWmType('image')}>Image watermark</Button>
          </div>
          {wmType === 'text' ? (
            <>
              <Field label="Watermark text"><Input value={text} onChange={(e) => setText(e.target.value)} maxLength={80} /></Field>
              <Field label={`Font size · ${fontSize}%`}><input type="range" min={1} max={20} value={fontSize} onChange={(e) => setFontSize(Number(e.target.value))} className="w-full accent-indigo-600" /></Field>
              <Field label="Text color"><Input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="p-1.5" /></Field>
            </>
          ) : (
            <>
              <label className="flex cursor-pointer flex-col items-center rounded-2xl border-2 border-dashed border-slate-200 p-5 text-center hover:border-indigo-400 dark:border-white/15">
                <span className="text-sm font-semibold dark:text-white">{wmLoaded ? wmLoaded.file.name : 'Choose watermark image'}</span>
                <input type="file" accept="image/*" className="hidden" onChange={(e) => void pickWatermark(e.target.files?.[0])} />
              </label>
              <Field label={`Watermark width · ${wmScale}%`}><input type="range" min={5} max={90} value={wmScale} onChange={(e) => setWmScale(Number(e.target.value))} className="w-full accent-indigo-600" /></Field>
            </>
          )}
          <Field label="Position"><Select value={position} onChange={(e) => setPosition(e.target.value as WmPosition)}>{POSITIONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select></Field>
          <Field label={`Opacity · ${opacity}%`}><input type="range" min={5} max={100} value={opacity} onChange={(e) => setOpacity(Number(e.target.value))} className="w-full accent-indigo-600" /></Field>
          <Button className="w-full" disabled={wmType === 'image' && !wmLoaded} onClick={() => void download()}>Download PNG</Button>
          <Button variant="ghost" className="w-full" onClick={source.clear}>Choose another image</Button>
        </Panel>
      </div>
    </div>
  );
}

/* ---------- 53. Image Metadata Viewer ---------- */
type MetaRow = { label: string; value: string };
function readIfd(view: DataView, offset: number, little: boolean, rows: Map<number, string>, handlers: Record<number, (vals: string[]) => void>) {
  const count = offset + 2 <= view.byteLength ? view.getUint16(offset, little) : 0;
  const types: Record<number, number> = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 7: 1, 9: 4, 10: 8 };
  for (let i = 0; i < count; i += 1) {
    const entry = offset + 2 + i * 12;
    if (entry + 12 > view.byteLength) break;
    const tag = view.getUint16(entry, little);
    const type = view.getUint16(entry + 2, little);
    const num = view.getUint32(entry + 4, little);
    const size = (types[type] || 1) * num;
    const valueOffset = size <= 4 ? entry + 8 : view.getUint32(entry + 8, little);
    const values: string[] = [];
    try {
      if (type === 2) {
        let s = '';
        for (let k = 0; k < num; k += 1) { const c = view.getUint8(valueOffset + k); if (c === 0) break; s += String.fromCharCode(c); }
        values.push(s.trim());
      } else if (type === 3) for (let k = 0; k < num; k += 1) values.push(String(view.getUint16(valueOffset + k * 2, little)));
      else if (type === 4) for (let k = 0; k < num; k += 1) values.push(String(view.getUint32(valueOffset + k * 4, little)));
      else if (type === 5) for (let k = 0; k < num; k += 1) {
        const n = view.getUint32(valueOffset + k * 8, little); const d = view.getUint32(valueOffset + k * 8 + 4, little);
        values.push(d ? `${n}/${d}` : '0');
      }
    } catch { /* ignore malformed values */ }
    if (values.length) { rows.set(tag, values.join(', ')); handlers[tag]?.(values); }
  }
}
function parseJpegExif(buffer: ArrayBuffer): MetaRow[] {
  const rows: MetaRow[] = [];
  const bytes = new Uint8Array(buffer);
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return rows;
  let pos = 2;
  while (pos + 4 <= bytes.length) {
    if (bytes[pos] !== 0xff) break;
    const marker = bytes[pos + 1];
    const len = (bytes[pos + 2] << 8) | bytes[pos + 3];
    if (marker === 0xe1 && len > 10) {
      const slice = buffer.slice(pos + 4, pos + 2 + len);
      const text = new TextDecoder('latin1').decode(new Uint8Array(slice).slice(0, 6));
      if (text.startsWith('Exif')) {
        const view = new DataView(slice, 6); // view starts at the TIFF header, so IFD offsets are used as-is
        const little = view.getUint16(0, false) === 0x4949;
        const found = new Map<number, string>();
        const extra: Record<string, string> = {};
        const readSub = (ifdOffset: number, into: Map<number, string>) => readIfd(view, ifdOffset, little, into, {
          0x8769: (v) => { const sub = new Map<number, string>(); readIfd(view, Number(v[0]), little, sub, {
            0x9003: (vals) => { extra.DateTimeOriginal = vals[0]; },
            0x8827: (vals) => { extra.ISO = vals[0]; },
            0x829a: (vals) => { extra.ExposureTime = vals[0]; },
            0xa405: (vals) => { extra.FocalLength = vals[0]; },
          }); },
          0x8825: (v) => {
            const gps = new Map<number, string>();
            readIfd(view, Number(v[0]), little, gps, {});
            const latRef = gps.get(1) || 'N'; const lonRef = gps.get(3) || 'E';
            extra.GPS = `${latRef} ${gps.get(2) || ''} · ${lonRef} ${gps.get(4) || ''}`;
          },
        });
        readSub(view.getUint32(4, little), found); // IFD0 offset from the TIFF header
        const labels: Record<number, string> = { 0x010f: 'Camera make', 0x0110: 'Camera model', 0x0112: 'Orientation', 0x0131: 'Software', 0x0132: 'Date & time', 0x011a: 'X resolution', 0x011b: 'Y resolution' };
        for (const [tag, label] of Object.entries(labels)) {
          const value = found.get(Number(tag));
          if (value) rows.push({ label, value });
        }
        for (const [label, value] of Object.entries(extra)) rows.push({ label: label === 'GPS' ? 'GPS (DMS)' : label, value });
      }
    }
    if (len < 2) break;
    pos += 2 + len;
    if (marker === 0xda) break;
  }
  return rows;
}
function parsePngText(buffer: ArrayBuffer): MetaRow[] {
  const rows: MetaRow[] = [];
  const bytes = new Uint8Array(buffer);
  if (bytes[0] !== 0x89 || bytes[1] !== 0x50) return rows;
  let pos = 8;
  const decoder = new TextDecoder('latin1');
  while (pos + 12 <= bytes.length) {
    const len = (bytes[pos] << 24) | (bytes[pos + 1] << 16) | (bytes[pos + 2] << 8) | bytes[pos + 3];
    const type = decoder.decode(bytes.slice(pos + 4, pos + 8));
    if (type === 'tEXt') {
      const chunk = bytes.slice(pos + 8, pos + 8 + len);
      const zero = chunk.indexOf(0);
      if (zero > 0) rows.push({ label: decoder.decode(chunk.slice(0, zero)), value: decoder.decode(chunk.slice(zero + 1)) });
    } else if (type === 'IHDR' && len >= 8) {
      const dv = new DataView(buffer, pos + 8, 8);
      rows.push({ label: 'PNG width', value: String(dv.getUint32(0, false)) }, { label: 'PNG height', value: String(dv.getUint32(4, false)) });
    }
    pos += 12 + len;
    if (type === 'IEND') break;
  }
  return rows;
}

export function ImageMetadataViewer() {
  const [rows, setRows] = useState<MetaRow[]>([]);
  const [fileInfo, setFileInfo] = useState<MetaRow[]>([]);
  const [error, setError] = useState('');
  const [fileName, setFileName] = useState('');

  const inspect = async (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) { setError('Please choose a valid image file.'); return; }
    if (file.size > MAX_IMAGE_BYTES) { setError('This image is too large. Choose one smaller than 25 MB.'); return; }
    setError(''); setFileName(file.name);
    try {
      const img = await loadImage(file);
      const buffer = await file.arrayBuffer();
      const info: MetaRow[] = [
        { label: 'File name', value: file.name },
        { label: 'MIME type', value: file.type || 'unknown' },
        { label: 'File size', value: `${formatBytes(file.size)} (${file.size.toLocaleString()} bytes)` },
        { label: 'Dimensions', value: `${img.naturalWidth} × ${img.naturalHeight}` },
        { label: 'Last modified', value: new Date(file.lastModified).toLocaleString() },
      ];
      const type = file.type;
      const extra = type.includes('jpeg') ? parseJpegExif(buffer) : type.includes('png') ? parsePngText(buffer) : [];
      setFileInfo(info);
      setRows(extra);
      if (!extra.length) setError('No embedded EXIF/text metadata was found in this file. Browsers may also strip metadata from camera uploads before they reach the page.');
    } catch { setError('Could not read metadata from this file.'); }
  };

  return (
    <div className="space-y-5">
      <Panel className="space-y-4 text-center">
        <label className="flex cursor-pointer flex-col items-center rounded-2xl border-2 border-dashed border-slate-200 p-8 hover:border-indigo-400 dark:border-white/15">
          <span className="text-sm font-semibold dark:text-white">{fileName || 'Choose an image to inspect'}</span>
          <span className="mt-1 text-xs text-slate-400">JPEG EXIF and PNG text chunks are read locally from the file bytes</span>
          <input type="file" accept="image/*" className="hidden" onChange={(e) => void inspect(e.target.files?.[0])} />
        </label>
        {error && <Notice tone="warning">{error}</Notice>}
      </Panel>
      {(fileInfo.length > 0 || rows.length > 0) && (
        <Panel className="overflow-x-auto p-0 sm:p-0">
          <table className="w-full min-w-[480px] text-left text-sm">
            <tbody>
              {[...fileInfo, ...rows].map((row, i) => (
                <tr key={i} className="border-b border-slate-50 dark:border-white/[.04]">
                  <td className="w-44 px-4 py-2.5 font-semibold text-slate-500 dark:text-slate-400">{row.label}</td>
                  <td className="break-words px-4 py-2.5" dir="auto">{row.value}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="flex justify-end p-3">
            <CopyButton text={[...fileInfo, ...rows].map((r) => `${r.label}: ${r.value}`).join('\n')} label="Copy report" />
          </div>
        </Panel>
      )}
      {!fileInfo.length && !error && <EmptyState title="No image inspected yet" description="Choose an image to see its file information and embedded metadata." />}
    </div>
  );
}

/* ---------- 54. Image to Base64 ---------- */
function bytesToBase64(bytes: Uint8Array) {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  return btoa(binary);
}
function sniffImageType(bytes: Uint8Array) {
  if (bytes[0] === 0x89 && bytes[1] === 0x50) return 'image/png';
  if (bytes[0] === 0xff && bytes[1] === 0xd8) return 'image/jpeg';
  if (bytes[0] === 0x47 && bytes[1] === 0x49) return 'image/gif';
  if (bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[8] === 0x57) return 'image/webp';
  if (bytes[0] === 0x3c) return 'image/svg+xml';
  return 'application/octet-stream';
}

export function ImageBase64Tool() {
  const [dataUrl, setDataUrl] = useState('');
  const [base64Text, setBase64Text] = useState('');
  const [decodeInput, setDecodeInput] = useState('');
  const [decodedUrl, setDecodedUrl] = useState('');
  const decodedUrlRef = useRef('');
  const [decodedBlob, setDecodedBlob] = useState<Blob | null>(null);
  const [error, setError] = useState('');

  const encodeFile = async (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) { setError('Please choose a valid image file.'); return; }
    if (file.size > MAX_IMAGE_BYTES) { setError('This image is too large. Choose one smaller than 25 MB.'); return; }
    setError('');
    const bytes = new Uint8Array(await file.arrayBuffer());
    const b64 = bytesToBase64(bytes);
    setBase64Text(b64);
    setDataUrl(`data:${file.type || sniffImageType(bytes)};base64,${b64}`);
  };

  useEffect(() => () => { if (decodedUrlRef.current) URL.revokeObjectURL(decodedUrlRef.current); }, []);

  const decode = () => {
    if (decodedUrlRef.current) { URL.revokeObjectURL(decodedUrlRef.current); decodedUrlRef.current = ''; }
    setError(''); setDecodedUrl(''); setDecodedBlob(null);
    let text = decodeInput.trim();
    const comma = text.indexOf(',');
    if (text.startsWith('data:') && comma >= 0) text = text.slice(comma + 1);
    text = text.replace(/\s+/g, '');
    if (!text) return;
    if (!/^[A-Za-z0-9+/=_-]+$/.test(text)) { setError('This does not look like valid Base64.'); return; }
    try {
      const normalized = text.replace(/-/g, '+').replace(/_/g, '/');
      const binary = atob(normalized);
      const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
      const type = sniffImageType(bytes);
      const blob = new Blob([bytes as BlobPart], { type });
      setDecodedBlob(blob);
      const url = URL.createObjectURL(blob);
      decodedUrlRef.current = url;
      setDecodedUrl(url);
    } catch { setError('Decoding failed. Check for missing or extra characters.'); }
  };

  return (
    <div className="space-y-5">
      {error && <Notice tone="error">{error}</Notice>}
      <Panel className="space-y-4">
        <h3 className="font-semibold dark:text-white">Encode image to Base64</h3>
        <label className="flex cursor-pointer flex-col items-center rounded-2xl border-2 border-dashed border-slate-200 p-6 text-center hover:border-indigo-400 dark:border-white/15">
          <span className="text-sm font-semibold dark:text-white">Choose an image file</span>
          <input type="file" accept="image/*" className="hidden" onChange={(e) => void encodeFile(e.target.files?.[0])} />
        </label>
        {dataUrl && (
          <>
            <div className="flex items-center justify-between"><span className="text-sm font-semibold text-slate-600 dark:text-slate-300">Pure Base64</span><CopyButton text={base64Text} /></div>
            <Textarea rows={6} readOnly value={base64Text} dir="ltr" className="font-mono text-[11px]" />
            <div className="flex items-center justify-between"><span className="text-sm font-semibold text-slate-600 dark:text-slate-300">Data URL</span><CopyButton text={dataUrl} label="Copy data URL" /></div>
            <Textarea rows={4} readOnly value={dataUrl} dir="ltr" className="font-mono text-[11px]" />
          </>
        )}
      </Panel>
      <Panel className="space-y-4">
        <h3 className="font-semibold dark:text-white">Decode Base64 to image</h3>
        <Field label="Base64 or data URL"><Textarea rows={6} dir="ltr" value={decodeInput} onChange={(e) => setDecodeInput(e.target.value)} className="font-mono text-[11px]" placeholder="Paste Base64 or a data:image… URL…" /></Field>
        <div className="flex flex-wrap gap-2">
          <Button onClick={decode}>Decode image</Button>
          {decodedBlob && <Button variant="secondary" onClick={() => downloadBlob(decodedBlob, `decoded-image.${decodedBlob.type.split('/')[1]?.replace('+xml', '') || 'bin'}`)}>Download image</Button>}
        </div>
        {decodedUrl && <img src={decodedUrl} alt="Decoded image preview" className="max-h-72 rounded-2xl border border-slate-200 object-contain dark:border-white/10" />}
      </Panel>
    </div>
  );
}

/* ---------- 55. SVG Optimizer ---------- */
export function SVGOptimizer() {
  const [input, setInput] = useState('');
  const [removeComments, setRemoveComments] = useState(true);
  const [removeMetadata, setRemoveMetadata] = useState(true);
  const [precision, setPrecision] = useState(2);
  const [error, setError] = useState('');
  const output = useMemo(() => {
    if (!input.trim()) return { text: '', stats: null as null | { before: number; after: number } };
    let text = input;
    if (removeComments) text = text.replace(/<!--[\s\S]*?-->/g, '');
    if (removeMetadata) text = text.replace(/<metadata[\s\S]*?<\/metadata>/gi, '').replace(/<title[\s\S]*?<\/title>/gi, '').replace(/<desc[\s\S]*?<\/desc>/gi, '');
    text = text.replace(/<svg\b([^>]*)>/i, (_m, attrs: string) => `<svg${attrs.replace(/\s*(?:inkscape|sketch|sodipodi|xml):[^\s=]+="[^"]*"/gi, '')}>`);
    text = text.replace(/\sxmlns:(?:inkscape|sodipodi|sketch)="[^"]*"/gi, '');
    if (precision <= 3) {
      text = text.replace(/-?\d*\.\d+/g, (num) => {
        const value = Number(num);
        if (!Number.isFinite(value)) return num;
        return String(Number(value.toFixed(precision)));
      });
    }
    text = text.replace(/>\s+</g, '><').trim();
    return { text, stats: { before: new Blob([input]).size, after: new Blob([text]).size } };
  }, [input, removeComments, removeMetadata, precision]);
  const previewHtml = useMemo(() => output.text ? DOMPurify.sanitize(output.text, { USE_PROFILES: { svg: true, svgFilters: true } }) : '', [output.text]);
  const loadFile = async (file?: File) => {
    if (!file) return;
    if (!file.type.includes('svg') && !file.name.toLowerCase().endsWith('.svg')) { setError('Please choose an SVG file.'); return; }
    setError(''); setInput(await file.text());
  };
  return (
    <div className="space-y-5">
      {error && <Notice tone="error">{error}</Notice>}
      <Panel className="space-y-4">
        <div className="grid gap-1 sm:grid-cols-3">
          <Toggle checked={removeComments} onChange={setRemoveComments} label="Remove comments" />
          <Toggle checked={removeMetadata} onChange={setRemoveMetadata} label="Remove metadata & titles" />
          <Field label={`Number precision · ${precision}`}><input type="range" min={0} max={4} value={precision} onChange={(e) => setPrecision(Number(e.target.value))} className="mt-3 w-full accent-indigo-600" /></Field>
        </div>
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold hover:bg-slate-50 dark:border-white/15 dark:hover:bg-white/[.06]">
          Open .svg file
          <input type="file" accept=".svg,image/svg+xml" className="hidden" onChange={(e) => void loadFile(e.target.files?.[0])} />
        </label>
        <Field label="SVG markup"><Textarea rows={10} dir="ltr" value={input} onChange={(e) => setInput(e.target.value)} className="font-mono text-xs" placeholder="<svg xmlns=…>" /></Field>
      </Panel>
      {output.stats && (
        <>
          <div className="grid grid-cols-3 gap-3">
            <Stat label="Before" value={formatBytes(output.stats.before)} />
            <Stat label="After" value={formatBytes(output.stats.after)} />
            <Stat label="Saved" value={output.stats.before ? `${Math.max(0, Math.round((1 - output.stats.after / output.stats.before) * 100))}%` : '—'} />
          </div>
          <Panel>
            <div className="flex items-center justify-between">
              <h3 className="font-semibold dark:text-white">Optimized SVG</h3>
              <div className="flex gap-2"><CopyButton text={output.text} /><Button size="sm" variant="secondary" onClick={() => downloadText(output.text, 'optimized.svg', 'image/svg+xml')}><span>Download SVG</span></Button></div>
            </div>
            <Textarea rows={9} readOnly dir="ltr" value={output.text} className="mt-3 font-mono text-xs" />
            {previewHtml && (
              <div className="mt-4">
                <p className="mb-2 text-xs font-semibold text-slate-400">Preview (sanitized)</p>
                <div className="flex min-h-40 items-center justify-center rounded-2xl bg-slate-50 p-4 dark:bg-white/[.04] [&>svg]:max-h-56 [&>svg]:max-w-full" dangerouslySetInnerHTML={{ __html: previewHtml }} />
              </div>
            )}
          </Panel>
        </>
      )}
    </div>
  );
}

/* ---------- 56. Image Pixelate ---------- */
export function ImagePixelate() {
  const source = useLoadedImage();
  const [block, setBlock] = useState(16);
  const previewRef = useRef<HTMLCanvasElement | null>(null);
  const { toast } = useHub();
  useEffect(() => {
    const canvas = previewRef.current;
    if (!canvas || !source.loaded) return;
    const { img } = source.loaded;
    canvas.width = img.naturalWidth; canvas.height = img.naturalHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const small = document.createElement('canvas');
    small.width = Math.max(1, Math.round(img.naturalWidth / block));
    small.height = Math.max(1, Math.round(img.naturalHeight / block));
    const sctx = small.getContext('2d');
    if (!sctx) return;
    sctx.drawImage(img, 0, 0, small.width, small.height);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(small, 0, 0, canvas.width, canvas.height);
  }, [source.loaded, block]);
  if (!source.loaded) {
    return (
      <Panel className="space-y-4 text-center">
        <label className="flex cursor-pointer flex-col items-center rounded-2xl border-2 border-dashed border-slate-200 p-10 hover:border-indigo-400 dark:border-white/15">
          <span className="text-sm font-semibold dark:text-white">Choose an image to pixelate</span>
          <input type="file" accept="image/*" className="hidden" onChange={(e) => void source.select(e.target.files?.[0])} />
        </label>
        {source.error && <Notice tone="error">{source.error}</Notice>}
      </Panel>
    );
  }
  return (
    <div className="space-y-5">
      {source.error && <Notice tone="error">{source.error}</Notice>}
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <Panel><canvas ref={previewRef} className="max-h-[540px] w-full rounded-2xl bg-slate-100 object-contain dark:bg-white/[.04]" style={{ imageRendering: 'pixelated' }} /></Panel>
        <Panel className="space-y-4">
          <Field label={`Pixel size · ${block}px`}><input type="range" min={2} max={100} value={block} onChange={(e) => setBlock(Number(e.target.value))} className="w-full accent-indigo-600" /></Field>
          <p className="text-xs text-slate-400">Larger pixels make a stronger mosaic. The original resolution is kept on export.</p>
          <Button className="w-full" onClick={() => { if (previewRef.current) void downloadCanvas(previewRef.current, 'pixelated-image.png').then(() => toast('Pixelated image downloaded')); }}>Download PNG</Button>
          <Button variant="ghost" className="w-full" onClick={source.clear}>Choose another image</Button>
        </Panel>
      </div>
    </div>
  );
}

/* ---------- 57. Image Flip and Rotate ---------- */
export function ImageRotateFlip() {
  const source = useLoadedImage();
  const [quarter, setQuarter] = useState(0); // 90-degree steps
  const [angle, setAngle] = useState(0); // fine angle -45..45
  const [flipH, setFlipH] = useState(false);
  const [flipV, setFlipV] = useState(false);
  const [background, setBackground] = useState<'transparent' | 'white' | 'black'>('white');
  const previewRef = useRef<HTMLCanvasElement | null>(null);
  const { toast } = useHub();

  const draw = (ctx: CanvasRenderingContext2D, W: number, H: number) => {
    if (!source.loaded) return;
    const total = (quarter * 90 + angle) * Math.PI / 180;
    const cos = Math.abs(Math.cos(total)), sin = Math.abs(Math.sin(total));
    const outW = Math.ceil(W * cos + H * sin), outH = Math.ceil(W * sin + H * cos);
    ctx.canvas.width = outW; ctx.canvas.height = outH;
    if (background !== 'transparent') { ctx.fillStyle = background; ctx.fillRect(0, 0, outW, outH); }
    ctx.translate(outW / 2, outH / 2);
    ctx.rotate(total);
    ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
    ctx.drawImage(source.loaded.img, -W / 2, -H / 2, W, H);
  };

  useEffect(() => {
    const canvas = previewRef.current;
    if (!canvas || !source.loaded) return;
    const ctx = canvas.getContext('2d');
    if (ctx) draw(ctx, source.loaded.img.naturalWidth, source.loaded.img.naturalHeight);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source.loaded, quarter, angle, flipH, flipV, background]);

  if (!source.loaded) {
    return (
      <Panel className="space-y-4 text-center">
        <label className="flex cursor-pointer flex-col items-center rounded-2xl border-2 border-dashed border-slate-200 p-10 hover:border-indigo-400 dark:border-white/15">
          <span className="text-sm font-semibold dark:text-white">Choose an image to rotate or flip</span>
          <input type="file" accept="image/*" className="hidden" onChange={(e) => void source.select(e.target.files?.[0])} />
        </label>
        {source.error && <Notice tone="error">{source.error}</Notice>}
      </Panel>
    );
  }
  const totalAngle = ((quarter * 90 + angle) % 360 + 360) % 360;
  return (
    <div className="space-y-5">
      {source.error && <Notice tone="error">{source.error}</Notice>}
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <Panel><canvas ref={previewRef} className="max-h-[540px] w-full rounded-2xl bg-slate-100 object-contain dark:bg-white/[.04]" /></Panel>
        <Panel className="space-y-4">
          <div className="flex gap-2">
            <Button size="sm" className="flex-1" variant="secondary" onClick={() => setQuarter((q) => q + 3)}><span>Rotate left</span></Button>
            <Button size="sm" className="flex-1" variant="secondary" onClick={() => setQuarter((q) => q + 1)}><span>Rotate right</span></Button>
          </div>
          <Field label={`Fine angle · ${angle}°`}><input type="range" min={-45} max={45} value={angle} onChange={(e) => setAngle(Number(e.target.value))} className="w-full accent-indigo-600" /></Field>
          <Toggle checked={flipH} onChange={setFlipH} label="Flip horizontally" />
          <Toggle checked={flipV} onChange={setFlipV} label="Flip vertically" />
          <Field label="Corner background"><Select value={background} onChange={(e) => setBackground(e.target.value as typeof background)}><option value="white">White</option><option value="black">Black</option><option value="transparent">Transparent</option></Select></Field>
          <Stat label="Rotation" value={`${totalAngle}°`} />
          <Button className="w-full" onClick={() => { if (previewRef.current) void downloadCanvas(previewRef.current, 'rotated-image.png').then(() => toast('Rotated image downloaded')); }}>Download PNG</Button>
          <Button variant="ghost" className="w-full" onClick={() => { setQuarter(0); setAngle(0); setFlipH(false); setFlipV(false); }}>Reset transforms</Button>
          <Button variant="ghost" className="w-full" onClick={source.clear}>Choose another image</Button>
        </Panel>
      </div>
    </div>
  );
}

/* ---------- 58. Image Border Generator ---------- */
export function ImageBorderGenerator() {
  const source = useLoadedImage();
  const [border, setBorder] = useState(24);
  const [padding, setPadding] = useState(16);
  const [radius, setRadius] = useState(12);
  const [borderColor, setBorderColor] = useState('#4f46e5');
  const [paddingColor, setPaddingColor] = useState('#ffffff');
  const [shadow, setShadow] = useState(true);
  const previewRef = useRef<HTMLCanvasElement | null>(null);

  const draw = (ctx: CanvasRenderingContext2D) => {
    if (!source.loaded) return;
    const { img } = source.loaded;
    const inner = border + padding;
    const W = img.naturalWidth + inner * 2, H = img.naturalHeight + inner * 2;
    ctx.canvas.width = W; ctx.canvas.height = H;
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    if (shadow) { ctx.shadowColor = 'rgba(15,23,42,0.35)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 16; }
    traceRoundRect(ctx, 0, 0, W, H, radius);
    ctx.fillStyle = borderColor; ctx.fill();
    ctx.restore();
    traceRoundRect(ctx, border, border, W - border * 2, H - border * 2, Math.max(0, radius - border / 2));
    ctx.fillStyle = paddingColor; ctx.fill();
    ctx.save();
    traceRoundRect(ctx, inner, inner, img.naturalWidth, img.naturalHeight, Math.max(0, radius - inner / 2));
    ctx.clip();
    ctx.drawImage(img, inner, inner);
    ctx.restore();
  };

  useEffect(() => {
    const canvas = previewRef.current;
    if (!canvas || !source.loaded) return;
    const ctx = canvas.getContext('2d');
    if (ctx) draw(ctx);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source.loaded, border, padding, radius, borderColor, paddingColor, shadow]);

  if (!source.loaded) {
    return (
      <Panel className="space-y-4 text-center">
        <label className="flex cursor-pointer flex-col items-center rounded-2xl border-2 border-dashed border-slate-200 p-10 hover:border-indigo-400 dark:border-white/15">
          <span className="text-sm font-semibold dark:text-white">Choose an image to frame</span>
          <input type="file" accept="image/*" className="hidden" onChange={(e) => void source.select(e.target.files?.[0])} />
        </label>
        {source.error && <Notice tone="error">{source.error}</Notice>}
      </Panel>
    );
  }
  return (
    <div className="space-y-5">
      {source.error && <Notice tone="error">{source.error}</Notice>}
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <Panel className="bg-[repeating-conic-gradient(#e2e8f0_0%_25%,#fff_0%_50%)] bg-[length:20px_20px] dark:bg-[repeating-conic-gradient(#1e293b_0%_25%,#0f172a_0%_50%)]">
          <canvas ref={previewRef} className="mx-auto max-h-[520px] max-w-full" />
        </Panel>
        <Panel className="space-y-4">
          <Field label={`Border width · ${border}px`}><input type="range" min={0} max={120} value={border} onChange={(e) => setBorder(Number(e.target.value))} className="w-full accent-indigo-600" /></Field>
          <Field label={`Inner padding · ${padding}px`}><input type="range" min={0} max={120} value={padding} onChange={(e) => setPadding(Number(e.target.value))} className="w-full accent-indigo-600" /></Field>
          <Field label={`Corner radius · ${radius}px`}><input type="range" min={0} max={80} value={radius} onChange={(e) => setRadius(Number(e.target.value))} className="w-full accent-indigo-600" /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Border color"><Input type="color" value={borderColor} onChange={(e) => setBorderColor(e.target.value)} className="p-1.5" /></Field>
            <Field label="Padding color"><Input type="color" value={paddingColor} onChange={(e) => setPaddingColor(e.target.value)} className="p-1.5" /></Field>
          </div>
          <Toggle checked={shadow} onChange={setShadow} label="Drop shadow" />
          <Button className="w-full" onClick={() => { if (previewRef.current) void downloadCanvas(previewRef.current, 'framed-image.png'); }}>Download PNG</Button>
          <Button variant="ghost" className="w-full" onClick={source.clear}>Choose another image</Button>
        </Panel>
      </div>
    </div>
  );
}

/* ---------- 59. Photo Collage Maker ---------- */
type CollageImage = { id: string; img: HTMLImageElement; url: string; name: string };
export function PhotoCollageMaker() {
  const [images, setImages] = useState<CollageImage[]>([]);
  const [layout, setLayout] = useState<'grid2' | 'grid3' | 'stripH' | 'stripV'>('grid2');
  const [gap, setGap] = useState(12);
  const [bg, setBg] = useState('#0f172a');
  const [radius, setRadius] = useState(16);
  const [error, setError] = useState('');
  const previewRef = useRef<HTMLCanvasElement | null>(null);
  const { toast } = useHub();

  const addFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    setError('');
    const added: CollageImage[] = [];
    for (const file of Array.from(files)) {
      if (!file.type.startsWith('image/')) { setError('Only image files can be added to the collage.'); continue; }
      if (file.size > MAX_IMAGE_BYTES) { setError('One image is larger than 25 MB and was skipped.'); continue; }
      try { const img = await loadImage(file); added.push({ id: uid(), img, url: URL.createObjectURL(file), name: file.name }); }
      catch { setError('One image could not be read and was skipped.'); }
    }
    setImages((prev) => [...prev, ...added].slice(0, 9));
  };

  const draw = (ctx: CanvasRenderingContext2D) => {
    const list = images;
    const W = 1600;
    let H = 1200; let cols = 2; let rows = 2;
    if (layout === 'grid3') { cols = 3; rows = 3; H = 1600; }
    if (layout === 'stripH') { cols = Math.max(1, list.length); rows = 1; H = 900; }
    if (layout === 'stripV') { cols = 1; rows = Math.max(1, list.length); H = 1600; }
    ctx.canvas.width = W; ctx.canvas.height = H;
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    const cellW = (W - gap * (cols + 1)) / cols;
    const cellH = (H - gap * (rows + 1)) / rows;
    list.slice(0, cols * rows).forEach((item, i) => {
      const col = i % cols, row = Math.floor(i / cols);
      const x = gap + col * (cellW + gap), y = gap + row * (cellH + gap);
      ctx.save();
      traceRoundRect(ctx, x, y, cellW, cellH, radius);
      ctx.clip();
      const scale = Math.max(cellW / item.img.naturalWidth, cellH / item.img.naturalHeight);
      const dw = item.img.naturalWidth * scale, dh = item.img.naturalHeight * scale;
      ctx.drawImage(item.img, x + (cellW - dw) / 2, y + (cellH - dh) / 2, dw, dh);
      ctx.restore();
    });
  };

  useEffect(() => {
    const canvas = previewRef.current;
    if (!canvas || !images.length) return;
    const ctx = canvas.getContext('2d');
    if (ctx) draw(ctx);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [images, layout, gap, bg, radius]);

  return (
    <div className="space-y-5">
      {error && <Notice tone="error">{error}</Notice>}
      <Panel className="space-y-4">
        <label className="flex cursor-pointer flex-col items-center rounded-2xl border-2 border-dashed border-slate-200 p-6 text-center hover:border-indigo-400 dark:border-white/15">
          <span className="text-sm font-semibold dark:text-white">Add up to 9 images</span>
          <span className="mt-1 text-xs text-slate-400">PNG, JPG or WebP · combined locally</span>
          <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => { void addFiles(e.target.files); e.target.value = ''; }} />
        </label>
        {images.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {images.map((item) => (
              <span key={item.id} className="inline-flex items-center gap-2 rounded-full bg-slate-100 py-1 pl-3 pr-1 text-xs font-medium dark:bg-white/[.06]">
                <span className="max-w-[140px] truncate">{item.name}</span>
                <button aria-label={`Remove ${item.name}`} className="rounded-full bg-white px-1.5 py-0.5 dark:bg-white/10" onClick={() => { URL.revokeObjectURL(item.url); setImages((prev) => prev.filter((x) => x.id !== item.id)); }}>×</button>
              </span>
            ))}
          </div>
        )}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Layout"><Select value={layout} onChange={(e) => setLayout(e.target.value as typeof layout)}><option value="grid2">Grid 2 × 2</option><option value="grid3">Grid 3 × 3</option><option value="stripH">Horizontal strip</option><option value="stripV">Vertical strip</option></Select></Field>
          <Field label={`Gap · ${gap}px`}><input type="range" min={0} max={48} value={gap} onChange={(e) => setGap(Number(e.target.value))} className="mt-3 w-full accent-indigo-600" /></Field>
          <Field label={`Corner radius · ${radius}px`}><input type="range" min={0} max={48} value={radius} onChange={(e) => setRadius(Number(e.target.value))} className="mt-3 w-full accent-indigo-600" /></Field>
          <Field label="Background"><Input type="color" value={bg} onChange={(e) => setBg(e.target.value)} className="p-1.5" /></Field>
        </div>
      </Panel>
      {images.length ? (
        <Panel className="space-y-4">
          <canvas ref={previewRef} className="max-h-[560px] w-full rounded-2xl object-contain" />
          <Button onClick={() => { if (previewRef.current) void downloadCanvas(previewRef.current, 'photo-collage.png').then(() => toast('Collage downloaded')); }}>Download collage PNG</Button>
        </Panel>
      ) : (
        <EmptyState title="No photos yet" description="Add at least one image to build your collage." />
      )}
    </div>
  );
}

/* ---------- 60. Image Splitter ---------- */
export function ImageSplitter() {
  const source = useLoadedImage();
  const [rows, setRows] = useState(2);
  const [cols, setCols] = useState(2);
  const [tiles, setTiles] = useState<Array<{ url: string; blob: Blob; name: string }>>([]);
  const { toast } = useHub();

  const split = async () => {
    if (!source.loaded) return;
    tiles.forEach((t) => URL.revokeObjectURL(t.url));
    const { img } = source.loaded;
    const tileW = Math.floor(img.naturalWidth / cols), tileH = Math.floor(img.naturalHeight / rows);
    const made: Array<{ url: string; blob: Blob; name: string }> = [];
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const canvas = document.createElement('canvas');
        canvas.width = c === cols - 1 ? img.naturalWidth - c * tileW : tileW;
        canvas.height = r === rows - 1 ? img.naturalHeight - r * tileH : tileH;
        const ctx = canvas.getContext('2d');
        if (!ctx) continue;
        ctx.drawImage(img, c * tileW, r * tileH, canvas.width, canvas.height, 0, 0, canvas.width, canvas.height);
        try {
          const blob = await canvasToBlob(canvas, 'image/png');
          made.push({ blob, url: URL.createObjectURL(blob), name: `tile-${r + 1}-${c + 1}.png` });
        } catch { /* skip tile */ }
      }
    }
    setTiles(made);
    if (made.length) toast(`${made.length} tiles created`);
  };

  if (!source.loaded) {
    return (
      <Panel className="space-y-4 text-center">
        <label className="flex cursor-pointer flex-col items-center rounded-2xl border-2 border-dashed border-slate-200 p-10 hover:border-indigo-400 dark:border-white/15">
          <span className="text-sm font-semibold dark:text-white">Choose an image to split</span>
          <input type="file" accept="image/*" className="hidden" onChange={(e) => { setTiles([]); void source.select(e.target.files?.[0]); }} />
        </label>
        {source.error && <Notice tone="error">{source.error}</Notice>}
      </Panel>
    );
  }
  return (
    <div className="space-y-5">
      {source.error && <Notice tone="error">{source.error}</Notice>}
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <Panel>
          <div className="relative inline-block max-w-full overflow-hidden rounded-2xl">
            <img src={source.loaded.url} alt="Image to split" className="block max-h-[520px] max-w-full" />
            {Array.from({ length: cols - 1 }, (_, i) => (
              <span key={`v${i}`} className="absolute top-0 h-full w-0.5 bg-white/80 shadow" style={{ left: `${((i + 1) / cols) * 100}%` }} />
            ))}
            {Array.from({ length: rows - 1 }, (_, i) => (
              <span key={`h${i}`} className="absolute left-0 w-full bg-white/80 shadow" style={{ top: `${((i + 1) / rows) * 100}%`, height: 2 }} />
            ))}
          </div>
          <p className="mt-3 text-xs text-slate-400">{cols} × {rows} = {cols * rows} tiles. Tiles are downloaded one by one (no ZIP library needed).</p>
        </Panel>
        <Panel className="space-y-4">
          <Field label="Columns"><Select value={cols} onChange={(e) => { setCols(Number(e.target.value)); tiles.forEach((t) => URL.revokeObjectURL(t.url)); setTiles([]); }}>{[1, 2, 3, 4].map((n) => <option key={n} value={n}>{n}</option>)}</Select></Field>
          <Field label="Rows"><Select value={rows} onChange={(e) => { setRows(Number(e.target.value)); tiles.forEach((t) => URL.revokeObjectURL(t.url)); setTiles([]); }}>{[1, 2, 3, 4].map((n) => <option key={n} value={n}>{n}</option>)}</Select></Field>
          <Button className="w-full" onClick={() => void split()}>Split image</Button>
          <Button variant="ghost" className="w-full" onClick={() => { tiles.forEach((t) => URL.revokeObjectURL(t.url)); setTiles([]); source.clear(); }}>Choose another image</Button>
        </Panel>
      </div>
      {tiles.length > 0 && (
        <Panel>
          <h3 className="mb-4 font-semibold dark:text-white">{`Tiles (${tiles.length})`}</h3>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {tiles.map((tile) => (
              <div key={tile.name} className="overflow-hidden rounded-xl border border-slate-200 dark:border-white/10">
                <img src={tile.url} alt={tile.name} className="h-36 w-full bg-slate-50 object-cover dark:bg-white/[.04]" />
                <div className="flex items-center justify-between gap-2 p-2">
                  <span className="truncate text-xs font-medium">{tile.name}</span>
                  <Button size="sm" variant="secondary" onClick={() => downloadBlob(tile.blob, tile.name)}><span>Download</span></Button>
                </div>
              </div>
            ))}
          </div>
        </Panel>
      )}
    </div>
  );
}
