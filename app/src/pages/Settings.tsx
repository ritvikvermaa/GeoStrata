import Header from '../components/Header'
import { useHealth } from '../lib/hooks'
import { API_BASE, USING_MOCK } from '../api/client'
import { buildingUnits, parcels } from '../data/mockDb'
import { IconCheck, IconInfo } from '../lib/icons'

const endpoints = [
  ['GET', '/tiles/{tileset_id}/tileset.json', 'Root tileset for the 3D viewer'],
  ['GET', '/parcels/search?query=', 'ULPIN / address / owner autocomplete'],
  ['GET', '/parcels/{ulpin}', 'Volume, stratum, vertical extent, ownership & rights'],
  ['GET', '/parcels/{ulpin}/column', 'Every volume stacked over / under one plot'],
  ['GET', '/buildings/{building_id}/units', 'Vertical units for the floor filter'],
  ['GET', '/health', 'Service liveness & version'],
]

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="panel p-5">
      <h2 className="text-sm font-semibold text-muted">{title}</h2>
      <div className="mt-3">{children}</div>
    </section>
  )
}

function KV({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4 border-b border-border py-2 text-sm last:border-b-0">
      <span className="text-muted">{k}</span>
      <span className="text-right font-medium">{v}</span>
    </div>
  )
}

export default function Settings() {
  const health = useHealth()

  const unitCount = Object.values(buildingUnits).reduce((n, u) => n + u.length, 0)
  const buildingCount = parcels.filter((p) => p.building).length

  return (
    <div className="flex min-h-screen flex-col">
      <Header showSearch={false} />

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6">
        <h1 className="text-2xl font-bold tracking-tight">Settings &amp; about</h1>
        <p className="mt-1 text-sm text-muted">
          GeoStrata — 3D ULPIN & vertical property-mapping prototype. Frontend only, mock data.
        </p>

        <div className="mt-6 grid gap-4">
          <Card title="Service status">
            <KV
              k="Status"
              v={
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      health?.status === 'ok'
                        ? 'bg-success'
                        : health?.status === 'degraded'
                          ? 'bg-warning'
                          : 'bg-danger'
                    }`}
                  />
                  {health?.status ?? 'checking…'}
                </span>
              }
            />
            <KV k="Version" v={health?.version ?? '—'} />
            <KV k="API base" v={<code className="kbd">{API_BASE}</code>} />
            <KV k="Mode" v={USING_MOCK ? 'Mock (in-memory)' : 'Live backend'} />
            <KV k="Last check" v={health ? new Date(health.time).toLocaleTimeString() : '—'} />
          </Card>

          <Card title="Mock dataset">
            <KV k="Volumetric parcels" v={parcels.length} />
            <KV k="Below-ground volumes" v={parcels.filter((p) => p.vertical_extent.z_min < 0).length} />
            <KV k="Air-rights volumes" v={parcels.filter((p) => p.stratum === 'A').length} />
            <KV k="Buildings" v={buildingCount} />
            <KV k="Vertical units" v={unitCount} />
            <KV k="Tileset" v={<code className="kbd">tileset-001</code>} />
            <p className="mt-3 flex items-start gap-2 text-xs text-muted">
              <IconInfo className="mt-0.5 shrink-0" />
              The viewer draws geometry from hardcoded footprints in{' '}
              <code className="kbd">src/data/mockDb.ts</code>. In production the same component
              loads a real <code className="kbd">tileset.json</code> from the tile service.
            </p>
          </Card>

          <Card title="API contract">
            <ul className="divide-y divide-border">
              {endpoints.map(([method, path, desc]) => (
                <li key={path} className="flex flex-col gap-0.5 py-2 sm:flex-row sm:items-center sm:gap-3">
                  <span className="chip py-0 text-[10px] font-mono">{method}</span>
                  <code className="font-mono text-xs">{path}</code>
                  <span className="text-xs text-muted sm:ml-auto">{desc}</span>
                </li>
              ))}
            </ul>
            <p className="mt-3 flex items-center gap-1.5 text-xs text-success">
              <IconCheck /> Contract matches documents/API_ROUTES.md — swap{' '}
              <code className="kbd">VITE_API_BASE</code> to go live.
            </p>
          </Card>
        </div>
      </main>
    </div>
  )
}
