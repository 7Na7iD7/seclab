import { KIND_LABEL, uid, type Node, type Rule, type Topology } from '@/core/netsim'
import { fa } from '@/lib/format'
import { Btn, Callout, Field, Seg, Slider, Stack, Toggle } from '@/ui'

const PORTS = [22, 80, 443, 3306, 5432]

type Props = { node: Node | null; topo: Topology; onChange: (n: Node) => void; onRemove: (id: string) => void }

export default function Inspector({ node, topo, onChange, onRemove }: Props) {
  if (!node) return <Callout kind="note">یک دستگاه را روی بوم انتخاب کنید تا تنظیماتش را ببینید. دستگاه‌ها را با کشیدن جابه‌جا کنید.</Callout>
  const set = (p: Partial<Node>) => onChange({ ...node, ...p })
  const others = topo.nodes.filter((n) => n.kind === 'client' || n.kind === 'attacker' || n.kind === 'web' || n.kind === 'db')
  const setRule = (id: string, p: Partial<Rule>) => set({ rules: node.rules.map((r) => (r.id === id ? { ...r, ...p } : r)) })
  const move = (i: number, d: number) => {
    const j = i + d
    if (j < 0 || j >= node.rules.length) return
    const rs = [...node.rules]
    ;[rs[i], rs[j]] = [rs[j], rs[i]]
    set({ rules: rs })
  }
  return (
    <Stack gap={12}>
      <Field label={`نام (${KIND_LABEL[node.kind]})`} value={node.name} onChange={(v) => set({ name: v.slice(0, 24) })} />
      {node.kind === 'fw' && (
        <>
          <Seg value={node.policy} onChange={(v) => set({ policy: v })} label="سیاست پیش‌فرض" options={[{ v: 'allow', label: 'عبور همه' }, { v: 'deny', label: 'ممنوع، مگر مجاز' }]} />
          <Slider label="محدودسازی نرخ برای هر مبدأ در هر گام (۰ = خاموش)" value={node.rateLimit} min={0} max={60} onChange={(v) => set({ rateLimit: v })} format={(v) => (v === 0 ? 'خاموش' : fa(v))} />
          <div className="bn-rules">
            <b>قواعد (اولین قاعدهٔ منطبق اجرا می‌شود)</b>
            {node.rules.map((r, i) => (
              <div key={r.id} className={'bn-rule ' + r.action}>
                <span className="bn-ix">{fa(i + 1)}</span>
                <select value={r.action} onChange={(e) => setRule(r.id, { action: e.target.value as Rule['action'] })}>
                  <option value="allow">مجاز</option>
                  <option value="deny">ممنوع</option>
                </select>
                <select value={r.from} onChange={(e) => setRule(r.id, { from: e.target.value })} aria-label="مبدأ">
                  <option value="*">هر مبدأ</option>
                  {others.map((n) => (
                    <option key={n.id} value={n.id}>
                      {n.name}
                    </option>
                  ))}
                </select>
                <select value={r.to} onChange={(e) => setRule(r.id, { to: e.target.value })} aria-label="مقصد">
                  <option value="*">هر مقصد</option>
                  {others.map((n) => (
                    <option key={n.id} value={n.id}>
                      {n.name}
                    </option>
                  ))}
                </select>
                <select value={r.port} onChange={(e) => setRule(r.id, { port: parseInt(e.target.value) })} aria-label="پورت">
                  <option value={0}>هر پورت</option>
                  {PORTS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
                <Btn small kind="ghost" onClick={() => move(i, -1)} title="بالاتر">
                  ▲
                </Btn>
                <Btn small kind="ghost" onClick={() => move(i, 1)} title="پایین‌تر">
                  ▼
                </Btn>
                <Btn small kind="danger" onClick={() => set({ rules: node.rules.filter((x) => x.id !== r.id) })} title="حذف">
                  ✕
                </Btn>
              </div>
            ))}
            <Btn small onClick={() => set({ rules: [...node.rules, { id: uid('r'), action: 'allow', from: '*', to: '*', port: 0 }] })}>
              + قاعدهٔ تازه
            </Btn>
          </div>
        </>
      )}
      {node.kind === 'ids' && (
        <>
          <Seg value={node.mode} onChange={(v) => set({ mode: v })} label="حالت" options={[{ v: 'detect', label: 'IDS: فقط هشدار' }, { v: 'prevent', label: 'IPS: هشدار و مسدودسازی' }]} />
          <Callout kind="note">این حسگر ترافیک رمزشدهٔ TLS را نمی‌بیند؛ سوءاستفادهٔ داخل HTTPS را فقط وصله و کنترل‌های میزبان می‌گیرند.</Callout>
        </>
      )}
      {(node.kind === 'web' || node.kind === 'db') && (
        <>
          <Toggle label="نرم‌افزار آسیب‌پذیر است (وصله نشده)" checked={node.vulnerable} onChange={(v) => set({ vulnerable: v })} />
          <div>
            <b className="bn-sub">پورت‌های باز</b>
            <div className="bn-ports">
              {PORTS.map((p) => (
                <Btn key={p} small active={node.ports.includes(p)} onClick={() => set({ ports: node.ports.includes(p) ? node.ports.filter((x) => x !== p) : [...node.ports, p] })}>
                  {p}
                </Btn>
              ))}
            </div>
          </div>
          <Slider label="ظرفیت پردازش در هر گام" value={node.capacity} min={10} max={100} step={5} onChange={(v) => set({ capacity: v })} format={fa} />
        </>
      )}
      {(node.kind === 'internet' || node.kind === 'attacker' || node.kind === 'client' || node.kind === 'switch') && <Callout kind="note">این دستگاه تنظیم خاصی ندارد؛ از اتصال‌ها و نقش آن در سناریو استفاده می‌شود.</Callout>}
      <Btn kind="danger" onClick={() => onRemove(node.id)}>
        حذف دستگاه
      </Btn>
    </Stack>
  )
}
