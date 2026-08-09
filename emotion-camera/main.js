import { streamWebCamVideo } from "./js/stream.js";
import { changeFacingMode } from "./js/camera-facing-mode.js";
import { capturePhoto } from "./js/photo-capture.js";
import { initEmotionDetection } from "./js/emotion-detection.js";

// 1. Initialise the webcam video stream
streamWebCamVideo();

// 2. Initialise camera facing mode handler (front/back lens toggles)
changeFacingMode();

// 3. Initialise the emotion sensing face tracking system
const faceDetectionControl = initEmotionDetection();

// 4. Initialise photo capture snapshot handler, passing the current emotion getter
capturePhoto(faceDetectionControl.getCurrentEmotion);
// 5. Register PWA Service Worker for offline and installable support
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("./sw.js")
      .then((reg) => console.log("Service Worker registered successfully:", reg.scope))
      .catch((err) => console.warn("Service Worker registration failed:", err));
  });
}
