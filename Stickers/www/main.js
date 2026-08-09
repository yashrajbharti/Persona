// App 2/3: Persona Sticker Packs Database

// 1. Persona Pack (Local Static PNGs)
const LOCAL_STICKERS = [
  { name: "Amazed", file: "Amazed.png", tags: ["happy", "surprised"] },
  { name: "Angry", file: "Angry.png", tags: ["angry"] },
  { name: "Crying a lot", file: "Crying a lot.png", tags: ["sad"] },
  { name: "Cute wink", file: "Cute wink.png", tags: ["cute", "happy"] },
  { name: "Cutie face", file: "Cutie face.png", tags: ["cute", "happy"] },
  { name: "Expressionless", file: "Expressionless.png", tags: ["neutral"] },
  { name: "Happy Inside", file: "Happy Inside.png", tags: ["happy"] },
  { name: "Happy with teeth", file: "Happy with teeth.png", tags: ["happy"] },
  { name: "Happy", file: "Happy.png", tags: ["happy"] },
  { name: "Huh", file: "Huh.png", tags: ["other"] },
  { name: "In love", file: "In love.png", tags: ["cute", "happy"] },
  { name: "Just sad", file: "Just sad.png", tags: ["sad"] },
  { name: "Laughing", file: "Laughing.png", tags: ["happy"] },
  { name: "Little amazed", file: "Little amazed.png", tags: ["surprised", "happy"] },
  { name: "Lot of Anger", file: "Lot of Anger.png", tags: ["angry"] },
  { name: "Nervous Blush", file: "Nervous Blush.png", tags: ["cute", "other"] },
  { name: "Nervous", file: "Nervous.png", tags: ["other"] },
  { name: "Neutral", file: "Neutral.png", tags: ["neutral"] },
  { name: "Not happy", file: "Not happy.png", tags: ["sad"] },
  { name: "Oof", file: "Oof.png", tags: ["other"] },
  { name: "Passed out", file: "Passed out.png", tags: ["other", "sad"] },
  { name: "Relaxed", file: "Relaxed.png", tags: ["other", "happy"] },
  { name: "Rolling eyes", file: "Rolling eyes.png", tags: ["other"] },
  { name: "Shock Neutral", file: "Shock Neutral.png", tags: ["neutral", "surprised"] },
  { name: "Shy", file: "Shy.png", tags: ["cute"] },
  { name: "Sick", file: "Sick.png", tags: ["other"] },
  { name: "Sleep", file: "Sleep.png", tags: ["other"] },
  { name: "Smile", file: "Smile.png", tags: ["happy"] },
  { name: "Sobbing", file: "Sobbing.png", tags: ["sad"] },
  { name: "Swaggy", file: "Swaggy.png", tags: ["other"] },
  { name: "Teeth showing", file: "Teeth showing.png", tags: ["other", "happy"] },
  { name: "Troubled", file: "Troubled.png", tags: ["other", "sad"] },
  { name: "Very Cutie face", file: "Very Cutie face.png", tags: ["cute", "happy"] },
  { name: "Winking", file: "Winking.png", tags: ["happy", "other"] },
  { name: "Wonderful smile", file: "Wonderful smile.png", tags: ["happy"] },
  { name: "Wow", file: "Wow.png", tags: ["surprised", "happy"] }
];

