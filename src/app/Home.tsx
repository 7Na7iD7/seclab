import { lazy, Suspense } from 'react'
import { Icon, IconTile, CHAPTER_ICONS } from '@/ui/icons'
import { CHAPTERS, TOTALS } from '@/content'
import { fa } from '@/lib/format'
import { Badge, Stat } from '@/ui'
import { href } from './router'
import { useStore } from './store'

const HeroNet = lazy(() => import('./HeroNet'))

const CHIPS = ['HMAC', 'RSA', 'TLS 1.3', 'SQL Injection', 'Firewall', 'RBAC', 'SIEM']

export default function Home() {
  const visited = useStore((s) => s.visited)
  const best = useStore((s) => s.best)
  const done = Object.keys(visited).length
  return (
    <>
      <section className="hero">
        <div className="hero-bg" aria-hidden>
          <i />
          <i />
          <i />
        </div>
        <Suspense fallback={null}>
          <HeroNet />
        </Suspense>
        <div className="hero-in">
          <span className="eyebrow">
            <i className="dot" />
            <Icon name="shieldCheck" size={15} />
            درس مبانی رایانش امن
          </span>
          <h1>
            حمله را <em>ببین</em>، دفاع را بساز
          </h1>
          <p>
            جزوهٔ درس به {fa(TOTALS.chapters)} دک اسلاید تبدیل شده و کنار هر مفهوم یک آزمایشگاه زنده است: هش و HMAC واقعی، RSA، TLS، فایروال،
            تزریق SQL و دفاع لایه‌ای پرتال دانشگاه.
          </p>
          <div className="hero-chips" aria-hidden>
            {CHIPS.map((c) => (
              <span key={c} className="mono ltr">
                {c}
              </span>
            ))}
          </div>
          <div className="hero-cta">
            <a className="btn primary lg" href={href('/c/1/0')}>
              شروع از فصل ۱
            </a>
            <a className="btn lg" href={href('/quiz')}>
              آزمون خودسنجی
            </a>
            <a className="btn ghost lg" href={href('/glossary')}>
              واژه‌نامه
            </a>
          </div>
        </div>
      </section>
      <div className="stats">
        <Stat label={<><Icon name="book" size={15} style={{ color: '#5ee1ff' }} /> فصل</>} value={fa(TOTALS.chapters)} />
        <Stat label={<><Icon name="layers" size={15} style={{ color: '#8b7cff' }} /> اسلاید</>} value={fa(TOTALS.slides)} />
        <Stat label={<><Icon name="flask" size={15} style={{ color: '#3ddc97' }} /> آزمایشگاه زنده</>} value={fa(TOTALS.labs)} tone="ok" />
        <Stat label={<><Icon name="quiz" size={15} style={{ color: '#ffb84d' }} /> پرسش آزمون</>} value={fa(TOTALS.quiz)} tone="info" />
        <Stat label={<><Icon name="check" size={15} style={{ color: '#5aa9ff' }} /> اسلاید دیده‌شده</>} value={fa(done)} tone="acc" sub={`از ${fa(TOTALS.slides)}`} />
      </div>
      <div className="sec-h">
        <h2>نقشهٔ درسنامه‌ها</h2>
        <span>هر کارت یک فصل جزوه است</span>
      </div>
      <div className="chgrid">
        {CHAPTERS.map((c) => {
          const seen = c.slides.filter((s) => visited[`${c.n}.${s.id}`]).length
          return (
            <a key={c.n} className="chcard" href={href(`/c/${c.n}/0`)} style={{ ['--ch' as string]: c.accent }}>
              <div className="chtop">
                <IconTile name={CHAPTER_ICONS[c.n]} color={c.accent} size={46} />
                <div>
                  <small className="mute">درسنامهٔ {fa(c.n)}</small>
                  <h3>{c.title}</h3>
                </div>
              </div>
              <p>{c.summary}</p>
              <div className="chmeta">
                <Badge tone="acc">{fa(c.slides.length)} اسلاید</Badge>
                <Badge tone="ok">{fa(c.slides.filter((s) => s.lab).length)} آزمایشگاه</Badge>
                {seen > 0 && <Badge tone="info">{fa(seen)} دیده‌شده</Badge>}
                {best['c' + c.n] != null && <Badge tone="warn">بهترین: {fa(best['c' + c.n])}٪</Badge>}
              </div>
            </a>
          )
        })}
      </div>
    </>
  )
}
