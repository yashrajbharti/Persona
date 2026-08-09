---
name: persona-development
description: Core context and styling guidelines for developing the Project Persona unified social emotion platform.
---

# Project Persona Context
Project Persona is a unified social platform where users can log their daily emotions using custom-generated AI avatar sticker packs. The app detects emotions using biometric face-tracking (MediaPipe) and allows users to manually adjust them. These emotions are saved to a central backend (Supabase) and shared with a closed network of friends, allowing loved ones to see each other's moods via a home screen OS widget.

## Architecture & Existing Parts
- The project is a "thick client" native app built with **Capacitor** using Vanilla HTML/CSS/JS (no heavy frontend frameworks like React).
- `persona-daily-web` and `stickers-web` contain the core UI components that are being merged into a single app interface.
- Data sync and backend operations should use **Supabase**.

## Styling Guidelines (Shadcn UI Style)
- Maintain the existing dark mode aesthetic.
- Use CSS variables for theming (e.g., `--background`, `--foreground`, `--card`, `--border`, `--accent`).
- UI elements should resemble Shadcn UI components: clean lines, rounded corners (`--radius`), subtle borders, and smooth transitions.
- Do NOT introduce generic bright colors or default browser styling. Use the established color palette.
- Keep the user interface minimalist, premium, and dynamic with micro-animations.
