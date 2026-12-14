  ),
  upload: <path d="M12 20V9M7 13l5-5 5 5M5 4h14" />,
  trash: <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6" />,
  timer: (
    <>
      <circle cx="12" cy="13" r="8" />
      <path d="M12 9v4l2.5 2M9.5 3h5" />
    </>
  ),
  pointer: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 3v3M12 18v3M3 12h3M18 12h3" />
    </>
  ),
  note: (
    <>
      <path d="M6 3h9l4 4v14H6z" />
      <path d="M14 3v5h5M9 13h7M9 17h5" />
    </>
  ),
  external: <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />,
  play: <path d="M8 5v14l11-7z" />,
  pause: <path d="M8 5v14M16 5v14" />,
  download: <path d="M12 4v11M7 11l5 5 5-5M5 20h14" />,
  wifiOff: <path d="M3 3l18 18M8.5 16.5a5 5 0 0 1 5.8-.8M5 12.8a10 10 0 0 1 3.3-2M10.7 6.1A14 14 0 0 1 21 9.5M2 9.5a14 14 0 0 1 3-2M12 20h.01" />,
  expand: <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
}

export const CHAPTER_ICONS: Record<number, string> = { 1: 'shieldCheck', 2: 'target', 3: 'bug', 4: 'key', 5: 'lock', 6: 'hash', 7: 'fingerprint', 8: 'door', 9: 'wall', 10: 'code', 11: 'siren', 12: 'landmark' }

export const BENCH_ICONS: Record<string, string> = { network: 'wall', portal: 'spider', crypto: 'lock', password: 'vault', risk: 'target', access: 'door', incident: 'siren', cia: 'shieldCheck', attack: 'bug' }

export function Icon({ name, size = 20, stroke = 1.7, style }: { name: string; size?: number; stroke?: number; style?: CSSProperties }) {
  return (
    <svg className="ico" viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" aria-hidden style={style}>
      {P[name] ?? P.sparkle}
    </svg>
  )
}

export function IconTile({ name, color, size = 44, glyph }: { name: string; color: string; size?: number; glyph?: number }) {
  return (
    <span className="itile" style={{ ['--c' as string]: color, width: size, height: size }} aria-hidden>
      <Icon name={name} size={glyph ?? Math.round(size * 0.5)} />
    </span>
  )
}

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
