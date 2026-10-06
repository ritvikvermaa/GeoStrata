import { useTopology } from '../lib/hooks'

const COLOR = { pass: '#10b981', flag: '#ef4444', info: '#64748b' } as const
const LABEL = { pass: 'pass', flag: 'flagged', info: 'note' } as const

/** Live result of the server-side topology validator for this plot's vertical column. */
export default function TopologyChecks({ ulpin }: { ulpin: string }) {
  const { data, loading, error } = useTopology(ulpin)

  if (loading && !data) return <p className="text-sm text-muted">Validating…</p>
  if (error) return <p className="text-sm text-danger">{error}</p>
  if (!data) return null

  return (
    <div>
      <p
        className="mb-2 text-xs font-semibold"
        style={{ color: data.issuable ? COLOR.pass : COLOR.flag }}
      >
        {data.issuable ? 'Issuable — no flagged checks' : 'Not issuable — resolve flagged checks'}
        {data.plot_key && <span className="ml-2 font-mono font-normal text-muted">{data.plot_key}</span>}
      </p>
      <ul className="space-y-2">
        {data.checks.map((c) => (
          <li key={c.id} className="text-xs">
            <div className="flex items-start gap-1.5">
              <span
                className="mt-1 h-2 w-2 shrink-0 rounded-full"
                style={{ background: COLOR[c.status] }}
              />
              <span className="font-medium">{c.label}</span>
              <span
                className="ml-auto shrink-0 text-[10px] font-semibold"
                style={{ color: COLOR[c.status] }}
              >
                {LABEL[c.status]}
              </span>
            </div>
            <p className="ml-3.5 mt-0.5 text-muted">{c.detail}</p>
          </li>
        ))}
      </ul>
    </div>
  )
}
