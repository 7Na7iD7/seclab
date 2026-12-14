export const defaultNode = (kind: Kind, id: string, x: number, y: number): Node => ({
  id,
  kind,
  name: KIND_LABEL[kind],
  x,
  y,
  rules: [],
  policy: 'allow',
  rateLimit: 0,
  mode: 'detect',
  ports: kind === 'web' ? [22, 80, 443] : kind === 'db' ? [5432] : kind === 'attacker' ? [443] : [],
  vulnerable: kind === 'web',
  capacity: kind === 'web' ? 40 : kind === 'db' ? 30 : 1000
})

export const byKind = (t: Topology, k: Kind): Node | undefined => t.nodes.find((n) => n.kind === k)

export const defaultFlows = (t: Topology): Flow[] => {
  const usr = byKind(t, 'client')
  const atk = byKind(t, 'attacker')
  const web = byKind(t, 'web')
  const db = byKind(t, 'db')
  const out: Flow[] = []
  const add = (f: Omit<Flow, 'enabled'> & { enabled?: boolean }, ok: boolean) => ok && out.push({ enabled: true, ...f })
  add({ id: 'f-legit-web', kind: 'legit', label: 'کاربر به وب‌سرور', src: usr?.id ?? '', dst: web?.id ?? '', port: 443, rate: 6, start: 0, end: TICKS }, !!usr && !!web)
  add({ id: 'f-legit-db', kind: 'legit', label: 'وب‌سرور به پایگاه داده', src: web?.id ?? '', dst: db?.id ?? '', port: 5432, rate: 3, start: 0, end: TICKS }, !!web && !!db)
  add({ id: 'f-scan-web', kind: 'scan', label: 'پویش وب‌سرور', src: atk?.id ?? '', dst: web?.id ?? '', port: 22, rate: 4, start: 4, end: 10 }, !!atk && !!web)
  add({ id: 'f-scan-db', kind: 'scan', label: 'پویش پایگاه داده', src: atk?.id ?? '', dst: db?.id ?? '', port: 5432, rate: 4, start: 4, end: 10 }, !!atk && !!db)
  add({ id: 'f-brute', kind: 'brute', label: 'حدس رمز SSH روی وب‌سرور', src: atk?.id ?? '', dst: web?.id ?? '', port: 22, rate: 8, start: 12, end: 20 }, !!atk && !!web)
  add({ id: 'f-flood', kind: 'flood', label: 'سیل درخواست به وب‌سرور', src: atk?.id ?? '', dst: web?.id ?? '', port: 443, rate: 150, start: 28, end: 48 }, !!atk && !!web)
  add({ id: 'f-exploit', kind: 'exploit', label: 'سوءاستفاده از وب‌سرور', src: atk?.id ?? '', dst: web?.id ?? '', port: 443, rate: 1, start: 52, end: 55 }, !!atk && !!web)
  add({ id: 'f-lateral', kind: 'lateral', label: 'حرکت از وب‌سرور به پایگاه داده', src: web?.id ?? '', dst: db?.id ?? '', port: 5432, rate: 4, start: 58, end: 64 }, !!web && !!db)
  add({ id: 'f-exfil', kind: 'exfil', label: 'خروج داده از پایگاه داده', src: db?.id ?? '', dst: atk?.id ?? '', port: 443, rate: 5, start: 66, end: 76 }, !!db && !!atk)
  return out
}

const adjacency = (t: Topology): Map<string, string[]> => {
  const m = new Map<string, string[]>()
  for (const n of t.nodes) m.set(n.id, [])
  for (const [a, b] of t.links) {
    m.get(a)?.push(b)
    m.get(b)?.push(a)
  }
  return m
}

export const route = (t: Topology, src: string, dst: string): string[] | null => {
  const adj = adjacency(t)
  if (!adj.has(src) || !adj.has(dst)) return null
  const prev = new Map<string, string | null>([[src, null]])
  const q = [src]
  while (q.length) {
    const cur = q.shift() as string
    if (cur === dst) break
    for (const nx of adj.get(cur) ?? []) {
      if (!prev.has(nx)) {
        prev.set(nx, cur)
        q.push(nx)
      }
    }
  }
  if (!prev.has(dst)) return null
  const path: string[] = []
  for (let c: string | null = dst; c; c = prev.get(c) ?? null) path.unshift(c)
  return path
}

export const matchRule = (rules: Rule[], src: string, dst: string, port: number): Rule | undefined =>
  rules.find((r) => (r.from === '*' || r.from === src) && (r.to === '*' || r.to === dst) && (r.port === 0 || r.port === port))

