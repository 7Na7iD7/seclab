    const vec = new THREE.Vector3()
    const up3 = new THREE.Vector3(0, 1, 0)
    const wasHit = new Map<string, boolean>()
    let lastView = ''
    const off = stage.onFrame((t) => {
      const p = ref.current
      if (p.view !== lastView) {
        lastView = p.view
        stage.view(p.view)
      }
      const pos = new Map(p.topo.nodes.map((n) => [n.id, n]))
      const hitNow = (id: string) => p.compromisedAt[id] !== undefined && p.cursor >= p.compromisedAt[id]
      const busy: Record<string, number> = {}
      const dots = dotsAt(p.byTick, p.cursor, pos, 4)
      for (const d of dots) {
        busy[d.seg[0]] = Math.min(1, (busy[d.seg[0]] ?? 0) + 0.04)
        busy[d.seg[1]] = Math.min(1, (busy[d.seg[1]] ?? 0) + 0.04)
      }

      p.topo.nodes.forEach((n: Node) => {
        const o = nodes.get(n.id)
        if (!o) return
        const w = toWorld(n.x, n.y)
        o.dev.group.position.x = w.x
        o.dev.group.position.z = w.z
        const alerts = p.alertsAt[n.id] ?? []
        const alert = alerts.some((a) => p.cursor >= a && p.cursor - a < 3)
        const hit = hitNow(n.id)
        if (hit && !wasHit.get(n.id) && p.cursor - p.compromisedAt[n.id] < 1.5) stage.fx.burst(new THREE.Vector3(w.x, 1.6, w.z), 0xff3358)
        wasHit.set(n.id, hit)
        o.dev.update(t, { hit, sel: p.sel === n.id || p.linkFrom === n.id, busy: busy[n.id] ?? 0, alert })
        o.name.setText(n.name, hit ? '#ff6a86' : p.sel === n.id ? '#ffffff' : '#e8eefc')
        let tag = ''
        let c = '#ffb020'
        if (n.kind === 'fw') tag = n.rateLimit > 0 ? `حد نرخ ${n.rateLimit}/t` : `${n.rules.length} قاعده`
        else if (n.kind === 'ids') {
          tag = n.mode === 'prevent' ? 'IPS فعال' : 'IDS'
          c = n.mode === 'prevent' ? '#35d49a' : '#8bb4ff'
        } else if (n.kind === 'web' || n.kind === 'db') {
          tag = n.vulnerable ? 'آسیب‌پذیر' : 'وصله‌شده'
          c = n.vulnerable ? '#ff6a86' : '#35d49a'
        }
        if (hit) {
          tag = 'نفوذ شد'
          c = '#ff6a86'
        }
        o.tag.visible = !!tag
        if (tag) o.tag.setText(tag, c)
        const age = hit ? p.cursor - p.compromisedAt[n.id] : 99
        const sm = o.shock.material as THREE.MeshBasicMaterial
        if (age >= 0 && age < 3) {
          o.shock.visible = true
          o.shock.scale.setScalar(1 + age * 2.2)
          sm.opacity = Math.max(0, 0.9 - age / 3)
        } else o.shock.visible = false
      })

      linkMeshes.forEach(({ a, b, m, glowM, plugs, dashes }) => {
        const A = pos.get(a)
        const B = pos.get(b)
        if (!A || !B) return
        const va = toWorld(A.x, A.y).setY(0.9)
        const vb = toWorld(B.x, B.y).setY(0.9)
        const mid = va.clone().add(vb).multiplyScalar(0.5)
        const len = va.distanceTo(vb)
        for (const o of [m, glowM]) {
          o.position.copy(mid)
          o.scale.set(1, len, 1)
          o.quaternion.setFromUnitVectors(up3, vb.clone().sub(va).normalize())
        }
        const dir = vb.clone().sub(va).normalize()
        const q = new THREE.Quaternion().setFromUnitVectors(up3, dir)
        plugs[0].position.copy(va).addScaledVector(dir, 0.6)
        plugs[1].position.copy(vb).addScaledVector(dir, -0.6)
        plugs.forEach((pl) => pl.quaternion.copy(q))
        const load = Math.min(1, (busy[a] ?? 0) * 0.5 + (busy[b] ?? 0) * 0.5)
        dashes.forEach((d, i) => {
          const f = (t * (0.25 + load * 0.9) + i / dashes.length) % 1
          d.position.lerpVectors(va, vb, f)
          d.scale.setScalar(0.6 + load * 1.2)
          ;(d.material as THREE.MeshBasicMaterial).color.set(load > 0.5 ? 0xffd27f : 0x7fa6ff)
        })
        ;(m.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.5 + load * 2.2
        ;(glowM.material as THREE.MeshBasicMaterial).opacity = 0.08 + load * 0.2
      })

      const counts = { legit: 0, flood: 0, atk: 0 }
      let xi = 0
      let ri = 0
      for (const d of dots) {
        const a = pos.get(d.seg[0])
        const b = pos.get(d.seg[1])
        if (!a || !b) continue
        const va = toWorld(a.x, a.y)
        const vb = toWorld(b.x, b.y)
        const lane = ((Number(d.key.split('-')[1]) * 7) % 5) - 2
        const side = vec.copy(vb).sub(va).setY(0).normalize()
        const ox = -side.z * lane * 0.045
        const oz = side.x * lane * 0.045
        if (d.drop) {
          if (xi < xs.length) {
            const s = xs[xi++]
            s.visible = true
            const at = pos.get(d.at ?? d.seg[1]) ?? b
            const w = toWorld(at.x, at.y)
            s.position.set(w.x + ox * 4, 1.4 + (1 - d.fade) * 1.1, w.z + oz * 4)
            s.scale.setScalar(0.55 * d.fade + 0.15)
            ;(s.material as THREE.SpriteMaterial).opacity = d.fade
          }
          if (ri < ripples.length && Number(d.key.split('-')[1]) % 3 === 0) {
            const r = ripples[ri++]
            const at = pos.get(d.at ?? d.seg[1]) ?? b
            const w = toWorld(at.x, at.y)
            r.visible = true
            r.position.set(w.x, 0.35, w.z)
            r.scale.setScalar(1.2 + (1 - d.fade) * 2.4)
            ;(r.material as THREE.MeshBasicMaterial).opacity = d.fade * 0.6
          }
          continue
        }
        const target = d.kind === 'legit' ? meshes.legit : d.kind === 'flood' ? meshes.flood : meshes.atk
        const key = d.kind === 'legit' ? 'legit' : d.kind === 'flood' ? 'flood' : 'atk'
        for (let tr = 0; tr < 3; tr++) {
          if (counts[key] >= MAXP) break
          const ff = Math.max(0, d.f - tr * 0.07)
          const px = va.x + (vb.x - va.x) * ff + ox
          const pz = va.z + (vb.z - va.z) * ff + oz
          dummy.position.set(px, 0.95 + Math.sin(t * 5 + d.p * 20) * 0.03, pz)
          dummy.scale.setScalar(tr === 0 ? 1 : tr === 1 ? 0.62 : 0.34)
          dummy.updateMatrix()
          target.setMatrixAt(counts[key]++, dummy.matrix)
        }
      }
      for (; xi < xs.length; xi++) xs[xi].visible = false
      for (; ri < ripples.length; ri++) ripples[ri].visible = false
      meshes.legit.count = counts.legit
      meshes.flood.count = counts.flood
      meshes.atk.count = counts.atk
      meshes.legit.instanceMatrix.needsUpdate = true
      meshes.flood.instanceMatrix.needsUpdate = true
      meshes.atk.instanceMatrix.needsUpdate = true
      stage.bloom.strength = (ref.current.dark ? 0.55 : 0.3) + Math.min(0.35, dots.length * 0.004)
    })

    return () => {
      off()
      dom.removeEventListener('pointerdown', down)
      dom.removeEventListener('pointermove', move)
      dom.removeEventListener('pointerup', up)
      stage.dispose()
      api.current = null
    }
  }, [sig, props.dark])

  return <div ref={host} className="bn-3d" data-testid="board3d" />
}

