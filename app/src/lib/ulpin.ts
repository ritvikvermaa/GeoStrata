/**
 * 3D ULPIN — the standardised identifier for a volumetric parcel.
 * Full specification: documents/ULPIN_SPEC.md
 *
 *   UL3D - DEL - 000 - 001 - G00 - K
 *   │      │     │     │     │     └ check letter (weighted mod-26 over the payload)
 *   │      │     │     │     └ stratum letter + 2-digit level
 *   │      │     │     └ plot serial  ┐ together the "column key": every volume
 *   │      │     └ zone               ┘ above / below one plot shares it
 *   │      └ city / jurisdiction code
 *   └ scheme + version
 */

import type { Stratum } from '../types'

export const ULPIN_PREFIX = 'UL3D'

export const STRATUM_META: Record<Stratum, { label: string; blurb: string }> = {
  G: { label: 'Ground parcel', blurb: 'Surface parcel and the building volume standing on it' },
  F: { label: 'Floor / unit', blurb: 'One storey or apartment inside a building' },
  B: { label: 'Basement / subsurface', blurb: 'Basement, parking level or other structure below grade' },
  U: { label: 'Utility corridor', blurb: 'Subsurface water, sewer, power or gas network volume' },
  T: { label: 'Transport corridor', blurb: 'Metro tunnel, viaduct, flyover or street reserve' },
  A: { label: 'Air-rights volume', blurb: 'Airspace above a parcel, separately ownable or transferable' },
}

export const STRATA = Object.keys(STRATUM_META) as Stratum[]

export interface UlpinParts {
  city: string
  zone: string
  plot: string
  stratum: Stratum
  level: number
  check: string
}

/** weighted mod-26 check letter — catches single-character and most transposition typos */
function checkLetter(payload: string): string {
  let sum = 0
  for (let i = 0; i < payload.length; i++) {
    const c = payload.charCodeAt(i)
    const v = c >= 48 && c <= 57 ? c - 48 : c - 55 // 0-9 → 0-9, A-Z → 10-35
    sum += v * (i + 3)
  }
  return String.fromCharCode(65 + (sum % 26))
}

const pad = (n: number, w: number) => String(n).padStart(w, '0')

export function mintUlpin(p: {
  city: string
  zone: string
  plot: number
  stratum: Stratum
  level?: number
}): string {
  const city = p.city.toUpperCase()
  const plot = pad(p.plot, 3)
  const strat = `${p.stratum}${pad(p.level ?? 0, 2)}`
  return `${ULPIN_PREFIX}-${city}-${p.zone}-${plot}-${strat}-${checkLetter(city + p.zone + plot + strat)}`
}

const RE = /^UL3D-([A-Z]{3})-(\d{3})-(\d{3})-([GFBUTA])(\d{2})-([A-Z])$/

/** Parse + validate. Returns null if malformed or the check letter is wrong. */
export function parseUlpin(s: string): UlpinParts | null {
  const m = RE.exec(s.trim().toUpperCase())
  if (!m) return null
  const [, city, zone, plot, stratum, level, check] = m
  if (checkLetter(city + zone + plot + stratum + level) !== check) return null
  return { city, zone, plot, stratum: stratum as Stratum, level: Number(level), check }
}

/** the key shared by every volume in one plot's vertical column */
export function columnKey(ulpin: string): string | null {
  const p = parseUlpin(ulpin)
  return p ? `${p.city}-${p.zone}-${p.plot}` : null
}
