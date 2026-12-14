export const modpow = (base: bigint, exp: bigint, mod: bigint): bigint => {
  if (mod === 1n) return 0n
  let r = 1n
  let b = ((base % mod) + mod) % mod
  let e = exp
  while (e > 0n) {
    if (e & 1n) r = (r * b) % mod
    b = (b * b) % mod
    e >>= 1n
  }
  return r
}

export const gcd = (a: bigint, b: bigint): bigint => (b === 0n ? (a < 0n ? -a : a) : gcd(b, a % b))

export const modinv = (a: bigint, m: bigint): bigint | null => {
  let [r0, r1] = [((a % m) + m) % m, m]
  let [s0, s1] = [1n, 0n]
  while (r1 !== 0n) {
    const q = r0 / r1
    ;[r0, r1] = [r1, r0 - q * r1]
    ;[s0, s1] = [s1, s0 - q * s1]
  }
  return r0 === 1n ? ((s0 % m) + m) % m : null
}

export const isPrime = (n: bigint): boolean => {
  if (n < 2n) return false
  if (n < 4n) return true
  if (n % 2n === 0n) return false
  for (let i = 3n; i * i <= n; i += 2n) if (n % i === 0n) return false
  return true
}

export type RsaParams = {
  p: bigint
  q: bigint
  e: bigint
  n: bigint
  phi: bigint
  d: bigint | null
  errors: string[]
}

export const rsaParams = (p: bigint, q: bigint, e: bigint): RsaParams => {
  const errors: string[] = []
  if (!isPrime(p)) errors.push('p عدد اول نیست')
  if (!isPrime(q)) errors.push('q عدد اول نیست')
  if (p === q) errors.push('p و q باید متفاوت باشند')
  const n = p * q
  const phi = (p - 1n) * (q - 1n)
  if (e <= 1n || e >= phi) errors.push('باید ۱ < e < φ(n) باشد')
  else if (gcd(e, phi) !== 1n) errors.push('e باید نسبت به φ(n) اول باشد')
  const d = errors.length ? null : modinv(e, phi)
  return { p, q, e, n, phi, d, errors }
}

export const rsaTable = (n: bigint, e: bigint, d: bigint): { m: bigint; c: bigint; back: bigint }[] => {
  const rows: { m: bigint; c: bigint; back: bigint }[] = []
  for (let m = 0n; m < n; m++) {
    const c = modpow(m, e, n)
    rows.push({ m, c, back: modpow(c, d, n) })
  }
  return rows
}

export const trialFactor = (n: bigint, limit = 5_000_000n): { factor: bigint | null; steps: number } => {
  if (n % 2n === 0n) return { factor: 2n, steps: 1 }
  let steps = 1
  for (let i = 3n; i * i <= n && i < limit; i += 2n) {
    steps++
    if (n % i === 0n) return { factor: i, steps }
  }
  return { factor: null, steps }
}

export const dhPublic = (g: bigint, secret: bigint, p: bigint): bigint => modpow(g, secret, p)

export const dhShared = (pub: bigint, secret: bigint, p: bigint): bigint => modpow(pub, secret, p)
