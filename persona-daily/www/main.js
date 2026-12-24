// Unified Project Persona Application Controller
// Integrates:
// - #1 Unified Bottom Nav Bar (Daily, Stickers, Center Biometric Camera, Social, Settings)
// - #2 Enhanced MediaPipe Biometric Emotion Scanner -> pre-filled Logger Modal
// - #3 & #12 Advanced AI Sticker Studio (img2img selfie ref, 12-emotion transparent PNG packs)
// - #4 Supabase Backend + Local Demo Mode sync
// - #5 Multiple Sticker Packs & Settings Manager (download/cache/activate)
// - #7 Auth Modal (Google OAuth + Email/Password Sign In / Sign Up)
// - #8 Social Friend Request System (Search, Send, Accept/Decline)
// - #9 Social Mood Sharing & Home Screen Widget Target Selector
// - #11 Request Custom Emojis Paid Async Service & Order Status Tracker
// - #15 Automatic 12:00 AM Local-Time Rollover + Android Native Widget Bridge

import {
  AI_EMOTION_PRESETS,
  getLocalDateString,
  resolveStickerVisual,
} from "./js/stickers-catalog.js";
import { PersonaBackend } from "./js/supabase-service.js";
import { BiometricCameraController } from "./js/biometric-camera.js";
import { generateTransparentStickerPack } from "./js/ai-studio.js";

const backend = new PersonaBackend();

const state = {
  activeView: "daily",
  activeSubtab: "gallery",
  currentDate: new Date(),
  todayStr: getLocalDateString(),
  logs: {},
  social: { incoming: [], outgoing: [], friends: [], friendLogs: {} },
  orders: [],
  // Gallery
  galleryPackId: "active",
  galleryCategory: "all",
  galleryQuery: "",
  previewSticker: null,
  // Logger modal
  loggerCategory: "all",
  selectedSticker: null,
  detectedVia: "manual",
  // AI Studio
  aiStyle: "3d-vinyl",
  aiRefDataUrl: null,
  aiSelectedEmotions: new Set(AI_EMOTION_PRESETS.map((e) => e.name)),
  aiGeneratedStickers: [],
  // Custom request
  customTier: "studio-12",
  customStyle: "3D Vinyl Studio",
  customRefImages: [],
  // Auth modal
  authMode: "signin",
  midnightTimer: null,
};

let cameraController = null;

/* ==================== Utilities ==================== */

function showToast(message) {
  const container = document.getElementById("toast-container");
  if (!container) return;
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = message;
  container.appendChild(el);
  setTimeout(() => el.remove(), 3200);
}

function formatReadableDate(dateStr) {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

function createStickerVisualNode(visual, altText = "Sticker") {
  if (visual.type === "char") {
    const span = document.createElement("span");
    span.className = "emoji-char";
    span.textContent = visual.char;
    span.setAttribute("aria-label", altText);
    return span;
  }
  const img = document.createElement("img");
  img.src = visual.src;
  img.alt = altText;
  img.loading = "lazy";
  img.onerror = () => {
    img.onerror = null;
    img.src = "./assets/Smile.png";
  };
  return img;
}

function closeAllCustomSelects(exceptEl = null) {
  document.querySelectorAll(".custom-select.open").forEach((sel) => {
    if (sel !== exceptEl) {
      sel.classList.remove("open");
      sel.querySelector(".custom-select-trigger")?.setAttribute("aria-expanded", "false");
    }
  });
}

function bindCustomSelect(containerId, onSelect) {
  const container = document.getElementById(containerId);
  if (!container) return;
  const trigger = container.querySelector(".custom-select-trigger");
  const menu = container.querySelector(".custom-select-menu");
  if (!trigger || !menu) return;

  trigger.addEventListener("click", (e) => {
    e.stopPropagation();
    const isOpen = container.classList.contains("open");
    closeAllCustomSelects(container);
    container.classList.toggle("open", !isOpen);
    trigger.setAttribute("aria-expanded", String(!isOpen));
  });

  menu.addEventListener("click", (e) => {
    const opt = e.target.closest(".custom-select-option");
    if (!opt) return;
    menu.querySelectorAll(".custom-select-option").forEach((o) => o.classList.remove("selected"));
    opt.classList.add("selected");
    const labelSpan = trigger.querySelector("span");
    if (labelSpan) labelSpan.textContent = opt.textContent.trim();
    container.classList.remove("open");
    trigger.setAttribute("aria-expanded", "false");
    onSelect(opt.dataset.value, opt.textContent.trim());
  });
}

/* ==================== Android Native Widget Bridge & Midnight Rollover (#15 & #9) ==================== */

function syncNativeWidget() {
  const target = backend.getWidgetTarget();
  let targetLogs = state.logs;
  let title = "Mood Trend";
  let subtitle = "Home Screen";

  if (target.userId && target.userId !== "self") {
    const friend = state.social.friends.find((f) => f.user.id === target.userId);
    if (friend) {
      targetLogs = state.social.friendLogs[friend.user.id] || {};
      title = `${friend.user.displayName.split(" ")[0]}'s Mood`;
      subtitle = `@${friend.user.username}`;
    }
  }

  try {
    const plugin = window.Capacitor?.Plugins?.WidgetData;
    if (plugin?.saveWidgetData) {
      plugin.saveWidgetData({
        logs: JSON.stringify(targetLogs),
        title,
        subtitle,
      });
    }
  } catch {
    // Non-Capacitor web environment
  }
}

function scheduleMidnightRollover() {
  if (state.midnightTimer) clearTimeout(state.midnightTimer);
  const now = new Date();
  const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 2);
  const msUntilMidnight = Math.max(1000, nextMidnight.getTime() - now.getTime());

  const hrs = Math.floor(msUntilMidnight / 3_600_000);
  const mins = Math.floor((msUntilMidnight % 3_600_000) / 60_000);
  const label = document.getElementById("midnight-countdown-label");
  if (label) {
    label.textContent = `Auto-updates at 12:00 AM local (in ${hrs}h ${mins}m)`;
  }

  state.midnightTimer = setTimeout(() => {
    checkDateRollover(true);
    scheduleMidnightRollover();
  }, msUntilMidnight);
}

function checkDateRollover(forceRender = false) {
  const currentLocalDay = getLocalDateString(new Date());
  if (forceRender || currentLocalDay !== state.todayStr) {
    state.todayStr = currentLocalDay;
    renderCalendar();
    renderWidgetPreview();
    syncNativeWidget();
  }
}

/* ==================== Navigation ==================== */

function switchView(viewName) {
  state.activeView = viewName;
  document.querySelectorAll(".app-view").forEach((el) => {
    el.classList.toggle("active", el.dataset.view === viewName);
  });
  document.querySelectorAll(".bottom-nav-item").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.nav === viewName);
  });
  if (viewName === "stickers") renderStickersGallery();
  if (viewName === "social") renderSocialView();
  if (viewName === "settings") renderSettingsView();
}

