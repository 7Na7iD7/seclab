import { lazy, Suspense, useMemo } from 'react'
import { Callout } from '@/ui'
import { benchById } from '@/workbench/registry'
import { href } from './router'

export default function BenchPage({ id }: { id: string }) {
  const bench = benchById(id)
  const Comp = useMemo(() => (bench?.load ? lazy(bench.load) : null), [bench])
  if (!bench || !Comp) return <Callout kind="warn">این آزمایشگاه هنوز آماده نیست. <a href={href('/lab')}>بازگشت به فهرست</a></Callout>
  return (
    <>
      <nav className="crumbs" aria-label="مسیر">
        <a href={href('/')}>خانه</a>
        <span>/</span>
        <a href={href('/lab')}>آزمایشگاه</a>
        <span>/</span>
        <b>{bench.title}</b>
      </nav>
      <Suspense fallback={<div className="lab-load">در حال بارگذاری میز کار…</div>}>
        <Comp />
      </Suspense>
    </>
  )
}
