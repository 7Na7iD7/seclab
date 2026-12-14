import type { ComponentType } from 'react'

export type Bench = {
  id: string
  chapters: number[]
  title: string
  subtitle: string
  icon: string
  phase: number
  tags: string[]
  load?: () => Promise<{ default: ComponentType }>
}

export const PHASES: Record<number, string> = {
  1: 'فاز ۱: شبکهٔ دفاعی',
  2: 'فاز ۲: امنیت وب',
  3: 'فاز ۳: رمزنگاری',
  4: 'فاز ۴: هویت و ریسک',
  5: 'فاز ۵: دسترسی و پاسخ به رخداد',
  6: 'فاز ۶: مفاهیم و حمله'
}

export const BENCHES: Bench[] = [
  {
    id: 'network',
    chapters: [9],
    title: 'میز کار شبکهٔ دفاعی',
    subtitle: 'توپولوژی را بچین، قاعدهٔ فایروال بنویس، IDS/IPS بگذار و حملهٔ پویش، حدس رمز، DDoS، حرکت جانبی و خروج داده را اجرا کن.',
    icon: '🧱',
    phase: 1,
    tags: ['فایروال', 'IDS/IPS', 'بخش‌بندی', 'DDoS'],
    load: () => import('./network')
  },
  {
    id: 'portal',
    chapters: [10],
    title: 'پرتال آسیب‌پذیر',
    subtitle: 'یک پرتال دانشگاه ساختگی را به‌عنوان مهاجم بررسی کن (SQLi، XSS، IDOR، CSRF)، سپس خودت وصله کن.',
    icon: '🕷️',
    phase: 2,
    tags: ['SQLi', 'XSS', 'IDOR', 'CSRF'],
    load: () => import('./portal')
  },
  {
    id: 'crypto',
    chapters: [4, 5],
    title: 'میز کار رمزنگاری',
    subtitle: 'رمز، MAC، امضا و تبادل کلید را کنار هم بگذار، بسته را روی سیم ببین و شنود، دستکاری، بازپخش و مرد میانی را اجرا کن.',
    icon: '🔐',
    phase: 3,
    tags: ['AES-GCM', 'RSA', 'ECDSA', 'TLS'],
    load: () => import('./crypto')
  },
  {
    id: 'password',
    chapters: [6, 7],
    title: 'میز کار گذرواژه و احراز هویت',
    subtitle: 'موتور حدس رمز با فهرست کلمه، هزینهٔ KDF، سیاست گذرواژه و MFA.',
    icon: '🔑',
    phase: 4,
    tags: ['KDF', 'Salt', 'TOTP', 'MFA'],
    load: () => import('./password')
  },
  {
    id: 'risk',
    chapters: [2],
    title: 'میز کار ریسک و آسیب‌پذیری',
    subtitle: 'دارایی، تهدید و آسیب‌پذیری را ثبت کن، ریسک را حساب کن و اولویت وصله را بچین.',
    icon: '🎯',
    phase: 4,
    tags: ['CVSS', 'ریسک', 'اولویت‌بندی'],
    load: () => import('./risk')
  },
  {
    id: 'access',
    chapters: [8],
    title: 'میز کار کنترل دسترسی',
    subtitle: 'سیاست‌های ACL، RBAC و ABAC را بنویس و روی درخواست‌های واقعی آزمون کن.',
    icon: '🗝️',
    phase: 5,
    tags: ['RBAC', 'ABAC', 'حداقل اختیار'],
    load: () => import('./access')
  },
  {
    id: 'incident',
    chapters: [11, 12],
    title: 'میز کار پاسخ به رخداد',
    subtitle: 'لاگ‌ها را تحلیل کن، رخداد را مهار کن و گزارش بنویس.',
    icon: '🚨',
    phase: 5,
    tags: ['لاگ', 'پاسخ به رخداد', 'پشتیبان'],
    load: () => import('./incident')
  },
  {
    id: 'cia',
    chapters: [1],
    title: 'میز کار مثلث CIA',
    subtitle: 'رخدادها را روی محرمانگی، یکپارچگی و دسترس‌پذیری بسنج، کنترل‌ها را بچین و ببین کدام ضلع می‌شکند.',
    icon: '🛡️',
    phase: 6,
    tags: ['CIA', 'حداقل اختیار', 'دفاع در عمق'],
    load: () => import('./cia')
  },
  {
    id: 'attack',
    chapters: [3],
    title: 'میز کار زنجیرهٔ حمله و بدافزار',
    subtitle: 'مراحل یک حمله را ببین و با دفاع‌های لایه‌ای زنجیره را بشکن: فیشینگ، باج‌افزار، کرم، DDoS و مرد میانی.',
    icon: '🦠',
    phase: 6,
    tags: ['Kill chain', 'بدافزار', 'فیشینگ', 'DDoS'],
    load: () => import('./attack')
  }
]

