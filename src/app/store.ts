import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

const safe = {
  getItem: (k: string) => {
    try {
      return localStorage.getItem(k)
    } catch {
      return null
    }
  },
  setItem: (k: string, v: string) => {
    try {
      localStorage.setItem(k, v)
    } catch {
      return
    }
  },
  removeItem: (k: string) => {
    try {
      localStorage.removeItem(k)
    } catch {
      return
    }
  }
}

type State = {
  theme: 'dark' | 'light'
  visited: Record<string, 1>
  best: Record<string, number>
  notes: Record<string, string>
  palette: boolean
  focus: boolean
  setTheme: (t: 'dark' | 'light') => void
  visit: (id: string) => void
  setBest: (k: string, v: number) => void
  setNote: (k: string, v: string) => void
  setPalette: (v: boolean) => void
  setFocus: (v: boolean) => void
  importData: (d: { visited?: Record<string, 1>; best?: Record<string, number>; notes?: Record<string, string> }) => void
  clear: (what: 'progress' | 'notes' | 'all') => void
}

export const useStore = create<State>()(
  persist(
    (set) => ({
      theme: typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark',
      visited: {},
      best: {},
      notes: {},
      palette: false,
      focus: false,
      setTheme: (theme) => set({ theme }),
      visit: (id) => set((s) => (s.visited[id] ? s : { visited: { ...s.visited, [id]: 1 } })),
      setBest: (k, v) => set((s) => ({ best: { ...s.best, [k]: Math.max(s.best[k] ?? 0, v) } })),
      setNote: (k, v) =>
        set((s) => {
          const notes = { ...s.notes }
          if (v.trim()) notes[k] = v
          else delete notes[k]
          return { notes }
        }),
      setPalette: (palette) => set({ palette }),
      setFocus: (focus) => set({ focus }),
      importData: (d) =>
        set((s) => ({
          visited: { ...s.visited, ...(d.visited ?? {}) },
          best: Object.entries(d.best ?? {}).reduce((acc, [k, v]) => ({ ...acc, [k]: Math.max(acc[k] ?? 0, v) }), { ...s.best }),
          notes: { ...s.notes, ...(d.notes ?? {}) }
        })),
      clear: (what) => set(what === 'notes' ? { notes: {} } : what === 'progress' ? { visited: {}, best: {} } : { visited: {}, best: {}, notes: {} })
    }),
    {
      name: 'seclab-v1',
      storage: createJSONStorage(() => safe),
      partialize: (s) => ({ theme: s.theme, visited: s.visited, best: s.best, notes: s.notes })
    }
  )
)
