import { IconTile, Icon, CHAPTER_ICONS } from '@/ui/icons'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { chapterByN, type Chapter, type QuizItem, type Slide } from '@/content'
import { fa } from '@/lib/format'
import { useReducedMotion } from '@/hooks'
import { Badge, Btn, Callout, Panel, Table } from '@/ui'
import { LabHost } from './LabHost'
import { deckItems, itemTitle, noteKey, suggestedNotes, type Item } from './deckItems'
import { Laser, NotesPanel, PresentBar, TimerChip, useDeckSync } from './PresentTools'
import { usePresent } from './present'
import { go, href } from './router'
import { useStore } from './store'

function Intro({ ch }: { ch: Chapter }) {
  return (
    <div className="slide one">
      <article className="panel slide-text" style={{ ['--ch' as string]: ch.accent }}>
        <div className="kicker">
          <b>فصل {fa(ch.n)}</b> صفحه‌های {fa(ch.pages[0])} تا {fa(ch.pages[1])} جزوه
        </div>
        <h2>
          <IconTile name={CHAPTER_ICONS[ch.n]} color={ch.accent} size={34} /> {ch.title}
        </h2>
        <p className="lead">{ch.summary}</p>
        <b>پس از این فصل می‌توانیم:</b>
        <ul className="points">
          {ch.objectives.map((o) => (
            <li key={o}>{o}</li>
          ))}
        </ul>
        <div className="chmeta">
          <Badge tone="acc">{fa(ch.slides.length)} اسلاید</Badge>
          <Badge tone="ok">{fa(ch.slides.filter((s) => s.lab).length)} آزمایشگاه زنده</Badge>
          <Badge tone="info">{fa(ch.quiz.length)} پرسش</Badge>
        </div>
      </article>
    </div>
  )
}

function SlideView({ n, s }: { n: number; s: Slide }) {
  const two = !!s.lab
  return (
    <div className={'slide ' + (two ? 'two' : 'one')}>
      <article className="panel slide-text">
        <div className="kicker">
          <b>{s.ref}</b> {s.kicker ?? ''}
          <span className="mute" style={{ marginInlineStart: 'auto' }}>
            صفحهٔ {fa(s.page)} جزوه
          </span>
        </div>
        <h2>{s.title}</h2>
        {s.lead && <p className="lead">{s.lead}</p>}
        {s.points && (
          <ul className="points">
            {s.points.map((p, i) => (
              <li key={i}>{p}</li>
            ))}
          </ul>
        )}
        {s.table && <Table head={s.table.head} rows={s.table.rows} />}
        {s.code && <pre className="codebox">{s.code}</pre>}
        {s.callouts?.map((c, i) => (
          <Callout key={i} kind={c.kind} title={c.title}>
            {c.text}
          </Callout>
        ))}
      </article>
      {two && s.lab && (
        <div className="slide-lab">
          <Panel
            title={
              <span className="lab-head">
                <i className="dot" /> آزمایشگاه: {s.labTitle ?? s.title}
              </span>
            }
          >
            <div className="lab-body">
              <LabHost n={n} labKey={s.lab} />
            </div>
          </Panel>
        </div>
      )}
    </div>
  )
}

function MiniQuiz({ ch }: { ch: Chapter }) {
  const [i, setI] = useState(0)
  const [pick, setPick] = useState<number | null>(null)
  const [score, setScore] = useState(0)
  const setBest = useStore((s) => s.setBest)
  const items: QuizItem[] = ch.quiz
  const done = i >= items.length
  useEffect(() => {
    if (done && items.length) setBest('c' + ch.n, Math.round((score / items.length) * 100))
  }, [done, items.length, score, ch.n, setBest])
  if (!items.length) return <Callout>برای این فصل پرسشی ثبت نشده است.</Callout>
  if (done)
    return (
      <div className="slide one">
        <article className="panel slide-text">
          <h2>نتیجهٔ مرور فصل {fa(ch.n)}</h2>
          <div className="score-ring" style={{ ['--p' as string]: (score / items.length) * 100 }}>
            <span>
              {fa(score)}/{fa(items.length)}
            </span>
          </div>
          <div className="chmeta" style={{ justifyContent: 'center' }}>
            <Btn
              onClick={() => {
                setI(0)
                setScore(0)
                setPick(null)
              }}
            >
              تکرار
            </Btn>
            {ch.n < 12 && (
              <Btn kind="primary" onClick={() => go(`/c/${ch.n + 1}/0`)}>
                فصل بعد
              </Btn>
            )}
          </div>
        </article>
      </div>
    )
  const q = items[i]
  return (
    <div className="slide one">
      <article className="panel slide-text">
        <div className="kicker">
          <b>
            {fa(i + 1)}/{fa(items.length)}
          </b>{' '}
          مرور فصل {fa(ch.n)}
        </div>
        <p className="qz-q">{q.q}</p>
        <div className="opts">
          {q.options.map((o, k) => (
            <button
              key={k}
              type="button"
              disabled={pick !== null}
              className={'opt' + (pick !== null ? (k === q.answer ? ' right' : k === pick ? ' wrong' : '') : '')}
              onClick={() => {
                setPick(k)
                if (k === q.answer) setScore((s) => s + 1)
              }}
            >
              <i>{fa(k + 1)}</i>
              <span>{o}</span>
            </button>
          ))}
        </div>
        {pick !== null && (
          <>
            <Callout kind={pick === q.answer ? 'tip' : 'warn'} title={pick === q.answer ? 'درست' : 'نادرست'}>
              {q.why}
            </Callout>
            <Btn
              kind="primary"
              onClick={() => {
                setI(i + 1)
                setPick(null)
              }}
            >
              {i + 1 === items.length ? 'نتیجه' : 'پرسش بعد'}
            </Btn>
          </>
        )}
      </article>
    </div>
  )
}