export { PCOL }

import { KIND_LABEL, uid, type Node, type Rule, type Topology } from '@/core/netsim'
import { fa } from '@/lib/format'
import { Btn, Callout, Field, Seg, Slider, Stack, Toggle } from '@/ui'

const PORTS = [22, 80, 443, 3306, 5432]

type Props = { node: Node | null; topo: Topology; onChange: (n: Node) => void; onRemove: (id: string) => void }

export default function Inspector({ node, topo, onChange, onRemove }: Props) {
  if (!node) return <Callout kind="note">یک دستگاه را روی بوم انتخاب کنید تا تنظیماتش را ببینید. دستگاه‌ها را با کشیدن جابه‌جا کنید.</Callout>
  const set = (p: Partial<Node>) => onChange({ ...node, ...p })
  const others = topo.nodes.filter((n) => n.kind === 'client' || n.kind === 'attacker' || n.kind === 'web' || n.kind === 'db')
  const setRule = (id: string, p: Partial<Rule>) => set({ rules: node.rules.map((r) => (r.id === id ? { ...r, ...p } : r)) })
  const move = (i: number, d: number) => {
    const j = i + d
    if (j < 0 || j >= node.rules.length) return
    const rs = [...node.rules]
    ;[rs[i], rs[j]] = [rs[j], rs[i]]
    set({ rules: rs })
  }
  return (
    <Stack gap={12}>
      <Field label={`نام (${KIND_LABEL[node.kind]})`} value={node.name} onChange={(v) => set({ name: v.slice(0, 24) })} />
      {node.kind === 'fw' && (
        <>
          <Seg value={node.policy} onChange={(v) => set({ policy: v })} label="سیاست پیش‌فرض" options={[{ v: 'allow', label: 'عبور همه' }, { v: 'deny', label: 'ممنوع، مگر مجاز' }]} />
          <Slider label="محدودسازی نرخ برای هر مبدأ در هر گام (۰ = خاموش)" value={node.rateLimit} min={0} max={60} onChange={(v) => set({ rateLimit: v })} format={(v) => (v === 0 ? 'خاموش' : fa(v))} />
          <div className="bn-rules">
            <b>قواعد (اولین قاعدهٔ منطبق اجرا می‌شود)</b>
            {node.rules.map((r, i) => (
              <div key={r.id} className={'bn-rule ' + r.action}>
                <span className="bn-ix">{fa(i + 1)}</span>
                <select value={r.action} onChange={(e) => setRule(r.id, { action: e.target.value as Rule['action'] })}>
                  <option value="allow">مجاز</option>
                  <option value="deny">ممنوع</option>
                </select>
                <select value={r.from} onChange={(e) => setRule(r.id, { from: e.target.value })} aria-label="مبدأ">
                  <option value="*">هر مبدأ</option>
                  {others.map((n) => (
                    <option key={n.id} value={n.id}>
