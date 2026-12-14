import { useEffect, useMemo, useState } from 'react'
import { ACTS, ACT_LABEL, DEFAULT_POLICY, FULL_ABAC, KIND_LABEL, PRESETS, RESOURCES, ROLE_LABEL, TUNED_RBAC, USERS, decide, findings, fit, matrix, type AbacRules, type Act, type Ctx, type Kind, type Model, type Policy, type RoleId } from '@/core/access'
import { fa } from '@/lib/format'
import { Badge, Btn, Callout, Meter, Panel, Row, Seg, Slider, Stat, Toggle } from '@/ui'
import '../bench.css'
import '../../labs/kit/kit.css'
import Campus3D, { type Attempt } from './Campus3D'

const RULES: { id: keyof AbacRules; label: string; hint: string }[] = [
  { id: 'ownerOnly', label: 'دانشجو فقط دادهٔ خودش', hint: 'ویژگی منبع: مالک' },
  { id: 'course', label: 'استاد فقط درس تخصیص‌یافته', hint: 'ویژگی کاربر و منبع: درس' },
  { id: 'device', label: 'نوشتن فقط از دستگاه سازمانی', hint: 'ویژگی محیط: دستگاه' },
  { id: 'hours', label: 'خارج از ساعت کاری فقط مدیر', hint: 'ویژگی محیط: ساعت' },
  { id: 'noDelete', label: 'حذف ممنوع', hint: 'کنترل عملیات خطرناک' },
  { id: 'internDeny', label: 'کارآموز بدون دسترسی به پایگاه دانشجویان', hint: 'حداقل اختیار' }
]

const MODELS: { v: Model; label: string }[] = [
  { v: 'dac', label: 'DAC' },
  { v: 'mac', label: 'MAC' },
  { v: 'rbac', label: 'RBAC' },
  { v: 'abac', label: 'ABAC' }
]

const ROLES: RoleId[] = ['student', 'teacher', 'registrar', 'admin', 'intern']
const KINDS: Kind[] = ['transcript', 'grades', 'exam', 'studentdb', 'payroll', 'audit']

