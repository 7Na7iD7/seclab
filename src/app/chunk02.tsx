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