function switchStickersSubtab(subtab) {
  state.activeSubtab = subtab;
  document.querySelectorAll("#stickers-subtabs .segmented-tab").forEach((btn) => {
    const active = btn.dataset.subtab === subtab;
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-selected", String(active));
  });
  document.querySelectorAll("#view-stickers .subtab-panel").forEach((panel) => {
    panel.classList.toggle("active", panel.id === `subtab-${subtab}`);
  });
  if (subtab === "custom-request") renderCustomOrders();
}

/* ==================== Topbar & Header State ==================== */

function renderTopbar() {
  const user = backend.getCurrentUser();
  const activePack = backend.getActivePack();
  document.getElementById("topbar-pack-pill").textContent = activePack.name;
  document.getElementById("auth-trigger-label").textContent = user?.username ? `@${user.username}` : "Sign In";

  const dot = document.getElementById("sync-status-dot");
  const label = document.getElementById("sync-status-label");
  if (backend.mode === "supabase") {
    dot.className = "status-dot status-active";
    label.textContent = "Supabase Cloud";
  } else {
    dot.className = "status-dot status-local";
    label.textContent = "Local Demo";
  }

  const pendingCount = state.social.incoming.length;
  const badge = document.getElementById("nav-social-badge");
  if (badge) {
    badge.textContent = String(pendingCount);
    badge.style.display = pendingCount > 0 ? "inline-flex" : "none";
  }
}

/* ==================== View 1: Calendar, Widget & Insights ==================== */

function renderCalendar() {
  const grid = document.getElementById("days-grid");
  const label = document.getElementById("current-month-label");
  if (!grid || !label) return;

  const year = state.currentDate.getFullYear();
  const month = state.currentDate.getMonth();
  label.textContent = new Date(year, month, 1).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  const firstWeekday = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const allPacks = backend.getAllPacks();

  grid.innerHTML = "";

  for (let i = 0; i < firstWeekday; i++) {
    const empty = document.createElement("div");
    empty.className = "day-cell empty";
    grid.appendChild(empty);
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    const log = state.logs[dateStr];
    const isToday = dateStr === state.todayStr;
    const isFuture = dateStr > state.todayStr;

    const cell = document.createElement("button");
    cell.type = "button";
    cell.className = "day-cell";
    if (isToday) cell.classList.add("is-today", "clickable");
    if (isFuture) cell.classList.add("is-future");
    if (log) cell.classList.add("has-log", "clickable");

    const num = document.createElement("span");
    num.className = "day-num";
    num.textContent = String(day);
    cell.appendChild(num);

    if (log) {
      const visual = resolveStickerVisual(log, allPacks);
      const node = createStickerVisualNode(visual, log.emotion);
      if (node.tagName === "IMG") node.className = "day-sticker-img";
      else node.className = "day-sticker-char";
      cell.appendChild(node);
    }

    if (isToday) {
      cell.addEventListener("click", () => openLoggerModal());
    } else if (log) {
      cell.addEventListener("click", () => openDetailsModal(dateStr, log));
    } else {
      cell.disabled = true;
    }

    grid.appendChild(cell);
  }

  renderInsights(year, month, daysInMonth);
}

function renderInsights(year, month, daysInMonth) {
  let streak = 0;
  const cursor = new Date();
  if (!state.logs[getLocalDateString(cursor)]) {
    cursor.setDate(cursor.getDate() - 1);
  }
  while (state.logs[getLocalDateString(cursor)]) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }

  const prefix = `${year}-${String(month + 1).padStart(2, "0")}-`;
  let loggedThisMonth = 0;
  const freq = {};
  for (const [k, v] of Object.entries(state.logs)) {
    if (k.startsWith(prefix)) {
      loggedThisMonth++;
      if (v?.emotion) freq[v.emotion] = (freq[v.emotion] || 0) + 1;
    }
  }

  let dominant = "None";
  let maxCount = 0;
  for (const [emo, count] of Object.entries(freq)) {
    if (count > maxCount) {
      maxCount = count;
      dominant = emo;
    }
  }

  document.getElementById("streak-val").textContent = `${streak} ${streak === 1 ? "day" : "days"}`;
  document.getElementById("logged-count-val").textContent = `${loggedThisMonth}/${daysInMonth}`;
  document.getElementById("dominant-emotion-val").textContent = dominant;
}

function populateWidgetTargetMenu() {
  const menu = document.getElementById("widget-target-menu");
  const triggerLabel = document.getElementById("widget-target-trigger-label");
  if (!menu || !triggerLabel) return;

  const target = backend.getWidgetTarget();
  const options = [{ value: "self", label: "My Mood" }];
  for (const fr of state.social.friends) {
    options.push({ value: fr.user.id, label: `${fr.user.displayName} (@${fr.user.username})` });
  }

  const activeOpt = options.find((o) => o.value === target.userId) || options[0];
  triggerLabel.textContent = activeOpt.value === "self" ? "My Mood" : activeOpt.label.split(" (")[0];

  menu.innerHTML = "";
  for (const opt of options) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `custom-select-option${opt.value === activeOpt.value ? " selected" : ""}`;
    btn.dataset.value = opt.value;
    btn.textContent = opt.label;
    menu.appendChild(btn);
  }
}

function renderWidgetPreview() {
  populateWidgetTargetMenu();
  const container = document.getElementById("widget-days-container");
  const titleEl = document.getElementById("widget-header-title");
  const subEl = document.getElementById("widget-header-subtitle");
  if (!container) return;

  const target = backend.getWidgetTarget();
  let sourceLogs = state.logs;
  let headerTitle = "Mood Trend";
  let headerSub = "Home Screen";

  if (target.userId && target.userId !== "self") {
    const friend = state.social.friends.find((f) => f.user.id === target.userId);
    if (friend) {
      sourceLogs = state.social.friendLogs[friend.user.id] || {};
      headerTitle = `${friend.user.displayName.split(" ")[0]}'s Mood`;
      headerSub = `@${friend.user.username}`;
    } else {
      backend.setWidgetTarget("self", "My Mood");
    }
  }

  titleEl.textContent = headerTitle;
  subEl.textContent = headerSub;

  const settingsTarget = document.getElementById("settings-widget-target-text");
  if (settingsTarget) {
    settingsTarget.textContent = target.userId === "self" ? "My Mood (Own Daily Log)" : `${headerTitle} (${headerSub})`;
  }

  const allPacks = backend.getAllPacks();
  const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  container.innerHTML = "";

  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date();
    d.setDate(d.getDate() - offset);
    const key = getLocalDateString(d);
    const log = sourceLogs[key];
    const isToday = offset === 0;

    const col = document.createElement("div");
    col.className = `widget-day-col${isToday ? " is-today" : ""}`;

    const dayLabel = document.createElement("span");
    dayLabel.className = "widget-day-label";
    dayLabel.textContent = dayNames[d.getDay()];

    const visualWrap = document.createElement("div");
    visualWrap.className = "widget-day-visual";
    if (log) {
      visualWrap.appendChild(createStickerVisualNode(resolveStickerVisual(log, allPacks), log.emotion));
    } else {
      const dot = document.createElement("span");
      dot.className = "widget-empty-dot";
      visualWrap.appendChild(dot);
    }

    const num = document.createElement("span");
    num.className = "widget-day-date";
    num.textContent = String(d.getDate());

    col.append(dayLabel, visualWrap, num);
    container.appendChild(col);
  }
}

