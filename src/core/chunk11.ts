export const attack = async (cfg: Cfg, message: string, id: AttackId): Promise<Outcome> => {
  const plain = utf8(message)
  const s = await setup(cfg)
  const pkt = await seal(s, plain, 1)
  if (id === 'eavesdrop') {
    if (cfg.enc === 'none') return { id, verdict: 'success', detail: 'پیام بدون رمز روی سیم است و مهاجم آن را کامل می‌خواند', changed: message }
    return { id, verdict: 'blocked', detail: 'مهاجم فقط بایت‌های تصادفی‌نما می‌بیند و بدون کلید نمی‌تواند چیزی بخواند' }
  }
  if (id === 'tamper') {
    const i = cfg.enc === 'none' ? targetIndex(plain) : targetIndex(plain)
    const body = pkt.body.slice()
    body[i] ^= plain[i] ^ (plain[i] + 1 > 0x39 ? 0x31 : plain[i] + 1)
    let forged: Packet = { ...pkt, body }
    if (cfg.auth === 'hash') forged = { ...forged, tag: await authTag(s, pkt.seq, pkt.iv, body) }
    const r = await open(s, forged)
    if (!r.ok) return { id, verdict: 'blocked', detail: r.reason ?? 'رد شد' }
    const got = fromUtf8(r.plain!)
    if (got === message) return { id, verdict: 'blocked', detail: 'دستکاری اثری نداشت' }
    return {
      id,
      verdict: 'success',
      detail: cfg.auth === 'hash' ? 'هش بدون کلید است؛ مهاجم هش را هم دوباره حساب کرد و گیرنده پذیرفت' : cfg.enc === 'ctr' ? 'رمز جریانی بدون احراز اصالت چکش‌پذیر است؛ تغییر یک بیت دقیقاً همان بیت متن را عوض می‌کند' : 'هیچ مکانیزم یکپارچگی نیست و گیرنده پیام تغییریافته را پذیرفت',
      changed: got
    }
  }
  if (id === 'replay') {
    const first = await open(s, pkt)
    const second = await open(s, pkt)
    if (!first.ok) return { id, verdict: 'blocked', detail: 'بستهٔ نخست رد شد' }
    if (second.ok) return { id, verdict: 'success', detail: 'بستهٔ کهنه دوباره پذیرفته شد؛ رمز و MAC تازگی را تضمین نمی‌کنند', changed: message }
    return { id, verdict: 'blocked', detail: second.reason ?? 'رد شد' }
  }
  if (cfg.keyEx !== 'ecdh') return { id, verdict: 'na', detail: 'کلید از پیش مشترک است و تبادل کلیدی برای حمله وجود ندارد' }
  if (cfg.pinned) return { id, verdict: 'blocked', detail: 'کلید عمومی طرف مقابل با امضا یا گواهی احراز می‌شود و جایگزینی تشخیص داده می‌شود' }
  const mal = await ecdhPair()
  const a = await ecdhPair()
  const toAlice = await deriveKeys(await ecdhShared(mal.privateKey, a.publicKey))
  const viaMal = await seal({ ...s, ...toAlice }, plain, 1)
  const read = await open({ ...s, ...toAlice, lastSeq: 0 }, viaMal)
  if (read.ok && fromUtf8(read.plain!) === message) return { id, verdict: 'success', detail: 'تبادل کلید بدون احراز هویت بود؛ مهاجم با هر دو طرف کلید جدا ساخت و همهٔ پیام‌ها را می‌خواند و می‌تواند عوض کند', changed: message }
  return { id, verdict: 'blocked', detail: 'حمله ناموفق بود' }
}

export const attackAll = async (cfg: Cfg, message: string) => Promise.all(ATTACKS.map((a) => attack(cfg, message, a.id)))

