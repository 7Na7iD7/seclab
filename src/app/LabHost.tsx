import { Component, lazy, Suspense, type ComponentType, type ReactNode } from 'react'
import { loaders } from '@/labs/registry'

const cache = new Map<string, ReturnType<typeof lazy<ComponentType>>>()

const Missing = () => <div className="lab-err">این آزمایشگاه هنوز آماده نیست.</div>

const pick = (n: number, key: string) => {
  const id = n + ':' + key
  let c = cache.get(id)
  if (!c) {
    c = lazy(async () => {
      const m = await loaders[n]()
      return { default: m.labs[key] ?? Missing }
    })
    cache.set(id, c)
  }
  return c
}

class Boundary extends Component<{ children: ReactNode }, { err: boolean }> {
  state = { err: false }
  static getDerivedStateFromError() {
    return { err: true }
  }
  render() {
    return this.state.err ? <div className="lab-err">خطایی در بارگذاری آزمایشگاه رخ داد. صفحه را دوباره باز کنید.</div> : this.props.children
  }
}

export function LabHost({ n, labKey }: { n: number; labKey: string }) {
  const C = pick(n, labKey)
  return (
    <Boundary>
      <Suspense fallback={<div className="lab-load">در حال بارگذاری آزمایشگاه…</div>}>
        <C />
      </Suspense>
    </Boundary>
  )
}