/* ==================== Logger & Details Modals ==================== */

function openLoggerModal(preselectedEmotion = null, detectedVia = "manual") {
  const modal = document.getElementById("logger-modal");
  const activePack = backend.getActivePack();
  const existing = state.logs[state.todayStr];

  state.loggerCategory = "all";
  state.detectedVia = detectedVia;
  state.selectedSticker = null;

  document.getElementById("logger-date-label").textContent = formatReadableDate(state.todayStr);
  document.getElementById("logger-active-pack-name").textContent = activePack.name;
  document.getElementById("logger-comment-input").value = existing?.comment || "";
  document.getElementById("logger-biometric-badge").style.display =
    detectedVia === "biometric" ? "inline-flex" : "none";

  // Pre-select biometric match or existing today's sticker
  const targetName = preselectedEmotion || existing?.emotion;
  if (targetName) {
    const match = activePack.stickers.find(
      (s) => s.name.toLowerCase() === targetName.toLowerCase()
    );
    state.selectedSticker = match || activePack.stickers[0] || null;
  }

  document.querySelectorAll("#modal-categories-container .modal-tab").forEach((t) => {
    t.classList.toggle("active", t.dataset.category === "all");
  });

  renderLoggerStickerGrid();
  modal.style.display = "flex";
}

function renderLoggerStickerGrid() {
  const grid = document.getElementById("stickers-selector-grid");
  const submitBtn = document.getElementById("logger-submit-btn");
  const activePack = backend.getActivePack();

  const items = activePack.stickers.filter(
    (s) => state.loggerCategory === "all" || s.category === state.loggerCategory
  );

  grid.innerHTML = "";
  for (const sticker of items) {
    const btn = document.createElement("button");
    btn.type = "button";
    const isSel = state.selectedSticker?.name === sticker.name;
    btn.className = `selector-sticker-btn${isSel ? " selected" : ""}`;

    const visual = sticker.char
      ? { type: "char", char: sticker.char }
      : { type: "img", src: sticker.url || `./assets/${encodeURIComponent(sticker.file)}` };
    btn.appendChild(createStickerVisualNode(visual, sticker.name));

    const name = document.createElement("span");
    name.textContent = sticker.name;
    btn.appendChild(name);

    btn.addEventListener("click", () => {
      state.selectedSticker = sticker;
      renderLoggerStickerGrid();
    });
    grid.appendChild(btn);
    if (isSel) {
      requestAnimationFrame(() => btn.scrollIntoView({ block: "nearest" }));
    }
  }

  submitBtn.disabled = !state.selectedSticker;
}

async function saveTodayMood() {
  if (!state.selectedSticker) return;
  const activePack = backend.getActivePack();
  const comment = document.getElementById("logger-comment-input").value.trim();

  const payload = {
    emotion: state.selectedSticker.name,
    file: state.selectedSticker.file || state.selectedSticker.char || "Smile.png",
    stickerUrl: state.selectedSticker.url || undefined,
    char: state.selectedSticker.char || undefined,
    packId: activePack.id,
    comment,
    detectedVia: state.detectedVia,
  };

  state.logs = await backend.saveLog(state.todayStr, payload);
  document.getElementById("logger-modal").style.display = "none";
  renderCalendar();
  renderWidgetPreview();
  syncNativeWidget();
  showToast(`Saved "${payload.emotion}" for today`);
}

function openDetailsModal(dateStr, log) {
  const modal = document.getElementById("details-modal");
  document.getElementById("details-date-label").textContent = formatReadableDate(dateStr);
  document.getElementById("details-emotion-title").textContent = log.emotion || "Logged Mood";
  document.getElementById("details-comment-text").textContent =
    log.comment || "No status comment recorded for this day.";

  const frame = document.getElementById("details-sticker-frame");
  frame.innerHTML = "";
  frame.appendChild(createStickerVisualNode(resolveStickerVisual(log, backend.getAllPacks()), log.emotion));
  modal.style.display = "flex";
}

/* ==================== View 2A: Stickers Gallery ==================== */

function renderStickersGallery() {
  const packs = backend.getAllPacks();
  const activePack = backend.getActivePack();
  const packPills = document.getElementById("gallery-pack-pills");
  const grid = document.getElementById("gallery-grid");

  const currentPackId =
    state.galleryPackId === "active"
      ? activePack.id
      : packs.some((p) => p.id === state.galleryPackId)
        ? state.galleryPackId
        : activePack.id;

  packPills.innerHTML = "";
  for (const pack of packs) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `filter-pill${pack.id === currentPackId ? " active" : ""}`;
    btn.textContent = `${pack.name} (${pack.stickers.length})`;
    btn.addEventListener("click", () => {
      state.galleryPackId = pack.id;
      renderStickersGallery();
    });
    packPills.appendChild(btn);
  }

  const chosenPack = packs.find((p) => p.id === currentPackId) || activePack;
  const q = state.galleryQuery.trim().toLowerCase();
  const filtered = chosenPack.stickers.filter((s) => {
    const matchCat = state.galleryCategory === "all" || s.category === state.galleryCategory;
    const matchQuery =
      !q ||
      s.name.toLowerCase().includes(q) ||
      (s.tags || []).some((t) => t.toLowerCase().includes(q));
    return matchCat && matchQuery;
  });

  grid.innerHTML = "";
  if (filtered.length === 0) {
    grid.innerHTML = `<div class="empty-state-box">No stickers match "${q || state.galleryCategory}".</div>`;
    return;
  }

  for (const sticker of filtered) {
    const tile = document.createElement("button");
    tile.type = "button";
    tile.className = "sticker-tile";

    const visual = sticker.char
      ? { type: "char", char: sticker.char }
      : { type: "img", src: sticker.url || `./assets/${encodeURIComponent(sticker.file)}` };
    tile.appendChild(createStickerVisualNode(visual, sticker.name));

    const name = document.createElement("span");
    name.className = "sticker-tile-name";
    name.textContent = sticker.name;
    tile.appendChild(name);

    tile.addEventListener("click", () => openStickerPreviewModal(sticker, chosenPack));
    grid.appendChild(tile);
  }
}

function openStickerPreviewModal(sticker, pack) {
  state.previewSticker = { sticker, pack };
  document.getElementById("preview-sticker-name").textContent = sticker.name;
  document.getElementById("preview-sticker-pack").textContent = pack.name;

  const frame = document.getElementById("preview-sticker-visual");
  frame.className = "preview-checker-frame checker-bg";
  frame.innerHTML = "";
  const visual = sticker.char
    ? { type: "char", char: sticker.char }
    : { type: "img", src: sticker.url || `./assets/${encodeURIComponent(sticker.file)}` };
  frame.appendChild(createStickerVisualNode(visual, sticker.name));

  document.getElementById("sticker-preview-modal").style.display = "flex";
}

/* ==================== View 2B: AI Sticker Studio (Issues #3 & #12) ==================== */

