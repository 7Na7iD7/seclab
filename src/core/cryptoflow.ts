import { buf, concat, constantTimeEqual, fromUtf8, randomBytes, utf8 } from './bytes'

export type Enc = 'none' | 'ctr' | 'gcm'
export type Auth = 'none' | 'hash' | 'hmac' | 'sign'
export type Cfg = { enc: Enc; auth: Auth; keyEx: 'preshared' | 'ecdh'; pinned: boolean; seq: boolean }

export type Session = {
  cfg: Cfg
  encKey: Uint8Array
  macKey: Uint8Array
  signPriv: CryptoKey
  signPub: CryptoKey
  pubA?: Uint8Array
  pubB?: Uint8Array
  lastSeq: number
}

export type Packet = { seq: number; iv: Uint8Array; body: Uint8Array; tag: Uint8Array }

export type Opened = { ok: boolean; reason?: string; plain?: Uint8Array }

const S = crypto.subtle

const sha = async (d: Uint8Array) => new Uint8Array(await S.digest('SHA-256', buf(d)))

const seqBytes = (n: number) => new Uint8Array([(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255])

const deriveKeys = async (shared: Uint8Array) => ({ encKey: (await sha(concat(utf8('enc'), shared))).slice(0, 16), macKey: await sha(concat(utf8('mac'), shared)) })

const ecdhPair = () => S.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits'])

const ecdhShared = async (priv: CryptoKey, pub: CryptoKey) => new Uint8Array(await S.deriveBits({ name: 'ECDH', public: pub }, priv, 256))

const rawPub = async (k: CryptoKey) => new Uint8Array(await S.exportKey('raw', k))

export const setup = async (cfg: Cfg): Promise<Session> => {
  const sign = await S.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify'])
  let keys: { encKey: Uint8Array; macKey: Uint8Array }
  let pubA: Uint8Array | undefined
  let pubB: Uint8Array | undefined
  if (cfg.keyEx === 'ecdh') {
    const a = await ecdhPair()
    const b = await ecdhPair()
    pubA = await rawPub(a.publicKey)
    pubB = await rawPub(b.publicKey)
    keys = await deriveKeys(await ecdhShared(a.privateKey, b.publicKey))
  } else keys = await deriveKeys(randomBytes(32))
  return { cfg, ...keys, signPriv: sign.privateKey, signPub: sign.publicKey, pubA, pubB, lastSeq: 0 }
}

const aesKey = (raw: Uint8Array, name: 'AES-CTR' | 'AES-GCM', use: KeyUsage[]) => S.importKey('raw', buf(raw), name, false, use)

const ctr = async (key: Uint8Array, iv: Uint8Array, data: Uint8Array) => new Uint8Array(await S.encrypt({ name: 'AES-CTR', counter: buf(iv), length: 64 }, await aesKey(key, 'AES-CTR', ['encrypt']), buf(data)))

const macInput = (seq: number, iv: Uint8Array, body: Uint8Array) => concat(seqBytes(seq), iv, body)

const hmac = async (key: Uint8Array, data: Uint8Array) => {
  const k = await S.importKey('raw', buf(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  return new Uint8Array(await S.sign('HMAC', k, buf(data)))
}

const authTag = async (s: Session, seq: number, iv: Uint8Array, body: Uint8Array): Promise<Uint8Array> => {
  const input = macInput(seq, iv, body)
  if (s.cfg.auth === 'hash') return sha(input)
  if (s.cfg.auth === 'hmac') return hmac(s.macKey, input)
  if (s.cfg.auth === 'sign') return new Uint8Array(await S.sign({ name: 'ECDSA', hash: 'SHA-256' }, s.signPriv, buf(input)))
  return new Uint8Array(0)
}

export const seal = async (s: Session, plain: Uint8Array, seq: number): Promise<Packet> => {
  const { enc } = s.cfg
  const iv = enc === 'none' ? new Uint8Array(0) : randomBytes(enc === 'gcm' ? 12 : 16)
  let body = plain
  if (enc === 'ctr') body = await ctr(s.encKey, iv, plain)
  if (enc === 'gcm') {
    const k = await aesKey(s.encKey, 'AES-GCM', ['encrypt'])
    const aad = s.cfg.seq ? seqBytes(seq) : new Uint8Array(0)
    body = new Uint8Array(await S.encrypt({ name: 'AES-GCM', iv: buf(iv), additionalData: buf(aad) }, k, buf(plain)))
  }
  return { seq, iv, body, tag: await authTag(s, seq, iv, body) }
}

export const open = async (s: Session, p: Packet, check = true): Promise<Opened> => {
  if (s.cfg.auth !== 'none') {
    const input = macInput(p.seq, p.iv, p.body)
    if (s.cfg.auth === 'sign') {
      const ok = await S.verify({ name: 'ECDSA', hash: 'SHA-256' }, s.signPub, buf(p.tag), buf(input))
      if (!ok) return { ok: false, reason: 'امضای دیجیتال نامعتبر است' }
    } else {
      const want = s.cfg.auth === 'hash' ? await sha(input) : await hmac(s.macKey, input)
      if (!constantTimeEqual(want, p.tag)) return { ok: false, reason: s.cfg.auth === 'hash' ? 'هش نمی‌خواند' : 'HMAC نمی‌خواند' }
    }
  }
  if (check && s.cfg.seq && p.seq <= s.lastSeq) return { ok: false, reason: 'شمارهٔ ترتیب تکراری است (بازپخش)' }
  let plain = p.body
  if (s.cfg.enc === 'ctr') plain = await ctr(s.encKey, p.iv, p.body)
  if (s.cfg.enc === 'gcm') {
    try {
      const k = await aesKey(s.encKey, 'AES-GCM', ['decrypt'])
      const aad = s.cfg.seq ? seqBytes(p.seq) : new Uint8Array(0)
      plain = new Uint8Array(await S.decrypt({ name: 'AES-GCM', iv: buf(p.iv), additionalData: buf(aad) }, k, buf(p.body)))
    } catch {
      return { ok: false, reason: 'برچسب GCM نامعتبر است' }
    }
  }
  if (check && s.cfg.seq) s.lastSeq = p.seq
  return { ok: true, plain }
}

export type AttackId = 'eavesdrop' | 'tamper' | 'replay' | 'mitm'
export type Outcome = { id: AttackId; verdict: 'success' | 'blocked' | 'na'; detail: string; changed?: string }

export const ATTACKS: { id: AttackId; label: string; goal: string }[] = [
  { id: 'eavesdrop', label: 'شنود', goal: 'مهاجم محتوای پیام را بخواند' },
  { id: 'tamper', label: 'دستکاری', goal: 'مهاجم مبلغ را در مسیر عوض کند' },
  { id: 'replay', label: 'بازپخش', goal: 'مهاجم همان بستهٔ معتبر را دوباره بفرستد' },
  { id: 'mitm', label: 'مرد میانی در تبادل کلید', goal: 'مهاجم کلیدها را جایگزین کند' }
]

const targetIndex = (plain: Uint8Array) => {
  const i = plain.findIndex((b) => b >= 0x31 && b <= 0x38)
  return i < 0 ? 0 : i
}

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
