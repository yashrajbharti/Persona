/**
 * Webcam streaming utility
 * Configures full-screen user media and camera mirroring constraints.
 */
export const streamWebCamVideo = (isFrontCamera = true) => {
  const video = document.getElementById("stream");
  if (!video) return Promise.reject("Stream element not found");

  const constraints = {
    video: {
      facingMode: isFrontCamera ? "user" : "environment",
      width: { ideal: 1920 },
      height: { ideal: 1080 }
    },
    audio: false
  };

  // Stop any existing tracks on active stream
  if (video.srcObject) {
    video.srcObject.getTracks().forEach((track) => track.stop());
  }

  return window.navigator.mediaDevices
    .getUserMedia(constraints)
    .then((stream) => {
      video.srcObject = stream;
      video.onloadedmetadata = () => {
        const canvas = document.getElementById("overlay-canvas");
        if (isFrontCamera) {
          video.classList.add("flip");
          if (canvas) canvas.classList.add("flip");
        } else {
          video.classList.remove("flip");
          if (canvas) canvas.classList.remove("flip");
        }
        video.play().catch(err => console.error("Video play error:", err));
      };
      return stream;
    })
    .catch((error) => {
      console.error("Camera access blocked:", error);
      alert("Please allow camera permissions to start the Persona face tracker.");
    });
};
