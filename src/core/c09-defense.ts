export type Tool = 'ids' | 'ips' | 'edr' | 'siem' | 'waf' | 'honeypot'
export type Cap = 'detect' | 'block' | 'correlate'
export type EventId = 'scan' | 'malware' | 'sqli' | 'login' | 'lateral'

export const TOOLS: Tool[] = ['ids', 'ips', 'edr', 'siem', 'waf', 'honeypot']
export const CAPS: Cap[] = ['detect', 'block', 'correlate']
export const TOOL_LABEL: Record<Tool, string> = { ids: 'IDS', ips: 'IPS', edr: 'EDR', siem: 'SIEM', waf: 'WAF', honeypot: 'Honeypot' }
export const CAP_LABEL: Record<Cap, string> = { detect: 'تشخیص', block: 'مسدودسازی', correlate: 'همبسته‌سازی' }

export const EVENTS: { id: EventId; label: string; note: string }[] = [
  { id: 'scan', label: 'پویش درگاه‌ها از اینترنت', note: 'ترافیک شبکه‌ای با الگوی پویش' },
  { id: 'malware', label: 'بدافزار روی لپ‌تاپ کارمند', note: 'رفتار مشکوک فرایند روی میزبان' },
  { id: 'sqli', label: 'درخواست تزریق SQL به سایت', note: 'الگوی حمله در لایهٔ HTTP' },
  { id: 'login', label: 'ورود مشکوک از کشور غیرمعمول', note: 'ناهنجاری در لاگ احراز هویت' },
  { id: 'lateral', label: 'حرکت جانبی بین سرورها', note: 'اتصال غیرعادی داخل شبکه' }
]

export const MATRIX: Record<EventId, Partial<Record<Tool, Cap[]>>> = {
  scan: { ids: ['detect'], ips: ['detect', 'block'], siem: ['correlate'], honeypot: ['detect'] },
  malware: { edr: ['detect', 'block'], siem: ['correlate'], ids: ['detect'] },
  sqli: { waf: ['detect', 'block'], ips: ['detect', 'block'], ids: ['detect'], siem: ['correlate'] },
  login: { siem: ['detect', 'correlate'], edr: ['detect'] },
  lateral: { ids: ['detect'], edr: ['detect', 'block'], siem: ['correlate'], honeypot: ['detect'], ips: ['block'] }
}

export type Coverage = { caps: Record<Cap, Tool[]>; score: number }

export function coverage(event: EventId, enabled: Tool[]): Coverage {
  const caps: Record<Cap, Tool[]> = { detect: [], block: [], correlate: [] }
  for (const t of enabled) for (const c of MATRIX[event][t] || []) caps[c].push(t)
  const score = CAPS.filter((c) => caps[c].length > 0).length / CAPS.length
  return { caps, score }
}

export function totalCoverage(enabled: Tool[]): number {
  let s = 0
  for (const e of EVENTS) s += coverage(e.id, enabled).score
  return s / EVENTS.length
}
