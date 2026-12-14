import { describe, expect, it } from 'vitest'
import { abac, dac, fetchDoc, mac, rbac, type Req } from '../src/core/c08-models'

const base: Req = { role: 'teacher', userId: 't1', action: 'write', owner: 'sara', course: 'sec', assigned: ['sec'], label: 1, clearance: 2, device: 'org', hour: 10 }

describe('models', () => {
  it('rbac gives teacher write', () => expect(rbac(base)).toBe(true))
  it('rbac denies student write', () => expect(rbac({ ...base, role: 'student' })).toBe(false))
  it('abac limits teacher to assigned courses', () => {
    expect(abac(base)).toBe(true)
    expect(abac({ ...base, course: 'other' })).toBe(false)
  })
  it('abac blocks personal device writes', () => expect(abac({ ...base, device: 'personal' })).toBe(false))
  it('mac forbids writing down', () => expect(mac(base)).toBe(false))
  it('dac honors owner', () => {
    expect(dac({ ...base, userId: 'sara' }, [])).toBe(true)
    expect(dac(base, [])).toBe(false)
  })
})

describe('idor', () => {
  it('leaks without owner check', () => expect(fetchDoc(102, 'sara', false)).not.toBe('forbidden'))
  it('blocks with owner check', () => expect(fetchDoc(102, 'sara', true)).toBe('forbidden'))
})
