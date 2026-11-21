import { describe, expect, it } from 'vitest'
import { useStore } from '../src/app/store'
import { usePrefs } from '../src/app/prefs'
import { parse } from '../src/app/router'

describe('settings store', () => {
  it('imports by merging and keeping best scores', () => {
    const s = useStore.getState()
    s.clear('all')
    s.setBest('c1', 70)
    s.importData({ visited: { '1.a': 1 }, best: { c1: 50, c2: 90 }, notes: { '1.a': 'x' } })
    const n = useStore.getState()
    expect(n.best).toEqual({ c1: 70, c2: 90 })
    expect(n.visited['1.a']).toBe(1)
    expect(n.notes['1.a']).toBe('x')
  })
  it('clears selectively', () => {
    const s = useStore.getState()
    s.importData({ visited: { a: 1 }, best: { c1: 1 }, notes: { a: 'n' } })
    s.clear('notes')
    expect(useStore.getState().notes).toEqual({})
    expect(Object.keys(useStore.getState().visited).length).toBeGreaterThan(0)
    s.clear('progress')
    expect(useStore.getState().best).toEqual({})
  })
  it('prefs reset restores defaults', () => {
    const p = usePrefs.getState()
    p.setLimit(45)
    p.setFontScale(2)
    usePrefs.getState().reset()
    expect(usePrefs.getState().limit).toBe(15)
    expect(usePrefs.getState().fontScale).toBe(1)
    expect(usePrefs.getState().themeMode).toBe('auto')
  })
  it('routes settings', () => {
    expect(parse('#/settings')).toEqual({ name: 'settings' })
  })
})
