      <button type="button" onClick={onNext} disabled={idx === total - 1} aria-label="اسلاید بعدی">
        ←
      </button>
      <i />
      <TimerChip />
      <i />
      <button type="button" className={notes ? 'on' : ''} onClick={toggleNotes} title="یادداشت (N)" aria-label="یادداشت">
        <Icon name="note" size={16} />
      </button>
      <button type="button" className={laser ? 'on' : ''} onClick={toggleLaser} title="اشاره‌گر لیزری (L)" aria-label="اشاره‌گر لیزری">
        <Icon name="pointer" size={16} />
      </button>
      <button type="button" onClick={onPresenter} title="نمای سخنران (P)" aria-label="نمای سخنران">
        <Icon name="external" size={16} />
      </button>
      <button type="button" onClick={onExit} title="خروج (Esc)" aria-label="خروج از حالت ارائه">
        ✕
      </button>
    </div>
  )
}

import { useEffect } from 'react'
import { chapterByN } from '@/content'
import { fa } from '@/lib/format'
import { Btn } from '@/ui'
import { Icon } from '@/ui/icons'
import { deckItems, itemTitle, noteKey, suggestedNotes } from './deckItems'
import { go, href } from './router'
import { useStore } from './store'
import { TimerChip, useDeckSync } from './PresentTools'
import { usePresent } from './present'

export default function Presenter({ n, i }: { n: number; i: number }) {
  const ch = chapterByN(n)
  const items = ch ? deckItems(ch) : []
  const last = Math.max(0, items.length - 1)
  const idx = Math.min(Math.max(0, i), last)
  const note = useStore((s) => (ch && items[idx] ? s.notes[noteKey(n, items[idx])] ?? '' : ''))
  const setNote = useStore((s) => s.setNote)

  useDeckSync('presenter', n, idx)

  const to = (k: number) => go(`/presenter/${n}/${Math.min(last, Math.max(0, k))}`)

  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (/INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement)?.tagName ?? '')) return
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if (e.key === 'ArrowLeft' || e.key === 'PageDown' || e.key === ' ') {
        e.preventDefault()
        to(idx + 1)
      } else if (e.key === 'ArrowRight' || e.key === 'PageUp') {
        e.preventDefault()
        to(idx - 1)
      } else if (e.key.toLowerCase() === 't') {
        const s = usePresent.getState()
        if (s.running) s.pause()
        else s.start()
      }
    }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  })

  if (!ch) return <div className="glass" style={{ padding: 30 }}>فصل پیدا نشد. <a href={href('/')}>بازگشت</a></div>

  const cur = items[idx]
  const next = items[idx + 1]
  const sug = suggestedNotes(ch, cur)
  const nextSug = next ? suggestedNotes(ch, next).slice(0, 2) : []

  return (
    <div className="presenter" style={{ ['--ch' as string]: ch.accent, ['--acc' as string]: ch.accent, ['--acc-s' as string]: `color-mix(in srgb, ${ch.accent} 14%, transparent)` }}>
      <div className="pr-top panel">
        <div>
          <small className="mute">
            نمای سخنران · فصل {fa(n)} · {ch.title}
          </small>
          <b>
            اسلاید {fa(idx + 1)} از {fa(items.length)}
          </b>
        </div>
        <TimerChip big />
        <div className="pr-actions">
          <Btn small onClick={() => window.open(href(`/c/${n}/${idx}`), 'seclab-audience', 'width=1280,height=800')}>
            <Icon name="external" size={14} /> نمای مخاطبان
          </Btn>
        </div>
      </div>
      <div className="pr-grid">
        <section className="panel pr-cur">
          <small className="kicker">
            <b>{cur.kind === 'slide' ? cur.s.ref : cur.kind === 'intro' ? 'مقدمه' : 'مرور'}</b> اسلاید جاری
          </small>
          <h2>{itemTitle(ch, cur)}</h2>
          {sug.length > 0 && (
            <>
              <h4>نکات پیشنهادی گفتار</h4>
              <ul className="points">
                {sug.map((t, k) => (
                  <li key={k}>{t}</li>
                ))}
              </ul>
            </>
          )}
          <h4>یادداشت شخصی</h4>
          <textarea
            className="pr-note"
            value={note}
            onChange={(e) => setNote(noteKey(n, cur), e.target.value)}
            placeholder="یادداشت شما برای این اسلاید ذخیره می‌شود…"
            rows={6}
          />
        </section>
        <aside className="panel pr-next">
          <small className="kicker">
            <b>بعدی</b>
          </small>
          {next ? (
            <>
              <h3>{itemTitle(ch, next)}</h3>
              <ul className="points">
                {nextSug.map((t, k) => (
                  <li key={k}>{t}</li>
                ))}
              </ul>
            </>
          ) : (
            <p className="mute">این آخرین اسلاید فصل است.</p>
          )}
          <div className="pr-nav">
            <Btn onClick={() => to(idx - 1)} disabled={idx === 0}>
              → قبلی
            </Btn>
            <Btn kind="primary" onClick={() => to(idx + 1)} disabled={idx === last}>
              بعدی ←
            </Btn>
          </div>
          <p className="mute pr-keys">میان‌برها: ← → پیمایش، T تایمر</p>
        </aside>
      </div>
    </div>
  )
}

import { useEffect, useState } from 'react'
import { Icon } from '@/ui/icons'

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }

export function useOnline(): boolean {
  const [on, setOn] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine))
  useEffect(() => {
    const up = () => setOn(true)
    const down = () => setOn(false)
    window.addEventListener('online', up)
    window.addEventListener('offline', down)
    return () => {
      window.removeEventListener('online', up)
      window.removeEventListener('offline', down)
    }
  }, [])
  return on
}

export function InstallButton() {
  const [ev, setEv] = useState<InstallEvent | null>(null)
  useEffect(() => {
    const on = (e: Event) => {
      e.preventDefault()
      setEv(e as InstallEvent)
    }
    const done = () => setEv(null)
    window.addEventListener('beforeinstallprompt', on)
    window.addEventListener('appinstalled', done)
    return () => {
      window.removeEventListener('beforeinstallprompt', on)
      window.removeEventListener('appinstalled', done)
    }
  }, [])
  if (!ev) return null
  return (
    <button
      type="button"
      className="search-btn install-btn"
      onClick={() => {
        void ev.prompt()
        void ev.userChoice.finally(() => setEv(null))
      }}
    >
      <Icon name="download" size={16} /> <span>نصب برنامه</span>
    </button>
  )
}

