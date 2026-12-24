// Interactive Hero Widget Switcher for Project Persona Landing Page (Issue #10)

const FEEDS = {
  self: {
    title: "Mood Trend",
    subtitle: "Home Screen",
    days: [
      { day: "Mon", file: "Neutral.png", emotion: "Neutral" },
      { day: "Tue", file: "Smile.png", emotion: "Smile" },
      { day: "Wed", file: "Relaxed.png", emotion: "Relaxed" },
      { day: "Thu", file: "Wow.png", emotion: "Wow" },
      { day: "Fri", file: "Swaggy.png", emotion: "Swaggy" },
      { day: "Sat", file: "Laughing.png", emotion: "Laughing" },
      { day: "Sun", file: "Happy.png", emotion: "Happy", today: true },
    ],
  },
  maya: {
    title: "Maya's Mood",
    subtitle: "@maya",
    days: [
      { day: "Mon", file: "Laughing.png", emotion: "Laughing" },
      { day: "Tue", file: "Nervous.png", emotion: "Nervous" },
      { day: "Wed", file: "Happy.png", emotion: "Happy" },
      { day: "Thu", file: "In love.png", emotion: "In love" },
      { day: "Fri", file: "Relaxed.png", emotion: "Relaxed" },
      { day: "Sat", file: "Cute wink.png", emotion: "Cute wink" },
      { day: "Sun", file: "Wonderful smile.png", emotion: "Wonderful smile", today: true },
    ],
  },
  alex: {
    title: "Alex's Mood",
    subtitle: "@alex",
    days: [
      { day: "Mon", file: "Smile.png", emotion: "Smile" },
      { day: "Tue", file: "Huh.png", emotion: "Huh" },
      { day: "Wed", file: "Happy with teeth.png", emotion: "Happy with teeth" },
      { day: "Thu", file: "Wow.png", emotion: "Wow" },
      { day: "Fri", file: "Sleep.png", emotion: "Sleep" },
      { day: "Sat", file: "Amazed.png", emotion: "Amazed" },
      { day: "Sun", file: "Swaggy.png", emotion: "Swaggy", today: true },
    ],
  },
};

const ASSETS_BASE = document.documentElement.dataset.assetsBase || "../persona-daily-web/assets";

function renderDemoWidget(feedKey) {
  const feed = FEEDS[feedKey] || FEEDS.self;
  document.getElementById("demo-widget-title").textContent = feed.title;
  document.getElementById("demo-widget-sub").textContent = feed.subtitle;

  const container = document.getElementById("demo-widget-days");
  container.innerHTML = "";

  for (const item of feed.days) {
    const slot = document.createElement("div");
    slot.className = `widget-slot${item.today ? " today" : ""}`;

    const label = document.createElement("span");
    label.textContent = item.day;

    const img = document.createElement("img");
    img.src = `${ASSETS_BASE}/${encodeURIComponent(item.file)}`;
    img.alt = item.emotion;
    img.title = item.emotion;

    slot.append(label, img);
    container.appendChild(slot);
  }
}

document.querySelectorAll("#hero-widget-switcher .switcher-pill").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll("#hero-widget-switcher .switcher-pill").forEach((b) => {
      b.classList.toggle("active", b === btn);
    });
    renderDemoWidget(btn.dataset.feed);
  });
});

renderDemoWidget("self");
