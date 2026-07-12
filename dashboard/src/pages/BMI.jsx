import React, { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Scale, Trash2, TrendingUp } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import {
  collection, addDoc, getDocs, deleteDoc, doc,
  query, orderBy, serverTimestamp
} from "firebase/firestore";
import { db } from "../firebase/config";
import { Line } from "react-chartjs-2";
import {
  Chart as ChartJS, CategoryScale, LinearScale,
  PointElement, LineElement, Filler, Tooltip
} from "chart.js";

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Filler, Tooltip);

function todayStr() { return new Date().toLocaleDateString("en-CA"); }

const BMI_RANGES = [
  { min: 0, max: 18.5, label: "Underweight", color: "#3b82f6", bg: "bg-blue-50 border-blue-200 text-blue-700" },
  { min: 18.5, max: 25, label: "Normal", color: "#22c55e", bg: "bg-green-50 border-green-200 text-green-700" },
  { min: 25, max: 30, label: "Overweight", color: "#eab308", bg: "bg-yellow-50 border-yellow-200 text-yellow-700" },
  { min: 30, max: 35, label: "Obese I", color: "#f97316", bg: "bg-orange-50 border-orange-200 text-orange-700" },
  { min: 35, max: 999, label: "Obese II", color: "#ef4444", bg: "bg-red-50 border-red-200 text-red-700" },
];

function getBMIInfo(bmi) {
  return BMI_RANGES.find((r) => bmi >= r.min && bmi < r.max) || BMI_RANGES[BMI_RANGES.length - 1];
}

