export type Prop = 'c' | 'i' | 'a'
export type Hit = Record<Prop, number>

export const PROPS: { id: Prop; label: string; en: string; hint: string }[] = [
  { id: 'c', label: 'محرمانگی', en: 'Confidentiality', hint: 'فقط افراد مجاز اطلاعات را ببینند' },
  { id: 'i', label: 'یکپارچگی', en: 'Integrity', hint: 'اطلاعات بدون اجازه تغییر نکند' },
  { id: 'a', label: 'دسترس‌پذیری', en: 'Availability', hint: 'سرویس و داده در زمان نیاز در دسترس باشد' }
]

export type Asset = { id: string; label: string; blurb: string; weight: Hit }

export const ASSETS: Asset[] = [
  { id: 'records', label: 'سوابق پزشکی بیماران', blurb: 'نشت آن آبروی افراد را می‌برد و تغییرش جان را به خطر می‌اندازد.', weight: { c: 5, i: 4, a: 3 } },
  { id: 'payment', label: 'درگاه پرداخت', blurb: 'هر تغییر یا توقف آن مستقیم پول و اعتماد را از بین می‌برد.', weight: { c: 4, i: 5, a: 5 } },
  { id: 'news', label: 'سایت خبری', blurb: 'محتوای عمومی است ولی باید درست و همیشه باز باشد.', weight: { c: 1, i: 4, a: 4 } },
  { id: 'lab', label: 'داده‌های پژوهشی آزمایشگاه', blurb: 'سال‌ها کار؛ دست‌کاری آن نتیجه‌ها را بی‌اعتبار می‌کند.', weight: { c: 4, i: 5, a: 2 } }
]

export type Incident = { id: string; label: string; story: string; hit: Hit }

export const INCIDENTS: Incident[] = [
  { id: 'eavesdrop', label: 'شنود ترافیک وای‌فای', story: 'مهاجم در کافه ترافیک رمزنشده را می‌خواند.', hit: { c: 0.9, i: 0, a: 0 } },
  { id: 'leak', label: 'افشای پایگاه داده', story: 'نسخهٔ کامل پایگاه داده در یک سایت عمومی منتشر می‌شود.', hit: { c: 1, i: 0, a: 0 } },
  { id: 'insider', label: 'کپی‌برداری کارمند ناراضی', story: 'کارمندی با دسترسی بیش از نیاز فایل‌ها را روی فلش می‌برد.', hit: { c: 0.8, i: 0.1, a: 0 } },
  { id: 'tamper', label: 'تغییر مبلغ در مسیر', story: 'عددی در درخواست پرداخت در راه عوض می‌شود.', hit: { c: 0, i: 0.9, a: 0 } },
  { id: 'sqli', label: 'تزریق SQL', story: 'ورودی فرم به پرس‌وجو چسبانده می‌شود و داده خوانده و عوض می‌شود.', hit: { c: 0.7, i: 0.7, a: 0.1 } },
  { id: 'ransom', label: 'باج‌افزار', story: 'فایل‌ها رمز می‌شوند و دسترسی قطع می‌شود.', hit: { c: 0.3, i: 0.2, a: 1 } },
  { id: 'ddos', label: 'DDoS', story: 'سیل درخواست جعلی سرور را از کار می‌اندازد.', hit: { c: 0, i: 0, a: 0.9 } },
  { id: 'power', label: 'قطع برق دیتاسنتر', story: 'برق قطع می‌شود و پشتیبان وجود ندارد.', hit: { c: 0, i: 0.1, a: 0.8 } },
  { id: 'phish', label: 'فیشینگ مدیر', story: 'مدیر گذرواژه را در صفحهٔ جعلی وارد می‌کند.', hit: { c: 0.6, i: 0.5, a: 0.1 } },
  { id: 'deface', label: 'تغییر چهرهٔ سایت', story: 'صفحهٔ اول با پیام مهاجم جایگزین می‌شود.', hit: { c: 0, i: 0.9, a: 0.2 } }
]

export type Control = { id: string; label: string; principle: string; covers: string[]; eff: Hit; cost: number }

