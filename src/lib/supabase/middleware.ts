import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import type { Database } from '@/lib/types'

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })

  // Skip auth checks if Supabase is not configured
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return supabaseResponse
  }

  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          )
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  const {
    data: { user },
  } = await supabase.auth.getUser()

  // Get profile with couple_id for route guards
  let coupleId: string | null = null
  if (user) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('couple_id')
      .eq('id', user.id)
      .maybeSingle()
    coupleId = (profile as { couple_id: string | null } | null)?.couple_id ?? null
  }

  const path = request.nextUrl.pathname
  const publicRoutes = ['/', '/login', '/signup']
  const coupleRequiredRoutes = ['/timeline', '/add', '/settings']
  const isMemoryRoute = path.startsWith('/memory/')

  // Unauthenticated → redirect to /login (unless public route)
  if (!user && !publicRoutes.includes(path)) {
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    return NextResponse.redirect(url)
  }

  // Authenticated without couple → redirect to /onboarding (if hitting couple-required routes)
  if (user && !coupleId && (coupleRequiredRoutes.includes(path) || isMemoryRoute)) {
    const url = request.nextUrl.clone()
    url.pathname = '/onboarding'
    return NextResponse.redirect(url)
  }

  // Authenticated with couple → redirect away from /onboarding
  if (user && coupleId && path === '/onboarding') {
    const url = request.nextUrl.clone()
    url.pathname = '/timeline'
    return NextResponse.redirect(url)
  }

  // Authenticated → redirect away from /login and /signup
  if (user && (path === '/login' || path === '/signup')) {
    const url = request.nextUrl.clone()
    url.pathname = coupleId ? '/timeline' : '/onboarding'
    return NextResponse.redirect(url)
  }

  return supabaseResponse
}
