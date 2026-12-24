// Enhanced Biometric Face-Tracking Emotion Scanner (Issue #2)
// Uses MediaPipe Face Mesh with multi-frame rolling-window smoothing + hysteresis confidence
// plus graceful simulated scan fallback when no camera device is present.

import { BIOMETRIC_TO_STICKER } from "./stickers-catalog.js";

const getDistance = (p1, p2) =>
  Math.hypot(p1.x - p2.x, p1.y - p2.y, (p1.z || 0) - (p2.z || 0));

/**
 * Pure geometric classifier returning { emotion, confidence } from 468 MediaPipe FaceMesh landmarks.
 */
export function classifyLandmarks(landmarks) {
  if (!landmarks || landmarks.length < 455) {
    return { emotion: "neutral", confidence: 0.5 };
  }

  const faceWidth = getDistance(landmarks[234], landmarks[454]);
  const faceHeight = getDistance(landmarks[10], landmarks[152]);
  if (faceWidth === 0 || faceHeight === 0) {
    return { emotion: "neutral", confidence: 0.5 };
  }

  const mouthWidth = getDistance(landmarks[61], landmarks[291]);
  const mouthHeight = getDistance(landmarks[13], landmarks[14]);
  const mouthOpenRatio = mouthHeight / faceHeight;
  const mouthWidthRatio = mouthWidth / faceWidth;

  const midCornersY = (landmarks[61].y + landmarks[291].y) / 2;
  const midLipsY = (landmarks[13].y + landmarks[14].y) / 2;
  const normalizedSmile = (midLipsY - midCornersY) / faceHeight;

  const browDist = getDistance(landmarks[107], landmarks[336]) / faceWidth;
  const avgInnerBrowHeight =
    (getDistance(landmarks[107], landmarks[133]) + getDistance(landmarks[336], landmarks[362])) /
    (2 * faceHeight);

  const leftEye = getDistance(landmarks[159], landmarks[145]) / faceHeight;
  const rightEye = getDistance(landmarks[386], landmarks[374]) / faceHeight;
  const eyeDiff = Math.abs(leftEye - rightEye);

  const isKissy = mouthWidthRatio < 0.22 && mouthOpenRatio > 0.005;
  const isWink =
    eyeDiff > 0.016 &&
    Math.max(leftEye, rightEye) > 0.024 &&
    Math.min(leftEye, rightEye) < 0.014;

  if (isKissy) {
    return { emotion: "love", confidence: Math.min(0.98, 0.78 + (0.24 - mouthWidthRatio) * 2) };
  }
  if (isWink) {
    return { emotion: "winking", confidence: Math.min(0.96, 0.76 + eyeDiff * 8) };
  }
  if (mouthOpenRatio > 0.045 && avgInnerBrowHeight > 0.122) {
    return { emotion: "surprised", confidence: Math.min(0.98, 0.72 + mouthOpenRatio * 3.5) };
  }
  if (normalizedSmile > 0.01) {
    return { emotion: "happy", confidence: Math.min(0.99, 0.72 + normalizedSmile * 14) };
  }
  if (browDist < 0.195 && normalizedSmile < 0.006) {
    return { emotion: "angry", confidence: Math.min(0.95, 0.7 + (0.205 - browDist) * 8) };
  }
  if (normalizedSmile < -0.003) {
    return { emotion: "sad", confidence: Math.min(0.94, 0.68 + Math.abs(normalizedSmile) * 14) };
  }

  return { emotion: "neutral", confidence: 0.84 };
}

/**
 * Rolling-window smoother with hysteresis so real-time tracking stays rock-steady without flicker.
 */
export class EmotionSmoother {
  constructor(windowSize = 10) {
    this.windowSize = windowSize;
    this.history = [];
    this.stableEmotion = "neutral";
    this.stableConfidence = 0.84;
  }

  reset() {
    this.history = [];
    this.stableEmotion = "neutral";
    this.stableConfidence = 0.84;
  }

  push(sample) {
    this.history.push(sample);
    if (this.history.length > this.windowSize) {
      this.history.shift();
    }

    const weights = new Map();
    for (let i = 0; i < this.history.length; i++) {
      const recency = (i + 1) / this.history.length;
      const item = this.history[i];
      weights.set(item.emotion, (weights.get(item.emotion) || 0) + item.confidence * recency);
    }

    let bestEmotion = this.stableEmotion;
    let bestWeight = -1;
    let totalWeight = 0;

    for (const [emo, w] of weights.entries()) {
      totalWeight += w;
      if (w > bestWeight) {
        bestWeight = w;
        bestEmotion = emo;
      }
    }

    const share = totalWeight > 0 ? bestWeight / totalWeight : 0;
    // Hysteresis: switch only when challenger dominates >= 55% of weighted window
    if (bestEmotion === this.stableEmotion || share >= 0.55) {
      this.stableEmotion = bestEmotion;
      this.stableConfidence = Math.min(0.99, Math.max(0.55, share));
    }

    return {
      emotion: this.stableEmotion,
      confidence: this.stableConfidence,
      sticker: BIOMETRIC_TO_STICKER[this.stableEmotion] || BIOMETRIC_TO_STICKER.neutral,
    };
  }
}

export class BiometricCameraController {
  constructor({ overlayEl, videoEl, canvasEl, onDetection, onUseEmotion, onClose }) {
    this.overlayEl = overlayEl;
    this.videoEl = videoEl;
    this.canvasEl = canvasEl;
    this.ctx = canvasEl?.getContext("2d");
    this.onDetection = onDetection;
    this.onUseEmotion = onUseEmotion;
    this.onClose = onClose;

    this.facingMode = "user";
    this.stream = null;
    this.faceMesh = null;
    this.rafId = null;
    this.demoTimer = null;
    this.active = false;
    this.smoother = new EmotionSmoother(10);
    this.latest = {
      emotion: "happy",
      confidence: 0.91,
      sticker: BIOMETRIC_TO_STICKER.happy,
    };
  }

