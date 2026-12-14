export default function DeckPage({ n, i }: { n: number; i: number }) {
  const ch = chapterByN(n)
  const visited = useStore((s) => s.visited)
  const visit = useStore((s) => s.visit)
  const focus = useStore((s) => s.focus)
  const setFocus = useStore((s) => s.setFocus)
  const [over, setOver] = useState(false)
  const calm = useReducedMotion()
  const notesOn = usePresent((p) => p.notes)
  const laserOn = usePresent((p) => p.laser)
  const dir = useRef(1)
  const prev = useRef(i)

  const items = useMemo<Item[]>(() => (ch ? deckItems(ch) : []), [ch])
  const last = items.length - 1
  const idx = Math.min(Math.max(0, i), last)
  if (prev.current !== idx) {
    dir.current = idx > prev.current ? 1 : -1
    prev.current = idx
  }

  useDeckSync('c', n, idx)

  const to = useCallback((k: number) => go(`/c/${n}/${Math.min(last, Math.max(0, k))}`), [n, last])

  useEffect(() => {
    const it = items[idx]
    if (it?.kind === 'slide') visit(`${n}.${it.s.id}`)
  }, [idx, items, n, visit])

  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (/INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement)?.tagName ?? '')) return
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if (e.key === 'ArrowLeft' || e.key === 'PageDown' || e.key === ' ') {
        e.preventDefault()
        to(idx + 1)
      } else if (e.key === 'ArrowRight' || e.key === 'PageUp') {
        e.preventDefault()
        to(idx - 1)
      } else if (e.key === 'Home') to(0)
      else if (e.key === 'End') to(last)
      else if (e.key.toLowerCase() === 'o') setOver((v) => !v)
      else if (e.key.toLowerCase() === 'f') toggleFocus()
      else if (e.key.toLowerCase() === 'n') usePresent.getState().toggleNotes()
      else if (e.key.toLowerCase() === 'l') usePresent.getState().toggleLaser()
      else if (e.key.toLowerCase() === 't') {
        const t = usePresent.getState()
        if (t.running) t.pause()
        else t.start()
      } else if (e.key.toLowerCase() === 'p') openPresenter()
    }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  })

  useEffect(() => {
    document.body.classList.toggle('focus-mode', focus)
    return () => document.body.classList.remove('focus-mode')
  }, [focus])

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [idx, n])

  const openPresenter = () => {
    window.open(href(`/presenter/${n}/${idx}`), 'seclab-presenter', 'width=1180,height=760')
  }

  const toggleFocus = () => {
    const next = !useStore.getState().focus
    setFocus(next)
    try {
      if (next) void document.documentElement.requestFullscreen?.()
      else if (document.fullscreenElement) void document.exitFullscreen()
    } catch {
      return
    }
  }

  if (!ch) return <div className="glass" style={{ padding: 30 }}>فصل پیدا نشد. <a href={href('/')}>بازگشت</a></div>

  const seen = ch.slides.filter((s) => visited[`${n}.${s.id}`]).length
  const cur = items[idx]
  const motionProps = calm
    ? {}
    : {
        initial: { opacity: 0, x: -28 * dir.current },
        animate: { opacity: 1, x: 0 },
        exit: { opacity: 0, x: 28 * dir.current },
        transition: { duration: 0.22 }
      }

  return (
    <div className={'deck' + (focus ? ' full' : '')} style={{ ['--ch' as string]: ch.accent, ['--acc' as string]: ch.accent, ['--acc2' as string]: `color-mix(in srgb, ${ch.accent} 55%, #8b7cff)`, ['--acc-s' as string]: `color-mix(in srgb, ${ch.accent} 14%, transparent)` }}>
      {!focus && (
        <nav className="panel rail" aria-label="اسلایدهای فصل">
          <h4>
            <IconTile name={CHAPTER_ICONS[ch.n]} color={ch.accent} size={30} /> فصل {fa(ch.n)}
          </h4>
          <button type="button" className={idx === 0 ? 'on' : ''} onClick={() => to(0)}>
            <span className="rn">•</span>
            <span>مقدمه و اهداف</span>
          </button>
          {ch.slides.map((s, k) => (
            <button key={s.id} type="button" className={idx === k + 1 ? 'on' : ''} onClick={() => to(k + 1)}>
              <span className="rn">{s.ref}</span>
              <span>{s.title}</span>
              {visited[`${n}.${s.id}`] && <span className="tick"><Icon name="check" size={13} stroke={2.4} /></span>}
            </button>
          ))}
          <button type="button" className={idx === last ? 'on' : ''} onClick={() => to(last)}>
            <span className="rn">؟</span>
            <span>مرور فصل</span>
          </button>
        </nav>
      )}
      <div className="stage">
        <span className="deck-wm" aria-hidden>
          <Icon name={CHAPTER_ICONS[ch.n]} size={460} stroke={0.5} />
        </span>
        <div className="stage-top">
          <div className="crumb">
            <a href={href('/')}>خانه</a>
            <span>/</span>
            <b style={{ color: 'var(--ink)' }}>
              <IconTile name={CHAPTER_ICONS[ch.n]} color={ch.accent} size={34} /> {ch.title}
            </b>
          </div>
          <div className="progress" aria-label="پیشرفت فصل">
            <i style={{ width: (seen / Math.max(1, ch.slides.length)) * 100 + '%' }} />
          </div>
          <Btn small onClick={() => setOver((v) => !v)} active={over} title="نمای کلی (O)">
            <Icon name="grid" size={14} /> نمای کلی
          </Btn>
          <TimerChip />
          <Btn small onClick={() => usePresent.getState().toggleNotes()} active={notesOn} title="یادداشت سخنران (N)">
            <Icon name="note" size={14} /> یادداشت
          </Btn>
          <Btn small onClick={() => usePresent.getState().toggleLaser()} active={laserOn} title="اشاره‌گر لیزری (L)">
            <Icon name="pointer" size={14} /> لیزر
          </Btn>
          <Btn small onClick={openPresenter} title="نمای سخنران در پنجرهٔ جدا (P)">
            <Icon name="external" size={14} /> نمای سخنران
          </Btn>
          <Btn small onClick={toggleFocus} active={focus} title="حالت ارائهٔ تمام‌صفحه (F)">
            <Icon name="present" size={14} /> ارائه
          </Btn>
        </div>
        {over ? (
          <div className="overview">
            {items.map((it, k) => (
              <button
                key={k}
                type="button"
                className={'ov' + (k === idx ? ' on' : '')}
                onClick={() => {
                  setOver(false)
                  to(k)
                }}
              >
                <small>{it.kind === 'slide' ? it.s.ref : it.kind === 'intro' ? 'مقدمه' : 'مرور'}</small>
                <b>{it.kind === 'slide' ? it.s.title : it.kind === 'intro' ? ch.title : 'پرسش‌های مرور فصل'}</b>
                {it.kind === 'slide' && it.s.lab && <Badge tone="ok">آزمایشگاه</Badge>}
              </button>
            ))}
          </div>
        ) : (
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={idx} {...motionProps}>
              {cur.kind === 'intro' && <Intro ch={ch} />}
              {cur.kind === 'slide' && <SlideView n={n} s={cur.s} />}
              {cur.kind === 'quiz' && <MiniQuiz ch={ch} />}
            </motion.div>
          </AnimatePresence>
        )}
        <div className="slide-nav" hidden={focus}>
          <Btn onClick={() => to(idx - 1)} disabled={idx === 0}>
            → قبلی
          </Btn>
          <div className="dots">
            {items.map((_, k) => (
              <button
                key={k}
                type="button"
                aria-label={`اسلاید ${fa(k + 1)}`}
                className={(k === idx ? 'on ' : '') + (k === 0 || k === last || (items[k].kind === 'slide' && visited[`${n}.${(items[k] as { s: Slide }).s.id}`]) ? 'seen' : '')}
                onClick={() => to(k)}
              />
