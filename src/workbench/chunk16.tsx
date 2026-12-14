      const cfg = p.cfg
      const o = p.run.outcome
      const atk = p.run.attack
      const idle = seen === 0
      alice.update(t, { hit: false, sel: false, busy: 0.2, alert: false })
      bob.update(t, { hit: false, sel: false, busy: 0.2, alert: false })
      const active = !idle && atk !== null
      mal.update(t, { hit: false, sel: active, busy: active ? 1 : 0.1, alert: false })

      const kx = cfg.keyEx === 'ecdh' ? 3 : 0
      const u = t - t0
      let capText = ''
      const capColor = '#ffffff'
      keys.forEach((k) => (k.g.visible = false))
      for (const sh of [sharedA, sharedB]) {
        ;(sh.s.material as THREE.MeshBasicMaterial).opacity = 0
        ;(sh.ring.material as THREE.MeshBasicMaterial).opacity = 0
        sh.sat.forEach((x) => ((x.material as THREE.MeshBasicMaterial).opacity = 0))
      }
      e1.g.visible = e2.g.visible = false
      ;(beam.material as THREE.MeshBasicMaterial).opacity = 0
      ;(scan.material as THREE.MeshBasicMaterial).opacity = 0
      ;(ring.material as THREE.MeshBasicMaterial).opacity = 0
      tether.visible = false
      sparks.forEach((x) => (x.s.visible = false))
      verdict.visible = false
      shield.visible = false
      mark.visible = false

      if (idle) {
        const f = (Math.sin(t * 0.6) + 1) / 2
        e1.g.visible = true
        e1.g.position.copy(lerp(A, B, f, 0.4))
        dress(e1, cfg, t, false)
        capText = 'یک بسته را بفرستید و حمله‌ای را روی مسیرش اجرا کنید'
      } else {
        if (kx > 0 && u < kx) {
          capText = atk === 'mitm' ? 'تبادل کلید: مهاجم میان دو کلید عمومی نشسته است' : 'تبادل کلید عمومی (ECDH)'
          const f = Math.min(1, u / (kx - 0.6))
          const viaMal = atk === 'mitm' && !cfg.pinned
          const mk = (i: number, from: THREE.Vector3, to: THREE.Vector3) => {
            const k = keys[i]
            k.g.visible = true
            k.g.rotation.set(t * 2, t * 3, 0)
            const pos = viaMal ? (f < 0.5 ? lerp(from, M, f * 2, 0.8) : lerp(M, to, (f - 0.5) * 2, 0.8)) : lerp(from, to, f, 0.8)
            k.g.position.copy(pos).setY(3.2 + Math.sin(f * Math.PI) * 0.8)
            const hot = viaMal && f > 0.35 && f < 0.65
            k.mat.color.set(hot ? 0xff3d6b : 0xffc247)
            k.mat.emissive.set(hot ? 0xff3d6b : 0xffa500)
            ;(k.glow.material as THREE.SpriteMaterial).color.set(hot ? 0xff3d6b : 0xffc247)
          }
          mk(0, A, B)
          mk(1, B, A)
        } else if (kx > 0) {
          const gr = Math.min(1, (u - kx) / 0.8)
          const mitm = atk === 'mitm' && !cfg.pinned
          const col = mitm ? 0xff3d6b : 0x35d49a
          for (const sh of [sharedA, sharedB]) {
            const sm = sh.s.material as THREE.MeshBasicMaterial
            sm.opacity = 0.55 * gr
            sm.color.set(col)
            const rm = sh.ring.material as THREE.MeshBasicMaterial
            rm.opacity = 0.8 * gr
            rm.color.set(col)
            sh.ring.rotation.set(Math.PI / 2.4, t * 1.2, 0)
            sh.sat.forEach((x, j) => {
              const a = t * 2 + (j * Math.PI * 2) / 3
              x.position.set(Math.cos(a) * 0.62, Math.sin(a * 1.3) * 0.2, Math.sin(a) * 0.62)
              const xm = x.material as THREE.MeshBasicMaterial
              xm.opacity = gr
              xm.color.set(col)
            })
          }
        }
        const s = u - kx
        const T1 = 2.4
        const HOLD = atk && atk !== 'replay' ? 1.9 : 0.6
        const T2 = 2.4
        const bad = !!o && o.verdict === 'success' && atk === 'tamper' && s > T1
        if (s >= 0) {
          let f = 0
          let from = A
          let to = M
          let pos = new THREE.Vector3()
          if (s < T1) {
            f = s / T1
            pos = lerp(from, to, f, 1.2)
            capText = 'علی بسته را می‌فرستد'
          } else if (s < T1 + HOLD) {
            pos = M.clone().setY(3.7 + Math.sin(t * 3) * 0.08)
            const act = atk && atk !== 'replay'
            capText = act ? 'مهاجم بسته را روی مسیر دارد' : 'بسته از گره میانی می‌گذرد'
            if (act) {
              ;(beam.material as THREE.MeshBasicMaterial).opacity = 0.18 + Math.sin(t * 8) * 0.05
              const sc = (t * 0.8) % 1
              scan.scale.setScalar(1 + sc * 2.2)
              ;(scan.material as THREE.MeshBasicMaterial).opacity = 0.8 * (1 - sc)
              tether.visible = true
              const tp = tether.geometry.attributes.position as THREE.BufferAttribute
              tp.setXYZ(0, M.x, 2.2, M.z)
              tp.setXYZ(1, pos.x, pos.y, pos.z)
              tp.needsUpdate = true
              tether.computeLineDistances()
              if (atk === 'eavesdrop') capText = o?.verdict === 'success' ? 'مهاجم محتوای پیام را می‌خواند' : 'مهاجم فقط بایت‌های درهم می‌بیند'
              if (atk === 'tamper') {
                capText = 'مهاجم بیتی از بسته را عوض می‌کند'
                const age = s - T1
                sparks.forEach((x) => {
                  x.s.visible = age > 0.3 && age < 1.5
                  const q = Math.max(0, age - 0.3)
                  x.s.position.set(pos.x + x.v.x * q, pos.y + x.v.y * q - 2.2 * q * q, pos.z + x.v.z * q)
                  ;(x.s.material as THREE.SpriteMaterial).opacity = Math.max(0, 1 - q / 1.2)
                })
              }
              if (atk === 'mitm') capText = 'مهاجم هر دو طرف را فریب می‌دهد'
            }
          } else if (s < T1 + HOLD + T2) {
            from = M
            to = B
            f = (s - T1 - HOLD) / T2
            pos = lerp(from, to, f, 1.2)
            capText = 'بسته به سمت بابک می‌رود'
          } else {
            pos = B.clone().setY(2.2)
          }
          e1.g.visible = s < T1 + HOLD + T2 + 0.4
          e1.g.position.copy(pos)
          dress(e1, cfg, t, bad)
          const end = T1 + HOLD + T2
          if (s >= end) {
            const succ = o?.verdict === 'success'
            const col = succ ? '#ff6a86' : o?.verdict === 'blocked' ? '#ffc247' : '#35f0a8'
            const colN = succ ? 0xff3d6b : o?.verdict === 'blocked' ? 0xffc247 : 0x35f0a8
            const txt = !atk ? 'پیام تحویل شد' : succ ? 'حمله موفق شد' : o?.verdict === 'blocked' ? 'حمله خنثی شد' : 'حمله‌ای نبود'
            verdict.visible = true
            verdict.setText(txt, col)
            if (burstKey !== seen) {
              burstKey = seen
              stage.fx.burst(new THREE.Vector3(B.x, 2.4, 0), colN, 40, 5)
            }
            const age = Math.min(1.6, s - end)
            const rm = ring.material as THREE.MeshBasicMaterial
            rm.color.set(colN)
            ring.scale.setScalar(1 + age * 2.5)
            rm.opacity = Math.max(0, 0.9 - age / 1.6)
            shield.visible = true
            mark.visible = true
            const grow = Math.min(1, (s - end) / 0.5)
            const ease = 1 - Math.pow(1 - grow, 3)
            shield.scale.setScalar(Math.max(0.001, ease))
            shield.rotation.y = Math.sin(t * 1.2) * 0.35
            shield.position.y = 7.9 + Math.sin(t * 2) * 0.1
            const sm = shield.material as THREE.MeshStandardMaterial
            sm.emissive.set(colN)
            mark.setText(succ ? '✕' : '✓', col)
            mark.position.y = shield.position.y
            mark.scale.setScalar(Math.max(0.001, ease) * 1.1)
            capText = o?.detail ? '' : txt
          }
          if (atk === 'replay' && s > T1 + HOLD + T2 + 1) {
            const f2 = Math.min(1, (s - (T1 + HOLD + T2 + 1)) / T2)
            e2.g.visible = true
            e2.g.position.copy(lerp(M, B, f2, 1.4))
            dress(e2, cfg, t, false)
            e2.ledMat.color.set(0xffb020)
            capText = 'مهاجم همان بستهٔ ضبط‌شده را دوباره می‌فرستد'
            if (f2 >= 1) {
              verdict.visible = true
              const succ = o?.verdict === 'success'
              verdict.setText(succ ? 'بستهٔ تکراری پذیرفته شد' : 'بستهٔ تکراری رد شد', succ ? '#ff6a86' : '#ffc247')
              ;(ring.material as THREE.MeshBasicMaterial).color.set(succ ? 0xff3d6b : 0xffc247)
              ;(ring.material as THREE.MeshBasicMaterial).opacity = 0.5
            }
          }
        }
      }
      cap.visible = !!capText
      if (capText) cap.setText(capText, capColor)
      stage.bloom.strength = 0.4
    })

    return () => {
      off()
      stage.dispose()
    }
  }, [props.dark])

  return <div ref={host} className="bn-3d bn-3d-wide" data-testid="crypto3d" />
}

import { useEffect, useMemo, useState } from 'react'
import { ATTACKS, PRESETS, attack, attackAll, open, seal, setup, type AttackId, type Auth, type Cfg, type Enc, type Outcome, type Packet } from '@/core/cryptoflow'
import { fromUtf8, toHex, utf8 } from '@/core/bytes'
import { fa } from '@/lib/format'
import { Badge, Btn, Callout, Field, Panel, Row, Select, Seg, Toggle, Verdict } from '@/ui'
import '../bench.css'
import '../../labs/kit/kit.css'
import Scene3D, { type Run } from './Scene3D'

