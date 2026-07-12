import React, { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Watch, RefreshCw, Unlink, TrendingUp, Activity } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import {
  getTodayStats, getStepsHistory, getWorkoutSessions, getLatestWeight
} from "../services/googleFit";
import { Bar } from "react-chartjs-2";
import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement, Tooltip
} from "chart.js";
import { doc, setDoc, getDoc } from "firebase/firestore";
import { db } from "../firebase/config";

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip);

// Google Fit OAuth scopes
const SCOPES = [
  "https://www.googleapis.com/auth/fitness.activity.read",
  "https://www.googleapis.com/auth/fitness.heart_rate.read",
  "https://www.googleapis.com/auth/fitness.body.read",
  "https://www.googleapis.com/auth/fitness.sleep.read",
].join(" ");

// Google OAuth client ID — replace with yours from Google Cloud Console
const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || "YOUR_GOOGLE_CLIENT_ID.apps.googleusercontent.com";

const ACTIVITY_NAMES = {
  7: "Walking", 8: "Running", 9: "Biking", 10: "Mountain biking",
  1: "Aerobics", 15: "Badminton", 16: "Baseball", 17: "Basketball",
  20: "Boxing", 21: "Calisthenics", 23: "Gymnastics", 24: "Handball",
  25: "Hiking", 27: "Jump rope", 28: "Kayaking", 31: "Martial arts",
  37: "Rowing", 39: "Running (sand)", 41: "Skating", 42: "Skiing",
  43: "Snowboarding", 44: "Softball", 45: "Squash", 46: "Stair climbing",
  47: "Stand-up paddleboarding", 48: "Soccer", 51: "Swimming", 52: "Team sports",
  53: "Tennis", 55: "Volleyball", 56: "Weightlifting", 57: "Wheelchair",
  63: "Yoga", 79: "HIIT", 108: "Strength training",
};

