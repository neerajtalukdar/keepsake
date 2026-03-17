export function MemoryCardSkeleton() {
  return (
    <div className="rounded-xl bg-soft-white border border-warm-gray/10 overflow-hidden animate-pulse">
      <div className="aspect-[4/3] bg-warm-gray/10" />
      <div className="p-4 space-y-2">
        <div className="h-4 bg-warm-gray/10 rounded w-3/4" />
        <div className="h-3 bg-warm-gray/10 rounded w-full" />
        <div className="flex justify-between mt-3">
          <div className="h-3 bg-warm-gray/10 rounded w-16" />
          <div className="h-3 bg-warm-gray/10 rounded w-20" />
        </div>
      </div>
    </div>
  )
}
