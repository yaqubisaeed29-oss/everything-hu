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
  'tool': 'ابزار', 'tools': 'ابزار', 'found': 'پیدا شد',
  'pages ·': 'صفحه ·', 'words · saved automatically.': 'کلمه · به‌صورت خودکار ذخیره می‌شود.', 'Preview HTML is sanitized to prevent scripts and unsafe markup.': 'پیش‌نمایش HTML برای جلوگیری از اسکریپت و نشانه‌گذاری ناامن پاک‌سازی شده است.',
  'characters removed ·': 'نویسه حذف شد ·', 'lines removed': 'خط حذف شد', 'UPPERCASE': 'حروف بزرگ',
  'lowercase': 'حروف کوچک', 'Sentence case': 'حالت جمله', 'Title Case': 'حالت عنوان',
  'Capitalized Case': 'هر کلمه بزرگ', 'camelCase': 'camelCase', 'PascalCase': 'PascalCase',
  'snake_case': 'snake_case', 'kebab-case': 'kebab-case', 'CONSTANT_CASE': 'SCREAMING_SNAKE',
  'dot.case': 'dot.case', 'aLtErNaTiNg': 'aLtErNaTiNg', 'Inverse case': 'معکوس حروف',
  'Task added': 'کار اضافه شد', 'Note deleted': 'یادداشت حذف شد', 'Delete this note? This cannot be undone.': 'این یادداشت حذف شود؟ این کار قابل بازگشت نیست.',
  'JSON minified': 'JSON فشرده شد', 'Valid JSON formatted': 'JSON معتبر قالب‌بندی شد', 'JSON keys sorted recursively': 'کلیدهای JSON به‌صورت بازگشتی مرتب شدند',
  'Standalone HTML exported': 'HTML مستقل خروجی گرفته شد', 'Converted text is now your shared writing text': 'متن تبدیل‌شده حالا متن نوشتاری مشترک شماست', 'Cleaned text saved to your writing workspace': 'متن پاک‌سازی‌شده در فضای نوشتاری شما ذخیره شد',
  'Study session planned': 'جلسه مطالعه برنامه‌ریزی شد', 'Flashcard updated': 'فلاش‌کارت به‌روز شد', 'Exchange rates updated': 'نرخ‌های ارز به‌روز شدند',
  'Using available offline rates': 'استفاده از نرخ‌های آفلاین موجود', 'Focus session complete. Time for a break.': 'جلسه تمرکز تمام شد. وقت استراحت است.', 'Break complete. Ready to focus?': 'استراحت تمام شد. آماده تمرکز هستید؟',
  'Completed tasks cleared': 'کارهای تکمیل‌شده پاک شدند', 'Runs': 'اجرا:', '100% locally in your browser': '۱۰۰٪ محلی در مرورگر شما',
  'using color-distance transparency (best for solid or studio backgrounds). It does': 'با شفافیت بر اساس فاصله رنگ (بهترین نتیجه برای پس‌زمینه یکدست یا استودیویی). این ابزار', 'not': 'هرگز', 'upload your image or run a remote AI model.': 'تصویر شما را آپلود نمی‌کند و مدل هوش مصنوعی راه دور اجرا نمی‌کند.',
  'Please upload a valid image file (PNG, JPG, WebP).': 'لطفاً یک فایل تصویر معتبر (PNG یا JPG یا WebP) بارگذاری کنید.', 'Could not process this image. Try a smaller file.': 'پردازش این تصویر ممکن نشد. فایل کوچک‌تری امتحان کنید.', 'Upload an image to preview and remove its background.': 'تصویری بارگذاری کنید تا پیش‌نمایش ببینید و پس‌زمینه آن حذف شود.',
  'Background color to remove': 'رنگ پس‌زمینه برای حذف', 'Remove Background': 'حذف پس‌زمینه', 'Processing…': 'در حال پردازش…',
  'Show Original': 'نمایش اصل', 'Show Result': 'نمایش نتیجه', 'Upload an image': 'بارگذاری تصویر',
  'Harmony rule': 'قاعده هماهنگی', 'Analogous': 'مشابه', 'Complementary': 'مکمل',
  'Triadic': 'سه‌تایی', 'Monochromatic': 'تک‌رنگ', 'Random': 'تصادفی',
  'Generate': 'ساخت', 'Extract from image': 'استخراج از تصویر', 'Export PNG': 'خروجی PNG',
  'CSS Variables': 'متغیرهای CSS', 'Lock color': 'قفل رنگ', 'Unlock color': 'بازکردن قفل رنگ',
  'Upload screenshot': 'بارگذاری اسکرین‌شات', 'Device frame': 'قاب دستگاه', 'Laptop': 'لپ‌تاپ',
  'Desktop': 'رایانه رومیزی', 'Tablet': 'تبلت', 'Phone': 'گوشی',
  'Background': 'پس‌زمینه', 'Upload a screenshot to preview': 'برای پیش‌نمایش یک اسکرین‌شات بارگذاری کنید', 'Choose a PDF file': 'یک فایل PDF انتخاب کنید',
  'PNG (lossless)': 'PNG (بدون افت کیفیت)', 'JPG (smaller size)': 'JPG (حجم کمتر)', 'Convert Pages': 'تبدیل صفحات',
  'Converting pages…': 'در حال تبدیل صفحات…', 'Download page': 'دانلود صفحه', 'Page': 'صفحه',
  'PDF pages are rendered locally in your browser using PDF.js. Only the PDF.js library code is fetched from a CDN; your PDF file never leaves your device.': 'صفحات PDF با PDF.js به‌صورت محلی در مرورگر شما رندر می‌شوند. فقط کد کتابخانه PDF.js از CDN دریافت می‌شود؛ فایل PDF شما هرگز دستگاه را ترک نمی‌کند.', 'Choose a PDF file smaller than 50 MB.': 'یک فایل PDF کوچک‌تر از ۵۰ مگابایت انتخاب کنید.', 'This file is not a readable PDF.': 'این فایل یک PDF خوانا نیست.',
  'This PDF is too large. Choose a file smaller than 50 MB.': 'این PDF خیلی بزرگ است. فایلی کوچک‌تر از ۵۰ مگابایت انتخاب کنید.', 'The PDF engine could not be loaded. Check your connection and try again.': 'موتور PDF بارگذاری نشد. اتصال خود را بررسی کنید و دوباره تلاش کنید.', 'This PDF appears to be encrypted and cannot be opened in the browser.': 'به نظر می‌رسد این PDF رمزگذاری شده است و در مرورگر باز نمی‌شود.',
  'No pages could be rendered from this PDF.': 'هیچ صفحه‌ای از این PDF رندر نشد.', 'Upload image': 'بارگذاری تصویر', 'Upload an image and click any pixel to inspect its color.': 'تصویری بارگذاری کنید و روی هر پیکسل کلیک کنید تا رنگ آن را ببینید.',
  'Recent colors': 'رنگ‌های اخیر', 'Please choose a valid image file.': 'لطفاً یک فایل تصویر معتبر انتخاب کنید.', 'This image is too large. Choose one smaller than 25 MB.': 'این تصویر خیلی بزرگ است. تصویری کوچک‌تر از ۲۵ مگابایت انتخاب کنید.',
  'Gradient type': 'نوع گرادیان', 'Linear': 'خطی', 'Radial': 'شعاعی',
  'Conic': 'مخروطی', 'Color stops': 'نقاط رنگ', 'Add': 'افزودن',
  'CSS Code': 'کد CSS', 'Sunset': 'غروب', 'Aurora': 'شفق',
  'Midnight': 'نیمه‌شب', 'Text': 'متن', 'Image': 'تصویر',
  'Short text (1–2 chars)': 'متن کوتاه (۱ تا ۲ نویسه)', 'Text color': 'رنگ متن', 'Upload square image': 'بارگذاری تصویر مربعی',
  'Browser tab preview': 'پیش‌نمایش زبانه مرورگر', 'HTML snippet': 'قطعه HTML', 'Check URL': 'بررسی URL',
  'Checking…': 'در حال بررسی…', 'Or paste page HTML directly': 'یا HTML صفحه را مستقیم بچسبانید', 'Analyze HTML': 'تحلیل HTML',
  'Page Title': 'عنوان صفحه', 'Meta Description': 'توضیحات متا', 'Canonical URL': 'URL کانونیکال',
  'Open Graph Title': 'عنوان Open Graph', 'Open Graph Description': 'توضیحات Open Graph', 'Open Graph Image': 'تصویر Open Graph',
  'H1 Heading': 'سرفصل H1', 'Mobile Viewport': 'نمای موبایل (Viewport)', 'Missing <title> tag': 'تگ عنوان وجود ندارد',
  'Missing meta description': 'توضیحات متا وجود ندارد', 'Missing <link rel="canonical">': 'پیوند canonical وجود ندارد', 'Missing og:title': 'og:title وجود ندارد',
  'Missing og:description': 'og:description وجود ندارد', 'Missing og:image': 'og:image وجود ندارد', 'Missing viewport meta tag': 'تگ viewport وجود ندارد',
  'Runs locally in your browser. Due to browser CORS policies, some external websites cannot be fetched directly—you can always paste raw HTML below for instant, private analysis.': 'در مرورگر شما به‌صورت محلی اجرا می‌شود. به‌دلیل سیاست CORS مرورگر، برخی وب‌سایت‌ها را نمی‌توان مستقیم دریافت کرد؛ همیشه می‌توانید HTML خام صفحه را پایین بچسبانید تا تحلیل فوری و خصوصی انجام شود.', 'Direct browser fetch was blocked by CORS on the target site. Paste the page HTML below to run a complete local SEO check.': 'دریافت مستقیم توسط CORS مرورگر مسدود شد. HTML صفحه را پایین بچسبانید تا بررسی کامل سئو به‌صورت محلی انجام شود.', 'Enter a valid website URL, for example https://example.com.': 'یک URL معتبر وارد کنید؛ برای مثال https://example.com',
  'The request timed out after 12 seconds. Try pasting the page HTML instead.': 'مهلت درخواست پس از ۱۲ ثانیه تمام شد. به‌جای آن HTML صفحه را بچسبانید.', 'The server returned an error. Try pasting the page HTML instead.': 'سرور خطا برگرداند. به‌جای آن HTML صفحه را بچسبانید.', 'Encode': 'کدگذاری',
  'Decode': 'رمزگشایی', 'Swap': 'جابه‌جایی', 'Preserve URL structure (encodeURI)': 'حفظ ساختار URL (encodeURI)',
  'Enter text or URL to encode…': 'متن یا URL برای کدگذاری وارد کنید…', 'Paste percent-encoded URL to decode…': 'URL کدگذاری‌شده (درصدی) را برای رمزگشایی بچسبانید…', 'Result appears live here…': 'نتیجه به‌صورت زنده اینجا نمایش داده می‌شود…',
  'Invalid percent-encoded sequence. Check for stray "%" characters.': 'دنباله کدگذاری درصدی نامعتبر است. وجود علامت % اضافی را بررسی کنید.', 'Category': 'دسته', 'Count': 'تعداد',
  'Character names': 'نام شخصیت', 'Fantasy worlds': 'جهان‌های فانتزی', 'Gaming / Clan tags': 'تگ بازی / کلن',
  'Project / App names': 'نام پروژه / اپلیکیشن', 'Brand / Startup names': 'نام برند / استارتاپ', 'Regenerate': 'ساخت دوباره',
  'Difficulty': 'سطح دشواری', 'Duration': 'مدت', 'Easy': 'آسان',
  'Medium': 'متوسط', 'Hard': 'سخت', 'Restart': 'شروع دوباره',
  'Time left': 'زمان باقی‌مانده', 'Accuracy': 'دقت', 'Errors': 'خطاها',
  'Start typing here to begin the timer…': 'برای شروع تایمر اینجا تایپ کنید…', 'Test complete! You typed at': 'آزمون تمام شد! شما با سرعت', 'with': 'با',
  'and': 'و', 'Message': 'پیام', 'A toolbox, not a maze': 'جعبه‌ابزار، نه هزارتو',
  'The internet is full of single-purpose utilities buried under cluttered interfaces and unnecessary sign-up walls. Everything Hub takes a different approach: consistent navigation, readable controls, clear feedback, and an honest explanation whenever a tool needs the network.': 'اینترنت پر از ابزارهای تک‌منظوره‌ای است که زیر رابط‌های شلوغ و دیوارهای ثبت‌نام غیرضروری پنهان شده‌اند. همه‌چیز هاب رویکرد دیگری دارد: ناوبری یکدست، کنترل‌های خوانا، بازخورد روشن و توضیح صادقانه هر وقت ابزاری به شبکه نیاز داشته باشد.', 'Our tools cover practical work across documents, images, writing, calculations, focus, and learning. They are built around complete workflows—input, configure, preview, export—rather than decorative demonstrations.': 'ابزارهای ما کارهای کاربردی در اسناد، تصاویر، نوشتن، محاسبات، تمرکز و یادگیری را پوشش می‌دهند. آن‌ها حول جریان‌های کاری کامل ساخته شده‌اند—ورودی، تنظیم، پیش‌نمایش، خروجی—نه نمایشی‌های تزئینی.', 'Local-first, by principle': 'محلی‌اول، در اصل',
  'Most processing happens directly in your browser. PDFs are merged on your device, images are resized with browser canvas technology, and writing analysis runs in local JavaScript. Notes, tasks, flashcards, preferences, favorites, and recent tools are saved in your browser’s local storage so they remain available after a reload.': 'بیشتر پردازش‌ها مستقیم در مرورگر شما انجام می‌شوند. PDFها روی دستگاه شما ادغام می‌شوند، تصاویر با فناوری کانوس مرورگر تغییر اندازه می‌یابند و تحلیل نوشتار با جاوااسکریپت محلی اجرا می‌شود. یادداشت‌ها، کارها، فلاش‌کارت‌ها، تنظیمات، علاقه‌مندی‌ها و ابزارهای اخیر در حافظه محلی مرورگر ذخیره می‌شوند تا پس از بازخوانی در دسترس باشند.', 'Open to everyone': 'باز برای همه', 'Designed for broad accessibility': 'طراحی‌شده برای دسترس‌پذیری گسترده',
  'Responsive layouts adapt to real phone, tablet, laptop, and desktop screens. Keyboard navigation, visible focus indicators, reduced-motion support, and both light and dark modes are core product decisions—not finishing touches.': 'چیدمان‌های واکنش‌گرا با صفحه‌های واقعی گوشی، تبلت، لپ‌تاپ و رایانه سازگار می‌شوند. ناوبری صفحه‌کلید، نشانگرهای فوکوس قابل مشاهده، پشتیبانی از کاهش حرکت و هر دو حالت روشن و تیره، تصمیم‌های اصلی محصول هستند—نه لمسات پایانی.', 'Your data should stay yours.': 'داده‌های شما باید مال خودتان بمانند.', 'A plain-language explanation of what Everything Hub processes, where it is stored, and the limited situations that require a network connection.': 'توضیحی ساده و روشن درباره اینکه همه‌چیز هاب چه چیزی را پردازش می‌کند، کجا ذخیره می‌شود و در چه موقعیت‌های محدودی به اتصال شبکه نیاز است.',
  'Most tools process your content locally and do not upload it to Everything Hub.': 'بیشتر ابزارها محتوای شما را به‌صورت محلی پردازش می‌کنند و آن را در همه‌چیز هاب بارگذاری نمی‌کنند.', 'Information you enter': 'اطلاعاتی که وارد می‌کنید', 'Text, images, PDFs, passwords, notes, tasks, flashcards, and study plans are processed in your browser. We do not operate a general upload service for these tools. Generated passwords are never written to local storage.': 'متن‌ها، تصاویر، PDFها، رمزهای عبور، یادداشت‌ها، کارها، فلاش‌کارت‌ها و برنامه‌های مطالعه در مرورگر شما پردازش می‌شوند. ما برای این ابزارها سرویس آپلود عمومی نداریم. رمزهای عبور ساخته‌شده هرگز در حافظه محلی نوشته نمی‌شوند.',
  'Local browser storage': 'حافظه محلی مرورگر', 'To make the product useful across visits, some tools save your work and preferences in local storage on your current device. This can include theme, favorites, recent tools, calculator history, notes, tasks, timer state, writing text, flashcards, and study sessions. This storage is accessible to the browser profile you are using. Do not store sensitive information on a shared device.': 'برای اینکه محصول در مراجعات بعدی مفید باشد، برخی ابزارها کار و تنظیمات شما را در حافظه محلی دستگاه فعلی ذخیره می‌کنند. این می‌تواند شامل پوسته، علاقه‌مندی‌ها، ابزارهای اخیر، تاریخچه ماشین‌حساب، یادداشت‌ها، کارها، وضعیت تایمر، متن‌های نوشتاری، فلاش‌کارت‌ها و جلسه‌های مطالعه باشد. این حافظه برای پروفایل مرورگری که استفاده می‌کنید قابل دسترس است. اطلاعات حساسی را روی دستگاه مشترک ذخیره نکنید.', 'You can clear individual tool data using controls where provided, or clear site data through your browser settings. Clearing site data permanently removes locally saved work.': 'می‌توانید داده‌های هر ابزار را با کنترل‌های موجود پاک کنید، یا داده‌های سایت را از تنظیمات مرورگر پاک کنید. پاک‌کردن داده‌های سایت، کار ذخیره‌شده محلی را به‌طور دائمی حذف می‌کند.',
  'Network requests and third-party services': 'درخواست‌های شبکه و سرویس‌های شخص ثالث', 'Currency Converter:': 'تبدیل ارز:', 'requests current exchange-rate data from open.er-api.com. The request contains no entered amount or personal text. Rates are cached locally with a timestamp, and dated offline reference rates are clearly labeled.': 'نرخ‌های روز ارز را از open.er-api.com می‌گیرد. این درخواست شامل مبلغ واردشده یا متن شخصی نیست. نرخ‌ها با زمان‌بندی به‌صورت محلی ذخیره می‌شوند و نرخ‌های مرجع آفلاین تاریخ‌دار به‌وضوح برچسب دارند.',
  'Text from Image (OCR):': 'استخراج متن از تصویر (OCR):', 'recognition runs locally, but the OCR engine and selected language model may be downloaded from a third-party content delivery network on first use. Your image is processed in the browser.': 'تشخیص به‌صورت محلی اجرا می‌شود، اما موتور OCR و مدل زبان انتخاب‌شده ممکن است در اولین استفاده از شبکه تحویل محتوای شخص ثالث دانلود شوند. تصویر شما در مرورگر پردازش می‌شود.', 'Fonts:': 'فونت‌ها:',
  'if web fonts are enabled, your browser may request font files from Google Fonts, which receives standard connection information such as your IP address.': 'اگر فونت‌های وب فعال باشند، مرورگر شما ممکن است فایل‌های فونت را از Google Fonts درخواست کند که اطلاعات اتصال استاندارد مانند نشانی IP شما را دریافت می‌کند.', 'PDF to Image:': 'تبدیل PDF به تصویر:', 'Only the first 50 pages are rendered here.': 'فقط ۵۰ صفحه اول اینجا رندر می‌شود.', 'PDF.js library code is fetched from a CDN on first use. Your PDF file is processed locally in your browser and is never uploaded.': 'کد کتابخانه PDF.js در اولین استفاده از CDN دریافت می‌شود. فایل PDF شما به‌صورت محلی در مرورگر پردازش می‌شود و هرگز بارگذاری نمی‌شود.',
  'Analytics, cookies, and accounts': 'تحلیل‌گرها، کوکی‌ها و حساب‌ها', 'This implementation does not include advertising trackers, analytics scripts, account systems, or marketing cookies. We do not sell personal information.': 'این پیاده‌سازی شامل ردیاب‌های تبلیغاتی، اسکریپت‌های تحلیل‌گر، سیستم حساب کاربری یا کوکی‌های بازاریابی نیست. ما اطلاعات شخصی را نمی‌فروشیم.', 'Email feedback': 'بازخورد ایمیلی',
  'Contact and feedback forms hand your message to your own email application. Nothing is submitted to a hidden backend. Your email provider’s privacy policy applies if you choose to send the message.': 'فرم‌های تماس و بازخورد، پیام شما را به برنامه ایمیل خودتان می‌سپارند. چیزی به یک بک‌اند پنهان ارسال نمی‌شود. اگر پیام را بفرستید، سیاست حریم خصوصی ارائه‌دهنده ایمیل شما اعمال می‌شود.', 'Security and retention': 'امنیت و نگهداری', 'Local-first processing reduces exposure but cannot protect against malware, shared browser profiles, or device access by others. Keep your browser updated and use device security. Locally stored data remains until you delete it or clear site data.': 'پردازش محلی‌اول مواجهه را کم می‌کند اما نمی‌تواند از بدافزار، پروفایل‌های مشترک مرورگر یا دسترسی دیگران به دستگاه محافظت کند. مرورگر خود را به‌روز نگه دارید و از امنیت دستگاه استفاده کنید. داده‌های ذخیره‌شده محلی تا زمانی که آن‌ها را حذف کنید یا داده‌های سایت را پاک کنید باقی می‌مانند.',
  'Questions about privacy can be sent through our': 'پرسش‌های حریم خصوصی را می‌توان از طریق', 'contact page': 'صفحه تماس', '. Last updated: February 2026.': '؛ آخرین به‌روزرسانی: فوریه ۲۰۲۶.',
  'Clear terms for a useful toolbox.': 'شرایط روشن برای یک جعبه‌ابزار کاربردی.', 'These terms describe responsible use of Everything Hub and the limits of browser-based utilities.': 'این شرایط، استفاده مسئولانه از همه‌چیز هاب و محدودیت‌های ابزارهای مبتنی بر مرورگر را شرح می‌دهد.', 'Using the service': 'استفاده از سرویس',
  'You may use Everything Hub for lawful personal, educational, and professional purposes. No account is required. You are responsible for the content you process and for complying with applicable laws and the rights of others.': 'می‌توانید از همه‌چیز هاب برای مقاصد شخصی، آموزشی و حرفه‌ای قانونی استفاده کنید. نیازی به حساب کاربری نیست. مسئول محتوایی که پردازش می‌کنید و رعایت قوانین حاکم و حقوق دیگران هستید.', 'Results and professional decisions': 'نتایج و تصمیم‌های حرفه‌ای', 'We aim for accurate, reliable tools, but outputs should be checked before consequential use. Currency rates are informational and may differ from provider rates. Calculations, OCR, readability estimates, summaries, and generated quizzes can contain errors or may not fit your context. Nothing on this site constitutes financial, legal, medical, or other professional advice.': 'هدف ما ابزارهای دقیق و قابل اعتماد است، اما خروجی‌ها باید پیش از استفاده‌های مهم بررسی شوند. نرخ‌های ارز اطلاعاتی هستند و ممکن است با نرخ‌های ارائه‌دهندگان متفاوت باشند. محاسبات، OCR، برآوردهای خوانایی، خلاصه‌ها و آزمون‌های ساخته‌شده می‌توانند خطا داشته باشند یا با شرایط شما سازگار نباشند. هیچ‌چیز در این سایت مشاوره مالی، حقوقی، پزشکی یا حرفه‌ای محسوب نمی‌شود.',
  'Your files and locally saved work': 'فایل‌ها و کار ذخیره‌شده محلی شما', 'You retain all rights to your content. Because most work stays in your browser, we cannot recover deleted notes, tasks, or other local data. Export important work and maintain your own backups.': 'همه حقوق محتوای شما متعلق به خودتان است. چون بیشتر کارها در مرورگر شما می‌مانند، نمی‌توانیم یادداشت‌ها، کارها یا داده‌های محلی حذف‌شده را بازیابی کنیم. کارهای مهم را خروجی بگیرید و نسخه پشتیبان خود را نگه دارید.', 'Availability and compatibility': 'دسترس‌پذیری و سازگاری',
  'Features depend on modern browser capabilities. Some formats, encrypted documents, unusual images, or large files may not be supported. Network-dependent features can become unavailable. We may improve, change, or discontinue tools over time.': 'قابلیت‌ها به توانایی‌های مرورگرهای مدرن بستگی دارند. برخی فرمت‌ها، اسناد رمزگذاری‌شده، تصاویر نامعمول یا فایل‌های بزرگ ممکن است پشتیبانی نشوند. قابلیت‌های وابسته به شبکه می‌توانند در دسترس نباشند. ما ممکن است ابزارها را در طول زمان بهبود دهیم، تغییر دهیم یا متوقف کنیم.', 'Acceptable use': 'استفاده قابل قبول', 'Do not attempt to disrupt the service, circumvent security, distribute malware, infringe intellectual property, or use generated content to deceive or harm others.': 'تلاش نکنید سرویس را مختل کنید، امنیت را دور بزنید، بدافزار منتشر کنید، مالکیت معنوی را نقض کنید، یا از محتوای ساخته‌شده برای فریب یا آسیب به دیگران استفاده کنید.',
  'Disclaimer and liability': 'سلب مسئولیت', 'The service is provided “as is” without warranties to the maximum extent permitted by law. Nothing in these terms excludes rights or liabilities that cannot legally be excluded in your jurisdiction.': 'این سرویس «همان‌گونه که هست» و بدون هیچ تضمینی تا حداکثر حد مجاز قانونی ارائه می‌شود. هیچ‌چیز در این شرایط، حقوقی را که نمی‌توان در حوزه قضایی شما به‌طور قانونی سلب کرد، مستثنی نمی‌کند.', 'Questions about these terms can be raised through the': 'پرسش‌های مربوط به این شرایط را می‌توان از طریق',
  'Designed to include more people.': 'طراحی‌شده برای دربرگرفتن افراد بیشتر.', 'Accessibility is an ongoing practice. Everything Hub combines semantic structure, flexible presentation, and multiple ways to navigate.': 'دسترس‌پذیری یک کار مداوم است. همه‌چیز هاب ساختار معنایی، ارائه انعطاف‌پذیر و راه‌های متعدد ناوبری را ترکیب می‌کند.', 'Keyboard navigation': 'ناوبری صفحه‌کلید',
  'Use Tab and Shift+Tab to move through interactive controls. Press Enter or Space to activate them. Cmd+K on macOS or Ctrl+K on Windows and Linux opens universal search; the forward slash key also opens search outside a text field. Use arrow keys to move through search results and Escape to close dialogs.': 'برای حرکت میان کنترل‌های تعاملی از Tab و Shift+Tab استفاده کنید. با Enter یا Space آن‌ها را فعال کنید. ترکیب Cmd+K در macOS یا Ctrl+K در Windows و Linux جست‌وجوی همگانی را باز می‌کند؛ کلید / نیز خارج از فیلد متن جست‌وجو را باز می‌کند. با کلیدهای جهت‌دار در نتایج جست‌وجو حرکت کنید و با Escape دیالوگ‌ها را ببندید.', 'Visual presentation': 'ارائه بصری', 'Light and dark themes maintain readable contrast and preserve visible focus states. Layouts respond to screen size and zoom. Motion respects your operating system’s reduced-motion preference.': 'پوسته‌های روشن و تیره کنتراست خوانا و حالت‌های فوکوس قابل مشاهده را حفظ می‌کنند. چیدمان‌ها به اندازه صفحه و بزرگ‌نمایی واکنش نشان می‌دهند. حرکت‌ها به تنظیم کاهش حرکت سیستم‌عامل شما احترام می‌گذارند.',
  'Screen readers and feedback': 'صفحه‌خوان‌ها و بازخورد', 'Pages use semantic headings and landmarks. Form controls have labels, icon-only actions have accessible names, validation errors use alert semantics, and important action feedback is announced through a polite live region.': 'صفحه‌ها از سرفصل‌ها و نشانه‌های معنایی استفاده می‌کنند. کنترل‌های فرم برچسب دارند، اقدامات فقط‌آیکونی نام دسترس‌پذیر دارند، خطاهای اعتبارسنجی معنای هشدار دارند و بازخوردهای مهم اقدام از طریق ناحیه زنده مؤدبانه اعلام می‌شوند.', 'Known considerations': 'ملاحظات شناخته‌شده',
  'Complex visual content such as image previews and QR codes includes alternative text where appropriate, but generated files should be checked in the software where you plan to use them. OCR accuracy varies with source quality and language.': 'محتوای بصری پیچیده مانند پیش‌نمایش تصاویر و کدهای QR در صورت نیاز متن جایگزین دارد، اما فایل‌های ساخته‌شده باید در نرم‌افزاری که قصد استفاده از آن‌ها را دارید بررسی شوند. دقت OCR با کیفیت منبع و زبان متفاوت است.', 'Tell us about a barrier': 'موانع را به ما بگویید', 'If something prevents you from completing a task, please use the': 'اگر چیزی مانع انجام کاری می‌شود، لطفاً از',
  'feedback page': 'صفحه بازخورد', 'and include the tool, device, browser, and assistive technology involved. Specific reports help make improvements meaningful.': 'استفاده کنید و ابزار، دستگاه، مرورگر و فناوری کمکی درگیر را ذکر کنید. گزارش‌های مشخص به بهبودهای معنادار کمک می‌کنند.', 'Product feedback': 'بازخورد محصول',
  'Contact Everything Hub': 'تماس با همه‌چیز هاب', 'Help make every tool better.': 'به بهتر شدن هر ابزار کمک کنید.', 'A real conversation starts here.': 'گفت‌وگویی واقعی از اینجا شروع می‌شود.',
  'Report a problem, suggest a useful tool, or tell us where an interaction could be clearer.': 'مشکلی را گزارش کنید، ابزار کاربردی پیشنهاد دهید، یا بگویید کجا تعامل می‌تواند واضح‌تر باشد.', 'Questions, accessibility issues, partnership ideas, and thoughtful feedback are all welcome.': 'پرسش‌ها، مشکلات دسترس‌پذیری، ایده‌های مشارکت و بازخوردهای سنجیده همگی پذیرفته می‌شوند.', 'Your message opens in your own email app, so you stay in control of sending it.': 'پیام شما در برنامه ایمیل خودتان باز می‌شود تا کنترل ارسال دست خودتان بماند.',
  'Useful reports include': 'گزارش‌های مفید شامل موارد زیر است:', '• The tool and browser you used': '• ابزار و مرورگری که استفاده کردید', '• What you expected to happen': '• چیزی که انتظار داشتید اتفاق بیفتد',
  '• A non-sensitive example, if helpful': '• یک مثال غیرحساس، در صورت مفید بودن', 'What is this about?': 'موضوع چیست؟', 'Feature suggestion': 'پیشنهاد قابلیت',
  'Bug report': 'گزارش باگ', 'Accessibility issue': 'مشکل دسترس‌پذیری', 'Tool improvement': 'بهبود ابزار',
  'Other feedback': 'بازخورد دیگر', 'General question': 'پرسش عمومی', 'Privacy question': 'پرسش حریم خصوصی',
  'Accessibility support': 'پشتیبانی دسترس‌پذیری', 'Partnership': 'مشارکت', 'Other': 'دیگر',
  'Your email (optional)': 'ایمیل شما (اختیاری)', 'Only included if you provide it': 'فقط در صورت وارد کردن شما شامل می‌شود', 'What happened, and what would make the experience better?': 'چه اتفاقی افتاد و چه چیزی تجربه را بهتر می‌کند؟',
  'How can we help?': 'چطور می‌توانیم کمک کنیم؟', 'Open in email app': 'باز کردن در برنامه ایمیل', 'Copy message': 'کپی پیام',
  'Your email app should now be open.': 'برنامه ایمیل شما باید حالا باز شده باشد.', 'Your message has not been sent automatically.': 'پیام شما به‌طور خودکار ارسال نشده است.', 'Review it there and select Send. If no app opened, copy the message and email it manually.': 'آن را آنجا بررسی کنید و ارسال را بزنید. اگر برنامه‌ای باز نشد، پیام را کپی کنید و دستی ایمیل بزنید.',
  'Draft text is saved locally so you will not lose it while navigating. No form data is transmitted by this page.': 'متن پیش‌نویس به‌صورت محلی ذخیره می‌شود تا هنگام ناوبری گم نشود. هیچ داده فرمی توسط این صفحه ارسال نمی‌شود.', '1. Add your study notes': '۱. یادداشت‌های مطالعه خود را اضافه کنید', '2. Review and practice': '۲. بازبینی و تمرین', '2 spaces': '۲ فاصله', '4 spaces': '۴ فاصله', '8 spaces': '۸ فاصله', '404 · Wrong turn': '۴۰۴ · مسیر اشتباه', 'Paragraph': 'پاراگراف', 'Paragraphs': 'پاراگراف‌ها', 'Password': 'رمز عبور', 'Words': 'کلمات', '** clearly.**': '** به‌وضوح.**',
  'Active': 'فعال', 'Add at least one complete, informative sentence (45+ characters) with a final period.': 'حداقل یک جمله کامل و پرمعنا با نقطه پایانی اضافه کنید (حداقل ۴۵ نویسه).', 'Add at least two complete sentences so the summarizer can compare their relevance.': 'حداقل دو جمله کامل اضافه کنید تا خلاصه‌ساز بتواند ارتباط آن‌ها را مقایسه کند.',
  'Amount': 'مبلغ', 'Ans': 'نتیجه قبلی', 'Browse all tools': 'مشاهده همه ابزارها',
  'Calculate': 'محاسبه', 'Calendar file exported': 'فایل تقویم خروجی گرفته شد', 'Cannot divide by zero': 'تقسیم بر صفر ممکن نیست',
  'Change': 'تغییر', 'Characters': 'نویسه‌ها', 'Check': 'بررسی',
  'Choose a valid image file.': 'یک فایل تصویر معتبر انتخاب کنید.', 'Choose a valid target date and time.': 'یک تاریخ و زمان هدف معتبر انتخاب کنید.', 'Choose an image smaller than 50 MB.': 'تصویری کوچک‌تر از ۵۰ مگابایت انتخاب کنید.',
  'Choose an image to scan': 'تصویری برای اسکن انتخاب کنید', 'Choose another image': 'تصویر دیگری انتخاب کنید', 'Choose your settings and select Summarize…': 'تنظیمات خود را انتخاب کنید و «خلاصه‌سازی» را بزنید…',
  'Click or press Space to flip': 'کلیک کنید یا Space را بزنید تا برگردد', 'Completed': 'تکمیل‌شده', 'Contact page': 'صفحه تماس',
  'Could not build this question mix. Add more varied sentences or try “Fill in the blank”.': 'ساخت این ترکیب سؤال ممکن نشد. جمله‌های متنوع‌تری اضافه کنید یا «جای خالی» را امتحان کنید.', 'Countdown complete': 'شمارش معکوس تمام شد', 'Create': 'ساختن',
  'Date': 'تاریخ', 'Days': 'روزها', 'Deck': 'دسته',
  'Delete card': 'حذف کارت', 'Delete session': 'حذف جلسه', 'Dismiss notification': 'بستن اعلان',
  'Edit card': 'ویرایش کارت', 'Email': 'ایمیل', 'Enter text to convert…': 'متن برای تبدیل وارد کنید…',
  'Explore the hub': 'کاوش در مرکز ابزارها', 'Expression': 'عبارت', 'False': 'نادرست',
  'Filter deck': 'فیلتر دسته', 'Flashcard added': 'فلاش‌کارت اضافه شد', 'Focused': 'زمان تمرکز',
  'Format': 'قالب‌بندی', 'French': 'فرانسوی', 'From': 'از',
  'Functions: sin, cos, tan, asin, sqrt, log, ln, abs, exp': 'توابع: sin و cos و tan و asin و sqrt و log و ln و abs و exp', 'Generated password': 'رمز عبور ساخته‌شده', 'Generated with your browser’s cryptographic random number generator. Passwords are never saved or transmitted.': 'با تولیدکننده تصادفی رمزنگاری‌شده مرورگر شما ساخته شده است. رمزهای عبور هرگز ذخیره یا ارسال نمی‌شوند.',
  'German': 'آلمانی', 'High': 'بالا', 'High-resolution timing continues accurately in the background.': 'زمان‌سنجی با وضوح بالا در پس‌زمینه به‌طور دقیق ادامه می‌یابد.',
  'History': 'تاریخچه', 'Hours': 'ساعت', 'How it works:': 'نحوه کار:',
  'Indentation': 'تورفتگی', 'Italian': 'ایتالیایی', 'Keyboard supported · Esc clears · Enter equals': 'پشتیبانی صفحه‌کلید · Esc پاک می‌کند · Enter مساوی است',
  'Lap': 'ضبط دور', 'Laps': 'دورها', 'Lines': 'خطوط',
  'Link': 'پیوند', 'List': 'فهرست', 'Live rates could not be reached. Showing the last saved rates or the dated offline reference below.': 'نرخ‌های زنده قابل دسترسی نیستند. نرخ‌های ذخیره‌شده آخر یا مرجع آفلاین تاریخ‌دار زیر نمایش داده می‌شود.',
  'Load photosynthesis example': 'بارگذاری مثال فتوسنتز', 'Low': 'پایین', 'MARKDOWN': 'مارک‌داون',
  'Main navigation': 'ناوبری اصلی', 'Markdown could not be rendered.': 'رندر مارک‌داون ممکن نشد.', 'Markdown editor': 'ویرایشگر مارک‌داون',
  'Markdown export': 'خروجی مارک‌داون', 'Measurement type': 'نوع اندازه‌گیری', 'Memory:': 'حافظه:',
  'Minify': 'فشرده‌سازی', 'Minutes': 'دقیقه', 'Mixed': 'ترکیبی',
  'Mobile navigation': 'ناوبری موبایل', 'Months': 'ماه‌ها', 'My home network': 'شبکه خانگی من',
  'No exact match. Try “convert”, “study”, or “text”.': 'مطابقت دقیقی نیست. «تبدیل»، «مطالعه» یا «متن» را امتحان کنید.', 'Notes': 'یادداشت‌ها', 'One organized PDF': 'یک PDF مرتب',
  'Open network': 'شبکه باز', 'Original:': 'اصلی:', 'Overdue': 'عقب‌افتاده',
  'PNG · lossless': 'PNG · بدون افت کیفیت', 'Paste an article, email, lesson, or report. Results update as you write…': 'مقاله، ایمیل، درس یا گزارش را بچسبانید. نتایج هم‌زمان با نوشتن به‌روز می‌شوند…', 'Paste an article, report, lecture notes, or any multi-paragraph text…': 'مقاله، گزارش، جزوه یا هر متن چندپاراگرافی را بچسبانید…',
  'Paste messy text…': 'متن به‌هم‌ریخته را بچسبانید…', 'Paste textbook notes or a study summary. Complete sentences work best…': 'یادداشت‌های کتاب یا خلاصه مطالعه را بچسبانید. جمله‌های کامل بهترین نتیجه را می‌دهند…', 'Plan': 'برنامه‌ریزی',
  'Planned': 'برنامه‌ریزی‌شده', 'Portuguese': 'پرتغالی', 'Precision': 'دقت',
  'Priority': 'اولویت', 'Progress': 'پیشرفت', 'Promise': 'تعهد',
  'Questions': 'سؤال‌ها', 'Questions or feedback?': 'سؤال یا بازخورد دارید؟', 'Quote': 'نقل‌قول',
  'Rates are for general information, not financial advice. Banks and payment providers may apply different rates and fees.': 'نرخ‌ها برای اطلاعات عمومی هستند، نه مشاوره مالی. بانک‌ها و ارائه‌دهندگان پرداخت ممکن است نرخ و کارمزد متفاوت اعمال کنند.', 'Reading PDF page counts…': 'در حال خواندن تعداد صفحات PDF…', 'Reading · 200 wpm': 'خواندن · ۲۰۰ کلمه در دقیقه',
  'Recognition runs locally. The OCR engine and selected language data are downloaded on first use, so an internet connection is required initially.': 'تشخیص به‌صورت محلی اجرا می‌شود. موتور OCR و داده زبان انتخاب‌شده در اولین استفاده دانلود می‌شوند، پس ابتدا به اتصال اینترنت نیاز است.', 'Search all tools': 'جست‌وجوی همه ابزارها', 'Seconds': 'ثانیه',
  'Security': 'امنیت', 'Sentences': 'جمله‌ها', 'Sessions': 'جلسه‌ها',
  'Shuffle': 'بُر زدن', 'Skip to content': 'پرش به محتوا', 'Sort tasks': 'مرتب‌سازی کارها',
  'Sort tools': 'مرتب‌سازی ابزارها', 'Spaces': 'فاصله‌ها', 'Spanish': 'اسپانیایی',
  'Speaking · 130 wpm': 'صحبت‌کردن · ۱۳۰ کلمه در دقیقه', 'Start writing or paste your text here. Your work is saved locally as you type…': 'نوشتن را شروع کنید یا متن خود را اینجا بچسبانید. کار شما هم‌زمان با تایپ به‌صورت محلی ذخیره می‌شود…', 'Stop': 'توقف',
  'Study': 'مطالعه', 'Subject': 'درس', 'Test the downloaded code with your own scanner before printing.': 'کد دانلودشده را پیش از چاپ با اسکنر خودتان آزمایش کنید.',
  'The PDF engine could not be loaded. Please try again.': 'موتور PDF بارگذاری نشد. لطفاً دوباره تلاش کنید.', 'The calendar span is': 'فاصله تقویمی عبارت است از', 'The link may be outdated, but every tool is still easy to find from the complete directory.': 'ممکن است این پیوند قدیمی باشد، اما هر ابزاری از فهرست کامل به‌راحتی پیدا می‌شود.',
  'This page isn’t in the toolbox.': 'این صفحه در جعبه‌ابزار نیست.', 'This tool may have moved. Browse the complete directory to find what you need.': 'ممکن است این ابزار جابه‌جا شده باشد. برای پیدا کردن ابزار موردنیازتان فهرست کامل را ببینید.', 'To': 'تا',
  'Today': 'امروز', 'Topic': 'موضوع', 'True': 'درست',
  'Type or paste text to count every character…': 'برای شمارش هر نویسه متن تایپ کنید یا بچسبانید…', 'Type the missing term': 'واژه جاافتاده را تایپ کنید', 'Type the text to encode…': 'متن برای کدگذاری تایپ کنید…',
  'Universal search understands tool names, actions, and common formats—from “merge documents” to “make text easier to read.”': 'جست‌وجوی همگانی نام ابزارها، اقدامات و فرمت‌های رایج را می‌فهمد—از «ادغام اسناد» تا «خواناتر کردن متن».', 'Use factual sentences with clear terms. Processing is rule-based and stays on your device—no generative AI or uploads.': 'از جمله‌های واقعی با واژه‌های روشن استفاده کنید. پردازش قاعده‌محور است و روی دستگاه شما می‌ماند—بدون هوش مصنوعی مولد یا آپلود.', 'Uses your shared writing workspace · processed entirely on this device': 'از فضای نوشتاری مشترک شما استفاده می‌شود · کاملاً روی همین دستگاه پردازش می‌شود',
  'Validated and formatted JSON will appear here…': 'JSON معتبر و قالب‌بندی‌شده اینجا نمایش داده می‌شود…', 'Value': 'مقدار', 'Weeks': 'هفته‌ها',
  'What is the capital of Japan?': 'پایتخت ژاپن چیست؟', 'Write': 'نوشتن', 'Write anything. Your changes save automatically…': 'هر چیزی بنویسید. تغییرات شما به‌صورت خودکار ذخیره می‌شوند…',
  'Years': 'سال‌ها', 'Your cleaned text appears here…': 'متن پاک‌سازی‌شده شما اینجا نمایش داده می‌شود…', 'Your text is shared with the other writing tools on this device.': 'متن شما با دیگر ابزارهای نوشتاری روی این دستگاه به اشتراک گذاشته می‌شود.',
  'clearly.': 'به‌وضوح.', '# Write': '# نوشتن', '- Create': '- ساختن',
  '- Share': '- اشتراک‌گذاری', 'Share': 'اشتراک‌گذاری', 'Cell division': 'تقسیم سلولی',
  'Tokyo': 'توکیو', 'e.g. Biology': 'مثلاً زیست‌شناسی', 'high': 'بالا',
  'low': 'پایین', 'medium': 'متوسط', 'sentences are ranked by normalized term frequency, adjusted for sentence length and a small opening-sentence bonus. Selected sentences remain unchanged and in their original order. This is extractive summarization, not a generative AI service.': 'جمله‌ها بر اساس بسامد نرمال‌شده واژه‌ها رتبه‌بندی می‌شوند و بر اساس طول جمله و امتیاز کوچک جمله آغازین تنظیم می‌گردند. جمله‌های انتخاب‌شده بدون تغییر و به ترتیب اصلی باقی می‌مانند. این خلاصه‌سازی استخراجی است، نه سرویس هوش مصنوعی مولد.',
  'Everything': 'همه‌چیز', 'Hub': 'هاب', 'Everything Hub home': 'خانه همه‌چیز هاب',
  'JPEG has no transparency. Transparent areas will become white.': 'JPEG شفافیت ندارد. نواحی شفاف سفید می‌شوند.', 'JPEG · compatible': 'JPEG · سازگار', 'WebP · smallest': 'WebP · کم‌حجم‌ترین',
  'PNG, JPG, or WebP': 'PNG، JPG یا WebP', 'High · 30%': 'بالا · ۳۰٪', 'Low · 7%': 'پایین · ۷٪',
  'Medium · 15%': 'متوسط · ۱۵٪', 'Quartile · 25%': 'ربع · ۲۵٪', 'about': 'حدود',
  'hours': 'ساعت', 'days': 'روز', 'weeks': 'هفته',
  'additional days': 'روز اضافی', 'days to go': 'روز تا تولد بعدی', 'of': 'از',
};


