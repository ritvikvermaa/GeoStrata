import { useDashboard } from '../lib/dashboardStore'
import { useParcelColumn } from '../lib/hooks'
import { CATEGORY_COLOR } from '../lib/legend'
import { STRATUM_META, parseUlpin } from '../lib/ulpin'
import { parcels } from '../data/mockDb'
import type { ColumnVolume } from '../types'

const H = 190 // px height of the elevation strip
const MIN_BAR = 14

const fmt = (n: number) => `${n > 0 ? '+' : ''}${n % 1 === 0 ? n : n.toFixed(1)} m`

function colourFor(ulpin: string): string {
  const p = parcels.find((x) => x.ulpin === ulpin)
  return p ? CATEGORY_COLOR[p.category] : '#64748b'
}

/**
 * Elevation strip of every volume stacked over / under one plot. Volumes in a
 * column must never overlap (the topology validator enforces this), so a single
 * lane is enough. Click a volume to inspect it.
 */
export default function VerticalColumn({ ulpin }: { ulpin: string }) {
  const { select } = useDashboard()
  const { data, loading, error } = useParcelColumn(ulpin)

  if (loading && !data) return <p className="text-sm text-muted">Loading column…</p>
  if (error) return <p className="text-sm text-danger">{error}</p>
  if (!data) return null

  const vols = data.volumes
  if (vols.length < 2) {
    const only = vols[0]
    return (
      <p className="text-sm text-muted">
        Single volume
        {only ? ` (${fmt(only.vertical_extent.z_min)} → ${fmt(only.vertical_extent.z_max)})` : ''} — no
        separate basement, utility or air-rights parcels are registered on this plot.
      </p>
    )
  }

  const top = Math.max(...vols.map((v) => v.vertical_extent.z_max), 0)
  const bottom = Math.min(...vols.map((v) => v.vertical_extent.z_min), 0)
  const span = Math.max(top - bottom, 1)
  const y = (z: number) => ((top - z) / span) * H // z → px from the top

  return (
    <div className="space-y-3">
      <div className="relative ml-12 border-l border-border" style={{ height: H }}>
        {/* ground line */}
        <div
          className="absolute -left-12 right-0 flex items-center gap-1 border-t border-dashed border-muted/60"
          style={{ top: y(0) }}
        >
          <span className="-mt-4 w-11 text-right text-[10px] font-medium text-muted">ground</span>
        </div>

        {vols.map((v) => (
          <VolumeBar key={v.ulpin} v={v} current={v.ulpin === ulpin} y={y} onPick={select} />
        ))}
      </div>

      <ul className="divide-y divide-border overflow-hidden rounded-sm border border-border text-xs">
        {vols.map((v) => {
          const p = parseUlpin(v.ulpin)
          return (
            <li key={v.ulpin}>
              <button
                type="button"
                onClick={() => select(v.ulpin)}
                className={`flex w-full items-start gap-2 px-2.5 py-2 text-left hover:bg-surface-2 ${
                  v.ulpin === ulpin ? 'bg-accent/10' : ''
                }`}
              >
                <span
                  className="mt-0.5 h-2.5 w-2.5 shrink-0 rounded-sm"
                  style={{ background: colourFor(v.ulpin) }}
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{v.display_name}</span>
                  <span className="block truncate text-muted">
                    {p ? `${p.stratum}${String(p.level).padStart(2, '0')}` : ''} ·{' '}
                    {STRATUM_META[v.stratum].label} · {v.owner_name}
                  </span>
                </span>
                <span className="shrink-0 font-mono text-[11px] text-muted">
                  {fmt(v.vertical_extent.z_min)} → {fmt(v.vertical_extent.z_max)}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
      <p className="text-[11px] text-muted">
        Each volume has its own 3D ULPIN, owner and rights. Ownership of the surface plot does not
        imply ownership of the volumes above or below it.
      </p>
    </div>
  )
}

function VolumeBar({
  v,
  current,
  y,
  onPick,
}: {
  v: ColumnVolume
  current: boolean
  y: (z: number) => number
  onPick: (u: string) => void
}) {
  const top = y(v.vertical_extent.z_max)
  const height = Math.max(y(v.vertical_extent.z_min) - top, MIN_BAR)
  const colour = colourFor(v.ulpin)
  return (
    <button
      type="button"
      onClick={() => onPick(v.ulpin)}
      title={`${v.display_name} · ${fmt(v.vertical_extent.z_min)} → ${fmt(v.vertical_extent.z_max)}`}
      className="absolute left-2 right-2 flex items-center overflow-hidden rounded-sm border px-2 text-left text-[11px] font-medium transition-shadow hover:shadow-panel"
      style={{
        top,
        height,
        background: `${colour}${current ? '55' : '2b'}`,
        borderColor: colour,
        outline: current ? `2px solid ${colour}` : undefined,
        outlineOffset: 1,
      }}
    >
      <span className="truncate">{STRATUM_META[v.stratum].label}</span>
    </button>
  )
}
