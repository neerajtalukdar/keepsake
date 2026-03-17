'use client'

interface AuthFormProps {
  mode: 'login' | 'signup'
  error?: string | null
  pending?: boolean
  action?: (formData: FormData) => void
}

export function AuthForm({ mode, error, pending, action }: AuthFormProps) {
  const isLogin = mode === 'login'

  return (
    <form action={action} className="flex flex-col gap-4 w-full max-w-sm">
      {!isLogin && (
        <div className="flex flex-col gap-1">
          <label htmlFor="name" className="text-sm font-medium">
            Name
          </label>
          <input
            id="name"
            name="name"
            type="text"
            required
            className="rounded-lg border border-warm-gray/20 bg-soft-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blush"
          />
        </div>
      )}
      <div className="flex flex-col gap-1">
        <label htmlFor="email" className="text-sm font-medium">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          className="rounded-lg border border-warm-gray/20 bg-soft-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blush"
        />
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor="password" className="text-sm font-medium">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          minLength={6}
          className="rounded-lg border border-warm-gray/20 bg-soft-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blush"
        />
      </div>
      {error && (
        <p className="text-sm text-rose">{error}</p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-rose px-4 py-2.5 text-sm font-medium text-white hover:bg-rose/90 disabled:opacity-50 transition-colors"
      >
        {isLogin ? 'Log in' : 'Sign up'}
      </button>
    </form>
  )
}
