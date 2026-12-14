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

export const alertTimes = (res: Result | null) => {
  const out: Record<string, number[]> = {}
  res?.alerts.forEach((a) => (out[a.ids] ??= []).push(a.t))
  return out
}

export const insights = (res: Result, topo: Topology) => {
  const out: { tone: 'ok' | 'warn' | 'bad'; text: string }[] = []
  const has = (k: string) => topo.nodes.some((n) => n.kind === k)
  const hit = Object.keys(res.compromisedAt)
  if (res.leaked) out.push({ tone: 'bad', text: `داده نشت کرد (${res.leakedPackets} بسته). حداقل یک مسیر مستقیم از مهاجم به پایگاه داده یا حرکت جانبی بدون مانع وجود دارد.` })
  else out.push({ tone: 'ok', text: 'هیچ دادهٔ حساسی از شبکه خارج نشد.' })
  if (hit.length) out.push({ tone: 'bad', text: `دستگاه‌های نفوذشده: ${hit.map((id) => topo.nodes.find((n) => n.id === id)?.name ?? id).join('، ')}` })
  if (res.availability < 0.9) out.push({ tone: 'warn', text: `دسترس‌پذیری ${Math.round(res.availability * 100)}٪؛ سیل درخواست یا بستن بیش‌ازحد، کاربر مجاز را آسیب زده است.` })
  if (!has('fw')) out.push({ tone: 'warn', text: 'فایروالی در شبکه نیست؛ پویش و حدس رمز بدون مانع به هدف می‌رسند.' })
  if (has('fw') && !has('ids')) out.push({ tone: 'warn', text: `${KIND_LABEL.ids} ندارید؛ حمله‌ای که از پورت مجاز می‌گذرد دیده نمی‌شود.` })
  const open = topo.nodes.filter((n) => (n.kind === 'web' || n.kind === 'db') && n.vulnerable)
  if (open.length) out.push({ tone: 'warn', text: `${open.map((n) => n.name).join('، ')} آسیب‌پذیر است؛ اصلاح (وصله) لایهٔ دفاعی آخر است.` })
  return out
}
