import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Trash2, Plus, AlertTriangle, CheckCircle, Pill } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { medicineService } from "../firebase/firestore";

export default function Medicines() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [medicines, setMedicines] = useState([]);
  const [form, setForm] = useState({ medicine_name: "", expiry_date: "", usage: "" });
  const [showForm, setShowForm] = useState(false);
  const [filter, setFilter] = useState("all");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const refresh = useCallback(async () => {
    if (!user?.uid) return;
    setLoading(true);
    try {
      const data = await medicineService.list(user.uid);
      setMedicines(data);
    } catch (err) {
      console.error("Failed to load medicines:", err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => { refresh(); }, [refresh]);

  const getStatus = (expiryDate) => {
    if (!expiryDate) return "unknown";
    const days = Math.ceil((new Date(expiryDate) - new Date()) / 864e5);
    if (days < 0) return "expired";
    if (days <= 7) return "critical";
    if (days <= 30) return "soon";
    return "ok";
  };

  const getDaysLeft = (expiryDate) => {
    const days = Math.ceil((new Date(expiryDate) - new Date()) / 864e5);
    if (days < 0) return "Expired";
    if (days === 0) return "Expires today";
    return `${days} days left`;
  };

  const statusConfig = {
    ok: { color: "text-green-600", bg: "bg-green-50 border-green-200", icon: <CheckCircle size={16} className="text-green-500" /> },
    soon: { color: "text-yellow-600", bg: "bg-yellow-50 border-yellow-200", icon: <AlertTriangle size={16} className="text-yellow-500" /> },
    critical: { color: "text-red-600", bg: "bg-red-50 border-red-200", icon: <AlertTriangle size={16} className="text-red-500" /> },
    expired: { color: "text-gray-500", bg: "bg-gray-50 border-gray-200", icon: <AlertTriangle size={16} className="text-gray-400" /> },
    unknown: { color: "text-gray-500", bg: "bg-gray-50 border-gray-200", icon: <Pill size={16} className="text-gray-400" /> },
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    setError("");
    if (!form.medicine_name.trim()) { setError("Medicine name is required."); return; }
    if (!form.expiry_date) { setError("Expiry date is required."); return; }
    setSaving(true);
    try {
      await medicineService.add(user.uid, form);
      setForm({ medicine_name: "", expiry_date: "", usage: "" });
      setShowForm(false);
      await refresh();
    } catch (err) {
      setError("Failed to save. Try again.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await medicineService.remove(user.uid, id);
      await refresh();
    } catch (err) {
      console.error("Failed to delete:", err);
    }
  };

  const filtered = medicines.filter((m) => {
    const s = getStatus(m.expiry_date);
    if (filter === "expiring") return ["soon", "critical", "expired"].includes(s);
    if (filter === "ok") return s === "ok";
    return true;
  });

  const counts = {
    all: medicines.length,
    expiring: medicines.filter((m) => ["soon", "critical", "expired"].includes(getStatus(m.expiry_date))).length,
    ok: medicines.filter((m) => getStatus(m.expiry_date) === "ok").length,
  };

  if (!user) return null;

  return (
    <div className="min-h-screen bg-gradient-to-b from-green-50 to-lime-50 p-4 md:p-6">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-extrabold text-green-700">💊 My Medicines</h1>
            <p className="text-green-500 text-sm mt-1">Track expiry dates and usage</p>
          </div>
          <div className="flex gap-2">
            <motion.button whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}
              onClick={() => navigate("/scanner")}
              className="flex items-center gap-1.5 bg-indigo-600 text-white px-4 py-2 rounded-xl text-sm font-semibold hover:bg-indigo-700 transition"
            >
              📷 Scan QR
            </motion.button>
            <motion.button whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}
              onClick={() => setShowForm(!showForm)}
              className="flex items-center gap-1.5 bg-green-600 text-white px-4 py-2 rounded-xl text-sm font-semibold hover:bg-green-700 transition"
            >
              <Plus size={16} /> Add Manual
            </motion.button>
          </div>
        </div>

        <AnimatePresence>
          {showForm && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
              className="bg-white rounded-2xl shadow border border-green-100 p-5 mb-6 overflow-hidden"
            >
              <h3 className="font-bold text-green-700 mb-4">Add Medicine</h3>
              <form onSubmit={handleAdd} className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-xs text-gray-500 font-medium">Name *</label>
                  <input value={form.medicine_name} onChange={(e) => setForm((f) => ({ ...f, medicine_name: e.target.value }))}
                    placeholder="Paracetamol 500mg"
                    className="w-full mt-1 border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
                  />
                </div>
                <div>
                  <label className="text-xs text-gray-500 font-medium">Expiry Date *</label>
                  <input type="date" value={form.expiry_date} onChange={(e) => setForm((f) => ({ ...f, expiry_date: e.target.value }))}
                    className="w-full mt-1 border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
                  />
                </div>
                <div>
                  <label className="text-xs text-gray-500 font-medium">Usage</label>
                  <input value={form.usage} onChange={(e) => setForm((f) => ({ ...f, usage: e.target.value }))}
                    placeholder="For fever and pain"
                    className="w-full mt-1 border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
                  />
                </div>
                {error && <p className="sm:col-span-3 text-red-500 text-xs">{error}</p>}
                <div className="sm:col-span-3 flex justify-end gap-2">
                  <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 bg-gray-100 rounded-xl text-sm hover:bg-gray-200 transition">Cancel</button>
                  <button type="submit" disabled={saving}
                    className="px-4 py-2 bg-green-600 text-white rounded-xl text-sm font-semibold hover:bg-green-700 transition disabled:opacity-50 flex items-center gap-2"
                  >
                    {saving && <span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />}
                    Save Medicine
                  </button>
                </div>
              </form>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex gap-2 mb-5 flex-wrap">
          {[
            { key: "all", label: `All (${counts.all})` },
            { key: "expiring", label: `⚠️ Expiring (${counts.expiring})` },
            { key: "ok", label: `✅ Good (${counts.ok})` },
          ].map((tab) => (
            <button key={tab.key} onClick={() => setFilter(tab.key)}
              className={`px-4 py-2 rounded-xl text-sm font-semibold transition ${filter === tab.key ? "bg-green-600 text-white shadow" : "bg-white border border-gray-200 text-gray-600 hover:border-green-300"}`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex justify-center py-20">
            <div className="w-10 h-10 border-3 border-green-200 border-t-green-600 rounded-full animate-spin" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center py-20 text-gray-300">
            <Pill size={56} className="mb-4 opacity-40" />
            <p className="font-semibold text-gray-400">No medicines found</p>
            <p className="text-sm mt-1">Add one manually or scan a QR code</p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 gap-4">
            <AnimatePresence>
              {filtered.map((med) => {
                const status = getStatus(med.expiry_date);
                const cfg = statusConfig[status];
                return (
                  <motion.div key={med.id}
                    initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }}
                    className={`bg-white rounded-2xl border shadow-sm p-5 hover:shadow-md transition-shadow ${cfg.bg}`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2 flex-1 min-w-0">
                        <span className="text-2xl">💊</span>
                        <div className="min-w-0">
                          <p className="font-bold text-gray-800 truncate">{med.medicine_name}</p>
                          {med.usage && <p className="text-xs text-gray-500 truncate mt-0.5">{med.usage}</p>}
                        </div>
                      </div>
                      <button onClick={() => handleDelete(med.id)} className="ml-2 text-gray-300 hover:text-red-500 p-1 rounded-lg transition flex-shrink-0">
                        <Trash2 size={15} />
                      </button>
                    </div>
                    <div className="mt-3 flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        {cfg.icon}
                        <span className={`text-xs font-semibold ${cfg.color}`}>
                          {med.expiry_date ? getDaysLeft(med.expiry_date) : "No expiry set"}
                        </span>
                      </div>
                      {med.expiry_date && (
                        <span className="text-xs text-gray-400">
                          {new Date(med.expiry_date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                        </span>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  );
}