export default function DeckPage({ n, i }: { n: number; i: number }) {
  const ch = chapterByN(n)
  const visited = useStore((s) => s.visited)
  const visit = useStore((s) => s.visit)
  const focus = useStore((s) => s.focus)
  const setFocus = useStore((s) => s.setFocus)
  const [over, setOver] = useState(false)
  const calm = useReducedMotion()
  const notesOn = usePresent((p) => p.notes)
  const laserOn = usePresent((p) => p.laser)
  const dir = useRef(1)
  const prev = useRef(i)

  const items = useMemo<Item[]>(() => (ch ? deckItems(ch) : []), [ch])
  const last = items.length - 1
  const idx = Math.min(Math.max(0, i), last)
  if (prev.current !== idx) {
    dir.current = idx > prev.current ? 1 : -1
    prev.current = idx
  }

  useDeckSync('c', n, idx)

  const to = useCallback((k: number) => go(`/c/${n}/${Math.min(last, Math.max(0, k))}`), [n, last])

  useEffect(() => {
    const it = items[idx]
    if (it?.kind === 'slide') visit(`${n}.${it.s.id}`)
  }, [idx, items, n, visit])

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
      } else if (e.key === 'Home') to(0)
      else if (e.key === 'End') to(last)
      else if (e.key.toLowerCase() === 'o') setOver((v) => !v)
      else if (e.key.toLowerCase() === 'f') toggleFocus()
      else if (e.key.toLowerCase() === 'n') usePresent.getState().toggleNotes()
      else if (e.key.toLowerCase() === 'l') usePresent.getState().toggleLaser()
      else if (e.key.toLowerCase() === 't') {
        const t = usePresent.getState()
        if (t.running) t.pause()
        else t.start()
      } else if (e.key.toLowerCase() === 'p') openPresenter()
    }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  })

  useEffect(() => {
    document.body.classList.toggle('focus-mode', focus)
    return () => document.body.classList.remove('focus-mode')
  }, [focus])

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [idx, n])

  const openPresenter = () => {
    window.open(href(`/presenter/${n}/${idx}`), 'seclab-presenter', 'width=1180,height=760')
  }

  const toggleFocus = () => {
    const next = !useStore.getState().focus
    setFocus(next)
    try {
      if (next) void document.documentElement.requestFullscreen?.()
      else if (document.fullscreenElement) void document.exitFullscreen()
    } catch {
      return
    }
  }

  if (!ch) return <div className="glass" style={{ padding: 30 }}>فصل پیدا نشد. <a href={href('/')}>بازگشت</a></div>

  const seen = ch.slides.filter((s) => visited[`${n}.${s.id}`]).length
  const cur = items[idx]
  const motionProps = calm
    ? {}
    : {
        initial: { opacity: 0, x: -28 * dir.current },
        animate: { opacity: 1, x: 0 },
        exit: { opacity: 0, x: 28 * dir.current },
        transition: { duration: 0.22 }
      }

  return (
    <div className={'deck' + (focus ? ' full' : '')} style={{ ['--ch' as string]: ch.accent, ['--acc' as string]: ch.accent, ['--acc2' as string]: `color-mix(in srgb, ${ch.accent} 55%, #8b7cff)`, ['--acc-s' as string]: `color-mix(in srgb, ${ch.accent} 14%, transparent)` }}>
      {!focus && (
        <nav className="panel rail" aria-label="اسلایدهای فصل">
          <h4>
            <IconTile name={CHAPTER_ICONS[ch.n]} color={ch.accent} size={30} /> فصل {fa(ch.n)}
          </h4>
          <button type="button" className={idx === 0 ? 'on' : ''} onClick={() => to(0)}>
            <span className="rn">•</span>
            <span>مقدمه و اهداف</span>
          </button>
          {ch.slides.map((s, k) => (
            <button key={s.id} type="button" className={idx === k + 1 ? 'on' : ''} onClick={() => to(k + 1)}>
              <span className="rn">{s.ref}</span>
              <span>{s.title}</span>
              {visited[`${n}.${s.id}`] && <span className="tick"><Icon name="check" size={13} stroke={2.4} /></span>}
            </button>
          ))}
          <button type="button" className={idx === last ? 'on' : ''} onClick={() => to(last)}>
            <span className="rn">؟</span>
            <span>مرور فصل</span>
          </button>
        </nav>
      )}
      <div className="stage">
        <span className="deck-wm" aria-hidden>
          <Icon name={CHAPTER_ICONS[ch.n]} size={460} stroke={0.5} />
        </span>
        <div className="stage-top">
          <div className="crumb">
            <a href={href('/')}>خانه</a>
            <span>/</span>
            <b style={{ color: 'var(--ink)' }}>
              <IconTile name={CHAPTER_ICONS[ch.n]} color={ch.accent} size={34} /> {ch.title}
            </b>
          </div>
          <div className="progress" aria-label="پیشرفت فصل">
            <i style={{ width: (seen / Math.max(1, ch.slides.length)) * 100 + '%' }} />
          </div>
          <Btn small onClick={() => setOver((v) => !v)} active={over} title="نمای کلی (O)">
            <Icon name="grid" size={14} /> نمای کلی
          </Btn>
          <TimerChip />
          <Btn small onClick={() => usePresent.getState().toggleNotes()} active={notesOn} title="یادداشت سخنران (N)">
            <Icon name="note" size={14} /> یادداشت
          </Btn>
          <Btn small onClick={() => usePresent.getState().toggleLaser()} active={laserOn} title="اشاره‌گر لیزری (L)">
            <Icon name="pointer" size={14} /> لیزر
          </Btn>
          <Btn small onClick={openPresenter} title="نمای سخنران در پنجرهٔ جدا (P)">
            <Icon name="external" size={14} /> نمای سخنران
          </Btn>
          <Btn small onClick={toggleFocus} active={focus} title="حالت ارائهٔ تمام‌صفحه (F)">
            <Icon name="present" size={14} /> ارائه
          </Btn>
        </div>
        {over ? (
          <div className="overview">
            {items.map((it, k) => (
              <button
                key={k}
                type="button"
                className={'ov' + (k === idx ? ' on' : '')}
                onClick={() => {
                  setOver(false)
                  to(k)
                }}
              >
                <small>{it.kind === 'slide' ? it.s.ref : it.kind === 'intro' ? 'مقدمه' : 'مرور'}</small>
                <b>{it.kind === 'slide' ? it.s.title : it.kind === 'intro' ? ch.title : 'پرسش‌های مرور فصل'}</b>
                {it.kind === 'slide' && it.s.lab && <Badge tone="ok">آزمایشگاه</Badge>}
              </button>
            ))}
          </div>
        ) : (
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={idx} {...motionProps}>
              {cur.kind === 'intro' && <Intro ch={ch} />}
              {cur.kind === 'slide' && <SlideView n={n} s={cur.s} />}
              {cur.kind === 'quiz' && <MiniQuiz ch={ch} />}
            </motion.div>
          </AnimatePresence>
        )}
        <div className="slide-nav" hidden={focus}>
          <Btn onClick={() => to(idx - 1)} disabled={idx === 0}>
            → قبلی
          </Btn>
          <div className="dots">
            {items.map((_, k) => (
              <button
                key={k}
                type="button"
                aria-label={`اسلاید ${fa(k + 1)}`}
                className={(k === idx ? 'on ' : '') + (k === 0 || k === last || (items[k].kind === 'slide' && visited[`${n}.${(items[k] as { s: Slide }).s.id}`]) ? 'seen' : '')}
                onClick={() => to(k)}
              />
            ))}
          </div>
          <span className="sp" />
          <span className="mute">
            {fa(idx + 1)} از {fa(items.length)}
          </span>
          <Btn kind="primary" onClick={() => to(idx + 1)} disabled={idx === last}>
            بعدی ←
          </Btn>
        </div>
      </div>
      <NotesPanel id={noteKey(n, cur)} suggested={suggestedNotes(ch, cur)} title={itemTitle(ch, cur)} />
      {focus && <PresentBar idx={idx} total={items.length} onPrev={() => to(idx - 1)} onNext={() => to(idx + 1)} onExit={toggleFocus} onPresenter={openPresenter} />}
      <Laser />
    </div>
  )
}
