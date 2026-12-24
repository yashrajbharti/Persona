// Standalone Supabase Friendship Demo Logic (Issues #13 & #14)
// Supports both live Supabase Auth/DB/RLS and a zero-config multi-user Local Sandbox Mode.

const STORE_KEY = "persona_friendship_sandbox_v1";

function createInitialSandboxData() {
  return {
    users: [
      { id: "u-maya", username: "maya", displayName: "Maya Lin", email: "maya@persona.app", mood: "Wonderful smile · Morning espresso!" },
      { id: "u-alex", username: "alex", displayName: "Alex Rivera", email: "alex@persona.app", mood: "Swaggy · Wrapped the sprint!" },
      { id: "u-jordan", username: "jordan", displayName: "Jordan Kim", email: "jordan@persona.app", mood: "Amazed · Saw the Northern Lights!" },
      { id: "u-sam", username: "sam", displayName: "Samira Patel", email: "sam@persona.app", mood: "Cute wink · Designing stickers!" },
    ],
    friendships: [
      { id: "f-1", sender_id: "u-alex", receiver_id: "u-maya", status: "pending", created_at: new Date().toISOString() },
      { id: "f-2", sender_id: "u-maya", receiver_id: "u-sam", status: "accepted", created_at: new Date().toISOString() },
    ],
  };
}

function loadLocalDb() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    return raw ? JSON.parse(raw) : createInitialSandboxData();
  } catch {
    return createInitialSandboxData();
  }
}

function saveLocalDb(db) {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(db));
  } catch {
    // ignore quota errors
  }
}

const state = {
  mode: "local", // "local" | "supabase"
  supabase: null,
  activeUserId: "u-maya",
  authMode: "login",
  db: loadLocalDb(),
  sbUser: null,
};

function toast(msg) {
  const root = document.getElementById("toast-root");
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = msg;
  root.appendChild(el);
  setTimeout(() => el.remove(), 3000);
}

function getActiveUser() {
  if (state.mode === "supabase" && state.sbUser) {
    return {
      id: state.sbUser.id,
      username: state.sbUser.user_metadata?.username || state.sbUser.email?.split("@")[0] || "user",
      displayName: state.sbUser.user_metadata?.full_name || state.sbUser.email?.split("@")[0] || "User",
      email: state.sbUser.email || "",
    };
  }
  return state.db.users.find((u) => u.id === state.activeUserId) || state.db.users[0];
}

function isAcceptedFriendLocal(uidA, uidB) {
  if (uidA === uidB) return true;
  return state.db.friendships.some(
    (f) =>
      f.status === "accepted" &&
      ((f.sender_id === uidA && f.receiver_id === uidB) ||
        (f.sender_id === uidB && f.receiver_id === uidA))
  );
}

async function fetchFriendshipsView() {
  const me = getActiveUser();
  if (state.mode === "supabase" && state.supabase && state.sbUser) {
    const { data: rows } = await state.supabase
      .from("friendships")
      .select("*")
      .or(`sender_id.eq.${me.id},receiver_id.eq.${me.id}`);

    const otherIds = [...new Set((rows || []).map((r) => (r.sender_id === me.id ? r.receiver_id : r.sender_id)))];
    const profMap = new Map();
    if (otherIds.length > 0) {
      const { data: profs } = await state.supabase
        .from("profiles")
        .select("id, username, display_name, email")
        .in("id", otherIds);
      for (const p of profs || []) {
        profMap.set(p.id, {
          id: p.id,
          username: p.username,
          displayName: p.display_name || p.username,
          email: p.email || "",
        });
      }
    }

    const incoming = [];
    const outgoing = [];
    const confirmed = [];
    for (const r of rows || []) {
      const otherId = r.sender_id === me.id ? r.receiver_id : r.sender_id;
      const other = profMap.get(otherId) || { id: otherId, username: otherId.slice(0, 6), displayName: "User", email: "" };
      if (r.status === "pending") {
        if (r.receiver_id === me.id) incoming.push({ ...r, user: other });
        else outgoing.push({ ...r, user: other });
      } else if (r.status === "accepted") {
        confirmed.push({ ...r, user: other });
      }
    }
    return { incoming, outgoing, confirmed };
  }

  const byId = new Map(state.db.users.map((u) => [u.id, u]));
  const incoming = [];
  const outgoing = [];
  const confirmed = [];

  for (const r of state.db.friendships) {
    if (r.sender_id !== me.id && r.receiver_id !== me.id) continue;
    const otherId = r.sender_id === me.id ? r.receiver_id : r.sender_id;
    const other = byId.get(otherId);
    if (!other) continue;
    if (r.status === "pending") {
      if (r.receiver_id === me.id) incoming.push({ ...r, user: other });
      else outgoing.push({ ...r, user: other });
    } else if (r.status === "accepted") {
      confirmed.push({ ...r, user: other });
    }
  }
  return { incoming, outgoing, confirmed };
}

