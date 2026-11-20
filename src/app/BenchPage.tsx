import { lazy, Suspense, useMemo } from 'react'
import { Callout } from '@/ui'
import { benchById } from '@/workbench/registry'
import { CHAPTERS } from '@/content'
import { IconTile, BENCH_ICONS } from '@/ui/icons'
import { href } from './router'

export default function BenchPage({ id }: { id: string }) {
  const bench = benchById(id)
  const Comp = useMemo(() => (bench?.load ? lazy(bench.load) : null), [bench])
  if (!bench || !Comp) return <Callout kind="warn">این آزمایشگاه هنوز آماده نیست. <a href={href('/lab')}>بازگشت به فهرست</a></Callout>
  const c = CHAPTERS.find((x) => x.n === bench.chapters[0])?.accent ?? '#5ee1ff'
  return (
    <div className="bench-page" style={{ ['--acc' as string]: c, ['--acc2' as string]: `color-mix(in srgb, ${c} 55%, #8b7cff)`, ['--acc-s' as string]: `color-mix(in srgb, ${c} 14%, transparent)` }}>
      <nav className="crumbs" aria-label="مسیر">
        <a href={href('/')}>خانه</a>
        <span>/</span>
        <a href={href('/lab')}>آزمایشگاه</a>
        <span>/</span>
        <b>
          <IconTile name={BENCH_ICONS[bench.id] ?? 'flask'} color={c} size={26} /> {bench.title}
        </b>
      </nav>
      <Suspense fallback={<div className="lab-load">در حال بارگذاری میز کار…</div>}>
        <Comp />
      </Suspense>
    </div>
  )
}
