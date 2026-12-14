    const ray = new THREE.Raycaster()
    const ndc = new THREE.Vector2()
    const dom = stage.renderer.domElement
    let down: { x: number; y: number } | null = null
    const pd = (e: PointerEvent) => (down = { x: e.clientX, y: e.clientY })
    const pu = (e: PointerEvent) => {
      if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5) return
      const r = dom.getBoundingClientRect()
      ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
      ray.setFromCamera(ndc, stage.camera)
      const hits = ray.intersectObjects(scene.children, true).filter((h) => !(h.object instanceof THREE.Sprite))
      for (const h of hits) {
        if (h.object.userData.user) return ref.current.onSelect(h.object.userData.user)
        if (h.object.userData.room) return ref.current.onTry(h.object.userData.room)
      }
    }
    dom.addEventListener('pointerdown', pd)
    dom.addEventListener('pointerup', pu)

    let seenKey = -1
    let lastView = ''
    let capUntil = 0
    let flashT = -9
    let flashAt = new THREE.Vector3()
    const off = stage.onFrame((t, dt) => {
      const p = ref.current
      if (p.view !== lastView) {
        lastView = p.view
        stage.view(p.view)
        stage.camera.position.multiplyScalar(0.95)
        stage.controls.target.set(0, 0, 1)
        stage.controls.update()
      }
      if (p.attempt.key !== seenKey) {
        seenKey = p.attempt.key
        const who = people.find((x) => x.id === p.sel)
        const ri = RESOURCES.findIndex((r) => r.id === p.attempt.res)
        if (who && ri >= 0 && p.attempt.key > 0) {
          who.walk = { t0: t, to: roomPos(ri).add(new THREE.Vector3(0, 0, 3.6)), allow: p.attempt.allow }
          cap.setText(p.attempt.allow ? 'دسترسی مجاز شد' : 'دسترسی رد شد', p.attempt.allow ? '#35f0a8' : '#ff6a86')
          capUntil = t + 3.2
        }
      }
      cap.visible = capUntil > t
      people.forEach((pe) => {
        const sel = pe.id === p.sel
        const ringM = pe.ring.material as THREE.MeshStandardMaterial
        ringM.emissiveIntensity = sel ? 4 + Math.sin(t * 5) : 1.2
        pe.g.scale.setScalar(sel ? 1.12 : 1)
        pe.label.setText(USERS.find((u) => u.id === pe.id)!.name, sel ? '#ffffff' : '#aab6d8')
        const moving = !!pe.walk
        const sw = moving ? Math.sin(t * 11) * 0.7 : Math.sin(t * 1.5 + pe.id.length) * 0.05
        pe.limbs[0].rotation.x = sw
        pe.limbs[1].rotation.x = -sw
        pe.limbs[2].rotation.x = -sw
        pe.limbs[3].rotation.x = sw
        if (pe.walk) {
          const u = (t - pe.walk.t0) / 1.6
          if (u < 1) {
            const f = Math.min(1, u * 1.15)
            pe.g.position.lerpVectors(pe.home, pe.walk.to, f)
            pe.g.position.y = Math.abs(Math.sin(t * 12)) * 0.12
          } else if (u < 1.6) {
            if (!pe.walk.allow) {
              const b = (u - 1) / 0.6
              pe.g.position.lerpVectors(pe.walk.to, pe.home, b)
              if (flashT < pe.walk.t0 + 1.5) {
                flashT = t
                flashAt = pe.walk.to.clone()
              }
            } else {
              pe.g.position.copy(pe.walk.to).add(new THREE.Vector3(0, 0, -(u - 1) * 3))
              pe.g.position.y = 0
            }
          } else if (u < 2.2) {
            const b = (u - 1.6) / 0.6
            pe.g.position.lerpVectors(pe.g.position, pe.home, b)
          } else {
            pe.g.position.copy(pe.home)
            pe.walk = null
          }
        }
      })
      const fa = t - flashT
      const fm = flash.material as THREE.MeshBasicMaterial
      flash.visible = fa >= 0 && fa < 1
      if (flash.visible) {
        flash.position.set(flashAt.x, 0.4, flashAt.z)
        flash.scale.setScalar(1 + fa * 2.5)
        fm.opacity = 0.9 * (1 - fa)
      }
      rooms.forEach((r, i) => {
        const c = p.cells[r.id]
        const allow = !!c?.allow
        const mism = !!c && c.allow !== c.want
        const dm = r.door.material as THREE.MeshBasicMaterial
        dm.color.set(allow ? 0x35f0a8 : 0xff3d6b)
        dm.opacity = allow ? 0.18 + Math.sin(t * 3 + i) * 0.04 : 0.5
        r.warn.visible = mism
        ;(r.warn.material as THREE.MeshStandardMaterial).emissiveIntensity = 2 + Math.sin(t * 6)
        r.core.rotation.y = t
        r.core.position.y = 1.4 + Math.sin(t * 2 + i) * 0.1
        r.label.setText(RESOURCES[i].title, mism ? '#ffc247' : allow ? '#35f0a8' : '#ff8aa0')
      })
      stage.bloom.strength = 0.5
    })
    return () => {
      off()
      dom.removeEventListener('pointerdown', pd)
      dom.removeEventListener('pointerup', pu)
      stage.dispose()
    }
  }, [props.dark])

  return <div ref={host} className="bn-3d bn-3d-wide" data-testid="campus3d" />
}

