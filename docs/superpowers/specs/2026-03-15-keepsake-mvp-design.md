# Keepsake MVP — Design Spec

A mobile-first web app for couples to preserve and annotate shared memories on a real-time timeline.

**Target audience:** Couples (product, not personal project). MVP validates the core experience before expanding to maps, capsules, and story threads.

## Tech Stack

- **Frontend:** Next.js (App Router), React, Tailwind CSS, PWA
- **Backend:** Supabase (Auth, Postgres, Storage, Realtime)
- **Deployment:** Vercel (frontend) + Supabase (backend), both free tier
- **Testing:** Playwright (E2E), Vitest + React Testing Library (components)

## Data Model

Four tables in Supabase Postgres:

### users
Managed by Supabase Auth. Fields: id, email, name, avatar_url.

### couples
| Column     | Type      | Notes                        |
|------------|-----------|------------------------------|
| id         | uuid (PK) | Default gen_random_uuid()    |
| invite_code| text      | Unique, 8-char alphanumeric  |
| created_at | timestamptz | Default now()              |

### couple_members
| Column     | Type      | Notes                        |
|------------|-----------|------------------------------|
| id         | uuid (PK) | Default gen_random_uuid()    |
| couple_id  | uuid (FK) | References couples.id        |
| user_id    | uuid (FK) | References auth.users.id     |
| role       | text      | 'creator' or 'partner'       |
| joined_at  | timestamptz | Default now()              |

Constraint: max 2 members per couple_id.

### memories
| Column      | Type        | Notes                        |
|-------------|-------------|------------------------------|
| id          | uuid (PK)   | Default gen_random_uuid()    |
| couple_id   | uuid (FK)   | References couples.id        |
| author_id   | uuid (FK)   | References auth.users.id     |
| title       | text        | Required                     |
| description | text        | Optional                     |
| date        | date        | Defaults to today            |
| photo_urls  | text[]      | Array of Supabase Storage URLs |
| created_at  | timestamptz | Default now()                |
| updated_at  | timestamptz | Default now()                |

Row-level security on all tables scoped to the user's couple_id.

## Pairing Flow

1. Partner A signs up (email/password via Supabase Auth)
2. A couple is created automatically with a unique 8-char invite code
3. Partner A shares the invite code with Partner B
4. Partner B signs up and enters the invite code
5. Both are linked to the same couple via couple_members

## Core Features

### Auth
- Email/password signup and login via Supabase Auth
- On first signup, user is prompted to create a new couple (generates invite code) or join one (enter code)

### Shared Timeline
- Reverse-chronological feed of memories
- Each memory card shows: photo (if present), title, description, date, and author
- Real-time via Supabase subscriptions — new memories appear live for the partner

### Add a Memory
- Bottom-sheet style modal (mobile-first)
- Fields: photo upload (optional), title, description, date (defaults to today)
- Photos stored in Supabase Storage, URLs saved in the memories row
- Client-side image resize to max 1200px width before upload

### Memory Detail View
- Tap a card to see full-screen view with prominent photo and text below
- Only the author can edit/delete their own memories

### Profile & Settings
- View invite code (to share with partner)
- See partner's name and avatar
- Logout

## Routes

| Path            | Description                          |
|-----------------|--------------------------------------|
| `/`             | Landing page (marketing, auth links) |
| `/login`        | Login                                |
| `/signup`       | Signup                               |
| `/onboarding`   | Create or join a couple              |
| `/timeline`     | Main shared memory feed              |
| `/memory/[id]`  | Memory detail view                   |
| `/memory/new`   | Add memory form                      |
| `/settings`     | Profile, invite code, logout         |

## UI Direction

- **Mobile-first:** optimized for phone-width viewports, responsive on desktop
- **Bottom navigation bar:** Timeline, Add Memory, Settings (thumb-friendly)
- **Cards-based timeline:** generous photo space
- **Color palette:** warm and intimate (soft pinks, ambers, creams)
- **Typography:** clean, plenty of whitespace

## Architecture

- **Next.js App Router:** server components for initial loads, client components for interactive pieces (real-time feed, forms)
- **Supabase client-side SDK:** real-time subscriptions and auth state
- **Supabase Storage:** private `memories` bucket, photos served via signed URLs with expiry
- **PWA:** manifest + service worker for home screen install, basic offline shell

## Error Handling & Edge Cases

- **Invalid/expired invite code:** clear error, prompt to retry or create new couple
- **Couple full (2 members):** reject join with friendly message
- **One couple per user:** block creation of second couple
- **Photo upload failure:** show retry, save memory text without photo
- **Large photos:** client-side resize to max 1200px width
- **Empty timeline:** warm prompt — "Add your first memory together"
- **Subscription disconnect:** fall back to polling on page focus
- **Optimistic UI:** memory appears immediately on submit, confirmed on server response

## Security

- Row-level security on all tables — no cross-couple data leakage
- Photos in private Supabase Storage bucket with signed URLs
- Auth state managed via Supabase session tokens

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
