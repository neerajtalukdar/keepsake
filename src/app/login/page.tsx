'use client'

export const dynamic = 'force-dynamic'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { AuthForm } from '@/components/auth-form'

export default function LoginPage() {
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const router = useRouter()

  async function handleSubmit(formData: FormData) {
    setPending(true)
    setError(null)

    const supabase = createClient()
    const { error } = await supabase.auth.signInWithPassword({
      email: formData.get('email') as string,
      password: formData.get('password') as string,
    })

    if (error) {
      setError(error.message)
      setPending(false)
      return
    }

    router.push('/timeline')
    router.refresh()
  }

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-6">
      <h1 className="text-2xl font-semibold mb-8">Welcome back</h1>
      <AuthForm mode="login" error={error} pending={pending} action={handleSubmit} />
      <p className="mt-6 text-sm">
        Don&apos;t have an account?{' '}
        <Link href="/signup" className="text-rose font-medium hover:underline">
          Sign up
        </Link>
      </p>
    </main>
  )
}