const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
export const toFaDigits = (value: string) => value.replace(/\d/g, (digit) => FA_DIGITS[Number(digit)]);

// Dynamic UI strings are built from numbers and names, so exact dictionary
// lookup misses them. These patterns translate the common templates while
// preserving the captured values (which are converted to Persian digits).
const FA_PATTERNS: Array<[RegExp, (match: RegExpMatchArray) => string]> = [
  [/^View all (\d+)$/, (m) => `مشاهده همهٔ ${m[1]} ابزار`],
  [/^(\d+) tools available · no account needed$/, (m) => `${m[1]} ابزار فعال · بدون نیاز به حساب`],
  [/^(\d+) matching tools$/, (m) => `${m[1]} ابزار هماهنگ`],
  [/^(\d+) words$/, (m) => `${m[1]} کلمه`],
  [/^(\d+) characters$/, (m) => `${m[1]} نویسه`],
  [/^(\d+) chars$/, (m) => `${m[1]} نویسه`],
  [/^(\d+) lines$/, (m) => `${m[1]} خط`],
  [/^(\d+) pages$/, (m) => `${m[1]} صفحه`],
  [/^(\d+) files$/, (m) => `${m[1]} فایل`],
  [/^(\d+) names$/, (m) => `${m[1]} نام`],
  [/^(\d+) seconds$/, (m) => `${m[1]} ثانیه`],
  [/^(\d+) generated questions$/, (m) => `${m[1]} سؤال ساخته‌شده`],
  [/^(\d+) of (\d+) correct$/, (m) => `${m[1]} از ${m[2]} درست`],
  [/^(\d+) pages rendered$/, (m) => `${m[1]} صفحه رندر شد`],
  [/^Question (\d+) of (\d+)$/, (m) => `سؤال ${m[1]} از ${m[2]}`],
  [/^Question (\d+)$/, (m) => `سؤال ${m[1]}`],
  [/^Answer (\d+)$/, (m) => `پاسخ ${m[1]}`],
  [/^Open (.+)$/, (m) => `باز کردن ${m[1]}`],
  [/^Move (.+) up$/, (m) => `انتقال ${m[1]} به بالا`],
  [/^Move (.+) down$/, (m) => `انتقال ${m[1]} به پایین`],
  [/^Mark (.+) as active$/, (m) => `علامت‌گذاری ${m[1]} به‌عنوان فعال`],
  [/^Complete (.+)$/, (m) => `تکمیل ${m[1]}`],
  [/^Page range for (.+)$/, (m) => `محدوده صفحه برای ${m[1]}`],
  [/^Lap (\d+)$/, (m) => `دور ${m[1]}`],
  [/^(\d+) min$/, (m) => `${m[1]} دقیقه`],
  [/^(\d+)h (\d+)m$/, (m) => `${m[1]} ساعت و ${m[2]} دقیقه`],
  [/^(\d+)w (\d+)d$/, (m) => `${m[1]} هفته و ${m[2]} روز`],
  [/^Found (\d+) <h1> tags? \(recommended: 1\)$/, (m) => `${m[1]} تگ <h1> پیدا شد (پیشنهادی: ۱)`],
  [/^SEO Checklist \((\d+)\/(\d+) passed\)$/, (m) => `چک‌لیست سئو (${m[1]}/${m[2]} قبول)`],
  [/^"(.+)" \((\d+) chars\)$/, (m) => `«${m[1]}» (${m[2]} نویسه)`],
  [/^Rendering page (\d+) of (\d+)$/, (m) => `در حال رندر صفحه ${m[1]} از ${m[2]}`],
  [/^Tolerance \((\d+)\)$/, (m) => `تحمل (${m[1]})`],
  [/^Edge softness \((\d+)\)$/, (m) => `نرمی لبه (${m[1]})`],
  [/^Spacing \((\d+)px\)$/, (m) => `فاصله (${m[1]}px)`],
  [/^Corner radius \((\d+)(px|%)\)$/, (m) => m[2] === '%' ? `شعاع گوشه (${m[1]}٪)` : `شعاع گوشه (${m[1]}px)`],
  [/^Shadow \((\d+)\)$/, (m) => `سایه (${m[1]})`],
  [/^Angle \((\d+)°\)$/, (m) => `زاویه (${m[1]}°)`],
  [/^Quality \((\d+)%\)$/, (m) => `کیفیت (${m[1]}٪)`],
  [/^Size · (\d+)px$/, (m) => `اندازه · ${m[1]}px`],
  [/^(\d+) errors?$/, (m) => `${m[1]} خطا`],
  [/^(\d+)% accuracy$/, (m) => `${m[1]}٪ دقت`],
  [/^(\d+) WPM$/, (m) => `${m[1]} WPM`],
  [/^(\d+)m$/, (m) => `${m[1]} دقیقه`],
  [/^Ends at (.+)$/, (m) => `پایان در ${m[1]}`],
  // Tools 41-100 dynamic templates
  [/^Border width · (\d+)px$/, (m) => `عرض حاشیه · ${m[1]}px`],
  [/^Corner radius · (\d+)px$/, (m) => `شعاع گوشه · ${m[1]}px`],
  [/^Inner padding · (\d+)px$/, (m) => `فاصلهٔ داخلی · ${m[1]}px`],
  [/^Bar width · (\d+)px$/, (m) => `پهنای میله · ${m[1]}px`],
  [/^Barcode height · (\d+)px$/, (m) => `ارتفاع بارکد · ${m[1]}px`],
  [/^Pixel size · (\d+)px$/, (m) => `اندازهٔ پیکسل · ${m[1]}px`],
  [/^Gap · (\d+)px$/, (m) => `فاصله · ${m[1]}px`],
  [/^Font size · (\d+)%$/, (m) => `اندازهٔ قلم · ${m[1]}٪`],
  [/^Opacity · (\d+)%$/, (m) => `شفافیت · ${m[1]}٪`],
  [/^Watermark width · (\d+)%$/, (m) => `پهنای واترمارک · ${m[1]}٪`],
  [/^Number precision · (\d+)$/, (m) => `دقت اعداد · ${m[1]}`],
  [/^Fine angle · (-?\d+)°$/, (m) => `زاویهٔ دقیق · ${m[1]}°`],
  [/^(Left|Top|Width|Height) \(%\) · (\d+)$/, (m) => `${({ Left: 'چپ', Top: 'بالا', Width: 'عرض', Height: 'ارتفاع' } as Record<string, string>)[m[1]]} (٪) · ${m[2]}`],
  [/^(\d+) tiles created$/, (m) => `${m[1]} قطعه ساخته شد`],
  [/^Streak: (\d+) days$/, (m) => `زنجیرهٔ پی‌درپی: ${m[1]} روز`],
  [/^(\d+)% · (\d+) total$/, (m) => `${m[1]}٪ · مجموع ${m[2]}`],
  [/^Started (.+) · day numbers shown; hover for the full date$/, (m) => `شروع از ${m[1]} · شمارهٔ روزها نمایش داده شده است؛ برای تاریخ کامل نشانگر را نگه دارید`],
  [/^Known: (\d+)\/(\d+) · Quiz score: (\d+)\/(\d+) · Best streak: (\d+)$/, (m) => `یادگرفته‌شده: ${m[1]}/${m[2]} · امتیاز آزمون: ${m[3]}/${m[4]} · بهترین زنجیره: ${m[5]}`],
  [/^Card (\d+) of (\d+)\. Your known words are saved in this browser\.$/, (m) => `کارت ${m[1]} از ${m[2]}. کلمات یادگرفته‌شده در همین مرورگر ذخیره می‌شوند.`],
  [/^Score: (\d+)\/(\d+)$/, (m) => `امتیاز: ${m[1]}/${m[2]}`],
  [/^There are (.+) primes up to (.+)\.$/, (m) => `${m[1]} عدد اول تا ${m[2]} وجود دارد.`],
  [/^Bibliography \((\d+)\)$/, (m) => `کتابنامه (${m[1]})`],
  [/^Highlighted matches \((\d+)\)$/, (m) => `تطابق‌های برجسته (${m[1]})`],
  [/^Past entries \((\d+)\)$/, (m) => `یادداشت‌های گذشته (${m[1]})`],
  [/^Saved meetings \((\d+)\)$/, (m) => `جلسه‌های ذخیره‌شده (${m[1]})`],
  [/^Tiles \((\d+)\)$/, (m) => `قطعه‌ها (${m[1]})`],
  [/^\(base (\d+)\)$/, (m) => `(مبنای ${m[1]})`],
  [/^Remove (.+)$/, (m) => `حذف ${m[1]}`],
  [/^Color (#[0-9a-fA-F]{3,8})$/, (m) => `رنگ ${m[1]}`],
  [/^Fraction part (\d+)$/, (m) => `بخش کسر ${m[1]}`],
  [/^Reading time: (.+) · Speaking time: (.+) · Words: (.+)$/, (m) => `زمان مطالعه: ${m[1]} · زمان خواندن با صدا: ${m[2]} · کلمات: ${m[3]}`],
  [/^([\d,]+) (.+) to go$/, (m) => `${m[1]} ${m[2]} باقی مانده`],
  [/^Change: (.+)$/, (m) => `تغییر: ${m[1]}`],
  [/^(.+) \(today\)$/, (m) => `${m[1]} (امروز)`],
  [/^(.+) done$/, (m) => `${m[1]} انجام‌شده`],
  [/^(\d+)px$/, (m) => `${m[1]}px`],
  [/^([\d.]+) : 1$/, (m) => `${m[1]} : ۱`],
  [/^([-+]?[\d.]+) hours$/, (m) => `${m[1]} ساعت`],
  [/^([\d.]+) L$/, (m) => `${m[1]} لیتر`],
  [/^(\d+) days$/, (m) => `${m[1]} روز`],
  [/^Your local zone: (.+) · updates every second\.$/, (m) => `منطقهٔ زمانی شما: ${m[1]} · هر ثانیه به‌روزرسانی می‌شود.`],
  [/^(\d+) thoughtful tools\. One calm workspace\.$/, (m) => `${m[1]} ابزار دقیق. یک فضای کاری آرام.`],
  [/^Browse all (\d+) tools$/, (m) => `مشاهدهٔ همهٔ ${m[1]} ابزار`],
  [/^(\d+) carefully built utilities for work, study, creativity, and everyday problem-solving\. Search by task, format, or outcome\.$/, (m) => `${m[1]} ابزار دقیق برای کار، تحصیل، خلاقیت و حل مسئله‌های روزمره. بر اساس وظیفه، قالب یا نتیجه جست‌وجو کنید.`],
  [/^Language follows the site language \((.+)\)\. Generated locally — refresh the page to load fresh text\.$/, (m) => `زبان تابع زبان سایت است (${m[1]}). به‌صورت محلی ساخته می‌شود — برای متن تازه صفحه را بازخوانی کنید.`],
  [/^Mismatched closing tag <\/(.+)> \(expected <\/(.+)>\.\)$/, (m) => `برچسب بسته‌شوندهٔ </${m[1]}> ناهماهنگ است (انتظار می‌رفت </${m[2]}> باشد).`],
  [/^Unclosed tags: (.+)\.$/, (m) => `برچسب‌های بازنشده: ${m[1]}.`],
  [/^About (.+) to read aloud silently at (\d+) wpm\.$/, (m) => `حدود ${m[1]} طول می‌کشد تا با سرعت ${m[2]} کلمه در دقیقه در سکوت خوانده شود.`],
  [/^“(.+)” is not a valid base-(\d+) number\.$/, (m) => `«${m[1]}» عدد معتبری در مبنای ${m[2]} نیست.`],
  [/^≈ (.+) Mbit\/s \(browser estimate\)$/, (m) => `≈ ${m[1]} مگابیت‌بر‌ثانیه (تخمین مرورگر)`],
  [/^· by (.+)$/, (m) => `· تا ${m[1]}`],
  [/^Generated following the standard (.+) pattern\. Always double-check against your institution’s exact guide \(edition details, italics\) before submission\.$/, (m) => `بر اساس الگوی استاندارد ${m[1]} ساخته شده است. پیش از ارسال، آن را مطابق راهنمای دقیق مؤسسهٔ خود (جزئیات ویرایش، ایتالیک و…) بازبینی کنید.`],
  [/^Tiles \((\d+)\)$/, (m) => `قطعه‌ها (${m[1]})`],
  [/^Bibliography \((\d+)\)$/, (m) => `کتابنامه (${m[1]})`],
];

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
    if (fa[text]) return toFaDigits(fa[text]);
    const trimmed = text.trim();
    if (fa[trimmed]) return toFaDigits(text.replace(trimmed, fa[trimmed]));
    for (const [pattern, translate] of FA_PATTERNS) {
      const match = trimmed.match(pattern);
      if (match) return toFaDigits(text.replace(trimmed, translate(match)));
    }
    if (/^[\d][\d,.\s]*$/.test(trimmed)) return toFaDigits(text);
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
  if (typeof node === 'number') return t(String(node));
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
