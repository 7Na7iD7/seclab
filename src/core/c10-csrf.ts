export type SameSite = 'None' | 'Lax' | 'Strict'

export type CsrfCfg = { token: boolean; sameSite: SameSite; origin: boolean; attack: boolean }

export type Actor = 'victim' | 'evil' | 'bank'

export type Step = { from: Actor; to: Actor; label: string; tone: 'info' | 'ok' | 'bad' | 'warn' }

export type Outcome = { steps: Step[]; accepted: boolean; cookieSent: boolean; reason: string }

export const simulate = (cfg: CsrfCfg): Outcome => {
  const steps: Step[] = [{ from: 'victim', to: 'bank', label: 'ورود به سایت بانک؛ کوکی نشست ذخیره می‌شود', tone: 'ok' }]
  if (!cfg.attack) {
    steps.push({ from: 'victim', to: 'bank', label: 'انتقال وجه از خود صفحهٔ بانک (با کوکی و توکن)', tone: 'info' })
    steps.push({ from: 'bank', to: 'victim', label: 'پذیرفته شد؛ درخواست معتبر و آگاهانه است', tone: 'ok' })
    return { steps, accepted: true, cookieSent: true, reason: 'درخواست مشروع از مبدأ خود سایت است' }
  }
  steps.push({ from: 'victim', to: 'evil', label: 'بازدید از یک صفحهٔ مخرب در تب دیگر', tone: 'warn' })
  steps.push({ from: 'evil', to: 'victim', label: 'فرم انتقال وجه خودکار ارسال می‌شود', tone: 'bad' })
  const cookieSent = cfg.sameSite === 'None'
  steps.push({
    from: 'victim',
    to: 'bank',
    label: cookieSent ? 'مرورگر کوکی نشست را خودکار همراه درخواست می‌فرستد' : 'SameSite مانع ارسال کوکی در درخواست میان‌سایتی می‌شود',
    tone: cookieSent ? 'bad' : 'ok'
  })
  let reason = ''
  if (!cookieSent) reason = 'درخواست بدون کوکی رسید و احراز هویت نشد'
  else if (cfg.origin) reason = 'مبدأ درخواست (evil.example) با سایت بانک یکی نیست'
  else if (cfg.token) reason = 'توکن CSRF همراه درخواست نبود؛ مهاجم آن را نمی‌داند'
  const accepted = reason === ''
  steps.push({
    from: 'bank',
    to: 'victim',
    label: accepted ? 'پذیرفته شد: انتقال وجه بدون اطلاع کاربر انجام شد' : 'رد شد: ' + reason,
    tone: accepted ? 'bad' : 'ok'
  })
  return { steps, accepted, cookieSent, reason: accepted ? 'کوکی معتبر بود و هیچ بررسی مبدأ/توکنی وجود نداشت' : reason }
}
