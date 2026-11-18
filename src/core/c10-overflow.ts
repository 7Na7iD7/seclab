export type Owner = 'buffer' | 'flag' | 'control'

export const LAYOUT: Owner[] = ['buffer', 'buffer', 'buffer', 'buffer', 'buffer', 'buffer', 'buffer', 'buffer', 'flag', 'flag', 'control', 'control']

export const BUFFER_SIZE = 8

export type Cell = { owner: Owner; value: string | null; corrupted: boolean }

export type Status = 'ok' | 'truncated' | 'corrupted' | 'exception'

export type WriteResult = { cells: Cell[]; status: Status; overflow: number; beyond: number }

export const simulateWrite = (input: string, opt: { bounds: boolean; memorySafe: boolean }): WriteResult => {
  const chars = Array.from(input)
  const cells: Cell[] = LAYOUT.map((owner, i) => ({ owner, value: owner === 'buffer' ? null : i < 10 ? '0' : '#', corrupted: false }))
  if (opt.memorySafe && chars.length > BUFFER_SIZE) return { cells, status: 'exception', overflow: 0, beyond: 0 }
  const limit = opt.bounds || opt.memorySafe ? BUFFER_SIZE : LAYOUT.length
  const n = Math.min(chars.length, limit)
  for (let i = 0; i < n; i++) {
    cells[i].value = chars[i]
    cells[i].corrupted = i >= BUFFER_SIZE
  }
  const overflow = Math.max(0, n - BUFFER_SIZE)
  const beyond = opt.bounds || opt.memorySafe ? 0 : Math.max(0, chars.length - LAYOUT.length)
  const status: Status = overflow > 0 ? 'corrupted' : chars.length > n ? 'truncated' : 'ok'
  return { cells, status, overflow, beyond }
}
