import { MapContainer, TileLayer, ZoomControl, useMapEvents } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import { SECTOR_CENTER } from '../../lib/mapGrid'
import { IconGrid } from '../../lib/icons'

interface Props {
  /** open the 3D sector viewer */
  onOpen: () => void
}

/** Any click on the basemap opens the 3D sector. */
function ClickToOpen({ onOpen }: Props) {
  useMapEvents({ click: onOpen })
  return null
}

/**
 * The dashboard's default view: a plain OpenStreetMap basemap. The sector is
 * divided into square tiles internally (see `lib/mapGrid`) — each tile is a
 * separate 3D sector — but nothing about that grid or the 3D model is drawn.
 * For now every click opens the one 3D sector we have.
 */
export default function SectorMap({ onOpen }: Props) {
  return (
    <div className="relative h-full w-full">
      <MapContainer
        center={SECTOR_CENTER}
        zoom={18}
        scrollWheelZoom
        zoomControl={false}
        className="h-full w-full cursor-pointer"
        style={{ background: 'var(--scene-bg)' }}
      >
        <ZoomControl position="topright" />
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <ClickToOpen onOpen={onOpen} />
      </MapContainer>

      {/* hint */}
      <div className="pointer-events-none absolute left-1/2 top-4 z-[1000] -translate-x-1/2 rounded-md border border-border bg-surface/95 px-3 py-1.5 text-xs text-muted shadow-panel backdrop-blur">
        <IconGrid className="mr-1.5 inline h-3.5 w-3.5 align-text-bottom" />
        Click anywhere on the map to open the 3D sector
      </div>
    </div>
  )
}
