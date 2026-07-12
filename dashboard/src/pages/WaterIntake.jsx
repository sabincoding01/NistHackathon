import React, { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Droplets, Trash2, Plus, TrendingUp } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { waterService } from "../firebase/firestore";

const QUICK_AMOUNTS = [150, 250, 500, 750];

export default function WaterIntake() {
  const { user } = useAuth();
  const [logs, setLogs] = useState([]);
  const [customAmount, setCustomAmount] = useState("");
  const [dailyGoal, setDailyGoal] = useState(() =>
    Number(localStorage.getItem("ev_water_goal") || 2000)
  );
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [adding, setAdding] = useState(false);

  const refresh = useCallback(async () => {
    if (!user?.uid) return;
    setLoading(true);
    try {
      const entries = await waterService.listToday(user.uid);
      setLogs(entries);
      setTotal(entries.reduce((s, e) => s + (e.amount || 0), 0));
    } catch (err) {
      console.error("Failed to load water entries:", err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => { refresh(); }, [refresh]);

  const handleAdd = async (amount) => {
    if (!amount || amount <= 0 || !user?.uid) return;
    setAdding(true);
    try {
      await waterService.add(user.uid, amount);
      await refresh();
    } catch (err) {
      console.error("Failed to add water entry:", err);
    } finally {
      setAdding(false);
    }
  };

  const handleDelete = async (id) => {
    if (!user?.uid) return;
    try {
      await waterService.remove(user.uid, id);
      await refresh();
    } catch (err) {
      console.error("Failed to delete:", err);
    }
  };

  const handleGoalChange = (val) => {
    setDailyGoal(val);
    localStorage.setItem("ev_water_goal", val);
  };

  const progress = Math.min((total / dailyGoal) * 100, 100);
  const remaining = Math.max(dailyGoal - total, 0);

  const getProgressColor = () => {
    if (progress >= 100) return "#16a34a";
    if (progress >= 60) return "#22c55e";
    if (progress >= 30) return "#86efac";
    return "#bbf7d0";
  };

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center text-green-600 font-semibold">
        Please log in to track water intake.
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-green-50 to-lime-50 p-4 md:p-6">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center gap-3 mb-1">
          <Droplets size={30} className="text-green-600" />
          <h1 className="text-3xl font-extrabold text-green-700">Water Intake</h1>
        </div>
        <p className="text-green-500 text-sm mb-6 ml-1">Track your daily hydration</p>

        <div className="grid md:grid-cols-2 gap-6">
          {/* Left – Progress + Add */}
          <div className="space-y-5">
            {/* Progress Ring */}
            <div className="bg-white rounded-2xl shadow border border-green-100 p-6">
              <div className="flex items-center gap-6">
                <div className="relative flex-shrink-0">
                  <svg width={120} height={120} className="-rotate-90">
                    <circle cx={60} cy={60} r={50} fill="none" stroke="#dcfce7" strokeWidth={10} />
                    <circle
                      cx={60} cy={60} r={50} fill="none"
                      stroke={getProgressColor()} strokeWidth={10}
                      strokeDasharray={`${2 * Math.PI * 50}`}
                      strokeDashoffset={`${2 * Math.PI * 50 * (1 - progress / 100)}`}
                      strokeLinecap="round"
                      style={{ transition: "stroke-dashoffset 0.5s ease" }}
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-2xl font-extrabold text-green-800">{Math.round(progress)}%</span>
                    <span className="text-xs text-green-500">done</span>
                  </div>
                </div>
                <div>
                  <p className="text-4xl font-extrabold text-green-900">{(total / 1000).toFixed(2)}L</p>
                  <p className="text-sm text-green-500 mt-1">of {(dailyGoal / 1000).toFixed(1)}L goal</p>
                  <p className="text-xs text-gray-400 mt-2">
                    {remaining > 0 ? `${remaining} ml remaining` : "🎉 Goal reached!"}
                  </p>
                  {progress >= 100 && (
                    <span className="inline-block mt-2 text-xs bg-green-100 text-green-700 font-semibold px-2 py-0.5 rounded-full">
                      ✅ Well hydrated!
                    </span>
                  )}
                </div>
              </div>
              {/* Progress bar */}
              <div className="mt-4 w-full bg-green-100 rounded-full h-2">
                <div
                  className="h-2 rounded-full transition-all duration-500"
                  style={{ width: `${progress}%`, backgroundColor: getProgressColor() }}
                />
              </div>
            </div>

            {/* Quick Add */}
            <div className="bg-white rounded-2xl shadow border border-green-100 p-5">
              <h3 className="font-bold text-green-700 mb-3 flex items-center gap-2">
                <Plus size={18} /> Quick Add
              </h3>
              <div className="grid grid-cols-4 gap-2 mb-4">
                {QUICK_AMOUNTS.map((amt) => (
                  <motion.button
                    key={amt}
                    whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                    onClick={() => handleAdd(amt)}
                    disabled={adding}
                    className="bg-green-50 border border-green-200 text-green-700 font-semibold py-2 rounded-xl text-sm hover:bg-green-100 transition disabled:opacity-50"
                  >
                    +{amt}ml
                  </motion.button>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  type="number"
                  placeholder="Custom ml"
                  value={customAmount}
                  onChange={(e) => setCustomAmount(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") { handleAdd(Number(customAmount)); setCustomAmount(""); } }}
                  className="flex-1 border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
                />
                <motion.button
                  whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                  onClick={() => { handleAdd(Number(customAmount)); setCustomAmount(""); }}
                  disabled={adding || !customAmount}
                  className="bg-green-600 text-white px-4 py-2 rounded-xl text-sm font-semibold hover:bg-green-700 transition flex items-center gap-1 disabled:opacity-50"
                >
                  {adding ? <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" /> : <Plus size={16} />}
                  Add
                </motion.button>
              </div>

              {/* Goal setting */}
              <div className="mt-4 pt-4 border-t border-gray-100">
                <label className="text-xs text-gray-500 font-medium">Daily Goal (ml)</label>
                <input
                  type="number"
                  value={dailyGoal}
                  onChange={(e) => handleGoalChange(Number(e.target.value))}
                  className="w-full mt-1 border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
                />
              </div>
            </div>

            {/* Hydration tips */}
            <div className="bg-gradient-to-br from-blue-50 to-cyan-50 rounded-2xl border border-blue-100 p-4">
              <h4 className="font-semibold text-blue-700 mb-2 text-sm flex items-center gap-1.5">
                <TrendingUp size={15} /> Hydration Tips
              </h4>
              <ul className="text-xs text-blue-600 space-y-1">
                <li>💧 Drink a glass of water right after waking up</li>
                <li>🍋 Add lemon for extra vitamins and flavor</li>
                <li>⏰ Set hourly reminders to stay on track</li>
                <li>🏃 Drink extra 500ml for every 30 min of exercise</li>
              </ul>
            </div>
          </div>

          {/* Right – Logs */}
          <div className="bg-white rounded-2xl shadow border border-green-100 p-5 flex flex-col">
            <div className="flex items-center gap-2 mb-4">
              <Droplets size={20} className="text-green-600" />
              <h3 className="font-bold text-green-700">Today's Log</h3>
              <span className="ml-auto text-xs bg-green-50 text-green-600 px-2 py-0.5 rounded-full border border-green-200">
                {logs.length} {logs.length === 1 ? "entry" : "entries"}
              </span>
            </div>

            {loading ? (
              <div className="flex-1 flex items-center justify-center">
                <div className="w-8 h-8 border-3 border-green-200 border-t-green-600 rounded-full animate-spin" />
              </div>
            ) : logs.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center py-12 text-green-200">
                <Droplets size={48} className="mb-3 opacity-40" />
                <p className="font-semibold text-green-400">No entries yet</p>
                <p className="text-sm mt-1 text-green-300">Start tracking above 💧</p>
              </div>
            ) : (
              <ul className="space-y-2 overflow-y-auto pr-1 flex-1" style={{ maxHeight: 420 }}>
                <AnimatePresence initial={false}>
                  {logs.map((log) => (
                    <motion.li
                      key={log.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 20 }}
                      className="flex items-center justify-between bg-green-50 rounded-xl px-4 py-3 border border-green-100"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-green-100 flex items-center justify-center">
                          <Droplets size={18} className="text-green-600" />
                        </div>
                        <div>
                          <p className="font-bold text-green-800">{log.amount} ml</p>
                          <p className="text-xs text-gray-400">{log.time}</p>
                        </div>
                      </div>
                      <button
                        onClick={() => handleDelete(log.id)}
                        className="text-red-300 hover:text-red-500 hover:bg-red-50 p-1.5 rounded-lg transition"
                      >
                        <Trash2 size={15} />
                      </button>
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
