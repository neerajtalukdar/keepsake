import Link from 'next/link'
import type { Database } from '@/lib/types'

type Memory = Database['public']['Tables']['memories']['Row']

interface MemoryCardProps {
  memory: Memory
  authorName: string | null
  photoUrl?: string | null
}

export function MemoryCard({ memory, authorName, photoUrl }: MemoryCardProps) {
  const formattedDate = new Date(memory.date + 'T00:00:00').toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })

  return (
    <Link
      href={`/memory/${memory.id}`}
      className="block rounded-xl bg-soft-white border border-warm-gray/10 overflow-hidden hover:shadow-md transition-shadow"
    >
      {photoUrl && (
        <div className="aspect-[4/3] overflow-hidden">
          <img
            src={photoUrl}
            alt={memory.title}
            className="w-full h-full object-cover"
          />
        </div>
      )}
      <div className="p-4">
        <h3 className="font-semibold text-base">{memory.title}</h3>
        {memory.description && (
          <p className="text-sm text-warm-gray/70 mt-1 line-clamp-2">
            {memory.description}
          </p>
        )}
        <div className="flex items-center justify-between mt-3 text-xs text-warm-gray/50">
          <span>{authorName}</span>
          <span>{formattedDate}</span>
        </div>
      </div>
    </Link>
  )
}
