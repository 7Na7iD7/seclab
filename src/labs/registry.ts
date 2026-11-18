import type { ComponentType } from 'react'

export type LabModule = { labs: Record<string, ComponentType> }

export const loaders: Record<number, () => Promise<LabModule>> = {
  1: () => import('./ch01'),
  2: () => import('./ch02'),
  3: () => import('./ch03'),
  4: () => import('./ch04'),
  5: () => import('./ch05'),
  6: () => import('./ch06'),
  7: () => import('./ch07'),
  8: () => import('./ch08'),
  9: () => import('./ch09'),
  10: () => import('./ch10'),
  11: () => import('./ch11'),
  12: () => import('./ch12')
}
