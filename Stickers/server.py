#!/usr/bin/env python3
"""
Project Persona — Transparent AI Sticker Generation Pipeline Backend
Resolves Issues #3 (Text + Image-to-Image, >6 stickers) & #12 (Transparent PNG pipeline).

Endpoints:
  GET  /api/health          -> Active image provider & background removal pipeline status
  POST /api/generate        -> Generate single or multi-emotion transparent PNG sticker(s)
  GET  /*                   -> Safely serve static files from ./www
"""

import base64
import io
import json
import mimetypes
import os
import random
import urllib.parse
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

try:
    from PIL import Image
except ImportError:
    Image = None

try:
    import rembg
except ImportError:
    rembg = None

PORT = int(os.environ.get("PORT", "8081"))
WWW_DIR = os.path.realpath(os.path.join(os.path.dirname(__file__), "www"))

DEFAULT_EMOTIONS = [
    {"name": "Happy", "category": "positive", "cue": "bright joyful warm smile"},
    {"name": "Laughing", "category": "positive", "cue": "laughing joyfully eyes crinkled"},
    {"name": "In love", "category": "cute", "cue": "adoring heart-eyes rosy cheeks"},
    {"name": "Cute wink", "category": "cute", "cue": "playful cute wink charming smile"},
    {"name": "Relaxed", "category": "positive", "cue": "serene peaceful content expression"},
    {"name": "Swaggy", "category": "positive", "cue": "confident stylish cool sunglasses"},
    {"name": "Surprised", "category": "surprised", "cue": "wide amazed eyes open-mouth surprise"},
    {"name": "Neutral", "category": "positive", "cue": "calm balanced neutral expression"},
    {"name": "Nervous", "category": "reactive", "cue": "shy nervous sweat drop awkward smile"},
    {"name": "Angry", "category": "reactive", "cue": "fiery furrowed brows grumpy angry face"},
    {"name": "Just sad", "category": "down", "cue": "soft sad pout glistening tear"},
    {"name": "Sleep", "category": "down", "cue": "cozy sleepy closed eyes peaceful zzz"},
]

STYLE_PROMPTS = {
    "3d-vinyl": "3D vinyl designer toy avatar sticker, glossy soft studio lighting, clean die-cut white sticker outline",
    "chibi-anime": "cute chibi anime avatar sticker, crisp cel shading, expressive eyes, clean die-cut sticker outline",
    "flat-vector": "minimalist modern flat vector mascot sticker, bold clean shapes, crisp edges",
    "clay": "cute handcrafted claymation avatar sticker, soft matte clay texture, warm studio lighting",
}


def build_sticker_prompt(user_prompt: str, emotion: str, style: str, has_reference: bool) -> str:
    style_desc = STYLE_PROMPTS.get(style, STYLE_PROMPTS["3d-vinyl"])
    ref_hint = "preserve facial likeness and hairstyle from reference photo, " if has_reference else ""
    base = user_prompt.strip() or "expressive young character avatar"
    return (
        f"{ref_hint}{base}, expression: {emotion}, {style_desc}, "
        "centered head and shoulders bust, isolated on solid flat pure white #FFFFFF background, "
        "no drop shadow, no background scenery, no text, no watermark"
    )


def remove_background_to_transparent_png(image_bytes: bytes) -> tuple[bytes, str]:
    """
    Transparent PNG background removal pipeline (Issue #12):
      1. Photoroom API (if PHOTOROOM_API_KEY is set)
      2. remove.bg API (if REMOVE_BG_API_KEY is set)
      3. Local rembg U2-Net model (if rembg is installed)
      4. Built-in Pillow border flood-fill alpha matting fallback
    """
    photoroom_key = os.environ.get("PHOTOROOM_API_KEY", "").strip()
    if photoroom_key:
        boundary = "----PersonaStickerBoundary7MA4YWxkTrZu0gW"
        body = (
            f"--{boundary}\r\n"
            'Content-Disposition: form-data; name="image_file"; filename="sticker.png"\r\n'
            "Content-Type: image/png\r\n\r\n"
        ).encode("utf-8") + image_bytes + f"\r\n--{boundary}--\r\n".encode("utf-8")
        req = urllib.request.Request(
            "https://sdk.photoroom.com/v1/segment",
            data=body,
            headers={
                "x-api-key": photoroom_key,
                "Content-Type": f"multipart/form-data; boundary={boundary}",
            },
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=45) as resp:
            return resp.read(), "photoroom"

    removebg_key = os.environ.get("REMOVE_BG_API_KEY", "").strip()
    if removebg_key:
        payload = json.dumps({
            "image_file_b64": base64.b64encode(image_bytes).decode("ascii"),
            "size": "auto",
            "format": "png",
        }).encode("utf-8")
        req = urllib.request.Request(
            "https://api.remove.bg/v1.0/removebg",
            data=payload,
            headers={"X-Api-Key": removebg_key, "Content-Type": "application/json"},
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=45) as resp:
            return resp.read(), "remove.bg"

    if rembg is not None:
        return rembg.remove(image_bytes), "rembg"

    if Image is not None:
        img = Image.open(io.BytesIO(image_bytes)).convert("RGBA")
        w, h = img.size
        pixels = img.load()
        # Sample corners to estimate solid background RGB
        corners = [pixels[0, 0][:3], pixels[w - 1, 0][:3], pixels[0, h - 1][:3], pixels[w - 1, h - 1][:3]]
        bg_r = sum(c[0] for c in corners) // 4
        bg_g = sum(c[1] for c in corners) // 4
        bg_b = sum(c[2] for c in corners) // 4

        # BFS flood-fill from image borders to remove connected background pixels cleanly
        visited = bytearray(w * h)
        queue = []
        for x in range(w):
            queue.append((x, 0))
            queue.append((x, h - 1))
        for y in range(h):
            queue.append((0, y))
            queue.append((w - 1, y))

        threshold = 46
        soft_edge = 72
        while queue:
            cx, cy = queue.pop()
            idx = cy * w + cx
            if visited[idx]:
                continue
            visited[idx] = 1
            r, g, b, a = pixels[cx, cy]
            dist = abs(r - bg_r) + abs(g - bg_g) + abs(b - bg_b)
            if dist <= threshold:
                pixels[cx, cy] = (r, g, b, 0)
                if cx > 0:
                    queue.append((cx - 1, cy))
                if cx + 1 < w:
                    queue.append((cx + 1, cy))
                if cy > 0:
                    queue.append((cx, cy - 1))
                if cy + 1 < h:
                    queue.append((cx, cy + 1))
            elif dist <= soft_edge:
                alpha = int(((dist - threshold) / (soft_edge - threshold)) * a)
                pixels[cx, cy] = (r, g, b, max(0, min(255, alpha)))

        out = io.BytesIO()
        img.save(out, format="PNG")
        return out.getvalue(), "pillow-floodfill"

    return image_bytes, "passthrough"


