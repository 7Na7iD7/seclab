export const CHAPTERS: Chapter[] = META.map((m, i) => ({ ...m, slides: BODY[i].slides, quiz: BODY[i].quiz }))

export const chapterByN = (n: number): Chapter | undefined => CHAPTERS.find((c) => c.n === n)

export const TOTALS = {
  chapters: CHAPTERS.length,
  slides: CHAPTERS.reduce((a, c) => a + c.slides.length, 0),
  labs: CHAPTERS.reduce((a, c) => a + c.slides.filter((s) => s.lab).length, 0),
  quiz: CHAPTERS.reduce((a, c) => a + c.quiz.length, 0)
}

export type { Chapter, Slide, QuizItem } from './types'

export type ChapterMeta = {
  n: number
  slug: string
  title: string
  subtitle: string
  icon: string
  accent: string
  pages: [number, number]
  summary: string
  objectives: string[]
}

export const META: ChapterMeta[] = [
  {
    n: 1,
    slug: 'foundations',
    title: 'مفاهیم بنیادین امنیت',
    subtitle: 'CIA، هویت، اصول طراحی و NIST CSF',
    icon: '🛡️',
    accent: '#5ee1ff',
    pages: [4, 7],
    summary: 'امنیت یعنی حفاظت از داده‌ها و سامانه‌ها در کل چرخهٔ عمرشان؛ از مثلث CIA تا اصل کرکهوفس و پنج شخصیت نمادین.',
    objectives: ['محرمانگی، یکپارچگی و دسترس‌پذیری را با مثال توضیح بدهیم', 'تفاوت شناسایی، احراز هویت، مجوزدهی و حسابرسی را تشخیص بدهیم', 'اصول طراحی امن و شش کارکرد NIST CSF 2.0 را بشناسیم']
  },
  {
    n: 2,
    slug: 'risk',
    title: 'تهدید، آسیب‌پذیری و مدیریت ریسک',
    subtitle: 'CVE، CWE، CVSS، EPSS، KEV و اولویت‌بندی',
    icon: '🎯',
    accent: '#ffb84d',
    pages: [8, 14],
    summary: 'شدت فنی یک ضعف با ریسک واقعی سازمان یکی نیست؛ شناسه‌ها و امتیازها فقط بخشی از تصویرند.',
    objectives: ['تهدید، آسیب‌پذیری، حمله، اکسپلویت، کنترل و ریسک را از هم جدا کنیم', 'نقش CWE، CVE، NVD، CVSS و CAPEC را بدانیم', 'چرخهٔ شش‌مرحله‌ای مدیریت آسیب‌پذیری را اجرا کنیم']
  },
  {
    n: 3,
    slug: 'attacks',
    title: 'حملات رایج و بدافزارها',
    subtitle: 'منفعل و فعال، حمله به حساب، MITM، DDoS',
    icon: '🦠',
    accent: '#ff5d73',
    pages: [15, 17],
    summary: 'رفتار مهاجم را بشناسیم تا دفاع هدفمند طراحی کنیم؛ از بدافزارها تا مهندسی اجتماعی.',
    objectives: ['حملهٔ منفعل و فعال را تفکیک کنیم', 'انواع بدافزار و حملات علیه حساب کاربری را بشناسیم', 'دفاع ترکیبی در برابر DoS، MITM و بازپخش را توضیح بدهیم']
  },
  {
    n: 4,
    slug: 'symmetric',
    title: 'مبانی رمزنگاری و رمزنگاری متقارن',
    subtitle: 'سزار، XOR و OTP، AES، AEAD، تصادف امن',
    icon: '🔑',
    accent: '#8b7cff',
    pages: [18, 20],
    summary: 'رمزنگاری قوی یعنی الگوریتم عمومی و کلید محرمانه؛ و «فقط رمزکردن» بدون اصالت کافی نیست.',
    objectives: ['متن آشکار، متن رمز، الگوریتم و کلید را تفکیک کنیم', 'تفاوت رمز بلوکی و جریانی و نقش IV/nonce را بفهمیم', 'ضرورت AEAD و تولید تصادفی امن را توضیح بدهیم']
  },
  {
    n: 5,
    slug: 'asymmetric',
    title: 'رمزنگاری نامتقارن، امضای دیجیتال و ارتباط امن',
    subtitle: 'RSA، Diffie-Hellman، امضا، گواهی و TLS',
    icon: '🔐',
    accent: '#5aa9ff',
    pages: [21, 23],
    summary: 'جفت‌کلید عمومی و خصوصی مسئلهٔ توزیع کلید را حل می‌کند؛ امضا اصالت می‌دهد و PKI اعتماد را می‌سازد.',
    objectives: ['رمزگذاری و امضا را با هم اشتباه نگیریم', 'RSA آموزشی و توافق کلید Diffie-Hellman را مرحله‌به‌مرحله ببینیم', 'نقش گواهی، CA و TLS در HTTPS را بفهمیم']
  },
  {
    n: 6,
    slug: 'hash',
    title: 'توابع هش و ذخیرهٔ امن گذرواژه',
    subtitle: 'SHA، HMAC، KDF، نمک و فلفل',
    icon: '#️⃣',
    accent: '#3ddc97',
    pages: [24, 27],
    summary: 'هش اثر انگشت داده است، نه رمزگذاری؛ ذخیرهٔ گذرواژه با KDF کند، نمک یکتا و verifier انجام می‌شود.',
    objectives: ['Checksum، Hash، HMAC و امضا را مقایسه کنیم', 'چرا SHA-256 خام برای گذرواژه مناسب نیست را توضیح بدهیم', 'روند ثبت‌نام و ورود با verifier را بسازیم']
  },
  {
    n: 7,
    slug: 'identity',
    title: 'احراز هویت چندعاملی و امنیت حساب کاربری',
    subtitle: 'عامل‌ها، NIST 800-63B، TOTP، Passkey، نشست',
    icon: '📱',
    accent: '#f472b6',
    pages: [28, 29],
    summary: 'طول و بلاک‌لیست مهم‌تر از قواعد ترکیبی است؛ عامل دوم مستقل و نشست محافظت‌شده امنیت حساب را کامل می‌کند.',
    objectives: ['سه عامل احراز هویت و MFA واقعی را تفکیک کنیم', 'سیاست گذرواژهٔ مدرن را اجرا کنیم', 'کوکی نشست امن و بازیابی حساب را طراحی کنیم']
  },
  {
    n: 8,
    slug: 'access',
    title: 'مجوزدهی و کنترل دسترسی',
    subtitle: 'ACL، DAC، MAC، RBAC، ABAC، حداقل اختیار',
    icon: '🚪',
    accent: '#fbbf24',
    pages: [30, 31],
    summary: 'ورود موفق یعنی «تو کی هستی»؛ مجوزدهی یعنی «چه کاری مجازی» و باید سمت سرور در هر درخواست بررسی شود.',
    objectives: ['مدل‌های ACL، DAC، MAC، RBAC و ABAC را مقایسه کنیم', 'حداقل اختیار و تفکیک وظایف را به کار ببریم', 'خطاهای رایج مجوزدهی مثل IDOR را تشخیص بدهیم']
  },
  {
    n: 9,
    slug: 'network',
    title: 'امنیت شبکه و سرویس‌های دفاعی',
    subtitle: 'فایروال، IDS/IPS، جداسازی، VPN، Zero Trust',
    icon: '🧱',
    accent: '#38bdf8',
    pages: [32, 33],
    summary: 'امنیت شبکه یک ورودی ندارد؛ فایروال، پایش، جداسازی و اعتماد صفر لایه‌های مکمل‌اند.',
    objectives: ['کار فایروال، IDS، IPS، EDR، SIEM و WAF را تفکیک کنیم', 'جداسازی شبکه را طراحی کنیم', 'تصمیم Zero Trust را بر پایهٔ هویت، دستگاه و حساسیت بگیریم']
  },
  {
    n: 10,
    slug: 'software',
    title: 'امنیت نرم‌افزار، وب و سیستم‌عامل',
    subtitle: 'SQLi، XSS، CSRF، سرریز بافر، زنجیرهٔ تأمین',
    icon: '🐞',
    accent: '#fb923c',
    pages: [34, 36],
    summary: 'ریشهٔ بسیاری از آسیب‌پذیری‌ها اعتماد بی‌جا به ورودی است؛ اعتبارسنجی، کدگذاری خروجی و پرس‌وجوی پارامتری مکمل‌اند.',
    objectives: ['SQL Injection، XSS و CSRF را از هم متمایز کنیم', 'دفاع اصلی هر حمله را بدانیم', 'سرریز بافر، وابستگی‌ها و سخت‌سازی سیستم‌عامل را بشناسیم']
  },
  {
    n: 11,
    slug: 'operations',
    title: 'عملیات امن، پشتیبان‌گیری و پاسخ به رخداد',
    subtitle: 'لاگ، Backup 3-2-1، Incident Response، Hardening',
    icon: '🚨',
    accent: '#f87171',
    pages: [37, 38],
    summary: 'امنیت در روز نصب تمام نمی‌شود؛ ثبت رویداد، پشتیبان آزمون‌شده و پاسخ برنامه‌ریزی‌شده ادامهٔ آن است.',
    objectives: ['لاگ و پایش را برای تشخیص رخداد طراحی کنیم', 'قاعدهٔ ۳-۲-۱ و آزمون بازیابی را بفهمیم', 'شش مرحلهٔ پاسخ به رخداد را به ترتیب اجرا کنیم']
  },
  {
    n: 12,
    slug: 'capstone',
    title: 'مطالعهٔ موردی، جمع‌بندی و پرسش‌های مرور',
    subtitle: 'پرتال دانشگاه، دفاع لایه‌ای، چک‌لیست تحلیل',
    icon: '🏛️',
    accent: '#34d399',
    pages: [39, 41],
    summary: 'همهٔ مفاهیم را روی یک پرتال دانشگاهی کنار هم می‌گذاریم و با چک‌لیست شش‌پرسشی تحلیل می‌کنیم.',
    objectives: ['یک مسئلهٔ امنیتی را از دارایی تا ریسک باقی‌مانده تحلیل کنیم', 'دفاع لایه‌ای را برای پرتال طراحی کنیم', '۲۰ پرسش مرور را پاسخ بدهیم']
  }
]

export type CalloutKind = 'note' | 'example' | 'warn' | 'tip'

export type Callout = { kind: CalloutKind; title?: string; text: string }

export type Slide = {
  id: string
  ref: string
  page: number
  title: string
  kicker?: string
  lead?: string
  points?: string[]
  table?: { head: string[]; rows: string[][] }
  code?: string
  callouts?: Callout[]
  lab?: string
  labTitle?: string
}

export type QuizItem = { q: string; options: string[]; answer: number; why: string }

export type Chapter = {
  n: number
  slug: string
  title: string
  subtitle: string
  icon: string
  accent: string
  pages: [number, number]
  summary: string
  objectives: string[]
  slides: Slide[]
  quiz: QuizItem[]
}
