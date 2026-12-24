// Unified Backend & Cloud Sync Service (Supabase + Seamless Local Demo Mode)
// Covers Issues #4 (Supabase DB), #5 (Packs), #7 (Auth), #8 (Friends), #9 (Social Moods), #11 (Custom Requests)

import { BUILTIN_PACKS, getLocalDateString } from "./stickers-catalog.js";

const KEYS = {
  CONFIG: "persona_supabase_config",
  USER: "persona_demo_user",
  LOGS: "persona_daily_logs",
  PACKS: "persona_custom_packs",
  PACK_PREFS: "persona_pack_prefs",
  FRIENDS: "persona_social_state",
  WIDGET_TARGET: "persona_widget_target",
  ORDERS: "persona_custom_emoji_orders",
};

function offsetDateKey(daysAgo) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return getLocalDateString(d);
}

function buildInitialDemoSocialState() {
  return {
    directory: [
      { id: "demo-maya", username: "maya", displayName: "Maya Lin", email: "maya@persona.app", avatar: "./assets/Wonderful smile.png" },
      { id: "demo-alex", username: "alex", displayName: "Alex Rivera", email: "alex@persona.app", avatar: "./assets/Swaggy.png" },
      { id: "demo-sam", username: "sam", displayName: "Samira Patel", email: "sam@persona.app", avatar: "./assets/Cute wink.png" },
      { id: "demo-jordan", username: "jordan", displayName: "Jordan Kim", email: "jordan@persona.app", avatar: "./assets/Amazed.png" },
    ],
    friendships: [
      { id: "fr-1", sender_id: "demo-self", receiver_id: "demo-maya", status: "accepted", created_at: new Date().toISOString() },
      { id: "fr-2", sender_id: "demo-alex", receiver_id: "demo-self", status: "accepted", created_at: new Date().toISOString() },
      { id: "fr-3", sender_id: "demo-sam", receiver_id: "demo-self", status: "pending", created_at: new Date().toISOString() },
    ],
    friendLogs: {
      "demo-maya": {
        [offsetDateKey(0)]: { emotion: "Wonderful smile", file: "Wonderful smile.png", comment: "Morning espresso and zero bugs so far!" },
        [offsetDateKey(1)]: { emotion: "Relaxed", file: "Relaxed.png", comment: "Evening walk by the lake." },
        [offsetDateKey(2)]: { emotion: "In love", file: "In love.png", comment: "Best concert night!" },
        [offsetDateKey(3)]: { emotion: "Happy", file: "Happy.png", comment: "Shipped the release early." },
        [offsetDateKey(4)]: { emotion: "Nervous", file: "Nervous.png", comment: "Big design presentation." },
        [offsetDateKey(5)]: { emotion: "Laughing", file: "Laughing.png", comment: "Game night with friends." },
      },
      "demo-alex": {
        [offsetDateKey(0)]: { emotion: "Swaggy", file: "Swaggy.png", comment: "Crushed leg day & wrapped the sprint." },
        [offsetDateKey(1)]: { emotion: "Sleep", file: "Sleep.png", comment: "Late-night synth session." },
        [offsetDateKey(2)]: { emotion: "Wow", file: "Wow.png", comment: "Booked flights to Tokyo!" },
        [offsetDateKey(3)]: { emotion: "Happy with teeth", file: "Happy with teeth.png", comment: "Tacos with the crew." },
      },
      "demo-sam": {
        [offsetDateKey(0)]: { emotion: "Cute wink", file: "Cute wink.png", comment: "Trying out Persona stickers!" },
      },
      "demo-jordan": {
        [offsetDateKey(0)]: { emotion: "Amazed", file: "Amazed.png", comment: "Just saw the Northern Lights!" },
      },
    },
  };
}

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

