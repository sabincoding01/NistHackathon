import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { X, CheckCircle } from "lucide-react";
import jsQR from "jsqr";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "../context/AuthContext";
import { medicineService } from "../firebase/firestore";

export default function Scanner() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const rafRef = useRef(null);

  const [scannedText, setScannedText] = useState("");
  const [isScanning, setIsScanning] = useState(true);
  const [error, setError] = useState(null);
  const [saved, setSaved] = useState(false);
  const [parsed, setParsed] = useState({ medicine_name: "", expiry_date: "", usage: "" });
  const [manualMode, setManualMode] = useState(false);

  // Start camera
  useEffect(() => {
    let mounted = true;
    async function startCamera() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
        if (!mounted) return;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
          scanLoop();
        }
      } catch (e) {
        setError("Camera access denied or unavailable. Use manual entry below.");
        setManualMode(true);
      }
    }
    startCamera();
    return () => { mounted = false; stopStream(); cancelAnimationFrame(rafRef.current); };
  }, []);

  const stopStream = () => {
    const stream = videoRef.current?.srcObject;
    if (stream?.getTracks) stream.getTracks().forEach((t) => t.stop());
    if (videoRef.current) videoRef.current.srcObject = null;
  };

  const scanLoop = () => {
    const canvas = canvasRef.current;
    const video = videoRef.current;
    if (!canvas || !video) return;
    const ctx = canvas.getContext("2d");
    const loop = () => {
      if (video.videoWidth === 0) { rafRef.current = requestAnimationFrame(loop); return; }
      canvas.width = video.videoWidth; canvas.height = video.videoHeight;
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      try {
        const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(img.data, img.width, img.height);
        if (code?.data) {
          setScannedText(code.data);
          setIsScanning(false);
          stopStream();
          setParsed(parseText(code.data));
          return;
        }
      } catch {}
      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
  };

  const parseText = (text) => {
    const out = { medicine_name: "", expiry_date: "", usage: "" };
    if (!text) return out;
    // Try JSON first
    try {
      const j = JSON.parse(text);
      out.medicine_name = j.name || j.medicine || j.product || j.title || "";
      out.expiry_date = j.expiry || j.expiry_date || j.expires || "";
      out.usage = j.use || j.usage || j.indication || "";
      if (out.medicine_name || out.expiry_date) return out;
    } catch {}
    // Parse raw text
    const ymd = text.match(/(\d{4}-\d{2}-\d{2})/);
    if (ymd) out.expiry_date = ymd[1];
    else {
      const dmy = text.match(/(\d{2}\/\d{2}\/\d{4})/);
      if (dmy) { const p = dmy[1].split("/"); out.expiry_date = `${p[2]}-${p[1]}-${p[0]}`; }
    }
    const nl = text.match(/(?:Medicine|Product|Drug|Name|Brand)[:\-\s]+([A-Za-z0-9\s\-(,]+)/i);
    if (nl) out.medicine_name = nl[1].trim();
    else { const first = (text.split("\n")[0] || "").trim(); if (first.length > 2 && first.length < 80) out.medicine_name = first; }
    const ul = text.match(/(?:Use|Usage|Indication|For)[:\-\s]+([^\.\n]{6,200})/i);
    if (ul) out.usage = ul[1].trim();
    return out;
  };

  const handleSave = () => {
    if (!user) { setError("Please log in to save medicines."); return; }
    if (!parsed.medicine_name || !parsed.expiry_date) { setError("Name and expiry date are required."); return; }
    medicineService.add(user.uid, {
      medicine_name: parsed.medicine_name,
      expiry_date: parsed.expiry_date,
      usage: parsed.usage,
      qr_data: scannedText,
    });
    setSaved(true);
    setTimeout(() => navigate("/"), 1500);
  };

  const handleRescan = () => {
    setScannedText(""); setParsed({ medicine_name: "", expiry_date: "", usage: "" });
    setIsScanning(true); setError(null); setSaved(false);
    navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } })
      .then((stream) => { if (videoRef.current) { videoRef.current.srcObject = stream; videoRef.current.play(); scanLoop(); } })
      .catch(() => { setError("Camera restart failed. Use manual entry."); setManualMode(true); });
  };

  return (
    <div className="min-h-screen bg-green-50 pt-4 pb-12">
      <div className="max-w-xl mx-auto px-4">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-2xl font-bold text-gray-800">📷 QR / Barcode Scanner</h1>
          <button onClick={() => navigate("/")} className="p-2 rounded-xl hover:bg-gray-100 transition">
            <X size={20} />
          </button>
        </div>

        {/* Camera */}
        <div className="bg-white rounded-2xl shadow border border-gray-200 overflow-hidden mb-4">
          <div className="relative bg-black aspect-video">
            <video ref={videoRef} className="w-full h-full object-cover" playsInline muted />
            <canvas ref={canvasRef} className="hidden" />
            {isScanning && !manualMode && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="w-52 h-52 border-4 border-green-400 rounded-lg animate-pulse" />
                <div className="absolute bottom-4 left-0 right-0 text-center text-white text-sm bg-black/40 py-1">
                  Scanning…
                </div>
              </div>
            )}
          </div>

          <div className="p-5">
            {error && (
              <div className="mb-3 p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-sm">
                {error}
              </div>
            )}

            <AnimatePresence>
              {saved && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
                  className="mb-3 p-4 bg-green-50 border border-green-200 text-green-700 rounded-xl text-sm font-semibold flex items-center gap-2"
                >
                  <CheckCircle size={18} /> Medicine saved successfully! Redirecting…
                </motion.div>
              )}
            </AnimatePresence>

            {/* Scanned text preview */}
            {scannedText && (
              <div className="mb-3 p-3 bg-gray-50 rounded-xl border border-gray-200 font-mono text-xs break-all text-gray-600">
                {scannedText.slice(0, 120)}{scannedText.length > 120 ? "…" : ""}
              </div>
            )}

            {/* Parsed fields — shown after scan OR manual mode */}
            {(scannedText || manualMode) && (
              <div className="mb-4 space-y-3">
                <h4 className="font-semibold text-gray-700">Medicine Details</h4>
                <div>
                  <label className="text-xs text-gray-500 font-medium">Medicine Name *</label>
                  <input
                    value={parsed.medicine_name}
                    onChange={(e) => setParsed((p) => ({ ...p, medicine_name: e.target.value }))}
                    placeholder="e.g. Paracetamol 500mg"
                    className="w-full mt-1 border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
                  />
                </div>
                <div>
                  <label className="text-xs text-gray-500 font-medium">Expiry Date *</label>
                  <input
                    type="date"
                    value={parsed.expiry_date}
                    onChange={(e) => setParsed((p) => ({ ...p, expiry_date: e.target.value }))}
                    className="w-full mt-1 border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
                  />
                </div>
                <div>
                  <label className="text-xs text-gray-500 font-medium">Usage / Indication</label>
                  <input
                    value={parsed.usage}
                    onChange={(e) => setParsed((p) => ({ ...p, usage: e.target.value }))}
                    placeholder="e.g. For fever and pain"
                    className="w-full mt-1 border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
                  />
                </div>
              </div>
            )}

            <div className="flex gap-2">
              {(scannedText || manualMode) && (
                <>
                  <button onClick={handleRescan} className="flex-1 py-2.5 bg-gray-100 text-gray-700 rounded-xl text-sm font-semibold hover:bg-gray-200 transition">
                    🔄 Rescan
                  </button>
                  <motion.button
                    whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                    onClick={handleSave}
                    className="flex-1 py-2.5 bg-green-600 text-white rounded-xl text-sm font-semibold hover:bg-green-700 transition"
                  >
                    💾 Save Medicine
                  </motion.button>
                </>
              )}
              {!scannedText && !manualMode && (
                <button
                  onClick={() => { stopStream(); setManualMode(true); setIsScanning(false); }}
                  className="w-full py-2.5 bg-gray-100 text-gray-700 rounded-xl text-sm font-semibold hover:bg-gray-200 transition"
                >
                  ✏️ Enter Manually Instead
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
