          const f = (t * 1.6 + k / beads.length) % 1
          m.position.lerpVectors(a, b, f)
          m.position.y += Math.sin(f * Math.PI * 4 + k) * 0.08
        })
      }
      rackDev.update(t, { hit: false, sel: false, busy: hasTarget ? 1 : 0.1, alert: false })
      stage.bloom.strength = 0.55
    })
    return () => {
      off()
      stage.dispose()
    }
  }, [sig, props.dark])

  return <div ref={host} className="bn-3d bn-3d-wide" data-testid="vault3d" />
}

import { useEffect, useMemo, useRef, useState } from 'react'
import { FACTORS, POWER, SCHEMES, STAFF, THREATS, crack, mfaBlocks, rateFor, type Power, type Scheme, type Setup } from '@/core/vault'
import { entropyBits, policyChecks } from '@/core/c07-auth'
import { timePbkdf2, timeSha256 } from '@/core/c06-kdf'
import { fa, humanTime } from '@/lib/format'
import { Badge, Btn, Callout, Field, Meter, Panel, Row, Seg, Slider, Stat } from '@/ui'
import '../bench.css'
import '../../labs/kit/kit.css'
import Vault3D from './Vault3D'

const MAXLOG = 11
const toSeconds = (v: number) => (v <= 0 ? 0 : Math.pow(10, v))

