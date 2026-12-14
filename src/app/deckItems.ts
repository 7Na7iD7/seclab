import type { Chapter, Slide } from '@/content'

export type Item = { kind: 'intro' } | { kind: 'slide'; s: Slide } | { kind: 'quiz' }

export const deckItems = (ch: Chapter): Item[] => [
  { kind: 'intro' },
  ...ch.slides.map((s) => ({ kind: 'slide' as const, s })),
  { kind: 'quiz' }
]

export const noteKey = (n: number, it: Item): string =>
  it.kind === 'slide' ? `${n}.${it.s.id}` : `${n}.${it.kind}`

export const itemTitle = (ch: Chapter, it: Item): string =>
  it.kind === 'slide' ? it.s.title : it.kind === 'intro' ? ch.title : 'پرسش‌های مرور فصل'

export const suggestedNotes = (ch: Chapter, it: Item): string[] => {
  if (it.kind === 'intro') return [ch.summary, ...ch.objectives]
  if (it.kind === 'quiz') return ['پرسش‌ها را با کلاس مرور کنید و دلیل هر پاسخ را بپرسید.', 'نتیجهٔ بهترین نمره روی کارت فصل ثبت می‌شود.']
  const s = it.s
  const out: string[] = []
  if (s.lead) out.push(s.lead)
  if (s.points) out.push(...s.points)
  if (s.callouts) out.push(...s.callouts.map((c) => (c.title ? `${c.title}: ${c.text}` : c.text)))
  if (s.lab) out.push(`آزمایشگاه «${s.labTitle ?? s.title}» را اجرا کنید و نتیجه را با کلاس بررسی کنید.`)
  return out
}
