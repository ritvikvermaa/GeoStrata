import { useEffect, useState } from 'react'
import { MapContainer, Polygon, Polyline, ScaleControl, TileLayer, Tooltip, useMap } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import { useColony } from '../../lib/colonyStore'
import { LAND_CLASS_COLOR, LAND_CLASS_LABEL } from '../../lib/landClass'
import {
  areas,
  buildings,
  COLONY_BOUNDS,
  COLONY_LATLNG_BOUNDS,
  COLONY_PLACE,
  powerLines,
  roads,
  type LatLng,
} from '../../data/colony'
import { IconBuilding } from '../../lib/icons'

const LAT0 = (COLONY_BOUNDS.south + COLONY_BOUNDS.north) / 2

/** The dimmed world outside the colony: a huge rectangle with the colony cut out of it. */
const OUTSIDE: LatLng[][] = [
  [
    [LAT0 - 1, COLONY_BOUNDS.west - 1],
    [LAT0 + 1, COLONY_BOUNDS.west - 1],
    [LAT0 + 1, COLONY_BOUNDS.east + 1],
    [LAT0 - 1, COLONY_BOUNDS.east + 1],
  ],
  [
    [COLONY_BOUNDS.south, COLONY_BOUNDS.west],
    [COLONY_BOUNDS.north, COLONY_BOUNDS.west],
    [COLONY_BOUNDS.north, COLONY_BOUNDS.east],
    [COLONY_BOUNDS.south, COLONY_BOUNDS.east],
  ],
]

/** Keeps the fixed view filling its container, and reports the map scale for road widths. */
function FitColony({ onScale }: { onScale: (pxPerM: number) => void }) {
  const map = useMap()
  useEffect(() => {
    const fit = () => {
      map.invalidateSize()
      map.fitBounds(COLONY_LATLNG_BOUNDS, { padding: [10, 10], animate: false })
      const mPerPx = (156543.03392 * Math.cos((LAT0 * Math.PI) / 180)) / 2 ** map.getZoom()
      onScale(1 / mPerPx)
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(map.getContainer())
    return () => ro.disconnect()
  }, [map, onScale])
  return null
}

/**
 * The dashboard's 2D view: one fixed slice of the real map. Every footprint
 * drawn on it is the one the 3D viewer extrudes; clicking a building opens it.
 */
export default function ColonyMap() {
  const { visible, hovered, setHovered, open } = useColony()
  const [pxPerM, setPxPerM] = useState(1)
  const [opening, setOpening] = useState<string | null>(null)

  // Hold the clicked building lit for a beat so the hand-off to 3D reads as "this one".
  useEffect(() => {
    if (!opening) return
    const t = window.setTimeout(() => open(opening), 280)
    return () => window.clearTimeout(t)
  }, [opening, open])
  useEffect(() => () => setHovered(null), [setHovered])

  return (
    <div className="relative isolate h-full w-full overflow-hidden">
      <MapContainer
        bounds={COLONY_LATLNG_BOUNDS}
        zoomSnap={0}
        maxZoom={21}
        dragging={false}
        scrollWheelZoom={false}
        doubleClickZoom={false}
        touchZoom={false}
        boxZoom={false}
        keyboard={false}
        zoomControl={false}
        className="gs-colony-map h-full w-full"
        style={{ background: 'var(--scene-bg)' }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxNativeZoom={19}
          maxZoom={21}
          // CORS here too: the 3D viewer paints these same tiles onto a WebGL texture, and a
          // tile cached without CORS would taint that canvas and render the ground black.
          crossOrigin="anonymous"
        />
        <FitColony onScale={setPxPerM} />
        <ScaleControl position="bottomright" imperial={false} />

        <Polygon
          positions={OUTSIDE}
          interactive={false}
          pathOptions={{ stroke: false, fillColor: '#edefea', fillOpacity: 0.72 }}
        />
        <Polygon
          positions={OUTSIDE[1]}
          interactive={false}
          pathOptions={{ color: '#18262f', weight: 1.5, dashArray: '6 4', fill: false }}
        />

        {areas
          .filter((a) => visible.has(a.cls))
          .map((a) => (
            <Polygon
              key={a.osmId}
              positions={a.ring}
              interactive={false}
              pathOptions={{
                color: LAND_CLASS_COLOR[a.cls],
                weight: 1,
                fillColor: LAND_CLASS_COLOR[a.cls],
                fillOpacity: a.cls === 'S' ? 0.3 : 0.12,
              }}
            />
          ))}

        {visible.has('T') &&
          roads.map((r, i) => (
            <Polyline
              key={i}
              positions={r.line}
              interactive={false}
              pathOptions={{
                color: LAND_CLASS_COLOR.T,
                weight: Math.max(r.width * pxPerM, 1.5),
                opacity: 0.35,
                lineCap: 'round',
                lineJoin: 'round',
              }}
            />
          ))}

        {visible.has('U') &&
          powerLines.map((l, i) => (
            <Polyline
              key={i}
              positions={l.line}
              interactive={false}
              pathOptions={{ color: LAND_CLASS_COLOR.U, weight: 2.5, dashArray: '8 5' }}
            />
          ))}

        {buildings
          .filter((b) => visible.has(b.cls))
          .map((b) => {
            const hot = hovered === b.ulpin || opening === b.ulpin
            const color = LAND_CLASS_COLOR[b.cls]
            return (
              <Polygon
                key={b.ulpin}
                positions={b.ring}
                eventHandlers={{
                  click: () => setOpening(b.ulpin),
                  mouseover: () => setHovered(b.ulpin),
                  mouseout: () => setHovered(null),
                }}
                pathOptions={{
                  color: hot ? '#0b6b6f' : color,
                  weight: hot ? 2.5 : 1,
                  fillColor: color,
                  fillOpacity: hot ? 0.9 : 0.55,
                }}
              >
                <Tooltip direction="top" sticky opacity={1} className="gs-map-tip">
                  <div className="text-[11px] leading-tight">
                    <div className="font-semibold">{b.name}</div>
                    <div className="mt-0.5 font-mono text-[10px] opacity-70">{b.ulpin}</div>
                    <div className="mt-1 flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-sm" style={{ background: color }} />
                      {LAND_CLASS_LABEL[b.cls]} · {b.floors} floors
                      <span className="opacity-60">· click to open in 3D</span>
                    </div>
                  </div>
                </Tooltip>
              </Polygon>
            )
          })}
      </MapContainer>

      <div className="pointer-events-none absolute left-4 top-4 z-[1000] rounded-md border border-border bg-surface/95 px-3 py-2 shadow-panel backdrop-blur lg:left-9">
        <div className="font-display text-sm font-semibold">{COLONY_PLACE}</div>
        <div className="mt-0.5 flex items-center gap-1.5 text-xs text-muted">
          <IconBuilding className="h-3.5 w-3.5" />
          {buildings.length} buildings · click one to open it in 3D
        </div>
      </div>
    </div>
  )
}
