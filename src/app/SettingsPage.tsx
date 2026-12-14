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
  }, [])

  const exportData = () => {
    const data = { app: 'seclab', version: APP_VERSION, exportedAt: new Date().toISOString(), visited, best, notes }
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `seclab-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
    setMsg({ kind: 'tip', text: 'فایل پشتیبان ذخیره شد.' })
  }

  const onFile = async (f: File | undefined) => {
    if (!f) return
    try {
      const d = JSON.parse(await f.text()) as { app?: string; visited?: unknown; best?: unknown; notes?: unknown }
      if (d.app !== 'seclab') throw new Error('bad')
      const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x)
      const visitedIn: Record<string, 1> = {}
      const bestIn: Record<string, number> = {}
      const notesIn: Record<string, string> = {}
      if (isObj(d.visited)) for (const k of Object.keys(d.visited)) visitedIn[k] = 1
      if (isObj(d.best)) for (const [k, v] of Object.entries(d.best)) if (typeof v === 'number' && v >= 0 && v <= 100) bestIn[k] = v
      if (isObj(d.notes)) for (const [k, v] of Object.entries(d.notes)) if (typeof v === 'string') notesIn[k] = v.slice(0, 5000)
      importData({ visited: visitedIn, best: bestIn, notes: notesIn })
      setMsg({ kind: 'tip', text: `وارد شد: ${fa(Object.keys(visitedIn).length)} اسلاید دیده‌شده، ${fa(Object.keys(bestIn).length)} نمره و ${fa(Object.keys(notesIn).length)} یادداشت.` })
    } catch {
      setMsg({ kind: 'warn', text: 'این فایل پشتیبان SecLab نیست یا خراب است.' })
    }
    if (fileRef.current) fileRef.current.value = ''
  }

  const updateCache = async () => {
    setBusy(true)
    try {
      const r = await navigator.serviceWorker?.getRegistration()
      await r?.update()
      setMsg({ kind: 'tip', text: online ? 'حافظهٔ آفلاین بررسی و به‌روز شد.' : 'برای به‌روزرسانی باید آنلاین باشید.' })
    } catch {
      setMsg({ kind: 'warn', text: 'به‌روزرسانی انجام نشد.' })
    }
    await refresh()
    setBusy(false)
  }

  const confirm = (what: 'progress' | 'notes' | 'all' | 'prefs') => {
    if (ask !== what) {
      setAsk(what)
      return
    }
    if (what === 'prefs') p.reset()
    else clear(what)
    setAsk(null)
    setMsg({ kind: 'tip', text: 'انجام شد.' })
  }

  const Del = ({ what, label }: { what: 'progress' | 'notes' | 'all' | 'prefs'; label: string }) => (
    <Btn kind={ask === what ? 'danger' : 'default'} onClick={() => confirm(what)}>
      <Icon name="trash" size={14} /> {ask === what ? 'برای تأیید دوباره بزنید' : label}
    </Btn>
  )

  return (
    <div className="settings">
      <header className="set-head">
        <div>
          <h1>تنظیمات</h1>
          <p className="mute">ظاهر، سه‌بعدی، ارائه، داده‌ها و حالت آفلاین. همهٔ تنظیمات فقط در همین مرورگر ذخیره می‌شوند.</p>
        </div>
        <Badge tone="acc">نسخهٔ {fa(APP_VERSION)}</Badge>
      </header>

      {msg && <Callout kind={msg.kind} title={msg.kind === 'warn' ? 'هشدار' : 'انجام شد'}>{msg.text}</Callout>}

      <div className="set-grid">
        <Panel title="ظاهر">
          <div className="set-row">
            <span>تم</span>
            <Seg value={p.themeMode} onChange={p.setThemeMode} options={[{ v: 'auto', label: 'خودکار' }, { v: 'dark', label: 'تیره' }, { v: 'light', label: 'روشن' }]} />
          </div>
          <div className="set-row">
            <span>اندازهٔ متن</span>
            <Seg value={p.fontScale} onChange={p.setFontScale} options={[{ v: 0, label: 'کوچک' }, { v: 1, label: 'متوسط' }, { v: 2, label: 'بزرگ' }]} />
          </div>
          <Toggle label="کاهش حرکت" hint="انیمیشن‌های رابط ساده می‌شود (مناسب برای حساسیت به حرکت)" checked={p.calm} onChange={p.setCalm} />
        </Panel>

        <Panel title="صحنه‌های سه‌بعدی">
          <div className="set-row">
            <span>کیفیت رندر</span>
            <Seg value={p.quality} onChange={p.setQuality} options={[{ v: 'auto', label: 'خودکار' }, { v: 'high', label: 'بالا' }, { v: 'low', label: 'سبک' }]} />
          </div>
          <small className="mute">«خودکار» روی دستگاه‌های بدون شتاب‌دهندهٔ گرافیکی خودش سبک می‌شود. تغییر از دفعهٔ بعد که یک میز کار باز کنید اعمال می‌شود.</small>
          <Toggle label="صدای میز کارها" hint="صدای برخورد، هشدار و تأیید در شبیه‌سازها" checked={p.sound} onChange={p.setSound} />
        </Panel>

        <Panel title="حالت ارائه">
          <div className="set-row">
            <span>زمان پیش‌فرض تایمر</span>
            <Seg
              value={p.limit}
              onChange={(v) => {
                p.setLimit(v)
                usePresent.getState().setLimit(v)
              }}
              options={[5, 10, 15, 20, 30, 45].map((m) => ({ v: m, label: `${fa(m)}` }))}
            />
          </div>
          <small className="mute">بر حسب دقیقه</small>
          <Toggle label="نکات پیشنهادی در یادداشت" hint="نکات برگرفته از متن اسلاید بالای یادداشت شخصی نشان داده شود" checked={p.hints} onChange={p.setHints} />
        </Panel>

        <Panel title="برنامه و حالت آفلاین">
          <Row gap={10}>
            <Badge tone={online ? 'ok' : 'warn'}>{online ? 'آنلاین' : 'آفلاین'}</Badge>
            <Badge tone={cache.sw ? 'ok' : 'mute'}>{cache.sw ? 'ذخیرهٔ آفلاین فعال' : 'ذخیرهٔ آفلاین هنوز فعال نشده'}</Badge>
          </Row>
          <small className="mute">
            {cache.files > 0 ? `${fa(cache.files)} فایل ذخیره شده` : 'پس از اولین بارگذاری کامل، فایل‌ها ذخیره می‌شوند'}
            {cache.bytes !== null ? ` · فضای مصرفی ${fmtSize(cache.bytes)}` : ''}
          </small>
          <Row gap={8}>
            <Btn onClick={updateCache} disabled={busy || !cache.sw}>
              <Icon name="download" size={14} /> به‌روزرسانی حافظهٔ آفلاین
            </Btn>
            <InstallButton />
          </Row>
          <small className="mute">دکمهٔ «نصب برنامه» فقط وقتی مرورگر اجازه دهد و برنامه نصب نشده باشد دیده می‌شود.</small>
        </Panel>
      </div>

      <Panel title="داده‌های من" hint="پیشرفت، نمرهٔ آزمون‌ها و یادداشت‌ها فقط روی همین دستگاه‌اند؛ برای انتقال از فایل پشتیبان استفاده کنید">
        <div className="set-stats">
          <div className="set-stat">
            <b>{fa(Object.keys(visited).length)}</b>
            <span>اسلاید دیده‌شده</span>
          </div>
          <div className="set-stat">
            <b>{fa(Object.keys(best).length)}</b>
            <span>نمرهٔ ثبت‌شده</span>
          </div>
          <div className="set-stat">
            <b>{fa(Object.keys(notes).length)}</b>
            <span>یادداشت</span>
          </div>
        </div>
        <Row gap={8}>
          <Btn kind="primary" onClick={exportData}>
            <Icon name="download" size={14} /> خروجی پشتیبان
          </Btn>
          <Btn onClick={() => fileRef.current?.click()}>
            <Icon name="upload" size={14} /> وارد کردن پشتیبان
          </Btn>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => void onFile(e.target.files?.[0])} />
        </Row>
        <Row gap={8}>
          <Del what="progress" label="پاک‌کردن پیشرفت و نمره‌ها" />
          <Del what="notes" label="پاک‌کردن یادداشت‌ها" />
          <Del what="all" label="پاک‌کردن همهٔ داده‌ها" />
          <Del what="prefs" label="بازگشت تنظیمات به پیش‌فرض" />
        </Row>
      </Panel>

      <Panel title="میان‌برهای صفحه‌کلید">
        <div className="set-keys">
          {SHORTCUTS.map(([k, v]) => (
            <div key={k}>
              <kbd className="mono ltr">{k}</kbd>
              <span>{v}</span>
            </div>
          ))}
        </div>
      </Panel>

      <Panel title="دربارهٔ پروژه">
        <div className="set-about">
          <div>
            <small className="mute">توسعه‌دهنده</small>
            <b className="ltr">{DEVELOPER}</b>
          </div>
          <div>
            <small className="mute">درس</small>
            <b>مبانی رایانش امن</b>
          </div>
          <div>
            <small className="mute">دانشگاه</small>
            <b>دانشگاه آزاد اسلامی واحد سنندج</b>
          </div>
          <div>
            <small className="mute">نسخه</small>
            <b className="mono ltr">{APP_VERSION}</b>
          </div>
        </div>
        <small className="mute">همهٔ شبیه‌سازها آموزشی‌اند و هیچ داده‌ای از مرورگر شما خارج نمی‌شود.</small>
      </Panel>
    </div>
  )
}