export const benchById = (id: string): Bench | undefined => BENCHES.find((b) => b.id === id)

import type { FlowKind, SimEvent } from '@/core/netsim'

export const TRAVEL = 1.6

export type Dot = { key: string; x: number; y: number; kind: FlowKind; drop: boolean; fade: number; p: number; verdict: SimEvent['verdict']; reason?: SimEvent['reason']; at?: string; seg: [string, string]; f: number }

export const dotsAt = (byTick: SimEvent[][], cursor: number, pos: Map<string, { x: number; y: number }>, floodEvery = 6): Dot[] => {
  const out: Dot[] = []
  const from = Math.max(0, Math.floor(cursor - TRAVEL - 0.9))
  for (let k = from; k <= Math.floor(cursor) && k < byTick.length; k++) {
    const evs = byTick[k]
    const age = cursor - k
    for (let i = 0; i < evs.length; i++) {
      const e = evs[i]
      if (e.kind === 'flood' && i % floodEvery !== 0) continue
      const ids = e.path.slice(0, e.stop + 1)
      const pts = ids.map((id) => pos.get(id)).filter(Boolean) as { x: number; y: number }[]
      if (pts.length < 2) continue
      const jitter = ((i * 37) % 10) / 10
      const a = age - jitter * 0.4
      if (a < 0) continue
      const p = Math.min(1, a / TRAVEL)
      const seg = (pts.length - 1) * p
      const si = Math.min(pts.length - 2, Math.floor(seg))
      const f = seg - si
      const dropped = e.verdict === 'dropped'
      const lingering = p >= 1
      if (lingering && !dropped) continue
      out.push({
        key: `${k}-${i}`,
        x: pts[si].x + (pts[si + 1].x - pts[si].x) * f,
        y: pts[si].y + (pts[si + 1].y - pts[si].y) * f,
        kind: e.kind,
        drop: dropped && lingering,
        fade: lingering ? Math.max(0, 1 - (age - TRAVEL) / 0.9) : 1,
        p,
        verdict: e.verdict,
        reason: e.reason,
        at: e.at,
        seg: [ids[si], ids[si + 1]],
        f
      })
    }
  }
  return out
}

import type { Result, Milestone, SimEvent } from '@/core/netsim'
import { FLOW_LABEL, KIND_LABEL, REASON_LABEL, type Topology } from '@/core/netsim'

export type Beat = { t: number; text: string; tone: 'bad' | 'ok' | 'warn' | 'info' }

export const buildStory = (res: Result, topo: Topology): Beat[] => {
  const name = (id: string) => topo.nodes.find((n) => n.id === id)?.name ?? id
  const beats: Beat[] = res.milestones.map((m: Milestone) => ({ t: m.t, text: m.text, tone: m.tone }))
  const firstOf = new Map<string, SimEvent>()
  for (const e of res.events) {
    const k = e.flow
    if (e.kind !== 'legit' && !firstOf.has(k)) firstOf.set(k, e)
  }
  firstOf.forEach((e) => {
    beats.push({ t: e.t, text: `${FLOW_LABEL[e.kind]} آغاز شد: از ${name(e.path[0])} به سمت ${name(e.path[e.path.length - 1])}`, tone: 'info' })
    if (e.verdict === 'dropped' && e.reason && e.at) beats.push({ t: e.t, text: `نخستین بستهٔ «${FLOW_LABEL[e.kind]}» در ${name(e.at)} متوقف شد (${REASON_LABEL[e.reason]})`, tone: 'ok' })
  })
  const seen = new Set<string>()
  res.alerts.forEach((a) => {
    const k = a.ids + a.kind
    if (seen.has(k)) return
    seen.add(k)
    beats.push({ t: a.t, text: `${name(a.ids)} هشدار داد: ${FLOW_LABEL[a.kind]}${a.blocked ? ' (مسدود شد)' : ' (فقط ثبت شد)'}`, tone: a.blocked ? 'ok' : 'warn' })
  })
  beats.sort((a, b) => a.t - b.t)
  return beats
}

