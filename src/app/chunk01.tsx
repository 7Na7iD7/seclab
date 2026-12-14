import { lazy, Suspense, useEffect, useMemo } from 'react'
import Home from './Home'
import Palette from './Palette'
import { href, parse, useHash } from './router'
import { useStore } from './store'
import { DEVELOPER, usePrefs } from './prefs'
import { Icon } from '@/ui/icons'
import { InstallButton, PwaToasts } from './Pwa'

const DeckPage = lazy(() => import('./DeckPage'))
const GlossaryPage = lazy(() => import('./GlossaryPage'))
const QuizPage = lazy(() => import('./QuizPage'))
const LabIndex = lazy(() => import('./LabIndex'))
const BenchPage = lazy(() => import('./BenchPage'))
const Presenter = lazy(() => import('./Presenter'))
const SettingsPage = lazy(() => import('./SettingsPage'))

const Logo = () => (
  <svg viewBox="0 0 64 64" aria-hidden>
    <defs>
      <linearGradient id="lg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#5ee1ff" />
        <stop offset="1" stopColor="#8b7cff" />
      </linearGradient>
    </defs>
    <path d="M32 8 52 16v16c0 12-8 20-20 24C20 52 12 44 12 32V16z" fill="none" stroke="url(#lg)" strokeWidth="4" strokeLinejoin="round" />
    <rect x="24" y="29" width="16" height="12" rx="3" fill="url(#lg)" />
    <path d="M27 29v-4a5 5 0 0 1 10 0v4" fill="none" stroke="url(#lg)" strokeWidth="3" />
  </svg>
)

