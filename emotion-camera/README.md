# Persona // Emotion Camera

A fullscreen biometric face-tracking emotion camera application for Project Persona.

## Features
- Real-time face tracking using MediaPipe Face Mesh.
- Fullscreen camera viewport with floating HUD controls.
- Camera switching (front/back lens) and photo capture capabilities.
- Live telemetry status and stackable toast notifications.

## Technologies Used
- HTML / CSS / Vanilla JavaScript
- [MediaPipe Face Mesh](https://google.github.io/mediapipe/solutions/face_mesh.html) for biometric tracking

## How to run
This is a static web app. You can serve it using any HTTP server. For example:
```bash
python3 -m http.server 8080
```
Then visit `http://localhost:8080` in your browser.
