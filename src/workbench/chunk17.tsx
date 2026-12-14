const ENC: { v: Enc; label: string }[] = [
  { v: 'none', label: 'بدون رمز' },
  { v: 'ctr', label: 'AES-CTR (بدون احراز اصالت)' },
  { v: 'gcm', label: 'AES-GCM (رمز + برچسب)' }
]
const AUTH: { v: Auth; label: string }[] = [
  { v: 'none', label: 'بدون MAC' },
  { v: 'hash', label: 'SHA-256 ساده (بدون کلید)' },
  { v: 'hmac', label: 'HMAC-SHA256' },
  { v: 'sign', label: 'امضای ECDSA' }
]

type Pkt = { p: Packet; plain: string }
type Matrix = Record<string, Outcome[]>

const hexChunks = (h: string) => h.match(/.{1,2}/g)?.join(' ') ?? ''

export default function CryptoBench() {
  const [cfg, setCfg] = useState<Cfg>(PRESETS[4].cfg)
  const [msg, setMsg] = useState('PAY 100 TO BOB')
  const [run, setRun] = useState<Run>({ key: 0, attack: null, outcome: null })
  const [out, setOut] = useState<Outcome | null>(null)
  const [pkt, setPkt] = useState<Pkt | null>(null)
  const [matrix, setMatrix] = useState<Matrix | null>(null)
  const [view, setView] = useState<'iso' | 'top' | 'side'>('iso')
  const [dark, setDark] = useState(() => document.documentElement.dataset.theme !== 'light')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const ob = new MutationObserver(() => setDark(document.documentElement.dataset.theme !== 'light'))
    ob.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    return () => ob.disconnect()
  }, [])

  useEffect(() => {
    let live = true
    ;(async () => {
      const s = await setup(cfg)
      const p = await seal(s, utf8(msg), 1)
      const r = await open(s, p)
      if (live) setPkt({ p, plain: r.ok ? fromUtf8(r.plain!) : '' })
    })()
    return () => {
      live = false
    }
  }, [cfg, msg])

  useEffect(() => {
    let live = true
    ;(async () => {
      const m: Matrix = {}
      for (const pr of PRESETS) m[pr.id] = await attackAll(pr.cfg, msg || 'PAY 100 TO BOB')
      if (live) setMatrix(m)
    })()
    return () => {
      live = false
    }
  }, [msg])

  const match = PRESETS.find((p) => JSON.stringify(p.cfg) === JSON.stringify(cfg))?.id ?? ''

  const go = async (id: AttackId | null) => {
    setBusy(true)
    const o = id ? await attack(cfg, msg, id) : null
    setOut(o)
    setRun((r) => ({ key: r.key + 1, attack: id, outcome: o }))
    setTimeout(() => setBusy(false), 600)
  }

  const score = useMemo(() => {
    if (!matrix) return null
    const row = matrix[match]
    if (!row) return null
    const app = row.filter((x) => x.verdict !== 'na')
    return { ok: app.filter((x) => x.verdict === 'blocked').length, all: app.length }
  }, [matrix, match])

  return (
    <div className="bn">
      <Panel title="میز کار رمزنگاری" hint="درسنامهٔ ۴ و ۵: رمز، MAC، امضا و تبادل کلید را کنار هم بگذارید و ببینید کدام حمله جواب می‌دهد" actions={score && <Badge tone={score.ok === score.all ? 'ok' : 'warn'}>{fa(score.ok)} از {fa(score.all)} حمله مسدود</Badge>}>
        <div className="bn-bar">
          <Seg value={match} onChange={(id) => setCfg(PRESETS.find((p) => p.id === id)!.cfg)} label="الگو" options={PRESETS.map((p) => ({ v: p.id, label: p.label }))} />
        </div>
        <div className="cx-controls">
          <Select label="رمزنگاری" value={cfg.enc} options={ENC} onChange={(v) => setCfg({ ...cfg, enc: v })} />
          <Select label="یکپارچگی و اصالت" value={cfg.auth} options={AUTH} onChange={(v) => setCfg({ ...cfg, auth: v })} />
          <Select label="تبادل کلید" value={cfg.keyEx} options={[{ v: 'preshared', label: 'کلید از پیش مشترک' }, { v: 'ecdh', label: 'ECDH (دیفی‌هلمن)' }]} onChange={(v) => setCfg({ ...cfg, keyEx: v })} />
          <Toggle label="احراز کلید عمومی (گواهی/امضا)" hint="جلوی مرد میانی" checked={cfg.pinned} onChange={(v) => setCfg({ ...cfg, pinned: v })} />
          <Toggle label="شمارهٔ ترتیب" hint="جلوی بازپخش" checked={cfg.seq} onChange={(v) => setCfg({ ...cfg, seq: v })} />
          <Field label="پیام (ASCII؛ یک رقم ۱ تا ۸ هدف دستکاری است)" value={msg} onChange={setMsg} ltr mono maxLength={60} />
        </div>
        <div className="bn-viewbar">
          <Seg value={view} onChange={setView} options={[{ v: 'iso', label: 'مورب' }, { v: 'top', label: 'از بالا' }, { v: 'side', label: 'روبه‌رو' }]} />
        </div>
        <Scene3D cfg={cfg} run={run} dark={dark} view={view} />
        <Row gap={8}>
          <Btn kind="primary" disabled={busy} onClick={() => go(null)}>
            ارسال عادی
          </Btn>
          {ATTACKS.map((a) => (
            <Btn key={a.id} disabled={busy} onClick={() => go(a.id)} title={a.goal}>
              ⚔ {a.label}
            </Btn>
          ))}
        </Row>
        {out && (
          <div className="cx-result">
            <Verdict ok={out.verdict !== 'success'}>{out.verdict === 'success' ? 'حمله موفق شد' : out.verdict === 'blocked' ? 'حمله خنثی شد' : 'حمله قابل‌اجرا نیست'}</Verdict>
            <p>{out.detail}</p>
            {out.changed && out.changed !== msg && <p className="mono cx-diff">گیرنده دید: {out.changed}</p>}
          </div>
        )}
      </Panel>

      <Panel title="بایت‌های روی سیم" hint="هر میدان بسته با رنگ خودش؛ با تغییر الگو ساختار عوض می‌شود">
        {pkt && (
          <div className="cx-bytes">
            <div>
              <b className="cx-seq">seq</b>
              <code className="mono cx-seq">{hexChunks(toHex(new Uint8Array([0, 0, 0, pkt.p.seq])))}</code>
            </div>
            {pkt.p.iv.length > 0 && (
              <div>
                <b className="cx-iv">IV / Nonce ({fa(pkt.p.iv.length)} بایت)</b>
                <code className="mono cx-iv">{hexChunks(toHex(pkt.p.iv))}</code>
              </div>
            )}
            <div>
              <b className="cx-body">{cfg.enc === 'none' ? 'بدنه (متن ساده)' : cfg.enc === 'gcm' ? 'متن رمز + برچسب GCM' : 'متن رمز'} ({fa(pkt.p.body.length)} بایت)</b>
              <code className="mono cx-body">{hexChunks(toHex(pkt.p.body))}</code>
            </div>
            {pkt.p.tag.length > 0 && (
              <div>
                <b className="cx-tag">{cfg.auth === 'sign' ? 'امضا' : cfg.auth === 'hmac' ? 'HMAC' : 'هش'} ({fa(pkt.p.tag.length)} بایت)</b>
                <code className="mono cx-tag">{hexChunks(toHex(pkt.p.tag))}</code>
              </div>
            )}
            <div>
              <b className="cx-plain">پس از بازگشایی در گیرنده</b>
              <code className="mono cx-plain">{pkt.plain}</code>
            </div>
          </div>
        )}
      </Panel>

      <Panel title="مقایسهٔ الگوها" hint="هر خانه با رمزنگاری واقعی اجرا شده است. ✕ یعنی حمله موفق شد، ✓ یعنی مسدود شد، — یعنی قابل‌اجرا نیست">
        {matrix ? (
          <div className="bp-matrix">
            <table>
              <thead>
                <tr>
                  <th>الگو</th>
                  {ATTACKS.map((a) => (
                    <th key={a.id}>{a.label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {PRESETS.map((p) => (
                  <tr key={p.id} className={p.id === match ? 'cx-cur' : ''}>
                    <td>{p.label}</td>
                    {matrix[p.id].map((o) => (
                      <td key={o.id} className={o.verdict === 'blocked' ? 'suf' : o.verdict === 'success' ? 'bad' : ''} title={o.detail}>
                        {o.verdict === 'blocked' ? '✓' : o.verdict === 'success' ? '✕' : '—'}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <small className="mute">در حال محاسبه…</small>
        )}
        <Callout kind="tip">رمز تنها محرمانگی می‌دهد و یکپارچگی نه؛ AES-CTR به‌تنهایی با تغییر یک بیت، همان بیت متن را عوض می‌کند. هش بدون کلید را مهاجم دوباره حساب می‌کند. بازپخش را فقط شمارهٔ ترتیب یا زمان می‌گیرد و مرد میانی را فقط احراز کلید عمومی.</Callout>
      </Panel>
    </div>
  )
}

import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { Stage } from '../three/stage'
import { makeLabel } from '../three/labels'
import { metal, glowSprite } from '../three/materials'
import { attackerDevice, serverDevice } from '../three/devices'

export type Gate = { id: string; label: string; block: number }

type Props = { gates: Gate[]; attackId: string; dark: boolean; view: 'iso' | 'top' | 'side'; replay: number }

const X0 = -7.5
const DX = 3
const gx = (k: number) => X0 + k * DX

const tone = (b: number) => new THREE.Color().setHSL(0.02 + 0.34 * Math.min(1, b), 0.85, 0.55)

