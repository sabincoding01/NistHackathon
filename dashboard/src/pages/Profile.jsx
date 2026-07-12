import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useAuth } from "../context/AuthContext";
import { updateProfile, updatePassword, EmailAuthProvider, reauthenticateWithCredential } from "firebase/auth";
import { auth } from "../firebase/config";
import { doc, setDoc, getDoc } from "firebase/firestore";
import { db } from "../firebase/config";
import { User, Lock, Activity, Save } from "lucide-react";

export default function Profile() {
  const { user } = useAuth();
  const [displayName, setDisplayName] = useState(user?.name || "");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [health, setHealth] = useState({ age: "", weight: "", height: "", gender: "male", bloodGroup: "" });
  const [saving, setSaving] = useState(false);
  const [pwSaving, setPwSaving] = useState(false);
  const [msg, setMsg] = useState({ type: "", text: "" });
  const [pwMsg, setPwMsg] = useState({ type: "", text: "" });

  const BLOOD_GROUPS = ["A+","A-","B+","B-","AB+","AB-","O+","O-"];

  useEffect(() => {
    if (!user?.uid) return;
    getDoc(doc(db, "users", user.uid, "profile", "health")).then((snap) => {
      if (snap.exists()) setHealth({ age: "", weight: "", height: "", gender: "male", bloodGroup: "", ...snap.data() });
    });
  }, [user]);

  const bmi = health.weight && health.height
    ? (Number(health.weight) / Math.pow(Number(health.height) / 100, 2)).toFixed(1)
    : null;

  const bmiCategory = (b) => {
    if (!b) return null;
    if (b < 18.5) return { label: "Underweight", color: "text-blue-500" };
    if (b < 25) return { label: "Normal", color: "text-green-600" };
    if (b < 30) return { label: "Overweight", color: "text-yellow-600" };
    return { label: "Obese", color: "text-red-500" };
  };

  const saveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMsg({ type: "", text: "" });
    try {
      await updateProfile(auth.currentUser, { displayName });
      await setDoc(doc(db, "users", user.uid, "profile", "health"), health, { merge: true });
      setMsg({ type: "success", text: "Profile saved successfully!" });
    } catch (err) {
      setMsg({ type: "error", text: err.message });
    } finally {
      setSaving(false);
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    setPwSaving(true);
    setPwMsg({ type: "", text: "" });
    try {
      const cred = EmailAuthProvider.credential(auth.currentUser.email, currentPassword);
      await reauthenticateWithCredential(auth.currentUser, cred);
      await updatePassword(auth.currentUser, newPassword);
      setCurrentPassword(""); setNewPassword("");
      setPwMsg({ type: "success", text: "Password changed successfully!" });
    } catch (err) {
      const map = {
        "auth/wrong-password": "Current password is incorrect.",
        "auth/weak-password": "New password must be at least 6 characters.",
        "auth/requires-recent-login": "Please log out and log back in first.",
      };
      setPwMsg({ type: "error", text: map[err.code] || err.message });
    } finally {
      setPwSaving(false);
    }
  };

  const cat = bmiCategory(bmi);

  return (
    <div className="min-h-screen bg-gradient-to-b from-green-50 to-lime-50 p-4 md:p-6">
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4 bg-white rounded-2xl shadow border border-green-100 p-6">
          <div className="w-16 h-16 rounded-full bg-gradient-to-br from-green-400 to-green-600 flex items-center justify-center text-white text-2xl font-bold shadow-lg">
            {user?.photoURL
              ? <img src={user.photoURL} alt="avatar" className="w-full h-full rounded-full object-cover" />
              : (user?.name?.[0] || "U").toUpperCase()}
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-green-700">{user?.name}</h1>
            <p className="text-sm text-gray-500">{user?.email}</p>
            {bmi && <span className={`text-xs font-semibold mt-1 inline-block ${cat?.color}`}>BMI {bmi} — {cat?.label}</span>}
          </div>
        </div>

        {/* Profile Info */}
        <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-2xl shadow border border-green-100 p-6"
        >
          <h2 className="font-bold text-green-700 mb-4 flex items-center gap-2">
            <User size={18} /> Personal Info
          </h2>
          <form onSubmit={saveProfile} className="space-y-4">
            <div>
              <label className="text-xs font-medium text-gray-500">Display Name</label>
              <input value={displayName} onChange={(e) => setDisplayName(e.target.value)}
                className="w-full mt-1 border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500">Email (cannot change)</label>
              <input value={user?.email || ""} disabled
                className="w-full mt-1 border border-gray-100 rounded-xl px-3 py-2.5 text-sm bg-gray-50 text-gray-400"
              />
            </div>

            <h3 className="font-semibold text-green-600 text-sm pt-2 flex items-center gap-2">
              <Activity size={15} /> Health Info
            </h3>
            <div className="grid grid-cols-2 gap-3">
              {[
                { key: "age", label: "Age", placeholder: "25", type: "number" },
                { key: "weight", label: "Weight (kg)", placeholder: "70", type: "number" },
                { key: "height", label: "Height (cm)", placeholder: "170", type: "number" },
              ].map(({ key, label, placeholder, type }) => (
                <div key={key}>
                  <label className="text-xs font-medium text-gray-500">{label}</label>
                  <input type={type} value={health[key]} placeholder={placeholder}
                    onChange={(e) => setHealth((h) => ({ ...h, [key]: e.target.value }))}
                    className="w-full mt-1 border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
                  />
                </div>
              ))}
              <div>
                <label className="text-xs font-medium text-gray-500">Gender</label>
                <select value={health.gender} onChange={(e) => setHealth((h) => ({ ...h, gender: e.target.value }))}
                  className="w-full mt-1 border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
                >
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div className="col-span-2">
                <label className="text-xs font-medium text-gray-500">Blood Group</label>
                <select value={health.bloodGroup} onChange={(e) => setHealth((h) => ({ ...h, bloodGroup: e.target.value }))}
                  className="w-full mt-1 border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
                >
                  <option value="">Select…</option>
                  {BLOOD_GROUPS.map((bg) => <option key={bg} value={bg}>{bg}</option>)}
                </select>
              </div>
            </div>

            {/* BMI display */}
            {bmi && (
              <div className={`p-3 rounded-xl border text-sm font-semibold ${cat?.color} bg-opacity-10`}
                style={{ background: "rgba(0,0,0,0.03)" }}
              >
                📊 Your BMI: <span className="text-lg">{bmi}</span> — {cat?.label}
                <p className="text-xs font-normal text-gray-500 mt-0.5">
                  Based on height {health.height}cm, weight {health.weight}kg
                </p>
              </div>
            )}

            {msg.text && (
              <p className={`text-sm px-3 py-2 rounded-xl ${msg.type === "success" ? "bg-green-50 text-green-700" : "bg-red-50 text-red-600"}`}>
                {msg.type === "success" ? "✅" : "⚠️"} {msg.text}
              </p>
            )}
            <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
              type="submit" disabled={saving}
              className="w-full bg-green-600 text-white py-3 rounded-xl font-semibold hover:bg-green-700 transition flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {saving
                ? <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                : <Save size={16} />}
              {saving ? "Saving…" : "Save Profile"}
            </motion.button>
          </form>
        </motion.div>

        {/* Change Password — only for email/password accounts */}
        {auth.currentUser?.providerData?.[0]?.providerId === "password" && (
          <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
            className="bg-white rounded-2xl shadow border border-green-100 p-6"
          >
            <h2 className="font-bold text-green-700 mb-4 flex items-center gap-2">
              <Lock size={18} /> Change Password
            </h2>
            <form onSubmit={changePassword} className="space-y-3">
              <div>
                <label className="text-xs font-medium text-gray-500">Current Password</label>
                <input type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="••••••••" required
                  className="w-full mt-1 border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-gray-500">New Password</label>
                <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min 6 characters" required minLength={6}
                  className="w-full mt-1 border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
                />
              </div>
              {pwMsg.text && (
                <p className={`text-sm px-3 py-2 rounded-xl ${pwMsg.type === "success" ? "bg-green-50 text-green-700" : "bg-red-50 text-red-600"}`}>
                  {pwMsg.type === "success" ? "✅" : "⚠️"} {pwMsg.text}
                </p>
              )}
              <button type="submit" disabled={pwSaving}
                className="w-full bg-gray-800 text-white py-2.5 rounded-xl text-sm font-semibold hover:bg-gray-900 transition disabled:opacity-60 flex items-center justify-center gap-2"
              >
                {pwSaving && <span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />}
                {pwSaving ? "Changing…" : "Change Password"}
              </button>
            </form>
          </motion.div>
        )}
      </div>
    </div>
  );
}
