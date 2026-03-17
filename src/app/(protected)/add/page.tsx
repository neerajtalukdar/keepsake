'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { useUser } from '@/hooks/use-user'
import { MemoryForm } from '@/components/memory-form'
import { resizeImage } from '@/lib/resize'

export default function AddMemoryPage() {
  const [pending, setPending] = useState(false)
  const router = useRouter()
  const { user, profile } = useUser()

  async function handleSubmit(
    values: { title: string; description: string; date: string },
    photos: File[]
  ) {
    if (!user || !profile?.couple_id) return
    setPending(true)
    const supabase = createClient()

    try {
      // Upload photos
      const photoPaths: string[] = []
      for (const photo of photos) {
        const resized = await resizeImage(photo)
        const ext = photo.name.split('.').pop() || 'jpg'
        const path = `memories/${profile.couple_id}/${crypto.randomUUID()}.${ext}`

        const { error: uploadError } = await supabase.storage
          .from('memories')
          .upload(path, resized, { contentType: photo.type })

        if (uploadError) throw uploadError
        photoPaths.push(path)
      }

      // Insert memory
      const { error: insertError } = await supabase.from('memories').insert({
        couple_id: profile.couple_id,
        author_id: user.id,
        title: values.title,
        description: values.description || null,
        date: values.date,
        photo_paths: photoPaths.length > 0 ? photoPaths : null,
      })

      if (insertError) throw insertError

      router.push('/timeline')
      router.refresh()
    } catch (err) {
      setPending(false)
      throw err
    }
  }

  return (
    <main className="max-w-lg mx-auto px-4 pt-6">
      <h1 className="text-xl font-semibold mb-6">Add a memory</h1>
      <MemoryForm onSubmit={handleSubmit} pending={pending} />
    </main>
  )
}
