// JS Controller for Persona Daily App

document.addEventListener("DOMContentLoaded", () => {
  // 36 Persona Custom Stickers grouped into 5 categories
  const STICKERS = [
    { name: "Neutral", file: "Neutral.png", category: "positive" },
    { name: "Happy", file: "Happy.png", category: "positive" },
    { name: "Just sad", file: "Just sad.png", category: "down" },
    { name: "Angry", file: "Angry.png", category: "reactive" },
    { name: "Wow", file: "Wow.png", category: "surprised" },
    { name: "In love", file: "In love.png", category: "cute" },
    { name: "Amazed", file: "Amazed.png", category: "surprised" },
    { name: "Expressionless", file: "Expressionless.png", category: "down" },
    { name: "Crying a lot", file: "Crying a lot.png", category: "down" },
    { name: "Cute wink", file: "Cute wink.png", category: "cute" },
    { name: "Cutie face", file: "Cutie face.png", category: "cute" },
    { name: "Happy Inside", file: "Happy Inside.png", category: "positive" },
    { name: "Nervous Blush", file: "Nervous Blush.png", category: "reactive" },
    { name: "Huh", file: "Huh.png", category: "reactive" },
    { name: "Oof", file: "Oof.png", category: "reactive" },
    { name: "Laughing", file: "Laughing.png", category: "positive" },
    { name: "Lot of anger", file: "Lot of Anger.png", category: "reactive" },
    { name: "Happy with teeth", file: "Happy with teeth.png", category: "positive" },
    { name: "Not happy", file: "Not happy.png", category: "down" },
    { name: "Little amazed", file: "Little amazed.png", category: "surprised" },
    { name: "Nervous", file: "Nervous.png", category: "reactive" },
    { name: "Passed out", file: "Passed out.png", category: "down" },
    { name: "Relaxed", file: "Relaxed.png", category: "positive" },
    { name: "Rolling eyes", file: "Rolling eyes.png", category: "reactive" },
    { name: "Shock Neutral", file: "Shock Neutral.png", category: "surprised" },
    { name: "Shy", file: "Shy.png", category: "cute" },
    { name: "Sick", file: "Sick.png", category: "down" },
    { name: "Sleep", file: "Sleep.png", category: "down" },
    { name: "Smile", file: "Smile.png", category: "positive" },
    { name: "Swaggy", file: "Swaggy.png", category: "positive" },
    { name: "Sobbing", file: "Sobbing.png", category: "down" },
    { name: "Teeth showing", file: "Teeth showing.png", category: "positive" },
    { name: "Troubled", file: "Troubled.png", category: "down" },
    { name: "Very Cutie face", file: "Very Cutie face.png", category: "cute" },
    { name: "Winking", file: "Winking.png", category: "cute" },
    { name: "Wonderful smile", file: "Wonderful smile.png", category: "positive" }
  ];

  // Toast Utilities
  const toast = {
    show(message, icon = "ℹ️", duration = 3000) {
      const container = document.getElementById("toast-container");
      const element = document.createElement("div");
      element.className = "toast";
      element.innerHTML = `<span style="font-size: 1.1rem; margin-right: 0.25rem;">${icon}</span> <span>${message}</span>`;
      container.appendChild(element);
      setTimeout(() => {
        element.classList.add("hide");
        
        let removed = false;
        const removeFn = () => {
          if (!removed) {
            removed = true;
            if (element.parentNode) {
              element.parentNode.removeChild(element);
            }
          }
        };
        element.addEventListener("animationend", removeFn);
        setTimeout(removeFn, 400); // 400ms safety fallback
      }, duration);
    }
  };

  // State Variables
  let displayDate = new Date(); // Month currently viewed on calendar
  let selectedSticker = null; // Currently chosen sticker for logging
  let currentModalCategory = "all"; // Category filter active inside Logger Modal
  const todayStr = getLocalDateString(new Date());

  // Register Custom Android Widget Bridge Plugin
  let WidgetData = null;
  if (window.Capacitor) {
    try {
      const plugins = window.Capacitor.Plugins;
      WidgetData = (plugins && plugins.WidgetData) ? plugins.WidgetData : null;
      if (!WidgetData && typeof window.Capacitor.registerPlugin === "function") {
        WidgetData = window.Capacitor.registerPlugin("WidgetData");
      }
    } catch (e) {
      console.error("Failed to resolve Capacitor WidgetData plugin:", e);
    }
  }

  // Database helpers (localStorage wrapper)
  function getLogs() {
    try {
      const raw = localStorage.getItem("persona_daily_logs");
      if (!raw || raw === "null" || raw === "undefined") return {};
      const parsed = JSON.parse(raw);
      return (parsed && typeof parsed === "object") ? parsed : {};
    } catch (e) {
      console.error("Failed to parse logs from localStorage:", e);
      return {};
    }
  }

  function saveLog(dateKey, logObj) {
    const logs = getLogs();
    logs[dateKey] = logObj;
    localStorage.setItem("persona_daily_logs", JSON.stringify(logs));
    
    // Sync to Android widget SharedPreferences
    if (WidgetData) {
      WidgetData.saveWidgetData({ logs: JSON.stringify(logs) })
        .then(() => console.log("Shared preferences updated for Widget!"))
        .catch(err => console.error("Widget preferences sync error:", err));
    }
  }

  // Hardcode prefilled logs for August 1 to August 8 for all users
  const logs = getLogs();
  const hardcodedDemoDates = {
    "2026-08-01": { emotion: "Neutral", file: "Neutral.png", comment: "Started the month feeling calm and balanced." },
    "2026-08-02": { emotion: "Smile", file: "Smile.png", comment: "Had a nice brunch with friends. Easy Sunday." },
    "2026-08-03": { emotion: "Angry", file: "Angry.png", comment: "Traffic was terrible today. Frustrating start of the week." },
    "2026-08-04": { emotion: "Relaxed", file: "Relaxed.png", comment: "Spent the evening reading. Peaceful." },
    "2026-08-05": { emotion: "Sleep", file: "Sleep.png", comment: "Had a very long coding session, went to bed early." },
    "2026-08-06": { emotion: "In love", file: "In love.png", comment: "Met my soulmate!" },
    "2026-08-07": { emotion: "Wow", file: "Wow.png", comment: "Surprise party for a close friend!" },
    "2026-08-08": { emotion: "Swaggy", file: "Swaggy.png", comment: "Completed a major milestone. Feeling swaggy." }
  };

  let updatedAny = false;
  for (const [dateKey, value] of Object.entries(hardcodedDemoDates)) {
    // Overwrite if entry is missing or contains the old placeholder string
    if (!logs[dateKey] || logs[dateKey].comment === "Felt really happy and appreciated today.") {
      logs[dateKey] = value;
      updatedAny = true;
    }
  }
  if (updatedAny) {
    localStorage.setItem("persona_daily_logs", JSON.stringify(logs));
  }

  // Force widget database sync on startup (delayed to allow Capacitor load)
  setTimeout(() => {
    if (WidgetData) {
      WidgetData.saveWidgetData({ logs: JSON.stringify(getLogs()) })
        .then(() => console.log("Startup Widget logs synchronization completed."))
        .catch(err => console.error("Startup Widget logs sync error:", err));
    }
  }, 500);



  // DOM Selectors
  const currentMonthLabel = document.getElementById("current-month-label");
  const prevMonthBtn = document.getElementById("prev-month-btn");
  const nextMonthBtn = document.getElementById("next-month-btn");
  const daysGrid = document.getElementById("days-grid");

  // Insight DOM nodes
  const streakVal = document.getElementById("streak-val");
  const loggedCountVal = document.getElementById("logged-count-val");
  const dominantEmotionVal = document.getElementById("dominant-emotion-val");

  // Modal 1: Logger
  const loggerModal = document.getElementById("logger-modal");
  const loggerDateLabel = document.getElementById("logger-date-label");
  const loggerCloseBtn = document.getElementById("logger-close-btn");
  const loggerCancelBtn = document.getElementById("logger-cancel-btn");
  const loggerSubmitBtn = document.getElementById("logger-submit-btn");
  const loggerCommentInput = document.getElementById("logger-comment-input");
  const stickersSelectorGrid = document.getElementById("stickers-selector-grid");

  // Modal 2: Details
  const detailsModal = document.getElementById("details-modal");
  const detailsDateLabel = document.getElementById("details-date-label");
  const detailsCloseBtn = document.getElementById("details-close-btn");
  const detailsDismissBtn = document.getElementById("details-dismiss-btn");
  const detailsStickerImg = document.getElementById("details-sticker-img");
  const detailsEmotionTitle = document.getElementById("details-emotion-title");
  const detailsCommentText = document.getElementById("details-comment-text");

  // Initialize Calendar Navigation Event Handlers
  prevMonthBtn.addEventListener("click", () => {
    displayDate.setMonth(displayDate.getMonth() - 1);
    renderCalendar();
  });

  nextMonthBtn.addEventListener("click", () => {
    displayDate.setMonth(displayDate.getMonth() + 1);
    renderCalendar();
  });




  // Render Calendar Grid
  function renderCalendar() {
    daysGrid.innerHTML = "";
    
    const year = displayDate.getFullYear();
    const month = displayDate.getMonth();

    // Set month-year header label
    const monthNames = [
      "January", "February", "March", "April", "May", "June",
      "July", "August", "September", "October", "November", "December"
    ];
    currentMonthLabel.textContent = `${monthNames[month]} ${year}`;

    // Get first day and total days
    const firstDayIndex = new Date(year, month, 1).getDay(); // 0 (Sun) to 6 (Sat)
    const totalDays = new Date(year, month + 1, 0).getDate();

    const logs = getLogs();

    // Pad empty cells at start of month grid
    for (let i = 0; i < firstDayIndex; i++) {
      const emptyCell = document.createElement("div");
      emptyCell.className = "calendar-day empty";
      daysGrid.appendChild(emptyCell);
    }

    // Render valid month days
    for (let day = 1; day <= totalDays; day++) {
      const cell = document.createElement("div");
      cell.className = "calendar-day";

      // Formulate local YYYY-MM-DD date key
      const cellDate = new Date(year, month, day);
      const dateKey = getLocalDateString(cellDate);

      // Create date number element
      const numLabel = document.createElement("span");
      numLabel.className = "day-num";
      numLabel.textContent = day;
      cell.appendChild(numLabel);

      // Flags & Styles
      if (dateKey === todayStr) {
        cell.classList.add("today");
      }
      
      const isFuture = cellDate.getTime() > new Date().setHours(23, 59, 59, 999);
      if (isFuture) {
        cell.classList.add("future");
      }

      // Check if mood is logged for this cell date
      const log = logs[dateKey];
      if (log) {
        cell.classList.add("has-mood");
        const img = document.createElement("img");
        img.className = "day-sticker-img";
        img.src = `assets/${log.file}`;
        img.alt = log.emotion;
        cell.appendChild(img);
      }

      // Day Click Event Listener
      cell.addEventListener("click", () => {
        if (isFuture) {
          toast.show("Patience! You cannot log mood for future dates.", "⏰");
          return;
        }

        if (dateKey === todayStr) {
          // Today can always be logged or edited!
          openLoggerModal(dateKey, log);
        } else if (log) {
          // Open read-only details modal
          openDetailsModal(dateKey, log);
        } else {
          // Past day with no status: locked
          toast.show("Unlogged past dates are locked. Status can only be added on 'Today'.", "🔒");
        }
      });

      daysGrid.appendChild(cell);
    }
  }

  // Populate Sticker Picker Grid (Modal 1)
  function renderStickersPicker() {
    stickersSelectorGrid.innerHTML = "";
    
    const filtered = STICKERS.filter(sticker => {
      return currentModalCategory === "all" || sticker.category === currentModalCategory;
    });

    filtered.forEach(sticker => {
      const opt = document.createElement("button");
      opt.type = "button";
      opt.className = "sticker-option";
      opt.dataset.name = sticker.name;
      opt.dataset.file = sticker.file;
      opt.title = sticker.name;

      // Keep highlighted if it matches currently selectedSticker
      if (selectedSticker && selectedSticker.name === sticker.name) {
        opt.classList.add("selected");
      }

      const img = document.createElement("img");
      img.src = `assets/${sticker.file}`;
      img.alt = sticker.name;
      opt.appendChild(img);

      opt.addEventListener("click", () => {
        // Clear previous selection
        stickersSelectorGrid.querySelectorAll(".sticker-option").forEach(o => o.classList.remove("selected"));
        
        // Select current
        opt.classList.add("selected");
        selectedSticker = sticker;
        
        // Enable submit button
        loggerSubmitBtn.disabled = false;
      });

      stickersSelectorGrid.appendChild(opt);
    });
  }

  // Open Mood Logger Modal
  function openLoggerModal(dateKey, existingLog = null) {
    selectedSticker = null;
    loggerSubmitBtn.disabled = true;
    loggerCommentInput.value = "";
    currentModalCategory = "all";

    // Reset tabs selection in modal categories list
    const modalCategoriesContainer = document.getElementById("modal-categories-container");
    if (modalCategoriesContainer) {
      modalCategoriesContainer.querySelectorAll(".modal-tab").forEach(t => {
        t.classList.toggle("active", t.dataset.category === "all");
      });
    }
    
    // Format date string for label
    const parts = dateKey.split("-");
    const dateObj = new Date(parts[0], parts[1] - 1, parts[2]);
    loggerDateLabel.textContent = dateObj.toLocaleDateString("en-US", { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    
    // If editing today (existing log exists), pre-fill values
    if (existingLog) {
      loggerCommentInput.value = existingLog.comment === "No description provided." ? "" : existingLog.comment;
      selectedSticker = STICKERS.find(s => s.name === existingLog.emotion) || null;
      if (selectedSticker) {
        loggerSubmitBtn.disabled = false;
      }
    }

    renderStickersPicker();
    
    loggerModal.style.display = "flex";
  }

  // Bind Logger Modal Category Tab Clicks
  const modalCategoriesContainer = document.getElementById("modal-categories-container");
  if (modalCategoriesContainer) {
    modalCategoriesContainer.addEventListener("click", (e) => {
      const tab = e.target.closest(".modal-tab");
      if (!tab) return;

      modalCategoriesContainer.querySelectorAll(".modal-tab").forEach(t => t.classList.remove("active"));
      tab.classList.add("active");

      currentModalCategory = tab.dataset.category;
      renderStickersPicker();
    });
  }

  function closeLoggerModal() {
    loggerModal.style.display = "none";
  }

  // Handle Save Mood Event
  loggerSubmitBtn.addEventListener("click", () => {
    if (!selectedSticker) return;

    const comment = loggerCommentInput.value.trim();
    const newLog = {
      emotion: selectedSticker.name,
      file: selectedSticker.file,
      comment: comment || "No description provided."
    };

    saveLog(todayStr, newLog);
    closeLoggerModal();
    
    // Refresh components
    renderCalendar();
    renderInsights();

    toast.show("Daily mood logged successfully!", "✨");
  });

  // Open Details Modal (Read-Only)
  function openDetailsModal(dateKey, logObj) {
    const parts = dateKey.split("-");
    const dateObj = new Date(parts[0], parts[1] - 1, parts[2]);
    detailsDateLabel.textContent = dateObj.toLocaleDateString("en-US", { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

    detailsStickerImg.src = `assets/${logObj.file}`;
    detailsStickerImg.alt = logObj.emotion;
    detailsEmotionTitle.textContent = logObj.emotion;
    detailsCommentText.textContent = logObj.comment;

    detailsModal.style.display = "flex";
  }

  function closeDetailsModal() {
    detailsModal.style.display = "none";
  }

  // Setup close events for Modal triggers
  loggerCloseBtn.addEventListener("click", closeLoggerModal);
  loggerCancelBtn.addEventListener("click", closeLoggerModal);
  detailsCloseBtn.addEventListener("click", closeDetailsModal);
  detailsDismissBtn.addEventListener("click", closeDetailsModal);

  // Close modals on overlay backdrop clicks
  loggerModal.addEventListener("click", (e) => {
    if (e.target === loggerModal) closeLoggerModal();
  });
  detailsModal.addEventListener("click", (e) => {
    if (e.target === detailsModal) closeDetailsModal();
  });



  // Render metrics and monthly analytics
  function renderInsights() {
    const logs = getLogs();
    const year = displayDate.getFullYear();
    const month = displayDate.getMonth();

    // 1. Logged days for the active display month
    const totalMonthDays = new Date(year, month + 1, 0).getDate();
    let monthLogCount = 0;

    for (let day = 1; day <= totalMonthDays; day++) {
      const d = new Date(year, month, day);
      const dateKey = getLocalDateString(d);
      if (logs[dateKey]) monthLogCount++;
    }
    loggedCountVal.textContent = `${monthLogCount}/${totalMonthDays}`;

    // 2. Active logging streak (ending today or yesterday)
    let streak = 0;
    let tempDate = new Date(); // Start today
    let checkKey = getLocalDateString(tempDate);
    
    // If today is unlogged, check starting from yesterday to allow maintaining streak till end of today
    if (!logs[checkKey]) {
      tempDate.setDate(tempDate.getDate() - 1);
      checkKey = getLocalDateString(tempDate);
    }

    while (logs[checkKey]) {
      streak++;
      tempDate.setDate(tempDate.getDate() - 1);
      checkKey = getLocalDateString(tempDate);
    }
    streakVal.textContent = `${streak} day${streak === 1 ? "" : "s"}`;

    // 3. Dominant Emotion
    const emotionFrequency = {};
    let dominant = "None";
    let maxCount = 0;

    Object.values(logs).forEach(logObj => {
      const e = logObj.emotion;
      emotionFrequency[e] = (emotionFrequency[e] || 0) + 1;
      if (emotionFrequency[e] > maxCount) {
        maxCount = emotionFrequency[e];
        dominant = e;
      }
    });

    dominantEmotionVal.textContent = dominant;
  }

  // Helper utility: Formulate safe local YYYY-MM-DD date key strings
  function getLocalDateString(dateObj) {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, "0");
    const d = String(dateObj.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  // Initial Boot-up
  renderCalendar();
  renderInsights();

  // Register PWA Service Worker for offline support (bypassed on Capacitor native wrappers)
  if ("serviceWorker" in navigator && !window.Capacitor) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js")
        .then(reg => {
          console.log("Persona Daily PWA: Service Worker registered successfully!", reg.scope);
        })
        .catch(err => {
          console.error("Persona Daily PWA: Service Worker registration failed:", err);
        });
    });
  }

  // If running inside Capacitor mobile app, unregister any active service worker to prevent image asset blocking
  if (window.Capacitor && "serviceWorker" in navigator) {
    navigator.serviceWorker.getRegistrations().then(registrations => {
      for (const registration of registrations) {
        registration.unregister()
          .then(() => {
            console.log("Old Service Worker unregistered successfully in mobile environment.");
            // Reload page once to clear interceptors and force clean asset load
            window.location.reload();
          });
      }
    });
  }
});
