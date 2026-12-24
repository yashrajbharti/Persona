# Project Persona — Supabase Setup

## 1. Create a Supabase Project
1. Create a free project at https://supabase.com.
2. Open **SQL Editor** and run [`schema.sql`](./schema.sql).
3. Under **Authentication → Providers**, enable:
   - **Email** (username/email + password login)
   - **Google** (Google OAuth login, with your web/Capacitor redirect URL)

## 2. Connect the Frontend
You can configure Supabase in either of two ways:
- **In-app Settings (`persona-daily-web` → Settings → Cloud Sync)** or **Friendship Demo (`friendship-demo`)**: enter your `Project URL` and `Anon Key` directly in the UI.
- Or pre-populate `window.PERSONA_SUPABASE_CONFIG = { url: "...", anonKey: "..." }`.

When no Supabase keys are configured, both apps run seamlessly in **Local Demo Mode** so every flow can be explored offline.