export class PersonaBackend {
  constructor() {
    this.supabase = null;
    this.mode = "local"; // "local" | "supabase"
    this.config = this._loadConfig();
    this.user = readJson(KEYS.USER, {
      id: "demo-self",
      username: "you",
      displayName: "You (Local Demo)",
      email: "you@persona.app",
      provider: "demo",
    });
    this._ensureInitialLocalData();
  }

  _loadConfig() {
    if (typeof window !== "undefined" && window.PERSONA_SUPABASE_CONFIG?.url && window.PERSONA_SUPABASE_CONFIG?.anonKey) {
      return window.PERSONA_SUPABASE_CONFIG;
    }
    return readJson(KEYS.CONFIG, { url: "", anonKey: "" });
  }

  _ensureInitialLocalData() {
    const social = readJson(KEYS.FRIENDS, null);
    if (!social) {
      writeJson(KEYS.FRIENDS, buildInitialDemoSocialState());
    }
    const logs = readJson(KEYS.LOGS, null);
    if (!logs || Object.keys(logs).length === 0) {
      const seed = {
        [offsetDateKey(5)]: { emotion: "Neutral", file: "Neutral.png", comment: "Calm focused work day.", detectedVia: "manual" },
        [offsetDateKey(4)]: { emotion: "Smile", file: "Smile.png", comment: "Good coffee catch-up.", detectedVia: "manual" },
        [offsetDateKey(3)]: { emotion: "Relaxed", file: "Relaxed.png", comment: "Unplugged evening read.", detectedVia: "manual" },
        [offsetDateKey(2)]: { emotion: "Wow", file: "Wow.png", comment: "Unexpected good news!", detectedVia: "biometric" },
        [offsetDateKey(1)]: { emotion: "Swaggy", file: "Swaggy.png", comment: "Completed a big milestone.", detectedVia: "manual" },
      };
      writeJson(KEYS.LOGS, seed);
    }
  }

  async init() {
    if (this.config?.url && this.config?.anonKey) {
      await this.connectSupabase(this.config.url, this.config.anonKey, false);
    }
    return this.mode;
  }

  async connectSupabase(url, anonKey, persist = true) {
    const cleanUrl = String(url || "").trim().replace(/\/$/, "");
    const cleanKey = String(anonKey || "").trim();
    if (!cleanUrl || !cleanKey) {
      this.supabase = null;
      this.mode = "local";
      if (persist) writeJson(KEYS.CONFIG, { url: "", anonKey: "" });
      return { connected: false, mode: "local" };
    }

    try {
      const mod = await import("https://esm.sh/@supabase/supabase-js@2");
      this.supabase = mod.createClient(cleanUrl, cleanKey);
      this.config = { url: cleanUrl, anonKey: cleanKey };
      this.mode = "supabase";
      if (persist) writeJson(KEYS.CONFIG, this.config);

      const { data } = await this.supabase.auth.getUser();
      if (data?.user) {
        this.user = {
          id: data.user.id,
          username: data.user.user_metadata?.username || data.user.email?.split("@")[0] || "user",
          displayName: data.user.user_metadata?.full_name || data.user.email?.split("@")[0] || "Persona User",
          email: data.user.email || "",
          provider: data.user.app_metadata?.provider || "email",
        };
      }
      return { connected: true, mode: "supabase" };
    } catch (err) {
      this.supabase = null;
      this.mode = "local";
      return { connected: false, mode: "local", error: err.message };
    }
  }

  /* ---------------- Auth (Issue #7) ---------------- */

  getCurrentUser() {
    return this.user;
  }

  async signInWithEmail(email, password) {
    if (this.supabase) {
      const { data, error } = await this.supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      this.user = {
        id: data.user.id,
        username: data.user.user_metadata?.username || email.split("@")[0],
        displayName: data.user.user_metadata?.full_name || email.split("@")[0],
        email: data.user.email,
        provider: "email",
      };
      return this.user;
    }
    const cleanName = email.split("@")[0] || "user";
    this.user = {
      id: "demo-self",
      username: cleanName.toLowerCase().replace(/[^a-z0-9_]/g, ""),
      displayName: cleanName,
      email,
      provider: "local-email",
    };
    writeJson(KEYS.USER, this.user);
    return this.user;
  }