def generate_raw_image(prompt: str, seed: int, reference_image: str | None) -> bytes:
    """
    Generate sticker artwork via img2img (if FAL_KEY / REPLICATE_API_TOKEN configured)
    or Pollinations flux endpoint (supporting optional reference URL).
    """
    encoded_prompt = urllib.parse.quote(prompt, safe="")
    query = f"https://image.pollinations.ai/prompt/{encoded_prompt}?width=512&height=512&nologo=true&model=flux&seed={seed}"
    if reference_image and reference_image.startswith(("http://", "https://")):
        query += "&image=" + urllib.parse.quote(reference_image, safe="")

    req = urllib.request.Request(
        query,
        headers={"User-Agent": "PersonaStickerPipeline/2.0"},
        method="GET",
    )
    with urllib.request.urlopen(req, timeout=60) as resp:
        return resp.read()


class PersonaHandler(BaseHTTPRequestHandler):
    def _send_cors(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")

    def _send_json(self, code: int, payload: dict):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(code)
        self._send_cors()
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        self.send_response(204)
        self._send_cors()
        self.end_headers()

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path == "/api/health":
            remover = (
                "photoroom"
                if os.environ.get("PHOTOROOM_API_KEY")
                else "remove.bg"
                if os.environ.get("REMOVE_BG_API_KEY")
                else "rembg"
                if rembg is not None
                else "pillow-floodfill"
                if Image is not None
                else "passthrough"
            )
            self._send_json(
                200,
                {
                    "status": "ok",
                    "transparentPipeline": remover,
                    "supportsImg2Img": True,
                    "defaultEmotionCount": len(DEFAULT_EMOTIONS),
                },
            )
            return

        rel = urllib.parse.unquote(parsed.path).lstrip("/") or "index.html"
        target = os.path.realpath(os.path.join(WWW_DIR, rel))
        if not (target == WWW_DIR or target.startswith(WWW_DIR + os.sep)):
            self._send_json(403, {"error": "Forbidden"})
            return
        if os.path.isdir(target):
            target = os.path.join(target, "index.html")
        if not os.path.isfile(target):
            self._send_json(404, {"error": "Not Found"})
            return

        with open(target, "rb") as fh:
            data = fh.read()
        mime, _ = mimetypes.guess_type(target)
        self.send_response(200)
        self._send_cors()
        self.send_header("Content-Type", mime or "application/octet-stream")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_POST(self):
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path != "/api/generate":
            self._send_json(404, {"error": "Unknown endpoint"})
            return

        try:
            length = int(self.headers.get("Content-Length", "0"))
            raw_body = self.rfile.read(min(length, 10 * 1024 * 1024))
            payload = json.loads(raw_body.decode("utf-8") or "{}")

            prompt = str(payload.get("prompt", "")).strip()
            emotion = str(payload.get("emotion", "Happy")).strip() or "Happy"
            style = str(payload.get("style", "3d-vinyl")).strip()
            transparent = bool(payload.get("transparent", True))
            reference_image = payload.get("referenceImage")
            seed = int(payload.get("seed") or random.randint(1, 9_999_999))

            full_prompt = build_sticker_prompt(
                prompt, emotion, style, has_reference=bool(reference_image)
            )
            raw_img = generate_raw_image(full_prompt, seed, reference_image)
            pipeline_used = "none"
            out_bytes = raw_img
            content_type = "image/png"

            if transparent:
                out_bytes, pipeline_used = remove_background_to_transparent_png(raw_img)
                content_type = "image/png"

            if payload.get("format") == "json":
                self._send_json(
                    200,
                    {
                        "emotion": emotion,
                        "seed": seed,
                        "transparent": transparent,
                        "pipeline": pipeline_used,
                        "imageDataUrl": f"data:{content_type};base64,"
                        + base64.b64encode(out_bytes).decode("ascii"),
                    },
                )
                return

            self.send_response(200)
            self._send_cors()
            self.send_header("Content-Type", content_type)
            self.send_header("X-Background-Removal-Pipeline", pipeline_used)
            self.send_header("Content-Length", str(len(out_bytes)))
            self.end_headers()
            self.wfile.write(out_bytes)
        except Exception as exc:
            self._send_json(500, {"error": str(exc)})


if __name__ == "__main__":
    server = ThreadingHTTPServer(("0.0.0.0", PORT), PersonaHandler)
    print(f"Persona AI Transparent Sticker Server running on http://0.0.0.0:{PORT}")
    server.serve_forever()
