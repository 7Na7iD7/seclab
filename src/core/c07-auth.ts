import { hmac } from './hash'

export const hotp = async (secret: Uint8Array, counter: number, digits = 6): Promise<string> => {
  const msg = new Uint8Array(8)
  let c = counter
  for (let i = 7; i >= 0; i--) {
    msg[i] = c & 0xff
    c = Math.floor(c / 256)
  }
  const h = await hmac(secret, msg, 'SHA-1')
  const o = h[h.length - 1] & 0x0f
  const bin = ((h[o] & 0x7f) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3]
  return String(bin % 10 ** digits).padStart(digits, '0')
}

export const totp = (secret: Uint8Array, seconds: number, digits = 6, step = 30): Promise<string> =>
  hotp(secret, Math.floor(seconds / step), digits)

export const COMMON = ['password', '123456', '12345678', 'qwerty', 'abc123', 'letmein', 'admin', 'iloveyou', 'welcome', 'password1', '111111', '123456789', 'qwerty123', 'passw0rd']

export type PolicyCheck = { id: string; label: string; ok: boolean; note: string }

export const policyChecks = (pw: string, user: string): PolicyCheck[] => {
  const low = pw.toLowerCase()
  const u = user.trim().toLowerCase()
  return [
    { id: 'min', label: 'حداقل ۸ نویسه', ok: pw.length >= 8, note: 'کف الزامی' },
    { id: 'long', label: 'طول ۱۵ نویسه یا بیشتر', ok: pw.length >= 15, note: 'برای رمز تنها عامل توصیه می‌شود' },
    { id: 'max', label: 'تا ۶۴ نویسه مجاز است', ok: pw.length <= 64, note: 'سقف کوتاه، عبارت‌های رمز را ناممکن می‌کند' },
    { id: 'common', label: 'در فهرست رمزهای رایج نیست', ok: !COMMON.includes(low), note: 'مقایسه با فهرست رمزهای لو رفته' },
    { id: 'ctx', label: 'شامل نام کاربری نیست', ok: u.length < 3 || !low.includes(u), note: 'رمزهای وابسته به زمینه حدس‌پذیرند' },
    { id: 'rep', label: 'تکرار یا توالی ساده نیست', ok: !/^(.)\1+$/.test(pw) && !/(0123|1234|2345|abcd|qwer)/i.test(pw), note: 'الگوهای ساده' }
  ]
}

export const poolSize = (pw: string): number => {
  let n = 0
  if (/[a-z]/.test(pw)) n += 26
  if (/[A-Z]/.test(pw)) n += 26
  if (/[0-9]/.test(pw)) n += 10
  if (/[^a-zA-Z0-9]/.test(pw)) n += 33
  return n
}

export const entropyBits = (pw: string): number => (pw.length === 0 ? 0 : Math.log2(poolSize(pw) || 1) * pw.length)
