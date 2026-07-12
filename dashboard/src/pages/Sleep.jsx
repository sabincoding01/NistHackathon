import React, { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Moon, Sun, Trash2, Plus, TrendingUp } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import {
  collection, addDoc, getDocs, deleteDoc, doc,
  query, orderBy, serverTimestamp, where, Timestamp
} from "firebase/firestore";
import { db } from "../firebase/config";
import { Bar } from "react-chartjs-2";
import {
  Chart as ChartJS, CategoryScale, LinearScale,
  BarElement, Tooltip, Legend
} from "chart.js";

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

function todayStr() { return new Date().toLocaleDateString("en-CA"); }

export default function Sleep() {
  const { user } = useAuth();
  const [logs, setLogs] = useState([]);
  const [bedtime, setBedtime] = useState("22:00");
  const [wakeTime, setWakeTime] = useState("06:00");
  const [quality, setQuality] = useState(3);
  const [loading, setLoading] = useState(false);
  const [adding, setAdding] = useState(false);

  const refresh = useCallback(async () => {
    if (!user?.uid) return;
    setLoading(true);
    try {
      const ref = collection(db, "users", user.uid, "sleep");
      const q = query(ref, orderBy("createdAt", "desc"));
      const snap = await getDocs(q);
      setLogs(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => { refresh(); }, [refresh]);

  const calcHours = (bed, wake) => {
    const [bh, bm] = bed.split(":").map(Number);
    const [wh, wm] = wake.split(":").map(Number);
    let mins = (wh * 60 + wm) - (bh * 60 + bm);
    if (mins < 0) mins += 24 * 60;
    return parseFloat((mins / 60).toFixed(1));
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!user?.uid) return;
    setAdding(true);
    try {
      const hours = calcHours(bedtime, wakeTime);
      await addDoc(collection(db, "users", user.uid, "sleep"), {
        bedtime, wakeTime, hours, quality: Number(quality),
        date: todayStr(), createdAt: serverTimestamp(),
      });
      await refresh();
    } finally {
      setAdding(false);
    }
  };

  const handleDelete = async (id) => {
    await deleteDoc(doc(db, "users", user.uid, "sleep", id));
    await refresh();
  };

  const last7 = logs.slice(0, 7).reverse();
  const avgHours = logs.length
    ? (logs.slice(0, 7).reduce((s, l) => s + l.hours, 0) / Math.min(logs.length, 7)).toFixed(1)
    : 0;

  const qualityEmoji = (q) => ["😴","😪","😐","😊","🤩"][q - 1] || "😐";
  const sleepStatus = (h) => {
    if (h >= 7 && h <= 9) return { label: "Optimal", color: "text-green-600" };
    if (h >= 6) return { label: "Acceptable", color: "text-yellow-600" };
    return { label: "Insufficient", color: "text-red-500" };
  };

  const chartData = {
    labels: last7.map((l) => l.date?.slice(5) || ""),
    datasets: [{
      label: "Hours Slept",
      data: last7.map((l) => l.hours),
      backgroundColor: last7.map((l) =>
        l.hours >= 7 ? "rgba(34,197,94,0.7)" : l.hours >= 6 ? "rgba(234,179,8,0.7)" : "rgba(239,68,68,0.7)"
      ),
      borderRadius: 8,
    }],
  };

  const chartOptions = {
    responsive: true, maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      y: { min: 0, max: 12, ticks: { color: "#6b7280" }, grid: { color: "#f3f4f6" } },
      x: { ticks: { color: "#6b7280" }, grid: { display: false } },
    },
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-indigo-50 to-purple-50 p-4 md:p-6">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center gap-3 mb-1">
          <Moon size={28} className="text-indigo-600" />
          <h1 className="text-3xl font-extrabold text-indigo-700">Sleep Tracker</h1>
        </div>
        <p className="text-indigo-400 text-sm mb-6">Monitor your sleep patterns</p>

        <div className="grid md:grid-cols-2 gap-6">
          {/* Left — Log Form */}
          <div className="space-y-5">
            {/* Summary cards */}
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-white rounded-2xl border border-indigo-100 p-4 shadow">
                <p className="text-xs text-gray-400 font-medium">Avg (7 days)</p>
                <p className="text-3xl font-extrabold text-indigo-700 mt-1">{avgHours}h</p>
                <p className="text-xs text-gray-400 mt-0.5">per night</p>
              </div>
              <div className="bg-white rounded-2xl border border-indigo-100 p-4 shadow">
                <p className="text-xs text-gray-400 font-medium">Last Night</p>
                {logs[0] ? (
                  <>
                    <p className="text-3xl font-extrabold text-indigo-700 mt-1">{logs[0].hours}h</p>
                    <p className={`text-xs font-semibold mt-0.5 ${sleepStatus(logs[0].hours).color}`}>
                      {sleepStatus(logs[0].hours).label}
                    </p>
                  </>
                ) : <p className="text-sm text-gray-400 mt-2">No data</p>}
              </div>
            </div>

            {/* Add Form */}
            <form onSubmit={handleAdd} className="bg-white rounded-2xl shadow border border-indigo-100 p-5 space-y-4">
              <h3 className="font-bold text-indigo-700 flex items-center gap-2">
                <Plus size={18} /> Log Sleep
              </h3>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-gray-500 flex items-center gap-1">
                    <Moon size={12} /> Bedtime
                  </label>
                  <input type="time" value={bedtime} onChange={(e) => setBedtime(e.target.value)}
                    className="w-full mt-1 border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-500 flex items-center gap-1">
                    <Sun size={12} /> Wake Time
                  </label>
                  <input type="time" value={wakeTime} onChange={(e) => setWakeTime(e.target.value)}
                    className="w-full mt-1 border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                  />
                </div>
              </div>

              <div className="p-3 bg-indigo-50 rounded-xl text-center">
                <p className="text-xs text-indigo-400 font-medium">Calculated Duration</p>
                <p className="text-2xl font-extrabold text-indigo-700">{calcHours(bedtime, wakeTime)}h</p>
              </div>

              <div>
                <label className="text-xs font-medium text-gray-500 mb-2 block">
                  Sleep Quality — {qualityEmoji(quality)} {["Very Bad","Bad","Okay","Good","Excellent"][quality-1]}
                </label>
                <div className="flex gap-2">
                  {[1,2,3,4,5].map((q) => (
                    <button key={q} type="button" onClick={() => setQuality(q)}
                      className={`flex-1 py-2 rounded-xl text-lg transition ${quality === q ? "bg-indigo-600 shadow-lg scale-105" : "bg-gray-100 hover:bg-indigo-100"}`}
                    >
                      {["😴","😪","😐","😊","🤩"][q-1]}
                    </button>
                  ))}
                </div>
              </div>

              <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                type="submit" disabled={adding}
                className="w-full bg-indigo-600 text-white py-3 rounded-xl font-semibold hover:bg-indigo-700 transition flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {adding && <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />}
                {adding ? "Logging…" : "Log Sleep"}
              </motion.button>
            </form>

            {/* Tips */}
            <div className="bg-gradient-to-br from-indigo-50 to-purple-50 rounded-2xl border border-indigo-100 p-4">
              <h4 className="text-sm font-semibold text-indigo-700 mb-2 flex items-center gap-1.5">
                <TrendingUp size={14} /> Sleep Tips
              </h4>
              <ul className="text-xs text-indigo-600 space-y-1">
                <li>🌙 Maintain a consistent sleep schedule daily</li>
                <li>📵 Avoid screens 1 hour before bed</li>
                <li>☕ No caffeine after 2 PM</li>
                <li>🌡️ Keep bedroom cool (65–68°F / 18–20°C)</li>
                <li>🧘 Try meditation or deep breathing before sleep</li>
              </ul>
            </div>
          </div>

          {/* Right — Chart + History */}
          <div className="space-y-5">
            {/* Bar Chart */}
            <div className="bg-white rounded-2xl shadow border border-indigo-100 p-5">
              <h3 className="font-bold text-indigo-700 mb-4">📊 Last 7 Days</h3>
              {last7.length === 0 ? (
                <div className="flex flex-col items-center py-12 text-gray-300">
                  <Moon size={40} className="mb-2 opacity-40" />
                  <p className="text-gray-400">Log sleep to see chart</p>
                </div>
              ) : (
                <div style={{ height: 200 }}>
                  <Bar data={chartData} options={chartOptions} />
                </div>
              )}
              <div className="flex gap-3 mt-3 text-xs justify-center">
                <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-green-400 inline-block" />7h+ Optimal</span>
                <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-yellow-400 inline-block" />6–7h OK</span>
                <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-red-400 inline-block" />&lt;6h Low</span>
              </div>
            </div>

            {/* History */}
            <div className="bg-white rounded-2xl shadow border border-indigo-100 p-5">
              <h3 className="font-bold text-indigo-700 mb-3">Sleep History</h3>
              {loading ? (
                <div className="flex justify-center py-8">
                  <div className="w-7 h-7 border-2 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" />
                </div>
              ) : logs.length === 0 ? (
                <p className="text-gray-400 text-sm text-center py-6">No sleep logs yet.</p>
              ) : (
                <ul className="space-y-2 max-h-72 overflow-y-auto pr-1">
                  <AnimatePresence initial={false}>
                    {logs.map((log) => {
                      const st = sleepStatus(log.hours);
                      return (
                        <motion.li key={log.id}
                          initial={{ opacity: 0, x: -15 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }}
                          className="flex items-center justify-between bg-indigo-50 rounded-xl px-4 py-3 border border-indigo-100"
                        >
                          <div className="flex items-center gap-3">
                            <span className="text-xl">{qualityEmoji(log.quality)}</span>
                            <div>
                              <p className="font-bold text-indigo-800 text-sm">{log.hours}h sleep</p>
                              <p className="text-xs text-gray-400">{log.date} · {log.bedtime}→{log.wakeTime}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className={`text-xs font-semibold ${st.color}`}>{st.label}</span>
                            <button onClick={() => handleDelete(log.id)} className="text-red-300 hover:text-red-500 p-1 rounded-lg transition">
                              <Trash2 size={14} />
                            </button>
                          </div>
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
    </div>
  );
}
