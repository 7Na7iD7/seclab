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

import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

export type ThemeMode = 'auto' | 'dark' | 'light'
export type Quality = 'auto' | 'high' | 'low'
export type FontScale = 0 | 1 | 2

type Prefs = {
  themeMode: ThemeMode
  fontScale: FontScale
  quality: Quality
  calm: boolean
  sound: boolean
  limit: number
  hints: boolean
  setThemeMode: (v: ThemeMode) => void
  setFontScale: (v: FontScale) => void
  setQuality: (v: Quality) => void
  setCalm: (v: boolean) => void
  setSound: (v: boolean) => void
  setLimit: (v: number) => void
  setHints: (v: boolean) => void
  reset: () => void
}

const defaults = { themeMode: 'auto' as ThemeMode, fontScale: 1 as FontScale, quality: 'auto' as Quality, calm: false, sound: true, limit: 15, hints: true }

const ls = {
  get: (k: string) => {
    try {
      return localStorage.getItem(k)
    } catch {
      return null
    }
  },
  set: (k: string, v: string | null) => {
    try {
      if (v === null) localStorage.removeItem(k)
      else localStorage.setItem(k, v)
    } catch {
      return
    }
  }
}

export const mirror = (p: Pick<Prefs, 'quality' | 'sound'>) => {
  ls.set('seclab-quality', p.quality === 'auto' ? null : p.quality)
  ls.set('seclab-sound', p.sound ? null : 'off')
}

export const usePrefs = create<Prefs>()(
  persist(
    (set) => ({
      ...defaults,
      setThemeMode: (themeMode) => set({ themeMode }),
      setFontScale: (fontScale) => set({ fontScale }),
      setQuality: (quality) => {
        set({ quality })
        ls.set('seclab-quality', quality === 'auto' ? null : quality)
      },
      setCalm: (calm) => set({ calm }),
      setSound: (sound) => {
        set({ sound })
        ls.set('seclab-sound', sound ? null : 'off')
      },
      setLimit: (limit) => set({ limit }),
      setHints: (hints) => set({ hints }),
      reset: () => {
        set({ ...defaults })
        mirror(defaults)
      }
    }),
    {
      name: 'seclab-prefs',
      storage: createJSONStorage(() => ({
        getItem: (k: string) => ls.get(k),
        setItem: (k: string, v: string) => ls.set(k, v),
        removeItem: (k: string) => ls.set(k, null)
      })),
      partialize: (s) => ({ themeMode: s.themeMode, fontScale: s.fontScale, quality: s.quality, calm: s.calm, sound: s.sound, limit: s.limit, hints: s.hints })
    }
  )
)

export const APP_VERSION = '2.0.0'
export const DEVELOPER = 'Navid Afzali'

import { create } from 'zustand'
import { useEffect, useState } from 'react'
import { usePrefs } from './prefs'

type PresentState = {
  running: boolean
  startedAt: number
  base: number
  limit: number
  laser: boolean
  notes: boolean
  start: () => void
  pause: () => void
  reset: () => void
  setLimit: (m: number) => void
  toggleLaser: () => void
  toggleNotes: () => void
  apply: (p: Partial<Pick<PresentState, 'running' | 'startedAt' | 'base' | 'limit'>>) => void
}

export const usePresent = create<PresentState>((set, get) => ({
  running: false,
  startedAt: 0,
  base: 0,
  limit: usePrefs.getState().limit,
  laser: false,
  notes: false,
  start: () => {
    if (!get().running) set({ running: true, startedAt: Date.now() })
  },
  pause: () => {
    const s = get()
    if (s.running) set({ running: false, base: s.base + Date.now() - s.startedAt })
  },
  reset: () => set({ running: false, base: 0, startedAt: 0 }),
  setLimit: (limit) => set({ limit }),
  toggleLaser: () => set((s) => ({ laser: !s.laser })),
  toggleNotes: () => set((s) => ({ notes: !s.notes })),
  apply: (p) => set(p)
}))

