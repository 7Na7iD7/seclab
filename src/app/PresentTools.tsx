import { useEffect, useRef, useState } from 'react'
import { Icon } from '@/ui/icons'
import { fa } from '@/lib/format'
import { go } from './router'
import { useStore } from './store'
import { fmtClock, useElapsed, usePresent } from './present'
import { usePrefs } from './prefs'

const LIMITS = [5, 10, 15, 20, 30, 45, 60]

let hello = false

export function useDeckSync(path: 'c' | 'presenter', n: number, idx: number) {
  const idRef = useRef(Math.random().toString(36).slice(2))
  const chRef = useRef<BroadcastChannel | null>(null)
  const cur = useRef({ path, n, idx })
  cur.current = { path, n, idx }

  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return
    const ch = new BroadcastChannel('seclab-present')
    chRef.current = ch
    ch.onmessage = (e: MessageEvent) => {
      const m = e.data as { from: string; t: string; n?: number; i?: number; timer?: { running: boolean; startedAt: number; base: number; limit: number } }
      if (!m || m.from === idRef.current) return
      if (m.t === 'pos' && typeof m.n === 'number' && typeof m.i === 'number') {
        const c = cur.current
        if (m.n !== c.n || m.i !== c.idx) go(`/${c.path}/${m.n}/${m.i}`)
      } else if (m.t === 'timer' && m.timer) usePresent.getState().apply(m.timer)
      else if (m.t === 'hello') {
        const s = usePresent.getState()
        ch.postMessage({ from: idRef.current, t: 'timer', timer: { running: s.running, startedAt: s.startedAt, base: s.base, limit: s.limit } })
      }
    }
    if (!hello) {
      hello = true
      ch.postMessage({ from: idRef.current, t: 'hello' })
    }
    return () => {
      ch.close()
      chRef.current = null
    }
  }, [])

  useEffect(() => {
    chRef.current?.postMessage({ from: idRef.current, t: 'pos', n, i: idx })
  }, [n, idx])

  useEffect(
    () =>
      usePresent.subscribe((s, p) => {
        if (s.running === p.running && s.startedAt === p.startedAt && s.base === p.base && s.limit === p.limit) return
        chRef.current?.postMessage({ from: idRef.current, t: 'timer', timer: { running: s.running, startedAt: s.startedAt, base: s.base, limit: s.limit } })
      }),
    []
  )
}

export function TimerChip({ big }: { big?: boolean }) {
  const ms = useElapsed()
  const running = usePresent((s) => s.running)
  const limit = usePresent((s) => s.limit)
  const start = usePresent((s) => s.start)
  const pause = usePresent((s) => s.pause)
  const reset = usePresent((s) => s.reset)
  const setLimit = usePresent((s) => s.setLimit)
  const left = limit * 60000 - ms
  const tone = left < 0 ? 'over' : left < limit * 6000 ? 'low' : 'ok'
  return (
    <div className={'timer ' + tone + (big ? ' big' : '')} role="timer" aria-live="off">
      <button type="button" className="timer-main" onClick={running ? pause : start} aria-label={running ? 'مکث تایمر' : 'شروع تایمر'}>
        <Icon name={running ? 'pause' : 'play'} size={big ? 22 : 14} />
        <b className="mono ltr">
          {left < 0 ? '+' : ''}
          {fmtClock(left)}
        </b>
      </button>
      <select value={limit} onChange={(e) => setLimit(Number(e.target.value))} aria-label="زمان کل ارائه">
        {LIMITS.map((m) => (
          <option key={m} value={m}>
            {fa(m)} دقیقه
          </option>
        ))}
      </select>
      <button type="button" className="timer-reset" onClick={reset} aria-label="صفر کردن تایمر">
        ↺
      </button>
    </div>
  )
}

export function Laser() {
  const on = usePresent((s) => s.laser)
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!on) return
    const el = box.current
    if (!el) return
    const dots = Array.from(el.children) as HTMLElement[]
    const pos = dots.map(() => ({ x: -100, y: -100 }))
    let tx = -100
    let ty = -100
    let raf = 0
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const move = (e: PointerEvent) => {
      tx = e.clientX
      ty = e.clientY
    }
    const tick = () => {
      pos.forEach((p, k) => {
        const lead = k === 0 ? { x: tx, y: ty } : pos[k - 1]
        const f = calm ? 1 : k === 0 ? 0.6 : 0.4
        p.x += (lead.x - p.x) * f
        p.y += (lead.y - p.y) * f
        dots[k].style.transform = `translate(${p.x}px,${p.y}px) translate(-50%,-50%)`
      })
      raf = requestAnimationFrame(tick)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerdown', move)
    document.body.classList.add('laser-on')
    raf = requestAnimationFrame(tick)
    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerdown', move)
      document.body.classList.remove('laser-on')
      cancelAnimationFrame(raf)
    }
  }, [on])

  if (!on) return null
  return (
    <div className="laser" ref={box} aria-hidden>
      <i className="l0" />
      <i className="l1" />
      <i className="l2" />
      <i className="l3" />
      <i className="l4" />
    </div>
  )
}

export function NotesPanel({ id, suggested, title }: { id: string; suggested: string[]; title: string }) {
  const open = usePresent((s) => s.notes)
  const toggle = usePresent((s) => s.toggleNotes)
  const note = useStore((s) => s.notes[id] ?? '')
  const setNote = useStore((s) => s.setNote)
  const hints = usePrefs((s) => s.hints)
  if (!open) return null
  return (
    <aside className="notes-panel panel" aria-label="یادداشت سخنران">
      <header>
        <b>
          <Icon name="note" size={15} /> یادداشت سخنران
        </b>
        <span className="mute">{title}</span>
        <button type="button" className="icon-btn" onClick={toggle} aria-label="بستن یادداشت">
          ✕
        </button>
      </header>
      {hints && suggested.length > 0 && (
        <ul className="notes-sug">
          {suggested.map((t, k) => (
            <li key={k}>{t}</li>
          ))}
        </ul>
      )}
      <textarea
        value={note}
        onChange={(e) => setNote(id, e.target.value)}
        placeholder="یادداشت شخصی شما برای این اسلاید…"
        rows={4}
      />
    </aside>
  )
}

export function PresentBar({ idx, total, onPrev, onNext, onExit, onPresenter }: { idx: number; total: number; onPrev: () => void; onNext: () => void; onExit: () => void; onPresenter: () => void }) {
  const laser = usePresent((s) => s.laser)
  const notes = usePresent((s) => s.notes)
  const toggleLaser = usePresent((s) => s.toggleLaser)
  const toggleNotes = usePresent((s) => s.toggleNotes)
  const [show, setShow] = useState(true)
  const t = useRef(0)

  useEffect(() => {
    const wake = () => {
      setShow(true)
      window.clearTimeout(t.current)
      t.current = window.setTimeout(() => setShow(false), 2800)
    }
    wake()
    window.addEventListener('pointermove', wake)
    window.addEventListener('keydown', wake)
    return () => {
      window.removeEventListener('pointermove', wake)
      window.removeEventListener('keydown', wake)
      window.clearTimeout(t.current)
    }
  }, [])

  return (
    <div className={'present-bar' + (show ? ' show' : '')} role="toolbar" aria-label="ابزار ارائه">
      <button type="button" onClick={onPrev} disabled={idx === 0} aria-label="اسلاید قبلی">
        →
      </button>
      <span className="pb-pos mono">
        {fa(idx + 1)}/{fa(total)}
      </span>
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