export default function Smartwatch() {
  const { user } = useAuth();
  const [fitToken, setFitToken] = useState(null);
  const [stats, setStats] = useState(null);
  const [stepsHistory, setStepsHistory] = useState([]);
  const [workouts, setWorkouts] = useState([]);
  const [weight, setWeight] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [lastSync, setLastSync] = useState(null);

  // Load saved token from Firestore
  useEffect(() => {
    if (!user?.uid) return;
    getDoc(doc(db, "users", user.uid, "profile", "fitToken")).then((snap) => {
      if (snap.exists()) {
        const { token, expiry } = snap.data();
        if (token && expiry > Date.now()) {
          setFitToken(token);
        }
      }
    });
  }, [user]);

  // Fetch data when token is available
  useEffect(() => {
    if (fitToken) fetchAll(fitToken);
  }, [fitToken]);

  const fetchAll = useCallback(async (token) => {
    setLoading(true); setError("");
    try {
      const [s, hist, sessions, w] = await Promise.all([
        getTodayStats(token),
        getStepsHistory(token, 7),
        getWorkoutSessions(token, 7),
        getLatestWeight(token),
      ]);
      setStats(s);
      setStepsHistory(hist);
      setWorkouts(sessions);
      setWeight(w);
      setLastSync(new Date());
    } catch (err) {
      if (err.message?.includes("401") || err.message?.includes("403")) {
        setError("Google Fit session expired. Please reconnect.");
        setFitToken(null);
      } else {
        setError(err.message || "Failed to fetch Fit data.");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const handleConnect = () => {
    const params = new URLSearchParams({
      client_id: CLIENT_ID,
      redirect_uri: window.location.origin + "/smartwatch",
      response_type: "token",
      scope: SCOPES,
      include_granted_scopes: "true",
    });
    window.location.href = `https://accounts.google.com/o/oauth2/v2/auth?${params}`;
  };

  // Handle OAuth redirect (token in URL hash)
  useEffect(() => {
    const hash = window.location.hash;
    if (!hash) return;
    const params = new URLSearchParams(hash.replace("#", ""));
    const token = params.get("access_token");
    const expiresIn = Number(params.get("expires_in") || 3600);
    if (token && user?.uid) {
      const expiry = Date.now() + expiresIn * 1000;
      setFitToken(token);
      // Persist token
      setDoc(doc(db, "users", user.uid, "profile", "fitToken"), { token, expiry }, { merge: true });
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, [user]);

  const handleDisconnect = async () => {
    setFitToken(null); setStats(null); setStepsHistory([]); setWorkouts([]);
    if (user?.uid) await setDoc(doc(db, "users", user.uid, "profile", "fitToken"), { token: null, expiry: 0 });
  };

  const stepsChartData = {
    labels: stepsHistory.map((d) => d.date.slice(5)),
    datasets: [{
      data: stepsHistory.map((d) => d.steps),
      backgroundColor: stepsHistory.map((d) =>
        d.steps >= 10000 ? "rgba(34,197,94,0.75)" :
        d.steps >= 5000  ? "rgba(234,179,8,0.75)" :
                           "rgba(239,68,68,0.65)"
      ),
      borderRadius: 8,
    }],
  };

  const chartOptions = {
    responsive: true, maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      y: { min: 0, grid: { color: "#f3f4f6" }, ticks: { color: "#6b7280" } },
      x: { grid: { display: false }, ticks: { color: "#6b7280" } },
    },
  };

  const STAT_CARDS = stats ? [
    { icon: "👟", label: "Steps", value: stats.steps.toLocaleString(), sub: `Goal: 10,000`, pct: Math.min((stats.steps / 10000) * 100, 100), color: "from-green-400 to-emerald-500" },
    { icon: "🔥", label: "Calories", value: stats.calories.toLocaleString(), sub: "kcal burned", pct: Math.min((stats.calories / 2000) * 100, 100), color: "from-orange-400 to-red-500" },
    { icon: "📍", label: "Distance", value: `${stats.distance} km`, sub: "today", pct: Math.min((Number(stats.distance) / 5) * 100, 100), color: "from-blue-400 to-cyan-500" },
    { icon: "⚡", label: "Active", value: `${stats.activeMinutes} min`, sub: "active today", pct: Math.min((stats.activeMinutes / 30) * 100, 100), color: "from-purple-400 to-violet-500" },
    ...(stats.heartRate ? [{ icon: "❤️", label: "Heart Rate", value: `${stats.heartRate} bpm`, sub: "latest reading", pct: null, color: "from-red-400 to-pink-500" }] : []),
    ...(weight ? [{ icon: "⚖️", label: "Weight", value: `${weight} kg`, sub: "from Google Fit", pct: null, color: "from-teal-400 to-cyan-500" }] : []),
  ] : [];

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-gray-100 p-4 md:p-6">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <Watch size={30} className="text-slate-700" />
            <div>
              <h1 className="text-3xl font-extrabold text-slate-800">Smartwatch</h1>
              <p className="text-slate-500 text-sm">Synced via Google Fit</p>
            </div>
          </div>
          {fitToken && (
            <div className="flex items-center gap-2">
              {lastSync && (
                <span className="text-xs text-gray-400">
                  Last sync: {lastSync.toLocaleTimeString()}
                </span>
              )}
              <button onClick={() => fetchAll(fitToken)} disabled={loading}
                className="flex items-center gap-1.5 px-3 py-2 bg-white border border-gray-200 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50 transition disabled:opacity-50"
              >
                <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
                Refresh
              </button>
              <button onClick={handleDisconnect}
                className="flex items-center gap-1.5 px-3 py-2 bg-red-50 border border-red-200 rounded-xl text-sm font-medium text-red-600 hover:bg-red-100 transition"
              >
                <Unlink size={15} /> Disconnect
              </button>
            </div>
          )}
        </div>

        {/* Not connected */}
        {!fitToken && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-3xl shadow-lg border border-gray-200 p-10 text-center max-w-md mx-auto"
          >
            <div className="text-7xl mb-5">⌚</div>
            <h2 className="text-2xl font-extrabold text-gray-800 mb-2">Connect Your Watch</h2>
            <p className="text-gray-500 text-sm mb-6">
              Connect Google Fit to sync steps, heart rate, calories, distance, and workouts from your smartwatch (Wear OS, Galaxy Watch, Fitbit, Garmin, etc.)
            </p>

            <div className="grid grid-cols-3 gap-3 mb-7 text-xs text-gray-500">
              {["Wear OS", "Galaxy Watch", "Fitbit", "Garmin", "Apple Watch*", "Mi Band"].map((w) => (
                <div key={w} className="bg-gray-50 rounded-xl py-2 px-3 font-medium">
                  {w}
                </div>
              ))}
            </div>
            <p className="text-xs text-gray-400 mb-6">* Apple Watch requires Google Fit app on your iPhone</p>

            {error && <p className="text-red-500 text-sm mb-4 bg-red-50 px-3 py-2 rounded-xl">{error}</p>}

            <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
              onClick={handleConnect}
              className="w-full flex items-center justify-center gap-3 bg-white border-2 border-blue-200 text-gray-700 py-3.5 rounded-2xl font-semibold hover:bg-blue-50 transition shadow-sm"
            >
              <svg viewBox="0 0 48 48" className="w-5 h-5">
                <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
                <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
                <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
                <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
              </svg>
              Connect with Google Fit
            </motion.button>
          </motion.div>
        )}

        {/* Connected — data */}
        {fitToken && (
          <div className="space-y-6">
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 text-sm">{error}</div>
            )}

            {loading && !stats && (
              <div className="flex justify-center py-20">
                <div className="w-10 h-10 border-4 border-gray-200 border-t-green-600 rounded-full animate-spin" />
              </div>
            )}

            {/* Today's Stats */}
            {stats && (
              <div>
                <h2 className="font-bold text-gray-700 mb-3 flex items-center gap-2">
                  <Activity size={18} /> Today's Activity
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  {STAT_CARDS.map((card) => (
                    <motion.div key={card.label}
                      initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }}
                      className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 hover:shadow-md transition-shadow"
                    >
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-2xl">{card.icon}</span>
                        <span className="text-xs text-gray-400 font-medium">{card.label}</span>
                      </div>
                      <p className="text-2xl font-extrabold text-gray-900">{card.value}</p>
                      <p className="text-xs text-gray-400 mt-0.5">{card.sub}</p>
                      {card.pct !== null && (
                        <div className="mt-3">
                          <div className="w-full bg-gray-100 rounded-full h-1.5">
                            <motion.div
                              className={`h-1.5 rounded-full bg-gradient-to-r ${card.color}`}
                              initial={{ width: 0 }}
                              animate={{ width: `${card.pct}%` }}
                              transition={{ duration: 0.8, delay: 0.2 }}
                            />
                          </div>
                          <p className="text-xs text-gray-400 mt-1">{Math.round(card.pct)}% of goal</p>
                        </div>
                      )}
                    </motion.div>
                  ))}
                </div>
              </div>
            )}

            {/* Steps Chart */}
            {stepsHistory.length > 0 && (
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
                <h3 className="font-bold text-gray-700 mb-4 flex items-center gap-2">
                  <TrendingUp size={17} /> Steps — Last 7 Days
                </h3>
                <div style={{ height: 200 }}>
                  <Bar data={stepsChartData} options={chartOptions} />
                </div>
                <div className="flex gap-4 mt-3 text-xs justify-center text-gray-500">
                  <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-green-400 inline-block" />10k+ Great</span>
                  <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-yellow-400 inline-block" />5k–10k OK</span>
                  <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-red-400 inline-block" />&lt;5k Low</span>
                </div>
              </div>
            )}

            {/* Recent Workouts */}
            {workouts.length > 0 && (
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
                <h3 className="font-bold text-gray-700 mb-4">🏆 Recent Workouts</h3>
                <div className="space-y-3">
                  <AnimatePresence>
                    {workouts.map((w) => (
                      <motion.div key={w.id}
                        initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}
                        className="flex items-center justify-between bg-gray-50 rounded-xl px-4 py-3 border border-gray-100"
                      >
                        <div className="flex items-center gap-3">
                          <span className="text-xl">
                            {w.activityType === 8 ? "🏃" : w.activityType === 7 ? "🚶" :
                             w.activityType === 9 ? "🚴" : w.activityType === 51 ? "🏊" : "💪"}
                          </span>
                          <div>
                            <p className="font-semibold text-gray-800 text-sm">
                              {ACTIVITY_NAMES[w.activityType] || w.name}
                            </p>
                            <p className="text-xs text-gray-400">{w.date}</p>
                          </div>
                        </div>
                        <span className="text-sm font-bold text-gray-700 bg-white border border-gray-200 px-3 py-1 rounded-full">
                          {w.durationMin} min
                        </span>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              </div>
            )}

            {/* Setup note */}
            <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 text-sm text-blue-700">
              <p className="font-semibold mb-1">📌 Supported Devices</p>
              <p className="text-blue-600 text-xs">
                Any smartwatch that syncs with Google Fit works: Wear OS watches, Samsung Galaxy Watch, Fitbit, Garmin, Xiaomi Mi Band, and more.
                Make sure your watch is syncing to the Google Fit app on your phone.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
