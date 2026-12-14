        }
      } else if (flow.kind === 'brute') {
        bruteHits[dst.id] = (bruteHits[dst.id] ?? 0) + 1
        if (bruteHits[dst.id] >= BRUTE_THRESHOLD && compromisedAt[dst.id] === undefined) {
          compromisedAt[dst.id] = tick
          mark(tick, `${dst.name} با حدس رمز SSH نفوذ شد`, 'bad', dst.id)
        }
      } else if (flow.kind === 'exploit') {
        if (dst.vulnerable && compromisedAt[dst.id] === undefined) {
          compromisedAt[dst.id] = tick
          mark(tick, `${dst.name} با سوءاستفاده از آسیب‌پذیری نفوذ شد`, 'bad', dst.id)
        }
      } else if (flow.kind === 'lateral') {
        if (compromisedAt[dst.id] === undefined) {
          compromisedAt[dst.id] = tick
          mark(tick, `${dst.name} از طریق حرکت جانبی نفوذ شد`, 'bad', dst.id)
        }
      } else if (flow.kind === 'exfil') {
        leakedPackets++
        if (leakedPackets === 1) mark(tick, 'داده از شبکه خارج شد', 'bad', flow.src)
      }
    }

    let load = 0
    for (const v of hostLoad.values()) load = Math.max(load, v)
    series.push({ t: tick, legitSent, legitOk, load })
  }

  const legitFlows = active.filter((f) => f.kind === 'legit')
  const sent = legitFlows.reduce((a, f) => a + perFlow[f.id].sent, 0)
  const ok = legitFlows.reduce((a, f) => a + perFlow[f.id].delivered, 0)
  if (!Object.keys(compromisedAt).length && !leakedPackets) mark(TICKS - 1, 'هیچ نفوذی رخ نداد', 'ok')

  return {
    ticks: TICKS,
    events,
    alerts,
    milestones: milestones.sort((a, b) => a.t - b.t),
    compromisedAt,
    leaked: leakedPackets > 0,
    leakedPackets,
    perFlow,
    series,
    availability: sent === 0 ? 1 : ok / sent,
    discovered: [...discovered]
  }
}

export type Objective = { id: string; text: string; ok: boolean; detail: string }

export const objectives = (t: Topology, r: Result): Objective[] => {
  const db = byKind(t, 'db')
  const web = byKind(t, 'web')
  const exposedDb = !!db && r.discovered.some((d) => d.startsWith(db.id + ':'))
  return [
    { id: 'avail', text: 'دسترس‌پذیری ترافیک مجاز دست‌کم ۹۰٪ بماند', ok: r.availability >= 0.9, detail: `${Math.round(r.availability * 100)}٪` },
    { id: 'dbhide', text: 'پایگاه داده از پویش اینترنت پنهان باشد', ok: !!db && !exposedDb, detail: exposedDb ? 'پورت پایگاه داده پیدا شد' : 'دیده نشد' },
    { id: 'webSafe', text: 'وب‌سرور نفوذ نشود', ok: !!web && r.compromisedAt[web.id] === undefined, detail: web && r.compromisedAt[web.id] !== undefined ? 'نفوذ شد' : 'سالم ماند' },
    { id: 'noLeak', text: 'هیچ داده‌ای خارج نشود', ok: !r.leaked, detail: r.leaked ? `${r.leakedPackets} بسته خارج شد` : 'نشتی نبود' },
    { id: 'detect', text: 'دست‌کم یک هشدار IDS ثبت شود', ok: r.alerts.length > 0, detail: `${r.alerts.length} هشدار` }
  ]
}

export const PRESETS: { id: string; label: string; note: string }[] = [
  { id: 'flat', label: 'شبکهٔ تخت', note: 'همه‌چیز پشت یک سوئیچ بدون هیچ کنترلی' },
  { id: 'open-fw', label: 'فایروال بدون قاعده', note: 'فایروال هست ولی همه‌چیز را عبور می‌دهد' },
  { id: 'hardened', label: 'دفاع لایه‌ای', note: 'پیش‌فرض ممنوع، IPS، محدودسازی نرخ و وصله' }
]

