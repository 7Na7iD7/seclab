const FA = '۰۱۲۳۴۵۶۷۸۹'

export const fa = (v: number | string): string => String(v).replace(/\d/g, (d) => FA[+d])

export const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v))

export const pct = (v: number, digits = 0): string => fa((v * 100).toFixed(digits)) + '٪'

export const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms))

export const humanTime = (seconds: number): string => {
  if (!isFinite(seconds)) return 'بی‌نهایت'
  if (seconds < 1) return 'کمتر از یک ثانیه'
  const units: [number, string][] = [
    [31557600 * 1e9, 'میلیارد سال'],
    [31557600 * 1e6, 'میلیون سال'],
    [31557600 * 1e3, 'هزار سال'],
    [31557600, 'سال'],
    [2629800, 'ماه'],
    [86400, 'روز'],
    [3600, 'ساعت'],
    [60, 'دقیقه'],
    [1, 'ثانیه']
  ]
  for (const [s, name] of units) if (seconds >= s) return fa(Math.floor(seconds / s)) + ' ' + name
  return fa(Math.round(seconds)) + ' ثانیه'
}

export const rnd = (seed: number) => {
  let s = seed >>> 0 || 1
  return () => {
    s ^= s << 13
    s >>>= 0
    s ^= s >>> 17
    s ^= s << 5
    s >>>= 0
    return s / 4294967296
  }
}

export const norm = (s: string): string =>
  s
    .toLowerCase()
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[ً-ٟ‌]/g, '')
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
