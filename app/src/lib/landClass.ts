import type { LocatorCode } from '../types'

/** The six land classes. They drive the filters, the legend and the colours in 2D and 3D. */
export type LandClass = LocatorCode

export const LAND_CLASSES: LandClass[] = ['A', 'U', 'S', 'P', 'T', 'R']

export const LAND_CLASS_LABEL: Record<LandClass, string> = {
  A: 'Administrative',
  U: 'Utility',
  S: 'Shared Public Space',
  P: 'Private Plot',
  T: 'Transport',
  R: 'Residential',
}

export const LAND_CLASS_COLOR: Record<LandClass, string> = {
  A: '#8b5cf6',
  U: '#c2410c',
  S: '#22c55e',
  P: '#f59e0b',
  T: '#64748b',
  R: '#3b82f6',
}
