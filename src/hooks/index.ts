import { useCallback, useEffect, useRef, useState } from 'react'

export function useInterval(fn: () => void, ms: number | null) {
  const ref = useRef(fn)
  ref.current = fn
  useEffect(() => {
    if (ms == null) return
    const id = setInterval(() => ref.current(), ms)
    return () => clearInterval(id)
  }, [ms])
}

export function useRaf(fn: (dt: number, t: number) => void, active = true) {
  const ref = useRef(fn)
  ref.current = fn
  useEffect(() => {
    if (!active) return
    let id = 0
    let last = performance.now()
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      ref.current(dt, now / 1000)
      id = requestAnimationFrame(loop)
    }
    id = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(id)
  }, [active])
}

export function useAsync<T>(fn: () => Promise<T>, deps: unknown[], initial: T) {
  const [value, setValue] = useState<T>(initial)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    let live = true
    setBusy(true)
    fn()
      .then((v) => live && setValue(v))
      .catch(() => {})
      .finally(() => live && setBusy(false))
    return () => {
      live = false
    }
  }, deps)
  return [value, busy] as const
}

export function useToggle(initial = false): [boolean, () => void, (v: boolean) => void] {
  const [v, setV] = useState(initial)
  const toggle = useCallback(() => setV((x) => !x), [])
  return [v, toggle, setV]
}

export function useCopy(): [boolean, (text: string) => void] {
  const [ok, setOk] = useState(false)
  const copy = useCallback((text: string) => {
    navigator.clipboard
      ?.writeText(text)
      .then(() => {
        setOk(true)
        setTimeout(() => setOk(false), 1200)
      })
      .catch(() => {})
  }, [])
  return [ok, copy]
}

export function useReducedMotion(): boolean {
  const [r, setR] = useState(() => (typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)').matches : false))
  useEffect(() => {
    if (typeof matchMedia !== 'function') return
    const m = matchMedia('(prefers-reduced-motion: reduce)')
    const on = () => setR(m.matches)
    m.addEventListener('change', on)
    return () => m.removeEventListener('change', on)
  }, [])
  return r
}
