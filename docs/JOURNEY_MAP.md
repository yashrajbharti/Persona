# Project Persona — UX Journey Map & Architecture Review (Issue #6)

This document maps the end-to-end user journey across the unified Project Persona experience — from first discovery and sticker pack customization to daily biometric logging, social sharing, and native home screen widgets.

---

## 1. End-to-End User Journey Map

| Stage | User Goal | Key Actions | App Touchpoints | Friction Prevented |
| :--- | :--- | :--- | :--- | :--- |
| **1. Discovery & Sign-In** | Understand Persona quickly and try it without friction | Views `landing/` interactive widget -> opens `persona-daily-web/` -> optionally signs in via Google OAuth or Email/Password | `landing/index.html`, Auth Modal, `PersonaBackend` | Seamless **Local Demo Mode** works immediately with zero account gate; Supabase Auth syncs when ready |
| **2. Explore Sticker Packs** | Browse expressive styles and pick an active pack | Switches to **Stickers -> Gallery** or **Settings -> Sticker Packs** -> caches packs offline -> sets active pack | `Stickers` tab, `Settings` pack manager | Built-in `Persona Classic` (36 PNGs), `Noto Animated`, and `OS System` packs load cleanly offline |
| **3. Personalize via Selfie** | Replace default stickers with personal avatar stickers | Uploads selfie in **AI Studio** (12 transparent PNGs) OR commissions **Studio 12 / Pro 36** in **Custom Request** | `ai-studio.js`, `Stickers/server.py`, Custom Order Tracker | Alpha-matte transparent PNG pipeline eliminates boxy backgrounds; live 4-stage order tracker keeps async commissions transparent |
| **4. Biometric Daily Scan** | Log today's mood in under 3 seconds | Taps prominent **center Camera button** on bottom nav -> holds expression -> taps **Use This Mood** | `BiometricCameraController`, MediaPipe Face Mesh | 10-frame weighted smoothing + 55% hysteresis removes flicker; graceful Demo Scan fallback when camera unavailable |
| **5. Refine & Journal** | Ensure accurate emotion & add personal context | Reviews pre-selected biometric sticker in Logger Modal -> swaps sticker if desired -> writes daily status note -> **Save Entry** | Logger Modal, `daily_logs` table, Mood Calendar | Manual override guarantees emotional accuracy even in low light; past days lock cleanly as read-only summaries |
| **6. Social Sharing & Widget** | Feel connected to close friends from the home screen | Searches `@username` -> sends/accepts friend request -> clicks **Pin to Widget** -> adds Android home screen widget | `Social` tab, `friendships` RLS, `WidgetProvider.java` | Strict Supabase RLS (`status = 'accepted'`) protects privacy; Android `AlarmManager` rolls the widget forward automatically at **12:00 AM local time** |

---

## 2. System Interaction Sequence

```mermaid
sequenceDiagram
    actor User
    participant App as Unified Persona App
    participant Cam as Biometric Camera (MediaPipe)
    participant AI as Transparent Sticker Pipeline
    participant DB as Supabase (Auth + RLS DB)
    participant Widget as Android Home Widget

    User->>App: Open App & check Sticker Packs
    opt Personalize Avatar Pack
        User->>AI: Upload selfie + select 12 emotions
        AI-->>App: Transparent alpha PNG pack
        App->>DB: Save sticker_packs & stickers
    end
    User->>Cam: Tap Center Camera Button
    Cam->>Cam: 468 FaceMesh landmarks + 10-frame smoothing
    Cam-->>App: Detected emotion + confidence
    App-->>User: Pre-filled Mood Logger Modal
    User->>App: Confirm/edit sticker + add daily note
    App->>DB: Upsert daily_logs (RLS: owner + accepted friends)
    App->>Widget: WidgetData.saveWidgetData(logs, title, subtitle)
    Note over Widget: AlarmManager triggers at 12:00 AM local time<br/>to shift 7-day trend even if app stays closed
```