  async signUpWithEmail(username, email, password) {
    const cleanUser = String(username || email.split("@")[0]).trim().toLowerCase().replace(/[^a-z0-9_]/g, "");
    if (this.supabase) {
      const { data, error } = await this.supabase.auth.signUp({
        email,
        password,
        options: { data: { username: cleanUser, full_name: username || cleanUser } },
      });
      if (error) throw error;
      if (data.user) {
        this.user = {
          id: data.user.id,
          username: cleanUser,
          displayName: username || cleanUser,
          email,
          provider: "email",
        };
      }
      return this.user;
    }
    this.user = {
      id: "demo-self",
      username: cleanUser || "persona_user",
      displayName: username || cleanUser,
      email,
      provider: "local-email",
    };
    writeJson(KEYS.USER, this.user);
    return this.user;
  }

  async signInWithGoogle() {
    if (this.supabase) {
      const { error } = await this.supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: window.location.origin + window.location.pathname },
      });
      if (error) throw error;
      return this.user;
    }
    this.user = {
      id: "demo-self",
      username: "persona_google",
      displayName: "Google User (Demo)",
      email: "you@gmail.com",
      provider: "google-demo",
    };
    writeJson(KEYS.USER, this.user);
    return this.user;
  }

  async signOut() {
    if (this.supabase) {
      await this.supabase.auth.signOut();
    }
    this.user = {
      id: "demo-self",
      username: "guest",
      displayName: "Guest (Local Demo)",
      email: "",
      provider: "demo",
    };
    writeJson(KEYS.USER, this.user);
    return this.user;
  }

  /* ---------------- Daily Logs (Issue #4) ---------------- */

  async getLogs() {
    const localLogs = readJson(KEYS.LOGS, {});
    if (this.supabase && this.user?.id && this.user.id !== "demo-self") {
      try {
        const { data, error } = await this.supabase
          .from("daily_logs")
          .select("*")
          .eq("user_id", this.user.id);
        if (!error && Array.isArray(data)) {
          const merged = { ...localLogs };
          for (const row of data) {
            merged[row.log_date] = {
              emotion: row.emotion,
              file: row.sticker_file,
              stickerUrl: row.sticker_url || undefined,
              packId: row.pack_id,
              comment: row.comment || "",
              detectedVia: row.detected_via || "manual",
            };
          }
          writeJson(KEYS.LOGS, merged);
          return merged;
        }
      } catch {
        // fallback to local
      }
    }
    return localLogs;
  }

  async saveLog(dateKey, logObj) {
    const logs = readJson(KEYS.LOGS, {});
    logs[dateKey] = logObj;
    writeJson(KEYS.LOGS, logs);

    if (this.supabase && this.user?.id && this.user.id !== "demo-self") {
      await this.supabase.from("daily_logs").upsert(
        {
          user_id: this.user.id,
          log_date: dateKey,
          emotion: logObj.emotion,
          sticker_file: logObj.file || "Smile.png",
          sticker_url: logObj.stickerUrl || null,
          pack_id: logObj.packId || this.getActivePackId(),
          comment: logObj.comment || "",
          detected_via: logObj.detectedVia || "manual",
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id,log_date" }
      );
    }
    return logs;
  }

  /* ---------------- Sticker Packs (Issue #5 & #3) ---------------- */

  getPackPrefs() {
    return readJson(KEYS.PACK_PREFS, {
      activePackId: "persona-classic",
      downloadedIds: ["persona-classic", "os-emoji"],
    });
  }

  getActivePackId() {
    return this.getPackPrefs().activePackId || "persona-classic";
  }

  setActivePackId(packId) {
    const prefs = this.getPackPrefs();
    prefs.activePackId = packId;
    if (!prefs.downloadedIds.includes(packId)) {
      prefs.downloadedIds.push(packId);
    }
    writeJson(KEYS.PACK_PREFS, prefs);
    return prefs;
  }

  togglePackDownloaded(packId) {
    const prefs = this.getPackPrefs();
    if (prefs.downloadedIds.includes(packId)) {
      if (packId === "persona-classic") return prefs;
      prefs.downloadedIds = prefs.downloadedIds.filter((id) => id !== packId);
      if (prefs.activePackId === packId) prefs.activePackId = "persona-classic";
    } else {
      prefs.downloadedIds.push(packId);
    }
    writeJson(KEYS.PACK_PREFS, prefs);
    return prefs;
  }

  getAllPacks() {
    const prefs = this.getPackPrefs();
    const customPacks = readJson(KEYS.PACKS, []);
    const builtIns = BUILTIN_PACKS.map((p) => ({
      ...p,
      downloaded: prefs.downloadedIds.includes(p.id),
      active: prefs.activePackId === p.id,
    }));
    const customs = customPacks.map((p) => ({
      ...p,
      downloaded: true,
      active: prefs.activePackId === p.id,
    }));
    return [...builtIns, ...customs];
  }

  getActivePack() {
    const packs = this.getAllPacks();
    return packs.find((p) => p.active) || packs[0];
  }

  async saveCustomPack(pack) {
    const customPacks = readJson(KEYS.PACKS, []);
    const entry = {
      id: pack.id || `pack-${Date.now()}`,
      name: pack.name || "My AI Sticker Pack",
      description: pack.description || `${pack.stickers.length} custom transparent PNG stickers`,
      sourceType: pack.sourceType || "ai",
      stylePreset: pack.stylePreset || "3d-vinyl",
      preview: pack.preview || pack.stickers[0]?.url || "./assets/Happy.png",
      stickers: pack.stickers,
      createdAt: new Date().toISOString(),
    };
    customPacks.unshift(entry);
    writeJson(KEYS.PACKS, customPacks);
    this.setActivePackId(entry.id);

    if (this.supabase && this.user?.id && this.user.id !== "demo-self") {
      try {
        const { data: packRow } = await this.supabase
          .from("sticker_packs")
          .insert({
            owner_id: this.user.id,
            name: entry.name,
            description: entry.description,
            source_type: entry.sourceType,
            style_preset: entry.stylePreset,
            preview_url: entry.preview,
          })
          .select()
          .single();
        if (packRow?.id && entry.stickers.length > 0) {
          await this.supabase.from("stickers").insert(
            entry.stickers.map((s) => ({
              pack_id: packRow.id,
              owner_id: this.user.id,
              name: s.name,
              emotion_category: s.category || "positive",
              image_url: s.url || s.file,
              is_transparent: true,
              prompt: s.prompt || null,
            }))
          );
        }
      } catch {
        // keep local copy cleanly
      }
    }
    return entry;
  }

  deleteCustomPack(packId) {
    const customPacks = readJson(KEYS.PACKS, []).filter((p) => p.id !== packId);
    writeJson(KEYS.PACKS, customPacks);
    if (this.getActivePackId() === packId) {
      this.setActivePackId("persona-classic");
    }
  }

  /* ---------------- Social & Friendships (Issues #8 & #9) ---------------- */

  async searchUsers(query) {
    const q = String(query || "").trim().toLowerCase();
    if (!q) return [];

    if (this.supabase && this.user?.id && this.user.id !== "demo-self") {
      const { data } = await this.supabase
        .from("profiles")
        .select("id, username, display_name, email, avatar_url")
        .or(`username.ilike.%${q}%,email.ilike.%${q}%,display_name.ilike.%${q}%`)
        .neq("id", this.user.id)
        .limit(10);
      return (data || []).map((p) => ({
        id: p.id,
        username: p.username,
        displayName: p.display_name || p.username,
        email: p.email || "",
        avatar: p.avatar_url || "./assets/Smile.png",
      }));
    }

    const social = readJson(KEYS.FRIENDS, buildInitialDemoSocialState());
    return social.directory.filter(
      (u) =>
        u.username.toLowerCase().includes(q) ||
        u.displayName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q)
    );
  }

  async getSocialState() {
    if (this.supabase && this.user?.id && this.user.id !== "demo-self") {
      const uid = this.user.id;
      const { data: rows } = await this.supabase
        .from("friendships")
        .select("*")
        .or(`sender_id.eq.${uid},receiver_id.eq.${uid}`);
      const allIds = new Set();
      for (const r of rows || []) {
        allIds.add(r.sender_id === uid ? r.receiver_id : r.sender_id);
      }
      const idList = [...allIds];
      const profileMap = new Map();
      if (idList.length > 0) {
        const { data: profs } = await this.supabase
          .from("profiles")
          .select("id, username, display_name, email, avatar_url")
          .in("id", idList);
        for (const p of profs || []) {
          profileMap.set(p.id, {
            id: p.id,
            username: p.username,
            displayName: p.display_name || p.username,
            email: p.email || "",
            avatar: p.avatar_url || "./assets/Smile.png",
          });
        }
      }

      const incoming = [];
      const outgoing = [];
      const friends = [];
      const friendLogs = {};

      for (const r of rows || []) {
        const otherId = r.sender_id === uid ? r.receiver_id : r.sender_id;
        const profile = profileMap.get(otherId) || { id: otherId, username: otherId.slice(0, 6), displayName: "Friend", avatar: "./assets/Smile.png" };
        if (r.status === "pending") {
          if (r.receiver_id === uid) incoming.push({ ...r, user: profile });
          else outgoing.push({ ...r, user: profile });
        } else if (r.status === "accepted") {
          friends.push({ ...r, user: profile });
        }
      }

      const acceptedIds = friends.map((f) => f.user.id);
      if (acceptedIds.length > 0) {
        const { data: fLogs } = await this.supabase
          .from("daily_logs")
          .select("*")
          .in("user_id", acceptedIds);
        for (const row of fLogs || []) {
          if (!friendLogs[row.user_id]) friendLogs[row.user_id] = {};
          friendLogs[row.user_id][row.log_date] = {
            emotion: row.emotion,
            file: row.sticker_file,
            stickerUrl: row.sticker_url || undefined,
            comment: row.comment || "",
          };
        }
      }

      return { incoming, outgoing, friends, friendLogs };
    }

    const social = readJson(KEYS.FRIENDS, buildInitialDemoSocialState());
    const byId = new Map(social.directory.map((u) => [u.id, u]));
    const incoming = [];
    const outgoing = [];
    const friends = [];

    for (const r of social.friendships) {
      const otherId = r.sender_id === "demo-self" ? r.receiver_id : r.sender_id;
      const profile = byId.get(otherId);
      if (!profile) continue;
      if (r.status === "pending") {
        if (r.receiver_id === "demo-self") incoming.push({ ...r, user: profile });
        else outgoing.push({ ...r, user: profile });
      } else if (r.status === "accepted") {
        friends.push({ ...r, user: profile });
      }
    }

    return { incoming, outgoing, friends, friendLogs: social.friendLogs };
  }

  async sendFriendRequest(targetUserId) {
    if (this.supabase && this.user?.id && this.user.id !== "demo-self") {
      const { error } = await this.supabase.from("friendships").insert({
        sender_id: this.user.id,
        receiver_id: targetUserId,
        status: "pending",
      });
      if (error) throw error;
      return true;
    }

    const social = readJson(KEYS.FRIENDS, buildInitialDemoSocialState());
    const exists = social.friendships.some(
      (f) =>
        (f.sender_id === "demo-self" && f.receiver_id === targetUserId) ||
        (f.sender_id === targetUserId && f.receiver_id === "demo-self")
    );
    if (exists) return false;
    social.friendships.push({
      id: `fr-${Date.now()}`,
      sender_id: "demo-self",
      receiver_id: targetUserId,
      status: "pending",
      created_at: new Date().toISOString(),
    });
    writeJson(KEYS.FRIENDS, social);
    return true;
  }

  async respondFriendRequest(friendshipId, nextStatus) {
    if (this.supabase && this.user?.id && this.user.id !== "demo-self") {
      const { error } = await this.supabase
        .from("friendships")
        .update({ status: nextStatus, updated_at: new Date().toISOString() })
        .eq("id", friendshipId);
      if (error) throw error;
      return true;
    }

    const social = readJson(KEYS.FRIENDS, buildInitialDemoSocialState());
    const item = social.friendships.find((f) => f.id === friendshipId);
    if (item) {
      item.status = nextStatus;
      writeJson(KEYS.FRIENDS, social);
    }
    return true;
  }

  async removeFriend(friendshipId) {
    if (this.supabase && this.user?.id && this.user.id !== "demo-self") {
      const { error } = await this.supabase.from("friendships").delete().eq("id", friendshipId);
      if (error) throw error;
      return true;
    }

    const social = readJson(KEYS.FRIENDS, buildInitialDemoSocialState());
    social.friendships = social.friendships.filter((f) => f.id !== friendshipId);
    writeJson(KEYS.FRIENDS, social);
    return true;
  }

  /* ---------------- Widget Target Config (Issue #9) ---------------- */

  getWidgetTarget() {
    return readJson(KEYS.WIDGET_TARGET, { userId: "self", label: "My Mood" });
  }

  setWidgetTarget(userId, label) {
    const val = { userId: userId || "self", label: label || "My Mood" };
    writeJson(KEYS.WIDGET_TARGET, val);
    return val;
  }

  /* ---------------- Custom Emoji Paid Async Requests (Issue #11) ---------------- */

  async getCustomEmojiOrders() {
    const localOrders = readJson(KEYS.ORDERS, []);
    if (this.supabase && this.user?.id && this.user.id !== "demo-self") {
      const { data } = await this.supabase
        .from("custom_emoji_requests")
        .select("*")
        .eq("user_id", this.user.id)
        .order("created_at", { ascending: false });
      if (Array.isArray(data)) return data;
    }
    return localOrders;
  }

  async submitCustomEmojiOrder(order) {
    const entry = {
      id: `ord-${Date.now()}`,
      pack_name: order.packName || "Custom Persona Pack",
      style_preset: order.stylePreset || "3D Vinyl",
      tier: order.tier || "studio-12",
      price_cents: order.tier === "pro-36" ? 1900 : 900,
      notes: order.notes || "",
      reference_images: order.referenceImages || [],
      status: "submitted",
      created_at: new Date().toISOString(),
    };

    const orders = readJson(KEYS.ORDERS, []);
    orders.unshift(entry);
    writeJson(KEYS.ORDERS, orders);

    if (this.supabase && this.user?.id && this.user.id !== "demo-self") {
      await this.supabase.from("custom_emoji_requests").insert({
        user_id: this.user.id,
        pack_name: entry.pack_name,
        style_preset: entry.style_preset,
        tier: entry.tier,
        price_cents: entry.price_cents,
        notes: entry.notes,
        reference_images: entry.reference_images.map((r, i) => ({ name: r.name || `ref-${i + 1}.jpg` })),
        status: "submitted",
      });
    }
    return entry;
  }

  async advanceOrderStage(orderId) {
    const stages = ["submitted", "processing", "quality_review", "delivered"];
    const orders = readJson(KEYS.ORDERS, []);
    const target = orders.find((o) => o.id === orderId);
    if (!target) return null;
    const idx = stages.indexOf(target.status);
    if (idx < stages.length - 1) {
      target.status = stages[idx + 1];
      writeJson(KEYS.ORDERS, orders);
    }
    return target;
  }
}
