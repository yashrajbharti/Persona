// Built-in Sticker Packs Catalog & Emotion Definitions for Unified Project Persona

export const PERSONA_CLASSIC_STICKERS = [
  { name: "Neutral", file: "Neutral.png", category: "positive", tags: ["neutral", "calm"] },
  { name: "Happy", file: "Happy.png", category: "positive", tags: ["happy", "joy"] },
  { name: "Just sad", file: "Just sad.png", category: "down", tags: ["sad", "down"] },
  { name: "Angry", file: "Angry.png", category: "reactive", tags: ["angry", "mad"] },
  { name: "Wow", file: "Wow.png", category: "surprised", tags: ["surprised", "wow"] },
  { name: "In love", file: "In love.png", category: "cute", tags: ["cute", "love", "happy"] },
  { name: "Amazed", file: "Amazed.png", category: "surprised", tags: ["surprised", "happy"] },
  { name: "Expressionless", file: "Expressionless.png", category: "down", tags: ["neutral"] },
  { name: "Crying a lot", file: "Crying a lot.png", category: "down", tags: ["sad", "cry"] },
  { name: "Cute wink", file: "Cute wink.png", category: "cute", tags: ["cute", "happy", "wink"] },
  { name: "Cutie face", file: "Cutie face.png", category: "cute", tags: ["cute", "happy"] },
  { name: "Happy Inside", file: "Happy Inside.png", category: "positive", tags: ["happy"] },
  { name: "Nervous Blush", file: "Nervous Blush.png", category: "reactive", tags: ["cute", "nervous"] },
  { name: "Huh", file: "Huh.png", category: "reactive", tags: ["confused"] },
  { name: "Oof", file: "Oof.png", category: "reactive", tags: ["oof", "oops"] },
  { name: "Laughing", file: "Laughing.png", category: "positive", tags: ["happy", "laugh"] },
  { name: "Lot of anger", file: "Lot of Anger.png", category: "reactive", tags: ["angry"] },
  { name: "Happy with teeth", file: "Happy with teeth.png", category: "positive", tags: ["happy"] },
  { name: "Not happy", file: "Not happy.png", category: "down", tags: ["sad"] },
  { name: "Little amazed", file: "Little amazed.png", category: "surprised", tags: ["surprised"] },
  { name: "Nervous", file: "Nervous.png", category: "reactive", tags: ["nervous"] },
  { name: "Passed out", file: "Passed out.png", category: "down", tags: ["tired", "sad"] },
  { name: "Relaxed", file: "Relaxed.png", category: "positive", tags: ["happy", "calm"] },
  { name: "Rolling eyes", file: "Rolling eyes.png", category: "reactive", tags: ["annoyed"] },
  { name: "Shock Neutral", file: "Shock Neutral.png", category: "surprised", tags: ["surprised", "neutral"] },
  { name: "Shy", file: "Shy.png", category: "cute", tags: ["cute", "shy"] },
  { name: "Sick", file: "Sick.png", category: "down", tags: ["sick", "down"] },
  { name: "Sleep", file: "Sleep.png", category: "down", tags: ["sleep", "tired"] },
  { name: "Smile", file: "Smile.png", category: "positive", tags: ["happy", "smile"] },
  { name: "Swaggy", file: "Swaggy.png", category: "positive", tags: ["cool", "happy"] },
  { name: "Sobbing", file: "Sobbing.png", category: "down", tags: ["sad", "cry"] },
  { name: "Teeth showing", file: "Teeth showing.png", category: "positive", tags: ["happy"] },
  { name: "Troubled", file: "Troubled.png", category: "down", tags: ["worried", "sad"] },
  { name: "Very Cutie face", file: "Very Cutie face.png", category: "cute", tags: ["cute", "happy"] },
  { name: "Winking", file: "Winking.png", category: "cute", tags: ["happy", "wink"] },
  { name: "Wonderful smile", file: "Wonderful smile.png", category: "positive", tags: ["happy", "smile"] },
];

