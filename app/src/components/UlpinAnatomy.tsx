import { STRATUM_META, parseUlpin } from '../lib/ulpin'

/** Decodes a 3D ULPIN into its labelled fields and reports whether the check letter is valid. */
export default function UlpinAnatomy({ ulpin }: { ulpin: string }) {
  const p = parseUlpin(ulpin)
  if (!p) {
    return <p className="text-sm text-warning">Not a valid 3D ULPIN (bad format or check letter).</p>
  }
  const fields: [string, string, string][] = [
    ['UL3D', 'Scheme', '3D ULPIN v1'],
    [p.city, 'City', 'Jurisdiction code'],
    [p.zone, 'Zone', 'Survey zone'],
    [p.plot, 'Plot', 'Surface plot serial'],
    [
      `${p.stratum}${String(p.level).padStart(2, '0')}`,
      'Stratum',
      `${STRATUM_META[p.stratum].label} · level ${p.level}`,
    ],
    [p.check, 'Check', 'Mod-26 check letter · valid'],
  ]
  return (
    <div>
      <div className="flex flex-wrap items-stretch gap-1 font-mono text-xs">
        {fields.map(([val, label]) => (
          <div key={label} className="rounded-sm border border-border bg-surface-2 px-2 py-1 text-center">
            <div className="text-sm font-semibold">{val}</div>
            <div className="font-sans text-[10px] text-muted">{label}</div>
          </div>
        ))}
      </div>
      <p className="mt-2 text-xs text-muted">
        Plot key <span className="font-mono">
          {p.city}-{p.zone}-{p.plot}
        </span>{' '}
        is shared by every volume above and below this plot; only the stratum field changes.
      </p>
    </div>
  )
}