export const PRESETS: { id: string; label: string; cfg: Cfg }[] = [
  { id: 'plain', label: 'متن ساده', cfg: { enc: 'none', auth: 'none', keyEx: 'preshared', pinned: false, seq: false } },
  { id: 'ctr', label: 'فقط رمز (CTR)', cfg: { enc: 'ctr', auth: 'none', keyEx: 'preshared', pinned: false, seq: false } },
  { id: 'ctrhash', label: 'رمز + هش', cfg: { enc: 'ctr', auth: 'hash', keyEx: 'preshared', pinned: false, seq: false } },
  { id: 'ctrhmac', label: 'رمز + HMAC', cfg: { enc: 'ctr', auth: 'hmac', keyEx: 'preshared', pinned: false, seq: false } },
  { id: 'gcm', label: 'AES-GCM', cfg: { enc: 'gcm', auth: 'none', keyEx: 'preshared', pinned: false, seq: false } },
  { id: 'dh', label: 'GCM + ECDH', cfg: { enc: 'gcm', auth: 'none', keyEx: 'ecdh', pinned: false, seq: true } },
  { id: 'full', label: 'GCM + ECDH + امضا', cfg: { enc: 'gcm', auth: 'sign', keyEx: 'ecdh', pinned: true, seq: true } }
]

import { buf, concat, utf8 } from './bytes'

const subtle = () => globalThis.crypto.subtle

type Data = Uint8Array | string

const bytes = (d: Data): Uint8Array => (typeof d === 'string' ? utf8(d) : d)

export const sha = async (algo: 'SHA-1' | 'SHA-256' | 'SHA-384' | 'SHA-512', data: Data): Promise<Uint8Array> =>
  new Uint8Array(await subtle().digest(algo, buf(bytes(data))))

export const sha256 = (data: Data): Promise<Uint8Array> => sha('SHA-256', data)

export const hmac = async (
  key: Data,
  data: Data,
  hash: 'SHA-1' | 'SHA-256' | 'SHA-512' = 'SHA-256'
): Promise<Uint8Array> => {
  const k = await subtle().importKey('raw', buf(bytes(key)), { name: 'HMAC', hash }, false, ['sign'])
  return new Uint8Array(await subtle().sign('HMAC', k, buf(bytes(data))))
}

export const pbkdf2 = async (
  password: Data,
  salt: Data,
  iterations: number,
  bits = 256,
  hash: 'SHA-256' | 'SHA-512' = 'SHA-256'
): Promise<Uint8Array> => {
  const k = await subtle().importKey('raw', buf(bytes(password)), 'PBKDF2', false, ['deriveBits'])
  return new Uint8Array(
    await subtle().deriveBits({ name: 'PBKDF2', hash, salt: buf(bytes(salt)), iterations }, k, bits)
  )
}

const CRC_TABLE = (() => {
  const t = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    t[n] = c >>> 0
  }
  return t
})()

