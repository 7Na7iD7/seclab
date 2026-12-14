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
