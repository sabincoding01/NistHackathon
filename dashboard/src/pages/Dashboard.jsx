import React, { useState, useEffect, useCallback } from "react";
import { Line } from "react-chartjs-2";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
} from "chart.js";
import { useAuth } from "../context/AuthContext";
import { waterService, exerciseService, medicineService } from "../firebase/firestore";

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Filler, Tooltip);

const DAILY_TIPS = [
  "Drink 8 glasses of water daily for a healthier you! 💧",
  "A 30-minute walk can boost your mood and energy. 🚶",
  "Eating more greens helps reduce inflammation. 🥦",
  "Sleep 7–9 hours to let your body recover. 🌙",
  "Deep breathing for 5 minutes reduces stress significantly. 🧘",
  "Standing and stretching every hour improves circulation. 🙆",
];

function buildLabels(days) {
  const today = new Date();
  return Array.from({ length: days }, (_, i) => {
    const d = new Date(today);
    d.setDate(d.getDate() - (days - 1 - i));
    return d.toLocaleDateString("en-CA");
  });
}

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [view, setView] = useState("week");
  const [waterArr, setWaterArr] = useState([]);
  const [exerciseArr, setExerciseArr] = useState([]);
  const [expiringMeds, setExpiringMeds] = useState([]);
  const [tip] = useState(() => DAILY_TIPS[Math.floor(Math.random() * DAILY_TIPS.length)]);

  const days = view === "week" ? 7 : 30;
  const labels = buildLabels(days);

  const refresh = useCallback(async () => {
    if (!user?.uid) return;
    const wMap = await waterService.aggregate(user.uid, days);
    const eMap = await exerciseService.aggregate(user.uid, days);
    const dateLabels = buildLabels(days);
    setWaterArr(dateLabels.map((d) => parseFloat(((wMap[d] || 0) / 1000).toFixed(2))));
    setExerciseArr(dateLabels.map((d) => eMap[d] || 0));
    setExpiringMeds(await medicineService.expiringSoon(user.uid, 30));
  }, [user, days]);

  useEffect(() => { refresh(); }, [refresh]);

  const totalWater = waterArr.reduce((a, b) => a + b, 0).toFixed(2);
  const totalExercise = exerciseArr.reduce((a, b) => a + b, 0);

  const displayLabels = labels.map((d) =>
    new Date(d + "T00:00").toLocaleDateString("en-US", { month: "short", day: "2-digit" }),
  );

  const chartData = {
    labels: displayLabels,
    datasets: [
      {
        data: waterArr,
        borderColor: "#16a34a",
        backgroundColor: "rgba(22,163,74,0.12)",
        borderWidth: 3,
        pointBackgroundColor: "#16a34a",
        pointBorderColor: "#fff",
        pointBorderWidth: view === "week" ? 3 : 2,
        pointRadius: view === "week" ? 6 : 3,
        fill: true,
        tension: 0.35,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      x: { grid: { color: "#e8f5e9" }, ticks: { color: "#4a7c59", maxTicksLimit: view === "week" ? 7 : 10 } },
      y: { min: 0, grid: { color: "#e8f5e9" }, ticks: { color: "#4a7c59" } },
    },
  };

  const cardVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: (i) => ({ opacity: 1, y: 0, transition: { delay: i * 0.1 } }),
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-green-100 via-green-50 to-lime-50 p-4 md:p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between mb-6">
          <div>
            <h1 className="text-4xl font-extrabold text-green-700">Dashboard</h1>
            <p className="text-sm text-green-500 mt-1">
              {user ? `Welcome back, ${user.name}! 👋` : "Track your eco-friendly lifestyle"}
            </p>
          </div>
          <div className="flex gap-1 bg-white border border-green-200 rounded-xl p-1 mt-2">
            {["Week", "Month"].map((t) => (
              <button
                key={t}
                onClick={() => setView(t.toLowerCase())}
                className={`rounded-lg px-4 py-1.5 text-sm font-bold cursor-pointer transition-all duration-200 ${
                  view === t.toLowerCase()
                    ? "bg-green-600 text-white shadow-md"
                    : "bg-transparent text-green-700 hover:bg-green-50"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        {/* Stat Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          {[
            { emoji: "💧", label: "Water Intake", value: `${totalWater}L`, sub: `Total ${view === "week" ? "This Week" : "This Month"}`, path: "/water" },
            { emoji: "🏃", label: "Exercise", value: `${totalExercise} min`, sub: `Total ${view === "week" ? "This Week" : "This Month"}`, path: "/exercise" },
            { emoji: "💡", label: "Daily Tip", value: null, sub: tip, path: "/tips" },
          ].map((card, i) => (
            <motion.div
              key={card.label}
              custom={i}
              variants={cardVariants}
              initial="hidden"
              animate="visible"
              onClick={() => navigate(card.path)}
              className={`rounded-2xl p-5 border cursor-pointer hover:shadow-lg transition-shadow ${
                i === 2
                  ? "bg-gradient-to-br from-green-700 to-green-500 text-white border-transparent"
                  : "bg-white border-green-100"
              }`}
            >
              <div className="flex justify-between items-start">
                <span className={`font-bold text-lg ${i === 2 ? "text-white" : "text-green-700"}`}>{card.label}</span>
                <span className="text-3xl">{card.emoji}</span>
              </div>
              {card.value && (
                <div className={`font-extrabold text-4xl mt-3 ${i === 2 ? "text-white" : "text-green-900"}`}>
                  {card.value}
                </div>
              )}
              <p className={`text-sm mt-2 leading-snug ${i === 2 ? "text-green-100" : "text-gray-400"}`}>{card.sub}</p>
            </motion.div>
          ))}
        </div>

        {/* Medicine Expiry Alerts */}
        <div className="bg-white border border-green-100 rounded-2xl p-6 mb-8 shadow-sm">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-green-50 flex items-center justify-center text-xl">💊</div>
            <h2 className="font-bold text-xl text-green-700">Medicine Expiry Alerts</h2>
            <button
              onClick={() => navigate("/scanner")}
              className="ml-auto text-xs bg-green-50 border border-green-200 text-green-700 px-3 py-1.5 rounded-lg hover:bg-green-100 transition"
            >
              + Scan Medicine
            </button>
          </div>

          {expiringMeds.length === 0 ? (
            <div className="flex flex-col items-center py-8 text-green-200">
              <span className="text-5xl mb-3">📋</span>
              <p className="font-semibold text-green-400">No medicines expiring soon</p>
              <p className="text-sm text-green-300 mt-1">All up to date</p>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 gap-3">
              {expiringMeds.map((med) => {
                const daysLeft = Math.ceil(
                  (new Date(med.expiry_date) - new Date()) / 864e5,
                );
                const urgent = daysLeft <= 7;
                return (
                  <div
                    key={med.id}
                    className={`flex items-center gap-3 p-4 rounded-xl border ${
                      urgent ? "bg-red-50 border-red-200" : "bg-yellow-50 border-yellow-200"
                    }`}
                  >
                    <span className="text-2xl">{urgent ? "🚨" : "⚠️"}</span>
                    <div>
                      <p className="font-semibold text-gray-800">{med.medicine_name}</p>
                      <p className={`text-xs font-medium ${urgent ? "text-red-500" : "text-yellow-600"}`}>
                        Expires {new Date(med.expiry_date).toLocaleDateString()} ({daysLeft}d)
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Chart */}
        <div className="bg-white border border-green-100 rounded-2xl p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between mb-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-green-50 flex items-center justify-center text-xl">💧</div>
              <h2 className="font-bold text-xl text-green-700">Water Intake (Liters)</h2>
            </div>
            <span className="bg-green-50 text-green-700 text-xs font-semibold px-3 py-1 rounded-full border border-green-200">
              {view === "week" ? "This Week" : "This Month"}
            </span>
          </div>
          <div style={{ height: 260 }}>
            <Line data={chartData} options={chartOptions} />
          </div>
        </div>
      </div>
    </div>
  );
}
