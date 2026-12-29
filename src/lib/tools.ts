import { persianTools } from './persian';
import {
  AlarmClock, Baseline, BookOpen, Braces, Calculator, CalendarDays, CaseSensitive,
  CheckSquare2, Clock3, Coins, Combine, Crop, FileImage, FileText, GraduationCap,
  Hash, Image, Lightbulb, ListChecks, LockKeyhole, FileCode2,
  NotebookPen, Percent, QrCode, ScanText, Sparkles, SquarePen, StopCircle,
  TextCursorInput, TextQuote, Timer, WandSparkles, Wrench,
  Eraser, Palette, MonitorSmartphone, FileImage as FilePdfIcon, Pipette, Blend, Globe, Link2, Dices, Keyboard, AppWindow,
  GitCompare, Replace, ArrowLeftRight, CopyX, AlignLeft, Link, FileSearch, Binary, Radio, Hourglass,
  Stamp, Info, ImagePlus, PenTool, LayoutGrid, RotateCw, Frame, Images, Slice,
  FileCode, Paintbrush, Code, Regex, Lock, KeyRound, Fingerprint, Contrast, Server,
  CalendarCheck, Wallet, Receipt, Briefcase, Notebook, Scale, LayoutDashboard, Target, ClipboardList, Clipboard,
  Languages, Sigma, Atom, Superscript, Divide, ListOrdered, Ruler, Brain, Quote,
  Clock, Watch, CalendarRange, History, PiggyBank, Fuel, Wifi, FileCheck, Barcode,
  type LucideIcon,
} from 'lucide-react';

export type CategoryId =
  | 'productivity' | 'files' | 'image' | 'ai' | 'education'
  | 'calculators' | 'text' | 'developer' | 'time' | 'everyday';

export interface Category {
  id: CategoryId;
  name: string;
  description: string;
  icon: LucideIcon;
}

export interface ToolMeta {
  id: string;
  name: string;
  description: string;
  category: CategoryId;
  alsoIn?: CategoryId[];
  keywords: string[];
  icon: LucideIcon;
  popular?: boolean;
  featured?: boolean;
  local?: boolean;
}

export const categories: Category[] = [
  { id: 'productivity', name: 'Productivity', description: 'Plan, focus, and get things done.', icon: CheckSquare2 },
  { id: 'files', name: 'File & PDF Tools', description: 'Work with documents without uploads.', icon: FileText },
  { id: 'image', name: 'Image Tools', description: 'Resize, compress, convert, and read.', icon: Image },
  { id: 'ai', name: 'AI Tools', description: 'Private, on-device language intelligence.', icon: Sparkles },
  { id: 'education', name: 'Education', description: 'Learn, practice, and retain more.', icon: GraduationCap },
  { id: 'calculators', name: 'Calculators', description: 'Accurate answers for daily decisions.', icon: Calculator },
  { id: 'text', name: 'Text & Writing', description: 'Write, clean, inspect, and transform.', icon: SquarePen },
  { id: 'developer', name: 'Developer Tools', description: 'Practical utilities for building software.', icon: Braces },
  { id: 'time', name: 'Time & Date', description: 'Calculate, track, and make time count.', icon: Clock3 },
  { id: 'everyday', name: 'Everyday Utilities', description: 'Small tools that solve real problems.', icon: Wrench },
];

