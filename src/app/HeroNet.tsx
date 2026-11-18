import { useEffect, useRef } from 'react'

const NODES = [
  { name: 'Alice', x: 0.1, y: 0.5, c: '#5ee1ff' },
  { name: 'Bob', x: 0.46, y: 0.5, c: '#3ddc97' },
  { name: 'Eve', x: 0.28, y: 0.16, c: '#ffb84d' },
  { name: 'Mallory', x: 0.28, y: 0.84, c: '#ff5d73' },
  { name: 'Trudy', x: 0.46, y: 0.86, c: '#8b7cff' }
]

export default function HeroNet() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const cv = ref.current
    if (!cv) return
    const ctx = cv.getContext('2d')
    if (!ctx) return
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    let w = 0
    let h = 0
    const fit = () => {
      const r = cv.getBoundingClientRect()
      const d = Math.min(2, devicePixelRatio || 1)
      w = r.width
      h = r.height
      cv.width = w * d
      cv.height = h * d
      ctx.setTransform(d, 0, 0, d, 0, 0)
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(cv)
    let id = 0
    const draw = (now: number) => {
      const t = now / 1000
      ctx.clearRect(0, 0, w, h)
      const P = NODES.map((n) => ({ ...n, px: n.x * w, py: n.y * h }))
      const [a, b, e, m, tr] = P
      const link = (p: typeof a, q: typeof a, dash: boolean, col: string) => {
        ctx.strokeStyle = col
        ctx.globalAlpha = 0.35
        ctx.setLineDash(dash ? [5, 6] : [])
        ctx.lineWidth = 1.5
        ctx.beginPath()
        ctx.moveTo(p.px, p.py)
        ctx.lineTo(q.px, q.py)
        ctx.stroke()
        ctx.setLineDash([])
        ctx.globalAlpha = 1
      }
      link(a, b, false, '#5ee1ff')
      link(e, { ...a, px: (a.px + b.px) / 2, py: a.py }, true, '#ffb84d')
      link(m, { ...a, px: (a.px + b.px) / 2 + 20, py: a.py }, true, '#ff5d73')
      link(tr, b, true, '#8b7cff')
      for (let k = 0; k < 4; k++) {
        const u = calm ? 0.2 + k * 0.2 : (t * 0.25 + k / 4) % 1
        const x = a.px + (b.px - a.px) * u
        const y = a.py
        const tampered = u > 0.45 && u < 0.62 && k % 2 === 1
        ctx.fillStyle = tampered ? '#ff5d73' : '#5ee1ff'
        ctx.shadowColor = ctx.fillStyle
        ctx.shadowBlur = 14
        ctx.fillRect(x - 6, y - 6, 12, 12)
        ctx.shadowBlur = 0
      }
      for (const n of P) {
        const pulse = calm ? 0 : Math.sin(t * 2 + n.x * 9) * 2
        ctx.fillStyle = n.c + '30'
        ctx.beginPath()
        ctx.arc(n.px, n.py, 26 + pulse, 0, 7)
        ctx.fill()
        ctx.fillStyle = n.c
        ctx.beginPath()
        ctx.arc(n.px, n.py, 9, 0, 7)
        ctx.fill()
        ctx.font = "600 12px 'JetBrains Mono',monospace"
        ctx.textAlign = 'center'
        ctx.fillStyle = n.c
        ctx.fillText(n.name, n.px, n.py + 44)
      }
      if (!calm) id = requestAnimationFrame(draw)
    }
    id = requestAnimationFrame(draw)
    return () => {
      cancelAnimationFrame(id)
      ro.disconnect()
    }
  }, [])
  return <canvas ref={ref} aria-hidden />
}
