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
