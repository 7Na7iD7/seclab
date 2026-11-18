import { describe, expect, it } from 'vitest'
import { defaultPolicy, evaluate, evaluateAll, toggleIn } from '../src/core/c08-access'
import { DB, getGrade, isLeak, login, uiAllows } from '../src/core/c08-idor'
import { JOBS, assess, neededBy, sodCheck } from '../src/core/c08-privilege'

const ctx = { org: true, hour: 10 }

describe('access models', () => {
  const p = defaultPolicy()
  it('student cannot write grades under any model', () => {
    const d = evaluateAll(p, { user: 'ali', res: 'grades', act: 'write', ctx })
    for (const m of Object.keys(d) as (keyof typeof d)[]) expect(d[m].allow).toBe(false)
  })
  it('abac denies teacher write off-hours but rbac allows', () => {
    const q = { user: 'rad', res: 'grades' as const, act: 'write' as const, ctx: { org: true, hour: 22 } }
    expect(evaluate('rbac', p, q).allow).toBe(true)
    expect(evaluate('abac', p, q).allow).toBe(false)
  })
  it('mac uses clearance', () => {
    expect(evaluate('mac', p, { user: 'ali', res: 'grades', act: 'read', ctx }).allow).toBe(false)
    expect(evaluate('mac', p, { user: 'adm', res: 'grades', act: 'read', ctx }).allow).toBe(true)
  })
  it('toggleIn flips', () => {
    expect(toggleIn(['read'], 'write')).toEqual(['read', 'write'])
    expect(toggleIn(['read'], 'read')).toEqual([])
  })
})

describe('idor', () => {
  const s = login('ali', 'pass1234')
  it('rejects bad login', () => expect(login('ali', 'x')).toBeNull())
  it('leaks without owner check and blocks with it', () => {
    const open = getGrade(DB, s, 102, false)
    expect(isLeak(open, s)).toBe(true)
    expect(getGrade(DB, s, 102, true).status).toBe(403)
    expect(getGrade(DB, s, 101, true).status).toBe(200)
    expect(getGrade(DB, null, 101, true).status).toBe(401)
    expect(getGrade(DB, s, 999, true).status).toBe(404)
  })
  it('ui only shows own rows', () => {
    expect(uiAllows(DB, s, 101)).toBe(true)
    expect(uiAllows(DB, s, 102)).toBe(false)
  })
})

describe('privilege', () => {
  it('exact grant is ok, extra is over-privileged, missing is bad', () => {
    const job = JOBS[0]
    const need = neededBy(job)
    expect(assess(job, need).grade).toBe('ok')
    expect(assess(job, [...need, 'users.manage']).excess).toEqual(['users.manage'])
    expect(assess(job, []).grade).toBe('bad')
  })
  it('separation of duties', () => {
    expect(sodCheck({ requester: 'a', approver: 'a', enforce: true, approverCanApprove: true }).ok).toBe(false)
    expect(sodCheck({ requester: 'a', approver: 'b', enforce: true, approverCanApprove: true }).ok).toBe(true)
    expect(sodCheck({ requester: 'a', approver: 'a', enforce: false, approverCanApprove: true }).ok).toBe(true)
  })
})