export const CONTROLS: Control[] = [
  { id: 'enc', label: 'رمزنگاری ارتباط و دیسک', principle: 'محافظت از داده', covers: ['eavesdrop', 'leak', 'insider'], eff: { c: 0.8, i: 0, a: 0 }, cost: 20 },
  { id: 'acl', label: 'کنترل دسترسی و حداقل اختیار', principle: 'حداقل اختیار', covers: ['insider', 'sqli', 'leak', 'phish', 'deface'], eff: { c: 0.5, i: 0.5, a: 0 }, cost: 25 },
  { id: 'hash', label: 'هش، MAC و امضای دیجیتال', principle: 'تشخیص تغییر', covers: ['tamper', 'sqli', 'deface'], eff: { c: 0, i: 0.8, a: 0 }, cost: 20 },
  { id: 'backup', label: 'پشتیبان‌گیری جدا', principle: 'بازیابی', covers: ['ransom', 'power', 'deface'], eff: { c: 0, i: 0.3, a: 0.7 }, cost: 25 },
  { id: 'redund', label: 'افزونگی و برق پشتیبان', principle: 'افزونگی', covers: ['power', 'ddos', 'ransom'], eff: { c: 0, i: 0, a: 0.7 }, cost: 40 },
  { id: 'rate', label: 'CDN و محدودکنندهٔ نرخ', principle: 'دفاع در عمق', covers: ['ddos'], eff: { c: 0, i: 0, a: 0.85 }, cost: 30 },
  { id: 'mfa', label: 'احراز هویت چندعاملی', principle: 'دفاع در عمق', covers: ['phish', 'leak'], eff: { c: 0.7, i: 0.5, a: 0 }, cost: 15 },
  { id: 'audit', label: 'ثبت رخداد و حسابرسی', principle: 'پاسخ‌گویی', covers: ['insider', 'tamper', 'sqli'], eff: { c: 0.15, i: 0.3, a: 0 }, cost: 20 },
  { id: 'valid', label: 'اعتبارسنجی ورودی و WAF', principle: 'طراحی امن', covers: ['sqli', 'deface'], eff: { c: 0.7, i: 0.7, a: 0 }, cost: 25 },
  { id: 'sod', label: 'تفکیک وظایف', principle: 'تفکیک وظایف', covers: ['insider', 'tamper'], eff: { c: 0.4, i: 0.5, a: 0 }, cost: 15 }
]

export const residualHit = (inc: Incident, chosen: Control[]): Hit => {
  const out: Hit = { ...inc.hit }
  for (const c of chosen) {
    if (!c.covers.includes(inc.id)) continue
    out.c *= 1 - c.eff.c
    out.i *= 1 - c.eff.i
    out.a *= 1 - c.eff.a
  }
  return out
}

export type Protection = { prot: Hit; overall: number; weakest: Prop }

export const protection = (asset: Asset, incidentIds: string[], controlIds: string[]): Protection => {
  const chosen = CONTROLS.filter((c) => controlIds.includes(c.id))
  const hits = INCIDENTS.filter((x) => incidentIds.includes(x.id)).map((x) => residualHit(x, chosen))
  const prot: Hit = { c: 100, i: 100, a: 100 }
  for (const p of ['c', 'i', 'a'] as Prop[]) prot[p] = Math.round(100 * hits.reduce((acc, h) => acc * (1 - h[p]), 1))
  const w = asset.weight
  const overall = Math.round((prot.c * w.c + prot.i * w.i + prot.a * w.a) / (w.c + w.i + w.a))
  const weakest = (['c', 'i', 'a'] as Prop[]).reduce((a, b) => (prot[b] < prot[a] ? b : a))
  return { prot, overall, weakest }
}

export const violated = (inc: Incident, threshold = 0.3): Prop[] => (['c', 'i', 'a'] as Prop[]).filter((p) => inc.hit[p] >= threshold)

export const grade = (overall: number): 'weak' | 'fair' | 'good' => (overall < 50 ? 'weak' : overall < 80 ? 'fair' : 'good')