function renderAiEmotionChips() {
  const container = document.getElementById("ai-emotion-chips");
  const countEl = document.getElementById("ai-emotion-count");
  if (!container) return;

  container.innerHTML = "";
  for (const preset of AI_EMOTION_PRESETS) {
    const chip = document.createElement("button");
    chip.type = "button";
    const selected = state.aiSelectedEmotions.has(preset.name);
    chip.className = `emotion-chip${selected ? " selected" : ""}`;
    chip.textContent = `${preset.emoji} ${preset.name}`;
    chip.addEventListener("click", () => {
      if (state.aiSelectedEmotions.has(preset.name)) {
        if (state.aiSelectedEmotions.size > 1) state.aiSelectedEmotions.delete(preset.name);
      } else {
        state.aiSelectedEmotions.add(preset.name);
      }
      renderAiEmotionChips();
    });
    container.appendChild(chip);
  }
  countEl.textContent = String(state.aiSelectedEmotions.size);
}

async function handleAiGenerate(e) {
  e.preventDefault();
  const prompt = document.getElementById("ai-prompt-input").value.trim();
  const useBackend = document.getElementById("ai-use-backend-check").checked;
  const selected = AI_EMOTION_PRESETS.filter((p) => state.aiSelectedEmotions.has(p.name));

  const btn = document.getElementById("ai-generate-btn");
  const saveBtn = document.getElementById("ai-save-pack-btn");
  const progressWrap = document.getElementById("ai-progress-wrap");
  const progressText = document.getElementById("ai-progress-text");
  const progressPct = document.getElementById("ai-progress-pct");
  const progressBar = document.getElementById("ai-progress-bar");

  btn.disabled = true;
  saveBtn.disabled = true;
  progressWrap.style.display = "flex";

  try {
    const results = await generateTransparentStickerPack({
      prompt,
      style: state.aiStyle,
      referenceDataUrl: state.aiRefDataUrl,
      selectedEmotions: selected,
      useBackend,
      onProgress: (done, total, name) => {
        const pct = Math.round((done / total) * 100);
        progressText.textContent = `Generating ${name} (${done}/${total})...`;
        progressPct.textContent = `${pct}%`;
        progressBar.style.width = `${pct}%`;
      },
    });

    state.aiGeneratedStickers = results;
    renderAiOutputGrid();
    saveBtn.disabled = results.length === 0;
    document.getElementById("ai-output-subtitle").textContent =
      `${results.length} transparent PNG stickers ready (${results[0]?.pipeline || "alpha-matte"})`;
    showToast(`Generated ${results.length} transparent PNG stickers!`);
  } finally {
    btn.disabled = false;
  }
}

function renderAiOutputGrid() {
  const grid = document.getElementById("ai-output-grid");
  grid.innerHTML = "";
  for (const s of state.aiGeneratedStickers) {
    const card = document.createElement("div");
    card.className = "ai-sticker-card";

    const thumb = document.createElement("div");
    thumb.className = "ai-sticker-thumb checker-bg";
    const img = document.createElement("img");
    img.src = s.url;
    img.alt = s.name;
    thumb.appendChild(img);

    const meta = document.createElement("div");
    meta.className = "ai-sticker-meta";
    const label = document.createElement("span");
    label.textContent = s.name;
    const tag = document.createElement("span");
    tag.className = "alpha-tag";
    tag.textContent = "PNG α";
    meta.append(label, tag);

    card.append(thumb, meta);
    grid.appendChild(card);
  }
}

/* ==================== View 2C: Custom Paid Emoji Service (Issue #11) ==================== */

function renderCustomRefThumbs() {
  const row = document.getElementById("custom-refs-list");
  row.innerHTML = "";
  state.customRefImages.forEach((item, idx) => {
    const wrap = document.createElement("div");
    wrap.className = "ref-thumb-item";
    const img = document.createElement("img");
    img.src = item.dataUrl;
    img.alt = item.name;

    const rm = document.createElement("button");
    rm.type = "button";
    rm.className = "ref-thumb-remove";
    rm.textContent = "×";
    rm.addEventListener("click", () => {
      state.customRefImages.splice(idx, 1);
      renderCustomRefThumbs();
    });

    wrap.append(img, rm);
    row.appendChild(wrap);
  });
}

async function renderCustomOrders() {
  state.orders = await backend.getCustomEmojiOrders();
  const list = document.getElementById("custom-orders-list");
  list.innerHTML = "";

  if (state.orders.length === 0) {
    list.innerHTML = `<div class="empty-state-box">No custom avatar pack orders yet. Upload 1–5 selfies on the left to submit a request.</div>`;
    return;
  }

  const stages = [
    { key: "submitted", label: "Submitted" },
    { key: "processing", label: "Processing" },
    { key: "quality_review", label: "QA Review" },
    { key: "delivered", label: "Delivered" },
  ];

  for (const order of state.orders) {
    const card = document.createElement("div");
    card.className = "order-card";

    const top = document.createElement("div");
    top.className = "order-card-top";
    const left = document.createElement("div");
    const title = document.createElement("div");
    title.className = "order-title";
    title.textContent = order.pack_name;
    const meta = document.createElement("div");
    meta.className = "order-meta";
    meta.textContent = `${order.tier === "pro-36" ? "Pro 36-Pack ($19)" : "Studio 12-Pack ($9)"} · ${order.style_preset} · ${order.reference_images?.length || 1} ref(s)`;
    left.append(title, meta);

    const right = document.createElement("div");
    if (order.status !== "delivered") {
      const advBtn = document.createElement("button");
      advBtn.type = "button";
      advBtn.className = "btn btn-outline btn-sm";
      advBtn.textContent = "Advance Stage";
      advBtn.addEventListener("click", async () => {
        const updated = await backend.advanceOrderStage(order.id);
        if (updated?.status === "delivered") {
          const deliveredStickers = await generateTransparentStickerPack({
            prompt: order.notes || order.pack_name,
            style: "3d-vinyl",
            referenceDataUrl: order.reference_images?.[0]?.dataUrl || null,
            selectedEmotions: AI_EMOTION_PRESETS,
            useBackend: false,
          });
          await backend.saveCustomPack({
            name: `${order.pack_name} (Delivered)`,
            description: `Custom commissioned ${order.style_preset} pack`,
            sourceType: "custom_paid",
            stickers: deliveredStickers,
          });
          renderTopbar();
          showToast(`"${order.pack_name}" delivered & activated in Sticker Packs!`);
        } else {
          showToast(`Order moved to "${updated?.status?.replace("_", " ")}"`);
        }
        renderCustomOrders();
      });
      right.appendChild(advBtn);
    } else {
      const doneTag = document.createElement("span");
      doneTag.className = "pill-tag pill-tag-cached";
      doneTag.textContent = "Delivered";
      right.appendChild(doneTag);
    }
    top.append(left, right);

    const stepper = document.createElement("div");
    stepper.className = "order-stepper";
    const curIdx = stages.findIndex((s) => s.key === order.status);
    stages.forEach((st, idx) => {
      const stepEl = document.createElement("div");
      stepEl.className = `order-step${idx < curIdx ? " done" : idx === curIdx ? " current" : ""}`;
      stepEl.textContent = st.label;
      stepper.appendChild(stepEl);
    });

    card.append(top, stepper);
    list.appendChild(card);
  }
}

