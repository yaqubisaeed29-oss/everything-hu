import { lazy, Suspense, type ComponentType } from 'react';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { getCategory, getTool, routeForCategory, toolsInCategory } from '../lib/tools';
// Tool workspaces are lazy-loaded so the homepage ships only the shell code;
// each tool chunk (and its heavy libraries) loads on demand.

const AdvancedCalculator = lazy(() => import('../tools/EverydayTools').then((m) => ({ default: m.AdvancedCalculator })));
const AgeCalculator = lazy(() => import('../tools/EverydayTools').then((m) => ({ default: m.AgeCalculator })));
const CurrencyConverter = lazy(() => import('../tools/EverydayTools').then((m) => ({ default: m.CurrencyConverter })));
const DateDifferenceCalculator = lazy(() => import('../tools/EverydayTools').then((m) => ({ default: m.DateDifferenceCalculator })));
const PasswordGenerator = lazy(() => import('../tools/EverydayTools').then((m) => ({ default: m.PasswordGenerator })));
const QRCodeGenerator = lazy(() => import('../tools/EverydayTools').then((m) => ({ default: m.QRCodeGenerator })));
const UnitConverter = lazy(() => import('../tools/EverydayTools').then((m) => ({ default: m.UnitConverter })));

const ImageCompressor = lazy(() => import('../tools/FileTools').then((m) => ({ default: m.ImageCompressor })));
const ImageConverter = lazy(() => import('../tools/FileTools').then((m) => ({ default: m.ImageConverter })));
const ImageResizer = lazy(() => import('../tools/FileTools').then((m) => ({ default: m.ImageResizer })));
const ImageTextExtractor = lazy(() => import('../tools/FileTools').then((m) => ({ default: m.ImageTextExtractor })));
const PDFMerger = lazy(() => import('../tools/FileTools').then((m) => ({ default: m.PDFMerger })));

const CaseConverter = lazy(() => import('../tools/TextTools').then((m) => ({ default: m.CaseConverter })));
const CharacterCounter = lazy(() => import('../tools/TextTools').then((m) => ({ default: m.CharacterCounter })));
const JSONFormatter = lazy(() => import('../tools/TextTools').then((m) => ({ default: m.JSONFormatter })));
const MarkdownPreviewer = lazy(() => import('../tools/TextTools').then((m) => ({ default: m.MarkdownPreviewer })));
const TextCleaner = lazy(() => import('../tools/TextTools').then((m) => ({ default: m.TextCleaner })));
const WordCounter = lazy(() => import('../tools/TextTools').then((m) => ({ default: m.WordCounter })));

const CountdownTimer = lazy(() => import('../tools/ProductivityTools').then((m) => ({ default: m.CountdownTimer })));
const Notes = lazy(() => import('../tools/ProductivityTools').then((m) => ({ default: m.Notes })));
const PomodoroTimer = lazy(() => import('../tools/ProductivityTools').then((m) => ({ default: m.PomodoroTimer })));
const Stopwatch = lazy(() => import('../tools/ProductivityTools').then((m) => ({ default: m.Stopwatch })));
const TodoList = lazy(() => import('../tools/ProductivityTools').then((m) => ({ default: m.TodoList })));

const BasicMathCalculator = lazy(() => import('../tools/EducationTools').then((m) => ({ default: m.BasicMathCalculator })));
const FlashcardCreator = lazy(() => import('../tools/EducationTools').then((m) => ({ default: m.FlashcardCreator })));
const QuizGenerator = lazy(() => import('../tools/EducationTools').then((m) => ({ default: m.QuizGenerator })));
const StudyPlanner = lazy(() => import('../tools/EducationTools').then((m) => ({ default: m.StudyPlanner })));

const ReadabilityChecker = lazy(() => import('../tools/AITools').then((m) => ({ default: m.ReadabilityChecker })));
const SmartSummarizer = lazy(() => import('../tools/AITools').then((m) => ({ default: m.SmartSummarizer })));

const BackgroundRemover = lazy(() => import('../tools/DesignTools').then((m) => ({ default: m.BackgroundRemover })));
const CSSGradientGenerator = lazy(() => import('../tools/DesignTools').then((m) => ({ default: m.CSSGradientGenerator })));
const ColorPaletteGenerator = lazy(() => import('../tools/DesignTools').then((m) => ({ default: m.ColorPaletteGenerator })));
const FaviconGenerator = lazy(() => import('../tools/DesignTools').then((m) => ({ default: m.FaviconGenerator })));
const ImageColorPicker = lazy(() => import('../tools/DesignTools').then((m) => ({ default: m.ImageColorPicker })));
const PDFToImage = lazy(() => import('../tools/DesignTools').then((m) => ({ default: m.PDFToImage })));
const ScreenshotMockup = lazy(() => import('../tools/DesignTools').then((m) => ({ default: m.ScreenshotMockup })));

const RandomNameGenerator = lazy(() => import('../tools/UtilityTools').then((m) => ({ default: m.RandomNameGenerator })));
const SEOMetaChecker = lazy(() => import('../tools/UtilityTools').then((m) => ({ default: m.SEOMetaChecker })));
const TypingSpeedTest = lazy(() => import('../tools/UtilityTools').then((m) => ({ default: m.TypingSpeedTest })));
const URLEncoderDecoder = lazy(() => import('../tools/UtilityTools').then((m) => ({ default: m.URLEncoderDecoder })));

