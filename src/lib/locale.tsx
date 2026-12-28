import { cloneElement, createContext, isValidElement, useCallback, useContext, useEffect, useMemo, type ReactNode } from 'react';
import { useLocalStorage } from './hooks';
import { persianCategories, persianTools } from './persian';
import { toolFa } from './toolPersian';
import type { Category, ToolMeta } from './tools';

export type Language = 'en' | 'fa';
const fa: Record<string, string> = {
  ...toolFa,
  'Everything Hub': 'همه‌چیز هاب', 'All tools': 'همه ابزارها', 'Categories': 'دسته‌بندی‌ها', 'Favorites': 'علاقه‌مندی‌ها',
  'Search tools…': 'جست‌وجوی ابزارها…', 'Search all tools…': 'جست‌وجوی همه ابزارها…', 'Search tools': 'جست‌وجوی ابزارها',
  'Toggle navigation': 'باز و بسته کردن منو', 'Switch to dark mode': 'تغییر به حالت تیره', 'Switch to light mode': 'تغییر به حالت روشن',
  'Explore': 'کاوش', 'Support': 'پشتیبانی', 'Good to know': 'اطلاعات مفید', 'About us': 'درباره ما', 'Contact': 'تماس', 'Feedback': 'بازخورد',
  'Accessibility': 'دسترس‌پذیری', 'Privacy Policy': 'سیاست حریم خصوصی', 'Terms of Service': 'شرایط استفاده', 'Privacy first': 'حریم خصوصی اول',
  'Local processing': 'پردازش محلی', 'Back to top': 'بازگشت به بالا', 'About': 'درباره', 'Creator': 'سازنده', 'Creator contact': 'تماس با سازنده',
  'A thoughtful collection of essential tools for work, study, and everyday life. Private, accessible, and free to use.': 'مجموعه‌ای دقیق از ابزارهای ضروری برای کار، تحصیل و زندگی روزمره؛ خصوصی، قابل دسترس و رایگان.',
  'tools available · no account needed': 'ابزار فعال · بدون نیاز به حساب', 'Built for everyone.': 'ساخته‌شده برای همه.',
  'Most tools process data locally in your browser.': 'بیشتر ابزارها داده‌ها را به‌صورت محلی در مرورگر پردازش می‌کنند.',
  'What would you like to do today?': 'امروز می‌خواهید چه کاری انجام دهید؟', 'Find a tool': 'پیدا کردن ابزار', 'Popular:': 'محبوب‌ها:',
  'Everything You Need.': 'هر چیزی که نیاز دارید.', 'All in One Place.': 'همه در یک جا.',
  'Practical tools for work, study, and daily life—carefully designed to be fast, private, and easy for everyone. No account required.': 'ابزارهای کاربردی برای کار، تحصیل و زندگی روزمره؛ طراحی‌شده برای سرعت، حریم خصوصی و استفاده آسان توسط همه. بدون نیاز به حساب.',
  'thoughtful tools. One calm workspace.': 'ابزار دقیق. یک فضای کاری آرام.',
  'Files stay on your device': 'فایل‌ها روی دستگاه شما می‌مانند', 'Works everywhere': 'در همه‌جا کار می‌کند',
  'Phone · tablet · desktop': 'موبایل · تبلت · رایانه', 'Fast by default': 'سریع به‌صورت پیش‌فرض',
  'No sign-up. No unnecessary steps.': 'بدون ثبت‌نام. بدون مرحله اضافی.', 'YOUR EVERYDAY WORKSPACE': 'فضای کاری روزمره شما',
  'One hub, fewer distractions': 'یک مرکز، حواس‌پرتی کمتر', 'What will you accomplish?': 'امروز چه کاری انجام می‌دهید؟',
  'Open tool': 'باز کردن ابزار', 'Add to favorites': 'افزودن به علاقه‌مندی‌ها', 'Remove from favorites': 'حذف از علاقه‌مندی‌ها',
  'Saved to favorites': 'به علاقه‌مندی‌ها اضافه شد', 'Removed from favorites': 'از علاقه‌مندی‌ها حذف شد',
  'Copied to clipboard': 'در حافظه کپی شد', 'Copy': 'کپی', 'Copied': 'کپی شد', 'Clear': 'پاک کردن', 'Close search': 'بستن جست‌وجو',
  'Recently used': 'اخیراً استفاده‌شده', 'Suggested tools': 'ابزارهای پیشنهادی', 'matching tools': 'ابزار هماهنگ',
  'No tools found': 'ابزاری پیدا نشد', 'Try a broader phrase such as “image”, “time”, or “write”.': 'عبارت کلی‌تری مانند «تصویر»، «زمان» یا «متن» را امتحان کنید.',
  'Your recent tools stay on this device': 'ابزارهای اخیر شما فقط روی این دستگاه می‌مانند', '↑ ↓ to navigate · Enter to open': '↑ ↓ برای حرکت · Enter برای باز کردن',
  'Your workspace': 'فضای کاری شما', 'Pick up where you left off': 'از جایی که رها کردید ادامه دهید', 'Your recent tools': 'ابزارهای اخیر شما',
  'Favorites and recent activity are stored only in this browser.': 'علاقه‌مندی‌ها و فعالیت‌های اخیر فقط در این مرورگر ذخیره می‌شوند.',
  'Clear recents': 'پاک کردن موارد اخیر', 'FAVORITES': 'علاقه‌مندی‌ها', 'RECENTLY USED': 'اخیراً استفاده‌شده',
  'Start with the essentials': 'با ابزارهای ضروری شروع کنید', 'Popular tools, ready when you are': 'ابزارهای محبوب، آماده برای شما',
  'The utilities people reach for most, with no setup and no learning curve.': 'پراستفاده‌ترین ابزارها، بدون تنظیمات اولیه و بدون نیاز به آموزش.',
  'View all tools': 'مشاهده همه ابزارها', 'A place for every task': 'جایی برای هر کار', 'Ten categories. One coherent system.': 'ده دسته. یک سیستم یکپارچه.',
  'Move from a quick calculation to a focused study session without learning a new interface each time.': 'از یک محاسبه سریع تا جلسه مطالعه متمرکز، بدون نیاز به یادگیری هر بار یک رابط جدید.',
  'Explore categories': 'کاوش دسته‌ها', 'Featured workflows': 'جریان‌های کاری منتخب', 'More than a drawer of utilities': 'بیشتر از یک مجموعه ابزار ساده',
  'Deep, focused tools with thoughtful controls and real outcomes—from the first input to the final export.': 'ابزارهای عمیق و متمرکز با کنترل‌های دقیق و نتیجه واقعی؛ از نخستین ورودی تا خروجی نهایی.',
  'Why Everything Hub?': 'چرا همه‌چیز هاب؟', 'Technology should remove friction, not add to it.': 'فناوری باید پیچیدگی را کم کند، نه بیشتر.',
  'We focus on the details that make a tool genuinely useful: honest behavior, considered defaults, and respect for your time and data.': 'ما روی جزئیاتی تمرکز می‌کنیم که یک ابزار را واقعاً مفید می‌کنند: عملکرد صادقانه، تنظیمات درست و احترام به زمان و داده شما.',
  'Find your next tool': 'ابزار بعدی خود را پیدا کنید', 'Your work belongs to you.': 'کارتان متعلق به خودتان است.',
  'Everything Hub is local-first by design. No account wall, no mystery processing, and no busywork between you and the answer.': 'همه‌چیز هاب از پایه محلی طراحی شده است؛ بدون دیوار حساب کاربری، پردازش مبهم یا کار اضافی میان شما و پاسخ.',
  'Read our privacy approach': 'رویکرد حریم خصوصی ما', 'Fast and simple': 'سریع و ساده', 'No unnecessary registration': 'بدون ثبت‌نام غیرضروری',
  'Privacy-focused': 'متمرکز بر حریم خصوصی', 'Accessible everywhere': 'قابل دسترس در همه‌جا', 'Useful for everyone': 'مفید برای همه',
  'Clear inputs, immediate results, and no maze of settings. Each tool is designed around the task you came to complete.': 'ورودی‌های روشن، نتیجه فوری و بدون پیچیدگی تنظیمات. هر ابزار حول کاری طراحی شده که برای انجام آن آمده‌اید.',
  'Open a tool and start working. Your tasks, notes, preferences, and study materials are available without creating an account.': 'ابزار را باز کنید و شروع کنید. کارها، یادداشت‌ها، تنظیمات و محتوای مطالعه بدون ساخت حساب در دسترس‌اند.',
  'Files and text are processed locally whenever possible. Sensitive documents do not need to be uploaded to a remote processing server.': 'فایل‌ها و متن‌ها تا حد امکان محلی پردازش می‌شوند و اسناد حساس نیازی به آپلود روی سرور ندارند.',
  'Responsive layouts, keyboard navigation, readable contrast, reduced-motion support, and light or dark themes across your devices.': 'چیدمان واکنش‌گرا، پیمایش صفحه‌کلید، کنتراست خوانا، پشتیبانی کاهش حرکت و حالت روشن و تیره روی همه دستگاه‌ها.',
  'Students, professionals, creators, developers, and families share one consistent toolbox without needing technical expertise.': 'دانش‌آموزان، متخصصان، تولیدکنندگان محتوا، توسعه‌دهندگان و خانواده‌ها بدون دانش فنی از یک جعبه‌ابزار یکسان استفاده می‌کنند.',
  'The complete directory': 'فهرست کامل', 'Find the right tool for right now.': 'ابزار مناسب برای همین لحظه را پیدا کنید.',
  'carefully built utilities for work, study, creativity, and everyday problem-solving. Search by task, format, or outcome.': 'ابزار دقیق برای کار، تحصیل، خلاقیت و حل مسئله روزمره. بر اساس کار، فرمت یا نتیجه جست‌وجو کنید.',
  'Most popular': 'محبوب‌ترین', 'All tools found': 'همه ابزارها', 'Reset filters': 'حذف فیلترها', 'Show all tools': 'نمایش همه ابزارها',
  'No tools match that search': 'ابزاری با این جست‌وجو مطابقت ندارد', 'Try fewer words, clear the category filter, or browse the complete collection.': 'کلمات کمتری بنویسید، فیلتر دسته را حذف کنید یا همه مجموعه را ببینید.',
  'Browse by purpose': 'مرور بر اساس هدف', 'A clear place for every kind of task.': 'جایی روشن برای هر نوع کار.',
  'Explore ten focused collections. Many tools appear in more than one category so you can navigate by the way you think about your work.': 'ده مجموعه متمرکز را ببینید. بسیاری ابزارها در بیش از یک دسته قرار دارند تا متناسب با طرز فکر خود پیمایش کنید.',
  'Not sure where to start?': 'نمی‌دانید از کجا شروع کنید؟', 'Describe your task in your own words.': 'کارتان را با کلمات خودتان توصیف کنید.',
  'Search the directory': 'جست‌وجو در فهرست', 'All categories': 'همه دسته‌ها', 'tools in this collection': 'ابزار در این مجموعه',
  'Explore another category': 'کاوش دسته‌ای دیگر', 'Your personal workspace': 'فضای کاری شخصی شما', 'The tools you rely on, close at hand.': 'ابزارهای مورداعتماد شما، همیشه در دسترس.',
  'Save favorites with the heart icon on any tool. Favorites and recent activity are stored only in this browser.': 'با نماد قلب هر ابزار آن را ذخیره کنید. علاقه‌مندی‌ها و فعالیت اخیر فقط در این مرورگر ذخیره می‌شوند.',
  'No favorite tools yet': 'هنوز ابزار محبوبی ندارید', 'Browse the directory and select the heart on any tool to build your own focused workspace.': 'در فهرست بگردید و قلب هر ابزار را انتخاب کنید تا فضای کاری متمرکز خود را بسازید.',
  'Explore all tools': 'کاوش همه ابزارها', 'Clear history': 'پاک کردن تاریخچه', 'Tools you open will appear here for quick access.': 'ابزارهایی که باز می‌کنید برای دسترسی سریع اینجا نمایش داده می‌شوند.',
  'Keep going': 'ادامه دهید', 'Related tools': 'ابزارهای مرتبط', 'View all 29': 'مشاهده همه ۲۹ ابزار', 'Tool not found': 'ابزار پیدا نشد',
  'Private by design · your work stays on this device': 'طراحی خصوصی · کارتان روی همین دستگاه می‌ماند',
  'Nothing here yet': 'هنوز چیزی اینجا نیست', 'Loading…': 'در حال بارگذاری…', 'Download': 'دریافت', 'Export': 'خروجی', 'Search': 'جست‌وجو',
  'Cancel': 'لغو', 'Save': 'ذخیره', 'Edit': 'ویرایش', 'Delete': 'حذف', 'Start': 'شروع', 'Pause': 'توقف موقت', 'Reset': 'از نو', 'Apply': 'اعمال',
  'Choose an image': 'انتخاب تصویر', 'or select from your device': 'یا از دستگاه خود انتخاب کنید', 'Drop a file here': 'فایل را اینجا رها کنید', 'Drop files here': 'فایل‌ها را اینجا رها کنید',
  'Add task': 'افزودن کار', 'Add card': 'افزودن کارت', 'Create a note': 'ساخت یادداشت', 'Create note': 'ساخت یادداشت',
  'Your text': 'متن شما', 'Original': 'متن اصلی', 'Output': 'خروجی', 'Input': 'ورودی', 'Result': 'نتیجه', 'Settings': 'تنظیمات',
  'Language': 'زبان', 'English': 'English', 'Persian': 'فارسی',
  'About Everything Hub': 'درباره همه‌چیز هاب', 'Useful technology, made more human.': 'فناوری مفید، انسانی‌تر از همیشه.',
  'Everything Hub brings essential digital utilities into one coherent, privacy-minded workspace—for people with things to do, not time to waste.': 'همه‌چیز هاب ابزارهای دیجیتال ضروری را در یک فضای یکپارچه و اهمیت‌دهنده به حریم خصوصی گرد آورده؛ برای افرادی که کار دارند و وقت برای اتلاف ندارند.',
  'fully functional tools': 'ابزار کاملاً کاربردی', 'thoughtful categories': 'دسته‌بندی دقیق', 'accounts required': 'حساب کاربری لازم',
  'Contact the creator': 'تماس با سازنده', 'For questions, suggestions, and collaboration, contact the creator directly.': 'برای پرسش، پیشنهاد و همکاری مستقیماً با سازنده در تماس باشید.',
};