  async open() {
    this.active = true;
    this.smoother.reset();
    this.overlayEl.style.display = "flex";
    this._updateStatus("INITIALIZING CAMERA...", "pending");

    const started = await this._startCamera();
    if (!started) {
      this._startDemoSimulation();
      return;
    }

    await this._initMediaPipe();
    this._loop();
  }

  close() {
    this.active = false;
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.rafId = null;
    if (this.demoTimer) clearInterval(this.demoTimer);
    this.demoTimer = null;
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }
    if (this.videoEl) this.videoEl.srcObject = null;
    this.overlayEl.style.display = "none";
    this.onClose?.();
  }

  async flipCamera() {
    this.facingMode = this.facingMode === "user" ? "environment" : "user";
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }
    await this._startCamera();
  }

  commitCurrentEmotion() {
    const result = { ...this.latest };
    this.close();
    this.onUseEmotion?.(result);
  }

  async _startCamera() {
    if (!navigator.mediaDevices?.getUserMedia) return false;
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: this.facingMode,
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });
      this.videoEl.srcObject = this.stream;
      await this.videoEl.play();
      this._updateStatus("BIOMETRIC TRACKING ACTIVE", "active");
      return true;
    } catch {
      return false;
    }
  }

  async _initMediaPipe() {
    if (this.faceMesh) return;
    if (typeof window.FaceMesh !== "function") {
      // Dynamically load MediaPipe FaceMesh CDN only when camera opens
      try {
        await new Promise((resolve, reject) => {
          const s = document.createElement("script");
          s.src = "https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh@0.4/face_mesh.js";
          s.crossOrigin = "anonymous";
          s.onload = resolve;
          s.onerror = reject;
          document.head.appendChild(s);
        });
      } catch {
        this._updateStatus("CAMERA ACTIVE (FALLBACK MODE)", "warn");
        this._startDemoSimulation(false);
        return;
      }
    }

    if (typeof window.FaceMesh !== "function") return;
    this.faceMesh = new window.FaceMesh({
      locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh@0.4/${file}`,
    });
    this.faceMesh.setOptions({
      maxNumFaces: 1,
      refineLandmarks: true,
      minDetectionConfidence: 0.55,
      minTrackingConfidence: 0.55,
    });
    this.faceMesh.onResults((results) => this._onMeshResults(results));
  }

  async _loop() {
    if (!this.active) return;
    if (this.faceMesh && this.videoEl.readyState >= 2) {
      try {
        await this.faceMesh.send({ image: this.videoEl });
      } catch {
        // ignore transient frame errors
      }
    }
    this.rafId = requestAnimationFrame(() => this._loop());
  }

  _onMeshResults(results) {
    if (!this.active || !this.ctx) return;
    const vw = this.videoEl.videoWidth || 640;
    const vh = this.videoEl.videoHeight || 480;
    if (this.canvasEl.width !== vw) this.canvasEl.width = vw;
    if (this.canvasEl.height !== vh) this.canvasEl.height = vh;

    this.ctx.clearRect(0, 0, vw, vh);
    const landmarks = results.multiFaceLandmarks?.[0];
    if (!landmarks) return;

    this._drawMinimalHudMask(landmarks, vw, vh);
    const raw = classifyLandmarks(landmarks);
    const smoothed = this.smoother.push(raw);
    this.latest = smoothed;
    this.onDetection?.(smoothed);
  }

  _drawMinimalHudMask(landmarks, w, h) {
    const ctx = this.ctx;
    ctx.save();
    ctx.strokeStyle = "rgba(250, 250, 250, 0.78)";
    ctx.lineWidth = 1.6;

    const oval = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109];
    ctx.beginPath();
    oval.forEach((idx, i) => {
      const pt = landmarks[idx];
      if (!pt) return;
      const x = pt.x * w;
      const y = pt.y * h;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.stroke();

    // Subtle key landmark nodes (eyes, mouth corners, brows)
    ctx.fillStyle = "rgba(52, 211, 153, 0.92)";
    for (const idx of [61, 291, 13, 14, 159, 386, 107, 336]) {
      const pt = landmarks[idx];
      if (!pt) continue;
      ctx.beginPath();
      ctx.arc(pt.x * w, pt.y * h, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _startDemoSimulation(showNoCamMessage = true) {
    if (showNoCamMessage) {
      this._updateStatus("DEMO BIOMETRIC SCAN (NO CAMERA)", "warn");
    }
    const sequence = ["happy", "surprised", "love", "winking", "neutral", "happy"];
    let idx = 0;
    const emit = () => {
      const emotion = sequence[idx % sequence.length];
      idx++;
      const confidence = 0.86 + Math.random() * 0.11;
      const sample = {
        emotion,
        confidence,
        sticker: BIOMETRIC_TO_STICKER[emotion],
      };
      this.latest = sample;
      this.onDetection?.(sample);
    };
    emit();
    this.demoTimer = setInterval(emit, 2400);
  }

  _updateStatus(text, tone) {
    const badge = this.overlayEl.querySelector("#camera-status-text");
    const dot = this.overlayEl.querySelector("#camera-status-dot");
    if (badge) badge.textContent = text;
    if (dot) {
      dot.className = `status-dot status-${tone}`;
    }
  }
}