// 2. Google Fonts Noto Animated Emoji Pack (WebP animations)
const NOTO_STICKERS = [
  { name: "Grinning Face", file: "1f600", tags: ["happy"] },
  { name: "Tears of Joy", file: "1f602", tags: ["happy"] },
  { name: "Wink Face", file: "1f609", tags: ["happy", "cute"] },
  { name: "Smile Face", file: "1f60a", tags: ["happy", "cute"] },
  { name: "Angel Halo", file: "1f607", tags: ["happy", "cute"] },
  { name: "Heart Eyes", file: "1f60d", tags: ["happy", "cute"] },
  { name: "Cool Sunglasses", file: "1f60e", tags: ["happy", "other"] },
  { name: "Sweat Smile", file: "1f605", tags: ["happy"] },
  { name: "Smirk Face", file: "1f60f", tags: ["other"] },
  { name: "Neutral Face", file: "1f610", tags: ["neutral"] },
  { name: "Blow Kiss", file: "1f618", tags: ["happy", "cute"] },
  { name: "Angry Face", file: "1f621", tags: ["angry"] },
  { name: "Frown Cry", file: "1f622", tags: ["sad"] },
  { name: "Loud Crying", file: "1f62d", tags: ["sad"] },
  { name: "Scream Surprise", file: "1f631", tags: ["surprised"] },
  { name: "Sleeping Face", file: "1f634", tags: ["other"] },
  { name: "Cowboy Hat", file: "1f920", tags: ["happy", "other"] },
  { name: "Clown Jester", file: "1f921", tags: ["other"] },
  { name: "Nauseous Vomit", file: "1f922", tags: ["other", "sad"] },
  { name: "Star Struck", file: "1f929", tags: ["happy", "surprised"] },
  { name: "Exploding Head", file: "1f92f", tags: ["surprised"] },
  { name: "Party Celebration", file: "1f973", tags: ["happy"] },
  { name: "Pleading Face", file: "1f97a", tags: ["sad", "cute"] },
  { name: "Hugging Face", file: "1f917", tags: ["happy", "cute"] },
  { name: "Thinking Face", file: "1f914", tags: ["other"] },
  { name: "Shushing Face", file: "1f92b", tags: ["other"] },
  { name: "Zany Face", file: "1f92a", tags: ["happy", "other"] },
  { name: "Hot Face", file: "1f975", tags: ["other"] },
  { name: "Cold Face", file: "1f976", tags: ["other"] },
  { name: "Woozy Face", file: "1f974", tags: ["other"] },
  { name: "Love Hearts", file: "1f970", tags: ["happy", "cute"] },
  { name: "Expressionless", file: "1f611", tags: ["neutral"] },
  { name: "Grimace Face", file: "1f62c", tags: ["other"] },
  { name: "Nerd Face", file: "1f913", tags: ["other"] },
  { name: "Ghost Spectre", file: "1f47b", tags: ["other"] },
  { name: "Skull Head", file: "1f480", tags: ["other"] }
];

// 3. OS System Unicode Emoji Pack (Renders native platform emojis)
const OS_STICKERS = [
  { name: "Grinning Face", char: "😀", tags: ["happy"] },
  { name: "Tears of Joy", char: "😂", tags: ["happy"] },
  { name: "Wink Face", char: "😉", tags: ["happy", "cute"] },
  { name: "Smile Face", char: "😊", tags: ["happy", "cute"] },
  { name: "Angel Halo", char: "😇", tags: ["happy", "cute"] },
  { name: "Heart Eyes", char: "😍", tags: ["happy", "cute"] },
  { name: "Cool Sunglasses", char: "😎", tags: ["happy", "other"] },
  { name: "Sweat Smile", char: "😅", tags: ["happy"] },
  { name: "Smirk Face", char: "😏", tags: ["other"] },
  { name: "Neutral Face", char: "😐", tags: ["neutral"] },
  { name: "Blow Kiss", char: "😘", tags: ["happy", "cute"] },
  { name: "Angry Face", char: "😠", tags: ["angry"] },
  { name: "Frown Cry", char: "😢", tags: ["sad"] },
  { name: "Loud Crying", char: "😭", tags: ["sad"] },
  { name: "Scream Surprise", char: "😱", tags: ["surprised"] },
  { name: "Sleeping Face", char: "😴", tags: ["other"] },
  { name: "Cowboy Hat", char: "🤠", tags: ["happy", "other"] },
  { name: "Clown Jester", char: "🤡", tags: ["other"] },
  { name: "Nauseous Vomit", char: "🤢", tags: ["other", "sad"] },
  { name: "Star Struck", char: "🤩", tags: ["happy", "surprised"] },
  { name: "Exploding Head", char: "🤯", tags: ["surprised"] },
  { name: "Party Celebration", char: "🥳", tags: ["happy"] },
  { name: "Pleading Face", char: "🥺", tags: ["sad", "cute"] },
  { name: "Hugging Face", char: "🤗", tags: ["happy", "cute"] },
  { name: "Thinking Face", char: "🤔", tags: ["other"] },
  { name: "Shushing Face", char: "🤫", tags: ["other"] },
  { name: "Zany Face", char: "🤪", tags: ["happy", "other"] },
  { name: "Hot Face", char: "🥵", tags: ["other"] },
  { name: "Cold Face", char: "🥶", tags: ["other"] },
  { name: "Woozy Face", char: "🥴", tags: ["other"] },
  { name: "Love Hearts", char: "🥰", tags: ["happy", "cute"] },
  { name: "Expressionless", char: "😑", tags: ["neutral"] },
  { name: "Grimace Face", char: "😬", tags: ["other"] },
  { name: "Nerd Face", char: "🤓", tags: ["other"] },
  { name: "Ghost Spectre", char: "👻", tags: ["other"] },
  { name: "Skull Head", char: "💀", tags: ["other"] }
];

