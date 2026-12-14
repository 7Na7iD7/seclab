export type HardId = 'daily' | 'updates' | 'services' | 'perms' | 'nocrack' | 'av'

export const CHECKS: { id: HardId; label: string; hint: string; weight: number }[] = [
  { id: 'daily', label: 'کار روزانه با حساب غیرمدیر', hint: 'دسترسی مدیر فقط هنگام نیاز', weight: 22 },
  { id: 'updates', label: 'سیستم‌عامل و نرم‌افزارها به‌روز هستند', hint: 'وصله‌ها بر اساس ریسک نصب می‌شوند', weight: 22 },
  { id: 'services', label: 'سرویس‌های بلااستفاده غیرفعال شده‌اند', hint: 'سطح حمله کوچک‌تر می‌شود', weight: 16 },
  { id: 'perms', label: 'مجوز فایل‌ها و پوشه‌ها بر اساس نیاز واقعی', hint: 'نه بیشتر از لازم', weight: 16 },
  { id: 'nocrack', label: 'نرم‌افزار ناشناس/کرک‌شده و ماکروی غیرضروری اجرا نمی‌شود', hint: 'این‌ها سطح خطر را بالا می‌برند', weight: 16 },
  { id: 'av', label: 'آنتی‌ویروس/EDR فعال است', hint: 'یک لایهٔ دفاعی، نه جایگزین بقیه', weight: 8 }
]

export const score = (on: Record<HardId, boolean>): number => CHECKS.reduce((a, c) => a + (on[c.id] ? c.weight : 0), 0)

export const verdict = (on: Record<HardId, boolean>): 'avOnly' | 'weak' | 'fair' | 'strong' => {
  const s = score(on)
  const others = s - (on.av ? 8 : 0)
  if (on.av && others < 40) return 'avOnly'
  if (s < 50) return 'weak'
  if (s < 85) return 'fair'
  return 'strong'
}
