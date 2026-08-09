# Project Persona

Project Persona is a collection of apps focused on emotion tracking, avatar building, and digital self-expression. 

## The Vision
The final goal of this project is to connect all these individual components into **a simple, unified app where you can build your own AI avatar sticker pack of emotions.** 

Using biometric face-tracking through your device's camera, the app will automatically detect your current emotion and update your daily status with your personalized AI avatar sticker. For the best accuracy, you will also be able to manually edit and adjust your logged emotion before saving it to your calendar.

## Repository Structure

The project is currently broken down into the following modules:

- **`emotion-camera/`**
  A web-based fullscreen biometric face-tracking camera using MediaPipe to detect emotions.

- **`stickers-web/`**
  A web-based gallery for emotion stickers, allowing you to browse, search, copy, and download different sticker packs.

- **`Stickers/`**
  The native Android Capacitor wrapper for the `stickers-web` gallery app.

- **`persona-daily-web/`**
  A web-based minimalist calendar and home screen widget interface for logging your daily emotional status using stickers.

- **`persona-daily/`**
  The native Android Capacitor wrapper for the `persona-daily-web` logger app.

## Setup
Each sub-project operates independently. Web apps can be served via a simple HTTP server, while the Capacitor apps (`Stickers` and `persona-daily`) require `npm install` and `npx cap sync` to run via Android Studio. Please see the `README.md` inside each respective directory for specific instructions.