import { FavoriteButton, ToolCard } from './ui';
import { localizeCategory, localizeNode, localizeTool, useLocale } from '../lib/locale';

const components: Record<string, ComponentType> = {
  'advanced-calculator': AdvancedCalculator, 'age-calculator': AgeCalculator, 'date-difference': DateDifferenceCalculator,
  'unit-converter': UnitConverter, 'currency-converter': CurrencyConverter, 'qr-code': QRCodeGenerator,
  'password-generator': PasswordGenerator, 'pdf-merger': PDFMerger, 'image-compressor': ImageCompressor,
  'image-resizer': ImageResizer, 'image-converter': ImageConverter, 'image-text': ImageTextExtractor,
  'word-counter': WordCounter, 'character-counter': CharacterCounter, 'case-converter': CaseConverter,
  'text-cleaner': TextCleaner, 'json-formatter': JSONFormatter, 'markdown-previewer': MarkdownPreviewer,
  'todo-list': TodoList, notes: Notes, pomodoro: PomodoroTimer, stopwatch: Stopwatch, countdown: CountdownTimer,
  flashcards: FlashcardCreator, 'basic-math': BasicMathCalculator, 'study-planner': StudyPlanner,
  'quiz-generator': QuizGenerator, summarizer: SmartSummarizer, readability: ReadabilityChecker,
  'background-remover': BackgroundRemover, 'color-palette': ColorPaletteGenerator, 'screenshot-mockup': ScreenshotMockup,
  'pdf-to-image': PDFToImage, 'image-color-picker': ImageColorPicker, 'css-gradient': CSSGradientGenerator,
  'seo-meta-checker': SEOMetaChecker, 'url-encoder': URLEncoderDecoder, 'random-name': RandomNameGenerator,
  'typing-speed': TypingSpeedTest, 'favicon-generator': FaviconGenerator,
};

export default function ToolWorkspace({ id }: { id: string }) {
  const { language, t } = useLocale();
  const sourceTool = getTool(id);
  if (!sourceTool) return <div className="mx-auto max-w-3xl px-4 py-24 text-center"><h1 className="text-3xl font-bold dark:text-white">Tool not found</h1><p className="mt-3 text-slate-500">This tool may have moved. Browse the complete directory to find what you need.</p><a href="#/tools" className="mt-6 inline-flex rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white">Browse all tools</a></div>;
  const tool = localizeTool(sourceTool, language);
  const Component = components[id]; const Icon = tool.icon; const category = localizeCategory(getCategory(tool.category)!, language); const related = toolsInCategory(tool.category).filter((item) => item.id !== id).slice(0, 3);
  return localizeNode(<div className="min-h-screen pb-20 pt-8 sm:pt-12"><div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8"><div className="mb-7 flex items-center gap-2 text-xs font-medium text-slate-400"><a href="#/tools" className="flex items-center gap-1.5 rounded-md hover:text-indigo-600"><ArrowLeft className="h-3.5 w-3.5" /> All tools</a><span>/</span><a href={`#${routeForCategory(tool.category)}`} className="rounded-md hover:text-indigo-600">{category.name}</a></div><header className="mb-8 flex items-start gap-4 sm:mb-10"><span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-lg shadow-indigo-600/20 sm:h-14 sm:w-14"><Icon className="h-6 w-6 sm:h-7 sm:w-7" strokeWidth={1.7} /></span><div className="min-w-0 flex-1"><div className="flex items-start justify-between gap-3"><h1 className="text-balance text-2xl font-bold tracking-[-.035em] text-slate-950 sm:text-4xl dark:text-white">{tool.name}</h1><FavoriteButton id={id} className="border-slate-200 bg-white dark:border-white/10 dark:bg-white/[.04]" /></div><p className="mt-2 max-w-3xl text-sm leading-6 text-slate-500 sm:text-base dark:text-slate-400">{tool.description}</p>{tool.local && <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300"><ShieldCheck className="h-3.5 w-3.5" /> Private by design · your work stays on this device</p>}</div></header><main aria-label={`${tool.name} workspace`}><Suspense fallback={<div role="status" className="flex min-h-64 items-center justify-center rounded-3xl border border-slate-200 text-sm font-semibold text-slate-400 dark:border-white/10">{t('Loading…')}</div>}><Component /></Suspense></main>{related.length > 0 && <section className="mt-16 border-t border-slate-200/80 pt-10 dark:border-white/10"><div className="mb-5 flex items-end justify-between"><div><p className="text-xs font-bold uppercase tracking-[.16em] text-indigo-500">Keep going</p><h2 className="mt-1 text-xl font-bold tracking-tight dark:text-white">Related tools</h2></div><a href="#/tools" className="text-sm font-semibold text-indigo-600 hover:text-indigo-500 dark:text-indigo-400">View all 40</a></div><div className="grid gap-4 md:grid-cols-3">{related.map((item) => <ToolCard key={item.id} tool={item} compact />)}</div></section>}</div></div>, t);
}