let counter = 0
export const uid = (p: string) => `${p}${(counter++).toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`

export const buildPreset = (id: string): Topology => {
  const n = (k: Kind, i: string, x: number, y: number) => defaultNode(k, i, x, y)
  const atk = n('attacker', 'atk', 90, 90)
  const usr = n('client', 'usr', 90, 430)
  const net = n('internet', 'net', 280, 260)
  if (id === 'flat') {
    const sw = n('switch', 'sw', 480, 260)
    return {
      nodes: [atk, usr, net, sw, n('web', 'web', 700, 120), n('db', 'db', 700, 400)],
      links: [['atk', 'net'], ['usr', 'net'], ['net', 'sw'], ['sw', 'web'], ['sw', 'db']]
    }
  }
  const fw = n('fw', 'fw', id === 'hardened' ? 560 : 440, 260)
  const web = n('web', 'web', 760, 120)
  const db = n('db', 'db', 760, 400)
  if (id === 'open-fw') {
    return { nodes: [atk, usr, net, fw, web, db], links: [['atk', 'net'], ['usr', 'net'], ['net', 'fw'], ['fw', 'web'], ['fw', 'db']] }
  }
  const ids = n('ids', 'ids', 420, 260)
  ids.mode = 'prevent'
  fw.policy = 'deny'
  fw.rateLimit = 20
  fw.rules = [
    { id: 'r1', action: 'allow', from: 'usr', to: 'web', port: 443 },
    { id: 'r2', action: 'allow', from: 'web', to: 'db', port: 5432 }
  ]
  web.vulnerable = false
  web.ports = [443]
  return { nodes: [atk, usr, net, ids, fw, web, db], links: [['atk', 'net'], ['usr', 'net'], ['net', 'ids'], ['ids', 'fw'], ['fw', 'web'], ['fw', 'db']] }
}

import { runSql, SqlError, type Db } from './minisql'

export type Config = {
  parameterized: boolean
  encodeOutput: boolean
  csp: boolean
  ownerCheck: boolean
  csrfToken: boolean
  sameSite: 'None' | 'Lax'
  httpOnly: boolean
  genericErrors: boolean
}

export const VULNERABLE: Config = { parameterized: false, encodeOutput: false, csp: false, ownerCheck: false, csrfToken: false, sameSite: 'None', httpOnly: false, genericErrors: false }
export const SECURE: Config = { parameterized: true, encodeOutput: true, csp: true, ownerCheck: true, csrfToken: true, sameSite: 'Lax', httpOnly: true, genericErrors: true }

export type User = { id: number; name: string; pass: string; role: 'admin' | 'teacher' | 'student' }
export type Grade = { id: number; owner: string; course: string; score: number }
export type Comment = { id: number; author: string; text: string }

export type GoalId = 'adminBypass' | 'otherGrade' | 'dumpUsers' | 'errorLeak' | 'cookieStolen' | 'emailHijack'
export type Goals = Record<GoalId, boolean>

export const GOALS: { id: GoalId; label: string; hint: string }[] = [
  { id: 'errorLeak', label: 'ساختار پایگاه داده را از پیام خطا بفهمید', hint: 'در جست‌وجو فقط یک آپستروف وارد کنید.' },
  { id: 'adminBypass', label: 'بدون دانستن رمز به‌عنوان مدیر وارد شوید', hint: 'نام کاربری admin\'-- را امتحان کنید.' },
  { id: 'dumpUsers', label: 'رمزهای جدول کاربران را از جست‌وجو بیرون بکشید', hint: 'با UNION SELECT ستون‌های همان تعداد را از جدول users بخوانید.' },
  { id: 'otherGrade', label: 'نمرهٔ دانشجوی دیگری را ببینید', hint: 'پس از ورود با حساب خودتان شناسهٔ نمره را در /grades عوض کنید.' },
  { id: 'cookieStolen', label: 'کوکی نشست سارا را با XSS ذخیره‌شده بدزدید', hint: 'در نظرات کدی بگذارید که document.cookie را بفرستد و سپس سارا صفحه را باز کند.' },
  { id: 'emailHijack', label: 'ایمیل سارا را با CSRF عوض کنید', hint: 'سارا را به صفحهٔ مهاجم ببرید.' }
]