export default function AccessBench() {
  const [model, setModel] = useState<Model>('rbac')
  const [policy, setPolicy] = useState<Policy>(DEFAULT_POLICY)
  const [device, setDevice] = useState<'org' | 'personal'>('org')
  const [hour, setHour] = useState(10)
  const [sel, setSel] = useState('karimi')
  const [act, setAct] = useState<Act>('write')
  const [attempt, setAttempt] = useState<Attempt>({ key: 0, res: '', allow: false })
  const [view, setView] = useState<'iso' | 'top' | 'side'>('iso')
  const [dark, setDark] = useState(() => document.documentElement.dataset.theme !== 'light')

  useEffect(() => {
    const ob = new MutationObserver(() => setDark(document.documentElement.dataset.theme !== 'light'))
    ob.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    return () => ob.disconnect()
  }, [])

  const ctx: Ctx = useMemo(() => ({ device, hour }), [device, hour])
  const mx = useMemo(() => matrix(model, policy, ctx), [model, policy, ctx])
  const f = useMemo(() => fit(model, policy, ctx), [model, policy, ctx])
  const fs = useMemo(() => findings(model, policy, ctx), [model, policy, ctx])
  const cells = useMemo(() => Object.fromEntries(RESOURCES.map((r) => [r.id, mx[sel][r.id][act]])), [mx, sel, act])
  const user = USERS.find((u) => u.id === sel)!

  const preset = (id: string) => {
    const p = PRESETS.find((x) => x.id === id)!
    setModel(p.model)
    setPolicy(p.policy)
  }
  const toggleRbac = (role: RoleId, kind: Kind, a: Act) => {
    const cur = policy.rbac[role][kind] ?? []
    const next = cur.includes(a) ? cur.filter((x) => x !== a) : [...cur, a]
    setPolicy({ ...policy, rbac: { ...policy.rbac, [role]: { ...policy.rbac[role], [kind]: next } } })
  }

  return (
    <div className="bn">
      <Panel title="میز کار کنترل دسترسی" hint="درسنامهٔ ۸: مدل را انتخاب کنید، سیاست را بنویسید و ببینید با نیاز واقعی دانشگاه چقدر می‌خواند" actions={<Badge tone={f.over + f.under === 0 ? 'ok' : f.over ? 'bad' : 'warn'}>{fa(f.over)} مجوز اضافه • {fa(f.under)} مجوز کم</Badge>}>
        <div className="bn-bar">
          <Seg value={model} onChange={setModel} label="مدل" options={MODELS} />
          {PRESETS.map((p) => (
            <Btn key={p.id} small onClick={() => preset(p.id)}>
              {p.label}
            </Btn>
          ))}
        </div>
        <div className="bn-stats">
          <Stat label="انطباق با نیاز واقعی" value={`${fa(Math.round(f.score * 100))}٪`} tone={f.score > 0.95 ? 'ok' : f.score > 0.7 ? 'warn' : 'bad'} />
          <Stat label="مجوز اضافه (خطر امنیتی)" value={fa(f.over)} tone={f.over ? 'bad' : 'ok'} />
          <Stat label="مجوز کم (خطر کاربردی)" value={fa(f.under)} tone={f.under ? 'warn' : 'ok'} />
        </div>
        <div className="cx-controls">
          <Seg value={device} onChange={setDevice} label="دستگاه" options={[{ v: 'org', label: 'سازمانی' }, { v: 'personal', label: 'شخصی' }]} />
          <Slider label="ساعت درخواست" value={hour} min={0} max={23} onChange={setHour} format={(v) => `${fa(v)}:۰۰`} />
          <Seg value={act} onChange={setAct} label="عملیات" options={ACTS.map((a) => ({ v: a, label: ACT_LABEL[a] }))} />
        </div>
        <div className="bn-viewbar">
          <Seg value={view} onChange={setView} options={[{ v: 'iso', label: 'مورب' }, { v: 'top', label: 'از بالا' }, { v: 'side', label: 'روبه‌رو' }]} />
          <small className="mute">روی یک آدم کلیک کنید و بعد روی یک اتاق؛ حلقهٔ کهربایی یعنی تصمیم سیاست با نیاز واقعی نمی‌خواند</small>
        </div>
        <Campus3D
          sel={sel}
          cells={cells}
          attempt={attempt}
          dark={dark}
          view={view}
          onSelect={setSel}
          onTry={(id) => setAttempt((a) => ({ key: a.key + 1, res: id, allow: decide(model, policy, user, RESOURCES.find((r) => r.id === id)!, act, ctx) }))}
        />
        <Meter value={f.score} tone={f.score > 0.95 ? 'ok' : 'warn'} label={`${user.name} (${ROLE_LABEL[user.role]})`} right={`${fa(Object.values(cells).filter((c) => c.allow).length)} اتاق باز`} />
      </Panel>

      {model === 'abac' && (
        <Panel title="قواعد ABAC" hint="هر قاعده یک ویژگی را وارد تصمیم می‌کند">
          <div className="bn-flows">
            {RULES.map((r) => (
              <Toggle key={r.id} label={r.label} hint={r.hint} checked={policy.abac[r.id]} onChange={(v) => setPolicy({ ...policy, abac: { ...policy.abac, [r.id]: v } })} />
            ))}
          </div>
          <Row gap={8}>
            <Btn onClick={() => setPolicy({ ...policy, abac: FULL_ABAC })}>همهٔ قواعد</Btn>
            <Btn onClick={() => setPolicy({ ...policy, rbac: TUNED_RBAC, abac: FULL_ABAC })}>جدول نقش حداقل اختیار + همهٔ قواعد</Btn>
          </Row>
        </Panel>
      )}

      {(model === 'rbac' || model === 'abac') && (
        <Panel title="جدول نقش‌ها" hint="هر خانه: خواندن / نوشتن / حذف. نقش‌های پرمجوز، پایهٔ مجوز اضافه‌اند">
          <div className="bp-matrix">
            <table>
              <thead>
                <tr>
                  <th>نقش</th>
                  {KINDS.map((k) => (
                    <th key={k}>{KIND_LABEL[k]}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {ROLES.map((role) => (
                  <tr key={role}>
                    <td>{ROLE_LABEL[role]}</td>
                    {KINDS.map((k) => (
                      <td key={k}>
                        <span className="ac-acts">
                          {ACTS.map((a) => (
                            <button key={a} type="button" className={'ac-chip' + ((policy.rbac[role][k] ?? []).includes(a) ? ' on' : '')} onClick={() => toggleRbac(role, k, a)} title={ACT_LABEL[a]}>
                              {a === 'read' ? 'خ' : a === 'write' ? 'ن' : 'ح'}
                            </button>
                          ))}
                        </span>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      <Panel title="ماتریس دسترسی" hint={`عملیات: ${ACT_LABEL[act]} • سبز: مجاز و درست • قرمز: اضافه • کهربایی: کم`}>
        <div className="bp-matrix">
          <table>
            <thead>
              <tr>
                <th>کاربر</th>
                {RESOURCES.map((r) => (
                  <th key={r.id}>{r.title}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {USERS.map((u) => (
                <tr key={u.id}>
                  <td>{u.name}</td>
                  {RESOURCES.map((r) => {
                    const c = mx[u.id][r.id][act]
                    const cls = c.allow && c.want ? 'suf' : c.allow ? 'bad' : c.want ? 'need' : ''
                    return (
                      <td key={r.id} className={cls}>
                        {c.allow ? '●' : '○'}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <Panel title="یافته‌ها" hint="تفاوت سیاست شما با نیاز واقعی و نقض جداسازی وظایف">
        {fs.length === 0 ? (
          <Callout kind="tip">هیچ مغایرتی نیست؛ سیاست دقیقاً با نیاز واقعی می‌خواند.</Callout>
        ) : (
          <div className="bn-flows">
            {fs.slice(0, 14).map((x, i) => (
              <Callout key={i} kind={x.kind === 'under' ? 'note' : 'warn'}>
                {x.text}
              </Callout>
            ))}
            {fs.length > 14 && <small className="mute">و {fa(fs.length - 14)} مورد دیگر</small>}
          </div>
        )}
      </Panel>
    </div>
  )
}