// 4. AI Emotion Prompts Config
const AI_EMOTIONS = [
  { id: "neutral", name: "Neutral", expression: "a neutral, calm expression", tags: ["neutral"] },
  { id: "happy", name: "Happy", expression: "a joyful, wide happy smile with teeth, bright squinting happy eyes", tags: ["happy"] },
  { id: "sad", name: "Sad", expression: "large sad eyes filled with tears, a tiny frowning mouth, crying expression", tags: ["sad"] },
  { id: "angry", name: "Angry", expression: "furrowed angry eyebrows, a small angry scowl, expressive furious eyes", tags: ["angry"] },
  { id: "surprised", name: "Surprised", expression: "a wide open mouth of surprise, gasping, large wide-staring shocked eyes", tags: ["surprised"] },
  { id: "love", name: "Love", expression: "winking eyes with glowing heart-shaped details, blowing a kiss, romantic cute expression", tags: ["cute", "happy"] }
];

// Toast Notification Manager
class ToastManager {
  constructor() {
    this.container = document.getElementById("toast-container");
  }
  show(message, emoji = "✨", duration = 3000) {
    const toast = document.createElement("div");
    toast.className = "toast";
    toast.innerHTML = `
      <span class="toast-emoji">${emoji}</span>
      <span class="toast-text">${message}</span>
    `;
    this.container.appendChild(toast);
    
    setTimeout(() => {
      toast.classList.add("toast-dismissing");
      toast.addEventListener("animationend", () => toast.remove());
    }, duration);
  }
}
const toast = new ToastManager();

