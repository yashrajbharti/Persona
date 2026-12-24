# Project Persona

[![License: MIT](https://img.shields.io/badge/License-MIT-fafafa.svg?style=flat-square&labelColor=18181b)](LICENSE)
[![GitHub Pages](https://img.shields.io/badge/Demo-GitHub%20Pages-34d399.svg?style=flat-square&labelColor=18181b)](https://yashrajbharti.github.io/Persona/)

Project Persona is a unified dark-mode Shadcn emotion-tracking platform for **biometric mood logging, transparent AI avatar sticker generation, social friend mood widgets, and custom avatar packs.**

---

## Live Demo (GitHub Pages)

Once GitHub Pages is enabled on `main` (`Settings -> Pages -> Branch: main / (root)`):

| Surface | URL |
| :--- | :--- |
| **Marketing Landing Page** | https://yashrajbharti.github.io/Persona/ |
| **Unified Persona App** | https://yashrajbharti.github.io/Persona/persona-daily-web/ |
| **Standalone Friendship Sandbox** | https://yashrajbharti.github.io/Persona/friendship-demo/ |

---

## Screenshots

### Marketing Landing Page & Live Widget Preview

<p align="center">
  <img src="docs/screenshots/landing-hero.png" alt="Persona Marketing Landing Page" width="460" />
</p>

### Core App Features

| Daily Mood Calendar, OS Widget & Unified Nav | 12-Emotion Transparent PNG AI Sticker Studio |
| :---: | :---: |
| <img src="docs/screenshots/daily-calendar-widget.png" alt="Daily Mood Calendar and OS Widget Preview" width="400" /> | <img src="docs/screenshots/ai-sticker-studio.png" alt="AI Sticker Studio Transparent PNG Pack" width="400" /> |
| **Friends' Daily Moods & Widget Pinning** | **Standalone Supabase Friendship & RLS Sandbox** |
| <img src="docs/screenshots/social-friends.png" alt="Social Friends Daily Moods" width="400" /> | <img src="docs/screenshots/friendship-sandbox.png" alt="Standalone Supabase Friendship Demo with RLS Verifier" width="400" /> |

---

## The Vision

Connect biometric camera detection, personalized transparent AI sticker packs, and live social widgets into a single minimalist workflow:

1. **Open the unified app** (`persona-daily-web/` or `persona-daily/` Android Capacitor).
2. **Browse, download, or generate sticker packs** — upload a selfie in AI Studio for a 12-emotion transparent PNG pack or commission an artist-finished Custom Pack.
3. **Tap the center camera button** to scan your expression with stabilized MediaPipe Face Mesh tracking.
4. **Edit your emotion & add a daily note** before saving to your calendar and Supabase cloud sync.
5. **Pin your mood — or a confirmed friend's mood — to your Home Screen Widget**, which rolls over automatically at **12:00 AM local time**.

---

## UML Use Case & User Flow Diagram

> See also the full stage-by-stage UX blueprint in [`docs/JOURNEY_MAP.md`](docs/JOURNEY_MAP.md).

```mermaid
flowchart LR
    User(["Persona User"])

    subgraph App["Unified Project Persona App"]
        UC1["Open App & Sign In<br/>(Google OAuth / Email)"]
        UC2["Check & Switch Sticker Packs<br/>(Download / Cache Locally)"]
        UC3["Upload Selfie to Change Pack<br/>(12-Emotion AI Studio or Custom Request)"]
        UC4["Tap Center Camera Button<br/>(Biometric MediaPipe Emotion Scan)"]
        UC5["Edit Detected Emotion<br/>& Add Daily Status Note"]
        UC6["Connect Friends & Accept Requests<br/>(Supabase RLS Protected)"]
        UC7["Add Home Screen Widget<br/>(Own or Friend's Mood · 12 AM Rollover)"]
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

| Path | Description |
| :--- | :--- |
| [`index.html`](index.html) | GitHub Pages root entrypoint (Marketing Landing Page with live interactive widget showcase) |
| [`persona-daily-web/`](persona-daily-web/) | **Unified Web App** (Vanilla HTML/CSS/JS, dark-mode Shadcn UI): bottom nav + center biometric camera FAB, stabilized MediaPipe tracker, 12-emotion transparent AI Studio, Custom Emoji Request tracker, multi-pack Settings manager, Supabase Auth & Social Friends |
| [`persona-daily/`](persona-daily/) | Native Android Capacitor wrapper synced with `persona-daily-web/`, including `WidgetProvider.java` with exact `AlarmManager` **12:00 AM local midnight auto-update** |
| [`Stickers/`](Stickers/) | Transparent PNG AI sticker generation backend (`server.py` with Photoroom / remove.bg / `rembg` / Pillow alpha-matte pipeline + `Dockerfile` + Capacitor wrapper) |
| [`supabase/`](supabase/) | PostgreSQL schema & Row Level Security policies (`schema.sql`, `README.md`) for `profiles`, `friendships`, `sticker_packs`, `stickers`, `daily_logs`, and `custom_emoji_requests` |
| [`friendship-demo/`](friendship-demo/) | Standalone dark-mode Shadcn sandbox verifying Supabase Auth, user search, `friendships` CRUD, and RLS (`status = 'accepted'`) enforcement |
| [`landing/`](landing/) | Shared styles & interactive widget preview script powering root `index.html` and `landing/index.html` |
| [`docs/JOURNEY_MAP.md`](docs/JOURNEY_MAP.md) | Comprehensive UX journey map and sequence architecture review |
| [`emotion-camera/`](emotion-camera/) & [`stickers-web/`](stickers-web/) | Original standalone prototype modules preserved for reference |
| [`LICENSE`](LICENSE) | MIT License |

---

## Quick Start

Serve the repository root locally:

```bash
python3 -m http.server 4174
```

Then open:
- **Root Landing Page (GitHub Pages view):** `http://localhost:4174/`
- **Unified Persona App:** `http://localhost:4174/persona-daily-web/`
- **Standalone Friendship Sandbox:** `http://localhost:4174/friendship-demo/`

### Optional Cloud & Backend Setup

1. **Supabase Cloud Sync:** Run [`supabase/schema.sql`](supabase/schema.sql) in your Supabase SQL Editor, then paste your Project URL and Anon Key under **Settings -> Supabase Cloud Sync**.
2. **Transparent AI Backend:** Run `python3 Stickers/server.py` (optionally setting `PHOTOROOM_API_KEY` or `REMOVE_BG_API_KEY`) to serve `/api/generate` on `http://localhost:8081`.
3. **Android Build:** Inside `persona-daily/`, run `npm install && npx cap sync android` and open in Android Studio.

---

## License

This project is licensed under the **MIT License** — see the [`LICENSE`](LICENSE) file for details.
