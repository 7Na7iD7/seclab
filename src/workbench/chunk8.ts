import { PATCH_KEYS, type GoalId, type PatchKey } from '@/core/portal'
import type { Shot } from './Journey3D'

export const gx = (i: number) => -9.5 + i * 2.35

export const POS: Record<string, [number, number, number]> = {
  atk: [-14.5, 1, 0],
  srv: [10, 1.4, 0],
  db: [15, 1.4, 0],
  sara: [3, 1.2, -8],
  evil: [-4, 1.4, 8],
  col: [-14.5, 1.4, 8]
}
PATCH_KEYS.forEach((k, i) => (POS['g:' + k] = [gx(i), 1.3, 0]))

export const SPEED = 10

export const length = (pts: string[]) => {
  let s = 0
  for (let i = 1; i < pts.length; i++) {
    const a = POS[pts[i - 1]]
    const b = POS[pts[i]]
    s += Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
  }
  return s
}

const GATES = PATCH_KEYS.map((k) => 'g:' + k)
const touchesDb = (path: string) => path === '/login' || path === '/search' || path === '/grades'

let counter = 1
export const nextId = () => counter++

export const requestShots = (path: string, blockers: PatchKey[], gained: GoalId[], status: number): Shot[] => {
  const idx = (k: PatchKey) => PATCH_KEYS.indexOf(k)
  const first = blockers.length ? [...blockers].sort((a, b) => idx(a) - idx(b))[0] : null
  if (first) {
    const out = ['atk', ...GATES.slice(0, idx(first) + 1)]
    const back = [GATES[idx(first)], 'atk']
    return [
      { id: nextId(), pts: out, color: 0xff8aa0, die: 'g:' + first, text: 'درخواست مهاجم در دروازهٔ وصله متوقف شد' },
      { id: nextId(), pts: back, color: 0x8bb4ff, delay: length(out) / SPEED + 0.9 }
    ]
  }
  const target = touchesDb(path) ? ['srv', 'db', 'srv'] : ['srv']
  const out = ['atk', ...GATES, ...target]
  const back = ['srv', 'atk']
  const bad = gained.length > 0
  return [
    { id: nextId(), pts: out, color: 0xff8aa0, text: bad ? 'هیچ وصله‌ای راه را نبست؛ درخواست به سرور رسید' : 'درخواست به سرور رسید' },
    { id: nextId(), pts: back, color: bad ? 0xff2d55 : status < 400 ? 0x35f0a8 : 0xffb020, delay: length(out) / SPEED + 0.2, text: bad ? 'پاسخ حاوی دادهٔ حساس یا اثر مخرب است' : undefined }
  ]
}

export const viewShots = (cookieStolen: boolean, blocked: PatchKey | null): Shot[] => {
  const a = ['sara', 'srv']
  const shots: Shot[] = [{ id: nextId(), pts: a, color: 0x35f0a8, text: 'سارا صفحهٔ نظرات را باز می‌کند' }, { id: nextId(), pts: ['srv', 'sara'], color: blocked ? 0x8bb4ff : 0xffb020, delay: length(a) / SPEED + 0.2 }]
  if (cookieStolen) {
    const t = length(a) * 2 / SPEED + 0.6
    shots.push({ id: nextId(), pts: ['sara', 'col'], color: 0xff2d55, delay: t, text: 'اسکریپت تزریق‌شده کوکی سارا را به سرور مهاجم فرستاد' })
  }
  return shots
}

export const csrfShots = (hijacked: boolean, blocked: PatchKey | null): Shot[] => {
  const a = ['sara', 'evil']
  const b = ['sara', 'g:csrfToken', 'srv']
  const t1 = length(a) / SPEED + 0.3
  const shots: Shot[] = [
    { id: nextId(), pts: a, color: 0xffb020, text: 'سارا صفحهٔ سایت مهاجم را باز کرد' },
    blocked
      ? { id: nextId(), pts: ['sara', 'g:csrfToken'], color: 0xff4d6d, die: 'g:csrfToken', delay: t1, text: 'فرم خودکار POST /email مسدود شد' }
      : { id: nextId(), pts: b, color: 0xff2d55, delay: t1, text: hijacked ? 'فرم خودکار با کوکی سارا ایمیل او را عوض کرد' : 'فرم خودکار ارسال شد' }
  ]
  return shots
}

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
