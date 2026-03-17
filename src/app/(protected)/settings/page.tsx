'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { useUser } from '@/hooks/use-user'
import type { Database } from '@/lib/types'

type Profile = Database['public']['Tables']['profiles']['Row']

export default function SettingsPage() {
  const { user, profile, loading } = useUser()
  const [partner, setPartner] = useState<Profile | null>(null)
  const [inviteCode, setInviteCode] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const router = useRouter()

  useEffect(() => {
    if (!profile?.couple_id) return
    const supabase = createClient()

    async function loadData() {
      // Get invite code
      const { data: couple } = await supabase
        .from('couples')
        .select('invite_code')
        .eq('id', profile!.couple_id!)
        .single()
      setInviteCode(couple?.invite_code ?? null)

      // Get partner profile
      const { data: profiles } = await supabase
        .from('profiles')
        .select('*')
        .eq('couple_id', profile!.couple_id!)
        .neq('id', profile!.id)

      if (profiles && profiles.length > 0) {
        setPartner(profiles[0])
      }
    }
    loadData()
  }, [profile?.couple_id, profile?.id])

  async function handleLogout() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/')
    router.refresh()
  }

  async function copyInviteCode() {
    if (!inviteCode) return
    await navigator.clipboard.writeText(inviteCode)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  if (loading) {
    return (
      <main className="max-w-lg mx-auto px-4 pt-6">
        <div className="animate-pulse space-y-4">
          <div className="h-6 bg-warm-gray/10 rounded w-32" />
          <div className="h-20 bg-warm-gray/10 rounded-xl" />
        </div>
      </main>
    )
  }

  return (
    <main className="max-w-lg mx-auto px-4 pt-6">
      <h1 className="text-xl font-semibold mb-6">Settings</h1>

      <div className="space-y-6">
        {/* Profile */}
        <section className="rounded-xl bg-soft-white border border-warm-gray/10 p-4">
          <h2 className="text-sm font-medium text-warm-gray/50 mb-3">Your profile</h2>
          <p className="font-medium">{profile?.name || 'No name set'}</p>
          <p className="text-sm text-warm-gray/60">{profile?.email}</p>
        </section>

        {/* Partner */}
        {partner && (
          <section className="rounded-xl bg-soft-white border border-warm-gray/10 p-4">
            <h2 className="text-sm font-medium text-warm-gray/50 mb-3">Your partner</h2>
            <p className="font-medium">{partner.name || 'No name set'}</p>
            <p className="text-sm text-warm-gray/60">{partner.email}</p>
          </section>
        )}

        {/* Invite code */}
        {inviteCode && (
          <section className="rounded-xl bg-soft-white border border-warm-gray/10 p-4">
            <h2 className="text-sm font-medium text-warm-gray/50 mb-3">Invite code</h2>
            <div className="flex items-center gap-3">
              <code className="text-lg tracking-widest font-mono">{inviteCode}</code>
              <button
                onClick={copyInviteCode}
                className="text-sm text-rose hover:underline"
              >
                {copied ? 'Copied!' : 'Copy'}
              </button>
            </div>
            {!partner && (
              <p className="text-xs text-warm-gray/50 mt-2">
                Share this code with your partner so they can join.
              </p>
            )}
          </section>
        )}

        {/* Logout */}
        <button
          onClick={handleLogout}
          className="w-full rounded-lg border border-warm-gray/20 px-4 py-2.5 text-sm font-medium hover:bg-warm-gray/5 transition-colors"
        >
          Log out
        </button>
      </div>
    </main>
  )
}
