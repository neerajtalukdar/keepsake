'use client'

import { useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { useUser } from '@/hooks/use-user'
import { useMemoryDetail } from '@/hooks/use-memory-detail'
import { MemoryForm } from '@/components/memory-form'

export default function MemoryDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { memory, photoUrls, authorName, loading, error, updateMemory, deleteMemory } =
    useMemoryDetail(id)
  const [editing, setEditing] = useState(false)
  const [pending, setPending] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const { user } = useUser()
  const router = useRouter()

  const isAuthor = user?.id === memory?.author_id

  async function handleEdit(
    values: { title: string; description: string; date: string },
    _photos: File[]
  ) {
    setPending(true)
    try {
      await updateMemory(values)
      setEditing(false)
    } finally {
      setPending(false)
    }
  }

  async function handleDelete() {
    setPending(true)
    await deleteMemory()
  }

  if (loading) {
    return (
      <main className="max-w-lg mx-auto px-4 pt-6">
        <div className="animate-pulse space-y-4">
          <div className="aspect-[4/3] bg-warm-gray/10 rounded-xl" />
          <div className="h-6 bg-warm-gray/10 rounded w-3/4" />
          <div className="h-4 bg-warm-gray/10 rounded w-full" />
        </div>
      </main>
    )
  }

  if (!memory) return null

  if (editing) {
    return (
      <main className="max-w-lg mx-auto px-4 pt-6">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-xl font-semibold">Edit memory</h1>
          <button
            onClick={() => setEditing(false)}
            className="text-sm text-warm-gray/50 hover:text-warm-gray"
          >
            Cancel
          </button>
        </div>
        <MemoryForm
          onSubmit={handleEdit}
          initialValues={{
            title: memory.title,
            description: memory.description ?? '',
            date: memory.date,
          }}
          showPhotoUpload={false}
          pending={pending}
        />
      </main>
    )
  }

  const formattedDate = new Date(memory.date + 'T00:00:00').toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })

  return (
    <main className="max-w-lg mx-auto px-4 pt-6">
      <button
        onClick={() => router.back()}
        className="text-sm text-warm-gray/50 hover:text-warm-gray mb-4 flex items-center gap-1"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="15 18 9 12 15 6" />
        </svg>
        Back
      </button>

      {photoUrls.length > 0 && (
        <div className="space-y-2 mb-6">
          {photoUrls.map((url, i) => (
            <img
              key={i}
              src={url}
              alt={`${memory.title} photo ${i + 1}`}
              className="w-full rounded-xl object-cover"
            />
          ))}
        </div>
      )}

      <h1 className="text-2xl font-semibold mb-2">{memory.title}</h1>
      {memory.description && (
        <p className="text-warm-gray/70 mb-4">{memory.description}</p>
      )}
      <div className="flex items-center gap-2 text-sm text-warm-gray/50 mb-6">
        <span>{authorName}</span>
        <span>&middot;</span>
        <span>{formattedDate}</span>
      </div>

      {error && <p className="text-sm text-rose mb-4">{error}</p>}

      {isAuthor && (
        <div className="flex gap-2">
          <button
            onClick={() => setEditing(true)}
            className="rounded-lg border border-warm-gray/20 px-4 py-2 text-sm font-medium hover:bg-warm-gray/5 transition-colors"
          >
            Edit
          </button>
          {confirmDelete ? (
            <div className="flex gap-2 items-center">
              <button
                onClick={handleDelete}
                disabled={pending}
                className="rounded-lg bg-rose px-4 py-2 text-sm font-medium text-white hover:bg-rose/90 disabled:opacity-50"
              >
                {pending ? 'Deleting...' : 'Confirm delete'}
              </button>
              <button
                onClick={() => setConfirmDelete(false)}
                className="text-sm text-warm-gray/50"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              onClick={() => setConfirmDelete(true)}
              className="rounded-lg border border-rose/30 text-rose px-4 py-2 text-sm font-medium hover:bg-rose/5 transition-colors"
            >
              Delete
            </button>
          )}
        </div>
      )}
    </main>
  )
}