export default function BMI() {
  const { user } = useAuth();
  const [weight, setWeight] = useState("");
  const [height, setHeight] = useState("");
  const [unit, setUnit] = useState("metric"); // metric | imperial
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const refresh = useCallback(async () => {
    if (!user?.uid) return;
    setLoading(true);
    try {
      const ref = collection(db, "users", user.uid, "bmi");
      const snap = await getDocs(query(ref, orderBy("createdAt", "desc")));
      setLogs(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => { refresh(); }, [refresh]);

  const calcBMI = () => {
    const w = Number(weight);
    const h = Number(height);
    if (!w || !h) return null;
    if (unit === "metric") {
      return parseFloat((w / Math.pow(h / 100, 2)).toFixed(1));
    } else {
      // imperial: weight in lbs, height in inches
      return parseFloat(((703 * w) / Math.pow(h, 2)).toFixed(1));
    }
  };

  const handleSave = async () => {
    const bmiVal = calcBMI();
    if (!bmiVal || !user?.uid) return;
    setSaving(true);
    try {
      await addDoc(collection(db, "users", user.uid, "bmi"), {
        bmi: bmiVal,
        weight: Number(weight),
        height: Number(height),
        unit, date: todayStr(),
        createdAt: serverTimestamp(),
      });
      setWeight(""); setHeight("");
      await refresh();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    await deleteDoc(doc(db, "users", user.uid, "bmi", id));
    await refresh();
  };

  const currentBMI = calcBMI();
  const bmiInfo = currentBMI ? getBMIInfo(currentBMI) : null;

  // Ideal weight range for height (metric)
  const idealWeightRange = height && unit === "metric"
    ? `${(18.5 * Math.pow(Number(height) / 100, 2)).toFixed(0)}–${(24.9 * Math.pow(Number(height) / 100, 2)).toFixed(0)} kg`
    : null;

  const last10 = logs.slice(0, 10).reverse();
  const chartData = {
    labels: last10.map((l) => l.date?.slice(5) || ""),
    datasets: [{
      data: last10.map((l) => l.bmi),
      borderColor: "#6366f1",
      backgroundColor: "rgba(99,102,241,0.1)",
      borderWidth: 2.5,
      pointBackgroundColor: last10.map((l) => getBMIInfo(l.bmi).color),
      pointRadius: 5, fill: true, tension: 0.3,
    }],
  };

  const chartOptions = {
    responsive: true, maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      y: { min: 10, max: 40, grid: { color: "#f3f4f6" }, ticks: { color: "#6b7280" } },
      x: { grid: { display: false }, ticks: { color: "#6b7280" } },
    },
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-violet-50 to-purple-50 p-4 md:p-6">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center gap-3 mb-1">
          <Scale size={28} className="text-violet-600" />
          <h1 className="text-3xl font-extrabold text-violet-700">BMI Calculator</h1>
        </div>
        <p className="text-violet-400 text-sm mb-6">Track your Body Mass Index over time</p>

        <div className="grid md:grid-cols-2 gap-6">
          {/* Left — Calculator */}
          <div className="space-y-5">
            <div className="bg-white rounded-2xl shadow border border-violet-100 p-6">
              {/* Unit Toggle */}
              <div className="flex bg-violet-50 rounded-xl p-1 mb-5">
                {["metric", "imperial"].map((u) => (
                  <button key={u} onClick={() => { setUnit(u); setWeight(""); setHeight(""); }}
                    className={`flex-1 py-2 rounded-lg text-sm font-semibold transition ${unit === u ? "bg-violet-600 text-white shadow" : "text-violet-600 hover:bg-violet-100"}`}
                  >
                    {u === "metric" ? "Metric (kg/cm)" : "Imperial (lbs/in)"}
                  </button>
                ))}
              </div>

              <div className="space-y-3">
                <div>
                  <label className="text-xs font-medium text-gray-500">
                    Weight ({unit === "metric" ? "kg" : "lbs"})
                  </label>
                  <input type="number" value={weight} onChange={(e) => setWeight(e.target.value)}
                    placeholder={unit === "metric" ? "70" : "154"}
                    className="w-full mt-1 border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-violet-400"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-500">
                    Height ({unit === "metric" ? "cm" : "inches"})
                  </label>
                  <input type="number" value={height} onChange={(e) => setHeight(e.target.value)}
                    placeholder={unit === "metric" ? "170" : "67"}
                    className="w-full mt-1 border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-violet-400"
                  />
                </div>
              </div>

              {/* BMI Result */}
              <AnimatePresence>
                {currentBMI && bmiInfo && (
                  <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                    className={`mt-5 p-5 rounded-2xl border ${bmiInfo.bg} text-center`}
                  >
                    <p className="text-sm font-medium opacity-70">Your BMI</p>
                    <p className="text-5xl font-extrabold mt-1">{currentBMI}</p>
                    <p className="text-lg font-bold mt-1">{bmiInfo.label}</p>
                    {idealWeightRange && (
                      <p className="text-xs opacity-70 mt-2">Ideal weight range: {idealWeightRange}</p>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>

              {/* BMI Scale visual */}
              <div className="mt-5">
                <p className="text-xs font-medium text-gray-500 mb-2">BMI Scale</p>
                <div className="flex rounded-full overflow-hidden h-3">
                  {BMI_RANGES.map((r) => (
                    <div key={r.label} className="flex-1 h-full" style={{ background: r.color, opacity: 0.7 }} />
                  ))}
                </div>
                <div className="flex justify-between text-xs text-gray-400 mt-1">
                  <span>0</span><span>18.5</span><span>25</span><span>30</span><span>35+</span>
                </div>
                {currentBMI && (
                  <div className="relative h-1 mt-1">
                    <div
                      className="absolute w-2 h-4 -top-1.5 rounded-full bg-gray-800 shadow"
                      style={{ left: `${Math.min(Math.max(((currentBMI - 10) / 30) * 100, 0), 100)}%`, transform: "translateX(-50%)" }}
                    />
                  </div>
                )}
              </div>

              <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                onClick={handleSave} disabled={!currentBMI || saving}
                className="w-full mt-5 bg-violet-600 text-white py-3 rounded-xl font-semibold hover:bg-violet-700 transition disabled:opacity-40 flex items-center justify-center gap-2"
              >
                {saving && <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />}
                {saving ? "Saving…" : "Save Record"}
              </motion.button>
            </div>

            {/* BMI Info Cards */}
            <div className="grid grid-cols-2 gap-2">
              {BMI_RANGES.map((r) => (
                <div key={r.label} className={`p-3 rounded-xl border text-xs font-semibold ${r.bg}`}>
                  {r.label}: {r.min}–{r.max === 999 ? "35+" : r.max}
                </div>
              ))}
            </div>
          </div>

          {/* Right — History + Chart */}
          <div className="space-y-5">
            {/* Trend Chart */}
            <div className="bg-white rounded-2xl shadow border border-violet-100 p-5">
              <h3 className="font-bold text-violet-700 mb-4 flex items-center gap-2">
                <TrendingUp size={17} /> BMI Trend
              </h3>
              {last10.length < 2 ? (
                <div className="flex flex-col items-center py-10 text-gray-300">
                  <Scale size={40} className="mb-2 opacity-30" />
                  <p className="text-gray-400 text-sm">Log at least 2 records to see trend</p>
                </div>
              ) : (
                <div style={{ height: 200 }}>
                  <Line data={chartData} options={chartOptions} />
                </div>
              )}
            </div>

            {/* History */}
            <div className="bg-white rounded-2xl shadow border border-violet-100 p-5">
              <h3 className="font-bold text-violet-700 mb-3">History</h3>
              {loading ? (
                <div className="flex justify-center py-8">
                  <div className="w-7 h-7 border-2 border-violet-200 border-t-violet-600 rounded-full animate-spin" />
                </div>
              ) : logs.length === 0 ? (
                <p className="text-gray-400 text-sm text-center py-6">No records yet.</p>
              ) : (
                <ul className="space-y-2 max-h-72 overflow-y-auto pr-1">
                  <AnimatePresence initial={false}>
                    {logs.map((log) => {
                      const info = getBMIInfo(log.bmi);
                      return (
                        <motion.li key={log.id}
                          initial={{ opacity: 0, x: -15 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }}
                          className="flex items-center justify-between bg-violet-50 rounded-xl px-4 py-3 border border-violet-100"
                        >
                          <div>
                            <p className="font-bold text-violet-800">BMI {log.bmi}</p>
                            <p className="text-xs text-gray-400">{log.date} · {log.weight}{log.unit === "metric" ? "kg" : "lbs"}, {log.height}{log.unit === "metric" ? "cm" : "in"}</p>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className={`text-xs font-bold px-2 py-0.5 rounded-full border ${info.bg}`}>{info.label}</span>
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
