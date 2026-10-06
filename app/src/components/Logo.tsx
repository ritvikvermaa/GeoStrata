/** Wordmark with a small section mark: air, built volume, subsurface — split by the datum line. */
export default function Logo({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true" className="shrink-0">
        <rect x="3" y="2" width="16" height="4" fill="none" stroke="currentColor" strokeWidth="1.4" strokeDasharray="3 2" />
        <rect x="5" y="7.5" width="12" height="5" fill="currentColor" />
        <line x1="0" y1="13.5" x2="22" y2="13.5" stroke="rgb(var(--c-accent))" strokeWidth="1.6" />
        <rect x="3" y="15" width="16" height="5" fill="rgb(var(--c-accent))" fillOpacity="0.28" stroke="rgb(var(--c-accent))" strokeWidth="1.2" />
      </svg>
      <span className="font-display text-[21px] font-semibold leading-none">GeoStrata</span>
    </span>
  )
}
