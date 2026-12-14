export type Posture = 'healthy' | 'outdated' | 'unmanaged'
export type Privilege = 'user' | 'admin'
export type Sensitivity = 'low' | 'mid' | 'high'
export type Network = 'office' | 'home' | 'public'
export type ZtInput = { mfa: boolean; posture: Posture; privilege: Privilege; sensitivity: Sensitivity; network: Network }
export type Decision = 'allow' | 'stepup' | 'deny'
export type ZtResult = { decision: Decision; deny: string[]; step: string[]; ok: string[] }

export function decide(i: ZtInput): ZtResult {
  const deny: string[] = []
  const step: string[] = []
  const ok: string[] = []
  if (i.posture === 'unmanaged' && i.sensitivity !== 'low') deny.push('دستگاه مدیریت‌نشده به منبع غیرعمومی دسترسی ندارد')
  if (i.posture === 'unmanaged' && i.privilege === 'admin') deny.push('دسترسی مدیریتی از دستگاه مدیریت‌نشده ممنوع است')
  if (i.network === 'public' && i.privilege === 'admin') deny.push('دسترسی مدیریتی از شبکهٔ عمومی ممنوع است')
  if (!i.mfa && i.sensitivity === 'high') step.push('منبع حساس است؛ تأیید هویت چندعاملی لازم است')
  if (!i.mfa && i.privilege === 'admin') step.push('دسترسی مدیریتی بدون چندعاملی پذیرفته نمی‌شود')
  if (!i.mfa && i.network === 'public' && i.sensitivity !== 'low') step.push('شبکهٔ عمومی؛ هویت باید دوباره تأیید شود')
  if (i.posture === 'outdated' && i.sensitivity === 'high') step.push('وضعیت دستگاه قدیمی است؛ پس از به‌روزرسانی دوباره بررسی شود')
  if (i.mfa) ok.push('چندعاملی انجام شده است')
  if (i.posture === 'healthy') ok.push('وضعیت دستگاه سالم است')
  if (i.sensitivity === 'low') ok.push('منبع کم‌حساسیت است')
  if (i.network === 'office') ok.push('محل شبکه فقط یکی از نشانه‌هاست، نه دلیل اعتماد')
  const decision: Decision = deny.length ? 'deny' : step.length ? 'stepup' : 'allow'
  return { decision, deny, step, ok }
}

export function perimeter(i: ZtInput, vpn: boolean): Decision {
  return i.network === 'office' || vpn ? 'allow' : 'deny'
}