export default function PasswordBench() {
  const [setup, setSetup] = useState<Setup>({ scheme: 'salted', iterations: 100000, cost: 12, power: 'gpu' })
  const [logT, setLogT] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [view, setView] = useState<'iso' | 'top' | 'side'>('iso')
  const [mine, setMine] = useState('Sanandaj1402')
  const [bench, setBench] = useState<{ sha: number; kdf: number } | null>(null)
  const [dark, setDark] = useState(() => document.documentElement.dataset.theme !== 'light')
  const raf = useRef(0)

  useEffect(() => {
    const ob = new MutationObserver(() => setDark(document.documentElement.dataset.theme !== 'light'))
    ob.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    return () => ob.disconnect()
  }, [])

  useEffect(() => {
    let live = true
    ;(async () => {
      const sha = await timeSha256('benchmark', 2000)
      const kdf = await timePbkdf2('benchmark', 20000)
      if (live) setBench({ sha, kdf })
    })()
    return () => {
      live = false
    }
  }, [])

  useEffect(() => {
    if (!playing) return
    let last = performance.now()
    const step = (now: number) => {
      const dt = (now - last) / 1000
      last = now
      setLogT((v) => {
        const n = v + dt * 1.3
        if (n >= MAXLOG) {
          setPlaying(false)
          return MAXLOG
        }
        return n
      })
      raf.current = requestAnimationFrame(step)
    }
    raf.current = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf.current)
  }, [playing])

  const results = useMemo(() => STAFF.map((s) => ({ ...s, r: crack(s.pw, setup) })), [setup])
  const elapsed = toSeconds(logT)
  const done = results.filter((x) => x.r.seconds <= elapsed).length
  const mineRes = useMemo(() => (['plain', 'sha', 'salted', 'pbkdf2', 'slow'] as Scheme[]).map((s) => ({ s, r: crack(mine, { ...setup, scheme: s }) })), [mine, setup])
  const checks = useMemo(() => policyChecks(mine, 'navid'), [mine])
  const rate = rateFor(setup)

  return (
    <div className="bn">
      <Panel title="میز کار گذرواژه و احراز هویت" hint="درسنامهٔ ۶ و ۷: نشت پایگاه داده، هزینهٔ حدس و چندعاملی" actions={<Badge tone={done ? 'bad' : 'ok'}>{fa(done)} از {fa(STAFF.length)} حساب شکسته شد</Badge>}>
        <div className="bn-bar">
          <Seg value={setup.scheme} onChange={(v) => setSetup({ ...setup, scheme: v })} label="روش ذخیره" options={SCHEMES.map((s) => ({ v: s.id, label: s.label }))} />
          <Seg value={setup.power} onChange={(v: Power) => setSetup({ ...setup, power: v })} label="توان مهاجم" options={(Object.keys(POWER) as Power[]).map((k) => ({ v: k, label: POWER[k].label }))} />
        </div>
        <p className="bn-note">{SCHEMES.find((s) => s.id === setup.scheme)?.note}</p>
        {setup.scheme === 'pbkdf2' && <Slider label="تعداد تکرار" value={Math.log10(setup.iterations)} min={2} max={7} step={0.1} onChange={(v) => setSetup({ ...setup, iterations: Math.round(Math.pow(10, v)) })} format={() => fa(setup.iterations.toLocaleString('en'))} />}
        {setup.scheme === 'slow' && <Slider label="پارامتر هزینه" value={setup.cost} min={4} max={16} step={1} onChange={(v) => setSetup({ ...setup, cost: v })} format={(v) => fa(v)} />}
        <div className="bn-stats">
          <Stat label="حدس در ثانیه" value={isFinite(rate) ? fa(Math.round(rate).toLocaleString('en')) : 'فوری'} tone={rate > 1e9 ? 'bad' : rate > 1e5 ? 'warn' : 'ok'} />
          <Stat label="اندازه‌گیری واقعی روی دستگاه شما" value={bench ? `${fa(bench.sha.toFixed(3))} ms SHA / ${fa(bench.kdf.toFixed(1))} ms PBKDF2` : '…'} sub="هر حدس در مرورگر" />
          <Stat label="زمان سپری‌شدهٔ حمله" value={humanTime(elapsed)} />
        </div>
        <div className="bn-viewbar">
          <Seg value={view} onChange={setView} options={[{ v: 'iso', label: 'مورب' }, { v: 'top', label: 'از بالا' }, { v: 'side', label: 'روبه‌رو' }]} />
        </div>
        <Vault3D names={STAFF.map((s) => s.name)} times={results.map((r) => r.r.seconds)} elapsed={elapsed} dark={dark} view={view} />
        <div className="bn-play">
          <Btn kind="primary" onClick={() => (logT >= MAXLOG ? (setLogT(0), setPlaying(true)) : setPlaying(!playing))}>{playing ? '⏸ مکث' : '▶ آغاز حمله'}</Btn>
          <input type="range" min={0} max={MAXLOG} step={0.01} value={logT} onChange={(e) => (setPlaying(false), setLogT(parseFloat(e.target.value)))} aria-label="زمان حمله" />
          <span className="mono bn-t">{humanTime(elapsed)}</span>
        </div>
      </Panel>

      <Panel title="حساب‌های نشت‌یافته" hint="هر ردیف: گذرواژه، روش شکستن و زمان لازم برای این تنظیمات">
        <div className="bp-matrix">
          <table>
            <thead>
              <tr>
                <th>کاربر</th>
                <th>گذرواژه</th>
                <th>روش</th>
                <th>زمان</th>
                <th>وضعیت</th>
              </tr>
            </thead>
            <tbody>
              {results.map((x) => (
                <tr key={x.name}>
                  <td>{x.name}</td>
                  <td className="mono" dir="ltr">{x.pw}</td>
                  <td>{x.r.via === 'plain' ? 'خواندن مستقیم' : x.r.via === 'table' ? 'جدول رنگین‌کمان' : x.r.via === 'dict' ? 'فهرست کلمه و قواعد' : 'حدس فراگیر'}</td>
                  <td>{humanTime(x.r.seconds)}</td>
                  <td className={x.r.seconds <= elapsed ? 'bad' : 'suf'}>{x.r.seconds <= elapsed ? 'شکسته' : 'سالم'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <Panel title="گذرواژهٔ خودتان را بسنجید" hint="همه‌چیز در مرورگر می‌ماند و جایی فرستاده نمی‌شود">
        <Field label="گذرواژه" value={mine} onChange={setMine} ltr mono />
        <Row gap={10}>
          <Badge tone={entropyBits(mine) > 60 ? 'ok' : entropyBits(mine) > 40 ? 'warn' : 'bad'}>{fa(Math.round(entropyBits(mine)))} بیت آنتروپی نظری</Badge>
          {checks.filter((c) => !c.ok).map((c) => (
            <Badge key={c.id} tone="warn">{c.label}</Badge>
          ))}
        </Row>
        <div className="bp-matrix">
          <table>
            <thead>
              <tr>
                <th>روش ذخیره</th>
                <th>روش شکستن</th>
                <th>زمان</th>
              </tr>
            </thead>
            <tbody>
              {mineRes.map(({ s, r }) => (
                <tr key={s}>
                  <td>{SCHEMES.find((x) => x.id === s)?.label}</td>
                  <td>{r.via === 'plain' ? 'خواندن مستقیم' : r.via === 'table' ? 'جدول رنگین‌کمان' : r.via === 'dict' ? 'فهرست کلمه' : 'حدس فراگیر'}</td>
                  <td className={r.seconds < 3600 ? 'bad' : r.seconds > 3.15e7 ? 'suf' : ''}>{humanTime(r.seconds)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Meter value={Math.min(1, entropyBits(mine) / 100)} tone={entropyBits(mine) > 60 ? 'ok' : 'warn'} label="آنتروپی نظری (فهرست‌های واقعی مهاجم آن را کم می‌کند)" />
      </Panel>

      <Panel title="چندعاملی در برابر تهدیدها" hint="✓ یعنی آن لایه حمله را می‌بندد">
        <div className="bp-matrix">
          <table>
            <thead>
              <tr>
                <th>تهدید</th>
                {FACTORS.map((f) => (
                  <th key={f.id}>{f.label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {THREATS.map((t) => (
                <tr key={t.id}>
                  <td title={t.note}>{t.label}</td>
                  {FACTORS.map((f) => (
                    <td key={f.id} className={mfaBlocks(f.id, t.id) ? 'suf' : 'bad'}>
                      {mfaBlocks(f.id, t.id) ? '✓' : '✕'}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Callout kind="tip">نمک جدول‌های مشترک را می‌شکند، تکرار یا الگوریتم حافظه‌بر هر حدس را گران می‌کند و MFA حتی با لو رفتن گذرواژه راه را می‌بندد. تنها کلید FIDO2 در برابر فیشینگ بازپخش مقاوم است چون به نشانی سایت وابسته است.</Callout>
      </Panel>
    </div>
  )
}
