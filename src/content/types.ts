export type CalloutKind = 'note' | 'example' | 'warn' | 'tip'

export type Callout = { kind: CalloutKind; title?: string; text: string }

export type Slide = {
  id: string
  ref: string
  page: number
  title: string
  kicker?: string
  lead?: string
  points?: string[]
  table?: { head: string[]; rows: string[][] }
  code?: string
  callouts?: Callout[]
  lab?: string
  labTitle?: string
}

export type QuizItem = { q: string; options: string[]; answer: number; why: string }

export type Chapter = {
  n: number
  slug: string
  title: string
  subtitle: string
  icon: string
  accent: string
  pages: [number, number]
  summary: string
  objectives: string[]
  slides: Slide[]
  quiz: QuizItem[]
}
