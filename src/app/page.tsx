import Link from 'next/link'

export default function LandingPage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <h1 className="text-4xl font-bold tracking-tight mb-3">
        Keepsake
      </h1>
      <p className="text-lg text-warm-gray/70 mb-10 max-w-xs">
        Preserve and annotate your shared memories together.
      </p>
      <div className="flex flex-col gap-3 w-full max-w-xs">
        <Link
          href="/signup"
          className="rounded-lg bg-rose px-4 py-2.5 text-sm font-medium text-white text-center hover:bg-rose/90 transition-colors"
        >
          Get started
        </Link>
        <Link
          href="/login"
          className="rounded-lg border border-warm-gray/20 px-4 py-2.5 text-sm font-medium text-center hover:bg-warm-gray/5 transition-colors"
        >
          Log in
        </Link>
      </div>
    </main>
  )
}