async function sendRequest(targetUserId) {
  const me = getActiveUser();
  if (state.mode === "supabase" && state.supabase && state.sbUser) {
    const { error } = await state.supabase.from("friendships").insert({
      sender_id: me.id,
      receiver_id: targetUserId,
      status: "pending",
    });
    if (error) {
      toast(`Supabase error: ${error.message}`);
      return;
    }
    toast("Friend request inserted into Supabase!");
    await renderAll();
    return;
  }

  const duplicate = state.db.friendships.some(
    (f) =>
      (f.sender_id === me.id && f.receiver_id === targetUserId) ||
      (f.sender_id === targetUserId && f.receiver_id === me.id)
  );
  if (duplicate) {
    toast("A relationship already exists between these users.");
    return;
  }
  state.db.friendships.push({
    id: `f-${Date.now()}`,
    sender_id: me.id,
    receiver_id: targetUserId,
    status: "pending",
    created_at: new Date().toISOString(),
  });
  saveLocalDb(state.db);
  toast("Sent friend request (status: pending)");
  await renderAll();
}

async function updateStatus(friendshipId, nextStatus) {
  if (state.mode === "supabase" && state.supabase && state.sbUser) {
    const { error } = await state.supabase
      .from("friendships")
      .update({ status: nextStatus, updated_at: new Date().toISOString() })
      .eq("id", friendshipId);
    if (error) {
      toast(`Update failed: ${error.message}`);
      return;
    }
    toast(`Updated friendship status to "${nextStatus}"`);
    await renderAll();
    return;
  }

  const row = state.db.friendships.find((f) => f.id === friendshipId);
  if (row) {
    row.status = nextStatus;
    saveLocalDb(state.db);
    toast(nextStatus === "accepted" ? "Friend request accepted!" : "Friend request declined");
  }
  await renderAll();
}

async function removeFriendship(friendshipId) {
  if (state.mode === "supabase" && state.supabase && state.sbUser) {
    await state.supabase.from("friendships").delete().eq("id", friendshipId);
    toast("Removed friendship row");
    await renderAll();
    return;
  }

  state.db.friendships = state.db.friendships.filter((f) => f.id !== friendshipId);
  saveLocalDb(state.db);
  toast("Removed friendship");
  await renderAll();
}

function buildUserIdent(user, subtitleText) {
  const ident = document.createElement("div");
  ident.className = "user-ident";
  const av = document.createElement("span");
  av.className = "avatar-circle";
  av.textContent = (user.displayName || user.username || "U")[0].toUpperCase();
  const text = document.createElement("div");
  const name = document.createElement("div");
  name.className = "user-name";
  name.textContent = user.displayName;
  const sub = document.createElement("div");
  sub.className = "user-sub";
  sub.textContent = subtitleText || `@${user.username} · ${user.email}`;
  text.append(name, sub);
  ident.append(av, text);
  return ident;
}

