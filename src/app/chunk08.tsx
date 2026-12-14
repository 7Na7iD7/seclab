export default function LabIndex() {
  const ready = BENCHES.filter((b) => b.load).length
  return (
    <div className="lab-index">
      <section className="lab-hero">
        <IconTile name="flask" color="#3ddc97" size={56} />
        <div>
          <h1>آزمایشگاه‌های تخصصی</h1>
          <p>
            برای هر درسنامه یک میز کار واقعی: چیزی می‌سازید، شبیه‌ساز اجرا می‌شود و نتیجه را در صحنهٔ سه‌بعدی می‌بینید.
          </p>
        </div>
        <div className="lab-count">
          <b>{fa(ready)}</b>
          <span>از {fa(BENCHES.length)} میز کار آماده</span>
        </div>
      </section>
      <div className="lab-cards">
        {BENCHES.map((b) => {
          const c = accent(b.chapters)
          const body = (
            <>
              <div className="lc-top">
                <IconTile name={BENCH_ICONS[b.id] ?? 'flask'} color={c} size={52} />
                <span className="lc-phase">فاز {fa(b.phase)}: {PHASES[b.phase].replace(/^\S+ \S+ /, '')}</span>
                <span className={'lc-state' + (b.load ? ' ok' : '')}>{b.load ? 'آماده' : 'به‌زودی'}</span>
              </div>
              <h3>{b.title}</h3>
              <p>{b.subtitle}</p>
              <div className="lc-foot">
                <div className="tags">
                  {b.tags.map((t) => (
                    <span key={t} className="chip">
                      {t}
                    </span>
                  ))}
                </div>
                <span className="lc-ch">درسنامه {b.chapters.map(fa).join(' و ')}</span>
                {b.load && (
                  <span className="lc-go">
                    <Icon name="arrowL" size={18} />
                  </span>
                )}
              </div>
            </>
          )
          return b.load ? (
            <a key={b.id} className="lab-card ready" href={href('/lab/' + b.id)} style={{ ['--c' as string]: c }}>
              {body}
            </a>
          ) : (
            <div key={b.id} className="lab-card soon" aria-disabled style={{ ['--c' as string]: c }}>
              {body}
            </div>
          )
        })}
      </div>
    </div>
  )
}

import { useEffect, useMemo, useRef, useState } from 'react'
import { CHAPTERS } from '@/content'
import { GLOSSARY } from '@/content/glossary'
import { norm } from '@/lib/search'
import { fa } from '@/lib/format'
import { BENCHES } from '@/workbench/registry'
import { go } from './router'
import { useStore } from './store'

type Item = { label: string; sub: string; hay: string; to: string }

export default function Palette() {
  const open = useStore((s) => s.palette)
  const setOpen = useStore((s) => s.setPalette)
  const [q, setQ] = useState('')
  const [idx, setIdx] = useState(0)
  const inp = useRef<HTMLInputElement>(null)

  const items = useMemo<Item[]>(() => {
    const out: Item[] = []
    for (const c of CHAPTERS) {
      out.push({ label: `فصل ${fa(c.n)}: ${c.title}`, sub: 'فصل', hay: norm(c.title + ' ' + c.subtitle), to: `/c/${c.n}/0` })
      c.slides.forEach((s, i) =>
        out.push({
          label: `${s.ref} ${s.title}`,
          sub: `فصل ${fa(c.n)}`,
          hay: norm([s.title, s.lead, ...(s.points ?? [])].join(' ')),
          to: `/c/${c.n}/${i + 1}`
        })
      )
    }
    for (const g of GLOSSARY) out.push({ label: g.t, sub: 'واژه‌نامه', hay: norm(g.t + ' ' + g.full + ' ' + g.d), to: `/glossary/${encodeURIComponent(g.t)}` })
    for (const b of BENCHES.filter((x) => x.load)) out.push({ label: b.title, sub: 'آزمایشگاه', hay: norm(b.title + ' ' + b.subtitle + ' ' + b.tags.join(' ')), to: `/lab/${b.id}` })
    out.push({ label: 'آزمایشگاه‌ها', sub: 'صفحه', hay: 'آزمایشگاه lab workbench', to: '/lab' })
    out.push({ label: 'آزمون', sub: 'صفحه', hay: 'آزمون quiz', to: '/quiz' }, { label: 'خانه', sub: 'صفحه', hay: 'خانه home', to: '/' })
    return out
  }, [])

  const res = useMemo(() => {
    const k = norm(q.trim())
    if (!k) return items.slice(0, 12)
    return items.filter((i) => i.hay.includes(k) || norm(i.label).includes(k)).slice(0, 30)
  }, [items, q])

  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const typing = /INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement)?.tagName ?? '')
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setOpen(!useStore.getState().palette)
      } else if (e.key === '/' && !typing) {
        e.preventDefault()
        setOpen(true)
      } else if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [setOpen])

  useEffect(() => {
    if (open) {
      setQ('')
      setIdx(0)
      setTimeout(() => inp.current?.focus(), 30)
    }
  }, [open])

  if (!open) return null
  const choose = (i: Item) => {
    setOpen(false)
    go(i.to)
  }
  return (
    <div className="pal-back" onMouseDown={() => setOpen(false)}>
      <div className="glass pal" role="dialog" aria-label="جستجو" onMouseDown={(e) => e.stopPropagation()}>
        <input
          ref={inp}
          value={q}
          placeholder="جستجو در اسلایدها و واژه‌نامه…"
          onChange={(e) => {
            setQ(e.target.value)
            setIdx(0)
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault()
              setIdx((i) => Math.min(res.length - 1, i + 1))
            } else if (e.key === 'ArrowUp') {
              e.preventDefault()
              setIdx((i) => Math.max(0, i - 1))
            } else if (e.key === 'Enter' && res[idx]) choose(res[idx])
          }}
        />
        {res.length === 0 ? (
          <div className="pal-empty">نتیجه‌ای پیدا نشد</div>
        ) : (
          <ul>
            {res.map((r, i) => (
              <li key={r.to + r.label}>
                <button type="button" className={i === idx ? 'on' : ''} onMouseEnter={() => setIdx(i)} onClick={() => choose(r)}>
                  {r.label}
                  <small>{r.sub}</small>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

import { useEffect, useRef, useState } from 'react'
import { Icon } from '@/ui/icons'
import { fa } from '@/lib/format'
import { go } from './router'
import { useStore } from './store'
import { fmtClock, useElapsed, usePresent } from './present'
import { usePrefs } from './prefs'

const LIMITS = [5, 10, 15, 20, 30, 45, 60]

let hello = false

