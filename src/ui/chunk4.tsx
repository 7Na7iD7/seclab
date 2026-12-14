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
