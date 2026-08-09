import { toast } from "./toast.js";

export const capturePhoto = (getCurrentEmotion) => {
  const photoButton = document.querySelector(".capture-button");
  if (!photoButton) return;

  photoButton.addEventListener("click", () => {
    photoButton.classList.add("click");
    setTimeout(() => {
      photoButton.classList.remove("click");
    }, 200);

    drawAndSaveSnapshot(getCurrentEmotion());
  });
};

const drawAndSaveSnapshot = async (emotion) => {
  const video = document.getElementById("stream");
  const overlayCanvas = document.getElementById("overlay-canvas");
  
  if (!video) return;

  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;

  const isFront = document.querySelector(".switch-camera-facing-mode")?.dataset.facingMode === "front";

  // Mirror camera if front-facing
  if (isFront) {
    context.translate(canvas.width, 0);
    context.scale(-1, 1);
  }

  // Camera flash animation trigger
  const flash = document.createElement("div");
  flash.className = "camera-flash";
  document.body.appendChild(flash);
  setTimeout(() => flash.remove(), 200);

  // 1. Draw raw video feed frame
  context.drawImage(video, 0, 0, canvas.width, canvas.height);

  // 2. Draw overlay mask coordinates directly under the same context matrix
  if (overlayCanvas) {
    context.drawImage(overlayCanvas, 0, 0, canvas.width, canvas.height);
  }

  try {
    const imageDataUrl = canvas.toDataURL("image/png");
    
    // Save image directly to downloads
    const link = document.createElement("a");
    link.href = imageDataUrl;
    link.download = `persona_capture_${Date.now()}.png`;
    link.click();

    // Show a clean toast notification with the detected emotion
    const emojiMap = {
      happy: "😊 HAPPY",
      sad: "😢 SAD",
      angry: "😠 ANGRY",
      surprised: "😮 SURPRISED",
      neutral: "😐 NEUTRAL",
      love: "🥰 LOVE"
    };

    const statusText = emojiMap[emotion] || "😐 NEUTRAL";
    toast.show(`Photo captured! Detected Emotion: ${statusText}`, emotion, 4000);
  } catch (error) {
    console.error("Snapshot capture failed:", error);
    toast.show("Unable to save photo.", "system", 3000);
  }
};