const mulberry = (seed: number) => {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const emptyStat = (): FlowStat => ({ sent: 0, delivered: 0, dropped: { firewall: 0, rate: 0, ips: 0, closed: 0, overload: 0, noroute: 0, nofoothold: 0 } })

type Pkt = { flow: Flow; order: number }

export const simulate = (t: Topology, flows: Flow[], seed = 7): Result => {
  const nodes = new Map(t.nodes.map((n) => [n.id, n]))
  const rand = mulberry(seed)
  const active = flows.filter((f) => f.enabled && nodes.has(f.src) && nodes.has(f.dst))
  const events: SimEvent[] = []
  const alerts: Alert[] = []
  const milestones: Milestone[] = []
  const compromisedAt: Record<string, number> = {}
  const perFlow: Record<string, FlowStat> = {}
  const series: Point[] = []
  const discovered = new Set<string>()
  const bruteHits: Record<string, number> = {}
  const routes = new Map<string, string[] | null>()
  const getRoute = (a: string, b: string) => {
    const k = a + '>' + b
    if (!routes.has(k)) routes.set(k, route(t, a, b))
    return routes.get(k) as string[] | null
  }
  let leakedPackets = 0
  const mark = (tick: number, text: string, tone: Milestone['tone'], node?: string) => milestones.push({ t: tick, text, tone, node })

  for (const f of active) perFlow[f.id] = emptyStat()

  for (let tick = 0; tick < TICKS; tick++) {
    const pkts: Pkt[] = []
    for (const f of active) {
      if (tick < f.start || tick >= f.end) continue
      for (let i = 0; i < f.rate; i++) pkts.push({ flow: f, order: rand() })
    }
    pkts.sort((a, b) => a.order - b.order)
    const fwCount = new Map<string, number>()
    const hostLoad = new Map<string, number>()
    let legitSent = 0
    let legitOk = 0

    for (const { flow } of pkts) {
      const st = perFlow[flow.id]
      if ((flow.kind === 'lateral' || flow.kind === 'exfil') && compromisedAt[flow.src] === undefined) {
        st.dropped.nofoothold++
        continue
      }
      st.sent++
      if (flow.kind === 'legit') legitSent++
      const path = getRoute(flow.src, flow.dst)
      const finish = (verdict: SimEvent['verdict'], stop: number, reason?: Reason, at?: string) => {
        events.push({ t: tick, flow: flow.id, kind: flow.kind, path: path ?? [flow.src], stop, verdict, reason, at })
        if (verdict === 'dropped' && reason) st.dropped[reason]++
        if (verdict === 'delivered') {
          st.delivered++
          if (flow.kind === 'legit') legitOk++
        }
      }
      if (!path) {
        finish('dropped', 0, 'noroute', flow.src)
        continue
      }
      let dropped = false
      for (let i = 1; i < path.length; i++) {
        const nd = nodes.get(path[i]) as Node
        const last = i === path.length - 1
        if (nd.kind === 'fw') {
          if (nd.rateLimit > 0) {
            const key = nd.id + ':' + flow.src
            const c = fwCount.get(key) ?? 0
            fwCount.set(key, c + 1)
            if (c >= nd.rateLimit) {
              finish('dropped', i, 'rate', nd.id)
              dropped = true
              break
            }
          }
          const r = matchRule(nd.rules, flow.src, flow.dst, flow.port)
          const act = r ? r.action : nd.policy
          if (act === 'deny') {
            finish('dropped', i, 'firewall', nd.id)
            dropped = true
            break
          }
        } else if (nd.kind === 'ids') {
          if (MALICIOUS(flow.kind) && DETECTABLE[flow.kind]) {
            const blocked = nd.mode === 'prevent'
            alerts.push({ t: tick, ids: nd.id, flow: flow.id, kind: flow.kind, blocked })
            if (blocked) {
              finish('dropped', i, 'ips', nd.id)
              dropped = true
              break
            }
          }
        } else if (last) {
          if (!nd.ports.includes(flow.port)) {
            finish('dropped', i, 'closed', nd.id)
            dropped = true
            break
          }
          const load = (hostLoad.get(nd.id) ?? 0) + 1
          hostLoad.set(nd.id, load)
          if (load > nd.capacity) {
            finish('dropped', i, 'overload', nd.id)
            dropped = true
            break
          }
        }
      }
      if (dropped) continue
      finish('delivered', path.length - 1)
      const dst = nodes.get(flow.dst) as Node
      if (flow.kind === 'scan') {
        const key = dst.id + ':' + flow.port
        if (!discovered.has(key)) {
          discovered.add(key)
          mark(tick, `پویش یافت: ${dst.name} پورت ${flow.port} باز است`, 'warn', dst.id)