interface LocaleValue { language: Language; setLanguage: (language: Language) => void; isFa: boolean; t: (text: string) => string }
const LocaleContext = createContext<LocaleValue | null>(null);

function detectInitialLanguage(): Language {
  if (typeof window !== 'undefined') {
    const pathname = window.location.pathname;
    if (pathname === '/fa' || pathname.startsWith('/fa/')) return 'fa';
    const param = new URLSearchParams(window.location.search).get('lang');
    if (param === 'fa' || param === 'en') return param;
  }
  return navigator.language.toLowerCase().startsWith('fa') ? 'fa' : 'en';
}

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useLocalStorage<Language>('language', detectInitialLanguage());
  const setLanguage = useCallback((next: Language) => {
    setLanguageState(next);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (next === 'fa') url.searchParams.set('lang', 'fa');
      else url.searchParams.delete('lang');
      window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
    }
  }, [setLanguageState]);
  const isFa = language === 'fa';
  const t = useCallback((text: string) => {
    if (!isFa) return text;
    if (fa[text]) return fa[text];
    const trimmed = text.trim();
    if (fa[trimmed]) return text.replace(trimmed, fa[trimmed]);
    return text;
  }, [isFa]);
  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = isFa ? 'rtl' : 'ltr';
  }, [language, isFa]);
  const value = useMemo(() => ({ language, setLanguage, isFa, t }), [language, setLanguage, isFa, t]);
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale() {
  const context = useContext(LocaleContext);
  if (!context) throw new Error('useLocale must be used inside LocaleProvider');
  return context;
}

export function localizeTool(tool: ToolMeta, language: Language): ToolMeta {
  if (language === 'en' || !persianTools[tool.id]) return tool;
  return { ...tool, name: persianTools[tool.id].name, description: persianTools[tool.id].description };
}
export function localizeCategory(category: Category, language: Language): Category {
  if (language === 'en' || !persianCategories[category.id]) return category;
  return { ...category, name: persianCategories[category.id].name, description: persianCategories[category.id].description };
}

export function localizeNode(node: ReactNode, t: (text: string) => string): ReactNode {
  if (typeof node === 'string') return t(node);
  if (Array.isArray(node)) return node.map((child) => localizeNode(child, t));
  if (!isValidElement(node)) return node;
  const props = { ...(node.props as Record<string, unknown>) };
  for (const key of ['label', 'hint', 'placeholder', 'aria-label', 'title', 'description']) {
    if (typeof props[key] === 'string') props[key] = t(props[key] as string);
  }
  if (props.children !== undefined) props.children = localizeNode(props.children as ReactNode, t);
  return cloneElement(node, props);
}
