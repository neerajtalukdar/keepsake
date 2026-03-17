# Keepsake MVP Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a mobile-first web app for couples to preserve and annotate shared memories on a real-time timeline.

**Architecture:** Next.js App Router with Supabase for auth, database, storage, and real-time. Server components for initial page loads, client components for interactive elements (forms, real-time feed). PWA via Serwist for offline-capable static assets.

**Tech Stack:** Next.js 15 (App Router), React 19, Tailwind CSS 4, Supabase (Auth, Postgres, Storage, Realtime), Serwist (PWA), TypeScript, Vitest + React Testing Library, Playwright

---

## File Structure

```
keepsake/
├── .env.local.example          # Template for required env vars
├── .gitignore
├── next.config.ts
├── package.json
├── tailwind.config.ts
├── tsconfig.json
├── vitest.config.ts
├── playwright.config.ts
├── public/
│   ├── manifest.json           # PWA manifest
│   └── icons/                  # PWA icons (placeholder)
├── supabase/
│   └── migrations/
│       └── 001_initial_schema.sql  # All tables, triggers, RLS, storage
├── src/
│   ├── middleware.ts            # Next.js route guard middleware
│   ├── app/
│   │   ├── layout.tsx           # Root layout: fonts, metadata, Supabase provider
│   │   ├── globals.css          # Tailwind imports + custom theme tokens
│   │   ├── page.tsx             # Landing page (public)
│   │   ├── login/
│   │   │   └── page.tsx         # Login form page
│   │   ├── signup/
│   │   │   └── page.tsx         # Signup form page
│   │   ├── auth/
│   │   │   └── callback/
│   │   │       └── route.ts     # Supabase auth callback handler
│   │   ├── onboarding/
│   │   │   └── page.tsx         # Create or join couple
│   │   ├── (protected)/
│   │   │   ├── layout.tsx       # Layout with bottom nav for authed+coupled users
│   │   │   ├── timeline/
│   │   │   │   └── page.tsx     # Main timeline feed
│   │   │   ├── memory/
│   │   │   │   └── [id]/
│   │   │   │       └── page.tsx # Memory detail view
│   │   │   ├── add/
│   │   │   │   └── page.tsx     # Add memory form
│   │   │   └── settings/
│   │   │       └── page.tsx     # Profile, invite code, logout
│   ├── components/
│   │   ├── bottom-nav.tsx       # Bottom navigation bar
│   │   ├── memory-card.tsx      # Memory card for timeline
│   │   ├── memory-card-skeleton.tsx  # Skeleton loading state
│   │   ├── memory-form.tsx      # Reusable form for add/edit memory
│   │   ├── auth-form.tsx        # Reusable login/signup form
│   │   ├── empty-timeline.tsx   # Empty state prompt
│   │   └── photo-upload.tsx     # Photo picker + client-side resize
│   ├── lib/
│   │   ├── supabase/
│   │   │   ├── client.ts        # Browser Supabase client (singleton)
│   │   │   ├── server.ts        # Server-side Supabase client (per-request)
│   │   │   └── middleware.ts    # Middleware Supabase client
│   │   ├── types.ts             # Database types (generated or manual)
│   │   └── resize.ts            # Client-side image resize utility
│   └── hooks/
│       ├── use-memories.ts      # Real-time memories subscription
│       ├── use-memory-detail.ts # Memory detail data fetching + actions
│       └── use-user.ts          # Current user + couple context
├── tests/
│   ├── components/
│   │   ├── memory-card.test.tsx
│   │   ├── memory-form.test.tsx
│   │   └── auth-form.test.tsx
│   ├── lib/
│   │   └── resize.test.ts
│   └── e2e/
│       └── full-flow.spec.ts
```

---

## Chunk 1: Project Setup & Supabase Schema

### Task 1: Scaffold Next.js project

**Files:**
- Create: `package.json`, `next.config.ts`, `tailwind.config.ts`, `tsconfig.json`, `.gitignore`, `.env.local.example`, `src/app/layout.tsx`, `src/app/globals.css`, `src/app/page.tsx`

- [ ] **Step 1: Create Next.js app with Tailwind**

Run:
```bash
cd /Users/neerajt/keepsake
npx create-next-app@latest . --typescript --tailwind --eslint --app --src-dir --import-alias "@/*" --use-npm
```
When prompted, accept defaults. This scaffolds the project with App Router, TypeScript, Tailwind, and ESLint.

- [ ] **Step 2: Install Supabase and PWA dependencies**

Run:
```bash
npm install @supabase/supabase-js @supabase/ssr
npm install -D serwist @serwist/next
```

- [ ] **Step 3: Install testing dependencies**

Run:
```bash
npm install -D vitest @testing-library/react @testing-library/jest-dom @vitejs/plugin-react jsdom @playwright/test
```

- [ ] **Step 4: Create .env.local.example**

Create `.env.local.example`:
```
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

- [ ] **Step 5: Create .gitignore additions**

Append to `.gitignore` (create-next-app generates one, add these):
```
.env.local
.env*.local
```

- [ ] **Step 6: Create Vitest config**

Create `vitest.config.ts`:
```typescript
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: [],
    globals: true,
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
})
```

- [ ] **Step 7: Create Playwright config**

Create `playwright.config.ts`:
```typescript
import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:3000',
    reuseExistingServer: !process.env.CI,
  },
  use: {
    baseURL: 'http://localhost:3000',
  },
  projects: [
    {
      name: 'Mobile Chrome',
      use: { ...devices['Pixel 5'] },
    },
  ],
})
```

- [ ] **Step 8: Add test scripts to package.json**

Add to `package.json` scripts:
```json
"test": "vitest",
"test:e2e": "playwright test"
```

- [ ] **Step 9: Verify project builds**

Run:
```bash
npm run build
```
Expected: Build succeeds with no errors.

- [ ] **Step 10: Commit**

```bash
git add -A
git commit -m "chore: scaffold Next.js project with Tailwind, Supabase, and testing deps"
```

---

### Task 2: Configure Supabase clients

**Files:**
- Create: `src/lib/supabase/client.ts`, `src/lib/supabase/server.ts`, `src/lib/supabase/middleware.ts`, `src/lib/types.ts`

- [ ] **Step 1: Create database types**

Create `src/lib/types.ts`:
```typescript
export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          email: string
          name: string | null
          avatar_url: string | null
          couple_id: string | null
          created_at: string
        }
        Insert: {
          id: string
          email: string
          name?: string | null
          avatar_url?: string | null
          couple_id?: string | null
        }
        Update: {
          name?: string | null
          avatar_url?: string | null
          couple_id?: string | null
        }
      }
      couples: {
        Row: {
          id: string
          invite_code: string
          created_at: string
        }
        Insert: {
          id?: string
          invite_code: string
        }
        Update: never
      }
      couple_members: {
        Row: {
          id: string
          couple_id: string
          user_id: string
          role: 'creator' | 'partner'
          joined_at: string
        }
        Insert: {
          id?: string
          couple_id: string
          user_id: string
          role: 'creator' | 'partner'
        }
        Update: never
      }
      memories: {
        Row: {
          id: string
          couple_id: string
          author_id: string
          title: string
          description: string | null
          date: string
          photo_paths: string[] | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          couple_id: string
          author_id: string
          title: string
          description?: string | null
          date?: string
          photo_paths?: string[] | null
        }
        Update: {
          title?: string
          description?: string | null
          date?: string
          photo_paths?: string[] | null
        }
      }
    }
    Functions: {
      get_my_couple_id: {
        Args: Record<string, never>
        Returns: string | null
      }
      join_couple_by_code: {
        Args: { code: string }
        Returns: string
      }
    }
  }
}
```

- [ ] **Step 2: Create browser Supabase client**

Create `src/lib/supabase/client.ts`:
```typescript
import { createBrowserClient } from '@supabase/ssr'
import type { Database } from '@/lib/types'

