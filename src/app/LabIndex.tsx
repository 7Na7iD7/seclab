import { fa } from '@/lib/format'
import { CHAPTERS } from '@/content'
import { Icon, IconTile, BENCH_ICONS } from '@/ui/icons'
import { BENCHES, PHASES } from '@/workbench/registry'
import { href } from './router'

const accent = (chs: number[]) => CHAPTERS.find((c) => c.n === chs[0])?.accent ?? '#5ee1ff'

export default function LabIndex() {
  const ready = BENCHES.filter((b) => b.load).length
  return (
    <div className="lab-index">
      <section className="lab-hero">
        <IconTile name="flask" color="#3ddc97" size={56} />
        <div>
          <h1>آزمایشگاه‌های تخصصی</h1>
          <p>
            برای هر درسنامه یک میز کار واقعی: چیزی می‌سازید، شبیه‌ساز اجرا می‌شود و نتیجه را در صحنهٔ سه‌بعدی می‌بینید.
          </p>
        </div>
        <div className="lab-count">
          <b>{fa(ready)}</b>
          <span>از {fa(BENCHES.length)} میز کار آماده</span>
        </div>
      </section>
      <div className="lab-cards">
        {BENCHES.map((b) => {
          const c = accent(b.chapters)
          const body = (
            <>
              <div className="lc-top">
                <IconTile name={BENCH_ICONS[b.id] ?? 'flask'} color={c} size={52} />
                <span className="lc-phase">فاز {fa(b.phase)}: {PHASES[b.phase].replace(/^\S+ \S+ /, '')}</span>
                <span className={'lc-state' + (b.load ? ' ok' : '')}>{b.load ? 'آماده' : 'به‌زودی'}</span>
              </div>
              <h3>{b.title}</h3>
              <p>{b.subtitle}</p>
              <div className="lc-foot">
                <div className="tags">
                  {b.tags.map((t) => (
                    <span key={t} className="chip">
                      {t}
                    </span>
                  ))}
                </div>
                <span className="lc-ch">درسنامه {b.chapters.map(fa).join(' و ')}</span>
                {b.load && (
                  <span className="lc-go">
                    <Icon name="arrowL" size={18} />
                  </span>
                )}
              </div>
            </>
          )
          return b.load ? (
            <a key={b.id} className="lab-card ready" href={href('/lab/' + b.id)} style={{ ['--c' as string]: c }}>
              {body}
            </a>
          ) : (
            <div key={b.id} className="lab-card soon" aria-disabled style={{ ['--c' as string]: c }}>
              {body}
            </div>
          )
        })}
      </div>
    </div>
  )
}
