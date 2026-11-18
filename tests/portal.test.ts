import { describe, expect, it } from 'vitest'
import { runSql, SqlError, type Db } from '../src/core/minisql'
import { attribute, necessity, sufficiency, createState, handle, runSuite, SECURE, VULNERABLE, victimEvil, victimView, XSS_PAYLOAD, REZA_COOKIE, type Config } from '../src/core/portal'

const db: Db = {
  t: { cols: ['id', 'name', 'v'], rows: [[1, 'alpha', 1], [2, 'beta', 0], [3, 'gamma', 1]] },
  u: { cols: ['id', 'name', 'pass'], rows: [[1, 'root', 'secret']] }
}

describe('minisql', () => {
  it('filters with where and like', () => {
    expect(runSql(db, "SELECT name FROM t WHERE name LIKE '%a%' AND v=1").rows).toEqual([['alpha'], ['gamma']])
  })
  it('supports OR 1=1 and comments', () => {
    expect(runSql(db, "SELECT name FROM t WHERE name='x' OR '1'='1' --' AND v=1").rows.length).toBe(3)
  })
  it('supports union', () => {
    const r = runSql(db, "SELECT id,name,v FROM t WHERE name='zzz' UNION SELECT id,name,pass FROM u")
    expect(r.rows).toEqual([[1, 'root', 'secret']])
  })
  it('rejects mismatched union columns', () => {
    expect(() => runSql(db, 'SELECT id FROM t UNION SELECT id,name FROM u')).toThrow(SqlError)
  })
  it('rejects unclosed quotes and stacked statements', () => {
    expect(() => runSql(db, "SELECT name FROM t WHERE name='x")).toThrow(SqlError)
    expect(() => runSql(db, 'SELECT name FROM t; DROP TABLE t')).toThrow(SqlError)
  })
  it('binds parameters as data', () => {
    expect(runSql(db, 'SELECT name FROM t WHERE name=?', ["x' OR '1'='1"]).rows).toEqual([])
  })
})

describe('portal', () => {
  it('logs in normally', () => {
    const st = createState()
    const r = handle(st, VULNERABLE, { method: 'POST', path: '/login', params: { user: 'reza', pass: 'reza123' } })
    expect(r.status).toBe(200)
    expect(r.setCookie).toContain(REZA_COOKIE)
    expect(st.goals.adminBypass).toBe(false)
  })
  it('allows idor only without the owner check', () => {
    const open = handle(createState(), VULNERABLE, { method: 'GET', path: '/grades', params: { id: '1' }, cookie: REZA_COOKIE })
    const closed = handle(createState(), { ...VULNERABLE, ownerCheck: true }, { method: 'GET', path: '/grades', params: { id: '1' }, cookie: REZA_COOKIE })
    expect(open.status).toBe(200)
    expect(closed.status).toBe(403)
  })
  it('stored xss steals the cookie unless mitigated', () => {
    const attack = (cfg: Config) => {
      const st = createState()
      handle(st, cfg, { method: 'POST', path: '/comments', params: { text: XSS_PAYLOAD }, cookie: REZA_COOKIE })
      victimView(st, cfg, '/comments')
      return st.goals.cookieStolen
    }
    expect(attack(VULNERABLE)).toBe(true)
    expect(attack({ ...VULNERABLE, encodeOutput: true })).toBe(false)
    expect(attack({ ...VULNERABLE, csp: true })).toBe(false)
    expect(attack({ ...VULNERABLE, httpOnly: true })).toBe(false)
  })
  it('csrf is stopped by a token or SameSite=Lax', () => {
    const attack = (cfg: Config) => {
      const st = createState()
      victimEvil(st, cfg, 'evil@x.example')
      return st.emails.sara
    }
    expect(attack(VULNERABLE)).toBe('evil@x.example')
    expect(attack({ ...VULNERABLE, csrfToken: true })).toBe('sara@uni.example')
    expect(attack({ ...VULNERABLE, sameSite: 'Lax' })).toBe('sara@uni.example')
  })
  it('hides sql errors only with generic errors', () => {
    const q = (cfg: Config) => handle(createState(), cfg, { method: 'GET', path: '/search', params: { q: "'" } }).body
    expect(q(VULNERABLE)).toContain('Query:')
    expect(q({ ...VULNERABLE, genericErrors: true })).not.toContain('Query:')
  })
})

describe('suite', () => {
  it('everything succeeds against the vulnerable portal', () => {
    expect(Object.values(runSuite(VULNERABLE)).every(Boolean)).toBe(true)
  })
  it('nothing succeeds against the secured portal', () => {
    expect(Object.values(runSuite(SECURE)).some(Boolean)).toBe(false)
  })
})

describe('attribution', () => {
  it('names the patch that stopped a sql injection', () => {
    const st = createState()
    const a = attribute(st, { ...VULNERABLE, parameterized: true }, { method: 'POST', path: '/login', params: { user: "admin'--", pass: 'x' } })
    expect(a.blockers).toContain('parameterized')
    expect(a.gained).toEqual([])
  })
  it('reports gained goals on a vulnerable portal', () => {
    const a = attribute(createState(), VULNERABLE, { method: 'POST', path: '/login', params: { user: "admin'--", pass: 'x' } })
    expect(a.gained).toContain('adminBypass')
    expect(a.blockers).toEqual([])
  })
  it('xss has three independent sufficient patches', () => {
    const s = sufficiency()
    expect(s.cookieStolen.sort()).toEqual(['csp', 'encodeOutput', 'httpOnly'])
    expect(s.emailHijack.sort()).toEqual(['csrfToken', 'sameSite'])
    expect(s.dumpUsers).toEqual(['parameterized'])
  })
  it('on a fully secured portal no single patch is necessary for redundant goals', () => {
    const n = necessity(SECURE)
    expect(n.cookieStolen).toEqual([])
    expect(n.emailHijack).toEqual([])
    expect(n.otherGrade).toEqual(['ownerCheck'])
  })
})
