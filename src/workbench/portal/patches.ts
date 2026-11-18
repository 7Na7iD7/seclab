import type { Config } from '@/core/portal'

export type Patch = { id: keyof Config; on: Config[keyof Config]; off: Config[keyof Config]; title: string; ref: string; bad: string; good: string; why: string }

export const PATCHES: Patch[] = [
  {
    id: 'parameterized',
    on: true,
    off: false,
    title: 'پرس‌وجوی پارامتری',
    ref: 'درسنامهٔ ۱۰: SQL Injection',
    bad: "const sql = `SELECT id,name,role FROM users\n  WHERE name='${user}' AND pass='${pass}'`\ndb.query(sql)",
    good: "db.query(\n  'SELECT id,name,role FROM users WHERE name=? AND pass=?',\n  [user, pass]\n)",
    why: 'ورودی همیشه «داده» می‌ماند و ساختار دستور را عوض نمی‌کند.'
  },
  {
    id: 'genericErrors',
    on: true,
    off: false,
    title: 'خطای عمومی برای کاربر',
    ref: 'درسنامهٔ ۱۰: پیکربندی نادرست',
    bad: "catch (e) {\n  res.status(500).send('SQL error: ' + e.message + ' Query: ' + sql)\n}",
    good: "catch (e) {\n  log.error(e)\n  res.status(500).send('خطای داخلی سرور')\n}",
    why: 'جزئیات خطا فقط در لاگ سرور می‌ماند و ساختار پایگاه داده به مهاجم نمی‌رسد.'
  },
  {
    id: 'ownerCheck',
    on: true,
    off: false,
    title: 'بررسی مالکیت منبع',
    ref: 'درسنامهٔ ۸ و ۱۰: کنترل دسترسی شکسته (IDOR)',
    bad: 'const g = grades.find(x => x.id == req.query.id)\nres.send(g)',
    good: "const g = grades.find(x => x.id == req.query.id)\nif (g.owner !== me.name && me.role === 'student') return res.status(403).end()\nres.send(g)",
    why: 'ورود موفق یعنی هویت‌سنجی؛ مجوز هر درخواست باید جدا در سرور بررسی شود.'
  },
  {
    id: 'encodeOutput',
    on: true,
    off: false,
    title: 'کدگذاری خروجی',
    ref: 'درسنامهٔ ۱۰: XSS',
    bad: "html += '<li>' + c.author + ': ' + c.text + '</li>'",
    good: "html += '<li>' + escapeHtml(c.author) + ': ' + escapeHtml(c.text) + '</li>'",
    why: 'نویسه‌های < و > به متن تبدیل می‌شوند و مرورگر آن‌ها را برچسب نمی‌بیند.'
  },
  {
    id: 'csp',
    on: true,
    off: false,
    title: 'سیاست امنیت محتوا (CSP)',
    ref: 'درسنامهٔ ۱۰: لایهٔ دوم دفاع در برابر XSS',
    bad: '(بدون سربرگ CSP)',
    good: "res.set('Content-Security-Policy',\n  \"default-src 'self'; script-src 'self'\")",
    why: 'حتی اگر کدی تزریق شود، مرورگر اسکریپت درون‌خطی را اجرا نمی‌کند.'
  },
  {
    id: 'httpOnly',
    on: true,
    off: false,
    title: 'کوکی HttpOnly',
    ref: 'درسنامهٔ ۷: نشست امن',
    bad: "res.cookie('sid', sid)",
    good: "res.cookie('sid', sid, { httpOnly: true, secure: true })",
    why: 'جاوااسکریپت صفحه به کوکی دسترسی ندارد؛ سرقت با XSS سخت‌تر می‌شود.'
  },
  {
    id: 'sameSite',
    on: 'Lax',
    off: 'None',
    title: 'کوکی SameSite=Lax',
    ref: 'درسنامهٔ ۱۰: CSRF',
    bad: "res.cookie('sid', sid, { sameSite: 'none' })",
    good: "res.cookie('sid', sid, { sameSite: 'lax' })",
    why: 'مرورگر کوکی را در درخواست POST از سایت دیگر نمی‌فرستد.'
  },
  {
    id: 'csrfToken',
    on: true,
    off: false,
    title: 'توکن ضدجعل (CSRF token)',
    ref: 'درسنامهٔ ۱۰: CSRF',
    bad: 'app.post(\'/email\', (req, res) => { me.email = req.body.email })',
    good: "app.post('/email', (req, res) => {\n  if (req.body.csrf !== tokenFor(me)) return res.status(403).end()\n  me.email = req.body.email\n})",
    why: 'سایت مهاجم توکن کاربر را نمی‌داند و نمی‌تواند درخواست معتبر بسازد.'
  }
]
