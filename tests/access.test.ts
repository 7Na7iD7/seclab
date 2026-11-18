import { describe, expect, it } from 'vitest'
import { DEFAULT_POLICY, FULL_ABAC, TUNED_RBAC, RESOURCES, USERS, decide, findings, fit, intended, matrix, type Ctx, type Policy } from '../src/core/access'

const work: Ctx = { device: 'org', hour: 10 }
const u = (id: string) => USERS.find((x) => x.id === id)!
const r = (id: string) => RESOURCES.find((x) => x.id === id)!
const full: Policy = { ...DEFAULT_POLICY, abac: FULL_ABAC }

describe('ground truth', () => {
  it('students read only their own transcript', () => {
    expect(intended(u('sara'), r('tr-sara'), 'read', work)).toBe(true)
    expect(intended(u('sara'), r('tr-reza'), 'read', work)).toBe(false)
    expect(intended(u('sara'), r('tr-sara'), 'write', work)).toBe(false)
  })
  it('teachers only touch their own course', () => {
    expect(intended(u('karimi'), r('gr-c1'), 'write', work)).toBe(true)
    expect(intended(u('karimi'), r('gr-c2'), 'write', work)).toBe(false)
  })
  it('writes need an org device and night access is for admins only', () => {
    expect(intended(u('karimi'), r('gr-c1'), 'write', { device: 'personal', hour: 10 })).toBe(false)
    expect(intended(u('karimi'), r('gr-c1'), 'read', { device: 'org', hour: 3 })).toBe(false)
    expect(intended(u('omid'), r('log'), 'read', { device: 'org', hour: 3 })).toBe(true)
  })
})

describe('models', () => {
  it('rbac alone lets a student read everyone transcript role-wide and teacher cross courses', () => {
    expect(decide('rbac', DEFAULT_POLICY, u('sara'), r('tr-reza'), 'read', work)).toBe(true)
    expect(decide('rbac', DEFAULT_POLICY, u('karimi'), r('gr-c2'), 'write', work)).toBe(true)
  })
  it('abac fixes both', () => {
    expect(decide('abac', full, u('sara'), r('tr-reza'), 'read', work)).toBe(false)
    expect(decide('abac', full, u('karimi'), r('gr-c2'), 'write', work)).toBe(false)
    expect(decide('abac', full, u('karimi'), r('gr-c1'), 'write', work)).toBe(true)
  })
  it('mac follows read-up and write-equal', () => {
    expect(decide('mac', DEFAULT_POLICY, u('karimi'), r('ex-c1'), 'read', work)).toBe(false)
    expect(decide('mac', DEFAULT_POLICY, u('omid'), r('tr-sara'), 'read', work)).toBe(true)
    expect(decide('mac', DEFAULT_POLICY, u('omid'), r('tr-sara'), 'write', work)).toBe(false)
  })
  it('dac gives the owner everything and grantees only read', () => {
    expect(decide('dac', DEFAULT_POLICY, u('sara'), r('tr-sara'), 'delete', work)).toBe(true)
    expect(decide('dac', DEFAULT_POLICY, u('nasim'), r('tr-sara'), 'write', work)).toBe(false)
  })
})

describe('fit', () => {
  it('full abac matches the intent better than every other model', () => {
    const f = (m: 'dac' | 'mac' | 'rbac' | 'abac', p: Policy) => fit(m, p, work).score
    expect(f('abac', full)).toBeGreaterThan(f('rbac', DEFAULT_POLICY))
    expect(f('abac', full)).toBeGreaterThan(f('mac', DEFAULT_POLICY))
    expect(f('abac', full)).toBeGreaterThan(f('dac', DEFAULT_POLICY))
  })
  it('counts add up', () => {
    const x = fit('rbac', DEFAULT_POLICY, work)
    expect(x.correct + x.over + x.under).toBe(x.total)
    expect(x.over).toBeGreaterThan(0)
  })
  it('full abac on a bloated role table still over-grants, but less than rbac alone', () => {
    expect(fit('abac', full, work).over).toBeGreaterThan(0)
    expect(fit('abac', full, work).over).toBeLessThan(fit('rbac', DEFAULT_POLICY, work).over)
  })
  it('abac on a least-privilege role table matches the intent exactly in every context', () => {
    const p: Policy = { ...DEFAULT_POLICY, rbac: TUNED_RBAC, abac: FULL_ABAC }
    for (const c of [work, { device: 'personal' as const, hour: 10 }, { device: 'org' as const, hour: 3 }]) expect(fit('abac', p, c).score).toBe(1)
  })
  it('finds separation of duty violations for the unconstrained admin role', () => {
    expect(findings('rbac', DEFAULT_POLICY, work).some((x) => x.kind === 'sod' && x.user === 'omid')).toBe(true)
    expect(matrix('abac', full, work).sara['tr-sara'].read.allow).toBe(true)
  })
})