async function renderAll() {
  const me = getActiveUser();
  document.getElementById("active-user-meta").textContent =
    `Signed in as ${me.displayName} (@${me.username}${me.email ? ` · ${me.email}` : ""})`;

  const { incoming, outgoing, confirmed } = await fetchFriendshipsView();
  document.getElementById("pending-badge").textContent = String(incoming.length + outgoing.length);
  document.getElementById("friends-badge").textContent = String(confirmed.length);

  // Incoming
  const incomingEl = document.getElementById("incoming-list");
  incomingEl.innerHTML = "";
  if (incoming.length === 0) {
    incomingEl.innerHTML = `<div class="empty-row">No incoming friend requests for @${me.username}.</div>`;
  } else {
    for (const req of incoming) {
      const row = document.createElement("div");
      row.className = "user-row";
      row.appendChild(buildUserIdent(req.user, `@${req.user.username} · pending`));

      const actions = document.createElement("div");
      actions.className = "row-actions";

      const acceptBtn = document.createElement("button");
      acceptBtn.type = "button";
      acceptBtn.className = "btn btn-primary btn-sm";
      acceptBtn.textContent = "Accept";
      acceptBtn.addEventListener("click", () => updateStatus(req.id, "accepted"));

      const declineBtn = document.createElement("button");
      declineBtn.type = "button";
      declineBtn.className = "btn btn-outline btn-sm";
      declineBtn.textContent = "Decline";
      declineBtn.addEventListener("click", () => updateStatus(req.id, "declined"));

      actions.append(acceptBtn, declineBtn);
      row.appendChild(actions);
      incomingEl.appendChild(row);
    }
  }

  // Outgoing
  const outgoingEl = document.getElementById("outgoing-list");
  outgoingEl.innerHTML = "";
  if (outgoing.length === 0) {
    outgoingEl.innerHTML = `<div class="empty-row">No outgoing pending requests.</div>`;
  } else {
    for (const req of outgoing) {
      const row = document.createElement("div");
      row.className = "user-row";
      row.appendChild(buildUserIdent(req.user, `@${req.user.username} · awaiting response`));

      const cancelBtn = document.createElement("button");
      cancelBtn.type = "button";
      cancelBtn.className = "btn btn-outline btn-sm";
      cancelBtn.textContent = "Cancel";
      cancelBtn.addEventListener("click", () => removeFriendship(req.id));
      row.appendChild(cancelBtn);
      outgoingEl.appendChild(row);
    }
  }

  // Confirmed friends
  const confirmedEl = document.getElementById("confirmed-list");
  confirmedEl.innerHTML = "";
  if (confirmed.length === 0) {
    confirmedEl.innerHTML = `<div class="empty-row">No confirmed friends yet. Accept a request to unlock mood sharing.</div>`;
  } else {
    for (const fr of confirmed) {
      const row = document.createElement("div");
      row.className = "user-row";
      row.appendChild(buildUserIdent(fr.user, `@${fr.user.username} · accepted`));

      const actions = document.createElement("div");
      actions.className = "row-actions";
      const tag = document.createElement("span");
      tag.className = "pill pill-green";
      tag.textContent = "Accepted";
      const rmBtn = document.createElement("button");
      rmBtn.type = "button";
      rmBtn.className = "btn btn-outline btn-sm";
      rmBtn.textContent = "Remove";
      rmBtn.addEventListener("click", () => removeFriendship(fr.id));
      actions.append(tag, rmBtn);
      row.appendChild(actions);
      confirmedEl.appendChild(row);
    }
  }

  // RLS Data Access Verification
  const rlsList = document.getElementById("rls-test-list");
  rlsList.innerHTML = "";
  const others =
    state.mode === "local"
      ? state.db.users.filter((u) => u.id !== me.id)
      : confirmed.map((c) => c.user);

  if (others.length === 0) {
    rlsList.innerHTML = `<div class="empty-row">Connect friends to inspect live RLS query behavior.</div>`;
  } else {
    for (const target of others) {
      const allowed = state.mode === "local" ? isAcceptedFriendLocal(me.id, target.id) : true;
      const row = document.createElement("div");
      row.className = "user-row";
      row.appendChild(
        buildUserIdent(
          target,
          allowed ? `Mood: ${target.mood || "Accessible via RLS"}` : "Daily mood hidden by RLS policy"
        )
      );

      const pill = document.createElement("span");
      pill.className = allowed ? "pill pill-green" : "pill pill-red";
      pill.textContent = allowed ? "200 Allowed" : "403 RLS Blocked";
      row.appendChild(pill);
      rlsList.appendChild(row);
    }
  }
}

async function runSearch(query) {
  const q = String(query || "").trim().toLowerCase();
  const me = getActiveUser();
  const box = document.getElementById("search-results");
  box.innerHTML = "";
  if (!q) return;

  let matches = [];
  if (state.mode === "supabase" && state.supabase && state.sbUser) {
    const { data } = await state.supabase
      .from("profiles")
      .select("id, username, display_name, email")
      .or(`username.ilike.%${q}%,email.ilike.%${q}%`)
      .neq("id", me.id)
      .limit(10);
    matches = (data || []).map((p) => ({
      id: p.id,
      username: p.username,
      displayName: p.display_name || p.username,
      email: p.email || "",
    }));
  } else {
    matches = state.db.users.filter(
      (u) =>
        u.id !== me.id &&
        (u.username.toLowerCase().includes(q) ||
          u.displayName.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q))
    );
  }

  if (matches.length === 0) {
    box.innerHTML = `<div class="empty-row">No matching users found for "${q}".</div>`;
    return;
  }

  const { incoming, outgoing, confirmed } = await fetchFriendshipsView();
  const acceptedSet = new Set(confirmed.map((c) => c.user.id));
  const pendingSet = new Set([...incoming.map((i) => i.user.id), ...outgoing.map((o) => o.user.id)]);

  for (const user of matches) {
    const row = document.createElement("div");
    row.className = "user-row";
    row.appendChild(buildUserIdent(user));

    if (acceptedSet.has(user.id)) {
      const p = document.createElement("span");
      p.className = "pill pill-green";
      p.textContent = "Friends";
      row.appendChild(p);
    } else if (pendingSet.has(user.id)) {
      const p = document.createElement("span");
      p.className = "pill pill-amber";
      p.textContent = "Pending";
      row.appendChild(p);
    } else {
      const addBtn = document.createElement("button");
      addBtn.type = "button";
      addBtn.className = "btn btn-primary btn-sm";
      addBtn.textContent = "Send Request";
      addBtn.addEventListener("click", async () => {
        await sendRequest(user.id);
        await runSearch(q);
      });
      row.appendChild(addBtn);
    }

    box.appendChild(row);
  }
}