// Main Gallery Logic
document.addEventListener("DOMContentLoaded", () => {
  const gridContainer = document.getElementById("sticker-grid-container");
  const searchInput = document.getElementById("sticker-search");
  const categoriesContainer = document.getElementById("categories-container");
  
  // Custom select elements
  const selectTrigger = document.getElementById("shadcn-select-trigger");
  const selectContent = document.getElementById("shadcn-select-content");
  const selectValue = document.getElementById("shadcn-select-value");
  const searchAiBtn = document.getElementById("search-ai-btn");
  
  // AI Generator Panel elements
  const aiGeneratorPanel = document.getElementById("ai-generator-panel");
  const aiDescInput = document.getElementById("ai-desc-input");
  const aiTokenInput = document.getElementById("ai-token-input");
  const aiBtnGenerate = document.getElementById("ai-btn-generate");
  const aiProgressContainer = document.getElementById("ai-progress-container");
  const aiProgressStatus = document.getElementById("ai-progress-status");
  const aiProgressPercent = document.getElementById("ai-progress-percent");
  const aiProgressBar = document.getElementById("ai-progress-bar");
  const chipMale = document.getElementById("chip-male");
  const chipFemale = document.getElementById("chip-female");

  // Modal DOM elements
  const modal = document.getElementById("preview-modal");
  const modalImg = document.getElementById("modal-img");
  const modalEmojiChar = document.getElementById("modal-emoji-char");
  const modalTitle = document.getElementById("modal-title");
  const modalBtnClose = document.getElementById("modal-close");
  const modalBtnCopy = document.getElementById("modal-btn-copy");
  const modalBtnDownload = document.getElementById("modal-btn-download");

  // State Variables
  let currentLibrary = "local"; // 'local', 'noto', 'os', or 'ai'
  let activeCategory = "all";
  let searchQuery = "";
  
  // Storage for generated AI stickers
  let AI_STICKERS = [];

  // Textarea starts empty by default
  aiDescInput.value = "";

  // Event: Prefill Preset Chip clicks
  const chips = [chipMale, chipFemale];
  chips.forEach(chip => {
    chip.addEventListener("click", () => {
      aiDescInput.value = chip.dataset.desc;
      chips.forEach(c => c.classList.toggle("active", c === chip));
      const genderName = chip.id === "chip-male" ? "Male" : "Female";
      toast.show(`Applied preset: Chibi ${genderName}!`, "🎨");
    });
  });

  // Event: Remove active chip selection on custom typing
  aiDescInput.addEventListener("input", () => {
    chips.forEach(c => c.classList.remove("active"));
  });

  // Load token from localStorage if present
  const savedToken = localStorage.getItem("hf_token");
  if (savedToken) {
    aiTokenInput.value = savedToken;
  }

  // Event: Save token to localStorage on user typing
  aiTokenInput.addEventListener("input", (e) => {
    localStorage.setItem("hf_token", e.target.value.trim());
  });

  // Helper: Get active array
  function getActiveStickers() {
    if (currentLibrary === "local") return LOCAL_STICKERS;
    if (currentLibrary === "noto") return NOTO_STICKERS;
    if (currentLibrary === "os") return OS_STICKERS;
    return AI_STICKERS;
  }

  // Helper: Map sticker file path (for local, noto, and AI packs)
  function getStickerUrl(sticker) {
    if (currentLibrary === "local") {
      return `assets/${sticker.file}`;
    } else if (currentLibrary === "noto") {
      return `https://fonts.gstatic.com/s/e/notoemoji/latest/${sticker.file}/512.webp`;
    } else if (currentLibrary === "ai") {
      return sticker.file; // Dynamic blob url
    }
    return "";
  }

  // Render Sticker Grid
  function renderGrid() {
    gridContainer.innerHTML = "";
    
    const filtered = getActiveStickers().filter(sticker => {
      const matchesSearch = sticker.name.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory = activeCategory === "all" || sticker.tags.includes(activeCategory);
      return matchesSearch && matchesCategory;
    });

    if (filtered.length === 0) {
      if (currentLibrary === "ai" && AI_STICKERS.length === 0) {
        gridContainer.innerHTML = `
          <div style="grid-column: 1 / -1; text-align: center; color: var(--muted-foreground); padding: 4rem 0; font-size: 0.9rem;">
            <i class="fa-solid fa-wand-magic-sparkles" style="font-size: 2rem; margin-bottom: 0.75rem; color: #d4d4d8; display: block;"></i>
            Fill out the features description above and click generate to build your AI sticker pack!
          </div>
        `;
      } else {
        gridContainer.innerHTML = `
          <div style="grid-column: 1 / -1; text-align: center; color: var(--muted-foreground); padding: 3rem 0; font-size: 0.9rem;">
            No stickers found matching your filters.
          </div>
        `;
      }
      return;
    }

    filtered.forEach(sticker => {
      const card = document.createElement("div");
      card.className = "sticker-card";
      
      let imgHtml = "";
      if (currentLibrary === "os") {
        imgHtml = `<span class="system-emoji-thumb">${sticker.char}</span>`;
      } else {
        const imagePath = getStickerUrl(sticker);
        imgHtml = `<img src="${imagePath}" class="sticker-thumb" alt="${sticker.name} sticker" loading="lazy" />`;
      }

      card.innerHTML = `
        <div class="sticker-img-container">
          ${imgHtml}
        </div>
        <div class="sticker-name" title="${sticker.name}">${sticker.name}</div>
      `;

      card.addEventListener("click", () => openPreview(sticker));
      gridContainer.appendChild(card);
    });
  }

  // Action: Convert WebP to PNG blob via canvas (enables clipboard copying)
  function convertWebpToPng(url) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.src = url;
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0);
        canvas.toBlob((pngBlob) => {
          if (pngBlob) resolve(pngBlob);
          else reject(new Error("Canvas conversion to PNG failed"));
        }, "image/png");
      };
      img.onerror = (err) => reject(err);
    });
  }

  // Action: Draw a Text Emoji Character on an offscreen canvas (for OS Pack clipboard and download)
  function drawEmojiToBlob(char, size = 512) {
    return new Promise((resolve) => {
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d");
      
      ctx.clearRect(0, 0, size, size);
      ctx.font = `${size * 0.75}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(char, size / 2, size / 2 + size * 0.05);
      
      canvas.toBlob((blob) => resolve(blob), "image/png");
    });
  }

  // Action: Copy image blob to clipboard
  async function copyToClipboard(url) {
    try {
      let responseBlob;
      
      if (currentLibrary === "noto") {
        toast.show("Preparing animated sticker...", "⏳", 1500);
        responseBlob = await convertWebpToPng(url);
      } else if (currentLibrary === "ai") {
        // AI stickers are local blob Object URLs, fetch them directly
        const response = await fetch(url);
        responseBlob = await response.blob();
      } else {
        const response = await fetch(url);
        responseBlob = await response.blob();
      }
      
      await navigator.clipboard.write([
        new ClipboardItem({
          [responseBlob.type]: responseBlob
        })
      ]);
      toast.show("Sticker copied! Ready to paste in chats.", "🥰");
    } catch (err) {
      console.error("Clipboard copy failed:", err);
      toast.show("Copy failed. Try downloading instead.", "❌");
    }
  }

  // Action: Open Preview Modal
  function openPreview(sticker) {
    if (currentLibrary === "os") {
      modalImg.style.display = "none";
      modalEmojiChar.style.display = "block";
      modalEmojiChar.textContent = sticker.char;
    } else {
      modalEmojiChar.style.display = "none";
      modalImg.style.display = "block";
      modalImg.src = getStickerUrl(sticker);
    }
    
    modalTitle.textContent = `${sticker.name} Sticker`;
    
    const newCopyBtn = modalBtnCopy.cloneNode(true);
    modalBtnCopy.replaceWith(newCopyBtn);
    
    const newDownloadBtn = modalBtnDownload.cloneNode(true);
    modalBtnDownload.replaceWith(newDownloadBtn);

    if (currentLibrary === "os") {
      newCopyBtn.addEventListener("click", async () => {
        try {
          toast.show("Generating sticker PNG...", "⏳", 1500);
          const blob = await drawEmojiToBlob(sticker.char);
          await navigator.clipboard.write([
            new ClipboardItem({ [blob.type]: blob })
          ]);
          toast.show("Sticker copied! Ready to paste in chats.", "🥰");
        } catch (err) {
          console.error("OS Copy failed:", err);
          toast.show("Copy failed.", "❌");
        }
      });
      
      newDownloadBtn.addEventListener("click", async (e) => {
        e.preventDefault();
        try {
          toast.show("Generating download PNG...", "💾", 1500);
          const blob = await drawEmojiToBlob(sticker.char);
          const downloadUrl = URL.createObjectURL(blob);
          const link = document.createElement("a");
          link.href = downloadUrl;
          link.download = `${sticker.name.toLowerCase().replace(/ /g, "_")}.png`;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          URL.revokeObjectURL(downloadUrl);
        } catch (err) {
          console.error("OS Download failed:", err);
          toast.show("Download failed.", "❌");
        }
      });
    } else {
      const imagePath = getStickerUrl(sticker);
      newCopyBtn.addEventListener("click", () => copyToClipboard(imagePath));
      
      newDownloadBtn.href = imagePath;
      newDownloadBtn.download = currentLibrary === "local" 
        ? sticker.file 
        : `${sticker.name.toLowerCase().replace(/ /g, "_")}.${currentLibrary === "ai" ? "png" : "webp"}`;
    }

    modal.style.display = "flex";
    modal.classList.remove("modal-dismissing");
  }

  // Action: Close Preview Modal
  function closePreview() {
    modal.classList.add("modal-dismissing");
    modal.addEventListener("animationend", function handler() {
      modal.style.display = "none";
      modal.classList.remove("modal-dismissing");
      modal.removeEventListener("animationend", handler);
    });
  }

  // Action: Run prompt generation via local python server api proxy (bypasses CORS and WAF)
  async function fetchHuggingFaceImage(prompt, token) {
    const seed = Math.floor(Math.random() * 9999999);
    const maxRetries = 2;
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        let response;
        if (window.Capacitor) {
          // Native App (bypasses CORS): Request Pollinations AI directly
          const directUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=512&height=512&nologo=true&model=flux&seed=${seed}`;
          response = await fetch(directUrl);
        } else {
          // Web Prototype: Route through local Java proxy
          response = await fetch("/api/generate", {
            method: "POST",
            headers: {
              "Content-Type": "application/json"
            },
            body: JSON.stringify({ prompt: prompt, seed: seed })
          });
        }
        
        if (!response.ok) {
          let errorMsg = `API status ${response.status}`;
          try {
            const errJson = await response.json();
            if (errJson && errJson.error) {
              errorMsg += `: ${errJson.error}`;
            }
          } catch (e) {}
          throw new Error(errorMsg);
        }
        
        const blob = await response.blob();
        return URL.createObjectURL(blob);
      } catch (err) {
        if (attempt === maxRetries) {
          throw err;
        }
        console.warn(`Generation attempt ${attempt} failed, retrying in 1.5s...`, err);
        await new Promise((resolve) => setTimeout(resolve, 1500));
      }
    }
  }

  // Action: Fallback simulator (converts local PNG stickers to blobs)
  async function fetchFallbackBlobUrl(emotionId) {
    const mapping = {
      neutral: "Neutral.png",
      happy: "Happy.png",
      sad: "Just sad.png",
      angry: "Angry.png",
      surprised: "Wow.png",
      love: "In love.png"
    };
    const fileName = mapping[emotionId] || "Neutral.png";
    const res = await fetch(`assets/${fileName}`);
    const blob = await res.blob();
    return URL.createObjectURL(blob);
  }

  // Action: Kickoff generation chain
  aiBtnGenerate.addEventListener("click", async () => {
    const desc = aiDescInput.value.trim() || "a stylish cartoon avatar character";
    const token = aiTokenInput.value.trim();

    // Reset progress state
    aiBtnGenerate.disabled = true;
    aiBtnGenerate.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Generating...`;
    aiProgressContainer.style.display = "block";
    
    // Clear existing AI stickers and render immediately
    AI_STICKERS = [];
    renderGrid();
    
    let usesFallback = false;
    const dynamicMessages = {
      neutral: "Hold on, we are on it! Making the cutest Neutral sticker...",
      happy: "Polishing the adorable Happy sticker...",
      sad: "Styling the sweet Sad sticker...",
      angry: "Designing the cute Angry sticker...",
      surprised: "Creating the sweet Surprised sticker...",
      love: "Adding love details to the Love sticker..."
    };

    // Generate each emotion sequentially
    for (let i = 0; i < AI_EMOTIONS.length; i++) {
      const emotion = AI_EMOTIONS[i];
      const percent = Math.round((i / AI_EMOTIONS.length) * 100);
      
      aiProgressStatus.textContent = dynamicMessages[emotion.id] || `Crafting ${emotion.name} sticker...`;
      aiProgressPercent.textContent = `${percent}%`;
      aiProgressBar.style.width = `${percent}%`;

      // Construct prompt injecting expression
      const prompt = `A cute anime cartoon graphic sticker of the face of a character, flat 2D vector style. The character is ${desc}. The face features a ${emotion.expression} expression. Adorable chibi anime aesthetics, clean vector lineart, vibrant colors, clean white outline sticker contour border, isolated on a solid, plain, pure white background.`;

      let blobUrl = "";
      try {
        if (usesFallback) {
          // If previous request triggered fallback, stay on fallback to keep style consistent
          blobUrl = await fetchFallbackBlobUrl(emotion.id);
        } else {
          blobUrl = await fetchHuggingFaceImage(prompt, token);
        }
      } catch (err) {
        console.warn(`HF generation failed for ${emotion.name}, launching local style engine:`, err);
        usesFallback = true;
        blobUrl = await fetchFallbackBlobUrl(emotion.id);
      }

      AI_STICKERS.push({
        name: `AI ${emotion.name}`,
        file: blobUrl,
        tags: emotion.tags
      });
      
      // Render the newly generated sticker instantly in the grid
      renderGrid();
    }

    // Set complete
    aiProgressStatus.textContent = "All stickers generated successfully!";
    aiProgressPercent.textContent = "100%";
    aiProgressBar.style.width = "100%";

    setTimeout(() => {
      aiProgressContainer.style.display = "none";
      aiBtnGenerate.disabled = false;
      aiBtnGenerate.innerHTML = `<i class="fa-solid fa-wand-magic-sparkles"></i> Generate AI Sticker Pack (6 Emotions)`;
      
      if (usesFallback) {
        toast.show("AI Sticker pack created using style templates!", "🤖", 4000);
      } else {
        toast.show("AI Sticker pack generated successfully!", "✨", 4000);
      }
      
      renderGrid();
    }, 1200);
  });

  // Event: Search query input
  searchInput.addEventListener("input", (e) => {
    searchQuery = e.target.value;
    renderGrid();
  });

  // Event: Category tab click
  categoriesContainer.addEventListener("click", (e) => {
    const tab = e.target.closest(".tab");
    if (!tab) return;

    categoriesContainer.querySelectorAll(".tab").forEach(t => t.classList.remove("active"));
    tab.classList.add("active");

    activeCategory = tab.dataset.category;
    renderGrid();
  });

  // Custom Select: Toggle Dropdown
  selectTrigger.addEventListener("click", (e) => {
    e.stopPropagation();
    const isOpen = selectTrigger.getAttribute("aria-expanded") === "true";
    selectTrigger.setAttribute("aria-expanded", !isOpen);
    selectTrigger.classList.toggle("open", !isOpen);
    selectContent.style.display = isOpen ? "none" : "block";
  });

  // Custom Select: Item Clicks
  selectContent.addEventListener("click", (e) => {
    const item = e.target.closest(".shadcn-select-item");
    if (!item) return;

    const value = item.dataset.value;
    const text = item.querySelector(".item-text").textContent;

    // Update active classes and checkmark visibility
    selectContent.querySelectorAll(".shadcn-select-item").forEach(i => {
      const isCurrent = i === item;
      i.classList.toggle("active", isCurrent);
      i.querySelector(".check-icon").style.display = isCurrent ? "block" : "none";
    });

    // Update trigger value and attributes
    selectValue.textContent = text;
    selectTrigger.setAttribute("aria-expanded", "false");
    selectTrigger.classList.remove("open");
    selectContent.style.display = "none";

    // Fire state update
    currentLibrary = value;

    // Show or hide AI input panel and category filter tabs
    if (currentLibrary === "ai") {
      aiGeneratorPanel.style.display = "flex";
      categoriesContainer.style.display = "none";
    } else {
      aiGeneratorPanel.style.display = "none";
      categoriesContainer.style.display = "flex";
    }

    // Reset filters
    activeCategory = "all";
    categoriesContainer.querySelectorAll(".tab").forEach(t => t.classList.remove("active"));
    categoriesContainer.querySelector('[data-category="all"]').classList.add("active");
    
    searchQuery = "";
    searchInput.value = "";
    
    renderGrid();
  });

  // Custom Select: Close on outside click
  document.addEventListener("click", () => {
    selectTrigger.setAttribute("aria-expanded", "false");
    selectTrigger.classList.remove("open");
    selectContent.style.display = "none";
  });

  // Event: Close modal triggers
  modalBtnClose.addEventListener("click", closePreview);
  modal.addEventListener("click", (e) => {
    if (e.target === modal) closePreview();
  });


  // Event: Floating Search AI Button click (switches state to AI Generator)
  searchAiBtn.addEventListener("click", () => {
    currentLibrary = "ai";
    aiGeneratorPanel.style.display = "flex";
    categoriesContainer.style.display = "none";
    
    // Update Select UI
    selectValue.textContent = "AI Generator";
    selectContent.querySelectorAll(".shadcn-select-item").forEach(i => {
      const isAi = i.dataset.value === "ai";
      i.classList.toggle("active", isAi);
      i.querySelector(".check-icon").style.display = isAi ? "block" : "none";
    });
    
    // Reset category tabs to "all"
    activeCategory = "all";
    categoriesContainer.querySelectorAll(".tab").forEach(t => t.classList.remove("active"));
    categoriesContainer.querySelector('[data-category="all"]').classList.add("active");
    
    // Reset search
    searchQuery = "";
    searchInput.value = "";
    
    renderGrid();
    toast.show("Switched to AI Generator Mode!", "🪄");
  });

  // Render initial grid load
  renderGrid();
});
