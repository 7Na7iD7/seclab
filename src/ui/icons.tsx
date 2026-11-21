import type { CSSProperties, ReactNode } from 'react'

const P: Record<string, ReactNode> = {
  shield: <path d="M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6z" />,
  shieldCheck: (
    <>
      <path d="M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6z" />
      <path d="m9 12 2.2 2.2L15 10" />
    </>
  ),
  target: (
    <>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="5" />
      <circle cx="12" cy="12" r="1.2" />
    </>
  ),
  bug: (
    <>
      <rect x="8" y="8" width="8" height="11" rx="4" />
      <path d="M12 8V5M9 5.5 10 8M15 5.5 14 8M8 12H4M16 12h4M8 16l-3 2M16 16l3 2M8 9 5 7M16 9l3-2" />
    </>
  ),
  key: (
    <>
      <circle cx="8" cy="15" r="4" />
      <path d="m11 12 9-9M16 7l3 3M14 9l2 2" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="11" width="14" height="9" rx="2.5" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3M12 15v2" />
    </>
  ),
  hash: <path d="M5 9h14M5 15h14M10 4 8 20M16 4l-2 16" />,
  fingerprint: <path d="M12 11v3a6 6 0 0 1-1 3M8 14a4 4 0 0 1 8-2v2M5 12a7 7 0 0 1 14 0v2a9 9 0 0 1-1.5 5M8.5 20a10 10 0 0 0 1.2-3M3.5 9A9 9 0 0 1 12 3a9 9 0 0 1 8.5 6" />,
  door: (
    <>
      <path d="M6 21V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17M3 21h18" />
      <circle cx="14.5" cy="12" r=".9" />
    </>
  ),
  wall: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2.5" />
      <path d="M3 9.3h18M3 14.6h18M9 4v5.3M15 9.3v5.3M9 14.6V20" />
    </>
  ),
  code: <path d="m8 8-4 4 4 4M16 8l4 4-4 4M14 4l-4 16" />,
  siren: <path d="M7 18v-6a5 5 0 0 1 10 0v6M5 21h14M12 3v2M4.5 6.5l1.4 1.4M19.5 6.5l-1.4 1.4M3 18h18" />,
  landmark: <path d="M3 21h18M5 21V10M9.5 21V10M14.5 21V10M19 21V10M2.5 9 12 3l9.5 6z" />,
  flask: (
    <>
      <path d="M9 3h6M10 3v6L4.6 18.6A1.6 1.6 0 0 0 6 21h12a1.6 1.6 0 0 0 1.4-2.4L14 9V3" />
      <path d="M7.5 15h9" />
    </>
  ),
  book: (
    <>
      <path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z" />
      <path d="M4 19V5M8 7h7" />
    </>
  ),
  layers: <path d="m12 3 9 5-9 5-9-5zM3 13l9 5 9-5M3 17.5l9 5 9-5" />,
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-4-4" />
    </>
  ),
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </>
  ),
  moon: <path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z" />,
  home: <path d="m3 11 9-8 9 8M5 10v10h5v-6h4v6h5V10" />,
  grid: (
    <>
      <rect x="3.5" y="3.5" width="7" height="7" rx="2" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="2" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="2" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="2" />
    </>
  ),
  present: (
    <>
      <rect x="3" y="4" width="18" height="12" rx="2.5" />
      <path d="M12 16v4M8 20h8M10.5 8.5v3l3-1.5z" />
    </>
  ),
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  arrowL: <path d="M19 12H5m6-6-6 6 6 6" />,
  arrowR: <path d="M5 12h14m-6-6 6 6-6 6" />,
  alert: <path d="M12 4 2.5 20h19zM12 10v4.5M12 17.5v.2" />,
  bolt: <path d="M13 2 4 14h7l-1 8 9-12h-7z" />,
  globe: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" />
    </>
  ),
  database: (
    <>
      <ellipse cx="12" cy="5.5" rx="8" ry="3" />
      <path d="M4 5.5v13c0 1.7 3.6 3 8 3s8-1.3 8-3v-13M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3" />
    </>
  ),
  users: (
    <>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.7a3.5 3.5 0 0 1 0 6.6M18 14a6.5 6.5 0 0 1 3.5 6" />
    </>
  ),
  quiz: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 9.5a2.5 2.5 0 1 1 3.6 2.2c-.7.4-1.1.9-1.1 1.8M12 17v.2" />
    </>
  ),
  terminal: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2.5" />
      <path d="m7 9 3 3-3 3M13 15h4" />
    </>
  ),
  radar: (
    <>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="4.5" />
      <path d="M12 12 18 6" />
    </>
  ),
  spider: (
    <>
      <circle cx="12" cy="13" r="3.2" />
      <path d="M12 9.8V6M9 12 4 9M9 14l-5 2M15 12l5-3M15 14l5 2M10 15.8 7 20M14 15.8 17 20" />
    </>
  ),
  vault: (
    <>
      <rect x="3" y="4" width="18" height="15" rx="2.5" />
      <circle cx="12" cy="11.5" r="3.5" />
      <path d="M12 8v7M8.5 11.5h7M7 19v2M17 19v2" />
    </>
  ),
  sparkle: <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z" />,
  gear: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2.5v3M12 18.5v3M4.2 6.5l2.6 1.5M17.2 16l2.6 1.5M4.2 17.5 6.8 16M17.2 8l2.6-1.5M2.5 12h3M18.5 12h3" />
    </>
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
