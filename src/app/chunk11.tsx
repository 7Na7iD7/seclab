export function PwaToasts() {
  const online = useOnline()
  const [ready, setReady] = useState(false)
  useEffect(() => {
    const on = () => {
      setReady(true)
      window.setTimeout(() => setReady(false), 6000)
    }
    window.addEventListener('seclab-offline-ready', on)
    return () => window.removeEventListener('seclab-offline-ready', on)
  }, [])
  if (!online)
    return (
      <div className="pwa-toast off" role="status">
        <Icon name="wifiOff" size={16} /> آفلاین هستید؛ همهٔ اسلایدها و آزمایشگاه‌ها همچنان کار می‌کنند.
      </div>
    )
  if (ready)
    return (
      <div className="pwa-toast ok" role="status">
        <Icon name="check" size={16} /> آماده برای استفادهٔ آفلاین
      </div>
    )
  return null
}

import { useMemo, useState } from 'react'
import { CHAPTERS, type QuizItem } from '@/content'
import { fa, rnd } from '@/lib/format'
import { Btn, Callout, Select } from '@/ui'
import { useStore } from './store'

type Q = QuizItem & { n: number }

export default function QuizPage({ n0 }: { n0: number }) {
  const [scope, setScope] = useState(n0)
  const [seed, setSeed] = useState(1)
  const [i, setI] = useState(0)
  const [pick, setPick] = useState<number | null>(null)
  const [score, setScore] = useState(0)
  const best = useStore((s) => s.best)
  const setBest = useStore((s) => s.setBest)

  const pool = useMemo<Q[]>(() => {
    const all = CHAPTERS.filter((c) => scope === 0 || c.n === scope).flatMap((c) => c.quiz.map((q) => ({ ...q, n: c.n })))
    const r = rnd(seed * 7919)
    return all
      .map((q) => ({ q, k: r() }))
      .sort((a, b) => a.k - b.k)
      .map((x) => x.q)
  }, [scope, seed])

  const reset = (s = scope) => {
    setScope(s)
    setSeed((x) => x + 1)
    setI(0)
    setPick(null)
    setScore(0)
  }
  const done = i >= pool.length
  const key = 'all' + scope
  const pctScore = pool.length ? Math.round((score / pool.length) * 100) : 0

  return (
    <div className="qz">
      <div className="qz-top">
        <Select
          label="محدوده"
          value={scope}
          onChange={(v) => reset(v)}
          options={[{ v: 0, label: 'همهٔ فصل‌ها' }, ...CHAPTERS.map((c) => ({ v: c.n, label: `فصل ${fa(c.n)}: ${c.title}` }))]}
        />
        {best[key] != null && <span className="mute">بهترین نتیجه: {fa(best[key])}٪</span>}
      </div>
      {pool.length === 0 ? (
        <Callout>برای این محدوده پرسشی وجود ندارد.</Callout>
      ) : done ? (
        <div className="glass" style={{ padding: 28, textAlign: 'center' }}>
          <h2>نتیجه</h2>
          <div className="score-ring" style={{ ['--p' as string]: pctScore }}>
            <span>{fa(pctScore)}٪</span>
          </div>
          <p>
            {fa(score)} پاسخ درست از {fa(pool.length)}
          </p>
          <Btn
            kind="primary"
            onClick={() => {
              setBest(key, pctScore)
              reset()
            }}
          >
            آزمون تازه
          </Btn>
        </div>
      ) : (
        <div className="glass" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="mute">
            پرسش {fa(i + 1)} از {fa(pool.length)} · فصل {fa(pool[i].n)}
          </div>
          <p className="qz-q">{pool[i].q}</p>
          <div className="opts">
            {pool[i].options.map((o, k) => (
              <button
                key={k}
                type="button"
                disabled={pick !== null}
                className={'opt' + (pick !== null ? (k === pool[i].answer ? ' right' : k === pick ? ' wrong' : '') : '')}
                onClick={() => {
                  setPick(k)
                  if (k === pool[i].answer) setScore((s) => s + 1)
                }}
              >
                <i>{fa(k + 1)}</i>
                <span>{o}</span>
              </button>
            ))}
          </div>
          {pick !== null && (
            <>
              <Callout kind={pick === pool[i].answer ? 'tip' : 'warn'} title={pick === pool[i].answer ? 'درست' : 'نادرست'}>
                {pool[i].why}
              </Callout>
              <Btn
                kind="primary"
                onClick={() => {
                  if (i + 1 >= pool.length) setBest(key, Math.round(((score) / pool.length) * 100))
                  setI(i + 1)
                  setPick(null)
                }}
              >
                {i + 1 >= pool.length ? 'نمایش نتیجه' : 'پرسش بعد'}
              </Btn>
            </>
          )}
        </div>
      )}
    </div>
  )
}

import { useEffect, useRef, useState } from 'react'
import { fa } from '@/lib/format'
import { Badge, Btn, Callout, Panel, Row, Seg, Toggle } from '@/ui'
import { Icon } from '@/ui/icons'
import { APP_VERSION, DEVELOPER, usePrefs } from './prefs'
import { useStore } from './store'
import { usePresent } from './present'
import { InstallButton, useOnline } from './Pwa'

const SHORTCUTS: [string, string][] = [
  ['← → / PageUp PageDown / Space', 'اسلاید قبلی و بعدی'],
  ['Home / End', 'اولین و آخرین اسلاید'],
  ['O', 'نمای کلی اسلایدها'],
  ['F', 'حالت ارائهٔ تمام‌صفحه'],
  ['N', 'یادداشت سخنران'],
  ['T', 'شروع و مکث تایمر'],
  ['L', 'اشاره‌گر لیزری'],
  ['P', 'نمای سخنران در پنجرهٔ جدا'],
  ['Ctrl K یا /', 'جست‌وجوی سراسری'],
  ['Esc', 'خروج از حالت ارائه']
]

type Cache = { files: number; bytes: number | null; sw: boolean }

const fmtSize = (b: number) => (b > 1048576 ? `${fa((b / 1048576).toFixed(1))} مگابایت` : `${fa(Math.round(b / 1024))} کیلوبایت`)

export default function SettingsPage() {
  const p = usePrefs()
  const visited = useStore((s) => s.visited)
  const best = useStore((s) => s.best)
  const notes = useStore((s) => s.notes)
  const importData = useStore((s) => s.importData)
  const clear = useStore((s) => s.clear)
  const online = useOnline()
  const fileRef = useRef<HTMLInputElement>(null)
  const [msg, setMsg] = useState<{ kind: 'tip' | 'warn'; text: string } | null>(null)
  const [ask, setAsk] = useState<'progress' | 'notes' | 'all' | 'prefs' | null>(null)
  const [cache, setCache] = useState<Cache>({ files: 0, bytes: null, sw: false })
  const [busy, setBusy] = useState(false)

  const refresh = async () => {
    let files = 0
    let bytes: number | null = null
    let sw = false
    try {
      if ('caches' in window) {
        for (const k of await caches.keys()) files += (await (await caches.open(k)).keys()).length
      }
      if (navigator.storage?.estimate) bytes = (await navigator.storage.estimate()).usage ?? null
      if ('serviceWorker' in navigator) sw = !!(await navigator.serviceWorker.getRegistration())
    } catch {
      void 0
    }
    setCache({ files, bytes, sw })
  }

  useEffect(() => {
    void refresh()
