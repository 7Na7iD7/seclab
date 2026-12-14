    return () => {
      cancelAnimationFrame(id)
      ro.disconnect()
      io.disconnect()
      host?.removeEventListener('pointermove', move)
      host?.removeEventListener('pointerleave', leave)
      scene.traverse((o) => {
        const m = o as THREE.Mesh
        m.geometry?.dispose?.()
        const mat = m.material as THREE.Material | THREE.Material[] | undefined
        if (Array.isArray(mat)) mat.forEach((x) => x.dispose())
        else mat?.dispose?.()
      })
      pm.dispose()
      renderer.dispose()
    }
  }, [dark])

  return (
    <>
      <canvas key={String(dark)} ref={ref} aria-hidden />
      <div className="hero-tags" aria-hidden>
        {ROLES.map((r) => (
          <span key={r.id} ref={(el) => (tags.current[r.id] = el)} className="htag" style={{ ['--c' as string]: r.color }}>
            <i />
            <b>{r.name}</b>
            <small>{r.role}</small>
          </span>
        ))}
      </div>
    </>
  )
}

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
            آزمایشگاه <em>رایانش امن</em>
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

import { Component, lazy, Suspense, type ComponentType, type ReactNode } from 'react'
import { loaders } from '@/labs/registry'

const cache = new Map<string, ReturnType<typeof lazy<ComponentType>>>()

const Missing = () => <div className="lab-err">این آزمایشگاه هنوز آماده نیست.</div>

const pick = (n: number, key: string) => {
  const id = n + ':' + key
  let c = cache.get(id)
  if (!c) {
    c = lazy(async () => {
      const m = await loaders[n]()
      return { default: m.labs[key] ?? Missing }
    })
    cache.set(id, c)
  }
  return c
}

class Boundary extends Component<{ children: ReactNode }, { err: boolean }> {
  state = { err: false }
  static getDerivedStateFromError() {
    return { err: true }
  }
  render() {
    return this.state.err ? <div className="lab-err">خطایی در بارگذاری آزمایشگاه رخ داد. صفحه را دوباره باز کنید.</div> : this.props.children
  }
}

export function LabHost({ n, labKey }: { n: number; labKey: string }) {
  const C = pick(n, labKey)
  return (
    <Boundary>
      <Suspense fallback={<div className="lab-load">در حال بارگذاری آزمایشگاه…</div>}>
        <C />
      </Suspense>
    </Boundary>
  )
}

import { fa } from '@/lib/format'
import { CHAPTERS } from '@/content'
import { Icon, IconTile, BENCH_ICONS } from '@/ui/icons'
import { BENCHES, PHASES } from '@/workbench/registry'
import { href } from './router'

const accent = (chs: number[]) => CHAPTERS.find((c) => c.n === chs[0])?.accent ?? '#5ee1ff'

