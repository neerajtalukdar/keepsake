# Keepsake MVP — Design Spec

A mobile-first web app for couples to preserve and annotate shared memories on a real-time timeline.

**Target audience:** Couples (product, not personal project). MVP validates the core experience before expanding to maps, capsules, and story threads.

## Tech Stack

- **Frontend:** Next.js (App Router), React, Tailwind CSS, PWA (Serwist, network-first for API, cache-first for static)
- **Backend:** Supabase (Auth, Postgres, Storage, Realtime)
- **Auth middleware:** `@supabase/ssr` + Next.js middleware
- **Deployment:** Vercel (frontend) + Supabase (backend), both free tier
- **Testing:** Playwright (E2E), Vitest + React Testing Library (components)

## Data Model

### profiles
A denormalized table synced from Supabase Auth via trigger, used for simpler RLS and queries.

| Column     | Type        | Notes                        |
|------------|-------------|------------------------------|
| id         | uuid (PK)   | References auth.users.id     |
| email      | text        | From auth                    |
| name       | text        | User-provided                |
| avatar_url | text        | Optional                     |
| couple_id  | uuid (FK)   | References couples.id, nullable (null until paired) |
| created_at | timestamptz | Default now()                |

Having `couple_id` directly on profiles simplifies every RLS policy — no subquery through couple_members needed.

### couples
| Column     | Type        | Notes                        |
|------------|-------------|------------------------------|
| id         | uuid (PK)   | Default gen_random_uuid()    |
| invite_code| text        | Unique, 8-char alphanumeric, never expires |
| created_at | timestamptz | Default now()                |

Invite codes do not expire. They become permanently unusable once the couple has 2 members (enforced at join time).

### couple_members
| Column     | Type        | Notes                        |
|------------|-------------|------------------------------|
| id         | uuid (PK)   | Default gen_random_uuid()    |
| couple_id  | uuid (FK)   | References couples.id        |
| user_id    | uuid (FK)   | References auth.users.id     |
| role       | text        | 'creator' or 'partner'       |
| joined_at  | timestamptz | Default now()                |

**Max-2 enforcement:** A Postgres `BEFORE INSERT` trigger on `couple_members` counts existing rows for the couple_id and raises an exception if count >= 2. Application code also checks before attempting the insert.

### memories
| Column      | Type        | Notes                        |
|-------------|-------------|------------------------------|
| id          | uuid (PK)   | Default gen_random_uuid()    |
| couple_id   | uuid (FK)   | References couples.id        |
| author_id   | uuid (FK)   | References auth.users.id     |
| title       | text        | Required                     |
| description | text        | Optional                     |
| date        | date        | Defaults to today            |
| photo_paths | text[]      | Storage paths (e.g., `memories/{couple_id}/{uuid}.jpg`), max 5 entries |
| created_at  | timestamptz | Default now()                |
| updated_at  | timestamptz | Default now(), auto-updated via trigger |

**`updated_at` trigger:** A Postgres `BEFORE UPDATE` trigger sets `updated_at = now()` on every update.

**Photo storage:** `photo_paths` stores Supabase Storage paths, NOT signed URLs. Signed URLs (1-hour TTL) are generated at read time by the application.

**Upload limits:** Max 5 photos per memory, max 5MB each after client-side resize, JPEG/PNG/WebP only.

## Row-Level Security Policies

Helper function used by all policies:
```sql
CREATE FUNCTION get_my_couple_id() RETURNS uuid AS $$
  SELECT couple_id FROM profiles WHERE id = auth.uid()
$$ LANGUAGE sql SECURITY DEFINER STABLE;
```

