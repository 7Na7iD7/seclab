import { fa } from '@/lib/format'
import { Badge } from '@/ui'
import { BENCHES, PHASES } from '@/workbench/registry'
import { href } from './router'

export default function LabIndex() {
  const phases = [...new Set(BENCHES.map((b) => b.phase))].sort()
  const ready = BENCHES.filter((b) => b.load).length
  return (
    <div className="lab-index">
      <section>
        <h1 style={{ margin: 0 }}>آزمایشگاه‌های تخصصی</h1>
        <p className="mute" style={{ maxWidth: 760 }}>
          میز کارهای واقعی برای درسنامه‌ها؛ چیزی می‌سازید، شبیه‌ساز اجرا می‌شود و نتیجه را می‌بینید. {fa(ready)} از {fa(BENCHES.length)} میز کار آماده است و بقیه فاز به فاز اضافه می‌شوند.
        </p>
      </section>
      {phases.map((p) => (
        <section key={p} className="lab-phase">
          <h2>{PHASES[p]}</h2>
          <div className="lab-cards">
            {BENCHES.filter((b) => b.phase === p).map((b) => {
              const body = (
                <>
                  <h3>
                    <span aria-hidden>{b.icon}</span>
                    {b.title}
                    <Badge tone={b.load ? 'ok' : 'mute'}>{b.load ? 'آماده' : 'به‌زودی'}</Badge>
                  </h3>
                  <p>{b.subtitle}</p>
                  <div className="tags">
                    <Badge tone="info">درسنامه {b.chapters.map(fa).join(' و ')}</Badge>
                    {b.tags.map((t) => (
                      <Badge key={t}>{t}</Badge>
                    ))}
                  </div>
                </>
              )
              return b.load ? (
                <a key={b.id} className="lab-card ready" href={href('/lab/' + b.id)}>
                  {body}
                </a>
              ) : (
                <div key={b.id} className="lab-card soon" aria-disabled>
                  {body}
                </div>
              )
            })}
          </div>
        </section>
      ))}
    </div>
  )
}
