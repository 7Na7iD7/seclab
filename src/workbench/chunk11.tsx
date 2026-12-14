const ADDABLE: Kind[] = ['client', 'attacker', 'web', 'db', 'fw', 'ids', 'switch']

const sigOf = (t: Topology, f: Flow[]) =>
  JSON.stringify([t.nodes.map(({ x, y, ...rest }) => (void x, void y, rest)), t.links, f])

export default function NetworkBench() {
  const [preset, setPreset] = useState('flat')
  const [topo, setTopo] = useState<Topology>(() => buildPreset('flat'))
  const [flows, setFlows] = useState<Flow[]>(() => defaultFlows(buildPreset('flat')))
  const [sel, setSel] = useState<string | null>(null)
  const [linkMode, setLinkMode] = useState(false)
  const [linkFrom, setLinkFrom] = useState<string | null>(null)
  const [res, setRes] = useState<Result | null>(null)
  const [runSig, setRunSig] = useState('')
  const [cursor, setCursor] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)
  const raf = useRef(0)
  const [mode, setMode] = useState<'3d' | '2d'>('3d')
  const [view, setView] = useState<'iso' | 'top' | 'side'>('iso')
  const [sound, setSound] = useState(false)
  const [dark, setDark] = useState(() => document.documentElement.dataset.theme !== 'light')
  const lastTick = useRef(-1)

  useEffect(() => {
    const ob = new MutationObserver(() => setDark(document.documentElement.dataset.theme !== 'light'))
    ob.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    return () => ob.disconnect()
  }, [])

  const load = (id: string) => {
    const t = buildPreset(id)
    setPreset(id)
    setTopo(t)
    setFlows(defaultFlows(t))
    setSel(null)
    setLinkFrom(null)
    setRes(null)
    setCursor(0)
    setPlaying(false)
  }

  const run = () => {
    const r = simulate(topo, flows)
    setRes(r)
    setRunSig(sigOf(topo, flows))
    setCursor(0)
    setPlaying(true)
  }

  useEffect(() => {
    if (!playing) return
    let last = performance.now()
    const step = (now: number) => {
      const dt = (now - last) / 1000
      last = now
      setCursor((c) => {
        const n = c + dt * 7 * speed
        if (n >= TICKS + 2) {
          setPlaying(false)
          return TICKS + 2
        }
        return n
      })
      raf.current = requestAnimationFrame(step)
    }
    raf.current = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf.current)
  }, [playing, speed])

  const byTick = useMemo<SimEvent[][]>(() => {
    const out: SimEvent[][] = Array.from({ length: TICKS }, () => [])
    if (res) for (const e of res.events) out[e.t].push(e)
    return out
  }, [res])

  const story = useMemo(() => (res ? buildStory(res, topo) : []), [res, topo])
  const alertsAt = useMemo(() => alertTimes(res), [res])
  const tips = useMemo(() => (res ? insights(res, topo) : []), [res, topo])
  const current = useMemo(() => {
    let b: (typeof story)[number] | null = null
    for (const x of story) if (x.t <= cursor) b = x
    return b
  }, [story, cursor])

  useEffect(() => {
    if (!sound || !res) return
    const k = Math.floor(cursor)
    if (k === lastTick.current) return
    lastTick.current = k
    const evs = byTick[k] ?? []
    if (k === 0) sfx.start()
    if (evs.some((e) => e.verdict === 'dropped' && e.kind !== 'legit')) sfx.block()
    else if (evs.some((e) => e.kind === 'legit' && e.verdict === 'delivered') && k % 4 === 0) sfx.ok()
    if (res.alerts.some((a) => a.t === k)) sfx.alert()
    if (Object.values(res.compromisedAt).some((t) => t === k)) sfx.breach()
    if (k === TICKS && !res.leaked && !Object.keys(res.compromisedAt).length) sfx.win()
  }, [cursor, sound, res, byTick])

  const onSelect = useCallback(
    (id: string | null) => {
      if (linkMode && id) {
        if (!linkFrom) {
          setLinkFrom(id)
          setSel(id)
          return
        }
        if (linkFrom !== id) {
          setTopo((t) => {
            const exists = t.links.some(([a, b]) => (a === linkFrom && b === id) || (a === id && b === linkFrom))
            return { ...t, links: exists ? t.links.filter(([a, b]) => !((a === linkFrom && b === id) || (a === id && b === linkFrom))) : [...t.links, [linkFrom, id]] }
          })
        }
        setLinkFrom(null)
        return
      }
      setSel(id)
    },
    [linkMode, linkFrom]
  )

  const move = useCallback((id: string, x: number, y: number) => setTopo((t) => ({ ...t, nodes: t.nodes.map((n) => (n.id === id ? { ...n, x, y } : n)) })), [])

  const add = (k: Kind) => {
    const n = defaultNode(k, uid(k), 120 + ((topo.nodes.length * 83) % 640), 60 + ((topo.nodes.length * 61) % 380))
    setTopo({ ...topo, nodes: [...topo.nodes, n] })
    setSel(n.id)
  }

  const remove = (id: string) => {
    setTopo({ nodes: topo.nodes.filter((n) => n.id !== id), links: topo.links.filter(([a, b]) => a !== id && b !== id) })
    setSel(null)
  }

  const change = (n: Node) => setTopo({ ...topo, nodes: topo.nodes.map((x) => (x.id === n.id ? n : x)) })

  const stale = res !== null && runSig !== sigOf(topo, flows)
  const selected = topo.nodes.find((n) => n.id === sel) ?? null

  return (
    <div className="bn">
      <Panel
        title="میز کار شبکهٔ دفاعی"
        hint="درسنامهٔ ۹: فایروال، IDS/IPS، بخش‌بندی و اعتماد صفر"
        actions={
          <>
            <Badge tone={res ? (stale ? 'warn' : 'ok') : 'mute'}>{res ? (stale ? 'نیازمند اجرای دوباره' : 'اجرا شد') : 'اجرا نشده'}</Badge>
          </>
        }
      >
        <div className="bn-bar">
          <Seg value={preset} onChange={load} label="الگو" options={PRESETS.map((p) => ({ v: p.id, label: p.label }))} />
          <Row gap={6}>
            {ADDABLE.map((k) => (
              <Btn key={k} small onClick={() => add(k)} title={'افزودن ' + KIND_LABEL[k]}>
                {ICON[k]} {KIND_LABEL[k]}
              </Btn>
            ))}
          </Row>
          <Row gap={8}>
            <Btn small active={linkMode} onClick={() => (setLinkMode(!linkMode), setLinkFrom(null))} title="دو دستگاه را پشت‌سرهم انتخاب کنید تا اتصال برقرار یا حذف شود">
              🔗 {linkMode ? 'حالت اتصال روشن' : 'حالت اتصال'}
            </Btn>
            <Btn small onClick={() => setFlows(defaultFlows(topo))} title="جریان‌ها را از روی دستگاه‌های فعلی دوباره می‌سازد">
              ↻ بازسازی سناریو
            </Btn>
          </Row>
        </div>
        <p className="bn-note">{PRESETS.find((p) => p.id === preset)?.note}</p>
        <div className="bn-grid">
          <div className="bn-board glass">
            <div className="bn-viewbar">
              <Seg value={mode} onChange={setMode} label="نما" options={[{ v: '3d', label: 'سه‌بعدی' }, { v: '2d', label: 'دوبعدی' }]} />
              {mode === '3d' && <Seg value={view} onChange={setView} options={[{ v: 'iso', label: 'مورب' }, { v: 'top', label: 'از بالا' }, { v: 'side', label: 'روبه‌رو' }]} />}
              <Btn small active={sound} onClick={() => (unlock(), setSound(!sound))} title="صدای شبیه‌ساز">
                {sound ? '🔊 صدا روشن' : '🔈 صدا خاموش'}
              </Btn>
            </div>
            {mode === '3d' ? (
              <Board3D topo={topo} sel={sel} linkFrom={linkFrom} byTick={byTick} cursor={cursor} compromisedAt={res?.compromisedAt ?? {}} alertsAt={alertsAt} onSelect={onSelect} onMove={move} view={view} dark={dark} />
            ) : (
              <Board topo={topo} sel={sel} linkFrom={linkFrom} byTick={byTick} cursor={cursor} compromisedAt={res?.compromisedAt ?? {}} onSelect={onSelect} onMove={move} />
            )}
            <div className={'bn-story ' + (current ? current.tone : '')}>
              <b>{res ? (current ? current.text : 'سناریو در حال آغاز است…') : 'برای دیدن روایت لحظه‌به‌لحظهٔ حمله و دفاع، سناریو را اجرا کنید.'}</b>
              {res && (
                <div className="bn-beats">
                  {story.map((b, i) => (
                    <button key={i} className={'bn-beat ' + b.tone + (b.t <= cursor ? ' on' : '')} style={{ insetInlineStart: `${(b.t / TICKS) * 100}%` }} title={b.text} onClick={() => (setPlaying(false), setCursor(b.t))} />
                  ))}
                  <i className="bn-head" style={{ insetInlineStart: `${Math.min(100, (cursor / TICKS) * 100)}%` }} />
                </div>
              )}
            </div>
            <div className="bn-legend">
              <span><i style={{ background: 'var(--ok)' }} /> ترافیک مجاز</span>
              <span><i style={{ background: 'var(--bad)' }} /> حمله</span>
              <span><i style={{ background: 'var(--warn)' }} /> سیل</span>
