import React, { useState, useEffect, useCallback, useRef } from "react";
import { Bell } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { medicineService } from "../firebase/firestore";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";

export default function NotificationBell() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const ref = useRef(null);

  const buildNotifications = useCallback(async () => {
    if (!user?.uid) return;
    const notes = [];

    // Medicine expiry alerts
    try {
      const meds = await medicineService.expiringSoon(user.uid, 7);
      meds.forEach((m) => {
        const days = Math.ceil((new Date(m.expiry_date) - new Date()) / 864e5);
        notes.push({
          id: `med-${m.id}`,
          type: days < 0 ? "error" : "warning",
          icon: "💊",
          title: days < 0 ? `${m.medicine_name} has expired` : `${m.medicine_name} expires in ${days}d`,
          action: "/medicines",
        });
      });
    } catch {}

    // Water reminder
    const hour = new Date().getHours();
    if (hour >= 8 && hour <= 20) {
      const stored = localStorage.getItem(`ev_water_logged_${new Date().toLocaleDateString("en-CA")}`);
      if (!stored) {
        notes.push({ id: "water-reminder", type: "info", icon: "💧", title: "Don't forget to log your water intake today!", action: "/water" });
      }
    }

    setNotifications(notes);
  }, [user]);

  useEffect(() => { buildNotifications(); }, [buildNotifications]);

  // Close on outside click
  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const unread = notifications.length;

  const typeColor = { error: "text-red-500 bg-red-50", warning: "text-yellow-600 bg-yellow-50", info: "text-blue-600 bg-blue-50" };

  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen(!open)}
        className="relative p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-700 transition"
        aria-label="Notifications"
      >
        <Bell size={20} className="text-gray-600 dark:text-gray-300" />
        {unread > 0 && (
          <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white text-xs rounded-full flex items-center justify-center font-bold leading-none">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.96 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 mt-2 w-80 bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-2xl shadow-2xl z-50 overflow-hidden"
          >
            <div className="px-4 py-3 border-b border-gray-100 dark:border-gray-700 flex items-center justify-between">
              <h3 className="font-bold text-gray-800 dark:text-gray-100 text-sm">Notifications</h3>
              {unread > 0 && <span className="text-xs text-gray-400">{unread} new</span>}
            </div>

            {notifications.length === 0 ? (
              <div className="py-10 text-center text-gray-400 text-sm">
                <Bell size={28} className="mx-auto mb-2 opacity-30" />
                All caught up!
              </div>
            ) : (
              <ul className="max-h-72 overflow-y-auto divide-y divide-gray-50 dark:divide-gray-700">
                {notifications.map((n) => (
                  <li key={n.id}
                    onClick={() => { navigate(n.action); setOpen(false); }}
                    className={`flex items-start gap-3 px-4 py-3 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 transition`}
                  >
                    <span className={`text-lg mt-0.5 p-1.5 rounded-lg ${typeColor[n.type]}`}>{n.icon}</span>
                    <p className="text-sm text-gray-700 dark:text-gray-200 flex-1">{n.title}</p>
                  </li>
                ))}
              </ul>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