/* ==================== View 3: Social Friends & Requests (Issues #8 & #9) ==================== */

async function refreshSocial() {
  state.social = await backend.getSocialState();
  renderTopbar();
  renderWidgetPreview();
  if (state.activeView === "social") renderSocialView();
}

function renderSocialView() {
  const { friends, incoming, outgoing, friendLogs } = state.social;
  const widgetTarget = backend.getWidgetTarget();
  const allPacks = backend.getAllPacks();

  document.getElementById("friends-count-badge").textContent =
    `${friends.length} ${friends.length === 1 ? "friend" : "friends"}`;
  document.getElementById("pending-count-badge").textContent =
    `${incoming.length + outgoing.length} pending`;

  const friendsList = document.getElementById("friends-mood-list");
  friendsList.innerHTML = "";

  if (friends.length === 0) {
    friendsList.innerHTML = `<div class="empty-state-box">No accepted friends yet. Search by username or accept a pending request to share moods.</div>`;
  } else {
    for (const fr of friends) {
      const logs = friendLogs[fr.user.id] || {};
      const todayLog = logs[state.todayStr];
      const isPinned = widgetTarget.userId === fr.user.id;

      const card = document.createElement("div");
      card.className = "friend-mood-card";

      const top = document.createElement("div");
      top.className = "friend-mood-top";

      const ident = document.createElement("div");
      ident.className = "friend-identity";

      const avatarBox = document.createElement("div");
      avatarBox.className = "friend-sticker-avatar";
      const visual = todayLog
        ? resolveStickerVisual(todayLog, allPacks)
        : { type: "img", src: fr.user.avatar || "./assets/Smile.png" };
      avatarBox.appendChild(createStickerVisualNode(visual, todayLog?.emotion || fr.user.displayName));

      const nameWrap = document.createElement("div");
      const nameEl = document.createElement("div");
      nameEl.className = "friend-name";
      nameEl.textContent = fr.user.displayName;
      const handleEl = document.createElement("div");
      handleEl.className = "friend-handle";
      handleEl.textContent = `@${fr.user.username} · ${todayLog ? `Feeling ${todayLog.emotion}` : "No mood logged today"}`;
      nameWrap.append(nameEl, handleEl);
      ident.append(avatarBox, nameWrap);

      const actions = document.createElement("div");
      actions.className = "btn-row";
      const pinBtn = document.createElement("button");
      pinBtn.type = "button";
      pinBtn.className = isPinned ? "btn btn-primary btn-sm" : "btn btn-outline btn-sm";
      pinBtn.textContent = isPinned ? "Pinned to Widget" : "Pin to Widget";
      pinBtn.addEventListener("click", () => {
        if (isPinned) {
          backend.setWidgetTarget("self", "My Mood");
          showToast("Widget reset to your own mood");
        } else {
          backend.setWidgetTarget(fr.user.id, fr.user.displayName);
          showToast(`Pinned ${fr.user.displayName}'s mood to Home Widget`);
        }
        renderWidgetPreview();
        syncNativeWidget();
        renderSocialView();
      });

      const removeBtn = document.createElement("button");
      removeBtn.type = "button";
      removeBtn.className = "btn btn-danger-outline btn-sm";
      removeBtn.textContent = "Remove";
      removeBtn.addEventListener("click", async () => {
        await backend.removeFriend(fr.id);
        if (isPinned) backend.setWidgetTarget("self", "My Mood");
        showToast(`Removed @${fr.user.username}`);
        await refreshSocial();
      });

      actions.append(pinBtn, removeBtn);
      top.append(ident, actions);
      card.appendChild(top);

      if (todayLog?.comment) {
        const quote = document.createElement("div");
        quote.className = "friend-quote";
        quote.textContent = `"${todayLog.comment}"`;
        card.appendChild(quote);
      }

      const strip = document.createElement("div");
      strip.className = "friend-mini-strip";
      for (let off = 6; off >= 0; off--) {
        const d = new Date();
        d.setDate(d.getDate() - off);
        const k = getLocalDateString(d);
        const pill = document.createElement("span");
        pill.className = "mini-day-pill";
        pill.title = k;
        if (logs[k]) {
          pill.appendChild(createStickerVisualNode(resolveStickerVisual(logs[k], allPacks), logs[k].emotion));
        } else {
          const dot = document.createElement("span");
          dot.className = "widget-empty-dot";
          pill.appendChild(dot);
        }
        strip.appendChild(pill);
      }
      card.appendChild(strip);
      friendsList.appendChild(card);
    }
  }

  // Incoming & Outgoing Requests
  const reqList = document.getElementById("friend-requests-list");
  reqList.innerHTML = "";
  if (incoming.length === 0 && outgoing.length === 0) {
    reqList.innerHTML = `<div class="empty-state-box">No pending friend requests.</div>`;
    return;
  }

  for (const req of incoming) {
    const row = document.createElement("div");
    row.className = "request-row";

    const userBox = document.createElement("div");
    userBox.className = "request-user";
    const img = document.createElement("img");
    img.className = "request-avatar";
    img.src = req.user.avatar || "./assets/Smile.png";
    img.alt = req.user.displayName;
    const text = document.createElement("div");
    const n = document.createElement("div");
    n.className = "friend-name";
    n.textContent = req.user.displayName;
    const h = document.createElement("div");
    h.className = "friend-handle";
    h.textContent = `@${req.user.username} wants to connect`;
    text.append(n, h);
    userBox.append(img, text);

    const btns = document.createElement("div");
    btns.className = "btn-row";

    const acceptBtn = document.createElement("button");
    acceptBtn.type = "button";
    acceptBtn.className = "btn btn-primary btn-sm";
    acceptBtn.textContent = "Accept";
    acceptBtn.addEventListener("click", async () => {
      await backend.respondFriendRequest(req.id, "accepted");
      showToast(`You and @${req.user.username} are now friends!`);
      await refreshSocial();
    });

    const declineBtn = document.createElement("button");
    declineBtn.type = "button";
    declineBtn.className = "btn btn-outline btn-sm";
    declineBtn.textContent = "Decline";
    declineBtn.addEventListener("click", async () => {
      await backend.respondFriendRequest(req.id, "declined");
      showToast(`Declined @${req.user.username}`);
      await refreshSocial();
    });

    btns.append(acceptBtn, declineBtn);
    row.append(userBox, btns);
    reqList.appendChild(row);
  }

  for (const req of outgoing) {
    const row = document.createElement("div");
    row.className = "request-row";

    const userBox = document.createElement("div");
    userBox.className = "request-user";
    const img = document.createElement("img");
    img.className = "request-avatar";
    img.src = req.user.avatar || "./assets/Smile.png";
    img.alt = req.user.displayName;
    const text = document.createElement("div");
    const n = document.createElement("div");
    n.className = "friend-name";
    n.textContent = req.user.displayName;
    const h = document.createElement("div");
    h.className = "friend-handle";
    h.textContent = `@${req.user.username} · Sent request`;
    text.append(n, h);
    userBox.append(img, text);

    const cancelBtn = document.createElement("button");
    cancelBtn.type = "button";
    cancelBtn.className = "btn btn-outline btn-sm";
    cancelBtn.textContent = "Cancel";
    cancelBtn.addEventListener("click", async () => {
      await backend.removeFriend(req.id);
      showToast("Cancelled friend request");
      await refreshSocial();
    });

    row.append(userBox, cancelBtn);
    reqList.appendChild(row);
  }
}

