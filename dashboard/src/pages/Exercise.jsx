import React, { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Trash2, Plus, CheckCircle2, Circle, Dumbbell } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { exerciseService } from "../firebase/firestore";

const PRESETS = [
  { label: "🏃 Run", value: "🏃 Run" },
  { label: "🏋️ Weights", value: "🏋️ Weights" },
  { label: "🧘 Yoga", value: "🧘 Yoga" },
  { label: "🚴 Cycling", value: "🚴 Cycling" },
  { label: "🏊 Swimming", value: "🏊 Swimming" },
  { label: "🤸 Stretching", value: "🤸 Stretching" },
  { label: "Other", value: "Other" },
];

const COLORS = [
  "#FF6384","#36A2EB","#FFCE56","#9966FF",
  "#FF9F40","#4BC0C0","#FF6B6B","#7C4DFF","#00E676",
];

export default function Exercise() {
  const { user } = useAuth();
  const [todos, setTodos] = useState([]);
  const [preset, setPreset] = useState("");
  const [customText, setCustomText] = useState("");
  const [timeMin, setTimeMin] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [adding, setAdding] = useState(false);
  const canvasRef = useRef(null);

  const refresh = useCallback(async () => {
    if (!user?.uid) return;
    setLoading(true);
    try {
      const data = await exerciseService.list(user.uid);
      setTodos(data);
    } catch (err) {
      console.error("Failed to load exercises:", err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => { refresh(); }, [refresh]);

  const addTodo = async () => {
    const task = preset && preset !== "Other" ? preset : customText.trim();
    if (!task) { setError("Please select or enter a task."); return; }
    const mins = Number(timeMin);
    if (!mins || mins <= 0) { setError("Enter valid minutes > 0."); return; }
    setError("");
    setAdding(true);
    try {
      await exerciseService.add(user.uid, task, mins);
      setPreset(""); setCustomText(""); setTimeMin("");
      await refresh();
    } catch (err) {
      setError("Failed to add exercise. Try again.");
    } finally {
      setAdding(false);
    }
  };

  const toggle = async (id, currentDone) => {
    try {
      await exerciseService.toggle(user.uid, id, currentDone);
      await refresh();
    } catch (err) {
      console.error("Failed to toggle:", err);
    }
  };

  const remove = async (id) => {
    try {
      await exerciseService.remove(user.uid, id);
      await refresh();
    } catch (err) {
      console.error("Failed to remove:", err);
    }
  };

  const resetAll = async () => {
    try {
      await exerciseService.removeAll(user.uid);
      setTodos([]);
    } catch (err) {
      console.error("Failed to reset:", err);
    }
  };

  // Donut chart data
  const completedMap = todos
    .filter((t) => t.done)
    .reduce((acc, t) => { acc[t.text] = (acc[t.text] || 0) + t.time; return acc; }, {});
  const chartEntries = Object.entries(completedMap);
  const totalTime = chartEntries.reduce((s, [, v]) => s + v, 0);
  const completedCount = todos.filter((t) => t.done).length;

  // Draw donut
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const S = canvas.width;
    const cx = S / 2, cy = S / 2, R = S / 2 - 20;
    ctx.clearRect(0, 0, S, S);
    if (!chartEntries.length) return;
    let angle = -Math.PI / 2;
    chartEntries.forEach(([, time], i) => {
      const slice = (time / totalTime) * 2 * Math.PI;
      const mid = angle + slice / 2;
      const color = COLORS[i % COLORS.length];
      ctx.beginPath(); ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, R, angle, angle + slice); ctx.closePath();
      ctx.fillStyle = color; ctx.fill();
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.stroke();
      if (slice > 0.35) {
        const lx = cx + R * 0.62 * Math.cos(mid);
        const ly = cy + R * 0.62 * Math.sin(mid);
        ctx.fillStyle = "#fff"; ctx.font = "bold 13px sans-serif";
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText(`${((time / totalTime) * 100).toFixed(0)}%`, lx, ly);
      }
      angle += slice;
    });
    ctx.beginPath(); ctx.arc(cx, cy, R * 0.38, 0, 2 * Math.PI);
    ctx.fillStyle = "#fff"; ctx.fill();
    ctx.fillStyle = "#333"; ctx.font = "bold 20px sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(`${totalTime}`, cx, cy - 8);
    ctx.font = "11px sans-serif"; ctx.fillStyle = "#999";
    ctx.fillText("min", cx, cy + 10);
  }, [chartEntries, totalTime]);

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center text-green-600 font-semibold">
        Please log in to track exercises.
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-green-50 to-lime-50 p-4 md:p-6">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center gap-3 mb-1">
          <Dumbbell size={30} className="text-green-600" />
          <h1 className="text-3xl font-extrabold text-green-700">Exercise Tracker</h1>
        </div>
        <p className="text-green-500 text-sm mb-6">Plan and log your workouts</p>

        <div className="grid md:grid-cols-2 gap-6">
          {/* Left */}
          <div className="space-y-5">
            <div className="bg-white rounded-2xl shadow border border-green-100 p-5">
              <h3 className="font-bold text-green-700 mb-3">Add Exercise</h3>
              <div className="space-y-3">
                <select
                  value={preset}
                  onChange={(e) => setPreset(e.target.value)}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
                >
                  <option value="">Select preset…</option>
                  {PRESETS.map((p) => (
                    <option key={p.value} value={p.value}>{p.label}</option>
                  ))}
                </select>
                {(!preset || preset === "Other") && (
                  <input
                    type="text" placeholder="Custom exercise" value={customText}
                    onChange={(e) => setCustomText(e.target.value)}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
                  />
                )}
                <input
                  type="number" placeholder="Duration (minutes)" value={timeMin}
                  onChange={(e) => setTimeMin(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && addTodo()}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
                />
                {error && <p className="text-red-500 text-xs">{error}</p>}
                <div className="flex gap-2">
                  <motion.button
                    whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                    onClick={addTodo} disabled={adding}
                    className="flex-1 bg-green-600 text-white py-2.5 rounded-xl text-sm font-semibold hover:bg-green-700 transition flex items-center justify-center gap-1 disabled:opacity-50"
                  >
                    {adding
                      ? <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                      : <Plus size={16} />}
                    {adding ? "Adding…" : "Add"}
                  </motion.button>
                  <button
                    onClick={resetAll}
                    className="px-4 py-2.5 bg-red-50 text-red-500 border border-red-200 rounded-xl text-sm font-semibold hover:bg-red-100 transition"
                  >
                    Reset All
                  </button>
                </div>
              </div>
            </div>

            {todos.length > 0 && (
              <div className="bg-white rounded-2xl shadow border border-green-100 p-5">
                <div className="flex justify-between text-sm font-semibold text-green-700 mb-2">
                  <span>Progress</span>
                  <span>{completedCount} / {todos.length} done</span>
                </div>
                <div className="w-full bg-green-100 rounded-full h-3">
                  <motion.div
                    className="h-3 bg-green-500 rounded-full"
                    initial={{ width: 0 }}
                    animate={{ width: `${todos.length ? (completedCount / todos.length) * 100 : 0}%` }}
                    transition={{ duration: 0.5 }}
                  />
                </div>
                {completedCount === todos.length && todos.length > 0 && (
                  <p className="text-xs text-green-600 font-semibold mt-2 text-center">🎉 All done for today!</p>
                )}
              </div>
            )}

            <div className="bg-white rounded-2xl shadow border border-green-100 p-5">
              <h3 className="font-bold text-green-700 mb-3">Today's Plan</h3>
              {loading ? (
                <div className="flex justify-center py-8">
                  <div className="w-8 h-8 border-3 border-green-200 border-t-green-600 rounded-full animate-spin" />
                </div>
              ) : todos.length === 0 ? (
                <p className="text-gray-400 text-sm py-6 text-center">No exercises yet. Add one above!</p>
              ) : (
                <ul className="space-y-2">
                  <AnimatePresence>
                    {todos.map((todo) => (
                      <motion.li
                        key={todo.id}
                        initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 20 }}
                        className={`flex items-center gap-3 p-3 rounded-xl border transition ${todo.done ? "bg-green-50 border-green-200" : "bg-white border-gray-100 hover:border-green-200"}`}
                      >
                        <button onClick={() => toggle(todo.id, todo.done)} className="flex-shrink-0">
                          {todo.done
                            ? <CheckCircle2 size={20} className="text-green-500" />
                            : <Circle size={20} className="text-gray-300" />}
                        </button>
                        <div className="flex-1 min-w-0">
                          <p className={`text-sm font-semibold truncate ${todo.done ? "line-through text-gray-400" : "text-gray-800"}`}>
                            {todo.text}
                          </p>
                          <p className="text-xs text-gray-400">{todo.time} min</p>
                        </div>
                        <button onClick={() => remove(todo.id)} className="text-red-300 hover:text-red-500 p-1 rounded-lg transition flex-shrink-0">
                          <Trash2 size={14} />
                        </button>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
              )}
            </div>
          </div>

          {/* Right – Chart */}
          <div className="bg-white rounded-2xl shadow border border-green-100 p-5">
            <h3 className="font-bold text-green-700 mb-4">🥧 Time Breakdown</h3>
            {chartEntries.length === 0 ? (
              <div className="flex flex-col items-center py-16 text-gray-300">
                <span className="text-5xl mb-3">📊</span>
                <p className="font-semibold text-gray-400">Complete exercises</p>
                <p className="text-sm mt-1">to see the chart</p>
              </div>
            ) : (
              <div className="flex flex-col items-center">
                <canvas ref={canvasRef} width={260} height={260} />
                <div className="mt-5 w-full space-y-2">
                  {chartEntries.map(([task, time], i) => (
                    <div key={i} className="flex items-center justify-between px-3 py-2 rounded-xl" style={{ background: COLORS[i % COLORS.length] + "18" }}>
                      <div className="flex items-center gap-2">
                        <span className="w-3 h-3 rounded-full" style={{ background: COLORS[i % COLORS.length] }} />
                        <span className="text-sm font-medium text-gray-700 truncate max-w-32">{task}</span>
                      </div>
                      <span className="text-sm font-bold" style={{ color: COLORS[i % COLORS.length] }}>{time} min</span>
                    </div>
                  ))}
                  <div className="border-t pt-2 flex justify-between items-center">
                    <span className="text-sm text-gray-500">Total</span>
                    <span className="font-bold text-gray-800">🕐 {totalTime} min</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
