import React, { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Trash2, SmilePlus } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import {
  collection, addDoc, getDocs, deleteDoc, doc,
  query, orderBy, serverTimestamp, limit
} from "firebase/firestore";
import { db } from "../firebase/config";

const MOODS = [
  { score: 5, emoji: "😄", label: "Great", color: "bg-green-100 border-green-300 text-green-700" },
  { score: 4, emoji: "🙂", label: "Good",  color: "bg-lime-100 border-lime-300 text-lime-700" },
  { score: 3, emoji: "😐", label: "Okay",  color: "bg-yellow-100 border-yellow-300 text-yellow-700" },
  { score: 2, emoji: "😕", label: "Low",   color: "bg-orange-100 border-orange-300 text-orange-700" },
  { score: 1, emoji: "😞", label: "Bad",   color: "bg-red-100 border-red-300 text-red-700" },
];

const FACTORS = ["😴 Sleep","💧 Hydration","🏃 Exercise","🥗 Diet","💼 Work","👥 Social","🧘 Stress","🌤️ Weather"];

function todayStr() { return new Date().toLocaleDateString("en-CA"); }

export default function Mood() {
  const { user } = useAuth();
  const [selected, setSelected] = useState(null);
  const [note, setNote] = useState("");
  const [factors, setFactors] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const refresh = useCallback(async () => {
    if (!user?.uid) return;
    setLoading(true);
    try {
      const ref = collection(db, "users", user.uid, "mood");
      const snap = await getDocs(query(ref, orderBy("createdAt", "desc"), limit(30)));
      setLogs(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    } finally { setLoading(false); }
  }, [user]);

  useEffect(() => { refresh(); }, [refresh]);

  const toggleFactor = (f) =>
    setFactors((prev) => prev.includes(f) ? prev.filter((x) => x !== f) : [...prev, f]);

  const handleSave = async () => {
    if (!selected || !user?.uid) return;
    setSaving(true);
    try {
      await addDoc(collection(db, "users", user.uid, "mood"), {
        score: selected.score, emoji: selected.emoji, label: selected.label,
        note: note.trim(), factors, date: todayStr(), createdAt: serverTimestamp(),
      });
      setSelected(null); setNote(""); setFactors([]);
      await refresh();
    } finally { setSaving(false); }
  };

  const handleDelete = async (id) => {
    await deleteDoc(doc(db, "users", user.uid, "mood", id));
    await refresh();
  };

  // Average mood last 7 days
  const recent = logs.slice(0, 7);
  const avg = recent.length ? (recent.reduce((s, l) => s + l.score, 0) / recent.length).toFixed(1) : null;
  const avgMood = avg ? MOODS.find((m) => m.score === Math.round(Number(avg))) : null;

  return (
    <div className="min-h-screen bg-gradient-to-b from-amber-50 to-orange-50 p-4 md:p-6">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center gap-3 mb-1">
          <SmilePlus size={28} className="text-amber-600" />
          <h1 className="text-3xl font-extrabold text-amber-700">Mood Tracker</h1>
        </div>
        <p className="text-amber-500 text-sm mb-6">Track your emotional wellbeing daily</p>

        <div className="grid md:grid-cols-2 gap-6">
          {/* Left — Log Mood */}
          <div className="space-y-5">
            {avg && (
              <div className="bg-white rounded-2xl border border-amber-100 shadow p-5 flex items-center gap-4">
                <span className="text-5xl">{avgMood?.emoji || "😐"}</span>
                <div>
                  <p className="text-xs text-gray-400 font-medium">7-Day Average</p>
                  <p className="text-2xl font-extrabold text-amber-700">{avg} / 5</p>
                  <p className="text-sm text-gray-500">{avgMood?.label || "Okay"}</p>
                </div>
              </div>
            )}

            <div className="bg-white rounded-2xl border border-amber-100 shadow p-5">
              <h3 className="font-bold text-amber-700 mb-4">How are you feeling?</h3>
              <div className="flex gap-2 mb-5">
                {MOODS.map((m) => (
                  <motion.button key={m.score} whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}
                    onClick={() => setSelected(m)}
                    className={`flex-1 flex flex-col items-center py-3 rounded-2xl border-2 transition ${selected?.score === m.score ? m.color + " scale-105 shadow-md" : "border-gray-200 hover:border-amber-300 bg-gray-50"}`}
                  >
                    <span className="text-2xl">{m.emoji}</span>
                    <span className="text-xs font-semibold mt-1 text-gray-600">{m.label}</span>
                  </motion.button>
                ))}
              </div>

              {selected && (
                <AnimatePresence>
                  <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
                    <div>
                      <p className="text-xs font-medium text-gray-500 mb-2">What factors affected your mood?</p>
                      <div className="flex flex-wrap gap-2">
                        {FACTORS.map((f) => (
                          <button key={f} onClick={() => toggleFactor(f)}
                            className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition ${factors.includes(f) ? "bg-amber-500 border-amber-500 text-white" : "border-gray-200 text-gray-600 hover:border-amber-300"}`}
                          >
                            {f}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <p className="text-xs font-medium text-gray-500 mb-1">Note (optional)</p>
                      <textarea value={note} onChange={(e) => setNote(e.target.value)}
                        placeholder="What's on your mind today?"
                        rows={3}
                        className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 resize-none"
                      />
                    </div>

                    <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                      onClick={handleSave} disabled={saving}
                      className="w-full bg-amber-500 text-white py-3 rounded-xl font-semibold hover:bg-amber-600 transition flex items-center justify-center gap-2 disabled:opacity-60"
                    >
                      {saving && <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />}
                      {saving ? "Saving…" : `Log ${selected.emoji} ${selected.label} mood`}
                    </motion.button>
                  </motion.div>
                </AnimatePresence>
              )}
            </div>
          </div>

          {/* Right — History */}
          <div className="bg-white rounded-2xl border border-amber-100 shadow p-5">
            <h3 className="font-bold text-amber-700 mb-4">Mood History</h3>
            {loading ? (
              <div className="flex justify-center py-10">
                <div className="w-8 h-8 border-2 border-amber-200 border-t-amber-600 rounded-full animate-spin" />
              </div>
            ) : logs.length === 0 ? (
              <div className="flex flex-col items-center py-16 text-gray-300">
                <SmilePlus size={44} className="mb-3 opacity-30" />
                <p className="text-gray-400 font-semibold">No mood logs yet</p>
                <p className="text-sm mt-1">Start tracking today!</p>
              </div>
            ) : (
              <ul className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
                <AnimatePresence initial={false}>
                  {logs.map((log) => {
                    const mood = MOODS.find((m) => m.score === log.score) || MOODS[2];
                    return (
                      <motion.li key={log.id}
                        initial={{ opacity: 0, x: -15 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }}
                        className={`rounded-2xl border p-4 ${mood.color}`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <div className="flex items-center gap-2">
                            <span className="text-2xl">{log.emoji}</span>
                            <div>
                              <p className="font-bold text-sm">{log.label}</p>
                              <p className="text-xs opacity-70">{log.date}</p>
                            </div>
                          </div>
                          <button onClick={() => handleDelete(log.id)} className="opacity-40 hover:opacity-100 transition p-1">
                            <Trash2 size={14} />
                          </button>
                        </div>
                        {log.factors?.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-2">
                            {log.factors.map((f) => (
                              <span key={f} className="text-xs px-2 py-0.5 bg-white/60 rounded-full">{f}</span>
                            ))}
                          </div>
                        )}
                        {log.note && <p className="text-xs mt-2 opacity-80 italic">"{log.note}"</p>}
                      </motion.li>
                    );
                  })}
                </AnimatePresence>
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