/* ==================== View 4: Settings & Sticker Pack Manager (Issues #4, #5, #7) ==================== */

function renderSettingsView() {
  const user = backend.getCurrentUser();
  document.getElementById("settings-account-avatar").textContent = (user?.displayName || "Y")[0].toUpperCase();
  document.getElementById("settings-account-name").textContent = user?.displayName || "Local User";
  document.getElementById("settings-account-meta").textContent =
    `@${user?.username || "you"}${user?.email ? ` · ${user.email}` : ""} · ${user?.provider || "demo"}`;

  document.getElementById("supabase-url-input").value = backend.config?.url || "";
  document.getElementById("supabase-key-input").value = backend.config?.anonKey || "";

  const packs = backend.getAllPacks();
  const list = document.getElementById("settings-packs-list");
  list.innerHTML = "";

  for (const pack of packs) {
    const row = document.createElement("div");
    row.className = `pack-row-card${pack.active ? " active-pack" : ""}`;

    const left = document.createElement("div");
    left.className = "pack-info-left";

    const thumb = document.createElement("div");
    thumb.className = "pack-thumb-box";
    if (pack.preview && (pack.preview.startsWith(".") || pack.preview.startsWith("http") || pack.preview.startsWith("data:"))) {
      const img = document.createElement("img");
      img.src = pack.preview;
      img.alt = pack.name;
      img.onerror = () => {
        img.onerror = null;
        img.src = "./assets/Happy.png";
      };
      thumb.appendChild(img);
    } else {
      thumb.textContent = pack.preview || "😀";
    }

    const meta = document.createElement("div");
    const titleRow = document.createElement("div");
    titleRow.className = "pack-title-row";
    const nameEl = document.createElement("span");
    nameEl.className = "pack-name";
    nameEl.textContent = pack.name;
    titleRow.appendChild(nameEl);

    if (pack.active) {
      const activeTag = document.createElement("span");
      activeTag.className = "pill-tag pill-tag-active";
      activeTag.textContent = "Active";
      titleRow.appendChild(activeTag);
    }
    if (pack.downloaded) {
      const cachedTag = document.createElement("span");
      cachedTag.className = "pill-tag pill-tag-cached";
      cachedTag.textContent = "Cached";
      titleRow.appendChild(cachedTag);
    }

    const desc = document.createElement("div");
    desc.className = "muted-hint";
    desc.textContent = `${pack.description} (${pack.stickers.length} stickers)`;
    meta.append(titleRow, desc);
    left.append(thumb, meta);

    const actions = document.createElement("div");
    actions.className = "btn-row";

    if (pack.sourceType === "builtin" && pack.id !== "persona-classic") {
      const dlBtn = document.createElement("button");
      dlBtn.type = "button";
      dlBtn.className = "btn btn-outline btn-sm";
      dlBtn.textContent = pack.downloaded ? "Uncache" : "Download";
      dlBtn.addEventListener("click", () => {
        backend.togglePackDownloaded(pack.id);
        renderSettingsView();
        renderTopbar();
        showToast(pack.downloaded ? `Removed ${pack.name} from cache` : `Downloaded ${pack.name} locally`);
      });
      actions.appendChild(dlBtn);
    }

    if (!pack.active) {
      const activateBtn = document.createElement("button");
      activateBtn.type = "button";
      activateBtn.className = "btn btn-primary btn-sm";
      activateBtn.textContent = "Use Pack";
      activateBtn.addEventListener("click", () => {
        backend.setActivePackId(pack.id);
        renderSettingsView();
        renderTopbar();
        showToast(`Active sticker pack set to "${pack.name}"`);
      });
      actions.appendChild(activateBtn);
    }

    if (pack.sourceType !== "builtin") {
      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "btn btn-danger-outline btn-sm";
      delBtn.textContent = "Delete";
      delBtn.addEventListener("click", () => {
        backend.deleteCustomPack(pack.id);
        renderSettingsView();
        renderTopbar();
        showToast(`Deleted pack "${pack.name}"`);
      });
      actions.appendChild(delBtn);
    }

    row.append(left, actions);
    list.appendChild(row);
  }
}

/* ==================== Wire All Event Listeners ==================== */

function setupBiometricCamera() {
  cameraController = new BiometricCameraController({
    overlayEl: document.getElementById("camera-overlay"),
    videoEl: document.getElementById("camera-video"),
    canvasEl: document.getElementById("camera-canvas"),
    onDetection: (result) => {
      const pct = Math.round((result.confidence || 0.85) * 100);
      document.getElementById("camera-detected-emotion").textContent = result.sticker?.name || result.emotion;
      document.getElementById("camera-confidence-pct").textContent = `${pct}%`;
      document.getElementById("camera-confidence-bar").style.width = `${pct}%`;
      if (result.sticker?.file) {
        document.getElementById("camera-detected-img").src = `./assets/${encodeURIComponent(result.sticker.file)}`;
      }
    },
    onUseEmotion: (result) => {
      switchView("daily");
      openLoggerModal(result.sticker?.name || "Happy", "biometric");
    },
  });

  document.getElementById("nav-camera-btn").addEventListener("click", () => cameraController.open());
  document.getElementById("quick-scan-btn").addEventListener("click", () => cameraController.open());
  document.getElementById("camera-close-btn").addEventListener("click", () => cameraController.close());
  document.getElementById("camera-flip-btn").addEventListener("click", () => cameraController.flipCamera());
  document.getElementById("camera-use-btn").addEventListener("click", () => cameraController.commitCurrentEmotion());
}

