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
