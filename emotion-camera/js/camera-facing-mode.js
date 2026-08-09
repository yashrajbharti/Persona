import { streamWebCamVideo } from "./stream.js";

export const changeFacingMode = () => {
  let isFrontCamera = true;
  const facingModeButton = document.querySelector(".switch-camera-facing-mode");
  
  if (!facingModeButton) return;

  facingModeButton.addEventListener("click", () => {
    // Add quick rotating effect to switch icon
    const rotateGroup = facingModeButton.querySelector(".rotate");
    if (rotateGroup) {
      rotateGroup.classList.add("rotating");
      setTimeout(() => {
        rotateGroup.classList.remove("rotating");
      }, 1000);
    }
    
    // Toggle state
    isFrontCamera = !isFrontCamera;
    
    // Re-stream with new mode
    streamWebCamVideo(isFrontCamera);
    facingModeButton.dataset.facingMode = isFrontCamera ? "front" : "back";
  });
};