export const NOTO_ANIMATED_STICKERS = [
  { name: "Grinning Face", code: "1f600", category: "positive", tags: ["happy"] },
  { name: "Tears of Joy", code: "1f602", category: "positive", tags: ["happy", "laugh"] },
  { name: "Wink Face", code: "1f609", category: "cute", tags: ["happy", "cute"] },
  { name: "Smile Face", code: "1f60a", category: "positive", tags: ["happy", "cute"] },
  { name: "Angel Halo", code: "1f607", category: "cute", tags: ["happy", "cute"] },
  { name: "Heart Eyes", code: "1f60d", category: "cute", tags: ["happy", "love"] },
  { name: "Cool Sunglasses", code: "1f60e", category: "positive", tags: ["happy", "cool"] },
  { name: "Sweat Smile", code: "1f605", category: "reactive", tags: ["happy", "nervous"] },
  { name: "Smirk Face", code: "1f60f", category: "reactive", tags: ["cool"] },
  { name: "Neutral Face", code: "1f610", category: "positive", tags: ["neutral"] },
  { name: "Blow Kiss", code: "1f618", category: "cute", tags: ["love", "cute"] },
  { name: "Angry Face", code: "1f621", category: "reactive", tags: ["angry"] },
  { name: "Frown Cry", code: "1f622", category: "down", tags: ["sad"] },
  { name: "Loud Crying", code: "1f62d", category: "down", tags: ["sad", "cry"] },
  { name: "Scream Surprise", code: "1f631", category: "surprised", tags: ["surprised"] },
  { name: "Sleeping Face", code: "1f634", category: "down", tags: ["sleep"] },
  { name: "Star Struck", code: "1f929", category: "surprised", tags: ["happy", "surprised"] },
  { name: "Exploding Head", code: "1f92f", category: "surprised", tags: ["surprised"] },
  { name: "Party Celebration", code: "1f973", category: "positive", tags: ["happy"] },
  { name: "Pleading Face", code: "1f97a", category: "cute", tags: ["sad", "cute"] },
  { name: "Hugging Face", code: "1f917", category: "cute", tags: ["happy", "cute"] },
  { name: "Thinking Face", code: "1f914", category: "reactive", tags: ["thinking"] },
  { name: "Love Hearts", code: "1f970", category: "cute", tags: ["love", "happy"] },
  { name: "Nerd Face", code: "1f913", category: "positive", tags: ["smart"] },
].map((s) => ({
  ...s,
  file: `https://fonts.gstatic.com/s/e/notoemoji/latest/${s.code}/512.webp`,
  url: `https://fonts.gstatic.com/s/e/notoemoji/latest/${s.code}/512.webp`,
}));

export const OS_EMOJI_STICKERS = [
  { name: "Grinning", char: "😀", category: "positive", tags: ["happy"] },
  { name: "Laughing", char: "😂", category: "positive", tags: ["happy", "laugh"] },
  { name: "Winking", char: "😉", category: "cute", tags: ["cute", "wink"] },
  { name: "Smiling", char: "😊", category: "positive", tags: ["happy"] },
  { name: "In Love", char: "😍", category: "cute", tags: ["love", "cute"] },
  { name: "Swaggy", char: "😎", category: "positive", tags: ["cool"] },
  { name: "Party", char: "🥳", category: "positive", tags: ["happy"] },
  { name: "Surprised", char: "🤯", category: "surprised", tags: ["surprised"] },
  { name: "Amazed", char: "🤩", category: "surprised", tags: ["happy", "surprised"] },
  { name: "Neutral", char: "😐", category: "positive", tags: ["neutral"] },
  { name: "Thinking", char: "🤔", category: "reactive", tags: ["thinking"] },
  { name: "Angry", char: "😠", category: "reactive", tags: ["angry"] },
  { name: "Sad", char: "😢", category: "down", tags: ["sad"] },
  { name: "Sobbing", char: "😭", category: "down", tags: ["sad", "cry"] },
  { name: "Sleepy", char: "😴", category: "down", tags: ["sleep"] },
  { name: "Pleading", char: "🥺", category: "cute", tags: ["cute", "sad"] },
].map((s) => ({
  ...s,
  file: s.char,
}));

