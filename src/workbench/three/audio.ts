let ctx: AudioContext | null = null
let master: GainNode | null = null

const muted = () => {
  try {
    return localStorage.getItem('seclab-sound') === 'off'
  } catch {
    return false
  }
}

const ensure = () => {
  if (muted()) return null
  if (!ctx) {
    const C = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!C) return null
    ctx = new C()
    master = ctx.createGain()
    master.gain.value = 0.18
    master.connect(ctx.destination)
  }
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

const tone = (f: number, dur: number, type: OscillatorType, vol: number, slide = 0, delay = 0) => {
  const c = ensure()
  if (!c || !master) return
  const o = c.createOscillator()
  const g = c.createGain()
  const t = c.currentTime + delay
  o.type = type
  o.frequency.setValueAtTime(f, t)
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + dur)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  o.connect(g)
  g.connect(master)
  o.start(t)
  o.stop(t + dur + 0.02)
}

export const sfx = {
  start: () => (tone(520, 0.12, 'sine', 0.5), tone(780, 0.18, 'sine', 0.4, 0, 0.1)),
  ok: () => tone(880, 0.07, 'sine', 0.25),
  block: () => (tone(220, 0.16, 'square', 0.35, -120), tone(150, 0.2, 'sawtooth', 0.2, -60, 0.05)),
  alert: () => (tone(1040, 0.1, 'triangle', 0.4), tone(1040, 0.1, 'triangle', 0.4, 0, 0.16)),
  breach: () => (tone(110, 0.6, 'sawtooth', 0.55, -60), tone(82, 0.7, 'square', 0.35, -30, 0.05)),
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.2, 'sine', 0.4, 0, i * 0.11))
}

export const unlock = () => {
  ensure()
}