### profiles
| Operation | Policy |
|-----------|--------|
| SELECT    | `id = auth.uid() OR couple_id = get_my_couple_id()` (see own + partner's profile) |
| UPDATE    | `id = auth.uid()` (edit only own profile) |
| INSERT    | Via trigger on auth.users creation only |

### couples
| Operation | Policy |
|-----------|--------|
| SELECT    | `id = get_my_couple_id()` |
| INSERT    | Authenticated users with no existing couple |
| UPDATE    | None (immutable in MVP) |
| DELETE    | None |

### couple_members
| Operation | Policy |
|-----------|--------|
| SELECT    | `couple_id = get_my_couple_id()` |
| INSERT    | Authenticated, validated by trigger (max 2 check) |
| UPDATE    | None |
| DELETE    | None |

### memories
| Operation | Policy |
|-----------|--------|
| SELECT    | `couple_id = get_my_couple_id()` |
| INSERT    | `couple_id = get_my_couple_id() AND author_id = auth.uid()` |
| UPDATE    | `author_id = auth.uid()` (only author edits) |
| DELETE    | `author_id = auth.uid()` (only author deletes) |

## Pairing Flow

1. Partner A signs up (email/password via Supabase Auth)
2. Profile created via trigger with `couple_id = null`
3. A lands on `/onboarding` — chooses "Create a new space"
4. A couple is created with a unique invite code, A added to couple_members, A's `profiles.couple_id` set
5. A shares the invite code with Partner B
6. B signs up, lands on `/onboarding`, enters the invite code
7. Trigger validates couple has < 2 members, B added to couple_members, B's `profiles.couple_id` set
8. Both redirect to `/timeline`

## Core Features

### Auth
- Email/password signup and login via Supabase Auth
- On first signup, user lands on `/onboarding` to create or join a couple

### Shared Timeline
- Reverse-chronological feed of memories
- Each memory card shows: photo (if present), title, description, date, and author
- Real-time via Supabase subscriptions — new memories appear live for the partner
- Skeleton/shimmer loading states for cards and images

### Add a Memory
- Full-screen form page at `/add` (avoids route conflict with `/memory/[id]`)
- Fields: photo upload (optional, max 5, max 5MB each), title, description, date (defaults to today)
- Photos resized client-side to max 1200px width, JPEG/PNG/WebP only
- Photos stored in Supabase Storage at `memories/{couple_id}/{uuid}.ext`

### Memory Detail View
- Tap a card to navigate to `/memory/[id]` — full-screen view with prominent photo and text
- Author sees edit/delete buttons; partner sees read-only view
- Edit is done inline on the detail page (no separate route)

### Profile & Settings
- View invite code (to share with partner)
- See partner's name and avatar
- Logout

## Routes

| Path            | Description                          | Auth     |
|-----------------|--------------------------------------|----------|
| `/`             | Landing page (marketing, auth links) | Public   |
| `/login`        | Login                                | Public   |
| `/signup`       | Signup                               | Public   |
| `/onboarding`   | Create or join a couple              | Protected, requires no couple |
| `/timeline`     | Main shared memory feed              | Protected, requires couple |
| `/memory/[id]`  | Memory detail view                   | Protected, requires couple |
| `/add`          | Add memory form                      | Protected, requires couple |
| `/settings`     | Profile, invite code, logout         | Protected |

**Route guards:** Next.js middleware using `@supabase/ssr` checks auth state on every request:
- Unauthenticated users hitting protected routes → redirect to `/login`
- Authenticated users without a couple hitting couple-required routes → redirect to `/onboarding`
- Authenticated users with a couple hitting `/onboarding` → redirect to `/timeline`
- Authenticated users hitting `/login` or `/signup` → redirect to `/timeline` (or `/onboarding` if no couple)

## UI Direction

- **Mobile-first:** optimized for phone-width viewports, responsive on desktop
- **Bottom navigation bar:** Timeline, Add Memory, Settings (thumb-friendly)
- **Cards-based timeline:** generous photo space, skeleton states during load
- **Color palette:** warm and intimate (soft pinks, ambers, creams)
- **Typography:** clean, plenty of whitespace

## Architecture

- **Next.js App Router:** server components for initial loads, client components for interactive pieces (real-time feed, forms)
- **Supabase client-side SDK:** real-time subscriptions and auth state
- **Supabase Storage:** private `memories` bucket, signed URLs generated at read time (1-hour TTL)
- **PWA:** Serwist (maintained next-pwa fork), network-first for API calls, cache-first for static assets
- **Auth middleware:** `@supabase/ssr` for server-side session handling + Next.js middleware for route guards

## Error Handling & Edge Cases

- **Invalid invite code:** clear error, prompt to retry or create new couple
- **Couple full (2 members):** reject join with friendly message
- **One couple per user:** block creation of second couple; `/onboarding` redirects to `/timeline` if already paired
- **Photo upload failure:** show retry, save memory text without photo
- **Large photos:** client-side resize to max 1200px width
- **Oversized/wrong format photos:** reject with clear message before upload
- **Empty timeline:** warm prompt — "Add your first memory together"
- **Subscription disconnect:** fall back to polling on page focus
- **Optimistic UI:** memory appears immediately on submit, confirmed on server response

## Security

- Row-level security on all tables with explicit policies (see RLS section above)
- `get_my_couple_id()` helper function for consistent couple scoping
- Photos in private Supabase Storage bucket, signed URLs with 1-hour TTL
- Auth state managed via Supabase session tokens + `@supabase/ssr`
- Max-2-members enforced at both trigger and application level

## Testing Strategy

- **E2E (Playwright):** signup → create couple → invite partner → add memory → see it on timeline
- **Component tests (Vitest + RTL):** memory card, timeline feed, add-memory form
- **No mocked DB tests:** rely on RLS policies validated through E2E

## Explicitly NOT in MVP

- Map view
- Time capsules / future-dated reveals
- Reactions / comments on memories
- Story threads / tagging
- Mood tags / emotional layers
- Social features / sharing outside the couple
- Push notifications
- Analytics / error monitoring (add post-MVP)