import { useEffect, useMemo, useState } from 'react'
import { ACTS, ACT_LABEL, DEFAULT_POLICY, FULL_ABAC, KIND_LABEL, PRESETS, RESOURCES, ROLE_LABEL, TUNED_RBAC, USERS, decide, findings, fit, matrix, type AbacRules, type Act, type Ctx, type Kind, type Model, type Policy, type RoleId } from '@/core/access'
import { fa } from '@/lib/format'
import { Badge, Btn, Callout, Meter, Panel, Row, Seg, Slider, Stat, Toggle } from '@/ui'
import '../bench.css'
import '../../labs/kit/kit.css'
import Campus3D, { type Attempt } from './Campus3D'

const RULES: { id: keyof AbacRules; label: string; hint: string }[] = [
  { id: 'ownerOnly', label: 'دانشجو فقط دادهٔ خودش', hint: 'ویژگی منبع: مالک' },
  { id: 'course', label: 'استاد فقط درس تخصیص‌یافته', hint: 'ویژگی کاربر و منبع: درس' },
  { id: 'device', label: 'نوشتن فقط از دستگاه سازمانی', hint: 'ویژگی محیط: دستگاه' },
  { id: 'hours', label: 'خارج از ساعت کاری فقط مدیر', hint: 'ویژگی محیط: ساعت' },
  { id: 'noDelete', label: 'حذف ممنوع', hint: 'کنترل عملیات خطرناک' },
  { id: 'internDeny', label: 'کارآموز بدون دسترسی به پایگاه دانشجویان', hint: 'حداقل اختیار' }
]

const MODELS: { v: Model; label: string }[] = [
  { v: 'dac', label: 'DAC' },
  { v: 'mac', label: 'MAC' },
  { v: 'rbac', label: 'RBAC' },
  { v: 'abac', label: 'ABAC' }
]

const ROLES: RoleId[] = ['student', 'teacher', 'registrar', 'admin', 'intern']
const KINDS: Kind[] = ['transcript', 'grades', 'exam', 'studentdb', 'payroll', 'audit']

export default function AccessBench() {
  const [model, setModel] = useState<Model>('rbac')
  const [policy, setPolicy] = useState<Policy>(DEFAULT_POLICY)
  const [device, setDevice] = useState<'org' | 'personal'>('org')
  const [hour, setHour] = useState(10)
  const [sel, setSel] = useState('karimi')
  const [act, setAct] = useState<Act>('write')
  const [attempt, setAttempt] = useState<Attempt>({ key: 0, res: '', allow: false })
  const [view, setView] = useState<'iso' | 'top' | 'side'>('iso')
  const [dark, setDark] = useState(() => document.documentElement.dataset.theme !== 'light')

  useEffect(() => {
    const ob = new MutationObserver(() => setDark(document.documentElement.dataset.theme !== 'light'))
    ob.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    return () => ob.disconnect()
  }, [])

  const ctx: Ctx = useMemo(() => ({ device, hour }), [device, hour])
  const mx = useMemo(() => matrix(model, policy, ctx), [model, policy, ctx])
  const f = useMemo(() => fit(model, policy, ctx), [model, policy, ctx])
  const fs = useMemo(() => findings(model, policy, ctx), [model, policy, ctx])
  const cells = useMemo(() => Object.fromEntries(RESOURCES.map((r) => [r.id, mx[sel][r.id][act]])), [mx, sel, act])
  const user = USERS.find((u) => u.id === sel)!

  const preset = (id: string) => {
    const p = PRESETS.find((x) => x.id === id)!
    setModel(p.model)
    setPolicy(p.policy)
  }
  const toggleRbac = (role: RoleId, kind: Kind, a: Act) => {
    const cur = policy.rbac[role][kind] ?? []
    const next = cur.includes(a) ? cur.filter((x) => x !== a) : [...cur, a]
    setPolicy({ ...policy, rbac: { ...policy.rbac, [role]: { ...policy.rbac[role], [kind]: next } } })
  }

  return (
    <div className="bn">
      <Panel title="میز کار کنترل دسترسی" hint="درسنامهٔ ۸: مدل را انتخاب کنید، سیاست را بنویسید و ببینید با نیاز واقعی دانشگاه چقدر می‌خواند" actions={<Badge tone={f.over + f.under === 0 ? 'ok' : f.over ? 'bad' : 'warn'}>{fa(f.over)} مجوز اضافه • {fa(f.under)} مجوز کم</Badge>}>
        <div className="bn-bar">
          <Seg value={model} onChange={setModel} label="مدل" options={MODELS} />
          {PRESETS.map((p) => (
            <Btn key={p.id} small onClick={() => preset(p.id)}>
              {p.label}
            </Btn>
          ))}
        </div>
        <div className="bn-stats">
          <Stat label="انطباق با نیاز واقعی" value={`${fa(Math.round(f.score * 100))}٪`} tone={f.score > 0.95 ? 'ok' : f.score > 0.7 ? 'warn' : 'bad'} />
          <Stat label="مجوز اضافه (خطر امنیتی)" value={fa(f.over)} tone={f.over ? 'bad' : 'ok'} />
          <Stat label="مجوز کم (خطر کاربردی)" value={fa(f.under)} tone={f.under ? 'warn' : 'ok'} />
        </div>
        <div className="cx-controls">
          <Seg value={device} onChange={setDevice} label="دستگاه" options={[{ v: 'org', label: 'سازمانی' }, { v: 'personal', label: 'شخصی' }]} />
          <Slider label="ساعت درخواست" value={hour} min={0} max={23} onChange={setHour} format={(v) => `${fa(v)}:۰۰`} />
          <Seg value={act} onChange={setAct} label="عملیات" options={ACTS.map((a) => ({ v: a, label: ACT_LABEL[a] }))} />