export const crc32 = (data: Data): number => {
  const b = bytes(data)
  let c = 0xffffffff
  for (let i = 0; i < b.length; i++) c = CRC_TABLE[(c ^ b[i]) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

export const simpleChecksum = (data: Data): number => {
  const b = bytes(data)
  let s = 0
  for (const x of b) s = (s + x) & 0xffff
  return s
}

export const concatBytes = concat

export type EvKind = 'login_ok' | 'login_fail' | 'page' | 'export' | 'user_create' | 'log_clear' | 'priv_use'

export type LogEv = { t: number; kind: EvKind; user: string; ip: string; mb?: number; evil: boolean; note: string }

export type RuleId = 'brute' | 'offhours' | 'newadmin' | 'bulk' | 'logtamper'

export const RULES: { id: RuleId; label: string; hint: string }[] = [
  { id: 'brute', label: 'ورود ناموفق مکرر', hint: 'ده شکست از یک نشانی در پنج دقیقه' },
  { id: 'offhours', label: 'ورود مدیر خارج از ساعت کاری', hint: 'ورود موفق حساب admin بین ۰۰:۰۰ و ۰۶:۰۰' },
  { id: 'newadmin', label: 'ساخت حساب مدیر جدید', hint: 'ایجاد کاربر پرمجوز خارج از پنجرهٔ تغییر' },
  { id: 'bulk', label: 'خروج انبوه داده', hint: 'صدور خروجی بیش از ۱۰۰ مگابایت' },
  { id: 'logtamper', label: 'پاک‌شدن گزارش‌ها', hint: 'حذف یا بازنویسی لاگ' }
]

export type Containment = 'none' | 'manual' | 'auto'

export type Plan = { rules: RuleId[]; containment: Containment; analystDelay: number; logsRemote: boolean }

export const DEFAULT_PLAN: Plan = { rules: [], containment: 'none', analystDelay: 45, logsRemote: false }

const mulberry = (a: number) => () => {
  a |= 0
  a = (a + 0x6d2b79f5) | 0
  let t = Math.imul(a ^ (a >>> 15), 1 | a)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

const ATTACKER = '185.220.101.7'

export const makeLog = (seed = 7): LogEv[] => {
  const r = mulberry(seed)
  const out: LogEv[] = []
  const users = ['sara', 'reza', 'karimi', 'ahmadi', 'nasim', 'mina']
  for (let i = 0; i < 420; i++) {
    const t = Math.floor(r() * 1440)
    const wake = t > 330 && t < 1380
    if (!wake && r() < 0.8) continue
    const u = users[Math.floor(r() * users.length)]
    const ip = `10.0.${Math.floor(r() * 4)}.${10 + Math.floor(r() * 80)}`
    const k = r()
    if (k < 0.07) out.push({ t, kind: 'login_fail', user: u, ip, evil: false, note: 'رمز اشتباه' })
    else if (k < 0.3) out.push({ t, kind: 'login_ok', user: u, ip, evil: false, note: 'ورود موفق' })
    else if (k < 0.97) out.push({ t, kind: 'page', user: u, ip, evil: false, note: 'مشاهدهٔ صفحه' })
    else out.push({ t, kind: 'export', user: u, ip, mb: 2 + Math.floor(r() * 8), evil: false, note: 'خروجی گزارش' })
  }
  for (let i = 0; i < 48; i++) out.push({ t: 130 + Math.floor(i / 12) + (i % 12) * 0.08, kind: 'login_fail', user: 'admin', ip: ATTACKER, evil: true, note: 'حدس رمز admin' })
  out.push({ t: 135, kind: 'login_ok', user: 'admin', ip: ATTACKER, evil: true, note: 'ورود موفق با رمز حدس‌زده' })
  out.push({ t: 140, kind: 'user_create', user: 'admin', ip: ATTACKER, evil: true, note: 'ساخت حساب مدیر پنهان «svc-backup2»' })
  out.push({ t: 151, kind: 'export', user: 'admin', ip: ATTACKER, mb: 520, evil: true, note: 'خروجی کامل پایگاه دانشجویان' })
  out.push({ t: 160, kind: 'log_clear', user: 'admin', ip: ATTACKER, evil: true, note: 'پاک‌کردن گزارش‌ها' })
  return out.sort((a, b) => a.t - b.t)
}

export type Alert = { rule: RuleId; t: number; ev: LogEv }

export const detect = (log: LogEv[], rules: RuleId[]): Alert[] => {
  const out: Alert[] = []
  const on = new Set(rules)
  if (on.has('brute')) {
    const by = new Map<string, number[]>()
    let fired = new Set<string>()
    for (const e of log) {
      if (e.kind !== 'login_fail') continue
      const a = (by.get(e.ip) ?? []).filter((x) => e.t - x <= 5)
      a.push(e.t)
      by.set(e.ip, a)
      if (a.length >= 10 && !fired.has(e.ip)) {
        fired.add(e.ip)
        out.push({ rule: 'brute', t: e.t, ev: e })
      }
    }
    fired = new Set()
  }
  for (const e of log) {
    if (on.has('offhours') && e.kind === 'login_ok' && e.user === 'admin' && e.t < 360) out.push({ rule: 'offhours', t: e.t, ev: e })
    if (on.has('newadmin') && e.kind === 'user_create') out.push({ rule: 'newadmin', t: e.t, ev: e })
    if (on.has('bulk') && e.kind === 'export' && (e.mb ?? 0) > 100) out.push({ rule: 'bulk', t: e.t, ev: e })
    if (on.has('logtamper') && e.kind === 'log_clear') out.push({ rule: 'logtamper', t: e.t, ev: e })
  }
  return out.sort((a, b) => a.t - b.t)
}