export function createClient() {
  return createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}
```

- [ ] **Step 3: Create server Supabase client**

Create `src/lib/supabase/server.ts`:
```typescript
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import type { Database } from '@/lib/types'

export async function createClient() {
  const cookieStore = await cookies()

  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            )
          } catch {
            // The `setAll` method is called from a Server Component.
            // This can be ignored if you have middleware refreshing sessions.
          }
        },
      },
    }
  )
}
```

- [ ] **Step 4: Create middleware Supabase client**

Create `src/lib/supabase/middleware.ts`:
```typescript
import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import type { Database } from '@/lib/types'

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })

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
      .single()
    coupleId = profile?.couple_id ?? null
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
```

- [ ] **Step 5: Create Next.js middleware entry point**

Create `src/middleware.ts`:
```typescript
import { type NextRequest } from 'next/server'
import { updateSession } from '@/lib/supabase/middleware'

export async function middleware(request: NextRequest) {
  return await updateSession(request)
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization)
     * - favicon.ico (favicon)
     * - public files (icons, manifest, etc.)
     */
    '/((?!_next/static|_next/image|favicon.ico|icons|manifest.json|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
```

- [ ] **Step 6: Verify build still succeeds**

Run:
```bash
npm run build
```
Expected: Build succeeds. (Will show warnings about missing env vars — that's fine.)

- [ ] **Step 7: Commit**

```bash
git add src/lib/ src/middleware.ts
git commit -m "feat: add Supabase client helpers and auth middleware with route guards"
```

---

### Task 3: Write Supabase migration

**Files:**
- Create: `supabase/migrations/001_initial_schema.sql`

- [ ] **Step 1: Create migration file**

Create `supabase/migrations/001_initial_schema.sql`:
```sql
-- ============================================================
-- Keepsake MVP — Initial Schema
-- ============================================================

-- Helper function for RLS policies
CREATE OR REPLACE FUNCTION public.get_my_couple_id()
RETURNS uuid AS $$
  SELECT couple_id FROM public.profiles WHERE id = auth.uid()
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- ============================================================
-- Tables
-- ============================================================

-- couples (created before profiles FK needs it)
CREATE TABLE public.couples (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invite_code text UNIQUE NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- profiles (synced from auth.users via trigger)
CREATE TABLE public.profiles (
  id         uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email      text NOT NULL,
  name       text,
  avatar_url text,
  couple_id  uuid REFERENCES public.couples(id),
  created_at timestamptz DEFAULT now()
);

-- couple_members
CREATE TABLE public.couple_members (
  id        uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id uuid NOT NULL REFERENCES public.couples(id) ON DELETE CASCADE,
  user_id   uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role      text NOT NULL CHECK (role IN ('creator', 'partner')),
  joined_at timestamptz DEFAULT now(),
  UNIQUE (couple_id, user_id)
);

-- memories
CREATE TABLE public.memories (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id   uuid NOT NULL REFERENCES public.couples(id) ON DELETE CASCADE,
  author_id   uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title       text NOT NULL,
  description text,
  date        date DEFAULT CURRENT_DATE,
  photo_paths text[],
  created_at  timestamptz DEFAULT now(),
  updated_at  timestamptz DEFAULT now()
);

-- ============================================================
-- Triggers
-- ============================================================

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, email)
  VALUES (NEW.id, NEW.email);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Max-2 couple members enforcement
CREATE OR REPLACE FUNCTION public.enforce_max_couple_members()
RETURNS trigger AS $$
DECLARE
  member_count int;
BEGIN
  SELECT COUNT(*) INTO member_count
  FROM public.couple_members
  WHERE couple_id = NEW.couple_id;

  IF member_count >= 2 THEN
    RAISE EXCEPTION 'This couple already has 2 members';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER before_couple_member_insert
  BEFORE INSERT ON public.couple_members
  FOR EACH ROW EXECUTE FUNCTION public.enforce_max_couple_members();

-- Auto-update updated_at on memories
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER on_memory_updated
  BEFORE UPDATE ON public.memories
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- ============================================================
-- Row-Level Security
-- ============================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.couples ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.couple_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.memories ENABLE ROW LEVEL SECURITY;

-- profiles
CREATE POLICY "Users can view own and partner profile"
  ON public.profiles FOR SELECT
  USING (id = auth.uid() OR couple_id = public.get_my_couple_id());

CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  USING (id = auth.uid());

-- couples
CREATE POLICY "Users can view own couple"
  ON public.couples FOR SELECT
  USING (id = public.get_my_couple_id());

CREATE POLICY "Authenticated users can create a couple"
  ON public.couples FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

-- couple_members
CREATE POLICY "Users can view own couple members"
  ON public.couple_members FOR SELECT
  USING (couple_id = public.get_my_couple_id());

CREATE POLICY "Authenticated users can join a couple"
  ON public.couple_members FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL AND user_id = auth.uid());

-- memories
CREATE POLICY "Users can view couple memories"
  ON public.memories FOR SELECT
  USING (couple_id = public.get_my_couple_id());

CREATE POLICY "Users can insert memories for their couple"
  ON public.memories FOR INSERT
  WITH CHECK (couple_id = public.get_my_couple_id() AND author_id = auth.uid());

CREATE POLICY "Authors can update their memories"
  ON public.memories FOR UPDATE
  USING (author_id = auth.uid());

CREATE POLICY "Authors can delete their memories"
  ON public.memories FOR DELETE
  USING (author_id = auth.uid());

-- ============================================================
-- Storage
-- ============================================================

INSERT INTO storage.buckets (id, name, public)
VALUES ('memories', 'memories', false);

CREATE POLICY "Couple members can upload photos"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'memories'
    AND auth.uid() IS NOT NULL
    AND (storage.foldername(name))[1] = 'memories'
    AND (storage.foldername(name))[2] = public.get_my_couple_id()::text
  );

