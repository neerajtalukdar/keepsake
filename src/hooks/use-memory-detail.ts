'use client'

import { useEffect, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import type { Database } from '@/lib/types'

type Memory = Database['public']['Tables']['memories']['Row']

export function useMemoryDetail(id: string) {
  const [memory, setMemory] = useState<Memory | null>(null)
  const [photoUrls, setPhotoUrls] = useState<string[]>([])
  const [authorName, setAuthorName] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()

  useEffect(() => {
    const supabase = createClient()
    async function load() {
      const { data } = await supabase
        .from('memories')
        .select('*')
        .eq('id', id)
        .single()

      if (!data) {
        router.push('/timeline')
        return
      }

      setMemory(data)

      // Load author name
      const { data: profile } = await supabase
        .from('profiles')
        .select('name')
        .eq('id', data.author_id)
        .single()
      setAuthorName(profile?.name ?? null)

      // Load photo URLs in parallel
      if (data.photo_paths && data.photo_paths.length > 0) {
        const results = await Promise.all(
          data.photo_paths.map((path) =>
            supabase.storage.from('memories').createSignedUrl(path, 3600)
          )
        )
        setPhotoUrls(
          results.filter((r) => r.data?.signedUrl).map((r) => r.data!.signedUrl)
        )
      }

      setLoading(false)
    }
    load()
  }, [id, router])

  const updateMemory = useCallback(
    async (values: { title: string; description: string; date: string }) => {
      if (!memory) return
      setError(null)
      const supabase = createClient()

      const { error: updateError } = await supabase
        .from('memories')
        .update({
          title: values.title,
          description: values.description || null,
          date: values.date,
        })
        .eq('id', memory.id)

      if (updateError) {
        setError(updateError.message)
        throw updateError
      }

      setMemory({ ...memory, ...values })
    },
    [memory]
  )

  const deleteMemory = useCallback(async () => {
    if (!memory) return
    setError(null)

    try {
      const supabase = createClient()

      // Delete photos from storage (best-effort)
      if (memory.photo_paths && memory.photo_paths.length > 0) {
        const { error: storageError } = await supabase.storage
          .from('memories')
          .remove(memory.photo_paths)
        if (storageError) {
          console.warn('Failed to delete photos from storage:', storageError)
        }
      }

      const { error: deleteError } = await supabase
        .from('memories')
        .delete()
        .eq('id', memory.id)

      if (deleteError) {
        setError(deleteError.message)
        return
      }

      router.push('/timeline')
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete memory')
    }
  }, [memory, router])

  return { memory, photoUrls, authorName, loading, error, updateMemory, deleteMemory }
}