export const BUILTIN_PACKS = [
  {
    id: "persona-classic",
    name: "Persona Classic",
    description: "36 hand-crafted expressive Persona avatar stickers",
    sourceType: "builtin",
    downloaded: true,
    preview: "./assets/Happy.png",
    stickers: PERSONA_CLASSIC_STICKERS.map((s) => ({
      ...s,
      url: `./assets/${encodeURIComponent(s.file)}`,
    })),
  },
  {
    id: "noto-animated",
    name: "Noto Animated",
    description: "24 Google Noto animated WebP emotion stickers",
    sourceType: "builtin",
    downloaded: false,
    preview: "https://fonts.gstatic.com/s/e/notoemoji/latest/1f973/512.webp",
    stickers: NOTO_ANIMATED_STICKERS,
  },
  {
    id: "os-emoji",
    name: "OS System Pack",
    description: "16 crisp native OS Unicode emojis",
    sourceType: "builtin",
    downloaded: true,
    preview: "😀",
    stickers: OS_EMOJI_STICKERS,
  },
];

// 12 Emotions for Expanded AI Sticker Generation (Issue #3: >6 stickers)
export const AI_EMOTION_PRESETS = [
  { name: "Happy", category: "positive", emoji: "😄", color: "#34d399" },
  { name: "Laughing", category: "positive", emoji: "😂", color: "#fbbf24" },
  { name: "In love", category: "cute", emoji: "😍", color: "#fb7185" },
  { name: "Cute wink", category: "cute", emoji: "😉", color: "#f472b6" },
  { name: "Relaxed", category: "positive", emoji: "😌", color: "#60a5fa" },
  { name: "Swaggy", category: "positive", emoji: "😎", color: "#a78bfa" },
  { name: "Wow", category: "surprised", emoji: "😮", color: "#38bdf8" },
  { name: "Neutral", category: "positive", emoji: "😐", color: "#a1a1aa" },
  { name: "Nervous", category: "reactive", emoji: "😅", color: "#fb923c" },
  { name: "Angry", category: "reactive", emoji: "😠", color: "#f87171" },
  { name: "Just sad", category: "down", emoji: "😢", color: "#818cf8" },
  { name: "Sleep", category: "down", emoji: "😴", color: "#94a3b8" },
];

// Map biometric detected emotion keys -> default Persona sticker
export const BIOMETRIC_TO_STICKER = {
  happy: { name: "Happy", file: "Happy.png" },
  love: { name: "In love", file: "In love.png" },
  winking: { name: "Cute wink", file: "Cute wink.png" },
  surprised: { name: "Wow", file: "Wow.png" },
  angry: { name: "Angry", file: "Angry.png" },
  sad: { name: "Just sad", file: "Just sad.png" },
  neutral: { name: "Neutral", file: "Neutral.png" },
};

export function getLocalDateString(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function resolveStickerVisual(entry, allPacks) {
  if (!entry) return { type: "img", src: "./assets/Smile.png" };
  if (entry.stickerUrl) {
    return { type: "img", src: entry.stickerUrl };
  }
  if (entry.char) {
    return { type: "char", char: entry.char };
  }
  if (entry.file && (entry.file.startsWith("http") || entry.file.startsWith("data:"))) {
    return { type: "img", src: entry.file };
  }
  if (entry.file && !entry.file.includes(".")) {
    return { type: "char", char: entry.file };
  }
  if (entry.file) {
    return { type: "img", src: `./assets/${encodeURIComponent(entry.file)}` };
  }
  const match = PERSONA_CLASSIC_STICKERS.find(
    (s) => s.name.toLowerCase() === String(entry.emotion || "").toLowerCase()
  );
  if (match) return { type: "img", src: `./assets/${encodeURIComponent(match.file)}` };
  if (Array.isArray(allPacks)) {
    for (const pack of allPacks) {
      const found = pack.stickers?.find(
        (s) => s.name.toLowerCase() === String(entry.emotion || "").toLowerCase()
      );
      if (found) {
        return found.char
          ? { type: "char", char: found.char }
          : { type: "img", src: found.url || `./assets/${encodeURIComponent(found.file)}` };
      }
    }
  }
  return { type: "img", src: "./assets/Smile.png" };
}