CREATE POLICY "Couple members can view photos"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'memories'
    AND (storage.foldername(name))[2] = public.get_my_couple_id()::text
  );

CREATE POLICY "Authors can delete photos"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'memories'
    AND auth.uid() = owner
  );

-- ============================================================
-- RPC: Join couple by invite code (bypasses RLS for lookup)
-- ============================================================

CREATE OR REPLACE FUNCTION public.join_couple_by_code(code text)
RETURNS uuid AS $$
DECLARE
  v_couple_id uuid;
  v_member_count int;
BEGIN
  -- Look up couple by invite code (bypasses RLS via SECURITY DEFINER)
  SELECT id INTO v_couple_id FROM public.couples WHERE invite_code = upper(code);
  IF v_couple_id IS NULL THEN
    RAISE EXCEPTION 'Invalid invite code';
  END IF;

  -- Check member count
  SELECT COUNT(*) INTO v_member_count FROM public.couple_members WHERE couple_id = v_couple_id;
  IF v_member_count >= 2 THEN
    RAISE EXCEPTION 'This couple already has 2 members';
  END IF;

  -- Add member
  INSERT INTO public.couple_members (couple_id, user_id, role)
  VALUES (v_couple_id, auth.uid(), 'partner');

  -- Update profile
  UPDATE public.profiles SET couple_id = v_couple_id WHERE id = auth.uid();

  RETURN v_couple_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================
-- Realtime
-- ============================================================

ALTER PUBLICATION supabase_realtime ADD TABLE public.memories;
```

- [ ] **Step 2: Commit**

```bash
git add supabase/
git commit -m "feat: add initial Supabase migration with tables, triggers, RLS, and storage"
```

---

## Chunk 2: Auth Pages & Landing Page

### Task 4: Create global styles and theme

**Files:**
- Modify: `src/app/globals.css`
- Modify: `src/app/layout.tsx`

- [ ] **Step 1: Update globals.css with warm theme**

Replace `src/app/globals.css` with:
```css
@import "tailwindcss";

@theme {
  --color-cream: #FFF8F0;
  --color-blush: #F4A0A0;
  --color-rose: #E07070;
  --color-amber: #D4956B;
  --color-warm-gray: #6B5E57;
  --color-soft-white: #FFFDF9;
  --font-sans: 'Inter', ui-sans-serif, system-ui, sans-serif;
}
```

- [ ] **Step 2: Update root layout**

Replace `src/app/layout.tsx` with:
```tsx
import type { Metadata, Viewport } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'Keepsake',
  description: 'Preserve and annotate shared memories together',
  manifest: '/manifest.json',
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  themeColor: '#FFF8F0',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className={`${inter.className} bg-cream text-warm-gray min-h-dvh`}>
        {children}
      </body>
    </html>
  )
}
```

- [ ] **Step 3: Create PWA manifest**

Create `public/manifest.json`:
```json
{
  "name": "Keepsake",
  "short_name": "Keepsake",
  "description": "Preserve shared memories together",
  "start_url": "/timeline",
  "display": "standalone",
  "background_color": "#FFF8F0",
  "theme_color": "#FFF8F0",
  "icons": [
    {
      "src": "/icons/icon-192.png",
      "sizes": "192x192",
      "type": "image/png"
    },
    {
      "src": "/icons/icon-512.png",
      "sizes": "512x512",
      "type": "image/png"
    }
  ]
}
```

- [ ] **Step 4: Create placeholder PWA icons**

Run (creates simple placeholder PNGs — replace with real icons later):
```bash
mkdir -p public/icons
# Create minimal placeholder files so manifest doesn't 404
convert -size 192x192 xc:'#F4A0A0' public/icons/icon-192.png 2>/dev/null || \
  python3 -c "
from PIL import Image
img = Image.new('RGB', (192, 192), (244, 160, 160))
img.save('public/icons/icon-192.png')
img2 = Image.new('RGB', (512, 512), (244, 160, 160))
img2.save('public/icons/icon-512.png')
" 2>/dev/null || echo "Icons skipped — add manually later"
```

- [ ] **Step 5: Verify build**

Run:
```bash
npm run build
```
Expected: Build succeeds.

- [ ] **Step 6: Commit**

```bash
git add src/app/globals.css src/app/layout.tsx public/
git commit -m "feat: add warm theme, root layout, and PWA manifest"
```

---

### Task 5: Build auth form component

**Files:**
- Create: `src/components/auth-form.tsx`, `tests/components/auth-form.test.tsx`

- [ ] **Step 1: Write failing test for auth form**

Create `tests/components/auth-form.test.tsx`:
```tsx
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi } from 'vitest'
import { AuthForm } from '@/components/auth-form'

describe('AuthForm', () => {
  it('renders login mode with email and password fields', () => {
    render(<AuthForm mode="login" />)
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /log in/i })).toBeInTheDocument()
  })

  it('renders signup mode with name field', () => {
    render(<AuthForm mode="signup" />)
    expect(screen.getByLabelText(/name/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /sign up/i })).toBeInTheDocument()
  })

  it('shows error message when provided', () => {
    render(<AuthForm mode="login" error="Invalid credentials" />)
    expect(screen.getByText('Invalid credentials')).toBeInTheDocument()
  })

  it('disables submit button when pending', () => {
    render(<AuthForm mode="login" pending />)
    expect(screen.getByRole('button', { name: /log in/i })).toBeDisabled()
  })
})
```

- [ ] **Step 2: Install missing test dep and add setup file**

Run:
```bash
npm install -D @testing-library/user-event @testing-library/jest-dom
```

Create `tests/setup.ts`:
```typescript
import '@testing-library/jest-dom/vitest'
```

Update `vitest.config.ts` setupFiles to `['./tests/setup.ts']`.

- [ ] **Step 3: Run test to verify it fails**

Run:
```bash
npx vitest run tests/components/auth-form.test.tsx
```
Expected: FAIL — module `@/components/auth-form` not found.

- [ ] **Step 4: Implement AuthForm component**

Create `src/components/auth-form.tsx`:
```tsx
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
```

- [ ] **Step 5: Run test to verify it passes**

Run:
```bash
npx vitest run tests/components/auth-form.test.tsx
```
Expected: PASS — all 4 tests pass.

- [ ] **Step 6: Commit**

```bash
git add src/components/auth-form.tsx tests/components/auth-form.test.tsx tests/setup.ts vitest.config.ts
git commit -m "feat: add AuthForm component with tests"
```

---

### Task 6: Build login and signup pages

**Files:**
- Create: `src/app/login/page.tsx`, `src/app/signup/page.tsx`, `src/app/auth/callback/route.ts`

- [ ] **Step 1: Create login page**

Create `src/app/login/page.tsx`:
```tsx
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { AuthForm } from '@/components/auth-form'

