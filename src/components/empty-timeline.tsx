import Link from 'next/link'

export function EmptyTimeline() {
  return (
    <div className="flex flex-col items-center justify-center text-center py-20 px-6">
      <p className="text-4xl mb-4">💕</p>
      <h2 className="text-lg font-semibold mb-2">No memories yet</h2>
      <p className="text-sm text-warm-gray/60 mb-6">
        Add your first memory together and start building your shared timeline.
      </p>
      <Link
        href="/add"
        className="rounded-lg bg-rose px-6 py-2.5 text-sm font-medium text-white hover:bg-rose/90 transition-colors"
      >
        Add your first memory
      </Link>
    </div>
  )
}
