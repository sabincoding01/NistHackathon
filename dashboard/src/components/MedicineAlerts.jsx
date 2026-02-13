import React, { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { API_BASE } from "../config/api";

const MedicineAlerts = () => {
  const { token } = useAuth();
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchAlerts = async () => {
      if (!token) return;
      try {
        const res = await fetch(
          `${API_BASE}/get_medicines.php?token=${encodeURIComponent(token)}&type=alerts`,
          { credentials: "include" },
        );
        const data = await res.json();
        if (data.success) {
          setAlerts(data.alerts || []);
        } else {
          setError(data.error || "Failed to fetch alerts");
        }
      } catch (e) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    };

    fetchAlerts();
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
