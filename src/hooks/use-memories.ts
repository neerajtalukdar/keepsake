'use client'

import { useEffect, useState, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Database } from '@/lib/types'

type Memory = Database['public']['Tables']['memories']['Row']

export function useMemories(coupleId: string | null) {
  const [memories, setMemories] = useState<Memory[]>([])
  const [loading, setLoading] = useState(true)

  const fetchMemories = useCallback(async () => {
    if (!coupleId) return
    const supabase = createClient()

    const { data } = await supabase
      .from('memories')
      .select('*')
      .eq('couple_id', coupleId)
      .order('date', { ascending: false })
      .order('created_at', { ascending: false })

    if (data) setMemories(data)
    setLoading(false)
  }, [coupleId])

  useEffect(() => {
    fetchMemories()
  }, [fetchMemories])

  // Real-time subscription
  useEffect(() => {
    if (!coupleId) return
    const supabase = createClient()

    const channel = supabase
      .channel('memories-realtime')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'memories',
          filter: `couple_id=eq.${coupleId}`,
        },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            setMemories((prev) => {
              const updated = [payload.new as Memory, ...prev]
              return updated.sort((a, b) =>
                b.date.localeCompare(a.date) || b.created_at.localeCompare(a.created_at)
              )
            })
          } else if (payload.eventType === 'UPDATE') {
            setMemories((prev) =>
              prev.map((m) =>
                m.id === (payload.new as Memory).id ? (payload.new as Memory) : m
              )
            )
          } else if (payload.eventType === 'DELETE') {
            setMemories((prev) =>
              prev.filter((m) => m.id !== (payload.old as { id: string }).id)
            )
          }
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [coupleId])

  return { memories, loading, refetch: fetchMemories }
}
