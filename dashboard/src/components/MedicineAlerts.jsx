import React, { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { API_BASE } from "../config/api";

const MedicineAlerts = () => {
  const { token } = useAuth();
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // fetch alerts function reused by effect and external triggers
  const fetchAlerts = async () => {
    if (!token) return;
    try {
      setLoading(true);
      const res = await fetch(
        `${API_BASE}/get_medicines.php?token=${encodeURIComponent(token)}&type=alerts`,
        { credentials: "include" },
      );
      const data = await res.json();
      if (data.success) {
        setAlerts(data.alerts || []);
        setError(null);
      } else {
        setError(data.error || "Failed to fetch alerts");
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAlerts();

    const handler = () => {
      fetchAlerts();
    };

    // listen for save events from scanner to refresh alerts immediately
    window.addEventListener("medicineSaved", handler);
    return () => window.removeEventListener("medicineSaved", handler);
  }, [token]);

  if (loading) return <div>Loading alerts...</div>;
  if (error) return <div className="text-red-600">{error}</div>;
  if (!alerts.length) return <div>No upcoming medicine alerts</div>;

  return (
    <div className="bg-white rounded-lg shadow p-4">
      <h3 className="text-lg font-semibold mb-3">Medicine Expiry Alerts</h3>
      <ul className="space-y-3">
        {alerts.map((a) => (
          <li key={a.id} className="flex items-center justify-between">
            <div>
              <div className="font-medium">{a.medicine_name}</div>
              <div className="text-sm text-gray-500">
                Expires: {new Date(a.expiry_date).toLocaleDateString()}
              </div>
              <div className="text-sm text-gray-500">{a.usage}</div>
            </div>
            <div className="text-sm font-semibold text-red-600">
              {a.alert_type === "EXPIRED" ? "Expired" : "Expiring soon"}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default MedicineAlerts;
