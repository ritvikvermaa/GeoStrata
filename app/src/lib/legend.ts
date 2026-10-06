import type { MockParcel } from '../data/mockDb'
import type { Unit } from '../types'

export const CATEGORY_COLOR: Record<MockParcel['category'], string> = {
  residential: '#3b82f6',
  commercial: '#f59e0b',
  mixed: '#8b5cf6',
  civic: '#14b8a6',
  green: '#22c55e',
  infra: '#64748b',
  vacant: '#a8a29e',
  subsurface: '#b45309',
  airspace: '#db2777',
}

export const UNIT_TYPE_COLOR: Record<Unit['type'], string> = {
  residential: '#3b82f6',
  commercial: '#f59e0b',
  office: '#0ea5e9',
  amenity: '#ec4899',
  parking: '#64748b',
}

export const UNIT_TYPE_LABEL: Record<Unit['type'], string> = {
  residential: 'Residential',
  commercial: 'Commercial',
  office: 'Office',
  amenity: 'Amenity',
  parking: 'Parking',
}
