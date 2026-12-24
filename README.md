# Project Persona

Project Persona is a unified dark-mode Shadcn emotion-tracking platform for **biometric mood logging, transparent AI avatar sticker generation, social friend mood widgets, and custom avatar packs.**

## The Vision

Connect biometric camera detection, personalized transparent AI sticker packs, and live social widgets into a single minimalist workflow:

1. **Open the unified app** (`persona-daily-web/` / `persona-daily/` Android Capacitor).
2. **Browse, download, or generate sticker packs** — upload a selfie in AI Studio for a 12-emotion transparent PNG pack or commission an artist-finished Custom Pack.
3. **Tap the center camera button** to scan your expression with stabilized MediaPipe Face Mesh tracking.
4. **Edit your emotion & add a daily note** before saving to your calendar & Supabase cloud sync.
5. **Pin your mood — or a confirmed friend's mood — to your Home Screen Widget**, which rolls over automatically at **12:00 AM local time**.

---

## UML Use Case & User Flow Diagram

> See also the full stage-by-stage UX blueprint in [`docs/JOURNEY_MAP.md`](docs/JOURNEY_MAP.md).

```mermaid
flowchart LR
    User(["Persona User"])

    subgraph App["Unified Project Persona App"]
        UC1["Open App & Sign In\n(Google OAuth / Email)"]
        UC2["Check & Switch Sticker Packs\n(Download / Cache Locally)"]
        UC3["Upload Selfie to Change Pack\n(12-Emotion Transparent AI Studio\nor Paid Custom Request)"]
        UC4["Tap Center Camera Button\n(Biometric MediaPipe Emotion Scan)"]
        UC5["Edit Detected Emotion\n& Add Daily Status Note"]
        UC6["Connect Friends & Accept Requests\n(Supabase RLS Protected)"]
        UC7["Add Home Screen Widget\n(Own Mood or Friend's Mood,\nAuto-Updates at 12:00 AM Local)"]
    end

    User --> UC1
    UC1 --> UC2
    UC2 --> UC3
    UC3 --> UC4
    UC1 --> UC4
    UC4 --> UC5
    UC5 --> UC7
    UC1 --> UC6
    UC6 --> UC7
```

---

## Repository Structure

- **`persona-daily-web/`** — **Unified Web Application** (Vanilla HTML/CSS/JS, dark-mode Shadcn UI):
  - Unified Bottom Navigation Bar (`Daily`, `Stickers`, center **Biometric Camera FAB**, `Social`, `Settings`).
  - Enhanced MediaPipe Face Mesh tracker with 10-frame hysteresis smoothing (`js/biometric-camera.js`).
  - Advanced AI Sticker Studio with img2img selfie upload, 12-emotion transparent PNG pipeline (`js/ai-studio.js`), and Paid Custom Emoji Request order tracker.
  - Multiple Sticker Pack Manager (`Persona Classic`, `Noto Animated`, `OS System`, custom AI packs).
  - Supabase Auth (Google OAuth + Email/Password), Cloud Sync, Social Friend Requests, and Widget Target Config (`js/supabase-service.js`) with seamless Local Demo Mode.
  - Automatic 12:00 AM local-time midnight rollover & Capacitor native widget sync.
- **`persona-daily/`** — Native Android Capacitor wrapper synced with `persona-daily-web/`, including `WidgetProvider.java` with exact `AlarmManager` **12:00 AM local midnight auto-update**, boot/date/timezone receivers, and friend widget header support.
- **`Stickers/`** — Transparent PNG AI sticker generation backend (`server.py` with Photoroom / remove.bg / `rembg` / alpha-matte background removal + `Dockerfile` + Capacitor gallery wrapper).
- **`supabase/`** — Complete PostgreSQL schema & Row Level Security policies (`schema.sql`, `README.md`) covering `profiles`, `friendships`, `sticker_packs`, `stickers`, `daily_logs`, and `custom_emoji_requests`.
- **`friendship-demo/`** — Standalone dark-mode Shadcn proof-of-concept sandbox verifying Supabase Auth, user search, `friendships` table CRUD, and RLS (`status = 'accepted'`) enforcement.
- **`landing/`** — Responsive dark-mode Shadcn marketing landing page showcasing the biometric logger, interactive OS widget preview, and Custom Avatar Sticker Pack upsell tiers.
- **`docs/JOURNEY_MAP.md`** — Comprehensive UX journey map and interaction architecture review.
- **`emotion-camera/`** & **`stickers-web/`** — Original standalone prototype modules preserved for reference.

---

## Quick Start

Serve the repository root locally:

```bash
python3 -m http.server 4174
```

Then open:
- **Unified Persona App:** `http://localhost:4174/persona-daily-web/`
- **Marketing Landing Page:** `http://localhost:4174/landing/`
- **Standalone Friendship Sandbox:** `http://localhost:4174/friendship-demo/`

### Optional Cloud & Backend Setup

1. **Supabase Cloud Sync:** Execute [`supabase/schema.sql`](supabase/schema.sql) in your Supabase SQL Editor, then paste your Project URL and Anon Key in **Settings -> Supabase Cloud Sync**.
2. **Transparent AI Backend:** Run `python3 Stickers/server.py` (optionally setting `PHOTOROOM_API_KEY` or `REMOVE_BG_API_KEY`) to enable server-side background removal at `http://localhost:8081/api/generate`.
3. **Android Build:** Inside `persona-daily/`, run `npm install && npx cap sync android` and open in Android Studio.
