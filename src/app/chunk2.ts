export const elapsedMs = (s: Pick<PresentState, 'running' | 'startedAt' | 'base'>, now = Date.now()) =>
  s.base + (s.running ? now - s.startedAt : 0)

export const useElapsed = (): number => {
  const running = usePresent((s) => s.running)
  const startedAt = usePresent((s) => s.startedAt)
  const base = usePresent((s) => s.base)
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    setNow(Date.now())
    if (!running) return
    const id = window.setInterval(() => setNow(Date.now()), 500)
    return () => window.clearInterval(id)
  }, [running, startedAt])
  return elapsedMs({ running, startedAt, base }, now)
}

export const fmtClock = (ms: number): string => {
  const t = Math.floor(Math.abs(ms) / 1000)
  const m = Math.floor(t / 60)
  const s = t % 60
  return `${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`
}

import { useSyncExternalStore } from 'react'

export type Route =
  | { name: 'home' }
  | { name: 'chapter'; n: number; i: number }
  | { name: 'glossary'; q: string }
  | { name: 'quiz'; n: number }
  | { name: 'lab'; id: string }
  | { name: 'presenter'; n: number; i: number }
  | { name: 'settings' }

export const parse = (hash: string): Route => {
  const p = hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent)
  if (p[0] === 'c' && p[1]) return { name: 'chapter', n: parseInt(p[1]) || 1, i: Math.max(0, parseInt(p[2] ?? '0') || 0) }
  if (p[0] === 'presenter') return { name: 'presenter', n: parseInt(p[1] ?? '1') || 1, i: Math.max(0, parseInt(p[2] ?? '0') || 0) }
  if (p[0] === 'settings') return { name: 'settings' }
  if (p[0] === 'glossary') return { name: 'glossary', q: p[1] ?? '' }
  if (p[0] === 'lab') return { name: 'lab', id: p[1] ?? '' }
  if (p[0] === 'quiz') return { name: 'quiz', n: parseInt(p[1] ?? '0') || 0 }
  return { name: 'home' }
}

const subscribe = (cb: () => void) => {
  window.addEventListener('hashchange', cb)
  return () => window.removeEventListener('hashchange', cb)
}

export const useHash = (): string => useSyncExternalStore(subscribe, () => window.location.hash, () => '')

export const go = (path: string) => {
  window.location.hash = '#' + path
}

export const href = (path: string) => '#' + path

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
