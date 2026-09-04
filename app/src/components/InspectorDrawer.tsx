import { useEffect, useMemo, useState } from 'react'
import { useDashboard } from '../lib/dashboardStore'
import { useBuildingUnits, useParcel } from '../lib/hooks'
import { LOCATOR_LABELS } from '../data/mockDb'
import { computeFloorLayout, divideRect, mergeRects, unitsByFloor } from '../lib/flats'
import { UNIT_TYPE_COLOR, UNIT_TYPE_LABEL } from '../lib/legend'
import { downloadParcelReport } from '../lib/report'
import type { Unit } from '../types'
import {
  IconClose,
  IconTarget,
  IconMap,
  IconDownload,
  IconChevron,
  IconBuilding,
  IconUser,
  IconShield,
} from '../lib/icons'

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[100px_1fr] gap-3 py-1.5 text-sm">
      <dt className="text-muted">{label}</dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </div>
  )
}

function Collapsible({
  title,
  icon,
  defaultOpen = true,
  right,
  children,
}: {
  title: string
  icon?: React.ReactNode
  defaultOpen?: boolean
  right?: React.ReactNode
  children: React.ReactNode
}) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <section className="border-t border-border">
      <div className="flex items-center">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className="flex flex-1 items-center gap-2 px-5 py-3 text-left text-sm font-semibold"
        >
          <IconChevron className={`transition-transform ${open ? 'rotate-90' : ''}`} />
          {icon}
          {title}
        </button>
        {right && <div className="pr-4">{right}</div>}
      </div>
      {open && <div className="px-5 pb-4">{children}</div>}
    </section>
  )
}

function Skeleton() {
  return (
    <div className="space-y-3 p-5">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="h-4 animate-pulse rounded bg-surface-2" style={{ width: `${60 + ((i * 13) % 35)}%` }} />
      ))}
    </div>
  )
}

