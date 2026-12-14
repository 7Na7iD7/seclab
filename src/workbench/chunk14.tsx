        </div>
        <div className="bn-viewbar">
          <Seg value={view} onChange={setView} options={[{ v: 'iso', label: 'مورب' }, { v: 'top', label: 'از بالا' }, { v: 'side', label: 'روبه‌رو' }]} />
          <small className="mute">روی یک آدم کلیک کنید و بعد روی یک اتاق؛ حلقهٔ کهربایی یعنی تصمیم سیاست با نیاز واقعی نمی‌خواند</small>
        </div>
        <Campus3D
          sel={sel}
          cells={cells}
          attempt={attempt}
          dark={dark}
          view={view}
          onSelect={setSel}
          onTry={(id) => setAttempt((a) => ({ key: a.key + 1, res: id, allow: decide(model, policy, user, RESOURCES.find((r) => r.id === id)!, act, ctx) }))}
        />
        <Meter value={f.score} tone={f.score > 0.95 ? 'ok' : 'warn'} label={`${user.name} (${ROLE_LABEL[user.role]})`} right={`${fa(Object.values(cells).filter((c) => c.allow).length)} اتاق باز`} />
      </Panel>

      {model === 'abac' && (
        <Panel title="قواعد ABAC" hint="هر قاعده یک ویژگی را وارد تصمیم می‌کند">
          <div className="bn-flows">
            {RULES.map((r) => (
              <Toggle key={r.id} label={r.label} hint={r.hint} checked={policy.abac[r.id]} onChange={(v) => setPolicy({ ...policy, abac: { ...policy.abac, [r.id]: v } })} />
            ))}
          </div>
          <Row gap={8}>
            <Btn onClick={() => setPolicy({ ...policy, abac: FULL_ABAC })}>همهٔ قواعد</Btn>
            <Btn onClick={() => setPolicy({ ...policy, rbac: TUNED_RBAC, abac: FULL_ABAC })}>جدول نقش حداقل اختیار + همهٔ قواعد</Btn>
          </Row>
        </Panel>
      )}

      {(model === 'rbac' || model === 'abac') && (
        <Panel title="جدول نقش‌ها" hint="هر خانه: خواندن / نوشتن / حذف. نقش‌های پرمجوز، پایهٔ مجوز اضافه‌اند">
          <div className="bp-matrix">
            <table>
              <thead>
                <tr>
                  <th>نقش</th>
                  {KINDS.map((k) => (
                    <th key={k}>{KIND_LABEL[k]}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {ROLES.map((role) => (
                  <tr key={role}>
                    <td>{ROLE_LABEL[role]}</td>
                    {KINDS.map((k) => (
                      <td key={k}>
                        <span className="ac-acts">
                          {ACTS.map((a) => (
                            <button key={a} type="button" className={'ac-chip' + ((policy.rbac[role][k] ?? []).includes(a) ? ' on' : '')} onClick={() => toggleRbac(role, k, a)} title={ACT_LABEL[a]}>
                              {a === 'read' ? 'خ' : a === 'write' ? 'ن' : 'ح'}
                            </button>
                          ))}
                        </span>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      <Panel title="ماتریس دسترسی" hint={`عملیات: ${ACT_LABEL[act]} • سبز: مجاز و درست • قرمز: اضافه • کهربایی: کم`}>
        <div className="bp-matrix">
          <table>
            <thead>
              <tr>
                <th>کاربر</th>
                {RESOURCES.map((r) => (
                  <th key={r.id}>{r.title}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {USERS.map((u) => (
                <tr key={u.id}>
                  <td>{u.name}</td>
                  {RESOURCES.map((r) => {
                    const c = mx[u.id][r.id][act]
                    const cls = c.allow && c.want ? 'suf' : c.allow ? 'bad' : c.want ? 'need' : ''
                    return (
                      <td key={r.id} className={cls}>
                        {c.allow ? '●' : '○'}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <Panel title="یافته‌ها" hint="تفاوت سیاست شما با نیاز واقعی و نقض جداسازی وظایف">
        {fs.length === 0 ? (
          <Callout kind="tip">هیچ مغایرتی نیست؛ سیاست دقیقاً با نیاز واقعی می‌خواند.</Callout>
        ) : (
          <div className="bn-flows">
            {fs.slice(0, 14).map((x, i) => (
              <Callout key={i} kind={x.kind === 'under' ? 'note' : 'warn'}>
                {x.text}
              </Callout>
            ))}
            {fs.length > 14 && <small className="mute">و {fa(fs.length - 14)} مورد دیگر</small>}
          </div>
        )}
      </Panel>
    </div>
  )
}

import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { Stage } from '../three/stage'
import { makeLabel } from '../three/labels'
import { metal, glowSprite } from '../three/materials'
import { attackerDevice, clientDevice, serverDevice } from '../three/devices'
import type { AttackId, Cfg, Outcome } from '@/core/cryptoflow'

export type Run = { key: number; attack: AttackId | null; outcome: Outcome | null }

type Props = { cfg: Cfg; run: Run; dark: boolean; view: 'iso' | 'top' | 'side' }

const A = new THREE.Vector3(-11, 0, 0)
const B = new THREE.Vector3(11, 0, 0)
const M = new THREE.Vector3(0, 0, 0)

const additive = (color: number, opacity: number) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false })
const emi = (c: number, i = 2) => new THREE.MeshStandardMaterial({ color: 0x000000, emissive: c, emissiveIntensity: i, toneMapped: false })

const glass = (hi: boolean, c: number) =>
  hi
    ? new THREE.MeshPhysicalMaterial({ color: c, metalness: 0, roughness: 0.05, transmission: 0.92, thickness: 0.8, ior: 1.35, transparent: true, clearcoat: 1, attenuationColor: new THREE.Color(0x5aa0ff), attenuationDistance: 2.5 })
    : new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.1, transparent: true, opacity: 0.3, clearcoat: 1, depthWrite: false })

const shieldGeo = () => {
  const s = new THREE.Shape()
  s.moveTo(0, 1.1)
  s.lineTo(0.85, 0.8)
  s.lineTo(0.85, 0.1)
  s.quadraticCurveTo(0.85, -0.7, 0, -1.1)
  s.quadraticCurveTo(-0.85, -0.7, -0.85, 0.1)
  s.lineTo(-0.85, 0.8)
  s.closePath()
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 3 })
  g.center()
  return g
}

const keyModel = () => {
  const g = new THREE.Group()
  const mat = metal(0xffc247, { roughness: 0.25, emissive: 0xffa500, emissiveIntensity: 0.5 })
  const bow = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.05, 12, 28), mat)
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.62, 10), mat)
  shaft.rotation.z = Math.PI / 2
  shaft.position.x = 0.46
  const t1 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 0.05), mat)
  t1.position.set(0.66, -0.09, 0)
  const t2 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.11, 0.05), mat)
  t2.position.set(0.52, -0.07, 0)
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowSprite('rgba(255,200,80,1)'), color: 0xffc247, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))
  glow.scale.setScalar(1.6)
  glow.position.x = 0.35
  g.add(bow, shaft, t1, t2, glow)
  g.scale.setScalar(1.1)
  return { g, mat, glow }
}

const padlock = () => {
  const g = new THREE.Group()
  const gold = metal(0xd9a93a, { roughness: 0.26 })
  const body = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.38, 0.2, 3, 0.05), gold)
  const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.04, 10, 24, Math.PI), metal(0xcfd6e6, { roughness: 0.2 }))
  shackle.position.y = 0.19
  const hole = new THREE.Mesh(new THREE.CircleGeometry(0.045, 14), new THREE.MeshBasicMaterial({ color: 0x1a1200 }))
  hole.position.set(0, -0.01, 0.105)
  g.add(body, shackle, hole)
  return g
}

const envelope = (hi: boolean) => {
  const g = new THREE.Group()
  const crate = new THREE.Group()
  const body = new THREE.Mesh(new RoundedBoxGeometry(0.95, 0.72, 0.95, 4, 0.08), metal(0x56668f, { roughness: 0.35 }))
  body.castShadow = true
  const lid = new THREE.Mesh(new RoundedBoxGeometry(1.0, 0.1, 1.0, 3, 0.04), metal(0x7b8cba, { roughness: 0.28 }))
  lid.position.y = 0.4
  const ledMat = new THREE.MeshBasicMaterial({ color: 0x35d49a, toneMapped: false })
  const led = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.03, 0.06), ledMat)
  led.position.set(0, 0.46, 0.4)
  const strapMat = metal(0x2c3a63)
  const s1 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.74, 0.98), strapMat)
  const s2 = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.74, 0.12), strapMat)
  crate.add(body, lid, led, s1, s2)
