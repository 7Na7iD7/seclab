export const caesar = (text: string, k: number): string =>
  text.replace(/[A-Za-z]/g, (ch) => {
    const base = ch <= 'Z' ? 65 : 97
    return String.fromCharCode(((((ch.charCodeAt(0) - base + k) % 26) + 26) % 26) + base)
  })

const FREQ = 'ETAOINSHRDLU'

export const englishScore = (s: string): number => {
  let n = 0
  for (const ch of s.toUpperCase()) {
    const i = FREQ.indexOf(ch)
    if (i >= 0) n += FREQ.length - i
  }
  return n
}

export const bestShift = (cipher: string): number => {
  let best = 0
  let score = -1
  for (let k = 0; k < 26; k++) {
    const s = englishScore(caesar(cipher, -k))
    if (s > score) {
      score = s
      best = k
    }
  }
  return best
}

export const lcg = (seed: number) => {
  let s = seed >>> 0
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0
    return s
  }
}

export const keyspaceSeconds = (bits: number, guessesPerSecond = 1e12): number => Math.pow(2, bits) / 2 / guessesPerSecond
