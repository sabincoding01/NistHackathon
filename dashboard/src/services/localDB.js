/**
 * LocalDB — lightweight localStorage-based data layer.
 * Replaces PHP API calls so the app works fully offline / without a backend.
 * Data is namespaced per user email to support multiple accounts.
 */

const ns = (email, key) => `ev_${btoa(email)}_${key}`;

function readJSON(key, fallback = []) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJSON(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function todayStr() {
  return new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD
}

function timeStr() {
  return new Date().toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

// ─── Water Intake ────────────────────────────────────────────────────────────

export const waterDB = {
  list(email) {
    const key = ns(email, "water");
    const all = readJSON(key);
    const today = todayStr();
    return all.filter((e) => e.date === today).sort((a, b) => b.ts - a.ts);
  },

  listRange(email, days) {
    const key = ns(email, "water");
    const all = readJSON(key);
    const cutoff = Date.now() - days * 864e5;
    return all.filter((e) => e.ts >= cutoff);
  },

  add(email, amount) {
    const key = ns(email, "water");
    const all = readJSON(key);
    const entry = {
      id: uid(),
      amount: Number(amount),
      date: todayStr(),
      time: timeStr(),
      ts: Date.now(),
    };
    all.push(entry);
    writeJSON(key, all);
    return entry;
  },

  remove(email, id) {
    const key = ns(email, "water");
    const all = readJSON(key).filter((e) => e.id !== id);
    writeJSON(key, all);
  },

  /** Returns [{date, total}] aggregated per day for last `days` days */
  aggregate(email, days) {
    const entries = this.listRange(email, days);
    const map = {};
    entries.forEach((e) => {
      map[e.date] = (map[e.date] || 0) + e.amount;
    });
    return map; // { 'YYYY-MM-DD': totalMl }
  },
};

// ─── Exercise Todos ──────────────────────────────────────────────────────────

export const exerciseDB = {
  list(email) {
    const key = ns(email, "exercise");
    return readJSON(key).sort((a, b) => b.ts - a.ts);
  },

  listRange(email, days) {
    const key = ns(email, "exercise");
    const all = readJSON(key);
    const cutoff = Date.now() - days * 864e5;
    return all.filter((e) => e.ts >= cutoff);
  },

  add(email, text, timeMin) {
    const key = ns(email, "exercise");
    const all = readJSON(key);
    const entry = {
      id: uid(),
      text,
      time: Number(timeMin),
      date: todayStr(),
      done: false,
      ts: Date.now(),
    };
    all.push(entry);
    writeJSON(key, all);
    return entry;
  },

  toggle(email, id) {
    const key = ns(email, "exercise");
    const all = readJSON(key).map((e) =>
      e.id === id ? { ...e, done: !e.done } : e,
    );
    writeJSON(key, all);
  },

  remove(email, id) {
    const key = ns(email, "exercise");
    const all = readJSON(key).filter((e) => e.id !== id);
    writeJSON(key, all);
  },

  removeAll(email) {
    const key = ns(email, "exercise");
    writeJSON(key, []);
  },

  /** Returns {date: totalMinutes} aggregated per day */
  aggregate(email, days) {
    const entries = this.listRange(email, days);
    const map = {};
    entries.forEach((e) => {
      if (e.done) map[e.date] = (map[e.date] || 0) + e.time;
    });
    return map;
  },
};

// ─── Medicines ───────────────────────────────────────────────────────────────

export const medicineDB = {
  list(email) {
    return readJSON(ns(email, "medicines"));
  },

  add(email, medicine) {
    const key = ns(email, "medicines");
    const all = readJSON(key);
    const entry = { id: uid(), ...medicine, ts: Date.now() };
    all.push(entry);
    writeJSON(key, all);
    return entry;
  },

  remove(email, id) {
    const key = ns(email, "medicines");
    const all = readJSON(key).filter((e) => e.id !== id);
    writeJSON(key, all);
  },

  expiringSoon(email, days = 30) {
    const all = this.list(email);
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() + days);
    return all.filter((m) => {
      if (!m.expiry_date) return false;
      const exp = new Date(m.expiry_date);
      return exp <= cutoff;
    });
  },
};

// ─── Users (local auth) ──────────────────────────────────────────────────────

export const userDB = {
  register(name, email, password) {
    const users = readJSON("ev_users", {});
    if (users[email]) return { success: false, error: "Email already registered" };
    users[email] = { name, email, passwordHash: btoa(password) };
    writeJSON("ev_users", users);
    return { success: true, user: { name, email } };
  },

  login(email, password) {
    const users = readJSON("ev_users", {});
    const u = users[email];
    if (!u) return { success: false, error: "Email not found" };
    if (u.passwordHash !== btoa(password))
      return { success: false, error: "Incorrect password" };
    return { success: true, user: { name: u.name, email: u.email } };
  },
};
