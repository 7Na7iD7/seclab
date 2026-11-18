import { useEffect, useMemo, useState } from 'react'
import { CATS, GLOSSARY } from '@/content/glossary'
import { norm } from '@/lib/search'
import { fa } from '@/lib/format'
import { Badge, Field, Seg } from '@/ui'

export default function GlossaryPage({ q0 }: { q0: string }) {
  const [q, setQ] = useState(q0)
  const [cat, setCat] = useState('همه')
  useEffect(() => setQ(q0), [q0])
  const list = useMemo(() => {
    const k = norm(q.trim())
    return GLOSSARY.filter((g) => (cat === 'همه' || g.c === cat) && (!k || norm(g.t + ' ' + g.full + ' ' + g.d).includes(k)))
  }, [q, cat])
  return (
    <>
      <div className="sec-h" style={{ marginTop: 6 }}>
        <h2>واژه‌نامه و مخفف‌ها</h2>
        <span>{fa(list.length)} مورد</span>
      </div>
      <div className="gl-bar">
        <Field value={q} onChange={setQ} placeholder="جستجوی واژه، مخفف یا تعریف…" />
        <Seg value={cat} onChange={setCat} options={[{ v: 'همه', label: 'همه' }, ...CATS.map((c) => ({ v: c, label: c }))]} />
      </div>
      <div className="gl-grid">
        {list.map((g) => (
          <article className="gl-card" key={g.t}>
            <h4>
              <span>{g.t}</span>
              <Badge>{g.c}</Badge>
            </h4>
            <em>{g.full}</em>
            <p>{g.d}</p>
          </article>
        ))}
      </div>
    </>
  )
}
