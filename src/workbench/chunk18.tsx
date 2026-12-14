export default function Chain3D(props: Props) {
  const host = useRef<HTMLDivElement>(null)
  const ref = useRef(props)
  ref.current = props
  const sig = props.attackId + '|' + props.gates.map((g) => g.id).join('|') + '|' + props.replay

  useEffect(() => {
    const stage = new Stage(host.current!, ref.current.dark)
    const scene = stage.scene
    const spark = glowSprite('rgba(255,255,255,1)')

    const slab = new THREE.Mesh(new RoundedBoxGeometry(30, 0.22, 9, 4, 0.1), metal(0x1b2547, { roughness: 0.5 }))
    slab.position.y = -0.04
    slab.receiveShadow = true
    scene.add(slab)

    const lane = new THREE.Mesh(new THREE.PlaneGeometry(22, 1.1), new THREE.MeshBasicMaterial({ color: 0x5f7fff, transparent: true, opacity: 0.16, toneMapped: false, depthWrite: false }))
    lane.rotation.x = -Math.PI / 2
    lane.position.set(0, 0.09, 0)
    scene.add(lane)

    const atk = attackerDevice()
    atk.group.position.set(-12, 0, 0)
    atk.group.scale.setScalar(0.85)
    scene.add(atk.group)
    const srv = serverDevice(0x3d8bff, 5, 'web')
    srv.group.position.set(12, 0, 0)
    srv.group.scale.setScalar(0.85)
    scene.add(srv.group)
    const la = makeLabel('مهاجم', '#ff8aa0', 0.9)
    la.position.set(-12, 4.4, 0)
    const ls = makeLabel('هدف', '#8ab4ff', 0.9)
    ls.position.set(12, 4.9, 0)
    scene.add(la, ls)

    const postGeo = new RoundedBoxGeometry(0.28, 3.6, 0.28, 2, 0.08)
    const beamGeo = new RoundedBoxGeometry(0.34, 0.34, 3.4, 2, 0.08)
    const panelGeo = new THREE.PlaneGeometry(3.0, 3.0)

    type G = { g: THREE.Group; panel: THREE.Mesh; beam: THREE.Mesh; lamp: THREE.Mesh; label: ReturnType<typeof makeLabel>; pct: ReturnType<typeof makeLabel>; flash: number }
    const gates: G[] = ref.current.gates.map((gt, k) => {
      const g = new THREE.Group()
      g.position.x = gx(k)
      const m = metal(0x2e3b6e)
      for (const z of [-1.7, 1.7]) {
        const p = new THREE.Mesh(postGeo, m)
        p.position.set(0, 1.8, z)
        p.castShadow = true
        g.add(p)
      }
      const beam = new THREE.Mesh(beamGeo, new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveIntensity: 1.2, toneMapped: false }))
      beam.position.y = 3.7
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }))
      lamp.position.y = 4.2
      const panel = new THREE.Mesh(panelGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.1, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }))
      panel.rotation.y = Math.PI / 2
      panel.position.y = 1.9
      const label = makeLabel(gt.label, '#ffffff', 0.62)
      label.position.set(0, 5.2, 0)
      const pct = makeLabel('۰٪', '#ffffff', 0.7)
      pct.position.set(0, -0.4, 2.4)
      g.add(beam, lamp, panel, label, pct)
      scene.add(g)
      return { g, panel, beam, lamp, label, pct, flash: 0 }
    })

    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.36, 24, 18), new THREE.MeshBasicMaterial({ color: 0xff4d6d, toneMapped: false }))
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: spark, color: 0xff4d6d, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending }))
    halo.scale.setScalar(2.4)
    orb.add(halo)
    scene.add(orb)
    const trail = Array.from({ length: 10 }, () => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: spark, color: 0xff4d6d, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))
      scene.add(s)
      return s
    })
    const hist: THREE.Vector3[] = trail.map(() => new THREE.Vector3(-9, 0.8, 0))

    let state: 'run' | 'hold' = 'run'
    let x = -10
    let hold = 0
    let alive = true
    let outcome: 'dead' | 'win' = 'dead'
    let lastView = ''
    let nextGate = 0
    let hitAt = 0

    const off = stage.onFrame((t, dt) => {
      const p = ref.current
      if (p.view !== lastView) {
        lastView = p.view
        const pos = p.view === 'top' ? [0, 30, 0.1] : p.view === 'side' ? [0, 5, 22] : [0, 11, 18]
        stage.camera.position.set(pos[0], pos[1], pos[2])
        stage.controls.target.set(0, 1, 0)
        stage.controls.update()
      }
      gates.forEach((gt, k) => {
        const b = p.gates[k]?.block ?? 0
        const c = tone(b)
        ;(gt.beam.material as THREE.MeshStandardMaterial).emissive.copy(c)
        ;(gt.lamp.material as THREE.MeshBasicMaterial).color.copy(c)
        const pm = gt.panel.material as THREE.MeshBasicMaterial
        pm.color.copy(c)
        pm.opacity = 0.06 + b * 0.34 + gt.flash * 0.4
        gt.flash = Math.max(0, gt.flash - dt * 2)
        gt.panel.scale.y = 0.35 + b * 0.65
        gt.panel.position.y = 0.2 + 1.9 * (0.35 + b * 0.65)
        gt.pct.setText(`${Math.round(b * 100)}٪ مسدود`.replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]), '#' + c.getHexString())
        gt.lamp.position.y = 4.2 + Math.sin(t * 2 + k) * 0.06
      })

      if (state === 'run') {
        x += dt * 4.2
        const gate = gates[nextGate]
        if (gate && x >= gx(nextGate)) {
          const b = p.gates[nextGate]?.block ?? 0
          gate.flash = 1
          if (b >= 0.5) {
            stage.fx.burst(new THREE.Vector3(gx(nextGate), 1.2, 0), 0x35f0a8, 34, 4)
            alive = false
            outcome = 'dead'
            state = 'hold'
            hold = 1.6
          } else if (b > 0.01) {
            stage.fx.burst(new THREE.Vector3(gx(nextGate), 1.0, 0), 0xffc247, 10, 2)
          }
          nextGate++
        }
        if (alive && x >= 11) {
          stage.fx.burst(new THREE.Vector3(11, 1.4, 0), 0xff4d6d, 42, 5)
          hitAt = 1
          outcome = 'win'
          state = 'hold'
          hold = 1.8
          alive = false
        }
      } else {
        hold -= dt
        if (hold <= 0) {
          state = 'run'
          x = -10
          alive = true
          nextGate = 0
        }
      }

      const live = state === 'run'
      orb.visible = live
      halo.visible = live
      orb.position.set(x, 0.9 + Math.sin(t * 8) * 0.08, 0)
      const slow = Math.max(0.35, 1 - (p.gates[Math.max(0, nextGate - 1)]?.block ?? 0) * 0.6)
      orb.scale.setScalar(live ? 0.7 + slow * 0.4 : 0.01)
      hist.unshift(orb.position.clone())
      hist.length = trail.length
      trail.forEach((s, k) => {
        s.visible = live
        s.position.copy(hist[k] ?? orb.position)
        ;(s.material as THREE.SpriteMaterial).opacity = (1 - k / trail.length) * 0.5
        s.scale.setScalar(1.3 - k * 0.1)
      })

      hitAt = Math.max(0, hitAt - dt)
      srv.update(t, { hit: hitAt > 0 || (state === 'hold' && outcome === 'win'), sel: false, busy: 0.4, alert: state === 'hold' && outcome === 'win' })
      atk.update(t, { hit: false, sel: state === 'run', busy: state === 'run' ? 0.8 : 0.1, alert: false })
      stage.bloom.strength = 0.4
    })
    return () => {
      off()
      stage.dispose()
    }
  }, [sig, props.dark])

  return <div ref={host} className="bn-3d bn-3d-wide" data-testid="chain3d" />
}

import { useEffect, useMemo, useState } from 'react'
import { ATTACKS, CONTROLS, MALWARE, TAG_FA, evaluate, recommend } from '@/core/killchain'
import { fa } from '@/lib/format'
import { Badge, Btn, Callout, Meter, Panel, Row, Seg, Slider, Stat, Table, Toggle } from '@/ui'
import '../bench.css'
import '../../labs/kit/kit.css'
import Chain3D from './Chain3D'

const OUT = {
  stopped: { label: 'حمله متوقف شد', tone: 'ok' as const },
  degraded: { label: 'حمله تضعیف شد', tone: 'warn' as const },
  breach: { label: 'نفوذ موفق', tone: 'bad' as const }
}

export default function AttackBench() {
  const [aid, setAid] = useState(ATTACKS[0].id)
  const [on, setOn] = useState<string[]>([])
  const [budget, setBudget] = useState(100)
  const [view, setView] = useState<'iso' | 'top' | 'side'>('iso')
  const [replay, setReplay] = useState(0)
  const [dark, setDark] = useState(() => document.documentElement.dataset.theme !== 'light')

