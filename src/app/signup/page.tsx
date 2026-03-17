'use client'

export const dynamic = 'force-dynamic'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { AuthForm } from '@/components/auth-form'

export default function SignupPage() {
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const router = useRouter()

  async function handleSubmit(formData: FormData) {
    setPending(true)
    setError(null)

    const supabase = createClient()
    const { error: signUpError, data } = await supabase.auth.signUp({
      email: formData.get('email') as string,
      password: formData.get('password') as string,
      options: {
        data: {
          name: formData.get('name') as string,
        },
      },
    })

    if (signUpError) {
      setError(signUpError.message)
      setPending(false)
      return
    }

    // Name is passed via auth metadata and will be set by the trigger.
    // Update profile name as a best-effort (trigger may have already set it).
    if (data.user) {
      const name = formData.get('name') as string
      await supabase
        .from('profiles')
        .update({ name })
        .eq('id', data.user.id)
    }

    router.push('/onboarding')
    router.refresh()
  }

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-6">
      <h1 className="text-2xl font-semibold mb-8">Create your account</h1>
      <AuthForm mode="signup" error={error} pending={pending} action={handleSubmit} />
      <p className="mt-6 text-sm">
        Already have an account?{' '}
        <Link href="/login" className="text-rose font-medium hover:underline">
          Log in
        </Link>
      </p>
    </main>
  )
}
