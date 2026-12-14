export const gcd = (a: bigint, b: bigint): bigint => (b === 0n ? a : gcd(b, a % b))

export const modpow = (b: bigint, e: bigint, m: bigint): bigint => {
  let r = 1n
  let x = b % m
  let k = e
  while (k > 0n) {
    if (k & 1n) r = (r * x) % m
    x = (x * x) % m
    k >>= 1n
  }
  return r
}

export const isPrime = (n: bigint): boolean => {
  if (n < 2n) return false
  for (let i = 2n; i * i <= n; i++) if (n % i === 0n) return false
  return true
}

export const modinv = (e: bigint, phi: bigint): bigint | null => {
  for (let d = 1n; d < phi; d++) if ((e * d) % phi === 1n) return d
  return null
}

export type Rsa = { n: bigint; phi: bigint; d: bigint | null; error?: string }

export const rsaSetup = (p: bigint, q: bigint, e: bigint): Rsa => {
  if (!isPrime(p) || !isPrime(q)) return { n: p * q, phi: 0n, d: null, error: 'p و q باید اول باشند.' }
  if (p === q) return { n: p * q, phi: 0n, d: null, error: 'p و q باید متفاوت باشند.' }
  const phi = (p - 1n) * (q - 1n)
  if (e <= 1n || e >= phi || gcd(e, phi) !== 1n) return { n: p * q, phi, d: null, error: 'e باید با φ(n) نسبت به هم اول باشد.' }
  return { n: p * q, phi, d: modinv(e, phi) }
}

export const factor = (n: bigint): [bigint, bigint] | null => {
  for (let i = 2n; i * i <= n; i++) if (n % i === 0n) return [i, n / i]
  return null
}

export const dhPublic = (g: bigint, secret: bigint, p: bigint): bigint => modpow(g, secret, p)
