import React, { useEffect, useState, useCallback } from "react";
import { useAuth } from "../context/AuthContext";
import { medicineService } from "../firebase/firestore";
import { AlertTriangle, CheckCircle, Pill } from "lucide-react";

const MedicineAlerts = () => {
  const { user } = useAuth();
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchAlerts = useCallback(async () => {
    if (!user?.uid) return;
    try {
      setLoading(true);
      const expiring = await medicineService.expiringSoon(user.uid, 30);
      setAlerts(expiring);
    } catch (e) {
      console.error("Failed to fetch medicine alerts:", e);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => { fetchAlerts(); }, [fetchAlerts]);

  if (loading) return (
    <div className="flex justify-center py-6">
      <div className="w-6 h-6 border-2 border-green-200 border-t-green-600 rounded-full animate-spin" />
    </div>
  );

  if (!alerts.length) return (
    <div className="flex flex-col items-center py-8 text-green-200">
      <CheckCircle size={36} className="mb-2 text-green-300" />
      <p className="font-semibold text-green-400 text-sm">No medicines expiring soon</p>
    </div>
  );

  return (
    <div className="grid sm:grid-cols-2 gap-3">
      {alerts.map((med) => {
        const daysLeft = Math.ceil((new Date(med.expiry_date) - new Date()) / 864e5);
        const urgent = daysLeft <= 7;
        return (
          <div key={med.id}
            className={`flex items-center gap-3 p-4 rounded-xl border ${urgent ? "bg-red-50 border-red-200" : "bg-yellow-50 border-yellow-200"}`}
          >
            <span className="text-2xl">{urgent ? "🚨" : "⚠️"}</span>
            <div>
              <p className="font-semibold text-gray-800 text-sm">{med.medicine_name}</p>
              <p className={`text-xs font-medium ${urgent ? "text-red-500" : "text-yellow-600"}`}>
                {daysLeft < 0 ? "Expired" : daysLeft === 0 ? "Expires today" : `Expires in ${daysLeft}d`}
                {" — "}{new Date(med.expiry_date).toLocaleDateString()}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default MedicineAlerts;