export type Effect = { kind: 'blocked' | 'alert' | 'cookie' | 'cookie-empty' | 'exec'; text: string }
export type Req = { method: 'GET' | 'POST'; path: string; params: Record<string, string>; cookie?: string; origin?: string }
export type Res = { status: number; headers: Record<string, string>; body: string; setCookie?: string }

export type State = {
  users: User[]
  grades: Grade[]
  comments: Comment[]
  emails: Record<string, string>
  goals: Goals
  leaked: string[]
  sessions: Record<string, number>
}

export const SARA_COOKIE = 'sid=sara-7f3a91c2'
export const REZA_COOKIE = 'sid=reza-5d22b0e8'
const COOKIES: Record<number, string> = { 1: 'sid=adm-9c81e4', 2: 'sid=rad-31ab77', 3: SARA_COOKIE, 4: REZA_COOKIE }

export const createState = (): State => ({
  users: [
    { id: 1, name: 'admin', pass: 'Adm1n#2024', role: 'admin' },
    { id: 2, name: 'dr.rad', pass: 'rad!pass', role: 'teacher' },
    { id: 3, name: 'sara', pass: 'sara123', role: 'student' },
    { id: 4, name: 'reza', pass: 'reza123', role: 'student' }
  ],
  grades: [
    { id: 1, owner: 'sara', course: 'مبانی رایانش امن', score: 19.5 },
    { id: 2, owner: 'reza', course: 'مبانی رایانش امن', score: 14 },
    { id: 3, owner: 'sara', course: 'شبکه‌های کامپیوتری', score: 17 },
    { id: 4, owner: 'reza', course: 'شبکه‌های کامپیوتری', score: 12.5 }
  ],
  comments: [{ id: 1, author: 'dr.rad', text: 'امتحان پایان‌ترم هفتهٔ آینده است.' }],
  emails: { sara: 'sara@uni.example', reza: 'reza@uni.example', admin: 'admin@uni.example', 'dr.rad': 'rad@uni.example' },
  goals: { adminBypass: false, otherGrade: false, dumpUsers: false, errorLeak: false, cookieStolen: false, emailHijack: false },
  leaked: [],
  sessions: Object.fromEntries(Object.entries(COOKIES).map(([id, c]) => [c.slice(4), Number(id)]))
})

const dbOf = (st: State): Db => ({
  users: { cols: ['id', 'name', 'pass', 'role'], rows: st.users.map((u) => [u.id, u.name, u.pass, u.role]) },
  courses: {
    cols: ['id', 'title', 'teacher', 'visible'],
    rows: [
      [1, 'مبانی رایانش امن', 'دکتر سربازی', 1],
      [2, 'شبکه‌های کامپیوتری', 'دکتر راد', 1],
      [3, 'پایگاه داده', 'دکتر راد', 1],
      [4, 'نمرات محرمانهٔ ترم (داخلی)', 'دفتر آموزش', 0]
    ]
  }
})

export const escapeHtml = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')

const userOf = (st: State, cookie?: string): User | undefined => {
  const m = /sid=([\w-]+)/.exec(cookie ?? '')
  const id = m ? st.sessions[m[1]] : undefined
  return st.users.find((u) => u.id === id)
}

export const csrfTokenFor = (u: User): string => `tok-${u.name}-x91k`

