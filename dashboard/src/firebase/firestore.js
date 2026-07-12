/**
 * Firestore data layer — replaces localDB.js
 * All data is stored under /users/{uid}/... in Firestore.
 */

import {
  collection,
  addDoc,
  getDocs,
  deleteDoc,
  doc,
  updateDoc,
  query,
  where,
  orderBy,
  serverTimestamp,
  Timestamp,
} from "firebase/firestore";
import { db } from "./config";

// ─── Helpers ─────────────────────────────────────────────────────────────────

function todayStr() {
  return new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD
}

function timeStr() {
  return new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
}

function daysAgoTimestamp(days) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return Timestamp.fromDate(d);
}

// ─── Water Intake ─────────────────────────────────────────────────────────────

export const waterService = {
  /** Get today's entries for a user */
  async listToday(uid) {
    const ref = collection(db, "users", uid, "water");
    const q = query(ref, where("date", "==", todayStr()), orderBy("createdAt", "desc"));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  },

  /** Get entries for the last N days */
  async listRange(uid, days) {
    const ref = collection(db, "users", uid, "water");
    const cutoff = daysAgoTimestamp(days);
    const q = query(ref, where("createdAt", ">=", cutoff), orderBy("createdAt", "asc"));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  },

  async add(uid, amount) {
    const ref = collection(db, "users", uid, "water");
    const docRef = await addDoc(ref, {
      amount: Number(amount),
      date: todayStr(),
      time: timeStr(),
      createdAt: serverTimestamp(),
    });
    return docRef.id;
  },

  async remove(uid, id) {
    await deleteDoc(doc(db, "users", uid, "water", id));
  },

  /** Returns { 'YYYY-MM-DD': totalMl } */
  async aggregate(uid, days) {
    const entries = await this.listRange(uid, days);
    const map = {};
    entries.forEach((e) => {
      map[e.date] = (map[e.date] || 0) + (e.amount || 0);
    });
    return map;
  },
};

// ─── Exercise Todos ───────────────────────────────────────────────────────────

export const exerciseService = {
  async list(uid) {
    const ref = collection(db, "users", uid, "exercise");
    const q = query(ref, orderBy("createdAt", "desc"));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  },

  async listRange(uid, days) {
    const ref = collection(db, "users", uid, "exercise");
    const cutoff = daysAgoTimestamp(days);
    const q = query(ref, where("createdAt", ">=", cutoff), orderBy("createdAt", "asc"));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  },

  async add(uid, text, timeMin) {
    const ref = collection(db, "users", uid, "exercise");
    const docRef = await addDoc(ref, {
      text,
      time: Number(timeMin),
      date: todayStr(),
      done: false,
      createdAt: serverTimestamp(),
    });
    return docRef.id;
  },

  async toggle(uid, id, currentDone) {
    await updateDoc(doc(db, "users", uid, "exercise", id), { done: !currentDone });
  },

  async remove(uid, id) {
    await deleteDoc(doc(db, "users", uid, "exercise", id));
  },

  async removeAll(uid) {
    const ref = collection(db, "users", uid, "exercise");
    const snap = await getDocs(ref);
    await Promise.all(snap.docs.map((d) => deleteDoc(d.ref)));
  },

  /** Returns { 'YYYY-MM-DD': totalMinutes } for completed todos */
  async aggregate(uid, days) {
    const entries = await this.listRange(uid, days);
    const map = {};
    entries.forEach((e) => {
      if (e.done) map[e.date] = (map[e.date] || 0) + (e.time || 0);
    });
    return map;
  },
};

// ─── Medicines ────────────────────────────────────────────────────────────────

export const medicineService = {
  async list(uid) {
    const ref = collection(db, "users", uid, "medicines");
    const q = query(ref, orderBy("createdAt", "desc"));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  },

  async add(uid, medicine) {
    const ref = collection(db, "users", uid, "medicines");
    const docRef = await addDoc(ref, { ...medicine, createdAt: serverTimestamp() });
    return docRef.id;
  },

  async remove(uid, id) {
    await deleteDoc(doc(db, "users", uid, "medicines", id));
  },

  async expiringSoon(uid, days = 30) {
    const all = await this.list(uid);
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() + days);
    return all.filter((m) => {
      if (!m.expiry_date) return false;
      return new Date(m.expiry_date) <= cutoff;
    });
  },
};