function wireEvents() {
  // Global click closes custom selects
  document.addEventListener("click", () => closeAllCustomSelects());

  // Bottom navigation
  document.querySelectorAll(".bottom-nav-item").forEach((btn) => {
    btn.addEventListener("click", () => switchView(btn.dataset.nav));
  });

  // Topbar shortcuts
  document.getElementById("sync-status-pill").addEventListener("click", () => switchView("settings"));
  document.getElementById("auth-trigger-btn").addEventListener("click", () => {
    document.getElementById("auth-modal").style.display = "flex";
  });

  // Calendar controls
  document.getElementById("prev-month-btn").addEventListener("click", () => {
    state.currentDate.setMonth(state.currentDate.getMonth() - 1);
    renderCalendar();
  });
  document.getElementById("next-month-btn").addEventListener("click", () => {
    state.currentDate.setMonth(state.currentDate.getMonth() + 1);
    renderCalendar();
  });
  document.getElementById("quick-log-btn").addEventListener("click", () => openLoggerModal());

  // Custom selects
  bindCustomSelect("widget-target-select", (val, label) => {
    backend.setWidgetTarget(val, label);
    renderWidgetPreview();
    syncNativeWidget();
    showToast(val === "self" ? "Widget showing your daily mood" : `Widget pinned to ${label.split(" (")[0]}`);
  });
  bindCustomSelect("ai-style-select", (val) => {
    state.aiStyle = val;
  });
  bindCustomSelect("custom-style-select", (val) => {
    state.customStyle = val;
  });

  // Logger modal
  document.getElementById("logger-close-btn").addEventListener("click", () => {
    document.getElementById("logger-modal").style.display = "none";
  });
  document.getElementById("logger-cancel-btn").addEventListener("click", () => {
    document.getElementById("logger-modal").style.display = "none";
  });
  document.getElementById("logger-submit-btn").addEventListener("click", saveTodayMood);
  document.querySelectorAll("#modal-categories-container .modal-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      state.loggerCategory = tab.dataset.category;
      document.querySelectorAll("#modal-categories-container .modal-tab").forEach((t) => {
        t.classList.toggle("active", t === tab);
      });
      renderLoggerStickerGrid();
    });
  });

  // Details modal
  const closeDetails = () => (document.getElementById("details-modal").style.display = "none");
  document.getElementById("details-close-btn").addEventListener("click", closeDetails);
  document.getElementById("details-dismiss-btn").addEventListener("click", closeDetails);

  // Stickers subtabs & gallery
  document.querySelectorAll("#stickers-subtabs .segmented-tab").forEach((btn) => {
    btn.addEventListener("click", () => switchStickersSubtab(btn.dataset.subtab));
  });
  document.querySelectorAll("#gallery-category-pills .filter-pill").forEach((pill) => {
    pill.addEventListener("click", () => {
      state.galleryCategory = pill.dataset.cat;
      document.querySelectorAll("#gallery-category-pills .filter-pill").forEach((p) => {
        p.classList.toggle("active", p === pill);
      });
      renderStickersGallery();
    });
  });
  document.getElementById("gallery-search-input").addEventListener("input", (e) => {
    state.galleryQuery = e.target.value;
    renderStickersGallery();
  });

  // Sticker Preview modal
  document.getElementById("preview-close-btn").addEventListener("click", () => {
    document.getElementById("sticker-preview-modal").style.display = "none";
  });
  document.getElementById("preview-copy-btn").addEventListener("click", async () => {
    const item = state.previewSticker?.sticker;
    if (!item) return;
    try {
      await navigator.clipboard.writeText(item.char || item.name);
      showToast(`Copied "${item.name}" to clipboard`);
    } catch {
      showToast(`Ready to share "${item.name}"`);
    }
  });
  document.getElementById("preview-download-btn").addEventListener("click", () => {
    const item = state.previewSticker?.sticker;
    if (!item) return;
    const src = item.url || (item.file?.includes(".") ? `./assets/${encodeURIComponent(item.file)}` : null);
    if (!src) {
      showToast("System emoji can be copied directly");
      return;
    }
    const a = document.createElement("a");
    a.href = src;
    a.download = `${item.name.replace(/\s+/g, "_")}.png`;
    a.click();
    showToast(`Downloading ${item.name}.png`);
  });
  document.getElementById("preview-log-btn").addEventListener("click", () => {
    const item = state.previewSticker;
    if (!item) return;
    document.getElementById("sticker-preview-modal").style.display = "none";
    backend.setActivePackId(item.pack.id);
    renderTopbar();
    switchView("daily");
    openLoggerModal(item.sticker.name, "manual");
  });

  // AI Studio
  document.getElementById("ai-select-all-btn").addEventListener("click", () => {
    state.aiSelectedEmotions = new Set(AI_EMOTION_PRESETS.map((e) => e.name));
    renderAiEmotionChips();
  });
  document.getElementById("ai-select-core-btn").addEventListener("click", () => {
    state.aiSelectedEmotions = new Set(AI_EMOTION_PRESETS.slice(0, 8).map((e) => e.name));
    renderAiEmotionChips();
  });
  document.getElementById("ai-ref-upload").addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      state.aiRefDataUrl = reader.result;
      document.getElementById("ai-ref-preview-img").src = state.aiRefDataUrl;
      document.getElementById("ai-ref-preview-wrap").style.display = "inline-flex";
      document.getElementById("ai-ref-hint").style.display = "none";
    };
    reader.readAsDataURL(file);
  });
  document.getElementById("ai-ref-clear-btn").addEventListener("click", () => {
    state.aiRefDataUrl = null;
    document.getElementById("ai-ref-upload").value = "";
    document.getElementById("ai-ref-preview-wrap").style.display = "none";
    document.getElementById("ai-ref-hint").style.display = "inline";
  });
  document.getElementById("ai-studio-form").addEventListener("submit", handleAiGenerate);
  document.getElementById("ai-save-pack-btn").addEventListener("click", async () => {
    if (state.aiGeneratedStickers.length === 0) return;
    const name = document.getElementById("ai-pack-name").value.trim() || "My AI Sticker Pack";
    const saved = await backend.saveCustomPack({
      name,
      description: `${state.aiGeneratedStickers.length} transparent PNG (${state.aiStyle}) stickers`,
      sourceType: "ai",
      stylePreset: state.aiStyle,
      stickers: state.aiGeneratedStickers,
    });
    renderTopbar();
    state.galleryPackId = saved.id;
    showToast(`Saved & activated "${saved.name}"!`);
    switchStickersSubtab("gallery");
    renderStickersGallery();
  });

  // Custom Paid Emoji Service
  document.querySelectorAll("#custom-tier-grid .tier-card").forEach((card) => {
    card.addEventListener("click", () => {
      state.customTier = card.dataset.tier;
      document.querySelectorAll("#custom-tier-grid .tier-card").forEach((c) => {
        c.classList.toggle("active", c === card);
      });
      document.getElementById("custom-order-submit-btn").textContent =
        state.customTier === "pro-36"
          ? "Submit Custom Emoji Request · $19"
          : "Submit Custom Emoji Request · $9";
    });
  });

  document.getElementById("custom-refs-input").addEventListener("change", (e) => {
    const files = [...(e.target.files || [])].slice(0, 5 - state.customRefImages.length);
    for (const file of files) {
      const reader = new FileReader();
      reader.onload = () => {
        state.customRefImages.push({ name: file.name, dataUrl: reader.result });
        renderCustomRefThumbs();
      };
      reader.readAsDataURL(file);
    }
  });

  document.getElementById("custom-add-sample-btn").addEventListener("click", () => {
    if (state.customRefImages.length >= 5) return;
    state.customRefImages.push({
      name: `sample-selfie-${state.customRefImages.length + 1}.png`,
      dataUrl: "./assets/Wonderful smile.png",
    });
    renderCustomRefThumbs();
  });

  document.getElementById("custom-order-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const packName = document.getElementById("custom-pack-name").value.trim();
    const notes = document.getElementById("custom-notes-input").value.trim();
    if (!packName) return;

    await backend.submitCustomEmojiOrder({
      packName,
      stylePreset: state.customStyle,
      tier: state.customTier,
      notes,
      referenceImages: [...state.customRefImages],
    });
    document.getElementById("custom-pack-name").value = "";
    document.getElementById("custom-notes-input").value = "";
    state.customRefImages = [];
    renderCustomRefThumbs();
    await renderCustomOrders();
    showToast(`Submitted custom request "${packName}"`);
  });

  // Social Search
  document.getElementById("friend-search-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const q = document.getElementById("friend-search-input").value;
    const results = await backend.searchUsers(q);
    const box = document.getElementById("friend-search-results");
    box.innerHTML = "";

    if (results.length === 0) {
      box.innerHTML = `<div class="empty-state-box">No users found for "${q}". Try "jordan", "maya", or "sam".</div>`;
      return;
    }

    const acceptedIds = new Set(state.social.friends.map((f) => f.user.id));
    const pendingIds = new Set([
      ...state.social.incoming.map((f) => f.user.id),
      ...state.social.outgoing.map((f) => f.user.id),
    ]);

    for (const user of results) {
      const row = document.createElement("div");
      row.className = "request-row";

      const userBox = document.createElement("div");
      userBox.className = "request-user";
      const img = document.createElement("img");
      img.className = "request-avatar";
      img.src = user.avatar || "./assets/Smile.png";
      img.alt = user.displayName;
      const text = document.createElement("div");
      const n = document.createElement("div");
      n.className = "friend-name";
      n.textContent = user.displayName;
      const h = document.createElement("div");
      h.className = "friend-handle";
      h.textContent = `@${user.username} · ${user.email}`;
      text.append(n, h);
      userBox.append(img, text);

      const actionWrap = document.createElement("div");
      if (acceptedIds.has(user.id)) {
        const tag = document.createElement("span");
        tag.className = "pill-tag pill-tag-cached";
        tag.textContent = "Friends";
        actionWrap.appendChild(tag);
      } else if (pendingIds.has(user.id)) {
        const tag = document.createElement("span");
        tag.className = "pill-tag";
        tag.textContent = "Pending";
        actionWrap.appendChild(tag);
      } else {
        const addBtn = document.createElement("button");
        addBtn.type = "button";
        addBtn.className = "btn btn-primary btn-sm";
        addBtn.textContent = "Add Friend";
        addBtn.addEventListener("click", async () => {
          await backend.sendFriendRequest(user.id);
          showToast(`Friend request sent to @${user.username}`);
          await refreshSocial();
          document.getElementById("friend-search-form").dispatchEvent(new Event("submit"));
        });
        actionWrap.appendChild(addBtn);
      }

      row.append(userBox, actionWrap);
      box.appendChild(row);
    }
  });

  // Settings actions
  document.getElementById("settings-open-ai-btn").addEventListener("click", () => {
    switchView("stickers");
    switchStickersSubtab("ai-studio");
  });
  document.getElementById("settings-custom-request-btn").addEventListener("click", () => {
    switchView("stickers");
    switchStickersSubtab("custom-request");
  });
  document.getElementById("settings-auth-btn").addEventListener("click", () => {
    document.getElementById("auth-modal").style.display = "flex";
  });
  document.getElementById("settings-signout-btn").addEventListener("click", async () => {
    await backend.signOut();
    renderTopbar();
    renderSettingsView();
    showToast("Signed out");
  });
  document.getElementById("settings-sync-widget-btn").addEventListener("click", () => {
    syncNativeWidget();
    showToast("Home screen widget data synced");
  });

  document.getElementById("supabase-config-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const url = document.getElementById("supabase-url-input").value;
    const key = document.getElementById("supabase-key-input").value;
    const res = await backend.connectSupabase(url, key, true);
    renderTopbar();
    if (res.connected) {
      state.logs = await backend.getLogs();
      await refreshSocial();
      renderCalendar();
      showToast("Connected to Supabase Cloud!");
    } else {
      showToast(res.error ? `Supabase connection failed: ${res.error}` : "Switched to Local Demo Mode");
    }
  });

  document.getElementById("supabase-disconnect-btn").addEventListener("click", async () => {
    await backend.connectSupabase("", "", true);
    document.getElementById("supabase-url-input").value = "";
    document.getElementById("supabase-key-input").value = "";
    renderTopbar();
    showToast("Switched to Local Demo Mode");
  });

  // Auth modal
  document.getElementById("auth-close-btn").addEventListener("click", () => {
    document.getElementById("auth-modal").style.display = "none";
  });
  document.querySelectorAll("#auth-mode-tabs .segmented-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      state.authMode = tab.dataset.authMode;
      document.querySelectorAll("#auth-mode-tabs .segmented-tab").forEach((t) => {
        t.classList.toggle("active", t === tab);
      });
      const isSignup = state.authMode === "signup";
      document.getElementById("auth-username-group").style.display = isSignup ? "flex" : "none";
      document.getElementById("auth-submit-btn").textContent = isSignup ? "Create Account" : "Sign In";
    });
  });

  document.getElementById("auth-google-btn").addEventListener("click", async () => {
    try {
      await backend.signInWithGoogle();
      document.getElementById("auth-modal").style.display = "none";
      renderTopbar();
      renderSettingsView();
      showToast("Signed in with Google");
    } catch (err) {
      showToast(`Google auth error: ${err.message}`);
    }
  });

  document.getElementById("auth-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const username = document.getElementById("auth-username-input").value.trim();
    const email = document.getElementById("auth-email-input").value.trim();
    const password = document.getElementById("auth-password-input").value;
    try {
      if (state.authMode === "signup") {
        await backend.signUpWithEmail(username, email, password);
        showToast("Account created!");
      } else {
        await backend.signInWithEmail(email, password);
        showToast("Signed in!");
      }
      document.getElementById("auth-modal").style.display = "none";
      state.logs = await backend.getLogs();
      await refreshSocial();
      renderCalendar();
      renderSettingsView();
    } catch (err) {
      showToast(`Auth failed: ${err.message}`);
    }
  });

  // Rollover check when user returns to tab after midnight
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) checkDateRollover(false);
  });
}

/* ==================== Bootstrap ==================== */

async function init() {
  await backend.init();
  state.logs = await backend.getLogs();
  state.social = await backend.getSocialState();
  state.orders = await backend.getCustomEmojiOrders();

  setupBiometricCamera();
  wireEvents();
  renderTopbar();
  renderCalendar();
  renderWidgetPreview();
  renderAiEmotionChips();
  renderStickersGallery();
  syncNativeWidget();
  scheduleMidnightRollover();

  // Deep link support from Landing Page (e.g. #custom-request or #ai-studio)
  if (window.location.hash === "#custom-request") {
    switchView("stickers");
    switchStickersSubtab("custom-request");
  } else if (window.location.hash === "#ai-studio") {
    switchView("stickers");
    switchStickersSubtab("ai-studio");
  } else if (window.location.hash === "#social") {
    switchView("social");
  }

  // Register PWA service worker safely
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }
}

init();
