'use client'

import { useState } from 'react'
import { PhotoUpload } from '@/components/photo-upload'

interface MemoryFormValues {
  title: string
  description: string
  date: string
}

interface MemoryFormProps {
  onSubmit: (values: MemoryFormValues, photos: File[]) => Promise<void>
  initialValues?: Partial<MemoryFormValues>
  showPhotoUpload?: boolean
  pending?: boolean
}

export function MemoryForm({
  onSubmit,
  initialValues,
  showPhotoUpload = true,
  pending,
}: MemoryFormProps) {
  const today = new Date().toISOString().split('T')[0]
  const [title, setTitle] = useState(initialValues?.title ?? '')
  const [description, setDescription] = useState(initialValues?.description ?? '')
  const [date, setDate] = useState(initialValues?.date ?? today)
  const [photos, setPhotos] = useState<File[]>([])
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    if (!title.trim()) {
      setError('Title is required.')
      return
    }

    try {
      await onSubmit({ title: title.trim(), description: description.trim(), date }, photos)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.')
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      {showPhotoUpload && <PhotoUpload photos={photos} onChange={setPhotos} />}

      <div className="flex flex-col gap-1">
        <label htmlFor="title" className="text-sm font-medium">
          Title
        </label>
        <input
          id="title"
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          className="rounded-lg border border-warm-gray/20 bg-soft-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blush"
        />
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="description" className="text-sm font-medium">
          Description
        </label>
        <textarea
          id="description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
          className="rounded-lg border border-warm-gray/20 bg-soft-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blush resize-none"
        />
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="date" className="text-sm font-medium">
          Date
        </label>
        <input
          id="date"
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="rounded-lg border border-warm-gray/20 bg-soft-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blush"
        />
      </div>

      {error && <p className="text-sm text-rose">{error}</p>}

      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-rose px-4 py-2.5 text-sm font-medium text-white hover:bg-rose/90 disabled:opacity-50 transition-colors"
      >
        {pending ? 'Saving...' : 'Save memory'}
      </button>
    </form>
  )
}