export const tools: ToolMeta[] = [
  { id: 'advanced-calculator', name: 'Advanced Calculator', description: 'Evaluate expressions with functions, memory, angles, and a reusable history.', category: 'calculators', alsoIn: ['everyday'], keywords: ['scientific', 'math', 'expression', 'sin', 'cos'], icon: Calculator, popular: true, local: true },
  { id: 'age-calculator', name: 'Age Calculator', description: 'Find an exact age in years, months, and days, plus the next birthday.', category: 'time', alsoIn: ['everyday'], keywords: ['birthday', 'birth', 'age', 'years'], icon: CalendarDays },
  { id: 'date-difference', name: 'Date Difference', description: 'Calculate calendar days, business days, and the exact span between dates.', category: 'time', alsoIn: ['calculators'], keywords: ['days', 'duration', 'between', 'business days'], icon: CalendarDays },
  { id: 'unit-converter', name: 'Unit Converter', description: 'Convert length, mass, temperature, volume, speed, data, area, and time.', category: 'calculators', alsoIn: ['everyday'], keywords: ['measurement', 'metric', 'imperial', 'temperature', 'weight'], icon: Percent, popular: true },
  { id: 'currency-converter', name: 'Currency Converter', description: 'Convert major currencies with timestamped rates and an honest offline fallback.', category: 'calculators', alsoIn: ['everyday'], keywords: ['money', 'exchange', 'forex', 'usd', 'eur'], icon: Coins, popular: true },
  { id: 'qr-code', name: 'QR Code Generator', description: 'Create crisp, customizable QR codes for links, text, contact details, or Wi-Fi.', category: 'everyday', keywords: ['barcode', 'link', 'wifi', 'scan'], icon: QrCode, popular: true, local: true },
  { id: 'password-generator', name: 'Password Generator', description: 'Generate cryptographically secure passwords with clear strength estimates.', category: 'everyday', alsoIn: ['developer'], keywords: ['secure', 'random', 'passphrase', 'security'], icon: LockKeyhole, popular: true, local: true },
  { id: 'pdf-merger', name: 'PDF Merger', description: 'Combine multiple PDFs in your chosen order entirely inside your browser.', category: 'files', keywords: ['combine', 'join', 'document', 'merge'], icon: Combine, popular: true, featured: true, local: true },
  { id: 'image-compressor', name: 'Image Compressor', description: 'Reduce image file size with live quality and dimension controls.', category: 'image', keywords: ['optimize', 'shrink', 'jpeg', 'webp', 'size'], icon: FileImage, popular: true, local: true },
  { id: 'image-resizer', name: 'Image Resizer', description: 'Resize images to exact dimensions while preserving aspect ratio.', category: 'image', keywords: ['dimensions', 'pixels', 'scale', 'crop'], icon: Crop, local: true },
  { id: 'image-converter', name: 'Image Format Converter', description: 'Convert images privately between PNG, JPEG, and WebP formats.', category: 'image', keywords: ['png', 'jpg', 'jpeg', 'webp', 'format'], icon: FileImage, local: true },
  { id: 'image-text', name: 'Text from Image (OCR)', description: 'Extract editable text from images with on-device optical character recognition.', category: 'image', alsoIn: ['ai'], keywords: ['ocr', 'extract', 'scan', 'recognition'], icon: ScanText, local: true },
  { id: 'word-counter', name: 'Word Counter', description: 'Count words, sentences, paragraphs, reading time, and frequent terms.', category: 'text', alsoIn: ['education'], keywords: ['essay', 'reading', 'count', 'writing'], icon: TextQuote, popular: true, local: true },
  { id: 'character-counter', name: 'Character Counter', description: 'Measure characters, spaces, lines, bytes, and common platform limits.', category: 'text', alsoIn: ['developer'], keywords: ['length', 'letters', 'twitter', 'sms'], icon: TextCursorInput, local: true },
  { id: 'case-converter', name: 'Text Case Converter', description: 'Switch between sentence, title, camel, snake, and eight other cases.', category: 'text', alsoIn: ['developer'], keywords: ['uppercase', 'lowercase', 'capitalize', 'camelcase'], icon: CaseSensitive, local: true },
  { id: 'text-cleaner', name: 'Text Cleaner', description: 'Remove duplicate lines, extra spaces, blank lines, and formatting noise.', category: 'text', keywords: ['whitespace', 'duplicates', 'format', 'clean'], icon: WandSparkles, local: true },
  { id: 'json-formatter', name: 'JSON Formatter', description: 'Validate, format, minify, sort, inspect, and download JSON data.', category: 'developer', keywords: ['json', 'validate', 'beautify', 'minify'], icon: Braces, popular: true, local: true },
  { id: 'markdown-previewer', name: 'Markdown Previewer', description: 'Write Markdown with a sanitized live preview and HTML export.', category: 'text', alsoIn: ['developer'], keywords: ['readme', 'md', 'html', 'preview', 'editor'], icon: FileCode2, featured: true, local: true },
  { id: 'todo-list', name: 'To-do List', description: 'Organize tasks with priorities, due dates, filters, and local saving.', category: 'productivity', keywords: ['tasks', 'checklist', 'todo', 'organize'], icon: ListChecks, popular: true, featured: true, local: true },
  { id: 'notes', name: 'Notes', description: 'Write and search multiple notes with automatic local saving.', category: 'productivity', alsoIn: ['text'], keywords: ['notebook', 'write', 'memo', 'autosave'], icon: NotebookPen, local: true },
  { id: 'pomodoro', name: 'Pomodoro Timer', description: 'Focus in customizable work and break cycles with session tracking.', category: 'productivity', alsoIn: ['time'], keywords: ['focus', 'study', '25', 'break'], icon: Timer, local: true },
  { id: 'stopwatch', name: 'Stopwatch', description: 'Measure elapsed time precisely and record unlimited laps.', category: 'time', keywords: ['timer', 'laps', 'elapsed', 'milliseconds'], icon: StopCircle },
  { id: 'countdown', name: 'Countdown Timer', description: 'Count down to a duration or a specific date with pause and alerts.', category: 'time', alsoIn: ['productivity'], keywords: ['deadline', 'event', 'alarm', 'timer'], icon: AlarmClock },
  { id: 'flashcards', name: 'Flashcard Creator', description: 'Create decks, study with spaced feedback, shuffle, and export cards.', category: 'education', keywords: ['study', 'memory', 'deck', 'learn'], icon: BookOpen, local: true },
  { id: 'basic-math', name: 'Basic Math Calculator', description: 'A clear four-function calculator with percentages and calculation steps.', category: 'calculators', alsoIn: ['education'], keywords: ['addition', 'subtract', 'multiply', 'divide', 'arithmetic'], icon: Hash },
  { id: 'study-planner', name: 'Study Planner', description: 'Plan focused study sessions by subject, date, duration, and priority.', category: 'education', alsoIn: ['productivity'], keywords: ['schedule', 'exam', 'homework', 'revision'], icon: GraduationCap, local: true },
  { id: 'quiz-generator', name: 'Quiz Generator', description: 'Turn your own study notes into editable, on-device practice questions.', category: 'education', alsoIn: ['ai'], keywords: ['questions', 'test', 'practice', 'multiple choice'], icon: Lightbulb, featured: true, local: true },
  { id: 'summarizer', name: 'Smart Summarizer', description: 'Extract the most relevant sentences from text using a transparent local algorithm.', category: 'ai', alsoIn: ['text', 'education'], keywords: ['summary', 'summarize', 'condense', 'key points'], icon: WandSparkles, featured: true, local: true },
  { id: 'readability', name: 'Readability Checker', description: 'Measure reading ease, grade level, sentence length, and complex wording.', category: 'ai', alsoIn: ['text', 'education'], keywords: ['flesch', 'grade', 'clarity', 'reading level'], icon: Baseline, local: true },
  { id: 'background-remover', name: 'Background Remover', description: 'Remove solid image backgrounds locally using color-distance transparency.', category: 'image', alsoIn: ['ai'], keywords: ['transparent', 'png', 'cutout', 'background', 'remove'], icon: Eraser, featured: true, local: true },
  { id: 'color-palette', name: 'Color Palette Generator', description: 'Create harmonious palettes, lock colors, extract from images, and export CSS or PNG.', category: 'image', alsoIn: ['developer'], keywords: ['colors', 'hex', 'rgb', 'hsl', 'palette', 'design'], icon: Palette, popular: true, local: true },
  { id: 'screenshot-mockup', name: 'Screenshot Mockup Generator', description: 'Frame screenshots inside laptop, desktop, tablet, and phone mockups with gradients.', category: 'image', alsoIn: ['everyday'], keywords: ['mockup', 'frame', 'device', 'laptop', 'phone', 'screenshot'], icon: MonitorSmartphone, local: true },
  { id: 'pdf-to-image', name: 'PDF to Image Converter', description: 'Prepare PDF pages for PNG or JPG export with format and quality controls.', category: 'files', alsoIn: ['image'], keywords: ['pdf', 'png', 'jpg', 'convert', 'pages'], icon: FilePdfIcon, local: true },
  { id: 'image-color-picker', name: 'Image Color Picker', description: 'Click any pixel on an uploaded image to copy HEX, RGB, and HSL values.', category: 'image', alsoIn: ['developer'], keywords: ['eyedropper', 'pipette', 'hex', 'rgb', 'color picker'], icon: Pipette, local: true },
  { id: 'css-gradient', name: 'CSS Gradient Generator', description: 'Build linear, radial, and conic CSS gradients with live preview and presets.', category: 'developer', alsoIn: ['image'], keywords: ['css', 'gradient', 'linear', 'radial', 'conic', 'background'], icon: Blend, local: true },
  { id: 'seo-meta-checker', name: 'SEO Meta Checker', description: 'Inspect title, meta description, canonical, Open Graph, and headings from HTML or URL.', category: 'developer', alsoIn: ['text'], keywords: ['seo', 'meta', 'open graph', 'canonical', 'title', 'checker'], icon: Globe, local: true },
  { id: 'url-encoder', name: 'URL Encoder / Decoder', description: 'Live percent-encoding and decoding for URLs and query parameters.', category: 'developer', alsoIn: ['text'], keywords: ['url', 'encode', 'decode', 'uri', 'percent'], icon: Link2, local: true },
  { id: 'random-name', name: 'Random Name Generator', description: 'Generate unique names for characters, fantasy worlds, games, projects, and brands.', category: 'everyday', alsoIn: ['text'], keywords: ['name', 'random', 'brand', 'fantasy', 'project', 'character'], icon: Dices, local: true },
  { id: 'typing-speed', name: 'Typing Speed Test', description: 'Test your typing speed in English or Persian with live WPM, accuracy, and timer modes.', category: 'education', alsoIn: ['productivity'], keywords: ['typing', 'wpm', 'speed', 'accuracy', 'keyboard', 'test'], icon: Keyboard, popular: true, local: true },
  { id: 'favicon-generator', name: 'Favicon Generator', description: 'Create text or image favicons in standard sizes with browser tab preview and HTML tags.', category: 'developer', alsoIn: ['image'], keywords: ['favicon', 'icon', 'png', 'apple touch', 'html', 'tab'], icon: AppWindow, local: true },
  { id: 'text-diff-checker', name: 'Text Diff Checker', description: 'Compare two texts word by word and see exactly what was added, removed, or changed.', category: 'text', keywords: ['compare texts differences diff changed added removed words'], icon: GitCompare, local: true },
  { id: 'find-and-replace', name: 'Find and Replace', description: 'Search and replace text with literal or pattern matching, match counts, and a live preview.', category: 'text', keywords: ['search replace find pattern bulk edit'], icon: Replace, local: true },
  { id: 'text-reverser', name: 'Text Reverser', description: 'Reverse text by characters, words, or lines — useful for playful text and quick puzzles.', category: 'text', keywords: ['reverse backwards flip characters words lines'], icon: ArrowLeftRight, local: true },
  { id: 'duplicate-word-remover', name: 'Duplicate Word Remover', description: 'Remove repeated words from text — adjacent repeats or every duplicate occurrence.', category: 'text', keywords: ['deduplicate repeated words unique cleanup'], icon: CopyX, local: true },
  { id: 'lorem-ipsum-generator', name: 'Lorem Ipsum Generator', description: 'Generate placeholder Latin text by paragraphs, sentences, or words for mockups and layouts.', category: 'text', keywords: ['lorem ipsum placeholder dummy text filler'], icon: AlignLeft, local: true },
  { id: 'text-to-slug', name: 'Text to Slug Converter', description: 'Turn any title into a clean URL slug with hyphens or underscores, Unicode-aware.', category: 'text', alsoIn: ['developer'], keywords: ['slug url title permalink seo link'], icon: Link, local: true },
  { id: 'unicode-inspector', name: 'Unicode Inspector', description: 'Inspect any character: code point, UTF-8 bytes, HTML entity, and approximate script.', category: 'text', alsoIn: ['developer'], keywords: ['unicode characters codepoint utf-8 bytes entity inspector'], icon: FileSearch, local: true },
  { id: 'text-to-binary', name: 'Text to Binary Converter', description: 'Convert text to binary (UTF-8, 8 bits per byte) and back with validation.', category: 'text', alsoIn: ['developer'], keywords: ['binary bits utf-8 encode decode converter'], icon: Binary, local: true },
  { id: 'text-to-morse', name: 'Text to Morse Converter', description: 'Encode text as Morse code and decode Morse back to text, with optional audio playback.', category: 'text', keywords: ['morse code dots dashes signal decode encode'], icon: Radio, local: true },
  { id: 'reading-time-calculator', name: 'Reading Time Calculator', description: 'Estimate reading and speaking time from word count at your own pace, with break suggestions.', category: 'text', alsoIn: ['education'], keywords: ['reading time words wpm speaking duration'], icon: Hourglass, local: true },
  { id: 'image-cropper', name: 'Image Cropper', description: 'Crop images with a draggable frame and aspect-ratio presets, exported as PNG.', category: 'image', keywords: ['crop cut frame aspect ratio png trim'], icon: Crop, local: true },
  { id: 'image-watermark', name: 'Image Watermark Tool', description: 'Add a text or image watermark with position, size, color, and opacity controls.', category: 'image', keywords: ['watermark logo stamp copyright overlay'], icon: Stamp, local: true },
  { id: 'image-metadata-viewer', name: 'Image Metadata Viewer', description: 'Read file information plus JPEG EXIF and PNG text metadata directly from image bytes.', category: 'image', alsoIn: ['developer'], keywords: ['exif metadata properties camera info png text'], icon: Info, local: true },
  { id: 'image-to-base64', name: 'Image to Base64 Converter', description: 'Encode images to Base64 or data URLs, and decode Base64 back into downloadable images.', category: 'image', alsoIn: ['developer'], keywords: ['base64 data url encode decode embed'], icon: ImagePlus, local: true },
  { id: 'svg-optimizer', name: 'SVG Optimizer', description: 'Shrink SVG markup by removing comments and metadata and rounding numbers, with a sanitized preview.', category: 'image', alsoIn: ['developer'], keywords: ['svg optimize minify compress vector clean'], icon: PenTool, local: true },
  { id: 'image-pixelate', name: 'Image Pixelate Tool', description: 'Pixelate images into a mosaic for privacy blurring or retro effects, at full resolution.', category: 'image', keywords: ['pixelate mosaic blur effect pixel'], icon: LayoutGrid, local: true },
  { id: 'image-flip-rotate', name: 'Image Flip and Rotate', description: 'Rotate in 90° steps, fine-tune the angle, and flip images horizontally or vertically.', category: 'image', keywords: ['rotate flip turn angle mirror'], icon: RotateCw, local: true },
  { id: 'image-border-generator', name: 'Image Border Generator', description: 'Frame photos with styled borders, padding, rounded corners, colors, and an optional shadow.', category: 'image', keywords: ['border frame padding rounded shadow photo'], icon: Frame, local: true },
  { id: 'photo-collage-maker', name: 'Photo Collage Maker', description: 'Combine up to nine photos into grids or strips with gaps and rounded corners, exported as one PNG.', category: 'image', keywords: ['collage grid combine photos mosaic layout'], icon: Images, local: true },
  { id: 'image-splitter', name: 'Image Splitter', description: 'Split an image into a grid of equal tiles and download each tile separately.', category: 'image', keywords: ['split tiles grid slice pieces instagram'], icon: Slice, local: true },
  { id: 'html-formatter', name: 'HTML Formatter', description: 'Format messy HTML with clean indentation and helpful warnings on mismatched tags.', category: 'developer', keywords: ['html format beautify indent pretty'], icon: FileCode, local: true },
  { id: 'css-formatter', name: 'CSS Formatter', description: 'Format compact CSS into readable, indented rules while preserving comments and strings.', category: 'developer', keywords: ['css format beautify indent pretty stylesheet'], icon: Paintbrush, local: true },
  { id: 'js-formatter', name: 'JavaScript Formatter', description: 'Format JavaScript with block indentation for quick readability — no uploads, no setup.', category: 'developer', keywords: ['javascript js format beautify indent code'], icon: Code, local: true },
  { id: 'regex-tester', name: 'Regex Tester', description: 'Test regular expressions with live highlighting, match groups, and replacement preview.', category: 'developer', keywords: ['regex regular expression tester pattern match'], icon: Regex, local: true },
  { id: 'base64-encoder', name: 'Base64 Encoder / Decoder', description: 'Encode text to Base64 (URL-safe optional) and decode Base64 back to UTF-8 text.', category: 'developer', keywords: ['base64 encode decode utf-8 url safe'], icon: Lock, local: true },
  { id: 'jwt-decoder', name: 'JWT Decoder', description: 'Decode JSON Web Token header and payload locally and inspect expiry and issued-at claims.', category: 'developer', keywords: ['jwt json web token decode claims exp'], icon: KeyRound, local: true },
  { id: 'uuid-generator', name: 'UUID Generator', description: 'Generate bulk UUID v4 and time-ordered v7 identifiers with formatting options using Web Crypto.', category: 'developer', keywords: ['uuid guid random id v4 v7 generate'], icon: Fingerprint, local: true },
  { id: 'hash-generator', name: 'Hash Generator', description: 'Hash text or files with SHA-1, SHA-256, SHA-384, and SHA-512 using Web Crypto.', category: 'developer', keywords: ['hash sha256 sha1 sha512 digest checksum text file'], icon: Hash, local: true },
  { id: 'color-contrast-checker', name: 'Color Contrast Checker', description: 'Check text/background contrast ratios against WCAG AA and AAA with a live preview.', category: 'developer', alsoIn: ['image'], keywords: ['contrast wcag accessibility ratio color check'], icon: Contrast, local: true },
  { id: 'http-status-reference', name: 'HTTP Status Code Reference', description: 'Searchable reference of HTTP status codes with meanings and category groups.', category: 'developer', keywords: ['http status codes 404 500 reference meanings'], icon: Server, local: true },
  { id: 'habit-tracker', name: 'Habit Tracker', description: 'Build habits with a daily check-off grid, streaks, and completion percentages.', category: 'productivity', keywords: ['habit streak routine daily tracker check off'], icon: CalendarCheck, local: true },
  { id: 'expense-tracker', name: 'Expense Tracker', description: 'Track income and expenses with categories, balances, and CSV export.', category: 'productivity', alsoIn: ['calculators'], keywords: ['expense income budget money tracker csv'], icon: Wallet, local: true },
  { id: 'invoice-generator', name: 'Invoice Generator', description: 'Create professional invoices with items, tax, and totals — downloaded as a printable HTML file.', category: 'productivity', keywords: ['invoice billing receipt tax client payment'], icon: Receipt, local: true },
  { id: 'resume-builder', name: 'Resume Builder', description: 'Build a résumé with contact details, experience, education, and skills plus a live preview.', category: 'productivity', keywords: ['resume cv builder job application experience'], icon: Briefcase, local: true },
  { id: 'daily-journal', name: 'Daily Journal', description: 'Write dated journal entries with moods, history, and Markdown or text export.', category: 'productivity', alsoIn: ['text'], keywords: ['journal diary mood entries writing export'], icon: Notebook, local: true },
  { id: 'decision-maker', name: 'Decision Maker', description: 'Add options and let a fair random draw pick one, with a saved decision history.', category: 'productivity', alsoIn: ['everyday'], keywords: ['decision random choice pick spinner options'], icon: Scale, local: true },
  { id: 'kanban-board', name: 'Kanban Board', description: 'A simple board with To do, In progress, and Done columns and priority cards.', category: 'productivity', keywords: ['kanban board tasks columns todo workflow'], icon: LayoutDashboard, local: true },
  { id: 'goal-tracker', name: 'Goal Tracker', description: 'Set measurable goals with units and deadlines, and track progress bars to 100%.', category: 'productivity', keywords: ['goals progress target tracker milestones'], icon: Target, local: true },
  { id: 'meeting-notes', name: 'Meeting Notes', description: 'Structure meeting notes with agenda, decisions, and action items — exportable as Markdown.', category: 'productivity', keywords: ['meeting notes agenda decisions actions minutes'], icon: ClipboardList, local: true },
  { id: 'clipboard-manager', name: 'Clipboard Manager', description: 'Save copied text snippets, read your clipboard with permission, and copy them back anytime.', category: 'productivity', alsoIn: ['developer'], keywords: ['clipboard history snippets copy paste manager'], icon: Clipboard, local: true },
  { id: 'vocabulary-trainer', name: 'Vocabulary Trainer', description: 'Learn 30 useful English words with flashcards, meanings, examples, and a scored quiz.', category: 'education', keywords: ['vocabulary english words flashcards quiz learn'], icon: Languages, local: true },
  { id: 'equation-solver', name: 'Equation Solver', description: 'Solve linear and quadratic equations step by step, including complex roots when needed.', category: 'education', alsoIn: ['calculators'], keywords: ['equation solver linear quadratic algebra x'], icon: Sigma, local: true },
  { id: 'periodic-table', name: 'Periodic Table', description: 'Explore all 118 elements by symbol, category, period, and group with bilingual names.', category: 'education', keywords: ['periodic table elements chemistry atom symbol'], icon: Atom, local: true },
  { id: 'scientific-notation-converter', name: 'Scientific Notation Converter', description: 'Convert between standard numbers and scientific or engineering notation with breakdowns.', category: 'education', alsoIn: ['calculators'], keywords: ['scientific notation exponent mantissa engineering'], icon: Superscript, local: true },
  { id: 'fraction-calculator', name: 'Fraction Calculator', description: 'Add, subtract, multiply, and divide fractions with simplified, mixed, and decimal results.', category: 'education', alsoIn: ['calculators'], keywords: ['fraction calculator simplify mixed decimal gcd'], icon: Divide, local: true },
  { id: 'prime-number-checker', name: 'Prime Number Checker', description: 'Test very large numbers for primality, factor them, and count primes up to ten million.', category: 'education', alsoIn: ['calculators'], keywords: ['prime number check factorize pi sieve large'], icon: ListOrdered, local: true },
  { id: 'number-system-converter', name: 'Number System Converter', description: 'Convert numbers between binary, octal, decimal, hexadecimal, and base 36 — exactly for integers.', category: 'education', alsoIn: ['developer'], keywords: ['binary octal decimal hex base converter radix'], icon: Binary, local: true },
  { id: 'geometry-calculator', name: 'Geometry Calculator', description: 'Area, perimeter, and volume for circles, rectangles, triangles, spheres, cylinders, and boxes.', category: 'education', alsoIn: ['calculators'], keywords: ['geometry area perimeter volume circle sphere'], icon: Ruler, local: true },
  { id: 'unit-quiz-generator', name: 'Unit Quiz Generator', description: 'Practice unit conversions with generated multiple-choice questions and explanations.', category: 'education', keywords: ['unit quiz practice conversion questions test'], icon: Brain, local: true },
  { id: 'citation-generator', name: 'Citation Generator', description: 'Build APA, MLA, Chicago, and IEEE citations for books, articles, and websites, then save a bibliography.', category: 'education', alsoIn: ['text'], keywords: ['citation apa mla chicago ieee bibliography reference'], icon: Quote, local: true },
  { id: 'time-zone-converter', name: 'Time Zone Converter', description: 'Convert a date and time between any IANA time zones with UTC offsets and differences.', category: 'time', alsoIn: ['everyday'], keywords: ['time zone converter utc offset world convert'], icon: Clock, local: true },
  { id: 'world-clock', name: 'World Clock', description: 'Live clocks for cities around the world with UTC offsets and day-shift indicators.', category: 'time', alsoIn: ['everyday'], keywords: ['world clock cities live time zones'], icon: Watch, local: true },
  { id: 'calendar-generator', name: 'Calendar Generator', description: 'Generate any month calendar with navigation, today highlighting, and downloadable HTML.', category: 'time', alsoIn: ['productivity'], keywords: ['calendar month generator printable year'], icon: CalendarRange, local: true },
  { id: 'date-to-timestamp', name: 'Date to Timestamp Converter', description: 'Convert dates to Unix timestamps (seconds and milliseconds) and timestamps back to dates.', category: 'time', alsoIn: ['developer'], keywords: ['timestamp unix epoch date converter seconds'], icon: History, local: true },
  { id: 'tip-calculator', name: 'Tip Calculator', description: 'Calculate tips and split bills fairly between people with preset or custom percentages.', category: 'calculators', alsoIn: ['everyday'], keywords: ['tip calculator bill split restaurant percent'], icon: PiggyBank, local: true },
  { id: 'percentage-calculator', name: 'Percentage Calculator', description: 'Percentages of values, ratios, increases, and percentage change between two numbers.', category: 'calculators', alsoIn: ['everyday'], keywords: ['percentage calculator percent change ratio increase'], icon: Percent, local: true },
  { id: 'fuel-cost-calculator', name: 'Fuel Cost Calculator', description: 'Estimate trip fuel use and cost from distance, consumption, and fuel price.', category: 'calculators', alsoIn: ['everyday'], keywords: ['fuel cost trip petrol consumption litres km'], icon: Fuel, local: true },
  { id: 'network-info', name: 'Network Information Checker', description: 'See your live online status, connection type and estimates, measured latency, and local IP.', category: 'everyday', alsoIn: ['developer'], keywords: ['network internet connection wifi ping latency ip'], icon: Wifi, local: true },
  { id: 'file-checksum-verifier', name: 'File Checksum Verifier', description: 'Compute SHA checksums for any file and verify them against an expected hash.', category: 'files', alsoIn: ['developer'], keywords: ['checksum hash sha256 verify file integrity'], icon: FileCheck, local: true },
  { id: 'barcode-generator', name: 'Barcode Generator', description: 'Create Code 39 barcodes with adjustable width, height, check character, and PNG download.', category: 'everyday', alsoIn: ['developer'], keywords: ['barcode code39 generate png label'], icon: Barcode, local: true },
];

