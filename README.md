# IPS / DIMTS
Privacy-first, community-powered emergency response platform. Next.js frontend, Supabase backend
(called directly from the browser; Row Level Security decides what each user can see).

## Run
1. `.env.local` with `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` (same two values on Vercel).
2. `pnpm install` then `pnpm dev`. Phones need the HTTPS (Vercel) URL for GPS and microphone.
3. Database: `supabase/migrations/*.sql`, already applied to the project. Run in order on a fresh project.

## Where things are
- `lib/supabase.ts`: client. `lib/sync.ts`: loads the signed-in user's data into the local store (`lib/mock-db.ts`).
- `lib/auth.ts`: email + password sign-up/login; partner = account with `profiles.role = 'partner'`.
- `lib/alerts.ts`: SOS alert, expanding radius (`WAVE_MS`), live location, acceptances, "I'm safe".
- `lib/community.ts`: helper availability, nearby alerts within the radius, accept.
- `lib/recordings.ts`: audio, uploaded to the private `recordings` bucket with a SHA-256 hash.

Demo partner login: `partner@dimts.demo` / `partner123`.
