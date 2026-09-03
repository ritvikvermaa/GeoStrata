/** Plain text wordmark — no graphic mark. */
export default function Logo({ className = '' }: { className?: string }) {
  return (
    <span className={`text-[15px] font-semibold tracking-tight ${className}`}>GeoStrata</span>
  )
}
