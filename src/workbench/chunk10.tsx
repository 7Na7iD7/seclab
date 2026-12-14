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

import { useState } from 'react'
import { FLOW_LABEL, REASON_LABEL, TICKS, objectives, type Flow, type Reason, type Result, type Topology } from '@/core/netsim'
import { fa, pct } from '@/lib/format'
import { Badge, Callout, Log, Meter, Seg, Stack, Stat, Table } from '@/ui'

type Props = { topo: Topology; flows: Flow[]; res: Result | null; cursor: number; stale: boolean }

const Chart = ({ res, cursor }: { res: Result; cursor: number }) => {
  const W = 860
  const H = 180
  const x = (t: number) => 36 + (t / (TICKS - 1)) * (W - 50)
  const avail = res.series.map((p) => (p.legitSent === 0 ? 1 : p.legitOk / p.legitSent))
  const maxLoad = Math.max(40, ...res.series.map((p) => p.load))
  const line = (vals: number[], max: number) => vals.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${(H - 22 - (v / max) * (H - 40)).toFixed(1)}`).join(' ')
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="bn-chart" role="img" aria-label="نمودار دسترس‌پذیری و بار سرور">
      <path d={`M36 ${H - 22}H${W - 14}`} stroke="currentColor" strokeOpacity=".3" />
      <path d={`M36 18V${H - 22}`} stroke="currentColor" strokeOpacity=".3" />
      <path d={line(avail, 1)} fill="none" stroke="var(--ok)" strokeWidth="2.4" />
      <path d={line(res.series.map((p) => p.load), maxLoad)} fill="none" stroke="var(--warn)" strokeWidth="2" strokeDasharray="5 4" />
      <line x1={x(Math.min(cursor, TICKS - 1))} x2={x(Math.min(cursor, TICKS - 1))} y1="14" y2={H - 22} stroke="var(--acc)" strokeWidth="1.5" />
      <text x="40" y="12" fontSize="11" fill="var(--ok)">
        دسترس‌پذیری ترافیک مجاز (سبز)
      </text>
      <text x={W - 16} y="12" fontSize="11" fill="var(--warn)" textAnchor="end">
        بار بیشینهٔ سرور (زرد)
      </text>
      <text x="30" y={H - 8} fontSize="10" fill="currentColor" textAnchor="end">
        ۰
      </text>
      <text x={W - 14} y={H - 8} fontSize="10" fill="currentColor" textAnchor="end">
        گام {fa(TICKS)}
      </text>
    </svg>
  )
}

export default function Report({ topo, flows, res, cursor, stale }: Props) {
  const [tab, setTab] = useState<'result' | 'events' | 'chart' | 'guide'>('result')
  const name = (id: string) => topo.nodes.find((n) => n.id === id)?.name ?? id
  if (!res)
    return <Callout kind="note">هنوز اجرایی انجام نشده. توپولوژی را بچینید یا یک الگو بارگذاری کنید و «اجرای سناریو» را بزنید.</Callout>
  const objs = objectives(topo, res)
  const passed = objs.filter((o) => o.ok).length
  const comp = Object.keys(res.compromisedAt)
  const flowRows = flows
    .filter((f) => res.perFlow[f.id])
    .map((f) => {
      const s = res.perFlow[f.id]
      const reasons = (Object.keys(s.dropped) as Reason[]).filter((r) => s.dropped[r] > 0).map((r) => `${REASON_LABEL[r]} ${fa(s.dropped[r])}`)
      return [FLOW_LABEL[f.kind], `${name(f.src)} ← ${name(f.dst)}:${fa(f.port)}`, fa(s.sent), fa(s.delivered), reasons.join('، ') || '-']
    })
  const alertGroups = new Map<string, { t: number; n: number; blocked: boolean; flow: string; ids: string }>()
  for (const a of res.alerts) {
    const k = a.ids + a.flow
    const g = alertGroups.get(k)
    if (g) g.n++
    else alertGroups.set(k, { t: a.t, n: 1, blocked: a.blocked, flow: a.flow, ids: a.ids })
  }
  const lines = [
    ...res.milestones.map((m) => ({ t: m.t, text: m.text, tone: m.tone })),
    ...[...alertGroups.values()].map((g) => {
      const f = flows.find((x) => x.id === g.flow)
      return { t: g.t, text: `${name(g.ids)}: ${g.blocked ? 'مسدود و هشدار' : 'هشدار'} برای «${f ? FLOW_LABEL[f.kind] : g.flow}» (${fa(g.n)} بسته)`, tone: (g.blocked ? 'ok' : 'warn') as 'ok' | 'warn' }
    })
  ].sort((a, b) => a.t - b.t)
  return (
    <Stack gap={14}>
      <Seg value={tab} onChange={setTab} options={[{ v: 'result', label: 'نتیجه و چالش‌ها' }, { v: 'events', label: 'رویدادها' }, { v: 'chart', label: 'نمودار' }, { v: 'guide', label: 'راهنما' }]} />
      {stale && <Callout kind="warn">توپولوژی یا سناریو بعد از آخرین اجرا تغییر کرده؛ برای دیدن اثر، دوباره اجرا کنید.</Callout>}
      {tab === 'result' && (
        <>
          <div className="bn-stats">
            <Stat label="دسترس‌پذیری" value={pct(res.availability)} tone={res.availability >= 0.9 ? 'ok' : 'bad'} />
            <Stat label="دستگاه نفوذشده" value={fa(comp.length)} tone={comp.length ? 'bad' : 'ok'} sub={comp.map(name).join('، ') || 'هیچ'} />
            <Stat label="خروج داده" value={res.leaked ? fa(res.leakedPackets) + ' بسته' : 'ندارد'} tone={res.leaked ? 'bad' : 'ok'} />
            <Stat label="هشدارها" value={fa(res.alerts.length)} tone={res.alerts.length ? 'info' : 'mute'} />
          </div>
          <Meter value={passed / objs.length} tone={passed === objs.length ? 'ok' : passed >= 3 ? 'warn' : 'bad'} label="چالش‌ها" right={`${fa(passed)} از ${fa(objs.length)}`} />
          <div className="kit-rows">
            {objs.map((o) => (
              <div key={o.id} className={'kit-row ' + (o.ok ? 'block' : 'fail')}>
                <span>{o.text}</span>
                <Badge tone={o.ok ? 'ok' : 'bad'}>{o.detail}</Badge>
              </div>
            ))}
          </div>
          <Table head={['جریان', 'مسیر', 'ارسال', 'رسیده', 'علت افت']} rows={flowRows} />
        </>
      )}
      {tab === 'events' && <Log lines={lines.map((l) => ({ t: `${fa(l.t)}`, text: l.text, tone: l.tone }))} />}
      {tab === 'chart' && (
        <>
          <Chart res={res} cursor={cursor} />
          <Callout kind="note">سیل درخواست در گام‌های ۲۸ تا ۴۸ ظرفیت وب‌سرور را پر می‌کند و کاربران عادی هم پاسخ نمی‌گیرند. محدودسازی نرخ در فایروال این فشار را می‌گیرد.</Callout>
        </>
      )}
      {tab === 'guide' && (
        <Stack gap={10}>
          <Callout kind="tip" title="هدف">
            توپولوژی را طوری تنظیم کنید که هر پنج چالش سبز شود، بدون اینکه ترافیک مجاز را ببندید.
          </Callout>
          <Table
            head={['حمله', 'چه چیزی جلویش را می‌گیرد؟']}
            rows={[
              ['پویش پورت', 'پیش‌فرض ممنوع در فایروال و بستن پورت‌های غیرضروری؛ IDS هشدار می‌دهد'],
              ['حدس رمز SSH', 'بستن پورت ۲۲ از اینترنت یا محدودسازی نرخ؛ هشدار IDS'],
              ['سیل درخواست', 'محدودسازی نرخ برای هر مبدأ، و ظرفیت کافی'],
              ['سوءاستفاده از آسیب‌پذیری', 'وصله‌کردن؛ IDS چون ترافیک رمزشده است آن را نمی‌بیند'],
              ['حرکت جانبی', 'اگر قاعدهٔ مجاز لازم باشد فایروال نمی‌تواند آن را از ترافیک قانونی جدا کند؛ باید نفوذ اولیه را بست'],
              ['خروج داده', 'قاعدهٔ ممنوعیت خروجی (egress) از پایگاه داده']
            ]}
          />
          <Callout kind="note">این مدل ساده شده است: هر گام یک بازهٔ زمانی کوتاه است، و حمله‌ها فقط بر اساس قواعد این شبیه‌ساز رفتار می‌کنند، نه ابزار واقعی.</Callout>
        </Stack>
      )}
    </Stack>
  )
}

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { KIND_LABEL, PRESETS, TICKS, buildPreset, defaultFlows, defaultNode, FLOW_LABEL, simulate, uid, type Flow, type Kind, type Node, type Result, type SimEvent, type Topology } from '@/core/netsim'
import { fa } from '@/lib/format'
import { Badge, Btn, Callout, Panel, Row, Seg, Toggle } from '@/ui'
import '../bench.css'
import '../../labs/kit/kit.css'
import Board, { ICON } from './Board'
import Board3D from './Board3D'
import { alertTimes, buildStory, insights } from './story'
import { sfx, unlock } from '../three/audio'
import Inspector from './Inspector'
import Report from './Report'

