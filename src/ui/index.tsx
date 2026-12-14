import type { CSSProperties, ReactNode } from 'react'
import { fa } from '@/lib/format'

type Tone = 'ok' | 'bad' | 'warn' | 'info' | 'mute' | 'acc'

export function Panel({
  title,
  hint,
  actions,
  children,
  className = '',
  pad = true,
  style
}: {
  title?: ReactNode
  hint?: ReactNode
  actions?: ReactNode
  children?: ReactNode
  className?: string
  pad?: boolean
  style?: CSSProperties
}) {
  return (
    <section className={'panel ' + className} style={style}>
      {(title || actions) && (
        <header className="panel-h">
          <b>{title}</b>
          {hint && <span className="panel-hint">{hint}</span>}
          {actions && <div className="panel-act">{actions}</div>}
        </header>
      )}
      <div className={pad ? 'panel-b' : 'panel-b nopad'}>{children}</div>
    </section>
  )
}

export function Btn({
  children,
  onClick,
  kind = 'default',
  active,
  small,
  disabled,
  title,
  type = 'button'
}: {
  children: ReactNode
  onClick?: () => void
  kind?: 'default' | 'primary' | 'ghost' | 'danger'
  active?: boolean
  small?: boolean
  disabled?: boolean
  title?: string
  type?: 'button' | 'submit'
}) {
  return (
    <button
      type={type}
      title={title}
      disabled={disabled}
      onClick={onClick}
      className={['btn', kind !== 'default' && kind, active && 'on', small && 'sm'].filter(Boolean).join(' ')}
    >
      {children}
    </button>
  )
}

