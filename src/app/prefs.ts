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
