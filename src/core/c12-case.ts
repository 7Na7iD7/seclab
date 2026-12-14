export type LayerId = 'tls' | 'kdf' | 'mfa' | 'rbac' | 'safecode' | 'segment' | 'logging' | 'backup'
export type Effect = 'block' | 'detect'

export const LAYERS: { id: LayerId; label: string; hint: string }[] = [
  { id: 'tls', label: 'HTTPS/TLS', hint: 'محافظت از ارتباط وب' },
  { id: 'kdf', label: 'ذخیرهٔ گذرواژه با KDF و Salt', hint: 'verifier به‌جای رمز' },
  { id: 'mfa', label: 'MFA برای حساب‌های حساس', hint: 'عامل دوم' },
  { id: 'rbac', label: 'RBAC و مجوزدهی سمت سرور', hint: 'هر درخواست بررسی شود' },
  { id: 'safecode', label: 'پرس‌وجوی پارامتری و کدگذاری خروجی', hint: 'دفاع در برابر تزریق' },
  { id: 'segment', label: 'بخش‌بندی شبکه و محدودیت مدیریت', hint: 'جلوگیری از حرکت جانبی' },
  { id: 'logging', label: 'ثبت رخداد و پایش', hint: 'کشف و هشدار' },
  { id: 'backup', label: 'پشتیبان جدا و آزموده', hint: 'بازیابی' }
]

export type Attack = { id: string; label: string; note: string; by: Partial<Record<LayerId, Effect>> }

export const ATTACKS: Attack[] = [
  { id: 'sniff', label: 'شنود رمز و نشست روی شبکهٔ عمومی', note: 'مهاجم روی مسیر وب', by: { tls: 'block' } },
  { id: 'dbleak', label: 'افشای پایگاه داده و شکستن گذرواژه‌ها', note: 'هش ضعیف یا بدون نمک', by: { kdf: 'block', logging: 'detect' } },
  { id: 'stuffing', label: 'ورود با رمز لو رفتهٔ کاربر از سایت دیگر', note: 'استفادهٔ مجدد از رمز', by: { mfa: 'block', logging: 'detect' } },
  { id: 'idor', label: 'دانشجو با تغییر شناسه نمرهٔ دیگران را می‌بیند', note: 'Broken Access Control', by: { rbac: 'block', logging: 'detect' } },
  { id: 'sqli', label: 'تزریق SQL در فیلد جست‌وجو', note: 'ورودی به ساختار دستور راه می‌یابد', by: { safecode: 'block', logging: 'detect' } },
  { id: 'xss', label: 'XSS ذخیره‌شده در بخش نظرات', note: 'کد در مرورگر قربانی', by: { safecode: 'block', logging: 'detect' } },
  { id: 'lateral', label: 'حرکت جانبی از سرور وب به پایگاه داده', note: 'شبکه تخت', by: { segment: 'block', logging: 'detect' } },
  { id: 'insider', label: 'تغییر بی‌ردپای نمره توسط حساب دارای اختیار زیاد', note: 'سوءاستفاده از مجوز', by: { rbac: 'block', logging: 'detect' } },
  { id: 'ransom', label: 'باج‌افزار روی سرورها', note: 'دسترس‌پذیری داده', by: { backup: 'block', segment: 'detect', logging: 'detect' } },
  { id: 'adminpub', label: 'ورود مدیر از شبکهٔ عمومی', note: 'حساب پرقدرت', by: { mfa: 'block', segment: 'block', logging: 'detect' } }
]

export const verdictFor = (a: Attack, on: Set<LayerId>): { r: 'block' | 'detect' | 'fail'; by: LayerId[] } => {
  const hit = (Object.keys(a.by) as LayerId[]).filter((k) => on.has(k))
  const blockers = hit.filter((k) => a.by[k] === 'block')
  if (blockers.length) return { r: 'block', by: blockers }
  if (hit.length) return { r: 'detect', by: hit }
  return { r: 'fail', by: [] }
}

export const layerLabel = (id: LayerId): string => LAYERS.find((l) => l.id === id)?.label ?? id

export const coverageOf = (on: Set<LayerId>): number => ATTACKS.reduce((a, x) => a + (verdictFor(x, on).r === 'block' ? 1 : verdictFor(x, on).r === 'detect' ? 0.6 : 0), 0) / ATTACKS.length

export const attacksCoveredBy = (id: LayerId): { attack: Attack; effect: Effect }[] =>
  ATTACKS.filter((a) => a.by[id]).map((a) => ({ attack: a, effect: a.by[id] as Effect }))