function wireEvents() {
  // Simulated User Switcher
  document.querySelectorAll("#sandbox-user-switcher .switcher-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      state.mode = "local";
      state.activeUserId = btn.dataset.simUser;
      document.querySelectorAll("#sandbox-user-switcher .switcher-btn").forEach((b) => {
        b.classList.toggle("active", b === btn);
      });
      document.getElementById("search-results").innerHTML = "";
      await renderAll();
      toast(`Switched sandbox perspective to @${getActiveUser().username}`);
    });
  });

  // Connect live Supabase
  document.getElementById("supabase-connect-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const url = document.getElementById("sb-url").value.trim();
    const key = document.getElementById("sb-key").value.trim();
    if (!url || !key) {
      toast("Enter both Supabase URL and Anon Key");
      return;
    }
    try {
      const mod = await import("https://esm.sh/@supabase/supabase-js@2");
      state.supabase = mod.createClient(url, key);
      state.mode = "supabase";
      const { data } = await state.supabase.auth.getUser();
      state.sbUser = data?.user || null;
      const pill = document.getElementById("mode-pill");
      pill.className = "pill pill-green";
      pill.textContent = "Supabase Live";
      toast("Connected to Supabase! Sign in below to run live queries.");
      await renderAll();
    } catch (err) {
      toast(`Could not load Supabase client: ${err.message}`);
    }
  });

  // Auth Tabs
  document.querySelectorAll("#auth-tabs .seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.authMode = btn.dataset.mode;
      document.querySelectorAll("#auth-tabs .seg-btn").forEach((b) => {
        b.classList.toggle("active", b === btn);
      });
      const isSignup = state.authMode === "signup";
      document.getElementById("auth-username").style.display = isSignup ? "block" : "none";
      document.getElementById("auth-submit-btn").textContent = isSignup ? "Sign Up" : "Log In";
    });
  });

  // Auth Submit
  document.getElementById("auth-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const username = document.getElementById("auth-username").value.trim().toLowerCase();
    const email = document.getElementById("auth-email").value.trim().toLowerCase();
    const password = document.getElementById("auth-password").value;

    if (state.mode === "supabase" && state.supabase) {
      if (state.authMode === "signup") {
        const { data, error } = await state.supabase.auth.signUp({
          email,
          password,
          options: { data: { username: username || email.split("@")[0], full_name: username || email.split("@")[0] } },
        });
        if (error) return toast(`Sign up error: ${error.message}`);
        state.sbUser = data.user;
        toast("Signed up via Supabase Auth!");
      } else {
        const { data, error } = await state.supabase.auth.signInWithPassword({ email, password });
        if (error) return toast(`Log in error: ${error.message}`);
        state.sbUser = data.user;
        toast("Signed in via Supabase Auth!");
      }
      await renderAll();
      return;
    }

    // Local Sandbox Auth
    if (state.authMode === "signup") {
      const cleanHandle = (username || email.split("@")[0]).replace(/[^a-z0-9_]/g, "");
      const existing = state.db.users.find((u) => u.email === email || u.username === cleanHandle);
      if (existing) {
        state.activeUserId = existing.id;
        toast(`Logged into existing sandbox user @${existing.username}`);
      } else {
        const newUser = {
          id: `u-${Date.now()}`,
          username: cleanHandle,
          displayName: cleanHandle[0].toUpperCase() + cleanHandle.slice(1),
          email,
          mood: "Happy · Just joined Persona!",
        };
        state.db.users.push(newUser);
        saveLocalDb(state.db);
        state.activeUserId = newUser.id;
        toast(`Created sandbox user @${newUser.username}`);
      }
    } else {
      const found = state.db.users.find((u) => u.email === email || u.username === email.split("@")[0]);
      if (found) {
        state.activeUserId = found.id;
        toast(`Logged in as @${found.username}`);
      } else {
        toast("No sandbox user matched that email (switch tab to Sign Up to create one).");
        return;
      }
    }
    await renderAll();
  });

  // Search Submit
  document.getElementById("search-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    await runSearch(document.getElementById("search-input").value);
  });
}

wireEvents();
renderAll();
