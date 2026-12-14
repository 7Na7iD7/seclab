export type SecretRule = { id: string; name: string; re: RegExp; severity: 'high' | 'med' }

export const RULES: SecretRule[] = [
  { id: 'aws', name: 'کلید دسترسی AWS', re: /\bAKIA[0-9A-Z]{16}\b/g, severity: 'high' },
  { id: 'pem', name: 'کلید خصوصی PEM', re: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/g, severity: 'high' },
  { id: 'gh', name: 'توکن GitHub', re: /\bgh[pousr]_[A-Za-z0-9]{20,}\b/g, severity: 'high' },
  { id: 'jwt', name: 'توکن JWT', re: /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{4,}/g, severity: 'med' },
  { id: 'url', name: 'گذرواژه در نشانی اتصال', re: /\b[a-z]+:\/\/[^\s:@/]+:[^\s@/]+@[^\s'"]+/gi, severity: 'high' },
  {
    id: 'kv',
    name: 'مقدار حساس ثابت در کد',
    re: /(?:password|passwd|secret|api[_-]?key|token)\w*\s*[:=]\s*['"][^'"\s]{6,}['"]/gi,
    severity: 'high'
  }
]

export type Finding = { rule: SecretRule; line: number; text: string }

export const mask = (s: string): string => (s.length <= 8 ? '••••' : s.slice(0, 4) + '••••' + s.slice(-2))

export const scan = (code: string): Finding[] => {
  const out: Finding[] = []
  code.split('\n').forEach((ln, i) => {
    for (const rule of RULES) {
      const re = new RegExp(rule.re.source, rule.re.flags)
      let m: RegExpExecArray | null
      while ((m = re.exec(ln))) {
        out.push({ rule, line: i + 1, text: mask(m[0]) })
        if (m[0].length === 0) re.lastIndex++
      }
    }
  })
  return out
}