export const getTool = (id: string) => tools.find((tool) => tool.id === id);
export const getCategory = (id: string) => categories.find((category) => category.id === id);
export const toolsInCategory = (id: CategoryId) => tools.filter((tool) => tool.category === id || tool.alsoIn?.includes(id));
export const popularTools = tools.filter((tool) => tool.popular);
export const featuredTools = tools.filter((tool) => tool.featured);

export function filterTools(query: string) {
  const terms = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  if (!terms.length) return tools;
  return tools
    .map((tool) => {
      const categoryNames = [tool.category, ...(tool.alsoIn || [])].map((id) => getCategory(id)?.name || '').join(' ');
      const persian = persianTools[tool.id];
      const persianCategory = Object.values(persian ? [persian.name, persian.description, persian.keywords] : []).join(' ');
      const haystack = `${tool.name} ${tool.description} ${tool.keywords.join(' ')} ${categoryNames} ${persianCategory}`.toLowerCase();
      const matched = terms.every((term) => haystack.includes(term));
      const name = tool.name.toLowerCase();
      const score = terms.reduce((sum, term) => sum + (name === term ? 20 : name.startsWith(term) ? 10 : name.includes(term) ? 5 : 1), 0);
      return { tool, matched, score };
    })
    .filter((entry) => entry.matched)
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.tool);
}

export const routeForTool = (id: string) => `/tool/${id}`;
export const routeForCategory = (id: CategoryId) => `/category/${id}`;
