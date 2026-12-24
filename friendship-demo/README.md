# Standalone Supabase Friendship Demo (Issues #13 & #14)

An isolated HTML/CSS/JS sandbox for testing Project Persona's social friendship workflow and dark-mode Shadcn UI before/alongside the main unified app.

## What It Verifies

1. **Authentication** — Sign up / Log in with Email & Password (live Supabase Auth or zero-config Local Sandbox Mode).
2. **User Search** — Find users by username or email.
3. **`friendships` Table Flow** — Send `pending` friend requests, accept (`status = 'accepted'`) or decline (`status = 'declined'`) incoming requests, cancel outgoing requests, and remove confirmed friends.
4. **Row Level Security (RLS)** — Verifies that private `daily_logs` are readable only when `status = 'accepted'` (`200 Allowed` vs `403 RLS Blocked`).
5. **Dark-Mode Shadcn UI** — Pure CSS dark theme (`#09090b` / `#0d0d10` / `#27272a` / `#fafafa`) with primary solid white **Accept** actions, outline **Decline** & **Search** buttons, crisp focus rings, and distinct card sections for Pending Requests and Confirmed Friends.

## Running Locally

Serve the repository root with any static HTTP server:

```bash
python3 -m http.server 4174
```

Then open `http://localhost:4174/friendship-demo/`.
- **Zero-config test:** Use the `@maya` / `@alex` / `@jordan` switcher at the top to send requests as one user and accept them as another.
- **Live Supabase test:** Apply [`../supabase/schema.sql`](../supabase/schema.sql) to your Supabase project and paste your Project URL and Anon Key into the **Live Supabase Project** bar.