export default function LoginPage() {
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  async function handleSubmit(formData: FormData) {
    setPending(true)
    setError(null)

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
```

- [ ] **Step 2: Create signup page**

Create `src/app/signup/page.tsx`:
```tsx
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { AuthForm } from '@/components/auth-form'

export default function SignupPage() {
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  async function handleSubmit(formData: FormData) {
    setPending(true)
    setError(null)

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

    // Update profile name after signup
    if (data.user) {
      await supabase
        .from('profiles')
        .update({ name: formData.get('name') as string })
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
```

- [ ] **Step 3: Create auth callback route**

Create `src/app/auth/callback/route.ts`:
```typescript
import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const next = searchParams.get('next') ?? '/onboarding'

  if (code) {
    const supabase = await createClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) {
      return NextResponse.redirect(`${origin}${next}`)
    }
  }

  return NextResponse.redirect(`${origin}/login?error=auth`)
}
```

- [ ] **Step 4: Verify build**

Run:
```bash
npm run build
```
Expected: Build succeeds.

- [ ] **Step 5: Commit**

```bash
git add src/app/login/ src/app/signup/ src/app/auth/
git commit -m "feat: add login, signup pages, and auth callback route"
```

---

### Task 7: Build landing page

**Files:**
- Modify: `src/app/page.tsx`

- [ ] **Step 1: Replace landing page**

Replace `src/app/page.tsx` with:
```tsx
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
```

- [ ] **Step 2: Verify build**

Run:
```bash
npm run build
```
Expected: Build succeeds.

- [ ] **Step 3: Commit**

```bash
git add src/app/page.tsx
git commit -m "feat: add landing page"
```

---

## Chunk 3: Onboarding & Pairing Flow

### Task 8: Build onboarding page

**Files:**
- Create: `src/app/onboarding/page.tsx`

- [ ] **Step 1: Create onboarding page with create/join flow**

Create `src/app/onboarding/page.tsx`:
```tsx
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

function generateInviteCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789' // No I/O/0/1 for readability
  let code = ''
  for (let i = 0; i < 8; i++) {
    code += chars[Math.floor(Math.random() * chars.length)]
  }
  return code
}

export default function OnboardingPage() {
  const [mode, setMode] = useState<'choose' | 'create' | 'join'>('choose')
  const [inviteCode, setInviteCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  async function handleCreate() {
    setPending(true)
    setError(null)

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setError('Not authenticated'); setPending(false); return }

    const code = generateInviteCode()

    // Create couple
    const { data: couple, error: coupleError } = await supabase
      .from('couples')
      .insert({ invite_code: code })
      .select()
      .single()

    if (coupleError) { setError(coupleError.message); setPending(false); return }

    // Add as member
    const { error: memberError } = await supabase
      .from('couple_members')
      .insert({ couple_id: couple.id, user_id: user.id, role: 'creator' })

    if (memberError) { setError(memberError.message); setPending(false); return }

    // Update profile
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

    const trimmedCode = inviteCode.trim().toUpperCase()

    // Use RPC function to bypass RLS (user has no couple_id yet, so can't SELECT couples)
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
```

- [ ] **Step 2: Verify build**

Run:
```bash
npm run build
```
Expected: Build succeeds.

- [ ] **Step 3: Commit**

```bash
git add src/app/onboarding/
git commit -m "feat: add onboarding page with create/join couple flow via RPC"
```

---

## Chunk 4: Timeline, Memory Cards & Real-Time

### Task 9: Build memory card component

**Files:**
- Create: `src/components/memory-card.tsx`, `src/components/memory-card-skeleton.tsx`, `tests/components/memory-card.test.tsx`

- [ ] **Step 1: Write failing test for memory card**

Create `tests/components/memory-card.test.tsx`:
```tsx
import { render, screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import { MemoryCard } from '@/components/memory-card'

const mockMemory = {
  id: '1',
  title: 'Our first date',
  description: 'We went to the park',
  date: '2025-12-25',
  author_id: 'user-1',
  couple_id: 'couple-1',
  photo_paths: null,
  created_at: '2025-12-25T00:00:00Z',
  updated_at: '2025-12-25T00:00:00Z',
}

describe('MemoryCard', () => {
  it('renders title and description', () => {
    render(<MemoryCard memory={mockMemory} authorName="Alice" />)
    expect(screen.getByText('Our first date')).toBeInTheDocument()
    expect(screen.getByText('We went to the park')).toBeInTheDocument()
  })

  it('renders formatted date', () => {
    render(<MemoryCard memory={mockMemory} authorName="Alice" />)
    expect(screen.getByText(/Dec 25, 2025/)).toBeInTheDocument()
  })

  it('renders author name', () => {
    render(<MemoryCard memory={mockMemory} authorName="Alice" />)
    expect(screen.getByText('Alice')).toBeInTheDocument()
  })

  it('renders as a link to detail page', () => {
    render(<MemoryCard memory={mockMemory} authorName="Alice" />)
    const link = screen.getByRole('link')
    expect(link).toHaveAttribute('href', '/memory/1')
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run:
```bash
npx vitest run tests/components/memory-card.test.tsx
```
Expected: FAIL — module not found.

- [ ] **Step 3: Implement MemoryCard component**

Create `src/components/memory-card.tsx`:
```tsx
import Link from 'next/link'
import type { Database } from '@/lib/types'

type Memory = Database['public']['Tables']['memories']['Row']

interface MemoryCardProps {
  memory: Memory
  authorName: string | null
  photoUrl?: string | null
}

export function MemoryCard({ memory, authorName, photoUrl }: MemoryCardProps) {
  const formattedDate = new Date(memory.date + 'T00:00:00').toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })

  return (
    <Link
      href={`/memory/${memory.id}`}
      className="block rounded-xl bg-soft-white border border-warm-gray/10 overflow-hidden hover:shadow-md transition-shadow"
    >
      {photoUrl && (
        <div className="aspect-[4/3] overflow-hidden">
          <img
            src={photoUrl}
            alt={memory.title}
            className="w-full h-full object-cover"
          />
        </div>
      )}
      <div className="p-4">
        <h3 className="font-semibold text-base">{memory.title}</h3>
        {memory.description && (
          <p className="text-sm text-warm-gray/70 mt-1 line-clamp-2">
            {memory.description}
          </p>
        )}
        <div className="flex items-center justify-between mt-3 text-xs text-warm-gray/50">
          <span>{authorName}</span>
          <span>{formattedDate}</span>
        </div>
      </div>
    </Link>
  )
}
```

- [ ] **Step 4: Run test to verify it passes**

Run:
```bash
npx vitest run tests/components/memory-card.test.tsx
```
Expected: PASS — all 4 tests pass.

- [ ] **Step 5: Create skeleton component**

Create `src/components/memory-card-skeleton.tsx`:
```tsx
export function MemoryCardSkeleton() {
  return (
    <div className="rounded-xl bg-soft-white border border-warm-gray/10 overflow-hidden animate-pulse">
      <div className="aspect-[4/3] bg-warm-gray/10" />
      <div className="p-4 space-y-2">
        <div className="h-4 bg-warm-gray/10 rounded w-3/4" />
        <div className="h-3 bg-warm-gray/10 rounded w-full" />
        <div className="flex justify-between mt-3">
          <div className="h-3 bg-warm-gray/10 rounded w-16" />
          <div className="h-3 bg-warm-gray/10 rounded w-20" />
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 6: Commit**

```bash
git add src/components/memory-card.tsx src/components/memory-card-skeleton.tsx tests/components/memory-card.test.tsx
git commit -m "feat: add MemoryCard and skeleton components with tests"
```

---

### Task 10: Build empty timeline state

**Files:**
- Create: `src/components/empty-timeline.tsx`

- [ ] **Step 1: Create empty timeline component**

Create `src/components/empty-timeline.tsx`:
```tsx
import Link from 'next/link'

export function EmptyTimeline() {
  return (
    <div className="flex flex-col items-center justify-center text-center py-20 px-6">
      <p className="text-4xl mb-4">💕</p>
      <h2 className="text-lg font-semibold mb-2">No memories yet</h2>
      <p className="text-sm text-warm-gray/60 mb-6">
        Add your first memory together and start building your shared timeline.
      </p>
      <Link
        href="/add"
        className="rounded-lg bg-rose px-6 py-2.5 text-sm font-medium text-white hover:bg-rose/90 transition-colors"
      >
        Add your first memory
      </Link>
    </div>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/empty-timeline.tsx
git commit -m "feat: add empty timeline prompt component"
```

---

### Task 11: Build real-time memories hook

**Files:**
- Create: `src/hooks/use-memories.ts`, `src/hooks/use-user.ts`

- [ ] **Step 1: Create useUser hook**

Create `src/hooks/use-user.ts`:
```tsx
'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { User } from '@supabase/supabase-js'
import type { Database } from '@/lib/types'

type Profile = Database['public']['Tables']['profiles']['Row']

export function useUser() {
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)
  const supabase = createClient()

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      setUser(user)

      if (user) {
        const { data } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .single()
        setProfile(data)
      }

      setLoading(false)
    }
    load()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return { user, profile, loading }
}
```

- [ ] **Step 2: Create useMemories hook with real-time subscription**

Create `src/hooks/use-memories.ts`:
```tsx
'use client'

import { useEffect, useState, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Database } from '@/lib/types'

type Memory = Database['public']['Tables']['memories']['Row']

export function useMemories(coupleId: string | null) {
  const [memories, setMemories] = useState<Memory[]>([])
  const [loading, setLoading] = useState(true)
  const supabase = createClient()

  const fetchMemories = useCallback(async () => {
    if (!coupleId) return

    const { data } = await supabase
      .from('memories')
      .select('*')
      .eq('couple_id', coupleId)
      .order('date', { ascending: false })
      .order('created_at', { ascending: false })

    if (data) setMemories(data)
    setLoading(false)
  }, [coupleId]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    fetchMemories()
  }, [fetchMemories])

  // Real-time subscription
  useEffect(() => {
    if (!coupleId) return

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
  }, [coupleId]) // eslint-disable-line react-hooks/exhaustive-deps

  return { memories, loading, refetch: fetchMemories }
}
```

- [ ] **Step 3: Commit**

```bash
git add src/hooks/
git commit -m "feat: add useUser and useMemories hooks with real-time subscriptions"
```

---

### Task 12: Build bottom nav component

**Files:**
- Create: `src/components/bottom-nav.tsx`

- [ ] **Step 1: Create bottom navigation**

Create `src/components/bottom-nav.tsx`:
```tsx
'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const navItems = [
  { href: '/timeline', label: 'Timeline', icon: TimelineIcon },
  { href: '/add', label: 'Add', icon: AddIcon },
  { href: '/settings', label: 'Settings', icon: SettingsIcon },
]

export function BottomNav() {
  const pathname = usePathname()

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-soft-white border-t border-warm-gray/10 pb-[env(safe-area-inset-bottom)]">
      <div className="flex items-center justify-around h-14 max-w-lg mx-auto">
        {navItems.map(({ href, label, icon: Icon }) => {
          const isActive = pathname === href || (href === '/timeline' && pathname.startsWith('/memory/'))
          return (
            <Link
              key={href}
              href={href}
              className={`flex flex-col items-center gap-0.5 text-xs transition-colors ${
                isActive ? 'text-rose' : 'text-warm-gray/40 hover:text-warm-gray/60'
              }`}
            >
              <Icon active={isActive} />
              <span>{label}</span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}

function TimelineIcon({ active }: { active: boolean }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={active ? 2.5 : 2} strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <rect x="14" y="14" width="7" height="7" rx="1" />
    </svg>
  )
}

function AddIcon({ active }: { active: boolean }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={active ? 2.5 : 2} strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="8" x2="12" y2="16" />
      <line x1="8" y1="12" x2="16" y2="12" />
    </svg>
  )
}

function SettingsIcon({ active }: { active: boolean }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={active ? 2.5 : 2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/bottom-nav.tsx
git commit -m "feat: add bottom navigation component"
```

---

### Task 13: Build protected layout and timeline page

**Files:**
- Create: `src/app/(protected)/layout.tsx`, `src/app/(protected)/timeline/page.tsx`

- [ ] **Step 1: Create protected layout with bottom nav**

Create `src/app/(protected)/layout.tsx`:
```tsx
import { BottomNav } from '@/components/bottom-nav'

export default function ProtectedLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="pb-16">
      {children}
      <BottomNav />
    </div>
  )
}
```

- [ ] **Step 2: Create timeline page**

Create `src/app/(protected)/timeline/page.tsx`:
```tsx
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
  const supabase = createClient()

  // Fetch partner profile for author names
  useEffect(() => {
    if (!profile?.couple_id) return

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
  }, [profile?.couple_id]) // eslint-disable-line react-hooks/exhaustive-deps

  // Generate signed URLs for first photo of each memory (parallel)
  useEffect(() => {
    async function loadPhotoUrls() {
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
  }, [memories]) // eslint-disable-line react-hooks/exhaustive-deps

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
```

- [ ] **Step 3: Verify build**

Run:
```bash
npm run build
```
Expected: Build succeeds.

- [ ] **Step 4: Commit**

```bash
git add src/app/\(protected\)/
git commit -m "feat: add protected layout with bottom nav and timeline page"
```

---

## Chunk 5: Add Memory, Photo Upload & Image Resize

### Task 14: Build image resize utility

**Files:**
- Create: `src/lib/resize.ts`, `tests/lib/resize.test.ts`

- [ ] **Step 1: Write failing test for resize**

Create `tests/lib/resize.test.ts`:
```typescript
import { describe, it, expect } from 'vitest'
import { calculateResizeDimensions } from '@/lib/resize'

describe('calculateResizeDimensions', () => {
  it('scales down image wider than max width', () => {
    const result = calculateResizeDimensions(2400, 1800, 1200)
    expect(result).toEqual({ width: 1200, height: 900 })
  })

  it('does not upscale smaller images', () => {
    const result = calculateResizeDimensions(800, 600, 1200)
    expect(result).toEqual({ width: 800, height: 600 })
  })

  it('handles portrait orientation', () => {
    const result = calculateResizeDimensions(1800, 2400, 1200)
    expect(result).toEqual({ width: 1200, height: 1600 })
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run:
```bash
npx vitest run tests/lib/resize.test.ts
```
Expected: FAIL — module not found.

- [ ] **Step 3: Implement resize utility**

Create `src/lib/resize.ts`:
```typescript
export function calculateResizeDimensions(
  width: number,
  height: number,
  maxWidth: number
): { width: number; height: number } {
  if (width <= maxWidth) return { width, height }

  const ratio = maxWidth / width
  return {
    width: maxWidth,
    height: Math.round(height * ratio),
  }
}

const MAX_WIDTH = 1200
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const MAX_SIZE_BYTES = 5 * 1024 * 1024 // 5MB

export function validateFile(file: File): string | null {
  if (!ALLOWED_TYPES.includes(file.type)) {
    return 'Only JPEG, PNG, and WebP images are allowed.'
  }
  if (file.size > MAX_SIZE_BYTES) {
    return 'Image must be under 5MB.'
  }
  return null
}

export async function resizeImage(file: File): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const objectUrl = URL.createObjectURL(file)
    img.onload = () => {
      URL.revokeObjectURL(objectUrl)
      const { width, height } = calculateResizeDimensions(
        img.width,
        img.height,
        MAX_WIDTH
      )

      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d')!
      ctx.drawImage(img, 0, 0, width, height)

      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob)
          else reject(new Error('Failed to resize image'))
        },
        file.type,
        0.85
      )
    }
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl)
      reject(new Error('Failed to load image'))
    }
    img.src = objectUrl
  })
}
```

- [ ] **Step 4: Run test to verify it passes**

Run:
```bash
npx vitest run tests/lib/resize.test.ts
```
Expected: PASS — all 3 tests pass.

- [ ] **Step 5: Commit**

```bash
git add src/lib/resize.ts tests/lib/resize.test.ts
git commit -m "feat: add image resize and validation utility with tests"
```

---

### Task 15: Build photo upload component

**Files:**
- Create: `src/components/photo-upload.tsx`

- [ ] **Step 1: Create photo upload component**

Create `src/components/photo-upload.tsx`:
```tsx
'use client'

import { useEffect, useRef, useState } from 'react'
import { validateFile } from '@/lib/resize'

interface PhotoUploadProps {
  photos: File[]
  onChange: (photos: File[]) => void
  maxPhotos?: number
}

export function PhotoUpload({ photos, onChange, maxPhotos = 5 }: PhotoUploadProps) {
  const [error, setError] = useState<string | null>(null)
  const [previewUrls, setPreviewUrls] = useState<string[]>([])
  const inputRef = useRef<HTMLInputElement>(null)

  // Manage object URLs to prevent memory leaks
  useEffect(() => {
    const urls = photos.map((f) => URL.createObjectURL(f))
    setPreviewUrls(urls)
    return () => urls.forEach((url) => URL.revokeObjectURL(url))
  }, [photos])

  function handleFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? [])
    setError(null)

    if (photos.length + files.length > maxPhotos) {
      setError(`Maximum ${maxPhotos} photos allowed.`)
      return
    }

    for (const file of files) {
      const validationError = validateFile(file)
      if (validationError) {
        setError(validationError)
        return
      }
    }

    onChange([...photos, ...files])
    // Reset input so same file can be re-selected
    if (inputRef.current) inputRef.current.value = ''
  }

  function removePhoto(index: number) {
    onChange(photos.filter((_, i) => i !== index))
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {photos.map((file, i) => (
          <div key={i} className="relative w-20 h-20 rounded-lg overflow-hidden">
            <img
              src={previewUrls[i]}
              alt={`Upload ${i + 1}`}
              className="w-full h-full object-cover"
            />
            <button
              type="button"
              onClick={() => removePhoto(i)}
              className="absolute top-0.5 right-0.5 w-5 h-5 bg-black/50 text-white rounded-full text-xs flex items-center justify-center"
            >
              x
            </button>
          </div>
        ))}
        {photos.length < maxPhotos && (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="w-20 h-20 rounded-lg border-2 border-dashed border-warm-gray/20 flex items-center justify-center text-warm-gray/40 hover:border-blush hover:text-blush transition-colors"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
          </button>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        onChange={handleFiles}
        className="hidden"
      />
      {error && <p className="text-xs text-rose">{error}</p>}
    </div>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/photo-upload.tsx
git commit -m "feat: add photo upload component with validation"
```

---

### Task 16: Build memory form component

**Files:**
- Create: `src/components/memory-form.tsx`, `tests/components/memory-form.test.tsx`

- [ ] **Step 1: Write failing test for memory form**

Create `tests/components/memory-form.test.tsx`:
```tsx
import { render, screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import { MemoryForm } from '@/components/memory-form'

describe('MemoryForm', () => {
  it('renders all form fields', () => {
    render(<MemoryForm onSubmit={async () => {}} showPhotoUpload={false} />)
    expect(screen.getByLabelText(/title/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/description/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/date/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /save memory/i })).toBeInTheDocument()
  })

  it('pre-fills values in edit mode', () => {
    render(
      <MemoryForm
        onSubmit={async () => {}}
        initialValues={{
          title: 'Beach day',
          description: 'So much fun',
          date: '2025-08-15',
        }}
      />
    )
    expect(screen.getByDisplayValue('Beach day')).toBeInTheDocument()
    expect(screen.getByDisplayValue('So much fun')).toBeInTheDocument()
    expect(screen.getByDisplayValue('2025-08-15')).toBeInTheDocument()
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run:
```bash
npx vitest run tests/components/memory-form.test.tsx
```
Expected: FAIL — module not found.

- [ ] **Step 3: Implement MemoryForm component**

Create `src/components/memory-form.tsx`:
```tsx
'use client'

import { useState } from 'react'
import { PhotoUpload } from '@/components/photo-upload'

interface MemoryFormValues {
  title: string
  description: string
  date: string
}

interface MemoryFormProps {
  onSubmit: (values: MemoryFormValues, photos: File[]) => Promise<void>
  initialValues?: Partial<MemoryFormValues>
  showPhotoUpload?: boolean
  pending?: boolean
}

export function MemoryForm({
  onSubmit,
  initialValues,
  showPhotoUpload = true,
  pending,
}: MemoryFormProps) {
  const today = new Date().toISOString().split('T')[0]
  const [title, setTitle] = useState(initialValues?.title ?? '')
  const [description, setDescription] = useState(initialValues?.description ?? '')
  const [date, setDate] = useState(initialValues?.date ?? today)
  const [photos, setPhotos] = useState<File[]>([])
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    if (!title.trim()) {
      setError('Title is required.')
      return
    }

    try {
      await onSubmit({ title: title.trim(), description: description.trim(), date }, photos)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.')
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      {showPhotoUpload && <PhotoUpload photos={photos} onChange={setPhotos} />}

      <div className="flex flex-col gap-1">
        <label htmlFor="title" className="text-sm font-medium">
          Title
        </label>
        <input
          id="title"
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          className="rounded-lg border border-warm-gray/20 bg-soft-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blush"
        />
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="description" className="text-sm font-medium">
          Description
        </label>
        <textarea
          id="description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
          className="rounded-lg border border-warm-gray/20 bg-soft-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blush resize-none"
        />
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="date" className="text-sm font-medium">
          Date
        </label>
        <input
          id="date"
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="rounded-lg border border-warm-gray/20 bg-soft-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blush"
        />
      </div>

      {error && <p className="text-sm text-rose">{error}</p>}

      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-rose px-4 py-2.5 text-sm font-medium text-white hover:bg-rose/90 disabled:opacity-50 transition-colors"
      >
        {pending ? 'Saving...' : 'Save memory'}
      </button>
    </form>
  )
}
```

- [ ] **Step 4: Run test to verify it passes**

Run:
```bash
npx vitest run tests/components/memory-form.test.tsx
```
Expected: PASS — all 2 tests pass.

- [ ] **Step 5: Commit**

```bash
git add src/components/memory-form.tsx tests/components/memory-form.test.tsx
git commit -m "feat: add MemoryForm component with photo upload and tests"
```

---

### Task 17: Build add memory page

**Files:**
- Create: `src/app/(protected)/add/page.tsx`

- [ ] **Step 1: Create add memory page**

Create `src/app/(protected)/add/page.tsx`:
```tsx
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { useUser } from '@/hooks/use-user'
import { MemoryForm } from '@/components/memory-form'
import { resizeImage } from '@/lib/resize'

export default function AddMemoryPage() {
  const [pending, setPending] = useState(false)
  const router = useRouter()
  const { user, profile } = useUser()
  const supabase = createClient()

  async function handleSubmit(
    values: { title: string; description: string; date: string },
    photos: File[]
  ) {
    if (!user || !profile?.couple_id) return
    setPending(true)

    try {
      // Upload photos
      const photoPaths: string[] = []
      for (const photo of photos) {
        const resized = await resizeImage(photo)
        const ext = photo.name.split('.').pop() || 'jpg'
        const path = `memories/${profile.couple_id}/${crypto.randomUUID()}.${ext}`

        const { error: uploadError } = await supabase.storage
          .from('memories')
          .upload(path, resized, { contentType: photo.type })

        if (uploadError) throw uploadError
        photoPaths.push(path)
      }

      // Insert memory
      const { error: insertError } = await supabase.from('memories').insert({
        couple_id: profile.couple_id,
        author_id: user.id,
        title: values.title,
        description: values.description || null,
        date: values.date,
        photo_paths: photoPaths.length > 0 ? photoPaths : null,
      })

      if (insertError) throw insertError

      router.push('/timeline')
      router.refresh()
    } catch (err) {
      setPending(false)
      throw err
    }
  }

  return (
    <main className="max-w-lg mx-auto px-4 pt-6">
      <h1 className="text-xl font-semibold mb-6">Add a memory</h1>
      <MemoryForm onSubmit={handleSubmit} pending={pending} />
    </main>
  )
}
```

- [ ] **Step 2: Verify build**

Run:
```bash
npm run build
```
Expected: Build succeeds.

- [ ] **Step 3: Commit**

```bash
git add src/app/\(protected\)/add/
git commit -m "feat: add memory creation page with photo upload"
```

---

## Chunk 6: Memory Detail, Settings & Final Polish

### Task 18: Build memory detail hook and page

**Files:**
- Create: `src/hooks/use-memory-detail.ts`, `src/app/(protected)/memory/[id]/page.tsx`

- [ ] **Step 1: Create useMemoryDetail hook**

Create `src/hooks/use-memory-detail.ts`:
```tsx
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
  const supabase = createClient()

  useEffect(() => {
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
  }, [id]) // eslint-disable-line react-hooks/exhaustive-deps

  const updateMemory = useCallback(
    async (values: { title: string; description: string; date: string }) => {
      if (!memory) return
      setError(null)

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
    [memory] // eslint-disable-line react-hooks/exhaustive-deps
  )

  const deleteMemory = useCallback(async () => {
    if (!memory) return
    setError(null)

    try {
      // Delete photos from storage (best-effort, don't block on failure)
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
  }, [memory, router]) // eslint-disable-line react-hooks/exhaustive-deps

  return { memory, photoUrls, authorName, loading, error, updateMemory, deleteMemory }
}
```

- [ ] **Step 2: Create memory detail page**

Create `src/app/(protected)/memory/[id]/page.tsx`:
```tsx
'use client'

import { useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { useUser } from '@/hooks/use-user'
import { useMemoryDetail } from '@/hooks/use-memory-detail'
import { MemoryForm } from '@/components/memory-form'

export default function MemoryDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { memory, photoUrls, authorName, loading, error, updateMemory, deleteMemory } =
    useMemoryDetail(id)
  const [editing, setEditing] = useState(false)
  const [pending, setPending] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const { user } = useUser()
  const router = useRouter()

  const isAuthor = user?.id === memory?.author_id

  async function handleEdit(
    values: { title: string; description: string; date: string }
  ) {
    setPending(true)
    await updateMemory(values)
    setEditing(false)
    setPending(false)
  }

  async function handleDelete() {
    setPending(true)
    await deleteMemory()
  }

  if (loading) {
    return (
      <main className="max-w-lg mx-auto px-4 pt-6">
        <div className="animate-pulse space-y-4">
          <div className="aspect-[4/3] bg-warm-gray/10 rounded-xl" />
          <div className="h-6 bg-warm-gray/10 rounded w-3/4" />
          <div className="h-4 bg-warm-gray/10 rounded w-full" />
        </div>
      </main>
    )
  }

  if (!memory) return null

  if (editing) {
    return (
      <main className="max-w-lg mx-auto px-4 pt-6">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-xl font-semibold">Edit memory</h1>
          <button
            onClick={() => setEditing(false)}
            className="text-sm text-warm-gray/50 hover:text-warm-gray"
          >
            Cancel
          </button>
        </div>
        <MemoryForm
          onSubmit={handleEdit}
          initialValues={{
            title: memory.title,
            description: memory.description ?? '',
            date: memory.date,
          }}
          showPhotoUpload={false}
          pending={pending}
        />
      </main>
    )
  }

  const formattedDate = new Date(memory.date + 'T00:00:00').toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })

  return (
    <main className="max-w-lg mx-auto px-4 pt-6">
      <button
        onClick={() => router.back()}
        className="text-sm text-warm-gray/50 hover:text-warm-gray mb-4 flex items-center gap-1"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="15 18 9 12 15 6" />
        </svg>
        Back
      </button>

      {photoUrls.length > 0 && (
        <div className="space-y-2 mb-6">
          {photoUrls.map((url, i) => (
            <img
              key={i}
              src={url}
              alt={`${memory.title} photo ${i + 1}`}
              className="w-full rounded-xl object-cover"
            />
          ))}
        </div>
      )}

      <h1 className="text-2xl font-semibold mb-2">{memory.title}</h1>
      {memory.description && (
        <p className="text-warm-gray/70 mb-4">{memory.description}</p>
      )}
      <div className="flex items-center gap-2 text-sm text-warm-gray/50 mb-6">
        <span>{authorName}</span>
        <span>&middot;</span>
        <span>{formattedDate}</span>
      </div>

      {error && <p className="text-sm text-rose mb-4">{error}</p>}

      {isAuthor && (
        <div className="flex gap-2">
          <button
            onClick={() => setEditing(true)}
            className="rounded-lg border border-warm-gray/20 px-4 py-2 text-sm font-medium hover:bg-warm-gray/5 transition-colors"
          >
            Edit
          </button>
          {confirmDelete ? (
            <div className="flex gap-2 items-center">
              <button
                onClick={handleDelete}
                disabled={pending}
                className="rounded-lg bg-rose px-4 py-2 text-sm font-medium text-white hover:bg-rose/90 disabled:opacity-50"
              >
                {pending ? 'Deleting...' : 'Confirm delete'}
              </button>
              <button
                onClick={() => setConfirmDelete(false)}
                className="text-sm text-warm-gray/50"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              onClick={() => setConfirmDelete(true)}
              className="rounded-lg border border-rose/30 text-rose px-4 py-2 text-sm font-medium hover:bg-rose/5 transition-colors"
            >
              Delete
            </button>
          )}
        </div>
      )}
    </main>
  )
}
```

- [ ] **Step 2: Verify build**

Run:
```bash
npm run build
```
Expected: Build succeeds.

- [ ] **Step 3: Commit**

```bash
git add src/hooks/use-memory-detail.ts src/app/\(protected\)/memory/
git commit -m "feat: add memory detail page with edit and delete via extracted hook"
```

---

### Task 19: Build settings page

**Files:**
- Create: `src/app/(protected)/settings/page.tsx`

- [ ] **Step 1: Create settings page**

Create `src/app/(protected)/settings/page.tsx`:
```tsx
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
  const supabase = createClient()

  useEffect(() => {
    if (!profile?.couple_id) return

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
  }, [profile?.couple_id]) // eslint-disable-line react-hooks/exhaustive-deps

  async function handleLogout() {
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
```

- [ ] **Step 2: Verify build**

Run:
```bash
npm run build
```
Expected: Build succeeds.

- [ ] **Step 3: Commit**

```bash
git add src/app/\(protected\)/settings/
git commit -m "feat: add settings page with profile, partner info, and invite code"
```

---

### Task 20: Run all tests and verify

- [ ] **Step 1: Run all component tests**

Run:
```bash
npx vitest run
```
Expected: All tests pass.

- [ ] **Step 2: Run build**

Run:
```bash
npm run build
```
Expected: Build succeeds with no errors.

- [ ] **Step 3: Final commit if any loose changes**

```bash
git status
# If any unstaged changes, add and commit
```

---

### Task 21: E2E test scaffold and manual verification

**Files:**
- Create: `tests/e2e/full-flow.spec.ts`

This requires a running Supabase instance. Run the migration against your Supabase project first.

- [ ] **Step 1: Apply migration**

Go to Supabase Dashboard → SQL Editor, paste contents of `supabase/migrations/001_initial_schema.sql`, and run.

- [ ] **Step 2: Configure environment**

Copy `.env.local.example` to `.env.local` and fill in your Supabase URL and anon key.

- [ ] **Step 3: Create Playwright E2E test scaffold**

Create `tests/e2e/full-flow.spec.ts`:
```typescript
import { test, expect } from '@playwright/test'

const TEST_USER_A = {
  email: `test-a-${Date.now()}@example.com`,
  password: 'testpassword123',
  name: 'Alice',
}

const TEST_USER_B = {
  email: `test-b-${Date.now()}@example.com`,
  password: 'testpassword123',
  name: 'Bob',
}

test.describe('Full Keepsake Flow', () => {
  test('landing page renders', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByText('Keepsake')).toBeVisible()
    await expect(page.getByText('Get started')).toBeVisible()
  })

  test('signup, create couple, add memory, view detail', async ({ page }) => {
    // Signup
    await page.goto('/signup')
    await page.getByLabel('Name').fill(TEST_USER_A.name)
    await page.getByLabel('Email').fill(TEST_USER_A.email)
    await page.getByLabel('Password').fill(TEST_USER_A.password)
    await page.getByRole('button', { name: 'Sign up' }).click()

    // Should land on onboarding
    await expect(page).toHaveURL('/onboarding', { timeout: 10000 })

    // Create couple
    await page.getByText('Create a new space').click()
    await page.getByText('Create space').click()

    // Should redirect to timeline
    await expect(page).toHaveURL('/timeline', { timeout: 10000 })
    await expect(page.getByText('No memories yet')).toBeVisible()

    // Add a memory
    await page.getByText('Add').click()
    await expect(page).toHaveURL('/add')
    await page.getByLabel('Title').fill('Our first test memory')
    await page.getByLabel('Description').fill('Testing the app')
    await page.getByRole('button', { name: 'Save memory' }).click()

    // Should return to timeline with the memory
    await expect(page).toHaveURL('/timeline', { timeout: 10000 })
    await expect(page.getByText('Our first test memory')).toBeVisible()

    // Click memory card to view detail
    await page.getByText('Our first test memory').click()
    await expect(page.getByText('Testing the app')).toBeVisible()

    // Author should see edit/delete buttons
    await expect(page.getByText('Edit')).toBeVisible()
    await expect(page.getByText('Delete')).toBeVisible()
  })
})
```

- [ ] **Step 4: Run Playwright tests**

Run:
```bash
npx playwright install --with-deps chromium
npx playwright test
```
Expected: Tests pass (requires Supabase to be configured).

- [ ] **Step 5: Manual smoke test for features not covered by E2E**

Run:
```bash
npm run dev
```

Manual verification:
1. Go to `/settings` → see invite code
2. Open incognito, sign up second user, enter invite code → redirects to `/timeline`
3. Add a memory with photo → appears on timeline with photo
4. Second user sees real-time updates
5. Second user cannot see edit/delete on first user's memories
6. Edit the memory → changes save
7. Delete the memory → returns to timeline

- [ ] **Step 6: Commit**

```bash
git add tests/e2e/
git commit -m "test: add Playwright E2E test scaffold for core flow"
```
