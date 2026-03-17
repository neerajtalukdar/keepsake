'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

function generateInviteCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const randomValues = crypto.getRandomValues(new Uint8Array(8))
  return Array.from(randomValues, (v) => chars[v % chars.length]).join('')
}

export default function OnboardingPage() {
  const [mode, setMode] = useState<'choose' | 'create' | 'join'>('choose')
  const [inviteCode, setInviteCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const router = useRouter()

  async function handleCreate() {
    setPending(true)
    setError(null)
    const supabase = createClient()

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setError('Not authenticated'); setPending(false); return }

    const code = generateInviteCode()

    const { data: couple, error: coupleError } = await supabase
      .from('couples')
      .insert({ invite_code: code })
      .select()
      .single()

    if (coupleError) { setError(coupleError.message); setPending(false); return }

    const { error: memberError } = await supabase
      .from('couple_members')
      .insert({ couple_id: couple.id, user_id: user.id, role: 'creator' as const })

    if (memberError) { setError(memberError.message); setPending(false); return }

    const { error: profileError } = await supabase
      .from('profiles')
      .update({ couple_id: couple.id })
      .eq('id', user.id)

    if (profileError) { setError(profileError.message); setPending(false); return }

    router.push('/timeline')
    router.refresh()
  }

  async function handleJoin() {
    setPending(true)
    setError(null)
    const supabase = createClient()

    const trimmedCode = inviteCode.trim().toUpperCase()

    // Use RPC function to bypass RLS (user has no couple_id yet)
    const { error: rpcError } = await supabase.rpc('join_couple_by_code', {
      code: trimmedCode,
    })

    if (rpcError) {
      const msg = rpcError.message.includes('Invalid invite code')
        ? 'Invalid invite code. Please check and try again.'
        : rpcError.message.includes('2 members')
          ? 'This couple already has 2 members.'
          : rpcError.message
      setError(msg)
      setPending(false)
      return
    }

    router.push('/timeline')
    router.refresh()
  }

  if (mode === 'choose') {
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
        <h1 className="text-2xl font-semibold mb-2">Welcome to Keepsake</h1>
        <p className="text-warm-gray/70 mb-10">How would you like to get started?</p>
        <div className="flex flex-col gap-3 w-full max-w-xs">
          <button
            onClick={() => setMode('create')}
            className="rounded-lg bg-rose px-4 py-2.5 text-sm font-medium text-white hover:bg-rose/90 transition-colors"
          >
            Create a new space
          </button>
          <button
            onClick={() => setMode('join')}
            className="rounded-lg border border-warm-gray/20 px-4 py-2.5 text-sm font-medium hover:bg-warm-gray/5 transition-colors"
          >
            Join with an invite code
          </button>
        </div>
      </main>
    )
  }

  if (mode === 'create') {
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
        <h1 className="text-2xl font-semibold mb-2">Create your space</h1>
        <p className="text-warm-gray/70 mb-10">
          We&apos;ll generate an invite code for your partner.
        </p>
        {error && <p className="text-sm text-rose mb-4">{error}</p>}
        <button
          onClick={handleCreate}
          disabled={pending}
          className="rounded-lg bg-rose px-6 py-2.5 text-sm font-medium text-white hover:bg-rose/90 disabled:opacity-50 transition-colors"
        >
          {pending ? 'Creating...' : 'Create space'}
        </button>
        <button
          onClick={() => setMode('choose')}
          className="mt-4 text-sm text-warm-gray/50 hover:text-warm-gray"
        >
          Back
        </button>
      </main>
    )
  }

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <h1 className="text-2xl font-semibold mb-2">Join your partner</h1>
      <p className="text-warm-gray/70 mb-8">Enter the invite code they shared with you.</p>
      {error && <p className="text-sm text-rose mb-4">{error}</p>}
      <div className="w-full max-w-xs flex flex-col gap-3">
        <input
          type="text"
          value={inviteCode}
          onChange={(e) => setInviteCode(e.target.value)}
          placeholder="Enter 8-character code"
          maxLength={8}
          className="rounded-lg border border-warm-gray/20 bg-soft-white px-3 py-2.5 text-center text-lg tracking-widest uppercase focus:outline-none focus:ring-2 focus:ring-blush"
        />
        <button
          onClick={handleJoin}
          disabled={pending || inviteCode.trim().length < 8}
          className="rounded-lg bg-rose px-4 py-2.5 text-sm font-medium text-white hover:bg-rose/90 disabled:opacity-50 transition-colors"
        >
          {pending ? 'Joining...' : 'Join'}
        </button>
      </div>
      <button
        onClick={() => setMode('choose')}
        className="mt-4 text-sm text-warm-gray/50 hover:text-warm-gray"
      >
        Back
      </button>
    </main>
  )
}
