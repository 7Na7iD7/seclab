export type WifiKind = 'open' | 'wep' | 'wpa2' | 'wpa3'

export const WIFI: Record<WifiKind, { label: string; base: number; note: string }> = {
  open: { label: 'باز (بدون رمز)', base: 90, note: 'ترافیک بدون رمزنگاری در هوا قابل شنود است.' },
  wep: { label: 'WEP', base: 85, note: 'منسوخ و در چند دقیقه قابل شکستن است.' },
  wpa2: { label: 'WPA2', base: 35, note: 'با رمز قوی مناسب است؛ رمز ضعیف قابل حدس‌زدن آفلاین است.' },
  wpa3: { label: 'WPA3', base: 15, note: 'احراز هویت مقاوم‌تر در برابر حدس رمز آفلاین.' }
}

export function wifiRisk(kind: WifiKind, strongPass: boolean, guestSeparated: boolean): number {
  let r = WIFI[kind].base
  if (kind === 'wpa2' || kind === 'wpa3') r += strongPass ? 0 : 25
  if (!guestSeparated) r += 15
  return Math.max(0, Math.min(100, r))
}

export const wifiTone = (r: number): 'ok' | 'warn' | 'bad' => (r < 35 ? 'ok' : r < 65 ? 'warn' : 'bad')

export type Prop = { label: string; vpn: boolean; tls: boolean }

export const PROPS: Prop[] = [
  { label: 'رمزنگاری مسیر بین دو نقطه', vpn: true, tls: true },
  { label: 'محافظت همهٔ برنامه‌های دستگاه', vpn: true, tls: false },
  { label: 'احراز هویت سرور مقصد (گواهی)', vpn: false, tls: true },
  { label: 'سالم‌بودن دستگاه کاربر', vpn: false, tls: false },
  { label: 'امن‌بودن خود سایت یا برنامه', vpn: false, tls: false },
  { label: 'پنهان‌کردن مقصد از شبکهٔ محلی', vpn: true, tls: false }
]