/** Per-floor flat list with merge / divide / isolate controls. */
function FloorFlatsList({ buildingId, units }: { buildingId: string; units: Unit[] }) {
  const {
    floorRange,
    setFloorRange,
    selectedFlat,
    selectFlat,
    focusSelected,
    flatOverrides,
    setFloorRects,
    resetFloorFlats,
  } = useDashboard()

  const floors = useMemo(() => {
    const overrides = flatOverrides[buildingId] ?? {}
    return Array.from(unitsByFloor(units).entries())
      .sort((a, b) => b[0] - a[0])
      .map(([floor, floorUnits]) => computeFloorLayout(floor, floorUnits, overrides[floor]))
  }, [units, flatOverrides, buildingId])

  const totalFlats = floors.reduce((n, l) => n + l.flats.length, 0)
  const isFloorIsolated = (f: number) =>
    floorRange != null && floorRange[0] === f && floorRange[1] === f

  return (
    <div className="space-y-4">
      <p className="text-xs text-muted">
        {totalFlats} flats across {floors.length} floors. Merge or divide flats to renumber a
        floor — changes are saved in this browser.
      </p>

      {floors.map((layout) => (
        <div key={layout.floor}>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-muted">
              Floor {layout.floor}
              <span className="ml-1.5 lowercase text-muted/70">
                · {layout.flats.length} {layout.flats.length === 1 ? 'flat' : 'flats'}
              </span>
            </span>
            <div className="flex shrink-0 items-center gap-2">
              {layout.customised && (
                <button
                  type="button"
                  onClick={() => resetFloorFlats(buildingId, layout.floor)}
                  className="text-xs font-medium text-muted hover:text-fg hover:underline"
                >
                  Reset
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  setFloorRange(
                    isFloorIsolated(layout.floor) ? null : [layout.floor, layout.floor],
                  )
                }
                className="text-xs font-medium text-accent hover:underline"
              >
                {isFloorIsolated(layout.floor) ? 'Show all' : 'Isolate floor'}
              </button>
            </div>
          </div>

          <ul className="divide-y divide-border overflow-hidden rounded-sm border border-border">
            {layout.flats.map((flat) => {
              const isThis =
                selectedFlat?.buildingId === buildingId &&
                selectedFlat.floor === layout.floor &&
                selectedFlat.index === flat.index
              return (
                <li key={flat.index} className={`px-3 py-2 text-sm ${isThis ? 'bg-accent/10' : ''}`}>
                  <div className="flex items-center gap-2.5">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ background: UNIT_TYPE_COLOR[flat.type] }}
                      title={UNIT_TYPE_LABEL[flat.type]}
                    />
                    <span className="font-mono text-xs">{flat.label}</span>
                    <span className="text-muted">{UNIT_TYPE_LABEL[flat.type]}</span>
                    {flat.merged && (
                      <span className="chip py-0 text-[10px] text-muted">{flat.span} units</span>
                    )}
                    <span className="ml-auto flex shrink-0 items-center gap-2 text-xs text-muted">
                      {flat.area_sqm ? `${flat.area_sqm} m²` : null}
                      <span
                        className={`chip py-0 text-[10px] ${
                          flat.status === 'vacant' ? 'text-warning' : 'text-success'
                        }`}
                      >
                        {flat.status}
                      </span>
                    </span>
                  </div>

                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        selectFlat(isThis ? null : { buildingId, floor: layout.floor, index: flat.index })
                        focusSelected()
                      }}
                      className={`rounded-sm border px-2 py-0.5 text-xs font-medium ${
                        isThis
                          ? 'border-accent bg-accent text-accent-fg'
                          : 'border-border hover:bg-surface-2'
                      }`}
                    >
                      {isThis ? 'Isolated in 3D' : 'Isolate in 3D'}
                    </button>
                    {flat.mergeableWith.map((partner) => (
                      <button
                        key={partner.index}
                        type="button"
                        onClick={() =>
                          setFloorRects(
                            buildingId,
                            layout.floor,
                            mergeRects(layout.rects, flat.index, partner.index),
                          )
                        }
                        className="rounded-sm border border-border px-2 py-0.5 text-xs font-medium hover:bg-surface-2"
                      >
                        Merge with {partner.label}
                      </button>
                    ))}
                    {flat.span > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setFloorRects(buildingId, layout.floor, divideRect(layout.rects, flat.index))
                        }
                        className="rounded-sm border border-border px-2 py-0.5 text-xs font-medium hover:bg-surface-2"
                      >
                        Divide
                      </button>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </div>
  )
}

export default function InspectorDrawer() {
  const { selectedUlpin, selectedParcel, select, focusSelected, flatOverrides } = useDashboard()
  const { data: parcel, loading, error } = useParcel(selectedUlpin)
  const buildingId = selectedParcel?.building?.building_id ?? null
  const units = useBuildingUnits(buildingId)
  const open = Boolean(selectedUlpin)

  // flat rows for the PDF — reflect the current merge / divide layout
  const reportFlats = useMemo(() => {
    if (!units.data) return []
    const overrides = buildingId ? flatOverrides[buildingId] ?? {} : {}
    return Array.from(unitsByFloor(units.data.units).entries())
      .sort((a, b) => a[0] - b[0])
      .flatMap(([floor, floorUnits]) => computeFloorLayout(floor, floorUnits, overrides[floor]).flats)
  }, [units.data, flatOverrides, buildingId])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && select(null)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, select])

  const openInMap = () => {
    if (!selectedParcel) return
    const { lat, lon } = selectedParcel.centroid
    window.open(
      `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=18/${lat}/${lon}`,
      '_blank',
      'noopener',
    )
  }

  const download = () => {
    if (!parcel) return
    const name = parcel.display_name.replace(/[\\/:*?"<>|]+/g, '').replace(/\s+/g, ' ').trim()
    void downloadParcelReport(
      parcel,
      selectedParcel,
      reportFlats,
      `${name || parcel.ulpin}.pdf`,
    )
  }

  return (
    <aside
      aria-hidden={!open}
      className={`absolute inset-y-0 right-0 z-20 flex w-full max-w-[420px] flex-col border-l border-border bg-surface shadow-panel transition-transform duration-300 ease-out ${
        open ? 'translate-x-0' : 'pointer-events-none translate-x-full'
      }`}
      role="dialog"
      aria-label="Parcel inspector"
    >
      {/* title row */}
      <div className="flex items-start justify-between gap-3 px-5 py-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs text-muted">{selectedUlpin}</span>
            {parcel && (
              <span className="chip py-0 text-[10px]" title={LOCATOR_LABELS[parcel.locator_code]}>
                {parcel.locator_code} · {LOCATOR_LABELS[parcel.locator_code]}
              </span>
            )}
          </div>
          <h2 className="mt-1 truncate text-lg font-semibold">
            {parcel?.display_name ?? selectedParcel?.display_name ?? 'Loading…'}
          </h2>
        </div>
        <button
          type="button"
          onClick={() => select(null)}
          className="rounded-sm p-1.5 text-muted hover:bg-surface-2"
          aria-label="Close inspector"
        >
          <IconClose />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto">
        {loading && !parcel && <Skeleton />}
        {error && (
          <div className="m-5 rounded-sm border border-danger/40 bg-danger/10 p-3 text-sm text-danger">
            {error}
          </div>
        )}

        {parcel && (
          <>
            {/* summary + quick actions */}
            <div className="px-5 pb-4">
              <dl>
                <Row label="Address">{selectedParcel?.address ?? '—'}</Row>
                <Row label="Centroid">
                  <span className="font-mono text-xs">
                    {parcel.centroid.lat.toFixed(5)}, {parcel.centroid.lon.toFixed(5)}
                  </span>
                </Row>
                <Row label="Admin level">{parcel.level}</Row>
                <Row label="Parent">
                  {parcel.parent_ulpin ? (
                    <span className="font-mono text-xs">{parcel.parent_ulpin}</span>
                  ) : (
                    '—'
                  )}
                </Row>
                <Row label="Tileset">
                  <span className="font-mono text-xs">{parcel.tileset_id}</span>
                </Row>
              </dl>
              {parcel.locator_code !== 'T' && (
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" onClick={focusSelected} className="btn-ghost">
                    <IconTarget />
                    Recentre
                  </button>
                  <button type="button" onClick={openInMap} className="btn-ghost">
                    <IconMap />
                    Open in 2D map
                  </button>
                  <button type="button" onClick={download} className="btn-ghost">
                    <IconDownload />
                    Generate report
                  </button>
                </div>
              )}
            </div>

            {/* ownership */}
            <Collapsible title="Ownership" icon={<IconUser />}>
              <dl>
                <Row label="Owner">{parcel.owner.name}</Row>
                <Row label="Owner ID">
                  <span className="font-mono text-xs">{parcel.owner.id}</span>
                </Row>
                <Row label="Type">{parcel.owner.type ?? '—'}</Row>
                {parcel.owner.contact?.email && (
                  <Row label="Email">
                    <a className="text-accent hover:underline" href={`mailto:${parcel.owner.contact.email}`}>
                      {parcel.owner.contact.email}
                    </a>
                  </Row>
                )}
                {parcel.owner.contact?.phone && <Row label="Phone">{parcel.owner.contact.phone}</Row>}
                {parcel.owner.contact?.address && (
                  <Row label="Contact">{parcel.owner.contact.address}</Row>
                )}
              </dl>
            </Collapsible>

            {/* rights & restrictions */}
            <Collapsible title="Rights &amp; restrictions" icon={<IconShield />}>
              <div className="space-y-3">
                <div>
                  <p className="mb-1.5 text-xs font-medium text-muted">Rights</p>
                  <div className="flex flex-wrap gap-1.5">
                    {parcel.rights.length ? (
                      parcel.rights.map((r) => (
                        <span key={r} className="chip border-success/40 text-success">
                          {r}
                        </span>
                      ))
                    ) : (
                      <span className="text-sm text-muted">None recorded</span>
                    )}
                  </div>
                </div>
                <div>
                  <p className="mb-1.5 text-xs font-medium text-muted">Restrictions</p>
                  <div className="flex flex-wrap gap-1.5">
                    {parcel.restrictions.length ? (
                      parcel.restrictions.map((r) => (
                        <span key={r} className="chip border-warning/50 text-warning">
                          {r}
                        </span>
                      ))
                    ) : (
                      <span className="text-sm text-muted">None recorded</span>
                    )}
                  </div>
                </div>
              </div>
            </Collapsible>

            {/* flats & floors */}
            {buildingId && (
              <Collapsible title="Flats &amp; floors" icon={<IconBuilding />}>
                {units.loading && <p className="text-sm text-muted">Loading flats…</p>}
                {units.error && <p className="text-sm text-danger">{units.error}</p>}
                {units.data && <FloorFlatsList buildingId={buildingId} units={units.data.units} />}
              </Collapsible>
            )}
          </>
        )}
      </div>
    </aside>
  )
}
