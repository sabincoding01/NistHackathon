import React, { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Target, Edit2, Check, X } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { db } from "../firebase/config";
import { waterService, exerciseService } from "../firebase/firestore";

const DEFAULT_GOALS = {
  water: 2000,       // ml/day
  exercise: 30,      // min/day
  sleep: 8,          // hours/day
  steps: 8000,       // steps/day
  weight: "",        // target weight kg
  bmi: "18.5-24.9",  // target BMI range
};

export default function Goals() {
  const { user } = useAuth();
  const [goals, setGoals] = useState(DEFAULT_GOALS);
  const [editing, setEditing] = useState(null);
  const [editVal, setEditVal] = useState("");
  const [saving, setSaving] = useState(false);
  const [progress, setProgress] = useState({ water: 0, exercise: 0 });
  const [saved, setSaved] = useState(false);

  const loadGoals = useCallback(async () => {
    if (!user?.uid) return;
    const snap = await getDoc(doc(db, "users", user.uid, "profile", "goals"));
    if (snap.exists()) setGoals({ ...DEFAULT_GOALS, ...snap.data() });
  }, [user]);

  const loadProgress = useCallback(async () => {
    if (!user?.uid) return;
    try {
      const today = new Date().toLocaleDateString("en-CA");
      const wMap = await waterService.aggregate(user.uid, 1);
      const eMap = await exerciseService.aggregate(user.uid, 1);
      setProgress({ water: wMap[today] || 0, exercise: eMap[today] || 0 });
    } catch {}
  }, [user]);

  useEffect(() => { loadGoals(); loadProgress(); }, [loadGoals, loadProgress]);

  const saveGoals = async (updated) => {
    if (!user?.uid) return;
    setSaving(true);
    try {
      await setDoc(doc(db, "users", user.uid, "profile", "goals"), updated, { merge: true });
      setGoals(updated);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } finally { setSaving(false); }
  };

  const startEdit = (key, val) => { setEditing(key); setEditVal(String(val)); };
  const confirmEdit = () => {
    const updated = { ...goals, [editing]: editVal };
    setEditing(null);
    saveGoals(updated);
  };

  const GOAL_CARDS = [
    {
      key: "water", icon: "💧", label: "Daily Water", unit: "ml",
      current: progress.water, target: Number(goals.water),
      color: "from-blue-400 to-cyan-400", bg: "bg-blue-50 border-blue-200",
    },
    {
      key: "exercise", icon: "🏃", label: "Daily Exercise", unit: "min",
      current: progress.exercise, target: Number(goals.exercise),
      color: "from-green-400 to-emerald-400", bg: "bg-green-50 border-green-200",
    },
    {
      key: "sleep", icon: "🌙", label: "Sleep Goal", unit: "hrs",
      current: null, target: Number(goals.sleep),
      color: "from-indigo-400 to-purple-400", bg: "bg-indigo-50 border-indigo-200",
    },
    {
      key: "steps", icon: "👟", label: "Daily Steps", unit: "steps",
      current: null, target: Number(goals.steps),
      color: "from-orange-400 to-amber-400", bg: "bg-orange-50 border-orange-200",
    },
    {
      key: "weight", icon: "⚖️", label: "Target Weight", unit: "kg",
      current: null, target: goals.weight,
      color: "from-violet-400 to-pink-400", bg: "bg-violet-50 border-violet-200",
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-teal-50 to-cyan-50 p-4 md:p-6">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <Target size={28} className="text-teal-600" />
            <div>
              <h1 className="text-3xl font-extrabold text-teal-700">Health Goals</h1>
              <p className="text-teal-500 text-sm">Set and track your personal targets</p>
            </div>
          </div>
          {saved && (
            <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="text-sm text-green-600 font-semibold bg-green-50 border border-green-200 px-3 py-1.5 rounded-xl flex items-center gap-1.5"
            >
              <Check size={14} /> Saved!
            </motion.span>
          )}
        </div>

        <div className="grid sm:grid-cols-2 gap-5">
          {GOAL_CARDS.map((card) => {
            const pct = card.current !== null && card.target
              ? Math.min((card.current / Number(card.target)) * 100, 100) : null;

            return (
              <motion.div key={card.key} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }}
                className={`bg-white rounded-2xl border shadow-sm p-5 hover:shadow-md transition-shadow ${card.bg}`}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2.5">
                    <span className="text-2xl">{card.icon}</span>
                    <p className="font-bold text-gray-800">{card.label}</p>
                  </div>
                  <button onClick={() => startEdit(card.key, card.target)}
                    className="p-1.5 rounded-lg hover:bg-white/70 transition text-gray-400 hover:text-gray-700"
                  >
                    <Edit2 size={15} />
                  </button>
                </div>

                {editing === card.key ? (
                  <div className="flex gap-2 mb-3">
                    <input type="text" value={editVal} onChange={(e) => setEditVal(e.target.value)}
                      onKeyDown={(e) => { if (e.key === "Enter") confirmEdit(); if (e.key === "Escape") setEditing(null); }}
                      autoFocus
                      className="flex-1 border border-teal-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400"
                    />
                    <button onClick={confirmEdit} className="p-2 bg-teal-500 text-white rounded-xl hover:bg-teal-600 transition">
                      <Check size={16} />
                    </button>
                    <button onClick={() => setEditing(null)} className="p-2 bg-gray-100 text-gray-600 rounded-xl hover:bg-gray-200 transition">
                      <X size={16} />
                    </button>
                  </div>
                ) : (
                  <div className="flex items-baseline gap-1 mb-3">
                    <span className="text-3xl font-extrabold text-gray-900">{card.target || "—"}</span>
                    <span className="text-sm text-gray-500">{card.unit}</span>
                  </div>
                )}

                {pct !== null && (
                  <div>
                    <div className="flex justify-between text-xs text-gray-500 mb-1">
                      <span>Today: {card.current} {card.unit}</span>
                      <span>{Math.round(pct)}%</span>
                    </div>
                    <div className="w-full bg-white/60 rounded-full h-2.5">
                      <motion.div
                        className={`h-2.5 rounded-full bg-gradient-to-r ${card.color}`}
                        initial={{ width: 0 }}
                        animate={{ width: `${pct}%` }}
                        transition={{ duration: 0.6 }}
                      />
                    </div>
                    {pct >= 100 && <p className="text-xs font-semibold text-green-600 mt-1">🎉 Goal reached!</p>}
                  </div>
                )}
              </motion.div>
            );
          })}
        </div>

        <div className="mt-6 bg-white rounded-2xl border border-teal-100 shadow p-5">
          <h3 className="font-bold text-teal-700 mb-3 flex items-center gap-2">
            <Target size={17} /> Goal Setting Tips
          </h3>
          <ul className="text-sm text-gray-600 space-y-2">
            <li>🎯 <strong>Be specific:</strong> "Drink 2L water" beats "drink more water"</li>
            <li>📈 <strong>Start small:</strong> Build up gradually — 5 min exercise → 30 min</li>
            <li>🔄 <strong>Review weekly:</strong> Adjust goals based on your progress</li>
            <li>🏆 <strong>Celebrate wins:</strong> Every goal reached is worth celebrating</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