export function Seg<T extends string | number>({
  value,
  options,
  onChange,
  label
}: {
  value: T
  options: { v: T; label: ReactNode }[]
  onChange: (v: T) => void
  label?: string
}) {
  return (
    <div className="seg" role="tablist" aria-label={label}>
      {options.map((o) => (
        <button
          key={String(o.v)}
          type="button"
          role="tab"
          aria-selected={o.v === value}
          className={o.v === value ? 'on' : ''}
          onClick={() => onChange(o.v)}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  format
}: {
  label: ReactNode
  value: number
  min: number
  max: number
  step?: number
  onChange: (v: number) => void
  format?: (v: number) => string
}) {
  return (
    <label className="slider">
      <span className="slider-t">
        <span>{label}</span>
        <b className="mono">{format ? format(value) : fa(value)}</b>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(+e.target.value)} />
    </label>
  )
}

export function Toggle({
  label,
  checked,
  onChange,
  hint
}: {
  label: ReactNode
  checked: boolean
  onChange: (v: boolean) => void
  hint?: ReactNode
}) {
  return (
    <label className={'toggle' + (checked ? ' on' : '')}>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <i aria-hidden />
      <span>
        {label}
        {hint && <small>{hint}</small>}
      </span>
    </label>
  )
}

export function Field({
  label,
  value,
  onChange,
  mono,
  ltr,
  placeholder,
  rows,
  type = 'text',
  maxLength
}: {
  label?: ReactNode
  value: string
  onChange: (v: string) => void
  mono?: boolean
  ltr?: boolean
  placeholder?: string
  rows?: number
  type?: string
  maxLength?: number
}) {
  const cls = 'inp' + (mono ? ' mono' : '') + (ltr ? ' ltr' : '')
  return (
    <label className="field">
      {label && <span className="field-l">{label}</span>}
      {rows ? (
        <textarea
          className={cls}
          rows={rows}
          value={value}
          placeholder={placeholder}
          maxLength={maxLength}
          spellCheck={false}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <input
          className={cls}
          type={type}
          value={value}
          placeholder={placeholder}
          maxLength={maxLength}
          spellCheck={false}
          autoComplete="off"
          onChange={(e) => onChange(e.target.value)}
        />
      )}
    </label>
  )
}

export function Select<T extends string | number>({
  label,
  value,
  options,
  onChange
}: {
  label?: ReactNode
  value: T
  options: { v: T; label: ReactNode }[]
  onChange: (v: T) => void
}) {
  return (
    <label className="field">
      {label && <span className="field-l">{label}</span>}
      <select
        className="inp"
        value={String(value)}
        onChange={(e) => {
          const o = options.find((x) => String(x.v) === e.target.value)
          if (o) onChange(o.v)
        }}
      >
        {options.map((o) => (
          <option key={String(o.v)} value={String(o.v)}>
            {typeof o.label === 'string' ? o.label : String(o.v)}
          </option>
        ))}
      </select>
    </label>
  )
}

export function Callout({
  kind = 'note',
  title,
  children
}: {
  kind?: 'note' | 'example' | 'warn' | 'tip'
  title?: ReactNode
  children: ReactNode
}) {
  const t = title ?? { note: 'نکته', example: 'مثال', warn: 'هشدار', tip: 'نکتهٔ آموزشی' }[kind]
  return (
    <aside className={'callout ' + kind}>
      <b>{t}</b>
      <div>{children}</div>
    </aside>
  )
}

export function Badge({ tone = 'mute', children }: { tone?: Tone; children: ReactNode }) {
  return <span className={'badge ' + tone}>{children}</span>
}

export function Meter({ value, tone = 'acc', label, right }: { value: number; tone?: Tone; label?: ReactNode; right?: ReactNode }) {
  const v = Math.max(0, Math.min(1, value))
  return (
    <div className="meter">
      {(label || right) && (
        <div className="meter-t">
          <span>{label}</span>
          <b className="mono">{right}</b>
        </div>
      )}
      <div className="meter-bar">
        <i className={tone} style={{ width: v * 100 + '%' }} />
      </div>
    </div>
  )
}

export function KV({ k, v, mono, tone }: { k: ReactNode; v: ReactNode; mono?: boolean; tone?: Tone }) {
  return (
    <div className="kv">
      <span>{k}</span>
      <b className={(mono ? 'mono ltr ' : '') + (tone ?? '')}>{v}</b>
    </div>
  )
}

export function Mono({ children, tone, wrap }: { children: ReactNode; tone?: Tone; wrap?: boolean }) {
  return <code className={'mono ltr ' + (tone ?? '') + (wrap ? ' wrap' : '')}>{children}</code>
}

export function Stat({ label, value, tone, sub }: { label: ReactNode; value: ReactNode; tone?: Tone; sub?: ReactNode }) {
  return (
    <div className="stat">
      <span>{label}</span>
      <b className={tone}>{value}</b>
      {sub && <small>{sub}</small>}
    </div>
  )
}

export function Stack({ children, gap = 12, className = '' }: { children: ReactNode; gap?: number; className?: string }) {
  return (
    <div className={'stack ' + className} style={{ gap }}>
      {children}
    </div>
  )
}

export function Row({
  children,
  gap = 10,
  wrap = true,
  align = 'center',
  justify,
  className = ''
}: {
  children: ReactNode
  gap?: number
  wrap?: boolean
  align?: CSSProperties['alignItems']
  justify?: CSSProperties['justifyContent']
  className?: string
}) {
  return (
    <div
      className={'row ' + className}
      style={{ gap, flexWrap: wrap ? 'wrap' : 'nowrap', alignItems: align, justifyContent: justify }}
    >
      {children}
    </div>
  )
}

export function Cols({ children, min = 220, gap = 12 }: { children: ReactNode; min?: number; gap?: number }) {
  return (
    <div className="cols" style={{ gridTemplateColumns: `repeat(auto-fit,minmax(min(${min}px,100%),1fr))`, gap }}>
      {children}
    </div>
  )
}

export function Table({ head, rows, mono }: { head: ReactNode[]; rows: ReactNode[][]; mono?: boolean }) {
  return (
    <div className="tbl-wrap">
      <table className={'tbl' + (mono ? ' mono' : '')}>
        <thead>
          <tr>
            {head.map((h, i) => (
              <th key={i}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((c, j) => (
                <td key={j}>{c}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function Steps({
  steps,
  index,
  onIndex
}: {
  steps: { title: ReactNode; body?: ReactNode }[]
  index: number
  onIndex?: (i: number) => void
}) {
  return (
    <ol className="steps">
      {steps.map((s, i) => (
        <li key={i} className={i < index ? 'done' : i === index ? 'cur' : ''}>
          <button type="button" onClick={() => onIndex?.(i)}>
            <i>{fa(i + 1)}</i>
            <span>
              <b>{s.title}</b>
              {s.body && i === index && <small>{s.body}</small>}
            </span>
          </button>
        </li>
      ))}
    </ol>
  )
}

export function Log({ lines }: { lines: { text: ReactNode; tone?: Tone; t?: string }[] }) {
  return (
    <div className="log" role="log">
      {lines.length === 0 && <span className="log-empty">—</span>}
      {lines.map((l, i) => (
        <div key={i} className={'log-l ' + (l.tone ?? '')}>
          {l.t && <time className="mono">{l.t}</time>}
          <span>{l.text}</span>
        </div>
      ))}
    </div>
  )
}

export function Verdict({ ok, children }: { ok: boolean; children: ReactNode }) {
  return <div className={'verdict ' + (ok ? 'ok' : 'bad')}>{children}</div>
}

export function BitRow({ bits, mark }: { bits: string; mark?: (i: number) => boolean }) {
  return (
    <span className="bits mono ltr">
      {bits.split('').map((b, i) => (
        <i key={i} className={(b === '1' ? 'one ' : 'zero ') + (mark?.(i) ? 'mark' : '')}>
          {b}
        </i>
      ))}
    </span>
  )
}
