import { CHAPTERS, TOTALS } from '@/content'
import { fa } from '@/lib/format'
import { Badge, Stat } from '@/ui'
import HeroNet from './HeroNet'
import { href } from './router'
import { useStore } from './store'

const LAYERS = [
  { t: 'content', d: 'متن اسلایدها، واژه‌نامه و پرسش‌ها؛ داده‌ی خالص برگرفته از جزوه.' },
  { t: 'core', d: 'منطق خالص و تست‌شده: رمزنگاری با Web Crypto، شبیه‌سازها و موتورهای تصمیم.' },
  { t: 'labs', d: 'رابط هر آزمایشگاه؛ بارگذاری تنبل به‌ازای هر فصل.' },
  { t: 'ui', d: 'سیستم طراحی شیشه‌ای با تم تیره و روشن و پشتیبانی RTL.' },
  { t: 'app', d: 'روتر، استور پیشرفت، جستجوی سراسری و حالت ارائه.' }
]

export default function Home() {
  const visited = useStore((s) => s.visited)
  const best = useStore((s) => s.best)
  const done = Object.keys(visited).length
  return (
    <>
      <section className="hero">
        <HeroNet />
        <div className="hero-in">
          <span className="eyebrow">🛡️ درس مبانی رایانش امن</span>
          <h1>رایانش امن را ببین، دست بزن، بفهم</h1>
          <p>
            جزوهٔ درس به {fa(TOTALS.chapters)} دک اسلاید تبدیل شده و کنار هر مفهوم یک آزمایشگاه زنده است: هش و HMAC واقعی، RSA، TLS، فایروال،
            تزریق SQL و دفاع لایه‌ای پرتال دانشگاه.
          </p>
          <div className="hero-cta">
            <a className="btn primary" href={href('/c/1/0')}>
              شروع از فصل ۱
            </a>
            <a className="btn" href={href('/quiz')}>
              آزمون خودسنجی
            </a>
            <a className="btn ghost" href={href('/glossary')}>
              واژه‌نامه
            </a>
          </div>
        </div>
      </section>
      <div className="stats">
        <Stat label="فصل" value={fa(TOTALS.chapters)} />
        <Stat label="اسلاید" value={fa(TOTALS.slides)} />
        <Stat label="آزمایشگاه زنده" value={fa(TOTALS.labs)} tone="ok" />
        <Stat label="پرسش آزمون" value={fa(TOTALS.quiz)} tone="info" />
        <Stat label="اسلاید دیده‌شده" value={fa(done)} tone="acc" sub={`از ${fa(TOTALS.slides)}`} />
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
                <div className="chnum">{c.icon}</div>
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
      <div className="sec-h">
        <h2>معماری لایه‌ای</h2>
        <span>وابستگی‌ها فقط رو به پایین</span>
      </div>
      <div className="layers">
        {LAYERS.map((l) => (
          <div className="layer" key={l.t}>
            <code className="mono ltr">src/{l.t}</code>
            <p>{l.d}</p>
          </div>
        ))}
      </div>
    </>
  )
}
