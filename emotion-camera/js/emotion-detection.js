import { toast } from "./toast.js";

// Helper function to calculate 3D distance between two landmarks
const getDistance = (p1, p2) => {
  return Math.sqrt(
    Math.pow(p1.x - p2.x, 2) +
    Math.pow(p1.y - p2.y, 2) +
    Math.pow(p1.z - p2.z, 2)
  );
};

export const initEmotionDetection = () => {
  const video = document.getElementById("stream");
  const canvas = document.getElementById("overlay-canvas");
  const canvasCtx = canvas.getContext("2d");

  let faceMesh = null;
  let isDetectionActive = false;
  let autoSenseInterval = null;
  let currentEmotion = "neutral";
  let lastToastEmotion = "";

  const trackingStatus = document.getElementById("hud-tracking-status");

  // Initialize MediaPipe Face Mesh
  const initMediaPipe = () => {
    faceMesh = new FaceMesh({
      locateFile: (file) => {
        return `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh@0.4/${file}`;
      },
    });

    faceMesh.setOptions({
      maxNumFaces: 1,
      refineLandmarks: true,
      minDetectionConfidence: 0.5,
      minTrackingConfidence: 0.5,
    });

    faceMesh.onResults(onResults);
    isDetectionActive = true;
    
    if (trackingStatus) {
      trackingStatus.textContent = "SYSTEM ACTIVE";
      trackingStatus.classList.remove("text-yellow-500");
      trackingStatus.classList.add("text-emerald-400");
    }
    toast.show("Face mesh tracking system initialized.", "system", 2000);
  };

  // Classify emotion using simple, robust thresholds to avoid "sticky" or overlapping emotions
  const classifyEmotion = (landmarks) => {
    const faceWidth = getDistance(landmarks[234], landmarks[454]);
    const faceHeight = getDistance(landmarks[10], landmarks[152]);

    if (faceWidth === 0 || faceHeight === 0) {
      return "neutral";
    }

    // Mouth dimensions
    const mouthWidth = getDistance(landmarks[61], landmarks[291]);
    const mouthHeight = getDistance(landmarks[13], landmarks[14]);
    const mouthOpenRatio = mouthHeight / faceHeight;

    // Smile offset: corners vs lip centers (positive = smile, negative = frown)
    const midCornersY = (landmarks[61].y + landmarks[291].y) / 2;
    const midLipsY = (landmarks[13].y + landmarks[14].y) / 2;
    const smileScore = midLipsY - midCornersY;
    const normalizedSmile = smileScore / faceHeight;

    // Eyebrows distance (furrowing)
    const browDist = getDistance(landmarks[107], landmarks[336]);
    const normalizedBrowDist = browDist / faceWidth;

    // Inner eyebrow height (raise/drop)
    const leftInnerBrowHeight = getDistance(landmarks[107], landmarks[133]);
    const rightInnerBrowHeight = getDistance(landmarks[336], landmarks[362]);
    const avgInnerBrowHeight = (leftInnerBrowHeight + rightInnerBrowHeight) / 2;
    const normalizedBrowHeight = avgInnerBrowHeight / faceHeight;

    // Eyes height (winking detection)
    const leftEyeHeight = getDistance(landmarks[159], landmarks[145]);
    const rightEyeHeight = getDistance(landmarks[386], landmarks[374]);
    const normalizedLeftEyeHeight = leftEyeHeight / faceHeight;
    const normalizedRightEyeHeight = rightEyeHeight / faceHeight;
    const eyeDiff = Math.abs(normalizedLeftEyeHeight - normalizedRightEyeHeight);

    // Threshold classification
    // 1. Love: Kissy Face (narrow mouth width) OR Winking (one eye open, one eye closed, with slight smile)
    const mouthWidthRatio = mouthWidth / faceWidth;
    const isKissy = (mouthWidthRatio < 0.22 && mouthHeight / faceHeight > 0.005);
    const isWink = (eyeDiff > 0.016 && Math.max(normalizedLeftEyeHeight, normalizedRightEyeHeight) > 0.024 && Math.min(normalizedLeftEyeHeight, normalizedRightEyeHeight) < 0.014);

    if (isKissy || isWink) {
      return "love";
    }
    // 2. Surprise: Mouth wide open AND eyebrows raised
    else if (mouthOpenRatio > 0.045 && normalizedBrowHeight > 0.125) {
      return "surprised";
    }
    // 3. Happy: Clear smile (lifted corners)
    else if (normalizedSmile > 0.011) {
      return "happy";
    }
    // 4. Angry: Eyebrows squeezed tight (furrowed) AND not smiling
    else if (normalizedBrowDist < 0.195 && normalizedSmile < 0.006) {
      return "angry";
    }
    // 5. Sad: Clear frown (drooping corners)
    else if (normalizedSmile < -0.003) {
      return "sad";
    }
    
    return "neutral";
  };

  // Draw simple clean white face mask overlay
  const drawOverlayGraphics = (landmarks) => {
    const w = canvas.width;
    const h = canvas.height;

    const COLOR_LINE = "rgba(255, 255, 255, 0.55)"; 
    const COLOR_DOTS = "rgba(255, 255, 255, 0.85)";

    // Outer face boundary contour
    const contourIndices = [
      10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378,
      400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21,
      54, 103, 67, 109
    ];

    canvasCtx.beginPath();
    contourIndices.forEach((idx, i) => {
      const pt = landmarks[idx];
      if (i === 0) canvasCtx.moveTo(pt.x * w, pt.y * h);
      else canvasCtx.lineTo(pt.x * w, pt.y * h);
    });
    canvasCtx.closePath();
    canvasCtx.strokeStyle = COLOR_LINE;
    canvasCtx.lineWidth = 1.2;
    canvasCtx.stroke();

    // Helper to draw connecting line
    const drawIndicesLine = (indices) => {
      canvasCtx.beginPath();
      indices.forEach((idx, i) => {
        const pt = landmarks[idx];
        if (i === 0) canvasCtx.moveTo(pt.x * w, pt.y * h);
        else canvasCtx.lineTo(pt.x * w, pt.y * h);
      });
      canvasCtx.strokeStyle = COLOR_LINE;
      canvasCtx.lineWidth = 1.2;
      canvasCtx.stroke();
    };

    // Eyebrows
    drawIndicesLine([70, 63, 105, 66, 107]);
    drawIndicesLine([336, 296, 334, 293, 300]);

    // Eyes
    const drawEyeRing = (indices) => {
      canvasCtx.beginPath();
      indices.forEach((idx, i) => {
        const pt = landmarks[idx];
        if (i === 0) canvasCtx.moveTo(pt.x * w, pt.y * h);
        else canvasCtx.lineTo(pt.x * w, pt.y * h);
      });
      canvasCtx.closePath();
      canvasCtx.strokeStyle = COLOR_LINE;
      canvasCtx.lineWidth = 1;
      canvasCtx.stroke();
    };
    drawEyeRing([33, 160, 158, 133, 153, 144]);
    drawEyeRing([362, 385, 387, 263, 373, 380]);

    // Mouth
    drawIndicesLine([61, 185, 40, 39, 37, 0, 267, 269, 270, 291, 375, 321, 405, 314, 17, 84, 181, 91, 61]);

    // Key tracking dots
    const trackingPoints = [33, 263, 107, 336, 61, 291, 13, 14, 4, 152];
    trackingPoints.forEach((idx) => {
      const pt = landmarks[idx];
      canvasCtx.beginPath();
      canvasCtx.arc(pt.x * w, pt.y * h, 2.5, 0, 2 * Math.PI);
      canvasCtx.fillStyle = COLOR_DOTS;
      canvasCtx.fill();
    });
  };

  function onResults(results) {
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvasCtx.clearRect(0, 0, canvas.width, canvas.height);

    if (results.multiFaceLandmarks && results.multiFaceLandmarks.length > 0) {
      const landmarks = results.multiFaceLandmarks[0];
      
      drawOverlayGraphics(landmarks);
      currentEmotion = classifyEmotion(landmarks);

      if (trackingStatus) {
        trackingStatus.textContent = `SYSTEM LOCK // ${currentEmotion.toUpperCase()}`;
        trackingStatus.classList.remove("text-yellow-500");
        trackingStatus.classList.add("text-emerald-400");
      }
    } else {
      currentEmotion = "neutral";
      if (trackingStatus) {
        trackingStatus.textContent = "SEARCHING FOR FACE...";
        trackingStatus.classList.remove("text-emerald-400");
        trackingStatus.classList.add("text-yellow-500");
      }
    }
  }

  const detectFaces = async () => {
    if (!isDetectionActive || !faceMesh) return;

    if (video.readyState >= video.HAVE_ENOUGH_DATA) {
      try {
        await faceMesh.send({ image: video });
      } catch (error) {
        console.debug("Frame skipped:", error);
      }
    }
    requestAnimationFrame(detectFaces);
  };

  const startDetection = () => {
    if (video.readyState >= 2) {
      initMediaPipe();
      detectFaces();
    } else {
      video.addEventListener("loadeddata", () => {
        initMediaPipe();
        detectFaces();
      });
    }
  };

  setTimeout(startDetection, 1000);

  const getToastMessage = (mood) => {
    switch (mood) {
      case "happy": return "You look happy! Keep smiling!";
      case "sad": return "You look sad. Keep your chin up!";
      case "angry": return "You look angry. Take a deep breath.";
      case "surprised": return "You look surprised! What happened?";
      case "love": return "Feeling the love! 🥰";
      default: return "You feel neutral.";
    }
  };

  return {
    getCurrentEmotion: () => currentEmotion,
    stop: () => {
      isDetectionActive = false;
      if (faceMesh) {
        faceMesh.close();
      }
      if (autoSenseInterval) {
        clearInterval(autoSenseInterval);
      }
    },
    toggleAutoSense: (enable) => {
      if (autoSenseInterval) {
        clearInterval(autoSenseInterval);
        autoSenseInterval = null;
      }

      if (enable) {
        toast.show("Auto-Sense mode enabled.", "system", 2000);
        
        // Initial immediately
        const videoText = trackingStatus ? trackingStatus.textContent : "";
        if (videoText.includes("SYSTEM LOCK")) {
          toast.show(getToastMessage(currentEmotion), currentEmotion, 3000);
        }

        autoSenseInterval = setInterval(() => {
          const videoText = trackingStatus ? trackingStatus.textContent : "";
          if (videoText.includes("SYSTEM LOCK")) {
            toast.show(getToastMessage(currentEmotion), currentEmotion, 3000);
          } else {
            toast.show("Auto-Sense: Face not in frame.", "system", 1500);
          }
        }, 5000);
      } else {
        toast.show("Auto-Sense mode disabled.", "system", 2000);
      }
    }
  };
};
