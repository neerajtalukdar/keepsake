'use client'

import { useUser } from '@/hooks/use-user'
import { useMemories } from '@/hooks/use-memories'
import { MemoryCard } from '@/components/memory-card'
import { MemoryCardSkeleton } from '@/components/memory-card-skeleton'
import { EmptyTimeline } from '@/components/empty-timeline'
import { createClient } from '@/lib/supabase/client'
import { useEffect, useState } from 'react'
import type { Database } from '@/lib/types'

type Profile = Database['public']['Tables']['profiles']['Row']

export default function TimelinePage() {
  const { profile, loading: userLoading } = useUser()
  const { memories, loading: memoriesLoading } = useMemories(profile?.couple_id ?? null)
  const [profiles, setProfiles] = useState<Record<string, Profile>>({})
  const [photoUrls, setPhotoUrls] = useState<Record<string, string>>({})

  // Fetch partner profile for author names
  useEffect(() => {
    if (!profile?.couple_id) return
    const supabase = createClient()

    async function fetchProfiles() {
      const { data } = await supabase
        .from('profiles')
        .select('*')
        .eq('couple_id', profile!.couple_id!)

      if (data) {
        const map: Record<string, Profile> = {}
        data.forEach((p) => { map[p.id] = p })
        setProfiles(map)
      }
    }
    fetchProfiles()
  }, [profile?.couple_id])

  // Generate signed URLs for first photo of each memory (parallel)
  useEffect(() => {
    async function loadPhotoUrls() {
      const supabase = createClient()
      const memoriesWithPhotos = memories.filter(
        (m) => m.photo_paths && m.photo_paths.length > 0
      )
      const results = await Promise.all(
        memoriesWithPhotos.map((m) =>
          supabase.storage
            .from('memories')
            .createSignedUrl(m.photo_paths![0], 3600)
            .then(({ data }) => [m.id, data?.signedUrl] as const)
        )
      )
      const urls: Record<string, string> = {}
      for (const [id, url] of results) {
        if (url) urls[id] = url
      }
      setPhotoUrls(urls)
    }
    if (memories.length > 0) loadPhotoUrls()
  }, [memories])

  const loading = userLoading || memoriesLoading

  return (
    <main className="max-w-lg mx-auto px-4 pt-6">
      <h1 className="text-xl font-semibold mb-6">Your Timeline</h1>

      {loading ? (
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <MemoryCardSkeleton key={i} />
          ))}
        </div>
      ) : memories.length === 0 ? (
        <EmptyTimeline />
      ) : (
        <div className="space-y-4">
          {memories.map((memory) => (
            <MemoryCard
              key={memory.id}
              memory={memory}
              authorName={profiles[memory.author_id]?.name ?? 'Unknown'}
              photoUrl={photoUrls[memory.id]}
            />
          ))}
        </div>
      )}
    </main>
  )
}