export default function App() {
  const hash = useHash()
  const route = useMemo(() => parse(hash), [hash])
  const theme = useStore((s) => s.theme)
  const setTheme = useStore((s) => s.setTheme)
  const setPalette = useStore((s) => s.setPalette)
  const focus = useStore((s) => s.focus)
  const themeMode = usePrefs((s) => s.themeMode)
  const fontScale = usePrefs((s) => s.fontScale)
  const calm = usePrefs((s) => s.calm)

  useEffect(() => {
    if (themeMode !== 'auto') {
      setTheme(themeMode)
      return
    }
    if (typeof matchMedia !== 'function') return
    const mq = matchMedia('(prefers-color-scheme: light)')
    const apply = () => setTheme(mq.matches ? 'light' : 'dark')
    apply()
    mq.addEventListener('change', apply)
    return () => mq.removeEventListener('change', apply)
  }, [themeMode, setTheme])

  useEffect(() => {
    document.documentElement.dataset.fs = String(fontScale)
    document.documentElement.dataset.calm = calm ? '1' : '0'
  }, [fontScale, calm])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#090a0e' : '#f4f5f9')
  }, [theme])

  useEffect(() => {
    const on = () => {
      if (!document.fullscreenElement && useStore.getState().focus) useStore.getState().setFocus(false)
    }
    document.addEventListener('fullscreenchange', on)
    return () => document.removeEventListener('fullscreenchange', on)
  }, [])

  let page
  switch (route.name) {
    case 'chapter':
      page = <DeckPage key={route.n} n={route.n} i={route.i} />
      break
    case 'presenter':
      page = <Presenter key={route.n} n={route.n} i={route.i} />
      break
    case 'settings':
      page = <SettingsPage />
      break
    case 'glossary':
      page = <GlossaryPage q0={route.q} />
      break
    case 'lab':
      page = route.id ? <BenchPage key={route.id} id={route.id} /> : <LabIndex />
      break
    case 'quiz':
      page = <QuizPage key={route.n} n0={route.n} />
      break
    default:
      page = <Home />
  }

  return (
    <div className="shell">
      <div className="aurora" aria-hidden>
        <i />
        <i />
        <i />
      </div>
      {!focus && route.name !== 'presenter' && (
        <header className="top">
          <a className="brand" href={href('/')}>
            <Logo />
            <span>
              SECLAB
              <small>آزمایشگاه رایانش امن</small>
            </span>
          </a>
          <nav className="nav" aria-label="ناوبری اصلی">
            <a href={href('/')} className={route.name === 'home' ? 'on' : ''}>
              <Icon name="home" size={16} />
              خانه
            </a>
            <a href={href('/c/1/0')} className={route.name === 'chapter' ? 'on' : ''}>
              <Icon name="book" size={16} />
              فصل‌ها
            </a>
            <a href={href('/lab')} className={route.name === 'lab' ? 'on' : ''}>
              <Icon name="flask" size={16} />
              آزمایشگاه
            </a>
            <a href={href('/glossary')} className={route.name === 'glossary' ? 'on' : ''}>
              <Icon name="layers" size={16} />
              واژه‌نامه
            </a>
            <a href={href('/quiz')} className={route.name === 'quiz' ? 'on' : ''}>
              <Icon name="quiz" size={16} />
              آزمون
            </a>
          </nav>
          <div className="top-end">
            <InstallButton />
            <button type="button" className="search-btn" onClick={() => setPalette(true)}>
              <Icon name="search" size={16} /> <span>جستجو</span>
              <kbd>Ctrl K</kbd>
            </button>
            <button
              type="button"
              className="icon-btn"
              aria-label="تغییر تم"
              onClick={() => usePrefs.getState().setThemeMode(theme === 'dark' ? 'light' : 'dark')}
            >
              <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={18} />
            </button>
            <a className={'icon-btn' + (route.name === 'settings' ? ' on' : '')} href={href('/settings')} aria-label="تنظیمات" title="تنظیمات">
              <Icon name="gear" size={18} />
            </a>
          </div>
        </header>
      )}
      <main className="page">
        <Suspense fallback={<div className="lab-load">در حال بارگذاری…</div>}>{page}</Suspense>
      </main>
      {!focus && route.name !== 'presenter' && (
        <footer className="foot">برگرفته از جزوهٔ «مبانی رایانش امن» · همهٔ شبیه‌سازها آموزشی‌اند و هیچ داده‌ای از مرورگر خارج نمی‌شود · توسعه‌دهنده: <b className="ltr">{DEVELOPER}</b></footer>
      )}
      <Palette />
      <PwaToasts />
    </div>
  )
}

import { lazy, Suspense, useMemo } from 'react'
import { Callout } from '@/ui'
import { benchById } from '@/workbench/registry'
import { CHAPTERS } from '@/content'
import { IconTile, BENCH_ICONS } from '@/ui/icons'
import { href } from './router'

export default function BenchPage({ id }: { id: string }) {
  const bench = benchById(id)
  const Comp = useMemo(() => (bench?.load ? lazy(bench.load) : null), [bench])
  if (!bench || !Comp) return <Callout kind="warn">این آزمایشگاه هنوز آماده نیست. <a href={href('/lab')}>بازگشت به فهرست</a></Callout>
  const c = CHAPTERS.find((x) => x.n === bench.chapters[0])?.accent ?? '#5ee1ff'
  return (
    <div className="bench-page" style={{ ['--acc' as string]: c, ['--acc2' as string]: `color-mix(in srgb, ${c} 55%, #8b7cff)`, ['--acc-s' as string]: `color-mix(in srgb, ${c} 14%, transparent)` }}>
      <nav className="crumbs" aria-label="مسیر">
        <a href={href('/')}>خانه</a>
        <span>/</span>
        <a href={href('/lab')}>آزمایشگاه</a>
        <span>/</span>
        <b>
          <IconTile name={BENCH_ICONS[bench.id] ?? 'flask'} color={c} size={26} /> {bench.title}
        </b>
      </nav>
      <Suspense fallback={<div className="lab-load">در حال بارگذاری میز کار…</div>}>
        <Comp />
      </Suspense>
    </div>
  )
}

