export type MisId = 'creds' | 'debug' | 'errors' | 'admin' | 'testpages' | 'secrets'

export const ITEMS: { id: MisId; label: string; weight: number; fix: string }[] = [
  { id: 'creds', label: 'حساب‌های پیش‌فرض با گذرواژهٔ پیش‌فرض', weight: 22, fix: 'تغییر یا حذف حساب‌های پیش‌فرض' },
  { id: 'debug', label: 'صفحهٔ اشکال‌زدایی (debug) در محیط واقعی', weight: 18, fix: 'خاموش‌کردن debug در محیط تولید' },
  { id: 'errors', label: 'پیام خطای مفصل برای کاربر', weight: 12, fix: 'پیام عمومی برای کاربر و جزئیات فقط در لاگ' },
  { id: 'admin', label: 'درگاه مدیریتی باز به اینترنت', weight: 18, fix: 'محدودکردن دسترسی مدیریتی' },
  { id: 'testpages', label: 'صفحه/حساب آزمایشی باقی‌مانده', weight: 10, fix: 'حذف حساب و صفحهٔ آزمایشی' },
  { id: 'secrets', label: 'اسرار نرم‌افزاری (secret) داخل کد یا مخزن', weight: 12, fix: 'مدیریت صحیح اسرار' }
]

export const AUTHZ_WEIGHT = 30

export type OwaspState = { on: Record<MisId, boolean>; serverAuthz: boolean }

export const exposure = (s: OwaspState): number => {
  let sum = ITEMS.reduce((a, it) => a + (s.on[it.id] ? it.weight : 0), 0)
  if (!s.serverAuthz) sum += AUTHZ_WEIGHT
  return Math.min(100, sum)
}

export const levelOf = (score: number): 'low' | 'mid' | 'high' => (score < 25 ? 'low' : score < 60 ? 'mid' : 'high')

export const fixes = (s: OwaspState): string[] => {
  const out = ITEMS.filter((it) => s.on[it.id]).map((it) => it.fix)
  if (!s.serverAuthz) out.push('اعمال مجوزدهی در سمت سرور برای هر درخواست')
  return out
}
