const features = [
  {
    title: 'Find any volume',
    body: 'Search by 3D ULPIN, address or owner. Every selection has its own link you can share.',
  },
  {
    title: 'Read the whole column',
    body: 'Air-rights, building, basement and utilities on one plot, each with its own owner, rights and restrictions.',
  },
  {
    title: 'See underground',
    body: 'Subsurface x-ray makes the ground transparent, so basements, utility corridors and the metro tunnel can be picked.',
  },
  {
    title: 'Go floor by floor',
    body: 'Isolate one floor, a range of floors, or a single flat inside any building.',
  },
  {
    title: 'Check the geometry',
    body: 'The topology validator flags overlaps between volumes and double claims on shared boundaries.',
  },
  {
    title: 'Take it with you',
    body: 'Download a PDF report for any volume: identity, vertical extent, ownership, rights and units.',
  },
]

export function FeaturesSection() {
  return (
    <section className="mx-auto w-full max-w-6xl px-5 pb-16 sm:px-8 lg:pb-20">
      <h2 className="font-display text-4xl font-semibold leading-none sm:text-5xl">
        What you can do in the viewer
      </h2>
      <dl className="mt-8 grid border-t border-border sm:grid-cols-2 sm:gap-x-12 lg:grid-cols-3">
        {features.map(({ title, body }) => (
          <div key={title} className="border-b border-border py-5">
            <dt className="font-display text-xl font-semibold leading-tight">{title}</dt>
            <dd className="mt-1.5 max-w-xs text-sm leading-relaxed text-muted">{body}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
