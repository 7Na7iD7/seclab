import { describe, expect, it } from 'vitest'
import { elapsedMs, fmtClock, usePresent } from '@/app/present'
import { deckItems, noteKey, suggestedNotes } from '@/app/deckItems'
import { CHAPTERS } from '@/content'

describe('present timer', () => {
  it('formats clock', () => {
    expect(fmtClock(0)).toBe('00:00')
    expect(fmtClock(65_000)).toBe('01:05')
    expect(fmtClock(-125_000)).toBe('02:05')
  })
  it('accumulates elapsed across pause', () => {
    const s = usePresent.getState()
    s.reset()
    expect(elapsedMs({ running: true, startedAt: 1000, base: 500 }, 4000)).toBe(3500)
    expect(elapsedMs({ running: false, startedAt: 1000, base: 500 }, 4000)).toBe(500)
  })
  it('start and pause keep base', () => {
    const s = usePresent.getState()
    s.reset()
    s.start()
    expect(usePresent.getState().running).toBe(true)
    s.pause()
    expect(usePresent.getState().running).toBe(false)
    expect(usePresent.getState().base).toBeGreaterThanOrEqual(0)
    s.reset()
    expect(usePresent.getState().base).toBe(0)
  })
})

describe('deck notes', () => {
  it('builds intro, slides and quiz with unique keys', () => {
    const ch = CHAPTERS[0]
    const items = deckItems(ch)
    expect(items.length).toBe(ch.slides.length + 2)
    const keys = items.map((it) => noteKey(ch.n, it))
    expect(new Set(keys).size).toBe(keys.length)
    items.forEach((it) => expect(suggestedNotes(ch, it).length).toBeGreaterThan(0))
  })
})
